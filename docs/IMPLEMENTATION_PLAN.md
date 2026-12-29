# Implementation Plan — Donut Sort Prototype (5–10 Levels)

This plan turns `PLAN.md` into concrete build steps for a first playable prototype (5–10 fixed levels), then a path to the full 50-level MVP.

## Target outcome (prototype)

A playable web game (mobile + desktop) with:
- 5–10 fixed, solvable levels
- Donuts-on-sugar-cane-poles board
- Tap-to-select source pole, tap destination to pour
- “Pour what fits” rule for contiguous same-color top run
- Auto-clear completed full same-type poles (immediate)
- Friendly blob-monster placeholder (SVG/CSS) that “chomps” cleared poles
- Fail state when no legal moves remain
- Retry / next level / basic level select
- Local progress (completed levels)
- No undo, no timer, no move counter (audio comes in the final MVP phase)

---

## Recommended scaffold (Vanilla TS + Vite)

```text
/ (repo root)
  PLAN.md
  docs/
    IMPLEMENTATION_PLAN.md
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  src/
    main.ts
    style.css
    game/
      types.ts
      rules.ts
      engine.ts
      levels.ts
      selectors.ts
      serialize.ts        (optional)
    ui/
      app.ts
      renderBoard.ts
      renderHud.ts
      animations.ts
      input.ts
      storage.ts
    assets/
      (optional later; prototype can use inline SVG/CSS)
  tests/
    rules.test.ts
    engine.test.ts
```

### Notes
- Keep `game/` pure (no DOM). This makes rules easy to test.
- `ui/` owns DOM, animation timing, and input wiring.
- Prototype can use inline SVG for poles/donuts/blob monster to avoid asset pipeline work.

---

## Milestone 0 — Project scaffold

**Goal:** runnable local dev app with TypeScript + Vite.

### Tasks
- [ ] Initialize Vite + TS project (`npm create vite@latest` style structure, or manual scaffold).
- [ ] Add scripts: `dev`, `build`, `preview`, `test` (if test runner added).
- [ ] Create base `index.html` shell (title, root container, viewport meta).
- [ ] Add base responsive layout styles (portrait-first, centered board, bottom controls).
- [ ] Add minimal README/run notes (optional, but helpful).

### Acceptance
- `npm run dev` starts and shows a placeholder board screen.
- `npm run build` succeeds.

---

## Milestone 1 — Core game model (pure logic)

**Goal:** deterministic game rules independent of UI.

### Data model (`src/game/types.ts`)
- [ ] Define core types:
  - `DonutType` (string/number id)
  - `Pole` = array of `DonutType` (bottom -> top)
  - `BoardState` = `{ poles: Pole[]; capacity: number; movesUsedInternal?: number }` (moves internal only if useful later)
  - `LevelDef` = `{ id: string; capacity: number; poles: Pole[] }`
  - `Move` = `{ from: number; to: number; count: number }` (count resolved by rule)
  - `GameStatus` = `'playing' | 'won' | 'stuck'`

### Rules (`src/game/rules.ts`)
- [ ] `getTopRun(pole)` -> `{ type, count } | null`
- [ ] `canPour(state, from, to)` (same-type-or-empty destination, not full, different pole)
- [ ] `getPourCount(state, from, to)` (pour-what-fits)
- [ ] `applyPour(state, from, to)` -> new state + applied move info (immutable)
- [ ] `isPoleComplete(pole, capacity)` (full and uniform)
- [ ] `clearCompletedPoles(state)` -> new state + cleared pole indexes/ids for animation
- [ ] `isWin(state)` (no remaining donuts/poles needing solve)
- [ ] `hasAnyLegalMove(state)`

### Engine (`src/game/engine.ts`)
- [ ] `createGameState(levelDef)` (deep-clone starting layout)
- [ ] `playMove(state, from, to)`:
  - validate
  - apply pour
  - auto-clear completed poles (loop until stable, though usually once)
  - compute status (`won` / `stuck` / `playing`)
  - return `{ state, move, clearedPoles, status }`
- [ ] `isStuck(state)` helper (no legal moves and not won)

