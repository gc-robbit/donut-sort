import { describe, expect, it } from 'vitest';
import { createGameState, isStuck, playMove, resolveStatus } from '../src/game/engine';
import { hasAnyLegalMove } from '../src/game/rules';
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
    expect(result.state.poles).toEqual([[1], [1, 1], []]);
    expect(result.status).toBe('playing');
  });

  it('resolves a win when the last donuts are cleared', () => {
    const state = createGameState(level([[0], [0], []], 2));
    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.poles).toEqual([[], []]);
    expect(result.status).toBe('won');
  });

  it('can become stuck because a completed pole disappears from the board', () => {
    const state = createGameState(level([[1, 0, 0], [0, 0], [1, 1]], 3));
    expect(hasAnyLegalMove(state)).toBe(true);

    const result = playMove(state, 0, 1);

    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.poles).toEqual([[1, 0], [1, 1]]);
    expect(result.status).toBe('stuck');

    // If the completed pole had remained as an empty parking pole, a move would exist.
    expect(hasAnyLegalMove({ capacity: 3, poles: [[1, 0], [1, 1], []] })).toBe(true);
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
