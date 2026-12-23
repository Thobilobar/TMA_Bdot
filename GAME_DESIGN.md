# Design and tuning notes

## Core loop

The original export's memorable element was a six-color hexagon with a dot. Hexshift turns that image into a readable skill loop: observe the incoming dot's color **or number**, rotate the hexagon, make a match, and immediately prepare for the next dot. The dot always approaches the top edge, so the player can build muscle memory. A miss ends a streak; Classic/Daily use limited lives and Rush uses time pressure. Zen provides a low-pressure way to learn.

The first dot has about 2.5 seconds to reach the edge. Each subsequent dot speeds up by 0.032 seconds to a floor of 0.96 seconds. Each eight catches starts another visible wave. Up to three turns are needed to align any color, with large one-tap controls on both sides. The canvas also accepts taps and swipes. This should be tuned with real device play tests, especially for the smallest supported phones.

Every nine spawned dots produces a white prism that matches any edge. It changes the rhythm and gives a larger reward without forcing a purchase or interrupting play. Five-hit streaks increase the score multiplier, capped at ×4. One spark is earned for each match; prism matches earn four. Quest rewards and cosmetics stay cosmetic so scores remain based on play.

The study behind the design is that a clear challenge, immediate feedback, intuitive control, and meaningful choice can contribute to enjoyment and perceived competence. This is a design hypothesis, not a guarantee of retention. Source: Ryan, Rigby & Przybylski, [*The Motivational Pull of Video Games*](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf), Motivation and Emotion 30 (2006), 347–363.

## Implementation map

- `index.html`: semantic menus, controls, canvas and dialogs.
- `game.css`: responsive portrait layout, focus states and reduced-motion rules.
- `game.js`: state machine, seeded round generator, storage, canvas renderer, sound and input.
- `sw.js`: same-origin offline cache; network-first so future GitHub Pages updates are seen online.
- `manifest.webmanifest` and `icon.svg`: installable web identity.

All scores and sparks live in localStorage under `bouncing-dot-hexshift-v1`. The store is guarded against unavailable or malformed data. The Daily color sequence uses a UTC date hash and repeatable PRNG; each player's actions can change whether a dot is caught but cannot alter the dot sequence. There is no server verification or shared leaderboard.

## Next playtest questions

1. Can new players understand that the **top** wall is the target without reading instructions?
2. Are 2.5 seconds initially and 0.96 seconds at high score fair on a low-end Android phone?
3. Are color+number marks legible under Telegram's smallest practical viewport?
4. Does the app consistently pause and resume when Telegram is minimized or when a call interrupts it?
5. Does the service worker serve the game when the network is disabled after a first online load?

Make tuning changes after observing several rounds on actual devices. The current package is playable and self-contained, but it has not had a full device matrix test.
