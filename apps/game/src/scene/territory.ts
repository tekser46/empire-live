/** Who holds each spot of the map, worked out from where the capitals and castles stand. */
import { KINGDOM_IDS, borderSpread, capitalClaim, capitalPoint, castleClaim, type Claim, type Snapshot } from '@empire/shared';
import * as THREE from 'three';
import { heightAt, type TerrainData } from '../world';

export function claimsOf(snapshot: Snapshot): Claim[] {
  const held = snapshot.kingdoms.flatMap((k) => {
    const [x, z] = k.seat ?? capitalPoint(k.id);
    const spread = borderSpread(k.power);
    return [
      ...(k.landless ? [] : [{ kingdom: k.id, x, z, radius: capitalClaim(k.level) + spread }]),
      ...k.castles.map((c) => ({ kingdom: k.id, x: c.x, z: c.z, radius: castleClaim(c.garrisons) + spread })),
    ];
  });
  // homelands taken over whole
  const power = (id: string) => snapshot.kingdoms.find((k) => k.id === id)?.power ?? 0;
  return [...held, ...(snapshot.lands ?? []).map((land) => ({ ...land, radius: land.radius + borderSpread(power(land.kingdom)) }))];
}

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function noise(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = (x - i) * (x - i) * (3 - 2 * (x - i));
  const v = (z - j) * (z - j) * (3 - 2 * (z - j));
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return top + (bottom - top) * v;
}

/** How far (in world units) the border distance in the texture reaches. */
const BORDER_REACH = 4;

/** Two textures the ground shader reads: the owner of each cell, and how near it is to a border or river. */
export class LandMap {
  readonly owner: THREE.DataTexture;
  /** r: distance to the owner's border, b: distance to a river, a: 1 where the cell is owned */
  readonly border: THREE.DataTexture;
  readonly cells: THREE.Vector2;
  readonly step: number;

  private readonly owners: Uint8Array;
  private readonly lines: Uint8Array;
  private readonly land: Uint8Array;
  /** an uneven edge, so frontiers do not come out as perfect circles */
  private readonly ragged: Float32Array;
  private readonly depth: Float32Array;
  private readonly far: Float32Array;

  constructor(
    data: TerrainData,
    private readonly xMin = data.grid.xMin,
    private readonly zMin = data.grid.zMin,
  ) {
    const { nx, nz, step } = data.territory;
    const count = nx * nz;
    this.step = step;
    this.cells = new THREE.Vector2(nx, nz);
    this.owners = new Uint8Array(count);
    this.lines = new Uint8Array(count * 4);
    this.land = new Uint8Array(count);
    this.ragged = new Float32Array(count);
    this.depth = new Float32Array(count);
    this.far = new Float32Array(count);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const c = j * nx + i;
        const x = xMin + i * step;
        const z = zMin + j * step;
        this.land[c] = heightAt(data, x, z) > 0.02 ? 1 : 0;
        this.ragged[c] = (noise(x * 0.24, z * 0.24) - 0.5) * 2.4 + (noise(x * 0.8, z * 0.8) - 0.5) * 0.7;
        this.lines[c * 4 + 2] = data.territory.data[c * 4 + 3]; // rivers
      }
    }
    const texture = (bytes: Uint8Array, format: THREE.PixelFormat, filter: THREE.MagnificationTextureFilter) => {
      const t = new THREE.DataTexture(bytes, nx, nz, format, THREE.UnsignedByteType);
      t.magFilter = t.minFilter = filter;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      return t;
    };
    this.owner = texture(this.owners, THREE.RedFormat, THREE.NearestFilter);
    this.border = texture(this.lines, THREE.RGBAFormat, THREE.LinearFilter);
  }

  redraw(claims: Claim[]): void {
    const { owners, depth, far, lines, step } = this;
    const nx = this.cells.x;
    const nz = this.cells.y;
    owners.fill(0);
    depth.fill(1);
    for (const claim of claims) {
      const index = KINGDOM_IDS.indexOf(claim.kingdom) + 1;
      const reach = claim.radius + 2;
      const i1 = Math.min(nx - 1, Math.ceil((claim.x + reach - this.xMin) / step));
      const j1 = Math.min(nz - 1, Math.ceil((claim.z + reach - this.zMin) / step));
      for (let j = Math.max(0, Math.floor((claim.z - reach - this.zMin) / step)); j <= j1; j++) {
        for (let i = Math.max(0, Math.floor((claim.x - reach - this.xMin) / step)); i <= i1; i++) {
          const c = j * nx + i;
          if (!this.land[c]) continue;
          const d = (Math.hypot(this.xMin + i * step - claim.x, this.zMin + j * step - claim.z) + this.ragged[c]) / claim.radius;
          if (d < depth[c]) {
            depth[c] = d;
            owners[c] = index;
          }
        }
      }
    }

    // distance from every owned cell to the edge of its state's land (two-pass chamfer)
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const c = j * nx + i;
        const own = owners[c];
        const edge =
          !own ||
          (i > 0 && owners[c - 1] !== own) ||
          (i < nx - 1 && owners[c + 1] !== own) ||
          (j > 0 && owners[c - nx] !== own) ||
          (j < nz - 1 && owners[c + nx] !== own);
        far[c] = edge ? 0.5 : 1e6;
      }
    }
    const relax = (c: number, from: number, cost: number) => {
      if (far[from] + cost < far[c]) far[c] = far[from] + cost;
    };
    for (let j = 1; j < nz; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const c = j * nx + i;
        relax(c, c - 1, 1);
        relax(c, c - nx, 1);
        relax(c, c - nx - 1, 1.414);
        relax(c, c - nx + 1, 1.414);
      }
    }
    for (let j = nz - 2; j >= 0; j--) {
      for (let i = nx - 2; i > 0; i--) {
        const c = j * nx + i;
        relax(c, c + 1, 1);
        relax(c, c + nx, 1);
        relax(c, c + nx + 1, 1.414);
        relax(c, c + nx - 1, 1.414);
      }
    }
    for (let c = 0; c < owners.length; c++) {
      lines[c * 4] = owners[c] ? Math.min(255, Math.round((far[c] * step * 255) / BORDER_REACH)) : 0;
      lines[c * 4 + 3] = owners[c] ? 255 : 0;
    }
    this.owner.needsUpdate = true;
    this.border.needsUpdate = true;
  }
}
