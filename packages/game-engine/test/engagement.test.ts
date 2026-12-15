import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyStrength, LEVEL_POINTS, type Fx, type LiveEvent } from '@empire/shared';
import { GameEngine, rules, type EngineState } from '../src/index';
import { nextLikeGoal } from '../src/engine';

function setup(pace?: number) {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5, pace });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) => {
    time += 100;
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  };
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  const turk = () => engine.snapshot().kingdoms.find((k) => k.id === 'turk')!;
  const men = () => turk().castles.reduce((sum, c) => sum + armyStrength(c.army), armyStrength(turk().army));
  return { engine, send, run, turk, men, fx };
}

test('every like fills the shared goal, and the soldiers go to the state whose viewers gave the likes', () => {
  const { engine, send, men, fx } = setup();
  const iran = () => {
    const k = engine.snapshot().kingdoms.find((s) => s.id === 'iran')!;
    return k.castles.reduce((sum, c) => sum + armyStrength(c.army), armyStrength(k.army));
  };
  send('ayse', { type: 'comment', text: '!turk' });
  send('veli', { type: 'comment', text: '!iran' }); // here, but never likes
  send('ayse', { type: 'like', count: 3 });
  const before = men();
  const iranBefore = iran();
  // viewers who never named a country
  for (let i = 0; i < 4; i++) send(`misafir${i}`, { type: 'like', count: 120 });
  assert.equal(engine.snapshot().likeGoal.count, 483);
  send('misafir9', { type: 'like', count: 20 });
  assert.ok(fx.some((e) => e.kind === 'likegoal' && e.target === rules.LIKE_GOAL_MIN));
  assert.equal(men(), before + rules.LIKE_GOAL_SOLDIERS);
  assert.equal(iran(), iranBefore, 'a state that gave no like gets nothing');
  const goal = engine.snapshot().likeGoal;
  assert.deepEqual([goal.count, goal.target], [0, 1500], 'filled in seconds: the next is three times as big, no more');
});

test('the goal soldiers are shared between the states by the likes each gave', () => {
  const { send, fx } = setup();
  for (let i = 0; i < 3; i++) {
    send(`t${i}`, { type: 'comment', text: '!turk' });
    send(`t${i}`, { type: 'like', count: 120 });
  }
  send('k0', { type: 'comment', text: '!kurdistan' });
  send('k0', { type: 'like', count: 120 });
  send('misafir', { type: 'like', count: 20 }); // 360 + 120 + 20 = 500: the goal is full
  const soldiers = (kingdom: string) => fx.filter((e) => e.kind === 'recruit' && e.kingdom === kingdom && e.unit === 'soldier').map((e) => (e.kind === 'recruit' ? e.count : 0));
  // two states gave, so the pool is 2 x 100, split 3 : 1
  assert.ok(soldiers('turk').includes(150), String(soldiers('turk')));
  assert.ok(soldiers('kurdistan').includes(50), String(soldiers('kurdistan')));
});

test('the goal follows the pace of the likes, and comes closer when it is out of reach', () => {
  assert.equal(nextLikeGoal(1000, 3000), 3000);
  assert.equal(nextLikeGoal(10, 500), rules.LIKE_GOAL_MIN);
  assert.equal(nextLikeGoal(100_000, 1000), 3000);
  const first = setup();
  first.send('a', { type: 'like', count: 1 });
  const saved = JSON.parse(JSON.stringify(first.engine.serialize())) as EngineState;
  saved.likeGoal!.target = 90_000;
  let time = saved.savedAt!;
  const engine = new GameEngine({ state: saved, now: () => time });
  for (let i = 0; i < 601; i++) {
    time += 1000;
    engine.tick(1);
  }
  assert.ok(engine.snapshot().likeGoal.target <= 1000);
});

test('followers are thanked by name, several at once, and only the first time', () => {
  const { send, run, fx } = setup();
  send('ayse', { type: 'follow' });
  send('veli', { type: 'follow' });
  run(1);
  const thanks = () => fx.filter((e) => e.kind === 'thanks');
  assert.deepEqual(thanks().map((e) => [e.names, e.count]), [[['ayse', 'veli'], 2]]);
  send('ayse', { type: 'follow' });
  run(20);
  assert.equal(thanks().length, 1);
});

test('the panel can speed a small stream up; gold and the test button are left alone', () => {
  const slow = setup();
  const fast = setup(10);
  for (const game of [slow, fast]) {
    game.send('ayse', { type: 'comment', text: '!turk' });
    game.send('ayse', { type: 'like', count: 1 });
    game.send('ayse', { type: 'gift', giftName: 'Rose', count: 100, coins: 1 });
  }
  assert.equal(slow.turk().power, 1000);
  assert.equal(fast.turk().power, 10_000);
  assert.equal(slow.turk().treasury, fast.turk().treasury);
  assert.equal(fast.engine.setPace(7), 1, 'only the offered speeds');
  fast.engine.testLevelUp('turk');
  assert.equal(fast.turk().power, LEVEL_POINTS[1]);
});

test('sharing the stream makes the likes bring three times the soldiers for a while', () => {
  const { send, run, men } = setup();
  send('ayse', { type: 'comment', text: '!turk' });
  send('ayse', { type: 'like', count: 3 });
  const from = (count: number) => {
    const before = men();
    send('ayse', { type: 'like', count });
    return men() - before;
  };
  assert.equal(from(30), 10);
  send('ayse', { type: 'share' });
  assert.equal(from(30), 10 * rules.SHARE_BOOST);
  run(rules.SHARE_BOOST_MS / 1000 + 1);
  assert.equal(from(30), 10);
});
