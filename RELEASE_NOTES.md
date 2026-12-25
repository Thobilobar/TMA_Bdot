# 4.5.0 — continuous flight and clear recovery

- Persistent ball retargeting at wall contact; frame time carries through rebounds.
- Tutorial handoff stays at its actual contact, with a stable portal size.
- Diagonal routes in regular modes; Zen keeps opposite gates.
- Mid-flight ad/coin recovery retains the ball and route; a missed wall rebounds there.
- An unobscured preparation HUD shows the current color/direction and lets players align before/during the three-second countdown.
- Pause uses a compact bottom sheet; late-flight returns gain a reaction window without moving the dot backwards. Backgrounding cancels the countdown safely.
- Fixed shop cooldown text that could interrupt the animation loop.
- Offline cache and Settings label updated to 4.5.0. Existing backend/ad protocol stays 4.4.1; no backend redeploy or dashboard edits are needed.

See README.md and the archive-root UPDATE_4.5.0.md / VALIDATION_4.5.0.md.

---

# Skybound 4.3.0

- Continuous ball travel: new flights start at the last collision point; no center respawns between catches.
- Opposite-edge rebounds plus diagonal Switch/Gate Hop routes, contact pulses, real motion trails, color transitions and a next-direction preview.
- Updated playable lesson teaches the rebound and hands off through readiness. Safe pauses/continues remain.
- Allowlisted saved-state repair, defensive control dispatch, pinned reward origin, bounded/validated reward responses and inactive-ad guards.
- Local bootstrap file, explicit CSP, no-referrer policy and a narrowly scoped offline cache.
- Backend strict payload checks, bounded reads/deadlines, privacy-preserving security headers and transactional per-user request throttles. Existing callback secret, namespace, migration and records retained.
- Actual Workers-runtime test for concurrent consumption, user isolation and restart persistence.
- Cache release 4.3.0; existing player progress retained.

# Skybound 4.2.0

- Expanded touch sectors: tap any visible colored side across the arena for a smooth shortest turn; neutral center taps do nothing. Explicit buttons/swipes remain manual steps.
- Bounded speed and four changing flight patterns, accurate next-color preview, gate-change preparation, treasure chains, heart recovery and gentler post-miss sequences. Golden dots no longer disguise their matching color.
- Safe continues: player readiness, a 3-2-1 countdown, a slower comeback dot and a one-miss cloud shield. Resume from a pause is also safe.
- Rebalanced home spacing and a clearer mode/play/chest hierarchy.
- Shop sky gifts: 45 verified coins, once per hour, twice per UTC day. Server-enforced purpose binding, limits and cumulative recovery checkpoint; no reward for skips.
- Full-page procedural journey with scroll-triggered generation, a bounded 40-row window and no 999-island progression cap.
- Offline cache release 4.2.0; existing progress migrates in place.

# Skybound 4.1.1

- Optional ad continues now require Cloudflare confirmation in addition to SDK completion.
- Reward retries check the same attempt without another ad.
- Telegram public-key validation uses Bot ID 9229786292 without a bot token.
- Backend setup must finish before publishing the configured game.

# Skybound 4.0.1

- Tap any portal gem to send that color to the active gate in one move.
- Shortest-turn cubic easing and a selection sparkle follow the chosen gem.
- Hit detection follows the visible ring during animation; quick taps retarget smoothly.
- Left/right buttons, keyboard and horizontal swipes remain available.
- Tutorial and control hints teach the direct tap option. Reduced motion skips the turn animation.

# Skybound 4.0.0

This release replaces the previous Hexshift screen layout, renderer, presentation and progression with a new game implementation.

## New presentation

- Original daytime floating-island and twilight backgrounds, original reward chest art, 17 original vector symbols, hand-rendered beveled portal gems, and six expressive orb styles.
- Animated home portal, bobbing mascot, drifting sparkles, gleaming play button, responsive controls, gem rotation, light trails, hit particles, wind streaks, Star Power feedback, reward coin flights and staggered result stars.
- Local Nunito typography and a full visual island path.
- Reflow for compact portrait phones and short landscape windows. Panels retain internal scrolling as a fallback on unusually short or enlarged-text screens.

## New game and rewards

- Seven modes, including an island campaign and repeatable seeded Daily Flight.
- Campaign gold, switch and storm variants; moving gates, speed groups, echo follow-ups, wildcard prisms and Star Power.
- Playable first-user lesson with a direct handoff to the selected mode.
- Earned coins, usable shields, personal orb/trail collection, daily quests, daily gifts and catch-funded chests.
- Optional Adsgram continue under block 67445, with a coin alternative and one continuation per run.

## Engineering

- No engine/framework download or startup dependency on the Telegram/ad SDK.
- Cache-first offline release, local fonts, compressed artwork and capped Canvas pixel ratio.
- Previous coin/preferences import, defensive storage parsing and an incremental reward settlement ledger.
- Automated checks for rules, economy boundaries, cache behavior and ad reward outcomes; mobile browser review of home, tutorial, play, pause, results, map, settings, collection, shop and daily gifts.

This is an offline personal game. It does not implement accounts, cloud saves, multiplayer, real prizes or a competitive server leaderboard.
