import { applyPour, clearCompletedPoles, getPourCount, hasAnyLegalMove, isWin, retireEmptyPoles, revealAvailableTopRuns, revealExposedTopDonut, revealTopRun } from './rules';
import type { BoardState, GameStatus, LevelDef, MoveResult } from './types';

/** Create a fresh game state from a level definition. */
export function createGameState(level: LevelDef): BoardState {
  const hidden = level.hiddenStacks?.length
    ? level.poles.map((pole, index) =>
        level.hiddenStacks!.includes(index) ? pole.map(() => true) : pole.map(() => false),
      )
    : undefined;
  const hasHidden = hidden?.some((flags) => flags.some(Boolean));

  return revealAvailableTopRuns({
    capacity: level.capacity,
    poles: level.poles.map((pole) => [...pole]),
    hidden: hasHidden ? hidden : undefined,
  });
}

/** Play one legal move, auto-clear completed poles (and on win eat leftover empty poles), reveal unlocked runs, and resolve status. */
export function playMove(state: BoardState, from: number, to: number): MoveResult {
  if (getPourCount(state, from, to) === 0) {
    throw new Error(`Illegal pour from pole ${from} to pole ${to}`);
  }

  const poured = applyPour(state, from, to);
  const cleared = clearCompletedPoles(poured.state);
  // A successful pour proves the destination's top run type, even if that run
  // is not yet moveable out and contains hidden donuts beneath the landed ones.
  // Uncovering the source pole's top donut also reveals it, even when not moveable.
  let nextState = revealAvailableTopRuns(
    revealExposedTopDonut(revealTopRun(cleared.state, to), from),
  );
  let eatenEmptyPoles: readonly number[] = [];

  if (isWin(nextState)) {
    const eaten = retireEmptyPoles(nextState);
    nextState = eaten.state;
    eatenEmptyPoles = eaten.retiredPoles;
  }

  const status = resolveStatus(nextState);

  return {
    state: nextState,
    pour: poured.pour,
    clearedPoles: cleared.clearedPoles,
    eatenEmptyPoles,
    status,
  };
}

/**
 * Intermediate state for move animations: uses the final revealed hidden flags
 * (so newly moveable top runs are never shown as '?'), while keeping cleared or
 * leftover empty poles visible for their flights into the monster.
 */
export function buildAnimationState(pouredState: BoardState, result: MoveResult): BoardState {
  const cleared = new Set(result.clearedPoles);
  return {
    ...result.state,
    poles: result.state.poles.map((pole, index) =>
      cleared.has(index) ? pouredState.poles[index] : pole,
    ),
    disabledPoles: pouredState.disabledPoles,
  };
}

/** Determine the game status after a move. */
export function resolveStatus(state: BoardState): GameStatus {
  if (isWin(state)) return 'won';
  if (!hasAnyLegalMove(state)) return 'stuck';
  return 'playing';
}

/** Whether the level has reached a stuck (no legal moves) state. */
export function isStuck(state: BoardState): boolean {
  return resolveStatus(state) === 'stuck';
}
