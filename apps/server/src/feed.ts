/** What viewers have just done, for the panel: so the streamer can answer them, and put one out. */
import type { FeedEntry, FlagKind, LiveEvent } from '@empire/shared';

const KEPT = 80;
/** one viewer's likes within this time are shown as one line */
const GATHER_MS = 15_000;

export function createFeed(now: () => number = Date.now) {
  let entries: (FeedEntry & { likes?: number })[] = [];
  let next = 0;

  return {
    add(event: LiveEvent, flag?: FlagKind): void {
      // arrivals are too many to be worth a line each
      if (event.type === 'join') return;
      const userId = event.user.userId;
      const nickname = String(event.user.nickname || event.user.uniqueId || userId).slice(0, 40);
      const t = now();
      let likes: number | undefined;
      let text = '';
      if (event.type === 'like') {
        const last = entries.find((e) => e.userId === userId && e.type === 'like' && t - e.ts < GATHER_MS);
        likes = (last?.likes ?? 0) + (Number(event.count) || 0);
        text = `${likes} beğeni`;
        if (last) return void Object.assign(last, { likes, text });
      } else if (event.type === 'comment') text = String(event.text).slice(0, 120);
      else if (event.type === 'gift') text = `${event.count}× ${event.giftName} · ${(event.coins * event.count).toLocaleString('tr-TR')} jeton`;
      else text = event.type === 'follow' ? 'takip etti' : 'yayını paylaştı';
      entries.unshift({ id: ++next, ts: t, userId, nickname, type: event.type, text, likes, flag });
      entries.length = Math.min(entries.length, KEPT);
    },
    /** the lines of one who has been put out */
    drop(userId: string): void {
      entries = entries.filter((e) => e.userId !== userId);
    },
    list: (count = 50): FeedEntry[] => entries.slice(0, count).map(({ likes: _likes, ...entry }) => entry),
  };
}
