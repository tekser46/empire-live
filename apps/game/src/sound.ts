/**
 * The game's sounds. The music, the guns, blades, horns, fireworks and crowds are recordings that are
 * free to use commercially (assets/sounds/CREDITS.md); the fanfares, coins and drums, and the stand-ins
 * while a recording is still on its way, are made here from oscillators and noise.
 */
import type { KingdomId } from '@empire/shared';

let context: AudioContext | undefined;
let effects: GainNode;
let music: GainNode;
let noise: AudioBuffer;
let effectsVolume = 0;
let musicVolume = 0;
/** who is talking just now: the host, a shouted name, the streamer */
const talking = new Set<string>();
const musicLevel = () => musicVolume * (talking.size ? 0.18 : 1);
const effectsLevel = () => effectsVolume * (talking.size ? 0.55 : 1);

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
export const unblock = (): void => {
  void context?.resume();
  if (playing?.element.paused) void playing.element.play().catch(() => {});
};

export function setVolumes(forEffects: number, forMusic: number): void {
  effectsVolume = forEffects;
  musicVolume = forMusic;
  if (!forEffects && !forMusic && !context) return;
  const now = ready().currentTime;
  effects.gain.setTargetAtTime(effectsLevel(), now, 0.3);
  music.gain.setTargetAtTime(musicLevel(), now, 0.3);
  if (forEffects > 0) RECORDINGS.forEach(load);
  else stopArmy();
  runMusic();
}

/** The music steps far back, and the din a little, while anybody speaks: quickly down, gently up. */
export function duck(who: 'spiker' | 'bagiris' | 'yayinci', on: boolean): void {
  if (on) talking.add(who);
  else talking.delete(who);
  if (!context) return;
  const ease = on ? 0.12 : 0.5;
  music.gain.setTargetAtTime(musicLevel(), context.currentTime, ease);
  effects.gain.setTargetAtTime(effectsLevel(), context.currentTime, ease);
}

// ---- recordings --------------------------------------------------------------------

