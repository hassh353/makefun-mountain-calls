# Test results — mountain-calls

- `node --check` on game/src/{rng,world,actors,render,main}.js: all OK.
- World test (200 seeds, BFS from trailhead): shrine reachable WITH rope on
  200/200, unreachable WITHOUT rope on 200/200 (chasm gates it), all five gear
  items reachable 200/200, all nine regions reachable 200/200. Quest split:
  beast 71, relic 59, curse 70.
- Bugs found and fixed during testing: (1) the gate into region 9 could land
  east of the chasm, bypassing the rope (23/60 seeds) — gate x-range forced
  west of the chasm; (2) seeded obstacles could seal the shrine (seed 111) —
  shrine approach cleared on every seed. Retest: 0 bad / 200.
- Screenshots: real browser renders of game/index.html?seed=42&shot=...
  (encounter, quest, return, end), 1280x800 JPEG, each under 256 KiB.
- Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes game/, screenshots/
  and dossier.json (see cycle log for the run result).
