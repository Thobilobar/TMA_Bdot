/* SDK adapters only. Reward amounts and eligibility belong to the server.
   No third-party script is loaded merely by evaluating this file. */
(() => {
  "use strict";
  const error = (message, code) => Object.assign(new Error(message), {code});
  const loading = new Map();
  let adsgram, onclicka;
  function load(name, src, present, attrs = {}) {
    if (present()) return Promise.resolve();
    if (loading.has(name)) return loading.get(name);
    const promise = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = src; script.async = true; script.referrerPolicy = "no-referrer";
      for (const [key,value] of Object.entries(attrs)) script.setAttribute(key,value);
      const finish = (failure) => {
        clearTimeout(timer); script.onload = script.onerror = null;
        if (failure) { script.remove(); reject(error("Ad connection unavailable. Please try later.","SDK_LOAD_FAILED")); }
        else resolve();
      };
      const timer = setTimeout(()=>finish(true),8000);
      script.onload = ()=>finish(!present()); script.onerror = ()=>finish(true);
      document.head.appendChild(script);
    });
    loading.set(name,promise);
    promise.catch(()=>loading.delete(name));
    return promise;
  }
  async function prepare(name) {
    if (name === "adsgram") {
      await load(name,"https://sad.adsgram.ai/js/sad.min.js",()=>!!window.Adsgram?.init);
      adsgram ||= window.Adsgram.init({blockId:"67445"});
      return adsgram;
    }
    if (name === "monetag") {
      await load(name,"https://libtl.com/sdk.js",()=>typeof window.show_12557120 === "function",{"data-zone":"12557120","data-sdk":"show_12557120"});
      return window.show_12557120;
    }
    if (name === "onclicka") {
      await load(name,"https://js.onclckvd.com/in-stream-ad-admanager/tma.js",()=>typeof window.initCdTma === "function");
      if (!onclicka) {
        onclicka = new Promise((resolve,reject)=>{
          const timer = setTimeout(()=>reject(error("Ad initialization timed out","SDK_LOAD_FAILED")),8000);
          Promise.resolve().then(()=>window.initCdTma({id:"6157458"})).then(show=>{clearTimeout(timer);resolve(show);},()=>{clearTimeout(timer);reject(error("Ad initialization failed","SDK_LOAD_FAILED"));});
        });
        onclicka.catch(()=>{onclicka=null;});
      }
      const show = await onclicka;
      if (typeof show !== "function") { onclicka=null; throw error("Ad initialization failed","SDK_LOAD_FAILED"); }
      return show;
    }
    throw error("Unknown ad provider","NOT_CONFIGURED");
  }
  function definiteNoFill(e) {
    return e?.state === "load" && e?.error === true && /^(?:no ads(?: available| found)?|no ad available|banner not found)[.!]?$/i.test(String(e.description || "").trim());
  }
  async function show(attempt) {
    const name = attempt.provider || "adsgram";
    const sdk = await prepare(name);
    if (document.hidden === true || window.Telegram?.WebApp?.isActive === false) throw error("Return to the game before opening an ad.","NOT_ACTIVE");
    if (name === "adsgram") {
      try {
        const result = await sdk.show();
        if (definiteNoFill(result)) throw error("No ad available","NO_FILL");
        return {completed:result?.done === true && result.error !== true};
      } catch(e) {
        if (definiteNoFill(e)) throw error("No ad available","NO_FILL");
        throw e;
      }
    }
    if (name === "onclicka") {
      if (attempt.kind !== "shop" || attempt.spotId !== "6157458" || attempt.verification !== "client") throw error("Invalid ad placement","MISMATCH");
      // The documented SDK promise is a client-side signal. It never claims
      // cryptographic/provider proof; the backend only limits and records it.
      const result = await sdk();
      return {completed:result?.done !== false && result?.error !== true,verification:"client"};
    }
    if (!/^[1-9]\d{0,15}\.[0-9a-f-]{36}$/.test(attempt.ymid || "") || attempt.zoneId !== "12557120" || attempt.kind !== "shop") throw error("Invalid ad reference","MISMATCH");
    try {
      // The SDK limits pre-display loading, not time spent watching the ad.
      // No start/pop/inApp mode and no automatic interstitials are activated.
      const result = await sdk({type:"end",ymid:attempt.ymid,requestVar:"skybound_shop",timeout:8});
      if (result?.variable2 != null && result.variable2 !== attempt.ymid) throw error("Ad reference did not match","MISMATCH");
      if (result?.reward_event_type === "non_valued") return {completed:false};
      // Even a valued client result is never a grant: the bridge verifies the
      // independent server postback. Undefined results remain unverified too.
      return {completed:true};
    } catch(e) {
      if (e?.message === "Empty feed") throw error("No ad available","NO_FILL");
      if (e?.code === "MISMATCH") throw e;
      // Once show() was invoked, an unknown error must not trigger another ad.
      throw error("The ad result is uncertain. Check its reward before retrying.","AD_RESULT_UNCERTAIN");
    }
  }
  window.SkyboundAdProviders = Object.freeze({
    prepare,show,
    canFallback:e=>["SDK_LOAD_FAILED","NO_FILL"].includes(e?.code),
    catalog:Object.freeze({adsgram:"67445",monetag:"12557120",onclicka:"6157458"}),
  });
})();
