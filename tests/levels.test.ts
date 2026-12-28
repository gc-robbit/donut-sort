import { describe, expect, it } from 'vitest';
import { createGameState, playMove } from '../src/game/engine';
import {
  CHALLENGE_LEVELS,
  EASY_LEVELS,
  EXTENDED_LEVELS,
  LEVELS,
  MEDIUM_LEVELS,
  PROTOTYPE_LEVELS,
  getLevelById,
  getLevelByIndex,
} from '../src/game/levels';
import { getTopRun, isPoleComplete, isWin } from '../src/game/rules';
import { countImmediateTraps, countReachableTrapMoves, solve } from '../src/game/solver';

/** Solve each level once for reuse across validation and playthrough tests. */
const SOLUTIONS = new Map(LEVELS.map((level) => [level.id, solve(createGameState(level), 250_000)]));

describe('curated level pack', () => {
  it('provides a fixed set of 50 unique levels in band order with working lookups', () => {
    expect(PROTOTYPE_LEVELS).toHaveLength(8);
    expect(EXTENDED_LEVELS).toHaveLength(10);
    expect(EASY_LEVELS).toHaveLength(20);
    expect(MEDIUM_LEVELS).toHaveLength(20);
    expect(CHALLENGE_LEVELS).toHaveLength(10);
    expect(LEVELS).toHaveLength(50);
    expect([...EASY_LEVELS, ...MEDIUM_LEVELS, ...CHALLENGE_LEVELS]).toEqual([...LEVELS]);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(LEVELS.length);
    expect(getLevelByIndex(0)).toBe(LEVELS[0]);
    expect(getLevelByIndex(49)).toBe(LEVELS[49]);
    expect(getLevelById(LEVELS[0].id)).toBe(LEVELS[0]);
    expect(getLevelById(LEVELS[49].id)).toBe(LEVELS[49]);
    expect(getLevelById('proto-50')?.difficulty).toBe('challenge');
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

  it('is solvable with zero immediate traps and a non-decreasing depth ramp within each band', () => {
    for (const level of LEVELS) {
      expect(countImmediateTraps(createGameState(level)), `${level.id} has an immediate dead-end move`).toBe(0);
      const result = SOLUTIONS.get(level.id)!;
      expect(result.solvable, `${level.id} is unsolvable`).toBe(true);
      expect(result.exhausted, `${level.id} solver hit the state cap`).toBe(true);
    }

    for (const band of [EASY_LEVELS, MEDIUM_LEVELS, CHALLENGE_LEVELS]) {
      for (let index = 1; index < band.length; index++) {
        expect(
          SOLUTIONS.get(band[index].id)!.moves.length,
          `${band[index].id} is easier than ${band[index - 1].id}`,
        ).toBeGreaterThanOrEqual(SOLUTIONS.get(band[index - 1].id)!.moves.length);
      }
    }
    expect(SOLUTIONS.get(LEVELS[0].id)!.moves.length).toBe(3);
    expect(SOLUTIONS.get(LEVELS[LEVELS.length - 1].id)!.moves.length).toBeGreaterThanOrEqual(20);
  }, 90_000);

  it('keeps reachable dead ends at zero for easy and bounded for harder bands', () => {
    const maxTraps = { easy: 0, medium: 5, challenge: 30 };
    for (const level of LEVELS) {
      const audit = countReachableTrapMoves(createGameState(level), 250_000);
      expect(audit.exhausted, `${level.id} trap audit hit the state cap`).toBe(true);
      expect(audit.trapMoves, `${level.id} has too many reachable dead ends`).toBeLessThanOrEqual(
        maxTraps[level.difficulty],
      );
    }
  }, 120_000);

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

  it('labels the 50-level pack with 20 easy, 20 medium, 10 challenge in order', () => {
    expect(EASY_LEVELS.every((level) => level.difficulty === 'easy')).toBe(true);
    expect(MEDIUM_LEVELS.every((level) => level.difficulty === 'medium')).toBe(true);
    expect(CHALLENGE_LEVELS.every((level) => level.difficulty === 'challenge')).toBe(true);
    expect(PROTOTYPE_LEVELS.map((level) => level.difficulty)).toEqual([
      'easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'challenge', 'challenge',
    ]);
    expect(EXTENDED_LEVELS.slice(0, 3).map((level) => level.difficulty)).toEqual([
      'medium', 'medium', 'medium',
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
    expect(hiddenLevels.length).toBeGreaterThanOrEqual(20);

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