### Acceptance
- Rules correctly enforce:
  - top-run-only moves
  - same type or empty destination
  - capacity limit
  - partial pour-what-fits behavior
  - auto-clear of completed full uniform pole(s)
  - stuck detection

---

## Milestone 2 — Unit tests for rules (high value before UI)

**Goal:** lock in tricky rule behavior (especially clears + partial pours).

### Test cases (`tests/rules.test.ts` / `tests/engine.test.ts`)
- [ ] `getTopRun` returns contiguous count only.
- [ ] Cannot pour from empty pole.
- [ ] Cannot pour onto different top type.
- [ ] Can pour onto empty pole.
- [ ] Pour-what-fits moves partial run when destination has limited space.
- [ ] Pour count is capped by destination free space.
- [ ] Completed pole is detected only when full + uniform.
- [x] Auto-clear empties and retires the completed pole in place (static board layout).
- [x] On win, any leftover empty poles are also eaten by the monster and retired in place.
- [x] Win detected when all donuts cleared.
- [x] Stuck detected when no legal moves remain but not won.
- [x] Clearing a pole changes available moves (the cleared pole becomes a hidden, unusable spacer; only spacing remains).

### Suggested test setup
- [ ] Use Vitest (simple with Vite) or Node test runner + tsx.
- [ ] Keep tests deterministic and level-data based.

### Acceptance
- `npm test` passes for all core rule scenarios.

---

## Milestone 3 — Prototype level data (5–10 levels)

**Goal:** fixed, hand-authored/verified levels for initial playtesting.

### Tasks
- [ ] Create `src/game/levels.ts` with 5–10 levels.
- [ ] Start small:
  - Levels 1–3: 3 colors, 4 capacity, 1–2 empty poles, obvious solutions
  - Levels 4–7: 4 colors, tighter spacing
  - Levels 8–10: 5 colors / fewer spare poles (still fair)
- [ ] Ensure each level is manually sanity-checked (playable).
- [ ] Add a simple level metadata shape (`name` optional, `id`, difficulty tag optional).

### Level design guidelines (prototype)
- [ ] Avoid cheap dead ends (especially early).
- [ ] At least one empty pole at start (usually two for easy levels).
- [ ] Prefer layouts that teach: free space, matching tops, setting up a clear.
- [ ] Keep first clear achievable early for satisfaction.

### Acceptance
- App can load levels 1..N by index/id.
- No impossible levels in prototype set.

---

## Milestone 4 — UI rendering (board + HUD)

**Goal:** visible, readable board state on mobile and desktop.

### Tasks
- [ ] Render poles in a row/grid with responsive spacing/wrapping.
- [ ] Render donuts stacked bottom-to-top on each pole.
- [ ] Render table surface and blob-monster placeholder at bottom (inline SVG/CSS).
- [ ] Render minimal HUD:
  - Level number
  - `Retry` button
  - `Levels` button (simple list/modal)
  - Status message area (win/stuck)
- [ ] Visual states:
  - selected source pole
  - lifted top run on selected pole
  - legal destination hint (optional, subtle; can defer)

### Styling notes
- [ ] Use easy-to-differentiate donut colors (MVP).
- [ ] Large tap targets (>=44px effective).
- [ ] Portrait-first; works on narrow screens.
- [ ] Keep blob monster simple (idle face + open-mouth/chomp class toggle).

### Acceptance
- Board state renders correctly after every move/reset/level change.
- Selected run lift is clearly visible.

---

## Milestone 5 — Input and interaction flow

**Goal:** complete tap-to-play loop.

### Tasks
- [ ] Implement tap/click selection state machine:
  - no selection -> tap source pole selects if movable
  - source selected -> tap same pole deselects
  - source selected -> tap different pole attempts pour
- [ ] On valid move:
  - animate/perform pour
  - auto-clear completed pole(s)
  - re-render
  - check win/stuck
- [ ] On invalid move:
  - snap-back / small shake / brief message (subtle)
  - keep or clear selection based on feel (pick one and be consistent)
- [ ] Prevent input during animation lock (short lock).

### Acceptance
- Player can complete a level using only taps.
- Invalid moves do not corrupt state.
- No stuck UI states after animations.

