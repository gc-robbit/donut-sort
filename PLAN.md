# Donut Sort — Puzzle Game Plan / Design

## Product concept (title: “Donut Sort”)

A calm, tactile color-sorting puzzle inspired by Tower of Hanoi, but played across **multiple stacks** (4–8+). The player rearranges mixed color pieces until each stack is uniform (or empty). The goal is satisfying logic, not speed.

**Design goals**
- Easy to learn in under 30 seconds
- Works equally well on phone and desktop
- Short sessions, high “one more puzzle” pull
- Original feel through rules/presentation choices (not a clone of an existing app)

---

## Core game design

### Board
- **Stacks (columns):** typically 5–8 visible (configurable per level)
- **Capacity:** each stack holds up to `C` pieces (default 4)
- **Pieces:** colored tokens/blocks/balls; each color appears exactly `C` times
- **Empty stacks:** at least 1–2 empty stacks to enable maneuvering (key difficulty lever)

### Basic rules (MVP)
1. You may move pieces only from the **top** of a stack.
2. A legal source selection is the **contiguous same-color run** at the top of a stack (one or more pieces).
3. That run may be placed on:
   - an **empty** stack/pole, or
   - a stack whose **top piece is the same color/type**
4. You cannot exceed stack capacity. **Pour what fits:** if the destination has room for only part of the selected run, move as many pieces as fit (from the bottom of that run upward) in one action.
5. **Completion:** when a stack becomes a full, uniform set (`C` pieces, all same color/type), it **auto-clears immediately**: the monster eats its donuts and retires the pole as a hidden, unusable spacer (board layout stays static; no reflow).
6. **Win condition:** all pieces have been cleared (all poles empty). On win, any remaining empty poles (spares never filled or poles emptied by pouring) are also **eaten by the monster** and retired into hidden spacers.

This keeps the Hanoi-like “top of stack only” constraint while making moves feel fluid and reducing tedious single-piece transfers.

### Move model
- **Chosen direction:** **solid pieces** with **contiguous same-color run moves**.
- Visual style is tactile/discrete (donuts on poles), but move behavior follows the familiar pour mechanic.
- **Pour rule (decided):** **pour what fits** (partial-run pour allowed when destination has limited space).
- One player action = one pour/move (regardless of how many donuts moved). No move tracking shown in MVP.

### Difficulty levers (for level tuning)
- Number of stacks
- Number of colors
- Number of empty stacks (biggest lever)
- Initial shuffle complexity / minimum-solution depth
- Capacity (`C=3/4/5`)
- Optional constraints (later): move limit, locked stack, new donut varieties

---

## What makes it feel distinct (originality options)

Pick 1–2 for identity; keep MVP simple.

1. **Hanoi echo mechanic (recommended, subtle):** occasional “weight” pieces that can only be placed on empty or larger/same? (Probably too complex / confusing.) *Not recommended for MVP.*
2. **Goal patterns instead of only uniform stacks:** e.g. create a target gradient or symmetric pattern (puzzle mode variant).
3. **“Seed” puzzles with a shared daily layout:** one daily board, same for everyone (light social hook, no backend needed beyond static generation seed).
4. **Tactile theme:** “beads on pegs” / “stacked tiles” with soft physics-like animation (visual identity, same rules).
5. **Undo as a first-class tool:** rewind timeline (encourages experimentation). *Not chosen for this project.*

**Recommendation for MVP identity:** clean tactile aesthetic + quick reset/retry + handcrafted-feeling generated levels. Keep mechanics simple, but allow one clear signature twist if it stays readable.

### Proposed theme/mechanic (current favorite)

