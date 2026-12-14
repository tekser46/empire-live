/** Nothing of a town may stand in water: measured on the real map. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KINGDOM_IDS, WORLD } from '@empire/shared';
import { heightAt } from '../src/height';
import { dryAt, lay, quayBlocks, standAt, townFootings } from '../src/quay';
import { REACH, around } from '../src/scene/posts';
import type { TerrainData } from '../src/world';

const file = (name: string) => readFileSync(new URL(`../../../assets/terrain/${name}`, import.meta.url));
const bytes = (name: string) => {
  const b = file(name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const json = JSON.parse(file('terrain.json').toString());
const data = {
  ...json,
  heights: new Float32Array(bytes('height.bin')),
  territory: { ...json.territory, data: new Uint8Array(bytes('territory.bin')) },
} as TerrainData;
const sites = WORLD.castleSites as [number, number][];
const towns = () => KINGDOM_IDS.flatMap((id) => townFootings(WORLD.capitals[id].x, WORLD.capitals[id].height, WORLD.capitals[id].z, 7));

test('every capital and every castle site is on dry land', () => {
  for (const id of KINGDOM_IDS) {
    const { x, z, height } = WORLD.capitals[id];
    const blocks = quayBlocks(data, townFootings(x, height, z, 7));
    // Istanbul meets the Marmara, Damascus the coast, and Britain is narrower than London: a few stones at the edge
    assert.ok(blocks.length <= (({ turk: 20, ingiliz: 100, arap: 10 } as Record<string, number>)[id] ?? 0), `${id}: ${blocks.length} blocks, first at ${blocks[0]?.x},${blocks[0]?.z}`);
  }
  // a handful of islands and harbours (Crete, Cyprus, Copenhagen, Marseilles…) are too small for dry ground
  const wet = sites.filter(([x, z]) => !dryAt(data, x, z, REACH.castle));
  assert.ok(wet.length <= 8, `${wet.length} wet castle sites: ${wet.join(' | ')}`);
});

test('markets, inns and tents go to the dry side of their post, and few find no ground', () => {
  const everywhere = () => true;
  let pieces = 0;
  for (const [x, z] of sites) {
    for (const facing of [0, 1.6, 3.1, 4.7]) {
      const post = around(x, z, true, 10, facing, (px, pz, r) => dryAt(data, px, pz, r));
      pieces += post.length;
      for (const p of post) assert.ok(dryAt(data, p.x, p.z, REACH[p.kind]), `${x},${z}: a ${p.kind} stands in water`);
      assert.equal(around(x, z, true, 10, facing, everywhere).length, 12);
      assert.equal(around(x, z, false, 10, facing, everywhere).length, 10);
    }
  }
  const all = sites.length * 4 * 12;
  assert.ok(pieces >= all * 0.92, `${all - pieces} of ${all} pieces have nowhere to stand`);
});

test('with dry ground all round, a post is laid out as before', () => {
  const [bazaar, inn, first] = around(0, 0, true, 1, 0, () => true);
  assert.ok(Math.abs(bazaar!.x + 2.35 * 0.85) < 1e-9 && Math.abs(inn!.x - 2.45 * 0.85) < 1e-9);
  assert.ok(Math.abs(first!.z + 2.1 * 0.85) < 1e-9);
});

test('Istanbul stands on the European shore, between the Bosphorus and the Marmara, both of them open', () => {
  const { x, z } = WORLD.capitals.turk;
  const sea = (px: number, pz: number) => heightAt(data, px, pz) < 0;
  assert.ok(x < -36 && x > -42 && z < -39 && z > -43, `Istanbul moved to ${x},${z}`);
  // the Marmara to the south and east of the old city, the Black Sea and the strait to the east
  for (const [px, pz] of [[-34.5, -36], [-32, -35.5], [-33, -41], [-30, -44], [-33, -37.5]] as const) assert.ok(sea(px, pz), `land at ${px},${pz}`);
});

test('soldiers stand on the stone, and on the ground beside it', () => {
  // a patch of open sea off Istanbul
  const { x, z } = WORLD.capitals.turk;
  const blocks = quayBlocks(data, [{ x: x + 12, z: z - 8, radius: 1, level: 0.5 }]);
  assert.ok(blocks.length > 20, 'that spot is sea');
  const block = blocks[0]!;
  lay(blocks);
  assert.equal(standAt(data, block.x, block.z), block.top);
  assert.equal(standAt(data, x, z), heightAt(data, x, z));
  lay([]);
  assert.equal(standAt(data, block.x, block.z), heightAt(data, block.x, block.z));
});

test('every post and capital at once stays within the blocks the screen can draw', () => {
  // no post reaches further than this from its castle (Quays.tsx)
  const posts = sites.map(([x, z]) => ({ x, z, radius: 2.7, level: heightAt(data, x, z) }));
  const most = quayBlocks(data, [...towns(), ...posts]).length;
  assert.ok(most < 24_000, `${most} blocks`);
});
