import { describe, expect, it } from 'vitest';
import { createGameState, isStuck, playMove, resolveStatus } from '../src/game/engine';
import { hasAnyLegalMove, isPoleDisabled } from '../src/game/rules';
import type { LevelDef } from '../src/game/types';

function level(poles: number[][], capacity = 4, id = 'test'): LevelDef {
  return { id, capacity, poles };
}

describe('createGameState', () => {
  it('copies level data so the level definition is not mutated', () => {
    const def = level([[0, 1], []], 4);
    const state = createGameState(def);

    expect(state.poles).toEqual(def.poles);
    expect(state.poles).not.toBe(def.poles);
    expect(state.poles[0]).not.toBe(def.poles[0]);
  });
});

describe('playMove', () => {
  it('applies a pour, auto-clears the completed pole, and continues playing', () => {
    const state = createGameState(level([[1, 0, 0], [0], [1, 1], []], 3));
    const result = playMove(state, 0, 1);

    expect(result.pour).toEqual({ from: 0, to: 1, count: 2 });
    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.poles).toEqual([[1], [], [1, 1], []]);
    expect(result.status).toBe('playing');
  });

  it('resolves a win when the last donuts are cleared and the monster eats leftover empty poles', () => {
    const state = createGameState(level([[0], [0], []], 2));
    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.eatenEmptyPoles).toEqual([0, 2]);
    expect(result.state.poles).toEqual([[], [], []]);
    expect(result.state.disabledPoles).toEqual([true, true, true]);
    expect(result.status).toBe('won');
  });

  it('eats leftover empty poles on win without counting them as completed-pole clears', () => {
    const state = createGameState(level([[0], [0], [], []], 2));
    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.eatenEmptyPoles).toEqual([0, 2, 3]);
    expect(result.state.disabledPoles).toEqual([true, true, true, true]);
    expect(result.status).toBe('won');
  });

  it('only eats remaining empty poles on the final winning move, not mid-level', () => {
    const state = createGameState(level([[0, 1], [1, 0], []], 2));

    const first = playMove(state, 0, 2);
    expect(first.clearedPoles).toEqual([]);
    expect(first.eatenEmptyPoles).toEqual([]);

    const second = playMove(first.state, 1, 0);
    expect(second.clearedPoles).toEqual([0]);
    expect(second.eatenEmptyPoles).toEqual([]);
    expect(second.state.disabledPoles).toEqual([true, false, false]);
    expect(second.status).toBe('playing');

    const third = playMove(second.state, 1, 2);
    expect(third.clearedPoles).toEqual([2]);
    expect(third.eatenEmptyPoles).toEqual([1]);
    expect(third.state.poles).toEqual([[], [], []]);
    expect(third.state.disabledPoles).toEqual([true, true, true]);
    expect(third.status).toBe('won');
  });

  it('retires cleared poles in place (hidden spacer, no reuse) so board layout stays static', () => {
    const state = createGameState(level([[1, 0, 0], [0, 0], [1, 1], []], 3));
    expect(hasAnyLegalMove(state)).toBe(true);

    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.poles).toEqual([[1, 0], [], [1, 1], []]);
    expect(result.state.disabledPoles).toEqual([false, true, false, false]);
    expect(isPoleDisabled(result.state, 1)).toBe(true);
    // The cleared slot stays as a spacer but cannot be poured onto or from.
    expect(() => playMove(result.state, 0, 1)).toThrow(/Illegal pour/);
    expect(() => playMove(result.state, 1, 3)).toThrow(/Illegal pour/);
    expect(result.status).toBe('playing');
    expect(hasAnyLegalMove(result.state)).toBe(true);
  });

  it('can become stuck when retiring poles removes the last usable parking slot', () => {
    const state = createGameState(level([[1, 0, 0], [0, 0], [1, 1, 2]], 3));
    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.disabledPoles).toEqual([false, true, false]);
    expect(result.status).toBe('stuck');
    expect(hasAnyLegalMove(result.state)).toBe(false);
  });

  it('throws on an illegal move', () => {
    const state = createGameState(level([[0], [1]], 4));
    expect(() => playMove(state, 0, 1)).toThrow(/Illegal pour/);
  });
});

describe('resolveStatus / isStuck', () => {
  it('prefers won over stuck when the board is empty', () => {
    expect(resolveStatus({ capacity: 3, poles: [[], []] })).toBe('won');
  });

  it('reports stuck when legal moves exist nowhere and donuts remain', () => {
    const state = { capacity: 2, poles: [[0, 1], [1, 0]] };
    expect(resolveStatus(state)).toBe('stuck');
    expect(isStuck(state)).toBe(true);
  });
});
