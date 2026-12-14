/** The troops at their castles, marching columns, sieges and what is left of them. */
import { Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import {
  KINGDOMS,
  KINGDOM_IDS,
  UNITS,
  armyCount,
  armyStrength,
  SIEGE_DEPLOY_SECONDS,
  type Army,
  type Convoy,
  type KingdomId,
  type MapPoint,
  type UnitKind,
  type WarSnapshot,
} from '@empire/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { live, onFx, serverNow, useSnapshot } from '../store';
import { standAt, watery } from '../quay';
import { heightAt, seatOf, type TerrainData } from '../world';
import { bake, castleAt, castleFacing } from './Castles';
import { flagGeometry, flagMaterial } from './flags';
import { DRACO } from './Landscape';
import { InstancedModel, clockUniform, compose, partsOf } from './materials';
import { Firework, Puffs, useDisposed, type Source } from './particles';
import { along, makePath, type Path } from './paths';
import { afloat, ashore, footRoad, greatRoads, wet } from './routes';

const number = (n: number) => n.toLocaleString('tr-TR');
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** How close an army halts: at its camp, or at the ring round the walls. */
const standoff = (war: WarSnapshot) => (war.phase === 'muster' ? 1.6 : war.castle ? 2.1 : 5.4);

/** From this strength on, an army takes two roads: on foot round the water, and by sea. */
const GREAT_ARMY = 50_000;
/**
 * A realm with thirty castles sends men from every one of them; drawn as thirty roads they bury the
 * troops. So only these many roads are shown, the ones that start farthest apart.
 */
const MAX_ROADS = 4;
/** the broken line of a road: how long a stroke, how long the space after it, half how wide */
const DASH = 0.55;
const DASH_GAP = 0.5;
const DASH_HALF = 0.08;

/** in camp each kind of troop stands in a block of its own, large enough to be told apart */
const CAMP_ORDER: UnitKind[] = ['cannon', 'archer', 'musketeer', 'soldier', 'mace', 'guard', 'elite', 'spearman', 'cavalry', 'heavy', 'chariot'];
const CAMP_WIDE = 4;
const CAMP_RANKS = 3;
const CAMP_FILE = 1;
const CAMP_RANK = 1.1;
/** blocks stand three to a row: the screen is upright, a long line would run out of it */
const CAMP_BLOCKS = 3;
const CAMP_COLUMN = 4.8;
const CAMP_ROW = 3.4;
const CAMP_SIZE = 1.35;
/** the castles standing this close keep their gate guards indoors while an army camps there */
const CAMP_CLEAR = 13;

function spreadOut(from: MapPoint[], most: number): MapPoint[] {
  if (from.length <= most) return from;
  const apart = (a: MapPoint, b: MapPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const chosen = [from[0]!];
  while (chosen.length < most) {
    const lonely = (p: MapPoint) => Math.min(...chosen.map((c) => apart(c, p)));
    chosen.push(from.reduce((best, p) => (lonely(p) > lonely(best) ? p : best)));
  }
  return chosen;
}

const footPath = (from: MapPoint, to: MapPoint) => (terrain ? footRoad(terrain, from, to) : makePath([from, to].map(([x, z]) => [x, 0, z] as [number, number, number])));

/** the ground the armies cross; the camera asks for routes too, and has none of its own */
let terrain: TerrainData | undefined;

const routes = new Map<string, Path[]>();
function warRoutes(war: WarSnapshot): Path[] {
  const great = Boolean(terrain) && (Boolean(war.camp) || armyStrength(war.army) >= GREAT_ARMY);
  const key = `${war.id}:${war.from.length}:${war.to}:${great}`;
  let paths = routes.get(key);
  if (!paths) {
    paths = spreadOut(war.from, MAX_ROADS).flatMap((from) => (great ? greatRoads(terrain!, from, war.to) : [footPath(from, war.to)]));
    if (routes.size > 200) routes.clear();
    // the camera may ask before the ground is known: that answer is not kept
    if (terrain) routes.set(key, paths);
  }
  return paths;
}

/**
 * Which way the troops of a camp stand from its standard along north-south: away from the enemy,
 * so they never stand in the walls they are about to storm (1 towards the viewer, -1 behind).
 */
export function campSide(war: WarSnapshot): 1 | -1 {
  return goalOf(war)[1] > war.to[1] ? -1 : 1;
}

/** The place a campaign is about: the castle it goes for, or the enemy's palace. */
function goalOf(war: WarSnapshot): MapPoint {
  const fort = war.castle ? castleAt(live.snapshot, war.target, war.castle) : undefined;
  return fort ? [fort.x, fort.z] : seatOf(war.target);
}

const convoyRoutes = new Map<string, Path[]>();
function roads(convoy: Convoy): Path[] {
  const key = `${convoy.from.join()}>${convoy.to}`;
  let paths = convoyRoutes.get(key);
  if (!paths) {
    paths = convoy.from.slice(0, 4).map((from) => footPath(from, convoy.to));
    if (convoyRoutes.size > 200) convoyRoutes.clear();
    if (terrain) convoyRoutes.set(key, paths);
  }
  return paths;
}

/** While they march, troops and their standard are drawn larger than life so the advance reads from afar. */
const MARCH_SIZE = 1.8;

const progress = (war: WarSnapshot) => clamp01((serverNow() - war.startedAt) / Math.max(1, war.arrivesAt - war.startedAt));
const travel = (path: Path, war: WarSnapshot) => progress(war) * Math.max(0.5, path.total - standoff(war));

/** Where the head of an army is now, and where it is bound: the camera follows these. */
export function armyHead(war: WarSnapshot): { x: number; z: number; goal: MapPoint } {
  const path = warRoutes(war)[0];
  const at = along(path, war.phase === 'march' ? travel(path, war) : path.total - standoff(war));
  return { x: at.x, z: at.z, goal: war.to };
}

// ---- the sea -----------------------------------------------------------------------

/** How far apart the galleys of a column sail, and how many may be at sea at once. */
const SHIP_GAP = 4.2;
const SHIPS = 160;
/** galleys lying off a coast during a siege */
/** the galleys that put the besiegers ashore */
const LANDING_SHIPS = 3;
/** most of each siege effect shown at once, over every war together */
const ARROWS = 600;
const PLANKS = 36;
const RUBBLE = 900;
const FLAMES = 300;
/** how long a man takes from the deck to his post, and how far apart the men of one file step off */
const WALK_SECONDS = 2.8;
const FILE_STEP = 0.11;
/** with this many guns the foot stand off and let them open the way first */
const BOMBARD_GUNS = 50;
/** how long the rush through the fallen walls takes */
const SURGE_SECONDS = 3.5;
/** where the walls give way */
const GAPS = 8;

/** an angle between -π and π: the short way round */
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** a fixed, scattered number for piece `n` of anything */
const scatter = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** A galley lying off a besieged place: at which angle, how far out, and where its plank meets the shore. */
interface Landing {
  angle: number;
  out: number;
  shore: number;
}

const landingSpots = new Map<string, Landing[]>();
function landings(data: TerrainData, [gx, gz]: MapPoint, facing: number, ring: number): Landing[] {
  const key = `${gx},${gz},${ring}`;
  const known = landingSpots.get(key);
  if (known) return known;
  const wet = (angle: number, r: number) => afloat(data, gx + Math.sin(angle) * r, gz + Math.cos(angle) * r);
  const found: Landing[] = [];
  // nearest the side the army came from first
  for (let k = 0; k < 24 && found.length < LANDING_SHIPS; k++) {
    const angle = facing + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
    if (found.some((l) => Math.abs(turn(l.angle - angle)) < 1.1)) continue;
    for (let out = ring + 2.2; out <= ring + 8; out += 0.5) {
      if (!wet(angle, out) || !wet(angle, out + 0.8)) continue;
      let shore = out;
      while (shore > ring && wet(angle, shore)) shore -= 0.25;
      found.push({ angle, out: out + 0.6, shore });
      break;
    }
  }
  landingSpots.set(key, found);
  return found;
}

/** steps round a besieged place at which the ground is sampled */
const ARC = 96;
const arcs = new Map<string, number[]>();
/** The angles, in order from `facing`, at which a man `r` out from a place stands on dry ground. */
function dryArc(data: TerrainData, [gx, gz]: MapPoint, r: number, facing: number): number[] {
  const key = `${gx},${gz},${r.toFixed(1)},${facing.toFixed(2)}`;
  let arc = arcs.get(key);
  if (!arc) {
    const all = Array.from({ length: ARC }, (_, i) => facing + (i / ARC) * Math.PI * 2);
    const dry = all.filter((a) => !wet(data, gx + Math.sin(a) * r, gz + Math.cos(a) * r));
    arc = dry.length ? dry : all;
    if (arcs.size > 300) arcs.clear();
    arcs.set(key, arc);
  }
  return arc;
}
/** The angle a share `f` of the way along such an arc. */
const onArc = (arc: number[], f: number) => {
  const at = (((f % 1) + 1) % 1) * arc.length;
  return arc[Math.floor(at)]! + (at % 1) * ((Math.PI * 2) / ARC);
};
/** Men on the move turn back where the water begins instead of going round: the share, and which way. */
const pace = (arc: number[], f: number): [number, 1 | -1] => {
  if (arc.length === ARC) return [f, 1];
  const g = ((f % 2) + 2) % 2;
  return g < 1 ? [g * 0.999, 1] : [(2 - g) * 0.999, -1];
};

/** The foam a galley leaves astern: a narrow wedge behind it. */
function wakeGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.75, 0, -2.3, -0.3, 0, -2.3, 0, 0, 0, 0.3, 0, -2.3, 0.75, 0, -2.3], 3));
  return geometry;
}

