/**
 * A big gift is celebrated: the giver's name fills the screen and the synthetic voice shouts it like an
 * excited commentator, in the game's own words (no football cries). One at a time, so that no two voices run over each other.
 */
import { foulness } from '@empire/game-engine';
import { KINGDOMS, type Fx, type KingdomId, type ShoutSettings } from '@empire/shared';
import type { Voice } from './voice';

export interface BigGift {
  userId: string;
  /** as the game shows it: offensive names are already hidden */
  nickname: string;
  avatarUrl?: string;
  kingdom?: KingdomId;
  coins: number;
  gift: string;
}

type ShoutFx = Extract<Fx, { kind: 'shout' }>;

export interface ShouterOptions {
  settings(): ShoutSettings;
  voice: Voice;
  publish(fx: ShoutFx): void;
  /** nobody else should speak for this long */
  hold(ms: number): void;
  now?: () => number;
}

/** thanks, shouted: none of them asks for more */
const CRIES: ((name: string, state: string) => string)[] = [
  (name) => `Vay vay vay! ${name}! ${name}! Saray ayağa kalktı!`,
  (name) => `Aman aman aman! ${name}! Bu nasıl bir destek böyle!`,
  (name, state) => `Ve ${name} meydana çıkıyor! ${state} coşuyor!`,
  (name) => `İnanılmaz! ${name}! Meydan inliyor!`,
];
const SHOWN_MS = 6000;
/** longer than this and the name goes up without the voice */
const RENDER_MS = 9000;
const QUEUED = 8;

/** The part of a name a voice can say; nothing for one that should not be said aloud. */
export function sayable(nickname: string): string | undefined {
  if (nickname === 'Gizli Yurttaş' || foulness(nickname)) return undefined;
  const clean = nickname.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  return /\p{L}/u.test(clean) ? clean : undefined;
}

export function createShouter(options: ShouterOptions) {
  const queue: BigGift[] = [];
  let busy = false;
  let cry = 0;
  let id = -1_000_000;

  async function next(): Promise<void> {
    if (busy) return;
    const gift = queue.shift();
    if (!gift) return;
    busy = true;
    let spoken: Awaited<ReturnType<Voice['render']>>;
    if (options.settings().voice) {
      const state = gift.kingdom ? KINGDOMS[gift.kingdom].short : 'Meydan';
      const text = CRIES[cry++ % CRIES.length]!(sayable(gift.nickname) ?? 'Gizli bir yurttaş', state);
      // nothing else starts talking while the voice is being made
      options.hold(RENDER_MS);
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<undefined>((resolve) => (timer = setTimeout(() => resolve(undefined), RENDER_MS)));
      spoken = await Promise.race([options.voice.render(text, 'shout').catch(() => undefined), late]);
      clearTimeout(timer);
    }
    const ms = Math.max(SHOWN_MS, spoken?.seconds ? Math.round(spoken.seconds * 1000) + 1500 : 0);
    options.hold(ms);
    options.publish({
      kind: 'shout',
      id: id--,
      ts: (options.now ?? Date.now)(),
      name: gift.nickname,
      avatarUrl: gift.avatarUrl,
      kingdom: gift.kingdom,
      coins: gift.coins,
      gift: gift.gift.slice(0, 40),
      audio: spoken?.url,
      ms,
    });
    // the pause between two shouts never keeps a stopping server alive
    setTimeout(() => {
      busy = false;
      void next();
    }, ms).unref();
  }

  return {
    /** `trial`: asked for from the panel, whatever the settings say about size */
    add(gift: BigGift, trial = false): void {
      const settings = options.settings();
      if (!trial && (!settings.on || !(gift.coins >= settings.coins))) return;
      // somebody still waiting is not queued twice
      const waiting = queue.find((q) => q.userId === gift.userId);
      if (waiting) return void (waiting.coins += gift.coins);
      queue.push({ ...gift });
      if (queue.length > QUEUED) queue.shift();
      void next();
    },
  };
}
