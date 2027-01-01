import type { BoardState, Pole, Pour, TopRun } from './types';

/** Return the contiguous same-type run at the top of a pole. */
export function getTopRun(pole: Pole): TopRun | null {
  if (pole.length === 0) return null;

  const type = pole[pole.length - 1];
  let count = 1;
  for (let i = pole.length - 2; i >= 0 && pole[i] === type; i--) {
    count++;
  }
  return { type, count };
}

/** Number of donuts that can be poured from `from` to `to` under pour-what-fits. */
export function getPourCount(state: BoardState, from: number, to: number): number {
  return canPour(state, from, to) ? computePourCount(state, from, to) : 0;
}

/** Whether a legal pour exists from `from` to `to`. */
export function canPour(state: BoardState, from: number, to: number): boolean {
  return computePourCount(state, from, to) > 0;
}

/** Whether a pole slot has been retired by the monster (invisible, unusable spacer). */
export function isPoleDisabled(state: BoardState, index: number): boolean {
  return state.disabledPoles?.[index] === true;
}

function computePourCount(state: BoardState, from: number, to: number): number {
  if (from === to) return 0;
  if (isPoleDisabled(state, from) || isPoleDisabled(state, to)) return 0;

  const source = state.poles[from];
  const destination = state.poles[to];
  if (!source || !destination) return 0;

  const run = getTopRun(source);
  if (!run) return 0;
  if (destination.length >= state.capacity) return 0;
  if (destination.length > 0 && destination[destination.length - 1] !== run.type) return 0;

  return Math.min(run.count, state.capacity - destination.length);
}

/** Apply a legal pour, returning a new immutable board state and the pour details. */
export function applyPour(state: BoardState, from: number, to: number): {
  state: BoardState;
  pour: Pour;
} {
  const count = getPourCount(state, from, to);
  if (count === 0) {
    throw new Error(`Illegal pour from pole ${from} to pole ${to}`);
  }

  const source = state.poles[from];
  const moving = source.slice(source.length - count);

  const nextPoles = state.poles.map((pole, index) => {
    if (index === from) return pole.slice(0, pole.length - count);
    if (index === to) return [...pole, ...moving];
    return pole;
  });

  let nextHidden: (readonly boolean[])[] | undefined;
  if (state.hidden) {
    const sourceHidden = state.hidden[from].slice(state.hidden[from].length - count);
    nextHidden = state.hidden.map((flags, index) => {
      if (index === from) return flags.slice(0, flags.length - count);
      if (index === to) return [...flags, ...sourceHidden];
      return flags;
    });
    if (!nextHidden.some((flags) => flags.some(Boolean))) nextHidden = undefined;
  }

  return {
    state: { ...state, poles: nextPoles, hidden: nextHidden, disabledPoles: state.disabledPoles },
    pour: { from, to, count },
  };
}

/** A pole is complete when it is full and every donut is the same type. */
export function isPoleComplete(pole: Pole, capacity: number): boolean {
  if (pole.length !== capacity || capacity <= 0) return false;
  const first = pole[0];
  return pole.every((donut) => donut === first);
}

/** Retire all completed poles in place (leave hidden, unusable spacers); returns state and their indexes. */
export function clearCompletedPoles(state: BoardState): {
  state: BoardState;
  clearedPoles: readonly number[];
} {
  const clearedPoles: number[] = [];

  state.poles.forEach((pole, index) => {
    if (isPoleDisabled(state, index)) return;
    if (isPoleComplete(pole, state.capacity)) {
      clearedPoles.push(index);
    }
  });

  if (clearedPoles.length === 0) {
    return { state, clearedPoles };
  }

  const nextPoles = state.poles.map((pole, index) =>
    clearedPoles.includes(index) ? [] : pole,
  );

  const nextDisabled = state.poles.map((_, index) =>
    state.disabledPoles?.[index] === true || clearedPoles.includes(index),
  );

  let nextHidden = state.hidden;
  if (state.hidden) {
    nextHidden = state.hidden.map((flags, index) =>
      clearedPoles.includes(index) ? flags.map(() => false) : flags,
    );
    if (!nextHidden.some((flags) => flags.some(Boolean))) nextHidden = undefined;
  }

  return {
    state: { ...state, poles: nextPoles, hidden: nextHidden, disabledPoles: nextDisabled },
    clearedPoles,
  };
}

/**
 * Retire all remaining active empty poles (the monster eats leftover poles on win).
 * Returns the updated state and the indexes of poles retired by this call.
 */
export function retireEmptyPoles(state: BoardState): {
  state: BoardState;
  retiredPoles: readonly number[];
} {
  const retiredPoles: number[] = [];

  state.poles.forEach((pole, index) => {
    if (!isPoleDisabled(state, index) && pole.length === 0) {
      retiredPoles.push(index);
    }
  });

  if (retiredPoles.length === 0) {
    return { state, retiredPoles };
  }

  const nextDisabled = state.poles.map((_, index) =>
    state.disabledPoles?.[index] === true || retiredPoles.includes(index),
  );

  let nextHidden = state.hidden;
  if (state.hidden) {
    nextHidden = state.hidden.map((flags, index) =>
      retiredPoles.includes(index) ? flags.map(() => false) : flags,
    );
    if (!nextHidden.some((flags) => flags.some(Boolean))) nextHidden = undefined;
  }

  return {
    state: { ...state, hidden: nextHidden, disabledPoles: nextDisabled },
    retiredPoles,
  };
}