---

## Milestone 6 — Animations (prototype polish, but core to feel)

**Goal:** make the mechanic readable and satisfying.

### Tasks
- [ ] **Lift animation:** selected contiguous top run rises slightly.
- [ ] **Pour animation:** donuts move from source to destination (simple translate tween/CSS transition).
- [ ] **Auto-clear animation:**
  - completed pole highlights briefly
  - pole+donuts slide/drop toward blob monster
  - blob monster chomp (mouth open/close + small bounce)
  - pole retires in place as a hidden spacer (board layout stays static); on win, leftover empty poles also slide into the monster
- [ ] **Invalid move feedback:** gentle snap-back.
- [ ] **Win/stuck feedback:** simple overlay/message panel.

### Implementation tip
- Use a small animation queue so pours and clears happen in order.
- Keep animation durations short (e.g. 120–250ms) and snappy.

### Acceptance
- Auto-clear is immediate after a completing move and visually obvious.
- Reflow after pole removal doesn’t break layout.

---

## Milestone 7 — Game flow, persistence, and screens

**Goal:** playable prototype loop across multiple levels.

### Tasks
- [ ] Level select screen/list (simple buttons/cards for 5–10 levels).
- [ ] Track completed levels in `localStorage`.
- [ ] Lock/unlock progression (optional for prototype; can be simple linear unlock).
- [ ] Show win panel with `Next Level` / `Retry`.
- [ ] Show stuck panel with `Retry` / `Levels`.
- [ ] Add `Reset` to restart current level from initial layout.

### Storage shape (example)
```json
{
  "version": 1,
  "completedLevelIds": ["lvl-01", "lvl-02"],
  "lastLevelId": "lvl-03"
}
```

### Acceptance
- Refreshing the page preserves completed progress.
- Player can navigate levels and replay completed ones.

---

## Milestone 8 — Responsive/mobile QA pass

**Goal:** prototype feels good on phone and desktop.

### Tasks
- [x] Test narrow portrait viewport (small phone) and desktop widths.
- [x] Ensure poles/donuts scale down without overlap.
- [x] Confirm tap targets and spacing are comfortable.
- [x] Verify no hover-only interactions.
- [x] Add reduced-motion fallback (shorten/skip non-essential animations).
- [ ] Check performance (no janky reflow during clear animation).

### Acceptance
- Playable on mobile-sized screen and desktop browser.
- No horizontal scrolling / clipped board in normal cases.

---

## Milestone 9 — Prototype content pass (reach 5–10 polished levels)

**Goal:** make the prototype representative of the real game.

### Tasks
- [x] Finalize 5–10 prototype levels with difficulty ramp.
- [x] Label difficulty internally (easy/medium/challenge) for tuning.
- [x] Playtest each level via solver-driven engine playthrough (manual device playtest still welcome).
- [x] Record any frustrating layouts and replace (see `docs/LEVEL_TUNING.md`).

### Suggested prototype set
- 3 easy intro levels
- 3 medium levels
- 2–4 “challenge teaser” levels (still fair)

### Acceptance
- A new player can understand the game within first 1–2 levels.
- Prototype demonstrates core identity (donuts + pour-what-fits + blob-monster auto-clear).

---

## Milestone 10 — Deploy to GitHub Pages (initial hosting)

**Goal:** publish the playable build to GitHub Pages so it can be opened/shareable on mobile and desktop.

### Decisions (made)
- **Site scope:** project site at `https://gc-robbit.github.io/donut-sort/`
- **Deploy method:** GitHub Actions workflow (`.github/workflows/deploy.yml`) pushing to `main` via SSH
  - Note: HTTPS pushes with workflow files may be blocked if the `gh` OAuth token lacks `workflow` scope; SSH pushes work.

### Tasks
- [x] Set Vite `base` for production builds to `/donut-sort/` (dev stays at `/`).
- [x] Add `.github/workflows/deploy.yml` to build with `npm ci && npm run build` and deploy `dist/` via `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`.
- [x] Add favicon (`public/favicon.svg`) and verify built asset paths are prefixed with `/donut-sort/`.
- [x] Enable GitHub Pages in repo Settings → Pages → Build and deployment → Source: GitHub Actions.
- [x] Verify deployed URL loads cleanly on desktop and mobile.
- [x] Check relative/absolute asset paths, favicon/title, and no console errors.