// ---- the troops --------------------------------------------------------------------

type Role = 'horse' | 'chariot' | 'line' | 'ranged' | 'gun';

interface Style {
  role: Role;
  /** the untinted model: head and weapon, or a whole horse, chariot or gun */
  kit: string;
  /** the tinted body drawn on top of it, and where it sits */
  body?: 'soldier_body' | 'tunic';
  rise?: number;
  back?: number;
  scale: number;
  /** figures on screen per √count, and the most ever shown */
  density: number;
  cap: number;
}

const foot = (kit: string, density: number, cap: number, body: Style['body'] = 'soldier_body', role: Role = 'line'): Style => ({
  role, kit, body, scale: 1.15, density, cap,
});

const UNIT_STYLE: Record<UnitKind, Style> = {
  soldier: foot('kit_soldier', 2.4, 48),
  spearman: foot('kit_spearman', 2, 30),
  mace: foot('kit_mace', 2, 24),
  guard: foot('kit_guard', 1.8, 30),
  elite: foot('kit_elite', 1.5, 40),
  archer: foot('kit_archer', 2, 30, 'tunic', 'ranged'),
  musketeer: foot('kit_musketeer', 1.6, 30, 'tunic', 'ranged'),
  cavalry: { role: 'horse', kit: 'mount', body: 'tunic', rise: 0.42, scale: 1.1, density: 1.1, cap: 30 },
  heavy: { role: 'horse', kit: 'mount_heavy', body: 'tunic', rise: 0.42, scale: 1.3, density: 1.1, cap: 30 },
  chariot: { role: 'chariot', kit: 'chariot', body: 'tunic', rise: 0.18, back: 0.23, scale: 1.2, density: 0.7, cap: 10 },
  cannon: { role: 'gun', kit: 'cannon', scale: 1.25, density: 0.6, cap: 12 },
};

/** Each state has its own footman, archer and horseman; the other kinds look alike everywhere. */
const STYLES = Object.fromEntries(
  KINGDOM_IDS.map((id) => [
    id,
    {
      ...UNIT_STYLE,
      soldier: { ...UNIT_STYLE.soldier, kit: `foot_${id}`, body: 'tunic' },
      archer: { ...UNIT_STYLE.archer, kit: `archer_${id}` },
      // the Umayyad horseman rides a camel and sits higher
      cavalry: { ...UNIT_STYLE.cavalry, kit: `horse_${id}`, rise: id === 'arap' ? 0.62 : 0.42 },
    },
  ]),
) as Record<KingdomId, Record<UnitKind, Style>>;

/** Marching order, front to back. */
const ORDER: UnitKind[] = ['heavy', 'cavalry', 'chariot', 'elite', 'guard', 'spearman', 'mace', 'soldier', 'archer', 'musketeer', 'cannon'];

const COLUMN: Record<Role, { lanes: number; gap: number; spread: number }> = {
  horse: { lanes: 3, gap: 0.9, spread: 0.72 },
  chariot: { lanes: 2, gap: 1.6, spread: 1.2 },
  line: { lanes: 4, gap: 0.5, spread: 0.46 },
  ranged: { lanes: 4, gap: 0.55, spread: 0.46 },
  gun: { lanes: 2, gap: 1.3, spread: 1.1 },
};

