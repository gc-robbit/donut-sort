import type { Difficulty, LevelDef } from './types';

export interface CuratedLevel extends LevelDef {
  readonly difficulty: Difficulty;
}

/**
 * Curated levels (18 total: 8 prototype + 10 extended).
 *
 * All levels are capacity 4, offline-verified solvable with zero immediate
 * dead-end moves (no undo in MVP), and ramp from 2 to 6 donut types.
 * Difficulty bands are internal curation metadata, not shown in the MVP UI.
 *
 * Fairness notes:
 * - Easy levels have zero dead-end moves anywhere in the reachable state space.
 * - proto-03 requires a partial ("pour what fits") move to solve.
 * - proto-05/07/08 and several extended levels hide specific stacks ('?') until
 *   their top run becomes moveable.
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

/**
 * Extended set (10 additional levels).
 *
 * Capacity 4, 4–6 donut types, 6–8 poles, verified solvable with zero immediate
 * dead-end moves and non-decreasing optimal depth (14, 14, 16, 17, 17, 19×4, 20).
 * Five levels use hidden stacks for longer mystery/reveal play. Only the final
 * level allows deeper reachable dead ends as an intentional difficulty spike.
 */
export const EXTENDED_LEVELS: readonly CuratedLevel[] = [
  {
    id: 'proto-09',
    difficulty: 'medium',
    capacity: 4,
    poles: [
      [2, 3, 0, 1],
      [1, 2, 0, 1],
      [3, 1, 0, 3],
      [3, 2, 0, 2],
      [],
      [],
    ],
  },
  {
    id: 'proto-10',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [3, 0, 1],
      [2, 0, 1],
      [3, 1, 2, 1],
      [3, 0, 2],
      [2, 0, 3],
      [],
    ],
  },
  {
    id: 'proto-11',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [3, 0, 4, 4],
      [2, 0, 1, 3],
      [2, 0, 3, 1],
      [2, 0, 4],
      [4, 2, 1, 3],
      [1],
      [],
      [],
    ],
  },
  {
    id: 'proto-12',
    difficulty: 'challenge',
    capacity: 4,
    poles: [
      [4, 2, 0, 1],
      [1, 3, 0, 4],
      [3, 4, 1, 4],
      [2, 0, 3, 2],
      [1, 0, 2, 3],
      [],
      [],
    ],
  },
  {
    id: 'proto-13',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [3, 2, 1, 4],
      [0, 4, 3, 1],
      [4, 0, 1, 2],
      [1, 0, 0, 2],
      [3, 2, 4, 3],
      [],
    ],
  },
  {
    id: 'proto-14',
    difficulty: 'challenge',
    capacity: 4,
    poles: [
      [0, 5, 2, 4],
      [0, 2, 1, 4],
      [3, 5, 3, 5],
      [4, 5, 3, 1],
      [0, 3, 1, 1],
      [0, 2, 2, 4],
      [],
      [],
    ],
  },
  {
    id: 'proto-15',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [1, 2, 2],
      [5, 4, 5, 2],
      [0, 4, 1],
      [0, 4, 3],
      [0, 3, 0, 4],
      [3, 1, 5, 3],
      [1, 5, 2],
      [],
    ],
  },
  {
    id: 'proto-16',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [3],
    poles: [
      [4, 2, 3],
      [3, 3, 5],
      [0, 5, 4, 2],
      [1, 0, 1, 4],
      [4, 2, 5, 1],
      [0, 3, 5, 0],
      [1, 2],
      [],
    ],
  },
  {
    id: 'proto-17',
    difficulty: 'challenge',
    capacity: 4,
    poles: [
      [1, 0, 2, 4],
      [5, 3, 5],
      [3, 2, 3],
      [1, 1, 4, 2],
      [2, 4, 5, 4],
      [5, 0, 3, 0],
      [1, 0],
      [],
    ],
  },
  {
    id: 'proto-18',
    difficulty: 'challenge',
    capacity: 4,
    poles: [
      [1, 2, 2],
      [5, 4, 1, 4],
      [5, 1, 5, 3],
      [4, 0, 3, 4],
      [1, 0, 3, 2],
      [0, 2, 5, 3],
      [0],
      [],
    ],
  },
];

/** Full fixed level pack used by the game UI and validation CLI. */
export const LEVELS: readonly CuratedLevel[] = [...PROTOTYPE_LEVELS, ...EXTENDED_LEVELS];

export function getLevelByIndex(index: number): CuratedLevel | undefined {
  return LEVELS[index];
}

export function getLevelById(id: string): CuratedLevel | undefined {
  return LEVELS.find((level) => level.id === id);
}
