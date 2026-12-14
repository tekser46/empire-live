import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LiveEvent } from '@empire/shared';
import { createSession, type SessionData } from '../src/session';

const event = (id: string, body: Record<string, unknown>) => ({ id: 'x', ts: 0, user: { userId: id, uniqueId: id, nickname: id }, ...body }) as LiveEvent;

test('a broadcast is counted, its heroes ranked, and the banned left out', () => {
  let time = 1_000;
  const banned = new Set(['bad']);
  const session = createSession(undefined, (id) => (banned.has(id) ? undefined : { nickname: id.toUpperCase() }), () => time);
  session.add(event('a', { type: 'gift', giftName: 'Rose', count: 3, coins: 1 }));
  session.add(event('b', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 }));
  session.add(event('c', { type: 'like', count: 40 }));
  session.add(event('c', { type: 'follow' }));
  session.add(event('c', { type: 'follow' }));
  session.add(event('a', { type: 'share' }));
  session.add(event('a', { type: 'comment', text: '!turk' }));
  session.add(event('bad', { type: 'gift', giftName: 'Universe', count: 1, coins: 45_000 }));
  session.watching(12);
  session.watching(7);
  assert.deepEqual(session.stats(), { startedAt: 1_000, likes: 40, follows: 1, shares: 1, comments: 1, gifts: 4, coins: 1003, viewers: 3, peak: 12 });
  assert.deepEqual(session.top().gifts.map((s) => [s.nickname, s.value]), [['B', 1000], ['A', 3]]);
  assert.deepEqual(session.top().likes.map((s) => s.nickname), ['C']);

  const saved = JSON.parse(JSON.stringify(session.data())) as SessionData;
  const again = createSession(saved, (id) => ({ nickname: id }), () => time);
  assert.equal(again.stats().coins, 1003);
  time = 9_000;
  again.restart();
  assert.equal(again.stats().likes, 0);
  assert.deepEqual(again.top(), { gifts: [], likes: [] });
  assert.equal(again.history()[0]!.likes, 40);
  assert.equal(again.history()[0]!.endedAt, 9_000);
  again.restart();
  assert.equal(again.history().length, 1, 'a broadcast nobody came to is not recorded');
});
