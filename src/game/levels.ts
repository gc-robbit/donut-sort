import type { Difficulty, LevelDef } from './types';

export interface CuratedLevel extends LevelDef {
  readonly difficulty: Difficulty;
}

/**
 * Curated prototype + extended sets (18 total; 50-level pack is LEVELS below).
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

/**
 * Curated batch 2 (32 additional levels, proto-19..proto-50).
 *
 * Seeded offline generation with exhaustive solver + trap audits:
 * - every level has zero immediate dead-end moves
 * - easy levels have zero dead ends in the entire reachable state space
 * - medium/challenge allow at most one deeper reachable trap
 * - hidden stacks stay unrevealed for at least two moves along the optimal path
 */
export const ADDITIONAL_LEVELS: readonly CuratedLevel[] = [
  {
    id: 'proto-19',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 1, 0, 0],
      [],
      [1, 1, 1, 0],
    ],
  },
  {
    id: 'proto-20',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ],
  },
  {
    id: 'proto-21',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [],
      [0, 1, 0, 1],
      [0, 0, 1, 1],
    ],
  },
  {
    id: 'proto-22',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 1, 1, 0],
      [2, 2, 2, 0],
      [1, 1, 2, 0],
      [],
    ],
  },
  {
    id: 'proto-23',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [2, 1, 1, 1],
      [0, 1, 2, 0],
      [2, 0, 0, 2],
      [],
    ],
  },
  {
    id: 'proto-24',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [],
      [1, 0, 2, 0],
      [],
      [2, 2, 1, 1],
      [2, 0, 0, 1],
    ],
  },
  {
    id: 'proto-25',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [2, 0, 2, 2],
      [],
      [1, 1, 0, 1],
      [2, 0, 1, 0],
    ],
  },
  {
    id: 'proto-26',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [1, 0, 2, 0],
      [],
      [0, 2, 2, 0],
      [],
      [1, 2, 1, 1],
    ],
  },
  {
    id: 'proto-27',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [],
      [1, 0, 2, 1],
      [1, 2, 0, 0],
      [2, 2, 0, 1],
      [],
    ],
  },
  {
    id: 'proto-28',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 0, 3, 2],
      [],
      [1, 1, 1, 3],
      [2, 3, 3, 1],
      [0, 2, 0, 2],
    ],
  },
  {
    id: 'proto-29',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [0, 1, 2, 0],
      [],
      [1, 2, 2, 1],
      [0, 1, 0, 2],
    ],
  },
  {
    id: 'proto-30',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [],
      [0, 2, 1, 0],
      [],
      [1, 0, 2, 0],
      [2, 1, 2, 1],
    ],
  },
  {
    id: 'proto-31',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [2, 3, 3, 0],
      [2, 0, 0, 2],
      [],
      [1, 1, 2, 1],
      [0, 3, 1, 3],
    ],
  },
  {
    id: 'proto-32',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [3, 0, 3, 1],
      [0, 2, 2, 3],
      [1, 1, 2, 0],
      [],
      [1, 2, 0, 3],
      [],
    ],
  },
  {
    id: 'proto-33',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [1, 3, 2, 1],
      [0, 3, 0, 2],
      [],
      [3, 0, 2, 0],
      [1, 1, 2, 3],
    ],
  },
  {
    id: 'proto-34',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [2, 2, 0, 1],
      [3, 1, 0, 3],
      [3, 2, 0, 1],
      [2, 3, 1, 0],
      [],
      [],
    ],
  },
  {
    id: 'proto-35',
    difficulty: 'easy',
    capacity: 4,
    poles: [
      [3, 0, 2, 1],
      [],
      [],
      [3, 1, 0, 3],
      [1, 0, 2, 0],
      [3, 2, 2, 1],
    ],
  },
  {
    id: 'proto-36',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [2, 2, 3, 0],
      [2, 0, 3, 1],
      [2, 1, 3, 1],
      [],
      [],
      [3, 0, 0, 1],
    ],
  },
  {
    id: 'proto-37',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [3],
    poles: [
      [],
      [],
      [1, 3, 0, 1],
      [3, 2, 3, 2],
      [2, 2, 1, 0],
      [3, 0, 0, 1],
    ],
  },
  {
    id: 'proto-38',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [],
      [0, 2, 1, 0],
      [3, 3, 0, 1],
      [1, 2, 2, 3],
      [],
      [1, 2, 0, 3],
    ],
  },
  {
    id: 'proto-39',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [3, 0, 1, 1],
      [1, 2, 0, 3],
      [0, 3, 0, 2],
      [],
      [],
      [2, 1, 2, 3],
    ],
  },
  {
    id: 'proto-40',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [0, 0, 1, 3],
      [],
      [1, 4, 0, 4],
      [],
      [4, 2, 1, 0],
      [2, 4, 3, 3],
      [2, 3, 1, 2],
    ],
  },
  {
    id: 'proto-41',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [6],
    poles: [
      [1, 2, 2, 3],
      [4, 1, 0, 0],
      [2, 4, 3, 2],
      [],
      [0, 1, 1, 3],
      [],
      [4, 3, 4, 0],
    ],
  },
  {
    id: 'proto-42',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [6],
    poles: [
      [1, 3, 4, 0],
      [0, 2, 3, 1],
      [1, 0, 1, 2],
      [],
      [4, 4, 3, 3],
      [],
      [0, 2, 2, 4],
    ],
  },
  {
    id: 'proto-43',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [4, 1, 0, 0],
      [1, 2, 1, 3],
      [3, 0, 3, 2],
      [],
      [0, 4, 2, 1],
      [2, 3, 4, 4],
    ],
  },
  {
    id: 'proto-44',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [5],
    poles: [
      [3, 0, 0, 1],
      [1, 2, 3, 2],
      [2, 1, 1, 0],
      [],
      [4, 4, 2, 3],
      [4, 3, 0, 4],
    ],
  },
  {
    id: 'proto-45',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [4],
    poles: [
      [1, 3, 0, 1],
      [],
      [4, 3, 2, 2],
      [2, 0, 4, 3],
      [4, 2, 3, 0],
      [],
      [0, 4, 1, 1],
    ],
  },
  {
    id: 'proto-46',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [5],
    poles: [
      [4, 0, 2, 3],
      [0, 2, 3, 0],
      [4, 1, 1, 1],
      [],
      [3, 2, 0, 2],
      [3, 4, 1, 4],
      [],
    ],
  },
  {
    id: 'proto-47',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [1],
    poles: [
      [2, 3, 4, 4],
      [1, 0, 3, 1],
      [0, 1, 4, 2],
      [3, 4, 2, 0],
      [2, 1, 0, 3],
      [],
    ],
  },
  {
    id: 'proto-48',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [2],
    poles: [
      [],
      [2, 0, 1, 2],
      [1, 2, 4, 2],
      [1, 4, 0, 3],
      [],
      [3, 3, 0, 4],
      [4, 3, 0, 1],
    ],
  },
  {
    id: 'proto-49',
    difficulty: 'medium',
    capacity: 4,
    hiddenStacks: [5],
    poles: [
      [1, 4, 1, 4],
      [3, 0, 3, 3],
      [],
      [2, 4, 0, 2],
      [0, 2, 1, 0],
      [3, 4, 2, 1],
    ],
  },
  {
    id: 'proto-50',
    difficulty: 'challenge',
    capacity: 4,
    hiddenStacks: [7],
    poles: [
      [2, 5, 0, 5],
      [],
      [],
      [4, 3, 1, 3],
      [4, 5, 4, 2],
      [3, 2, 3, 1],
      [2, 1, 0, 4],
      [1, 0, 5, 0],
    ],
  },
];

