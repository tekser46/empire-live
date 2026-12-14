import assert from 'node:assert/strict';
import test from 'node:test';
import { lines } from '../../../packages/game-engine/src/announcer';
import { isTroopNews } from '../src/hud/news';

test('troop arrivals are recognised in both languages, other news is not', () => {
  for (const lang of ['tr', 'en'] as const) {
    const say = lines(lang);
    assert.ok(isTroopNews(say.bought('Bey', 'Ayşe', 1200, 'asker', 600)), `${lang} bought`);
    assert.ok(isTroopNews(say.reinforced('Vezir', 'Ayşe', 'Ankara', 300, 3)), `${lang} reinforced`);
    assert.ok(isTroopNews(say.likeGoal(500, 100)), `${lang} like goal`);
    assert.ok(!isTroopNews(say.warHourStart(10, 2, 2)), `${lang} war hour`);
  }
});
