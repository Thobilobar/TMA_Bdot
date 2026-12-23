# Game design notes

The primary loop stays readable: see color/number, rotate one or more steps, catch, receive instant sound/haptic/particle feedback, build combo, and react to increased pace. Long prose is kept out of the home and play screens. Six modes change actual pressure or target behavior, rather than just changing labels.

Reward economy: every ordinary catch pays 1 spark; Blitz pays 2; a gold charged dot pays 7; a prism pays 5. Fever adds 2 per catch, each five-catch combo adds 5, and every eight-catch wave pays 12 if clean (otherwise 4). Every 100 score pays a one-time milestone spark. Daily goals pay 15/20/25 once per day. Sparks purchase consumable play aids and permanent trail cosmetics. At game over, a 60-spark continue is a non-ad route to the same one-time recovery offered by a configured rewarded ad. No real-money purchases.

The first eight catches trigger seven Fever catches. Rush time gain and pace floors are tuned for short sessions. The result screen prioritizes score, best, earned currency, replay, and a continuation choice; it does not promise a global leaderboard. The daily seed is UTC-based and only comparable locally because this static app has no trusted backend.

Art direction: a dark, quiet arena plate lets the six high-contrast ring colors remain the focal point. A lively key art panel conveys the movement on home. Ambient drifting stars and light, ring pulses, charged-dot halos, orbital arcs, shockwaves, sparks, and haptics maintain motion across states. A reduced-motion preference suppresses optional decorative motion; the moving gameplay dot remains essential to the mechanics.

Ads: voluntary rewarded continuation only at a natural run boundary, never on each catch and never to unlock basic features. A block ID remains empty until publisher approval. The integration uses a single controller and a single in-flight show; result and run identity are rechecked before granting the continue. The local economy is not tamperproof. A server would be required for externally valuable rewards or authoritative cross-device rankings.
