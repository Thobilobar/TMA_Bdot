const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const runId='11111111-1111-4111-8111-111111111111';
async function harness({adsgram='no-fill',monetag='valued',enabled=true,callback=true,enableOnclicka=false,onclickaResult='success',failCompleteOnce=false}={}){
  const {initialLedger,transition}=await import('../../cloudflare-rewards/src/ledger.mjs');
  const state=initialLedger(),calls=[],scripts=[],store={};let adsShows=0,monShows=0,onShows=0,failedComplete=false,now=Date.now(),ids=1;
  const cfg={dailyLimit:20,cooldownSeconds:90,windowSeconds:600,monetagEnabled:enabled,onclickaEnabled:enableOnclicka,onclickaClientDailyLimit:1};
  const step=(action,input={})=>transition(state,action,input,now,cfg);
  class Clock extends Date{static now(){return now;}}
  const window={SkyboundRewardConfig:{apiBase:'https://bouncing-dot-rewards-9229786292.bouncingdotarcade.workers.dev'},Telegram:{WebApp:{initData:'fixture'}}};
  function installAdsgram(){window.Adsgram={init:()=>({show:async()=>{
    adsShows++;if(adsgram==='no-fill')throw {state:'load',error:true,description:'No ads available'};
    if(adsgram==='uncertain')throw {state:'playing',error:true,description:'Network error'};
    if(adsgram==='skip')return{done:false};step('callback');return{done:true};
  }})};}
  function installMonetag(){window.show_12557120=async options=>{
    monShows++;assert.equal(options.type,'end');assert.equal(options.requestVar,'skybound_shop');
    assert.equal(options.timeout,8);assert.equal(options.ymid,'123.'+state.attempts[0].deliveryId);
    if(monetag==='no-fill')throw Error('Empty feed');
    if(callback && monetag!=='non_valued')step('monetag-callback',{deliveryId:state.attempts[0].deliveryId});
    if(monetag==='uncertain')throw Error('Failed to verify the ad show');
    if(monetag==='undefined')return;
    return{reward_event_type:monetag==='non_valued'?'non_valued':'valued',variable2:options.ymid};
  };}
  const document={hidden:false,createElement:()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v;},remove(){}}),head:{appendChild(s){scripts.push(s.src);queueMicrotask(()=>{
    if(s.src.includes('sad.adsgram.ai')){if(adsgram==='sdk-fail'){s.onerror?.();return;}installAdsgram();}
    else if(s.src==='https://libtl.com/sdk.js'){assert.equal(s.attrs['data-zone'],'12557120');assert.equal(s.attrs['data-sdk'],'show_12557120');installMonetag();}
    else if(s.src==='https://js.onclckvd.com/in-stream-ad-admanager/tma.js')window.initCdTma=async options=>{assert.equal(options.id,'6157458');return async()=>{onShows++;if(onclickaResult==='reject')throw Error('ad rejected');return onclickaResult==='skip'?{done:false}:undefined;};};
    else assert.fail('Unexpected SDK '+s.src);
    s.onload?.();
  });}}};
  const context={window,document,navigator:{onLine:true},TextDecoder,URL,AbortController,Date:Clock,Error,Promise,
    localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},
    setTimeout:(fn,ms)=>ms>=8000?setTimeout(fn,ms):(queueMicrotask(()=>{now+=ms;fn();}),0),clearTimeout,
    fetch:async(url,opts)=>{const path=new URL(url).pathname,input=JSON.parse(opts.body);calls.push(path);
      const action={'/v1/attempts':'begin','/v1/fallback':'fallback','/v1/complete':'complete','/v1/consume':'consume','/v1/cancel':'cancel','/v1/shop':'shop-info','/v1/diagnostics':'diagnostics'}[path];
      if(action==='begin'||action==='fallback')input.id=`22222222-2222-4222-8222-${String(ids++).padStart(12,'0')}`;
      const r=step(action,input),body=JSON.parse(JSON.stringify(r.data));body.walletOwner='123';
      if(action==='complete'&&failCompleteOnce&&!failedComplete){failedComplete=true;return Response.json({error:'Lost acknowledgement',code:'UNAVAILABLE'},{status:503});}
      if(body.provider==='onclicka')body.spotId='6157458';
      if(body.provider==='monetag'){body.ymid='123.'+body.deliveryId;body.zoneId='12557120';}
      return Response.json(body,{status:r.status});
    }};
  vm.createContext(context);
  for(const f of ['ad-providers.js','adsgram.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),context);
  return{ads:window.BouncingDotAds,state,calls,scripts,document,get adsShows(){return adsShows;},get monShows(){return monShows;},get onShows(){return onShows;},reopen:()=>{vm.runInContext(fs.readFileSync(__dirname+'/../adsgram.js','utf8'),context);return window.BouncingDotAds;},step};
}
test('evaluating the bridge and adapters performs no SDK loads or backend requests',async()=>{const h=await harness();assert.equal(h.scripts.length,0);assert.equal(h.calls.length,0);});
test('shop no-fill uses one Monetag fallback and one server-confirmed reward',async()=>{
 const h=await harness();const r=await h.ads.showRewarded({runId,kind:'shop',returnGrant:true});
 assert.equal(r.rewardCoins,45);assert.equal(h.state.shop.totalCoins,45);assert.equal(h.adsShows,1);assert.equal(h.monShows,1);
 assert.equal(h.calls.filter(p=>p==='/v1/fallback').length,1);assert.equal(h.state.attempts.length,1);
});
test('SDK load failure before any ad shows may use the fallback',async()=>{const h=await harness({adsgram:'sdk-fail'});assert(await h.ads.showRewarded({runId,kind:'shop'}));assert.equal(h.adsShows,0);assert.equal(h.monShows,1);});
test('Adsgram success never loads Monetag',async()=>{const h=await harness({adsgram:'done'});assert(await h.ads.showRewarded({runId,kind:'shop'}));assert.equal(h.monShows,0);assert(!h.scripts.some(s=>s.includes('libtl')));});
test('user skips, uncertain displayed errors and a disabled rollout never launch another provider',async()=>{
 for(const options of [{adsgram:'skip'},{adsgram:'uncertain'},{enabled:false}]){const h=await harness(options);try{await h.ads.showRewarded({runId,kind:'shop'});}catch{}assert.equal(h.monShows,0);assert.equal(h.state.shop.totalCoins,0);}
});
test('continue placement stays on Adsgram even when shop mediation is enabled',async()=>{const h=await harness();await assert.rejects(h.ads.showRewarded({runId,kind:'continue'}));assert.equal(h.monShows,0);});
test('Monetag non-valued/empty responses do not grant or start another ad',async()=>{
 for(const monetag of ['non_valued','no-fill']){const h=await harness({monetag});try{await h.ads.showRewarded({runId,kind:'shop'});}catch{}assert.equal(h.state.shop.totalCoins,0);assert.equal(h.monShows,1);assert.equal(h.calls.filter(p=>p==='/v1/fallback').length,1);}
});
test('a valued client result alone remains pending and retry does not show another ad',async()=>{
 const h=await harness({callback:false});await assert.rejects(h.ads.showRewarded({runId,kind:'shop'}),e=>e.code==='VERIFICATION_PENDING');
 assert.equal(h.state.shop.totalCoins,0);assert(h.ads.pendingShop());
 h.step('monetag-callback',{deliveryId:h.state.attempts[0].deliveryId});
 const r=await h.ads.showRewarded({runId,kind:'shop',returnGrant:true});assert.equal(r.rewardCoins,45);assert.equal(h.monShows,1);
});
test('a server-confirmed impression recovers despite an undefined or uncertain SDK result',async()=>{
 for(const monetag of ['undefined','uncertain']){const h=await harness({monetag});assert(await h.ads.showRewarded({runId,kind:'shop'}));assert.equal(h.state.shop.totalCoins,45);assert.equal(h.monShows,1);}
});

test('third provider serves a limited client-confirmed gift after two definite no-fills',async()=>{
 const h=await harness({monetag:'no-fill',enableOnclicka:true});const r=await h.ads.showRewarded({runId,kind:'shop',returnGrant:true});
 assert.equal(r.rewardCoins,45);assert.equal(r.verification,'client');assert.equal(r.callbackReceived,false);
 assert.equal(h.adsShows,1);assert.equal(h.monShows,1);assert.equal(h.onShows,1);assert.equal(h.state.attempts.length,1);
 assert.equal(h.state.providerMetrics.onclicka.confirmed,0);assert.equal(h.state.providerMetrics.onclicka.clientConfirmed,1);
});
test('Monetag success or uncertain display never opens OnClickA',async()=>{
 for(const monetag of ['valued','uncertain']){const h=await harness({monetag,enableOnclicka:true});await h.ads.showRewarded({runId,kind:'shop'});assert.equal(h.onShows,0);assert(!h.scripts.some(s=>s.includes('onclckvd')));}
});
test('OnClickA rejects and skips cannot grant coins or loop to another provider',async()=>{
 for(const onclickaResult of ['reject','skip']){const h=await harness({monetag:'no-fill',enableOnclicka:true,onclickaResult});try{await h.ads.showRewarded({runId,kind:'shop'});}catch{}
 assert.equal(h.onShows,1);assert.equal(h.state.shop.totalCoins,0);assert.equal(h.calls.filter(p=>p==='/v1/fallback').length,2);}
});
test('a lost client-gift acknowledgement recovers after reload without another ad',async()=>{
 const h=await harness({monetag:'no-fill',enableOnclicka:true,failCompleteOnce:true});await assert.rejects(h.ads.showRewarded({runId,kind:'shop'}));assert.equal(h.state.shop.totalCoins,45);
 const reopened=h.reopen();assert(reopened.pendingShop());const r=await reopened.showRewarded({runId,kind:'shop',returnGrant:true});assert.equal(r.totalShopCoins,45);assert.equal(h.onShows,1);
});
