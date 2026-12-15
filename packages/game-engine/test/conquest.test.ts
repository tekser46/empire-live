import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVEL_POINTS, stageName, KINGDOM_IDS, type Fx, type KingdomId, type LiveEvent, type UnitKind } from '@empire/shared';
import { GameEngine, rules } from '../src/index';
import { arm } from './fixtures';

const COINS: Record<string, number> = { Rose: 1, Perfume: 20, Corgi: 299, 'Money Gun': 500, Galaxy: 1000, Motorcycle: 2988, Lion: 29999, Universe: 44999 };

function setup() {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  // wars start at statehood, so these tests begin there: the rank, on land without castles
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
  const gift = (id: string, giftName: string, count = 1) => {
    time += 1000;
    send(id, { type: 'gift', giftName, count, coins: COINS[giftName] });
    arm(engine, id, giftName, count);
  };
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  const kingdom = (id: KingdomId) => engine.snapshot().kingdoms.find((k) => k.id === id)!;
  const raise = (id: KingdomId, level: number) => {
    while (kingdom(id).level < level) engine.testLevelUp(id);
  };
  const count = (id: KingdomId, unit: UnitKind) => kingdom(id).castles.reduce((sum, c) => sum + c.army[unit], kingdom(id).army[unit]);
  const skip = (ms: number) => {
    time += ms;
  };
  /** leaves a state only its first castles */
  const keep = (id: KingdomId, castles: number) => {
    const state = engine.serialize();
    let left = castles;
    state.castles = state.castles.filter((c) => c.kingdom !== id || left-- > 0);
  };
  return { engine, say, join, gift, run, skip, raise, fx, kingdom, count, keep };
}

test('each gift brings its own troops, stronger with the price', () => {
  const { join, gift, count } = setup();
  join('a', 'iran');
  for (const name of ['Rose', 'Perfume', 'Corgi', 'Motorcycle']) gift('a', name);
  assert.deepEqual(
    (['soldier', 'archer', 'cavalry', 'cannon'] as const).map((unit) => count('iran', unit)),
    [25, 500, 7_500, 500],
  );
});

test('only an empire may open a conquest campaign', () => {
  const { engine, join, say, gift, raise } = setup();
  join('a', 'turk');
  gift('a', 'Corgi');
  say('a', '!fetih kurdistan');
  assert.equal(engine.snapshot().wars.length, 0);
  raise('turk', rules.CONQUEST_LEVEL);
  say('a', '!fetih kurdistan');
  assert.equal(engine.snapshot().wars[0].kind, 'conquest');
});

test('a conquest takes one castle a war, three wars a day, and the palace only when none is left', () => {
  const { engine, join, say, gift, run, skip, raise, kingdom, keep } = setup();
  join('a', 'turk');
  join('k', 'kurdistan');
  raise('turk', rules.CONQUEST_LEVEL);
  gift('a', 'Universe', 3);
  raise('kurdistan', 4);
  keep('kurdistan', 3);
  run(1); // the army the Universes bought raises its garrisons first (5,000 soldiers each)
  const mine = kingdom('turk').castles.length;
  const march = () => {
    say('a', '!fetih kurdistan');
    run(400);
  };
  march();
  assert.equal(kingdom('turk').castles.length, mine + 1, 'one castle, then the army comes home');
  assert.equal(kingdom('kurdistan').castles.length, 2);
  assert.equal(engine.snapshot().wars.length, 0);
  march();
  march();
  assert.equal(kingdom('kurdistan').castles.length, 0, 'three wars in one day');
  assert.equal(kingdom('kurdistan').annexed, false);
  march();
  assert.equal(kingdom('kurdistan').annexed, false, 'no fourth war that day');
  skip(rules.DAY_MS);
  march();
  assert.equal(kingdom('kurdistan').annexed, true);
});

