import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyStrength, capitalPoint, armyCount, armyAway, armyTotal, borderSpread, claimant, capitalClaim, castleClaim, KINGDOM_IDS, landRoute, emptyArmy, armyOf, attackPower, defencePower, UNITS, UNIT_KINDS, STANDARD_STATS, WORLD, SIEGE_DEPLOY_SECONDS, type Army, type Fx, type KingdomId, type LiveEvent, type UnitKind } from '@empire/shared';
import { GameEngine, rules } from '../src/index';
import { arm } from './fixtures';

const COINS: Record<string, number> = { Rose: 1, 'Finger Heart': 5, Galaxy: 1000, 'Gerry the Giraffe': 1000, Lion: 29999, Universe: 44999 };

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
    time += 2500; // stay under the chat rate limit
    send(id, { type: 'comment', text });
  };
  const gift = (id: string, giftName: string, count = 1) => {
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
  const strength = (id: KingdomId) =>
    kingdom(id).castles.reduce((sum, c) => sum + armyStrength(c.army), armyStrength(kingdom(id).army));
  const count = (id: KingdomId, unit: UnitKind) => kingdom(id).castles.reduce((sum, c) => sum + c.army[unit], kingdom(id).army[unit]);
  const results = () => fx.filter((e) => e.kind === 'battle');
  /** leaves a state only its first castles */
  const keep = (id: KingdomId, castles: number) => {
    const state = engine.serialize();
    let left = castles;
    state.castles = state.castles.filter((c) => c.kingdom !== id || left-- > 0);
  };
  return { engine, send, say, gift, run, fx, kingdom, strength, count, results, keep };
}

test('gifts are gold in the treasury, and only the ruler spends it on soldiers', () => {
  const { engine, say, send, kingdom, count, fx } = setup();
  const pay = (id: string, coins: number) => send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  say('a', '!turk');
  say('b', '!turk');
  pay('a', 100);
  pay('b', 40);
  assert.equal(kingdom('turk').treasury, 140);
  assert.equal(count('turk', 'soldier') + count('turk', 'cavalry'), 0, 'a gift brings no soldier by itself');
  say('b', '!asker 100');
  assert.equal(kingdom('turk').treasury, 140, 'a vizier cannot spend it');
  say('a', '!asker 100'); // 10 soldiers a gold
  say('a', '!süvari 100'); // 3 gold for 10
  say('a', '!okçu 100');
  say('a', '!mızraklı 100');
  say('a', '!tüfekli 100');
  assert.deepEqual(
    (['soldier', 'cavalry', 'archer', 'spearman', 'musketeer'] as const).map((unit) => count('turk', unit)),
    [100, 100, 100, 100, 100],
  );
  assert.equal(kingdom('turk').treasury, 140 - 10 - 30 - 10 - 20 - 50);
  say('a', 'topçu 2');
  assert.equal(count('turk', 'cannon'), 2);
  assert.equal(kingdom('turk').treasury, 0);
  say('a', '!topcu 1');
  assert.equal(count('turk', 'cannon'), 2, 'no gold, no gun');
  pay('a', 25);
  say('a', '!asker hepsi');
  assert.equal(count('turk', 'soldier'), 350);
  pay('a', 9);
  say('a', 'asker geliyor');
  assert.equal(kingdom('turk').treasury, 9, 'chat is not an order');
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('altınla')));
  assert.equal(engine.snapshot().prices.find((row) => row.kind === 'cannon')!.gold, 10);
});

test('the panel decides what soldiers cost, and nonsense is left out', () => {
  const { say, send, kingdom, count, engine } = setup();
  say('a', '!turk');
  send('a', { type: 'gift', giftName: 'Rose', count: 100, coins: 1 });
  engine.setPrices([{ kind: 'cavalry', per: 1, gold: 7 }, { kind: 'archer', gold: -5, per: 'çok' }]);
  say('a', '!süvari 3');
  assert.equal(count('turk', 'cavalry'), 3);
  assert.equal(kingdom('turk').treasury, 79);
  assert.deepEqual(engine.snapshot().prices.find((row) => row.kind === 'archer'), { kind: 'archer', command: 'okçu', per: 10, gold: 1 });
  engine.setPrices();
  say('a', '!süvari 10');
  assert.equal(kingdom('turk').treasury, 76);
});

test('the panel decides how hard soldiers strike, and the war is fought with those figures', () => {
  const outcome = (attack?: number) => {
    const { say, gift, run, engine, kingdom, results, keep } = setup();
    say('a', '!turk');
    say('m', '!irak');
    while (kingdom('irak').level < 5) engine.testLevelUp('irak');
    keep('irak', 5);
    if (attack) engine.setStats({ guard: { attack, defence: 4 } });
    for (const k of engine.serialize().kingdoms) k.army = emptyArmy();
    for (const c of engine.serialize().castles) c.army = c.kingdom === 'irak' ? armyOf({ archer: 30_000 }) : emptyArmy();
    gift('a', 'Galaxy');
    say('a', '!savaş irak');
    run(260);
    const battle = results()[0];
    return { winner: battle?.kind === 'battle' ? battle.winner : undefined, stats: engine.snapshot().units };
  };
  assert.equal(outcome().winner, 'irak');
  const stronger = outcome(400);
  assert.equal(stronger.winner, 'turk');
  assert.equal(stronger.stats.guard.attack, 400);
  assert.deepEqual(rules.unitStats({ soldier: { attack: -1, defence: 1e9, versus: { cavalry: 0, archer: 1, guard: 500 } } }).soldier, { attack: 1, defence: rules.STAT_MAX, versus: { guard: rules.COUNTER_MAX } });
});

