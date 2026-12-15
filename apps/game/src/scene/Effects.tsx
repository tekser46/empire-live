/** Level-up and throne beams and victory fireworks. A gift has no show: it is only a line of text (Hud `Spotlights`). */
import { useFrame } from '@react-three/fiber';
import { KINGDOMS, KINGDOM_IDS, type KingdomId } from '@empire/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { onFx } from '../store';
import { capitalPosition } from '../world';
import { Firework } from './particles';

/** The shows were composed for a larger map; this fits them to a capital. */
const SHOW_SCALE = 0.55;
/** fades in over the first `a` seconds and out over the last `b` */
const envelope = (age: number, life: number, a = 0.8, b = 1.2) => Math.max(0, Math.min(1, age / a, (life - age) / b));

function useAge() {
  const age = useRef(0);
  useFrame((_, delta) => (age.current += delta));
  return age;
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


interface Timed {
  id: number;
  kind: 'levelup' | 'celebrate' | 'throne';
  kingdom: KingdomId;
}

export function Effects() {
  const [moments, setMoments] = useState<Timed[]>([]);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const later = (fn: () => void, seconds: number) => {
      const handle = window.setTimeout(() => {
        timers.current.delete(handle);
        fn();
      }, seconds * 1000);
      timers.current.add(handle);
    };
    const stop = onFx((fx) => {
      if (fx.kind === 'likegoal') {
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
    };
  }, []);

  return (
    <>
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
