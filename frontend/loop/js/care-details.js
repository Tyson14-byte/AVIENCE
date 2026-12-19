/* ============================================================
   Loop: current care card.
   Shows the older adult's current medicines, prescription,
   current doctor (name + phone) and hospital, with a map of
   the hospital. Loaded from GET /api/care-details (health
   scope gated server-side) when the backend is connected;
   the same seeded demo details are shown on the static page.
   Doctor/hospital come from the Olostep care graph and are
   badged demo-snapshot until a live key verifies them.
   ============================================================ */
(function () {
  "use strict";

  var ELDER_ID = "m_iyer";

  var FALLBACK = {
    medicines: [
      { name: "Amlodipine 5 mg", schedule: "08:00", note: "with breakfast" },
      { name: "Lunch medicine", schedule: "13:00", note: "after lunch" }
    ],
    prescription: {
      prescriber: "Dr. Nair, GP",
      date: "12 Nov 2026",
      summary: "Prescribed by Dr. Nair, GP · Last prescription 12 Nov 2026"
    },
    doctor: {
      name: "GP Clinic listing — Kothrud (Practo)",
      phone: "+91-20-4890-0103",
      address: "Paud Road, Kothrud, Pune",
      hours: "Open 10:00-20:00",
      verified: false, fallback: true,
      sources: [{ url: "https://www.practo.com/" }]
    },
    hospital: {
      name: "Manipal Hospitals — nearest to Kothrud",
      phone: "+91-20-4890-0104",
      address: "Baner, Pune, near Kothrud",
      hours: "Emergency open 24x7",
      verified: false, fallback: true,
      sources: [{ url: "https://www.manipalhospitals.com/" }]
    }
  };

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function badgeFor(svc) {
    if (!svc) return "";
    if (svc.fallback) return '<span class="care-badge demo">Demo snapshot</span>';
    if (svc.verified) return '<span class="care-badge verified">Verified via Olostep</span>';
    return '<span class="care-badge pending">Not yet verified</span>';
  }

  function personHtml(svc, emptyText) {
    if (!svc) return '<p class="care-empty pending">' + esc(emptyText) + "</p>";
    var phone = svc.phone
      ? '<a class="care-phone" href="tel:' + esc(String(svc.phone).replace(/[^+\d]/g, "")) + '">' +
        esc(svc.phone) + "</a>"
      : '<span class="care-phone pending">Phone pending verification</span>';
    var source = (svc.sources && svc.sources[0] && svc.sources[0].url)
      ? '<a class="care-source" href="' + esc(svc.sources[0].url) + '" target="_blank" rel="noopener">Source</a>'
      : "";
    return '<article class="care-service">' +
      '<div class="care-service-top"><h4>' + esc(svc.name) + "</h4>" + badgeFor(svc) + "</div>" +
      '<p class="care-meta">' + phone +
      (svc.hours ? ' · <span>' + esc(svc.hours) + "</span>" : "") + "</p>" +
      (svc.address ? '<p class="care-meta subtle">' + esc(svc.address) + "</p>" : "") +
      (source ? '<p class="care-meta">' + source + "</p>" : "") +
      "</article>";
  }

  function render(data, live) {
    var meds = document.getElementById("careMedicines");
    var pres = document.getElementById("carePrescription");
    var doc = document.getElementById("careDoctor");
    var hosp = document.getElementById("careHospital");
    var status = document.getElementById("careDetailsStatus");
    if (!meds || !pres || !doc || !hosp) return;

    meds.innerHTML = (data.medicines || []).map(function (m) {
      return '<div class="med-row"><strong>' + esc(m.name) + "</strong>" +
        '<span>' + esc(m.schedule) + " · " + esc(m.note) + "</span></div>";
    }).join("");

    pres.textContent = (data.prescription && data.prescription.summary) || "";
    doc.innerHTML = personHtml(data.doctor, "No doctor listing yet.");
    hosp.innerHTML = personHtml(data.hospital, "No hospital listing yet.");

    if (!live && status) {
      status.textContent = "Showing demo care details on this page.";
    }
    if (window.LoopI18n) window.LoopI18n.applyStatic();
  }

  function bindMapLoader() {
    var btn = document.getElementById("loadCareMapBtn");
    var frame = document.getElementById("careMapFrame");
    if (!btn || !frame) return;
    btn.addEventListener("click", function () {
      var src = frame.getAttribute("data-map-src");
      if (!src) return;
      var iframe = document.createElement("iframe");
      iframe.title = "Map showing the hospital near Kothrud, Pune";
      iframe.src = src;
      iframe.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
      frame.innerHTML = "";
      frame.appendChild(iframe);
    });
  }

  function init() {
    bindMapLoader();
    if (!document.getElementById("careMedicines")) return;
    var apiUrl = window.LOOP_API ? window.LOOP_API.url("/api/care-details") : "";
    if (!apiUrl) { render(FALLBACK, false); return; }
    fetch(apiUrl, { headers: { "X-Member-Id": ELDER_ID } })
      .then(function (resp) {
        if (!resp.ok) throw new Error("care-details " + resp.status);
        return resp.json();
      })
      .then(function (data) { render(data, true); })
      .catch(function () { render(FALLBACK, false); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