### Acceptance
- Prototype is reachable at `https://gc-robbit.github.io/donut-sort/`.
- Assets load and gameplay works on mobile + desktop after deploy.

---

## Milestone 11 — Hidden-stack donuts

**Goal:** add a mystery/reveal layer to levels without changing core pour rules.

### Rule
- A level may mark one or more stacks as hidden (`hiddenStacks`); all donuts in those
  stacks start rendered as `?`. Hiddenness is per-stack, not per-color: other stacks
  showing the same color remain visible.
- The hidden top contiguous run of a stack reveals permanently as soon as that run
  has a legal pour available (including at level start). Donuts below the revealed
  top run stay hidden until they become part of a moveable top run. Hiddenness is
  presentation only — legality and solver behavior are unchanged.

### Tasks
- [x] Add `hiddenStacks` to `LevelDef` and per-donut `hidden` flags to `BoardState`.
- [x] Add `isDonutHidden`, `revealMoveableTopRuns` to pure rules; carry hidden flags through pours and clears.
- [x] Reveal on `createGameState` and on each `playMove` (after auto-clear), and include hidden flags in `stateKey`.
- [x] Render hidden donuts as `?` with a distinct dashed/muted style; reveal to normal colors when unlocked.
- [x] Enable hidden stacks on selected prototype levels (`proto-05`, `proto-07`, `proto-08`).
- [x] Unit tests for hidden → reveal, per-stack isolation, and curated-level playthroughs.

### Acceptance
- Hidden stacks show `?` until their top run has a legal pour, then reveal just that run.
- Other stacks are never affected by a stack's hidden/reveal state.
- All existing solver/level validation still passes.

---

## Milestone 12 — Static pole slots + 10 additional levels

**Goal:** keep the board layout fixed when a completed pole is cleared.

### Rule
- Completing a full uniform pole empties that pole in place instead of removing
  the slot from the board. The cleared pole is retired as a hidden, unusable
  spacer (only its grid spacing remains, never reusable parking space), and the
  rendered grid never resizes or reflows.
- On win (all donuts cleared), any remaining empty poles are also eaten by the
  monster and retired into hidden spacers.

### Tasks
- [x] `clearCompletedPoles` empties and retires completed poles in place (`disabledPoles`) and clears their hidden flags.
- [x] Update rules/engine/hidden tests for retired poles (hidden, unusable spacers).
- [x] Update `PLAN.md`, `docs/LEVEL_TUNING.md`, and animation expectations.
- [x] Replace `proto-15`/`proto-16` (which relied on reusable cleared slots) and re-verify all 18 curated levels.
- [x] Curate 10 additional levels (`proto-09`..`proto-18`, 4–6 types, 14–20 moves,
  5 with hidden stacks) and expand `LEVELS` to 18 for UI, progress, and validation.
- [x] `retireEmptyPoles` retires leftover empty poles on win and animates them flying into the monster.

---

## Milestone 13 — Real graphics, then scale to the 50-level MVP

**Goal:** replace placeholder CSS art with readable cartoon graphics, then grow the curated pack to 50.

**Decided order:** graphics first, then levels in batches, then audio (Milestone 14).
**Bucket decision:** 50 levels = 20 easy + 20 medium + 10 challenging (revised from the earlier 10 easy + 40 challenging split). Thousands of levels is a post-MVP vision, not built now.

### Tasks
- [x] Build/finish a level solver/validator CLI script (`npm run validate:levels`) for offline curation.
- [x] **Graphics pass (layered SVG/CSS, no new deps):**
  - distinct icing + toppings/patterns per donut type (readability beyond color)
  - textured sugar-cane poles and refined table/background
  - SVG blob monster with idle + chomp states, driven by the existing `.is-chomping` hook, centered with a donut thought bubble
  - keep `.pole`, `.pole-stack`, `.donut`, `.pole.is-cleared` DOM hooks so `animatePour`/`animateClear` keep working
  - verify phone (up to 8 poles in two rows) and desktop layouts, plus reduced motion
