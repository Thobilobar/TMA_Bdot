# Bouncing Dot: Hexshift

A new, static arcade game inspired by the color hexagon in the supplied Bouncing Dot export. This is a **gameplay rewrite**, not a patch to the 2018 Construct 2 runtime. It changes the rules and look deliberately. The original version remains recoverable in Git history or the earlier ZIP.

## Play

Incoming colored dots travel toward the top edge. Rotate the hexagon until its top edge matches the dot. Tap either half of the arena, use the two large control buttons, swipe, or press Left/Right (A/D). A white prism dot matches any edge.

- **Classic:** Three misses end the run. The pace rises gradually.
- **Rush:** 45 seconds; hits add a little time, misses subtract three seconds.
- **Zen:** Practice without losing. Pause and end the run to save a personal best.
- **Daily:** A shared UTC-day sequence, replayable to improve your score. Scores are stored locally; there is no global ranking.

Every hit earns a spark. Streaks raise the score multiplier. Daily quests add extra sparks, which unlock cosmetic trail glows. No currency purchases, accounts, or backend. Adsgram is prepared but disabled until an approved placement ID is entered. Each color also has a number so the match does not depend on color alone.

## Mobile layout

The menu and play screen fit the available visual viewport without page scrolling. Progress, goals, trails, help and settings open as compact overlays. The ring scales with the playfield; the primary controls remain at the bottom. Try the Pages URL in a Telegram mobile WebView as well as a browser because the Telegram header reduces available height.

## Adsgram setup (disabled by default)

1. Register as a publisher at `https://partner.adsgram.ai/registration` and create a Telegram Mini-app platform. Use your BotFather Mini App direct link, `https://thobilobar.github.io/TMA_Bdot/` and your bot ID.
2. Create a **Reward** ad block and complete their approval process. Copy its Block ID.
3. In `adsgram.js`, replace the empty `rewardedBlockId` value with the approved ID, then push the updated file. The Adsgram script is loaded only after a player voluntarily taps the reward button following a completed run.
4. Test in Telegram online. Only a successful rewarded `show()` grants 15 local cosmetic sparks; skipped and failed ads grant nothing. Offline play remains unchanged. For valuable or transferable rewards, add server verification before awarding anything.

There is deliberately no interrupting ad during a run and no placeholder ad slot. An unconfigured build does not request the Adsgram SDK.

## Update your GitHub Pages repo

Copy the contents of this ZIP into `C:\TMA\Bdot`, beside your existing `.git` folder. Confirm that `index.html` and `game.js` are directly in `C:\TMA\Bdot`, not in a subfolder. Then run in PowerShell:

```powershell
cd C:\TMA\Bdot
git status --short
git add -A
git commit -m "Refine Bouncing Dot mobile layout and prepare Adsgram"
git push origin main
```

Your GitHub Pages address remains `https://thobilobar.github.io/TMA_Bdot/`; the BotFather Web App URL does not need to change. Pages may take several minutes to update. The old `c2runtime.js`, `images/`, `media/`, `jquery*` and old CSS files can remain in your repository as unused leftovers. Once you have tested the new build and want a clean repository, remove them with a separate commit; this ZIP does not remove files from your laptop.

To try it locally, use a local server (a `file:///` URL cannot register the offline worker):

```powershell
cd C:\TMA\Bdot
py -m http.server 8000
```

Then open `http://localhost:8000/`. Stop the server with Ctrl+C. The app uses a service worker to cache its HTML, CSS, JS, icon and manifest after the first successful HTTPS load. The Telegram SDK is optional and loads asynchronously; offline gameplay does not depend on it. Adsgram remains disabled until configured.

If Node.js is installed, the included deterministic smoke checks run with:

```powershell
node tests/game-smoke.cjs
node tests/offline-smoke.cjs
```

## Storage and compatibility

Scores, sparks, settings, cosmetics and goals use local browser storage, which can be cleared by the browser. The older Construct 2 score is not imported. Data is not synced across devices or verified by a server; don't treat local scores as a prize or competitive ranking. A daily run uses UTC date, so the challenge changes at 00:00 UTC (01:00 in Nigeria).

Pause happens automatically when the page becomes hidden. The app caps pixel density at 2 for canvas performance, supports reduced motion, and offers sound/haptic toggles. Portrait phones are the main target. The Telegram SDK is not required for ordinary browser play.

## Verification checklist

1. First load online: home, help, four modes, collection and settings display correctly.
2. Play Classic: left/right rotation, match, miss, score, 3-life result, retry.
3. Play Rush to timer end; Zen and Daily; pause, resume and End run.
4. Reload and confirm best score and sparks remain. Unlock a dot color and reload again.
5. After visiting once, turn the device offline and reload the same Pages URL. Check the game loads; Telegram's outer client may still need connectivity to launch a Mini App.
6. Test on Android and iPhone Telegram WebViews, including a small screen and a screen with a notch.

## Engineering notes

No build tools, third-party JavaScript frameworks or remote game assets. The only external request is Telegram's official optional bridge script. The game logic and rendering are in `game.js`; layouts in `game.css`; offline cache in `sw.js`. AdsGram is intentionally absent until ad placements and exact publisher block IDs are chosen. Rewarded ads would require trustworthy server-side reward handling if rewards carry real value.