test('a conquest annexes the land; the loser restarts small and can break free', () => {
  const { join, say, gift, run, raise, kingdom, engine } = setup();
  join('a', 'turk');
  join('k', 'kurdistan');
  gift('a', 'Universe', 10);
  say('a', '!fetih kurdistan');
  run(150);
  const beaten = kingdom('kurdistan');
  assert.equal(beaten.overlord, 'turk');
  assert.equal(beaten.annexed, true);
  assert.ok(beaten.landless && beaten.ruin, 'the palace burns');
  assert.ok(beaten.shieldUntil - engine.snapshot().serverTime <= rules.RUIN_MS);
  assert.equal(beaten.level, 1);
  assert.equal(beaten.power, 0);
  say('a', '!hedef kurdistan');
  assert.equal(engine.snapshot().wars.length, 0, 'your own vassal is not a target');
  assert.equal(beaten.freeAt, rules.INDEPENDENCE_POINTS);
  raise('kurdistan', 4); // past the 50,000 points of independence
  run(1);
  assert.equal(kingdom('kurdistan').overlord, undefined);
  assert.equal(kingdom('kurdistan').annexed, false);
});

test('a raid moves half of the beaten state to the winner', () => {
  const { join, say, gift, run, kingdom } = setup();
  join('a', 'turk');
  join('d', 'iran');
  run(40); // the building sites of the test level-ups finish first
  gift('a', 'Universe');
  const before = kingdom('iran');
  say('a', '!hedef iran');
  run(120);
  const after = kingdom('iran');
  assert.equal(after.overlord, 'turk');
  assert.ok(after.defense <= Math.ceil(before.defense / 2) + 1);
  assert.ok(after.trade <= Math.ceil(before.trade / 2) + 1);
});

test('an ally answers the call and marches on the same target', () => {
  const { engine, join, say, gift, raise, kingdom } = setup();
  join('a', 'turk');
  join('b', 'iran');
  raise('turk', rules.JOINT_CAMPAIGN_LEVEL);
  gift('a', 'Corgi', 2);
  gift('b', 'Corgi', 2);
  say('a', '!ittifak iran');
  say('b', '!ittifak turk');
  assert.equal(engine.snapshot().alliances.length, 1, 'two rulers are enough');
  say('a', '!hedef irak');
  say('a', '!destek');
  assert.ok(kingdom('turk').helpUntil > 0);
  say('b', '!katıl');
  const wars = engine.snapshot().wars;
  assert.deepEqual(wars.map((w) => [w.attacker, w.target, w.support]), [['turk', 'irak', undefined], ['iran', 'irak', 'turk']]);
});

test('an ally can rush to the rescue of a besieged friend', () => {
  const { engine, join, say, gift, run } = setup();
  join('a', 'turk');
  join('b', 'iran');
  join('e', 'irak');
  gift('a', 'Corgi');
  gift('b', 'Corgi', 4);
  gift('e', 'Motorcycle');
  say('a', '!ittifak iran');
  say('b', '!ittifak turk');
  say('e', '!hedef turk');
  say('a', '!destek');
  say('b', '!katıl');
  const relief = engine.snapshot().wars.find((w) => w.kind === 'relief');
  assert.ok(relief && relief.attacker === 'iran' && relief.target === 'turk');
  assert.equal(relief.castle, engine.snapshot().wars[0].castle, 'it rides to the castle under attack');
  run(60);
  assert.ok(!engine.snapshot().wars.some((w) => w.kind === 'relief'));
});

test('every state climbs seven levels under its own historical names', () => {
  const names = KINGDOM_IDS.map((id) => [1, 2, 3, 4, 5, 6, 7].map((level) => stageName(id, level)));
  assert.equal(new Set(names.flat()).size, KINGDOM_IDS.length * 7, 'no two states share a name');
});

