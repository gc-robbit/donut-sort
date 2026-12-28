/** Identifies a donut variety (color/type). */
export type DonutType = number;

/** Internal curation band for level pacing (not shown in the MVP UI). */
export type Difficulty = 'easy' | 'medium' | 'challenge';

/** Donuts on a single pole, ordered bottom -> top. */
export type Pole = readonly DonutType[];

export interface LevelDef {
  readonly id: string;
  readonly capacity: number;
  readonly poles: readonly Pole[];
  readonly difficulty?: Difficulty;
  /** Indexes of initial stacks whose donuts start hidden ('?'). */
  readonly hiddenStacks?: readonly number[];
}

export interface BoardState {
  readonly capacity: number;
  /** Fixed pole slots; completed poles are emptied and retired in place (no board reflow). */
  readonly poles: readonly Pole[];
  /** Per-donut hidden flags, parallel to `poles`; omitted when no donuts are hidden. */
  readonly hidden?: readonly (readonly boolean[])[];
  /** Poles cleared by the monster, parallel to `poles`: invisible, unusable spacers. */
  readonly disabledPoles?: readonly boolean[];
}

export interface TopRun {
  readonly type: DonutType;
  readonly count: number;
}

export interface Pour {
  readonly from: number;
  readonly to: number;
  readonly count: number;
}

export type GameStatus = 'playing' | 'won' | 'stuck';

export interface MoveResult {
  readonly state: BoardState;
  readonly pour: Pour;
  /** Indexes of completed poles retired during this move, at their pre-clear positions. */
  readonly clearedPoles: readonly number[];
  /** Indexes of leftover empty poles eaten by the monster on win during this move. */
  readonly eatenEmptyPoles: readonly number[];
  readonly status: GameStatus;
}
