/** Point-sprite effects whose motion is computed on the GPU. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clockUniform } from './materials';

const pixelScale = { value: 1000 };

/** Keeps point sizes proportional to world units whatever the camera does. */
export function PointScale() {
  const { size, camera } = useThree();
  useFrame(() => {
    pixelScale.value = (size.height * camera.projectionMatrix.elements[5]) / 2;
  });
  return null;
}

/**
 * Frees what was built by hand once it is no longer shown: the renderer only does that by itself for
 * what is declared in JSX, and a stream runs for hours.
 */
export function useDisposed(...made: { dispose(): void }[]) {
  useEffect(() => () => made.forEach((thing) => thing.dispose()), made);
}

const SOFT_DOT = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
  #include <colorspace_fragment>
}
`;

export interface Source {
  position: [number, number, number];
  size: number;
}

/** Rising puffs: chimney smoke and construction dust. */
export function Puffs({ sources, color, rise = 2.4, opacity = 0.5 }: { sources: Source[]; color: string; rise?: number; opacity?: number }) {
  const PER = 9;
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = sources.length * PER;
    const position = new Float32Array(n * 3);
    const seed = new Float32Array(n * 2);
    sources.forEach((source, i) => {
      for (let k = 0; k < PER; k++) {
        position.set(source.position, (i * PER + k) * 3);
        seed.set([k / PER + (i * 0.173) % 1, source.size], (i * PER + k) * 2);
      }
    });
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
    return g;
  }, [sources]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: clockUniform,
          uScale: pixelScale,
          uColor: { value: new THREE.Color(color) },
          uRise: { value: rise },
          uOpacity: { value: opacity },
        },
        vertexShader: /* glsl */ `
          attribute vec2 seed;
          uniform float uTime, uScale, uRise, uOpacity;
          uniform vec3 uColor;
          varying float vAlpha;
          varying vec3 vColor;
          void main() {
            float life = fract(uTime * 0.2 + seed.x);
            vec3 p = position;
            p.x += life * life * 1.1 * seed.y + sin(seed.x * 40.0 + uTime) * 0.14 * life;
            p.z += cos(seed.x * 27.0 + uTime * 0.7) * 0.14 * life;
            p.y += life * uRise * seed.y;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = seed.y * (0.45 + life * 1.3) * uScale / -mv.z;
            vAlpha = uOpacity * (1.0 - life) * smoothstep(0.0, 0.12, life);
            vColor = uColor;
          }`,
        fragmentShader: SOFT_DOT,
      }),
    [color, rise, opacity],
  );
  useDisposed(geometry);
  useDisposed(material);
  if (!sources.length) return null;
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/** A single firework burst. It lives `delay` seconds hidden, then expands and fades. */
export function Firework({ at, color, delay = 0, radius = 6 }: { at: [number, number, number]; color: string; delay?: number; radius?: number }) {
  const { geometry, material } = useMemo(() => {
    const n = 170;
    const velocity = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const phi = i * 2.399963;
      const k = radius * (0.7 + Math.random() * 0.4);
      velocity.set([Math.cos(phi) * r * k, y * k, Math.sin(phi) * r * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(velocity, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: pixelScale, uAge: { value: -delay }, uColor: { value: new THREE.Color(color).multiplyScalar(2.2) } },
      vertexShader: /* glsl */ `
        uniform float uScale, uAge;
        uniform vec3 uColor;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          float t = max(uAge, 0.0);
          vec3 p = position * (1.0 - exp(-t * 3.0));
          p.y -= t * t * 1.3;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 0.7 * uScale / -mv.z;
          vAlpha = uAge < 0.0 ? 0.0 : clamp(1.0 - t / 2.2, 0.0, 1.0);
          vColor = uColor;
        }`,
      fragmentShader: SOFT_DOT,
    });
    return { geometry: g, material: m };
  }, [color, delay, radius]);
  useDisposed(geometry, material);
  useFrame((_, delta) => {
    material.uniforms.uAge.value += delta;
  });
  return <points position={at} geometry={geometry} material={material} frustumCulled={false} />;
}
