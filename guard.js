/* guard.js - small classic script loaded before app.js
   1) anti-clickjacking  2) readable error box if the site script fails  3) stale app.js notice */
(function () {
  "use strict";

  // 1) Refuse to run inside someone else's frame (clickjacking / fake-login overlays).
  if (window.top !== window.self) {
    document.documentElement.style.visibility = "hidden";
    try { window.top.location.href = window.self.location.href; } catch (e) { /* cross-origin: stay hidden */ }
    return;
  }

  // 2) If app.js does not start, show why instead of a frozen screen.
  var errors = [];
  function sameOrigin(u) { try { return new URL(u, location.href).origin === location.origin; } catch (x) { return false; } }
  window.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t !== window && t.tagName) {
      if (t.tagName === "SCRIPT" && sameOrigin(t.src)) errors.push("Could not load script: " + t.src);
      else if (t.tagName === "LINK" && t.rel === "stylesheet" && sameOrigin(t.href)) errors.push("Could not load stylesheet: " + t.href);
      return;
    }
    errors.push((e.message || "Script error") + (e.filename ? "\nFile: " + e.filename.split("/").pop() + " line " + e.lineno : ""));
  }, true);
  window.addEventListener("unhandledrejection", function (e) {
    errors.push("Error: " + ((e.reason && e.reason.message) || e.reason));
  });
  setTimeout(function () {
    if (window.__kcBooted) return;
    var d = document.createElement("div");
    d.setAttribute("style", "position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:#1a0007;color:#ffd0d8;border:2px solid #ff4d6d;border-radius:10px;padding:14px 16px;font:14px/1.5 monospace;white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto");
    d.textContent = "SITE ERROR - please send a screenshot of this box:\n\n" +
      (errors.length ? errors.join("\n\n") : "The site script did not start (no specific error was reported).\nOpen the addresses ending in /app.js, /config.js, /validators.js and /storage.js in your browser - each must show code, not a 404 page.");
    document.body.appendChild(d);
  }, 4000);

  // 3) If the findings button is clicked but app.js is an old version, say so.
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("exploreFindings");
    if (!b) return;
    b.addEventListener("click", function () {
      if (!window.__kcFindingsReady) {
        alert("The findings login is not loaded yet.\n\nThis page is still running an OLD app.js. Upload the newest app.js to your GitHub repo (replace the old one), wait 2 minutes, then press Ctrl+Shift+R.");
      }
    });
  });
})();
