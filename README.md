# Bouncing Dot: Skybound — 4.0.1

A complete new visual game built for Telegram Mini Apps and GitHub Pages. No install step, framework, build process, server, or paid engine is required. The playable engine uses Canvas, with original generated environment/chest artwork, original vector icons and portal artwork, locally bundled Nunito fonts, procedural animation and sound effects, and an original generated instrumental loop.

## Put it on GitHub Pages

Extract the **contents** of the ZIP into your existing repository root. `index.html`, `game.js`, `style.css`, and `assets/` must sit at the root, not inside a new enclosing folder. Replace matching files. No bot or Mini App URL change is needed.

From PowerShell in your repository folder:

```powershell
git add -A
git commit -m "Rebuild Bouncing Dot as Skybound"
git push origin main
```

Wait for the Pages deployment to succeed. Open the Mini App, then close and reopen it once more so the new offline worker takes control. An existing user can briefly see the previous release while the new files install. Future code changes must also change the release name in `sw.js`.

Your established URL remains https://thobilobar.github.io/TMA_Bdot/ if Pages publishes from the repository root.

## The game

Turn left or right to place the matching gem at the marked gate. Tap the gem you want and it will smoothly take the shortest turn to the active gate. You can also tap either half of the arena outside the ring, swipe horizontally, or use the buttons. Tapping another gem during a turn smoothly retargets it; selecting an already aligned gem does not add a full spin. Keyboard: A/D or arrows to turn, Space to pause, Escape to pause or close a panel. A first-run two-catch playable walkthrough teaches the rule. It can be skipped or replayed from Settings.

- **Adventure:** short islands with one to three stars. Miss-free flights earn three stars. The first completion grants a bonus; replaying does not duplicate the completion bonus. Golden islands increase golden dots, switch islands move the target gate, and storm trials have two hearts and faster dots. Environments change every eight islands. Earlier unlocked worlds remain accessible from the map.
- **Endless:** three hearts, a gradually accelerating chase for a personal best.
- **Blitz:** one heart, shorter arrival times, doubled points.
- **Switch:** the target alternates between top and bottom after every catch.
- **Time Attack:** 45 seconds. Catches add a little time; misses remove three seconds.
- **Zen Garden:** no lives to lose. End the run from Pause to bank the result.
- **Daily Flight:** a fixed daily color sequence shared by players on the same day, with a separate local daily best. No global leaderboard is claimed.

Wind rushes accelerate a group of dots with visible streaks. Echo dots announce a quick follow-up in a neighboring color. Golden dots pay seven base coins; prism dots match any color. Eight catches in a row activate Star Power: several forgiving catches that match any color and pay extra coins. Color symbols can remain visible through Settings. Motion reduction, sound and optional music settings persist. Music is off initially and loads only after you enable it.

## Reward economy

Ordinary catches earn coins; streaks and special dots increase the payout. Coins buy six orb personalities, two animated trails, a 35-coin Cloud Shield, or a 60-coin continue. Pip and the standard trail are free. Cosmetics appear in the menu and on the incoming dot/trail. A shield protects one miss on the next eligible run; the tutorial and Zen do not consume it.

Every 40 catches fills a Sky Chest containing 50 coins and one shield. Extra catches carry over. Three daily quests award 25–40 coins each. A seven-day gift cycle awards 15, 20, 25, 30, 40, 50, then 100 coins. Daily content resets at midnight UTC (01:00 WAT). No energy gate or mandatory advertisement blocks play.

Results settle through an incremental reward ledger. Continuing a run cannot duplicate catches, coins, chest progress, or the run count. A finished run can continue only once, using either coins or a completed optional rewarded ad. Time Attack continues with at least 15 seconds; other modes continue with one heart.

## Adsgram

**Reward block 67445** remains configured in `adsgram.js`. Its SDK loads after play begins, only online inside Telegram. It is never part of the home screen startup download. The ad button appears at game over and explicitly names its reward: +1 life and the current run retained. Completion is checked; skips, errors, failed connections and repeated taps cannot grant the reward. An SDK download timeout returns control to the result screen.

The block must be a **Reward** block on a Telegram Mini-app platform and must be active in the publisher dashboard: https://partner.adsgram.ai/units/67445/ . If it says moderation, submit with **Start** and wait for approval. Verify the GitHub Pages URL, Telegram direct link and Bot ID. Code cannot activate a dashboard block. Keep the result placement available for moderation. Ad network activation and real ad completion must be checked in Telegram after deployment.

Everything earned here is a local, nontransferable game perk. Progress is stored on the device and is not a server-verified economy. Do not connect real prizes or financial rewards to it.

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