test('every kind of soldier is strong against someone and weak against someone', () => {
  for (const kind of UNIT_KINDS) {
    assert.ok(Object.values(STANDARD_STATS[kind].versus).some((times) => times > 1), `${kind} beats someone`);
    assert.ok(UNIT_KINDS.some((other) => (STANDARD_STATS[other].versus[kind] ?? 1) > 1), `someone beats ${kind}`);
  }
  // half the enemy (by strength) is horsemen: the spears strike harder at that half only
  const spears = attackPower(armyOf({ spearman: 10 }), armyOf({ cavalry: 1, soldier: 2 }));
  assert.ok(Math.abs(spears - 10 * 1.5 * (0.5 * (8 / 3) + 0.5)) < 1e-9, `${spears}`);
  // and the panel may hand the advantage to another
  const stats = rules.unitStats({ spearman: { attack: 1.5, defence: 1.5, versus: { archer: 3 } } });
  assert.equal(attackPower(armyOf({ spearman: 10 }), armyOf({ cavalry: 1 }), stats), 15);
  assert.equal(attackPower(armyOf({ spearman: 10 }), armyOf({ archer: 1 }), stats), 45);
});

test('a garrison rises every 5,000 points and ten of them make a castle', () => {
  const { say, gift, kingdom, count, fx } = setup();
  for (const id of ['a', 'b', 'c']) say(id, '!turk');
  const posts = () => kingdom('turk').castles.map((c) => c.garrisons);
  gift('a', 'Finger Heart', 50); // 250 coins: 2,500 points
  assert.deepEqual(posts(), []);
  gift('b', 'Finger Heart', 50);
  assert.deepEqual(posts(), [1], 'the first garrison');
  gift('a', 'Finger Heart', 50); // 500 coins of one viewer: a garrison in their name
  assert.deepEqual(posts(), [1, 1]);
  assert.equal(kingdom('turk').castles[1].bey?.nickname, 'a');
  gift('c', 'Galaxy', 10); // 100,000 points and twenty garrisons of c's own
  assert.deepEqual(posts(), [10, 10, 2, 10, 10], 'the open posts fill first, then c gets two castles');
  const towns = kingdom('turk').castles.map((c) => c.code);
  assert.ok(towns.every((town) => WORLD.castleNames.includes(town)), `every post is named after a town: ${towns}`);
  assert.equal(new Set(towns).size, towns.length);
  assert.equal(count('turk', 'guard'), 250_000, 'the soldiers are all in the posts or the palace');
  assert.ok(kingdom('turk').castles.every((c) => c.army.guard > 0), 'and shared out among them');
  assert.ok(fx.some((e) => e.kind === 'castle' && e.kingdom === 'turk' && e.bey?.nickname === 'c'));
  gift('c', 'Universe', 4);
  assert.ok(kingdom('turk').castles.length > 30, 'there is no limit but the ground');
});

test('a castle is named after whoever raised the most garrisons in it', () => {
  const { say, send, kingdom, engine } = setup();
  const pay = (id: string, coins: number) => send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  say('a', '!turk');
  say('b', '!turk');
  pay('a', 1_000); // two garrisons of a's own
  const post = () => kingdom('turk').castles.find((c) => c.bey)!;
  assert.equal(post().bey?.nickname, 'a');
  // with no ground left b has to add to a's post
  const state = engine.serialize();
  const own = state.castles.find((c) => c.bey === 'a')!;
  engine['war']['raise'] = () => undefined;
  state.castles = [own];
  pay('b', 1_500);
  assert.equal(post().bey?.nickname, 'b');
  assert.equal(post().garrisons, 8, 'three from the points, three from b, on the two that were there');
});

test('castles rise on free land, never inside another state', () => {
  const { say, gift, kingdom, engine } = setup();
  say('a', '!turk');
  say('b', '!irak');
  gift('b', 'Universe'); // Irak is there first
  gift('a', 'Universe');
  const others = engine.snapshot().kingdoms.filter((k) => k.id !== 'turk');
  const claims = others.flatMap((k) => {
    const [x, z] = capitalPoint(k.id);
    return [{ kingdom: k.id, x, z, radius: capitalClaim(k.level) }, ...k.castles.map((c) => ({ kingdom: k.id, x: c.x, z: c.z, radius: castleClaim(c.garrisons) }))];
  });
  for (const castle of kingdom('turk').castles) assert.equal(claimant(castle.x, castle.z, claims), undefined);
  const places = engine.snapshot().kingdoms.flatMap((k) => k.castles.map((c) => `${c.x},${c.z}`));
  assert.equal(new Set(places).size, places.length, 'no two castles share a site');
});

test('likes and shares put soldiers into the castle the viewer chose', () => {
  const { say, gift, send, kingdom } = setup();
  say('a', '!irak');
  gift('a', 'Galaxy', 4);
  const [first, second] = kingdom('irak').castles;
  say('b', '!irak');
  say('b', second.code.toLowerCase());
  send('b', { type: 'like', count: 50 });
  send('b', { type: 'share' });
  const after = kingdom('irak').castles;
  assert.equal(armyStrength(after[0].army), armyStrength(first.army));
  assert.equal(after[1].army.soldier, second.army.soldier + 16 + rules.SHARE_SOLDIERS, 'three likes a soldier');
});

test('the top gift senders are King and two Viziers, and only the King declares war', () => {
  const { say, gift, kingdom } = setup();
  for (const id of ['a', 'b', 'c', 'd']) say(id, '!turk');
  gift('a', 'Rose', 2);
  gift('b', 'Galaxy');
  gift('c', 'Finger Heart', 3);
  gift('d', 'Rose');
  assert.equal(kingdom('turk').king?.id, 'b');
  assert.deepEqual(kingdom('turk').viziers.map((v) => v.id), ['c', 'a']);
  say('d', '!hedef !kurdistan');
  say('c', '!hedef !kurdistan');
  assert.equal(kingdom('turk').target, undefined, 'a vizier cannot start a war');
  say('b', '!hedef !kurdistan');
  assert.equal(kingdom('turk').target?.kingdom, 'kurdistan');
});

