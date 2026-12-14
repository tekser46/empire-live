/** What the operator can do from the panel: put a viewer out, hide words, find players, post a line. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fx, LiveEvent } from '@empire/shared';
import { GameEngine, leadsAway } from '../src/index';

function setup(blockedWords?: string[]) {
  const engine = new GameEngine({ now: () => 1_000_000, random: () => 0.5, blockedWords });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>, nickname = id) =>
    engine.handle({ id: String(n++), ts: 0, user: { userId: id, uniqueId: id, nickname }, ...event } as LiveEvent);
  return { engine, send, fx };
}

test('a viewer put out from the panel is gone, stays out, and can be let back', () => {
  const { engine, send } = setup();
  send('a', { type: 'comment', text: '!turk' });
  send('a', { type: 'gift', giftName: 'Rose', count: 5, coins: 1 });
  engine.block('a');
  assert.equal(engine.getPlayer('a'), undefined);
  assert.equal(engine.banned()[0]!.id, 'a');
  send('a', { type: 'gift', giftName: 'Rose', count: 5, coins: 1 });
  assert.equal(engine.getPlayer('a'), undefined, 'nothing of theirs counts');
  engine.block('a');
  assert.equal(engine.banned().length, 1, 'only once on the list');
  engine.unban('a');
  send('a', { type: 'like', count: 1 });
  assert.ok(engine.getPlayer('a'));
});

test('the operator’s words hide names, those already kept too', () => {
  const { engine, send } = setup(['patates']);
  send('a', { type: 'like', count: 1 }, 'Patates Kral');
  send('b', { type: 'like', count: 1 }, 'Zeynep');
  assert.equal(engine.getPlayer('a')!.nickname, 'Gizli Yurttaş');
  assert.equal(engine.getPlayer('b')!.nickname, 'Zeynep');
  engine.setBlockedWords(['zeynep']);
  assert.equal(engine.getPlayer('b')!.nickname, 'Gizli Yurttaş');
});

test('a copy brought back keeps the ban and the hidden words', () => {
  const { engine, send } = setup();
  send('a', { type: 'gift', giftName: 'Rose', count: 5, coins: 1 });
  send('b', { type: 'like', count: 1 }, 'Zeynep');
  const copy = JSON.parse(JSON.stringify(engine.serialize()));
  engine.block('a');
  const back = new GameEngine({ now: () => 1_000_000, random: () => 0.5, state: copy, blockedWords: ['zeynep'] });
  assert.ok(back.getPlayer('a'));
  back.keepBans(engine.banned());
  assert.equal(back.getPlayer('a'), undefined);
  assert.equal(back.getPlayer('b')!.nickname, 'Gizli Yurttaş');
});

test('players are found by name, the biggest givers first', () => {
  const { engine, send } = setup();
  send('ayse', { type: 'gift', giftName: 'Rose', count: 2, coins: 1 }, 'Ayşe');
  send('mehmet', { type: 'gift', giftName: 'Galaxy', count: 1, coins: 1000 }, 'Mehmet');
  assert.deepEqual(engine.roster().map((p) => p.id), ['mehmet', 'ayse']);
  assert.deepEqual(engine.roster('ays').map((p) => p.nickname), ['Ayşe']);
  assert.deepEqual(engine.roster('@MEH').map((p) => p.id), ['mehmet']);
});

test('a notice goes to the screen, read out only when asked; addresses are spotted', () => {
  const { engine, fx } = setup();
  engine.notice('Saat onda savaş', false);
  engine.notice('Hazır olun', true);
  const notices = fx.flatMap((e) => (e.kind === 'announce' ? [[e.text, e.minor]] : []));
  assert.deepEqual(notices, [['📣 Saat onda savaş', true], ['📣 Hazır olun', false]]);
  for (const text of ['www.ornek.com', 'site: ornek.io', 'instagram adresim', '@kanalim', 'QR kodu okut']) assert.ok(leadsAway(text), text);
  for (const text of ['Saat 22.00’de büyük savaş!', 'Herkese iyi yayınlar']) assert.ok(!leadsAway(text), text);
});
