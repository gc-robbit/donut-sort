import { createGameState, playMove } from '../src/game/engine';
import { LEVELS } from '../src/game/levels';
import { isPoleComplete, isWin } from '../src/game/rules';
import { countImmediateTraps, solve } from '../src/game/solver';

/**
 * Offline curation/validation CLI for the fixed level pack.
 * Run with: npm run validate:levels
 */
let failures = 0;

function check(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`  FAIL: ${message}`);
    failures++;
  }
}

const ids = new Set<string>();
console.log(`Validating ${LEVELS.length} curated levels...`);

for (const level of LEVELS) {
  check(!ids.has(level.id), `${level.id} has a duplicate id`);
  ids.add(level.id);

  const counts = new Map<number, number>();
  for (const pole of level.poles) {
    check(pole.length <= level.capacity, `${level.id} pole exceeds capacity`);
    check(!isPoleComplete(pole, level.capacity), `${level.id} starts with a complete pole`);
    for (const donut of pole) counts.set(donut, (counts.get(donut) ?? 0) + 1);
  }
  for (const [type, count] of counts) {
    check(count === level.capacity, `${level.id} type ${type} has ${count} donuts (expected ${level.capacity})`);
  }

  const start = createGameState(level);
  const traps = countImmediateTraps(start);
  check(traps === 0, `${level.id} has ${traps} immediate dead-end moves`);

  const solution = solve(start, 250_000);
  check(solution.solvable, `${level.id} is unsolvable`);
  check(solution.exhausted, `${level.id} solver hit the state cap`);

  let state = start;
  let clears = 0;
  solution.moves.forEach((move, step) => {
    const result = playMove(state, move.from, move.to);
    check(
      result.pour.from === move.from && result.pour.to === move.to && result.pour.count === move.count,
      `${level.id} move ${step + 1} diverged from solution`,
    );
    clears += result.clearedPoles.length;
    state = result.state;
  });
  check(isWin(state), `${level.id} solution did not finish won`);
  check(clears === counts.size, `${level.id} cleared ${clears} poles (expected ${counts.size})`);
  check(
    state.disabledPoles?.length === level.poles.length && state.disabledPoles.every(Boolean),
    `${level.id} left uneaten empty poles on win`,
  );

  const hiddenStart = start.hidden?.flat().filter(Boolean).length ?? 0;
  console.log(
    `  ${level.id.padEnd(9)} ${level.difficulty.padEnd(9)} types=${String(counts.size).padStart(2)} ` +
      `poles=${String(level.poles.length).padStart(2)} moves=${String(solution.moves.length).padStart(2)} ` +
      `traps=${traps} hidden=${hiddenStart} explored=${solution.statesExplored}`,
  );
}

if (failures > 0) {
  console.error(`\n${failures} validation failure(s).`);
  process.exit(1);
}
console.log('\nAll levels valid.');