test('a raided state gets a breather, not a day, and going to war itself ends even that', () => {
  const { join, say, gift, run, kingdom, engine } = setup();
  join('a', 'turk');
  join('d', 'iran');
  join('r', 'irak');
  gift('a', 'Universe');
  say('a', '!hedef iran');
  run(120);
  assert.equal(kingdom('iran').overlord, 'turk');
  const left = kingdom('iran').shieldUntil - engine.snapshot().serverTime;
  assert.ok(left > 0 && left <= rules.SHIELD_MS);
  gift('r', 'Universe');
  say('r', '!hedef iran');
  assert.equal(engine.snapshot().wars.length, 0, 'nobody may attack during the breather');
  gift('d', 'Universe');
  say('d', '!hedef irak');
  assert.equal(engine.snapshot().wars.length, 0, 'a beaten state rises only against its conqueror');
  say('d', '!hedef turk');
  assert.equal(kingdom('iran').shieldUntil, 0, 'declaring war gives the protection up');
});

test('the conqueror may strike back only once the beaten state has risen', () => {
  const { join, say, gift, run, kingdom, engine } = setup();
  join('a', 'turk');
  join('d', 'iran');
  gift('a', 'Universe');
  say('a', '!hedef iran');
  run(120);
  assert.equal(kingdom('iran').overlord, 'turk');
  say('a', '!hedef iran');
  assert.equal(engine.snapshot().wars.length, 0, 'at peace with its own vassal');
  gift('d', 'Universe');
  say('d', '!hedef turk');
  say('a', '!hedef iran');
  assert.deepEqual(
    engine.snapshot().wars.map((w) => [w.attacker, w.target]),
    [
      ['iran', 'turk'],
      ['turk', 'iran'],
    ],
  );
});

test('a state may be besieged three times a day, then it is left alone until midnight', () => {
  const { join, say, gift, run, skip, kingdom, engine } = setup();
  join('a', 'turk');
  join('d', 'iran');
  const left = () => kingdom('iran').shieldUntil - engine.snapshot().serverTime;
  const siege = () => {
    gift('a', 'Universe');
    say('a', '!hedef iran');
    assert.equal(engine.snapshot().wars.length, 1, 'the war is on');
    run(120);
    assert.equal(engine.snapshot().wars.length, 0, 'and over');
  };
  // the tribute of the last defeat ends before the next march
  const rest = () => run((rules.TRIBUTE_MS + rules.SHIELD_MS) / 1000);
  for (let war = 1; war < rules.SIEGES_PER_DAY; war++) {
    siege();
    assert.ok(left() <= rules.SHIELD_MS, `only a breather after war ${war}`);
    rest();
  }
  siege();
  assert.ok(left() > 60 * 60_000, 'safe for the rest of the day');
  rest();
  gift('a', 'Universe');
  say('a', '!hedef iran');
  assert.equal(engine.snapshot().wars.length, 0, 'no fourth war');
  skip(rules.DAY_MS);
  run(1);
  siege();
  assert.ok(left() <= rules.SHIELD_MS, 'the count starts over with the day');
});

test('trade, people and income grow by themselves, faster in a bigger state', () => {
  const { run, raise, kingdom } = setup();
  raise('turk', 4);
  const before = { turk: kingdom('turk'), iran: kingdom('iran') };
  run(120);
  const grown = (id: 'turk' | 'iran', key: 'population' | 'trade') => kingdom(id)[key] - before[id][key];
  assert.ok(grown('iran', 'population') >= 3);
  assert.ok(grown('turk', 'population') > grown('iran', 'population'));
  assert.ok(grown('turk', 'trade') > grown('iran', 'trade'));
  assert.ok(kingdom('iran').resources.gold > before.iran.resources.gold);
});

test('a principality can neither start a war nor be attacked', () => {
  let time = 5_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  assert.ok(engine.snapshot().kingdoms.every((k) => k.level === 1 && k.castles.length === 0), 'the map starts empty');
  let n = 0;
  const send = (event: Record<string, unknown>) => {
    time += 2500;
    engine.handle({ id: String(n++), ts: time, user: { userId: 'w', uniqueId: 'w', nickname: 'w' }, ...event } as LiveEvent);
  };
  send({ type: 'comment', text: '!turk' });
  send({ type: 'gift', giftName: 'Rose', count: 1, coins: 1 });
  send({ type: 'comment', text: '!hedef kurdistan' });
  assert.equal(engine.snapshot().wars.length, 0, 'too small to attack');
  send({ type: 'gift', giftName: 'Universe', count: 1, coins: 44999 });
  send({ type: 'comment', text: '!hedef kurdistan' });
  assert.equal(engine.snapshot().wars.length, 0, 'too small to be attacked');
});

