import { loadAudioEnabled, saveAudioEnabled } from './storage';

export type SoundEffect = 'select' | 'pour' | 'invalid' | 'chomp' | 'jump' | 'win' | 'stuck';

export interface SoundOptions {
  /** Stereo position at the start of the sound, -1 (left) to +1 (right). */
  readonly pan?: number;
  /** Stereo position to glide to over the sound (e.g. pour source -> destination). */
  readonly panTo?: number;
  /** Semitone offset for flavor/pitch variation. */
  readonly pitch?: number;
}

export interface AudioController {
  readonly enabled: boolean;
  /** Create/resume the AudioContext on the first user gesture (never before). */
  unlock(): void;
  setEnabled(enabled: boolean): void;
  toggle(): boolean;
  /** 0 = mellow start, 1 = bright/lively as poles are cleared. */
  setIntensity(level: number): void;
  play(effect: SoundEffect, count?: number, options?: SoundOptions): void;
  dispose(): void;
}

export interface AudioOptions {
  readonly enabled?: boolean;
  readonly createContext?: () => AudioContext | null;
  /** Bind first-gesture and visibilitychange listeners on document (default true). */
  readonly bindDocument?: boolean;
}

const MASTER_LEVEL = 0.85;
const MUSIC_LEVEL = 0.13;
const SFX_LEVEL = 0.3;
const MUSIC_CUTOFF_MIN = 1400;
const MUSIC_CUTOFF_MAX = 3200;
const STEP_SECONDS = 0.32;
const LOOKAHEAD = 0.15;
const SCHEDULER_MS = 60;
const DUCK_LEVEL = 0.68;
const DUCK_MS = 240;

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

function jitter(): number {
  return 0.96 + Math.random() * 0.08;
}