test('a strong raid breaks a capital without castles; the loser pays tribute for a while', () => {
  const { say, gift, run, kingdom, results, engine, strength } = setup();
  say('a', '!turk');
  say('k', '!kurdistan');
  gift('a', 'Universe');
  say('a', '!hedef kurdistan');
  assert.equal(engine.snapshot().wars.length, 1);
  assert.equal(engine.snapshot().wars[0].phase, 'march');
  run(120);
  const [battle] = results();
  assert.ok(battle.kind === 'battle' && !battle.conquered && battle.winner === 'turk');
  assert.equal(kingdom('kurdistan').overlord, 'turk');
  assert.equal(kingdom('kurdistan').annexed, false, 'a raid takes tribute, not the land');
  assert.ok(strength('turk') > 500, 'survivors came home');
  // a conquered kingdom cannot be attacked again
  say('a', '!hedef kurdistan');
  assert.equal(engine.snapshot().wars.length, 0);
  run(rules.TRIBUTE_MS / 1000);
  assert.equal(kingdom('kurdistan').overlord, undefined);
  say('a', '!hedef kurdistan');
  assert.equal(engine.snapshot().wars.length, 0, 'shielded after revival');
});

test('a raid marches with half of each garrison and puts the nearest castle under tribute', () => {
  const { say, gift, run, kingdom, results, engine, strength } = setup();
  say('a', '!turk');
  say('m', '!irak');
  gift('a', 'Galaxy', 10);
  // two givers, neither enough for a garrison of their own: 5,000 points, one post
  say('n', '!irak');
  gift('m', 'Finger Heart', 50);
  gift('n', 'Finger Heart', 50);
  assert.equal(kingdom('irak').castles.length, 1);
  run(1); // the army the Galaxies bought raises its garrisons first (5,000 soldiers each)
  const before = strength('turk');
  const castlesBefore = kingdom('turk').castles.length;
  say('a', '!hedef irak');
  const [war] = engine.snapshot().wars;
  const town = kingdom('irak').castles[0].code;
  assert.equal(war.castle, town);
  assert.ok(Math.abs(war.initial - before / 2) < before * 0.02);
  run(120);
  const [battle] = results();
  assert.ok(battle.kind === 'battle' && battle.code === town && battle.winner === 'turk');
  assert.deepEqual(kingdom('irak').castles.map((c) => c.tributeTo), ['turk'], 'the castle stays theirs and pays');
  assert.equal(kingdom('turk').castles.length, castlesBefore, 'a raid takes no castle');
  assert.equal(kingdom('irak').overlord, undefined);
});

test('a small raid fails against the walls', () => {
  const { say, gift, run, kingdom, results } = setup();
  say('a', '!iran');
  say('d', '!irak');
  gift('a', 'Finger Heart', 3);
  gift('d', 'Finger Heart', 2);
  say('a', '!hedef irak');
  run(200);
  const [battle] = results();
  assert.ok(battle.kind === 'battle' && battle.winner === 'irak' && !battle.conquered);
  assert.equal(kingdom('irak').overlord, undefined);
});

test('a castle full of defenders holds against a raid', () => {
  const { say, gift, run, results, strength } = setup();
  say('a', '!turk');
  say('d', '!irak');
  gift('a', 'Galaxy');
  gift('d', 'Universe', 2);
  say('a', '!hedef irak');
  run(150);
  const [battle] = results();
  assert.ok(battle.kind === 'battle' && battle.winner === 'irak');
  assert.ok(strength('irak') > 0);
});

test('a beaten state hands a fifth of every gift to its conqueror, and breaks free once it is strong again', () => {
  const { say, gift, run, kingdom, count, fx } = setup();
  say('a', '!turk');
  say('d', '!iran');
  gift('a', 'Universe');
  say('a', '!hedef iran');
  run(120);
  assert.equal(kingdom('iran').overlord, 'turk');
  const before = { turk: kingdom('turk').power, iran: kingdom('iran').power, mine: kingdom('iran').treasury, theirs: kingdom('turk').treasury };
  assert.equal(kingdom('iran').freeAt, before.iran + rules.INDEPENDENCE_POINTS);
  gift('d', 'Finger Heart', 100); // 5,000 points and 500 gold
  assert.equal(kingdom('iran').power, before.iran + 4000);
  assert.equal(kingdom('turk').power, before.turk + 1000);
  assert.equal(kingdom('iran').treasury, before.mine + 400);
  assert.equal(kingdom('turk').treasury, before.theirs + 100);
  gift('d', 'Galaxy', 6); // 48,000 of the 60,000 points stay: past the bar
  run(1);
  assert.equal(kingdom('iran').overlord, undefined);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('bağımsızlığını ilan etti')));
});

test('soldiers on the road still count', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  gift('a', 'Finger Heart');
  say('a', '!hedef iran');
  gift('a', 'Universe'); // the whole army marches off at once
  const snapshot = engine.snapshot();
  const turk = snapshot.kingdoms.find((k) => k.id === 'turk')!;
  const home = turk.castles.reduce((sum, c) => sum + armyCount(c.army), armyCount(turk.army));
  assert.equal(home, 0, 'nobody is left behind');
  assert.equal(armyAway(snapshot, 'turk'), 1_125_125);
  assert.equal(armyTotal(snapshot, turk), 1_125_125);
});

test('Universe charges the chosen target at once', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  gift('a', 'Finger Heart');
  say('a', '!hedef iran');
  const before = engine.snapshot().wars[0];
  gift('a', 'Universe');
  const after = engine.snapshot().wars[0];
  assert.ok(after.arrivesAt <= before.arrivesAt);
  assert.equal(after.army.soldier, 125);
  assert.equal(after.army.elite, 1_125_000);
});

test('!geri brings the army home, and allies cannot be attacked', () => {
  const { say, send, gift, engine, strength } = setup();
  say('a', '!turk');
  say('a2', '!turk');
  say('b', '!iran');
  say('b2', '!iran');
  gift('a', 'Galaxy');
  say('a', '!hedef irak');
  say('a', '!geri');
  assert.equal(engine.snapshot().wars.length, 0);
  assert.equal(strength('turk'), 100_000, 'the guards of the Galaxy came home');
  for (const [id] of [['a2'], ['b'], ['b2']]) send(id, { type: 'like', count: 1 });
  for (const id of ['a', 'a2']) say(id, '!ittifak iran');
  for (const id of ['b', 'b2']) say(id, '!ittifak turk');
  say('a', '!hedef iran');
  assert.equal(engine.snapshot().wars.length, 0);
});