- **Theme:** mini donuts threaded onto sugar-cane poles.
- **Signature mechanic:** when a pole contains a **complete, uniform set** (all same donut type/color and pole is full to capacity), it **auto-clears immediately**: the pole is retired in place as a hidden, unusable spacer (the board does not resize or reflow).
- **Clear animation (direction):** the completed pole/donut stack drops or slides into a large hungry character/prop at the bottom of the table (e.g. a friendly monster, cookie jar creature, or donut-loving mascot), with a quick chomp/swallow. On win, any leftover empty sugar-cane poles also slide into the monster.
- **Why it fits:** gives satisfying progress, visually declutters the board, and creates a distinct identity.
- **Important rule impact:** cleared poles leave only hidden spacing (never reusable parking space) while the board layout stays fixed. This means:
  - Late-game planning still matters, because clearing a pole removes a parking slot rather than creating an empty one (no shrinking board / reflow).
  - Level generation/solver must model clears permanently retiring a full uniform stack.
  - No undo means a bad move can still be costly; levels must be fair and dead-end states must be handled clearly.
  - Difficulty should ramp carefully; early levels should not punish players with dead ends.

---

## Game modes & progression

### MVP
- **Level pack:** 50 fixed levels total (complete: 20 easy, 20 medium, 10 challenge)
  - **Levels 1–20 (Easy):** fewer donut types/variations and more spare poles; quick, confidence-building
  - **Levels 21–40 (Medium):** more donut types, fewer spare poles, more planning
  - **Levels 41–50 (Challenging):** most types, fewest spare poles, tighter clears
  - **Bucket decision (made):** 20 easy + 20 medium + 10 challenging; bands are internal tuning metadata, not shown in the UI.
- Linear unlock (complete level N to unlock N+1)
- Per-level status: **completed / not completed** (local). No move tracking/scoring in MVP.
- **Level outcome:** success (all donuts cleared) or failure/stuck (no legal moves) or manual retry

### Later (post-MVP)
- Scale the offline curated level pack toward **thousands of levels** (vision only — not built now)
- Daily puzzle (seeded)
- Endless/random mode with difficulty selector
- Challenges: “solve under X moves”, limited retries, etc.

### Level progression (planned MVP curve)
- **Easy (1–20):** 3–5 poles, 2–3 donut types, 1–2 empty poles, obvious solutions
- **Medium (21–40):** 5–7 poles, 4–5 donut types, 1–2 empty poles, more planning
- **Challenging (41–50):** 7–8 poles, 5–6 donut types, 1 empty pole, parking/clear timing matters more

---

## UX / interaction design

### Core interactions
- **Tap/click to select** a source pole, then tap destination pole to place (MVP).
- **Selection cue:** when a source pole is tapped, the movable contiguous same-type top run lifts/rises slightly along the cane to show exactly what will pour.
- Destination tap executes the pour if legal; invalid move gives a gentle snap-back/subtle cue (no harsh error).
- Drag-and-drop may be added later as polish (not MVP).

### Must-have UX
- **No undo/redo/history (decided):** a level is played as a committed attempt. Hidden-stack reveals are permanent, so undo would either re-hide donuts the player already saw or leak information; levels are tuned for no-undo fairness. Fast **Retry** is the escape hatch.
- **Reset / Retry level** (quick restart from initial state)
- **No move counter/scoring in MVP** (progress is completion only)
- Clear **stuck/failure state** when no legal moves remain (offer “Retry” / “Back to levels”)
- Level complete celebration (small, quick)
- **Auto-clear animation:** completed pole is immediately “served” to a hungry character at the bottom of the table (clear visual/sound payoff)
- **Sound on/off toggle** (one persisted toggle for music + SFX; see Audio below)
- Optional hint (post-MVP possibility): highlighting one solver-verified legal move, with no history and no hidden-state conflict

### Mobile/desktop considerations
- Portrait-first layout; responsive to landscape/desktop
- Large tap targets (minimum ~44px)
- Bottom/side control bar: Reset/Retry, Level, Settings (minimal)
- No hover-only affordances
- Keyboard support optional later (not MVP)

