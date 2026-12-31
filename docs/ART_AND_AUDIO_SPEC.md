# Advanced Graphics & Audio — Design Spec (Post-MVP)

**Status:** proposed · **Applies to:** presentation layer only (`src/ui/*`, `src/style.css`)

Goal: make Donut Sort feel like a polished little bakery game without changing its rules, 50-level pack, controls, or one-toggle simplicity. Every phase ships independently and stays verifiable with the existing test/build/headless-Chrome checks.

## 1. Guiding principles

- **Keep the feel:** cute/cartoonish mini donuts on sugar-cane poles, friendly blob monster, warm palette.
- **Zero new dependencies, no asset pipeline by default:** inline SVG + CSS + Web Audio synthesis. Recorded audio is an optional later experiment, not a prerequisite.
- **Readability first:** 8 flavors must remain distinguishable by topping pattern as well as color, including at 320px with 8 poles in two rows.
- **Preserve hooks and geometry:** keep `.pole`, `.pole-stack`, `.donut`, `.color-0..7`, `.is-hidden`, `.is-lifted`, `.is-cleared`, `.monster`, `.is-chomping`, `.is-munching`, `.is-full`, and `--capacity`-derived spacing so `animatePour`, `animateClear`, `animateVictory`, and retired-pole spacers keep working.
- **One audio toggle, lazy audio, reduced-motion parity** remain non-negotiable.

## 2. Current baseline

- **Art:** CSS-layered side-view donuts (dough + icing cap + gradient/repeating-gradient toppings per flavor), sugar-cane `::before` with 16px capacity joints `::after`, inline SVG blob monster with chomp/munch/full/snooze states and a donut thought bubble, WAAPI flights for pours/clears/leap.
- **Audio (`src/ui/audio.ts`):** lazy `AudioContext` on first gesture, master gain + lowpass-filtered music bus + SFX bus, 4-bar pentatonic loop (sine bass, triangle melody, soft pad chord), synthesized `select`/`pour`/`invalid`/`chomp`/`jump`/`win`/`stuck`, `visibilitychange` suspend/resume.

## 3. Visual direction

### 3.1 Donut art → reusable SVG sprites
Replace CSS-gradient icing/toppings with a single hidden `<svg><defs>` holding shared dough/glaze gradients, a scalloped drip-edge path, specular highlight, and one `<symbol>`/`id` per flavor (sprinkles, dots, drizzle, chunks, sparkles). Render each donut as `<svg class="donut-art"><use href="#donut-N"/></svg>` inside the existing `.donut.color-N` wrapper, or swap the wrapper's background to a data-URI SVG keyed by flavor.

- Keeps side-view solid silhouette (no visible hole), 8 distinct topping cues, `is-hidden` (`?`) and `is-lifted` states.
- Lifted donuts get a separating contact shadow and a slight scale/tilt.
- Prefer `<use>` over duplicating full SVG markup per donut to keep DOM small and rendering fast.

### 3.2 Monster expressiveness
- Add idle blink and **eye tracking** toward the active pour (CSS transform on `.monster-eye` or small pupil shift driven by destination pole position).
- Layer mouth/cheek/belly states: excited eyes + wide mouth while `is-munching`, cheek puff + crumb spray during `is-chomping`, belly that plumps slightly with donuts eaten this level, existing `is-full` sleepy snooze + Zzz on win.
- Add follow-through to the victory leap: squash on takeoff, slight rotation/stretch at apex, landing dust puff before the snooze.

### 3.3 Motion & juice (`src/ui/animations.ts`)
- **Pours:** parabolic arc instead of linear translate (mid-flight lift via WAAPI keyframes), tiny rotation, overshoot/landing squash, cane wobble on impact, and a soft shadow tracking the flying donut. Stagger multi-donut plops to match actual landing times.
- **Clears:** sprinkle/crumb burst at the monster's mouth when a pole arrives (cap ~20 particles, transform/opacity only, auto-remove on finish).
- **Win:** keep leap → snooze → delayed overlay; add a light confetti/sprinkle shower on the final bite.
- **Reduced motion:** skip arcs, particles, wobble, and leap; use instant state changes.

