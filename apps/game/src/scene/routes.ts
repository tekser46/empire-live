/**
 * Where armies go. On foot they keep to dry land, walking round bays and crossing water only at a
 * narrows; a great army also sends a column that makes for the nearest coast, sails and lands near
 * the goal. Found on grids over the terrain.
 */
import type { MapPoint } from '@empire/shared';
import { heightAt } from '../height';
import type { TerrainData } from '../world';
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
/** Any water a man would be seen standing on; the water's surface lies just under zero. */
export const wet = (data: TerrainData, x: number, z: number) => heightAt(data, x, z) < -0.03;

/** The nearest dry spot: a file that would step into the water keeps to its edge instead. */
export function ashore(data: TerrainData, x: number, z: number): [number, number] {
  if (!wet(data, x, z)) return [x, z];
  for (let r = 0.3; r <= 2.4; r += 0.3) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = x + Math.sin(a) * r;
      const pz = z + Math.cos(a) * r;
      if (!wet(data, px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

/** grid cell of a road on foot: fine enough to follow a coast */
const STEP = 1.2;
/** a step over water costs this many on land: an army crosses a narrows but walks round a bay */
const CROSSING = 8;
/** keeping a little inland leaves room for the files beside the road */
const COAST = 1.4;

/** wet here or within a file's width of it */
const nearWater = (data: TerrainData, x: number, z: number) => AROUND.some(([dx, dz]) => wet(data, x + dx * 1.5, z + dz * 1.5));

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

/** A* over a grid; `ground` is the price of a step into a cell, at least 1 (Infinity bars it). */
function search(nx: number, nz: number, from: number, to: number, ground: (cell: number) => number): number[] | undefined {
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
        const total = cost[at] + Math.hypot(dx, dz) * (next === to ? 1 : ground(next));
        if (total >= cost[next]) continue;
        cost[next] = total;
        back[next] = at;
        push([total + guess(next), next]);
      }
    }
  }
}

/** Straightens the grid's zigzags without cutting across a coast (`medium` tells the two sides of it). */
function straighten(points: MapPoint[], medium: (p: MapPoint) => boolean): MapPoint[] {
  const clear = (a: MapPoint, b: MapPoint) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    const side = medium(a);
    if (medium(b) !== side) return false;
    for (let i = 1; i < steps; i++) if (medium([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]) !== side) return false;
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

interface Land {
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  price: Float32Array;
}

const lands = new WeakMap<TerrainData, Land>();

function survey(data: TerrainData): Land {
  let land = lands.get(data);
  if (land) return land;
  const { xMin, zMin, step, nx, nz } = data.grid;
  const cols = Math.floor(((nx - 1) * step) / STEP) + 1;
  const rows = Math.floor(((nz - 1) * step) / STEP) + 1;
  const price = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [x, z] = [xMin + i * STEP, zMin + j * STEP];
      price[j * cols + i] = wet(data, x, z) ? CROSSING : nearWater(data, x, z) ? COAST : 1;
    }
  }
  land = { x0: xMin, z0: zMin, nx: cols, nz: rows, price };
  lands.set(data, land);
  return land;
}

const cellOf = ({ x0, z0, nx, nz }: { x0: number; z0: number; nx: number; nz: number }, size: number, [x, z]: MapPoint) =>
  Math.min(nz - 1, Math.max(0, Math.round((z - z0) / size))) * nx + Math.min(nx - 1, Math.max(0, Math.round((x - x0) / size)));

const marched = new WeakMap<TerrainData, Map<string, Path>>();

/** The road troops take on foot: round the water, over it only where it is narrow or there is no other way. */
export function footRoad(data: TerrainData, from: MapPoint, to: MapPoint): Path {
  let known = marched.get(data);
  if (!known) marched.set(data, (known = new Map()));
  const key = `${from.join()}>${to.join()}`;
  let path = known.get(key);
  if (path) return path;
  const land = survey(data);
  const cells = search(land.nx, land.nz, cellOf(land, STEP, from), cellOf(land, STEP, to), (c) => land.price[c]!);
  const points = (cells ?? []).map((c) => [land.x0 + (c % land.nx) * STEP, land.z0 + Math.floor(c / land.nx) * STEP] as MapPoint);
  if (points.length > 1) {
    points[0] = from;
    points[points.length - 1] = to;
  }
  path = pathOf(points.length > 1 ? straighten(points, (p) => nearWater(data, p[0], p[1])) : [from, to]);
  if (known.size > 400) known.clear();
  known.set(key, path);
  return path;
}

/** The road on foot and the road by sea, whichever of them exist and really differ. */
export function greatRoads(data: TerrainData, from: MapPoint, to: MapPoint): Path[] {
  const sea = chart(data);
  const { x0, z0, nx, nz, water } = sea;
  const cells = search(nx, nz, cellOf(sea, CELL, from), cellOf(sea, CELL, to), (c) => (water[c] ? 1 : WALK));
  const roads: Path[] = [];
  const straight = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const land = footRoad(data, from, to);
  let sail: Path | undefined;
  if (cells?.some((c) => water[c])) {
    const points = cells.map((c) => [x0 + (c % nx) * CELL, z0 + Math.floor(c / nx) * CELL] as MapPoint);
    points[0] = from;
    points[points.length - 1] = to;
    const path = pathOf(points.length > 1 ? straighten(points, (p) => afloat(data, p[0], p[1])) : [from, to]);
    if (waterLength(data, path) >= VOYAGE) sail = path;
  }
  // a road on foot many times the straight line is no road, while there is a voyage to take instead
  if (!sail || land.total <= straight * DETOUR + 10) roads.push(land);
  if (sail) roads.push(sail);
  return roads;
}
