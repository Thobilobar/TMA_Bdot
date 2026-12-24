/* Adsgram 67445: completion plus a server callback is required to continue.
   There is deliberately no client-only fallback when the server is unavailable. */
(() => {
  "use strict";
  const blockId = "67445";
  const expectedOrigin = "https://bouncing-dot-rewards-9229786292.bouncingdotarcade.workers.dev";
  let base = "";
  try {
    const url = new URL(String(window.SkyboundRewardConfig?.apiBase || ""));
    if (url.origin === expectedOrigin && url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password) base = url.origin;
  } catch (_) {}
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  let controller,
    loading,
    showing = false;
  const pending = new Map();
  const SHOP_KEY = "skybound-shop-ad-pending-v1";
  // Keep only a completed shop view for reconnect/reload recovery. It is still
  // worthless without a signed identity and a server-confirmed provider callback.
  try {
    const saved = JSON.parse(localStorage.getItem(SHOP_KEY) || "null");
    if (saved?.kind === "shop" && saved.completed === true && uuid.test(saved.runId || "") && uuid.test(saved.attemptId || "") && Number.isFinite(saved.savedAt) && Date.now() >= saved.savedAt - 60000 && Date.now() - saved.savedAt < 600000 && saved.expiresAt > Date.now())
      pending.set(saved.runId, saved);
  } catch (_) {}
  function remember(attempt) {
    if (attempt.kind !== "shop") return;
    try { localStorage.setItem(SHOP_KEY, JSON.stringify({ ...attempt, savedAt: Date.now() })); } catch (_) {}
  }
  const available = () =>
    /^https:\/\//.test(base) &&
    navigator.onLine !== false &&
    !!window.Telegram?.WebApp?.initData;
  const error = (message, code) => Object.assign(new Error(message), { code });
  async function api(path, input) {
    const timeout = new AbortController(),
      timer = setTimeout(() => timeout.abort(), 10000);
    try {
      const res = await fetch(base + path, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: timeout.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "tma " + window.Telegram.WebApp.initData,
        },
        body: JSON.stringify(path === "/v1/shop" ? {} : {
          runId: input.runId, attemptId: input.attemptId, kind: input.kind || "continue",
        }),
      });
      let body;
      try {
        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8", { fatal: true });
        let text = "", size = 0;
        try {
          while (true) {
            const {value, done} = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 16384) { await reader.cancel(); throw Error("Oversized response"); }
            text += decoder.decode(value, {stream:true});
          }
          body = JSON.parse(text + decoder.decode());
        } finally { reader.releaseLock(); }
        if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("Invalid response");
      } catch (_) {
        throw error("Reward service is unavailable. Try again.", "UNAVAILABLE");
      }
      if (!res.ok)
        throw error(
          typeof body.error === "string" ? body.error.slice(0, 180) : "Reward verification failed",
          body.code || "UNAVAILABLE",
        );
      return body;
    } catch (e) {
      if (e.name === "AbortError")
        throw error("Reward connection timed out. Try again.", "UNAVAILABLE");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
  function ready() {
    if (controller) return Promise.resolve(controller);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const init = () => {
        try {
          controller = window.Adsgram.init({ blockId });
          resolve(controller);
        } catch (e) {
          reject(e);
        }
      };
      if (window.Adsgram) {
        init();
        return;
      }
      const s = document.createElement("script");
      s.src = "https://sad.adsgram.ai/js/sad.min.js";
      s.async = true;
      const timer = setTimeout(() => {
        s.onload = s.onerror = null;
        s.remove();
        reject(error("Ad connection timed out", "AD_UNAVAILABLE"));
      }, 12000);
      s.onload = () => {
        clearTimeout(timer);
        init();
      };
      s.onerror = () => {
        clearTimeout(timer);
        s.remove();
        reject(error("Ad service unavailable", "AD_UNAVAILABLE"));
      };
      document.head.appendChild(s);
    }).catch((e) => {
      loading = null;
      throw e;
    });
    return loading;
  }
  async function verify(attempt, onStatus) {
    onStatus?.("VERIFYING REWARD…");
    await api("/v1/complete", attempt);
    const deadline = Date.now() + 25000;
    let delay = 1200;
    while (true) {
      const state = await api("/v1/consume", attempt);
      if (
        state.runId !== attempt.runId ||
        state.attemptId !== attempt.attemptId || state.kind !== attempt.kind
      )
        throw error("Reward response did not match this run", "MISMATCH");
      if (state.granted === true && state.grantId === attempt.attemptId && state.status === "consumed") {
        if (attempt.kind === "shop" && (!/^[1-9]\d{0,15}$/.test(state.walletOwner || "") || state.rewardCoins !== 45 || !Number.isSafeInteger(state.totalShopCoins) || state.totalShopCoins < 45 || state.totalShopCoins > 1e8 || state.totalShopCoins % 45 !== 0))
          throw error("Invalid coin reward response", "MISMATCH");
        pending.delete(attempt.runId);
        if (attempt.kind === "shop") try { localStorage.removeItem(SHOP_KEY); } catch (_) {}
        return state;
      }
      if (["expired", "cancelled"].includes(state.status))
      {
        pending.delete(attempt.runId);
        if (attempt.kind === "shop") try { localStorage.removeItem(SHOP_KEY); } catch (_) {}
        throw error(
          "This reward attempt has expired. Start a new run.",
          "ATTEMPT_ENDED",
        );
      }
      if (Date.now() + delay > deadline)
        throw error(
          "Confirmation is delayed. Tap CHECK REWARD to try again.",
          "VERIFICATION_PENDING",
        );
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(5000, delay * 1.5);
    }
  }
  window.BouncingDotAds = Object.freeze({
    available,
    hasPending: (runId) => !!pending.get(runId)?.completed,
    pendingShop: () => [...pending.values()].find((a) => a.kind === "shop" && a.completed && (!a.expiresAt || a.expiresAt > Date.now())) || null,
    shopStatus: () => available() ? api("/v1/shop", {}) : Promise.reject(error("Open the game in Telegram while online to claim a sky gift.", "NOT_CONFIGURED")),
    prepare: () =>
      available() ? ready().catch(() => null) : Promise.resolve(null),
    async showRewarded({ runId, onStatus, kind = "continue", returnGrant = false } = {}) {
      if (showing) return false;
      if (!available())
        throw error(
          "Reward server is not configured or Telegram is offline.",
          "NOT_CONFIGURED",
        );
      if (!uuid.test(runId || "") || !["continue", "shop"].includes(kind))
        throw error(
          "Close and reopen the game to enable verified rewards.",
          "INVALID_RUN",
        );
      if (document.hidden === true || window.Telegram?.WebApp?.isActive === false) throw error("Return to the game before opening an ad.", "NOT_ACTIVE");
      showing = true;
      try {
        let attempt = pending.get(runId);
        if (attempt && attempt.kind !== kind) throw error("Reward kind mismatch", "MISMATCH");
        if (!attempt) {
          onStatus?.("PREPARING REWARD…");
          const state = await api("/v1/attempts", { runId, kind });
          if (state.runId !== runId || state.kind !== kind || !uuid.test(state.attemptId || "") || !["pending", "confirmed", "consumed"].includes(state.status))
            throw error("Reward attempt has ended", "ATTEMPT_ENDED");
          attempt = {
            runId,
            kind,
            attemptId: state.attemptId,
            expiresAt: state.expiresAt,
            completed: state.clientComplete || state.status === "consumed",
          };
          pending.set(runId, attempt);
        }
        if (!attempt.completed) {
          try {
            onStatus?.("OPENING AD…");
            const ad = await ready(),
              result = await ad.show();
            if (result?.done !== true || result.error === true) {
              await api("/v1/cancel", attempt).catch(() => {});
              pending.delete(runId);
              return false;
            }
            attempt.completed = true;
            remember(attempt);
          } catch (e) {
            await api("/v1/cancel", attempt).catch(() => {});
            pending.delete(runId);
            throw e;
          }
        }
        const grant = await verify(attempt, onStatus);
        return returnGrant ? grant : true;
      } finally {
        showing = false;
      }
    },
  });
})();
