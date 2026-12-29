import { loadAudioEnabled, saveAudioEnabled } from './storage';

export type SoundEffect = 'select' | 'pour' | 'invalid' | 'chomp' | 'jump' | 'win' | 'stuck';

export interface AudioController {
  readonly enabled: boolean;
  /** Create/resume the AudioContext on the first user gesture (never before). */
  unlock(): void;
  setEnabled(enabled: boolean): void;
  toggle(): boolean;
  play(effect: SoundEffect, count?: number): void;
  dispose(): void;
}

export interface AudioOptions {
  readonly enabled?: boolean;
  readonly createContext?: () => AudioContext | null;
  /** Bind first-gesture and visibilitychange listeners on document (default true). */
  readonly bindDocument?: boolean;
}

const MASTER_LEVEL = 0.85;
const MUSIC_LEVEL = 0.14;
const SFX_LEVEL = 0.32;
const STEP_SECONDS = 0.32;
const LOOKAHEAD = 0.15;
const SCHEDULER_MS = 60;

/** Mellow 4-bar pentatonic loop: [bass midi, melody midi] per eighth-note step. */
const PATTERN: readonly (readonly [number | null, number | null])[] = [
  [48, 72], [null, null], [null, 76], [null, null],
  [55, 79], [null, null], [null, 76], [null, 72],
  [53, 74], [null, null], [null, 72], [null, null],
  [50, 69], [null, null], [null, 72], [null, null],
  [48, 72], [null, null], [null, 76], [null, 79],
  [55, 81], [null, null], [null, 79], [null, 76],
  [53, 74], [null, null], [null, 76], [null, null],
  [50, 72], [null, null], [null, 69], [null, null],
];

const CHORDS: readonly (readonly number[])[] = [
  [60, 64, 67],
  [60, 65, 69],
  [59, 62, 67],
  [59, 62, 67],
];

function defaultContextFactory(): AudioContext | null {
  const Ctor = globalThis.AudioContext
    ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Ctor ? new Ctor() : null;
}