const KITS = [...new Set([...Object.values(STYLES).flatMap((styles) => Object.values(styles).map((style) => style.kit)), 'kit_gunner'])];

/** How many figures stand for each kind of troop in an army. */
function figures(army: Army): { kind: UnitKind; count: number }[] {
  return ORDER.filter((kind) => army[kind] > 0).map((kind) => {
    const style = UNIT_STYLE[kind];
    return { kind, count: Math.min(style.cap, Math.ceil(army[kind]), Math.max(1, Math.ceil(Math.sqrt(army[kind]) * style.density))) };
  });
}

function glowMesh(radius: number, capacity: number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(radius, 7, 5),
    new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    capacity,
  );
  mesh.setColorAt(0, new THREE.Color());
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}

function Armies({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/characters/characters.glb', DRACO);
  const buildings = useGLTF('/buildings/buildings.glb', DRACO).scene;
  const camps = useMemo(
    () => ({
      tent: new InstancedModel(bake(buildings.getObjectByName('tent')!), 160),
      tower: new InstancedModel(bake(buildings.getObjectByName('tower')!), 32),
    }),
    [buildings],
  );
  const models = useMemo(() => {
    const make = (name: string, capacity: number) => new InstancedModel(partsOf(scene.getObjectByName(name)!), capacity);
    return {
      soldier_body: make('soldier_body', 3200),
      tunic: make('tunic', 3200),
      kits: Object.fromEntries(KITS.map((kit) => [kit, make(kit, 1400)])) as Record<string, InstancedModel>,
      warship: make('warship', SHIPS),
      warsail: make('warsail', SHIPS),
    };
  }, [scene]);
  const all = useMemo(
    () => [models.soldier_body, models.tunic, ...Object.values(models.kits), models.warship, models.warsail, camps.tent, camps.tower],
    [models, camps],
  );
  const fx = useMemo(() => {
    const arrows = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.6), new THREE.MeshBasicMaterial({ toneMapped: false }), ARROWS);
    const chevronShape = new THREE.ConeGeometry(0.42, 0.8, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1);
    const chevrons = new THREE.InstancedMesh(chevronShape, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), 320);
    chevrons.renderOrder = 2;
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#1c1a18' }), 80);
    const foam = new THREE.MeshBasicMaterial({ color: '#eef8ff', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    const wakes = new THREE.InstancedMesh(wakeGeometry(), foam, SHIPS);
    for (const mesh of [arrows, chevrons, balls, wakes]) {
      mesh.setColorAt(0, new THREE.Color('#ffffff'));
      mesh.frustumCulled = false;
      mesh.count = 0;
    }
    const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.05, 1), new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 }), PLANKS);
    const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#9a8f7d', roughness: 1, flatShading: true }), RUBBLE);
    const flames = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.22, 0.9, 6).translate(0, 0.45, 0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      FLAMES,
    );
    for (const mesh of [planks, rubble, flames]) {
      mesh.setColorAt(0, new THREE.Color('#ffffff'));
      mesh.frustumCulled = false;
      mesh.count = 0;
    }
    return { arrows, chevrons, balls, wakes, planks, rubble, flames, flashes: glowMesh(0.17, 420) };
  }, []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  /** how far into each siege its walls fell, in seconds */
  const fallen = useRef(new Map<number, number>());
  const color = useMemo(() => new THREE.Color(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const white = useMemo(() => new THREE.Color('#ffffff'), []);
  const spot = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const snapshot = live.snapshot;
    const t = clockUniform.value;
    for (const model of all) model.begin();
    let arrowCount = 0;
    let chevronCount = 0;
    let ballCount = 0;
    let flashCount = 0;
    let wakeCount = 0;
    let plankCount = 0;
    let rubbleCount = 0;
    let flameCount = 0;

    const ground = (x: number, z: number) => Math.max(standAt(data, x, z), 0.12);

    const figure = (x: number, y: number, z: number, heading: number, style: Style, owner: KingdomId, size = 1) => {
      const scale = style.scale * size;
      compose(matrix, x, y, z, heading, scale);
      models.kits[style.kit].push(matrix);
      if (!style.body) return;
      const back = (style.back ?? 0) * scale;
      compose(matrix, x - Math.sin(heading) * back, y + (style.rise ?? 0) * scale, z - Math.cos(heading) * back, heading, scale);
      models[style.body].push(matrix, color.set(KINGDOMS[owner].color));
    };

    const galley = (x: number, z: number, heading: number, tint: string, size: number, underway: boolean) => {
      const swell = Math.sin(t * 1.7 + x * 0.6 + z * 0.4);
      compose(matrix, x, swell * 0.05 - 0.01, z, heading, size, size, size, swell * 0.045);
      models.warship.push(matrix);
      models.warsail.push(matrix, color.set(tint));
      if (!underway || wakeCount >= SHIPS) return;
      compose(matrix, x - Math.sin(heading) * size * 0.8, 0.02, z - Math.cos(heading) * size * 0.8, heading, size);
      fx.wakes.setMatrixAt(wakeCount++, matrix);
    };

    /** The fleet carrying a column: galleys along whatever part of its road is sea, the flagship in front. */
    const fleet = (path: Path, head: number, tail: number, tint: string, size: number) => {
      const from = Math.max(0, tail);
      for (let n = 0; ; n++) {
        const s = Math.max(from, head - n * SHIP_GAP * (size / 1.5));
        const at = along(path, s);
        if (afloat(data, at.x, at.z)) {
          const side = n === 0 ? 0 : (n % 2 ? 0.75 : -0.75) * size;
          const x = at.x + Math.cos(at.heading) * side;
          const z = at.z - Math.sin(at.heading) * side;
          const clear = afloat(data, x, z);
          galley(clear ? x : at.x, clear ? z : at.z, at.heading, tint, n === 0 ? size * 1.3 : size, true);
        }
        if (s <= from) break;
      }
    };

    const place = (kind: UnitKind, x: number, z: number, heading: number, owner: KingdomId, bob = 0, size = 1) => {
      // at sea the men are below deck: the fleet stands for them
      if (afloat(data, x, z)) return;
      // nobody walks on water: whoever would, keeps to its edge
      [x, z] = ashore(data, x, z);
      const style = STYLES[owner][kind];
      const y = ground(x, z) + bob;
      figure(x, y, z, heading, style, owner, size);
      if (kind !== 'cannon') return;
      // two gunners serve every piece
      for (const side of [-1, 1]) {
        const [gx, gz] = ashore(data, x + Math.cos(heading) * side * 0.42 - Math.sin(heading) * 0.15, z - Math.sin(heading) * side * 0.42 - Math.cos(heading) * 0.15);
        figure(gx, ground(gx, gz), gz, heading, foot('kit_gunner', 0, 0, 'tunic'), owner, size);
      }
    };

    const flash = (x: number, y: number, z: number, size: number, tint: string) => {
      if (flashCount >= 420) return;
      compose(matrix, x, y, z, 0, size);
      fx.flashes.setMatrixAt(flashCount, matrix);
      fx.flashes.setColorAt(flashCount++, color.set(tint).multiplyScalar(1.8));
    };

    // reinforcements hurrying to a siege
    for (const war of snapshot?.wars ?? []) {
      for (const convoy of war.convoys) {
        const paths = roads(convoy);
        const gone = clamp01((serverNow() - convoy.startedAt) / Math.max(1, convoy.arrivesAt - convoy.startedAt));
        const owner = convoy.defending ? war.target : war.attacker;
        const tint = KINGDOMS[owner].color;
        for (const path of paths) {
          const head = gone * Math.max(0.5, path.total - 1.5);
          let i = 0;
          for (const { kind, count } of figures(convoy.army)) {
            for (let n = 0; n < count && i < 12; n++, i++) {
              const at = head - Math.floor(i / 2) * 0.6 * MARCH_SIZE;
              if (at < 0.2) continue;
              const road = along(path, at);
              const side = ((i % 2) - 0.5) * 0.55 * MARCH_SIZE;
              const bob = Math.abs(Math.sin(t * 11 + i * 1.7)) * 0.08;
              place(kind, road.x + Math.cos(road.heading) * side, road.z - Math.sin(road.heading) * side, road.heading, owner, bob, MARCH_SIZE * 0.85);
            }
          }
          if (i) fleet(path, head, head - Math.ceil(i / 2) * 0.6 * MARCH_SIZE, tint, 1.15);
          for (let at = head + 2 + ((t * 5) % 5); at < path.total - 2 && chevronCount < 320; at += 5) {
            const mark = along(path, at);
            compose(matrix, mark.x, ground(mark.x, mark.z) + 0.6, mark.z, mark.heading, 0.55);
            fx.chevrons.setMatrixAt(chevronCount, matrix);
            fx.chevrons.setColorAt(chevronCount++, color.set(tint));
          }
        }
      }
    }

    // war camps stand as long as the war: the commander's tent among the others, open towards the enemy
    const pitched = new Set<string>();
    for (const war of snapshot?.wars ?? []) {
      if (!war.camp || pitched.has(`${war.camp}`)) continue;
      pitched.add(`${war.camp}`);
      const [cx, cz] = war.camp;
      // the tents go up on the far side of the standard from where the troops stand
      const facing = campSide(war) > 0 ? 0 : Math.PI;
      const cloth = color.set(KINGDOMS[war.attacker].color).lerp(white, 0.25);
      const pitch = (angle: number, away: number, size: number) => {
        const x = cx + Math.sin(facing + angle) * away;
        const z = cz + Math.cos(facing + angle) * away;
        const y = heightAt(data, x, z);
        if (!watery(data, x, z)) camps.tent.push(compose(matrix, x, y, z, facing, size), cloth);
      };
      pitch(Math.PI, 0.7, 2.1);
      for (let i = 0; i < 9; i++) pitch(Math.PI + (i - 4) * 0.42, 2.3 + (i % 2) * 0.5, 1.15);
      for (const side of [-1, 1]) {
        const x = cx + Math.sin(facing + side * 1.5) * 3.3;
        const z = cz + Math.cos(facing + side * 1.5) * 3.3;
        const y = heightAt(data, x, z);
        if (!watery(data, x, z)) camps.tower.push(compose(matrix, x, y, z, facing, 0.45));
      }
    }

    for (const war of snapshot?.wars ?? []) {
      const goal = war.to;
      const paths = warRoutes(war);
      const army = figures(war.army);
      const tint = KINGDOMS[war.attacker].color;

      if (war.phase !== 'battle') {
        const mustering = war.phase === 'muster';
        const [ex, ez] = goalOf(war);
        const toEnemy = Math.atan2(ex - goal[0], ez - goal[1]);
        /** how many of each kind have reached the camp */
        const camped: Partial<Record<UnitKind, number>> = {};
        paths.forEach((path, p) => {
          // to a camp the whole column marches in, so its head goes on past the end of the road
          const gone = (serverNow() - war.startedAt) / Math.max(1, war.arrivesAt - war.startedAt);
          const head = mustering ? Math.max(0, gone) * path.total : travel(path, war);
          let lead = 0;
          for (const { kind, count } of army) {
            const role = UNIT_STYLE[kind].role;
            const { lanes, gap, spread } = COLUMN[role];
            // the column is split between the places the army set out from
            const share = Math.floor(count / paths.length) + (p < count % paths.length ? 1 : 0);
            for (let i = 0; i < share; i++) {
              const at = head - lead - Math.floor(i / lanes) * gap * MARCH_SIZE;
              if (at < 0.2) continue;
              if (mustering && at > path.total - 2) {
                camped[kind] = (camped[kind] ?? 0) + 1;
                continue;
              }
              const spotOnRoad = along(path, at);
              const side = ((i % lanes) - (lanes - 1) / 2) * spread * MARCH_SIZE;
              const x = spotOnRoad.x + Math.cos(spotOnRoad.heading) * side;
              const z = spotOnRoad.z - Math.sin(spotOnRoad.heading) * side;
              const bob = role === 'gun' ? 0 : Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.07;
              place(kind, x, z, spotOnRoad.heading, war.attacker, bob, MARCH_SIZE);
            }
            if (share) lead += (Math.ceil(share / lanes) * gap + 0.35) * MARCH_SIZE;
          }
          const front = Math.min(head, path.total - 0.5);
          if (front - (head - lead) > 0) fleet(path, front, head - lead, tint, 1.5);

          // flowing arrowheads show where the army is bound
          for (let at = head + 2.2 + ((t * 4) % 5); at < path.total - standoff(war) && chevronCount < 320; at += 5) {
            const mark = along(path, at);
            compose(matrix, mark.x, ground(mark.x, mark.z) + 0.7, mark.z, mark.heading, 0.8);
            fx.chevrons.setMatrixAt(chevronCount, matrix);
            fx.chevrons.setColorAt(chevronCount++, color.set(tint));
          }
        });
        // beside the standard, facing the enemy: one block for every kind of troop that has arrived
        const blocks = CAMP_ORDER.filter((kind) => camped[kind]);
        const away = campSide(war);
        blocks.forEach((kind, b) => {
          const abreast = Math.min(CAMP_BLOCKS, blocks.length - Math.floor(b / CAMP_BLOCKS) * CAMP_BLOCKS);
          const middle = goal[0] + ((b % CAMP_BLOCKS) - (abreast - 1) / 2) * CAMP_COLUMN;
          const first = 1.8 + Math.floor(b / CAMP_BLOCKS) * CAMP_ROW;
          for (let i = 0; i < Math.min(camped[kind]!, CAMP_WIDE * CAMP_RANKS); i++) {
            const x = middle + ((i % CAMP_WIDE) - (CAMP_WIDE - 1) / 2) * CAMP_FILE;
            const z = goal[1] + away * (first + Math.floor(i / CAMP_WIDE) * CAMP_RANK);
            place(kind, x, z, toEnemy, war.attacker, 0, CAMP_SIZE);
          }
        });
        continue;
      }

      // siege: the files come ashore and close the ring, the guns speak, the walls fall, the men go in
      const [gx, gz] = goal;
      const front = paths.reduce(
        (sum, path) => {
          const at = along(path, path.total - standoff(war) - 0.5);
          return { x: sum.x + (at.x - gx), z: sum.z + (at.z - gz) };
        },
        { x: 0, z: 0 },
      );
      const facing = Math.atan2(front.x, front.z);
      const ring = standoff(war);
      const wall = war.castle ? 1.3 : 4.5;
      const inner = war.castle ? 1.35 : 4.3;
      const perRow = war.castle ? 28 : 64;
      const since = (serverNow() - war.arrivesAt) / 1000;
      const down = war.walls <= 0.001;
      if (down && !fallen.current.has(war.id)) fallen.current.set(war.id, since);
      if (!down) fallen.current.delete(war.id);
      const downFor = down ? since - fallen.current.get(war.id)! : 0;
      const surge = down ? clamp01(downFor / SURGE_SECONDS) : 0;
      const holding = !down && war.army.cannon >= BOMBARD_GUNS;
      const polar = (a: number, r: number): [number, number] => [gx + Math.sin(a) * r, gz + Math.cos(a) * r];
      const total = (role: Role) => army.reduce((sum, u) => sum + (UNIT_STYLE[u.kind].role === role ? u.count : 0), 0);
      const lineRows = Math.ceil(total('line') / perRow);

      const ships = landings(data, goal, facing, ring);
      ships.forEach((ship, s) => {
        const [x, z] = polar(ship.angle, ship.out);
        galley(x, z, ship.angle + Math.PI, tint, war.castle ? 1.2 : 1.7, false);
        const length = ship.out - ship.shore - 0.4;
        if (length <= 0 || plankCount >= PLANKS) return;
        const [px, pz] = polar(ship.angle, ship.shore + length / 2);
        compose(matrix, px, 0.13, pz, ship.angle, 1, 1, length);
        fx.planks.setMatrixAt(plankCount++, matrix);
      });

      // the men step off one behind another and hurry round the walls to their posts
      const queued = ships.map(() => 0);
      let walking = 0;
      /** Draws a man bound for angle `a`, `r` out: still aboard, on the plank or on his way; true once at his post. */
      const landed = (kind: UnitKind, a: number, r: number): boolean => {
        const gap = (l: Landing) => Math.abs(turn(a - l.angle));
        const s = ships.reduce((best, l, i) => (gap(l) < gap(ships[best]!) ? i : best), 0);
        const ship = ships[s];
        const order = ship ? queued[s]!++ : walking++;
        const p = (since - Math.min(order * FILE_STEP, SIEGE_DEPLOY_SECONDS - WALK_SECONDS)) / WALK_SECONDS;
        if (p >= 1) return true;
        if (p <= 0) return false;
        const from = ship ? ship.angle : facing;
        if (ship && p < 0.35) {
          const [x, z] = polar(from, lerp(ship.out - 0.5, ship.shore, p / 0.35));
          figure(x, Math.max(ground(x, z), 0.17) + Math.abs(Math.sin(t * 12 + order)) * 0.05, z, from + Math.PI, STYLES[war.attacker][kind], war.attacker, 1.1);
          return false;
        }
        const q = ship ? (p - 0.35) / 0.65 : p;
        const way = turn(a - from);
        const out = lerp(ship ? ship.shore : ring + 6, r, q) + Math.sin(q * Math.PI) * 0.7;
        const at = from + way * q;
        const [x, z] = polar(at, out);
        const heading = Math.abs(way) < 0.3 ? at + Math.PI : at + Math.sign(way) * (Math.PI / 2);
        place(kind, x, z, heading, war.attacker, Math.abs(Math.sin(t * 12 + order)) * 0.08);
        return false;
      };

      const index: Record<Role, number> = { horse: 0, chariot: 0, line: 0, ranged: 0, gun: 0 };
      for (const { kind, count } of army) {
        const role = UNIT_STYLE[kind].role;
        for (let n = 0; n < count; n++) {
          const i = index[role]++;
          if (role === 'line') {
            const row = Math.floor(i / perRow);
            const post = ring + row * 0.55;
            const a = onArc(dryArc(data, goal, post, facing), ((i % perRow) + (row % 2) * 0.5) / perRow);
            if (!landed(kind, a, post)) continue;
            // held back while the guns work, then through the walls; without guns they storm at once
            const lunge = holding ? 0 : Math.max(0, Math.sin(t * (down ? 8 : 5) + i * 2.3)) * (down ? 0.45 : 0.3);
            const r = lerp(post, inner + row * 0.28 + 0.15, surge) - lunge;
            const [x, z] = polar(a, r);
            place(kind, x, z, a + Math.PI + (down ? Math.sin(t * 7 + i) * 0.5 : 0), war.attacker, holding ? Math.abs(Math.sin(t * 2 + i)) * 0.02 : lunge * 0.25);
          } else if (role === 'ranged') {
            const r = ring + lineRows * 0.55 + 0.5 + Math.floor(i / perRow) * 0.55;
            const a = onArc(dryArc(data, goal, r, facing), (i % perRow) / perRow + 0.016);
            if (!landed(kind, a, r)) continue;
            const [x, z] = polar(a, r);
            place(kind, x, z, a + Math.PI, war.attacker);
            if (kind === 'musketeer' && (t * 0.9 + i * 0.371) % 1 < 0.09)
              flash(x - Math.sin(a) * 0.65, ground(x, z) + 0.45, z - Math.cos(a) * 0.65, 1.3, '#ffd27a');
          } else if (role === 'horse') {
            // the horsemen ride round and round, or to and fro along the dry side: nobody slips out
            const r = ring + 2.7 + (i % 2) * 0.6;
            const arc = dryArc(data, goal, r, facing);
            const [share, way] = pace(arc, i / Math.max(1, total('horse')) + (t * 0.14) / (Math.PI * 2));
            const a = onArc(arc, share);
            if (!landed(kind, a, r)) continue;
            const [x, z] = polar(a, r);
            place(kind, x, z, a + (way * Math.PI) / 2, war.attacker, Math.abs(Math.sin(t * 11 + i)) * 0.08);
          } else if (role === 'chariot') {
            const r = ring + 4.1;
            const arc = dryArc(data, goal, r, facing);
            const [share, way] = pace(arc, i / Math.max(1, total('chariot')) - (t * 0.2) / (Math.PI * 2));
            const a = onArc(arc, share);
            if (!landed(kind, a, r)) continue;
            const [x, z] = polar(a, r);
            place(kind, x, z, a - (way * Math.PI) / 2, war.attacker, Math.abs(Math.sin(t * 13 + i)) * 0.05);
          } else {
            const post = ring + 2.1;
            const a = onArc(dryArc(data, goal, post, facing), (i + 0.5) / Math.max(1, total('gun')));
            if (!landed(kind, a, post)) continue;
            // a volley every couple of seconds, as long as there is a wall to hit
            const firing = !down && since > 2.5;
            const cycle = (t * 0.45 + (i % 3) * 0.06) % 1;
            const recoil = firing && cycle < 0.14 ? (0.14 - cycle) * 2.4 : 0;
            const [x, z] = polar(a, post + recoil);
            place(kind, x, z, a + Math.PI, war.attacker, 0, 1.25);
            if (!firing) continue;
            const muzzle = { x: x - Math.sin(a) * 0.95, y: ground(x, z) + 0.6, z: z - Math.cos(a) * 0.95 };
            const [hx, hz] = polar(a, wall);
            const hit = { x: hx, y: ground(gx, gz) + 0.8, z: hz };
            if (cycle < 0.12) {
              flash(muzzle.x, muzzle.y, muzzle.z, 5.5 - cycle * 30, '#ffb347');
              flash(muzzle.x, muzzle.y + 0.25 + cycle * 3, muzzle.z, 2 + cycle * 16, '#5a5048');
            }
            if (cycle < 0.42) {
              const k = cycle / 0.42;
              const bx = lerp(muzzle.x, hit.x, k);
              const by = lerp(muzzle.y, hit.y, k) + Math.sin(k * Math.PI) * 1.7;
              const bz = lerp(muzzle.z, hit.z, k);
              if (ballCount < 80) {
                compose(matrix, bx, by, bz, 0, 1.6);
                fx.balls.setMatrixAt(ballCount++, matrix);
              }
              flash(bx, by, bz, 0.9, '#ff8a2a');
            } else if (cycle < 0.66) {
              const k = (cycle - 0.42) / 0.24;
              flash(hit.x, hit.y, hit.z, 3 + k * 7, k < 0.4 ? '#ffd27a' : '#ff5a10');
              for (let c = 0; c < 4 && rubbleCount < RUBBLE; c++) {
                const fling = scatter(i * 31 + c) * Math.PI * 2;
                compose(matrix, hit.x + Math.sin(fling) * k * 1.1, hit.y + Math.sin(k * Math.PI) * 0.9 - k * 0.6, hit.z + Math.cos(fling) * k * 1.1, fling + k * 6, 0.09);
                fx.rubble.setMatrixAt(rubbleCount++, matrix);
              }
            }
          }
        }
      }

      // what has been brought down lies where the wall stood, and burns
      const ruin = 1 - war.walls;
      for (let g = 0; g < GAPS; g++) {
        const a = facing + (g / GAPS) * Math.PI * 2 + 0.3;
        for (let j = 0; j < Math.floor(ruin * 14) && rubbleCount < RUBBLE; j++) {
          const n = g * 40 + j;
          const [x, z] = polar(a + (scatter(n) - 0.5) * 0.5, wall + (scatter(n + 7) - 0.35) * 0.9);
          compose(matrix, x, ground(x, z) + 0.06 + scatter(n + 3) * 0.12, z, scatter(n + 5) * 6, 0.07 + scatter(n + 11) * 0.13);
          fx.rubble.setMatrixAt(rubbleCount++, matrix);
        }
        if (ruin < 0.25) continue;
        for (let j = 0; j < 3 && flameCount < FLAMES; j++) {
          const n = g * 9 + j;
          const [x, z] = polar(a + (j - 1) * 0.12, wall - 0.15 + scatter(n) * 0.3);
          const tall = ruin * (0.8 + 0.45 * Math.sin(t * (11 + j * 3) + n)) * (war.castle ? 1 : 1.6);
          compose(matrix, x, ground(x, z) + 0.25, z, n, ruin * 1.1, tall * 1.4, ruin * 1.1);
          fx.flames.setMatrixAt(flameCount, matrix);
          fx.flames.setColorAt(flameCount++, color.set(j === 1 ? '#ffd257' : '#ff6a1a').multiplyScalar(1.5));
        }
      }

      const defenders = Math.min(70, war.defenderStrength ? Math.ceil(Math.sqrt(war.defenderStrength) * 1.8) : 0);
      const circle = war.castle ? 22 : 60;
      for (let i = 0; i < defenders; i++) {
        const a = facing + ((i % circle) + Math.floor(i / circle) * 0.5) * ((Math.PI * 2) / circle);
        const lunge = holding ? 0 : Math.max(0, Math.sin(t * (down ? 8.5 : 5.5) + i * 1.9)) * (down ? 0.35 : 0.25);
        const rear = i >= circle;
        const [x, z] = polar(a, inner - Math.floor(i / circle) * 0.5 + (rear ? 0 : lunge));
        const kind: UnitKind = rear ? 'archer' : i % 3 === 0 ? 'spearman' : 'soldier';
        place(kind, x, z, a + (down ? Math.sin(t * 6 + i) * 0.5 : 0), war.target);
      }

      // the fallen lie where the fighting was
      for (let i = 0; i < Math.min(36, Math.floor(downFor * 2.5)); i++) {
        const a = i * 2.399;
        const [x, z] = polar(a, inner + (scatter(i + 90) - 0.4) * 1.1);
        if (wet(data, x, z)) continue;
        const owner = i % 2 ? war.attacker : war.target;
        const style = STYLES[owner].soldier;
        compose(matrix, x, ground(x, z) + 0.12, z, a * 3, style.scale, style.scale, style.scale, Math.PI / 2);
        models.kits[style.kit]!.push(matrix);
        models.tunic.push(matrix, color.set(KINGDOMS[owner].color).multiplyScalar(0.6));
      }

      // blades meeting between the two lines, everywhere at once when the walls are down
      if (defenders && lineRows && !holding && since > SIEGE_DEPLOY_SECONDS) {
        const sparks = down ? 48 : 16;
        for (let i = 0; i < sparks; i++) {
          const life = (t * 2.1 + i * 0.283) % 1;
          if (life > 0.3) continue;
          const a = facing + ((i * 0.618 + Math.floor(t * 2.1 + i * 0.283) * 0.37) % 1) * Math.PI * 2;
          const [x, z] = polar(a, lerp((ring + inner) / 2, inner + 0.25, surge));
          flash(x, ground(x, z) + 0.45, z, (down ? 1.3 : 0.75) - life, i % 3 ? '#fff1c2' : '#ff9a4a');
        }
      }

      const bows = army.reduce((sum, u) => sum + (u.kind === 'archer' ? u.count : 0), 0);
      const volley = since > SIEGE_DEPLOY_SECONDS - 1 ? Math.min(96, bows * 3 + (defenders ? 30 : 8)) : 0;
      for (let i = 0; i < volley && arrowCount < ARROWS; i++) {
        const outgoing = defenders > 0 && (bows === 0 || i % 3 === 0);
        const life = (t * 0.85 + i * 0.137) % 1;
        const a = facing + ((i * 0.618) % 1) * Math.PI * 2;
        const far = ring + 0.4 + (i % 4) * 0.4;
        const near = war.castle ? 0.6 : 2.4;
        const r = outgoing ? near + (far - near) * life : far + (near - far) * life;
        const base = ground(gx, gz);
        spot.set(gx + Math.sin(a) * r, base + 0.6 + Math.sin(life * Math.PI) * (war.castle ? 1.5 : 3), gz + Math.cos(a) * r);
        euler.set(-Math.cos(life * Math.PI) * 0.8, outgoing ? a : a + Math.PI, 0, 'YXZ');
        fx.arrows.setMatrixAt(arrowCount, matrix.compose(spot, quaternion.setFromEuler(euler), one));
        fx.arrows.setColorAt(arrowCount++, color.set(i % 7 === 0 ? '#ff7a1a' : outgoing ? '#dbe7ff' : '#ffe7b0').multiplyScalar(1.6));
      }
    }

    // each castle's troops drawn up before its gate: drawn last, so that if the screen is ever full it
    // is the idle guards that go without, not the armies at war
    const gathering = (snapshot?.wars ?? []).filter((w) => w.phase === 'muster').map((w) => w.to);
    for (const k of snapshot?.kingdoms ?? []) {
      for (const castle of k.castles) {
        if (gathering.some(([x, z]) => Math.hypot(castle.x - x, castle.z - z) < CAMP_CLEAR)) continue;
        const facing = castleFacing(k.id, castle);
        let i = 0;
        for (const { kind, count } of figures(castle.army)) {
          const role = UNIT_STYLE[kind].role;
          const wide = role === 'horse' || role === 'chariot' || role === 'gun';
          for (let n = 0; n < Math.min(count, wide ? 2 : 4) && i < 8; n++, i++) {
            const a = facing + ((i % 4) - 1.5) * 0.3;
            const r = 1.55 + Math.floor(i / 4) * 0.55;
            place(kind, castle.x + Math.sin(a) * r, castle.z + Math.cos(a) * r, a, k.id);
          }
        }
      }
    }

    for (const model of all) model.end();
    for (const [mesh, count] of [[fx.arrows, arrowCount], [fx.chevrons, chevronCount], [fx.balls, ballCount], [fx.wakes, wakeCount], [fx.planks, plankCount], [fx.rubble, rubbleCount], [fx.flames, flameCount], [fx.flashes, flashCount]] as const) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <>
      {all.map((model) => (
        <primitive key={model.group.uuid} object={model.group} />
      ))}
      {Object.values(fx).map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </>
  );
}

// ---- the road an army takes ----------------------------------------------------------------

function Route({ data, id }: { data: TerrainData; id: number }) {
  const { geometry, material } = useMemo(() => {
    const war = live.snapshot!.wars.find((w) => w.id === id)!;
    const points: number[] = [];
    const index: number[] = [];
    for (const path of warRoutes(war)) {
      const end = path.total - standoff(war);
      for (let start = 0; start < end; start += DASH + DASH_GAP) {
        const first = points.length / 3;
        const stop = Math.min(end, start + DASH);
        // three cross-sections a stroke, so that it follows the ground and the bends
        for (const s of [start, (start + stop) / 2, stop]) {
          const at = along(path, s);
          const y = Math.max(standAt(data, at.x, at.z), 0.12) + 0.3;
          for (const side of [-DASH_HALF, DASH_HALF]) points.push(at.x + Math.cos(at.heading) * side, y, at.z - Math.sin(at.heading) * side);
        }
        for (const a of [first, first + 2]) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setIndex(index);
    const material = new THREE.MeshBasicMaterial({ color: KINGDOMS[war.attacker].color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
    return { geometry, material };
  }, [data, id]);
  useDisposed(geometry, material);
  return <mesh geometry={geometry} material={material} renderOrder={1} />;
}

// ---- one war: its standard, strength tag and siege smoke ----------------------------------

function Campaign({ data, id }: { data: TerrainData; id: number }) {
  const war = () => live.snapshot?.wars.find((w) => w.id === id);
  const attacker = war()!.attacker;
  const conquest = war()!.kind === 'conquest';
  const badge = war()!.kind === 'relief' && war()!.target === attacker ? '🏠' : war()!.support || war()!.kind === 'relief' ? '🤝' : conquest ? '👑' : '';
  const phase = useSnapshot(() => war()?.phase);
  const strength = useSnapshot(() => war()?.attack ?? 0);
  const breached = useSnapshot(() => (war()?.walls ?? 1) <= 0.02);
  // a conquest goes on to the next castle: the road is drawn afresh
  const bound = useSnapshot(() => String(war()?.to));
  const marker = useRef<THREE.Group>(null);

  useFrame(() => {
    const w = war();
    if (!w || !marker.current) return;
    const path = warRoutes(w)[0];
    const at = along(path, w.phase === 'march' ? travel(path, w) + 0.6 : path.total - standoff(w) - 1.4);
    marker.current.position.set(at.x, Math.max(standAt(data, at.x, at.z), 0.12), at.z);
  });

  const smoke = useMemo(() => {
    const w = war()!;
    const [gx, gz] = w.to;
    const y = heightAt(data, gx, gz);
    const spread = w.castle ? 0.9 : 3.2;
    const at = (i: number, r: number, h: number): Source => ({
      position: [gx + Math.sin(i * 2.4) * r, y + h, gz + Math.cos(i * 2.4) * r],
      size: w.castle ? 1 : 1.5,
    });
    return {
      dust: Array.from({ length: 9 }, (_, i) => at(i, standoff(w), 0.2)),
      fire: Array.from({ length: 5 }, (_, i) => at(i + 3, spread * 0.7, 0.8)),
    };
  }, [phase]);

  return (
    <>
      <group ref={marker}>
        <mesh position-y={1.5} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 3, 6]} />
          <meshStandardMaterial color="#d8c38a" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.04, 3, 0]} scale={(conquest ? 2.2 : 1.5) * (phase === 'march' ? MARCH_SIZE : 1)} geometry={flagGeometry} material={flagMaterial(attacker)} />
        <Html position={[0, phase === 'battle' ? 3.9 : 6, 0]} center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
          <div className={conquest ? 'armytag conquest' : 'armytag'} style={{ background: KINGDOMS[attacker].color }}>
            {phase === 'muster' && '⛺ '}
            {badge} ⚔ {number(strength)}
            {phase !== 'battle' && ` → ${KINGDOMS[war()!.target].short}`}
          </div>
        </Html>
      </group>
      {phase !== 'battle' && <Route key={`${bound}${phase}`} data={data} id={id} />}
      {phase === 'battle' && <Puffs sources={smoke.dust} color="#cdb78e" rise={1.4} opacity={0.6} />}
      {phase === 'battle' && breached && <Puffs sources={smoke.fire} color="#2e2925" rise={3.4} opacity={0.75} />}
    </>
  );
}

// ---- popups and aftermath ----------------------------------------------------------------

interface Popup {
  key: string;
  at: [number, number, number];
  kingdom: KingdomId;
  count: number;
  unit?: UnitKind;
  born: number;
}

/** "+10 ⚔" rising where new soldiers report for duty. */
function Recruits({ data }: { data: TerrainData }) {
  const [popups, setPopups] = useState<Popup[]>([]);
  useEffect(() => {
    const stop = onFx((fx) => {
      if (fx.kind !== 'recruit') return;
      const fort = fx.code ? castleAt(live.snapshot, fx.kingdom, fx.code) : undefined;
      const [x, z] = fort ? [fort.x, fort.z] : seatOf(fx.kingdom);
      const place = `${fx.kingdom}:${fx.code ?? 'capital'}`;
      const now = Date.now();
      setPopups((list) => {
        const young = list.find((p) => p.key.startsWith(place) && now - p.born < 1200);
        if (young) return list.map((p) => (p === young ? { ...p, count: p.count + fx.count, unit: p.unit === fx.unit ? p.unit : undefined } : p));
        const popup: Popup = { key: `${place}:${fx.id}`, at: [x, heightAt(data, x, z) + (fort ? 2.2 : 4), z], kingdom: fx.kingdom, count: fx.count, unit: fx.unit, born: now };
        return [...list.slice(-7), popup];
      });
    });
    const sweep = setInterval(() => setPopups((list) => (list.length ? list.filter((p) => Date.now() - p.born < 2200) : list)), 500);
    return () => {
      stop();
      clearInterval(sweep);
    };
  }, [data]);
  return (
    <>
      {popups.map((p) => (
        <Html key={p.key} position={p.at} center zIndexRange={[7, 0]} style={{ pointerEvents: 'none' }}>
          <div className="recruit" style={{ color: KINGDOMS[p.kingdom].accent, borderColor: KINGDOMS[p.kingdom].color }}>
            +{number(p.count)} {p.unit ? UNITS[p.unit].name.toLocaleLowerCase('tr-TR') : 'asker'} ⚔
          </div>
        </Html>
      ))}
    </>
  );
}

interface Ruin {
  id: number;
  at: [number, number, number];
  winner: KingdomId;
  attackerWon: boolean;
  conquest: boolean;
}

function Aftermath({ data }: { data: TerrainData }) {
  const [ruins, setRuins] = useState<Ruin[]>([]);
  useEffect(() => {
    const timers = new Set<number>();
    const stop = onFx((fx) => {
      if (fx.kind !== 'battle') return;
      const [x, z] = fx.at;
      const ruin: Ruin = { id: fx.id, at: [x, heightAt(data, x, z), z], winner: fx.winner, attackerWon: fx.winner === fx.attacker, conquest: fx.war === 'conquest' };
      setRuins((list) => [...list.slice(-3), ruin]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setRuins((list) => list.filter((r) => r.id !== ruin.id));
      }, 12_000);
      timers.add(timer);
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, [data]);
  return (
    <>
      {ruins.map((ruin) => (
        <Wreck key={ruin.id} ruin={ruin} />
      ))}
    </>
  );
}

function Wreck({ ruin }: { ruin: Ruin }) {
  const [x, y, z] = ruin.at;
  const smoke = useMemo<Source[]>(
    () => (ruin.attackerWon ? [0, 1, 2, 3].map((i) => ({ position: [x + Math.sin(i * 1.7) * 1.2, y + 0.4, z + Math.cos(i * 1.7) * 1.2], size: 1.6 })) : []),
    [],
  );
  return (
    <>
      <Puffs sources={smoke} color="#2b2622" rise={3.6} opacity={0.8} />
      {Array.from({ length: ruin.conquest && ruin.attackerWon ? 14 : 5 }, (_, i) => i).map((i) => (
        <Firework key={i} at={[x + Math.sin(i * 2.2) * 4, y + 5 + (i % 3) * 1.5, z + Math.cos(i * 2.2) * 3]} color={KINGDOMS[ruin.winner].color} delay={i * 0.35} radius={3} />
      ))}
    </>
  );
}

export function War({ data }: { data: TerrainData }) {
  const ids = useSnapshot((s) => (s?.wars ?? []).map((w) => w.id).join(','));
  terrain = data;
  return (
    <>
      <Armies data={data} />
      {ids
        .split(',')
        .filter(Boolean)
        .map((id) => (
          <Campaign key={id} data={data} id={Number(id)} />
        ))}
      <Recruits data={data} />
      <Aftermath data={data} />
    </>
  );
}
