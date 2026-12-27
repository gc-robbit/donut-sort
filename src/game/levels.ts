import type { Difficulty, LevelDef } from './types';

export interface CuratedLevel extends LevelDef {
  readonly difficulty: Difficulty;
}

/**
 * Curated prototype levels (5–10 levels).
 *
 * All levels are capacity 4, offline-verified solvable with zero immediate
 * dead-end moves (no undo in MVP), and ramp from 2 to 5 donut types.
 * Difficulty bands are internal curation metadata, not shown in the MVP UI.
 *
 * Fairness notes:
 * - Easy levels have zero dead-end moves anywhere in the reachable state space.
 * - proto-03 requires a partial ("pour what fits") move to solve.
 * - proto-05/07/08 hide specific stacks ('?') until their top run becomes moveable.
 * - Medium/challenge levels intentionally allow a few deeper dead ends.
 */
export const PROTOTYPE_LEVELS: readonly CuratedLevel[] = [
  {
    id: 'proto-01',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 0, 1, 1],
      [1, 1, 0, 0],
      [],
    ],
  },
  {
    id: 'proto-02',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 1, 0, 1],
      [1, 0, 0, 1],
      [],
    ],
  },
  {
    id: 'proto-03',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 0, 1, 2],
      [2, 1, 1, 2],
      [0, 0, 1, 2],
      [],
    ],
  },
  {
    id: 'proto-04',
    difficulty: 'medium',
    capacity: 4,
    poles: [
      [0, 1, 0, 2],
      [2, 1, 2, 1],
      [0, 1, 0, 2],
      [],
    ],
  },
  {
    id: 'proto-05',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [3, 0, 2, 3],
      [3, 1, 3, 0],
      [0, 2, 2, 1],
      [1, 0, 2, 1],
      [],
      [],
    ],
  },
  {
    id: 'proto-06',
    difficulty: 'medium',
    capacity: 4,
    poles: [
      [0, 3, 0, 1],
      [0, 3, 2, 3],
      [0, 1, 2, 1],
      [2, 3, 1, 2],
      [],
    ],
  },
  {
    id: 'proto-07',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [1],
    poles: [
      [2, 4, 1, 0],
      [2, 1, 0, 2],
      [0, 3, 1, 3],
      [4, 3, 1, 4],
      [3, 0, 4, 2],
      [],
      [],
    ],
  },
  {
    id: 'proto-08',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [3],
    poles: [
      [0, 3, 0, 1],
      [2, 3, 4, 3],
      [4, 2, 4, 1],
      [0, 2, 1, 2],
      [0, 1, 4, 3],
      [],
    ],
  },
];

export function getLevelByIndex(index: number): CuratedLevel | undefined {
  return PROTOTYPE_LEVELS[index];
}

export function getLevelById(id: string): CuratedLevel | undefined {
  return PROTOTYPE_LEVELS.find((level) => level.id === id);
}
