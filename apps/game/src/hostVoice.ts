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
    target = Math.max(0, 0.5 + 0.32 * Math.sin(t * 11.3) + 0.22 * Math.sin(t * 5.1 + 1.7) + 0.12 * Math.sin(t * 19.7)) * (Math.sin(t * 2.3) > -0.82 ? 1 : 0.15);
  }
  // open quickly, close a little slower
  hostVoice.level += (target - hostVoice.level) * (target > hostVoice.level ? 0.55 : 0.3);
}
