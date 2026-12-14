/** Garrison camps (a watchtower among tents) and, once ten garrisons stand, castles with market and caravanserai. */
import { Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { KINGDOMS, KINGDOM_IDS, armyCount, isCastle, type Castle, type KingdomId, type Snapshot } from '@empire/shared';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Avatar } from '../hud/Avatar';
import { live } from '../store';
import { heightAt, seatOf, type TerrainData } from '../world';
import { dryAt } from '../quay';
import { flagGeometry, flagMaterial } from './flags';
import { DRACO } from './Landscape';
import { InstancedModel, compose, partsOf, type Part } from './materials';
import { SIZE, TOWER, around, type Piece } from './posts';
import { mastGeometry, mastMaterial, towerTops } from './towers';

const CAPACITY = 240;
const RISE_SECONDS = 1.8;
/** labels would bury the map from high up: only castles this near the camera carry one */
const LABEL_DISTANCE = 105;
const LABELS = 12;
/** the poles a tributary castle raises on its towers, and the size of the flags on them */
const PENNON_POLE = 0.55;
const PENNON_SIZE = 0.6;
/** principalities named at once; with more of them they take turns */
const LORDS = 6;
const TURN_SECONDS = 8;
/** room a name plate takes, in halves of the screen */
const PLATE_WIDTH = 0.34;
const PLATE_HEIGHT = 0.05;

export function castleAt(snapshot: Snapshot | null, kingdom: KingdomId, code: string): Castle | undefined {
  return snapshot?.kingdoms.find((k) => k.id === kingdom)?.castles.find((c) => c.code === code);
}

/** The way a castle's gate faces: towards its capital. */
export function castleFacing(kingdom: KingdomId, castle: { x: number; z: number }): number {
  const [x, z] = seatOf(kingdom);
  return Math.atan2(x - castle.x, z - castle.z);
}

/** A model's meshes ready for instancing, moved to the origin wherever it stood in the file. */
export function bake(node: THREE.Object3D): Part[] {
  node.updateWorldMatrix(true, true);
  const at = node.getWorldPosition(new THREE.Vector3());
  const home = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z);
  const meshes: THREE.Mesh[] = [];
  node.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) meshes.push(child as THREE.Mesh);
  });
  // partsOf walks the model in the same order
  return partsOf(node).map((part, i) => ({
    geometry: part.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, meshes[i].matrixWorld)),
    material: part.material,
  }));
}

interface Tag {
  key: string;
  kingdom: KingdomId;
  code: string;
  soldiers: number;
  garrisons: number;
  besieged: boolean;
  bey?: Castle['bey'];
  palace?: boolean;
  tributeTo?: KingdomId;
  folk?: number;
  at: [number, number, number];
}

const fortWord = (tag: { palace?: boolean; garrisons: number }) => (tag.palace ? 'Sarayı' : isCastle(tag.garrisons) ? 'Kalesi' : 'Garnizonu');

