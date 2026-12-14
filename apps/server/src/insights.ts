/** What the panel's overview shows: the broadcast minute by minute, and the gifts not yet thanked for. */
import type { ActivityMinute, LiveEvent, PendingThanks } from '@empire/shared';

const MINUTE = 60_000;
const KEPT_MINUTES = 60;
const KEPT_THANKS = 40;

const empty = (t: number): ActivityMinute => ({ t, coins: 0, likes: 0, comments: 0, follows: 0, shares: 0 });
const whole = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

export function createInsights(now: () => number = Date.now) {
  const minutes = new Map<number, ActivityMinute>();
  let pending: (PendingThanks & { counts: Record<string, number> })[] = [];
  let last: number | undefined;
  const minuteNow = () => Math.floor(now() / MINUTE) * MINUTE;

  return {
    add(event: LiveEvent): void {
      last = now();
      const key = minuteNow();
      let minute = minutes.get(key);
      if (!minute) {
        minutes.set(key, (minute = empty(key)));
        for (const old of minutes.keys()) if (old <= key - KEPT_MINUTES * MINUTE) minutes.delete(old);
      }
      if (event.type === 'like') minute.likes += whole(event.count);
      else if (event.type === 'comment') minute.comments += 1;
      else if (event.type === 'follow') minute.follows += 1;
      else if (event.type === 'share') minute.shares += 1;
      else if (event.type === 'gift') {
        const count = whole(event.count);
        const coins = whole(event.coins) * count;
        minute.coins += coins;
        // one line for each giver, however many times they give before being thanked
        const userId = event.user.userId;
        const before = pending.find((p) => p.userId === userId);
        const counts = { ...before?.counts };
        counts[event.giftName] = (counts[event.giftName] ?? 0) + count;
        const entry = {
          userId,
          nickname: String(event.user.nickname || event.user.uniqueId || userId).slice(0, 40),
          gifts: Object.entries(counts).map(([name, n]) => `${n}× ${name}`).join(', '),
          coins: (before?.coins ?? 0) + coins,
          at: last,
          counts,
        };
        pending = [entry, ...pending.filter((p) => p !== before)].slice(0, KEPT_THANKS);
      }
    },
    /** the last `count` minutes, the running one last; quiet ones are zeros */
    activity(count = 30): ActivityMinute[] {
      const end = minuteNow();
      return Array.from({ length: count }, (_, i) => {
        const t = end - (count - 1 - i) * MINUTE;
        return { ...(minutes.get(t) ?? empty(t)) };
      });
    },
    thanks: (): PendingThanks[] => pending.map(({ counts: _counts, ...entry }) => entry),
    thanked(userId: string): void {
      pending = pending.filter((p) => p.userId !== userId);
    },
    /** a new broadcast begins with nobody waiting */
    reset(): void {
      pending = [];
    },
    lastEventAt: () => last,
  };
}
