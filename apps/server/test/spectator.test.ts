import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GameEngine } from '@empire/game-engine';
import type { Fx, LiveEvent } from '@empire/shared';
import { createAdminGate } from '../src/admin-gate';
import { publicCopy, startSpectator } from '../src/spectator';

test('what watchers are sent carries names and pictures, never ids or handles', () => {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const fx: Fx[] = [];
  engine.onFx((e) => fx.push(e));
  const user = { userId: 'gizli-kimlik-991', uniqueId: 'gizli_hesap_adi', nickname: 'Ayşe', avatarUrl: 'https://example.com/a.png' };
  let n = 0;
  const send = (event: Record<string, unknown>) => {
    time += 3000;
    engine.handle({ id: String(n++), ts: time, user, ...event } as LiveEvent);
  };
  send({ type: 'comment', text: '!turk' });
  send({ type: 'like', count: 30 });
  send({ type: 'gift', giftName: 'Rose', count: 600_000, coins: 1 });
  send({ type: 'comment', text: '!profil' });
  send({ type: 'comment', text: '!asker 100' });
  engine.tick(1);

  const raw = JSON.stringify([engine.snapshot(), fx]);
  assert.match(raw, /gizli-kimlik-991/, 'the game itself knows its viewers');
  const salt = Buffer.from('salt');
  const sent = JSON.stringify([publicCopy(engine.snapshot(), salt), fx.map((e) => publicCopy(e, salt))]);
  assert.doesNotMatch(sent, /gizli/);
  assert.match(sent, /Ayşe/);
  assert.match(sent, /example\.com\/a\.png/);
});

test('the watching door shows the screen and the pages, and nothing of the panel', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'empire-'));
  writeFileSync(join(dir, 'index.html'), '<p>oyun ekranı</p>');
  const engine = new GameEngine();
  const door = startSpectator({
    port: 0,
    host: '127.0.0.1',
    gameDir: dir,
    maxViewers: 5,
    snapshot: () => engine.snapshot(),
    page: (path) => (path === '/sampiyonlar' ? { body: 'şampiyonlar', headers: { 'content-type': 'text/plain; charset=utf-8' } } : undefined),
    log: () => {},
  });
  await new Promise((done) => door.server.once('listening', done));
  const base = `http://127.0.0.1:${(door.server.address() as AddressInfo).port}`;
  const get = async (path: string, method = 'GET') => {
    const res = await fetch(base + path, { method });
    return { status: res.status, text: await res.text() };
  };
  try {
    assert.match((await get('/')).text, /oyun ekranı/);
    assert.equal((await get('/sampiyonlar')).text, 'şampiyonlar');
    assert.equal((await get('/admin/')).status, 404);
    assert.equal((await get('/tts/1.wav')).status, 404);
    assert.equal((await get('/api/health')).status, 404);
    assert.notEqual((await get('/..%2f..%2fetc/passwd')).status, 200);
    assert.equal((await get('/', 'POST')).status, 405);
  } finally {
    await door.close();
  }
});

test('the panel asks for its password, and stops listening after five wrong ones', () => {
  let time = 0;
  const gate = createAdminGate('dene-1234', () => time);
  assert.equal(gate.check(undefined), 'ask');
  assert.equal(gate.check('dene-1234'), undefined);
  for (let i = 0; i < 4; i++) assert.equal(gate.check('yanlis'), 'wrong');
  assert.equal(gate.check('yanlis'), 'locked');
  assert.equal(gate.check('dene-1234'), 'locked');
  time += 61_000;
  assert.equal(gate.check('dene-1234'), undefined);
  assert.equal(createAdminGate('').check(undefined), undefined, 'no password, no question');
});
