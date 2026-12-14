/**
 * Water under buildings. The map itself keeps capitals and castle sites dry (terrain.py); what still reaches
 * into the sea or a river stands on laid stone, block by block, only where it is needed.
 */
import { heightAt } from './height';
import type { TerrainData } from './world';

/** the side of one block of paving */
export const QUAY_CELL = 0.25;
/** ground below this is under the sea or a lake */
const SEA = 0.06;
/** how near a river line (territory map) the painted water reaches */
const RIVER = 0.15;
/** how far the top of a block stands above the ground it covers */
const LIP = 0.015;

/** a round piece of ground something stands on */
export interface Footing {
  x: number;
  z: number;
  radius: number;
  /** the height the thing stands at */
  level: number;
  /** ground lower than this is covered too (a shore that falls away); water always is */
  below?: number;
}

export interface Block {
  x: number;
  z: number;
  top: number;
}

/** signed distance to the painted river lines (terrain.py): negative inside a river's width */
export function riverAt(data: TerrainData, x: number, z: number): number {
  const { xMin, zMin } = data.grid;
  const { nx, nz, step, data: cells } = data.territory;
  const i = Math.min(Math.max(Math.round((x - xMin) / step), 0), nx - 1);
  const j = Math.min(Math.max(Math.round((z - zMin) / step), 0), nz - 1);
  return (cells[(j * nx + i) * 4 + 3]! / 255) * 4 - 1;
}

export const watery = (data: TerrainData, x: number, z: number, below = SEA): boolean =>
  heightAt(data, x, z) < Math.max(below, SEA) || riverAt(data, x, z) < RIVER;

/** whether something this wide has dry ground under it: its middle and most of the way to its rim */
export function dryAt(data: TerrainData, x: number, z: number, radius: number): boolean {
  if (watery(data, x, z)) return false;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    if (watery(data, x + Math.cos(a) * radius * 0.75, z + Math.sin(a) * radius * 0.75)) return false;
  }
  return true;
}

/** The blocks under these footings. They lie on one grid, so footings that overlap share them. */
export function quayBlocks(data: TerrainData, footings: Footing[]): Block[] {
  const blocks = new Map<string, Block>();
  const c = QUAY_CELL;
  for (const f of footings) {
    for (let i = Math.floor((f.x - f.radius) / c); i <= Math.floor((f.x + f.radius) / c); i++) {
      for (let j = Math.floor((f.z - f.radius) / c); j <= Math.floor((f.z + f.radius) / c); j++) {
        const x = (i + 0.5) * c;
        const z = (j + 0.5) * c;
        if ((x - f.x) ** 2 + (z - f.z) ** 2 > f.radius * f.radius || !watery(data, x, z, f.below)) continue;
        const top = Math.max(f.level, heightAt(data, x, z)) + LIP;
        const key = `${i},${j}`;
        const old = blocks.get(key);
        if (!old || old.top < top) blocks.set(key, { x, z, top });
      }
    }
  }
  return [...blocks.values()];
}

const cellOf = (x: number, z: number) => `${Math.floor(x / QUAY_CELL)},${Math.floor(z / QUAY_CELL)}`;

/** the tops of the blocks now on the map */
let laid = new Map<string, number>();
export function lay(blocks: Block[]): void {
  laid = new Map(blocks.map((b) => [cellOf(b.x, b.z), b.top]));
}

/** The height one stands at: the ground, or the stone laid over it. */
export const standAt = (data: TerrainData, x: number, z: number): number => Math.max(heightAt(data, x, z), laid.get(cellOf(x, z)) ?? -Infinity);

/** how far from its heart a capital's town reaches at a level: tents, then houses, then walls (kingdoms.py) */
const townRadius = (level: number): number => (level >= 4 ? 4.55 : level >= 2 ? 4.3 : 3.3);

/** The ground of a capital: the town round its seat, and the road out of its front to the gate. */
export function townFootings(x: number, y: number, z: number, level: number): Footing[] {
  // a shore that falls away under the town is built up as well
  const below = y - 0.25;
  const road = [3.4, 3.9, 4.3].filter((d) => d > townRadius(level) - 0.3).map((d) => ({ x, z: z + d, radius: 0.5, level: y, below }));
  return [{ x, z, radius: townRadius(level), level: y, below }, ...road];
}
