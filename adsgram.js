/* Rewarded AdsGram bridge. Empty ID means zero SDK requests and no ad UI.
   Rewards are local, nontransferable game perks. Valuable rewards need a verified backend. */
(() => {
  'use strict';
  const rewardedBlockId = ''; // Replace with your approved Reward block ID from AdsGram.
  let controller, loading, showing = false;
  const available = () => !!rewardedBlockId && navigator.onLine !== false && !!window.Telegram?.WebApp;
  async function ready() {
    if (!available()) return null;
    if (controller) return controller;
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sad.adsgram.ai/js/sad.min.js';
      script.async = true;
      script.onload = () => { try { controller = window.Adsgram.init({blockId:rewardedBlockId}); resolve(controller); } catch (error) { reject(error); } };
      script.onerror = () => reject(new Error('Ad service unavailable'));
      document.head.appendChild(script);
    }).catch(error => { loading = null; throw error; });
    return loading;
  }
  window.BouncingDotAds = Object.freeze({
    available,
    async showRewarded() {
      if (!available() || showing) return false;
      showing = true;
      try { const ad = await ready(); if (!ad) return false; await ad.show(); return true; }
      finally { showing = false; }
    }
  });
  if (rewardedBlockId) window.addEventListener('load',() => { ready().catch(() => {}); });
})();