test('levels follow the points at once: 25, 100, 300 thousand, one, 4.4 and 8.8 million', () => {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const turk = () => engine.snapshot().kingdoms.find((k) => k.id === 'turk')!;
  let n = 0;
  const send = (event: Record<string, unknown>) =>
    engine.handle({ id: String(n++), ts: time, user: { userId: 'w', uniqueId: 'w', nickname: 'w' }, ...event } as LiveEvent);
  const coins = (count: number) => send({ type: 'gift', giftName: 'Rose', count, coins: 1 });
  send({ type: 'comment', text: '!turk' });
  assert.deepEqual([...LEVEL_POINTS], [0, 25_000, 100_000, 300_000, 1_000_000, 4_400_000, 8_800_000]);
  coins(2499);
  assert.equal(turk().level, 1);
  coins(1);
  assert.equal(turk().level, 2);
  coins(7500);
  assert.equal(turk().level, 3);
  coins(20_000);
  assert.equal(turk().level, 4);
  coins(70_000);
  assert.equal(turk().level, 5);
  coins(339_999);
  assert.equal(turk().level, 5);
  coins(1);
  assert.equal(turk().level, 6);
  assert.equal(turk().nextAt, LEVEL_POINTS[6]);
});

test('joining an ally\'s campaign takes a sultanate', () => {
  const { engine, join, say, gift } = setup();
  join('a', 'turk');
  join('b', 'iran');
  gift('a', 'Corgi', 2);
  gift('b', 'Corgi', 2);
  say('a', '!ittifak iran');
  say('b', '!ittifak turk');
  say('a', '!hedef irak');
  say('a', '!destek');
  say('b', '!katıl');
  assert.equal(engine.snapshot().wars.length, 1);
});

test('the palace takes ten Universes, and the last level ten more', () => {
  const { join, gift, kingdom } = setup();
  join('a', 'turk');
  gift('a', 'Universe');
  assert.equal(kingdom('turk').level, 4);
  gift('a', 'Universe', 8);
  assert.equal(kingdom('turk').level, 5, 'nine are not enough');
  gift('a', 'Universe');
  assert.equal(kingdom('turk').level, 6);
  gift('a', 'Universe', 9);
  assert.equal(kingdom('turk').level, 6);
  gift('a', 'Universe');
  assert.equal(kingdom('turk').level, 7);
});

/** A sultanate of turks against a smaller iran holding `castles` castles. */
function threatened(castles: number) {
  const game = setup();
  const { join, say, gift, raise, keep, kingdom } = game;
  join('a', 'turk');
  join('d', 'iran');
  raise('iran', 4);
  raise('turk', rules.CONQUEST_LEVEL);
  gift('d', 'Galaxy');
  gift('a', 'Universe');
  keep('iran', castles);
  say('a', '!fetih iran');
  assert.ok(kingdom('turk').power > kingdom('iran').power);
  return game;
}

test('a smaller state may give up a castle without a fight: the garrison walks to another', () => {
  const { say, engine, kingdom, count, fx } = threatened(3);
  const before = { men: count('iran', 'soldier'), guards: count('iran', 'guard'), castles: kingdom('turk').castles.length };
  say('d', '!teslim');
  assert.equal(engine.snapshot().wars.length, 0);
  assert.equal(kingdom('iran').castles.length, 2);
  assert.equal(kingdom('turk').castles.length, before.castles + 1);
  // the columns that were on their way to the castle come home too
  assert.ok(count('iran', 'soldier') >= before.men && count('iran', 'guard') >= before.guards, 'not a man is lost');
  assert.ok(kingdom('iran').shieldUntil > engine.snapshot().serverTime);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.startsWith('Teslim!')));
});