test('wars survive a restart', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  gift('a', 'Galaxy');
  say('a', '!hedef iran');
  const restored = new GameEngine({ state: JSON.parse(JSON.stringify(engine.serialize())) });
  assert.equal(restored.snapshot().wars.length, 1);
});

test('"!savaş irak" orders the same campaign as "!hedef irak"', () => {
  const { say, gift, fx } = setup();
  say('a', '!turk');
  say('b', '!irak');
  gift('a', 'Lion');
  say('a', '!savaş irak');
  const war = fx.find((e) => e.kind === 'war');
  assert.ok(war && war.kind === 'war' && war.attacker === 'turk' && war.target === 'irak');
});

test('an army from Anatolia marches straight to Mesopotamia, not round by the Sinai', () => {
  const route = landRoute(capitalPoint('turk'), capitalPoint('irak'));
  assert.equal(route.length, 2);
});

test('a save from before castles keeps its army and earns its castles back', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  gift('a', 'Lion');
  const old = JSON.parse(JSON.stringify(engine.serialize()));
  // the shape the game saved before points and castles
  const army = old.castles.filter((c: any) => c.kingdom === 'turk').reduce((sum: number, c: any) => sum + c.army.heavy, 0);
  old.garrisons = [{ code: 'G1', kingdom: 'turk', slot: 0, level: 1, army: { heavy: army } }];
  delete old.castles;
  for (const k of old.kingdoms) {
    delete k.points;
    delete k.granted;
    k.level = 1;
    k.growth = 0;
  }
  // opened the same day it was saved: a later month would start every state afresh
  const restored = new GameEngine({ state: old, now: () => old.savedAt + 1000 });
  restored.tick(1);
  const turk = restored.snapshot().kingdoms.find((k) => k.id === 'turk')!;
  assert.equal(turk.power, 3_750_000);
  assert.equal(turk.level, 5);
  assert.ok(turk.castles.length > 30);
  assert.equal(turk.castles.reduce((sum, c) => sum + c.army.heavy, turk.army.heavy), 750_000);
});

test('castles left off the sites by a redrawn map move to the nearest free one', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  gift('a', 'Galaxy');
  const saved = JSON.parse(JSON.stringify(engine.serialize()));
  const [first] = saved.castles;
  const home = [first.x, first.z];
  first.x += 0.7;
  const restored = new GameEngine({ state: saved }).snapshot().kingdoms.find((k) => k.id === 'turk')!;
  assert.deepEqual([restored.castles[0].x, restored.castles[0].z], home);
  assert.equal(new Set(restored.castles.map((c) => `${c.x},${c.z}`)).size, restored.castles.length);
});

test('a state nobody has supported for three days loses its protection', () => {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) => {
    time += 2500;
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  };
  const state = (id: KingdomId) => engine.snapshot().kingdoms.find((k) => k.id === id)!;
  send('a', { type: 'comment', text: '!turk' });
  send('a', { type: 'gift', giftName: 'Universe', count: 1, coins: 44999 });
  arm(engine, 'a', 'Universe');
  send('a', { type: 'comment', text: '!hedef kurdistan' });
  assert.equal(engine.snapshot().wars.length, 0, 'a beylik is protected while the three days run');
  time += rules.ABANDON_MS;
  send('a', { type: 'like', count: 1 });
  send('k', { type: 'comment', text: '!irak' });
  send('k', { type: 'like', count: 1 });
  engine.tick(1);
  assert.equal(state('kurdistan').abandoned, true);
  assert.equal(state('irak').abandoned, false, 'a like is support enough');
  assert.equal(state('turk').abandoned, false);
  send('a', { type: 'comment', text: '!hedef irak' });
  assert.equal(engine.snapshot().wars.length, 0);
  send('a', { type: 'comment', text: '!hedef kurdistan' });
  assert.equal(engine.snapshot().wars.length, 1);
});

test('support beyond thirty castles keeps widening the borders', () => {
  assert.equal(borderSpread(1_500_000), 0);
  assert.equal(borderSpread(2_500_000), 4);
  assert.equal(borderSpread(100_000_000), 9);
});

test('gifts found a principality, which falls with its castle and can be founded again', () => {
  let time = 1_000_000;
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  let n = 0;
  const send = (id: string, event: Record<string, unknown>) => {
    time += 2500;
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname: id }, ...event } as LiveEvent);
  };
  const gift = (id: string, giftName: string, coins: number) => send(id, { type: 'gift', giftName, count: 1, coins });
  const castles = (id: KingdomId) => engine.snapshot().kingdoms.find((k) => k.id === id)!.castles;
  const owned = (id: KingdomId, bey: string) => castles(id).filter((c) => c.bey?.nickname === bey);

  send('kemal', { type: 'comment', text: '!kurdistan' });
  gift('kemal', 'Rose', 499);
  assert.equal(owned('kurdistan', 'kemal').length, 0, 'one coin short');
  gift('kemal', 'Rose', 1001);
  const [own] = owned('kurdistan', 'kemal');
  assert.equal(own.garrisons, 3, 'a garrison for every 500 coins');
  assert.equal(engine.snapshot().kingdoms.find((k) => k.id === 'kurdistan')!.treasury, 1500, 'the gift itself is gold');
  gift('kemal', 'Rose', 500);
  assert.equal(owned('kurdistan', 'kemal').length, 1, 'one principality each');
  assert.equal(owned('kurdistan', 'kemal')[0].garrisons, 4);

  send('ali', { type: 'comment', text: '!turk' });
  gift('ali', 'Universe', 44999);
  arm(engine, 'ali', 'Universe');
  while (engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.level < rules.CONQUEST_LEVEL) engine.testLevelUp('turk');
  time += 2500;
  // only the viewer's own post is left to take, of a state big enough to be at war
  const state = engine.serialize();
  state.kingdoms.find((k) => k.id === 'kurdistan')!.level = rules.WAR_LEVEL;
  state.castles = state.castles.filter((c) => c.kingdom !== 'kurdistan' || c.bey);
  send('ali', { type: 'comment', text: '!fetih kurdistan' });
  for (let i = 0; i < 900 && engine.snapshot().wars.length; i++) {
    time += 1000;
    engine.tick(1);
  }
  assert.equal(owned('kurdistan', 'kemal').length, 0, 'the castle fell');
  assert.ok(castles('turk').some((c) => c.x === own.x && c.z === own.z && !c.bey));
  assert.equal(engine.getPlayer('kemal')!.castle, undefined);
  gift('kemal', 'Rose', 499);
  assert.equal(owned('kurdistan', 'kemal').length, 0);
  gift('kemal', 'Rose', 1);
  assert.equal(owned('kurdistan', 'kemal').length, 1, 'founded again');

  time += rules.DAY_MS;
  send('kemal', { type: 'comment', text: '!iran' });
  assert.equal(owned('kurdistan', 'kemal').length, 1, 'there is no walking over to another state');
  assert.equal(engine.getPlayer('kemal')!.kingdom, 'kurdistan');
});