/** Win when all donuts have been cleared (no remaining poles with donuts). */
export function isWin(state: BoardState): boolean {
  return state.poles.every((pole) => pole.length === 0);
}

/** Check whether any legal pour exists on the board. */
export function hasAnyLegalMove(state: BoardState): boolean {
  for (let from = 0; from < state.poles.length; from++) {
    for (let to = 0; to < state.poles.length; to++) {
      if (canPour(state, from, to)) return true;
    }
  }
  return false;
}

/** Whether a specific donut at `poleIndex:slotIndex` is hidden ('?'). */
export function isDonutHidden(state: BoardState, poleIndex: number, slotIndex: number): boolean {
  return state.hidden?.[poleIndex]?.[slotIndex] === true;
}

/**
 * Permanently reveal the top contiguous run of a pole when that run can
 * currently be poured somewhere. Only the pourable top donuts of that stack
 * become visible; donuts below and other stacks are unaffected.
 */
export function revealMoveableTopRuns(state: BoardState): BoardState {
  if (!state.hidden) return state;

  let changed = false;
  const nextHidden = state.hidden.map((flags) => [...flags]);

  for (let from = 0; from < state.poles.length; from++) {
    const pole = state.poles[from];
    const run = getTopRun(pole);
    if (!run) continue;

    const runStart = pole.length - run.count;
    let runHasHidden = false;
    for (let i = runStart; i < pole.length; i++) {
      if (nextHidden[from][i]) {
        runHasHidden = true;
        break;
      }
    }
    if (!runHasHidden) continue;

    let canMoveRun = false;
    for (let to = 0; to < state.poles.length; to++) {
      if (canPour(state, from, to)) {
        canMoveRun = true;
        break;
      }
    }
    if (!canMoveRun) continue;

    for (let i = runStart; i < pole.length; i++) {
      if (nextHidden[from][i]) {
        nextHidden[from][i] = false;
        changed = true;
      }
    }
  }

  if (!changed) return state;

  const anyHidden = nextHidden.some((flags) => flags.some(Boolean));
  return { ...state, hidden: anyHidden ? nextHidden : undefined };
}

/** Permanent reveal of a single newly exposed top donut after donuts are poured off its pole. */
export function revealExposedTopDonut(state: BoardState, poleIndex: number): BoardState {
  if (!state.hidden) return state;
  const pole = state.poles[poleIndex];
  const flags = state.hidden[poleIndex];
  if (!pole?.length || !flags?.length) return state;

  const top = pole.length - 1;
  if (!flags[top]) return state;

  const nextFlags = [...flags];
  nextFlags[top] = false;
  const nextHidden = state.hidden.map((row, index) => index === poleIndex ? nextFlags : row);
  const anyHidden = nextHidden.some((row) => row.some(Boolean));
  return { ...state, hidden: anyHidden ? nextHidden : undefined };
}

/** Permanent reveal of the top contiguous same-type run of one pole. */
export function revealTopRun(state: BoardState, poleIndex: number): BoardState {
  if (!state.hidden) return state;
  const pole = state.poles[poleIndex];
  const flags = state.hidden[poleIndex];
  const run = getTopRun(pole);
  if (!pole || !flags || !run) return state;

  const runStart = pole.length - run.count;
  let changed = false;
  const nextFlags = [...flags];
  for (let i = runStart; i < pole.length; i++) {
    if (nextFlags[i]) {
      nextFlags[i] = false;
      changed = true;
    }
  }
  if (!changed) return state;

  const nextHidden = state.hidden.map((row, index) => index === poleIndex ? nextFlags : row);
  const anyHidden = nextHidden.some((row) => row.some(Boolean));
  return { ...state, hidden: anyHidden ? nextHidden : undefined };
}

/**
 * Reveal every hidden top run that is usable in a legal pour: either it can be
 * poured out, or a matching donut from another pole can legally pour onto it
 * (which reveals its type to the player). Donuts below the top run stay hidden.
 */
export function revealAvailableTopRuns(state: BoardState): BoardState {
  let next = revealMoveableTopRuns(state);
  if (!next.hidden) return next;

  let changed = false;
  const hidden = next.hidden.map((flags) => [...flags]);

  for (let to = 0; to < next.poles.length; to++) {
    const pole = next.poles[to];
    const run = getTopRun(pole);
    if (!run) continue;
    const runStart = pole.length - run.count;
    if (!hidden[to].slice(runStart).some(Boolean)) continue;
    const canReceive = next.poles.some((_, from) => from !== to && canPour(next, from, to));
    if (!canReceive) continue;
    for (let i = runStart; i < pole.length; i++) {
      if (hidden[to][i]) {
        hidden[to][i] = false;
        changed = true;
      }
    }
  }

  if (changed) {
    const anyHidden = hidden.some((flags) => flags.some(Boolean));
    next = { ...next, hidden: anyHidden ? hidden : undefined };
  }
  return next;
}
