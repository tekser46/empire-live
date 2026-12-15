import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyCount, armyStrength, KINGDOM_IDS, type Fx, type KingdomId, type LiveEvent } from '@empire/shared';
import { GameEngine, rules } from '../src/index';
import { arm } from './fixtures';

const COINS: Record<string, number> = { Rose: 1, 'Finger Heart': 5, Galaxy: 1000, Lion: 29999 };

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
  const like = (id: string, count = 1) => send(id, { type: 'like', count });
  const join = (id: string, k: KingdomId) => {
    say(id, `!${k}`);
    like(id);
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
  const skip = (ms: number) => (time += ms);
  return { engine, send, say, like, join, gift, run, skip, fx, kingdom };
}

test('name a state, like to join its people, send a rose to be a soldier', () => {
  const { engine, say, like, gift, kingdom } = setup();
  say('a', 'Kürdistan');
  assert.equal(engine.getPlayer('a')?.kingdom, 'kurdistan');
  assert.equal(engine.getPlayer('a')?.citizen, false);
  assert.equal(kingdom('kurdistan').members, 0, 'a guest is not one of the people yet');
  const sites = kingdom('kurdistan').buildings.length;
  say('a', '!insaat');
  assert.equal(kingdom('kurdistan').buildings.length, sites);
  like('a');
  assert.equal(engine.getPlayer('a')?.citizen, true);
  assert.equal(kingdom('kurdistan').members, 1);
  assert.equal(kingdom('kurdistan').army.soldier, 0);
  like('a');
  like('a');
  assert.equal(kingdom('kurdistan').army.soldier, 1);
  gift('a', 'Rose');
  assert.equal(kingdom('kurdistan').army.soldier, 26, 'three likes, one soldier');
});

test('the court: king, two viziers, serasker, then commanders', () => {
  const { join, gift, kingdom } = setup();
  const amounts = [900, 800, 700, 600, 500, 400, 300, 200, 100, 50];
  amounts.forEach((coins, i) => {
    join(`p${i}`, 'iran');
    gift(`p${i}`, 'Rose', coins);
  });
  const iran = kingdom('iran');
  assert.equal(iran.king?.id, 'p0');
  assert.deepEqual(iran.viziers.map((v) => v.id), ['p1', 'p2']);
  assert.equal(iran.serasker?.id, 'p3');
  assert.deepEqual(iran.commanders.map((c) => c.id), ['p4', 'p5', 'p6', 'p7', 'p8']);
});

test('a vizier takes the throne only by giving more, and the old king becomes vizier', () => {
  const { join, gift, kingdom, fx } = setup();
  join('k', 'turk');
  join('v', 'turk');
  gift('k', 'Rose', 10);
  gift('v', 'Rose', 10);
  assert.equal(kingdom('turk').king?.id, 'k', 'matching the king is not enough');
  gift('v', 'Rose');
  assert.equal(kingdom('turk').king?.id, 'v');
  assert.deepEqual(kingdom('turk').viziers.map((c) => c.id), ['k']);
  const coup = fx.filter((e) => e.kind === 'throne').at(-1);
  assert.ok(coup && coup.kind === 'throne' && coup.user.userId === 'v' && coup.deposed?.userId === 'k');
});

test('ranks stay in the database across restarts, for as long as the month lasts', () => {
  const { engine, join, gift, skip, kingdom } = setup();
  join('k', 'irak');
  gift('k', 'Galaxy');
  const days = (count: number) => {
    for (let day = 0; day < count; day++) {
      skip(rules.DAY_MS);
      engine.tick(1);
    }
  };
  days(9);
  assert.equal(engine.snapshot().season.number, 1);
  assert.equal(kingdom('irak').king?.id, 'k');
  const saved = JSON.parse(JSON.stringify(engine.serialize()));
  assert.equal(saved.courts.irak[0].rank, 'king');
  const restored = new GameEngine({ state: saved });
  assert.equal(restored.snapshot().kingdoms.find((k) => k.id === 'irak')!.king?.id, 'k');
  days(30);
  assert.equal(engine.snapshot().season.number, 2);
  assert.equal(kingdom('irak').king, undefined, 'a new month, an empty throne');
});