### 3.4 Environment
- Warm wood grain on the table, subtle plate/shadow under the monster, soft ambient vignette and bakery backdrop details via CSS gradients or a lightweight SVG pattern. Keep foreground contrast high and avoid visual noise behind the cane joints.

## 4. Audio direction

### 4.1 Adaptive music bed
- Upgrade the single pentatonic loop into 2–3 layered voices: marimba/kalimba pluck (sine + short 2nd harmonic with fast decay), warm bass, soft shaker (highpassed noise bursts), gentle pad chords.
- **Reactivity:** as poles are cleared, open the music lowpass filter (~1400 → ~3200 Hz) and bring in the pluck/shaker layer; on win, resolve into a short lullaby cadence that lands with the snooze. Optional subtle variation per difficulty band.
- **Ducking:** dip music bus ~3 dB while SFX play, then restore smoothly so plops and chomps stay crisp.

### 4.2 Expressive SFX (all synthesized)
- **Pour/plop:** pitch-swept sine + short filtered-noise "pop" + resonant body; small pitch/gain jitter (±5%) so repeated pours never sound robotic; pitch step tied to donut flavor or run position.
- **Chomp:** jaw thump + bandpassed crunch + tiny swallow; crunch noise tuned to match the crumb burst.
- **Select/deselect:** soft wooden tap, rising/falling.
- **Invalid:** cane "boing" (triangle pitch dip with quick wobble).
- **Jump:** rising chirp + brief airy whoosh (filtered noise swell).
- **Win:** bright arpeggio that settles into the sleepy cadence.
- **Stereo panning:** `StereoPannerNode` per SFX mapped from pole index to board position; a pour pans from source column toward destination column.

### 4.3 Mixing, safety, and constraints
- Master chain: `musicBus` + `sfxBus` → `DynamicsCompressorNode` → master gain → destination; optional short feedback-delay reverb send on music/plucks (no impulse-response files).
- Keep lazy `AudioContext` on first gesture, one persisted on/off toggle, instant master-gain mute, `visibilitychange` suspend/resume, and no autoplay before a gesture.
- Cap concurrent voices and clear scheduled notes/timers on mute, level load, and dispose; verify no clipping when several pours/chomps overlap.

## 5. Phased delivery

| Phase | Scope | Acceptance |
| --- | --- | --- |
| **1 — Audio + juice** (recommended first) | Stereo pan, richer synthesized SFX, adaptive music layers + ducking, arc pours, sprinkle bursts, cane wobble | No clipping/exceptions; audio unlock, mute, hidden-tab checks pass; reduced-motion clean; 320–900px headless Chrome checks pass |
| **2 — Art overhaul** | SVG `<use>` donuts, monster expressions/belly/crumbs, bakery scene dressing | 8 flavors readable in grayscale; 8-pole level 49/50 layout unchanged; bundle size comparable to current (~40 KB gz) |
| **3 — Optional** | Recorded music/foley pack, high-contrast theme, extra celebration flourishes | Evaluate after playing Phases 1–2; only add assets if synthesis falls short |

## 6. Guardrails

- **Do not change:** `src/game/*` rules, 50 curated levels, solver/validator, `localStorage` schema, one-toggle audio contract, `--capacity` geometry, retired-pole spacers.
- **Performance:** animate only composited properties (transform, opacity); reuse SVG definitions; clean up flying clones, particles, timers, and audio nodes on level change; keep particle count ≤ 20.
- **Verification per phase:** `npm test`, `npm run build`, `npm run validate:levels`, plus headless Chrome checks at 320/390/700/900px (title/controls overlap, horizontal overflow, cane joints, hidden-reveal timing, animation frames, audio context gating).
