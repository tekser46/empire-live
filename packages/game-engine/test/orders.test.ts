import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyCount, armyStrength, type Fx, type KingdomId, type LiveEvent } from '@empire/shared';
import { GameEngine, rules } from '../src/index';
import { arm } from './fixtures';

function setup() {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  for (const k of engine.serialize().kingdoms) k.level = rules.WAR_LEVEL;
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) =>
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  const say = (id: string, text: string) => {
    time += 2500;
    send(id, { type: 'comment', text });
  };
  const join = (id: string, k: KingdomId) => {
    say(id, `!${k}`);
    send(id, { type: 'like', count: 1 });
  };
  const pay = (id: string, coins: number) => {
    time += 1000;
    send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  };
  /** a ruler with a gift-sized army: the gold for it, then the soldiers themselves */
  const gift = (id: string, name: 'Galaxy' | 'Corgi' | 'Universe' | 'Finger Heart' | 'Motorcycle', count = 1) => {
    pay(id, { 'Finger Heart': 5, Corgi: 299, Galaxy: 1000, Motorcycle: 2988, Universe: 44999 }[name] * count);
    arm(engine, id, name, count);
  };
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  const skip = (ms: number) => (time += ms);
  const now = () => time;
  const kingdom = (id: KingdomId) => engine.snapshot().kingdoms.find((k) => k.id === id)!;
  const wars = () => engine.snapshot().wars;
  const home = (id: KingdomId) => kingdom(id).castles.reduce((sum, c) => sum + armyStrength(c.army), armyStrength(kingdom(id).army));
  return { engine, send, say, join, pay, gift, run, skip, now, fx, kingdom, wars, home };
}

/** turks and iranians are friends; iraq marches on the turks and iran rides to help. */
function rescue() {
  const game = setup();
  const { join, say, gift } = game;
  join('a', 'turk');
  join('b', 'iran');
  join('e', 'irak');
  gift('a', 'Galaxy', 4);
  gift('b', 'Galaxy', 4);
  gift('e', 'Corgi');
  say('a', '!ittifak iran');
  say('b', '!ittifak turk');
  say('e', '!savaş turk');
  say('a', '!destek');
  say('b', '!katıl');
  return game;
}

test('an army that rode to an ally goes home once the danger is over', () => {
  const { run, wars, home, kingdom, engine } = rescue();
  const sent = wars().find((w) => w.attacker === 'iran')!;
  const marched = armyStrength(sent.army);
  const stayed = home('iran');
  run(400);
  assert.equal(wars().length, 0, 'everybody is home');
  assert.equal(engine.serialize().guests?.length ?? 0, 0);
  assert.equal(armyCount(kingdom('iran').guests), 0);
  assert.ok(home('iran') > stayed + marched * 0.5, `the survivors came back: ${home('iran')} of ${stayed + marched}`);
});

test('what the ruler buys never joins an army fighting for an ally', () => {
  const { say, pay, wars, home } = rescue();
  const before = wars().find((w) => w.attacker === 'iran')!.army.soldier;
  const held = home('iran');
  pay('b', 10);
  say('b', '!asker 100');
  assert.equal(wars().find((w) => w.attacker === 'iran')!.army.soldier, before);
  assert.equal(home('iran'), held + 100);
});

test('the ruler can call the guard back', () => {
  const { say, run, wars, engine } = rescue();
  run(45);
  say('b', '!geri');
  assert.equal(engine.serialize().guests?.length ?? 0, 0);
  run(60);
  assert.ok(!wars().some((w) => w.attacker === 'iran'));
});

/** iraq's army stands at the walls of a turkish castle. */
function besieged() {
  const game = setup();
  const { join, say, gift, run, wars } = game;
  join('a', 'turk');
  join('e', 'irak');
  gift('a', 'Galaxy', 6);
  gift('e', 'Universe');
  say('e', '!savaş turk');
  const war = wars()[0]!;
  run(Math.ceil((war.arrivesAt - war.startedAt) / 1000) + 1);
  assert.equal(wars()[0]!.phase, 'battle');
  const walls = () => game.kingdom('turk').castles.find((c) => c.code === wars()[0]!.castle)!;
  return { ...game, walls };
}

test('"takviye" is help for the walls, never an attack', () => {
  const { say, wars, walls } = besieged();
  const inside = armyStrength(walls().army);
  say('a', 'takviye');
  assert.equal(wars().filter((w) => w.attacker === 'turk').length, 0);
  assert.ok(wars()[0]!.convoys.some((c) => c.defending), 'the other garrisons are on the way');
  assert.ok(armyStrength(walls().army) >= inside - 1);
});

test('no order takes a man off walls that are under attack', () => {
  const { say, walls, wars } = besieged();
  const inside = armyStrength(walls().army);
  say('a', '!savaş irak');
  say('a', 'saldır');
  assert.ok(armyStrength(walls().army) >= inside - 1, 'the besieged stay');
  say('a', `savunma ${walls().code}`);
  assert.ok(armyStrength(walls().army) >= inside - 1);
  assert.equal(wars()[0]!.attacker, 'irak');
});

