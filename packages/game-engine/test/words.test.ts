import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LiveEvent } from '@empire/shared';
import { GameEngine, type EngineState } from '../src/index';
import { parseKingdom } from '../src/engine';

test('words every object answers to are not states', () => {
  for (const word of ['constructor', '__proto__', 'tostring', 'valueof', 'hasownproperty']) assert.equal(parseKingdom(word), undefined, word);
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const say = (text: string) =>
    engine.handle({ id: String(time++), ts: time, user: { userId: 'k', uniqueId: 'k', nickname: 'Can' }, type: 'comment', text } as LiveEvent);
  for (const text of ['constructor', '__proto__', '!constructor 5', '!turk', '!savaş constructor', '!fetih __proto__', 'saldır constructor']) say(text);
  assert.equal(engine.getPlayer('k')!.kingdom, 'turk', 'the odd words left the choice open');
});

test('a viewer saved with a state that does not exist may choose again', () => {
  let time = new Date(2026, 11, 14, 12).getTime();
  const first = new GameEngine({ now: () => time, random: () => 0.5 });
  first.handle({ id: '1', ts: time, user: { userId: 'k', uniqueId: 'k', nickname: 'Can' }, type: 'comment', text: '!turk' } as LiveEvent);
  const saved = JSON.parse(JSON.stringify(first.serialize())) as EngineState;
  Object.assign(saved.players[0]!, { kingdom: {}, chosen: true });
  const engine = new GameEngine({ now: () => time, state: saved });
  assert.equal(engine.getPlayer('k')!.kingdom, undefined);
  assert.equal(engine.getPlayer('k')!.chosen, false);
});

test('a broken count from outside leaves no mark on the save', () => {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const send = (event: object) => engine.handle({ id: String(time++), ts: time, user: { userId: 'k', uniqueId: 'k', nickname: 'Can' }, ...event } as LiveEvent);
  send({ type: 'comment', text: '!turk' });
  for (const n of [NaN, Infinity, -5, 2.5]) {
    send({ type: 'like', count: n });
    send({ type: 'gift', giftName: 'Rose', coins: n, count: 1 });
    send({ type: 'gift', giftName: 'Rose', coins: 1, count: n });
  }
  assert.doesNotMatch(JSON.stringify(engine.serialize()), /:null[,}\]]/);
  assert.ok(engine.snapshot().totals.likes >= 0);
});

