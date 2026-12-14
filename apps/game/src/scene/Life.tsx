/** Everything that moves on its own: townsfolk, guards, caravans and ships. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { KINGDOM_IDS, WORLD, armyCount, type KingdomId } from '@empire/shared';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { live, onFx } from '../store';
import { capitalPosition, heightAt, type TerrainData } from '../world';
import { DRACO } from './Landscape';
import { InstancedModel, compose, partsOf, clockUniform } from './materials';
import { along, makePath, type Path } from './paths';
import { ashore } from './routes';

/** Capitals are drawn at this scale, so everything circling them follows it. */
const CITY = 0.5;

const ROBES: Record<KingdomId, string[]> = {
  turk: ['#c8323c', '#f4ead2', '#1f7fa0', '#7a2630'],
  kurdistan: ['#2f9e5b', '#c23b35', '#d9b36a', '#4a3b6b'],
  irak: ['#d98a2b', '#2457a8', '#efe3c8', '#8a5a2a'],
  iran: ['#1aa6b7', '#9a2f4a', '#f0e6cf', '#27466e'],
  rus: ['#2f9fd6', '#a8352f', '#efe9da', '#2e5b47'],
  lehistan: ['#e2557f', '#8c2f2a', '#f2ead8', '#3a6b7a'],
  alman: ['#6d7480', '#7a3b2e', '#e6dfcd', '#35465e'],
  fransa: ['#3b4fd1', '#b3343c', '#f4efe0', '#c9a24a'],
  ingiliz: ['#14a39a', '#a62f3a', '#eae2cc', '#3f5a3a'],
  arap: ['#c9b13a', '#1f6b4a', '#f4ead2', '#6a2f2a'],
};

/** Deterministic pseudo-random number in [0, 1). */
const rand = (n: number) => {
  const s = Math.sin(n * 91.17 + 13.7) * 43758.5453;
  return s - Math.floor(s);
};

function useModels(names: [string, number][]) {
  const { scene } = useGLTF('/characters/characters.glb', DRACO);
  return useMemo(() => {
    const out: Record<string, InstancedModel> = {};
    for (const [name, capacity] of names) out[name] = new InstancedModel(partsOf(scene.getObjectByName(name)!), capacity);
    return out;
  }, [scene]);
}

function Townsfolk({ data }: { data: TerrainData }) {
  const models = useModels([
    // at most 48 in each of the ten capitals
    ['citizen_body', 480],
    ['citizen_head', 480],
    // the watch wears its own state's kit
    ['tunic', 420],
    ...KINGDOM_IDS.map((id): [string, number] => [`foot_${id}`, 40]),
  ]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const t = clockUniform.value;
    Object.values(models).forEach((m) => m.begin());
    for (const [ki, id] of KINGDOM_IDS.entries()) {
      const state = live.snapshot?.kingdoms.find((k) => k.id === id);
      if (state?.landless) continue; // nobody walks a burnt town
      const [cx, cy, cz] = capitalPosition(id);
      const level = state?.level ?? 1;
      const crowd = Math.min(48, Math.round(12 + (state?.population ?? 60) / 11));

      for (let i = 0; i < crowd; i++) {
        const seed = ki * 100 + i;
        const speed = 0.35 + rand(seed) * 0.35;
        const dir = i % 2 ? 1 : -1;
        let x: number;
        let z: number;
        let heading: number;
        const lane = i % 4;
        if (lane === 3) {
          // main street, from the plaza out through the gate
          const span = 8;
          const s = (t * speed + rand(seed + 1) * span * 2) % (span * 2);
          const out = s < span;
          z = cz + (3.7 + (out ? s : span * 2 - s)) * CITY;
          x = cx + (rand(seed + 2) - 0.5) * 0.6 * CITY;
          heading = out ? 0 : Math.PI;
        } else {
          const radius = (lane === 0 ? 4.45 + rand(seed + 3) * 0.45 : 9.35 + rand(seed + 3) * 0.4) * CITY;
          const a = rand(seed + 4) * Math.PI * 2 + (t * speed * 0.6 * dir) / radius;
          x = cx + Math.sin(a) * radius;
          z = cz + Math.cos(a) * radius;
          heading = a + (dir * Math.PI) / 2;
        }
        const bob = Math.abs(Math.sin(t * speed * 16 + i)) * 0.05;
        // a town by the sea: whoever would step into it walks along its edge
        [x, z] = ashore(data, x, z);
        compose(matrix, x, cy + 0.04 + bob * 0.6, z, heading, 0.7);
        models.citizen_body.push(matrix, color.set(ROBES[id][i % ROBES[id].length]));
        models.citizen_head.push(matrix);
      }

      // the watch grows with the army quartered in the capital
      const garrisoned = state ? armyCount(state.army) : 0;
      const guards = Math.min(40, Math.round(4 + Math.sqrt(garrisoned) * 1.1));
      for (let i = 0; i < guards; i++) {
        let x: number;
        let z: number;
        let heading = 0;
        let bob = 0;
        if (i < 4) {
          // sentries flanking the main gate
          x = cx + (i % 2 ? 0.85 : -0.85) * CITY;
          z = cz + ((level >= 4 ? 9.2 : 5.4) + Math.floor(i / 2) * 0.8) * CITY;
        } else {
          const radius = (level >= 4 ? 10.0 : 7.9) * CITY + (i % 2) * 0.35;
          const a = ((i - 4) / Math.max(1, guards - 4)) * Math.PI * 2 + (t * 0.5) / radius;
          x = cx + Math.sin(a) * radius;
          z = cz + Math.cos(a) * radius;
          heading = a + Math.PI / 2;
          bob = Math.abs(Math.sin(t * 7 + i)) * 0.04;
        }
        [x, z] = ashore(data, x, z);
        compose(matrix, x, cy + 0.04 + bob * 0.6, z, heading, 0.78);
        models.tunic.push(matrix, color.set(ROBES[id][0]));
        models[`foot_${id}`].push(matrix);
      }
    }
    Object.values(models).forEach((m) => m.end());
  });

  return (
    <>
      {Object.entries(models).map(([name, m]) => (
        <primitive key={name} object={m.group} />
      ))}
    </>
  );
}