test('orders are understood with and without "!", chat is left alone', () => {
  const { join, say, gift, wars } = setup();
  join('a', 'turk');
  gift('a', 'Galaxy', 2);
  say('a', 'saldır hadi aslanlar');
  assert.equal(wars().length, 0);
  say('a', 'savaş irak');
  assert.equal(wars()[0]?.target, 'irak');
  say('a', '!geri');
  say('a', 'saldır iran');
  assert.equal(wars()[0]?.target, 'iran');
});

test('principalities fight each other, tents against tents, but no state may join in', () => {
  const { engine, join, say, gift, run, kingdom, wars, fx } = setup();
  for (const k of engine.serialize().kingdoms) k.level = 1;
  join('a', 'turk');
  join('d', 'iran');
  gift('a', 'Corgi');
  engine.testLevelUp('irak');
  engine.testLevelUp('irak');
  say('a', '!savaş irak');
  assert.equal(wars().length, 0, 'a beylik cannot take on a state');
  say('a', '!savaş iran');
  assert.equal(wars()[0]?.tent, true);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.startsWith('ÇADIR SAVAŞI')));
  run(200);
  assert.equal(wars().length, 0);
  assert.equal(kingdom('iran').overlord, 'turk');
  const shield = kingdom('iran').shieldUntil - engine.snapshot().serverTime;
  assert.ok(shield > 0 && shield <= rules.TENT_SHIELD_MS, 'minutes, not a day');
});

test('beating off a handful earns no day of protection', () => {
  const { engine, join, say, gift, run, wars, kingdom } = setup();
  join('a', 'iran');
  join('d', 'irak');
  gift('a', 'Finger Heart', 3);
  gift('d', 'Galaxy', 4);
  say('a', '!savaş irak');
  run(200);
  assert.equal(wars().length, 0);
  assert.ok(kingdom('irak').shieldUntil - engine.snapshot().serverTime <= rules.SHIELD_MS);
});

test('a conquered city gets the winner a second palace, once its day of burning is over', () => {
  const { engine, join, say, gift, run, skip, kingdom } = setup();
  join('a', 'turk');
  join('k', 'kurdistan');
  while (kingdom('turk').level < rules.CONQUEST_LEVEL) engine.testLevelUp('turk');
  gift('a', 'Universe');
  engine.serialize().castles = engine.serialize().castles.filter((c) => c.kingdom !== 'kurdistan');
  say('a', '!fetih kurdistan');
  run(200);
  assert.equal(kingdom('kurdistan').landless, true);
  const city = kingdom('kurdistan').city;
  assert.ok(!kingdom('turk').castles.some((c) => c.palace), 'not while it burns');
  skip(rules.RUIN_MS);
  run(2);
  const palace = kingdom('turk').castles.find((c) => c.palace);
  assert.ok(palace, 'the second palace stands');
  assert.equal(palace.code, city);
  const restored = new GameEngine({ state: JSON.parse(JSON.stringify(engine.serialize())) });
  const after = restored.snapshot().kingdoms.find((k) => k.id === 'turk')!.castles.find((c) => c.palace)!;
  assert.deepEqual([after.x, after.z, after.code], [palace.x, palace.z, palace.code], 'it stays where it is');
});

test('no clock runs while the server is off', () => {
  const { engine, join, say, gift, run, wars } = setup();
  join('a', 'turk');
  gift('a', 'Galaxy', 4);
  say('a', '!savaş irak');
  run(3);
  const before = wars()[0]!;
  const later = before.startedAt + 4 * rules.DAY_MS;
  const restored = new GameEngine({ state: JSON.parse(JSON.stringify(engine.serialize())), now: () => later });
  restored.tick(1);
  const snapshot = restored.snapshot();
  assert.equal(snapshot.wars[0]!.phase, 'march', 'the army has not teleported');
  assert.ok(snapshot.wars[0]!.arrivesAt > later);
  assert.ok(snapshot.kingdoms.every((k) => !k.abandoned));
});

test('a state that fell comes back once its people have raised a beylik\'s worth, gift by small gift', () => {
  const { engine, join, say, gift, pay, run, kingdom } = setup();
  join('a', 'turk');
  join('k', 'kurdistan');
  while (kingdom('turk').level < rules.CONQUEST_LEVEL) engine.testLevelUp('turk');
  gift('a', 'Universe');
  engine.serialize().castles = engine.serialize().castles.filter((c) => c.kingdom !== 'kurdistan');
  say('a', '!fetih kurdistan');
  run(200);
  assert.equal(kingdom('kurdistan').landless, true);
  join('p1', 'kurdistan');
  join('p2', 'kurdistan');
  pay('p1', 300);
  assert.equal(kingdom('kurdistan').landless, true);
  pay('p2', 400); // the conqueror takes a fifth, the rest passes the bar
  run(1);
  assert.equal(kingdom('kurdistan').landless, undefined);
});

test('a castle that falls to hunger sends its garrison home first', () => {
  const { engine, join, gift, run, kingdom, home } = setup();
  join('a', 'turk');
  join('d', 'irak');
  gift('d', 'Galaxy', 4);
  const state = engine.serialize();
  const castle = state.castles.find((c) => c.kingdom === 'irak')!;
  castle.tribute = { to: 'turk', freeAt: 1e12, folk: 1, next: 0 };
  const men = home('irak');
  run(1);
  assert.ok(!kingdom('irak').castles.some((c) => c.x === castle.x && c.z === castle.z), 'the castle went over');
  assert.equal(home('irak'), men);
});
