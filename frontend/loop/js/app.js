/* ============================================================
   Loop — demo engine + consent
   ============================================================ */
(function () {
  "use strict";

  var D = window.LOOP_DATA;
  if (!D) return;

  var STEPS = D.STEPS;
  var DAYS = D.DAYS;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var t = function (key, vars) {
    return window.LOOP_I18N ? window.LOOP_I18N.t(key, vars) : key;
  };

  var consent = JSON.parse(JSON.stringify(D.DEFAULT_CONSENT));

  var sim = {
    mode: "loop",
    current: 0,
    playing: false,
    timer: null,
    role: "daughter",
    customTasks: [],
    taskFormOpen: false
  };

  var audio = {
    enabled: true,
    ctx: null,
    load: function () {
      try { if (window.localStorage.getItem("loop.sound") === "off") this.enabled = false; }
      catch (e) { /* ignore */ }
    },
    save: function () {
      try { window.localStorage.setItem("loop.sound", this.enabled ? "on" : "off"); }
      catch (e) { /* ignore */ }
    },
    unlock: function () {
      if (!this.ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        this.ctx = new C();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    tone: function (freq, delay, dur, gain, type) {
      var ctx = this.ctx;
      if (!ctx) return;
      var osc = ctx.createOscillator();
      var amp = ctx.createGain();
      var start = ctx.currentTime + delay;
      osc.type = type || "sine";
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(0, start);
      amp.gain.linearRampToValueAtTime(gain, start + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    },
    step: function (kind) {
      if (!this.enabled || !this.unlock()) return;
      if (kind === "resolve") {
        this.tone(523.25, 0, 0.55, 0.05);
        this.tone(659.25, 0.12, 0.55, 0.045);
        this.tone(783.99, 0.24, 0.75, 0.04);
      } else if (kind === "alert") {
        this.tone(220, 0, 0.26, 0.045, "triangle");
        this.tone(196, 0.15, 0.3, 0.035, "triangle");
      } else {
        this.tone(660, 0, 0.08, 0.03);
        this.tone(880, 0.06, 0.11, 0.025);
      }
    },
    toggle: function () {
      this.enabled = !this.enabled;
      this.save();
      this.sync();
      if (!this.enabled) this.stopSpeech();
      else this.step("tick");
    },
    speak: function (text) {
      if (!this.enabled || !text || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "en-IN";
        u.rate = 0.98;
        u.pitch = 0.9;
        u.volume = 0.9;
        window.speechSynthesis.speak(u);
      } catch (e) { /* speech not available */ }
    },
    stopSpeech: function () {
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      }
    },
    sync: function () {
      if (!els.soundBtn) return;
      els.soundBtn.setAttribute("aria-pressed", this.enabled ? "true" : "false");
      els.soundBtn.setAttribute("aria-label", t(this.enabled ? "demo.soundOn" : "demo.soundOff"));
      els.soundBtn.innerHTML = '<svg class="icon"><use href="#i-' +
        (this.enabled ? "volume" : "mute") + '"/></svg>';
    }
  };

  var lastFeedCount = 0;
  var els = {};

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- state ---------- */

  function buildState() {
    var s = {
      missed: 0,
      lastContact: "Sun 18:40",
      visitLine: "No visit scheduled.",
      tasks: [],
      concern: 0,
      reason: "",
      feed: [],
      alert: null,
      resolved: false,
      noOwner: false,
      falseBelief: false,
      overshare: false,
      summary: ""
    };

    var steps = STEPS[sim.mode];
    for (var i = 0; i <= sim.current && i < steps.length; i++) {
      applyStep(s, steps[i]);
    }
    return s;
  }

  function applyStep(s, step) {
    if (step.missed !== undefined) s.missed = step.missed;
    if (step.concern !== undefined) s.concern = step.concern;
    if (step.reason) s.reason = step.reason;
    if (step.visitLine) s.visitLine = step.visitLine;
    if (step.alert) s.alert = step.alert;
    if (step.resolved) s.resolved = true;
    if (step.noOwner) s.noOwner = true;
    if (step.falseBelief) s.falseBelief = true;
    if (step.overshare) s.overshare = true;
    if (step.summary) s.summary = step.summary;

    if (step.tasks) {
      step.tasks.forEach(function (t) {
        var found = null;
        for (var j = 0; j < s.tasks.length; j++) {
          if (s.tasks[j].id === t.id) { found = s.tasks[j]; break; }
        }
        if (found) Object.assign(found, t);
        else s.tasks.push(Object.assign({}, t));
      });
    }

    (step.feed || []).forEach(function (f) {
      s.feed.push({
        actor: f.actor,
        text: f.text,
        tone: f.tone || "",
        kind: f.kind || "",
        time: f.time || step.time,
        day: step.day
      });
    });
  }

  /* ---------- render ---------- */

  function render(opts) {
    opts = opts || {};
    var s = buildState();
    renderScrubber();
    renderStatus(s);
    renderSignals(s);
    renderTasks(s);
    renderFeed(s, !!opts.animate);
    renderRole(s);
    updateControls();
    if (opts.animate) {
      stepSound(s);
      if (sim.playing) audio.speak(voiceLine(s));
    }
  }

  function stepSound(s) {
    audio.step(s.resolved ? "resolve" : s.concern >= 3 ? "alert" : "tick");
  }

  function voiceLine(s) {
    var step = STEPS[sim.mode][sim.current];
    var line = "Mr Rao update. " + DAYS[step.day] + " " + step.time + ". " + step.title + ".";
    if (s.reason) line += " " + s.reason;
    if (s.resolved) line += " The loop is closed. A clinic visit was confirmed.";
    else if (s.concern >= 3) line += " Concern level " + s.concern + ".";
    return line;
  }

  function renderScrubber() {
    var steps = STEPS[sim.mode];
    var groups = {};
    var order = [];

    steps.forEach(function (st, i) {
      if (!groups[st.day]) {
        groups[st.day] = { label: DAYS[st.day], items: [] };
        order.push(st.day);
      }
      groups[st.day].items.push({ step: st, i: i });
    });

    els.scrubber.innerHTML = order.map(function (day) {
      var g = groups[day];
      var dots = g.items.map(function (item) {
        var cls = "scrub-dot";
        if (item.i === sim.current) cls += " active";
        else if (item.i < sim.current) cls += " done";
        return '<button class="' + cls + '" data-step="' + item.i + '" title="' +
          esc(item.step.title) + '" aria-label="Step ' + (item.i + 1) + ": " +
          esc(item.step.title) + '"><span></span></button>';
      }).join("");
      return '<div class="scrub-group"><span class="scrub-day">' + g.label +
        '</span><div class="scrub-dots">' + dots + "</div></div>";
    }).join("");
  }

  function renderStatus(s) {
    if (sim.mode === "chat") {
      var badge = s.falseBelief ? "False comfort" : s.noOwner ? "No owner" : "Open";
      var note = s.falseBelief
        ? "Priya believes someone visited. Nobody has confirmed it."
        : "A message is not a task. Nobody owns the outcome.";
      if (s.overshare) note += " Health details are visible to all five members.";
      var summary = s.summary
        ? '<p class="reason"><span class="reason-label">Outcome</span>' + esc(s.summary) + "</p>"
        : "";
      els.statusPanel.className = "d-card status-card";
      els.statusPanel.removeAttribute("data-level");
      els.statusPanel.innerHTML =
        '<div class="d-card-head"><h3>Accountability</h3><span class="concern-badge bad">' + badge + "</span></div>" +
        '<div class="fail-rows">' +
          '<div class="fail-row"><span>Owner</span><strong>None</strong></div>' +
          '<div class="fail-row"><span>Deadline</span><strong>None</strong></div>' +
          '<div class="fail-row"><span>Confirmation</span><strong>None</strong></div>' +
        "</div>" +
        '<p class="fail-note">' + esc(note) + "</p>" + summary;
      return;
    }

    var labels = ["Calm", "Watch", "Concern", "Escalated", "Resolved"];
    var level = s.concern;
    var badgeClass = level === 4 ? "good" : level >= 3 ? "bad" : level >= 1 ? "warn" : "good";
    var badgeText = level === 4 ? "Resolved" : labels[level];

    var stepsHtml = labels.map(function (label, i) {
      var cls = "mini-step";
      if (i < level) cls += " passed";
      if (i === level) cls += " current";
      return '<div class="' + cls + '"><div class="mini-bar"></div><span>' + label + "</span></div>";
    }).join("");

    var alertHtml = "";
    if (s.alert) {
      alertHtml = '<div class="alert-strip ' + (s.alert.resolved ? "is-resolved" : "") + '">' +
        '<svg class="icon"><use href="#i-' + (s.alert.resolved ? "check" : "alert") + '"/></svg>' +
        "<div><strong>" + (s.alert.resolved ? "Loop closed" : "Escalated to " + esc(s.alert.to)) + "</strong>" +
        esc(s.alert.text) +
        '<span class="alert-detail">' + esc(s.alert.detail) + "</span></div></div>";
    }
    if (s.resolved) {
      alertHtml += '<a class="aftercare-link" href="#shop">' +
        '<svg class="icon"><use href="#i-bag"/></svg>Care closed · shop the care kit</a>';
    }

    els.statusPanel.className = "d-card status-card";
    els.statusPanel.setAttribute("data-level", String(level));
    els.statusPanel.innerHTML =
      '<div class="d-card-head"><h3>Concern level</h3><span class="concern-badge ' + badgeClass + '">' + badgeText + "</span></div>" +
      '<div class="ladder-mini"><div class="ladder-track">' + stepsHtml + "</div></div>" +
      '<p class="reason"><span class="reason-label">Why now</span>' + esc(s.reason) + "</p>" +
      alertHtml;
  }

  function renderSignals(s) {
    var dayLabels = ["M", "T", "W", "T", "F", "S", "S"];
    var dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    var dots = dayLabels.map(function (label, i) {
      var cls = "day-dot";
      var note = "upcoming";
      if (i < s.missed) { cls += " missed"; note = "missed"; }
      else if (i === 2 && s.missed >= 2) { cls += " today"; note = "today"; }
      else if (i > 1) { cls += " future"; }
      return '<span class="' + cls + '" title="' + dayNames[i] + " · " + note + '">' + label + "</span>";
    }).join("");

    var confirmed = s.resolved ? "1 · clinic" : "0";
    var openTasks = s.tasks.filter(function (t) {
      return t.status === "awaiting" || t.status === "promised" ||
        t.status === "unconfirmed" || t.status === "overdue";
    }).length + sim.customTasks.length;

    var assumed = sim.mode === "chat"
      ? '<div class="signal-row"><span>Assumed visit</span><strong class="is-bad">Yes</strong></div>'
      : "";

    var foot = sim.mode === "chat"
      ? "2 missed calls + 0 confirmations = nobody actually knows."
      : s.resolved
        ? "A clinic visit was confirmed. The loop is closed."
        : s.missed >= 2
          ? "Missed calls + an unconfirmed task = a pattern worth acting on."
          : "One missed call is not yet a pattern. Watching.";

    els.signalsPanel.innerHTML =
      '<div class="d-card-head"><h3>Signals</h3><span class="mono subtle">this week</span></div>' +
      '<div class="signal-block"><div class="signal-head"><span>Morning calls</span><span class="mono">Mon–Sun</span></div>' +
      '<div class="day-dots">' + dots + "</div></div>" +
      '<div class="signal-row"><span>Last confirmed contact</span><strong>Sun 18:40</strong></div>' +
      '<div class="signal-row"><span>Confirmed visits</span><strong class="' + (s.resolved ? "is-good" : "is-bad") + '">' + confirmed + "</strong></div>" +
      '<div class="signal-row"><span>Open tasks</span><strong>' + openTasks + "</strong></div>" +
      assumed +
      '<div class="signal-foot">' + esc(foot) + "</div>";
  }

  function statusMeta(status) {
    switch (status) {
      case "awaiting": return { label: "Awaiting", cls: "pill-dark-amber" };
      case "promised": return { label: "Promised", cls: "pill-dark-amber" };
      case "unconfirmed": return { label: "Unconfirmed", cls: "pill-dark-red" };
      case "overdue": return { label: "Overdue", cls: "pill-dark-red" };
      case "confirmed": return { label: "Confirmed", cls: "pill-dark-green" };
      case "closed": return { label: "Closed", cls: "pill-dark-muted" };
      case "open": return { label: "Open", cls: "pill-dark-amber" };
      default: return { label: status, cls: "pill-dark-muted" };
    }
  }

  function allTasks(s) {
    return s.tasks.concat(sim.customTasks);
  }

  function taskFormHtml() {
    return '<form class="task-form" id="taskForm"' + (sim.taskFormOpen ? "" : " hidden") + '>' +
      '<input id="taskTitleInput" type="text" maxlength="60" placeholder="What needs doing?" aria-label="Task title">' +
      '<input id="taskOwnerInput" type="text" maxlength="24" placeholder="Owner" aria-label="Task owner">' +
      '<button type="submit" class="task-form-add">Add</button>' +
      '</form>';
  }

  function renderTasks(s) {
    var tasks = allTasks(s);
    var head = '<div class="d-card-head"><h3>Tasks</h3><div class="d-card-tools">' +
      '<span class="mono subtle">' + tasks.length + ' tracked</span>' +
      '<button class="task-add" type="button" id="taskAddBtn" aria-expanded="' +
      (sim.taskFormOpen ? "true" : "false") + '" aria-controls="taskForm" aria-label="Add a task">' +
      '<svg class="icon"><use href="#i-plus"/></svg></button></div></div>';

    var body;
    if (!tasks.length) {
      var emptyTitle = sim.mode === "chat" ? "No task. No owner." : "No task yet.";
      var emptyText = sim.mode === "chat"
        ? "Everyone assumes someone else will go."
        : "A missed call alone is a signal, not a task.";
      body = '<div class="empty-state"><svg class="icon"><use href="#i-users"/></svg>' +
        "<p><strong>" + emptyTitle + "</strong>" + emptyText + "</p></div>";
    } else {
      body = '<div class="task-list">' + tasks.map(function (t, i) {
        var meta = statusMeta(t.status);
        var due = t.due ? "<span>Due · " + esc(t.due) + "</span>" : "";
        var remove = t.custom
          ? '<button class="task-remove" type="button" data-task-remove="' + esc(t.id) +
            '" aria-label="Remove task"><svg class="icon"><use href="#i-x"/></svg></button>'
          : "";
        return '<div class="task' + (t.custom ? " task-custom" : "") + '">' +
          '<div class="task-top"><span class="mono">TASK ' + String(i + 1).padStart(2, "0") +
          '</span><span class="pill ' + meta.cls + '">' + meta.label + "</span></div>" +
          "<h4>" + esc(t.title) + "</h4>" +
          '<div class="task-meta"><span>' + esc(t.owner) + "</span>" + due + "</div>" +
          (t.note ? '<p class="task-note">' + esc(t.note) + "</p>" : "") + remove + "</div>";
      }).join("") + "</div>";
    }

    els.tasksPanel.innerHTML = head + body + taskFormHtml();
  }

  function renderFeed(s, animate) {
    var items = s.feed.map(function (f, i) {
      var actor = D.ACTORS[f.actor] || { name: f.actor, initials: "?" };
      var cls = "feed-item";
      if (f.tone) cls += " tone-" + f.tone;
      if (f.kind === "reason") cls += " tone-think";
      if (animate && i >= lastFeedCount) cls += " is-new";
      var think = f.kind === "reason" ? '<span class="think-tag">Loop reasoning</span>' : "";
      return '<article class="' + cls + '"><time class="feed-time">' + esc(f.time) +
        '</time><div class="feed-main"><div class="feed-meta"><span class="feed-avatar">' +
        esc(actor.initials) + '</span><span class="feed-name">' + esc(actor.name) +
        "</span></div>" + think + "<p>" + esc(f.text) + "</p></div></article>";
    }).join("");

    els.feed.innerHTML = items;
    lastFeedCount = s.feed.length;
    els.feed.scrollTop = els.feed.scrollHeight;
  }

  function buildFields(s) {
    return [
      {
        id: "checkins",
        label: "Check-in status",
        value: s.missed === 0
          ? "No missed check-ins."
          : s.missed + " morning call" + (s.missed === 1 ? "" : "s") +
            " missed this week. Last confirmed contact: Sunday 18:40."
      },
      { id: "visits", label: "Visit status", value: s.visitLine },
      { id: "hours", label: "Visiting hours", value: D.FIELD_VALUES.hours },
      { id: "health", label: "Health notes", value: D.FIELD_VALUES.health },
      { id: "meds", label: "Medicines", value: D.FIELD_VALUES.meds },
      { id: "location", label: "Home & key", value: D.FIELD_VALUES.location }
    ];
  }

  function renderRole(s) {
    $$("button", els.roleTabs).forEach(function (btn) {
      var active = btn.getAttribute("data-role") === sim.role;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.setAttribute("tabindex", active ? "0" : "-1");
    });

    if (sim.mode === "chat") {
      els.roleMode.textContent = "no filter";
      els.rolePanel.innerHTML = chatRoleHtml(s);
      return;
    }

    els.roleMode.textContent = "consent-filtered";
    els.rolePanel.innerHTML = loopRoleHtml(s);
  }

  function loopRoleHtml(s) {
    var role = sim.role;
    var info = D.ROLE_INFO[role];
    var fields = buildFields(s);
    var visible = 0;
    var hidden = 0;

    var rows = fields.map(function (f) {
      var allowed = role === "rao" ? true : !!(consent[role] && consent[role][f.id]);
      if (allowed) {
        visible++;
        return '<div class="role-field"><div class="role-field-label"><span>' + f.label +
          '</span><span>shared</span></div><div class="role-field-value">' + esc(f.value) + "</div></div>";
      }
      hidden++;
      return '<div class="role-field hidden"><div class="role-field-label"><span>' + f.label +
        '</span><span>hidden</span></div><div class="role-field-value">' +
        '<svg class="icon"><use href="#i-lock"/></svg>Hidden by Mr Rao</div></div>';
    }).join("");

    var banner = role === "rao"
      ? '<div class="role-banner good"><svg class="icon"><use href="#i-eye"/></svg>Full record · visible to you</div>'
      : '<div class="role-banner good"><svg class="icon"><use href="#i-lock"/></svg>Filtered by Mr Rao’s consent</div>';

    var count = role === "rao" ? "6 / 6" : visible + " / " + fields.length;
    var foot = role === "rao"
      ? 'You decide who else sees this. <a href="#privacy">Change permissions</a>.'
      : 'Mr Rao controls this view. <a href="#privacy">Change permissions</a>.';

    return banner +
      '<div class="role-person"><span class="avatar lg">' + info.initials +
      "</span><div><strong>" + info.name + "</strong><span>" + info.sub +
      '</span></div><span class="role-count">' + count + "</span></div>" +
      '<div class="role-fields">' + rows + "</div>" +
      '<p class="role-foot">' + foot + "</p>";
  }

  function chatRoleHtml(s) {
    var fields = buildFields(s).map(function (f) {
      if (f.id === "visits" && s.falseBelief) {
        f.value = "Priya assumes a visit happened. No confirmation exists.";
      }
      return f;
    });

    var rows = fields.map(function (f) {
      var leak = (f.id === "health" || f.id === "meds")
        ? '<span class="leak-tag">overshared</span>' : "";
      return '<div class="role-field"><div class="role-field-label"><span>' + f.label + leak +
        '</span><span>visible</span></div><div class="role-field-value">' + esc(f.value) + "</div></div>";
    }).join("");

    return '<div class="role-banner bad"><svg class="icon"><use href="#i-users"/></svg>Group chat · 5 members · no consent filter</div>' +
      '<div class="role-person"><span class="avatar lg">5</span><div><strong>Everyone in the group</strong>' +
      '<span>Same thread, same details</span></div><span class="role-count">all</span></div>' +
      '<div class="role-fields">' + rows + "</div>" +
      '<p class="role-foot">Switching roles changes nothing here. In a group chat, everyone sees the thread — including health details.</p>';
  }

  function updateControls() {
    var steps = STEPS[sim.mode];
    var step = steps[sim.current];
    els.stepCount.textContent = "Step " + (sim.current + 1) + " of " + steps.length;
    els.stepTime.textContent = DAYS[step.day] + " " + step.time;
    els.prevBtn.disabled = sim.current === 0;
    els.nextBtn.disabled = sim.current === steps.length - 1;
    els.playBtn.setAttribute("aria-pressed", sim.playing ? "true" : "false");
    els.playBtn.innerHTML = '<svg class="icon play-icon"><use href="#i-' +
      (sim.playing ? "pause" : "play") + '"/></svg><span>' +
      t(sim.playing ? "demo.pause" : "demo.play") + "</span>";
  }

  /* ---------- playback ---------- */

  function play() {
    if (sim.playing) { pause(); return; }
    audio.unlock();
    var steps = STEPS[sim.mode];
    if (sim.current >= steps.length - 1) {
      sim.current = 0;
      render({ animate: false });
    }
    sim.playing = true;
    updateControls();
    audio.speak(voiceLine(buildState()));
    sim.timer = window.setInterval(function () {
      var list = STEPS[sim.mode];
      if (sim.current >= list.length - 1) { pause(); return; }
      sim.current++;
      render({ animate: true });
    }, 2600);
  }

  function pause() {
    sim.playing = false;
    audio.stopSpeech();
    if (sim.timer) {
      window.clearInterval(sim.timer);
      sim.timer = null;
    }
    updateControls();
  }

  function nextStep() {
    pause();
    var steps = STEPS[sim.mode];
    if (sim.current < steps.length - 1) {
      sim.current++;
      render({ animate: true });
    }
  }

  function prevStep() {
    pause();
    if (sim.current > 0) {
      sim.current--;
      render({ animate: false });
    }
  }

  function restart() {
    pause();
    sim.current = 0;
    lastFeedCount = 0;
    render({ animate: false });
  }

  function setMode(mode) {
    if (!STEPS[mode]) return;
    pause();
    audio.stopSpeech();
    sim.mode = mode;
    sim.current = 0;
    lastFeedCount = 0;
    $$(".mode-btn").forEach(function (btn) {
      var active = btn.getAttribute("data-mode") === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    render({ animate: false });
  }

  /* ---------- consent ---------- */

  function renderConsent() {
    var head = "<thead><tr><th scope=\"col\">Shared data</th>" +
      D.PEOPLE.map(function (p) {
        return '<th scope="col"><div class="person-head"><span class="avatar xs">' +
          p.initials + "</span><span><strong>" + p.name + "</strong><small>" +
          p.purpose + "</small></span></div></th>";
      }).join("") + "</tr></thead>";

    var body = "<tbody>" + D.FIELDS.map(function (f) {
      var cells = D.PEOPLE.map(function (p) {
        var checked = consent[p.id][f.id] ? " checked" : "";
        return '<td><label class="switch"><input type="checkbox" data-person="' + p.id +
          '" data-field="' + f.id + '"' + checked + ' aria-label="' + f.label +
          " visible to " + p.name + '"><span class="track"><span class="thumb"></span></span></label></td>';
      }).join("");
      return '<tr><th scope="row"><div class="field-name"><svg class="icon"><use href="#i-' +
        f.icon + '"/></svg><span><strong>' + f.label + "</strong><small>" + f.desc +
        "</small></span></div></th>" + cells + "</tr>";
    }).join("") + "</tbody>";

    els.consentTable.innerHTML = head + body;
    updateConsentCount();
  }

  function updateConsentCount() {
    var total = 0;
    var max = 0;
    D.PEOPLE.forEach(function (p) {
      D.FIELDS.forEach(function (f) {
        max++;
        if (consent[p.id][f.id]) total++;
      });
    });
    els.consentCount.innerHTML = "<strong>" + total + "</strong> of " + max + " permissions granted";
  }

  function onConsentChange(e) {
    var input = e.target.closest("input[data-person]");
    if (!input) return;

    var personId = input.getAttribute("data-person");
    var fieldId = input.getAttribute("data-field");
    consent[personId][fieldId] = input.checked;

    var person = D.PEOPLE.filter(function (p) { return p.id === personId; })[0];
    var field = D.FIELDS.filter(function (f) { return f.id === fieldId; })[0];

    els.auditLine.classList.add("is-changed");
    els.auditLine.innerHTML = '<svg class="icon"><use href="#i-clipboard"/></svg><span>' +
      esc(person.name) + " can " + (input.checked ? "now" : "no longer") + " see " +
      esc(field.label.toLowerCase()) + " · just now</span>";

    updateConsentCount();
    renderRole(buildState());
  }

  /* ---------- init ---------- */

  function cache() {
    els.header = $(".site-header");
    els.scrubber = $("#scrubber");
    els.statusPanel = $("#statusPanel");
    els.signalsPanel = $("#signalsPanel");
    els.tasksPanel = $("#tasksPanel");
    els.feed = $("#feed");
    els.roleTabs = $("#roleTabs");
    els.rolePanel = $("#rolePanel");
    els.roleMode = $("#roleMode");
    els.stepCount = $("#stepCount");
    els.stepTime = $("#stepTime");
    els.playBtn = $("#playBtn");
    els.prevBtn = $("#prevBtn");
    els.nextBtn = $("#nextBtn");
    els.restartBtn = $("#restartBtn");
    els.soundBtn = $("#soundBtn");
    els.consentTable = $("#consentTable");
    els.consentCount = $("#consentCount");
    els.auditLine = $("#auditLine");
  }

  function bind() {
    els.playBtn.addEventListener("click", play);
    els.nextBtn.addEventListener("click", nextStep);
    els.prevBtn.addEventListener("click", prevStep);
    els.restartBtn.addEventListener("click", restart);
    els.soundBtn.addEventListener("click", function () { audio.toggle(); });

    els.tasksPanel.addEventListener("click", function (e) {
      if (e.target.closest("#taskAddBtn")) {
        sim.taskFormOpen = !sim.taskFormOpen;
        renderTasks(buildState());
        if (sim.taskFormOpen) {
          var input = $("#taskTitleInput");
          if (input) input.focus();
        }
        return;
      }
      var rm = e.target.closest("[data-task-remove]");
      if (rm) {
        sim.customTasks = sim.customTasks.filter(function (t) {
          return t.id !== rm.getAttribute("data-task-remove");
        });
        renderTasks(buildState());
      }
    });

    els.tasksPanel.addEventListener("submit", function (e) {
      if (!e.target.matches("#taskForm")) return;
      e.preventDefault();
      var titleEl = $("#taskTitleInput");
      var ownerEl = $("#taskOwnerInput");
      var title = (titleEl.value || "").trim();
      if (!title) { titleEl.focus(); return; }
      sim.customTasks.push({
        id: "custom_" + Date.now().toString(36),
        title: title.slice(0, 60),
        owner: ((ownerEl.value || "").trim() || "You").slice(0, 24),
        due: "Today",
        status: "open",
        note: "Added by you",
        custom: true
      });
      sim.taskFormOpen = false;
      renderTasks(buildState());
    });

    document.addEventListener("loop:langchange", function () {
      updateControls();
      audio.sync();
    });

    $$(".mode-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-mode"));
      });
    });

    els.scrubber.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-step]");
      if (!btn) return;
      pause();
      sim.current = parseInt(btn.getAttribute("data-step"), 10);
      render({ animate: false });
    });

    els.roleTabs.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-role]");
      if (!btn) return;
      sim.role = btn.getAttribute("data-role");
      renderRole(buildState());
    });

    els.roleTabs.addEventListener("keydown", function (e) {
      if (["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(e.key) === -1) return;
      var tabs = $$("button[data-role]", els.roleTabs);
      var i = tabs.indexOf(document.activeElement);
      if (i === -1) return;
      e.preventDefault();
      var next = e.key === "Home" ? 0
        : e.key === "End" ? tabs.length - 1
        : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });

    els.consentTable.addEventListener("change", onConsentChange);

    $$("[data-start-demo]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        setMode("loop");
        var demo = document.getElementById("demo");
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (demo) demo.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        window.setTimeout(play, reduced ? 80 : 700);
      });
    });

    window.addEventListener("scroll", function () {
      els.header.classList.toggle("scrolled", window.scrollY > 14);
    }, { passive: true });
  }

  function initReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    var targets = $$(
      ".section-head, .problem-card, .assumption-panel, .compare, .loop-step, .principle-strip, " +
      ".consent-card, .mini-card, .escalation-copy, .ladder-item, .guard-card, .arch, " +
      ".decisions, .code-card, .footer-cta"
    );
    targets.forEach(function (el) { el.classList.add("reveal"); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    targets.forEach(function (el) { io.observe(el); });
  }

  function init() {
    cache();
    audio.load();
    audio.sync();
    renderConsent();
    bind();
    render({ animate: false });
    initReveal();
    els.header.classList.toggle("scrolled", window.scrollY > 14);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