/** Ordered difficulty bands: 20 easy (1-20), 20 medium (21-40), 10 challenge (41-50). */
const ALL_BY_ID = new Map(
  [...PROTOTYPE_LEVELS, ...EXTENDED_LEVELS, ...ADDITIONAL_LEVELS].map((level) => [level.id, level]),
);

function inOrder(ids: readonly string[]): readonly CuratedLevel[] {
  return ids.map((id) => {
    const level = ALL_BY_ID.get(id);
    if (!level) throw new Error(`Unknown curated level: ${id}`);
    return level;
  });
}

/** Depths (optimal moves) ramp smoothly from 3 to 13 within the easy band. */
export const EASY_LEVELS: readonly CuratedLevel[] = inOrder([
  'proto-01', 'proto-19', 'proto-20', 'proto-21', 'proto-22', 'proto-02', 'proto-23', 'proto-24',
  'proto-25', 'proto-26', 'proto-27', 'proto-28', 'proto-29', 'proto-03', 'proto-30', 'proto-31',
  'proto-32', 'proto-33', 'proto-34', 'proto-35',
]);

/** Depths 11 to 16 with hidden stacks introduced gradually. */
export const MEDIUM_LEVELS: readonly CuratedLevel[] = inOrder([
  'proto-04', 'proto-36', 'proto-37', 'proto-38', 'proto-39', 'proto-05', 'proto-40', 'proto-41',
  'proto-10', 'proto-42', 'proto-09', 'proto-43', 'proto-44', 'proto-45', 'proto-46', 'proto-47',
  'proto-06', 'proto-11', 'proto-48', 'proto-49',
]);

/** Depths 17 to 20; tighter parking and clear timing. */
export const CHALLENGE_LEVELS: readonly CuratedLevel[] = inOrder([
  'proto-07', 'proto-12', 'proto-13', 'proto-15', 'proto-16', 'proto-17', 'proto-14', 'proto-08',
  'proto-50', 'proto-18',
]);

/** Full fixed level pack used by the game UI and validation CLI. */
export const LEVELS: readonly CuratedLevel[] = [
  ...EASY_LEVELS,
  ...MEDIUM_LEVELS,
  ...CHALLENGE_LEVELS,
];

export function getLevelByIndex(index: number): CuratedLevel | undefined {
  return LEVELS[index];
}

export function getLevelById(id: string): CuratedLevel | undefined {
  return LEVELS.find((level) => level.id === id);
}
