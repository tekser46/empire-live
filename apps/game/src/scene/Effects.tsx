/** Gift animations (queued, one at a time), level-up beams and victory fireworks. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { KINGDOMS, KINGDOM_IDS, type Fx, type GiftEffect, type KingdomId } from '@empire/shared';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { onFx, setSpotlight } from '../store';
import { capitalPosition } from '../world';
import { DRACO } from './Landscape';
import { adopt, compose } from './materials';
import { Firework, useDisposed } from './particles';

type Gift = Extract<Fx, { kind: 'gift' }>;

useGLTF.preload('/effects/effects.glb', DRACO);

const DURATION: Record<GiftEffect, number> = { flowers: 6, hearts: 6.5, galaxy: 8, lion: 9, universe: 12 };
const spot = (kingdom?: KingdomId): [number, number, number] => (kingdom ? capitalPosition(kingdom) : [0, 1, 6]);
/** Gift shows were composed for a larger map; this fits them to a capital. */
const SHOW_SCALE = 0.55;
/** fades in over the first `a` seconds and out over the last `b` */
const envelope = (age: number, life: number, a = 0.8, b = 1.2) => Math.max(0, Math.min(1, age / a, (life - age) / b));

function useAge() {
  const age = useRef(0);
  useFrame((_, delta) => (age.current += delta));
  return age;
}

/** Rose petals or hearts drifting over a city. */
function Swarm({ at, shape, life }: { at: [number, number, number]; shape: 'petal' | 'heart'; life: number }) {
  const count = shape === 'petal' ? 420 : 70;
  const mesh = useMemo(() => {
    let geometry: THREE.BufferGeometry;
    if (shape === 'petal') {
      const petal = new THREE.Shape();
      petal.moveTo(0, -0.3);
      petal.bezierCurveTo(0.32, -0.12, 0.28, 0.28, 0, 0.3);
      petal.bezierCurveTo(-0.28, 0.28, -0.32, -0.12, 0, -0.3);
      geometry = new THREE.ShapeGeometry(petal, 8);
    } else {
      const heart = new THREE.Shape();
      heart.moveTo(0, -0.55);
      heart.bezierCurveTo(-0.2, -0.3, -0.65, -0.05, -0.55, 0.3);
      heart.bezierCurveTo(-0.46, 0.6, -0.08, 0.6, 0, 0.26);
      heart.bezierCurveTo(0.08, 0.6, 0.46, 0.6, 0.55, 0.3);
      heart.bezierCurveTo(0.65, -0.05, 0.2, -0.3, 0, -0.55);
      geometry = new THREE.ExtrudeGeometry(heart, { depth: 0.18, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2 }).center();
    }
    const material = new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      roughness: 0.35,
      emissive: shape === 'petal' ? '#7a1230' : '#c81440',
      emissiveIntensity: shape === 'petal' ? 0.5 : 0.9,
    });
    const instanced = new THREE.InstancedMesh(geometry, material, count);
    const tints = shape === 'petal' ? ['#ff4d79', '#e8203f', '#ff9ab5', '#ffd1dc'] : ['#ff2d55', '#ff5c8a', '#e8203f'];
    for (let i = 0; i < count; i++) instanced.setColorAt(i, new THREE.Color(tints[i % tints.length]));
    instanced.frustumCulled = false;
    return instanced;
  }, [shape, count]);
  useDisposed(mesh.geometry, mesh.material as THREE.Material, mesh);
  const age = useAge();
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const rotation = useMemo(() => new THREE.Euler(), []);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);
  const position = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const t = age.current;
    const fade = envelope(t, life);
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963;
      const r = 12 * Math.sqrt((i + 0.5) / count);
      const phase = (i * 0.618) % 1;
      if (shape === 'petal') {
        const fall = (phase + t * 0.16) % 1;
        position.set(at[0] + Math.cos(a) * r + Math.sin(t * 1.4 + i) * 0.8, at[1] + 16 * (1 - fall), at[2] + Math.sin(a) * r + Math.cos(t * 1.1 + i) * 0.8);
        rotation.set(t * 2 + i, t * 1.3 + i * 0.5, i);
        scale.setScalar(fade * 1.1);
      } else {
        const up = (phase + t * 0.13) % 1;
        position.set(at[0] + Math.cos(a) * r * 0.75, at[1] + 2 + up * 15, at[2] + Math.sin(a) * r * 0.75);
        rotation.set(0, Math.sin(t * 2 + i) * 0.6, Math.sin(t * 1.5 + i) * 0.2);
        scale.setScalar(fade * (0.9 + (i % 4) * 0.35) * Math.min(1, (1 - up) * 3));
      }
      mesh.setMatrixAt(i, matrix.compose(position, quaternion.setFromEuler(rotation), scale));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

