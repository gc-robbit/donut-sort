import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  isLevelUnlocked,
  loadProgress,
  saveProgress,
  withCompletedLevel,
  withLastLevel,
} from '../src/ui/storage';

function makeStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => Array.from(data.keys())[index] ?? null,
    removeItem: (key) => { data.delete(key); },
    setItem: (key, value) => { data.set(key, value); },
  };
}

describe('progress storage', () => {
  beforeEach(() => {
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: makeStorage(),
    };
  });

  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('returns empty progress when nothing is saved', () => {
    expect(loadProgress()).toEqual({ version: 1, completedLevelIds: [] });
  });

  it('ignores corrupted or invalid saved data', () => {
    window.localStorage.setItem('donut-sort:progress:v1', '{broken');
    expect(loadProgress()).toEqual({ version: 1, completedLevelIds: [] });

    window.localStorage.setItem('donut-sort:progress:v1', JSON.stringify({ version: 2, completedLevelIds: ['a'] }));
    expect(loadProgress()).toEqual({ version: 1, completedLevelIds: [] });
  });

  it('saves and loads progress round-trip', () => {
    let progress = withCompletedLevel({ version: 1, completedLevelIds: [] }, 'proto-01');
    progress = withLastLevel(progress, 'proto-02');
    saveProgress(progress);

    expect(loadProgress()).toEqual({
      version: 1,
      completedLevelIds: ['proto-01'],
      lastLevelId: 'proto-02',
    });
    expect(withCompletedLevel(progress, 'proto-01')).toBe(progress);
  });

  it('unlocks levels linearly', () => {
    const ids = ['proto-01', 'proto-02', 'proto-03'];
    const progress = { version: 1 as const, completedLevelIds: ['proto-01'] };

    expect(isLevelUnlocked(progress, 0, ids)).toBe(true);
    expect(isLevelUnlocked(progress, 1, ids)).toBe(true);
    expect(isLevelUnlocked(progress, 2, ids)).toBe(false);
  });
});
