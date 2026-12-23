const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'../adsgram.js'),'utf8');
function harness(code){let requests=0,calls=0,resolveAd;const window={Telegram:{WebApp:{}},addEventListener(){},Adsgram:{init:()=>({show:()=>{calls++;return new Promise(resolve=>{resolveAd=resolve;});}})}};
 const document={createElement:()=>({}),head:{appendChild(script){requests++;script.onload();}}};
 vm.runInNewContext(code,{window,document,navigator:{onLine:true},Promise,Error});return {window,get requests(){return requests},get calls(){return calls},resolveAd:()=>resolveAd?.()};}
(async()=>{
 const disabled=harness(source);assert.equal(disabled.window.BouncingDotAds.available(),false);assert.equal(await disabled.window.BouncingDotAds.showRewarded(),false);assert.equal(disabled.requests,0,'no SDK request without placement ID');
 const enabled=harness(source.replace("const rewardedBlockId = '';","const rewardedBlockId = '123';"));assert.equal(enabled.window.BouncingDotAds.available(),true);
 const first=enabled.window.BouncingDotAds.showRewarded();assert.equal(await enabled.window.BouncingDotAds.showRewarded(),false,'one in-flight show');
 await new Promise(resolve=>setImmediate(resolve));assert.equal(enabled.requests,1);assert.equal(enabled.calls,1);enabled.resolveAd();assert.equal(await first,true);
 console.log('Ads bridge smoke: disabled privacy, configured load and single-flight reward passed');
})().catch(error=>{console.error(error);process.exit(1)});
