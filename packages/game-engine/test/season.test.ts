import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KINGDOM_IDS, landShares, type KingdomId, type LiveEvent, type SeasonRecord } from '@empire/shared';
import { GameEngine, type EngineState } from '../src/index';

/** noon on 14 December 2026, by the clock of this machine */
const START = new Date(2026, 11, 14, 12).getTime();
const NEW_YEAR = new Date(2027, 0, 1, 0, 0, 5).getTime();

function setup(state?: EngineState, at = START) {
  let time = at;
  const ended: SeasonRecord[] = [];
  const engine = new GameEngine({ state, now: () => time, random: () => 0.5, onMonthEnd: (_, record) => ended.push(record) });
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) =>
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  const join = (id: string, k: KingdomId) => {
    time += 2500;
    send(id, { type: 'comment', text: `!${k}` });
    send(id, { type: 'like', count: 1 });
  };
  const pay = (id: string, coins: number) => {
    time += 1000;
    send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  };
  const goTo = (when: number) => {
    time = when;
    engine.tick(1);
  };
  const kingdom = (id: KingdomId) => engine.snapshot().kingdoms.find((k) => k.id === id)!;
  return { engine, join, pay, goTo, kingdom, ended };
}

test('the map belongs to nobody more than once', () => {
  const none = landShares([]);
  assert.ok(KINGDOM_IDS.every((id) => none[id] === 0));
  const all = landShares([{ kingdom: 'turk', x: 0, z: 0, radius: 100_000 }]);
  assert.ok(Math.abs(all.turk - 1) < 1e-9);
});

test('a season is the calendar month', () => {
  const { engine, goTo, ended } = setup();
  assert.deepEqual({ month: engine.snapshot().season.month, day: engine.snapshot().season.day, days: engine.snapshot().season.days }, { month: '2026-12', day: 14, days: 31 });
  goTo(new Date(2026, 11, 31, 23, 59).getTime());
  assert.equal(ended.length, 0);
  assert.equal(engine.snapshot().season.day, 31);
  goTo(NEW_YEAR);
  assert.equal(ended.length, 1);
  assert.deepEqual({ month: engine.snapshot().season.month, number: engine.snapshot().season.number, day: engine.snapshot().season.day }, { month: '2027-01', number: 2, day: 1 });
});

test('the month ends with its emperor, rulers, viziers and lands on record, and every state starts again', () => {
  const { engine, join, pay, goTo, kingdom } = setup();
  join('ayse', 'turk');
  join('veli', 'turk');
  join('can', 'iran');
  pay('ayse', 3000);
  pay('veli', 1000);
  pay('can', 500);
  const before = kingdom('turk');
  goTo(NEW_YEAR);

  const [record] = engine.records();
  assert.equal(record!.month, '2026-12');
  const [first, second] = record!.states;
  assert.equal(first!.id, 'turk');
  assert.equal(first!.ruler?.nickname, 'ayse');
  assert.equal(first!.ruler?.coins, 3000);
  assert.deepEqual(first!.viziers.map((v) => v.nickname), ['veli']);
  assert.equal(first!.points, before.power);
  assert.ok(first!.land > 0 && first!.land < 1);
  assert.equal(second!.id, 'iran');
  assert.equal(second!.ruler?.nickname, 'can');
  assert.equal(record!.states.length, KINGDOM_IDS.length);

  const turk = kingdom('turk');
  assert.deepEqual([turk.power, turk.level, turk.treasury, turk.king, turk.viziers.length, turk.castles.length], [0, 1, 0, undefined, 0, 0]);
  const ayse = engine.getPlayer('ayse')!;
  assert.deepEqual([ayse.kingdom, ayse.chosen, ayse.coins], [undefined, false, 0]);
  assert.ok(ayse.xp > 0, 'experience is kept');
  // a new month, a free choice
  join('ayse', 'irak');
  assert.equal(engine.getPlayer('ayse')!.kingdom, 'irak');
});

test('a month that ended while the server was off is recorded when it comes back; records survive', () => {
  const first = setup();
  first.join('ayse', 'turk');
  first.pay('ayse', 2000);
  const saved = JSON.parse(JSON.stringify(first.engine.serialize())) as EngineState;
  const later = setup(saved, NEW_YEAR);
  later.goTo(NEW_YEAR + 1000);
  assert.equal(later.engine.records()[0]?.states[0]?.ruler?.nickname, 'ayse');
  const again = setup(JSON.parse(JSON.stringify(later.engine.serialize())) as EngineState, NEW_YEAR + 60_000);
  assert.equal(again.engine.records().length, 1);
});

test('a save from the days of the weekly season carries on as this month', () => {
  const first = setup();
  first.join('ayse', 'turk');
  first.pay('ayse', 2000);
  const saved = JSON.parse(JSON.stringify(first.engine.serialize())) as EngineState;
  saved.season = { number: 1, startedAt: START, dayStartedAt: START, day: 5 } as never;
  const later = setup(saved, START + 60_000);
  later.goTo(START + 61_000);
  assert.equal(later.engine.snapshot().season.month, '2026-12');
  assert.equal(later.engine.records().length, 0);
  assert.equal(later.kingdom('turk').king?.nickname, 'ayse');
});
