/* Footer newsletter signup. Posts to the existing rate-limited
   /api/contact endpoint; silent by design (no sounds). */
(function () {
  "use strict";

  function t(text) {
    return window.LoopI18n ? window.LoopI18n.t(text) : text;
  }

  function init() {
    var form = document.getElementById("newsletterForm");
    if (!form) return;
    var input = document.getElementById("newsletterEmail");
    var status = document.getElementById("newsletterStatus");
    if (!input || !status) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (input.value || "").trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        status.textContent = t("Please enter a valid email address.");
        input.focus();
        return;
      }
      var contactUrl = window.LOOP_API ? window.LOOP_API.url("/api/contact") : "";
      if (!contactUrl) {
        status.textContent = t("Demo page: connect the backend to subscribe for real.");
        return;
      }
      status.textContent = t("Subscribing…");
      fetch(contactUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Loop newsletter",
          email: email,
          message: "Please send me Loop care updates."
        })
      })
        .then(function (resp) {
          if (!resp.ok) throw new Error("subscribe " + resp.status);
          status.textContent = t("Thank you. You are on the list.");
          input.value = "";
        })
        .catch(function () {
          status.textContent = t("Demo page: connect the backend to subscribe for real.");
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
