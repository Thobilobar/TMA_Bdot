const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
const html = fs.readFileSync(__dirname + "/../index.html", "utf8"),
  code = fs.readFileSync(__dirname + "/../game.js", "utf8").replace("    value: Object.freeze({", "    value: Object.freeze({ ballReference: () => run?.orb,");
function harness(saved, legacy) {
  const elems = {},
    listeners = {},
    store = {};
  if (saved) store["bouncing-dot-skybound-v4"] = JSON.stringify(saved);
  if (legacy) store["bouncing-dot-hexshift-v1"] = JSON.stringify(legacy);
  class El {
    constructor(id = "") {
      this.id = id;
      this.dataset = {};
      this.style = { setProperty() {} };
      this.textContent = "";
      this.innerHTML = "";
      this.classList = { toggle() {}, add() {}, remove() {} };
    }
    getBoundingClientRect() {
      return {
        width: 390,
        height: ["arena", "gameCanvas"].includes(this.id) ? 390 : 760,
        top: 0,
        left: 0,
      };
    }
    querySelector() {
      return new El();
    }
    focus() {}
    appendChild() {}
    remove() {}
    addEventListener(name, callback) {
      (this.listeners ||= {})[name] = callback;
    }
    getContext() {
      return new Proxy(
        {
          createRadialGradient: () => ({ addColorStop() {} }),
          createLinearGradient: () => ({ addColorStop() {} }),
        },
        {
          get: (o, k) => o[k] || (() => {}),
          set: (o, k, v) => ((o[k] = v), true),
        },
      );
    }
  }
  for (const match of html.matchAll(/id="([^"]+)"/g))
    elems[match[1]] = new El(match[1]);
  let frame,
    now = 0;
  const document = {
    getElementById: (id) => elems[id],
    querySelector: () => new El(),
    addEventListener: (n, f) => (listeners[n] = f),
    documentElement: new El(),
    createElement: () => new El(),
  };
  const window = { devicePixelRatio: 1, addEventListener() {} };
  const context = {
    window,
    document,
    navigator: {},
    localStorage: {
      getItem: (k) => store[k],
      setItem: (k, v) => (store[k] = v),
    },
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 1,
    clearTimeout() {},
    performance: { now: () => now },
    requestAnimationFrame: (f) => ((frame = f), 1),
    innerHeight: 760,
    Math,
    Date,
    console,
  };
  vm.runInNewContext(fs.readFileSync(__dirname + "/../flight.js", "utf8"), context);
  vm.runInNewContext(code, context);
  const click = (dataset) =>
    listeners.click({
      target: { closest: () => ({ dataset, disabled: false }) },
    });
  const step = (seconds) => {
    for (let i = 0; i < Math.ceil(seconds / 0.04); i++) {
      now += 40;
      frame(now);
    }
  };
  return {
    window,
    click,
    step,
    snap: () => window.SkyboundQA.snapshot(),
    data: () => JSON.parse(store["bouncing-dot-skybound-v4"]),
    elems,
    frame: (ms) => { now += ms; frame(now); },
    key: (code, key = code) => listeners.keydown({code,key,preventDefault(){}}),
    visibility: (hidden) => { document.hidden = hidden; listeners.visibilitychange(); },
  };
}
const h = harness();
assert.equal(h.snap().screen, "home");
h.click({ action: "play" });
assert(h.snap().tutorial);
h.step(2);
assert.equal(h.snap().hits, 0);
h.click({ action: "right" });
h.step(2);
assert.equal(h.elems.coachCount.textContent, "2 / 2");
h.click({ action: "left" });
h.step(2.2);
assert(!h.snap().tutorial, "lesson hands off to actual mode");
function match(h) {
  if (h.snap().phase === "ready") { h.click({action:"ready"}); h.step(3.35); }
  const s = h.snap(),
    turns = (s.target - s.color + 6) % 6;
  for (let i = 0; i < turns; i++) h.click({ action: "right" });
  for (
    let i = 0;
    i < 100 && h.snap().spawned === s.spawned && h.snap().phase === "playing";
    i++
  )
    h.step(0.04);
}
for (let i = 0; i < 9; i++) match(h);
assert.equal(h.snap().phase, "finished");
assert.equal(h.data().level, 2);
assert.equal(h.data().stats.hits, 9);
assert.equal(h.data().stars["1"], 3);
assert(h.data().coins >= 29);
console.log("Adventure + playable lesson + first-time reward passed");
h.click({ action: "next" });
assert.equal(h.snap().level, 2);
h.click({ action: "pause" });
assert.equal(h.snap().phase, "paused");
h.click({ action: "close" });
assert.equal(h.snap().phase, "ready");
h.click({ action: "ready" });
h.step(3.4);
assert.equal(h.snap().phase, "playing");
h.click({ action: "end-run" });
h.click({ action: "home" });
assert.equal(h.snap().screen, "home");
for (let index = 1; index < 6; index++) {
  h.click({ mode: String(index) });
  h.click({ action: "play" });
  assert.equal(
    h.snap().mode,
    ["adventure", "classic", "blitz", "switch", "rush", "zen"][index],
  );
  match(h);
  if (index === 3) assert.equal(h.snap().gate, 1, "Switch changes target gate");
  h.click({ action: "end-run" });
  assert.equal(h.snap().phase, "finished");
  h.click({ action: "home" });
}
console.log("All six modes and pause/end navigation passed");
const a = harness({ coins: 500, tutorial: true });
a.click({ mode: "2" });
a.click({ action: "play" });
match(a);
const first = a.snap();
a.click({ action: "end-run" });
const before = a.data();
a.click({ action: "continue-coins" });
assert(a.snap().continued);
assert.equal(a.snap().coins, before.coins - 60);
match(a);
a.click({ action: "end-run" });
const after = a.data();
assert.equal(
  after.stats.hits,
  before.stats.hits + 1,
  "continue counts only new catch",
);
assert.equal(after.chest, before.chest + 1, "chest cannot duplicate");
assert.equal(
  after.stats.runs,
  before.stats.runs,
  "one continue does not become an extra run",
);
console.log("Continue accounting is exact; no duplicated rewards");
a.click({ action: "home" });
a.click({ action: "claim-daily" });
const daily = a.data().coins;
a.click({ action: "claim-daily" });
assert.equal(a.data().coins, daily, "daily reward single claim");
a.click({ skin: "peach" });
assert(a.data().owned.includes("peach"));
assert.equal(a.data().coins, daily - 90);
a.click({ buy: "shield" });
assert.equal(a.data().shield, 1);
console.log("Daily claim, cosmetic purchase and shield purchase passed");
const c = harness({ chest: 81, tutorial: true });
c.click({ action: "claim-chest" });
assert.equal(c.data().coins, 50);
assert.equal(c.data().chest, 41);
assert.equal(c.data().shield, 1);
c.click({ action: "claim-chest" });
assert.equal(c.data().coins, 100);
assert.equal(c.data().chest, 1);
c.click({ action: "claim-chest" });
assert.equal(c.data().coins, 100);
console.log("Chest overflow, exact payouts and repeat claim guard passed");

