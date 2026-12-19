/* ============================================================
   Loop guide — small on-site assistant.
   Answers from a local knowledge base and links to the section
   that solves the user's confusion. No network, no data leaves the page.
   ============================================================ */
(function () {
  "use strict";

  var TOPICS = [
    {
      id: "consult",
      keys: ["consult", "send", "request", "clinic", "doctor", "dawa", "दवा"],
      text: "The <strong>Consult</strong> drawer is your bag: add medicines in the shop, then press <em>Send to consult</em>. It goes to Dr. Nair’s clinic and is hashed into the audit chain.",
      link: "#shop", linkText: "Open the shop"
    },
    {
      id: "shop",
      keys: ["shop", "medicine", "medicines", "buy", "add", "refill", "tablet", "dawa", "औषध"],
      text: "The <strong>Shop</strong> has medicines, devices and care kits. Press <em>Add to consult</em>, or <em>Check</em> to verify availability. Refill buttons in Care add the same items.",
      link: "#shop", linkText: "Go to the shop"
    },
    {
      id: "olostep",
      keys: ["olostep", "verify", "availability", "credits", "live", "snapshot", "source"],
      text: "<strong>Olostep</strong> checks allowlisted pharmacy pages. With an API key you get a live source receipt; otherwise a labelled snapshot. Credits used are shown in the shop strip.",
      link: "#shop", linkText: "See an availability check"
    },
    {
      id: "privacy",
      keys: ["privacy", "consent", "permission", "who can see", "data", "share", "secret"],
      text: "<strong>Privacy</strong> is Mr Rao’s consent matrix: per person, per field. Toggle a switch and the role views in the walkthrough change immediately.",
      link: "#privacy", linkText: "Open the consent matrix"
    },
    {
      id: "escalation",
      keys: ["escalat", "alert", "emergency", "worry", "concern", "urgent"],
      text: "<strong>Escalation</strong> is a ladder, not a panic button: nudge the owner, ask a backup, authorised family, clinician, emergency. No rung is skipped silently.",
      link: "#escalation", linkText: "See the ladder"
    },
    {
      id: "care",
      keys: ["care", "reminder", "doctor", "map", "location", "review", "surveillance", "monitor", "prescription"],
      text: "<strong>Care</strong> gathers Mr Rao’s record: doctor, prescription, next review, location, medicine reminders, practical help and the clinic consult.",
      link: "#care", linkText: "Open Care"
    },
    {
      id: "demo",
      keys: ["demo", "play", "sound", "voice", "task", "week", "step", "rao"],
      text: "The <strong>Consult walkthrough</strong> plays one week. Play narrates Mr Rao’s condition, the <em>+</em> in Tasks adds your own task, and the speaker button mutes the voice and chimes.",
      link: "#demo", linkText: "Go to the walkthrough"
    },
    {
      id: "language",
      keys: ["language", "hindi", "marathi", "english", "भाषा", "हिंदी", "मराठी"],
      text: "Use <strong>EN / हिं / मरा</strong> in the header. The choice is saved and switches the interface, including the shop and consult.",
      link: "#top", linkText: "Back to the top"
    }
  ];

  var CHIPS = [
    "How do I add a medicine?",
    "What is Olostep?",
    "Who can see my data?",
    "What does Care show?"
  ];

  var els = {};
  var started = false;

  function $(sel) { return document.querySelector(sel); }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function findTopic(q) {
    var low = q.toLowerCase();
    var best = null;
    var bestScore = 0;
    TOPICS.forEach(function (topic) {
      var score = 0;
      topic.keys.forEach(function (key) {
        if (low.indexOf(key) !== -1) score += key.split(" ").length + 1;
      });
      if (score > bestScore) { best = topic; bestScore = score; }
    });
    return best;
  }

  function answerFor(q) {
    var topic = findTopic(q);
    if (!topic) {
      return "I know this site’s sections: <strong>Consult, Shop, Privacy, Escalation, Care</strong> and the language switch. Try one of the suggestions below, or ask about a medicine, a map, consent or Olostep.";
    }
    return topic.text +
      '<a class="guide-link" href="' + topic.link + '">' + esc(topic.linkText) + " →</a>";
  }

  function addMsg(who, html) {
    var el = document.createElement("div");
    el.className = "guide-msg guide-msg-" + who;
    el.innerHTML = who === "user" ? esc(html) : html;
    els.log.appendChild(el);
    els.log.scrollTop = els.log.scrollHeight;
    return el;
  }

  function ask(question) {
    var q = (question || "").trim();
    if (!q) return;
    addMsg("user", q);
    var reply = answerFor(q);
    window.setTimeout(function () { addMsg("bot", reply); }, 220);
  }

  function renderChips() {
    els.chips.innerHTML = CHIPS.map(function (c) {
      return '<button type="button" class="guide-chip">' + esc(c) + "</button>";
    }).join("");
  }

  function open() {
    els.panel.classList.add("is-open");
    els.panel.setAttribute("aria-hidden", "false");
    els.fab.setAttribute("aria-expanded", "true");
    if (!started) {
      started = true;
      addMsg("bot", "Hi — I’m the <strong>Loop guide</strong>. Tell me what you’re trying to do and I’ll point you to the right part of the page.");
    }
    window.setTimeout(function () { els.input.focus(); }, 60);
  }

  function close() {
    els.panel.classList.remove("is-open");
    els.panel.setAttribute("aria-hidden", "true");
    els.fab.setAttribute("aria-expanded", "false");
    els.fab.focus();
  }

  function bind() {
    els.fab.addEventListener("click", function () {
      if (els.panel.classList.contains("is-open")) close();
      else open();
    });
    els.close.addEventListener("click", close);
    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      ask(els.input.value);
      els.input.value = "";
    });
    els.chips.addEventListener("click", function (e) {
      var chip = e.target.closest(".guide-chip");
      if (chip) ask(chip.textContent);
    });
    els.log.addEventListener("click", function (e) {
      if (e.target.closest("a")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && els.panel.classList.contains("is-open")) close();
    });
  }

  function init() {
    els.fab = $("#guideFab");
    els.panel = $("#guidePanel");
    els.close = $("#guideClose");
    els.log = $("#guideLog");
    els.chips = $("#guideChips");
    els.form = $("#guideForm");
    els.input = $("#guideInput");
    if (!els.fab) return;
    renderChips();
    bind();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
