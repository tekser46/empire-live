import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionStatus, LiveEvent } from '@empire/shared';
import { Simulator, TikTokLiveAdapter, type ConnectionLike } from '../src/index';

function fakeSetup(failures = 0) {
  const events: LiveEvent[] = [];
  const statuses: ConnectionStatus[] = [];
  const sockets: { handlers: Map<string, (d: any) => void> }[] = [];
  const timers: { fn: () => void; ms: number }[] = [];
  let remaining = failures;
  const adapter = new TikTokLiveAdapter(
    { onEvent: (e) => events.push(e), onStatus: (s) => statuses.push(s), onError: () => {} },
    {
      createConnection: (): ConnectionLike => {
        const handlers = new Map<string, (d: any) => void>();
        sockets.push({ handlers });
        return {
          connect: async () => {
            if (remaining-- > 0) throw new Error('offline');
          },
          disconnect: () => {},
          on: (name, fn) => handlers.set(name, fn),
          removeAllListeners: () => handlers.clear(),
        };
      },
      setTimer: (fn, ms) => timers.push({ fn, ms }),
      clearTimer: () => {},
    },
  );
  const fire = (name: string, data: any) => sockets.at(-1)!.handlers.get(name)!(data);
  return { adapter, events, statuses, sockets, timers, fire };
}

const user = { id: '42', displayId: 'ayse', nickname: 'Ayşe', avatarThumb: { urlList: ['https://example.test/a.jpg'] } };
const flush = () => new Promise((resolve) => setImmediate(resolve));

test('maps chat messages and drops duplicates', async () => {
  const { adapter, events, fire } = fakeSetup();
  await adapter.connect('@yayinci');
  fire('chat', { common: { msgId: 'm1' }, user, content: '!turk' });
  fire('chat', { common: { msgId: 'm1' }, user, content: '!turk' });
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].user, { userId: '42', uniqueId: 'ayse', nickname: 'Ayşe', avatarUrl: 'https://example.test/a.jpg' });
});

test('counts a gift streak once, when it ends', async () => {
  const { adapter, events, fire } = fakeSetup();
  await adapter.connect('yayinci');
  const gift = { type: 1, name: 'Rose', diamondCount: 1 };
  fire('gift', { common: { msgId: 'g1' }, user, gift, repeatCount: 1, repeatEnd: 0 });
  fire('gift', { common: { msgId: 'g2' }, user, gift, repeatCount: 7, repeatEnd: 1 });
  assert.equal(events.length, 1);
  assert.ok(events[0].type === 'gift' && events[0].count === 7);
});

test('retries with growing delays and recovers', async () => {
  const { adapter, timers, statuses } = fakeSetup(2);
  await adapter.connect('yayinci');
  assert.equal(adapter.status().state, 'reconnecting');
  timers[0].fn();
  await flush();
  timers[1].fn();
  await flush();
  assert.deepEqual(timers.map((t) => t.ms), [2000, 4000]);
  assert.equal(statuses.at(-1)!.state, 'connected');
});

test('a manual disconnect stops retrying', async () => {
  const { adapter, timers, sockets } = fakeSetup(5);
  await adapter.connect('yayinci');
  await adapter.disconnect();
  timers[0].fn();
  await flush();
  assert.equal(sockets.length, 1);
  assert.equal(adapter.status().state, 'idle');
});

test('rejects something that is not a username', async () => {
  const { adapter } = fakeSetup();
  await assert.rejects(adapter.connect('https://tiktok.com/x'));
});

test('simulator produces well-formed events', () => {
  const events: LiveEvent[] = [];
  const sim = new Simulator((e) => events.push(e));
  for (let i = 0; i < 300; i++) sim.randomEvent();
  assert.equal(events.length, 300);
  assert.equal(new Set(events.map((e) => e.id)).size, 300);
  assert.ok(events.every((e) => e.user.userId.startsWith('sim:')));
});

test('a simulated event can be sent in the name of someone really in the game', () => {
  const events: LiveEvent[] = [];
  const sim = new Simulator((e) => events.push(e));
  const real = { userId: '1001', uniqueId: 'fatma.yildiz', nickname: 'Fatma😊' };
  sim.send({ type: 'gift', user: 'Fatma', giftName: 'Rose', as: real });
  sim.send({ type: 'like', user: 'Fatma' });
  assert.equal(events[0].user.userId, '1001');
  assert.equal(events[1].user.userId, 'sim:Fatma', 'without it the name is still a made-up viewer');
});
