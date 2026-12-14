import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alike } from '../src/host';
import { speakable, turkishNumber } from '../src/speech';

test('numbers, shouted words and commands are written the way they are said', () => {
  assert.equal(turkishNumber(12_000), 'on iki bin');
  assert.equal(turkishNumber(1_100), 'bin yüz');
  assert.equal(turkishNumber(300_000), 'üç yüz bin');
  assert.equal(speakable('⚔ SAVAŞ! 12.000 asker: !savaş yaz'), 'Savaş! on iki bin asker: savaş yaz');
  assert.equal(speakable('FETİH HAREKÂTI'), 'Fetih Harekâtı');
});

test('a remark that says the same thing again is recognised', () => {
  assert.ok(alike('Türk Devleti zirvede, herkes beğensin!', 'Türk Devleti zirvede, haydi herkes beğensin!'));
  assert.ok(!alike('Türk Devleti zirvede.', 'İran tahtı boş, ilk destek veren oturacak.'));
});