test('a siege takes a minute at least, and either outcome gives the state a breather', () => {
  const { say, gift, run, kingdom, results, engine } = setup();
  say('a', '!turk');
  gift('a', 'Universe'); // overwhelming
  say('a', '!hedef irak');
  const [war] = engine.snapshot().wars;
  run(Math.ceil((war.arrivesAt - war.startedAt) / 1000) + SIEGE_DEPLOY_SECONDS + rules.SIEGE_MIN_SECONDS - 5);
  assert.equal(results().length, 0, 'still fighting');
  assert.equal(engine.snapshot().wars[0].phase, 'battle');
  run(10);
  assert.equal(results().length, 1);
  const shield = kingdom('irak').shieldUntil - engine.snapshot().serverTime;
  assert.ok(shield > rules.SHIELD_MS - 60_000 && shield <= rules.SHIELD_MS);
});

test('help marches to a siege: "savunma" from the court, "saldır" from the attacker', () => {
  const { say, gift, run, engine, fx, results } = setup();
  say('a', '!turk');
  say('d', '!irak');
  gift('a', 'Galaxy', 10);
  gift('d', 'Galaxy', 10);
  say('a', '!hedef irak');
  const march = engine.snapshot().wars[0];
  run(Math.ceil((march.arrivesAt - march.startedAt) / 1000) + 1);
  const siege = engine.snapshot().wars[0];
  assert.equal(siege.phase, 'battle');
  assert.equal(siege.convoys.length, 0);
  say('d', 'savunma');
  say('a', 'saldır');
  const [help, more] = engine.snapshot().wars[0].convoys;
  assert.ok(help.defending && armyStrength(help.army) > 0);
  assert.ok(!more.defending && armyStrength(more.army) > 0);
  assert.ok(help.arrivesAt - help.startedAt >= rules.CONVOY_SECONDS_MIN * 1000, 'it takes a while to get there');
  run(rules.CONVOY_SECONDS_MAX + 1);
  assert.equal(engine.snapshot().wars[0]?.convoys.length ?? 0, 0, 'arrived');
  run(rules.BATTLE_MAX_SECONDS);
  assert.equal(results().length, 1);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.live), 'the host follows the fighting');
});

test('an army worn away before its reinforcements arrive has lost', () => {
  const { say, gift, run, engine, results, kingdom } = setup();
  say('a', '!iran');
  say('d', '!irak');
  gift('a', 'Finger Heart', 3); // a handful
  gift('d', 'Universe');
  say('a', '!hedef irak');
  const march = engine.snapshot().wars[0];
  run(Math.ceil((march.arrivesAt - march.startedAt) / 1000) + SIEGE_DEPLOY_SECONDS + rules.SIEGE_MIN_SECONDS - 6);
  gift('a', 'Universe'); // too late: still on the road when the last man falls
  assert.equal(engine.snapshot().wars[0].convoys.length, 1);
  run(8);
  const [battle] = results();
  assert.ok(battle.kind === 'battle' && battle.winner === 'irak');
  assert.ok(kingdom('irak').shieldUntil > engine.snapshot().serverTime);
});

test('a castle under tribute sends its share of every gift until its state has grown again', () => {
  const { say, gift, run, kingdom, engine, fx, keep } = setup();
  say('a', '!turk');
  say('m', '!irak');
  while (kingdom('irak').level < 5) engine.testLevelUp('irak');
  keep('irak', 5);
  gift('a', 'Universe');
  say('a', '!savaş irak');
  run(120);
  assert.equal(kingdom('irak').castles.length, 5);
  assert.equal(kingdom('irak').castles.filter((c) => c.tributeTo === 'turk').length, 1);
  const before = { turk: kingdom('turk').power, irak: kingdom('irak').power };
  gift('m', 'Finger Heart', 40); // 2,000 points; one castle of five pays: a quarter of the four free ones
  assert.equal(kingdom('turk').power, before.turk + 500);
  assert.equal(kingdom('irak').power, before.irak + 1500);
  say('a', '!savaş irak');
  assert.equal(engine.snapshot().wars.length, 0, 'a day of peace after a war');
  while (kingdom('irak').level < 6) engine.testLevelUp('irak');
  run(1);
  assert.ok(kingdom('irak').castles.every((c) => !c.tributeTo));
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('haraç vermeyi kesti')));
});

