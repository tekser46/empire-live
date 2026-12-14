/**
 * Every sound of the game is made here from oscillators and noise, the music included: nothing is
 * recorded and nothing borrowed, so there is no licence to keep track of.
 */
import type { KingdomId } from '@empire/shared';

let context: AudioContext | undefined;
let effects: GainNode;
let music: GainNode;
let noise: AudioBuffer;
let effectsVolume = 0;
let musicVolume = 0;
let ducked = false;

function ready(): AudioContext {
  if (context) return context;
  context = new AudioContext();
  const limiter = context.createDynamicsCompressor();
  limiter.connect(context.destination);
  effects = context.createGain();
  music = context.createGain();
  effects.gain.value = effectsVolume;
  music.gain.value = musicVolume;
  effects.connect(limiter);
  music.connect(limiter);
  noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return context;
}

/** true while the browser still waits for a click before it lets anything be heard */
export const blocked = (): boolean => context !== undefined && context.state === 'suspended';
export const unblock = (): void => void context?.resume();

export function setVolumes(forEffects: number, forMusic: number): void {
  effectsVolume = forEffects;
  musicVolume = forMusic;
  if (!forEffects && !forMusic && !context) return;
  const now = ready().currentTime;
  effects.gain.setTargetAtTime(effectsVolume, now, 0.3);
  music.gain.setTargetAtTime(ducked ? musicVolume * 0.25 : musicVolume, now, 0.3);
  runMusic(forMusic > 0);
}

/** the music steps back while the host speaks */
export function duck(on: boolean): void {
  ducked = on;
  if (context) music.gain.setTargetAtTime(on ? musicVolume * 0.25 : musicVolume, context.currentTime, 0.25);
}

