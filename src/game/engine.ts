import { applyPour, clearCompletedPoles, getPourCount, hasAnyLegalMove, isWin } from './rules';
import type { BoardState, GameStatus, LevelDef, MoveResult } from './types';

/** Create a fresh game state from a level definition. */
export function createGameState(level: LevelDef): BoardState {
  return {
    capacity: level.capacity,
    poles: level.poles.map((pole) => [...pole]),
  };
}

/** Play one legal move, then auto-clear completed poles and resolve status. */
export function playMove(state: BoardState, from: number, to: number): MoveResult {
  if (getPourCount(state, from, to) === 0) {
    throw new Error(`Illegal pour from pole ${from} to pole ${to}`);
  }

  const poured = applyPour(state, from, to);
  const cleared = clearCompletedPoles(poured.state);
  const status = resolveStatus(cleared.state);

  return {
    state: cleared.state,
    pour: poured.pour,
    clearedPoles: cleared.clearedPoles,
    status,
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