test('a castle lost in a war empties, likes fill it again, and with nobody left it goes to the winner', () => {
  const { say, gift, run, send, kingdom, engine, fx, keep } = setup();
  say('a', '!turk');
  say('m', '!irak');
  send('m', { type: 'like', count: 3 }); // the state has a people
  while (kingdom('irak').level < 5) engine.testLevelUp('irak');
  keep('irak', 5);
  gift('a', 'Universe');
  say('a', '!savaş irak');
  run(120);
  const paying = () => kingdom('irak').castles.find((c) => c.tributeTo === 'turk');
  const lost = paying()!.code;
  assert.equal(paying()!.folk, rules.CASTLE_FOLK);
  const people = kingdom('irak').folk;
  run(5 * 60);
  assert.equal(paying()!.folk, rules.CASTLE_FOLK - rules.CASTLE_FOLK_LOSS);
  assert.equal(kingdom('irak').folk, people - rules.CASTLE_FOLK_LOSS);
  send('m', { type: 'like', count: 3 });
  assert.equal(paying()!.folk, rules.CASTLE_FOLK - rules.CASTLE_FOLK_LOSS + 3);
  run(100 * 60);
  assert.equal(paying(), undefined);
  assert.equal(kingdom('irak').castles.length, 4);
  assert.ok(kingdom('turk').castles.some((c) => c.code === lost), 'the walls are the attacker\'s');
  assert.ok(kingdom('irak').folk >= rules.FOLK_MIN);
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('halksız kaldı')));
});

test('people never drift away, and past five thousand every third newcomer is a soldier', () => {
  const { say, send, run, kingdom, engine, count } = setup();
  say('a', '!turk');
  send('a', { type: 'like', count: 3 });
  const people = kingdom('turk').folk;
  run(3600);
  assert.equal(kingdom('turk').folk, people, 'silence costs nothing');
  engine.serialize().kingdoms.find((k) => k.id === 'turk')!.folk = rules.FOLK_CIVILIANS - 1;
  const soldiers = count('turk', 'soldier');
  send('a', { type: 'like', count: 10 });
  // ten likes are three soldiers of their own; nine newcomers over the line send three more
  assert.equal(count('turk', 'soldier'), soldiers + 6);
});

test('"geri çekil" calls the army home, and only the ruler may say it', () => {
  const { say, gift, engine } = setup();
  say('a', '!turk');
  say('v', '!turk');
  gift('a', 'Universe');
  gift('v', 'Galaxy'); // vizier
  say('a', '!savaş irak');
  say('v', 'geri çekil');
  say('v', '!geri');
  assert.equal(engine.snapshot().wars.length, 1, 'a vizier cannot call it off');
  say('a', 'Geri Çekil!');
  assert.equal(engine.snapshot().wars.length, 0);
});


test('an overrun capital moves to the state border, and goes home when the ground is won back', () => {
  const { engine, run, kingdom } = setup();
  const state = engine.serialize();
  const [hx, hz] = capitalPoint('kurdistan');
  const sites = (WORLD.castleSites as [number, number][])
    .map(([x, z]) => ({ x, z, d: Math.hypot(x - hx, z - hz) }))
    .sort((a, b) => a.d - b.d);
  let id = 90_000;
  const castle = (of: KingdomId, at: { x: number; z: number }) => {
    const c = { id: id++, kingdom: of, n: id - 90_000, x: at.x, z: at.z, garrisons: 1, army: emptyArmy(), wallDamage: 0 };
    state.castles.push(c);
    return c;
  };
  const near = sites.filter((s) => s.d < rules.OVERRUN_RADIUS);
  assert.ok(near.length >= rules.OVERRUN_CASTLES, 'the test needs ground around the capital');
  const border = sites.find((s) => s.d > rules.OVERRUN_RADIUS + 8)!;

  for (const s of near.slice(0, rules.OVERRUN_CASTLES - 1)) castle('turk', s);
  run(1);
  assert.equal(kingdom('kurdistan').seat, undefined, 'a few neighbours are not an occupation');

  castle('turk', near[rules.OVERRUN_CASTLES - 1]);
  const own = castle('kurdistan', border);
  run(1);
  assert.deepEqual(kingdom('kurdistan').seat, [own.x, own.z], 'the palace moved into its own castle');

  own.kingdom = 'turk';
  run(1);
  const bare = kingdom('kurdistan').seat!;
  assert.ok(bare, 'with nothing left it starts again on free ground');
  assert.ok(state.castles.every((c) => Math.hypot(c.x - bare[0], c.z - bare[1]) >= 3));

  for (const c of state.castles) if (Math.hypot(c.x - hx, c.z - hz) < rules.OVERRUN_RADIUS) c.kingdom = 'kurdistan';
  run(1);
  assert.equal(kingdom('kurdistan').seat, undefined, 'home again');
});

test('a castle is chosen by naming its town, however it is typed', () => {
  const { say, gift, kingdom, engine } = setup();
  say('a', '!turk');
  gift('a', 'Galaxy', 10);
  const [first, second] = kingdom('turk').castles.map((c) => c.code);
  say('a', first.toLocaleLowerCase('tr-TR'));
  assert.equal(engine.getPlayer('a')?.castle, first);
  say('a', `!kale ${second}`);
  assert.equal(engine.getPlayer('a')?.castle, second);
  say('a', `${first} kalesi`);
  assert.equal(engine.getPlayer('a')?.castle, first);
  say('a', 'k2');
  assert.equal(engine.getPlayer('a')?.castle, second, 'the old numbers still work');
});

test('a fallen palace is announced by the name of its city', () => {
  const { kingdom } = setup();
  assert.equal(kingdom('turk').city, 'İstanbul');
});

test('points never raise a castle on the homeland of another people', () => {
  const { say, gift, kingdom } = setup();
  for (const [viewer, id] of [['a', 'turk'], ['b', 'kurdistan'], ['c', 'irak'], ['d', 'arap'], ['e', 'alman']]) {
    say(viewer, `!${id}`);
    gift(viewer, 'Universe', 3);
  }
  for (const id of ['turk', 'kurdistan', 'irak', 'arap', 'alman'] as const) {
    assert.ok(kingdom(id).castles.length > 0, `${id} has castles`);
    for (const c of kingdom(id).castles) {
      const own = Math.hypot(c.x - capitalPoint(id)[0], c.z - capitalPoint(id)[1]);
      for (const other of KINGDOM_IDS.filter((o) => o !== id)) {
        const theirs = Math.hypot(c.x - capitalPoint(other)[0], c.z - capitalPoint(other)[1]);
        assert.ok(theirs >= rules.OVERRUN_RADIUS || theirs >= own, `${id} castle ${c.code} stands in the homeland of ${other}`);
      }
    }
  }
});

