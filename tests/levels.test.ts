import { describe, expect, it } from 'vitest';
import { createGameState, playMove } from '../src/game/engine';
import {
  EXTENDED_LEVELS,
  LEVELS,
  PROTOTYPE_LEVELS,
  getLevelById,
  getLevelByIndex,
} from '../src/game/levels';
import { getTopRun, isPoleComplete, isWin } from '../src/game/rules';
import { countImmediateTraps, countReachableTrapMoves, solve } from '../src/game/solver';

const PROTOTYPE_MIN_MOVES = [3, 6, 9, 11, 13, 15, 17, 19];
const EXTENDED_MIN_MOVES = [14, 14, 16, 17, 17, 19, 19, 19, 19, 20];

/** Solve each level once for reuse across validation and playthrough tests. */
const SOLUTIONS = new Map(LEVELS.map((level) => [level.id, solve(createGameState(level), 250_000)]));

describe('curated level pack', () => {
  it('provides a fixed set of unique levels with working lookups', () => {
    expect(PROTOTYPE_LEVELS).toHaveLength(8);
    expect(EXTENDED_LEVELS).toHaveLength(10);
    expect(LEVELS).toHaveLength(18);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(LEVELS.length);
    expect(getLevelByIndex(0)).toBe(LEVELS[0]);
    expect(getLevelByIndex(17)).toBe(EXTENDED_LEVELS[9]);
    expect(getLevelById(LEVELS[0].id)).toBe(LEVELS[0]);
    expect(getLevelById('proto-18')).toBe(EXTENDED_LEVELS[9]);
  });

  it('has valid initial layouts (capacity, balanced types, no pre-completed poles)', () => {
    for (const level of LEVELS) {
      expect(level.capacity).toBeGreaterThan(0);
      const counts = new Map<number, number>();

      for (const pole of level.poles) {
        expect(pole.length).toBeLessThanOrEqual(level.capacity);
        expect(isPoleComplete(pole, level.capacity), `${level.id} starts with a complete pole`).toBe(false);
        for (const donut of pole) {
          counts.set(donut, (counts.get(donut) ?? 0) + 1);
        }
      }

      expect(counts.size).toBeGreaterThan(0);
      for (const [type, count] of counts) {
        expect(count, `${level.id} type ${type} should appear exactly ${level.capacity} times`).toBe(level.capacity);
      }
      if (level.hiddenStacks) {
        for (const index of level.hiddenStacks) {
          expect(index, `${level.id} hiddenStacks index out of range`).toBeLessThan(level.poles.length);
          expect(level.poles[index].length, `${level.id} hidden stack ${index} is empty`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('prototype levels are solvable with zero immediate dead-end moves and increasing difficulty', () => {
    expect(PROTOTYPE_LEVELS.length).toBe(PROTOTYPE_MIN_MOVES.length);

    PROTOTYPE_LEVELS.forEach((level, index) => {
      const state = createGameState(level);
      expect(countImmediateTraps(state), `${level.id} has an immediate dead-end move`).toBe(0);

      const result = SOLUTIONS.get(level.id)!;
      expect(result.solvable, `${level.id} is unsolvable`).toBe(true);
      expect(result.exhausted).toBe(true);
      expect(result.moves.length, `${level.id} minimum-solution depth`).toBe(PROTOTYPE_MIN_MOVES[index]);
    });
  }, 30_000);

  it('extended levels continue the difficulty ramp with fair, solvable layouts', () => {
    expect(EXTENDED_LEVELS.length).toBe(EXTENDED_MIN_MOVES.length);

    EXTENDED_LEVELS.forEach((level, index) => {
      const state = createGameState(level);
      expect(countImmediateTraps(state), `${level.id} has an immediate dead-end move`).toBe(0);

      const result = SOLUTIONS.get(level.id)!;
      expect(result.solvable, `${level.id} is unsolvable`).toBe(true);
      expect(result.exhausted, `${level.id} solver hit the state cap`).toBe(true);
      expect(result.moves.length, `${level.id} minimum-solution depth`).toBe(EXTENDED_MIN_MOVES[index]);

      const audit = countReachableTrapMoves(state, 250_000);
      expect(audit.exhausted, `${level.id} trap audit hit the state cap`).toBe(true);
      if (index < EXTENDED_LEVELS.length - 1) {
        expect(audit.trapMoves, `${level.id} has reachable dead ends`).toBe(0);
      }
    });
  }, 60_000);

  it('play through every level cleanly with the engine from start to win', () => {
    for (const level of LEVELS) {
      const solution = SOLUTIONS.get(level.id)!;
      let state = createGameState(level);
      let clears = 0;

      solution.moves.forEach((move, step) => {
        const result = playMove(state, move.from, move.to);
        expect(result.pour, `${level.id} move ${step + 1}`).toEqual(move);
        expect(result.status, `${level.id} move ${step + 1} ended early`).toBe(
          step === solution.moves.length - 1 ? 'won' : 'playing',
        );
        expect(state.poles).toHaveLength(level.poles.length); // static pole layout
        clears += result.clearedPoles.length;
        state = result.state;
      });

      expect(clears, `${level.id} should clear every donut type`).toBe(new Set(level.poles.flat()).size);
      expect(isWin(state), `${level.id} should finish won`).toBe(true);
    }
  });

  it('labels prototype difficulty bands with 3 easy, 3 medium, 2 challenge', () => {
    const bands = PROTOTYPE_LEVELS.map((level) => level.difficulty);
    expect(bands.slice(0, 3)).toEqual(['easy', 'easy', 'easy']);
    expect(bands.slice(3, 6)).toEqual(['medium', 'medium', 'medium']);
    expect(bands.slice(6)).toEqual(['challenge', 'challenge']);
    expect(EXTENDED_LEVELS.slice(0, 3).map((level) => level.difficulty)).toEqual([
      'medium',
      'medium',
      'medium',
    ]);
    expect(EXTENDED_LEVELS.slice(3).every((level) => level.difficulty === 'challenge')).toBe(true);
  });

  it('keeps level 1 minimal (2 filled poles + 1 spare) and entirely trap-free', () => {
    const first = PROTOTYPE_LEVELS[0];
    expect(first.poles).toHaveLength(3);
    expect(first.poles.filter((pole) => pole.length > 0)).toHaveLength(2);

    for (const level of LEVELS.filter((item) => item.difficulty === 'easy')) {
      const audit = countReachableTrapMoves(createGameState(level));
      expect(audit.exhausted).toBe(true);
      expect(audit.trapMoves, `${level.id} has a reachable dead end`).toBe(0);
    }
  });

  it('includes hidden stacks across both sets with donuts hidden at level start', () => {
    const hiddenLevels = LEVELS.filter((level) => (level.hiddenStacks?.length ?? 0) > 0);
    expect(hiddenLevels.length).toBeGreaterThanOrEqual(8);

    for (const level of hiddenLevels) {
      const start = createGameState(level);
      const hiddenCount = start.hidden?.flat().filter(Boolean).length ?? 0;
      expect(hiddenCount, `${level.id} should start with hidden donuts`).toBeGreaterThan(0);
    }
  });

  it('includes a level that requires a partial pour', () => {
    const demanding = PROTOTYPE_LEVELS.filter((level) => {
      const state = createGameState(level);
      const solution = solve(state, 250_000);
      let current = state;
      const usesPartial = solution.moves.some((move) => {
        const pole = current.poles[move.from];
        const run = getTopRun(pole);
        const partial = run !== null && move.count < run.count;
        current = playMove(current, move.from, move.to).state;
        return partial;
      });
      return usesPartial && !solve(state, 250_000, false).solvable;
    });

    expect(demanding.map((level) => level.id)).toContain('proto-03');
  });
});
