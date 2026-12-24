# Bouncing Dot: Skybound — 4.4.0

A complete new visual game built for Telegram Mini Apps and GitHub Pages. No install step, framework, build process or paid engine is required for the static game; verified ad rewards use the supplied Cloudflare backend. The playable engine uses Canvas, with original generated environment/chest artwork, original vector icons and portal artwork, locally bundled Nunito fonts, procedural animation and sound effects, and an original generated instrumental loop.

## Put it on GitHub Pages

Extract the archive, then copy **the contents of game/** into your existing repository root. `index.html`, `game.js`, `style.css`, and `assets/` must sit at the root, not inside a new enclosing folder. Replace matching files. No bot or Mini App URL change is needed.

From PowerShell in your repository folder:

```powershell
git add -A
git commit -m "Rebuild Bouncing Dot as Skybound"
git push origin main
```

Wait for the Pages deployment to succeed. Open the Mini App, then close and reopen it once more so the new offline worker takes control. An existing user can briefly see the previous release while the new files install. Future code changes must also change the release name in `sw.js`.

Your established URL remains https://thobilobar.github.io/TMA_Bdot/ if Pages publishes from the repository root.

## The game

Turn left or right to place the matching gem at the marked gate. Tap the gem you want and it will smoothly take the shortest turn to the active gate. The touch target covers the entire arena outside its neutral center: a wide side tap selects the nearest visible colored sector. It never falls back to a left/right step. Horizontal swipes and the explicit left/right buttons still make single steps. Tapping another gem during a turn smoothly retargets it; selecting an already aligned gem does not add a full spin. Keyboard: A/D or arrows to turn, Space to pause, Escape to pause or close a panel. A first-run two-catch playable walkthrough teaches the rule. It can be skipped or replayed from Settings.

- **Adventure:** short islands with one to three stars. Miss-free flights earn three stars. The first completion grants a bonus; replaying does not duplicate the completion bonus. Golden islands increase golden dots, switch islands move the target gate, and storm trials have two hearts. Speed has a floor, so higher islands introduce patterns rather than impossible reaction times. Environments change every eight islands. The journey is a full-page, continuously scrollable route. It starts near the current island, adds islands as you scroll, and keeps at most 40 rows in the DOM. Progression is no longer capped at island 999.
- **Endless:** three hearts, a gradually accelerating chase for a personal best.
- **Blitz:** one heart, shorter arrival times, doubled points.
- **Switch:** the ball follows changing cross-portal and diagonal rebound routes. The next arrow forecasts the next gate before the current catch.
- **Time Attack:** 45 seconds. Catches add a little time; misses remove three seconds.
- **Zen Garden:** no lives to lose. End the run from Pause to bank the result.
- **Daily Flight:** a fixed daily color sequence shared by players on the same day, with a separate local daily best. No global leaderboard is claimed.

Wind rushes accelerate a group of dots with visible streaks. Echo dots announce a quick follow-up in a neighboring color. Golden dots pay seven base coins; prism dots match any color. Eight catches in a row activate Star Power: several forgiving catches that match any color and pay extra coins. Color symbols can remain visible through Settings. Motion reduction, sound and optional music settings persist. Music is off initially and loads only after you enable it.

## Reward economy

Ordinary catches earn coins; streaks and special dots increase the payout. Coins buy six orb personalities, two animated trails, a 35-coin Cloud Shield, or a 60-coin continue. Pip and the standard trail are free. Cosmetics appear in the menu and on the incoming dot/trail. A shield protects one miss on the next eligible run; the tutorial and Zen do not consume it.

Every 40 catches fills a Sky Chest containing 50 coins and one shield. Extra catches carry over. Three daily quests award 25–40 coins each. A seven-day gift cycle awards 15, 20, 25, 30, 40, 50, then 100 coins. Daily content resets at midnight UTC (01:00 WAT). No energy gate or mandatory advertisement blocks play.

Results settle through an incremental reward ledger. Continuing a run cannot duplicate catches, coins, chest progress, or the run count. A finished run can continue only once, using either coins or a completed optional rewarded ad. Time Attack continues with at least 15 seconds; other modes continue with one heart.

## Adsgram with Cloudflare confirmation

This release requires the already-deployed backend supplied as source in the sibling `cloudflare-rewards` folder. Follow **MEDIATION_SETUP_4.4.0.md** at archive root; do not rerun initial backend setup. `reward-config.js` contains only the public Worker origin. With an empty origin, the ad option is unavailable; normal gameplay remains available.

Reward block **67445** remains configured. The server validates Telegram identities using the production public key and Bot ID **9229786292**; your bot token is not required. An ad opens only after the server has created a pending attempt. A completed SDK result then needs the protected Adsgram server callback before the game grants its once-per-run continue.

A delayed callback leaves **CHECK REWARD · CONTINUE** in the result. It checks the same completed attempt without showing another ad or charging coins. Leave the game open while checking. Failures never fall back to trusting the browser's result alone.

The default server limits are 20 ad continues per UTC day and 90 seconds between attempts. They do not limit normal play or coin continues. The Cloudflare/Adsgram README explains the exact callback URL setup and the provider's lack of a per-ad event ID. This feature confirms the ad callback; it does not turn local coins and scores into an authoritative online economy.

## Offline and startup

The game renders without waiting for Telegram or Adsgram. Images, fonts and game code are local. On the first online visit the service worker prepares an atomic cache of the release. Later launches use this cache immediately; external Telegram and ad SDKs are excluded. A first visit still needs a network download. Online requests for an ad do not block normal play.

Old Hexshift coins, catch count and basic preferences are imported on the first Skybound launch on the **same origin**. The old save remains intact. New characters and the island campaign start fresh because their unlock rules differ. Clearing Telegram/browser data clears local progress; there is no cloud synchronization. An unfinished flight is not restored after closing the app.

## Verification

```powershell
node tests/game.cjs
node tests/ads.cjs
node tests/offline.cjs
```

These exercise the tutorial, seven modes, campaign modifiers, daily sequence, purchases, daily/chest claim guards, exact continued-run accounting, ad completion/skip/rejection behavior, and GitHub Pages subpath caching. Browser review covered mobile layouts at 320×568, 390×760, 430×860 and a short landscape layout. Live Adsgram fill/activation and device-specific Telegram safe areas still require testing on a real device.

The separate standalone HTML demo is for quick inspection; publish this multi-file package to Pages. The source is formatted for editing. Nunito is included under its bundled OFL license in `assets/FONT-LICENSE.txt`.

## Sky gifts and safe continues (4.2.0)

The shop offers **45 coins** for one verified rewarded ad, once per hour and at most **two per UTC day**. Both limits use the Cloudflare server clock. A skip/failure uses no daily slot. The server binds each attempt to either a continue or a shop gift; only one can be pending per user. Cumulative server coin checkpoints recover a completed shop reward after a lost response or app reload without crediting it twice on this device. Coins buy shields, collectible orbs, trails and paid continues.

After an ad or coin continue, the run stays frozen until **I’M READY**, then shows a three-second countdown. The comeback dot is slower and a cloud shield protects one miss. Pausing/backgrounding also returns through readiness, so opening a menu never causes an immediate loss.

Flights alternate Flow, Gate Hop, Gold Rush and Echo Trail. A next-color preview is accurate, gate changes include a short visual preparation interval, treasure chains earn extra coins, sustained streaks can recover hearts, and misses trigger a brief gentler recovery. Golden dots retain their actual matching color and receive a gold rim. Daily Flight keeps a shared deterministic color sequence.

Checks: `node tests/game.cjs`, `node tests/ads.cjs`, `node tests/shop-ads.cjs`, `node tests/offline.cjs`. The separate backend folder has its own test command.

## Continuous flight and security (4.3.0)

The first ball launches from the center. Every later flight starts at its exact previous edge contact, including after a miss. The ball rebounds across the portal; Switch and Gate Hop can redirect it diagonally. Its trail follows its real path, contact pulses explain each rebound, and its next color blends in briefly after impact. The next-color swatch and direction arrow are real forecasts, not decoration. The second onboarding catch now teaches a bottom-gate rebound, and finishing the lesson waits for readiness before the actual run.

Saved progress is normalized through an allowlist; malformed values, unknown inventory, prototype-like keys, invalid counters and unexpected DOM actions are rejected. Reward requests send only known fields to the pinned production API, reject redirects, bound response sizes, validate the reward purpose/identity/counter, and refuse to open ads while the app is inactive. The production HTML has a Content Security Policy and no inline boot script. External SDKs remain trusted dependencies; ad creative frames retain HTTPS access.

The backend uses bounded/schema-checked JSON, request-read deadlines, narrow CORS, no-cache/security headers, and transactional per-user request budgets (60 player requests/minute, 30 callback requests/minute). Shop gift limits and callback verification are unchanged. The Workers-runtime test checks concurrent consumption, account isolation and persisted SQLite state across restart. See the security review in the package root for boundaries. This preserves offline play; it does not make local coins or scores authoritative.

## Verified mediation (4.4.0)

The new ad-providers.js file must ship with the game. Its evaluation makes no external SDK requests. Adsgram remains the initial provider. The server can enable one Monetag shop fallback after a definite no-fill/pre-display SDK failure. Monetag uses rewarded interstitial zone 12557120 with per-show ymid references and server postback confirmation. SDK Promise resolution alone grants nothing. OnClickA spot 6157458 is staged only; TADS is excluded.

Coins remain +45, one hour apart, twice per UTC day shared across providers. The backend supplies the displayed daily allowance/cooldown, with settings for a later four/day, 30-minute experiment. A pending Monetag delivery reserves its slot; a definitive cancelled/no-fill delivery releases it. Completed/confirmed Monetag gifts recover through cumulative server checkpoints, including after a late callback or app reload. Settings → Ads & data explains optional advertising and reward data use.

See MEDIATION_SETUP_4.4.0.md at archive root for publication, the separate private postback file, activation and staged OnClickA requirements. Keep callback keys out of this folder and GitHub. Existing source tests include tests/mediation.cjs; that integration test imports the sibling cloudflare-rewards folder from the full archive. Live provider fill is not established by mocks.
