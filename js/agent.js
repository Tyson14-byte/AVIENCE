/* ============================================================
   Loop: talk to the agent.
   The older adult types or speaks; Loop replies in chat and
   speaks the reply (voice toggle respected). Backend actions
   (alerts to daughter / neighbour / coordinator) appear as
   phone pop-ups, the same simulation as demo playback.
   ============================================================ */
(function () {
  "use strict";

  var ELDER_ID = "m_iyer";

  function t(key) {
    return window.LOOP_I18N ? window.LOOP_I18N.t(key) : key;
  }

  function langNow() {
    return (window.LOOP_I18N && window.LOOP_I18N.lang) || "en";
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function logEl() { return document.getElementById("agentLog"); }
  function statusEl() { return document.getElementById("agentStatus"); }

  function appendMsg(who, text, mine) {
    var log = logEl();
    if (!log) return;
    var item = document.createElement("div");
    item.className = "agent-msg " + (mine ? "user" : "bot");
    var name = document.createElement("span");
    name.className = "agent-who";
    name.textContent = mine ? t("agent.you") : t("agent.name");
    var body = document.createElement("p");
    body.textContent = text;
    item.appendChild(name);
    item.appendChild(body);
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  function initialsOf(label) {
    var parts = String(label || "?").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function showPopup(action) {
    var wrap = document.getElementById("phonePopups");
    if (!wrap) return;
    var card = document.createElement("div");
    card.className = "phone-popup";
    card.setAttribute("role", "status");
    card.innerHTML =
      '<span class="phone-popup-avatar">' + esc(initialsOf(action.to_label)) + "</span>" +
      '<div class="phone-popup-main"><div class="phone-popup-top"><strong>' +
      esc(action.to_label) + '</strong><span>Loop · now</span>' +
      '<button type="button" class="phone-popup-close" aria-label="Dismiss notification">×</button></div>' +
      "<p>" + esc(action.text) + "</p></div>";
    wrap.appendChild(card);
    while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
    requestAnimationFrame(function () { card.classList.add("show"); });
    function dismiss() {
      if (!card.parentNode) return;
      card.classList.remove("show");
      window.setTimeout(function () { card.remove(); }, 350);
    }
    card.querySelector(".phone-popup-close").addEventListener("click", dismiss);
    window.setTimeout(dismiss, 8000);
  }

  function speakReply(reply) {
    if (!window.LoopSound || !window.LoopSound.enabled()) return;
    window.LoopSound.unlock();
    window.LoopSound.narrate([{ speaker: "loop", label: t("agent.name"), text: reply, hi: reply }]);
  }

  function send(text) {
    var clean = (text || "").trim();
    if (!clean) return;
    appendMsg("You", clean, true);
    if (statusEl()) statusEl().textContent = t("agent.thinking");
    fetch("/api/agent/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Member-Id": ELDER_ID },
      body: JSON.stringify({ message: clean, lang: langNow() })
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("agent " + resp.status);
        return resp.json();
      })
      .then(function (data) {
        if (statusEl()) statusEl().textContent = "";
        appendMsg("Loop", data.reply || "", false);
        speakReply(data.reply || "");
        (data.actions || []).forEach(function (action, i) {
          window.setTimeout(function () { showPopup(action); }, 500 + i * 900);
        });
      })
      .catch(function () {
        if (statusEl()) statusEl().textContent = t("agent.offline");
        appendMsg("Loop", t("agent.offlineReply"), false);
      });
  }

  function init() {
    var log = logEl();
    if (!log) return;
    appendMsg("Loop", t("agent.hello"), false);

    var form = document.getElementById("agentForm");
    var input = document.getElementById("agentInput");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var value = input.value;
      input.value = "";
      send(value);
      input.focus();
    });

    document.querySelectorAll("[data-agent-prompt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        send(btn.getAttribute("data-agent-prompt"));
      });
    });

    var micBtn = document.getElementById("agentMic");
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      micBtn.disabled = true;
      micBtn.title = t("agent.micUnsupported");
      return;
    }
    micBtn.addEventListener("click", function () {
      var rec = new SR();
      var lang = langNow();
      rec.lang = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      if (statusEl()) statusEl().textContent = t("agent.listening");
      rec.onresult = function (ev) {
        var text = ev.results[0][0].transcript;
        input.value = text;
        if (statusEl()) statusEl().textContent = "";
        send(text);
      };
      rec.onerror = function () {
        if (statusEl()) statusEl().textContent = t("agent.micUnsupported");
      };
      rec.onend = function () {
        if (statusEl() && statusEl().textContent === t("agent.listening")) statusEl().textContent = "";
      };
      try { rec.start(); } catch (e) { /* already running */ }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