export function Castles({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/buildings/buildings.glb', DRACO);
  const models = useMemo(() => {
    const make = (name: string, capacity = CAPACITY) => new InstancedModel(bake(scene.getObjectByName(name)!), capacity);
    const flags = {} as Record<KingdomId, THREE.InstancedMesh>;
    for (const id of KINGDOM_IDS) {
      const mesh = new THREE.InstancedMesh(flagGeometry, flagMaterial(id), CAPACITY);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.count = 0;
      flags[id] = mesh;
    }
    // every state builds in its own style; the flag hangs where that castle's marker says
    const castles = {} as Record<KingdomId, InstancedModel>;
    const poles = {} as Record<KingdomId, THREE.Vector3>;
    const towers = {} as Record<KingdomId, [THREE.Vector3, THREE.Vector3]>;
    for (const id of KINGDOM_IDS) {
      const node = scene.getObjectByName(`castle_${id}`)!;
      castles[id] = make(`castle_${id}`);
      towers[id] = towerTops(bake(node).map((part) => part.geometry));
      poles[id] = node.children.find((child) => child.name.startsWith('flag'))!.position.clone();
    }
    const pennonPoles = new THREE.InstancedMesh(mastGeometry, mastMaterial, CAPACITY * 2);
    pennonPoles.frustumCulled = false;
    pennonPoles.count = 0;
    return {
      castles,
      poles,
      towers,
      pennonPoles,
      bazaar: make('bazaar'),
      caravanserai: make('caravanserai'),
      tent: make('tent', CAPACITY * 10),
      tower: make('tower'),
      flags,
    };
  }, [scene]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  /** tents are dyed lightly in their state's colour */
  const cloth = useMemo(
    () => Object.fromEntries(KINGDOM_IDS.map((id) => [id, new THREE.Color(KINGDOMS[id].color).lerp(new THREE.Color('#ffffff'), 0.45)])) as Record<KingdomId, THREE.Color>,
    [],
  );
  /** when each castle was first seen: new ones rise out of the ground */
  const born = useRef<Map<string, number> | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const next = useRef(0);
  /** where each post's things stand: looked for once, not every frame */
  const laid = useRef(new Map<string, Piece[]>());

  useFrame(({ camera }, delta) => {
    const snapshot = live.snapshot;
    if (!snapshot) return;
    const now = performance.now() / 1000;
    const first = born.current === null;
    born.current ??= new Map();
    const all = [...Object.values(models.castles), models.bazaar, models.caravanserai, models.tent, models.tower];
    for (const model of all) model.begin();
    const counts: Partial<Record<KingdomId, number>> = {};
    let masts = 0;

    for (const kingdom of snapshot.kingdoms) {
      for (const castle of kingdom.castles) {
        // the palace has moved in here: it is drawn in the castle's place
        if (kingdom.seat && Math.hypot(castle.x - kingdom.seat[0], castle.z - kingdom.seat[1]) < 1) continue;
        // a second palace is drawn with the palaces
        if (castle.palace) continue;
        const done = isCastle(castle.garrisons);
        // a camp that becomes a castle rises again, in stone
        const place = `${castle.x},${castle.z},${done}`;
        let since = born.current.get(place);
        if (since === undefined) {
          since = first ? now - RISE_SECONDS : now;
          born.current.set(place, since);
        }
        const rise = 1 - Math.pow(1 - Math.min(1, (now - since) / RISE_SECONDS), 3);
        const facing = castleFacing(kingdom.id, castle);
        const y = heightAt(data, castle.x, castle.z);
        if (done) models.castles[kingdom.id].push(compose(matrix, castle.x, y, castle.z, facing, SIZE, Math.max(0.02, SIZE * rise), SIZE));
        else models.tower.push(compose(matrix, castle.x, y, castle.z, facing, TOWER, Math.max(0.02, TOWER * rise), TOWER));
        const post = `${place},${castle.garrisons},${facing}`;
        let pieces = laid.current.get(post);
        if (!pieces) {
          pieces = around(castle.x, castle.z, done, castle.garrisons, facing, (px, pz, r) => dryAt(data, px, pz, r));
          laid.current.set(post, pieces);
        }
        for (const piece of pieces) {
          const py = heightAt(data, piece.x, piece.z);
          models[piece.kind].push(compose(matrix, piece.x, py, piece.z, facing, SIZE, Math.max(0.02, SIZE * rise), SIZE), piece.kind === 'tent' ? cloth[kingdom.id] : undefined);
        }
        // a point of the model, carried to where this castle stands and the way it faces
        const placed = (point: THREE.Vector3): [number, number] => [
          castle.x + (point.x * Math.cos(facing) + point.z * Math.sin(facing)) * SIZE,
          castle.z + (point.z * Math.cos(facing) - point.x * Math.sin(facing)) * SIZE,
        ];
        const hoist = (id: KingdomId, [fx, fz]: [number, number], height: number, size: number) => {
          const slot = counts[id] ?? 0;
          if (slot >= CAPACITY) return;
          models.flags[id].setMatrixAt(slot, compose(matrix, fx, y + height * rise, fz, 0, size));
          counts[id] = slot + 1;
        };
        if (done && castle.tributeTo) {
          // a castle under tribute flies two flags on its towers for as long as it pays: its own and its collector's
          [kingdom.id, castle.tributeTo].forEach((flag, side) => {
            const top = models.towers[kingdom.id][side]!;
            const at = placed(top);
            const foot = top.y * SIZE - 0.04;
            models.pennonPoles.setMatrixAt(masts++, compose(matrix, at[0], y + foot * rise, at[1], 0, 1, PENNON_POLE * rise, 1));
            hoist(flag, at, foot + PENNON_POLE, PENNON_SIZE);
          });
        } else {
          // a camp flies over its tower; a castle from the pole of its own design, which turns with it
          const pole = models.poles[kingdom.id];
          const at: [number, number] = done ? placed(pole) : [castle.x, castle.z];
          const top = done ? pole.y : 2.0;
          hoist(kingdom.id, at, top * SIZE, done ? 0.62 : 0.5);
          if (castle.tributeTo) hoist(castle.tributeTo, at, (top + 0.7) * SIZE, 0.42);
        }
      }
    }
    for (const model of all) model.end();
    models.pennonPoles.count = masts;
    models.pennonPoles.instanceMatrix.needsUpdate = true;
    for (const id of KINGDOM_IDS) {
      models.flags[id].count = counts[id] ?? 0;
      models.flags[id].instanceMatrix.needsUpdate = true;
    }

    // name plates: the castles under attack, viewers' principalities, and the ones the camera is close to
    next.current -= delta;
    if (next.current > 0) return;
    next.current = 0.5;
    const seen: (Tag & { distance: number; screen: THREE.Vector3 })[] = [];
    const lords = snapshot.kingdoms.flatMap((k) => k.castles.filter((c) => c.bey).map((c) => `${k.id}:${c.code}`));
    const turn = Math.floor(now / TURN_SECONDS) * LORDS;
    const named = new Set(Array.from({ length: Math.min(LORDS, lords.length) }, (_, i) => lords[(turn + i) % lords.length]));
    for (const kingdom of snapshot.kingdoms) {
      for (const castle of kingdom.castles) {
        const y = heightAt(data, castle.x, castle.z);
        const distance = camera.position.distanceTo(new THREE.Vector3(castle.x, y, castle.z));
        const besieged = snapshot.wars.some((w) => w.target === kingdom.id && w.castle === castle.code);
        const lord = named.has(`${kingdom.id}:${castle.code}`);
        if (!besieged && !lord && distance > LABEL_DISTANCE) continue;
        seen.push({
          key: `${kingdom.id}:${castle.code}`,
          kingdom: kingdom.id,
          code: castle.code,
          soldiers: armyCount(castle.army),
          garrisons: castle.garrisons,
          besieged,
          bey: castle.bey,
          palace: castle.palace,
          tributeTo: castle.tributeTo,
          folk: castle.folk,
          at: [castle.x, y, castle.z],
          distance: besieged ? 0 : lord ? 1 : distance,
          screen: new THREE.Vector3(castle.x, y + 0.2, castle.z + 1.9).project(camera),
        });
      }
    }
    // plates that would lie on one another wait for their turn: a siege's plate comes first
    const nearest: typeof seen = [];
    for (const tag of seen.sort((a, b) => a.distance - b.distance)) {
      if (nearest.length >= LABELS + LORDS) break;
      if (!nearest.some((other) => Math.abs(other.screen.x - tag.screen.x) < PLATE_WIDTH && Math.abs(other.screen.y - tag.screen.y) < PLATE_HEIGHT))
        nearest.push(tag);
    }
    setTags((old) => {
      const text = (list: Tag[]) => list.map((t) => `${t.key}:${t.garrisons}:${t.soldiers}:${t.besieged}:${t.bey?.nickname}:${t.palace}:${t.tributeTo}:${t.folk}:${t.at[0]}`).sort().join();
      return text(old) === text(nearest) ? old : nearest;
    });
  });

  return (
    <>
      {[...Object.values(models.castles), models.bazaar, models.caravanserai, models.tent, models.tower].map((model) => (
        <primitive key={model.group.uuid} object={model.group} />
      ))}
      <primitive object={models.pennonPoles} />
      {KINGDOM_IDS.map((id) => (
        <primitive key={id} object={models.flags[id]} />
      ))}
      {tags.map((tag) => (
        <Html key={tag.key} position={[tag.at[0], tag.at[1] + 0.2, tag.at[2] + 1.9]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
          <div className={tag.bey ? 'fortlabel lord' : 'fortlabel'} style={{ borderColor: KINGDOMS[tag.kingdom].color }}>
            {tag.bey && <Avatar user={tag.bey} size={30} color={KINGDOMS[tag.kingdom].color} />}
            <span>
              {/* named after whoever raised the most garrisons; the town says where it stands */}
              {tag.bey && <strong>{`${tag.bey.nickname} ${fortWord(tag)}`}</strong>}
              {tag.besieged && '⚔ '}
              <b>{tag.bey ? tag.code : `${tag.code} ${fortWord(tag)}`}</b> {!isCastle(tag.garrisons) && `${tag.garrisons}/10 · `}
              {tag.soldiers.toLocaleString('tr-TR')}
              {tag.tributeTo && <i> · 💰 {KINGDOMS[tag.tributeTo].short} · 👥 {tag.folk}</i>}
            </span>
          </div>
        </Html>
      ))}
    </>
  );
}
