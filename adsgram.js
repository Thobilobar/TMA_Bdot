/* Optional rewarded continue. The publisher must activate Reward block 67445.
   No SDK download on the home screen. No rewards for skips or failures. */
(() => {
  "use strict";
  const blockId = "67445";
  let controller = null,
    loading = null,
    showing = false;
  const available = () =>
    navigator.onLine !== false && !!window.Telegram?.WebApp?.initData;
  function ready() {
    if (!available()) return Promise.resolve(null);
    if (controller) return Promise.resolve(controller);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const initialize = () => {
        try {
          controller = window.Adsgram.init({ blockId });
          resolve(controller);
        } catch (error) {
          reject(error);
        }
      };
      if (window.Adsgram) {
        initialize();
        return;
      }
      const script = document.createElement("script");
      script.src = "https://sad.adsgram.ai/js/sad.min.js";
      script.async = true;
      const timer = setTimeout(() => {
        script.onload = script.onerror = null;
        script.remove();
        reject(new Error("Ad connection timed out"));
      }, 12000);
      script.onload = () => {
        clearTimeout(timer);
        initialize();
      };
      script.onerror = () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error("Ad service unavailable"));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      loading = null;
      throw error;
    });
    return loading;
  }
  window.BouncingDotAds = Object.freeze({
    available,
    prepare: () => ready().catch(() => null),
    async showRewarded() {
      if (!available() || showing) return false;
      showing = true;
      try {
        const ad = await ready();
        if (!ad) return false;
        const result = await ad.show();
        return result?.done === true && result?.error !== true;
      } finally {
        showing = false;
      }
    },
  });
})();
