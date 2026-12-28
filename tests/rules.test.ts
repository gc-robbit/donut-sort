import { describe, expect, it } from 'vitest';
import {
  applyPour,
  canPour,
  clearCompletedPoles,
  getPourCount,
  getTopRun,
  hasAnyLegalMove,
  isPoleComplete,
  isPoleDisabled,
  isWin,
  retireEmptyPoles,
} from '../src/game/rules';
import type { BoardState } from '../src/game/types';

function board(poles: number[][], capacity = 4): BoardState {
  return { capacity, poles };
}

describe('getTopRun', () => {
  it('returns null for an empty pole', () => {
    expect(getTopRun([])).toBeNull();
  });

  it('returns only the contiguous same-type run at the top', () => {
    expect(getTopRun([0, 1, 1, 1])).toEqual({ type: 1, count: 3 });
    expect(getTopRun([2, 2, 0, 2])).toEqual({ type: 2, count: 1 });
    expect(getTopRun([3])).toEqual({ type: 3, count: 1 });
  });
});

describe('canPour / getPourCount', () => {
  it('disallows pouring from an empty pole', () => {
    const state = board([[], [0]]);
    expect(canPour(state, 0, 1)).toBe(false);
    expect(getPourCount(state, 0, 1)).toBe(0);
  });

  it('disallows pouring onto a different top type', () => {
    const state = board([[0], [1]]);
    expect(canPour(state, 0, 1)).toBe(false);
    expect(getPourCount(state, 0, 1)).toBe(0);
  });

  it('disallows pouring onto a full pole', () => {
    const state = board([[0], [0, 0, 0, 0]]);
    expect(canPour(state, 0, 1)).toBe(false);
  });

  it('disallows pouring onto the same pole', () => {
    const state = board([[0, 0], []]);
    expect(canPour(state, 0, 0)).toBe(false);
  });

  it('allows pouring the top run onto an empty pole', () => {
    const state = board([[1, 0, 0], []]);
    expect(canPour(state, 0, 1)).toBe(true);
    expect(getPourCount(state, 0, 1)).toBe(2);
  });

  it('pours what fits when destination has limited space', () => {
    const state = board([[1, 0, 0, 0], [0, 0, 0]]);
    expect(getPourCount(state, 0, 1)).toBe(1);
  });

  it('pours the whole run when it fits', () => {
    const state = board([[1, 0, 0], [0]]);
    expect(getPourCount(state, 0, 1)).toBe(2);
  });

  it('disallows pouring from or to a retired (disabled) pole', () => {
    const state: BoardState = {
      capacity: 4,
      poles: [[0, 0], [], [0]],
      disabledPoles: [false, true, false],
    };
    expect(isPoleDisabled(state, 1)).toBe(true);
    expect(isPoleDisabled(state, 0)).toBe(false);
    expect(canPour(state, 0, 1)).toBe(false);
    expect(canPour(state, 1, 2)).toBe(false);
    expect(getPourCount(state, 0, 1)).toBe(0);
    expect(getPourCount(state, 1, 2)).toBe(0);
    expect(canPour(state, 0, 2)).toBe(true);
  });
});

describe('applyPour', () => {
  it('moves the top contiguous run without mutating input state', () => {
    const state = board([[1, 0, 0], [0]]);
    const result = applyPour(state, 0, 1);

    expect(result.pour).toEqual({ from: 0, to: 1, count: 2 });
    expect(result.state.poles).toEqual([[1], [0, 0, 0]]);
    expect(state.poles).toEqual([[1, 0, 0], [0]]);
  });

  it('moves only as many donuts as fit (partial pour)', () => {
    const state = board([[1, 0, 0, 0], [0, 0, 0]]);
    const result = applyPour(state, 0, 1);

    expect(result.pour).toEqual({ from: 0, to: 1, count: 1 });
    expect(result.state.poles).toEqual([[1, 0, 0], [0, 0, 0, 0]]);
  });

  it('throws on an illegal pour', () => {
    const state = board([[0], [1]]);
    expect(() => applyPour(state, 0, 1)).toThrow(/Illegal pour/);
  });
});

describe('isPoleComplete / clearCompletedPoles', () => {
  it('detects a complete pole only when full and uniform', () => {
    expect(isPoleComplete([0, 0, 0, 0], 4)).toBe(true);
    expect(isPoleComplete([0, 0, 0], 4)).toBe(false);
    expect(isPoleComplete([0, 1, 0, 0], 4)).toBe(false);
    expect(isPoleComplete([], 4)).toBe(false);
    expect(isPoleComplete([], 0)).toBe(false);
  });

  it('retires completed poles in place and reports their indexes', () => {
    const state = board([[0, 0, 0, 0], [1, 2], []]);
    const result = clearCompletedPoles(state);

    expect(result.clearedPoles).toEqual([0]);
    expect(result.state.poles).toEqual([[], [1, 2], []]);
    expect(result.state.disabledPoles).toEqual([true, false, false]);
    expect(state.poles).toHaveLength(3);
  });

  it('can retire multiple completed poles while keeping board size static', () => {
    const state = board([[0, 0], [1, 1]], 2);
    const result = clearCompletedPoles(state);

    expect(result.clearedPoles).toEqual([0, 1]);
    expect(result.state.poles).toEqual([[], []]);
    expect(result.state.disabledPoles).toEqual([true, true]);
    expect(hasAnyLegalMove(result.state)).toBe(false);
    expect(isWin(result.state)).toBe(true);
  });

  it('never re-enables already retired poles when clearing another pole', () => {
    const state: BoardState = {
      capacity: 2,
      poles: [[], [1, 1], [1]],
      disabledPoles: [true, false, false],
    };
    const result = clearCompletedPoles(state);
    expect(result.clearedPoles).toEqual([1]);
    expect(result.state.disabledPoles).toEqual([true, true, false]);
  });
});

describe('retireEmptyPoles', () => {
  it('retires only active empty poles and keeps already-retired spacers and non-empty poles', () => {
    const state: BoardState = {
      capacity: 2,
      poles: [[], [0, 1], [], []],
      disabledPoles: [true, false, false, false],
    };
    const result = retireEmptyPoles(state);

    expect(result.retiredPoles).toEqual([2, 3]);
    expect(result.state.poles).toEqual([[], [0, 1], [], []]);
    expect(result.state.disabledPoles).toEqual([true, false, true, true]);
    expect(result.state.poles).toHaveLength(4);
  });

  it('creates a full disabledPoles array and is a no-op when nothing active is empty', () => {
    const partial: BoardState = { capacity: 2, poles: [[], [1]] };
    const result = retireEmptyPoles(partial);
    expect(result.retiredPoles).toEqual([0]);
    expect(result.state.disabledPoles).toEqual([true, false]);

    const again = retireEmptyPoles(result.state);
    expect(again.state).toBe(result.state);
    expect(again.retiredPoles).toEqual([]);
  });
});

describe('isWin / hasAnyLegalMove', () => {
  it('wins only when every pole is empty', () => {
    expect(isWin(board([[], []], 4))).toBe(true);
    expect(isWin(board([[0], []], 4))).toBe(false);
    expect(isWin(board([[], [1, 1, 1, 1]], 4))).toBe(false);
  });

  it('detects when no legal moves remain', () => {
    expect(hasAnyLegalMove(board([[0, 1], [1, 0]], 2))).toBe(false);
    expect(hasAnyLegalMove(board([[0, 1], [1, 0], []], 2))).toBe(true);
    expect(hasAnyLegalMove(board([[], []], 2))).toBe(false);
  });
});
