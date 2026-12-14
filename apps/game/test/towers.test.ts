/** A castle's two tribute flags go on a tower at each side of the gate, not on the keep in the middle. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { towerTops } from '../src/scene/towers';

const tower = (x: number, height: number, z = 0) => new THREE.BoxGeometry(0.3, height, 0.3).translate(x, height / 2, z);

test('the highest tower on each side, the keep and the far outbuildings left out', () => {
  const [left, right] = towerTops([tower(0, 3), tower(-1.1, 1.5), tower(-0.9, 1.1), tower(1.0, 1.8, 0.5), tower(2.6, 4)]);
  assert.ok(Math.abs(left.x + 1.1) < 0.2 && Math.abs(left.y - 1.5) < 1e-6, `left ${left.toArray()}`);
  assert.ok(Math.abs(right.x - 1.0) < 0.2 && Math.abs(right.y - 1.8) < 1e-6, `right ${right.toArray()}`);
});
