import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCastle, type Fx, type LiveEvent } from '@empire/shared';
import { GameEngine, rules, type EngineState } from '../src/index';

/** A month's worth of viewers of one state, each giving the most likes the engine counts in a minute. */
function setup() {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) => {
    time += 100;
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  };
  /** `viewers` people of the Turkish state, 120 likes each */
  const like = (from: number, viewers: number) => {
    for (let i = from; i < from + viewers; i++) {
      send(`halk${i}`, { type: 'comment', text: '!turk' });
      send(`halk${i}`, { type: 'like', count: 120 });
    }
  };
  const turk = () => engine.serialize().kingdoms.find((k) => k.id === 'turk')!;
  const posts = () => engine.serialize().castles.filter((c) => c.kingdom === 'turk');
  const garrisons = () => posts().reduce((sum, c) => sum + c.garrisons, 0);
  const recruited = (unit: string) => fx.filter((e) => e.kind === 'recruit' && e.unit === unit).map((e) => (e.kind === 'recruit' ? e.count : 0));
  return { engine, send, like, turk, posts, garrisons, recruited };
}

test('every 5,000 likes of a state raise one garrison and bring 5,000 soldiers', () => {
  const { like, turk, garrisons, recruited } = setup();
  like(0, 41); // 4,920 likes: not yet
  assert.equal(turk().likes, 4920);
  assert.equal(turk().likeMarks, 0);
  assert.equal(garrisons(), 0);
  assert.ok(!recruited('soldier').includes(rules.LIKE_GARRISON_SOLDIERS));
  like(41, 1); // 5,040
  assert.equal(turk().likeMarks, 1);
  assert.equal(garrisons(), 1);
  assert.ok(recruited('soldier').includes(rules.LIKE_GARRISON_SOLDIERS));
});

test('the points likes earn lift the level but pay no garrisons: 50,000 likes are a castle, not about 11,000', () => {
  const { like, turk, garrisons } = setup();
  like(0, 42); // 5,040 likes: about 16,800 points, which would be three garrisons if they paid
  const k = turk();
  assert.ok(k.points > 10_000, `likes still earn points (${k.points})`);
  assert.equal(k.likePoints, k.points);
  assert.equal(k.granted.garrisons, 0);
  assert.equal(garrisons(), 1);
});

test('50,000 likes are a castle, and bring 10 cannons, 1,000 cavalry and 1,000 riflemen', () => {
  const { like, turk, posts, recruited } = setup();
  like(0, 416); // 49,920 likes: nine garrisons, no gift yet
  assert.equal(turk().likeMarks, 9);
  assert.deepEqual(recruited('cannon'), []);
  like(416, 1); // 50,040
  assert.equal(turk().likeMarks, 10);
  const castles = posts().filter((c) => isCastle(c.garrisons));
  assert.equal(castles.length, 1);
  assert.deepEqual(recruited('cannon'), [rules.CASTLE_GIFT.cannon]);
  assert.deepEqual(recruited('cavalry'), [rules.CASTLE_GIFT.cavalry]);
  assert.deepEqual(recruited('musketeer'), [rules.CASTLE_GIFT.musketeer]);
});

test('castles the points raise bring no gift: the guns come with the likes', () => {
  const { engine, send, recruited } = setup();
  send('a', { type: 'comment', text: '!turk' });
  send('a', { type: 'gift', giftName: 'Universe', coins: 34_999, count: 1 });
  const castles = engine.serialize().castles.filter((c) => c.kingdom === 'turk' && isCastle(c.garrisons));
  assert.ok(castles.length > 1, 'a Universe pays for several castles');
  assert.deepEqual(recruited('cannon'), []);
});

test('a save from before the like counters keeps working', () => {
  const first = setup();
  first.like(0, 2);
  const saved = JSON.parse(JSON.stringify(first.engine.serialize())) as EngineState;
  for (const k of saved.kingdoms) {
    delete k.likes;
    delete k.likeMarks;
    delete k.likePoints;
  }
  let time = saved.savedAt!;
  const engine = new GameEngine({ state: saved, now: () => time, random: () => 0.5 });
  time += 100;
  engine.handle({ id: 'x', ts: time, user: { userId: 'halk0', uniqueId: 'halk0', nickname: 'halk0' }, type: 'like', count: 10 } as LiveEvent);
  const k = engine.serialize().kingdoms.find((s) => s.id === 'turk')!;
  assert.equal(k.likes, 10);
  assert.equal(k.likeMarks, 0);
});