test('!ordugah gathers the army at a camp before the enemy, and the assault sets out from there', () => {
  const { say, gift, run, engine, kingdom, strength } = setup();
  say('a', '!turk');
  say('b', '!iran');
  say('b2', '!iran');
  gift('a', 'Galaxy', 10);
  gift('b', 'Galaxy', 6);
  gift('b2', 'Galaxy', 6);
  const atHome = strength('turk');
  say('a', '!ordugah iran');
  const war = () => engine.snapshot().wars.find((w) => w.attacker === 'turk')!;
  assert.equal(war().phase, 'muster');
  assert.ok(strength('turk') <= atHome * 0.21, 'a fifth stays to guard home');
  const camp = war().camp!;
  const goal = kingdom('iran').castles.find((c) => c.code === war().castle)!;
  const away = Math.hypot(camp[0] - goal.x, camp[1] - goal.z);
  assert.ok(away >= 3 && away <= 15, `the camp stands before the walls, not ${away} away`);
  assert.ok(war().convoys.some((c) => c.defending), 'the other garrisons march to the threatened castle');
  say('a', 'saldır');
  assert.equal(war().phase, 'muster', 'not before the army has gathered');
  run(40);
  say('a', 'saldır');
  assert.equal(war().phase, 'march');
  assert.deepEqual(war().from, [camp]);
  run(rules.ASSAULT_SECONDS + 1);
  assert.equal(war().phase, 'battle');
});

test('a gathered army does not wait for ever, and a Universe sends it at once', () => {
  const { say, gift, run, engine } = setup();
  say('a', '!turk');
  gift('a', 'Galaxy', 4);
  say('a', '!ordugah iran');
  run(rules.MARCH_SECONDS_MAX + rules.CAMP_SECONDS + 1);
  assert.notEqual(engine.snapshot().wars[0]?.phase, 'muster');
  const second = setup();
  second.say('a', '!turk');
  second.gift('a', 'Galaxy', 4);
  second.say('a', 'ordugâh kur iran');
  assert.equal(second.engine.snapshot().wars[0].phase, 'muster');
  second.gift('a', 'Universe');
  assert.equal(second.engine.snapshot().wars[0].phase, 'march');
});

test('only the ruler pitches a war camp, and it can be struck again', () => {
  const { say, gift, engine, strength } = setup();
  say('a', '!turk');
  say('v', '!turk');
  gift('a', 'Galaxy', 4);
  gift('v', 'Finger Heart');
  say('v', '!ordugah iran');
  assert.equal(engine.snapshot().wars.length, 0);
  const home = strength('turk');
  say('a', '!ordugah iran');
  say('a', 'geri çekil');
  assert.equal(engine.snapshot().wars.length, 0);
  assert.equal(strength('turk'), home, 'everybody is home again');
});

test('an ally joins the camp and storms with the leader', () => {
  const { say, send, gift, run, engine } = setup();
  say('a', '!turk');
  say('a2', '!turk');
  say('c', '!irak');
  say('c2', '!irak');
  gift('a', 'Galaxy', 10);
  gift('c', 'Galaxy', 2);
  for (const id of ['a2', 'c2']) send(id, { type: 'like', count: 1 });
  for (const id of ['a', 'a2']) say(id, '!ittifak irak');
  for (const id of ['c', 'c2']) say(id, '!ittifak turk');
  engine.serialize().kingdoms.find((k) => k.id === 'turk')!.level = rules.JOINT_CAMPAIGN_LEVEL;
  say('a', '!ordugah iran');
  say('a', '!destek');
  say('c', '!katıl');
  const wars = () => engine.snapshot().wars;
  const ally = () => wars().find((w) => w.attacker === 'irak')!;
  assert.equal(ally().phase, 'muster');
  assert.equal(ally().support, 'turk');
  run(40);
  say('a', 'saldır');
  run(1);
  assert.equal(ally().phase, 'march');
});

test('!fetih at the camp turns the raid into a conquest and brings the home guard', () => {
  const { say, gift, run, engine, strength } = setup();
  say('a', '!turk');
  say('b', '!iran');
  gift('a', 'Galaxy', 10);
  gift('b', 'Galaxy', 6);
  engine.serialize().kingdoms.find((k) => k.id === 'turk')!.level = rules.CONQUEST_LEVEL;
  say('a', '!ordugah iran');
  run(40);
  say('a', '!fetih iran');
  const war = engine.snapshot().wars.find((w) => w.attacker === 'turk')!;
  assert.equal(war.kind, 'conquest');
  assert.equal(war.phase, 'march');
  assert.ok(war.convoys.some((c) => !c.defending), 'the home guard follows');
  assert.equal(strength('turk'), 0);
});

/** A raid on one castle with exactly these troops on each side; nobody sends help. */
function siege(attackers: Partial<Army>, defenders: Partial<Army>, seconds = 190) {
  const s = setup();
  s.say('a', '!turk');
  s.say('b', '!iran');
  s.gift('a', 'Galaxy');
  s.gift('b', 'Galaxy');
  s.say('a', '!hedef iran');
  const state = s.engine.serialize();
  const war = state.wars[0];
  war.army = armyOf(attackers);
  war.initial = armyStrength(war.army);
  war.convoys = [];
  const castle = state.castles.find((c) => c.id === war.castle)!;
  castle.army = armyOf(defenders);
  s.run(Math.ceil((war.arrivesAt - war.startedAt) / 1000) + SIEGE_DEPLOY_SECONDS - 1);
  let fought = 0;
  while (!s.results().length && fought < seconds) {
    s.run(1);
    fought++;
  }
  const [battle] = s.results();
  return { winner: battle?.kind === 'battle' ? battle.winner : undefined, war: s.engine.snapshot().wars[0], fought };
}

