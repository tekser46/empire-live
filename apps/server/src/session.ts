/**
 * One broadcast, counted: what came in, who gave the most, and the earlier broadcasts to compare with.
 * The game's own month runs on regardless; this only watches what passes.
 */
import type { LiveEvent, StreamStats, Supporter, Supporters } from '@empire/shared';

interface Giver {
  coins: number;
  likes: number;
}

export interface SessionData {
  stats: StreamStats;
  viewers: Record<string, Giver>;
  /** earlier broadcasts, newest first */
  history: StreamStats[];
}

/** how many earlier broadcasts are kept, and how many names are shown */
const KEPT = 30;
const TOP = 3;

const fresh = (at: number): StreamStats => ({ startedAt: at, likes: 0, follows: 0, shares: 0, comments: 0, gifts: 0, coins: 0, viewers: 0, peak: 0 });

/** How a viewer is shown; nothing for one the game does not know (or has banned). */
export type Lookup = (id: string) => { nickname: string; avatarUrl?: string } | undefined;

export function createSession(saved: SessionData | undefined, lookup: Lookup, now: () => number = Date.now) {
  let stats = saved?.stats ?? fresh(now());
  let history = saved?.history ?? [];
  const viewers = new Map(Object.entries(saved?.viewers ?? {}));
  const followed = new Set<string>();
  let ranked: Supporters | undefined;
  let rankedAt = 0;

  const best = (by: keyof Giver): Supporter[] => {
    const found: Supporter[] = [];
    for (const [id, giver] of [...viewers].filter(([, g]) => g[by] > 0).sort((a, b) => b[1][by] - a[1][by])) {
      const who = lookup(id);
      if (who) found.push({ id, nickname: who.nickname, avatarUrl: who.avatarUrl, value: giver[by] });
      if (found.length === TOP) break;
    }
    return found;
  };

  return {
    add(event: LiveEvent): void {
      const id = event.user.userId;
      // somebody the game does not keep (banned) is not counted either
      if (!lookup(id)) return;
      let giver = viewers.get(id);
      if (!giver) {
        viewers.set(id, (giver = { coins: 0, likes: 0 }));
        stats.viewers++;
      }
      const whole = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
      if (event.type === 'like') {
        giver.likes += whole(event.count);
        stats.likes += whole(event.count);
      } else if (event.type === 'gift') {
        const count = whole(event.count);
        const coins = whole(event.coins) * count;
        stats.gifts += count;
        stats.coins += coins;
        giver.coins += coins;
      } else if (event.type === 'follow') {
        if (!followed.has(id)) stats.follows++;
        followed.add(id);
      } else if (event.type === 'share') stats.shares++;
      else if (event.type === 'comment') stats.comments++;
    },
    /** how many are watching, when TikTok says */
    watching(count: number): void {
      if (Number.isFinite(count)) stats.peak = Math.max(stats.peak, Math.floor(count));
    },
    /** Sorted afresh at most once a second: it goes out with every picture of the game. */
    top(): Supporters {
      if (!ranked || now() - rankedAt >= 1000) {
        ranked = { gifts: best('coins'), likes: best('likes') };
        rankedAt = now();
      }
      return ranked;
    },
    stats: (): StreamStats => ({ ...stats }),
    history: (): StreamStats[] => history,
    /** This broadcast goes into the history (if anything happened in it) and a new one begins. */
    restart(): void {
      if (stats.viewers) history = [{ ...stats, endedAt: now() }, ...history].slice(0, KEPT);
      stats = fresh(now());
      viewers.clear();
      followed.clear();
      ranked = undefined;
    },
    data: (): SessionData => ({ stats, viewers: Object.fromEntries(viewers), history }),
  };
}
