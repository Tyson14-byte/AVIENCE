/* ============================================================
   Loop: health tracker for the daily routine.
   Medicine and exercise entries are loaded from the API
   (GET /api/health-tracker, health-scope gated server-side)
   when the backend is connected; on the static page the
   same seeded demo entries are shown and tracked locally.
   Confirming an entry is silent (voice is playback only).
   ============================================================ */
(function () {
  "use strict";

  var ELDER_ID = "m_iyer"; // backend elder member

  var FALLBACK = [
    { id: "ht_med_0800", kind: "medicine", title: "Morning medicine", detail: "BP tablet after breakfast, as prescribed", scheduled_at: "2026-12-19T08:00:00+05:30", status: "taken", confirmed_by: "m_iyer", confirmed_at: "2026-12-19T08:05:00+05:30" },
    { id: "ht_med_1300", kind: "medicine", title: "Lunch medicine", detail: "Tablet after lunch, as prescribed", scheduled_at: "2026-12-19T13:00:00+05:30", status: "scheduled", confirmed_by: null, confirmed_at: null },
    { id: "ht_ex_0730", kind: "exercise", title: "Morning walk", detail: "20-minute walk at a steady pace", scheduled_at: "2026-12-19T07:30:00+05:30", status: "taken", confirmed_by: "m_iyer", confirmed_at: "2026-12-19T07:45:00+05:30" },
    { id: "ht_ex_1700", kind: "exercise", title: "Physio exercises", detail: "Chair exercises, 10 minutes", scheduled_at: "2026-12-19T17:00:00+05:30", status: "scheduled", confirmed_by: null, confirmed_at: null }
  ];

  var entries = [];
  var backendLive = false;
  var currentDay = 0;

  var WEEK_FALLBACK = [
    { day: "Mon", medicine: "taken", exercise: "taken" },
    { day: "Tue", medicine: "taken", exercise: "missed" },
    { day: "Wed", medicine: "missed", exercise: "missed" },
    { day: "Thu", medicine: "missed", exercise: "missed" },
    { day: "Fri", medicine: "taken", exercise: "taken" },
    { day: "Sat", medicine: "taken", exercise: "taken" },
    { day: "Sun", medicine: "taken", exercise: "taken" }
  ];

  function weekData() {
    var w = window.LOOP_DATA && window.LOOP_DATA.HEALTH_WEEK;
    return (w && w.length === 7) ? w : WEEK_FALLBACK;
  }

  function mark(status) {
    return status === "taken"
      ? '<span class="hw-ok">✓</span>'
      : '<span class="hw-bad">✕</span>';
  }

  function renderWeek() {
    var grid = document.getElementById("healthWeekGrid");
    if (!grid) return;
    grid.innerHTML = weekData().map(function (d, i) {
      return '<div class="health-day' + (i === currentDay ? " is-today" : "") + '">' +
        '<span class="hw-day">' + esc(d.day) + "</span>" +
        '<span class="hw-row"><span>Med</span>' + mark(d.medicine) + "</span>" +
        '<span class="hw-row"><span>Ex</span>' + mark(d.exercise) + "</span>" +
        "</div>";
    }).join("");
  }

  window.LoopHealthTracker = {
    setDay: function (day) {
      currentDay = day;
      renderWeek();
    }
  };

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function timeOf(iso) {
    return iso && iso.length >= 16 ? iso.slice(11, 16) : "";
  }

  function entryHtml(e) {
    var taken = e.status === "taken";
    return '<div class="health-entry' + (taken ? " is-taken" : "") + '">' +
      '<span class="health-time mono">' + esc(timeOf(e.scheduled_at)) + "</span>" +
      '<div class="health-entry-main"><strong>' + esc(e.title) + "</strong>" +
      '<span>' + esc(e.detail) + "</span></div>" +
      (taken
        ? '<span class="pill pill-dark-green">Taken</span>'
        : '<button type="button" class="health-btn" data-health-checkin="' + esc(e.id) +
          '" data-kind="' + esc(e.kind) + '">Mark taken</button>') +
      "</div>";
  }

  function progressHtml(kind) {
    var ofKind = entries.filter(function (e) { return e.kind === kind; });
    var done = ofKind.filter(function (e) { return e.status === "taken"; }).length;
    var pct = ofKind.length ? Math.round(done / ofKind.length * 100) : 0;
    return '<div class="health-progress"><span>' + done + " of " + ofKind.length +
      ' done</span><div class="health-bar"><span style="width:' + pct + '%"></span></div></div>';
  }

  function render(statusText) {
    var med = document.getElementById("healthMedicine");
    var ex = document.getElementById("healthExercise");
    var status = document.getElementById("healthStatus");
    if (!med || !ex) return;
    med.innerHTML = entries.filter(function (e) { return e.kind === "medicine"; }).map(entryHtml).join("") +
      progressHtml("medicine");
    ex.innerHTML = entries.filter(function (e) { return e.kind === "exercise"; }).map(entryHtml).join("") +
      progressHtml("exercise");
    if (status && statusText) status.textContent = statusText;
    if (window.LoopI18n) window.LoopI18n.applyStatic();
  }

  // Confirming is silent by design: voice plays only during demo playback.

  function findEntry(id) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === id) return entries[i];
    }
    return null;
  }

  function markTaken(entry, btn) {
    function applyLocal() {
      entry.status = "taken";
      entry.confirmed_by = ELDER_ID;
      render(backendLive
        ? "Confirmed. Loop shows the routine as up to date."
        : "Confirmed on this page (demo data).");
    }
    if (btn) { btn.disabled = true; btn.textContent = "Confirming…"; }
    if (!backendLive) { applyLocal(); return; }
    var checkInUrl = window.LOOP_API
      ? window.LOOP_API.url("/api/health-tracker/" + encodeURIComponent(entry.id) + "/check-in")
      : "";
    if (!checkInUrl) { applyLocal(); return; }
    fetch(checkInUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Member-Id": ELDER_ID },
      body: JSON.stringify({})
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("check-in " + resp.status);
        return resp.json();
      })
      .then(function (saved) {
        entry.status = saved.status || "taken";
        entry.confirmed_by = saved.confirmed_by || ELDER_ID;
        entry.confirmed_at = saved.confirmed_at || null;
        render("Confirmed with Loop.");
      })
      .catch(function () {
        backendLive = false;
        applyLocal();
      });
  }

  function init() {
    var card = document.getElementById("healthMedicine");
    if (!card) return;
    renderWeek();
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-health-checkin]") : null;
      if (!btn || btn.disabled) return;
      var entry = findEntry(btn.getAttribute("data-health-checkin"));
      if (entry && entry.status !== "taken") markTaken(entry, btn);
    });

    var trackerUrl = window.LOOP_API
      ? window.LOOP_API.url("/api/health-tracker?member_id=" + ELDER_ID)
      : "";
    if (!trackerUrl) {
      entries = JSON.parse(JSON.stringify(FALLBACK));
      backendLive = false;
      render("Demo tracker shown on this page. Connect the backend to sync confirmations.");
      return;
    }
    fetch(trackerUrl, {
      headers: { "X-Member-Id": ELDER_ID }
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("tracker " + resp.status);
        return resp.json();
      })
      .then(function (data) {
        entries = data.entries || [];
        backendLive = true;
        render("Today's routine, live from Loop. The older adult confirms each item themselves.");
      })
      .catch(function () {
        entries = JSON.parse(JSON.stringify(FALLBACK));
        backendLive = false;
        render("Demo tracker shown on this page. Connect the backend to sync confirmations.");
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
