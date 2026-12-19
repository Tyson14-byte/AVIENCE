/* ============================================================
   Loop — shared API base resolver
   Uses ?api=<url> or window.LOOP_API_BASE when provided.
   Uses same-origin on full-stack hosts (uvicorn/Render/Docker).
   Disables doomed /api fetches on static-only hosts (github.io,
   file://) so the page runs with zero 404 console errors and
   uses clearly labelled demo snapshots.
   ============================================================ */
window.LOOP_API = (function () {
  "use strict";

  var base = "";
  try {
    var qs = new URLSearchParams(window.location.search);
    var fromQuery = (qs.get("api") || "").trim();
    if (/^https?:\/\//i.test(fromQuery)) {
      base = fromQuery.replace(/\/+$/, "");
    }
  } catch (e) { /* older browsers */ }

  if (!base && typeof window.LOOP_API_BASE === "string" && window.LOOP_API_BASE.trim()) {
    base = window.LOOP_API_BASE.trim().replace(/\/+$/, "");
  }

  if (!base && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
    var host = (window.location.hostname || "").toLowerCase();
    var isStaticOnly = host === "github.io" || /\.github\.io$/.test(host);
    if (!isStaticOnly) {
      base = window.location.origin;
    }
  }

  function url(path) {
    if (!base) return "";
    return base + (path.charAt(0) === "/" ? path : "/" + path);
  }

  return {
    base: base,
    hasBackend: !!base,
    url: url
  };
})();
