const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
const html = fs.readFileSync(__dirname + "/../index.html", "utf8"),
  code = fs.readFileSync(__dirname + "/../game.js", "utf8");
function harness(saved, legacy) {
  const elems = {},
    listeners = {},
    store = {};
  if (saved) store["bouncing-dot-skybound-v4"] = JSON.stringify(saved);
  if(legacy)store["bouncing-dot-hexshift-v1"]=JSON.stringify(legacy);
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
        height: this.id === "arena" ? 390 : 760,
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
    addEventListener() {}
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
for (let i = 0; i < 3; i++) h.click({ action: "right" });
h.step(2.2);
assert(!h.snap().tutorial, "lesson hands off to actual mode");
function match(h) {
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
assert(storm.snap().duration < 1.4);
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
  a.click({ action: "end-run" });
  a.click({ action: "continue-ad" });
  await new Promise((r) => setImmediate(r));
  assert.equal(a.snap().phase, "finished");
  a.window.BouncingDotAds.showRewarded = async () => true;
  a.click({ action: "continue-ad" });
  await new Promise((r) => setImmediate(r));
  assert.equal(a.snap().phase, "playing");
  assert(a.snap().continued);
  assert.equal(a.snap().coins, 0);
  console.log(
    "Completed ad resumes once; incomplete ad does not continue or charge coins",
  );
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

const migrated=harness(null,{coins:87,tutorialDone:true,sound:false,stats:{hits:34,rounds:8,comboMax:7}});assert.equal(migrated.snap().coins,87);assert.equal(migrated.data().xp,34);assert.equal(migrated.data().sound,false);assert.equal(migrated.data().stats.runs,8);assert.equal(migrated.data().tutorial,true);console.log('Previous Hexshift coin, catch, round and preference migration passed');
