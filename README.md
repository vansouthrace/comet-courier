# Comet Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/vansouthrace/comet-courier/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/vansouthrace/comet-courier/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Entry for the [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

![Comet Courier — title screen](screenshots/1-start.jpg)

## The game

You fly a courier ship through a falling sky. Catch the gold star shards,
dodge the tumbling meteors, and keep the combo alive. It is an original
game — no commercial names, characters or assets appear anywhere in it:

- **Catch shards** for 10 points each, times a combo multiplier that grows
  to x5 with every consecutive catch. A shard that hits the ground resets
  the combo to zero.
- **Dodge meteors.** One hit costs a life — unless you are carrying a
  **shield cell** (a rare cyan pickup), which absorbs the hit instead.
- **Waves.** Every 20 seconds the wave rises: shards and meteors fall
  faster and spawn more often, up to wave 12.
- **Three lives.** Lose them all and the run is over; the game-over screen
  shows your final score, best combo, shards caught and waves cleared.

The HUD keeps the score at the top, the wave number on the left and your
lives (hearts) in the top-right corner. Move with Arrow keys or WASD, or
drag with the mouse. Space starts and restarts, P pauses. Sounds are
synthesised blips (WebAudio, no audio files); the best score is kept in
`localStorage`. The game is also playable by keyboard alone, and a live
status line announces screen changes and hits for screen readers.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Everything is static files under `game/` — no build step, no network
request. `main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

The four shots in `screenshots/` are real renders of the game's own code in
a headless browser (`?shot=start|play|wave|end` with a fixed seed, steered
by an autopilot that plays the real rules forward). The first by name is the
cover. See `shots.json` for the exact queries.

## License

MIT — see [LICENSE](LICENSE).
