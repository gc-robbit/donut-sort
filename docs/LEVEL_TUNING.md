# Level Tuning Notes (Internal)

Used to curate `src/game/levels.ts` and guide the 50-level MVP. Not shown in the game UI.

## Validation tools

`src/game/solver.ts` provides offline curation helpers:

- `solve(state, maxStates, allowPartialPours = true)` — BFS shortest path; set
  `allowPartialPours = false` to verify that partial ("pour what fits") moves are required.
- `countImmediateTraps(state)` — legal first moves that strand the player right away.
- `countReachableTrapMoves(state)` — full reachable-state audit of dead-end moves.

`tests/levels.test.ts` runs these checks on every curated level plus an engine
playthrough of each optimal solution (pour → auto-clear → win).

## Prototype bands

| Band | Levels | Design intent |
| --- | --- | --- |
| easy | proto-01..03 | 2–3 donut types, 3–4 poles, 3–9 moves, **zero dead ends in the entire reachable state space** |
| medium | proto-04..06 | 3–4 types, 4–6 poles, 11–15 moves, zero immediate traps, a few deeper dead ends |
| challenge | proto-07..08 | 5 types, 6–7 poles, 17–19 moves, tighter spare-pole management |

## Patterns learned

- **Keep level 1 to 3 poles** (2 filled + 1 spare): a second spare pole is overkill
  when teaching tap-to-pour and auto-clear.
- **Teach partial pours explicitly**: uniform-shuffle layouts never need a partial
  pour on the optimal path. `proto-03` was chosen because it *cannot* be solved
  with whole top-run moves alone, while still having zero reachable dead ends.
- **No undo means fairness matters**: require zero immediate traps on every level;
  hold easy levels to zero traps across all reachable states. A few deeper traps
  are acceptable for medium/challenge as intentional difficulty.
- **Cleared poles vanish**, shrinking the board. Layouts that rely on a cleared
  pole as a parking space can create surprise stuck states; solver validation
  catches these because it uses the real `playMove` rules.
- **Difficulty ramp**: min-solution depth 3, 6, 9, 11, 13, 15, 17, 19 with
  donut types 2→5 and spare poles generally tightening from 2 to 1.
- **Hidden stacks**: pick a stack whose top run is not moveable at level start
  (otherwise the `?` reveals immediately). `revealMoveableTopRuns` unlocks only
  that stack's top run permanently once it has a legal pour; other stacks and
  lower donuts are unaffected. Hiddenness never affects legality, so solver
  results stay valid.
