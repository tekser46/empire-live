import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fx, LiveEvent, LiveUser } from '@empire/shared';
import { GameEngine, fold, isOffensive, rules, safeName } from '../src/index';

function setup() {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const user = (id: string): LiveUser => ({ userId: id, uniqueId: id, nickname: id });
  const send = (id: string, event: Record<string, unknown>) =>
    engine.handle({ id: String(n++), ts: time, user: user(id), ...event } as LiveEvent);
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  const kingdom = (id: string) => engine.snapshot().kingdoms.find((k) => k.id === id)!;
  const advance = (ms: number) => (time += ms);
  /** name a state, then like: the two steps of joining a people */
  const join = (id: string, k: string) => {
    send(id, { type: 'comment', text: `!${k}` });
    send(id, { type: 'like', count: 1 });
  };
  return { engine, send, run, fx, kingdom, advance, join };
}

test('viewers pick a kingdom, including Turkish spellings', () => {
  const { engine, send } = setup();
  send('a', { type: 'comment', text: '!İran' });
  send('b', { type: 'comment', text: '!TÜRK' });
  assert.equal(engine.getPlayer('a')?.kingdom, 'iran');
  assert.equal(engine.getPlayer('b')?.kingdom, 'turk');
});

test('a state is chosen once: not even the next day does anyone walk over to another', () => {
  const { engine, send, advance, join, fx, kingdom } = setup();
  join('a', 'iran');
  join('a', 'irak');
  assert.equal(engine.getPlayer('a')?.kingdom, 'iran');
  assert.ok(fx.some((e) => e.kind === 'card' && e.title === 'Ülke ayda bir seçilir'));
  send('a', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 });
  advance(3 * rules.DAY_MS);
  join('a', 'turk');
  assert.equal(engine.getPlayer('a')?.kingdom, 'iran');
  assert.equal(kingdom('iran').king?.nickname, 'a', 'the ruler stays on the throne');
});

test('someone placed by a gift still has their one choice, whatever the gift won them', () => {
  const { engine, send, join, kingdom } = setup();
  join('boss', 'iran');
  send('boss', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 });
  // a like before naming a state chooses nothing
  send('b', { type: 'like', count: 1 });
  join('b', 'turk');
  assert.equal(engine.getPlayer('b')?.kingdom, 'turk');
  join('b', 'irak');
  assert.equal(engine.getPlayer('b')?.kingdom, 'turk');
  // a gift with no state named: placed and seated as ruler of the smallest; the first name they write
  // is still their choice, and the throne stays behind
  send('c', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 });
  const home = engine.getPlayer('c')!.kingdom!;
  assert.equal(kingdom(home).king?.nickname, 'c');
  const picked = home === 'iran' ? 'turk' : 'iran';
  join('c', picked);
  assert.equal(engine.getPlayer('c')?.kingdom, picked);
  assert.notEqual(kingdom(home).king?.nickname, 'c');
  assert.ok(engine.serialize().castles.every((castle) => castle.kingdom === picked || (castle.bey !== 'c' && !castle.givers?.['c'])));
  // and that was the one choice
  join('c', home);
  assert.equal(engine.getPlayer('c')?.kingdom, picked);
});

test('!insaat starts a building that finishes over time', () => {
  const { send, run, kingdom, join } = setup();
  join('a', 'irak');
  send('a', { type: 'comment', text: '!insaat' });
  assert.equal(kingdom('irak').buildings.length, 1);
  assert.ok(kingdom('irak').buildings[0].progress < 1);
  run(30);
  assert.equal(kingdom('irak').buildings[0].progress, 1);
});

test('gifts add no resources; soldiers raise the ranking at once', () => {
  const { send, kingdom, fx, join } = setup();
  join('a', 'iran');
  const before = kingdom('iran');
  send('a', { type: 'gift', giftName: 'Universe', count: 3, coins: 44999 });
  const after = kingdom('iran');
  assert.equal(after.power, before.power + 3 * 44999 * rules.POINTS.perCoin);
  assert.equal(after.level, 5);
  assert.deepEqual(after.resources, before.resources);
  const gift = fx.find((e) => e.kind === 'gift');
  assert.ok(gift && gift.kind === 'gift' && gift.effect === 'universe');
});

test('like spam is capped per player', () => {
  const { send, kingdom } = setup();
  send('a', { type: 'comment', text: '!turk' });
  const before = kingdom('turk').resources.food;
  for (let i = 0; i < 50; i++) send('a', { type: 'like', count: 100 });
  assert.ok(kingdom('turk').resources.food - before <= 60);
});