### Accessibility & clarity
- **Real graphics pass:** give each donut type distinct icing/toppings/patterns so types are readable beyond color (also improves color-blindness/contrast readability)
- **Later:** high-contrast theme / alternate palette if needed
- Reduced motion option
- Clear distinction between “selected” and “placeable” states

---

## Visual & audio direction

- Cute/cartoonish board with clear background; mini donuts on sugar-cane poles, table/surface setting
- **Real graphics (next work item):** layered SVG/CSS art — per-type donut icing + distinct toppings/patterns, textured sugar-cane poles, and an expressive SVG blob monster (idle + chomp states) informed by the JPG concept art. No new dependencies or asset pipeline; keep the existing `.pole-stack`/`.donut`/`.is-chomping` DOM hooks so pour/clear animations keep working. Verify at phone widths (up to 8 poles in two rows) and desktop.
- Animation: 120–180ms ease-out move; small lift on select
- **Completion animation:** completed pole drops/slides into the blob monster with a quick chomp; on win, leftover empty cane poles are also eaten
- **Audio (final MVP work item):** music + SFX shipped together behind **one persisted on/off toggle** (speaker button in HUD). Lightweight Web Audio synthesis — no audio asset pipeline: pour/plop, invalid bump, chomp, win jingle, plus a short mellow looping music bed. `AudioContext` created/resumed only on the first user tap (mobile autoplay policy), master gain for instant mute, and loop paused when the tab is hidden.

---

## Technical approach (recommended)

### Recommendation (decided): Vanilla TypeScript + Vite web app
Best fit for “runs on mobile and desktop” with minimal friction and low overhead.

**Chosen stack**
- **Vite + TypeScript** for dev/build (fast, simple static output)
- **Plain DOM + CSS/SVG** for rendering (poles, donuts, blob monster, layout)
- **CSS transitions/animations** for lift/pour/clear/chomp effects (with reduced-motion support)
- **Pure game-logic module** (no UI dependencies) for rules/state/tests
- **Static hosting** (GitHub Pages/Netlify/etc.)
- **localStorage** for completed-level progress
- Optional later: PWA manifest + offline cache for app-like install

**Why this over alternatives**
- **Phaser/PixiJS:** heavier than needed for a small puzzle board.
- **React/Vue/Svelte:** workable, but unnecessary for MVP; adds framework overhead/state patterns we don’t need.
- **Vanilla TS:** keeps bundle small, control high, and logic easy to unit test.

### Core architecture (small but clean)
- `game/` (pure logic)
  - `types.ts` (Board, Stack, Piece, Move)
  - `rules.ts` (isLegalMove, applyMove, clearCompletedStacks, isSolved, hasLegalMoves)
  - `generator.ts` (create solvable levels from seed)
  - `solver.ts` (optional: verify solvability / compute min moves / detect dead-end risk)
- `ui/`
  - `render.ts` (draw board from state)
  - `input.ts` (tap/drag handlers)
  - `app.ts` (state, level loading, retry flow)
- `levels/` (seeded definitions or generated JSON)

This separation makes rules easy to test and prevents UI bugs from corrupting game logic.

---

## Level generation & solvability (important)

To avoid unsolvable or frustrating boards (especially with no undo):
- **Generate by reverse-play from solved state** (apply random legal reverse moves) to guarantee solvability. (Need to define reverse-move validity carefully, including clears.)
- Or generate randomly then **validate with a solver** (BFS/A* for small states) and discard unsolvable/too-hard ones.
- Solver should model: legal top-run pours (including partial/pour-what-fits), capacity, and **auto-clear of completed uniform poles**.
- Store levels as **seed + params** (compact, reproducible) or as fixed level data.
- A solver/par move count may be useful internally for curation, but not shown to players in MVP.

**MVP recommendation (decided):** **fixed, curated levels generated offline** (from seeds), verified solvable and fair (no cheap dead ends), shipped as static data. Deterministic = easy to debug/tune. Avoid on-the-fly generation in MVP.

