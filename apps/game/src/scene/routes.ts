/**
 * The two roads of a great army: one that goes round the water on foot, and one that makes for the
 * nearest coast, sails, and lands near the goal. Found on a coarse grid over the terrain.
 */
import type { MapPoint } from '@empire/shared';
import { heightAt, type TerrainData } from '../world';
import { makePath, type Path } from './paths';

/** grid cell in map units */
const CELL = 2.4;
/** how much dearer a step on land is when the army would rather sail */
const WALK = 4.5;
/** a voyage shorter than this is just a crossing: no separate sea column */
const VOYAGE = 14;
/** a land road this many times the straight line is no road */
const DETOUR = 3;

const AROUND = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const;
/** Open water wide enough for a galley. Rivers are too narrow to count. */
export const afloat = (data: TerrainData, x: number, z: number) => AROUND.every(([dx, dz]) => heightAt(data, x + dx, z + dz) < -0.05);

interface Sea {
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  water: Uint8Array;
}

const seas = new WeakMap<TerrainData, Sea>();

function chart(data: TerrainData): Sea {
  let sea = seas.get(data);
  if (sea) return sea;
  const { xMin, zMin, step, nx, nz } = data.grid;
  const cols = Math.floor(((nx - 1) * step) / CELL) + 1;
  const rows = Math.floor(((nz - 1) * step) / CELL) + 1;
  const water = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) water[j * cols + i] = afloat(data, xMin + i * CELL, zMin + j * CELL) ? 1 : 0;
  sea = { x0: xMin, z0: zMin, nx: cols, nz: rows, water };
  seas.set(data, sea);
  return sea;
}

/** A* over the grid; a `waterCost` of Infinity keeps the army dry. */
function search(sea: Sea, from: number, to: number, landCost: number, waterCost: number): number[] | undefined {
  const { nx, nz, water } = sea;
  const cost = new Float64Array(nx * nz).fill(Infinity);
  const back = new Int32Array(nx * nz).fill(-1);
  const heap: [number, number][] = [[0, from]];
  const push = (entry: [number, number]) => {
    let i = heap.push(entry) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= entry[0]) break;
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = entry;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let low = i * 2 + 1;
        if (low >= heap.length) break;
        if (low + 1 < heap.length && heap[low + 1][0] < heap[low][0]) low++;
        if (heap[low][0] >= last[0]) break;
        heap[i] = heap[low];
        i = low;
      }
      heap[i] = last;
    }
    return top;
  };
  const tx = to % nx;
  const tz = Math.floor(to / nx);
  const guess = (at: number) => Math.hypot((at % nx) - tx, Math.floor(at / nx) - tz);
  cost[from] = 0;
  while (heap.length) {
    const [, at] = pop();
    if (at === to) {
      const cells = [to];
      while (cells[0] !== from) cells.unshift(back[cells[0]]);
      return cells;
    }
    const x = at % nx;
    const z = Math.floor(at / nx);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || x + dx < 0 || x + dx >= nx || z + dz < 0 || z + dz >= nz) continue;
        const next = at + dz * nx + dx;
        const ground = next === to ? 1 : water[next] ? waterCost : landCost;
        const total = cost[at] + Math.hypot(dx, dz) * ground;
        if (total >= cost[next]) continue;
        cost[next] = total;
        back[next] = at;
        push([total + guess(next), next]);
      }
    }
  }
}

/** Straightens the grid's zigzags without cutting across a coast. */
function straighten(data: TerrainData, points: MapPoint[]): MapPoint[] {
  const wet = (p: MapPoint) => afloat(data, p[0], p[1]);
  const clear = (a: MapPoint, b: MapPoint) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    const medium = wet(a);
    if (wet(b) !== medium) return false;
    for (let i = 1; i < steps; i++) if (wet([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]) !== medium) return false;
    return true;
  };
  const out = [points[0]];
  for (let i = 0; i < points.length - 1; ) {
    let j = Math.min(points.length - 1, i + 14);
    while (j > i + 1 && !clear(points[i], points[j])) j--;
    out.push(points[j]);
    i = j;
  }
  return out;
}

const pathOf = (points: MapPoint[]) => makePath(points.map(([x, z]) => [x, 0, z] as [number, number, number]));

function waterLength(data: TerrainData, path: Path): number {
  let wet = 0;
  for (let i = 1; i < path.points.length; i++) {
    const [a, b] = [path.points[i - 1], path.points[i]];
    if (afloat(data, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) wet += path.lengths[i] - path.lengths[i - 1];
  }
  return wet;
}

/** The road on foot and the road by sea, whichever of them exist and really differ. */
export function greatRoads(data: TerrainData, from: MapPoint, to: MapPoint): Path[] {
  const sea = chart(data);
  const { x0, z0, nx, nz, water } = sea;
  const cell = ([x, z]: MapPoint) =>
    Math.min(nz - 1, Math.max(0, Math.round((z - z0) / CELL))) * nx + Math.min(nx - 1, Math.max(0, Math.round((x - x0) / CELL)));
  const [a, b] = [cell(from), cell(to)];
  const trace = (landCost: number, waterCost: number) => {
    const cells = search(sea, a, b, landCost, waterCost);
    if (!cells) return undefined;
    const points = cells.map((c) => [x0 + (c % nx) * CELL, z0 + Math.floor(c / nx) * CELL] as MapPoint);
    points[0] = from;
    points[points.length - 1] = to;
    return { cells, path: pathOf(points.length > 1 ? straighten(data, points) : [from, to]) };
  };
  const straight = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const land = trace(1, Infinity);
  const sail = trace(WALK, 1);
  const roads: Path[] = [];
  if (land && land.path.total <= straight * DETOUR + 10) roads.push(land.path);
  if (sail && waterLength(data, sail.path) >= VOYAGE && sail.cells.some((c) => water[c])) roads.push(sail.path);
  return roads.length ? roads : [pathOf([from, to])];
}