export function createAudio(options: AudioOptions = {}): AudioController {
  const makeContext = options.createContext ?? defaultContextFactory;
  let enabled = options.enabled ?? loadAudioEnabled();
  let intensity = 0;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let musicBus: GainNode | null = null;
  let musicFilter: BiquadFilterNode | null = null;
  let musicDuck: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let duckTimer: ReturnType<typeof setTimeout> | null = null;
  let nextStepTime = 0;
  let step = 0;
  let pausedByVisibility = false;
  let disposed = false;

  function tone(
    midi: number,
    when: number,
    duration: number,
    type: OscillatorType,
    bus: AudioNode,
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

  /** Marimba-like pluck: fundamental + short second harmonic. */
  function pluck(midi: number, when: number, bus: AudioNode, level: number): void {
    tone(midi, when, 0.16, 'sine', bus, level);
    tone(midi + 12, when, 0.07, 'sine', bus, level * 0.25);
  }

  /** Filtered noise burst for pops, crunches, whooshes, and shaker ticks. */
  function burst(
    when: number,
    duration: number,
    filterType: BiquadFilterType,
    frequencyStart: number,
    frequencyEnd: number,
    q: number,
    level: number,
    bus: AudioNode,
  ): void {
    if (!ctx || !noise) return;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    src.buffer = noise;
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequencyStart, when);
    if (frequencyEnd !== frequencyStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, frequencyEnd), when + duration);
    }
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(level, when + Math.min(0.012, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(bus);
    src.start(when);
    src.stop(when + duration + 0.02);
  }

  function setMasterGain(value: number): void {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(value, now);
  }

  function duckMusic(): void {
    if (!ctx || !musicDuck || !enabled || pausedByVisibility) return;
    const now = ctx.currentTime;
    const gain = musicDuck.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(DUCK_LEVEL, now + 0.02);
    gain.linearRampToValueAtTime(1, now + DUCK_MS / 1000);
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
        const chord = CHORDS[step / 8];
        for (const midi of chord) tone(midi, nextStepTime, 1.5, 'sine', musicBus, 0.08);
        if (intensity > 0.45) tone(chord[0] - 12, nextStepTime, 1.5, 'sine', musicBus, 0.12);
      }
      if (intensity > 0.15 && melody !== null) {
        pluck(melody + 12, nextStepTime + STEP_SECONDS * 0.5, musicBus, 0.14 * intensity);
      }
      if (intensity > 0.45 && step % 2 === 1) {
        burst(nextStepTime, 0.045, 'highpass', 6000, 6000, 0.7, 0.04 * intensity, musicBus);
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

  function clearDuck(): void {
    if (duckTimer !== null) {
      clearTimeout(duckTimer);
      duckTimer = null;
    }
    if (ctx && musicDuck) {
      musicDuck.gain.cancelScheduledValues(ctx.currentTime);
      musicDuck.gain.setValueAtTime(1, ctx.currentTime);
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

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_LEVEL;
    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = MUSIC_CUTOFF_MIN + (MUSIC_CUTOFF_MAX - MUSIC_CUTOFF_MIN) * intensity;
    musicDuck = ctx.createGain();
    musicDuck.gain.value = 1;
    musicBus.connect(musicFilter);
    musicFilter.connect(musicDuck);
    musicDuck.connect(compressor);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = SFX_LEVEL;
    sfxBus.connect(compressor);

    const length = Math.floor(ctx.sampleRate * 0.25);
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
      clearDuck();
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
        clearDuck();
        setMasterGain(0);
      }
    },
    toggle() {
      audio.setEnabled(!enabled);
      return enabled;
    },
    setIntensity(level: number) {
      intensity = Math.max(0, Math.min(1, level));
      if (!ctx || !musicFilter) return;
      const target = MUSIC_CUTOFF_MIN + (MUSIC_CUTOFF_MAX - MUSIC_CUTOFF_MIN) * intensity;
      const now = ctx.currentTime;
      musicFilter.frequency.cancelScheduledValues(now);
      musicFilter.frequency.setValueAtTime(musicFilter.frequency.value, now);
      musicFilter.frequency.exponentialRampToValueAtTime(target, now + 0.4);
    },
    play(effect: SoundEffect, count = 1, options: SoundOptions = {}) {
      if (!enabled || !ctx || !sfxBus || pausedByVisibility) return;
      if (ctx.state === 'suspended') resumeContext();
      duckMusic();

      const now = ctx.currentTime + 0.005;
      let bus: AudioNode = sfxBus;
      if (options.pan !== undefined || options.panTo !== undefined) {
        const panner = ctx.createStereoPanner();
        const pan = Math.max(-1, Math.min(1, options.pan ?? 0));
        panner.pan.setValueAtTime(pan, now);
        if (options.panTo !== undefined) {
          panner.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, options.panTo)), now + 0.25);
        }
        panner.connect(sfxBus);
        bus = panner;
      }

      const pitch = options.pitch ?? 0;
      switch (effect) {
        case 'select':
          tone(72 + pitch, now, 0.08, 'triangle', bus, 0.42 * jitter(), 79 + pitch);
          burst(now, 0.025, 'bandpass', 2200, 1400, 1.5, 0.14, bus);
          break;
        case 'pour': {
          const plops = Math.min(4, Math.max(1, count));
          for (let i = 0; i < plops; i++) {
            const when = now + i * 0.075;
            const base = 67 + i * 3 + pitch;
            tone(base, when, 0.11, 'sine', bus, 0.5 * jitter(), base - 7);
            tone(base - 24, when, 0.07, 'sine', bus, 0.28);
            burst(when, 0.035, 'bandpass', 1800 + i * 220, 600, 1.4, 0.18, bus);
          }
          break;
        }
        case 'invalid': {
          const base = 48 + pitch;
          tone(base, now, 0.14, 'triangle', bus, 0.4, base - 5);
          tone(base - 5, now + 0.09, 0.09, 'triangle', bus, 0.22, base - 1);
          break;
        }
        case 'chomp':
          tone(45, now, 0.16, 'sine', bus, 0.7 * jitter(), 36);
          burst(now, 0.14, 'bandpass', 950, 350, 1.2, 0.38, bus);
          tone(55, now + 0.09, 0.1, 'sine', bus, 0.18, 48);
          break;
        case 'jump':
          tone(55, now, 0.22, 'triangle', bus, 0.45, 79);
          burst(now, 0.18, 'highpass', 700, 3200, 0.8, 0.1, bus);
          break;
        case 'win':
          [72, 76, 79, 84].forEach((midi, i) =>
            pluck(midi, now + i * 0.11, bus, 0.48 * jitter()));
          [60, 64, 67].forEach((midi) => tone(midi, now + 0.48, 1.2, 'sine', bus, 0.16));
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
      clearDuck();
      detachGestureListeners();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
      ctx = null;
      master = null;
      compressor = null;
      musicBus = null;
      musicFilter = null;
      musicDuck = null;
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