/** one tone: it rises in `attack`, fades over `length`, and may slide to another pitch */
function tone(bus: GainNode, at: number, pitch: number, length: number, level: number, shape: OscillatorType = 'sine', slideTo?: number, attack = 0.008, cutoff?: number): void {
  const audio = ready();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(pitch, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let out: AudioNode = osc;
  if (cutoff) {
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    out.connect(filter);
    out = filter;
  }
  out.connect(gain).connect(bus);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** a burst of noise through a filter whose edge may sweep */
function burst(bus: GainNode, at: number, length: number, level: number, type: BiquadFilterType, from: number, to = from): void {
  const audio = ready();
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = type;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(bus);
  source.start(at, Math.random());
  source.stop(at + length + 0.05);
}

const drum = (bus: GainNode, at: number, level: number) => {
  tone(bus, at, 120, 0.45, level, 'sine', 42);
  burst(bus, at, 0.12, level * 0.5, 'lowpass', 900, 200);
};
const brass = (at: number, pitch: number, length: number, level = 0.16) => {
  for (const detune of [1, 1.006]) tone(effects, at, pitch * detune, length, level, 'sawtooth', undefined, 0.05, pitch * 5);
};

const play = (make: (now: number) => void): void => {
  if (effectsVolume <= 0) return;
  make(ready().currentTime + 0.02);
};

export const warDrums = () =>
  play((t) => {
    [0, 0.32, 0.64, 0.8, 0.96, 1.28].forEach((d, i) => drum(effects, t + d, i === 5 ? 0.9 : 0.55));
    brass(t + 1.28, 98, 1.6, 0.14);
  });
export const horn = () =>
  play((t) => {
    brass(t, 146.8, 0.9);
    brass(t + 0.85, 220, 1.5);
  });
export const fanfare = (big = false) =>
  play((t) => {
    [261.6, 329.6, 392, 523.3].forEach((pitch, i) => brass(t + i * 0.14, pitch, i === 3 ? 1.4 : 0.35, 0.13));
    if (big) {
      [392, 523.3, 659.3, 784].forEach((pitch, i) => brass(t + 0.9 + i * 0.16, pitch, i === 3 ? 2 : 0.4, 0.14));
      [0, 0.9, 1.54].forEach((d) => drum(effects, t + d, 0.8));
    }
  });
export const coins = () =>
  play((t) => {
    tone(effects, t, 1318, 0.18, 0.22, 'triangle');
    tone(effects, t + 0.08, 1760, 0.35, 0.2, 'triangle');
  });
export const sparkle = () =>
  play((t) => [880, 1108, 1318, 1760, 2217].forEach((pitch, i) => tone(effects, t + i * 0.08, pitch, 0.5, 0.14, 'sine')));
/** noise that rises and falls away: a crowd */
function swell(at: number, length: number, level: number, pitch: number): void {
  const audio = ready();
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(pitch * 0.7, at);
  filter.frequency.linearRampToValueAtTime(pitch * 1.3, at + length * 0.35);
  filter.frequency.linearRampToValueAtTime(pitch, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + length * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(effects);
  source.start(at);
  source.stop(at + length + 0.05);
}

/** a goal in a stadium: two blasts of a horn and the crowd getting up */
export const roar = () =>
  play((t) => {
    swell(t, 3.6, 0.42, 700);
    swell(t + 0.15, 3.2, 0.24, 1500);
    [0, 0.42].forEach((d) => [233, 294].forEach((pitch) => tone(effects, t + d, pitch, d ? 0.8 : 0.34, 0.13, 'sawtooth', undefined, 0.02, 2400)));
    [0, 0.42].forEach((d) => drum(effects, t + d, 0.7));
  });

export const cannon = () =>
  play((t) => {
    burst(effects, t, 1.3, 0.55, 'lowpass', 1400, 70);
    tone(effects, t, 80, 0.8, 0.5, 'sine', 28);
  });
export const clash = () =>
  play((t) => {
    const base = 1900 + Math.random() * 900;
    for (const partial of [1, 1.41, 2.23]) tone(effects, t, base * partial, 0.12 + Math.random() * 0.1, 0.03, 'square', undefined, 0.002);
    burst(effects, t, 0.08, 0.14, 'highpass', 4200);
  });

// ---- the music ---------------------------------------------------------------------

/** the leading state colours the music: its mode (in semitones above the home note), pace and voice */
interface Theme {
  root: number;
  steps: number[];
  bpm: number;
  voice: OscillatorType;
}
const HICAZ = [0, 1, 4, 5, 7, 8, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const THEMES: Record<KingdomId, Theme> = {
  turk: { root: 146.8, steps: HICAZ, bpm: 72, voice: 'triangle' },
  kurdistan: { root: 164.8, steps: [0, 1, 3, 5, 7, 8, 10], bpm: 84, voice: 'triangle' },
  irak: { root: 146.8, steps: [0, 1.5, 3, 5, 7, 8, 10], bpm: 66, voice: 'triangle' },
  iran: { root: 138.6, steps: [0, 1, 4, 5, 7, 8, 11], bpm: 64, voice: 'triangle' },
  rus: { root: 130.8, steps: [0, 2, 3, 5, 7, 8, 11], bpm: 60, voice: 'sawtooth' },
  lehistan: { root: 146.8, steps: [0, 2, 3, 5, 7, 9, 10], bpm: 80, voice: 'square' },
  alman: { root: 130.8, steps: MINOR, bpm: 66, voice: 'sawtooth' },
  fransa: { root: 146.8, steps: [0, 2, 4, 5, 7, 9, 11], bpm: 76, voice: 'triangle' },
  ingiliz: { root: 155.6, steps: [0, 2, 4, 5, 7, 9, 10], bpm: 70, voice: 'square' },
  arap: { root: 130.8, steps: HICAZ, bpm: 62, voice: 'triangle' },
};

let theme = THEMES.turk;
let scale: number[] = [];
const tune = (to: Theme) => {
  theme = to;
  // an octave and a half of the mode to wander in
  scale = [0, 1].flatMap((octave) => to.steps.map((step) => to.root * 2 ** ((step + 12 * octave) / 12))).slice(0, 11);
};
tune(theme);

export const setLeader = (leader: KingdomId): void => tune(THEMES[leader] ?? THEMES.turk);

let timer: ReturnType<typeof setInterval> | undefined;
let beat = 0;
let nextAt = 0;
let step = 4;

function runMusic(on: boolean): void {
  if (!on) {
    clearInterval(timer);
    timer = undefined;
    return;
  }
  if (timer) return;
  nextAt = ready().currentTime + 0.1;
  timer = setInterval(() => {
    const audio = ready();
    // a tab left asleep must not wake to a heap of old notes
    if (nextAt < audio.currentTime) nextAt = audio.currentTime + 0.05;
    while (nextAt < audio.currentTime + 0.5) {
      compose(nextAt, beat++);
      nextAt += 60 / theme.bpm;
    }
  }, 120);
}

/** Phrases of eight beats: a held ground note, a soft drum, and a plucked line that wanders and rests. */
function compose(at: number, n: number): void {
  const beatLength = 60 / theme.bpm;
  const inPhrase = n % 8;
  const phrase = Math.floor(n / 8);
  if (inPhrase === 0) {
    const ground = (theme.root / 2) * [1, 1, 4 / 3, 3 / 2][phrase % 4]!;
    for (const [ratio, level] of [[1, 0.16], [1.5, 0.07], [2, 0.05]] as const)
      tone(music, at, ground * ratio, beatLength * 8.4, level, 'sawtooth', undefined, beatLength * 2, 420);
  }
  if (inPhrase % 4 === 0) drum(music, at, 0.22);
  else if (inPhrase % 4 === 3) drum(music, at + beatLength / 2, 0.1);
  // every other phrase the tune is silent: room for the game's own sounds and the host
  if (phrase % 4 === 3) return;
  for (const half of [0, beatLength / 2]) {
    if (Math.random() < (half ? 0.65 : 0.3)) continue;
    step = Math.max(0, Math.min(scale.length - 1, step + Math.floor(Math.random() * 5) - 2));
    if (inPhrase === 7) step = 0; // every phrase comes home
    const pitch = scale[step]! * 2;
    const soft = theme.voice === 'triangle';
    tone(music, at + half, pitch, 0.9, soft ? 0.12 : 0.06, theme.voice, undefined, 0.006, soft ? undefined : 1500);
    tone(music, at + half, pitch * 2, 0.3, 0.025, 'sine', undefined, 0.004);
  }
}
