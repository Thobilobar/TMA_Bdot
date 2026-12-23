# Bouncing Dot · Hexshift 3.1.1

A mobile-first, static Telegram Mini App. Extract this ZIP at the root of your GitHub Pages repository, so `index.html` sits beside `.git` and not in a nested folder.

## Play and progression

Rotate the six-color ring to match each incoming dot at the marked edge. Tap the arena halves, swipe, use the large buttons, or press A/D or arrow keys. The dot and segments also have numbers to help color-blind players.

| Mode | Difference |
| --- | --- |
| Classic | Three hearts; the pace accelerates. |
| Blitz | One heart, faster dots, double score and more sparks. |
| Mirror | Target alternates between top and bottom after every catch. |
| Rush | 45-second timer; catches add time and misses remove time. |
| Zen | Unlimited practice. End the run from Pause to save score. |
| Daily | Repeatable UTC-day sequence with three hearts and a local best. |

The first Play tap starts a two-catch interactive lesson that can be skipped or replayed. Regular play starts faster and accelerates. A speed surge temporarily raises the pace; an echo catch follows a marked dot quickly in a neighboring color. Every eighth consecutive catch activates Fever with extra points and sparks. Charged gold dots pay extra sparks; white prism dots match any color. A clean eight-catch wave pays a larger bonus. Number labels appear during the lesson and the opening catches, then briefly when rotating; Settings can keep them visible at all times. Catching dots, streaks, score milestones, and daily goals earn sparks naturally; no ad is needed to play, gain currency, or unlock gameplay.

The Spark Shop offers permanent cosmetic trails, a one-use Shield (35 sparks, protects one miss next run), and a one-use Focus (40 sparks, slows the first eight dots next run). A finished non-Zen run can continue **once** for 60 sparks, or optionally via a completed rewarded ad when configured. Bought perks are consumed at the start of an eligible run. Zen does not consume inventory.

## Adsgram activation

Reward Block ID `67445` is configured in `adsgram.js`. The SDK loads only while online inside Telegram. A voluntary **WATCH AD · CONTINUE** option appears after a run ends, alongside the 60-spark alternative. It grants one continue only when the Reward ad finishes successfully; skipped or failed ads grant nothing. Ads never interrupt a live run. Publish this build to the GitHub Pages URL registered with Adsgram, test the visible placement in Telegram, and submit the platform and block for moderation with Adsgram’s Start button. If the block has not been activated or has no fill yet, the offer can display but showing an ad may fail. Do not use an Interstitial block ID for this rewarded flow.

The game initializes the SDK only when configured and online in Telegram. A rewarded offer appears only at game over. It starts on an explicit tap, pauses the game by design, and resumes only after the Reward `show()` promise resolves. Errors, skips, missing fill, duplicate taps, and leaving that result grant no continuation. The ad and the 60-spark continue are alternatives, both capped at one continuation for that run. Ads never interrupt a live run. Test with the provider's test/debug environment before production and disable debug for release.

Scores, sparks, inventory, and ad-granted continues are stored locally in the device's browser storage. They can be reset or modified by the player; they are suitable only for a personal, nontransferable game. Do not attach real prizes, a competitive payout leaderboard, or valuable currency until you add a trusted server with verified Telegram identity and server-side reward validation. Adsgram's optional Reward URL and server confirmation deserve a separate backend implementation when you reach that stage.

## Publish to GitHub Pages

Copy the contents of this ZIP to your existing repository folder, replacing matching files. Example PowerShell commands:

```powershell
cd C:\TMA\Bdot
Expand-Archive -Path "$HOME\Downloads\Bouncing_Dot_Hexshift_3.1.1_Adsgram_67445_Full_Source.zip" -DestinationPath . -Force
git status --short
git add -A
git commit -m "Expand Bouncing Dot with new modes and rewards"
git push origin main
```

The URL remains `https://thobilobar.github.io/TMA_Bdot/` if GitHub Pages is already configured at the repository root. The service worker cache version changes with this release. Close and reopen the Telegram Mini App after Pages finishes deploying. For local development, run `py -m http.server 8000` in the repository and visit `http://localhost:8000/`.

## Checks

```powershell
node tests/game-smoke.cjs
node tests/offline-smoke.cjs
node tests/ads-smoke.cjs
```

These check core scoring, timed/daily play, the gate change, shop purchase, shield, continue, the live first-run lesson, surge and echo, and cache inventory. They do not replace a real visual and touch playtest inside Telegram on small Android and iPhone screens. The game background and hero art are original generated assets; controls and game effects are CSS/Canvas so they stay sharp and moving.
