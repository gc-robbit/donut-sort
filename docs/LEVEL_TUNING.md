# Level Tuning Notes (Internal)

Used to curate `src/game/levels.ts` and guide the 50-level MVP. Not shown in the game UI.

## Validation tools

`src/game/solver.ts` provides offline curation helpers:

- `solve(state, maxStates, allowPartialPours = true)` — BFS shortest path; set
  `allowPartialPours = false` to verify that partial ("pour what fits") moves are required.
- `countImmediateTraps(state)` — legal first moves that strand the player right away.
- `countReachableTrapMoves(state)` — full reachable-state audit of dead-end moves.

`npm run validate:levels` (`scripts/validate-levels.ts`) runs the full offline
checks on the fixed pack: layout balance, zero immediate traps, exhaustive BFS
solvability, and an engine playthrough of each optimal solution.

`tests/levels.test.ts` runs these checks on every curated level plus an engine
playthrough of each optimal solution (pour → auto-clear → win), and audits
reachable dead ends.

## Bands (18 levels currently)

| Band | Levels | Design intent |
| --- | --- | --- |
| easy | proto-01..03 | 2–3 donut types, 3–4 poles, 3–9 moves, **zero dead ends in the entire reachable state space** |
| medium | proto-04..06 | 3–4 types, 4–6 poles, 11–15 moves, zero immediate traps, a few deeper dead ends |
| challenge | proto-07..08 | 5 types, 6–7 poles, 17–19 moves, tighter parking management |
| medium (extended) | proto-09..11 | 4–5 types, 6–8 poles, 14–16 moves, zero dead ends in the entire reachable state space |
| challenge (extended) | proto-12..18 | 5–6 types, 6–8 poles, 17–20 moves, zero immediate traps; proto-18 adds a few deeper dead ends |

## Patterns learned

- **Keep level 1 to 3 poles** (2 filled + 1 spare): a second spare pole is overkill
  when teaching tap-to-pour and auto-clear.
- **Teach partial pours explicitly**: uniform-shuffle layouts never need a partial
  pour on the optimal path. `proto-03` was chosen because it *cannot* be solved
  with whole top-run moves alone, while still having zero reachable dead ends.
- **No undo means fairness matters**: require zero immediate traps on every level;
  hold easy levels to zero traps across all reachable states. A few deeper traps
  are acceptable for medium/challenge as intentional difficulty.
- **Cleared poles stay in place as hidden, unusable spacers** (static board). They
  preserve spacing but cannot be poured from/to after clearing; solver validation
  uses the real `playMove` rules, including this behavior.
- **Win cleanup**: on the winning move, any remaining empty poles are also eaten by
  the monster and retired as spacers. Because this only triggers once `isWin` holds,
  it never affects solvability or parking space during play.
- **Difficulty ramp**: prototype depths 3, 6, 9, 11, 13, 15, 17, 19 (2→5 types),
  extended depths 14, 14, 16, 17, 17, 19, 19, 19, 19, 20 (4→6 types, 6–8 poles).
  With retired poles (cleared slots stay unusable), the longest practical shortest
  path for 6 types at capacity 4 is around 19–20 moves.
- **Hidden stacks**: with a spare empty pole at start, every top run has a legal
  pour, so a marked stack's top run reveals immediately and its lower donuts stay
  `?` until they become moveable. `revealMoveableTopRuns` unlocks only that
  stack's moveable top run permanently; other stacks and lower donuts are
  unaffected. Hiddenness never affects legality, so solver results stay valid.
  When choosing a hidden stack, prefer one whose lower `?` donuts stay hidden
  for several moves along the optimal solution (e.g. `proto-10/11/13/15/16`).