const daily1 = harness({ tutorial: true }),
  daily2 = harness({ tutorial: true });
for (const d of [daily1, daily2]) {
  d.click({ mode: "6" });
  d.click({ action: "play" });
}
assert.equal(daily1.snap().color, daily2.snap().color);
match(daily1);
match(daily2);
assert.equal(daily1.snap().color, daily2.snap().color);
assert.equal(daily1.snap().mode, "daily");
console.log("Daily Flight uses the same seeded color sequence");
const storm = harness({ tutorial: true, level: 5 });
storm.click({ action: "play" });
assert.equal(storm.snap().lives, 2);
assert(storm.snap().duration >= 1.25, "storm preserves a human reaction window");
const switching = harness({ tutorial: true, level: 4 });
switching.click({ action: "play" });
match(switching);
assert.equal(switching.snap().gate, 1);
console.log("Campaign storm and switch islands change the actual rules");
(async () => {
  const a = harness({ tutorial: true });
  a.window.BouncingDotAds = {
    available: () => true,
    showRewarded: async () => false,
  };
  a.click({ action: "play" });
  a.step(.8);
  const adBall = a.snap().ball, adLeg = a.snap().spawned;
  a.click({ action: "end-run" });
  a.click({ action: "continue-ad" });
  await new Promise((r) => setImmediate(r));
  assert.equal(a.snap().phase, "finished");
  a.window.BouncingDotAds.showRewarded = async () => true;
  a.click({ action: "continue-ad" });
  await new Promise((r) => setImmediate(r));
  assert.equal(a.snap().phase, "ready");
  assert.equal(a.snap().resumeReason, "ad");
  assert.deepEqual(a.snap().ball, adBall, "ad recovery preserves the stopped ball");
  assert.equal(a.snap().spawned, adLeg, "ad recovery keeps the active route");
  const progress = a.snap().orbProgress;
  a.step(20);
  assert.equal(a.snap().phase, "ready", "ad return waits indefinitely for readiness");
  assert.equal(a.snap().orbProgress, progress, "orb stays frozen before readiness");
  a.click({ action: "ready" });
  a.step(2.5);
  assert.equal(a.snap().phase, "countdown");
  assert.equal(a.snap().orbProgress, progress, "orb stays frozen throughout countdown");
  a.step(0.6);
  assert.equal(a.snap().phase, "playing");
  assert(a.snap().continued);
  assert.equal(a.snap().coins, 0);
  console.log(
    "Completed ad resumes once; incomplete ad does not continue or charge coins",
  );
  const market = harness({tutorial:true});
  market.window.BouncingDotAds = {
    available: () => true,
    shopStatus: async () => ({walletOwner:"12345",totalShopCoins:45,serverNow:Date.now(),nextAt:Date.now()+3600000,remainingToday:1,dailyLimit:2,canWatch:false}),
  };
  market.click({action:"shop"});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(market.snap().coins,45);
  // The harness does not parse dynamic modal HTML; model its timer text node.
  market.elems.giftDetail = {textContent:""};
  market.step(3);
  assert(market.elems.giftDetail.textContent.includes("1/2 left today"), "live cooldown timer renders without stopping the animation loop");
  market.click({action:"close"});market.click({action:"play"});market.step(1);
  assert(market.snap().orbProgress>0,"animation continues after a shop cooldown tick");
  console.log("Shop reward timer and subsequent gameplay keep animating");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
const lessonShield = harness({ tutorial: false, shield: 1 });
lessonShield.click({ action: "play" });
assert.equal(
  lessonShield.data().shield,
  1,
  "lesson must not consume a purchased shield",
);
lessonShield.click({ action: "skip-tutorial" });
assert.equal(
  lessonShield.data().shield,
  0,
  "shield consumed only when actual run starts",
);
console.log("Walkthrough preserves purchased inventory");

const migrated = harness(null, {
  coins: 87,
  tutorialDone: true,
  sound: false,
  stats: { hits: 34, rounds: 8, comboMax: 7 },
});
assert.equal(migrated.snap().coins, 87);
assert.equal(migrated.data().xp, 34);
assert.equal(migrated.data().sound, false);
assert.equal(migrated.data().stats.runs, 8);
assert.equal(migrated.data().tutorial, true);
console.log(
  "Previous Hexshift coin, catch, round and preference migration passed",
);

// Direct taps use the gem's displayed position, not its last queued orientation.
function gemPoint(h, color) {
  const s = h.snap(),
    g = s.portal,
    a = -Math.PI / 2 + (color * Math.PI) / 3 + s.angle;
  return {
    clientX: g.x + Math.cos(a) * g.r * 0.91,
    clientY: g.y + Math.sin(a) * g.r * 0.91,
    pointerId: 1,
    button: 0,
    isPrimary: true,
  };
}
function tapGem(h, color) {
  const p = gemPoint(h, color);
  h.elems.gameCanvas.listeners.pointerdown(p);
  h.elems.gameCanvas.listeners.pointerup(p);
}
const direct = harness({ tutorial: true });
direct.click({ action: "play" });
for (let color = 0; color < 6; color++) {
  const before = direct.snap();
  tapGem(direct, color);
  let next = direct.snap();
  assert.equal(next.target, color);
  assert.equal(
    next.angle,
    before.angle,
    "tap does not visually teleport the ring",
  );
  assert(
    Math.abs((next.rotation * Math.PI) / 3 - before.angle) <= Math.PI + 1e-8,
    "shortest visible turn",
  );
  direct.step(0.04);
  next = direct.snap();
  if (Math.abs((next.rotation * Math.PI) / 3 - before.angle) > 1e-6)
    assert(next.autoTurning, "turn eases through intermediate frames");
  else assert(!next.autoTurning, "already aligned gem does not start a turn");
  direct.step(0.32);
  next = direct.snap();
  assert(!next.autoTurning);
  assert(Math.abs(next.angle - (next.rotation * Math.PI) / 3) < 1e-7);
}
console.log(
  "All six direct gem taps select correctly and animate along the shortest arc",
);
const rapid = harness({ tutorial: true });
rapid.click({ action: "play" });
tapGem(rapid, 2);
rapid.step(0.04);
const middle = rapid.snap();
tapGem(rapid, 5);
assert.equal(rapid.snap().angle, middle.angle);
assert.equal(rapid.snap().target, 5);
assert(
  Math.abs((rapid.snap().rotation * Math.PI) / 3 - middle.angle) <=
    Math.PI + 1e-8,
);
rapid.step(0.4);
assert.equal(rapid.snap().target, 5);
console.log("Rapid gem taps retarget the moving ring without a jump");
const bottom = harness({ tutorial: true });
bottom.click({ mode: "3" });
bottom.click({ action: "play" });
match(bottom);
assert.equal(bottom.snap().gate, 1);
tapGem(bottom, 4);
assert.equal(bottom.snap().target, 4);
bottom.step(0.4);
bottom.click({ action: "pause" });
const stopped = bottom.snap().rotation;
tapGem(bottom, 1);
assert.equal(bottom.snap().rotation, stopped, "paused game ignores arena taps");
console.log("Bottom-gate selection and paused input guard passed");
const motionless = harness({ tutorial: true, motion: false });
motionless.click({ action: "play" });
tapGem(motionless, 3);
assert(!motionless.snap().autoTurning);
assert.equal(
  motionless.snap().angle,
  (motionless.snap().rotation * Math.PI) / 3,
);
console.log("Reduced motion selects immediately");
const lessonTap = harness();
lessonTap.click({ action: "play" });
tapGem(lessonTap, 5);
lessonTap.step(1.2);
assert.equal(lessonTap.elems.coachCount.textContent, "2 / 2");
tapGem(lessonTap, 3);
lessonTap.step(2.1);
assert(!lessonTap.snap().tutorial, "direct tapping completes the walkthrough");
console.log("Walkthrough can be completed using direct gem taps");

const wideTouch = harness({tutorial:true});
wideTouch.click({action:"play"});
for (let color=0;color<6;color++) {
  const g=wideTouch.snap().portal;
  const a=-Math.PI/2+color*Math.PI/3+wideTouch.snap().angle;
  const p={pointerId:8,button:0,isPrimary:true,clientX:g.x+Math.cos(a)*g.r*1.4,clientY:g.y+Math.sin(a)*g.r*1.4};
  wideTouch.elems.gameCanvas.listeners.pointerdown(p);
  wideTouch.elems.gameCanvas.listeners.pointerup(p);
  assert.equal(wideTouch.snap().target,color,"touch beyond the narrow gem selects its sector");
  wideTouch.step(.35);
}
console.log("Expanded touch sectors select all six colors beyond the ring");
const marathon=harness({tutorial:true});
marathon.click({mode:"1"});marathon.click({action:"play"});
const phrases=new Set();
for(let i=0;i<180;i++){
  phrases.add(marathon.snap().phrase);
  assert(marathon.snap().duration>=1.25,"endless speed never drops below its playable floor");
  const forecast=marathon.snap().nextColor;
  match(marathon);
  assert.equal(marathon.snap().color,forecast,"preview is the actual next orb color");
}
assert.equal(phrases.size,4);
console.log("180 catches retain reaction time, four phrases and accurate color previews");
const beyond=harness({tutorial:true,level:10005});
beyond.click({action:"play"});assert.equal(beyond.snap().level,10005);
assert(beyond.snap().duration>=1.25);
console.log("Journey progression has no 999-island cap");

const continuity = harness({tutorial:true});
continuity.click({mode:'1'});continuity.click({action:'play'});
for(let i=0;i<60;i++){
 const before=continuity.snap(), contact=before.flightTo;
 match(continuity);
 const after=continuity.snap();
 assert(Math.hypot(after.flightFrom.x-contact.x,after.flightFrom.y-contact.y)<1e-9,'next flight begins at the exact last collision point');
 const maxCarry = Math.hypot(after.flightTo.x-after.flightFrom.x,after.flightTo.y-after.flightFrom.y)*.04/after.duration+1e-8;
 assert(Math.hypot(after.ball.x-contact.x,after.ball.y-contact.y)<=maxCarry,'only unused frame time advances the rebound');
 assert(Math.hypot(after.ball.x,after.ball.y)>.59,'a catch never respawns the ball in the middle');
 assert.equal(after.ballId,before.ballId,'the ball entity stays the same');
 assert(after.side!==before.side,'each rebound has a new destination');
 assert.equal(after.side,before.nextSide,'next-gate preview is accurate');
}
console.log('60 rebounds stay continuous at the edge with accurate next-gate previews');
const flowIdentity = harness({tutorial:true}); flowIdentity.click({mode:'1'}); flowIdentity.click({action:'play'});
const entity = flowIdentity.window.SkyboundQA.ballReference(), gates = new Set();
for(let i=0;i<80;i++){gates.add(flowIdentity.snap().side);match(flowIdentity);assert.equal(flowIdentity.window.SkyboundQA.ballReference(),entity,'collision retargets the original object');}
assert.equal(gates.size,6,'normal play visits all six gates, not just top and bottom');
console.log('Persistent ball identity and six-gate continuous routes passed');
const latePause=harness({tutorial:true});latePause.click({mode:'1'});latePause.click({action:'play'});
while(latePause.snap().orbProgress<.94)latePause.frame(16);
const heldBall=latePause.snap(), heldEntity=latePause.window.SkyboundQA.ballReference();
latePause.click({action:'pause'});latePause.step(12);
assert.equal(latePause.snap().phase,'paused');assert.deepEqual(latePause.snap().ball,heldBall.ball);
latePause.click({action:'resume-pause'});assert.equal(latePause.snap().phase,'countdown');
tapGem(latePause,latePause.snap().color);latePause.step(2.7);
assert.deepEqual(latePause.snap().ball,heldBall.ball,'countdown holds the exact paused position');
assert.equal(latePause.snap().target,latePause.snap().color,'player can align during countdown');
latePause.step(.4);assert.equal(latePause.snap().phase,'playing');
assert.equal(latePause.window.SkyboundQA.ballReference(),heldEntity);
const remainingTime=(1-latePause.snap().orbProgress)*latePause.snap().duration;
assert(remainingTime>.7,'late pause return retains a generous reaction window');
const heldLeg=latePause.snap().spawned;latePause.step(.5);assert.equal(latePause.snap().spawned,heldLeg,'no immediate collision after returning');
console.log('Late-flight pause: exact position, visible countdown alignment and soft return passed');
const wallReturn=harness({tutorial:true,coins:100});wallReturn.click({mode:'2'});wallReturn.click({action:'play'});
tapGem(wallReturn,(wallReturn.snap().color+1)%6);
for(let i=0;i<300 && wallReturn.snap().phase==='playing';i++)wallReturn.frame(20);
const dead=wallReturn.snap();assert.equal(dead.phase,'finished');assert.equal(dead.orbProgress,1);
wallReturn.click({action:'continue-coins'});const safe=wallReturn.snap();
assert.equal(safe.resumeReason,'coins');assert.equal(safe.coins,40);
assert.deepEqual(safe.ball,dead.flightTo,'recovery begins at the missed contact');
assert.equal(safe.ballId,dead.ballId);wallReturn.step(30);assert.equal(wallReturn.snap().phase,'ready');
assert.deepEqual(wallReturn.snap().ball,safe.ball,'no automatic movement while waiting');
tapGem(wallReturn,wallReturn.snap().color);wallReturn.step(.4);assert.equal(wallReturn.snap().target,wallReturn.snap().color);
wallReturn.key('Space');assert.equal(wallReturn.snap().phase,'countdown');wallReturn.step(3.2);assert.equal(wallReturn.snap().phase,'playing');
wallReturn.click({action:'continue-coins'});assert.equal(wallReturn.snap().coins,40,'continue cannot charge twice');
console.log('Edge recovery: same ball/contact, readiness, pre-alignment and exact coin charge passed');
const midReturn=harness({tutorial:true,coins:100});midReturn.click({mode:'4'});midReturn.click({action:'play'});midReturn.step(1);
const midFlight=midReturn.snap();midReturn.click({action:'end-run'});midReturn.click({action:'continue-coins'});
assert.deepEqual(midReturn.snap().ball,midFlight.ball);assert.equal(midReturn.snap().spawned,midFlight.spawned,'mid-flight recovery keeps the active leg');
assert.deepEqual(midReturn.snap().flightTo,midFlight.flightTo);
console.log('Mid-flight recovery preserves position, route and leg passed');
const handoff=harness();handoff.click({action:'play'});tapGem(handoff,5);handoff.step(1.3);
const lastLesson=handoff.snap(), lessonEntity=handoff.window.SkyboundQA.ballReference();tapGem(handoff,3);handoff.step(2.1);
assert.equal(handoff.snap().phase,'ready');assert.equal(handoff.snap().resumeReason,'lesson');
assert.deepEqual(handoff.snap().ball,lastLesson.flightTo,'lesson hands off at its real contact, not center');
assert.equal(handoff.snap().ballId,lastLesson.ballId);assert.equal(handoff.window.SkyboundQA.ballReference(),lessonEntity);
console.log('Tutorial handoff never recenters the dot passed');
const background=harness({tutorial:true});background.click({mode:'1'});background.click({action:'play'});background.step(.8);
background.click({action:'pause'});background.click({action:'resume-pause'});background.step(.7);const bgBall=background.snap().ball;
background.visibility(true);assert.equal(background.snap().phase,'paused');background.step(8);background.visibility(false);
assert.equal(background.snap().phase,'paused');assert.deepEqual(background.snap().ball,bgBall);
console.log('Backgrounding cancels the countdown and holds the same ball passed');
const malicious = JSON.parse('{"coins":"Infinity","level":"<img src=x onerror=alert(1)>","owned":["pip","<script>"],"trail":"<svg>","stats":{"hits":"Infinity"},"stars":{"__proto__":3,"1":2,"oops":3},"quests":{"claimed":["<script>",0,0,7]},"daily":{"last":999999999,"streak":99},"shopWallets":{"__proto__":45,"123":"bad"}}');
const repaired=harness(malicious);
assert.equal(repaired.snap().coins,0);assert.equal(repaired.data().level,1);
assert.equal(repaired.data().stats.hits,0);assert.equal(repaired.data().daily.last,-1);
assert.equal(repaired.data().stars['1'],2);
assert(!JSON.stringify(repaired.data()).includes('<script>'));
assert(!Object.hasOwn(repaired.data().stars,'__proto__'));
assert.deepEqual(repaired.data().owned,['pip']);
console.log('Malformed saves are normalized through an allowlisted progress schema');

const quiet=harness({tutorial:true});quiet.click({mode:'5'});quiet.click({action:'play'});
for(let i=0;i<30;i++){assert([0,3].includes(quiet.snap().side),'Zen keeps calm opposite-gate rebounds');match(quiet);}
console.log('Zen stays on its calm route across every phrase boundary');
