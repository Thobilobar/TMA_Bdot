const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'../adsgram.js'),'utf8');
function harness(code){let requests=0,calls=0,resolveAd,blockId;const window={Telegram:{WebApp:{}},addEventListener(){},Adsgram:{init:options=>{blockId=options.blockId;return {show:()=>{calls++;return new Promise(resolve=>{resolveAd=resolve;});}}}}};
 const document={createElement:()=>({}),head:{appendChild(script){requests++;script.onload();}}};
 vm.runInNewContext(code,{window,document,navigator:{onLine:true},Promise,Error});return {window,get requests(){return requests},get calls(){return calls},get blockId(){return blockId},resolveAd:()=>resolveAd?.()};}
(async()=>{
 assert(source.includes("const rewardedBlockId = '67445';"),'provided Block ID is configured');
 const disabled=harness(source.replace("const rewardedBlockId = '67445';","const rewardedBlockId = '';"));
 assert.equal(disabled.window.BouncingDotAds.available(),false);assert.equal(await disabled.window.BouncingDotAds.showRewarded(),false);assert.equal(disabled.requests,0,'no SDK request without placement ID');
 const enabled=harness(source);assert.equal(enabled.window.BouncingDotAds.available(),true);
 assert.equal(enabled.requests,0,'Ads SDK does not start on home-screen load');
 await enabled.window.BouncingDotAds.prepare();assert.equal(enabled.requests,1,'warm only when play calls prepare');
 const first=enabled.window.BouncingDotAds.showRewarded();assert.equal(await enabled.window.BouncingDotAds.showRewarded(),false,'one in-flight show');
 await new Promise(resolve=>setImmediate(resolve));assert.equal(enabled.requests,1);assert.equal(enabled.blockId,'67445');assert.equal(enabled.calls,1);enabled.resolveAd();assert.equal(await first,true);
 console.log('Ads bridge smoke: Block ID 67445, disabled fallback, load and single-flight reward passed');
})().catch(error=>{console.error(error);process.exit(1)});
