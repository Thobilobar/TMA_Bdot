const assert = require("assert"),
  fs = require("fs"),
  vm = require("vm"),
  path = require("path");
const handlers = {},
  entries = new Map(),
  root = "https://example.test/TMA_Bdot/";
let fetches = 0,
  deleted = [];
const key = (r, ignore = false) => {
  const u = new URL(typeof r === "string" ? r : r.url, root);
  if (ignore) u.search = "";
  return u.href;
};
const cache = {
  async addAll(files) {
    for (const f of files) {
      assert(
        fs.existsSync(
          path.resolve(__dirname, "..", f === "./" ? "index.html" : f),
        ),
        "missing offline asset " + f,
      );
      entries.set(key(f), { body: f });
    }
  },
  async match(req, options) {
    return entries.get(key(req, options?.ignoreSearch));
  },
};
const self = {
  location: { origin: "https://example.test", href: root + "sw.js" },
  clients: { claim: async () => {} },
  skipWaiting: async () => {},
  addEventListener: (n, f) => (handlers[n] = f),
};
const caches = {
  open: async () => cache,
  keys: async () => [
    "other-app",
    "bouncing-dot-hexshift-v7",
    "bouncing-dot-skybound-4.4.0",
  ],
  delete: async (k) => deleted.push(k),
};
vm.runInNewContext(fs.readFileSync(__dirname + "/../sw.js", "utf8"), {
  self,
  caches,
  URL,
  Response,
  fetch: async () => {
    fetches++;
    throw Error("offline");
  },
});
let pending;
(async () => {
  handlers.install({ waitUntil: (p) => (pending = p) });
  await pending;
  handlers.activate({ waitUntil: (p) => (pending = p) });
  await pending;
  assert.deepEqual(deleted, ["bouncing-dot-hexshift-v7"]);
  async function request(url, mode = "same-origin") {
    let result;
    handlers.fetch({
      request: { url: new URL(url, root).href, method: "GET", mode },
      respondWith: (p) => (result = p),
    });
    return result;
  }
  assert.equal((await request("game.js?new=1")).body, "./game.js");
  assert.equal(
    (await request("./?tgWebAppStartParam=hello", "navigate")).body,
    "./",
  );
  assert.equal(fetches, 0, "cached launches must never wait for network");
  let intercepted = false;
  handlers.fetch({
    request: { url: "https://sad.adsgram.ai/js/sad.min.js", method: "GET" },
    respondWith: () => (intercepted = true),
  });
  assert(!intercepted, "never cache ad SDK");
  assert.equal(await request("../another-project/", "navigate"),undefined,"never replace another project with this game");
  assert.equal(await request("unknown-endpoint", "navigate"),undefined,"unknown routes never receive cached game HTML");
  console.log(
    "Offline: all files exist, GitHub subpath, query links, immediate cache, external exclusion and old-cache cleanup passed",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
