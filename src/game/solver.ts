import { applyPour, canPour, clearCompletedPoles, getPourCount, getTopRun, hasAnyLegalMove, isPoleDisabled, isWin } from './rules';
import type { BoardState, Pour } from './types';

export interface SolveResult {
  readonly solvable: boolean;
  readonly moves: readonly Pour[];
  readonly statesExplored: number;
  /** True when BFS finished exploring the whole reachable space; false when maxStates was hit. */
  readonly exhausted: boolean;
}

/** Canonical key for a board: poles are interchangeable, so sort their contents + flags. */
export function stateKey(state: BoardState): string {
  return state.poles
    .map((pole, index) => {
      const content = pole.join(',');
      const disabled = isPoleDisabled(state, index) ? ':x' : '';
      const hidden = state.hidden
        ? `:${state.hidden[index].map((f) => (f ? '?' : '.')).join('')}`
        : '';
      return `${content}${disabled}${hidden}`;
    })
    .sort()
    .join('|');
}

/**
 * Breadth-first shortest-path solver (offline curation / level validation).
 * Pass `allowPartialPours = false` to check whether a level can be solved
 * using only whole top-run moves.
 */
export function solve(state: BoardState, maxStates = 200_000, allowPartialPours = true): SolveResult {
  interface Node {
    state: BoardState;
    parent: number;
    move: Pour | null;
  }

  const nodes: Node[] = [{ state, parent: -1, move: null }];
  const visited = new Set<string>([stateKey(state)]);

  for (let head = 0; head < nodes.length; head++) {
    if (nodes.length > maxStates) {
      return { solvable: false, moves: [], statesExplored: nodes.length, exhausted: false };
    }

    const node = nodes[head];
    if (isWin(node.state)) {
      const moves: Pour[] = [];
      let index = head;
      while (nodes[index].move) {
        const move = nodes[index].move!;
        moves.push(move);
        index = nodes[index].parent;
      }
      moves.reverse();
      return { solvable: true, moves, statesExplored: nodes.length, exhausted: true };
    }

    const count = node.state.poles.length;
    for (let from = 0; from < count; from++) {
      for (let to = 0; to < count; to++) {
        if (!canPour(node.state, from, to)) continue;
        const topRun = getTopRun(node.state.poles[from]);
        if (!allowPartialPours && topRun && getPourCount(node.state, from, to) !== topRun.count) continue;

        const poured = applyPour(node.state, from, to);
        const next = clearCompletedPoles(poured.state).state;
        const key = stateKey(next);
        if (visited.has(key)) continue;

        visited.add(key);
        nodes.push({ state: next, parent: head, move: poured.pour });
      }
    }
  }

  return { solvable: false, moves: [], statesExplored: nodes.length, exhausted: true };
}

/** Count legal moves that immediately lead to a stuck (no legal moves) state. */
export function countImmediateTraps(state: BoardState): number {
  let traps = 0;
  const count = state.poles.length;

  for (let from = 0; from < count; from++) {
    for (let to = 0; to < count; to++) {
      if (getPourCount(state, from, to) === 0) continue;

      const poured = applyPour(state, from, to);
      const next = clearCompletedPoles(poured.state).state;
      if (!isWin(next) && !hasAnyLegalMove(next)) traps++;
    }
  }
  return traps;
}

/**
 * Explore all reachable states and count moves that would immediately strand
 * the player (status 'stuck'). Useful for auditing fairness in a no-undo game.
 */
export function countReachableTrapMoves(state: BoardState, maxStates = 20_000): {
  readonly states: number;
  readonly trapMoves: number;
  readonly totalMoves: number;
  readonly exhausted: boolean;
} {
  const visited = new Set<string>([stateKey(state)]);
  const queue = [state];
  let trapMoves = 0;
  let totalMoves = 0;

  for (let head = 0; head < queue.length; head++) {
    if (queue.length > maxStates) {
      return { states: queue.length, trapMoves, totalMoves, exhausted: false };
    }

    const current = queue[head];
    const count = current.poles.length;
    for (let from = 0; from < count; from++) {
      for (let to = 0; to < count; to++) {
        if (getPourCount(current, from, to) === 0) continue;
        totalMoves++;

        const poured = applyPour(current, from, to);
        const next = clearCompletedPoles(poured.state).state;
        if (!isWin(next) && !hasAnyLegalMove(next)) trapMoves++;

        const key = stateKey(next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push(next);
        }
      }
    }
  }

  return { states: queue.length, trapMoves, totalMoves, exhausted: true };
}
