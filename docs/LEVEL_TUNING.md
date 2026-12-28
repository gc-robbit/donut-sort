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

`scripts/generate-levels.ts` is the seeded offline candidate generator used to
curate batch 2 (`proto-19..proto-50`). It shuffles balanced donut multisets,
dedupes isomorphic layouts (pole order + donut-type renaming), and audits
candidates with `solve`, `countImmediateTraps`, and `countReachableTrapMoves`,
plus hidden-stack reveal delay along the optimal solution.

`tests/levels.test.ts` runs these checks on every curated level plus an engine
playthrough of each optimal solution (pour → auto-clear → win), and audits
reachable dead ends.

## Bands (50 levels complete)

| Band | Levels | Design intent |
| --- | --- | --- |
| easy (1–20) | depths 3–13 | 2–4 donut types, 3–6 poles, **zero dead ends in the entire reachable state space** |
| medium (21–40) | depths 11–16 | 3–5 types, 4–7 poles, zero immediate traps, at most a few deeper dead ends |
| challenge (41–50) | depths 17–20 | 5–6 types, 6–8 poles, tighter parking/clear timing; final level has the deepest reachable trap set |

Original prototype/extended IDs are preserved (`proto-01..18`); batch 2 is
`proto-19..50`. `LEVELS` is ordered by band and non-decreasing optimal depth
within each band (with explored-state count as tiebreaker), so level numbers
match the difficulty ramp.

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
- **Difficulty ramp**: full pack depths 3–13 (easy), 11–16 (medium), 17–20
  (challenge), with 2→6 donut types and 3→8 poles. With retired poles (cleared
  slots stay unusable), the longest practical shortest path for 6 types at
  capacity 4 is around 20 moves.
- **Candidate generation**: pure random balanced-layout shuffles plus exhaustive
  BFS audits yielded plenty of fair candidates quickly (~100–300 attempts per
  spec); requiring zero immediate traps and bounded reachable traps keeps the
  no-undo experience fair. Prefer candidates with richer explored state spaces
  over shallow forced paths, and hidden stacks whose `?` donuts remain hidden
  for several moves along the optimal solution.
- **Hidden stacks**: with a spare empty pole at start, every top run has a legal
  pour, so a marked stack's top run reveals immediately and its lower donuts stay
  `?` until they become moveable. `revealMoveableTopRuns` unlocks only that
  stack's moveable top run permanently; other stacks and lower donuts are
  unaffected. Hiddenness never affects legality, so solver results stay valid.
  When choosing a hidden stack, prefer one whose lower `?` donuts stay hidden
  for several moves along the optimal solution (e.g. `proto-10/11/13/15/16`).
