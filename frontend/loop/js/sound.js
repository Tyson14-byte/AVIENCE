/* ============================================================
   Loop: sound. spoken narration (per-person voices), voicemail
   beeps and soft UI tones. Synthesized with WebAudio + the
   browser speechSynthesis voices; no audio files.

   A line is { speaker: "loop"|"rao"|"daughter"|"neighbour"|"nurse"|
   "system"|"friend", text: "...", voicemail?: true } or { beep: true }.
   Captions always update (even muted) so a silent room still
   follows who is speaking.
   ============================================================ */
window.LoopSound = (function () {
  "use strict";

  var STORAGE_KEY = "loop.sound";
  var enabled = true;
  try {
    var savedSound = window.localStorage.getItem(STORAGE_KEY);
    if (savedSound === null) savedSound = window.localStorage.getItem("loop-sound");
    enabled = savedSound !== "off";
  } catch (e) { /* private mode: default on */ }

  var PROFILES = {
    loop:      { label: "Loop",      rate: 1.08, pitch: 1.0 },
    system:    { label: "System",    rate: 1.1,  pitch: 0.95 },
    rao:       { label: "Older adult",    rate: 0.78, pitch: 0.52 },
    daughter:  { label: "Priya",     rate: 1.06, pitch: 1.12 },
    neighbour: { label: "Dev",       rate: 1.05, pitch: 0.85 },
    nurse:     { label: "Nurse",     rate: 1.0,  pitch: 1.05 },
    friend:    { label: "Ravi",      rate: 1.05, pitch: 0.95 },
    doctor:    { label: "Dr. Nair",  rate: 1.0,  pitch: 0.9 }
  };
  var FEMALE_HINTS = ["female", "zira", "samantha", "priya", "heera", "kalpana", "veena", "aria", "jenny", "google uk english female"];
  var MALE_HINTS = ["male", "david", "daniel", "alex", "fred", "rishi", "guy", "christopher", "google uk english male"];
  var FEMALE_SPEAKERS = { daughter: true, nurse: true };

  var ctx = null;
  var queue = [];
  var token = 0;
  var simTimer = null;
  var voices = [];
  var lang = "en";
  try {
    var savedLang = window.localStorage.getItem("loop.lang") || window.localStorage.getItem("loop-lang");
    lang = (savedLang === "hi" || savedLang === "mr") ? savedLang : "en";
  } catch (e) { /* default English */ }

  function chosenText(line) {
    return (lang === "hi" && line.hi) ? line.hi : line.text;
  }

  var ACTOR_HINDI = {
    loop: "Loop", system: "सिस्टम", rao: "वरिष्ठ नागरिक",
    daughter: "प्रिया · बेटी", neighbour: "Dev · पड़ोसी",
    nurse: "नर्स · क्लिनिक", doctor: "Dr. Nair · GP", friend: "Ravi · पारिवारिक मित्र"
  };

  function speakerName(line) {
    if (line.label) return line.label;
    var profile = PROFILES[line.speaker] || PROFILES.loop;
    var actors = (window.LOOP_DATA && window.LOOP_DATA.ACTORS) || {};
    var name;
    if (lang === "hi" && ACTOR_HINDI[line.speaker]) {
      name = ACTOR_HINDI[line.speaker];
    } else {
      name = actors[line.speaker] ? actors[line.speaker].name : profile.label;
    }
    if (line.voicemail) name += lang === "hi" ? " · वॉइसमेल" : " · voicemail";
    return name;
  }

  function speechAvailable() {
    try {
      return typeof window.speechSynthesis !== "undefined" && "SpeechSynthesisUtterance" in window;
    } catch (e) { return false; }
  }

  function refreshVoices() {
    if (!speechAvailable()) return;
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
  }
  if (speechAvailable()) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    } else if ("onvoiceschanged" in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  // Score every voice so Hindi uses the best available voice on this
  // device: Hindi language match, Google/Microsoft neural voices,
  // cloud (non-local) voices and a gender match for the speaker.
  function scoreVoice(v, speaker) {
    var name = (v.name || "").toLowerCase();
    var langId = (v.lang || "").toLowerCase().replace("_", "-");
    var score = 0;
    if (/^hi/.test(langId)) score += 50;
    if (langId === "hi-in") score += 25;
    if (name.indexOf("google") !== -1) score += 40;
    if (name.indexOf("हिन्दी") !== -1 || name.indexOf("hindi") !== -1) score += 40;
    if (name.indexOf("hemant") !== -1 || name.indexOf("madhur") !== -1) score += 35;
    if (name.indexOf("neural") !== -1 || name.indexOf("online") !== -1 || name.indexOf("natural") !== -1) score += 25;
    if (v.localService === false) score += 20;
    var FEMALE_NAMES = ["swara", "heera", "kalpana", "lekha", "veena", "priya", "female", "zira", "samantha", "aria", "jenny"];
    var MALE_NAMES = ["hemant", "arjun", "kabir", "madhav", "aakash", "male", "david", "daniel", "alex", "christopher"];
    function anyHit(list) {
      for (var i = 0; i < list.length; i++) {
        if (name.indexOf(list[i]) !== -1) return true;
      }
      return false;
    }
    if (FEMALE_SPEAKERS[speaker]) {
      if (anyHit(FEMALE_NAMES)) score += 30;
      if (anyHit(MALE_NAMES)) score -= 30;
    } else if (speaker === "rao" || speaker === "neighbour" || speaker === "doctor" || speaker === "friend") {
      if (anyHit(MALE_NAMES)) score += 30;
      if (anyHit(FEMALE_NAMES)) score -= 30;
    }
    return score;
  }

  function pickVoice(speaker) {
    if (!voices.length) refreshVoices();
    if (!voices.length) return null;
    if (lang === "mr") {
      var mrVoices = voices.filter(function (x) { return /^mr/i.test(x.lang || ""); });
      if (mrVoices.length) return mrVoices[0];
    }
    if (lang === "hi" || lang === "mr") {
      var hiVoices = voices.filter(function (x) { return /^hi/i.test(x.lang || ""); });
      if (hiVoices.length) {
        return hiVoices.slice().sort(function (a, b) {
          return scoreVoice(b, speaker) - scoreVoice(a, speaker);
        })[0];
      }
    }
    var i, v;
    var wantsFemale = !!FEMALE_SPEAKERS[speaker];
    var wantsMale = (speaker === "rao" || speaker === "neighbour" || speaker === "doctor");
    var en = voices.filter(function (x) { return /^en/i.test(x.lang || ""); });
    var pool = en.length ? en : voices;
    function hinted(list) {
      for (i = 0; i < pool.length; i++) {
        var name = (pool[i].name || "").toLowerCase();
        for (var j = 0; j < list.length; j++) {
          if (name.indexOf(list[j]) !== -1) return pool[i];
        }
      }
      return null;
    }
    if (wantsFemale) { v = hinted(FEMALE_HINTS); if (v) return v; }
    if (wantsMale) { v = hinted(MALE_HINTS); if (v) return v; }
    for (i = 0; i < pool.length; i++) {
      if (/^en[-_]IN/i.test(pool[i].lang || "")) return pool[i];
    }
    return pool[0] || voices[0] || null;
  }

  /* ---------- captions ---------- */

  function showCaption(line) {
    var cap = document.getElementById("narrCaption");
    if (!cap) return;
    var speaker = document.getElementById("narrSpeaker");
    var text = document.getElementById("narrText");
    if (line.beep) {
      if (speaker) speaker.textContent = "Voicemail";
      if (text) text.textContent = "● recording…";
    } else {
      if (speaker) speaker.textContent = speakerName(line);
      if (text) text.textContent = chosenText(line);
    }
    cap.hidden = false;
    cap.classList.add("show");
  }

  function hideCaption() {
    var cap = document.getElementById("narrCaption");
    if (cap) { cap.classList.remove("show"); cap.hidden = true; }
  }

  /* ---------- tones intentionally silent (voice only during playback) ---------- */

  function ensureCtx() { return null; }
  function tone() { /* voice only during demo playback */ }

  function click() { tone(640, 55, "triangle", 0.035); }
  function tick() { tone(440, 45, "sine", 0.022); }
  function ping() { tone(880, 70, "sine", 0.03); tone(1318, 90, "sine", 0.025, 70); }
  function alertTone() {
    tone(523, 110, "triangle", 0.05);
    tone(349, 150, "triangle", 0.05, 130);
  }
  function chime() {
    tone(659, 120, "sine", 0.04);
    tone(880, 140, "sine", 0.04, 110);
    tone(988, 220, "sine", 0.035, 230);
  }
  function beep() { tone(950, 140, "square", 0.045); }

  /* ---------- speech queue ---------- */

  function estimateLineMs(line) {
    if (line.beep) return 500;
    var words = String(line.text || "").split(/\s+/).filter(Boolean).length;
    var profile = PROFILES[line.speaker] || PROFILES.loop;
    var rate = profile.rate || 1;
    return Math.max(700, Math.round(words / (3.0 * rate) * 1000));
  }

  function estimateMs(lines) {
    return (lines || []).reduce(function (sum, l) { return sum + estimateLineMs(l); }, 0);
  }

  var updatesUserToggled = false;

  function logUpdate(line) {
    var list = document.getElementById("updatesList");
    if (!list) return;
    var empty = list.querySelector(".updates-empty");
    if (empty) empty.remove();
    var details = document.getElementById("updatesDetails");
    if (details && !updatesUserToggled) details.open = true;
    var item = document.createElement("div");
    item.className = "update-item";
    var who = document.createElement("span");
    who.className = "update-speaker";
    who.textContent = speakerName(line);
    var what = document.createElement("p");
    what.textContent = chosenText(line);
    item.appendChild(who);
    item.appendChild(what);
    list.appendChild(item);
    while (list.children.length > 40) list.removeChild(list.firstChild);
    list.scrollTop = list.scrollHeight;
    var countEl = document.getElementById("updatesCount");
    if (countEl) countEl.textContent = "(" + list.children.length + ")";
  }

  function clearUpdates() {
    var list = document.getElementById("updatesList");
    if (list) {
      list.innerHTML = '<p class="care-empty updates-empty">No updates yet. Press Play and listen.</p>';
    }
    var countEl = document.getElementById("updatesCount");
    if (countEl) countEl.textContent = "";
  }

  function nextLine(myToken) {
    if (myToken !== token) return;
    if (!queue.length) return;
    var line = queue.shift();
    showCaption(line);
    if (!line.beep) logUpdate(line);
    if (line.beep) {
      beep();
      simTimer = window.setTimeout(function () { nextLine(myToken); }, 520);
      return;
    }
    if (!enabled || !speechAvailable()) {
      // Captions still advance at reading pace so the demo rhythm holds.
      simTimer = window.setTimeout(function () { nextLine(myToken); }, estimateLineMs(line));
      return;
    }
    try {
      var profile = PROFILES[line.speaker] || PROFILES.loop;
      var u = new SpeechSynthesisUtterance(chosenText(line));
      u.lang = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
      var voice = pickVoice(line.speaker);
      if (voice) u.voice = voice;
      u.rate = profile.rate;
      u.pitch = profile.pitch;
      u.onend = function () { nextLine(myToken); };
      u.onerror = function () { nextLine(myToken); };
      window.speechSynthesis.speak(u);
    } catch (e) {
      simTimer = window.setTimeout(function () { nextLine(myToken); }, estimateLineMs(line));
    }
  }

  function narrate(lines) {
    stop();
    queue = (lines || []).slice();
    var myToken = token;
    nextLine(myToken);
    return estimateMs(lines);
  }

  function stop() {
    token++;
    queue = [];
    if (simTimer) { window.clearTimeout(simTimer); simTimer = null; }
    try {
      if (speechAvailable() && window.speechSynthesis.speaking) window.speechSynthesis.cancel();
    } catch (e) { /* ignore */ }
  }

  /* ---------- toggle ---------- */

  function renderToggle() {
    var btn = document.getElementById("soundBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.setAttribute("aria-label", enabled ? "Mute voice narration" : "Unmute voice narration");
    btn.title = enabled ? "Voice on. Click to mute" : "Voice off. Click to unmute";
    var use = btn.querySelector ? btn.querySelector("use") : null;
    if (use) use.setAttribute("href", enabled ? "#i-sound-on" : "#i-sound-off");
  }

  function setEnabled(v) {
    enabled = !!v;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off"); } catch (e) { /* ignore */ }
    if (!enabled) stop();
    renderToggle();
  }

  function isEnabled() { return enabled; }

  function setLang(v) {
    lang = (v === "hi" || v === "mr") ? v : "en";
    try { window.localStorage.setItem("loop.lang", lang); } catch (e) { /* ignore */ }
    stop();
  }

  function init() {
    renderToggle();
    var updatesDetails = document.getElementById("updatesDetails");
    if (updatesDetails) {
      updatesDetails.querySelector("summary").addEventListener("click", function () {
        updatesUserToggled = true;
      });
    }
    var btn = document.getElementById("soundBtn");
    if (btn) {
      btn.addEventListener("click", function () {
        setEnabled(!enabled);
      });
    }
    if (window.LoopI18n) {
      // Website language is the single source of truth for voice language.
      lang = window.LoopI18n.getLang();
      window.LoopI18n.onChange(function (l) {
        lang = l;
        stop();
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    narrate: narrate,
    stop: stop,
    hideCaption: hideCaption,
    click: click,
    tick: tick,
    ping: ping,
    alertTone: alertTone,
    chime: chime,
    beep: beep,
    unlock: function () { ensureCtx(); },
    setEnabled: setEnabled,
    enabled: isEnabled,
    estimateMs: estimateMs,
    setLang: setLang,
    getLang: function () { return lang; },
    voiceFor: function (speaker) {
      var v = pickVoice(speaker);
      return v ? v.name + " | " + v.lang : null;
    },
    clearUpdates: clearUpdates
  };
})();
