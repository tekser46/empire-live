/** Viewers who wrote what should not be on a broadcast: kept for the operator, who decides what to do. */
import { foulness, isOffensive } from '@empire/game-engine';
import type { FlagKind, FlaggedViewer, LiveEvent } from '@empire/shared';

const KEPT = 200;

export function createFlags(saved: FlaggedViewer[] | undefined, now: () => number = Date.now) {
  let list: FlaggedViewer[] = saved ?? [];
  /** names already counted, so that one bad name is one mark, however much its owner does */
  const named = new Set(list.map((f) => f.userId));

  function mark(userId: string, nickname: string, kind: FlagKind, text: string): void {
    const before = list.find((f) => f.userId === userId);
    list = [{ userId, nickname, kind, text, count: (before?.count ?? 0) + 1, at: now() }, ...list.filter((f) => f !== before)].slice(0, KEPT);
  }

  return {
    /** Returns what was wrong with this event's comment, if anything. `own`: the operator's words. */
    add(event: LiveEvent, own: readonly string[] = []): FlagKind | undefined {
      const userId = event.user.userId;
      const nickname = String(event.user.nickname || event.user.uniqueId || userId).slice(0, 40);
      if (!named.has(userId) && isOffensive(nickname, own)) {
        named.add(userId);
        mark(userId, nickname, foulness(nickname, own) ?? 'insult', `adı: ${nickname}`);
      }
      if (event.type !== 'comment') return undefined;
      const text = String(event.text).slice(0, 120);
      const kind = foulness(text, own);
      if (kind) mark(userId, nickname, kind, text);
      return kind;
    },
    /** dealt with: put out, or let be */
    drop(userId: string): void {
      list = list.filter((f) => f.userId !== userId);
    },
    clear(): void {
      list = [];
      named.clear();
    },
    list: (): FlaggedViewer[] => list,
  };
}