test('the last castle is kept for tribute, once the ruler names it', () => {
  const { say, engine, kingdom } = threatened(1);
  const [castle] = kingdom('iran').castles;
  say('d', 'teslim');
  assert.equal(engine.snapshot().wars.length, 1, 'the castle has to be named');
  say('d', `teslim ${castle!.code}`);
  assert.equal(engine.snapshot().wars.length, 0);
  assert.equal(kingdom('iran').castles.length, 1);
  assert.equal(kingdom('iran').castles[0]!.tributeTo, 'turk');
});

test('only the ruler yields, and only to a bigger state', () => {
  const { join, say, engine, raise } = threatened(3);
  join('x', 'iran');
  say('x', '!teslim');
  assert.equal(engine.snapshot().wars.length, 1, 'not the ruler');
  raise('iran', rules.CONQUEST_LEVEL + 1);
  say('d', '!teslim');
  assert.equal(engine.snapshot().wars.length, 1, 'iran is the bigger one now');
});

/** turks bring kurdistan down, palace and all. */
function fallen() {
  const game = setup();
  const { join, say, gift, run, raise, keep, kingdom } = game;
  join('a', 'turk');
  join('k', 'kurdistan');
  raise('turk', rules.CONQUEST_LEVEL);
  gift('a', 'Universe', 5);
  keep('kurdistan', 0);
  say('a', '!fetih kurdistan');
  run(150);
  assert.equal(kingdom('kurdistan').annexed, true);
  return game;
}

const lands = (engine: GameEngine) => engine.snapshot().lands.map((l) => l.kingdom);

test('a fallen palace burns for a day; with no new bey its land goes to the winner', () => {
  const { engine, gift, run, skip, kingdom, fx } = fallen();
  const [x, z] = [kingdom('kurdistan').ruin!.x, kingdom('kurdistan').ruin!.z];
  assert.deepEqual(lands(engine), [], 'still burning');
  gift('k', 'Rose', 5); // small support raises nothing for a state without a bey
  assert.equal(kingdom('kurdistan').castles.length, 0);
  skip(rules.RUIN_MS);
  run(2);
  assert.equal(kingdom('kurdistan').ruin, undefined);
  assert.equal(kingdom('kurdistan').landless, true);
  assert.deepEqual(lands(engine), ['turk']);
  assert.ok(Math.hypot(engine.snapshot().lands[0]!.x - x, engine.snapshot().lands[0]!.z - z) < 0.1);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('bey çıkmadı')));
});

test('a new bey within the day saves the homeland, untouchable for three days', () => {
  const { engine, gift, run, kingdom } = fallen();
  gift('k', 'Galaxy'); // well past a beylik's worth of gifts
  run(1);
  const back = kingdom('kurdistan');
  assert.ok(!back.landless && !back.ruin && back.castles.length > 0);
  assert.equal(back.seat, undefined, 'at home');
  assert.ok(back.shieldUntil - engine.snapshot().serverTime > rules.REFOUND_SHIELD_MS - 60_000);
  assert.deepEqual(lands(engine), []);
});

test('after the day the new beylik starts on the frontier, outside the lost land', () => {
  const { engine, gift, run, skip, kingdom } = fallen();
  skip(rules.RUIN_MS);
  run(2);
  const [lost] = engine.snapshot().lands;
  gift('k', 'Money Gun');
  run(2);
  const back = kingdom('kurdistan');
  assert.ok(!back.landless && back.castles.length > 0);
  assert.ok(back.seat, 'the palace has moved');
  assert.ok(Math.hypot(back.seat![0] - lost!.x, back.seat![1] - lost!.z) > lost!.radius, 'not on the lost ground');
  assert.ok(back.shieldUntil - engine.snapshot().serverTime > rules.REFOUND_SHIELD_MS - 60_000);
  assert.deepEqual(lands(engine), ['turk'], 'the homeland stays taken');
});