// ---- roads and caravans -------------------------------------------------------

/** Shortest chain of roads between two capitals. */
function route(data: TerrainData, from: KingdomId, to: KingdomId): Path | null {
  const nearest = (p: [number, number, number]) =>
    KINGDOM_IDS.reduce((best, id) => {
      const d = (k: KingdomId) => Math.hypot(p[0] - WORLD.capitals[k].x, p[2] - WORLD.capitals[k].z);
      return d(id) < d(best) ? id : best;
    });
  const edges = data.roads.flatMap((road) => {
    const a = nearest(road[0]);
    const b = nearest(road[road.length - 1]);
    return [
      { a, b, points: road },
      { a: b, b: a, points: [...road].reverse() },
    ];
  });
  const queue: { at: KingdomId; points: [number, number, number][] }[] = [{ at: from, points: [] }];
  const seen = new Set<KingdomId>([from]);
  while (queue.length) {
    const node = queue.shift()!;
    if (node.at === to) return makePath(node.points);
    for (const edge of edges) {
      if (edge.a !== node.at || seen.has(edge.b)) continue;
      seen.add(edge.b);
      queue.push({ at: edge.b, points: [...node.points, ...edge.points] });
    }
  }
  return null;
}

interface Trip {
  path: Path;
  start: number;
}

function Caravans({ data }: { data: TerrainData }) {
  const models = useModels([
    ['camel', 80],
    ['cart', 30],
    ['rider', 30],
  ]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const roads = useMemo(() => data.roads.map(makePath), [data]);
  const trips = useRef<Trip[]>([]);

  useEffect(
    () =>
      onFx((fx) => {
        if (fx.kind !== 'caravan' || trips.current.length >= 8) return;
        const path = route(data, fx.from, fx.to);
        if (path) trips.current.push({ path, start: clockUniform.value });
      }),
    [data],
  );

  useFrame(() => {
    const t = clockUniform.value;
    Object.values(models).forEach((m) => m.begin());
    const place = (path: Path, s: number, kind: 'camel' | 'cart' | 'rider', reverse: boolean, sway: number) => {
      // stay off the plazas so caravans appear to enter the city gates
      if (s < 3.5 || s > path.total - 3.5) return;
      const p = along(path, s);
      const y = Math.max(heightAt(data, p.x, p.z), 0.4);
      compose(matrix, p.x, y + Math.abs(Math.sin(t * 6 + sway)) * 0.02, p.z, p.heading + (reverse ? Math.PI : 0), 0.75);
      models[kind].push(matrix);
    };

    roads.forEach((path, r) => {
      const period = path.total * 2;
      const s = (t * 1.0 + r * 17.3) % period;
      const reverse = s > path.total;
      const head = reverse ? period - s : s;
      const train = r % 2 ? (['cart', 'cart', 'camel'] as const) : (['rider', 'camel', 'camel', 'camel'] as const);
      train.forEach((kind, i) => place(path, head + (reverse ? i : -i) * 0.85, kind, reverse, i));
    });

    trips.current = trips.current.filter((trip) => (t - trip.start) * 2.4 < trip.path.total + 5);
    for (const trip of trips.current) {
      const head = (t - trip.start) * 2.4;
      (['rider', 'camel', 'camel', 'camel', 'cart', 'rider'] as const).forEach((kind, i) =>
        place(trip.path, head - i * 0.85, kind, false, i),
      );
    }
    Object.values(models).forEach((m) => m.end());
  });

  return (
    <>
      {Object.entries(models).map(([name, m]) => (
        <primitive key={name} object={m.group} />
      ))}
    </>
  );
}

function Ships() {
  const models = useModels([['ship', 16]]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const routes = useMemo(
    () => WORLD.shipRoutes.map((r) => makePath([...r, r[0]].map(([x, z]) => [x, 0, z] as [number, number, number]))),
    [],
  );
  useFrame(() => {
    const t = clockUniform.value;
    models.ship.begin();
    routes.forEach((path, r) => {
      for (let i = 0; i < 2; i++) {
        const p = along(path, (t * 0.9 + i * path.total * 0.5 + r * 9) % path.total);
        const bob = Math.sin(t * 1.6 + r * 3 + i * 2);
        compose(matrix, p.x, bob * 0.03 - 0.02, p.z, p.heading, 1.05, 1.05, 1.05, bob * 0.05);
        models.ship.push(matrix);
      }
    });
    models.ship.end();
  });
  return <primitive object={models.ship.group} />;
}

export function Life({ data }: { data: TerrainData }) {
  return (
    <>
      <Townsfolk data={data} />
      <Caravans data={data} />
      <Ships />
    </>
  );
}