---

## MVP scope (first shippable)

**Prototype milestone (done)**
- Playable core loop with 18 fixed levels (started with 5–10)
- Tap-to-select/tap-to-place controls
- Pour-what-fits moves, auto-clear completed poles (hidden unusable spacers), blob-monster chomp animation
- Hidden stacks ('?') with permanent top-run reveal
- Win/fail detection (all cleared / no legal moves; monster eats remaining empty poles on win) + retry
- Responsive mobile/desktop layout + GitHub Pages deploy

**Full MVP — complete**
1. **Real graphics (done):** SVG/CSS donut, sugar-cane pole, and blob monster art (see Visual & audio direction)
2. **50 levels (done):** curated offline pack grown from 18 to 50 (20 easy + 20 medium + 10 challenging), verified solvable and fair
3. **Audio (done):** music + SFX together under one persisted on/off toggle (`src/ui/audio.ts`, Web Audio synthesis)
4. **Final polish (done):** centered HUD with how-to-play overlay, cane-only capacity lines, trimmed in-progress wording, sleepy full monster, and a victory leap that gobbles the last poles

Already done: level progression + completion-only local save (`localStorage`), win/stuck overlays, completion celebration.

**Out of scope (for now)**
- Undo/redo/history (decided against; permanent hidden reveals conflict)
- Thousands of levels / on-the-fly generation (post-MVP vision, not built now)
- Accounts/backend/leaderboards
- Complex mechanics (locks, bombs, move limits)
- Level editor
- Ads/monetization

---

## Risks / things to decide early

- **Move rule exactness (default):** move run onto **empty pole** or pole whose **top donut is same type** (standard). Confirmed direction.
- **Pour behavior (decided):** pour-what-fits; generator/solver/UI must treat partial pours as legal moves where capacity allows.
- **Clear-on-complete mechanic:** removing completed poles reduces available parking space; must be modeled by solver/generator and tuned so clears don't create unfair dead ends.
- **Input model (decided MVP):** tap-to-select then tap-destination; no drag in MVP.
- **Difficulty honesty (critical without undo):** levels should be solvable and avoid cheap dead ends; generator/solver should prefer puzzles with clear forward paths.
- **Failure UX (decided MVP):** fail only when there are **no legal moves** left; show a clear stuck state with fast Retry / Back to Levels (no unwinnable-state detection in MVP).
- **Visual readability:** per-type toppings/patterns in the graphics pass so colors aren't the only cue; alternate high-contrast palette remains optional later.

---

## Work completed (decided order)

1. **Real graphics (done):** layered SVG/CSS donut art (distinct icing + toppings/patterns per type), textured sugar-cane poles, SVG blob monster with chomp states and donut thought bubble; kept existing DOM/animation hooks, verified mobile + desktop.
2. **More levels (18 → 50, done):** 20 easy + 20 medium + 10 challenging, curated with `scripts/generate-levels.ts` and `npm run validate:levels` (solvability, optimal depth, zero immediate traps, zero reachable dead ends on easy levels, hidden-stack timing); tests generalized for the 50-level band structure.
3. **Music + SFX (done):** one audio module, one persisted on/off toggle, Web Audio synthesis, first-tap activation, tab-hidden pause.
4. **Live playtest + cleanup (done):** verified the deployed GitHub Pages build across mobile and desktop (audio gating/persistence, how-to-play, win leap, progression, 8-pole layouts, stuck state) with no console or network errors.

**Post-MVP horizon (not built now):** scale the offline curated pack toward thousands of levels; optional solver-based hint button; no undo/history.

## Assets / references

- `friendly-donut-eating-monster-from-nanobanana.jpg` (1344x756 JPG, no alpha) — user-provided blob-monster concept art. Usable as reference/placeholder; for in-game animation it may need cropping/background removal or conversion to transparent PNG/SVG/sprite states. Prototype can start with a simple SVG/CSS blob monster and swap in polished art later.

