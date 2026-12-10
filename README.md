# makefun-mountain-calls

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hassh353/makefun-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hassh353/makefun-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls: an original ASCII roguelike. One @ adventurer crosses a
seeded mountain pass of nine connected regions on keyboard turns. Each seed sets
exactly one quest — recover the Sun Relic, break the pass curse, or drive out the
Crag Beast — with a true clue at the trailhead. Gear found in the pass gates the
danger: rope for the chasm, lantern for the dark caves, ember cloak for the high
cold, ward bell for guardians, goat spear for reach. Ordinary encounters are the
tactical core: wolves telegraph lunges, imps telegraph throws, stone sentries are
armoured from the front — so you choose between striking a flank, pushing a foe
into thorn/scree/ice, throwing a stone, waiting for focus, or stepping out of the
line. Finish the quest and the pass changes for the way back: storm, snow-choked
gates, telegraphed rockfalls and fresh wolves. Death ends the run; returning to
Pine Gate wins it. All art is ASCII drawn in code; no external asset packs used.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080/?seed=42
```

Hand-in program: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output and writes `dossier.json` with make.fun's vendored
game library (`vendor/makefun-game.ts`, unchanged).

Controls: arrows/WASD/HJKL/YUBN move or bump-attack · P+direction or Shift+direction
push · T throw stone · . wait for focus · E use (curse stone, campfire, signpost) ·
R restart seed. Add `?seed=N` for a chosen pass; `?shot=encounter|quest|return|end`
stages the deterministic states used for the entry screenshots.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
