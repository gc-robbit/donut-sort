import type { LevelDef } from './types';

/**
 * Curated prototype levels (5–10 levels).
 *
 * All levels are capacity 4, offline-verified solvable with zero immediate
 * dead-end moves (no undo in MVP), and ramp from 2 to 5 donut types while
 * reducing spare poles from 2 to 1.
 */
export const PROTOTYPE_LEVELS: readonly LevelDef[] = [
  {
    id: 'proto-01',
    capacity: 4,
    poles: [
      [0, 0, 1, 1],
      [1, 1, 0, 0],
      [],
      [],
    ],
  },
  {
    id: 'proto-02',
    capacity: 4,
    poles: [
      [0, 1, 0, 1],
      [1, 0, 0, 1],
      [],
    ],
  },
  {
    id: 'proto-03',
    capacity: 4,
    poles: [
      [1, 1, 0, 2],
      [1, 0, 2, 0],
      [1, 2, 2, 0],
      [],
      [],
    ],
  },
  {
    id: 'proto-04',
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
    capacity: 4,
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
    capacity: 4,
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
    capacity: 4,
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

export function getLevelByIndex(index: number): LevelDef | undefined {
  return PROTOTYPE_LEVELS[index];
}

export function getLevelById(id: string): LevelDef | undefined {
  return PROTOTYPE_LEVELS.find((level) => level.id === id);
}
