/** The height of the ground at any point of the map (water lies below zero). */
import type { TerrainData } from './world';

export function heightAt(data: TerrainData, x: number, z: number): number {
  const { xMin, zMin, step, nx, nz } = data.grid;
  const fx = Math.min(Math.max((x - xMin) / step, 0), nx - 1.001);
  const fz = Math.min(Math.max((z - zMin) / step, 0), nz - 1.001);
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const tx = fx - i;
  const tz = fz - j;
  const h = data.heights;
  const a = h[j * nx + i] * (1 - tx) + h[j * nx + i + 1] * tx;
  const b = h[(j + 1) * nx + i] * (1 - tx) + h[(j + 1) * nx + i + 1] * tx;
  return a * (1 - tz) + b * tz;
}
