/** Capitals (one layer per civilisation level) and the buildings players construct around them. */
import { Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { KINGDOMS, KINGDOM_IDS, PALACE_LEVEL, kingdomTitle, rulerTitle, stageName, type KingdomId, capitalPoint } from '@empire/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Avatar } from '../hud/Avatar';
import { live, serverNow, useSnapshot } from '../store';
import { capitalPosition, heightAt, type TerrainData } from '../world';
import { flagGeometry, flagMaterial } from './flags';
import { DRACO } from './Landscape';
import { InstancedModel, adopt, compose, partsOf } from './materials';
import { Puffs, type Source } from './particles';
import { mastGeometry, mastMaterial } from './towers';

interface Marker {
  kind: 'flag' | 'smoke';
  position: THREE.Vector3;
  size: number;
}

interface LayerData {
  level: number;
  object: THREE.Object3D;
  markers: Marker[];
}

/** A named part of the capital with the places its flags and chimney smoke belong. */
function readPart(object: THREE.Object3D, level: number): LayerData {
  const markers: Marker[] = [];
  object.traverse((node) => {
    const kind = node.name.startsWith('flag') ? 'flag' : node.name.startsWith('smoke') ? 'smoke' : null;
    if (kind) markers.push({ kind, position: node.position.clone(), size: node.scale.x });
  });
  return { level, object, markers };
}

/**
 * Each model is read once: a part that has been on the map is no longer in the file's scene,
 * so a town that comes back (or a second palace) takes it from here.
 */
const capitals = new WeakMap<THREE.Object3D, ReturnType<typeof readParts>>();
function readCapital(scene: THREE.Object3D) {
  let parts = capitals.get(scene);
  if (!parts) capitals.set(scene, (parts = readParts(scene)));
  return parts;
}

/** The quarters that appear level by level, and the seat at their heart: a tent at first, a palace from level 6. */
function readParts(scene: THREE.Object3D) {
  adopt(scene);
  const layers = scene.children
    .filter((child) => /^L\d/.test(child.name))
    .map((object) => readPart(object, Number(object.name[1])))
    .sort((a, b) => a.level - b.level);
  const seat = (name: string, level: number) => {
    const object = scene.getObjectByName(name);
    return object ? [readPart(object, level)] : [];
  };
  const seats = Array.from({ length: PALACE_LEVEL - 1 }, (_, i) => seat(`seat${i + 1}`, i + 1));
  return { layers, seats, palace: seat('palace', PALACE_LEVEL) };
}

const easeOutBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const RISE_SECONDS = 3.2;

function Layer({ layer, kingdom, rise }: { layer: LayerData; kingdom: KingdomId; rise: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const age = useRef(rise ? 0 : RISE_SECONDS);
  useFrame((_, delta) => {
    if (!ref.current || age.current >= RISE_SECONDS) {
      if (ref.current && ref.current.scale.y !== 1) ref.current.scale.y = 1;
      return;
    }
    age.current += delta;
    ref.current.scale.y = Math.max(0.02, easeOutBack(Math.min(1, age.current / RISE_SECONDS)));
  });
  return (
    <group ref={ref} scale-y={rise ? 0.02 : 1}>
      <primitive object={layer.object} />
      {layer.markers
        .filter((m) => m.kind === 'flag')
        .map((m, i) => (
          <mesh key={i} position={m.position} scale={m.size * 0.72} geometry={flagGeometry} material={flagMaterial(kingdom)} castShadow />
        ))}
    </group>
  );
}

/** Where a capital's name plate stands; those of close neighbours are pushed apart. */
const PLATES: Partial<Record<KingdomId, [number, number]>> = { ingiliz: [-1, -7], lehistan: [5, -6], rus: [0, -7] };

function Label({ id }: { id: KingdomId }) {
  const [dx, dz] = PLATES[id] ?? [0, 7];
  const info = KINGDOMS[id];
  const state = useSnapshot((s) => s?.kingdoms.find((k) => k.id === id));
  const level = state?.level ?? 1;
  return (
    <Html position={[dx, 0.6, dz]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="maplabel" style={{ borderColor: info.color }}>
        <b style={{ color: info.accent }}>{kingdomTitle(id, level)}</b>
        <span>
          <span className="where">
            Payitaht {state?.city ?? info.capital} · {stageName(id, level)} ·{' '}
          </span>
          <em>{(state?.power ?? 0).toLocaleString('tr-TR')}</em>
        </span>
        {state?.overlord && (
          <span className="chain">
            ⛓ {KINGDOMS[state.overlord].short} {state.annexed ? 'toprağında beylik' : 'haraçgüzarı'}
            {state.freeAt !== undefined && ` · özgürlük ${state.freeAt.toLocaleString('tr-TR')} puanda`}
          </span>
        )}
        {state?.king && (
          <div className="lord">
            <Avatar user={state.king} size={34} color="#ffd76a" />
            <strong>
              {rulerTitle(id, level)} {state.king.nickname}
            </strong>
          </div>
        )}
        {state && state.viziers.length > 0 && (
          <div className="court">
            {state.viziers.map((v) => (
              <span key={v.id}>
                <Avatar user={v} size={20} color={info.color} />
                {v.nickname}
              </span>
            ))}
          </div>
        )}
      </div>
    </Html>
  );
}

function Capital({ id }: { id: KingdomId }) {
  const { scene } = useGLTF(`/kingdoms/${id}.glb`, DRACO);
  const parts = useMemo(() => readCapital(scene), [scene]);
  const level = useSnapshot((s) => s?.kingdoms.find((k) => k.id === id)?.level ?? 0);
  // Layers present when the screen loads just appear; later ones rise out of the ground.
  const initial = useRef(0);
  // a sacked city shrinks, and its rebuilding rises out of the ground again
  if (level && (!initial.current || level < initial.current)) initial.current = level;
  // a palace that had to move stands as a smaller town: its walls need the old capital's level ground
  const moved = useSnapshot((s) => s?.kingdoms.find((k) => k.id === id)?.seat?.join(','));
  const top = moved ? Math.min(MOVED_LAYERS, level) : level;
  const [x, y, z] = capitalPosition(id);
  // a state that pays tribute flies its collector's flag beside its own, on the gate towers
  const overlord = useSnapshot((s) => {
    const k = s?.kingdoms.find((other) => other.id === id);
    return k?.overlord && !k.annexed ? k.overlord : undefined;
  });
  // every level has a seat of its own at the heart of the town; only an empire's is a palace
  const shown = useMemo(
    () => [...parts.layers.filter((l) => l.level <= Math.max(1, top)), ...(level >= PALACE_LEVEL ? parts.palace : parts.seats[Math.max(1, level) - 1])],
    [parts, level, top],
  );
  const smoke = useMemo<Source[]>(
    () =>
      shown
        .flatMap((l) => l.markers)
        .filter((m) => m.kind === 'smoke')
        .map((m) => ({ position: m.position.clone().multiplyScalar(CAPITAL_SCALE).toArray() as [number, number, number], size: m.size * 0.7 })),
    [shown],
  );
  return (
    <group key={moved ?? 'home'} position={[x, y + 0.02, z]}>
      <group scale={CAPITAL_SCALE}>
        {shown.map((layer) => (
          <Layer key={layer.object.name} layer={layer} kingdom={id} rise={Boolean(moved) || (initial.current > 0 && layer.level > initial.current)} />
        ))}
      </group>
      <Puffs sources={smoke} color="#d9d4cc" rise={1.4} />
      {overlord && <Tributary own={id} to={overlord} {...(top >= WALL_LEVEL ? GATE_TOWERS : ROADSIDE)} />}
      <Label id={id} />
    </group>
  );
}

/** Two masts before a gate: the palace's own flag on the left, its collector's on the right. */
function Tributary({ own, to, aside, ahead, height, size = 0.95 }: { own: KingdomId; to: KingdomId; aside: number; ahead: number; height: number; size?: number }) {
  return (
    <>
      {[own, to].map((flag, side) => (
        <group key={flag} position={[side ? aside : -aside, 0, ahead]}>
          <mesh geometry={mastGeometry} material={mastMaterial} scale={[1.6, height, 1.6]} />
          <mesh position={[0, height, 0]} scale={size} geometry={flagGeometry} material={flagMaterial(flag)} castShadow />
        </group>
      ))}
    </>
  );
}

/** A state's town, unless its palace has fallen. */
function Town({ id }: { id: KingdomId }) {
  const gone = useSnapshot((s) => s?.kingdoms.find((k) => k.id === id)?.landless);
  return gone ? null : <Capital id={id} />;
}

/** A second palace, taken in conquest: the winner's own, a size smaller, where the fallen one stood. */
function SecondPalace({ id, x, y, z, to }: { id: KingdomId; x: number; y: number; z: number; to?: KingdomId }) {
  const { scene } = useGLTF(`/kingdoms/${id}.glb`, DRACO);
  // the capital already holds the model: this is a copy of its palace
  const palace = useMemo(() => {
    const part = readCapital(scene).palace[0];
    return part && readPart(part.object.clone(true), PALACE_LEVEL);
  }, [scene]);
  if (!palace) return null;
  return (
    <group position={[x, y + 0.02, z]}>
      <group scale={SECOND_PALACE_SCALE}>
        <Layer layer={palace} kingdom={id} rise />
      </group>
      {to && <Tributary own={id} to={to} {...BY_PALACE} />}
    </group>
  );
}

function SecondPalaces({ data }: { data: TerrainData }) {
  const list = useSnapshot((s) => (s?.kingdoms ?? []).flatMap((k) => k.castles.filter((c) => c.palace).map((c) => `${k.id}:${c.x}:${c.z}:${c.tributeTo ?? ''}`)).join(' '));
  return (
    <>
      {(list ? list.split(' ') : []).map((entry) => {
        const [id, x, z, to] = entry.split(':') as [KingdomId, string, string, KingdomId | ''];
        return <SecondPalace key={`${id}:${x}:${z}`} id={id} x={Number(x)} y={Math.max(heightAt(data, Number(x), Number(z)), 0.05)} z={Number(z)} to={to || undefined} />;
      })}
    </>
  );
}

const FLAMES = 26;
const STUMPS = 34;
const scatter = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The burning palace: scorched ground, charred stumps, tongues of fire and a tall black smoke. */
function Ruin({ id, data }: { id: KingdomId; data: TerrainData }) {
  const at = useSnapshot((s) => {
    const ruin = s?.kingdoms.find((k) => k.id === id)?.ruin;
    return ruin ? `${ruin.x},${ruin.z}` : '';
  });
  // whole hours until the land is lost: a number that changes, so that the label is drawn again
  const hours = useSnapshot((s) => Math.max(1, Math.ceil(((s?.kingdoms.find((k) => k.id === id)?.ruin?.until ?? 0) - serverNow()) / 3_600_000)));
  const flames = useRef<THREE.InstancedMesh>(null);
  const spot = useMemo(() => {
    if (!at) return;
    const [x, z] = at.split(',').map(Number) as [number, number];
    const ground = (dx: number, dz: number) => Math.max(heightAt(data, x + dx, z + dz), 0.05);
    const around = (i: number, r: number): [number, number, number] => {
      const a = i * 2.399;
      const far = r * Math.sqrt(scatter(i + 3));
      const dx = Math.sin(a) * far;
      const dz = Math.cos(a) * far;
      return [x + dx, ground(dx, dz), z + dz];
    };
    return {
      y: ground(0, 0),
      centre: [x, z] as const,
      stumps: Array.from({ length: STUMPS }, (_, i) => around(i + 40, 4.2)),
      fires: Array.from({ length: FLAMES }, (_, i) => around(i, 3.6)),
      smoke: Array.from({ length: 12 }, (_, i): Source => {
        const [sx, sy, sz] = around(i * 3, 3);
        return { position: [sx, sy + 0.8, sz], size: 2.6 };
      }),
    };
  }, [at, data]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const mesh = flames.current;
    if (!mesh || !spot) return;
    const t = clock.elapsedTime;
    spot.fires.forEach(([x, y, z], i) => {
      const tall = 1 + 0.6 * Math.sin(t * (9 + (i % 5) * 2) + i);
      const wide = 1.1 + scatter(i) * 1.1;
      mesh.setMatrixAt(i, compose(matrix, x, y, z, i, wide, wide * (0.8 + tall), wide));
      mesh.setColorAt(i, color.set(i % 3 === 0 ? '#ffd257' : '#ff5a12').multiplyScalar(1.6));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  if (!spot) return null;
  const [x, z] = spot.centre;
  return (
    <group>
      {/* drawn first: the smoke above it must not be painted over */}
      <mesh position={[x, spot.y + 0.06, z]} rotation-x={-Math.PI / 2} renderOrder={-1}>
        <circleGeometry args={[4.6, 32]} />
        <meshBasicMaterial color="#14100d" transparent opacity={0.78} depthWrite={false} />
      </mesh>
      {spot.stumps.map(([sx, sy, sz], i) => (
        <mesh key={i} position={[sx, sy + 0.12, sz]} rotation={[scatter(i) * 1.2 - 0.6, i, scatter(i + 9) * 1.2 - 0.6]} castShadow>
          <boxGeometry args={[0.18 + scatter(i + 1) * 0.3, 0.2 + scatter(i + 2) * 0.7, 0.18 + scatter(i + 4) * 0.3]} />
          <meshStandardMaterial color="#2a241f" roughness={1} />
        </mesh>
      ))}
      <instancedMesh ref={flames} args={[undefined, undefined, FLAMES]} frustumCulled={false}>
        <coneGeometry args={[0.34, 1.15, 6]} />
        <meshBasicMaterial transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      <Puffs sources={spot.smoke} color="#1d1916" rise={6.5} opacity={0.85} />
      <Html position={[x, spot.y + 4.2, z]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className="maplabel" style={{ borderColor: '#ff6a1a' }}>
          <b style={{ color: '#ffb347' }}>🔥 {KINGDOMS[id].short} sarayı yanıyor</b>
          <span>Yeni bey çıkmazsa {hours} saat sonra toprak gider</span>
        </div>
      </Html>
    </group>
  );
}

const CAPITAL_SCALE = 0.5;
const SECOND_PALACE_SCALE = 0.38;
const MOVED_LAYERS = 3;
/** the level at which a capital has its walls */
const WALL_LEVEL = 4;
/** where the two tribute masts stand: on the gate towers (kingdoms.py), beside the road, or by a second palace */
const GATE_TOWERS = { aside: 2.47, ahead: 3.4, height: 2.9 };
const ROADSIDE = { aside: 1.5, ahead: 2.3, height: 2.1 };
const BY_PALACE = { aside: 1.3, ahead: 1.2, height: 1.9, size: 0.7 };
const BUILDING_SCALE = 0.6;
const BUILDING_NODES = [...KINGDOM_IDS.map((k) => `house_${k}`), 'farm', 'lumber', 'quarry', 'mine', 'market', 'tower', 'academy', 'scaffold'];

function Constructions({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/buildings/buildings.glb', DRACO);
  const models = useMemo(() => {
    const map = new Map<string, InstancedModel>();
    for (const name of BUILDING_NODES) {
      const node = scene.getObjectByName(name);
      if (node) map.set(name, new InstancedModel(partsOf(node), 340));
    }
    return map;
  }, [scene]);
  const shown = useRef(new Map<number, number>());
  const [dust, setDust] = useState<Source[]>([]);
  const dustKey = useRef('');
  const matrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame((_, delta) => {
    const snapshot = live.snapshot;
    for (const model of models.values()) model.begin();
    const sites: Source[] = [];
    let key = '';
    for (const kingdom of snapshot?.kingdoms ?? []) {
      if (kingdom.landless) continue;
      const slots = data.slots[kingdom.id];
      // the town's building plots go with the palace
      const home = capitalPoint(kingdom.id);
      const [dx, dz] = kingdom.seat ? [kingdom.seat[0] - home[0], kingdom.seat[1] - home[1]] : [0, 0];
      for (const building of kingdom.buildings) {
        const slot = slots[building.slot];
        if (!slot) continue;
        const previous = shown.current.get(building.id) ?? building.progress;
        const progress = previous + (building.progress - previous) * Math.min(1, delta * 3);
        shown.current.set(building.id, progress);
        const [sx, sy, sz, ry] = slot;
        const x = sx + dx;
        const z = sz + dz;
        const y = kingdom.seat ? heightAt(data, x, z) : sy;
        if (y <= 0.02) continue;
        const done = progress > 0.995;
        const name = building.type === 'house' ? `house_${kingdom.id}` : building.type;
        const height = BUILDING_SCALE * (done ? 1 : 0.06 + progress * 0.94);
        models.get(name)?.push(compose(matrix, x, y, z, ry, BUILDING_SCALE, height, BUILDING_SCALE));
        if (!done) {
          models.get('scaffold')?.push(compose(matrix, x, y, z, ry, BUILDING_SCALE * 1.04));
          sites.push({ position: [x, y + 0.15, z + 0.35], size: 0.65 });
          key += `${building.id},`;
        }
      }
    }
    for (const model of models.values()) model.end();
    if (key !== dustKey.current) {
      dustKey.current = key;
      setDust(sites);
    }
  });

  useEffect(() => () => models.forEach((m) => m.group.clear()), [models]);

  return (
    <>
      {[...models.entries()].map(([name, model]) => (
        <primitive key={name} object={model.group} />
      ))}
      <Puffs sources={dust} color="#c2a57c" rise={1.2} opacity={0.65} />
    </>
  );
}

export function Kingdoms({ data }: { data: TerrainData }) {
  return (
    <>
      {KINGDOM_IDS.map((id) => (
        <Town key={id} id={id} />
      ))}
      {KINGDOM_IDS.map((id) => (
        <Ruin key={id} id={id} data={data} />
      ))}
      <SecondPalaces data={data} />
      <Constructions data={data} />
    </>
  );
}
