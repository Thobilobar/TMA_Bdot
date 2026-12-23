const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const handlers={};
class Element{constructor(id){this.id=id;this.dataset={};this.hidden=false;this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){}};this.listeners={};this.innerHTML='';this.textContent='';}
 addEventListener(n,f){const previous=this.listeners[n];this.listeners[n]=previous?e=>{previous(e);f(e)}:f} focus(){} setAttribute(){} getBoundingClientRect(){return {width:380,height:440,left:0,top:0}} setPointerCapture(){} closest(){return null}}
const ids='arena arenaWrap coach coachStep coachText coachSkip rightBtn eventBadge missionStrip missionValue missionFill playLabel home play coins quests modeLabel score combo lives timer modal modalBody modalClose toast settingsBtn shopBtn playerLevel heroStreak fever gateHint shieldHint helpBtn progressBtn collectionBtn achievementsBtn pauseBtn leftBtn rightBtn callout'.split(' '),elements={};for(const id of ids)elements[id]=new Element(id);
const modes=['classic','blitz','mirror','rush','zen','daily'].map(mode=>{const e=new Element(mode);e.dataset.mode=mode;return e});
const context2d=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});elements.arena.getContext=()=>context2d;elements.arena.width=0;elements.arena.height=0;
const document={getElementById:id=>elements[id],querySelectorAll:q=>q==='[data-mode]'?modes:[],documentElement:new Element('root'),addEventListener(n,f){handlers[n]=f}};
let raf=null,now=0,store={'bouncing-dot-hexshift-v1':JSON.stringify({coins:200,tutorialDone:true})};const context={document,window:{addEventListener(){},devicePixelRatio:1},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},navigator:{vibrate(){}},performance:{now:()=>now},requestAnimationFrame:f=>{raf=f;return 1},cancelAnimationFrame:()=>{raf=null},matchMedia:()=>({matches:false}),devicePixelRatio:1,setTimeout:()=>1,clearTimeout(){},Math,Date,console,Image:class{constructor(){this.complete=false;this.naturalWidth=0}},ResizeObserver:class{observe(){}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game.js'),'utf8'),context);
const click=e=>e.listeners.click?.({target:e});const step=(n,delta=50)=>{for(let i=0;i<n;i++){now+=delta;const f=raf;assert(f,'frame scheduled');f(now)}};
assert.equal(context.window.BouncingDotQA.snapshot().phase,'home');click(modes[0]);assert.equal(context.window.BouncingDotQA.snapshot().phase,'playing');
let snap=context.window.BouncingDotQA.snapshot();const rotations=(6-snap.orbColor)%6;for(let i=0;i<rotations;i++)click(elements.rightBtn);step(52);snap=context.window.BouncingDotQA.snapshot();assert(snap.score>=10,'matching awards points');assert.equal(snap.lives,3);
click(elements.pauseBtn);assert.equal(context.window.BouncingDotQA.snapshot().phase,'paused');assert.equal(raf,null,'paused game stops animation');assert.equal(context.window.BouncingDotQA.snapshot().phase,'paused');click(elements.modalClose);assert.equal(context.window.BouncingDotQA.snapshot().phase,'playing');
for(let round=0;round<3;round++){snap=context.window.BouncingDotQA.snapshot();if(snap.topColor===snap.orbColor)click(elements.rightBtn);step(55);}
assert.equal(context.window.BouncingDotQA.snapshot().phase,'finished');assert(store['bouncing-dot-hexshift-v1'],'score persisted');
console.log('Smoke: match, scoring, pause/resume, miss, game over and persistence passed');
// Exercise the timed and seeded modes without a browser.
click(modes[3]);assert.equal(context.window.BouncingDotQA.snapshot().mode,'rush');step(1500);assert.equal(context.window.BouncingDotQA.snapshot().phase,'finished','rush finishes on its timer');
click(modes[5]);const firstDaily=context.window.BouncingDotQA.snapshot().orbColor;click(elements.pauseBtn);elements.modalBody.listeners.click({target:{closest:()=>({dataset:{action:'home'}})}});click(modes[5]);assert.equal(context.window.BouncingDotQA.snapshot().orbColor,firstDaily,'daily seed repeats on same UTC day');
console.log('Smoke: rush timer and daily deterministic sequence passed');
// Distinct rules: Blitz has one life and a shorter arrival time; Mirror moves the gate.
click(modes[1]);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.lives,1);assert(snap.duration<=1.7);if(snap.topColor===snap.orbColor)click(elements.rightBtn);step(40);assert.equal(context.window.BouncingDotQA.snapshot().phase,'finished');
click(modes[2]);snap=context.window.BouncingDotQA.snapshot();const mirrorRotations=(6-snap.orbColor)%6;for(let i=0;i<mirrorRotations;i++)click(elements.rightBtn);step(52);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.gate,1,'Mirror switches to bottom gate on hit');assert.equal(snap.topColor,(3-mirrorRotations+6)%6,'bottom target reflects ring rotation');
console.log('Smoke: Blitz speed and Mirror gate switch passed');