function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createAudio(options: AudioOptions = {}): AudioController {
  const makeContext = options.createContext ?? defaultContextFactory;
  let enabled = options.enabled ?? loadAudioEnabled();
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let musicBus: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let nextStepTime = 0;
  let step = 0;
  let pausedByVisibility = false;
  let disposed = false;

  function tone(
    midi: number,
    when: number,
    duration: number,
    type: OscillatorType,
    bus: GainNode,
    level: number,
    endMidi = midi,
  ): void {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), when);
    if (endMidi !== midi) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, midiToFreq(endMidi)), when + duration);
    }
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(level, when + Math.min(0.015, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(env);
    env.connect(bus);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  function crunch(when: number): void {
    if (!ctx || !sfxBus || !noise) return;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, when);
    filter.frequency.exponentialRampToValueAtTime(350, when + 0.14);
    filter.Q.value = 1.2;
    env.gain.setValueAtTime(0.35, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    src.connect(filter);
    filter.connect(env);
    env.connect(sfxBus);
    src.start(when);
    src.stop(when + 0.16);
  }

  function setMasterGain(value: number): void {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(value, now);
  }

  function resumeContext(): void {
    if (!ctx || ctx.state === 'closed') return;
    void ctx.resume().catch(() => {});
  }

  function scheduleMusic(): void {
    if (!ctx || !musicBus || !enabled || pausedByVisibility || ctx.state === 'closed') return;
    while (nextStepTime < ctx.currentTime + LOOKAHEAD) {
      const [bass, melody] = PATTERN[step];
      if (bass !== null) tone(bass, nextStepTime, 0.55, 'sine', musicBus, 0.5);
      if (melody !== null) tone(melody, nextStepTime, 0.32, 'triangle', musicBus, 0.24);
      if (step % 8 === 0) {
        for (const midi of CHORDS[step / 8]) tone(midi, nextStepTime, 1.5, 'sine', musicBus, 0.08);
      }
      nextStepTime += STEP_SECONDS;
      step = (step + 1) % PATTERN.length;
    }
  }

  function startMusic(): void {
    if (!ctx || !enabled || pausedByVisibility || timer !== null || ctx.state === 'closed') return;
    nextStepTime = Math.max(nextStepTime, ctx.currentTime + 0.05);
    timer = setInterval(scheduleMusic, SCHEDULER_MS);
    scheduleMusic();
  }

  function stopMusic(): void {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function buildGraph(): void {
    if (ctx || disposed || !enabled) return;
    try {
      ctx = makeContext();
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    master = ctx.createGain();
    master.gain.value = pausedByVisibility ? 0 : MASTER_LEVEL;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_LEVEL;
    musicBus.connect(filter);
    filter.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = SFX_LEVEL;
    sfxBus.connect(master);

    const length = Math.floor(ctx.sampleRate * 0.2);
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    nextStepTime = ctx.currentTime + 0.05;
    startMusic();
  }

  function detachGestureListeners(): void {
    if (typeof document === 'undefined') return;
    document.removeEventListener('pointerdown', handleGesture);
    document.removeEventListener('keydown', handleGesture);
    document.removeEventListener('click', handleGesture);
  }

  function handleGesture(): void {
    audio.unlock();
  }

  function handleVisibility(): void {
    const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    pausedByVisibility = hidden;
    if (hidden) {
      stopMusic();
      setMasterGain(0);
      if (ctx && ctx.state === 'running') void ctx.suspend().catch(() => {});
    } else if (enabled && ctx) {
      resumeContext();
      step = 0;
      nextStepTime = ctx.currentTime + 0.05;
      setMasterGain(MASTER_LEVEL);
      startMusic();
    }
  }

  const audio: AudioController = {
    get enabled() {
      return enabled;
    },
    unlock() {
      if (disposed || !enabled) {
        detachGestureListeners();
        return;
      }
      buildGraph();
      resumeContext();
      setMasterGain(pausedByVisibility ? 0 : MASTER_LEVEL);
      startMusic();
      detachGestureListeners();
    },
    setEnabled(next: boolean) {
      if (disposed || enabled === next) return;
      enabled = next;
      saveAudioEnabled(enabled);
      if (enabled) {
        buildGraph();
        resumeContext();
        setMasterGain(pausedByVisibility ? 0 : MASTER_LEVEL);
        startMusic();
      } else {
        // Immediate mute, including sounds already ringing.
        stopMusic();
        setMasterGain(0);
      }
    },
    toggle() {
      audio.setEnabled(!enabled);
      return enabled;
    },
    play(effect: SoundEffect, count = 1) {
      if (!enabled || !ctx || !sfxBus || pausedByVisibility) return;
      const bus = sfxBus;
      if (ctx.state === 'suspended') resumeContext();
      const now = ctx.currentTime + 0.005;
      switch (effect) {
        case 'select':
          tone(72, now, 0.08, 'sine', bus, 0.45, 79);
          break;
        case 'pour': {
          const plops = Math.min(3, Math.max(1, count));
          for (let i = 0; i < plops; i++) {
            tone(67 + i * 3, now + i * 0.045, 0.11, 'sine', bus, 0.55, 60 + i * 3);
          }
          break;
        }
        case 'invalid':
          tone(48, now, 0.13, 'triangle', bus, 0.45, 43);
          break;
        case 'chomp':
          tone(45, now, 0.16, 'sine', bus, 0.7, 36);
          crunch(now);
          break;
        case 'jump':
          tone(55, now, 0.22, 'triangle', bus, 0.45, 79);
          break;
        case 'win':
          [72, 76, 79, 84].forEach((midi, i) => tone(midi, now + i * 0.11, 0.28, 'triangle', bus, 0.45));
          break;
        case 'stuck':
          [64, 60].forEach((midi, i) => tone(midi, now + i * 0.14, 0.25, 'sine', bus, 0.4));
          break;
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopMusic();
      detachGestureListeners();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
      ctx = null;
      master = null;
      musicBus = null;
      sfxBus = null;
      noise = null;
    },
  };

  if (options.bindDocument !== false && typeof document !== 'undefined') {
    document.addEventListener('pointerdown', handleGesture);
    document.addEventListener('keydown', handleGesture);
    document.addEventListener('click', handleGesture);
    document.addEventListener('visibilitychange', handleVisibility);
  }

  return audio;
}
