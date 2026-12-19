/* ============================================================
   Loop: "Find care nearby" (Olostep-backed when the
   backend is connected at the same origin; labelled demo
   snapshots when running as a static page, e.g. GitHub Pages).

   Privacy: the request to the backend carries only the
   category + locality. The person's name, condition, medicines
   and phone are never sent to Olostep (enforced server-side
   by the PII guard as well).
   ============================================================ */
(function () {
  "use strict";

  var LOCALITY = "Kothrud, Pune";

  function isHi() {
    return !!(window.LoopI18n && window.LoopI18n.lang() === "hi");
  }
  var KIND_HI = { pharmacy: "दवा", clinic: "डॉक्टर / क्लिनिक", hospital: "अस्पताल" };

  function applyI18n() {
    if (window.LoopI18n) window.LoopI18n.applyStatic();
  }

  // Mirror of the backend's seeded demo snapshots (fallback-labelled).
  var FALLBACK = {
    pharmacy: [
      {
        name: "Apollo Pharmacy — Kothrud",
        phone: "+91-20-6655-0101",
        address: "Paud Road, Kothrud, Pune",
        hours: "Open 09:00-21:00",
        verified: false, fallback: true,
        sources: [{ url: "https://www.apollopharmacy.in/" }]
      },
      {
        name: "MedPlus — Kothrud",
        phone: "+91-20-6655-0102",
        address: "Karve Road, Kothrud, Pune",
        hours: "Open 08:00-22:00",
        verified: false, fallback: true,
        sources: [{ url: "https://www.medplus.in/" }]
      }
    ],
    clinic: [
      {
        name: "GP Clinic listing — Kothrud (Practo)",
        phone: "+91-20-4890-0103",
        address: "Paud Road, Kothrud, Pune",
        hours: "Open 10:00-20:00",
        verified: false, fallback: true,
        sources: [{ url: "https://www.practo.com/" }]
      }
    ],
    hospital: [
      {
        name: "Manipal Hospitals — nearest to Kothrud",
        phone: "+91-20-4890-0104",
        address: "Baner, Pune, near Kothrud",
        hours: "Emergency open 24x7",
        verified: false, fallback: true,
        sources: [{ url: "https://www.manipalhospitals.com/" }]
      }
    ]
  };

  var LABELS = {
    pharmacy: { short: "medicine", button: "Medicine · pharmacy" },
    clinic: { short: "a doctor / clinic", button: "Doctor · clinic" },
    hospital: { short: "a hospital", button: "Emergency · hospital" }
  };

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function resultsEl() { return document.getElementById("careResults"); }

  function badgeFor(svc) {
    if (svc.fallback) return '<span class="care-badge demo">Demo snapshot</span>';
    if (svc.verified) return '<span class="care-badge verified">Verified via Olostep</span>';
    return '<span class="care-badge pending">Not yet verified</span>';
  }

  function cardHtml(svc) {
    var phone = svc.phone
      ? '<a class="care-phone" href="tel:' + esc(String(svc.phone).replace(/[^+\d]/g, "")) + '">' +
        esc(svc.phone) + "</a>"
      : '<span class="care-phone pending">Phone pending verification</span>';
    var source = (svc.sources && svc.sources[0] && svc.sources[0].url)
      ? '<a class="care-source" href="' + esc(svc.sources[0].url) + '" target="_blank" rel="noopener">Source</a>'
      : "";
    var missing = [];
    if (!svc.phone) missing.push("phone");
    if (!svc.hours) missing.push("hours");
    return '<article class="care-service">' +
      '<div class="care-service-top"><h4>' + esc(svc.name) + "</h4>" + badgeFor(svc) + "</div>" +
      '<p class="care-meta">' + phone +
      (svc.hours ? ' · <span>' + esc(svc.hours) + "</span>" : "") + "</p>" +
      (svc.address ? '<p class="care-meta subtle">' + esc(svc.address) + "</p>" : "") +
      (missing.length ? '<p class="care-meta warn">Still missing: ' + esc(missing.join(", ")) +
        ". Call to confirm before you go.</p>" : "") +
      (source ? '<p class="care-meta">' + source + "</p>" : "") +
      "</article>";
  }

  function renderServices(category, services, meta) {
    var el = resultsEl();
    if (!el) return;
    var head = '<p class="care-status">' + esc(meta) + "</p>";
    if (!services.length) {
      if (isHi()) {
        el.innerHTML = head +
          '<p class="care-empty">पास में ' + esc(KIND_HI[category] || category) +
          " के लिए अभी तक कोई सूची नहीं मिली। " +
          (category === "hospital"
            ? "वास्तविक आपात स्थिति में अभी <strong>112</strong> या <strong>108</strong> कॉल करें।"
            : "यदि यह तात्कालिक है, तो क्लिनिक को सीधे कॉल करें, या आपात स्थिति में 112 / 108।") +
          "</p>";
        applyI18n();
        return;
      }
      el.innerHTML = head +
        '<p class="care-empty">No listing returned for ' + esc(LABELS[category].short) +
        " near " + esc(LOCALITY) + ' yet. ' +
        (category === "hospital"
          ? "In a real emergency call <strong>112</strong> or <strong>108</strong> now."
          : "If this is urgent, call the clinic directly, or 112 / 108 in an emergency.") +
        "</p>";
      applyI18n();
      return;
    }
    el.innerHTML = head + services.slice(0, 3).map(cardHtml).join("");
    applyI18n();
  }

  function renderFallback(category, why) {
    var services = FALLBACK[category] || [];
    var meta = isHi()
      ? "लेबल वाले डेमो स्नैपशॉट दिखाए जा रहे हैं (बैकएंड कनेक्ट होने पर लाइव Olostep परिणाम मिलेगा)।"
      : why + " Showing the labelled demo snapshots instead. Connect the backend (Render) for live Olostep results.";
    renderServices(category, services, meta);
  }

  // Care buttons are silent by design: voice plays only during demo playback.

  function find(category) {
    var el = resultsEl();
    if (!el) return;
    var label = LABELS[category] || LABELS.pharmacy;
    var apiUrl = window.LOOP_API ? window.LOOP_API.url("/api/care-graph/discover") : "";
    if (!apiUrl) {
      renderFallback(category, "Running in static demo mode (no live API connected).");
      return;
    }
    el.innerHTML = '<p class="care-status">Finding ' + esc(label.short) +
      " near " + esc(LOCALITY) + "…</p>";

    fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Demo actor for this prototype site (same frozen member ids as the API).
        "X-Member-Id": "m_coord"
      },
      body: JSON.stringify({ category: category, locality: LOCALITY })
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("backend " + resp.status);
        return resp.json();
      })
      .then(function (data) {
        var services = data.services || [];
        if (!services.length) {
          renderFallback(category, "No live listing returned for " + label.short + " near " + LOCALITY + " yet.");
          return;
        }
        var meta;
        if (isHi()) {
          meta = data.fallback
            ? "Olostep पर अभी कोई लाइव कुंजी नहीं है। ये लेबल वाले डेमो स्नैपशॉट हैं।"
            : "आस-पास के लिए लाइव Olostep परिणाम · खोज दर्ज की गई।";
          if (data.call_id) meta += " कॉल " + data.call_id + "।";
        } else {
          meta = data.fallback
            ? "Olostep has no live key on the server yet. These are labelled demo snapshots (fallback), nothing fabricated."
            : "Live Olostep results for " + LOCALITY + " · lookup logged (credits on the API panel).";
          if (data.call_id) meta += " Call " + data.call_id + ".";
        }
        renderServices(category, services, meta);
      })
      .catch(function () {
        renderFallback(category, "The API backend isn't reachable from this page.");
      });
  }

  function init() {
    document.querySelectorAll("[data-care-category]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        find(btn.getAttribute("data-care-category"));
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
