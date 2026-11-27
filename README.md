# Turkey Trot — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/luok5648-sudo/turkey-trot/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/luok5648-sudo/turkey-trot/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original entry for make.fun bounty
[turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)
($250, 20 places paid, ends Sun Nov 29, 2026 10:00 CST).

## The game

A 2D side-view escape runner, pure static HTML/CSS/JS, no network requests,
no libraries, no image or audio files. All art is drawn on canvas; all sound
is synthesised with WebAudio.

You are a turkey escaping becoming Thanksgiving dinner. Run 1500 m from the
farmyard, through the barn, past the kitchen, to the forest. The farmer
chases you from behind — every hit pulls him closer.

- **Jump** (Space / ↑ / W / click / tap): fences, hay bales, ovens, mud.
- **Duck** (↓ / S): swinging carving knives.
- **P** pause, **M** mute. **R** is not needed: Space/click restarts.
- Corn +50 (combo up to x3), golden corn +150, hearts +1 life (max 3).
- 3 lives; the farmer gap refills while you run clean, so one mistake stings
  instead of sentencing you. Mud slows you and lets the farmer gain.
- HUD: score, best, distance bar with stage ticks, hearts, farmer proximity.
- Title screen, pause, CAUGHT! and ESCAPED! end screens with restart.

## Play it locally

```sh
node serve.ts        # serves game/ at http://localhost:8080
# or: python3 -m http.server 8123 --directory game
```

`?seed=N` fixes the random pattern; `?shot=start|play|end&seed=N` stages a
screenshot scene instead of the loop and sets `window.__shotReady`.

## Hand it in (what main.ts does)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`main.ts` and `vendor/makefun-game.ts` are the kit's files, kept unchanged.
`screenshots/` holds 3 real renders of the game's own code (1280x720 JPEG,
first by name is the cover). The layout is the kit starter's layout.

## Verified here (2026-11-27)

- World logic headless-tested in Node: skilled autopilot escapes in ~47 s on
  several seeds; unskilled autopilot and idle play both get caught; same seed
  gives byte-identical runs; `?shot=` stages title / play / caught.
- `main.ts` run twice: outputs byte-identical; dossier 286,793 bytes
  (cap 1.5 MiB); screenshots 53–63 KiB each (cap 256 KiB).
- Screenshots rendered in headless Chrome from the game's own code.

## Still to do before submitting (not done here, on purpose)

- Decide the payout wallet (existing Solana address vs a fresh keypair).
- Create a public GitHub repo (created after the competition opened
  2026-11-27 02:08 UTC), push this, get the kit CLI, bundle the build
  session's transcripts, and submit. Round 1 cutoff is Fri 2026-11-27
  22:00 CST; final deadline Sun 2026-11-29 10:00 CST.
- The transcript bundle must be made from the session that built the game;
  verify with the kit's `bundle --dry-run` before submitting.
