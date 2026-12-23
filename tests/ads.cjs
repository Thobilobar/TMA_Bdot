const assert = require("assert"),
  fs = require("fs"),
  vm = require("vm");
const code = fs.readFileSync(__dirname + "/../adsgram.js", "utf8");
function harness(telegram = true, outcome = { done: true, error: false }) {
  let requests = 0,
    resolve,
    reject,
    shows = 0;
  const window = {
    Telegram: { WebApp: { initData: telegram ? "query_id=test" : "" } },
  };
  const document = {
    createElement: () => ({ remove() {} }),
    head: {
      appendChild(s) {
        requests++;
        window.Adsgram = {
          init: ({ blockId }) => {
            assert.equal(blockId, "67445");
            return {
              show: () => {
                shows++;
                return new Promise((a, b) => {
                  resolve = a;
                  reject = b;
                });
              },
            };
          },
        };
        s.onload();
      },
    },
  };
  vm.runInNewContext(code, {
    window,
    document,
    navigator: { onLine: true },
    setTimeout: () => 1,
    clearTimeout() {},
    Promise,
    Error,
  });
  return {
    ads: window.BouncingDotAds,
    get requests() {
      return requests;
    },
    get shows() {
      return shows;
    },
    complete: () => resolve(outcome),
    fail: () => reject(new Error("skip")),
  };
}
(async () => {
  const outside = harness(false);
  assert(!outside.ads.available());
  assert.equal(await outside.ads.showRewarded(), false);
  assert.equal(outside.requests, 0);
  const h = harness();
  assert.equal(h.requests, 0, "home does not load ad SDK");
  await h.ads.prepare();
  assert.equal(h.requests, 1);
  const show = h.ads.showRewarded();
  assert.equal(await h.ads.showRewarded(), false);
  await new Promise((r) => setImmediate(r));
  h.complete();
  assert.equal(await show, true);
  assert.equal(h.shows, 1);
  const skipped = harness(true, { done: false, error: false });
  const p = skipped.ads.showRewarded();
  await new Promise((r) => setImmediate(r));
  skipped.complete();
  assert.equal(await p, false, "incomplete ad cannot reward");
  const failed = harness();
  const p2 = failed.ads.showRewarded();
  await new Promise((r) => setImmediate(r));
  failed.fail();
  await assert.rejects(p2);
  console.log(
    "Ads: lazy warm, Telegram only, duplicate tap lock, completion, skip and rejection passed",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
