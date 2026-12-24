/* Keep boot code in a local file so the production page needs no inline scripts. */
(() => {
  "use strict";
  requestAnimationFrame(() => {
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-web-app.js?65";
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.onload = () => window.dispatchEvent(new Event("telegramready"));
    document.head.appendChild(script);
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const install = () => setTimeout(() => navigator.serviceWorker.register("./sw.js").catch(() => {}), 500);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, {once:true});
    else install();
  }
})();
