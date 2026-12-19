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

  var STORAGE_KEY = "loop-sound";
  var enabled = true;
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) !== "off";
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
    lang = window.localStorage.getItem("loop-lang") === "hi" ? "hi" : "en";
  } catch (e) { /* default English */ }

  function chosenText(line) {
    return (lang === "hi" && line.hi) ? line.hi : line.text;
  }

  function speakerName(line) {
    var profile = PROFILES[line.speaker] || PROFILES.loop;
    var actors = (window.LOOP_DATA && window.LOOP_DATA.ACTORS) || {};
    return line.voicemail
      ? (actors[line.speaker] ? actors[line.speaker].name : profile.label) + " · voicemail"
      : (actors[line.speaker] ? actors[line.speaker].name : profile.label);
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
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
  }

  function pickVoice(speaker) {
    if (!voices.length) return null;
    if (lang === "hi") {
      var hiVoices = voices.filter(function (x) { return /^hi/i.test(x.lang || ""); });
      if (hiVoices.length) {
        var list = FEMALE_SPEAKERS[speaker] ? FEMALE_HINTS : MALE_HINTS;
        for (var h = 0; h < hiVoices.length; h++) {
          var hn = (hiVoices[h].name || "").toLowerCase();
          for (var k = 0; k < list.length; k++) {
            if (hn.indexOf(list[k]) !== -1) return hiVoices[h];
          }
        }
        return hiVoices[0];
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

  /* ---------- WebAudio tones ---------- */

  function ensureCtx() {
    return null; // tones removed: only spoken narration during playback
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }

  function tone(freq, durMs, type, gainVal, delayMs) {
    return; // no UI tones anywhere; voice only while the demo plays
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + (delayMs || 0) / 1000;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(gainVal || 0.04, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + durMs / 1000 + 0.05);
    } catch (e) { /* audio unavailable: stay silent */ }
  }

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

  function logUpdate(line) {
    var list = document.getElementById("updatesList");
    if (!list) return;
    var empty = list.querySelector(".updates-empty");
    if (empty) empty.remove();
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
  }

  function clearUpdates() {
    var list = document.getElementById("updatesList");
    if (list) {
      list.innerHTML = '<p class="care-empty updates-empty">No updates yet. Press Play and listen.</p>';
    }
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
      u.lang = lang === "hi" ? "hi-IN" : "en-IN";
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
    var use = btn.querySelector("use");
    if (use) use.setAttribute("href", enabled ? "#i-sound-on" : "#i-sound-off");
  }

  function setEnabled(v) {
    enabled = !!v;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off"); } catch (e) { /* ignore */ }
    if (!enabled) stop();
    renderToggle();
  }

  function isEnabled() { return enabled; }

  function renderLang() {
    var btn = document.getElementById("langBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", lang === "hi" ? "true" : "false");
    btn.title = lang === "hi" ? "Narration language: Hindi. Click for English" : "Narration language: English. Click for Hindi";
    var label = btn.querySelector(".lang-label");
    if (label) label.textContent = lang === "hi" ? "हिंदी" : "EN";
  }

  function setLang(v) {
    lang = v === "hi" ? "hi" : "en";
    try { window.localStorage.setItem("loop-lang", lang); } catch (e) { /* ignore */ }
    stop();
    renderLang();
  }

  function init() {
    renderToggle();
    renderLang();
    var btn = document.getElementById("soundBtn");
    if (btn) {
      btn.addEventListener("click", function () {
        setEnabled(!enabled);
      });
    }
    var langBtn = document.getElementById("langBtn");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        setLang(lang === "hi" ? "en" : "hi");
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
    clearUpdates: clearUpdates
  };
})();
