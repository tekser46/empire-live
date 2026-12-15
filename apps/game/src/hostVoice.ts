/**
 * How loud the host is just now, for the presenter's mouth. Read every frame by `hud/Presenter.tsx`,
 * so it is a plain object and not React state.
 *
 * With a voice recording playing, the level comes from the audio itself (an analyser on the audio element).
 * That reroutes the element through a Web Audio context, which is silent while the browser still waits for a
 * click; so the analyser is attached only once a context is seen running, and until then (and for the host's
 * remarks that are only written, and in the panel's silent preview) the mouth follows the text instead.
 */
export const hostVoice = {
  /** 0 (shut) to 1 (wide open) */
  level: 0,
  /** somebody is speaking: a recording is playing, or a written remark is on screen */
  speaking: false,
};

let analyser: AnalyserNode | undefined;
let samples: Uint8Array<ArrayBuffer> | undefined;
let attempted = false;
let recording = false;
let writtenUntil = 0;
let writtenSeed = 0;
let lastListen = 0;
/** this window takes the level from another window (the presenter's own) and must not work it out itself */
let followed = false;

function attach(audio: HTMLAudioElement): void {
  if (analyser || attempted) return;
  attempted = true;
  try {
    const context = new AudioContext();
    if (context.state !== 'running') {
      // the browser still wants a click: leave the element alone, or it would stay silent
      void context.close();
      attempted = false;
      return;
    }
    const source = context.createMediaElementSource(audio);
    analyser = context.createAnalyser();
    analyser.fftSize = 512;
    samples = new Uint8Array(analyser.fftSize);
    source.connect(analyser);
    analyser.connect(context.destination);
    // never leave the host silent: if the context is ever put to sleep, wake it
    context.addEventListener('statechange', () => context.state === 'suspended' && void context.resume());
  } catch {
    analyser = undefined;
  }
}

/** Follow one audio element: the host's voice. Returns the way to stop. */
export function watchHostAudio(audio: HTMLAudioElement): () => void {
  const on = () => {
    recording = true;
    attach(audio);
  };
  const off = () => (recording = false);
  audio.addEventListener('play', on);
  for (const name of ['ended', 'pause', 'error']) audio.addEventListener(name, off);
  return () => {
    audio.removeEventListener('play', on);
    for (const name of ['ended', 'pause', 'error']) audio.removeEventListener(name, off);
    recording = false;
  };
}

/** A remark that is only written: the mouth moves for as long as it takes to read. */
export function speakWritten(text: string): void {
  writtenUntil = performance.now() + 700 + text.length * 62;
  writtenSeed = Math.random() * 100;
}

/** Called once a frame by the presenter. */
export function listen(now: number = performance.now()): void {
  if (followed || now - lastListen < 12) return;
  lastListen = now;
  const written = now < writtenUntil;
  hostVoice.speaking = recording || written;
  let target = 0;
  if (recording && analyser && samples) {
    analyser.getByteTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) {
      const centred = (sample - 128) / 128;
      sum += centred * centred;
    }
    target = Math.min(1, Math.max(0, Math.sqrt(sum / samples.length) * 7 - 0.08));
  } else if (recording || written) {
    // no way to hear it: a syllable-like flutter, never the same twice
    const t = now / 1000 + writtenSeed;
    target = Math.min(1, Math.max(0, 0.5 + 0.32 * Math.sin(t * 11.3) + 0.22 * Math.sin(t * 5.1 + 1.7) + 0.12 * Math.sin(t * 19.7))) * (Math.sin(t * 2.3) > -0.82 ? 1 : 0.15);
  }
  // open quickly, close a little slower
  hostVoice.level += (target - hostVoice.level) * (target > hostVoice.level ? 0.55 : 0.3);
}

// ---- between windows ---------------------------------------------------------------
// The presenter can have a window of its own (`/?sunucu`), which TikTok LIVE Studio takes as a source in place of a
// camera. It never hears the host: the game window works the level out and tells it. Both windows are of one browser
// profile, which is what lets a BroadcastChannel reach across.

const CHANNEL = 'empire-host-voice';

/** The game window: tell the presenter's window how loud the host is, thirty times a second while anything is said. */
export function broadcastHostVoice(): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel(CHANNEL);
  let was = false;
  const timer = setInterval(() => {
    listen();
    const active = hostVoice.speaking || hostVoice.level > 0.004;
    if (active || was) channel.postMessage({ level: hostVoice.level, speaking: hostVoice.speaking });
    was = active;
  }, 33);
  return () => {
    clearInterval(timer);
    channel.close();
  };
}

/** The presenter's window: take the host's loudness from the game window; with none coming, the mouth closes. */
export function followHostVoice(): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  followed = true;
  const channel = new BroadcastChannel(CHANNEL);
  let last = 0;
  channel.onmessage = (event: MessageEvent<{ level?: number; speaking?: boolean }>) => {
    hostVoice.level = Math.min(1, Math.max(0, Number(event.data?.level) || 0));
    hostVoice.speaking = Boolean(event.data?.speaking);
    last = performance.now();
  };
  const timer = setInterval(() => {
    if (performance.now() - last < 400) return;
    hostVoice.speaking = false;
    hostVoice.level = hostVoice.level < 0.02 ? 0 : hostVoice.level * 0.6;
  }, 100);
  return () => {
    clearInterval(timer);
    channel.close();
    followed = false;
  };
}
