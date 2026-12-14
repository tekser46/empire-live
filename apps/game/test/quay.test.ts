/** Nothing of a town may stand in water: measured on the real map. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KINGDOM_IDS, WORLD } from '@empire/shared';
import { heightAt } from '../src/height';
import { QUAY_CELL, lay, quayBlocks, standAt, townFootings, watery } from '../src/quay';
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

test('wherever a capital reaches over water there is stone under it, and little or none under a dry one', () => {
  let paved = 0;
  for (const id of KINGDOM_IDS) {
    const { x, z, height } = WORLD.capitals[id];
    const footings = townFootings(x, height, z, 7);
    const blocks = quayBlocks(data, footings);
    paved += blocks.length;
    const laid = new Set(blocks.map((b) => `${Math.floor(b.x / QUAY_CELL)},${Math.floor(b.z / QUAY_CELL)}`));
    const town = footings[0]!;
    for (let dx = -town.radius; dx <= town.radius; dx += 0.1) {
      for (let dz = -town.radius; dz <= town.radius; dz += 0.1) {
        if (Math.hypot(dx, dz) > town.radius - QUAY_CELL) continue;
        const i = Math.floor((x + dx) / QUAY_CELL);
        const j = Math.floor((z + dz) / QUAY_CELL);
        const middle = [(i + 0.5) * QUAY_CELL, (j + 0.5) * QUAY_CELL] as const;
        if (watery(data, ...middle, town.below)) assert.ok(laid.has(`${i},${j}`), `${id}: water at ${middle} is bare`);
      }
    }
    for (const b of blocks) assert.ok(b.top > heightAt(data, b.x, b.z) && b.top >= height, `${id}: a stone under the ground`);
    if (id === 'rus') assert.ok(blocks.length < 60, 'Moscow is all but dry');
    if (id === 'turk') assert.ok(blocks.length > 300, 'Istanbul stands half over the sea');
  }
  assert.ok(paved < 6000, `${paved} blocks`);
});

test('soldiers stand on the stone, and on the ground beside it', () => {
  const { x, z, height } = WORLD.capitals.turk;
  const blocks = quayBlocks(data, townFootings(x, height, z, 7));
  const block = blocks[0]!;
  lay(blocks);
  assert.equal(standAt(data, block.x, block.z), block.top);
  assert.equal(standAt(data, x + 40, z + 40), heightAt(data, x + 40, z + 40));
  lay([]);
  assert.equal(standAt(data, block.x, block.z), heightAt(data, block.x, block.z));
});

test('every post and capital at once stays within the blocks the screen can draw', () => {
  const towns = KINGDOM_IDS.flatMap((id) => townFootings(WORLD.capitals[id].x, WORLD.capitals[id].height, WORLD.capitals[id].z, 7));
  // no post reaches further than this from its castle (Quays.tsx)
  const posts = (WORLD.castleSites as [number, number][]).map(([x, z]) => ({ x, z, radius: 2.7, level: heightAt(data, x, z) }));
  const most = quayBlocks(data, [...towns, ...posts]).length;
  assert.ok(most < 24_000, `${most} blocks`);
});
