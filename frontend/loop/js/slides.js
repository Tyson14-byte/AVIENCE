/* ============================================================
   Loop — slide view controller
   Turns the page into a horizontal, snap-scrolling deck where each
   top-level section is one slide. Preference is remembered.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "loop.slides.v2";
  var LABELS = {
    hero: "Home",
    problem: "Problem",
    how: "The loop",
    stories: "Stories",
    demo: "Consult",
    shop: "Shop",
    agent: "Helper",
    privacy: "Privacy",
    "care-nearby": "Care nearby",
    care: "Care",
    footer: "End"
  };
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
    try { return window.localStorage.getItem(KEY) !== "off"; }
    catch (e) { return true; }
  }

  function save(on) {
    try { window.localStorage.setItem(KEY, on ? "on" : "off"); }
    catch (e) { /* ignore */ }
  }

  function isOn() { return root.classList.contains("slide-mode"); }

  function collect() {
    if (!track) { slides = []; return; }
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
    var left = slides[i].offsetLeft;
    var farJump = Math.abs(i - index) > 1;
    try {
      track.scrollTo({ left: left, behavior: smooth === false || farJump ? "auto" : "smooth" });
    } catch (e) {
      track.scrollLeft = left;
    }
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

  var navLinks = [];
  var lastReportedIndex = -1;

  function cacheNav() {
    navLinks = $$(".nav-links a").map(function (a) {
      var target = null;
      try { target = document.querySelector(a.getAttribute("href") || ""); }
      catch (e) { /* invalid selector */ }
      return { el: a, target: target };
    });
  }

  function update(force) {
    if (!slides.length) return;
    var next = currentIndex();
    if (!force && next === lastReportedIndex) return;
    index = next;
    lastReportedIndex = next;
    if (counter) {
      var cur = slides[index];
      var key = cur.id || (index === 0 ? "hero" : "");
      var label = LABELS[key] || "";
      counter.textContent = String(index + 1).padStart(2, "0") + " / " +
        String(slides.length).padStart(2, "0") + (label ? " · " + label : "");
    }
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === slides.length - 1;
    var on = isOn();
    var activeSlide = slides[index];
    navLinks.forEach(function (item) {
      item.el.classList.toggle("is-current", on && item.target === activeSlide);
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
    if (!track) return;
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      var tag = (t && t.tagName ? t.tagName : "").toLowerCase();
      if (["input", "textarea", "select", "button", "a", "summary"].indexOf(tag) !== -1) return;
      if (t && t.closest && t.closest("#roleTabs, .scrubber, [contenteditable]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(index - 1); }
    });

    document.addEventListener("click", function (e) {
      if (!isOn()) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      var target = null;
      try { target = document.querySelector(href); }
      catch (err) { return; }
      var i = slides.indexOf(target);
      var scrollInside = false;
      if (href === "#top") {
        i = 0;
      } else if (i === -1 && target) {
        // Anchor points inside a slide (e.g. #careMap inside #care): switch to that slide and scroll to it.
        for (var s = 0; s < slides.length; s++) {
          if (slides[s].contains(target)) {
            i = s;
            scrollInside = true;
            break;
          }
        }
      }
      if (i === -1) return;
      e.preventDefault();
      goTo(i);
      if (scrollInside) {
        window.setTimeout(function () {
          try { target.scrollIntoView({ behavior: "smooth", block: "center" }); }
          catch (err) { target.scrollIntoView(); }
        }, i === index ? 20 : 380);
      }
      if (window.history.replaceState) {
        window.history.replaceState(null, "", href === "#top" ? window.location.pathname : href);
      }
    });

    // Support horizontal wheel/trackpad scrolling and Shift+wheel on desktop.
    var wheelLock = false;
    track.addEventListener("wheel", function (e) {
      if (!isOn()) return;
      var slide = slides[index];
      if (!slide) return;
      if (e.target && e.target.closest && e.target.closest(".feed, .updates-list, .table-scroll, .consent-scroll, .care-results, .guide-log, .consult-body")) return;
      if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
        return;
      }
      // If a short slide has no vertical scroll range, convert a vertical wheel flick into one horizontal slide step.
      var canScrollVert = slide.scrollHeight > slide.clientHeight + 2;
      if (!canScrollVert && Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 12) {
        e.preventDefault();
        if (wheelLock) return;
        wheelLock = true;
        goTo(index + (e.deltaY > 0 ? 1 : -1));
        window.setTimeout(function () { wheelLock = false; }, 450);
      }
    }, { passive: false });

    window.addEventListener("resize", function () {
      setTop();
      if (isOn()) {
        goTo(index, false);
        update(true);
      }
    });
    document.addEventListener("loop:langchange", setTop);
  }

  // Escalation + guardrails are part of Privacy & safety, not standalone
  // slides: fold their content into #privacy (wrappers keep the
  // #escalation / #guardrails anchors working inside that slide).
  function mergeSafetySections() {
    var main = $("#main");
    if (!main) return;
    var privacy = main.querySelector("#privacy");
    if (!privacy) return;
    var target = privacy.querySelector(".container") || privacy;
    ["escalation", "guardrails"].forEach(function (id) {
      var s = null;
      Array.prototype.slice.call(main.children).forEach(function (el) {
        if (el.id === id) s = el;
      });
      if (!s) return;
      if (id === "escalation") { s.remove(); return; }
      var wrap = document.createElement("div");
      wrap.id = id;
      var src = s.querySelector(".container") || s;
      Array.prototype.slice.call(src.childNodes).forEach(function (n) {
        wrap.appendChild(n);
      });
      target.appendChild(wrap);
      s.remove();
    });
  }

  function init() {
    track = $("#main");
    toggle = $("#slideToggle");
    if (!track || !toggle) return;
    mergeSafetySections();
    collect();
    cacheNav();
    buildControls();
    bind();
    setTop();
    if (stored()) enable(true);
    update(true);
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
