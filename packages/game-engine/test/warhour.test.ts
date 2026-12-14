import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyCount, type Fx, type KingdomId, type LiveEvent } from '@empire/shared';
import { GameEngine, rules, type EngineState } from '../src/index';

function setup(warHourEvery?: number) {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5, warHourEvery });
  for (const k of engine.serialize().kingdoms) k.level = rules.CONQUEST_LEVEL;
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) =>
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  const say = (id: string, text: string) => {
    time += 2500;
    send(id, { type: 'comment', text });
  };
  const gift = (id: string, coins: number) => send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  const men = (id: KingdomId) => {
    const k = engine.snapshot().kingdoms.find((x) => x.id === id)!;
    return Math.round([k.army, ...k.castles.map((c) => c.army)].reduce((sum, a) => sum + armyCount(a), 0));
  };
  const skip = (ms: number) => {
    time += ms;
  };
  return { engine, send, say, gift, run, men, fx, skip, now: () => time };
}

const phases = (fx: Fx[]) => fx.flatMap((e) => (e.kind === 'warhour' ? [e.phase] : []));

test('the war hour is announced, runs five minutes and comes round again', () => {
  const { engine, run, fx } = setup(15);
  assert.equal(engine.snapshot().warHour?.until, undefined);
  run(14 * 60 - 1);
  assert.deepEqual(phases(fx), []);
  run(2);
  assert.deepEqual(phases(fx), ['soon']);
  run(60);
  assert.deepEqual(phases(fx), ['soon', 'start']);
  assert.ok(engine.snapshot().warHour?.until);
  run(5 * 60);
  assert.deepEqual(phases(fx), ['soon', 'start', 'end']);
  run(10 * 60);
  assert.deepEqual(phases(fx).slice(3), ['soon', 'start']);
});

test('soldiers come faster during it, and the panel may ring it at once', () => {
  const { engine, say, send, gift, men } = setup();
  say('a', '!turk');
  gift('a', 1000);
  const before = men('turk');
  send('b', { type: 'comment', text: '!turk' });
  send('b', { type: 'like', count: 3 });
  assert.equal(men('turk'), before + 1);
  engine.startWarHour();
  send('b', { type: 'like', count: 3 });
  assert.equal(men('turk'), before + 1 + rules.LIKES_PER_SOLDIER / rules.LIKES_PER_SOLDIER * 3);
  const gold = engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.treasury;
  say('a', '!asker 100');
  assert.equal(men('turk'), before + 4 + 200);
  assert.equal(engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.treasury, gold - 10, 'the price is the same');
});

test('switched off there is none, and a save keeps the countdown', () => {
  const first = setup(30);
  first.run(10 * 60);
  const due = first.engine.snapshot().warHour!.next!;
  const saved = JSON.parse(JSON.stringify(first.engine.serialize())) as EngineState;
  const again = new GameEngine({ now: first.now, state: saved, warHourEvery: 30 });
  assert.equal(again.snapshot().warHour?.next, due);
  assert.equal(again.setWarHour(0), 0);
  assert.equal(again.snapshot().warHour, undefined);
  assert.equal(again.setWarHour(7), 0, 'only the offered intervals');
});

test('soldiers bought during a conquest campaign join it', () => {
  const { engine, say, gift } = setup();
  say('a', '!turk');
  say('b', '!iran');
  gift('a', 10_000);
  gift('b', 2_000);
  say('a', '!asker 1000');
  say('a', '!fetih iran');
  const war = () => engine.snapshot().wars.find((w) => w.attacker === 'turk')!;
  assert.equal(war().kind, 'conquest');
  const marching = armyCount(war().army);
  say('a', '!asker 1000');
  assert.equal(armyCount(war().army), marching + 1000);
});

test('a viewer who only looked in is forgotten the next day, everyone else is kept', () => {
  const { engine, send, say, skip, run } = setup();
  send('passer', { type: 'join' });
  send('liker', { type: 'like', count: 1 });
  say('citizen', '!turk');
  send('giver', { type: 'gift', giftName: 'Rose', count: 1, coins: 1 });
  send('follower', { type: 'follow' });
  skip(2 * 24 * 60 * 60_000);
  run(1);
  const kept = engine.serialize().players.map((p) => p.id).sort();
  assert.deepEqual(kept, ['citizen', 'follower', 'giver']);
});
