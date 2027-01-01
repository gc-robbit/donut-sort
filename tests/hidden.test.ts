import { describe, expect, it } from 'vitest';
import { buildAnimationState, createGameState, playMove } from '../src/game/engine';
import { LEVELS, PROTOTYPE_LEVELS } from '../src/game/levels';
import { applyPour, canPour, getTopRun, isDonutHidden, revealMoveableTopRuns } from '../src/game/rules';
import { solve } from '../src/game/solver';
import type { BoardState, LevelDef } from '../src/game/types';
import { renderBoard } from '../src/ui/renderBoard';

function level(poles: number[][], hiddenStacks: number[], capacity = 4): LevelDef {
  return { id: 'hidden-test', capacity, poles, hiddenStacks };
}

describe('hidden stacks (per-stack hidden donuts)', () => {
  it('hides all donuts in a marked stack when its top run is not moveable', () => {
    // Stack 1 is hidden. Its top run is type 0 (count 1) but cannot pour anywhere:
    // stack 0 is full (cap 3) and stack 2 tops with a different type (1).
    const state = createGameState(level([[0, 0, 0], [1, 1, 0], [2, 2, 1]], [1], 3));

    expect(isDonutHidden(state, 1, 0)).toBe(true);
    expect(isDonutHidden(state, 1, 1)).toBe(true);
    expect(isDonutHidden(state, 1, 2)).toBe(true);
    // Other stacks unaffected.
    expect(isDonutHidden(state, 0, 0)).toBe(false);
    expect(isDonutHidden(state, 2, 0)).toBe(false);
    expect((renderBoard(state, null).match(/is-hidden/g) ?? []).length).toBe(3);
  });

  it('reveals a hidden top run as soon as it has a legal pour, leaving lower donuts hidden', () => {
    // Stack 0 hidden: [1, 1, 0], top run 0 can pour to empty stack 2.
    const state = createGameState(level([[1, 1, 0], [0, 0, 0], []], [0], 3));

    expect(isDonutHidden(state, 0, 2)).toBe(false);
    expect(isDonutHidden(state, 0, 1)).toBe(true);
    expect(isDonutHidden(state, 0, 0)).toBe(true);
  });

  it('reveals only the moveable top run, not donuts below it in the same stack', () => {
    // Hidden stack 0: bottom->top [2, 1, 1]. Top run is 1,1 (moveable to empty stack 2).
    const state = createGameState(level([[2, 1, 1], [0, 0, 0], []], [0]));

    expect(isDonutHidden(state, 0, 2)).toBe(false);
    expect(isDonutHidden(state, 0, 1)).toBe(false);
    expect(isDonutHidden(state, 0, 0)).toBe(true);
  });

  it('keeps hiddenness independent across stacks', () => {
    // Stack 0 hidden [2,1,1]: top run 1,1 moveable to empty stack 2.
    // Stack 1 hidden [1,1,0]: top run 0 also moveable to empty stack 2, but its lower 1,1 stay hidden.
    const state = createGameState(level([[2, 1, 1], [1, 1, 0], []], [0, 1], 3));

    expect(isDonutHidden(state, 0, 2)).toBe(false);
    expect(isDonutHidden(state, 0, 1)).toBe(false);
    expect(isDonutHidden(state, 0, 0)).toBe(true);

    expect(isDonutHidden(state, 1, 2)).toBe(false);
    expect(isDonutHidden(state, 1, 1)).toBe(true);
    expect(isDonutHidden(state, 1, 0)).toBe(true);
  });

  it('does not reveal donuts of the same color in other stacks', () => {
    // Hidden stack 1 tops with 0 (blocked); stack 0 visibly has 0s on top.
    const state = createGameState(level([[0, 0, 0], [1, 0, 0], [2, 2, 1]], [1], 3));

    expect(isDonutHidden(state, 1, 0)).toBe(true);
    expect(isDonutHidden(state, 1, 1)).toBe(true);
    expect(isDonutHidden(state, 1, 2)).toBe(true);
    expect(renderBoard(state, null)).toContain('class="donut color-0"');
    expect((renderBoard(state, null).match(/is-hidden/g) ?? []).length).toBe(3);
  });

  it('reveals newly exposed moveable top runs after a move/clear', () => {
    // Stack 0 hidden: [0,0,1] top 1 not moveable (others full/top mismatch).
    // Stack 1: [1,1,0] top 0 can pour onto stack 2 [0,0] to complete/clear it.
    const start = createGameState(level([[0, 0, 1], [1, 1, 0], [0, 0]], [0], 3));
    expect(isDonutHidden(start, 0, 2)).toBe(true);

    const result = playMove(start, 1, 2); // clears stack 2
    expect(result.clearedPoles).toEqual([2]);
    // Stack 0's top 1 can now pour onto stack 1's top 1, so it reveals.
    expect(isDonutHidden(result.state, 0, 2)).toBe(false);
    expect(isDonutHidden(result.state, 0, 0)).toBe(true);
  });

  it('preserves hidden flags when donuts are poured between stacks', () => {
    const start = createGameState(level([[2, 1, 1], [0, 0, 0], []], [0], 3));
    // Top run [1,1] was revealed; pouring carries the per-donut flags with it.
    const poured = applyPour(start, 0, 2).state;
    expect(poured.poles).toEqual([[2], [0, 0, 0], [1, 1]]);
    expect(poured.hidden?.[0]).toEqual([true]);
    expect(poured.hidden?.[2]).toEqual([false, false]);

    // Pouring off stack 0 uncovers its top hidden donut, so it reveals even
    // though it cannot be poured anywhere; stack 1 clears into a retired spacer.
    const moved = playMove(start, 0, 2).state;
    expect(moved.poles).toEqual([[2], [], [1, 1]]);
    expect(moved.disabledPoles).toEqual([false, true, false]);
    expect(isDonutHidden(moved, 0, 0)).toBe(false);
  });

  it('reveals a hidden top run in an explicit board state via revealMoveableTopRuns', () => {
    const state: BoardState = {
      capacity: 3,
      poles: [[0, 1], [1, 0], []],
      hidden: [[false, true], [false, false], []],
    };
    const next = revealMoveableTopRuns(state);
    expect(isDonutHidden(next, 0, 1)).toBe(false); // top 1 can pour to empty stack 2
  });

  it('renders newly revealed runs during the move animation, not as stale "?"', () => {
    // proto-36 move 2->3 exposes a moveable hidden top run that used to stay '?' mid-animation.
    const def = LEVELS.find((l) => l.id === 'proto-36')!;
    const start = createGameState(def);
    const poured = applyPour(start, 2, 3);
    const result = playMove(start, 2, 3);
    const animated = buildAnimationState(poured.state, result);

    expect(isDonutHidden(poured.state, 2, 2)).toBe(true);
    expect(isDonutHidden(animated, 2, 2)).toBe(false);
    expect((renderBoard(animated, null).match(/is-hidden/g) ?? []).length)
      .toBe((renderBoard(result.state, null).match(/is-hidden/g) ?? []).length);
  });

  it('shows a cleared pole fully during its flight even if it contained hidden donuts', () => {
    const state: BoardState = {
      capacity: 3,
      poles: [[0, 0], [0], []],
      hidden: [[false, false], [true], []],
    };
    const poured = applyPour(state, 1, 0);
    const result = playMove(state, 1, 0);
    const animated = buildAnimationState(poured.state, result);

    expect(result.clearedPoles).toEqual([0]);
    expect(isDonutHidden(poured.state, 0, 2)).toBe(true);
    expect(animated.poles[0]).toEqual([0, 0, 0]);
    expect(renderBoard(animated, null)).not.toContain('is-hidden');
  });

  it('keeps animation-frame hidden flags in sync across legal moves of all hidden levels', () => {
    for (const def of LEVELS.filter((l) => (l.hiddenStacks?.length ?? 0) > 0)) {
      const start = createGameState(def);
      for (let from = 0; from < start.poles.length; from++) {
        for (let to = 0; to < start.poles.length; to++) {
          if (!canPour(start, from, to)) continue;
          const poured = applyPour(start, from, to);
          const result = playMove(start, from, to);
          const animated = buildAnimationState(poured.state, result);
          for (let p = 0; p < result.state.poles.length; p++) {
            if (result.clearedPoles.includes(p)) continue;
            expect(animated.hidden?.[p], `${def.id} ${from}->${to} pole ${p}`)
              .toEqual(result.state.hidden?.[p]);
          }
        }
      }
    }
  });

  it('reveals the newly uncovered top donut even when not moveable (level 44)', () => {
    // Level 44 (proto-15): pole 5 is hidden [?, ?, ?, purple]; moving the purple
    // donut to pole 8 uncovers a non-moveable top donut that must still reveal.
    const def = LEVELS[43];
    expect(def.id).toBe('proto-15');
    const start = createGameState(def);
    expect(start.poles[4]).toEqual([0, 3, 0, 4]);
    expect(start.hidden?.[4]).toEqual([true, true, true, false]);

    const result = playMove(start, 4, 7);
    expect(result.state.poles[4]).toEqual([0, 3, 0]);
    expect(result.state.hidden?.[4]).toEqual([true, true, false]);
    expect(renderBoard(result.state, null)).not.toContain('>?</div>');

    const animated = buildAnimationState(applyPour(start, 4, 7).state, result);
    expect(animated.hidden?.[4]).toEqual([true, true, false]);
  });

  it('reveals a hidden top run when a matching pour can land on it (level 24)', () => {
    // Level 24 (proto-38) after 3->1, 2->3, 2->1, 2->5, 3->2 (1-based poles):
    // the hidden stack now tops with two yellow donuts that can receive a yellow
    // pour from poles 4 or 6, so they must not stay '?' while usable.
    const def = LEVELS[23];
    expect(def.id).toBe('proto-38');
    let state = createGameState(def);
    for (const [from, to] of [[2, 0], [1, 2], [1, 0], [1, 4], [2, 1]] as const) {
      state = playMove(state, from, to).state;
    }
    expect(state.poles).toEqual([[1, 1], [0, 0, 0], [3, 3], [1, 2, 2, 3], [2], [1, 2, 0, 3]]);
    expect(state.hidden).toBeUndefined();
    expect(renderBoard(state, null)).not.toContain('>?</div>');
  });

  it('reveals the destination top run when a matching pour lands on hidden donuts', () => {
    const state: BoardState = {
      capacity: 4,
      poles: [[3], [3, 3], []],
      hidden: [[false], [true, true], []],
    };
    const after = playMove(state, 0, 1).state;
    expect(after.poles[1]).toEqual([3, 3, 3]);
    expect(after.hidden).toBeUndefined(); // no hidden donuts remain anywhere
  });

  it('never leaves a hidden top run usable as a source or destination in level 24', () => {
    const start = createGameState(LEVELS[23]);
    const seen = new Set<string>();
    const queue: BoardState[] = [start];
    while (queue.length) {
      const state = queue.shift()!;
      const key = JSON.stringify([state.poles, state.hidden, state.disabledPoles]);
      if (seen.has(key)) continue;
      seen.add(key);

      for (let p = 0; p < state.poles.length; p++) {
        const run = getTopRun(state.poles[p]);
        if (!run) continue;
        const runStart = state.poles[p].length - run.count;
        const hiddenRun = (state.hidden?.[p] ?? []).slice(runStart).some(Boolean);
        if (!hiddenRun) continue;
        const usable = state.poles.some((_, other) =>
          other !== p && (canPour(state, p, other) || canPour(state, other, p)),
        );
        expect(usable, `${key} pole ${p}`).toBe(false);
      }
      if (seen.size > 9000) break;
      for (let from = 0; from < state.poles.length; from++) {
        for (let to = 0; to < state.poles.length; to++) {
          if (canPour(state, from, to)) queue.push(playMove(state, from, to).state);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(1000);
  });

  it('unhides as needed during playthroughs of curated hidden-stack levels', () => {
    const hiddenLevels = PROTOTYPE_LEVELS.filter((l) => (l.hiddenStacks?.length ?? 0) > 0);
    expect(hiddenLevels.length).toBeGreaterThan(0);

    for (const def of hiddenLevels) {
      const start = createGameState(def);
      const solution = solve(start, 200_000);
      expect(solution.solvable, `${def.id} should be solvable`).toBe(true);

      const startHiddenCount = start.hidden?.flat().filter(Boolean).length ?? 0;
      expect(startHiddenCount, `${def.id} should start with hidden donuts`).toBeGreaterThan(0);

      let state = start;
      for (const move of solution.moves) {
        state = playMove(state, move.from, move.to).state;
      }

      expect(state.hidden, `${def.id} should have no hidden donuts at win`).toBeUndefined();
      expect(renderBoard(state, null)).not.toContain('>?</div>');
    }
  });
});
