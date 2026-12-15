import assert from 'node:assert/strict';
import { test } from 'node:test';
import { realViewer, type Person } from '../src/viewer-name';

const people: Person[] = [
  { id: '1001', nickname: 'Fatma😊', uniqueId: 'fatma.yildiz', avatarUrl: 'https://example.test/f.jpg' },
  { id: '1002', nickname: 'Ömer', uniqueId: 'omer_k' },
  { id: '1003', nickname: 'Elif', uniqueId: 'elif1' },
  { id: '1004', nickname: 'elif ✨', uniqueId: 'elif2' },
  { id: 'sim:Ayşe', nickname: 'Ayşe', uniqueId: 'ayşe' },
];

test('a name that belongs to someone really in the game is that person, emoji and case aside', () => {
  assert.deepEqual(realViewer('Fatma', people), {
    userId: '1001',
    uniqueId: 'fatma.yildiz',
    nickname: 'Fatma😊',
    avatarUrl: 'https://example.test/f.jpg',
  });
  assert.equal(realViewer('  fatma ', people)?.userId, '1001');
  assert.equal(realViewer('omer', people)?.userId, '1002', 'accents do not matter');
});

test('the whole name is needed: a part of one never picks a real person by accident', () => {
  assert.equal(realViewer('Fat', people), undefined);
  assert.equal(realViewer('Ay', people), undefined);
  assert.equal(realViewer('', people), undefined);
  assert.equal(realViewer('😊', people), undefined);
});

test('a made-up test viewer stays made up, even one the game already knows', () => {
  assert.equal(realViewer('Ayşe', people), undefined);
});

test('two real people with one name are not guessed between: the TikTok user name tells them apart', () => {
  assert.throws(() => realViewer('Elif', people), /2 izleyici/);
  assert.equal(realViewer('@elif2', people)?.userId, '1004');
  assert.equal(realViewer('@nobody', people), undefined);
});
