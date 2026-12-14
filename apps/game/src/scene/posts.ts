/**
 * Where the things of a post stand: the market, the inn and one tent for every garrison, around a castle's
 * walls or close to a camp's tower, each on whichever side there is dry ground for it.
 */

/** castle sites are 4.4 apart, so a post is drawn a little smaller than modelled */
export const SIZE = 0.85;
/** the watchtower of a camp, smaller than a town's */
export const TOWER = 0.55;
/** half the width of each thing a post is made of, at the size it is drawn (buildings.glb) */
export const REACH = { castle: 1.6 * SIZE, tower: 0.9 * TOWER + 0.2, bazaar: 1.05 * SIZE, caravanserai: 1.15 * SIZE, tent: 0.45 * SIZE };

export interface Piece {
  kind: 'bazaar' | 'caravanserai' | 'tent';
  x: number;
  z: number;
}

/** half the room a piece keeps to itself */
const ROOM = { bazaar: 0.75, caravanserai: 0.8, tent: 0.3 };
/** where the ten garrison tents stand, as turns from the gate: before it and behind, clear of the market and the inn */
const TENTS = [Math.PI, Math.PI - 0.4, Math.PI + 0.4, Math.PI - 0.8, Math.PI + 0.8, Math.PI - 1.2, 0.5, -0.5, 0.95, -0.95];

/** a turn from the gate and a distance */
type Spot = [number, number];
const rings = (turns: number[], aways: number[]): Spot[] => aways.flatMap((away) => turns.map((turn): Spot => [turn, away]));
const BY_WALLS = rings(Array.from({ length: 36 }, (_, k) => Math.PI + (k * Math.PI) / 18), [2.1, 2.45, 1.95, 2.75, 2.25, 2.6, 3.1, 1.8]);
const BY_TOWER = rings(Array.from({ length: 20 }, (_, k) => Math.PI + (k * Math.PI) / 10), [1.15, 1.45, 1.9]);

export function around(
  x: number,
  z: number,
  done: boolean,
  garrisons: number,
  facing: number,
  dry: (x: number, z: number, radius: number) => boolean,
): Piece[] {
  const pieces: Piece[] = [];
  // the first spot that is free and dry; a post with no dry ground left for a thing goes without it
  const put = (kind: Piece['kind'], spots: Spot[]) => {
    for (const [turn, away] of spots) {
      const at = { kind, x: x + Math.sin(facing + turn) * away * SIZE, z: z + Math.cos(facing + turn) * away * SIZE };
      if (pieces.some((other) => Math.hypot(other.x - at.x, other.z - at.z) < ROOM[kind] + ROOM[other.kind])) continue;
      if (dry(at.x, at.z, REACH[kind])) return void pieces.push(at);
    }
  };
  if (done) {
    const sides = [0, -0.45, 0.45, -0.9, 0.9, -1.35, 1.35, Math.PI, Math.PI - 0.45, Math.PI + 0.45];
    put('bazaar', [2.35, 2.7].flatMap((away) => sides.map((t): Spot => [-Math.PI / 2 + t, away])));
    put('caravanserai', [2.45, 2.75].flatMap((away) => sides.map((t): Spot => [Math.PI / 2 - t, away])));
  }
  for (let g = 0; g < garrisons; g++) {
    const first: Spot = done ? [TENTS[g % TENTS.length]!, 2.1 + (g % 2) * 0.35] : [Math.PI + (g * Math.PI) / 5, 1.15 + (g % 2) * 0.25];
    put('tent', [first, ...(done ? BY_WALLS : BY_TOWER)]);
  }
  return pieces;
}
