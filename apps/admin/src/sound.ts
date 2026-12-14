/** A short beep in the panel: low for somebody who wrote what they should not, high for a big gift. */
import type { AdminState } from '@empire/shared';
import { useEffect, useRef, useState } from 'react';

const KEY = 'panel-ses';
/** gifts from this many coins are worth a sound */
export const LOUD_GIFT = 100;

let audio: AudioContext | undefined;

function beep(tones: number[]): void {
  audio ??= new AudioContext();
  void audio.resume();
  tones.forEach((tone, i) => {
    const start = audio!.currentTime + i * 0.16;
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = tone;
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
    osc.connect(gain).connect(audio!.destination);
    osc.start(start);
    osc.stop(start + 0.16);
  });
}

export function useAlertSound(admin: AdminState | undefined): [boolean, () => void] {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) === '1');
  const seen = useRef<{ flag: number; gift: number }>(undefined);
  useEffect(() => {
    if (!admin?.flagged || !admin.thanks) return;
    const flag = Math.max(0, ...admin.flagged.map((f) => f.at));
    const gift = Math.max(0, ...admin.thanks.filter((t) => t.coins >= LOUD_GIFT).map((t) => t.at));
    // nothing is sounded for what was already there when the panel opened
    if (seen.current && on) {
      if (flag > seen.current.flag) beep([330, 220]);
      else if (gift > seen.current.gift) beep([660, 880]);
    }
    seen.current = { flag, gift };
  }, [admin, on]);
  const toggle = () => {
    localStorage.setItem(KEY, on ? '0' : '1');
    setOn(!on);
    // a browser lets sound start only from a click
    if (!on) beep([660]);
  };
  return [on, toggle];
}
