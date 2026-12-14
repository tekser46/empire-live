/** A big gift: the giver's name across the screen, a stadium's roar, and the voice that shouts it. */
import { KINGDOMS, type Fx } from '@empire/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import * as sound from '../sound';
import { live, onFx } from '../store';
import { Avatar } from './Avatar';
import { PREVIEW } from './Sound';

type Cheer = Extract<Fx, { kind: 'shout' }>;

const COLOURS = ['#ffd76a', '#ff5d73', '#5fd3ff', '#7dff9b', '#ffffff', '#ff9d3c'];
/** the same scatter every time: it only has to look like chance */
const CONFETTI = Array.from({ length: 48 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 12) * 0.17,
  drift: ((i * 29) % 160) - 80,
  colour: COLOURS[i % COLOURS.length]!,
}));

export function Shout() {
  const [cheer, setCheer] = useState<Cheer>();

  useEffect(() => {
    let hide: ReturnType<typeof setTimeout>;
    let voice: HTMLAudioElement | undefined;
    const stop = onFx((fx) => {
      if (fx.kind !== 'shout') return;
      setCheer(fx);
      clearTimeout(hide);
      hide = setTimeout(() => setCheer(undefined), fx.ms);
      // game sounds stay off in the panel's preview and for web watchers
      if (!PREVIEW && !live.snapshot?.spectator) sound.celebrate(fx.coins);
      if (!fx.audio || PREVIEW) return;
      voice?.pause();
      voice = new Audio(fx.audio);
      sound.duck('bagiris', true);
      voice.onended = voice.onerror = () => sound.duck('bagiris', false);
      // a browser that wants a click first: the host's own button asks for it
      void voice.play().catch(() => sound.duck('bagiris', false));
    });
    return () => {
      stop();
      clearTimeout(hide);
      voice?.pause();
    };
  }, []);

  if (!cheer) return null;
  const team = cheer.kingdom ? KINGDOMS[cheer.kingdom].color : '#f2c14e';
  const letters = [...cheer.name].length;
  return (
    <div key={cheer.id} className="shout" style={{ '--team': team } as CSSProperties}>
      <div className="rays" />
      {CONFETTI.map((c, i) => (
        <i key={i} className="confetti" style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: c.colour, '--drift': `${c.drift}px` } as CSSProperties} />
      ))}
      <div className="shoutcard">
        <small>DEV HEDİYE!</small>
        <Avatar user={{ nickname: cheer.name, avatarUrl: cheer.avatarUrl }} size={170} color="#ffd76a" />
        <strong style={{ fontSize: letters > 16 ? 70 : letters > 11 ? 92 : 122 }}>{cheer.name}</strong>
        <b>
          🪙 {cheer.coins.toLocaleString('tr-TR')} jeton · {cheer.gift}
        </b>
        {cheer.kingdom && <span>{KINGDOMS[cheer.kingdom].short} tribünü ayakta!</span>}
        {cheer.audio && <em>🤖 yapay zekâ sesi</em>}
      </div>
    </div>
  );
}
