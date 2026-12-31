import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudio } from '../src/ui/audio';
import { renderHud } from '../src/ui/renderHud';
import { loadAudioEnabled, saveAudioEnabled } from '../src/ui/storage';

class MockParam {
  value = 0;
  ramps: number[] = [];
  setValueAtTime(value: number): this { this.value = value; return this; }
  linearRampToValueAtTime(value: number): this { this.ramps.push(value); this.value = value; return this; }
  exponentialRampToValueAtTime(value: number): this { this.value = value; return this; }
  cancelScheduledValues(): this { return this; }
}

class MockNode {
  connect(): this { return this; }
}

class MockGain extends MockNode {
  gain = new MockParam();
}

class MockOscillator extends MockNode {
  type = 'sine';
  frequency = new MockParam();
  start = vi.fn();
  stop = vi.fn();
}

class MockFilter extends MockNode {
  type = 'lowpass';
  frequency = new MockParam();
  Q = new MockParam();
}

class MockBufferSource extends MockNode {
  buffer: unknown = null;
  start = vi.fn();
  stop = vi.fn();
}

class MockCompressor extends MockNode {
  threshold = new MockParam();
  knee = new MockParam();
  ratio = new MockParam();
  attack = new MockParam();
  release = new MockParam();
}

class MockStereoPanner extends MockNode {
  pan = new MockParam();
}

class MockAudioContext {
  currentTime = 0;
  sampleRate = 44_100;
  state: AudioContextState = 'running';
  destination = new MockNode();
  gains: MockGain[] = [];
  filters: MockFilter[] = [];
  panners: MockStereoPanner[] = [];
  oscillators: MockOscillator[] = [];
  sources: MockBufferSource[] = [];
  resume = vi.fn(async () => { this.state = 'running'; });
  suspend = vi.fn(async () => { this.state = 'suspended'; });
  close = vi.fn(async () => { this.state = 'closed'; });

  createGain(): MockGain {
    const node = new MockGain();
    this.gains.push(node);
    return node;
  }
  createOscillator(): MockOscillator {
    const node = new MockOscillator();
    this.oscillators.push(node);
    return node;
  }
  createBiquadFilter(): MockFilter {
    const node = new MockFilter();
    this.filters.push(node);
    return node;
  }
  createDynamicsCompressor(): MockCompressor { return new MockCompressor(); }
  createStereoPanner(): MockStereoPanner {
    const node = new MockStereoPanner();
    this.panners.push(node);
    return node;
  }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  createBufferSource(): MockBufferSource {
    const node = new MockBufferSource();
    this.sources.push(node);
    return node;
  }
}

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

function makeDocumentStub() {
  const listeners = new Map<string, Set<(event?: unknown) => void>>();
  return {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener(type: string, fn: (event?: unknown) => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: (event?: unknown) => void) {
      listeners.get(type)?.delete(fn);
    },
    fire(type: string) {
      listeners.get(type)?.forEach((fn) => fn());
    },
    listenerCount(type: string) { return listeners.get(type)?.size ?? 0; },
  };
}

type GlobalWithStubs = {
  window?: { localStorage: Storage };
  document?: ReturnType<typeof makeDocumentStub>;
};

const globals = globalThis as unknown as GlobalWithStubs;

describe('audio preference storage', () => {
  beforeEach(() => {
    globals.window = { localStorage: makeStorage() };
  });
  afterEach(() => {
    delete globals.window;
  });

  it('defaults to on and persists one off/on preference', () => {
    expect(loadAudioEnabled()).toBe(true);
    saveAudioEnabled(false);
    expect(loadAudioEnabled()).toBe(false);
    expect(window.localStorage.getItem('donut-sort:audio:v1')).toBe('off');
    saveAudioEnabled(true);
    expect(loadAudioEnabled()).toBe(true);
    expect(window.localStorage.getItem('donut-sort:audio:v1')).toBe('on');
  });

  it('falls back to on for invalid stored values', () => {
    window.localStorage.setItem('donut-sort:audio:v1', 'maybe');
    expect(loadAudioEnabled()).toBe(true);
  });
});

