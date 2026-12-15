import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCastle } from '@empire/shared';
import { GameEngine, rules } from '../src/index';

function game() {
  let time = new Date(2026, 11, 14, 12).getTime();
  const engine = new GameEngine({ now: () => time, random: () => 0.5 });
  const state = engine.serialize();
  const run = (seconds = 1) => {
    for (let i = 0; i < seconds; i++) {
      time += 1000;
      engine.tick(1);
    }
  };
  /** the Turkish state has exactly this many foot soldiers, all at the palace */
  const muster = (soldiers: number) => {
    for (const c of state.castles) if (c.kingdom === 'turk') c.army.soldier = 0;
    state.kingdoms.find((k) => k.id === 'turk')!.army.soldier = soldiers;
  };
  const turk = () => state.kingdoms.find((k) => k.id === 'turk')!;
  const posts = () => state.castles.filter((c) => c.kingdom === 'turk');
  const garrisons = () => posts().reduce((sum, c) => sum + c.garrisons, 0);
  return { run, muster, turk, posts, garrisons };
}

test('every 5,000 soldiers a state has raise one garrison', () => {
  const { run, muster, turk, garrisons } = game();
  muster(4_999);
  run();
  assert.equal(garrisons(), 0);
  muster(5_000);
  run();
  assert.equal(garrisons(), 1);
  muster(12_000);
  run();
  assert.equal(garrisons(), 2);
  assert.equal(turk().soldierMarks, 2);
});

test('garrisons stay when soldiers fall, and the next one waits for the next multiple', () => {
  const { run, muster, garrisons } = game();
  muster(12_000);
  run();
  assert.equal(garrisons(), 2);
  muster(3_000); // a bad war
  run();
  assert.equal(garrisons(), 2, 'nothing is taken back');
  muster(14_999);
  run();
  assert.equal(garrisons(), 2);
  muster(15_000);
  run();
  assert.equal(garrisons(), 3);
});

test('ten garrisons of soldiers (50,000) are a castle', () => {
  const { run, muster, posts, garrisons } = game();
  muster(rules.SOLDIERS_PER_GARRISON * 10);
  run();
  assert.equal(garrisons(), 10);
  assert.equal(posts().filter((c) => isCastle(c.garrisons)).length, 1);
});