test('command cooldown blocks rapid repeats', () => {
  const { send, kingdom, join } = setup();
  join('a', 'turk');
  send('a', { type: 'comment', text: '!insaat' });
  send('a', { type: 'comment', text: '!insaat' });
  assert.equal(kingdom('turk').buildings.length, 1);
});

test('an unattended world prospers, but only viewers raise levels', () => {
  const { run, engine, fx } = setup();
  run(20 * 60);
  const snapshot = engine.snapshot();
  assert.ok(snapshot.kingdoms.every((k) => k.level === 1 && k.castles.length === 0));
  assert.ok(snapshot.kingdoms.every((k) => k.buildings.length > 0 && k.population > 60));
  assert.ok(fx.some((e) => e.kind === 'celebrate'), 'a tournament was won');
});

test('alliance needs votes from both sides', () => {
  const { send, engine, join } = setup();
  for (const [id, k] of [['a', 'turk'], ['b', 'turk'], ['c', 'iran'], ['d', 'iran']]) join(id, k);
  send('a', { type: 'comment', text: '!ittifak iran' });
  send('b', { type: 'comment', text: '!ittifak iran' });
  assert.equal(engine.snapshot().alliances.length, 0);
  send('c', { type: 'comment', text: '!ittifak turk' });
  send('d', { type: 'comment', text: '!ittifak turk' });
  assert.equal(engine.snapshot().alliances.length, 1);
});

test('state survives a restart', () => {
  const { send, engine } = setup();
  send('a', { type: 'comment', text: '!kurdistan' });
  const restored = new GameEngine({ state: JSON.parse(JSON.stringify(engine.serialize())) });
  assert.equal(restored.getPlayer('a')?.kingdom, 'kurdistan');
});

test('offensive or link-like names are masked', () => {
  assert.equal(safeName('siktir git'), 'Gizli Yurttaş');
  assert.equal(safeName('bedava www.spam.com'), 'Gizli Yurttaş');
  assert.equal(safeName('Ayşe'), 'Ayşe');
  assert.equal(isOffensive('epic player'), false);
  assert.equal(fold('!İNŞAAT'), '!insaat');
});

test('a viewer asking how to play is answered once, however they type it', () => {
  const { send, fx, run } = setup();
  send('a', { type: 'comment', text: 'Bu oyun nasıl oynanıyor?' });
  send('b', { type: 'comment', text: 'NASIL KATILIRIM' });
  assert.equal(fx.filter((e) => e.kind === 'help').length, 1);
  send('c', { type: 'join' });
  run(2);
  const greet = fx.find((e) => e.kind === 'greet');
  assert.ok(greet && greet.kind === 'greet' && greet.count === 3 && greet.names.includes('c'));
});

test('every one of the ten states can be named, in the words viewers use', () => {
  const { engine, send } = setup();
  const words: [string, string][] = [['ruslar', 'rus'], ['Polonya', 'lehistan'], ['ALMAN', 'alman'], ['Fransızlar', 'fransa'], ['İngiltere', 'ingiliz'], ['Emevî', 'arap'], ['ırak', 'irak']];
  words.forEach(([word, id], i) => {
    send(`v${i}`, { type: 'comment', text: word });
    assert.equal(engine.getPlayer(`v${i}`)?.kingdom, id, word);
  });
  assert.equal(engine.snapshot().kingdoms.length, 10);
});

test('a game saved with four states gains the other six as new principalities', () => {
  const saved = setup().engine.serialize();
  saved.kingdoms = saved.kingdoms.slice(0, 4);
  saved.courts = { turk: saved.courts.turk, iran: saved.courts.iran };
  for (const id of ['rus', 'lehistan', 'alman', 'fransa', 'ingiliz', 'arap'] as const) delete (saved.tournament.base as Partial<typeof saved.tournament.base>)[id];
  const engine = new GameEngine({ now: () => 2_000_000, random: () => 0.5, state: saved });
  engine.tick(1);
  const snapshot = engine.snapshot();
  assert.deepEqual(snapshot.kingdoms.map((k) => k.id), ['turk', 'kurdistan', 'irak', 'iran', 'rus', 'lehistan', 'alman', 'fransa', 'ingiliz', 'arap']);
  assert.ok(Object.values(snapshot.tournament.scores).every((n) => Number.isFinite(n)), 'the tournament counts the new states');
  assert.equal(snapshot.kingdoms.find((k) => k.id === 'arap')!.level, 1);
});