describe('audio controller', () => {
  let contexts: MockAudioContext[];
  let doc: ReturnType<typeof makeDocumentStub>;

  beforeEach(() => {
    vi.useFakeTimers();
    contexts = [];
    doc = makeDocumentStub();
    globals.document = doc;
    globals.window = { localStorage: makeStorage() };
  });

  afterEach(() => {
    vi.useRealTimers();
    delete globals.document;
    delete globals.window;
  });

  function factory(): AudioContext {
    const ctx = new MockAudioContext();
    contexts.push(ctx);
    return ctx as unknown as AudioContext;
  }

  it('creates no AudioContext until the first user gesture', () => {
    const audio = createAudio({ createContext: () => factory() });
    expect(contexts).toHaveLength(0);
    expect(doc.listenerCount('pointerdown')).toBe(1);
    expect(doc.listenerCount('keydown')).toBe(1);
    expect(doc.listenerCount('click')).toBe(1);

    doc.fire('click');
    expect(contexts).toHaveLength(1);
    expect(doc.listenerCount('pointerdown')).toBe(0);
    expect(doc.listenerCount('keydown')).toBe(0);
    expect(doc.listenerCount('click')).toBe(0);
    expect(contexts[0].oscillators.length).toBeGreaterThan(0); // music bed started
    audio.dispose();
  });

  it('does not create a context while muted, and mutes immediately mid-sound', () => {
    const audio = createAudio({ enabled: false, createContext: () => factory() });
    doc.fire('pointerdown');
    audio.play('pour', 3);
    expect(contexts).toHaveLength(0);

    expect(audio.toggle()).toBe(true);
    expect(contexts).toHaveLength(1);
    const ctx = contexts[0];
    const before = ctx.oscillators.length;
    audio.play('pour', 3);
    expect(ctx.oscillators.length).toBeGreaterThan(before);

    const master = ctx.gains[0];
    expect(master.gain.value).toBeGreaterThan(0);
    expect(audio.toggle()).toBe(false);
    expect(master.gain.value).toBe(0);
    const mutedCount = ctx.oscillators.length;
    audio.play('win');
    expect(ctx.oscillators.length).toBe(mutedCount);
    expect(window.localStorage.getItem('donut-sort:audio:v1')).toBe('off');
    audio.dispose();
  });

  it('pauses the music loop and sound effects when the tab is hidden', () => {
    const audio = createAudio({ createContext: () => factory() });
    doc.fire('pointerdown');
    const ctx = contexts[0];
    const master = ctx.gains[0];
    expect(master.gain.value).toBeGreaterThan(0);

    doc.visibilityState = 'hidden';
    doc.fire('visibilitychange');
    expect(master.gain.value).toBe(0);
    expect(ctx.suspend).toHaveBeenCalled();

    const pausedCount = ctx.oscillators.length;
    vi.advanceTimersByTime(1000);
    audio.play('chomp');
    expect(ctx.oscillators.length).toBe(pausedCount);

    doc.visibilityState = 'visible';
    doc.fire('visibilitychange');
    expect(ctx.resume).toHaveBeenCalled();
    expect(master.gain.value).toBeGreaterThan(0);
    vi.advanceTimersByTime(200);
    expect(ctx.oscillators.length).toBeGreaterThan(pausedCount);
    audio.dispose();
  });

  it('plays the victory leap chirp and spatializes pours from source to destination', () => {
    const audio = createAudio({ createContext: () => factory() });
    doc.fire('pointerdown');
    const ctx = contexts[0];
    const before = ctx.oscillators.length;
    audio.play('jump');
    expect(ctx.oscillators.length).toBeGreaterThan(before);

    audio.play('pour', 2, { pan: -0.6, panTo: 0.3, pitch: 2 });
    expect(ctx.panners).toHaveLength(1);
    expect(ctx.panners[0].pan.value).toBe(0.3);
    audio.dispose();
  });

  it('brightens the music bed as poles are cleared and ducks it during effects', () => {
    const audio = createAudio({ createContext: () => factory() });
    doc.fire('pointerdown');
    const ctx = contexts[0];
    const musicFilter = ctx.filters[0];
    const initialCutoff = musicFilter.frequency.value;
    expect(initialCutoff).toBe(1400);

    audio.setIntensity(1);
    expect(musicFilter.frequency.value).toBe(3200);

    const duck = ctx.gains[2]; // master, musicBus, musicDuck, sfxBus
    expect(duck.gain.value).toBe(1);
    audio.play('chomp', 1, { pan: 0 });
    expect(duck.gain.ramps).toContain(0.68);
    expect(duck.gain.ramps).toContain(1);
    audio.dispose();
  });

  it('renders one accessible speaker toggle reflecting the persisted preference', () => {
    expect(renderHud(1, 50, 'playing', true)).toContain(
      '<button type="button" id="audio-btn" class="audio-btn" aria-pressed="true" aria-label="Mute music and sounds">🔊</button>',
    );
    expect(renderHud(1, 50, 'playing', false)).toContain(
      '<button type="button" id="audio-btn" class="audio-btn" aria-pressed="false" aria-label="Unmute music and sounds">🔇</button>',
    );
  });
});
