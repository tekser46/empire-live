/** Armies on foot must not walk on water: measured on the real map. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KINGDOM_IDS, capitalPoint, landRoute, type MapPoint } from '@empire/shared';
import { along, makePath, type Path } from '../src/scene/paths';
import { afloat, ashore, footRoad, greatRoads, wet } from '../src/scene/routes';
import type { TerrainData } from '../src/world';

const file = (name: string) => readFileSync(new URL(`../../../assets/terrain/${name}`, import.meta.url));
const heights = file('height.bin');
const data = {
  ...JSON.parse(file('terrain.json').toString()),
  heights: new Float32Array(heights.buffer.slice(heights.byteOffset, heights.byteOffset + heights.byteLength)),
} as TerrainData;

const capitals = KINGDOM_IDS.map((id) => capitalPoint(id));
const pairs = capitals.flatMap((a) => capitals.filter((b) => b !== a).map((b) => [a, b] as const));

/** how much of a road lies over open water */
function overSea(path: Path): number {
  let sum = 0;
  for (let s = 0; s < path.total; s += 0.5) {
    const at = along(path, s);
    if (afloat(data, at.x, at.z)) sum += 0.5;
  }
  return sum;
}

const straight = (a: MapPoint, b: MapPoint) => makePath(landRoute(a, b).map(([x, z]) => [x, 0, z] as [number, number, number]));

test('roads on foot go round the water', () => {
  let before = 0;
  let after = 0;
  for (const [a, b] of pairs) {
    before += overSea(straight(a, b));
    after += overSea(footRoad(data, a, b));
  }
  assert.ok(after < before * 0.4, `over open water: straight ${before}, on foot ${after}`);
});

test('no man of a marching column stands in the water', () => {
  let standing = 0;
  let wetBefore = 0;
  for (const [a, b] of pairs) {
    for (const path of greatRoads(data, a, b)) {
      for (let s = 0; s < path.total; s += 0.5) {
        const at = along(path, s);
        // the files of a column, as they are drawn either side of the road
        for (const side of [-1.24, -0.42, 0, 0.42, 1.24]) {
          const x = at.x + Math.cos(at.heading) * side;
          const z = at.z - Math.sin(at.heading) * side;
          if (afloat(data, x, z)) continue; // aboard: the fleet stands for them
          if (wet(data, x, z)) wetBefore++;
          const [px, pz] = ashore(data, x, z);
          if (wet(data, px, pz)) standing++;
        }
      }
    }
  }
  console.log(`# men pulled out of the shallows: ${wetBefore}, left standing in water: ${standing}`);
  assert.equal(standing, 0);
});