- [x] **Level curation (18 → 50, done):** `scripts/generate-levels.ts` seeded offline candidate generator + solver/trap audits
  - solvable with zero immediate traps; zero reachable dead ends on easy levels
  - intended difficulty band and hidden-stack reveal timing
  - updated `docs/LEVEL_TUNING.md` with new patterns learned
- [x] Generalized tests/validation for 50 levels (band counts 20/20/10, depth ramp, bounded reachable traps in `tests/levels.test.ts`).

### Acceptance
- Donut types readable by topping/pattern as well as color; animations intact on mobile + desktop.
- 50-level fixed pack passes solver validation with 20 easy + 20 medium + 10 challenging and matches the difficulty ramp.

---

## Milestone 14 — Music + sound effects (final MVP work item)

**Goal:** satisfying audio feedback without an asset pipeline or multiple settings screens.

### Decisions
- Music and SFX ship together behind **one persisted on/off toggle** in the HUD (`localStorage`).
- Web Audio synthesis (no audio files): pour/plop, invalid bump, chomp, win jingle, plus a short mellow looping music bed.
- No `AudioContext` until the first user tap (mobile autoplay policy); master gain for instant mute; pause loop on `visibilitychange`.

### Tasks
- [x] Add `src/ui/audio.ts` with lazy context creation, master gain, toggle, and visibility pause.
- [x] Wire one speaker toggle button into `renderHud`/`app.ts` and persist preference in `storage.ts`.
- [x] Trigger SFX from the existing input/animation/win/stuck events.
- [x] Verify toggle persistence across reloads, muting mid-sound, and no autoplay errors on mobile.

### Acceptance
- One toggle cleanly controls both music and SFX; audio never plays before a user gesture; mute works immediately.

---

## Milestone 15 — Post-MVP horizon (not built now)

- Scale the offline curated pack toward thousands of levels (batch generation + curation pipeline).
- Optional solver-based hint (highlight one legal move) — no history, no hidden-state conflict.
- **No undo/history:** hidden-stack reveals are permanent, so undo would re-hide seen donuts or leak information; fast Retry is the intended escape hatch.

---

## Suggested implementation order (practical)

1. **Milestone 0–1** scaffold + pure rules
2. **Milestone 2** tests for rules/clears
3. **Milestone 3** 5 starter levels
4. **Milestone 4–5** render + input loop
5. **Milestone 6** clear/chomp animation
6. **Milestone 7** retry/levels/progress
7. **Milestone 8–9** QA + tune prototype levels
8. **Milestone 10** deploy prototype to GitHub Pages
9. **Milestone 11** hidden-stack donuts
10. **Milestone 12** retired poles + 18 curated levels
11. **Milestone 13** real graphics, then 50 levels in batches
12. **Milestone 14** music + SFX under one toggle

This gets a playable prototype early, before investing in polish.

---

## Risks to watch during implementation

- **Animation/state desync:** UI animates one move while logic applies another. Mitigate with input lock + state derived from engine output.
- **Clear timing bugs:** clearing mid-render can orphan DOM nodes. Mitigate with explicit animation phases.
- **Partial-pour edge cases:** destination almost full. Mitigate with unit tests.
- **Board reflow:** cleared poles stay as static hidden spacers, so no layout jumps and no reuse.
- **Unfair levels (no undo):** prototype levels must be hand-checked/solver-checked.

---

## Definition of done (prototype)

- [ ] Runs locally via `npm run dev` and builds via `npm run build`
- [ ] 5–10 fixed levels playable start-to-finish
- [ ] Core rules implemented (top-run, pour-what-fits, same-type/empty, capacity)
- [ ] Completed full same-type pole auto-clears immediately
- [ ] Blob-monster clear animation present (simple SVG/CSS is fine)
- [ ] No legal moves => stuck UI with retry
- [ ] Progress persists locally
- [ ] Works on mobile + desktop layouts
- [ ] Deployed to GitHub Pages and reachable on mobile + desktop
- [ ] No undo/timer/move counter (by design; audio comes in the final MVP phase)
