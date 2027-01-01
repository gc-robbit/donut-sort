const STORAGE_KEY = 'donut-sort:progress:v1';
const AUDIO_KEY = 'donut-sort:audio:v1';

export interface Progress {
  readonly version: 1;
  readonly completedLevelIds: readonly string[];
  readonly lastLevelId?: string;
}

const EMPTY_PROGRESS: Progress = { version: 1, completedLevelIds: [] };

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed: unknown = JSON.parse(raw);
    if (!isProgress(parsed)) return EMPTY_PROGRESS;
    return parsed;
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage may be unavailable (private mode, quota); progress stays in memory.
  }
}

/** One persisted toggle controls both music and SFX; defaults to on. */
export function loadAudioEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AUDIO_KEY);
    return raw !== 'off';
  } catch {
    return true;
  }
}

export function saveAudioEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUDIO_KEY, enabled ? 'on' : 'off');
  } catch {
    // Storage may be unavailable; preference stays in memory for this session.
  }
}

/** Build an O(1) completion lookup for large level packs. */
export function createCompletedSet(progress: Progress): ReadonlySet<string> {
  return new Set(progress.completedLevelIds);
}

export function withCompletedLevel(progress: Progress, levelId: string): Progress {
  if (progress.completedLevelIds.includes(levelId)) return progress;
  return {
    ...progress,
    completedLevelIds: [...progress.completedLevelIds, levelId],
  };
}

export function withLastLevel(progress: Progress, levelId: string): Progress {
  return { ...progress, lastLevelId: levelId };
}

export function isLevelUnlocked(
  progress: Progress,
  index: number,
  levelIds: readonly string[],
  completed: ReadonlySet<string> = createCompletedSet(progress),
): boolean {
  if (index === 0) return true;
  const previousId = levelIds[index - 1];
  return previousId !== undefined && completed.has(previousId);
}

function isProgress(value: unknown): value is Progress {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === 1 &&
    Array.isArray(record.completedLevelIds) &&
    record.completedLevelIds.every((id) => typeof id === 'string') &&
    (record.lastLevelId === undefined || typeof record.lastLevelId === 'string')
  );
}