// Earned currency has a concrete use: a purchased shield absorbs one miss,
// and a once-per-run continue spends sparks instead of requiring an ad.
click(elements.pauseBtn);elements.modalBody.listeners.click({target:{closest:()=>({dataset:{action:'home'}})}});
click(elements.shopBtn);const beforeShop=context.window.BouncingDotQA.snapshot().coins;
elements.modalBody.listeners.click({target:{closest:()=>({dataset:{perk:'shield'}})}});
assert.equal(context.window.BouncingDotQA.snapshot().inventory.shield,1);
assert.equal(context.window.BouncingDotQA.snapshot().coins,beforeShop-35);
click(elements.modalClose);click(modes[1]);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.shield,true);
if(snap.topColor===snap.orbColor)click(elements.rightBtn);step(40);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.phase,'playing');assert.equal(snap.shield,false);
if(snap.topColor===snap.orbColor)click(elements.rightBtn);step(40);assert.equal(context.window.BouncingDotQA.snapshot().phase,'finished');
const beforeContinue=context.window.BouncingDotQA.snapshot().coins;
elements.modalBody.listeners.click({target:{closest:()=>({dataset:{action:'continue-coins'}})}});
snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.phase,'playing');assert.equal(snap.continued,true);assert.equal(snap.coins,beforeContinue-60);
console.log('Smoke: shop purchase, shield absorption and spark continue passed');
// The lesson is a playable two-catch handoff, with the first dot held for a turn.
click(elements.helpBtn);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.mode,'tutorial');step(30);assert.equal(context.window.BouncingDotQA.snapshot().mode,'tutorial','first dot waits for input');
click(elements.rightBtn);step(16);snap=context.window.BouncingDotQA.snapshot();assert.equal(snap.mode,'tutorial');
for(let i=0;i<(snap.topColor-3+6)%6;i++)click(elements.rightBtn);
step(60);assert.equal(context.window.BouncingDotQA.snapshot().mode,'classic','successful lesson hands off to play');
console.log('Smoke: guided first catch and live handoff passed');
const freshElements={};for(const id of ids)freshElements[id]=new Element(id);
freshElements.arena.getContext=()=>context2d;
const freshModes=['classic','blitz','mirror','rush','zen','daily'].map(mode=>{const e=new Element(mode);e.dataset.mode=mode;return e});
const freshStore={};const freshWindow={addEventListener(){},devicePixelRatio:1};
const freshContext={...context,window:freshWindow,document:{getElementById:id=>freshElements[id],querySelectorAll:q=>q==='[data-mode]'?freshModes:[],documentElement:new Element('root'),addEventListener(){}},localStorage:{getItem:k=>freshStore[k],setItem:(k,v)=>freshStore[k]=v}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game.js'),'utf8'),freshContext);
freshModes[0].listeners.click();assert.equal(freshWindow.BouncingDotQA.snapshot().mode,'tutorial','new player enters active lesson');
freshElements.coachSkip.listeners.click();assert.equal(freshWindow.BouncingDotQA.snapshot().mode,'classic','lesson can be skipped');assert.equal(JSON.parse(freshStore['bouncing-dot-hexshift-v1']).tutorialDone,true);
console.log('Smoke: first-run onboarding and skip persistence passed');
let sawSurge=false,sawEcho=false,sawReply=false;
for(let catchNo=0;catchNo<7;catchNo++){
 const state=freshWindow.BouncingDotQA.snapshot();sawSurge||=state.surgeActive;sawEcho||=state.echo;sawReply||=state.echoReply;
 assert.equal(state.phase,'playing');
 const turns=(state.topColor-state.orbColor+6)%6;
 for(let i=0;i<turns;i++)freshElements.rightBtn.listeners.click();
 step(Math.ceil(state.duration/.05)+1);
}
const state=freshWindow.BouncingDotQA.snapshot();sawSurge||=state.surgeActive;sawEcho||=state.echo;sawReply||=state.echoReply;
assert(sawSurge,'speed surge appears within opening catches');assert(sawEcho,'echo warning appears');assert(sawReply,'echo follow-up appears');
console.log('Smoke: speed surge and echo catch cycle passed');
