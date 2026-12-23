/* AdsGram bridge. Keep IDs empty until publisher approval; no SDK request while disabled.
   Rewarded ads are voluntary and can only grant cosmetic sparks after a completed view.
   Client-side rewards are intentionally noncompetitive; a prize economy needs server verification. */
(() => {
  'use strict';
  const config = Object.freeze({ rewardedBlockId: '' }); // Paste your approved Reward block ID here.
  let controller, loading;
  const available = () => !!config.rewardedBlockId && !!navigator.onLine && !!window.Telegram?.WebApp;
  async function ready() {
    if (!available()) return null;
    if (controller) return controller;
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sad.adsgram.ai/js/sad.min.js';
      script.async = true;
      script.onload = () => { try { controller = window.Adsgram.init({blockId:config.rewardedBlockId}); resolve(controller); } catch (error) { reject(error); } };
      script.onerror = () => reject(new Error('Ad service unavailable'));
      document.head.appendChild(script);
    }).catch(error => { loading = null; throw error; });
    return loading;
  }
  window.BouncingDotAds = Object.freeze({
    available,
    async showRewarded() { const ad = await ready(); if (!ad) return false; await ad.show(); return true; }
  });
})();
