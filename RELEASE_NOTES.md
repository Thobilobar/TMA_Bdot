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