const numbered = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}-${i + 1}.ogg`);
const CANNONS = numbered('cannon', 5);
const FIREWORKS = numbered('firework', 6);
const CLASHES = numbered('clash', 6);
const HORNS = 'war-horns.mp3';
const ARMY = 'army.ogg';
/** a crowd: the file, where it starts to roar, and how long it is left to */
const CHEERS = [
  { file: 'cheer-short.mp3', from: 4.5, length: 5, level: 0.45 },
  { file: 'cheer.mp3', from: 5, length: 8, level: 0.75 },
  { file: 'cheer-big.mp3', from: 4.5, length: 13, level: 0.85 },
];
const RECORDINGS = [...CANNONS, ...FIREWORKS, ...CLASHES, HORNS, ARMY, ...CHEERS.map((c) => c.file)];
const any = (files: string[]) => files[Math.floor(Math.random() * files.length)]!;

const buffers = new Map<string, AudioBuffer>();
const asked = new Set<string>();
/** the decoded recording, or nothing while it is on its way (asked for only once) */
function load(file: string): AudioBuffer | undefined {
  if (!asked.has(file)) {
    asked.add(file);
    void fetch(`/sounds/${file}`)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status)))))
      .then((data) => ready().decodeAudioData(data))
      .then((buffer) => void buffers.set(file, buffer))
      .catch(() => console.warn(`ses yüklenemedi: ${file}`));
  }
  return buffers.get(file);
}

interface Cut {
  at: number;
  level: number;
  /** seconds into the recording */
  from?: number;
  length?: number;
  rate?: number;
  /** after the first moment it falls to this share, to leave room for the voice */
  hush?: number;
}

/** plays a piece of a recording; false while it is not there yet */
function sample(file: string, { at, level, from = 0, length, rate = 1, hush }: Cut): boolean {
  const buffer = load(file);
  if (!buffer) return false;
  const audio = ready();
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const seconds = Math.min(length ?? buffer.duration, buffer.duration - from);
  const last = level * (hush ?? 1);
  gain.gain.setValueAtTime(level, at);
  if (hush && seconds > 3) {
    gain.gain.setValueAtTime(level, at + 1.5);
    gain.gain.linearRampToValueAtTime(last, at + 2.5);
  }
  gain.gain.setValueAtTime(last, at + Math.max(0, seconds - Math.min(1, seconds / 4)));
  gain.gain.linearRampToValueAtTime(0.0001, at + seconds);
  source.connect(gain).connect(effects);
  source.start(at, from, seconds);
  return true;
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
  // nothing is queued for a browser that is still waiting: it would all burst out at the first click
  if (effectsVolume <= 0 || blocked()) return;
  make(ready().currentTime + 0.02);
};

export const warDrums = () =>
  play((t) => {
    [0, 0.32, 0.64, 0.8, 0.96, 1.28].forEach((d, i) => drum(effects, t + d, i === 5 ? 0.9 : 0.55));
    if (!sample(HORNS, { at: t + 0.6, from: 23.8, length: 3.8, level: 0.55 })) brass(t + 1.28, 98, 1.6, 0.14);
  });
export const horn = () =>
  play((t) => {
    if (sample(HORNS, { at: t, from: 34.3, length: 4.6, level: 0.55 })) return;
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
export const cannon = () =>
  play((t) => {
    if (sample(any(CANNONS), { at: t, level: 0.6, rate: 0.82 + Math.random() * 0.2 })) return;
    burst(effects, t, 1.3, 0.55, 'lowpass', 1400, 70);
    tone(effects, t, 80, 0.8, 0.5, 'sine', 28);
  });
export const clash = () =>
  play((t) => {
    if (sample(any(CLASHES), { at: t, level: 0.14, rate: 0.9 + Math.random() * 0.25 })) return;
    const base = 1900 + Math.random() * 900;
    for (const partial of [1, 1.41, 2.23]) tone(effects, t, base * partial, 0.12 + Math.random() * 0.1, 0.03, 'square', undefined, 0.002);
    burst(effects, t, 0.08, 0.14, 'highpass', 4200);
  });
export const fireworks = (count: number) =>
  play((t) => {
    for (let i = 0; i < count; i++) sample(any(FIREWORKS), { at: t + i * 0.3 + Math.random() * 0.15, level: 0.6, rate: 0.9 + Math.random() * 0.2 });
  });

/** noise that rises and falls away: the crowd until the recording is there */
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

let cheeringUntil = 0;
let cheeringSize = 0;
/** a crowd getting up: 0 a little, 1 loudly, 2 the whole stadium. A smaller one never talks over a bigger. */
export const cheer = (size: 0 | 1 | 2) =>
  play((t) => {
    if (t < cheeringUntil && size <= cheeringSize) return;
    const { file, from, length, level } = CHEERS[size]!;
    cheeringUntil = t + length;
    cheeringSize = size;
    if (!sample(file, { at: t, from, length, level, hush: 0.5 })) swell(t, 3.4, 0.35, 800);
  });

/** a goal in a stadium, for a big gift: two blasts, drums, the crowd and fireworks */
export const celebrate = (coins: number): void => {
  const huge = coins >= 1000;
  cheer(huge ? 2 : 1);
  fireworks(huge ? 4 : 2);
  play((t) => {
    [0, 0.42].forEach((d) => [233, 294].forEach((pitch) => tone(effects, t + d, pitch, d ? 0.8 : 0.34, 0.13, 'sawtooth', undefined, 0.02, 2400)));
    [0, 0.42].forEach((d) => drum(effects, t + d, 0.7));
  });
};

// ---- an army at the walls -----------------------------------------------------------

let army: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
let atWar = false;
let warEnds: ReturnType<typeof setTimeout> | undefined;

function stopArmy(): void {
  if (!army || !context) return;
  army.gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.6);
  army.source.stop(context.currentTime + 3);
  army = undefined;
}

/** Told again and again whether walls are being fought over: the shouting of men, and war music. */
export function siege(on: boolean): void {
  if (on) {
    clearTimeout(warEnds);
    warEnds = undefined;
    if (!atWar) {
      atWar = true;
      runMusic();
    }
    const buffer = effectsVolume > 0 && !blocked() ? load(ARMY) : undefined;
    if (army || !buffer) return;
    const audio = ready();
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.setTargetAtTime(0.28, audio.currentTime, 1);
    source.connect(gain).connect(effects);
    source.start();
    army = { source, gain };
    return;
  }
  stopArmy();
  // the war music stays a while, so that a lull does not flip the tune back and forth
  if (atWar && !warEnds)
    warEnds = setTimeout(() => {
      warEnds = undefined;
      atWar = false;
      runMusic();
    }, 20_000);
}

// ---- the music ---------------------------------------------------------------------

const BATTLE = 'music-battle.mp3';
/** heard only until somebody leads */
const CALM = ['music-inn.mp3', 'music-bard.mp3'];
/** the leading state's own tune */
const THEMES: Record<KingdomId, string> = {
  turk: 'theme-turk.ogg',
  kurdistan: 'theme-kurdistan.mp3',
  irak: 'theme-irak.mp3',
  iran: 'theme-iran.mp3',
  arap: 'theme-arap.mp3',
  rus: 'theme-rus.mp3',
  lehistan: 'theme-lehistan.ogg',
  alman: 'theme-alman.ogg',
  fransa: 'theme-fransa.mp3',
  ingiliz: 'theme-ingiliz.mp3',
};
/** the recordings differ in loudness, and some end in silence: how loud each is played, and where it starts over */
const TRACKS: Record<string, { level: number; end?: number }> = {
  'music-inn.mp3': { level: 0.5 },
  'music-bard.mp3': { level: 0.6 },
  [BATTLE]: { level: 0.42, end: 69 },
  'theme-turk.ogg': { level: 0.38, end: 138.5 },
  'theme-kurdistan.mp3': { level: 0.65 },
  'theme-irak.mp3': { level: 0.35, end: 165 },
  'theme-iran.mp3': { level: 0.79, end: 154 },
  'theme-arap.mp3': { level: 0.24 },
  'theme-rus.mp3': { level: 0.45, end: 59 },
  'theme-lehistan.ogg': { level: 0.49, end: 334 },
  'theme-alman.ogg': { level: 0.52, end: 216 },
  'theme-fransa.mp3': { level: 0.41 },
  'theme-ingiliz.mp3': { level: 0.3 },
};
/** a new leader's tune waits this long: two states trading places must not flip it back and forth */
const LEADER_SETTLES_MS = 20_000;

interface Deck {
  element: HTMLAudioElement;
  gain: GainNode;
  level: number;
}
const decks = new Map<string, Deck>();
let playing: Deck | undefined;
let calm = 0;
let leading: KingdomId | undefined;
let leaderWait: ReturnType<typeof setTimeout> | undefined;

/** `undefined` while nobody has any power yet: the quiet tunes play */
export function setLeader(leader: KingdomId | undefined): void {
  clearTimeout(leaderWait);
  if (leader === leading) return;
  const take = () => {
    leading = leader;
    runMusic();
  };
  if (leading && leader) leaderWait = setTimeout(take, LEADER_SETTLES_MS);
  else take();
}

function deck(file: string): Deck {
  let found = decks.get(file);
  if (found) return found;
  const element = new Audio(`/sounds/${file}`);
  const gain = ready().createGain();
  gain.gain.value = 0;
  ready().createMediaElementSource(element).connect(gain).connect(music);
  const { level, end } = TRACKS[file]!;
  if (CALM.includes(file)) {
    // the two quiet tunes take turns
    element.onended = () => {
      calm++;
      runMusic();
    };
  } else {
    element.loop = true;
    if (end)
      element.ontimeupdate = () => {
        if (element.currentTime > end) element.currentTime = 0;
      };
  }
  decks.set(file, (found = { element, gain, level }));
  return found;
}

/** Puts on the tune that fits, fading from the one before. */
function runMusic(): void {
  if (!context) return;
  const file = atWar ? BATTLE : leading ? THEMES[leading] : CALM[calm % CALM.length]!;
  const next = musicVolume > 0 ? deck(file) : undefined;
  const now = context.currentTime;
  if (playing && playing !== next) {
    const old = playing;
    old.gain.gain.setTargetAtTime(0, now, 0.5);
    setTimeout(() => {
      if (playing !== old) old.element.pause();
    }, 2500);
  }
  if (next && playing !== next) {
    if (atWar) next.element.currentTime = 0;
    next.gain.gain.setTargetAtTime(next.level, now, 0.8);
  }
  playing = next;
  if (next && (next.element.paused || next.element.ended)) void next.element.play().catch(() => {});
}