function Beam({ at, color, life, radius = 3 }: { at: [number, number, number]; color: string; life: number; radius?: number }) {
  const age = useAge();
  const column = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = age.current;
    const fade = envelope(t, life, 0.4, 1.5);
    if (column.current) {
      (column.current.material as THREE.MeshBasicMaterial).opacity = 0.22 * fade * (0.8 + 0.2 * Math.sin(t * 9));
      column.current.rotation.y = t;
    }
    if (ring.current) {
      const wave = (t * 0.55) % 1;
      ring.current.scale.setScalar(2 + wave * 14);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * fade * 0.8;
    }
  });
  return (
    <group position={at}>
      <mesh ref={column} position-y={15}>
        <cylinderGeometry args={[radius * 0.55, radius, 30, 24, 1, true]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.45}>
        <ringGeometry args={[0.86, 1, 64]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function Galaxy({ at, life }: { at: [number, number, number]; life: number }) {
  const points = useMemo(() => {
    const n = 5200;
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const core = new THREE.Color('#fff2c4');
    const mid = new THREE.Color('#b06bff');
    const rim = new THREE.Color('#3aa8ff');
    for (let i = 0; i < n; i++) {
      const r = Math.pow(Math.random(), 0.65) * 13;
      const arm = ((i % 3) / 3) * Math.PI * 2;
      const a = arm + r * 0.42 + (Math.random() - 0.5) * (0.9 - r * 0.04);
      positions.set([Math.cos(a) * r, (Math.random() - 0.5) * (2.2 - r * 0.13), Math.sin(a) * r], i * 3);
      const c = r < 5 ? core.clone().lerp(mid, r / 5) : mid.clone().lerp(rim, (r - 5) / 8);
      colors.set([c.r * 1.7, c.g * 1.7, c.b * 1.7], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const cloud = new THREE.Points(geometry, material);
    cloud.frustumCulled = false;
    return cloud;
  }, []);
  useDisposed(points.geometry, points.material as THREE.Material);
  const age = useAge();
  useFrame(() => {
    const t = age.current;
    const fade = envelope(t, life, 1.5, 2);
    points.position.set(at[0], at[1] + 13, at[2]);
    points.rotation.set(0.22, t * 0.7, 0.08);
    points.scale.setScalar(0.2 + fade * 0.95);
    (points.material as THREE.PointsMaterial).opacity = fade;
  });
  return <primitive object={points} />;
}

function Lion({ at, life }: { at: [number, number, number]; life: number }) {
  const { scene } = useGLTF('/effects/effects.glb', DRACO);
  const lion = useMemo(() => {
    const copy = scene.getObjectByName('lion')!.clone(true);
    adopt(copy);
    return copy;
  }, [scene]);
  const age = useAge();
  const group = useRef<THREE.Group>(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  useFrame(() => {
    const t = age.current;
    if (!group.current) return;
    const drop = Math.min(1, t / 1.3);
    const roar = t > 2.2 && t < 3.6 ? Math.sin(((t - 2.2) / 1.4) * Math.PI) : 0;
    const leave = Math.max(0, (t - (life - 1.2)) / 1.2);
    const height = at[1] + 6.5 + (1 - drop * drop) * 26 + leave * leave * 22;
    compose(matrix, at[0], height, at[2], Math.sin(t * 0.55) * 0.7, 3.6 * (1 + roar * 0.14));
    matrix.decompose(group.current.position, group.current.quaternion, group.current.scale);
  });
  return (
    <>
      <group ref={group}>
        <primitive object={lion} />
        <pointLight color="#ffcf5a" intensity={14} distance={9} position={[0, 2.4, 1.8]} />
      </group>
      <Beam at={at} color="#ffc53d" life={life} radius={4.5} />
    </>
  );
}

const SALUTE = ['#ffd166', '#ff5c8a', '#6fe3ff', '#8bff9a', '#c89bff'];

function Fireworks({ at, color, count = 9, spread = 5 }: { at: [number, number, number]; color: string; count?: number; spread?: number }) {
  const bursts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        position: [at[0] + Math.sin(i * 2.4) * spread * ((i % 3) / 3 + 0.3), at[1] + 5 + (i % 4) * 1.2, at[2] + Math.cos(i * 2.4) * spread * 0.6] as [number, number, number],
        color: i % 2 ? color : SALUTE[i % SALUTE.length],
        delay: i * 0.42,
      })),
    [],
  );
  return (
    <>
      {bursts.map((b, i) => (
        <Firework key={i} at={b.position} color={b.color} delay={b.delay} radius={3} />
      ))}
    </>
  );
}

function GiftShow({ gift }: { gift: Gift }) {
  const life = DURATION[gift.effect];
  const at: [number, number, number] = [0, 0, 0];
  const show = () => {
    switch (gift.effect) {
      case 'flowers':
        return <Swarm at={at} shape="petal" life={life} />;
      case 'hearts':
        return (
          <>
            <Swarm at={at} shape="heart" life={life} />
            <Beam at={at} color="#ff3d6e" life={life} />
          </>
        );
      case 'galaxy':
        return <Galaxy at={at} life={life} />;
      case 'lion':
        return <Lion at={at} life={life} />;
      case 'universe':
        return (
          <>
            <Galaxy at={at} life={life} />
            <Lion at={at} life={life} />
          </>
        );
    }
  };
  return (
    <>
      <group position={spot(gift.kingdom)} scale={SHOW_SCALE}>
        {show()}
      </group>
      {gift.effect === 'universe' && KINGDOM_IDS.map((id) => <Fireworks key={id} at={capitalPosition(id)} color={KINGDOMS[id].color} count={8} />)}
    </>
  );
}

interface Timed {
  id: number;
  kind: 'levelup' | 'celebrate' | 'throne';
  kingdom: KingdomId;
}

export function Effects() {
  const [gift, setGift] = useState<Gift | null>(null);
  const [moments, setMoments] = useState<Timed[]>([]);
  const queue = useRef<Gift[]>([]);
  const busy = useRef(false);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const later = (fn: () => void, seconds: number) => {
      const handle = window.setTimeout(() => {
        timers.current.delete(handle);
        fn();
      }, seconds * 1000);
      timers.current.add(handle);
    };
    const next = () => {
      const item = queue.current.shift() ?? null;
      busy.current = item !== null;
      setGift(item);
      setSpotlight(item);
      if (item) later(() => {
        setGift(null);
        setSpotlight(null);
        later(next, 0.6);
      }, DURATION[item.effect]);
    };
    const stop = onFx((fx) => {
      if (fx.kind === 'gift') {
        // bigger gifts jump ahead; a flood of small ones is trimmed: the queue is sorted biggest first,
        // so its last one makes room for anything bigger
        if (queue.current.length >= 12) {
          if (DURATION[fx.effect] <= DURATION[queue.current[queue.current.length - 1]!.effect]) return;
          queue.current.pop();
        }
        queue.current.push(fx);
        queue.current.sort((a, b) => DURATION[b.effect] - DURATION[a.effect]);
        if (!busy.current) next();
      } else if (fx.kind === 'likegoal') {
        // the shared like goal is everybody's: fireworks over every capital
        const salute: Timed[] = KINGDOM_IDS.map((kingdom, i) => ({ id: -(fx.id * 100 + i), kind: 'celebrate', kingdom }));
        setMoments((list) => [...list.slice(-3), ...salute]);
        later(() => setMoments((list) => list.filter((m) => !salute.includes(m))), 7);
      } else if (fx.kind === 'levelup' || fx.kind === 'celebrate' || fx.kind === 'throne') {
        const moment = { id: fx.id, kind: fx.kind, kingdom: fx.kingdom };
        setMoments((list) => [...list.slice(-3), moment]);
        later(() => setMoments((list) => list.filter((m) => m.id !== moment.id)), 7);
      }
    });
    return () => {
      stop();
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      queue.current = [];
      busy.current = false;
    };
  }, []);

  return (
    <>
      {/* a model still loading must blank only the show, never the map around it */}
      <Suspense fallback={null}>{gift && <GiftShow key={gift.id} gift={gift} />}</Suspense>
      {moments.map((m) =>
        m.kind === 'throne' ? (
          <group key={m.id}>
            <group position={capitalPosition(m.kingdom)} scale={SHOW_SCALE}>
              <Beam at={[0, 0, 0]} color="#ffcf4a" life={7} radius={5} />
            </group>
            <Fireworks at={capitalPosition(m.kingdom)} color="#ffcf4a" />
          </group>
        ) : m.kind === 'levelup' ? (
          <group key={m.id} position={capitalPosition(m.kingdom)} scale={SHOW_SCALE}>
            <Beam at={[0, 0, 0]} color={KINGDOMS[m.kingdom].color} life={7} radius={5} />
          </group>
        ) : (
          <Fireworks key={m.id} at={capitalPosition(m.kingdom)} color={KINGDOMS[m.kingdom].color} />
        ),
      )}
    </>
  );
}
