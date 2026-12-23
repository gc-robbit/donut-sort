import { describe, expect, it } from 'vitest';
import { createGameState, playMove } from '../src/game/engine';
import { PROTOTYPE_LEVELS, getLevelById, getLevelByIndex } from '../src/game/levels';
import { getTopRun, isPoleComplete, isWin } from '../src/game/rules';
import { countImmediateTraps, countReachableTrapMoves, solve } from '../src/game/solver';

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

  it('play through cleanly with the engine from start to win', () => {
    for (const level of PROTOTYPE_LEVELS) {
      const solution = solve(createGameState(level), 200_000);
      let state = createGameState(level);
      let clears = 0;

      solution.moves.forEach((move, step) => {
        const result = playMove(state, move.from, move.to);
        expect(result.pour, `${level.id} move ${step + 1}`).toEqual(move);
        expect(result.status, `${level.id} move ${step + 1} ended early`).toBe(
          step === solution.moves.length - 1 ? 'won' : 'playing',
        );
        clears += result.clearedPoles.length;
        state = result.state;
      });

      expect(clears, `${level.id} should clear every donut type`).toBe(new Set(level.poles.flat()).size);
      expect(isWin(state), `${level.id} should finish won`).toBe(true);
    }
  });

  it('labels internal difficulty bands with 3 easy, 3 medium, 2 challenge', () => {
    const bands = PROTOTYPE_LEVELS.map((level) => level.difficulty);
    expect(bands.slice(0, 3)).toEqual(['easy', 'easy', 'easy']);
    expect(bands.slice(3, 6)).toEqual(['medium', 'medium', 'medium']);
    expect(bands.slice(6)).toEqual(['challenge', 'challenge']);
  });

  it('keeps level 1 minimal (2 filled poles + 1 spare) and entirely trap-free', () => {
    const first = PROTOTYPE_LEVELS[0];
    expect(first.poles).toHaveLength(3);
    expect(first.poles.filter((pole) => pole.length > 0)).toHaveLength(2);

    for (const level of PROTOTYPE_LEVELS.filter((item) => item.difficulty === 'easy')) {
      const audit = countReachableTrapMoves(createGameState(level));
      expect(audit.exhausted).toBe(true);
      expect(audit.trapMoves, `${level.id} has a reachable dead end`).toBe(0);
    }
  });

  it('includes a level that requires a partial pour', () => {
    const demanding = PROTOTYPE_LEVELS.filter((level) => {
      const state = createGameState(level);
      const solution = solve(state, 200_000);
      let current = state;
      const usesPartial = solution.moves.some((move) => {
        const pole = current.poles[move.from];
        const run = getTopRun(pole);
        const partial = run !== null && move.count < run.count;
        current = playMove(current, move.from, move.to).state;
        return partial;
      });
      return usesPartial && !solve(state, 200_000, false).solvable;
    });

    expect(demanding.map((level) => level.id)).toContain('proto-03');
  });
});
