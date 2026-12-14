import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fx, KingdomId, LiveEvent } from '@empire/shared';
import { GameEngine, type EngineState } from '../src/index';
import { isCode } from '../src/moderation';

test('code is told apart from ordinary chat', () => {
  const code = [
    '<img src=x onerror=alert(1)>', '<script>fetch("/")</script>', '< SCRIPT >', '<a href=x>tıkla</a>', '<div/onclick=go()>', 'javascript:void(0)',
    'onload = x', 'alert(1)', 'eval (atob("x"))', 'document.cookie', '${7*7}', '{{ constructor }}', "' OR '1'='1", 'UNION SELECT *', 'x; drop table players',
  ];
  const chat = [
    '!turk', '!asker hepsi', '!savaş irak', '<3 türkiye', '<<<', '->', '=)', ':<', 'saldır!', 'Ankara kalesi', '<kale>', 'select all', 'script yazıyorum',
    'on numara', 'alert verdim', '{güzel}', '$100', 'body gibi', 'Ayşe <3', 'a<b', '1=1',
  ];
  for (const text of code) assert.ok(isCode(text), `kod sayılmalı: ${text}`);
  for (const text of chat) assert.ok(!isCode(text), `sohbet sayılmalı: ${text}`);
});

function setup() {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  let n = 0;
  const send = (id: string, event: Record<string, unknown>, nickname = id) => {
    time += 3000;
    engine.handle({ id: String(n++), ts: time, user: { userId: id, uniqueId: id, nickname }, ...event } as LiveEvent);
  };
  const join = (id: string, k: KingdomId, coins: number) => {
    send(id, { type: 'comment', text: `!${k}` });
    send(id, { type: 'like', count: 1 });
    send(id, { type: 'gift', giftName: 'Rose', count: coins, coins: 1 });
  };
  const king = () => engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.king?.nickname;
  return { engine, send, join, king, fx };
}

test('a viewer whose name is code never gets into the game', () => {
  const { engine, send, fx } = setup();
  const name = '<img src=x onerror=alert(1)>';
  send('kotu', { type: 'comment', text: '!turk' }, name);
  send('kotu', { type: 'gift', giftName: 'Rose', count: 5000, coins: 1 }, name);
  assert.equal(engine.getPlayer('kotu'), undefined);
  assert.equal(engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.treasury, 0);
  assert.deepEqual(engine.banned().map((b) => b.id), ['kotu']);
  const shown = JSON.stringify([engine.snapshot(), fx]);
  assert.doesNotMatch(shown, /onerror/, 'nothing they wrote reaches the screen');
  assert.match(shown, /kod yazan bir izleyici/);
});

test('a ruler who types code loses the throne and the name on the castle; unbanning lets them back', () => {
  const { engine, send, join, king } = setup();
  join('ayse', 'turk', 3000);
  join('veli', 'turk', 1000);
  assert.equal(king(), 'ayse');
  const named = () => engine.snapshot().kingdoms.find((k) => k.id === 'turk')!.castles.map((c) => c.bey?.nickname);
  assert.ok(named().includes('ayse'));

  send('ayse', { type: 'comment', text: '<script>alert(1)</script>' });
  assert.equal(king(), 'veli');
  assert.ok(!named().includes('ayse'));
  assert.equal(engine.getPlayer('ayse'), undefined);
  send('ayse', { type: 'gift', giftName: 'Rose', count: 9000, coins: 1 });
  assert.equal(king(), 'veli', 'a banned viewer’s gifts do not count');

  const again = new GameEngine({ state: JSON.parse(JSON.stringify(engine.serialize())) as EngineState });
  assert.equal(again.banned()[0]?.id, 'ayse', 'the ban survives a restart');
  engine.unban('ayse');
  send('ayse', { type: 'comment', text: '!turk' });
  assert.equal(engine.getPlayer('ayse')?.kingdom, 'turk');
});
