import { createGameState, playMove } from '../src/game/engine';
import { LEVELS } from '../src/game/levels';
import { isPoleComplete } from '../src/game/rules';
import type { Difficulty, DonutType } from '../src/game/types';
import { countImmediateTraps, countReachableTrapMoves, solve } from '../src/game/solver';

/**
 * Seeded offline candidate generator for curated levels.
 * Usage: node scripts/run-ts.mjs scripts/generate-levels.ts <difficulty> <types> <poles> <minMoves> <maxMoves> <count> [seed] [hiddenStacks]
 * Prints audited candidates as JSON lines prefixed with "CANDIDATE ".
 */

const [difficulty, typesArg, polesArg, minMovesArg, maxMovesArg, countArg, seedArg, hiddenArg] = process.argv.slice(2);
if (!difficulty || !typesArg || !polesArg || !minMovesArg || !maxMovesArg || !countArg) {
  console.error(
    'Usage: node scripts/run-ts.mjs scripts/generate-levels.ts ' +
      '<easy|medium|challenge> <types> <poles> <minMoves> <maxMoves> <count> [seed] [hiddenStacks]',
  );
  process.exit(1);
}

const types = Number(typesArg);
const poles = Number(polesArg);
const minMoves = Number(minMovesArg);
const maxMoves = Number(maxMovesArg);
const want = Number(countArg);
const seed = Number(seedArg ?? 20260328);
const hiddenCount = Number(hiddenArg ?? 0);
const CAPACITY = 4;
const MAX_STATES = 250_000;
const MAX_REACHABLE_TRAPS = difficulty === 'easy' ? 0 : 2;

function mulberry32(s: number): () => number {
  let t = s >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Canonical key ignoring pole order and donut-type names (isomorphic puzzles dedupe). */
function canonical(layout: readonly (readonly DonutType[])[]): string {
  const mapping = new Map<DonutType, number>();
  let next = 0;
  return layout
    .map((pole) =>
      pole
        .map((donut) => {
          if (!mapping.has(donut)) mapping.set(donut, next++);
          return mapping.get(donut);
        })
        .join(','),
    )
    .sort()
    .join('|');
}

const seen = new Set<string>(LEVELS.map((level) => canonical(level.poles)));
const rand = mulberry32(seed);
const found: Array<{
  difficulty: Difficulty;
  capacity: number;
  poles: DonutType[][];
  hiddenStacks?: number[];
  moves: number;
  explored: number;
  reachableTraps: number;
  hiddenDelay: number;
}> = [];

let attempts = 0;
const maxAttempts = 100_000;

while (found.length < want && attempts < maxAttempts) {
  attempts++;
  const donuts: DonutType[] = [];
  for (let t = 0; t < types; t++) for (let i = 0; i < CAPACITY; i++) donuts.push(t);
  const mixed = shuffle(donuts, rand);
  const layout: DonutType[][] = [];
  for (let p = 0; p < types; p++) layout.push(mixed.slice(p * CAPACITY, (p + 1) * CAPACITY));
  for (let p = types; p < poles; p++) layout.push([]);
  // Shuffle pole order so spare poles are mixed in.
  const shuffled = shuffle(layout, rand);
  if (shuffled.some((pole) => isPoleComplete(pole, CAPACITY))) continue;

  const key = canonical(shuffled);
  if (seen.has(key)) continue;
  seen.add(key);

  const base = { difficulty, capacity: CAPACITY, poles: shuffled } as const;
  const state = createGameState(base);
  if (countImmediateTraps(state) !== 0) continue;

  const solution = solve(state, MAX_STATES);
  if (!solution.solvable || !solution.exhausted) continue;
  if (solution.moves.length < minMoves || solution.moves.length > maxMoves) continue;

  const audit = countReachableTrapMoves(state, MAX_STATES);
  if (!audit.exhausted || audit.trapMoves > MAX_REACHABLE_TRAPS) continue;

  const hiddenStacks = hiddenCount > 0
    ? shuffle(shuffled.map((p, i) => ({ p, i })).filter(({ p }) => p.length >= 2).map(({ i }) => i), rand)
        .slice(0, hiddenCount)
        .sort((a, b) => a - b)
    : undefined;

  const candidate = { ...base, hiddenStacks };
  // Measure how long hidden donuts stay hidden along the optimal solution.
  let hiddenDelay = 0;
  if (hiddenStacks?.length) {
    let sim = createGameState(candidate);
    const initialHidden = sim.hidden?.flat().filter(Boolean).length ?? 0;
    for (let step = 0; step < solution.moves.length; step++) {
      sim = playMove(sim, solution.moves[step].from, solution.moves[step].to).state;
      const remaining = sim.hidden?.flat().filter(Boolean).length ?? 0;
      if (remaining < initialHidden) {
        hiddenDelay = step + 1;
        break;
      }
    }
    if (hiddenDelay < 2) continue;
  }

  found.push({
    difficulty,
    capacity: CAPACITY,
    poles: shuffled,
    hiddenStacks,
    moves: solution.moves.length,
    explored: solution.statesExplored,
    reachableTraps: audit.trapMoves,
    hiddenDelay,
  });
  console.log(
    `CANDIDATE moves=${String(solution.moves.length).padStart(2)} explored=${String(solution.statesExplored).padStart(5)} ` +
      `traps=${audit.trapMoves} hiddenDelay=${hiddenDelay} hidden=${JSON.stringify(hiddenStacks ?? [])} ` +
      `poles=${JSON.stringify(shuffled)}`,
  );
}

console.error(`Generated ${found.length}/${want} candidates in ${attempts} attempts.`);
