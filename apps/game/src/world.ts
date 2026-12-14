/** Placement data written by blender/scripts/terrain.py. */
import { WORLD, capitalPoint, type KingdomId, type MapPoint } from '@empire/shared';
import { heightAt } from './height';
import { live } from './store';

export { heightAt };

export interface TerrainData {
  grid: { xMin: number; zMin: number; step: number; nx: number; nz: number };
  trees: Record<string, [number, number, number, number, number][]>;
  slots: Record<KingdomId, [number, number, number, number][]>;
  roads: [number, number, number][][];
  bridges: { x: number; z: number; ry: number; len: number }[];
  ports: { x: number; z: number; ry: number }[];
  heights: Float32Array;
  /** finer grid, RGBA per cell: owner (1..5), distance to its border, distance to other borders */
  territory: { nx: number; nz: number; step: number; data: Uint8Array };
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

export const terrainData: Promise<TerrainData> = Promise.all([
  fetchOk('/terrain/terrain.json').then((r) => r.json()),
  fetchOk('/terrain/height.bin').then((r) => r.arrayBuffer()),
  fetchOk('/terrain/territory.bin').then((r) => r.arrayBuffer()),
]).then(
  ([json, heights, territory]) =>
    ({ ...json, heights: new Float32Array(heights), territory: { ...json.territory, data: new Uint8Array(territory) } }) as TerrainData,
);

let ground: TerrainData | undefined;
void terrainData.then((data) => (ground = data));

/** Where a state's palace stands: its old capital unless that has been overrun. */
export function seatOf(id: KingdomId): MapPoint {
  return live.snapshot?.kingdoms.find((k) => k.id === id)?.seat ?? capitalPoint(id);
}

export function capitalPosition(id: KingdomId): [number, number, number] {
  const c = WORLD.capitals[id];
  const [x, z] = seatOf(id);
  if ((x === c.x && z === c.z) || !ground) return [c.x, c.height, c.z];
  return [x, heightAt(ground, x, z), z];
}
