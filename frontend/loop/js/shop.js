/* ============================================================
   Loop — care shop + consult drawer
   Local-first: works offline with labelled snapshots, upgrades to
   live Olostep checks when the API is reachable.
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.LOOP_SHOP;
  if (!DATA) return;

  var MEDICINES = DATA.MEDICINES;
  var byId = {};
  MEDICINES.forEach(function (m) { byId[m.id] = m; });

  var STORAGE_KEY = "loop.consult.v1";
  var API_BASE = (function () {
    try {
      var qs = new URLSearchParams(window.location.search);
      var fromQuery = qs.get("api");
      if (fromQuery) return fromQuery.replace(/\/$/, "");
    } catch (e) { /* older browsers */ }
    if (typeof window.LOOP_API_BASE === "string") return window.LOOP_API_BASE.replace(/\/$/, "");
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return window.location.origin;
    }
    return "";
  })();

  var consult = loadConsult();
  var currentFilter = "all";
  var els = {};
  var lastFocus = null;
  var toastTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function t(key, vars) {
    return window.LOOP_I18N ? window.LOOP_I18N.t(key, vars) : key;
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(n) {
    try { return "₹" + Number(n).toLocaleString("en-IN"); }
    catch (e) { return "₹" + n; }
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); }
    catch (e) { return ""; }
  }

  /* ---------- state ---------- */

  function loadConsult() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (it) {
        return it && byId[it.id] && it.qty > 0;
      }).map(function (it) { return { id: it.id, qty: Math.min(9, it.qty | 0) }; });
    } catch (e) { return []; }
  }

  function saveConsult() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consult)); }
    catch (e) { /* private mode / file:// */ }
  }

  function itemCount() {
    return consult.reduce(function (n, it) { return n + it.qty; }, 0);
  }

  function consultTotal() {
    return consult.reduce(function (n, it) {
      return n + (byId[it.id] ? byId[it.id].price * it.qty : 0);
    }, 0);
  }

  function inConsult(id) {
    return consult.some(function (it) { return it.id === id; });
  }

  /* ---------- toast ---------- */

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("is-visible");
    }, 2400);
  }

  /* ---------- products ---------- */

  function productCard(m) {
    var added = inConsult(m.id);
    return '<article class="product-card" data-category="' + esc(m.category) + '" data-product="' + esc(m.id) + '">' +
      '<div class="product-media">' +
        '<span class="product-tag">' + esc(m.tag) + '</span>' +
        '<img src="' + esc(m.img) + '" alt="' + esc(m.alt || m.name) + '" loading="lazy">' +
        '<button class="product-check" type="button" data-check="' + esc(m.id) + '" aria-label="' + esc(t("shop.check")) + " " + esc(m.name) + '">' +
          '<svg class="icon"><use href="#i-search"/></svg><span>' + esc(t("shop.check")) + '</span>' +
        '</button>' +
      '</div>' +
      '<div class="product-body">' +
        '<div class="product-title-row"><h4>' + esc(m.name) + '</h4><span class="product-price">' + money(m.price) + '</span></div>' +
        '<p class="product-meta">' + esc(m.brand) + ' · ' + esc(m.form) + '</p>' +
        '<button class="btn-add' + (added ? " is-added" : "") + '" type="button" data-add="' + esc(m.id) + '">' +
          '<svg class="icon"><use href="#i-' + (added ? "check" : "plus") + '"/></svg>' +
          esc(t(added ? "shop.inConsult" : "shop.addToConsult")) +
        '</button>' +
      '</div>' +
    '</article>';
  }

  function renderProducts() {
    els.grid.innerHTML = MEDICINES.map(productCard).join("");
    applyFilter(currentFilter);
  }

  function applyFilter(filter) {
    currentFilter = filter;
    var shown = 0;
    $$(".product-card", els.grid).forEach(function (card) {
      var match = filter === "all" || card.getAttribute("data-category") === filter;
      card.hidden = !match;
      if (match) shown++;
    });
    $$(".shop-chip").forEach(function (chip) {
      var active = chip.getAttribute("data-shop-filter") === filter;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (els.productCount) {
      els.productCount.textContent = t(shown === 1 ? "shop.item" : "shop.items", { n: shown });
    }
  }

  /* ---------- consult drawer ---------- */

  function setCounts() {
    var n = itemCount();
    $$("[data-consult-count]").forEach(function (el) {
      el.textContent = n;
      el.hidden = n === 0;
    });
  }

  function renderConsult() {
    if (!els.items) return;
    if (!consult.length) {
      els.empty.hidden = false;
      els.items.innerHTML = "";
    } else {
      els.empty.hidden = true;
      els.items.innerHTML = consult.map(function (it) {
        var m = byId[it.id];
        return '<div class="consult-item" data-item="' + esc(m.id) + '">' +
          '<img class="consult-thumb" src="' + esc(m.img) + '" alt="">' +
          '<div class="consult-item-main">' +
            '<strong>' + esc(m.name) + '</strong>' +
            '<span>' + esc(m.form) + ' · ' + money(m.price) + '</span>' +
          '</div>' +
          '<div class="qty" role="group" aria-label="' + esc(m.name) + '">' +
            '<button type="button" data-qty="-1" data-id="' + esc(m.id) + '" aria-label="' + esc(t("shop.qtyLess", { name: m.name })) + '">' +
              '<svg class="icon"><use href="#i-minus"/></svg></button>' +
            '<span aria-live="polite">' + it.qty + '</span>' +
            '<button type="button" data-qty="1" data-id="' + esc(m.id) + '" aria-label="' + esc(t("shop.qtyMore", { name: m.name })) + '">' +
              '<svg class="icon"><use href="#i-plus"/></svg></button>' +
          '</div>' +
        '</div>';
      }).join("");
    }
    els.total.textContent = money(consultTotal());
    els.send.disabled = consult.length === 0;
    setCounts();
    saveConsult();
  }

  function openConsult() {
    lastFocus = document.activeElement;
    els.drawer.classList.add("is-open");
    els.drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("consult-open");
    renderConsult();
    window.setTimeout(function () { els.close.focus(); }, 40);
  }

  function closeConsult() {
    els.drawer.classList.remove("is-open");
    document.body.classList.remove("consult-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    els.drawer.setAttribute("aria-hidden", "true");
  }

  function addToConsult(id) {
    var m = byId[id];
    if (!m) return;
    var existing = consult.filter(function (it) { return it.id === id; })[0];
    if (existing) existing.qty = Math.min(9, existing.qty + 1);
    else consult.push({ id: id, qty: 1 });
    els.success.hidden = true;
    renderConsult();
    renderProducts();
    toast(t("shop.addedToast", { name: m.name }));
  }

  function changeQty(id, delta) {
    var it = consult.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    it.qty += delta;
    if (it.qty <= 0) consult = consult.filter(function (x) { return x.id !== id; });
    els.success.hidden = true;
    renderConsult();
    renderProducts();
  }

  /* ---------- Olostep availability + credits ---------- */

  var lastCredits = null;

  function renderCredits(d) {
    lastCredits = d;
    var text;
    if (!d) text = t("shop.creditsUnavailable");
    else if (!d.estimated_total && !d.charged_total) text = t("shop.creditsNone");
    else text = t("shop.creditsLine", { est: d.estimated_total, charged: d.charged_total });
    if (els.credits) els.credits.textContent = text;
    if (els.careCredits) els.careCredits.textContent = text;
  }

  function loadCredits() {
    if (!API_BASE) { renderCredits(null); return; }
    window.fetch(API_BASE + "/api/shop/credits")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(renderCredits)
      .catch(function () { renderCredits(null); });
  }

  function renderCheck(m, d, target) {
    var el = target || els.result;
    var host = hostOf(d.source_url);
    var badge = d.fallback
      ? '<span class="pill pill-amber">' + esc(t("shop.snapshot")) + '</span>'
      : '<span class="pill pill-green">' + esc(t("shop.verifiedLive")) + '</span>';
    var meta = [];
    if (host) meta.push(host);
    if (d.credits) meta.push(t("shop.credits", { n: d.credits }));
    meta.push(t(d.fallback ? "shop.fallbackReceipt" : "shop.liveReceipt"));

    el.innerHTML = '<div class="olostep-card">' +
      '<div class="olostep-card-top"><strong>' + esc(m.name) + '</strong>' + badge + '</div>' +
      '<p class="olostep-excerpt">' + esc(d.excerpt || t("shop.noExcerpt")) + '</p>' +
      '<div class="olostep-meta">' + meta.map(function (x) {
        return '<span>' + esc(x) + '</span>';
      }).join("") + '</div>' +
    '</div>';
  }

  function localSnapshot(m, target) {
    renderCheck(m, {
      fallback: true,
      source_url: m.snapshot.url,
      excerpt: m.snapshot.excerpt,
      credits: 0
    }, target);
  }

  function checkAvailability(id, target) {
    var m = byId[id];
    var resultEl = target || els.result;
    if (!m || resultEl.getAttribute("data-busy") === "1") return;
    resultEl.setAttribute("data-busy", "1");
    resultEl.innerHTML = '<span class="olostep-loading"><span class="spinner" aria-hidden="true"></span>' +
      esc(t("shop.checking", { name: m.name })) + '</span>';

    if (!API_BASE) {
      window.setTimeout(function () {
        resultEl.removeAttribute("data-busy");
        localSnapshot(m, resultEl);
      }, 450);
      return;
    }

    window.fetch(API_BASE + "/api/shop/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ medicine_id: id })
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      resultEl.removeAttribute("data-busy");
      renderCheck(m, data, resultEl);
      loadCredits();
    }).catch(function () {
      resultEl.removeAttribute("data-busy");
      localSnapshot(m, resultEl);
    });
  }

  /* ---------- send consult ---------- */

  function sendConsult() {
    if (!consult.length) return;
    var payload = {
      items: consult.map(function (it) { return { medicine_id: it.id, qty: it.qty }; }),
      note: els.note ? els.note.value.trim() : "",
      member_id: "m_rao"
    };
    els.send.disabled = true;
    els.send.classList.add("is-busy");

    function done(res) {
      els.send.classList.remove("is-busy");
      els.success.hidden = false;
      els.success.innerHTML = '<svg class="icon"><use href="#i-check"/></svg><div><strong>' +
        esc(t("consult.sentTitle", { id: res.id })) + '</strong><span>' +
        esc(t(res.demo ? "consult.sentDemo" : "consult.sentLive")) + '</span></div>';
      consult = [];
      renderConsult();
      renderProducts();
      if (els.note) els.note.value = "";
      els.send.disabled = true;
    }

    if (!API_BASE) {
      window.setTimeout(function () { done({ id: "consult_demo", demo: true }); }, 500);
      return;
    }

    window.fetch(API_BASE + "/api/shop/consult", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(done).catch(function () {
      done({ id: "consult_demo", demo: true });
    });
  }

  /* ---------- init ---------- */

  function cache() {
    els.grid = $("#productGrid");
    els.productCount = $("#productCount");
    els.drawer = $("#consultDrawer");
    els.panel = $(".consult-panel", els.drawer);
    els.close = $(".consult-close", els.drawer);
    els.empty = $("#consultEmpty");
    els.items = $("#consultItems");
    els.total = $("#consultTotal");
    els.send = $("#consultSend");
    els.success = $("#consultSuccess");
    els.note = $("#consultNote");
    els.result = $("#olostepResult");
    els.credits = $("#olostepCredits");
    els.careCredits = $("#careCredits");
    els.careCheck = $("#careCheck");
    els.careResult = $("#careOlostepResult");
    els.toast = $("#shopToast");
  }

  function bind() {
    $$("[data-open-consult]").forEach(function (el) {
      el.addEventListener("click", openConsult);
    });
    $$("[data-close-consult]").forEach(function (el) {
      el.addEventListener("click", closeConsult);
    });

    $$(".shop-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyFilter(chip.getAttribute("data-shop-filter"));
      });
    });

    document.addEventListener("click", function (e) {
      var add = e.target.closest("[data-add]");
      if (add) { addToConsult(add.getAttribute("data-add")); return; }
      var check = e.target.closest("[data-check]");
      if (check) checkAvailability(check.getAttribute("data-check"));
    });

    els.drawer.addEventListener("click", function (e) {
      var qty = e.target.closest("[data-qty]");
      if (qty) changeQty(qty.getAttribute("data-id"), parseInt(qty.getAttribute("data-qty"), 10));
    });

    els.send.addEventListener("click", sendConsult);

    if (els.careCheck) {
      els.careCheck.addEventListener("click", function () {
        checkAvailability(els.careCheck.getAttribute("data-medicine"), els.careResult);
      });
    }

    document.addEventListener("loop:langchange", function () {
      renderProducts();
      renderConsult();
      renderCredits(lastCredits);
    });

    els.panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeConsult(); return; }
      if (e.key !== "Tab") return;
      var focusables = $$(
        'button:not([disabled]), [href], input, textarea, select, summary, [tabindex]:not([tabindex="-1"])',
        els.panel
      ).filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function init() {
    cache();
    renderProducts();
    renderConsult();
    bind();
    loadCredits();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
