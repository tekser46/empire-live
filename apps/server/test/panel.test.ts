/** The panel's copies of the game and its list of what viewers do; the host asking rarely. */
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GameEngine } from '@empire/game-engine';
import type { LiveEvent } from '@empire/shared';
import { createBackups } from '../src/backups';
import { createFeed } from '../src/feed';
import { createFlags } from '../src/flags';
import { createInsights } from '../src/insights';
import { createEarnings } from '../src/earnings';
import { createShouter, sayable } from '../src/shout';
import type { Fx } from '@empire/shared';
import { startHost } from '../src/host';

const event = (id: string, body: Record<string, unknown>) => ({ id: 'x', ts: 0, user: { userId: id, uniqueId: id, nickname: id }, ...body }) as LiveEvent;

test('copies are listed newest first, opened only by their own name, the hourly ones thinned out', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yedek-'));
  try {
    let time = 1_000_000;
    const backups = createBackups(dir, () => (time += 1000));
    const state = new GameEngine().serialize();
    const mine = await backups.save(state);
    for (let i = 0; i < 30; i++) await backups.save(state, 'auto');
    await writeFile(join(dir, 'state.json'), '{}');
    const list = await backups.list();
    assert.equal(list.length, 25, 'one asked for and 24 hourly');
    assert.ok(list.some((b) => b.name === mine), 'the one asked for is never removed');
    assert.ok(list[0]!.name.startsWith('auto-'));
    assert.equal((await backups.load(mine)).kingdoms.length, state.kingdoms.length);
    for (const name of ['state.json', '../state.json', 'backup-1.json']) await assert.rejects(backups.load(name), name);
    assert.ok((await readdir(dir)).includes('state.json'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('likes are gathered, arrivals left out, and one who is put out leaves the list', () => {
  let time = 1_000;
  const feed = createFeed(() => time);
  feed.add(event('a', { type: 'like', count: 10 }));
  time += 5_000;
  feed.add(event('a', { type: 'like', count: 5 }));
  feed.add(event('a', { type: 'join' }));
  feed.add(event('b', { type: 'comment', text: 'selam' }));
  feed.add(event('b', { type: 'gift', giftName: 'Rose', count: 3, coins: 1 }));
  assert.deepEqual(feed.list().map((e) => e.text), ['3× Rose · 3 jeton', 'selam', '15 beğeni']);
  time += 60_000;
  feed.add(event('a', { type: 'like', count: 1 }));
  assert.equal(feed.list().length, 4, 'a later like is a line of its own');
  feed.drop('b');
  assert.deepEqual(feed.list().map((e) => e.userId), ['a', 'a']);
});

test('asked to ask rarely, the host asks viewers for nothing in its first ten minutes', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1_000_000 });
  const engine = new GameEngine({ now: Date.now });
  const tasks: string[] = [];
  startHost({
    snapshot: () => engine.snapshot(),
    publish: () => {},
    voice: { render: async () => undefined, file: () => undefined },
    log: () => {},
    audience: () => true,
    calls: () => 'rare',
    writer: {
      name: 'deneme',
      async write(_system, prompt) {
        tasks.push(prompt.slice(prompt.lastIndexOf('Görev:')));
        return `Bakalım kim öne geçecek, ${'abcçdefgğh'[tasks.length % 10]} takımı hazır mı`;
      },
    },
  });
  const pass = async (minutes: number) => {
    for (let i = 0; i < minutes * 60; i++) {
      t.mock.timers.tick(1000);
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  await pass(9);
  assert.ok(tasks.length >= 5, `${tasks.length} remarks`);
  assert.ok(tasks.every((task) => task.endsWith('hediye isteme.')), tasks.join('\n'));
  await pass(4);
  assert.equal(tasks.filter((task) => !task.endsWith('hediye isteme.')).length, 1, 'then one, and no more for a while');
});

test('who wrote what they should not is kept, counted, and taken off when dealt with', () => {
  let time = 1_000;
  const flags = createFlags(undefined, () => time++);
  assert.equal(flags.add(event('a', { type: 'comment', text: '!turk' })), undefined);
  assert.equal(flags.add(event('a', { type: 'comment', text: 'siktir' })), 'insult');
  assert.equal(flags.add(event('b', { type: 'comment', text: 'www.ornek.com' })), 'link');
  flags.add(event('a', { type: 'comment', text: 'salak' }));
  assert.deepEqual(flags.list().map((f) => [f.userId, f.count, f.text]), [['a', 2, 'salak'], ['b', 1, 'www.ornek.com']]);
  // a bad name is one mark, however much its owner does
  const rude = { id: 'x', ts: 0, user: { userId: 'c', uniqueId: 'c', nickname: 'orospu' }, type: 'like', count: 1 } as LiveEvent;
  flags.add(rude);
  flags.add(rude);
  assert.equal(flags.list().find((f) => f.userId === 'c')!.count, 1);
  assert.equal(flags.add(event('d', { type: 'comment', text: 'patates' }), ['patates']), 'own');
  const again = createFlags(JSON.parse(JSON.stringify(flags.list())));
  again.drop('a');
  assert.deepEqual(again.list().map((f) => f.userId), ['d', 'c', 'b']);
  again.clear();
  assert.deepEqual(again.list(), []);
});

test('the overview counts minute by minute and queues each giver once until thanked', () => {
  let time = 600_000;
  const insights = createInsights(() => time);
  insights.add(event('a', { type: 'gift', giftName: 'Rose', count: 3, coins: 1 }));
  insights.add(event('b', { type: 'like', count: 20 }));
  time += 60_000;
  insights.add(event('a', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 }));
  insights.add(event('b', { type: 'comment', text: 'selam' }));
  time += 120_000;
  const minutes = insights.activity(4);
  assert.deepEqual(minutes.map((m) => [m.coins, m.likes, m.comments]), [[3, 20, 0], [1000, 0, 1], [0, 0, 0], [0, 0, 0]]);
  assert.equal(minutes[3]!.t, 780_000);
  assert.deepEqual(insights.thanks().map((t) => [t.userId, t.coins, t.gifts]), [['a', 1003, '3× Rose, 1× Galaxy']]);
  insights.thanked('a');
  assert.deepEqual(insights.thanks(), []);
  insights.add(event('a', { type: 'gift', giftName: 'Rose', count: 1, coins: 1 }));
  assert.equal(insights.thanks()[0]!.coins, 1, 'counted afresh after being thanked');
  time += 61 * 60_000;
  insights.add(event('b', { type: 'follow' }));
  assert.equal(insights.activity(62).reduce((sum, m) => sum + m.coins, 0), 0, 'older than an hour is forgotten');
});

test('only a big enough gift is shouted, one at a time, and a foul name is never said aloud', async () => {
  const shown: Extract<Fx, { kind: 'shout' }>[] = [];
  const said: string[] = [];
  const settings = { on: true, coins: 200, voice: true };
  const shouter = createShouter({
    settings: () => settings,
    voice: { render: async (text) => (said.push(text), { url: '/tts/1.wav', seconds: 2 }), file: () => undefined },
    publish: (fx) => shown.push(fx),
    hold: () => {},
  });
  const gift = { userId: 'a', nickname: '⭐ Zozan ⭐', coins: 199, gift: 'Rose' };
  shouter.add(gift);
  shouter.add({ ...gift, coins: 1000 });
  shouter.add({ ...gift, userId: 'b', nickname: 'Mehmet', coins: 500 });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(shown.length, 1, 'the small gift is passed over and the second waits its turn');
  assert.equal(shown[0]!.audio, '/tts/1.wav');
  assert.ok(said[0]!.includes('Zozan') && !said[0]!.includes('⭐'), 'ornaments are not read out');
  assert.equal(said.length, 1);
  assert.equal(sayable('Gizli Yurttaş'), undefined);
  assert.equal(sayable('🔥🔥'), undefined);
  settings.on = false;
  shouter.add({ ...gift, userId: 'c', coins: 5000 });
  assert.equal(said.length, 1);
});

test('real coins add up by broadcast and by month; a new broadcast keeps the month', () => {
  let time = new Date(2026, 11, 14, 20).getTime();
  const earnings = createEarnings(undefined, () => time);
  earnings.add(1000);
  earnings.add(Number.NaN);
  earnings.add(-5);
  assert.deepEqual(earnings.coins(), { broadcast: 1000, month: 1000, total: 1000 });
  earnings.restart();
  earnings.add(5);
  assert.deepEqual(earnings.coins(), { broadcast: 5, month: 1005, total: 1005 });
  time = new Date(2027, 0, 2).getTime();
  assert.deepEqual(createEarnings(earnings.data(), () => time).coins(), { broadcast: 5, month: 0, total: 1005 });
});
