/**
 * Lowers the game's sounds while the streamer talks. The microphone is only listened to here, in the
 * panel's window: nothing is recorded, and all that leaves it is "talking" or "not".
 */
import { useEffect, useRef, useState } from 'react';

const STORE = 'panel-mikrofon-esik';
/** quiet this long means the sentence is over */
const HUSH_MS = 1200;

/** runs beside the audio itself, so that a panel in the background is not slowed down */
const METER = `registerProcessor('loudness', class extends AudioWorkletProcessor {
  sum = 0; count = 0;
  process(inputs) {
    for (const v of inputs[0][0] ?? []) { this.sum += v * v; this.count++; }
    if (this.count >= 4800) { this.port.postMessage(this.sum / this.count); this.sum = 0; this.count = 0; }
    return true;
  }
});`;

export interface Mic {
  on: boolean;
  toggle(): void;
  /** 0..100, from silence to the loudest */
  level: number;
  talking: boolean;
  threshold: number;
  setThreshold(value: number): void;
  error: string;
}

export function useMic(tell: (talking: boolean) => void): Mic {
  const [on, setOn] = useState(false);
  const [threshold, setThreshold] = useState(() => Number(localStorage.getItem(STORE)) || 40);
  const [level, setLevel] = useState(0);
  const [talking, setTalking] = useState(false);
  const [error, setError] = useState('');
  const limit = useRef(threshold);
  limit.current = threshold;
  const say = useRef(tell);
  say.current = tell;

  useEffect(() => localStorage.setItem(STORE, String(threshold)), [threshold]);

  useEffect(() => {
    if (!on) return;
    let over = false;
    let stop = () => {};
    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
        const context = new AudioContext();
        const release = () => {
          stream.getTracks().forEach((track) => track.stop());
          void context.close();
        };
        const source = URL.createObjectURL(new Blob([METER], { type: 'text/javascript' }));
        await context.audioWorklet.addModule(source);
        URL.revokeObjectURL(source);
        if (over) return release();
        const meter = new AudioWorkletNode(context, 'loudness');
        const mute = context.createGain();
        mute.gain.value = 0;
        context.createMediaStreamSource(stream).connect(meter).connect(mute).connect(context.destination);
        let heard = 0;
        let told = 0;
        let speaking = false;
        meter.port.onmessage = ({ data }) => {
          // decibels from -60, stretched to 0..100
          const loud = Math.max(0, Math.min(100, Math.round((10 * Math.log10(data || 1e-9) + 60) / 0.6)));
          setLevel(loud);
          const now = Date.now();
          if (loud >= limit.current) heard = now;
          const next = now - heard < HUSH_MS;
          // said again while it lasts, so that a screen that missed it catches up
          if (next === speaking && !(next && now - told > 2000)) return;
          speaking = next;
          told = now;
          setTalking(next);
          say.current(next);
        };
        stop = () => {
          meter.port.onmessage = null;
          release();
          if (speaking) say.current(false);
        };
      } catch {
        setError('Mikrofona ulaşılamadı: tarayıcıda bu sayfaya mikrofon izni verin.');
        setOn(false);
      }
    })();
    return () => {
      over = true;
      stop();
      setLevel(0);
      setTalking(false);
    };
  }, [on]);

  return {
    on,
    toggle: () => {
      setError('');
      setOn((was) => !was);
    },
    level,
    talking,
    threshold,
    setThreshold,
    error,
  };
}
