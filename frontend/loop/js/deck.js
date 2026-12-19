/* ============================================================
   Loop: horizontal slide deck.
   The long page becomes slides (Hero, Problem, How it works,
   Demo, Privacy and safety, Footer=end).
   Top-nav buttons, arrows, keyboard and swipes slide
   horizontally; the URL hash stays the source of truth so
   deep links (#demo) and Back/Forward keep working.
   ============================================================ */
(function () {
  "use strict";

  var LABELS = {
    top: "Home",
    problem: "The problem",
    how: "How it works",
    demo: "Consult",
    privacy: "Privacy and safety",
    footer: "End"
  };

  // Privacy, escalation steps and safety limits are one slide for judges:
  // move the escalation and guardrails blocks into the privacy section.
  function mergeSafetySections(main) {
    var privacy = main.querySelector("#privacy");
    if (!privacy) return;
    var target = privacy.querySelector(".container") || privacy;
    ["escalation", "guardrails"].forEach(function (id) {
      var s = main.querySelector("#" + id);
      if (!s) return;
      var src = s.querySelector(".container") || s;
      Array.prototype.slice.call(src.childNodes).forEach(function (n) {
        target.appendChild(n);
      });
      s.remove();
    });
  }

  var track = null;
  var slides = [];
  var index = 0;
  var viewport = null;
  var prevBtn = null;
  var nextBtn = null;
  var counter = null;

  function slideId(el, i) {
    return el.id || el.getAttribute("data-deck-id") || (i === 0 ? "top" : "slide-" + i);
  }

  function indexForId(id) {
    for (var i = 0; i < slides.length; i++) {
      if (slides[i].id === id) return i;
    }
    return -1;
  }

  function apply(instant) {
    if (!track) return;
    if (instant) track.classList.add("no-transition");
    track.style.transform = "translateX(" + (-index * 100) + "%)";
    if (instant) {
      // Force reflow, then re-enable the transition for later moves.
      void track.offsetWidth;
      track.classList.remove("no-transition");
    }
    slides.forEach(function (el, i) {
      // inert keeps off-screen slides out of the tab order / AT tree.
      if ("inert" in el) el.inert = i !== index;
    });
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === slides.length - 1;
    if (counter) {
      var counterLabel = LABELS[slides[index].id] || "Slide";
      if (window.LoopI18n) counterLabel = window.LoopI18n.t(counterLabel);
      counter.textContent = (index + 1) + " / " + slides.length + " · " + counterLabel;
    }
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var active = href === "#" + slides[index].id;
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  function goTo(target, opts) {
    opts = opts || {};
    var next = typeof target === "number" ? target : indexForId(target);
    if (next < 0 || next === undefined) return false;
    next = Math.max(0, Math.min(slides.length - 1, next));
    index = next;
    apply(!!opts.instant);
    var id = slides[index].id;
    if (opts.replace) {
      window.history.replaceState(null, "", "#" + id);
    } else if (opts.push !== false) {
      window.history.pushState(null, "", "#" + id);
    }
    var slide = slides[index];
    if (slide && opts.focus !== false) {
      slide.focus({ preventScroll: true });
    }
    return true;
  }

  function currentId() {
    return slides[index] ? slides[index].id : "top";
  }

  function init() {
    var main = document.getElementById("main");
    var footer = document.querySelector("footer.footer");
    if (!main) return;
    mergeSafetySections(main);

    track = document.createElement("div");
    track.className = "deck-track";
    track.id = "deckTrack";
    track.setAttribute("role", "region");
    track.setAttribute("aria-label", "Loop site slides");

    var children = Array.prototype.slice.call(main.children);
    children.forEach(function (el) {
      track.appendChild(el);
    });
    if (footer) track.appendChild(footer);

    main.classList.add("deck-viewport");
    main.appendChild(track);
    viewport = main;
    document.documentElement.classList.add("deck-active");

    slides = Array.prototype.slice.call(track.children).filter(function (el) {
      return el.nodeType === 1;
    });
    slides.forEach(function (el, i) {
      el.classList.add("deck-slide");
      if (!el.id) el.id = slideId(el, i);
      el.setAttribute("data-deck-id", el.id);
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-roledescription", "slide");
      el.setAttribute("aria-label", (i + 1) + " of " + slides.length + ": " +
        (LABELS[el.id] || el.id));
    });

    // Floating prev/next controls (injected so no-JS still shows the page).
    var controls = document.createElement("div");
    controls.className = "deck-controls";
    controls.setAttribute("aria-label", "Slide navigation");
    prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "deck-arrow";
    prevBtn.setAttribute("aria-label", "Previous slide");
    prevBtn.innerHTML = '<svg class="icon"><use href="#i-prev"/></svg>';
    counter = document.createElement("span");
    counter.className = "deck-counter";
    counter.setAttribute("aria-live", "polite");
    nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "deck-arrow";
    nextBtn.setAttribute("aria-label", "Next slide");
    nextBtn.innerHTML = '<svg class="icon"><use href="#i-next"/></svg>';
    controls.appendChild(prevBtn);
    controls.appendChild(counter);
    controls.appendChild(nextBtn);
    viewport.appendChild(controls);

    prevBtn.addEventListener("click", function () { goTo(index - 1); });
    nextBtn.addEventListener("click", function () { goTo(index + 1); });

    // Initial slide from the URL hash (deep links like #demo).
    var initial = indexForId((window.location.hash || "").slice(1));
    index = initial >= 0 ? initial : 0;

    // Anchor clicks (nav, brand, hero buttons, in-page links) slide over.
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = (a.getAttribute("href") || "").slice(1);
      if (indexForId(id) >= 0) {
        e.preventDefault();
        goTo(id);
      }
    });

    window.addEventListener("popstate", function () {
      var id = (window.location.hash || "").slice(1);
      var n = indexForId(id);
      if (n >= 0 && n !== index) goTo(n, { push: false, focus: false });
    });

    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable], #roleTabs, .scrubber')) return;
      if (e.key === "ArrowRight") goTo(index + 1);
      else goTo(index - 1);
    });

    var touchX = null;
    var touchY = null;
    viewport.addEventListener("touchstart", function (e) {
      var t = e.touches[0];
      touchX = t.clientX;
      touchY = t.clientY;
    }, { passive: true });
    viewport.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - touchX;
      var dy = t.clientY - touchY;
      var from = e.target;
      var interactive = from.closest && from.closest(".feed, .table-scroll, input, textarea, .care-results");
      touchX = null;
      if (interactive) return;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      if (dx < 0) goTo(index + 1);
      else goTo(index - 1);
    }, { passive: true });

    apply(true); // instant-position on first paint (deep-link hash)
    if (window.LoopI18n) {
      window.LoopI18n.onChange(function () { apply(false); });
    }
  }

  window.LoopDeck = {
    goTo: goTo,
    current: currentId,
    index: function () { return index; },
    ids: function () { return slides.map(function (s) { return s.id; }); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
