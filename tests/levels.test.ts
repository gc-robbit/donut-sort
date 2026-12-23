import { describe, expect, it } from 'vitest';
import { createGameState } from '../src/game/engine';
import { PROTOTYPE_LEVELS, getLevelById, getLevelByIndex } from '../src/game/levels';
import { isPoleComplete } from '../src/game/rules';
import { countImmediateTraps, solve } from '../src/game/solver';

const EXPECTED_MIN_MOVES = [3, 6, 9, 11, 13, 15, 17, 19];

describe('prototype levels', () => {
  it('provides 5–10 fixed levels with unique ids', () => {
    expect(PROTOTYPE_LEVELS.length).toBeGreaterThanOrEqual(5);
    expect(PROTOTYPE_LEVELS.length).toBeLessThanOrEqual(10);
    expect(new Set(PROTOTYPE_LEVELS.map((level) => level.id)).size).toBe(PROTOTYPE_LEVELS.length);
    expect(getLevelByIndex(0)).toBe(PROTOTYPE_LEVELS[0]);
    expect(getLevelById(PROTOTYPE_LEVELS[0].id)).toBe(PROTOTYPE_LEVELS[0]);
  });

  it('has valid initial layouts (capacity, balanced types, no pre-completed poles)', () => {
    for (const level of PROTOTYPE_LEVELS) {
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
    }
  });

  it('are all solvable with zero immediate dead-end moves and increasing difficulty', () => {
    expect(PROTOTYPE_LEVELS.length).toBe(EXPECTED_MIN_MOVES.length);

    PROTOTYPE_LEVELS.forEach((level, index) => {
      const state = createGameState(level);
      expect(countImmediateTraps(state), `${level.id} has an immediate dead-end move`).toBe(0);

      const result = solve(state, 200_000);
      expect(result.solvable, `${level.id} is unsolvable`).toBe(true);
      expect(result.exhausted).toBe(true);
      expect(result.moves.length, `${level.id} minimum-solution depth`).toBe(EXPECTED_MIN_MOVES[index]);
    });
  });
});
