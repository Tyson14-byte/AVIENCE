/* ============================================================
   Loop — slide view controller
   Turns the page into a horizontal, snap-scrolling deck where each
   top-level section is one slide. Preference is remembered.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "loop.slides";
  var root = document.documentElement;
  var track = null;
  var toggle = null;
  var slides = [];
  var prevBtn = null;
  var nextBtn = null;
  var counter = null;
  var index = 0;
  var raf = null;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function stored() {
    try { return window.localStorage.getItem(KEY) === "on"; }
    catch (e) { return false; }
  }

  function save(on) {
    try { window.localStorage.setItem(KEY, on ? "on" : "off"); }
    catch (e) { /* ignore */ }
  }

  function isOn() { return root.classList.contains("slide-mode"); }

  function collect() {
    slides = Array.prototype.slice.call(track.children).filter(function (el) {
      return el.matches("section, footer");
    });
  }

  function setTop() {
    var header = $(".site-header");
    root.style.setProperty("--slide-top", (header ? header.offsetHeight : 74) + "px");
  }

  function currentIndex() {
    var mid = track.scrollLeft + track.clientWidth / 2;
    var best = 0;
    var bestDist = Infinity;
    slides.forEach(function (el, i) {
      var center = el.offsetLeft + el.offsetWidth / 2;
      var dist = Math.abs(center - mid);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    return best;
  }

  function goTo(i, smooth) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (!slides[i]) return;
    track.scrollTo({ left: slides[i].offsetLeft, behavior: smooth === false ? "auto" : "smooth" });
  }

  function goToId(id, smooth) {
    if (!track) return false;
    var target = null;
    try { target = document.getElementById(id); } catch (e) { return false; }
    var i = slides.indexOf(target);
    if (id === "top") i = 0;
    if (i === -1) return false;
    goTo(i, smooth);
    return true;
  }

  function update() {
    if (!slides.length) return;
    index = currentIndex();
    if (counter) {
      counter.textContent = String(index + 1).padStart(2, "0") + " / " +
        String(slides.length).padStart(2, "0");
    }
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === slides.length - 1;
    $$(".nav-links a").forEach(function (a) {
      var target = null;
      try { target = document.querySelector(a.getAttribute("href") || ""); }
      catch (e) { /* invalid selector */ }
      a.classList.toggle("is-current", isOn() && target === slides[index]);
    });
  }

  function nearestSection() {
    var y = window.scrollY || 0;
    var current = 0;
    slides.forEach(function (el, i) {
      if (el.offsetTop <= y + 20) current = i;
    });
    return current;
  }

  function enable(on) {
    var startAt = 0;
    if (on && !isOn()) startAt = nearestSection();

    root.classList.toggle("slide-mode", on);
    if (toggle) {
      toggle.setAttribute("aria-pressed", on ? "true" : "false");
      toggle.classList.toggle("is-active", on);
    }
    save(on);
    setTop();

    if (on) {
      collect();
      // Ensure reveal-animated cards are visible inside horizontal snap slides.
      $$(".reveal").forEach(function (el) { el.classList.add("in"); });
      window.setTimeout(function () {
        var hash = null;
        try { hash = window.location.hash ? document.querySelector(window.location.hash) : null; }
        catch (e) { hash = null; }
        var target = slides.indexOf(hash);
        goTo(target !== -1 ? target : startAt, false);
        update();
      }, 60);
    } else {
      var target = slides[index];
      window.setTimeout(function () {
        if (!target) return;
        var y = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, y);
      }, 40);
      update();
    }
  }

  function buildControls() {
    var wrap = document.createElement("div");
    wrap.className = "slide-controls";
    wrap.innerHTML =
      '<button class="prev" type="button" id="slidePrev" aria-label="Previous section">' +
        '<svg class="icon"><use href="#i-arrow"/></svg></button>' +
      '<span class="slide-counter" id="slideCounter">01 / ' + String(slides.length || 1).padStart(2, "0") + '</span>' +
      '<button class="next" type="button" id="slideNext" aria-label="Next section">' +
        '<svg class="icon"><use href="#i-arrow"/></svg></button>';
    document.body.appendChild(wrap);
    prevBtn = $("#slidePrev");
    nextBtn = $("#slideNext");
    counter = $("#slideCounter");
    prevBtn.addEventListener("click", function () { goTo(index - 1); });
    nextBtn.addEventListener("click", function () { goTo(index + 1); });
  }

  function bind() {
    toggle.addEventListener("click", function () { enable(!isOn()); });

    track.addEventListener("scroll", function () {
      if (!isOn()) return;
      if (raf) window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(update);
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (!isOn()) return;
      var tag = (e.target.tagName || "").toLowerCase();
      if (["input", "textarea", "select", "button", "a", "summary"].indexOf(tag) !== -1) return;
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(index - 1); }
    });

    document.addEventListener("click", function (e) {
      if (!isOn()) return;
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      var target = null;
      try { target = document.querySelector(href); }
      catch (err) { return; }
      var i = slides.indexOf(target);
      if (href === "#top") i = 0;
      if (i === -1) return;
      e.preventDefault();
      goTo(i);
      if (window.history.replaceState) {
        window.history.replaceState(null, "", href === "#top" ? window.location.pathname : href);
      }
    });

    window.addEventListener("resize", setTop);
    document.addEventListener("loop:langchange", setTop);
  }

  function init() {
    track = $("#main");
    toggle = $("#slideToggle");
    if (!track || !toggle) return;
    collect();
    buildControls();
    bind();
    setTop();
    if (stored()) enable(true);
    update();
  }

  window.LoopSlides = {
    goToId: goToId,
    isOn: isOn,
    enable: enable
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