test('a returning king is announced to the stream', () => {
  const { join, gift, like, skip, fx } = setup();
  join('k', 'irak');
  gift('k', 'Rose', 5);
  skip(rules.ARRIVAL_AFTER_MS + 1000);
  fx.length = 0;
  like('k');
  assert.ok(fx.some((e) => e.kind === 'announce' && e.text.includes('divanına geldi')));
});

test('viziers cannot declare war but can reinforce a besieged castle', () => {
  const { engine, join, say, gift, run, kingdom } = setup();
  join('k', 'turk');
  join('e', 'iran');
  join('v', 'iran');
  gift('e', 'Galaxy', 5); // e is king of iran, with castles to spare
  gift('v', 'Finger Heart', 40); // v is vizier
  gift('k', 'Lion');
  say('v', '!hedef turk');
  say('v', '!saldir');
  assert.ok(!engine.snapshot().wars.some((w) => w.attacker === 'iran'));
  say('k', '!hedef iran');
  run(2);
  const code = engine.snapshot().wars[0].castle!;
  // help goes on foot: it is on the road to the castle while the enemy is still coming
  const coming = () => engine.snapshot().wars[0].convoys.filter((c) => c.defending).reduce((n, c) => n + armyCount(c.army), 0);
  const before = coming();
  say('v', `!savun ${code}`);
  assert.ok(coming() > before);
  assert.equal(armyCount(kingdom('iran').army), 0);
});

test('a commander may only defend their own castle', () => {
  const { join, say, gift, kingdom } = setup();
  const people = ['a', 'b', 'c', 'd', 'e'];
  people.forEach((id, i) => {
    join(id, 'irak');
    gift(id, 'Rose', 5000 - i * 100);
  });
  const men = (n: number) => armyCount(kingdom('irak').castles[n].army);
  const [first, second] = kingdom('irak').castles;
  const before = [men(0), men(1)];
  say('e', `!savun ${second.code}`);
  assert.deepEqual([men(0), men(1)], before, 'not their castle');
  say('e', `!savun ${first.code}`);
  assert.ok(men(0) > before[0]);
});

test('likes, comments and shares seat a viewer too; a gift still weighs far more', () => {
  const { say, like, join, gift, send, kingdom, skip } = setup();
  join('a', 'iran');
  assert.equal(kingdom('iran').king, undefined, 'one like and a word are not enough');
  like('a', rules.STANDING_SEAT);
  assert.equal(kingdom('iran').king?.id, 'a', 'likes alone reach the throne');

  // a second tapper has to get well past the holder before the throne changes hands
  join('b', 'iran');
  like('b', rules.STANDING_SEAT + 20);
  assert.equal(kingdom('iran').king?.id, 'a');
  assert.deepEqual(kingdom('iran').viziers.map((v) => v.id), ['b']);
  skip(60_000); // only so many likes a minute count
  like('b', rules.STANDING_MARGIN);
  assert.equal(kingdom('iran').king?.id, 'b');

  // comments count once in a while, so flooding the chat gets nowhere
  join('c', 'iran');
  const before = kingdom('iran').commanders.length + kingdom('iran').viziers.length;
  for (let i = 0; i < 20; i++) say('c', 'merhaba');
  assert.equal(kingdom('iran').commanders.length + kingdom('iran').viziers.length, before);
  for (let i = 0; i < 5; i++) {
    skip(rules.STANDING_COMMENT_MS);
    say('c', 'merhaba');
  }
  assert.equal(kingdom('iran').viziers.some((v) => v.id === 'c'), true);

  // a share is worth a good many likes, a rose more than the first of them
  join('d', 'irak');
  send('d', { type: 'share' });
  assert.equal(kingdom('irak').king?.id, 'd');
  join('f', 'iran');
  gift('f', 'Finger Heart');
  assert.equal(kingdom('iran').king?.id, 'f', 'five coins pass any amount of this tapping');
});
