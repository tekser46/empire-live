import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyOf } from '@empire/shared';
import { GameEngine, rules, type EngineState } from '../src/index';

/** A game saved a moment ago, changed by `prepare`, and loaded again. */
function game(prepare: (saved: EngineState, now: number) => void) {
  let time = new Date(2026, 11, 14, 12).getTime();
  const saved = JSON.parse(JSON.stringify(new GameEngine({ now: () => time, random: () => 0.5 }).serialize())) as EngineState;
  saved.savedAt = time;
  prepare(saved, time);
  const engine = new GameEngine({ state: saved, now: () => time, random: () => 0.5 });
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  /** foot soldiers a state has, in the palace and in its camps */
  const soldiers = (id: string) => {
    const state = engine.serialize();
    return state.castles.filter((c) => c.kingdom === id).reduce((sum, c) => sum + c.army.soldier, state.kingdoms.find((k) => k.id === id)!.army.soldier);
  };
  return { run, soldiers };
}

const bind = (saved: EngineState, now: number) => {
  const iran = saved.kingdoms.find((k) => k.id === 'iran')!;
  iran.overlord = 'turk';
  iran.tributeUntil = now + 1e9;
  iran.army.soldier = 100;
  saved.kingdoms.find((k) => k.id === 'kurdistan')!.army.soldier = 100;
};

test('a state bound to another pays it 5 soldiers every 5 seconds', () => {
  const { run, soldiers } = game(bind);
  run(1);
  assert.equal(soldiers('iran'), 100 - rules.TRIBUTE_SOLDIERS);
  assert.equal(soldiers('turk'), rules.TRIBUTE_SOLDIERS);
  run(4);
  assert.equal(soldiers('iran'), 95, 'not again before five seconds are up');
  run(1);
  assert.equal(soldiers('iran'), 90);
  assert.equal(soldiers('turk'), 10);
  assert.equal(soldiers('kurdistan'), 100, 'a free state pays nobody');
});

test('a state with castles under tribute pays from its camps, and only as many as it has', () => {
  const { run, soldiers } = game((saved, now) => {
    saved.castles.push({
      id: 9001,
      kingdom: 'iran',
      n: 1,
      name: 'Deneme',
      x: 40,
      z: 10,
      garrisons: 3,
      army: armyOf({ soldier: 3 }),
      wallDamage: 0,
      tribute: { to: 'turk', freeAt: 1e12, folk: 100, next: now + 1e9 },
    });
  });
  run(1);
  assert.equal(soldiers('iran'), 0, 'only 3 were there to take');
  assert.equal(soldiers('turk'), 3);
});

test('an overlord and a castle that both go to the same state are one payment, not two', () => {
  const { run, soldiers } = game((saved, now) => {
    bind(saved, now);
    saved.castles.push({
      id: 9002,
      kingdom: 'iran',
      n: 1,
      name: 'Deneme',
      x: 40,
      z: 10,
      garrisons: 3,
      army: armyOf({ soldier: 0 }),
      wallDamage: 0,
      tribute: { to: 'turk', freeAt: 1e12, folk: 100, next: now + 1e9 },
    });
  });
  run(1);
  assert.equal(soldiers('turk'), rules.TRIBUTE_SOLDIERS);
});