## Decisions made (so far)

- **Platform direction:** web/HTML5 for mobile + desktop.
- **Core mechanic:** solid pieces with contiguous same-color run moves (**pour what fits**), Hanoi-like top-of-stack constraint.
- **Theme:** mini donuts threaded on sugar-cane poles; cute/cartoonish style.
- **Signature mechanic:** completed full same-type pole auto-clears immediately; the slot stays as hidden spacing only (not reusable). On win, remaining empty poles are also eaten by the monster.
- **Clear animation direction:** completed pole goes into a large hungry friendly blob monster at the bottom of the table (cute/comedic). Concept art added (`friendly-donut-eating-monster-from-nanobanana.jpg`); prototype can use a simple SVG/CSS blob placeholder for easier animation.
- **Controls (MVP):** tap-to-select source pole, then tap destination. Selected top run lifts slightly along cane as visual cue. No drag in MVP.
- **Failure rule (MVP):** fail only when no legal moves remain. Show stuck state with fast Retry / Back to Levels.
- **No undo/history:** each level is a committed attempt.
- **Progress (MVP):** completion only; no move counter/scoring.
- **Session target/timer:** none for MVP (no player-facing time pressure); pacing comes from level difficulty.
- **Levels (MVP):** 50 fixed/curated levels generated offline (20 easy, 20 medium, 10 challenging), verified solvable/fair; shipped as static data. Complete (50 of 50).
- **Levels (post-MVP vision):** thousands of levels eventually; not built now.
- **Prototype milestone (done):** built a playable prototype with 18 levels first, then expand to the full 50-level set.
- **Remaining work order (decided):** real graphics → expand to 50 levels in batches → audio (music + SFX together).
- **Graphics direction (decided):** layered SVG/CSS art, distinct per-type donut icing/toppings/patterns (readability beyond color), SVG blob monster, no new dependencies/asset pipeline.
- **Tech stack (decided):** Vanilla TypeScript + Vite, DOM/CSS/SVG rendering, pure game-logic module.
- **Audio (decided):** music + SFX shipped together under one persisted on/off toggle, synthesized via Web Audio (first-tap activation, pause on tab hidden).
- **Undo (decided):** no undo/history for MVP; permanent hidden-stack reveals conflict with undo, and levels are tuned for fast Retry instead.
- **MVP stance:** keep rules simple; avoid extra gimmicks beyond the core identity.

## Reference notes (Pigment Pour — feel cues, not to copy)

Observed from the public store listing (liquid-pour color sort reference):

- **Confirms genre expectations:** smooth pour/move animation, undo/reset, many handcrafted levels, optional daily/endless modes, and efficiency scoring (move count / stars) without timers.
- **Useful cues to adapt originally:**
  - Satisfying, readable move feedback (clear source/destination, gentle invalid-move response).
  - “Par”/efficiency scoring encourages replay without pressure.
  - Verified/handcrafted-feeling levels that are fair and solvable.
  - Offline-friendly, no forced-interruption pacing.
- **Deliberate differences for this project:**
  - **Solid pieces** (beads/tiles/blocks) instead of poured liquid as the primary visual/mechanic.
  - **No “restore artwork/masterpiece” meta** and no community leaderboard/comparison focus in MVP; keep tone calm and local.
  - **Hanoi influence stays visible:** discrete stack moves, emphasis on planning, simple rules.
  - Avoid vessel-shape gimmicks and monetization pressure in MVP.
- **Takeaway:** keep the core loop familiar, but differentiate through tactile solid-piece presentation, pacing, and puzzle structure.

## Notes

- References can be used for feel (pacing, animation, difficulty) and translated into an original ruleset/visual direction without copying an existing design.
- Planning/design docs should be kept out of pull requests unless requested (user preference).
