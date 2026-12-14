/** Which sound goes with what happens. Silent for web watchers and in the panel's preview. */
import { SCREEN_DEFAULTS, type Fx } from '@empire/shared';
import { useEffect, useState } from 'react';
import * as sound from '../sound';
import { live, onFx, useSnapshot } from '../store';

export const PREVIEW = new URLSearchParams(window.location.search).has('onizleme');

/** every gift is celebrated, the bigger the louder */
function gift(effect: Extract<Fx, { kind: 'gift' }>['effect']): void {
  if (effect === 'universe' || effect === 'lion') {
    sound.fanfare(true);
    sound.cheer(2);
    sound.fireworks(7);
  } else if (effect === 'galaxy') {
    sound.sparkle();
    sound.cheer(1);
    sound.fireworks(3);
  } else {
    sound.coins();
    if (effect !== 'hearts') return;
    sound.cheer(0);
    sound.fireworks(1);
  }
}

function heard(fx: Fx): void {
  if (fx.kind === 'war' && fx.war !== 'relief' && !fx.joins) sound.warDrums();
  else if (fx.kind === 'battle' && fx.war !== 'relief') {
    if (fx.winner !== fx.attacker) return sound.horn();
    sound.fanfare(fx.conquered);
    if (fx.conquered) sound.fireworks(4);
  } else if (fx.kind === 'gift') gift(fx.effect);
  else if (fx.kind === 'likegoal') {
    sound.fanfare();
    sound.cheer(0);
  } else if (fx.kind === 'levelup' || fx.kind === 'throne') sound.fanfare();
  else if (fx.kind === 'finale') {
    sound.fanfare(true);
    sound.cheer(2);
    sound.fireworks(9);
  } else if (fx.kind === 'warhour') {
    sound.horn();
    if (fx.phase === 'start') sound.warDrums();
  }
}

export function Sound() {
  const watching = useSnapshot((s) => s?.spectator ?? false);
  const effects = useSnapshot((s) => (s ? (s.screen?.effects ?? SCREEN_DEFAULTS.effects) : 0));
  const music = useSnapshot((s) => (s ? (s.screen?.music ?? SCREEN_DEFAULTS.music) : 0));
  // the state on top, once it has any power at all
  const leader = useSnapshot((s) => {
    // the top of the ranking as the screen shows it
    const top = s?.kingdoms.reduce((best, k) => (k.power > best.power ? k : best));
    return top && top.power > 0 ? top.id : undefined;
  });
  const [waiting, setWaiting] = useState(false);
  const silent = watching || PREVIEW;

  useEffect(() => {
    sound.setLeader(leader);
  }, [leader]);

  useEffect(() => {
    sound.setVolumes(silent ? 0 : effects, silent ? 0 : music);
  }, [effects, music, silent]);

  useEffect(() => {
    if (silent) return;
    let coinAt = 0;
    let hushed: ReturnType<typeof setTimeout>;
    const stop = onFx((fx) => {
      if (fx.kind === 'talking') {
        sound.duck('yayinci', fx.on);
        clearTimeout(hushed);
        // the panel repeats itself while it lasts: silence from it means it is over
        if (fx.on) hushed = setTimeout(() => sound.duck('yayinci', false), 5000);
        return;
      }
      // a flood of roses is one jingle, not fifty
      if (fx.kind === 'gift' && fx.effect !== 'universe' && fx.effect !== 'lion') {
        if (Date.now() - coinAt < 500) return;
        coinAt = Date.now();
      }
      heard(fx);
    });
    // the noise of the walls: blades while men fight, guns while there are any
    let n = 0;
    const battle = setInterval(() => {
      const sieges = live.snapshot?.wars.filter((w) => w.phase === 'battle') ?? [];
      n++;
      setWaiting(sound.blocked());
      sound.siege(sieges.length > 0);
      if (!sieges.length) return;
      if (Math.random() < 0.55) sound.clash();
      if (n % 4 === 0 && sieges.some((w) => w.army.cannon >= 1 && w.walls > 0)) sound.cannon();
    }, 650);
    window.addEventListener('pointerdown', sound.unblock);
    return () => {
      stop();
      clearTimeout(hushed);
      sound.duck('yayinci', false);
      clearInterval(battle);
      sound.siege(false);
      window.removeEventListener('pointerdown', sound.unblock);
      sound.setVolumes(0, 0);
    };
  }, [silent]);

  if (!waiting || silent || (!effects && !music)) return null;
  return (
    <button className="unmute sounds" onClick={() => sound.unblock()}>
      🔊 Oyun sesini aç
    </button>
  );
}
