/** Faults found in review, each with the test that would have caught it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyOf, armyStrength, type KingdomId, type LiveEvent } from '@empire/shared';
import { GameEngine, rules } from '../src/index';

function setup() {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  for (const k of engine.serialize().kingdoms) k.level = rules.WAR_LEVEL;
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
  const moveClock = (to: Date) => {
    time = to.getTime();
    engine.tick(1);
  };
  const state = () => engine.serialize();
  const kingdom = (id: KingdomId) => state().kingdoms.find((k) => k.id === id)!;
  return { engine, send, say, gift, run, moveClock, state, kingdom };
}

test('every 500 coins is a garnizon, also for a viewer who already has a castle', () => {
  const { say, gift, state } = setup();
  say('a', '!turk');
  const mine = () => state().castles.reduce((sum, c) => sum + (c.givers?.['a'] ?? 0), 0);
  gift('a', 5000);
  assert.equal(mine(), 10);
  for (let i = 0; i < 4; i++) gift('a', 5000);
  assert.equal(mine(), 50);
});

test('an ally in a joint camp cannot storm alone', () => {
  const { engine, send, say, gift, run, kingdom } = setup();
  for (const [id, k] of [['a', 'turk'], ['a2', 'turk'], ['c', 'irak'], ['c2', 'irak']]) say(id!, `!${k}`);
  gift('a', 10_000);
  gift('c', 2_000);
  for (const id of ['a2', 'c2']) send(id, { type: 'like', count: 1 });
  for (const id of ['a', 'a2']) say(id, '!ittifak irak');
  for (const id of ['c', 'c2']) say(id, '!ittifak turk');
  kingdom('turk').level = rules.JOINT_CAMPAIGN_LEVEL;
  say('a', '!asker 1000');
  say('c', '!asker 500');
  say('a', '!ordugah iran');
  say('a', '!destek');
  say('c', '!katıl');
  const ally = () => engine.snapshot().wars.find((w) => w.attacker === 'irak')!;
  assert.equal(ally().support, 'turk');
  run(40);
  say('c', 'saldır');
  say('c', '!savaş iran');
  assert.equal(ally().phase, 'muster', 'the ally waits');
  say('a', 'saldır');
  run(1);
  assert.equal(ally().phase, 'march');
});

test('calling a siege off shelters nobody, and the ruler may march on the same state again at once', () => {
  const { say, gift, run, engine, state, kingdom } = setup();
  say('a', '!turk');
  say('b', '!iran');
  gift('a', 1000);
  gift('b', 1000);
  say('a', '!asker 100');
  say('a', '!hedef iran');
  say('a', 'saldır');
  const war = state().wars[0]!;
  war.army = armyOf({ soldier: 30 });
  war.initial = armyStrength(war.army);
  const castle = state().castles.find((c) => c.id === war.castle);
  if (castle) castle.army = armyOf({ soldier: 100_000 });
  else kingdom('iran').army = armyOf({ soldier: 100_000 });
  while (engine.snapshot().wars[0]?.phase === 'march') run(1);
  assert.equal(engine.snapshot().wars[0]?.phase, 'battle', 'the siege has begun');
  say('a', 'geri çekil');
  assert.equal(engine.snapshot().wars.length, 0, 'the army is home');
  assert.ok(kingdom('iran').shieldUntil <= engine.snapshot().serverTime, 'a siege called off gives the enemy no breather');
  assert.equal(kingdom('iran').sieges?.count ?? 0, 0, 'and uses up none of its sieges for the day');
  say('a', 'saldır');
  assert.equal(engine.snapshot().wars.length, 1, 'the army marches again');
  assert.equal(engine.snapshot().wars[0]?.target, 'iran');
});

test('a computer clock set back does not wipe the running month', () => {
  const { say, gift, moveClock, kingdom, state } = setup();
  say('a', '!turk');
  gift('a', 40_000);
  const points = kingdom('turk').points;
  assert.ok(points > 0);
  moveClock(new Date(2026, 10, 14, 12));
  moveClock(new Date(2026, 11, 15, 12));
  assert.equal(kingdom('turk').points, points);
  assert.equal(state().season.month, '2026-12');
  moveClock(new Date(2027, 0, 1, 12));
  assert.equal(kingdom('turk').points, 0, 'a real new month still starts afresh');
});

test('one state until the reset, and a new choice after it', () => {
  const { say, moveClock, engine } = setup();
  say('a', '!turk');
  say('a', '!iran');
  assert.equal(engine.getPlayer('a')!.kingdom, 'turk');
  moveClock(new Date(2027, 0, 1, 12));
  say('a', '!iran');
  assert.equal(engine.getPlayer('a')!.kingdom, 'iran');
});

