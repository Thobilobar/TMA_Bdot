/* Skybound 4.5 — original Canvas arcade engine. No framework or runtime downloads. */
(() => {
  "use strict";
  const chestArt = (cls = "") =>
    `<img class="${cls}" src="assets/chest.webp" alt="Golden sky chest">`;
  const $ = (id) => document.getElementById(id),
    icon = (name, cls = "") =>
      `<svg class="${cls}" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`,
    KEY = "bouncing-dot-skybound-v4";
  const flight = window.SkyboundFlight;
  const palette = [
    "#ff897c",
    "#ffdf72",
    "#90e171",
    "#66d5f1",
    "#b397f2",
    "#f399d7",
  ];
  const skins = [
    { id: "pip", name: "Pip", color: "#7eeaf0", dark: "#35a7ce", cost: 0 },
    { id: "peach", name: "Peach", color: "#ffbc91", dark: "#ed788d", cost: 90 },
    {
      id: "sprout",
      name: "Sprout",
      color: "#b4ed86",
      dark: "#62ba71",
      cost: 150,
    },
    {
      id: "mellow",
      name: "Mellow",
      color: "#ffe99a",
      dark: "#edb64c",
      cost: 220,
    },
    { id: "luna", name: "Luna", color: "#d6b5ff", dark: "#9a75dd", cost: 300 },
    {
      id: "berry",
      name: "Berry",
      color: "#ffa6d9",
      dark: "#d268b8",
      cost: 400,
    },
  ];
  const modes = [
    {
      id: "adventure",
      name: "ADVENTURE",
      desc: "Short levels. Big discoveries.",
      icon: "map",
    },
    {
      id: "classic",
      name: "ENDLESS",
      desc: "Find your flow. Chase your best.",
      icon: "orb",
    },
    {
      id: "blitz",
      name: "BLITZ",
      desc: "One heart. No holding back.",
      icon: "bolt",
    },
    {
      id: "switch",
      name: "SWITCH",
      desc: "Angled rebounds. Follow the next gate.",
      icon: "target",
    },
    {
      id: "rush",
      name: "TIME ATTACK",
      desc: "45 seconds. Make every catch count.",
      icon: "crown",
    },
    {
      id: "zen",
      name: "ZEN GARDEN",
      desc: "No hearts. Just a little breathing room.",
      icon: "gift",
    },
    {
      id: "daily",
      name: "DAILY FLIGHT",
      desc: "One sky. A fresh challenge every day.",
      icon: "star",
    },
  ];
  const today = () => new Date().toISOString().slice(0, 10),
    dayNumber = () => Math.floor(Date.now() / 86400000);
  const fresh = () => ({
    coins: 0,
    level: 1,
    xp: 0,
    stars: {},
    bests: {},
    owned: ["pip"],
    skin: "pip",
    trail: "spark",
    trails: ["spark"],
    shield: 0,
    chest: 0,
    chests: 0,
    tutorial: false,
    sound: true,
    music: false,
    motion: true,
    haptics: true,
    labels: false,
    shopWallets: {},
    stats: { hits: 0, runs: 0, combo: 0 },
    daily: { last: -1, streak: 0 },
    quests: { day: today(), hits: 0, runs: 0, combo: 0, claimed: [] },
  });
  let data = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      data = {
        ...data,
        ...saved,
        stats: { ...data.stats, ...saved.stats },
        daily: { ...data.daily, ...saved.daily },
        quests: { ...data.quests, ...saved.quests },
      };
    } else {
      const old = JSON.parse(
        localStorage.getItem("bouncing-dot-hexshift-v1") || "{}",
      );
      data.coins = old.coins || 0;
      data.xp = old.stats?.hits || 0;
      data.stats = {
        ...data.stats,
        ...old.stats,
        runs: old.stats?.rounds || 0,
      };
      data.tutorial = old.tutorialDone || false;
      data.sound = old.sound !== false;
      data.motion = old.motion !== false;
      data.haptics = old.haptics !== false;
    }
  } catch (_) {}
  // Whitelist saved progress. Storage is untrusted input, never an HTML template.
  const finite = (value, max = 1e9, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : fallback;
  };
  const record = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const original = data, defaults = fresh();
  data = fresh();
  for (const k of ["coins", "xp", "chest", "chests"]) data[k] = finite(original[k], 1e8);
  data.shield = finite(original.shield, 9);
  data.level = Math.max(1, finite(original.level, Number.MAX_SAFE_INTEGER - 100, 1));
  for (const k of ["tutorial", "sound", "music", "motion", "haptics", "labels"])
    data[k] = typeof original[k] === "boolean" ? original[k] : defaults[k];
  data.owned = [...new Set(["pip", ...(Array.isArray(original.owned) ? original.owned : []).filter((id) => skins.some((skin) => skin.id === id))])];
  data.skin = data.owned.includes(original.skin) ? original.skin : "pip";
  data.trails = [...new Set(["spark", ...(Array.isArray(original.trails) ? original.trails : []).filter((id) => ["petal", "star"].includes(id))])];
  data.trail = data.trails.includes(original.trail) ? original.trail : "spark";
  for (const k of ["hits", "runs", "combo"]) data.stats[k] = finite(record(original.stats)[k]);
  data.stars = Object.create(null);
  for (const [key, value] of Object.entries(record(original.stars)))
    if (/^[1-9]\d{0,15}$/.test(key) && Number.isSafeInteger(Number(key))) data.stars[key] = finite(value, 3);
  data.bests = Object.create(null);
  for (const [key, value] of Object.entries(record(original.bests)))
    if (modes.some((m) => m.id === key) || /^daily-\d{4}-\d{2}-\d{2}$/.test(key)) data.bests[key] = finite(value);
  const dailySave = record(original.daily);
  data.daily.last = Number.isInteger(dailySave.last) && dailySave.last >= -1 && dailySave.last <= dayNumber() ? dailySave.last : -1;
  data.daily.streak = finite(dailySave.streak, 7);
  const questsSave = record(original.quests);
  if (questsSave.day === today()) {
    for (const k of ["hits", "runs", "combo"]) data.quests[k] = finite(questsSave[k]);
    data.quests.claimed = [...new Set((Array.isArray(questsSave.claimed) ? questsSave.claimed : []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 2))];
  }
  data.shopWallets = Object.create(null);
  for (const [owner, value] of Object.entries(record(original.shopWallets)))
    if (/^[1-9]\d{0,15}$/.test(owner) && Number.isSafeInteger(value) && value >= 0 && value <= 1e8 && value % 45 === 0) data.shopWallets[owner] = value;
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_) {}
  };
  function refreshDay() {
    if (data.quests.day !== today())
      data.quests = { day: today(), hits: 0, runs: 0, combo: 0, claimed: [] };
  }
  let homeGeometry = null, ballSequence = 0;
  let selected = 0,
    screen = "home",
    modal = "",
    run = null,
    particles = [],
    toastTimer,
    frame = 0,
    last = 0,
    clock = 0,
    audio = null,
    sceneW = 0,
    sceneH = 0,
    arenaW = 0,
    arenaH = 0,
    scale = 1,
    adPending = false,
    shopState = null,
    shopRequest = 0,
    journeyState = null,
    shopClockSecond = -1;
  const scene = $("scene"),
    sc = scene.getContext("2d"),
    canvas = $("gameCanvas"),
    ctx = canvas.getContext("2d");
  const skin = () => skins.find((s) => s.id === data.skin) || skins[0],
    reduced = () =>
      !data.motion || matchMedia("(prefers-reduced-motion:reduce)").matches;
  function toast(s) {
    $("toast").textContent = s;
    $("toast").classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 2600);
  }
  function sound(n = 600, d = 0.08) {
    if (!data.sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(n, audio.currentTime);
      o.frequency.exponentialRampToValueAtTime(n * 0.8, audio.currentTime + d);
      g.gain.setValueAtTime(0.045, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + d);
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + d);
    } catch (_) {}
  }
  let musicAudio = null;
  function musicSync(gesture = false) {
    if (!data.music || document.hidden || adPending) {
      musicAudio?.pause();
      return;
    }
    if (!gesture && !musicAudio) return;
    try {
      musicAudio ||= new Audio("assets/skybound.mp3");
      musicAudio.loop = true;
      musicAudio.volume = 0.18;
      musicAudio.play().catch(() => {});
    } catch (_) {}
  }
  function haptic() {
    if (data.haptics)
      try {
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred("light");
      } catch (_) {}
  }
  function homeUpdate() {
    refreshDay();
    $("coins").textContent = Math.floor(data.coins).toLocaleString();
    $("levelTag").textContent = 1 + Math.floor(data.xp / 40);
    $("avatarIcon").style.color = skin().color;
    $("chestFill").style.width = Math.min(100, (data.chest / 40) * 100) + "%";
    $("chestCount").textContent =
      data.chest >= 40 ? "OPEN!" : `${data.chest}/40`;
    $("chestTitle").textContent =
      data.chest >= 40 ? "YOUR CHEST IS READY!" : "SKY CHEST";
    $("bestLabel").textContent = data.stats.hits
      ? `${data.stats.hits} CATCHES · KEEP SOARING`
      : "YOUR NEXT GREAT RUN";
    const m = modes[selected];
    if (screen === "home") updateWorld();
    $("stageCaption").textContent =
      m.id === "adventure"
        ? islandRule(data.level)
        : m.id === "daily"
          ? "A new flight to master every day."
          : m.desc;
    $("bestLabel").textContent =
      m.id === "adventure"
        ? `ISLAND ${data.level} · ${Object.values(data.stars).reduce((a, b) => a + b, 0)} STARS`
        : m.id === "daily"
          ? `TODAY’S BEST · ${data.bests["daily-" + today()] || 0}`
          : `PERSONAL BEST · ${data.bests[m.id] || 0}`;
    $("selectedMode").textContent = m.name;
    $("modeDesc").textContent = m.desc;
    $("playText").textContent =
      m.id === "adventure"
        ? `PLAY LEVEL ${data.level}`
        : m.id === "zen"
          ? "FIND YOUR FLOW"
          : m.id === "daily"
            ? "PLAY DAILY FLIGHT"
            : `PLAY ${m.id === "classic" ? "ENDLESS" : m.name}`;
    $("modeDots").innerHTML = modes
      .map(
        (m, i) =>
          `<button data-mode="${i}" class="${i === selected ? "active" : ""}" aria-label="${m.name}"></button>`,
      )
      .join("");
    $("questDot").classList.toggle(
      "hidden",
      !questDefs().some(
        (q, i) =>
          data.quests[q.key] >= q.goal && !data.quests.claimed.includes(i),
      ),
    );
    $("app").classList.toggle("reduced", !data.motion);
    save();
  }
  function show(type, html) {
    if (["playing", "ready", "countdown"].includes(run?.phase)) {
      run.phase = "paused";
      hidePreparation();
    }
    modal = type;
    $("modal").classList.toggle("journey-view", type === "journey");
    $("modal").classList.toggle("pause-view", type === "pause");
    $("modalBody").innerHTML = html;
    $("modal").classList.remove("hidden");
    $("modal").querySelector(".close").focus();
  }
  function close() {
    if (adPending) return;
    $("modal").classList.add("hidden");
    const previous = modal;
    modal = "";
    if (run?.phase === "paused") {
      readyRun();
      last = performance.now();
    } else if (previous === "result") {
      goHome();
    }
  }
  function goHome() {
    if (adPending) return;
    run = null;
    particles = [];
    screen = "home";
    $("home").classList.remove("hidden");
    $("play").classList.add("hidden");
    $("modal").classList.add("hidden");
    hidePreparation();
    modal = "";
    journeyState = null;
    homeUpdate();
    resize();
  }
  function resize() {
    const box = $("app").getBoundingClientRect();
    sceneW = box.width;
    sceneH = box.height;
    scale = Math.min(window.devicePixelRatio || 1, 2);
    scene.width = sceneW * scale;
    scene.height = sceneH * scale;
    sc.setTransform(scale, 0, 0, scale, 0, 0);
    const a = $("arena").getBoundingClientRect();
    arenaW = a.width;
    arenaH = a.height;
    canvas.width = arenaW * scale;
    canvas.height = arenaH * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (screen === "home") {
      const stage = document
        .querySelector(".home-stage")
        .getBoundingClientRect();
      homeGeometry = { top: stage.top - box.top, height: stage.height };
    }
  }
  function geometry() {
    return {
      x: arenaW / 2,
      y: arenaH * 0.53,
      r: Math.min(arenaW * 0.375, arenaH * 0.35, 168),
    };
  }
  function target() {
    return ((run.side - run.rotation) % 6 + 6) % 6;
  }
  function warm() {
    setTimeout(() => window.BouncingDotAds?.prepare?.(), 1000);
  }
  function start(mode = modes[selected].id, level = data.level, skip = false) {
    if (adPending || !modes.some((m) => m.id === mode) || !Number.isSafeInteger(level) || level < 1 || level > data.level) return;
    modal = "";
    $("modal").classList.add("hidden");
    screen = "play";
    $("home").classList.add("hidden");
    $("play").classList.remove("hidden");
    hidePreparation();
    const tutorial = !data.tutorial && !skip;
    run = {
      mode,
      level,
      seed: dayNumber(),
      day: today(),
      phase: "playing",
      rotation: 0,
      angle: 0,
      gate: 0,
      side: 0,
      nextSide: 3,
      ballTrail: [],
      hits: 0,
      misses: 0,
      score: 0,
      combo: 0,
      bestCombo: 0,
      lives:
        mode === "blitz" ? 1 : mode === "adventure" && level % 5 === 0 ? 2 : 3,
      time: 45,
      elapsed: 0,
      spawned: 0,
      goal: Math.min(30, 7 + level * 2),
      relief: 0,
      goldChain: 0,
      warmup: 0,
      earned: 0,
      shield: !tutorial && mode !== "zen" && data.shield > 0,
      continued: false,
      settled: false,
      fever: 0,
      event: "",
      eventTime: 0,
      flash: 0,
      shake: 0,
      tutorial,
      tutorialStep: 0,
      orb: null, ballId: ++ballSequence, lastContact: null, resumeReason: "",
    };
    if (run.shield) data.shield--;
    particles = [];
    updateWorld(mode, level);
    spawn();
    resize();
    hud();
    save();
    warm();
    sound(540);
    last = performance.now();
  }
  function dailyRandom() {
    let x = (run.seed += 0x6d2b79f5);
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }
  function islandRule(level) {
    return level % 5 === 0
      ? "STORM TRIAL"
      : level % 4 === 0
        ? "SWITCH ISLAND"
        : level % 3 === 0
          ? "GOLDEN ISLE"
          : "CLOUD GARDEN";
  }
  function updateWorld(mode = modes[selected].id, level = data.level) {
    $("app").classList.toggle(
      "twilight",
      ["blitz", "switch", "daily"].includes(mode) ||
        (mode === "adventure" && Math.floor((level - 1) / 8) % 2 === 1),
    );
  }
  function spawn() {
    if (!run) return;
    const previous = run.orb,
      from = run.lastContact ? {...run.lastContact} : previous ? flight.point(previous) : {x:0, y:0},
      n = run.spawned++,
      echo = run.nextEcho;
    run.nextEcho = null;
    const random = () => run.mode === "daily" ? dailyRandom() : Math.random();
    // Six-catch phrases change the task, not the player's reaction-time budget.
    const phrases = ["FLOW", "GATE HOP", "GOLD RUSH", "ECHO TRAIL"];
    const offset = run.mode === "adventure" ? (run.level - 1) % 4 : run.mode === "daily" ? dayNumber() % 4 : 0;
    const phrase = run.mode === "zen" || run.tutorial || n < 3 ? "FLOW" : phrases[(Math.floor(n / 6) + offset) % phrases.length];
    const sideFor = (index, current) => {
      const nextPhrase = phrases[(Math.floor(index / 6) + offset) % phrases.length];
      const switchback = !run.tutorial && run.mode !== "zen" && (run.mode === "switch" || (run.mode === "adventure" && run.level % 4 === 0) || (index >= 6 && nextPhrase === "GATE HOP"));
      const jump = run.tutorial || run.mode === "zen" || index < 3 ? 3 : switchback ? [3, 2, 4, 3][index % 4] : [3, 2, 3, 4, 3, 2][index % 6];
      return (current + jump) % 6;
    };
    run.side = n === 0 ? 0 : run.nextSide;
    run.gate = run.side === 3 ? 1 : 0;
    run.nextSide = sideFor(n + 1, run.side);
    const pressure = Math.min(1, n / 65);
    const base = run.mode === "zen" ? 2.3 : run.mode === "blitz" ? 1.42 :
      run.mode === "adventure" ? Math.max(1.55, 1.95 - Math.log2(run.level + 1) * 0.055) : 1.85;
    const duration = run.tutorial ? 1.65 : Math.max(run.mode === "blitz" ? 1.05 : 1.25, base - pressure * 0.3) + (run.relief > 0 ? 0.3 : 0);
    if (run.relief > 0) run.relief--;
    let color = echo != null ? (echo + 1) % 6 : (run.nextColor ?? Math.floor(random() * 6));
    if (run.tutorial) color = run.tutorialStep === 0 ? 5 : 3;
    const echoOrb = !run.tutorial && phrase === "ECHO TRAIL" && n % 3 === 0;
    run.nextColor = echoOrb ? (color + 1) % 6 : (color + 1 + Math.floor(random() * 5)) % 6;
    // Retarget one persistent ball; only a fresh run launches from center.
    const entity = previous || {entityId:run.ballId};
    Object.assign(entity, {
      color, p: run.tutorial && run.tutorialStep === 0 ? 0.32 : 0, duration,
      from, to: flight.contact(run.side), previousColor: previous?.color ?? color,
      prism: !run.tutorial && n > 0 && (n % 24 === 23 || (run.relief > 0 && n % 2 === 0)),
      gold: !run.tutorial && n > 0 && (phrase === "GOLD RUSH" ||
        (run.mode === "adventure" && run.level % 3 === 0 && n % 3 === 0)),
      echo: echoOrb, reply: echo != null,
    });
    run.orb = entity;
    run.phrase = phrase;
    run.surge = phrase === "GOLD RUSH";
    run.warmup = run.tutorial ? 0 : n === 0 ? 0.45 : 0;
    if (!run.tutorial && n > 0 && n % 6 === 0) announce(phrase + "!");
    if (echo != null) announce("ECHO · FOLLOW THE COLORS");
    hud();
  }
  function hud() {
    if (!run) return;
    const r = run;
    $("runLabel").textContent = r.tutorial
      ? "FIRST FLIGHT"
      : r.mode === "adventure"
        ? `LEVEL ${r.level} · ${islandRule(r.level)}`
        : modes.find((m) => m.id === r.mode).name;
    $("score").textContent = r.score;
    $("hearts").textContent =
      r.mode === "zen"
        ? "∞"
        : r.mode === "rush"
          ? `${Math.ceil(r.time)}s`
          : "♥".repeat(Math.max(0, r.lives));
    $("runFill").style.width =
      (r.mode === "adventure"
        ? Math.min(100, (r.hits / r.goal) * 100)
        : r.mode === "rush"
          ? (r.time / 45) * 100
          : Math.min(100, ((r.combo % 8) / 8) * 100)) + "%";
    $("runGoal").textContent =
      r.mode === "adventure"
        ? `${r.hits} / ${r.goal} CATCHES`
        : r.mode === "rush"
          ? "BEAT THE CLOCK"
          : r.fever > 0
            ? "STAR POWER!"
            : `${r.combo % 8} / 8 TO STAR POWER`;
    $("comboBadge").classList.toggle("hidden", r.combo < 3);
    $("comboBadge").textContent =
      r.fever > 0
        ? "✦ STAR POWER ✦"
        : `${r.combo} IN A ROW · ×${Math.min(4, 1 + Math.floor(r.combo / 4))}`;
    $("controlHint").innerHTML = r.shield
      ? "SHIELD<br>READY"
      : "TAP A COLOR<br>TO THE GATE";
    $("flightPhrase").textContent = r.tutorial ? "TAP A COLORED SIDE" : r.phrase || "FLOW";
    $("nextOrb").style.background = palette[r.nextColor ?? 0];
    $("nextGateHint").textContent = ["↑", "↗", "↘", "↓", "↙", "↖"][r.nextSide];
    $("nextOrb").setAttribute?.("aria-label", "Next color " + (r.nextColor + 1));
    $("flightReadout").classList.toggle("hidden", r.tutorial);
    $("coach").classList.toggle("hidden", !r.tutorial);
    if (r.tutorial) {
      $("coachCount").textContent = `${r.tutorialStep + 1} / 2`;
      $("coachTitle").textContent = r.tutorialStep
        ? "YOUR TURN!"
        : "TURN THE PORTAL";
      $("coachBody").textContent = r.tutorialStep
        ? "The ball rebounds. Tap blue to match the bottom gate."
        : "Tap pink to match the glowing gate. Watch it rebound.";
    }
  }
  function turn(dir) {
    if (!run || !["playing", "ready", "countdown"].includes(run.phase) || modal) return;
    run.autoTurn = null;
    run.rotation += dir;
    run.lastTurn = run.elapsed;
    sound(260 + target() * 45, 0.045);
    haptic();
  }
  // Hit-test the gems where they are being drawn, including during a turn.
  function gemAt(clientX, clientY) {
    if (!run || !["playing", "ready", "countdown"].includes(run.phase) || modal) return null;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const x = ((clientX - box.left) * arenaW) / box.width;
    const y = ((clientY - box.top) * arenaH) / box.height;
    const g = geometry(),
      distance = Math.hypot(x - g.x, y - g.y),
      neutralRadius = g.r * 0.2;
    if (distance < Math.max(14, neutralRadius)) return null;
    const sector = Math.round(
      (Math.atan2(y - g.y, x - g.x) + Math.PI / 2 - run.angle) / (Math.PI / 3),
    );
    return ((sector % 6) + 6) % 6;
  }
  function selectGem(color) {
    if (!run || !["playing", "ready", "countdown"].includes(run.phase) || modal || color == null) return;
    const step = Math.PI / 3,
      base = run.side - color;
    // Pick the equivalent orientation nearest the visible ring, rather than a
    // queued destination. Rapid taps can then retarget without a long spin.
    const destination = base + 6 * Math.round((run.angle / step - base) / 6);
    const from = run.angle,
      to = destination * step;
    run.rotation = destination;
    run.lastTurn = run.elapsed;
    run.tapCue = { color, life: 0.42 };
    if (reduced() || Math.abs(to - from) < 1e-6) {
      run.angle = to;
      run.autoTurn = null;
    } else
      run.autoTurn = {
        from,
        to,
        elapsed: 0,
        duration: 0.18 + 0.035 * Math.abs((to - from) / step),
      };
    sound(330 + color * 45, 0.06);
    haptic();
  }
  function announce(text) {
    run.event = text;
    run.eventTime = 1.15;
    $("eventText").textContent = text;
  }
  function burst(color, count = 20) {
    if (reduced()) return;
    const g = geometry(), contact = flight.contact(run.side),
      x = g.x + contact.x * g.r, y = g.y + contact.y * g.r;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 30 + Math.random() * 150;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.55 + Math.random() * 0.4,
        color,
        size: 2 + Math.random() * 5,
      });
    }
  }
  function catchOrb() {
    const r = run,
      o = r.orb,
      hit = o.prism || r.fever > 0 || target() === o.color;
    r.lastContact = {...o.to};
    r.contactCount = (r.contactCount || 0) + 1;
    if (r.tutorial) {
      if (hit) {
        burst(palette[o.color], 24);
        sound(790, 0.15);
        r.score += 10;
        r.tutorialStep++;
        if (r.tutorialStep >= 2) {
          data.tutorial = true;
          save();
          const m = r.mode,
            l = r.level;
          const contact = {...o.to}, trail = r.ballTrail, ballId = r.ballId;
          start(m, l, true);
          run.ballId = ballId;
          Object.assign(o, run.orb, {entityId:ballId, from:contact, p:0, previousColor:o.color});
          run.orb = o;
          run.lastContact = contact; run.ballTrail = trail; run.warmup = 0;
          readyRun("lesson");
          return;
        }
        spawn();
      } else {
        r.orb.p = 1;
        spawn();
        toast("Tap the matching color to the glowing gate.");
      }
      hud();
      return;
    }
    if (hit) {
      r.hits++;
      r.combo++;
      r.bestCombo = Math.max(r.bestCombo, r.combo);
      if (r.combo % 8 === 0) {
        r.fever = 3;
        announce("STAR POWER!");
        sound(1040, 0.2);
      }
      const multiplier = Math.min(4, 1 + Math.floor(r.combo / 4)),
        coins = (o.gold ? 7 : o.reply ? 3 : 1) + (r.fever > 0 ? 2 : 0);
      r.score += 10 * multiplier * (r.mode === "blitz" ? 2 : 1);
      r.earned += coins;
      r.flash = 0.26;
      burst(o.prism ? "#fff1b5" : palette[o.color], o.gold ? 32 : 20);
      sound(520 + Math.min(500, r.combo * 35), 0.1);
      haptic();
      if (r.fever > 0 && r.combo % 8 !== 0) r.fever--;
      if (o.gold) {
        r.goldChain++;
        if (r.goldChain % 3 === 0) { r.earned += 12; announce("TREASURE CHAIN · +12"); }
        else announce("+7 GOLDEN CATCH!");
      } else r.goldChain = 0;
      if (r.combo % 12 === 0 && r.lives < 3 && !["blitz", "rush", "zen"].includes(r.mode)) {
        r.lives++; announce("HEART RESTORED!");
      }
      if (o.echo) r.nextEcho = o.color;
      if (r.mode === "rush") r.time = Math.min(50, r.time + 0.6);
      if (r.mode === "adventure" && r.hits >= r.goal) {
        finish(true);
        return;
      }
    } else {
      r.combo = 0;
      r.fever = 0;
      r.misses++;
      r.relief = 3;
      r.goldChain = 0;
      r.shake = 0.24;
      burst("#ffffff", 12);
      sound(150, 0.15);
      if (r.shield) {
        r.shield = false;
        announce("SHIELD SAVE!");
      } else if (r.mode === "rush") {
        r.time = Math.max(0, r.time - 3);
        announce("−3 SECONDS");
      } else if (r.mode !== "zen") r.lives--;
      if (r.lives <= 0 || r.time <= 0) {
        finish(false);
        return;
      }
    }
    spawn();
    hud();
  }
  function settle() {
    const r = run;
    if (r.settled) return;
    r.settled = true;
    // A run can settle at game over and again after a rewarded continue. Deposit
    // only the difference from the last settlement; the first result stays earned.
    const hitDelta = r.hits - (r.bankedHits || 0),
      coinDelta = r.earned - (r.bankedCoins || 0);
    data.coins += coinDelta;
    data.xp += hitDelta;
    data.chest += hitDelta;
    data.stats.hits += hitDelta;
    refreshDay();
    data.quests.hits += hitDelta;
    if (!r.counted) {
      data.stats.runs++;
      data.quests.runs++;
      r.counted = true;
    }
    data.stats.combo = Math.max(data.stats.combo, r.bestCombo);
    data.quests.combo = Math.max(data.quests.combo, r.bestCombo);
    const recordKey = r.mode === "daily" ? "daily-" + r.day : r.mode;
    data.bests[recordKey] = Math.max(data.bests[recordKey] || 0, r.score);
    r.bankedHits = r.hits;
    r.bankedCoins = r.earned;
    save();
    homeUpdate();
  }
  function finish(win) {
    if (!run || run.phase === "finished") return;
    run.phase = "finished";
    run.win = win;
    run.stars = win ? (run.misses === 0 ? 3 : run.misses === 1 ? 2 : 1) : 0;
    if (win && run.mode === "adventure") {
      const old = data.stars[run.level] || 0;
      data.stars[run.level] = Math.max(old, run.stars);
      if (!old) run.earned += 20 + Math.min(90, Math.floor(Math.log2(run.level + 1) * 8));
      data.level = Math.max(data.level, run.level + 1);
    }
    settle();
    result();
    sound(win ? 880 : 240, 0.2);
  }
  function result() {
    const r = run;
    show(
      "result",
      `<div class="eyebrow">${r.mode === "adventure" ? `ISLAND ${r.level}` : modes.find((m) => m.id === r.mode).name}</div><h2 id="modalTitle">${r.win ? "Beautiful flight!" : r.mode === "zen" ? "A moment well spent" : r.mode === "rush" ? "Time’s up!" : "One more flight?"}</h2><div class="stars">${[1, 2, 3].map((i) => icon("star", i > r.stars && r.mode === "adventure" ? "off" : r.mode !== "adventure" && i > Math.min(3, Math.floor(r.hits / 8)) ? "off" : "")).join("")}</div><div class="result-score">${r.score}</div><div class="result-stats"><div>CATCHES<b>${r.hits}</b></div><div>BEST STREAK<b>${r.bestCombo}</b></div><div>COINS<b>+${r.earned}</b></div></div>${r.win ? `<button class="button" data-action="next">NEXT ISLAND →</button>` : `<button class="button" data-action="retry">FLY AGAIN</button>`}${!r.win && !r.continued && r.mode !== "zen" ? `<div class="button-row"><button class="button purple" data-action="continue-coins" ${data.coins < 60 ? "disabled" : ""}>Continue · 60 ${icon("coin")}</button>${window.BouncingDotAds?.available() ? '<button class="button ad" data-action="continue-ad">▶ Watch ad<br>+1 life · keep your run</button>' : ""}</div>` : ""}<div class="button-row"><button class="button quiet" data-action="home">HOME</button><button class="button quiet" data-action="share">SHARE SCORE</button></div>`,
    );
  }
  function hidePreparation() {
    $("resumeOverlay").classList.add("hidden");
    $("play").classList.remove("preparing", "counting");
  }
  function resumeRun(source = "ad") {
    const r = run;
    if (!r || r.phase !== "finished" || r.continued) return;
    r.continued = true; r.phase = "ready"; r.lives = 1; r.shield = true;
    r.relief = 3; r.time = Math.max(15, r.time); r.combo = 0;
    r.settled = false; r.shake = 0;
    $("modal").classList.add("hidden"); modal = "";
    // A missed contact rebounds there. Mid-flight recoveries preserve the route.
    if (!r.orb || r.orb.p >= 1) spawn();
    r.orb.duration = Math.max(2, r.orb.duration);
    hud(); last = performance.now();
    readyRun(source);
  }
  function readyRun(reason = run?.resumeReason || "pause") {
    if (!run) return;
    run.phase = "ready"; run.resumeReason = reason;
    const saved = ["ad", "coins"].includes(reason);
    $("resumeKicker").textContent = saved ? "SECOND WIND" : reason === "lesson" ? "YOU’VE GOT IT" : "FLIGHT PAUSED";
    $("resumeTitle").textContent = saved ? "Your flight is saved" : reason === "lesson" ? "Let’s fly" : "Pick up your flight";
    $("resumeStatus").textContent = saved ? "1 heart · cloud shield ready" : reason === "lesson" ? "Match the color · follow the gate" : `${run.score} points · ${run.mode === "zen" ? "no lives to lose" : run.shield ? "shield ready" : "same flight"}`;
    $("resumeCount").textContent = saved ? "✦" : reason === "lesson" ? "✓" : "Ⅱ";
    $("resumeButtonLabel").textContent = saved ? "CONTINUE FLIGHT" : reason === "lesson" ? "START FLIGHT" : "RESUME FLIGHT";
    $("resumeButton").classList.remove("hidden"); $("resumeButton").disabled = false;
    $("resumeHint").textContent = "Line up your color. The dot is held.";
    $("resumeSwatch").style.background = palette[run.orb.color];
    $("resumeSwatch").textContent = ["●", "▲", "✚", "◆", "★", "♥"][run.orb.color];
    $("resumeDirection").textContent = ["↑", "↗", "↘", "↓", "↙", "↖"][run.side];
    $("play").classList.add("preparing"); $("play").classList.remove("counting");
    $("resumeOverlay").classList.remove("hidden"); $("resumeButton").focus();
  }
  function beginCountdown() {
    if (!run || run.phase !== "ready" || adPending) return;
    run.phase = "countdown"; run.countdown = 3; run.lastCountdownNumber = 3;
    $("play").classList.add("counting"); $("resumeButton").classList.add("hidden");
    $("resumeTitle").textContent = "Get ready";
    $("resumeHint").textContent = "You can still line up the matching gem.";
    $("resumeCount").textContent = "3"; last = performance.now();
  }
  function pause(reason = "pause") {
    if (!run || !["playing", "ready", "countdown"].includes(run.phase)) return;
    hidePreparation(); run.phase = "paused";
    run.pauseCause = reason === "background" ? "background" : "pause";
    const r = run;
    show("pause", `<div class="pause-heading"><span class="pause-emblem">Ⅱ</span><div><div class="eyebrow">${r.pauseCause === "background" ? "WELCOME BACK" : "TAKE A BREATHER"}</div><h2 id="modalTitle">Flight paused</h2></div></div><div class="pause-stats"><span><b>${r.score}</b> POINTS</span><span><b>${r.hits}</b> CATCHES</span><span><b>${r.mode === "zen" ? "∞" : Math.max(0,r.lives)}</b> HEARTS</span></div><p class="subtitle pause-copy">Resume with a 3-second countdown.</p><button class="button" data-action="resume-pause">${icon("play")} RESUME FLIGHT</button><div class="button-row pause-secondary"><button class="button quiet" data-action="restart">↻ RESTART</button><button class="button quiet" data-action="end-run">END RUN</button></div>`);
  }
  function resumePause() {
    if (!run || run.phase !== "paused" || modal !== "pause" || adPending) return;
    $("modal").classList.add("hidden"); modal = "";
    readyRun(); beginCountdown();
  }
  function settings() {
    if (run?.phase === "playing") run.phase = "paused";
    show(
      "settings",
      `<div class="eyebrow">A LITTLE MORE YOU</div><h2 id="modalTitle">Settings</h2>${[
        ["music", "star", "Music", "A little melody for the sky"],
        ["sound", "sound", "Sound", "Handmade arcade tones"],
        ["motion", "orb", "Motion", "Floating scenery and celebrations"],
        ["haptics", "bolt", "Haptics", "A little tap on every turn"],
        ["labels", "target", "Color symbols", "Extra shapes on every gem"],
      ]
        .map(
          ([key, i, title, desc]) =>
            `<div class="setting">${icon(i)}<span>${title}<small>${desc}</small></span><button class="toggle ${data[key] ? "on" : ""}" data-toggle="${key}">${data[key] ? "ON" : "OFF"}</button></div>`,
        )
        .join(
          "",
        )}<button class="button blue" data-action="lesson">REPLAY THE WALKTHROUGH</button><button class="button quiet" data-action="ad-info">ADS & DATA</button><button class="button" data-action="close">ALL SET</button><p class="subtitle">Skybound 4.5.0 · Progress saved on this device.</p>`,
    );
  }
  function adInfo() {
    show("ad-info", `<h2 id="modalTitle">Ads & data</h2><p class="subtitle">Ads are optional. Choose a shown reward or keep playing without watching.</p><p class="subtitle">Adsgram, Monetag and OnClickA receive identifiers and device/network information needed to serve ads and check rewards. Cloudflare stores reward records to prevent duplicate gifts.</p><p class="subtitle">Game progress is saved on this device. Ad rewards need Telegram and an internet connection. A delayed verified coin gift can be recovered by reopening the shop.</p><button class="button" data-action="settings">BACK TO SETTINGS</button>`);
  }
  function collection() {
    show(
      "collection",
      `<div class="eyebrow">LITTLE DOTS, BIG PERSONALITY</div><h2 id="modalTitle">Your sky crew</h2><p class="subtitle">Unlock a friend. Make every flight yours.</p><div class="grid">${skins.map((s) => `<button class="item-card ${data.skin === s.id ? "selected" : ""}" data-skin="${s.id}"><div class="orb-preview" style="--orb:${s.color};--orb-dark:${s.dark}"></div><b>${s.name}</b><small>${data.owned.includes(s.id) ? (data.skin === s.id ? "✓ Flying with you" : "Tap to equip") : `${s.cost} coins`}</small></button>`).join("")}</div><button class="button" data-action="close">LET’S FLY</button>`,
    );
  }
  function shop(refresh = true) {
    show(
      "shop",
      `<div class="eyebrow">${data.coins} COINS TO MAKE YOURS</div><h2 id="modalTitle">Cloud market</h2><div class="grid"><button class="item-card" data-buy="shield">${icon("shield")}<b>Cloud shield</b><small>Save one miss next run<br>35 coins · Owned ${data.shield}</small></button><button class="item-card" data-action="collection">${icon("orb")}<b>Meet the crew</b><small>Six collectible friends<br>From 90 coins</small></button>${[
        { id: "petal", name: "Petal trail", icon: "gift", cost: 120 },
        { id: "star", name: "Stardust trail", icon: "star", cost: 180 },
      ]
        .map(
          (t) =>
            `<button class="item-card ${data.trail === t.id ? "selected" : ""}" data-trail="${t.id}">${icon(t.icon)}<b>${t.name}</b><small>${data.trails.includes(t.id) ? (data.trail === t.id ? "✓ Equipped" : "Tap to equip") : `${t.cost} coins`}</small></button>`,
        )
        .join(
          "",
        )}</div>${shopGiftHTML()}<button class="button quiet" data-action="daily">${icon("gift")} DAILY GIFT</button><button class="button" data-action="close">DONE</button>`,
    );
    if (refresh) refreshShop();
  }
  function formatWait(seconds) {
    const minutes = Math.max(0, Math.ceil(seconds / 60));
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }
  function shopGiftHTML() {
    const ads = window.BouncingDotAds;
    const pending = ads?.pendingShop?.() || (shopState?.activeAttempt?.kind === "shop" && shopState.activeAttempt.clientComplete ? shopState.activeAttempt : null);
    const seconds = shopState ? Math.max(0, Math.ceil((shopState.nextAt - (Date.now() + (shopState.clockOffset || 0))) / 1000)) : 0;
    const wait = seconds ? formatWait(seconds) : "";
    const dailyLimit = shopState?.dailyLimit || 2;
    const cooldownLabel = (shopState?.cooldownSeconds || 3600) === 1800 ? "30-minute cooldown" : "one-hour cooldown";
    const title = pending ? "Your gift is waiting" : "Sky gift · +45 coins";
    let detail = !ads?.available() ? "Open in Telegram while online" : !shopState ? "Checking availability…" :
      shopState.remainingToday === 0 ? `Today’s gifts claimed · resets in ${wait}` :
      seconds ? `Next gift in ${wait} · ${shopState.remainingToday}/${dailyLimit} left today` : `${shopState.remainingToday}/${dailyLimit} left today · ${cooldownLabel}`;
    if (shopState?.activeAttempt && shopState.activeAttempt.kind !== "shop") detail = "Finish your pending continue reward first";
    if (pending) detail = "View complete · check its confirmation";
    if (shopState?.error) detail = "Couldn’t check. Tap to try again.";
    const enabled = ads?.available() && (pending || shopState?.canWatch || shopState?.error);
    return `<section class="sky-gift">${icon("gift")}<div><b>${title}</b><small id="giftDetail">${detail}</small></div><button class="gift-watch" data-action="shop-ad" ${!enabled || adPending ? "disabled" : ""}>${pending ? "CHECK" : shopState?.error ? "RETRY" : "▶ +45"}</button></section><p class="gift-note">Coins buy orbs, trails, shields and continues. Daily reset: 00:00 UTC.</p>`;
  }
  function syncShopWallet(state) {
    if (!/^[1-9]\d{0,15}$/.test(state?.walletOwner || "") || !Number.isSafeInteger(state.totalShopCoins) || state.totalShopCoins < 0 || state.totalShopCoins > 1e8 || state.totalShopCoins % 45 !== 0) return;
    const old = Math.max(0, Number(data.shopWallets[state.walletOwner]) || 0);
    const delta = Math.max(0, state.totalShopCoins - old);
    if (delta) {
      // Persist the cumulative checkpoint with the coins in one localStorage write.
      data.shopWallets[state.walletOwner] = state.totalShopCoins;
      rewardCoins(delta);
      toast(`+${delta} coins · your sky gift!`);
    }
  }
  async function refreshShop() {
    const request = ++shopRequest;
    if (!window.BouncingDotAds?.available()) return;
    try {
      const state = await window.BouncingDotAds.shopStatus();
      if (request !== shopRequest) return;
      syncShopWallet(state);
      shopState = { ...state, clockOffset: state.serverNow - Date.now() };
    } catch (_) {
      if (request !== shopRequest) return;
      shopState = { error: true };
    }
    if (modal === "shop" && !adPending) shop(false);
  }
  async function shopAd(button) {
    if (adPending) return;
    if (shopState?.error) { shopState = null; shop(false); await refreshShop(); return; }
    let pending = window.BouncingDotAds?.pendingShop?.() ||
      (shopState?.activeAttempt?.kind === "shop" && shopState.activeAttempt.clientComplete ? shopState.activeAttempt : null);
    if (!pending && !shopState?.canWatch) { await refreshShop(); return; }
    const runId = pending?.runId || window.crypto?.randomUUID?.();
    if (!runId) { toast("Close and reopen the app to enable rewards."); return; }
    adPending = true;
    button.disabled = true;
    musicSync();
    try {
      const grant = await window.BouncingDotAds.showRewarded({ kind: "shop", runId, returnGrant: true, onStatus: (text) => button.textContent = text });
      if (grant) syncShopWallet(grant);
      else toast("View not completed. Your gift slot was not used.");
    } catch (e) { toast(e?.message || "Gift unavailable. Try again."); }
    finally { adPending = false; musicSync(); await refreshShop(); }
  }
  function questDefs() {
    return [
      {
        key: "hits",
        goal: 20,
        reward: 30,
        title: "Catch a little sunshine",
        desc: "Catch 20 dots",
        icon: "orb",
      },
      {
        key: "runs",
        goal: 3,
        reward: 25,
        title: "Back for more",
        desc: "Finish 3 runs",
        icon: "map",
      },
      {
        key: "combo",
        goal: 8,
        reward: 40,
        title: "Find your rhythm",
        desc: "Catch 8 in a row",
        icon: "bolt",
      },
    ];
  }
  function quests() {
    refreshDay();
    show(
      "quests",
      `<div class="eyebrow">A FRESH REASON TO FLY</div><h2 id="modalTitle">Today’s quests</h2><p class="subtitle">New goals every day. Coins earned by playing.</p>${questDefs()
        .map(
          (q, i) =>
            `<div class="quest-row">${icon(q.icon)}<div><b>${q.title}</b><small>${q.desc} · ${Math.min(q.goal, data.quests[q.key])}/${q.goal}</small><span class="meter"><i style="width:${Math.min(100, (data.quests[q.key] / q.goal) * 100)}%"></i></span></div><button data-quest="${i}" ${data.quests.claimed.includes(i) || data.quests[q.key] < q.goal ? "disabled" : ""}>${data.quests.claimed.includes(i) ? "✓" : `+${q.reward}`}</button></div>`,
        )
        .join(
          "",
        )}<button class="button purple" data-action="daily">OPEN DAILY GIFTS</button><button class="button" data-action="close">BACK TO THE SKY</button>`,
    );
  }
  function daily() {
    const next =
      data.daily.last === dayNumber()
        ? data.daily.streak - 1
        : data.daily.last === dayNumber() - 1
          ? data.daily.streak % 7
          : 0;
    show(
      "daily",
      `${icon("gift", "big-art")}<h2 id="modalTitle">A gift from the sky</h2><p class="subtitle">One gift each day. Seven days of little wins.</p><div class="daily-grid">${[15, 20, 25, 30, 40, 50, 100].map((n, i) => `<div class="daily-day ${i === next ? "current" : ""} ${i < next ? "claimed" : ""}">DAY ${i + 1}${icon(i === 6 ? "chest" : "coin")}+${n}</div>`).join("")}</div><button class="button" data-action="claim-daily" ${data.daily.last === dayNumber() ? "disabled" : ""}>${data.daily.last === dayNumber() ? "COME BACK TOMORROW" : `CLAIM ${[15, 20, 25, 30, 40, 50, 100][next]} COINS`}</button><button class="button quiet" data-action="close">BACK</button>`,
    );
  }
  function chest() {
    show(
      "chest",
      `${chestArt("big-art")}<h2 id="modalTitle">Sky chest</h2><p class="subtitle">Every catch fills it. Every chest holds 50 coins<br>and a cloud shield. Keep what you earn.</p><div class="reward-display">${Math.min(data.chest, 40)} / 40</div><span class="meter"><i style="width:${Math.min(100, (data.chest / 40) * 100)}%"></i></span><button class="button" data-action="claim-chest" ${data.chest < 40 ? "disabled" : ""}>${data.chest >= 40 ? "OPEN YOUR CHEST" : "KEEP CATCHING"}</button><button class="button quiet" data-action="close">BACK</button>`,
    );
  }
  function journey() {
    const first = Math.max(1, data.level - 3);
    journeyState = { first, last: first + 11, busy: false };
    show("journey", `<header class="journey-header"><div><span class="eyebrow">THE ENDLESS SKY</span><h2 id="modalTitle">Your journey</h2></div><button data-action="journey" class="journey-current">ISLAND ${data.level}</button></header><div id="journeyScroll" class="journey-scroll" tabindex="0" aria-label="Scrollable island journey"><div id="journeyRows"></div></div><footer class="journey-footer"><span>${islandRule(data.level)} · ${Object.values(data.stars).reduce((a, b) => a + b, 0)} stars</span><button class="button" data-action="play-adventure">PLAY ISLAND ${data.level} →</button></footer>`);
    renderJourney();
    const scroll = $("journeyScroll");
    scroll.scrollTop = Math.max(0, (data.level - first - 1) * 128);
    scroll.addEventListener("scroll", extendJourney, { passive: true });
  }
  function renderJourney() {
    const { first, last } = journeyState;
    let html = "";
    const xAt = (n) => 50 + Math.sin(n * 1.12) * 25;
    for (let n = first; n <= last; n++) {
      const x = xAt(n), next = xAt(n + 1), locked = n > data.level;
      html += `<div class="journey-step ${Math.floor((n - 1) / 12) % 2 ? "dusk-step" : ""}"><svg viewBox="0 0 100 128" preserveAspectRatio="none" aria-hidden="true"><path d="M${x} 46 C${x} 95 ${next} 85 ${next} 174"/></svg><button style="left:${x}%" class="level-node ${n === data.level ? "current" : ""}" data-level="${n}" ${locked ? "disabled" : ""} aria-label="Island ${n}${locked ? ", locked" : ""}">${locked ? icon("lock") : n}<small>${n === data.level ? "PLAY" : "★".repeat(data.stars[n] || 0) || "·"}</small></button><span class="island-name" style="${x > 50 ? "left:8%" : "right:8%"}"><b>ISLAND ${n}</b><small>${islandRule(n)}</small></span></div>`;
    }
    $("journeyRows").innerHTML = html;
  }
  function extendJourney() {
    if (!journeyState || journeyState.busy || modal !== "journey") return;
    const el = $("journeyScroll"), state = journeyState;
    state.busy = true;
    let shift = 0, changed = false;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 220) {
      state.last += 8; changed = true;
      if (state.last - state.first >= 40) { state.first += 8; shift = -1024; }
    } else if (el.scrollTop < 160 && state.first > 1) {
      const count = Math.min(8, state.first - 1);
      state.first -= count; shift = count * 128; changed = true;
      if (state.last - state.first >= 40) state.last -= 8;
    }
    if (changed) {
      const old = el.scrollTop;
      renderJourney();
      el.scrollTop = old + shift;
    }
    state.busy = false;
  }
  function rewardCoins(n) {
    data.coins += n;
    save();
    homeUpdate();
    for (let i = 0; i < (reduced() ? 0 : 12); i++) {
      const e = document.createElement("span");
      e.className = "flying-coin";
      e.innerHTML = icon("coin");
      e.style.left = sceneW * 0.5 + (Math.random() - 0.5) * 70 + "px";
      e.style.top = sceneH * 0.5 + (Math.random() - 0.5) * 70 + "px";
      e.style.setProperty("--dx", -sceneW * 0.15 + "px");
      e.style.setProperty("--dy", -sceneH * 0.45 + "px");
      e.style.animationDelay = i * 0.03 + "s";
      $("rewardFx").appendChild(e);
      setTimeout(() => e.remove(), 1500);
    }
    sound(920, 0.2);
  }
  async function adContinue(button) {
    if (adPending || !run || run.phase !== "finished" || run.win || run.mode === "zen" || run.continued) return;
    const original = run;
    original.rewardRunId ||= window.crypto?.randomUUID?.();
    adPending = true;
    musicSync();
    button.disabled = true;
    button.textContent = "Opening ad…";
    try {
      const success = await window.BouncingDotAds.showRewarded({
        runId: original.rewardRunId,
        onStatus: (text) => {
          button.textContent = text;
        },
      });
      if (success && run === original) resumeRun();
    } catch (error) {
      toast(error?.message || "Reward unavailable. Your coins are safe.");
    } finally {
      adPending = false;
      musicSync();
      if (run === original && run.phase === "finished") {
        result();
        const retry = $("modalBody").querySelector(
          '[data-action="continue-ad"]',
        );
        if (retry && window.BouncingDotAds.hasPending?.(original.rewardRunId))
          retry.textContent = "CHECK REWARD · CONTINUE";
      }
    }
  }
  const actions = {
    home: goHome,
    close,
    settings,
    collection,
    shop,
    quests,
    daily,
    chest,
    journey,
    play: () => start(),
    "play-adventure": () => start("adventure"),
    left: () => turn(-1),
    right: () => turn(1),
    pause,
    retry: () => start(run.mode, run.level, true),
    restart: () => start(run.mode, run.level, true),
    next: () => start("adventure", run.level + 1, true),
    "skip-tutorial": () => {
      data.tutorial = true;
      save();
      start(run.mode, run.level, true);
    },
    lesson: () => {
      data.tutorial = false;
      start("adventure", data.level);
    },
    "end-run": () => {
      if (run) {
        run.tutorial ? goHome() : finish(false);
      }
    },
    "mode-prev": () => {
      selected = (selected + modes.length - 1) % modes.length;
      homeUpdate();
      sound(400);
    },
    "mode-next": () => {
      selected = (selected + 1) % modes.length;
      homeUpdate();
      sound(450);
    },
    "continue-coins": () => {
      if (run?.phase === "finished" && !run.continued && data.coins >= 60) {
        data.coins -= 60;
        save();
        homeUpdate();
        resumeRun("coins");
      }
    },
    "resume-pause": resumePause,
    "continue-ad": adContinue,
    "shop-ad": shopAd,
    "ad-info": adInfo,
    "ready": beginCountdown,
    "claim-chest": () => {
      if (data.chest >= 40) {
        data.chest -= 40;
        data.shield++;
        data.chests++;
        rewardCoins(50);
        show(
          "reward",
          `${chestArt("big-art")}<h2 id="modalTitle">A sky full of treasures!</h2><div class="reward-display">${icon("coin")}+50</div><p class="subtitle">+1 Cloud shield · Ready for your next flight</p><button class="button" data-action="close">LOVELY!</button>`,
        );
      }
    },
    "claim-daily": () => {
      const d = dayNumber();
      if (data.daily.last === d) return;
      data.daily.streak =
        data.daily.last === d - 1 ? (data.daily.streak % 7) + 1 : 1;
      data.daily.last = d;
      const n = [15, 20, 25, 30, 40, 50, 100][data.daily.streak - 1];
      rewardCoins(n);
      daily();
      toast(`+${n} coins. See you tomorrow!`);
    },
    share: async () => {
      const text = `I scored ${run?.score || 0} in Bouncing Dot: Skybound!`,
        url = location.href.split("#")[0];
      try {
        if (navigator.share)
          await navigator.share({ title: "Bouncing Dot: Skybound", text, url });
        else {
          await navigator.clipboard.writeText(`${text} ${url}`);
          toast("Score link copied!");
        }
      } catch (_) {}
    },
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || adPending) return;
    const action = b.dataset.action;
    if (action && Object.prototype.hasOwnProperty.call(actions, action)) actions[action](b);
    musicSync(true);
    if (b.dataset.mode != null) {
      const index = Number(b.dataset.mode);
      if (Number.isInteger(index) && index >= 0 && index < modes.length) { selected = index; homeUpdate(); }
    }
    if (["music", "sound", "motion", "haptics", "labels"].includes(b.dataset.toggle)) {
      data[b.dataset.toggle] = !data[b.dataset.toggle];
      musicSync(true);
      save();
      homeUpdate();
      settings();
    }
    if (b.dataset.skin) {
      const s = skins.find((s) => s.id === b.dataset.skin);
      if (!s) return;
      if (!data.owned.includes(s.id)) {
        if (data.coins < s.cost) {
          toast(`${s.cost - data.coins} more coins to meet ${s.name}`);
          return;
        }
        data.coins -= s.cost;
        data.owned.push(s.id);
        sound(800);
      }
      data.skin = s.id;
      save();
      homeUpdate();
      collection();
    }
    if (b.dataset.buy === "shield") {
      if (data.coins < 35) {
        toast("35 coins unlock a cloud shield");
        return;
      }
      if (data.shield >= 9) {
        toast("Your shield pouch is full");
        return;
      }
      data.coins -= 35;
      data.shield++;
      save();
      homeUpdate();
      shop();
      sound(750);
    }
    if (["petal", "star"].includes(b.dataset.trail)) {
      const t = b.dataset.trail,
        cost = t === "star" ? 180 : 120;
      if (!data.trails.includes(t)) {
        if (data.coins < cost) {
          toast(`${cost - data.coins} more coins to unlock`);
          return;
        }
        data.coins -= cost;
        data.trails.push(t);
      }
      data.trail = t;
      save();
      homeUpdate();
      shop();
    }
    if (b.dataset.quest != null) {
      const i = Number(b.dataset.quest),
        q = questDefs()[i];
      if (
        q &&
        data.quests[q.key] >= q.goal &&
        !data.quests.claimed.includes(i)
      ) {
        data.quests.claimed.push(i);
        rewardCoins(q.reward);
        quests();
      }
    }
    if (b.dataset.level && Number.isSafeInteger(Number(b.dataset.level)) && Number(b.dataset.level) > 0 && Number(b.dataset.level) <= data.level) start("adventure", Number(b.dataset.level), true);
  });
  let pointer = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (
      e.isPrimary === false ||
      (e.button != null && e.button !== 0) ||
      pointer
    )
      return;
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      gem: gemAt(e.clientX, e.clientY),
    };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const p = pointer;
    pointer = null;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (Math.hypot(dx, dy) > 20) {
      if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx));
      return;
    }
    if (p.gem != null) {
      selectGem(p.gem);
      return;
    }
    // The center is neutral. Empty side taps never fall back to left/right steps.

  });
  canvas.addEventListener("pointercancel", (e) => {
    if (pointer?.id === e.pointerId) pointer = null;
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (pointer?.id === e.pointerId) pointer = null;
  });
  document.addEventListener("keydown", (e) => {
    if (adPending) return;
    if (modal && e.key === "Tab") {
      const buttons = [
        $("modal").querySelector(".close"),
        ...$("modalBody").querySelectorAll("button:not([disabled])"),
      ].filter((b) => b.getClientRects().length);
      const first = buttons[0],
        lastButton = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastButton?.focus();
      } else if (!e.shiftKey && document.activeElement === lastButton) {
        e.preventDefault();
        first?.focus();
      }
      return;
    }

    if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code))
      e.preventDefault();
    if (e.code === "Escape") {
      modal ? close() : pause();
      return;
    }
    if (modal) return;
    if (["ArrowLeft", "KeyA"].includes(e.code)) turn(-1);
    if (["ArrowRight", "KeyD"].includes(e.code)) turn(1);
    if (["Space", "Enter"].includes(e.code) && run?.phase === "ready") beginCountdown();
    else if (e.code === "Space") pause();
  });
  document.addEventListener("visibilitychange", () => {
    musicSync();
    if (document.hidden && ["playing", "countdown"].includes(run?.phase)) pause("background");
    last = performance.now();
  });
  function fit() {
    document.documentElement.style.setProperty(
      "--vh",
      (window.visualViewport?.height || innerHeight) + "px",
    );
    resize();
  }
  window.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
  let tg = false;
  function telegram() {
    if (tg || !window.Telegram?.WebApp) return;
    tg = true;
    const t = window.Telegram.WebApp;
    t.ready();
    t.expand();
    t.setHeaderColor?.("#143c68");
    t.setBackgroundColor?.("#143c68");
    t.disableVerticalSwipes?.();
    t.onEvent?.("viewportChanged", fit);
    t.onEvent?.("deactivated", () => {
      if (["playing", "countdown"].includes(run?.phase)) pause("background");
      musicAudio?.pause();
    });
    t.onEvent?.("activated", () => {
      last = performance.now();
      musicSync();
      if (modal === "shop") refreshShop();
    });
    if (run) warm();
    if (modal === "shop") shop();
  }
  window.addEventListener("telegramready", telegram);
  window.addEventListener("online", () => { if (modal === "shop") refreshShop(); });
  window.addEventListener("offline", () => { if (modal === "shop" && !adPending) shop(false); });
  function rounded(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }
  function star(c, x, y, r, color, rotation = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        rr = i % 2 ? r * 0.43 : r;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  function orb(c, x, y, r, color, dark, time, face = true) {
    c.save();
    c.translate(x, y);
    const g = c.createRadialGradient(
      -r * 0.35,
      -r * 0.45,
      1,
      0,
      r * 0.4,
      r * 1.5,
    );
    g.addColorStop(0, "#fff8df");
    g.addColorStop(0.22, color);
    g.addColorStop(1, dark);
    c.shadowColor = dark + "77";
    c.shadowBlur = 14;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 2;
    c.strokeStyle = "#ffffffac";
    c.stroke();
    c.fillStyle = "#fff9";
    c.beginPath();
    c.ellipse(-r * 0.32, -r * 0.46, r * 0.27, r * 0.13, -0.6, 0, Math.PI * 2);
    c.fill();
    if (face) {
      const blink = Math.sin(time * 0.77) > 0.994;
      c.fillStyle = "#25496c";
      for (const ex of [-0.32, 0.32]) {
        c.beginPath();
        c.ellipse(
          r * ex,
          r * 0.02,
          r * 0.085,
          blink ? 1 : r * 0.12,
          0,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.strokeStyle = "#25496c";
      c.lineWidth = Math.max(1.5, r * 0.05);
      c.lineCap = "round";
      c.beginPath();
      c.arc(0, r * 0.12, r * 0.19, 0.2, Math.PI - 0.2);
      c.stroke();
      c.fillStyle = "#f291ac66";
      c.beginPath();
      c.ellipse(-r * 0.48, r * 0.2, r * 0.13, r * 0.07, 0, 0, Math.PI * 2);
      c.ellipse(r * 0.48, r * 0.2, r * 0.13, r * 0.07, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (face) {
      const id = skin().id;
      if (id === "sprout") {
        c.fillStyle = "#77b94f";
        c.beginPath();
        c.ellipse(4, -r - 2, r * 0.28, r * 0.13, -0.5, 0, Math.PI * 2);
        c.fill();
      } else if (id === "mellow") {
        c.fillStyle = "#ffd566";
        c.strokeStyle = "#fff4be";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-r * 0.45, -r * 0.65);
        c.lineTo(-r * 0.5, -r * 1.15);
        c.lineTo(-r * 0.12, -r * 0.95);
        c.lineTo(0, -r * 1.3);
        c.lineTo(r * 0.18, -r * 0.95);
        c.lineTo(r * 0.5, -r * 1.15);
        c.lineTo(r * 0.42, -r * 0.65);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (id === "luna") {
        c.fillStyle = "#fff0b8";
        c.font = `900 ${r * 0.7}px Arial`;
        c.textAlign = "center";
        c.fillText("☾", 0, -r * 0.36);
      } else if (id === "berry") {
        c.fillStyle = "#e968ae";
        c.font = `900 ${r * 0.7}px Arial`;
        c.textAlign = "center";
        c.fillText("♥", 0, -r * 0.75);
      }
    }
    c.restore();
  }
  function drawPortal(c, x, y, r, angle, time, labels = false, fever = false) {
    c.save();
    c.translate(x, y);
    const glow = c.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.45);
    glow.addColorStop(0, fever ? "#ffeaa877" : "#b2eefe66");
    glow.addColorStop(0.7, "#b2ebff33");
    glow.addColorStop(1, "#b2ebff00");
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#254a7288";
    c.lineWidth = 26;
    c.beginPath();
    c.arc(0, 5, r * 0.91, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = "#fff1ca";
    c.lineWidth = 22;
    c.beginPath();
    c.arc(0, 0, r * 0.91, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = "#bf93b5";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, r * 0.91 - 14, 0, Math.PI * 2);
    c.stroke();
    c.save();
    c.rotate(angle);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3,
        px = Math.cos(a) * r * 0.91,
        py = Math.sin(a) * r * 0.91;
      c.save();
      c.translate(px, py);
      c.rotate(a + Math.PI / 2);
      const w = r * 0.54,
        h = r * 0.28;
      const points = [
        [-w * 0.5, 0],
        [-w * 0.35, -h * 0.5],
        [w * 0.35, -h * 0.5],
        [w * 0.5, 0],
        [w * 0.35, h * 0.5],
        [-w * 0.35, h * 0.5],
      ];
      c.beginPath();
      points.forEach(([xx, yy], j) =>
        j ? c.lineTo(xx, yy + 4) : c.moveTo(xx, yy + 4),
      );
      c.closePath();
      c.fillStyle = "#725079";
      c.fill();
      c.beginPath();
      points.forEach(([xx, yy], j) =>
        j ? c.lineTo(xx, yy) : c.moveTo(xx, yy),
      );
      c.closePath();
      const g = c.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      g.addColorStop(0, "#fff3cf");
      g.addColorStop(0.23, palette[i]);
      g.addColorStop(1, palette[i]);
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = "#fff6dc";
      c.stroke();
      c.fillStyle = "#ffffff60";
      c.beginPath();
      c.moveTo(-w * 0.35, -h * 0.5);
      c.lineTo(w * 0.35, -h * 0.5);
      c.lineTo(w * 0.23, -h * 0.1);
      c.lineTo(-w * 0.23, -h * 0.1);
      c.closePath();
      c.fill();
      c.fillStyle = "#00000012";
      c.beginPath();
      c.moveTo(-w * 0.5, 0);
      c.lineTo(-w * 0.23, h * 0.1);
      c.lineTo(w * 0.23, h * 0.1);
      c.lineTo(w * 0.5, 0);
      c.lineTo(w * 0.35, h * 0.5);
      c.lineTo(-w * 0.35, h * 0.5);
      c.closePath();
      c.fill();
      if (labels) {
        c.save();
        c.rotate(-angle - a - Math.PI / 2);
        c.fillStyle = "#40516c";
        c.font = `900 ${Math.max(10, r * 0.105)}px Trebuchet MS`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(["●", "▲", "✚", "◆", "★", "♥"][i], 0, 1);
        c.restore();
      }
      c.restore();
    }
    c.restore();
    c.save();
    c.rotate(time * 0.12);
    c.strokeStyle = "#fff8bb77";
    c.lineWidth = 1.5;
    c.setLineDash([3, 13]);
    c.beginPath();
    c.arc(0, 0, r * 1.21, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    for (let i = 0; i < 5; i++) {
      const a = time * 0.28 + i * Math.PI * 0.4,
        rr = r * (1.2 + 0.06 * Math.sin(time + i));
      star(
        c,
        Math.cos(a) * rr,
        Math.sin(a) * rr,
        3 + Math.sin(time * 2 + i),
        i % 2 ? "#fff" : "#ffec9a",
        time,
      );
    }
    c.restore();
  }
  function drawScene(t) {
    sc.clearRect(0, 0, sceneW, sceneH);
    if (!sceneW) return;
    const motion = reduced() ? 0 : t;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 89 + motion * (3 + (i % 3)) * 3) % (sceneW + 40)) - 20,
        y = (i * 151 + 30) % sceneH;
      sc.globalAlpha = 0.15 + 0.2 * Math.sin(motion + i) ** 2;
      star(sc, x, y, 2 + (i % 3), "#fff8c9", motion * 0.2);
    }
    sc.globalAlpha = 1;
    if (screen === "home") {
      const box = homeGeometry || { top: sceneH * 0.25, height: sceneH * 0.3 },
        x = sceneH < 480 ? sceneW * 0.225 : sceneW / 2,
        y = box.top + box.height * (sceneH < 480 ? 0.66 : 0.5) + 5,
        r = Math.min(sceneW * 0.25, box.height * (sceneH < 480 ? 0.28 : 0.49));
      sc.save();
      sc.translate(0, Math.sin(motion * 1.4) * 4);
      drawPortal(sc, x, y, r, motion * 0.13, motion);
      const s = skin();
      orb(
        sc,
        x + Math.sin(motion * 0.9) * r * 0.12,
        y + Math.sin(motion * 1.7) * r * 0.15,
        r * 0.32,
        s.color,
        s.dark,
        motion,
      );
      sc.restore();
      sc.fillStyle = "#284c7222";
      sc.beginPath();
      sc.ellipse(x, y + r * 1.28, r * 0.48, r * 0.06, 0, 0, Math.PI * 2);
      sc.fill();
    }
  }
  function drawGame(t) {
    ctx.clearRect(0, 0, arenaW, arenaH);
    if (!run || !arenaW) return;
    const r = run,
      g = geometry(),
      motion = reduced() ? 0 : t;
    ctx.save();
    if (r.shake > 0 && !reduced())
      ctx.translate(
        Math.sin(t * 100) * r.shake * 14,
        Math.cos(t * 80) * r.shake * 7,
      );
    if (r.surge && !reduced()) {
      ctx.strokeStyle = "#efffff66";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const x = ((i * 91 + t * 180) % (arenaW + 90)) - 45,
          y = (i * 53) % arenaH;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 30, y + 8);
        ctx.stroke();
      }
    }
    const aura = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r * 1.4);
    aura.addColorStop(0, "#26548999");
    aura.addColorStop(0.7, "#28618c66");
    aura.addColorStop(1, "#28618c00");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, arenaW, arenaH);
    drawPortal(
      ctx,
      g.x,
      g.y,
      g.r,
      r.angle,
      motion,
      data.labels || r.tutorial,
      r.fever > 0,
    );
    if (r.tapCue?.life > 0) {
      const cue = r.tapCue,
        a = -Math.PI / 2 + (cue.color * Math.PI) / 3 + r.angle;
      const x = g.x + Math.cos(a) * g.r * 0.91,
        y = g.y + Math.sin(a) * g.r * 0.91;
      ctx.save();
      ctx.globalAlpha = Math.min(1, cue.life * 4);
      ctx.strokeStyle = "#fffbe1";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, g.r * (0.21 + (0.42 - cue.life) * 0.12), 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - t * 0.8;
        star(
          ctx,
          x + Math.cos(a) * g.r * 0.29,
          y + Math.sin(a) * g.r * 0.29,
          3,
          "#fff3b1",
          a,
        );
      }
      ctx.restore();
    }
    const destination = flight.edge(r.side), nextGate = flight.edge(r.nextSide);
    const gateX = g.x + destination.x * g.r, gateY = g.y + destination.y * g.r;
    ctx.save();
    ctx.translate(gateX, gateY);
    ctx.rotate(r.side * Math.PI / 3);
    ctx.fillStyle = "#fff4bc";
    ctx.strokeStyle = "#79609e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-8, -36); ctx.lineTo(8, -36); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = "#f0fbff"; ctx.lineWidth = 2;
    ctx.setLineDash([3,4]); ctx.beginPath();
    ctx.arc(g.x + nextGate.x * g.r * 1.1, g.y + nextGate.y * g.r * 1.1, 7, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    if (r.shield) {
      ctx.strokeStyle = "#e2fcff99";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * 1.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const o = r.orb;
    if (o) {
      const position = flight.point(o), ox = g.x + position.x * g.r, oy = g.y + position.y * g.r,
        or = Math.min(18, g.r * 0.15),
        tint = o.prism ? "#fff6c2" : flight.color(palette[o.previousColor], palette[o.color], o.p / 0.14);
      ctx.strokeStyle = "#e7faff28"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 7]);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(g.x + o.to.x * g.r, g.y + o.to.y * g.r); ctx.stroke(); ctx.setLineDash([]);
      if (["ready", "countdown"].includes(r.phase)) {
        ctx.save();
        ctx.strokeStyle = "#fff5bf"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(ox, oy, or + 7, -Math.PI/2, -Math.PI/2 + Math.PI*2*(r.phase === "countdown" ? (3-r.countdown)/3 : 0.82)); ctx.stroke();
        ctx.strokeStyle = palette[o.color]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(g.x + o.to.x*g.r, g.y + o.to.y*g.r, or+4+(reduced()?0:Math.sin(t*3)*2),0,Math.PI*2);ctx.stroke();
        ctx.restore();
      }
      if (r.spawned > 1 && o.p < 0.16 && !reduced()) {
        ctx.save(); ctx.globalAlpha = (1 - o.p / 0.16) * 0.7;
        ctx.strokeStyle = palette[o.previousColor]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(g.x + o.from.x * g.r, g.y + o.from.y * g.r, or * (1 + o.p * 8), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      const trail = r.ballTrail;
      for (let j = 0; j < trail.length; j++) {
        const point = trail[j], tx = g.x + point.x * g.r, ty = g.y + point.y * g.r;
        ctx.globalAlpha = (j + 1) / trail.length * 0.24;
        if (data.trail === "star") star(ctx, tx, ty, or * 0.35, "#fff1a1", t + j);
        else if (data.trail === "petal") {
          ctx.fillStyle = "#ffc3df"; ctx.beginPath(); ctx.ellipse(tx, ty, or * 0.25, or * 0.45, t+j, 0, Math.PI * 2); ctx.fill();
        } else { ctx.fillStyle = point.color; ctx.beginPath(); ctx.arc(tx, ty, or * (0.25 + j / Math.max(1, trail.length) * 0.45), 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      orb(
        ctx,
        ox,
        oy,
        or,
        tint,
        o.prism ? "#cba4e9" : palette[o.color],
        motion,
        !o.prism && !o.gold,
      );
      if (o.gold) {
        ctx.strokeStyle = "#ffe48a"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ox, oy, or + 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (o.prism)
        star(
          ctx,
          ox,
          oy,
          or * 0.55,
          o.gold ? "#c68b2a" : "#9b71be",
          motion * 0.5,
        );
      if (o.echo || o.reply) {
        ctx.strokeStyle = "#fff9cd";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, or + 7 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (data.labels || r.tutorial) {
        ctx.font = "900 11px Trebuchet MS";
        ctx.fillStyle = "#233b62";
        ctx.textAlign = "center";
        ctx.fillText(
          ["●", "▲", "✚", "◆", "★", "♥"][o.color],
          ox,
          oy + or + 15,
        );
      }
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      if (data.trail === "star") star(ctx, p.x, p.y, p.size, p.color, t);
      else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (r.flash > 0) {
      ctx.strokeStyle = `rgba(255,246,188,${r.flash * 2})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * (1.05 + (0.26 - r.flash) * 2), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function advanceOrb(delta) {
    let remaining = delta, collisions = 0;
    while (remaining > 1e-8 && run?.phase === "playing" && !modal && collisions < 4) {
      const o = run.orb;
      const toContact = Math.max(0, 1 - o.p) * o.duration;
      const moved = Math.min(remaining, toContact);
      o.p = Math.min(1, o.p + moved / o.duration);
      remaining -= moved;
      const position = flight.point(o);
      run.ballTrail.push({...position, color:palette[o.color]});
      if (run.ballTrail.length > 12) run.ballTrail.shift();
      if (toContact <= moved + 1e-8) { o.p = 1; catchOrb(); collisions++; }
      else break;
    }
  }
  let lastSceneDraw = -100,
    lastArenaDraw = -100;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.04, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    clock += dt;
    if (modal === "shop" && !adPending && shopState && !shopState.error && Math.floor(clock) !== shopClockSecond) {
      shopClockSecond = Math.floor(clock);
      const seconds = Math.max(0, Math.ceil((shopState.nextAt - Date.now() - (shopState.clockOffset || 0)) / 1000));
      if (!shopState.canWatch && !shopState.refreshing && !shopState.activeAttempt && seconds === 0 && shopState.remainingToday > 0) {
        shopState.refreshing = true;
        refreshShop();
      } else if (seconds > 0 && $("giftDetail")) {
        const wait = formatWait(seconds);
        $("giftDetail").textContent = shopState.remainingToday === 0 ? `Today’s gifts claimed · resets in ${wait}` : `Next gift in ${wait} · ${shopState.remainingToday}/${shopState.dailyLimit || 2} left today`;
      }
    }
    if (!document.hidden) {
      if (now - lastSceneDraw >= 33) {
        drawScene(clock);
        lastSceneDraw = now;
      }
      if (run) {
        if (run.phase === "countdown" && !modal && !adPending) {
          run.countdown = Math.max(0, run.countdown - dt);
          const count = run.countdown > 0 ? Math.ceil(run.countdown) : 0;
          $("resumeCount").textContent = count ? String(count) : "GO!";
          if (count && count !== run.lastCountdownNumber) { run.lastCountdownNumber = count; haptic(); }
          if (run.countdown === 0) {
            const left = Math.max(0.000001, 1 - run.orb.p);
            run.orb.duration = Math.max(run.orb.duration, 0.9 / left);
            run.phase = "playing"; run.warmup = 0; run.resumeReason = "";
            hidePreparation();
            announce("LET’S FLY!");
          }
        }
        if (run.phase === "playing" && !modal) {
          run.elapsed += dt;
          run.warmup = Math.max(0, run.warmup - dt);
          const held = run.tutorial && target() !== run.orb.color;
          if (!held && run.warmup === 0) {
            advanceOrb(dt);
          }
          if (
            run &&
            run.phase === "playing" &&
            !run.tutorial &&
            run.mode === "rush"
          ) {
            run.time = Math.max(0, run.time - dt);
            if (run.time === 0) finish(false);
            else if (Math.ceil(run.time) !== run.lastSec) {
              run.lastSec = Math.ceil(run.time);
              hud();
            }
          }
        }
        if (run) {
          const desired = (run.rotation * Math.PI) / 3;
          if (run.autoTurn && !["paused", "finished"].includes(run.phase)) {
            const turn = run.autoTurn;
            turn.elapsed += dt;
            const progress = Math.min(1, turn.elapsed / turn.duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            run.angle = turn.from + (turn.to - turn.from) * eased;
            if (progress === 1) run.autoTurn = null;
          } else if (!["paused", "finished"].includes(run.phase))
            run.angle +=
              (desired - run.angle) * Math.min(1, dt * (reduced() ? 100 : 18));
          if (run.tapCue) run.tapCue.life = Math.max(0, run.tapCue.life - dt);
          run.flash = Math.max(0, run.flash - dt);
          run.shake = Math.max(0, run.shake - dt);
          run.eventTime = Math.max(0, run.eventTime - dt);
          if (run.eventTime === 0) $("eventText").textContent = "";
          if (run.phase === "playing")
            for (const p of particles) {
              p.life -= dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.vy += 130 * dt;
            }
          particles = particles.filter((p) => p.life > 0);
          if (run.phase === "playing" || now - lastArenaDraw >= 66) {
            drawGame(clock);
            lastArenaDraw = now;
          }
        }
      }
    }
  }
  fit();
  homeUpdate();
  telegram();
  last = performance.now();
  frame = requestAnimationFrame(tick);
  Object.defineProperty(window, "SkyboundQA", {
    value: Object.freeze({
      snapshot: () => ({
        screen,
        modal,
        phase: run?.phase,
        mode: run?.mode,
        level: run?.level,
        hits: run?.hits,
        rotation: run?.rotation,
        angle: run?.angle,
        autoTurning: !!run?.autoTurn,
        portal: run ? geometry() : null,
        gate: run?.gate,
        side: run?.side,
        nextSide: run?.nextSide,
        ball: run?.orb ? flight.point(run.orb) : null,
        flightFrom: run?.orb ? {...run.orb.from} : null,
        ballId: run?.orb?.entityId,
        lastContact: run?.lastContact ? {...run.lastContact} : null,
        resumeReason: run?.resumeReason,
        contactCount: run?.contactCount || 0,
        flightTo: run?.orb ? {...run.orb.to} : null,
        target: run ? target() : null,
        color: run?.orb?.color,
        prism: run?.orb?.prism,
        duration: run?.orb?.duration,
        orbProgress: run?.orb?.p,
        countdown: run?.countdown,
        phrase: run?.phrase,
        nextColor: run?.nextColor,
        warmup: run?.warmup,
        journeyFirst: journeyState?.first,
        journeyLast: journeyState?.last,
        spawned: run?.spawned,
        lives: run?.lives,
        score: run?.score,
        continued: run?.continued,
        coins: data.coins,
        chest: data.chest,
        stats: { ...data.stats },
        tutorial: run?.tutorial,
        owned: [...data.owned],
      }),
    }),
  });
})();