test('a castle falls only to more than twice the strength that holds it', () => {
  const held = { soldier: 10_000 };
  assert.equal(siege({ soldier: 18_000 }, held).winner, 'iran');
  assert.equal(siege({ soldier: 26_000 }, held).winner, 'turk');
});

test('behind the walls two attackers die for every defender', () => {
  const s = siege({ soldier: 30_000 }, { soldier: 10_000 }, 30);
  assert.equal(s.winner, undefined, 'still fighting');
  const lost = 30_000 - s.war.army.soldier;
  const fallen = 10_000 - s.war.defenderStrength;
  assert.ok(Math.abs(lost / fallen - 2) < 0.05, `${lost} for ${fallen}`);
  assert.equal(s.war.bonus, 2);
  assert.equal(s.war.attack, Math.round(attackPower(s.war.army)));
});

test('every kind of troop attacks and holds in its own way', () => {
  // the same attackers: archers on the wall stop them, horsemen shut in a castle do not
  assert.equal(siege({ soldier: 45_000 }, { archer: 10_000 }).winner, 'iran');
  assert.equal(siege({ soldier: 45_000 }, { cavalry: 10_000 }).winner, 'turk');
  for (const unit of Object.keys(UNITS) as UnitKind[]) assert.ok(UNITS[unit].attack > 0 && UNITS[unit].defence > 0, unit);
  assert.ok(UNITS.archer.defence > UNITS.archer.attack && UNITS.mace.attack > UNITS.mace.defence);
  assert.equal(defencePower(armyOf({ archer: 100 })), 240);
});

test('cannons break the walls long before men on foot do', () => {
  const guns = siege({ cannon: 1_000 }, { soldier: 100_000 }, 10);
  const foot = siege({ soldier: 60_000 }, { soldier: 100_000 }, 10);
  assert.equal(guns.war.walls, 0);
  assert.equal(guns.war.bonus, rules.BREACH_DEFENCE_BONUS);
  assert.ok(foot.war.walls > 0.8);
});

test('ten cannons open a breach with each volley, and a hundred breaches bring the walls down', () => {
  const breaches = (cannon: number) => Math.round((1 - siege({ cannon }, { soldier: 1_000 }, 2 * rules.VOLLEY_SECONDS).war.walls) * 100);
  assert.equal(breaches(9), 0);
  assert.ok(Math.abs(breaches(100) - 20) <= 2, `${breaches(100)}`);
  assert.equal(breaches(500), 100);
});

test('once the guns bring the walls down it is man for man', () => {
  // half as strong again as the defence: not enough against walls, enough in the ruins
  assert.equal(siege({ soldier: 150_000 }, { soldier: 100_000 }).winner, 'iran');
  assert.equal(siege({ soldier: 100_000, cannon: 170 }, { soldier: 100_000 }).winner, 'turk');
});

test('a horseman is worth two soldiers, a spearman two horsemen, a musketeer three of either', () => {
  const duel = (a: UnitKind, b: UnitKind) => attackPower(armyOf({ [a]: 1 }), armyOf({ [b]: 1 })) / defencePower(armyOf({ [b]: 1 }), armyOf({ [a]: 1 }));
  assert.equal(duel('cavalry', 'soldier'), 2);
  assert.equal(duel('spearman', 'cavalry'), 2);
  assert.equal(duel('musketeer', 'soldier'), 3);
  assert.equal(duel('musketeer', 'cavalry'), 3);
  // and in a siege: the same horsemen take a castle held by soldiers, not one held by spears
  assert.equal(siege({ cavalry: 30_000 }, { soldier: 10_000 }).winner, 'turk');
  assert.equal(siege({ cavalry: 30_000 }, { spearman: 10_000 }).winner, 'iran');
});

test('cannons in an old save are cut to the new count, once', () => {
  const old = JSON.parse(JSON.stringify(setup().engine.serialize()));
  old.version = 1;
  old.kingdoms[0].army.cannon = 75_000;
  const once = new GameEngine({ state: old });
  assert.equal(once.serialize().kingdoms[0].army.cannon, 500);
  const twice = new GameEngine({ state: JSON.parse(JSON.stringify(once.serialize())) });
  assert.equal(twice.serialize().kingdoms[0].army.cannon, 500);
});

test('the more artillery, the sooner the castle falls', () => {
  const taken = (cannon: number) => siege({ soldier: 30_000, cannon }, { soldier: 10_000 });
  const [none, some, many] = [taken(0), taken(100), taken(400)];
  for (const s of [none, some, many]) assert.equal(s.winner, 'turk');
  assert.ok(none.fought >= 58 && some.fought < none.fought - 10 && many.fought < some.fought - 5, `${none.fought} ${some.fought} ${many.fought}`);
  assert.ok(many.fought <= 30);
});

test('a share brings one cannon along with its soldiers', () => {
  const { say, send, kingdom } = setup();
  say('a', '!turk');
  send('a', { type: 'share' });
  const turk = kingdom('turk');
  assert.equal(turk.army.cannon + turk.castles.reduce((sum, c) => sum + c.army.cannon, 0), rules.SHARE_CANNONS);
});

test('a won attack puts 10 gold in the treasury of the state that led it', () => {
  const { say, gift, run, kingdom, results, engine } = setup();
  say('a', '!turk');
  gift('a', 'Universe'); // overwhelming
  say('a', '!hedef irak');
  const before = kingdom('turk').treasury;
  const [war] = engine.snapshot().wars;
  run(Math.ceil((war.arrivesAt - war.startedAt) / 1000) + SIEGE_DEPLOY_SECONDS + rules.SIEGE_MIN_SECONDS + 10);
  assert.equal(results().length, 1);
  assert.equal(kingdom('turk').treasury, before + rules.ATTACK_GOLD);
  assert.equal(kingdom('irak').treasury, 0, 'the beaten state is paid nothing');
});
