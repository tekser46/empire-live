/** Terrain, water, vegetation, bridges and harbours. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { COLOR_LEVEL, KINGDOMS, KINGDOM_IDS, type Snapshot } from '@empire/shared';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { TerrainData } from '../world';
import { live } from '../store';
import { NOISE_GLSL, adopt, clockUniform, compose, foliage, materials, partsOf, territoryGround, territoryUniforms } from './materials';
import { LandMap, claimsOf } from './territory';

export const DRACO = '/draco/';

function Terrain({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/terrain/terrain.glb', DRACO);
  const map = useMemo(() => new LandMap(data), [data]);
  useMemo(() => {
    const ground = territoryGround(map, data.grid.xMin, data.grid.zMin);
    scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = ground;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
    });
  }, [scene, data, map]);
  // Borders follow the capitals and castles; the land itself is painted once a state becomes a
  // sultanate. A state that pays tribute has its land striped with the overlord's colour.
  const drawn = useRef({ snapshot: null as Snapshot | null, key: '' });
  useFrame((_, delta) => {
    const snapshot = live.snapshot;
    if (snapshot && snapshot !== drawn.current.snapshot) {
      drawn.current.snapshot = snapshot;
      const claims = claimsOf(snapshot);
      const key = claims.map((c) => `${c.kingdom}:${c.x}:${c.z}:${c.radius}`).join();
      if (key !== drawn.current.key) {
        drawn.current.key = key;
        map.redraw(claims);
      }
    }
    KINGDOM_IDS.forEach((id, i) => {
      const state = snapshot?.kingdoms.find((k) => k.id === id);
      const overlord = state?.overlord;
      territoryUniforms.uOwnerColor.value[i + 1].set(KINGDOMS[id].color);
      territoryUniforms.uStripeColor.value[i + 1].set(KINGDOMS[overlord ?? id].color);
      territoryUniforms.uStripe.value[i + 1] = overlord ? 1 : 0;
      const painted = (state?.level ?? 1) >= COLOR_LEVEL ? 1 : 0;
      const fill = territoryUniforms.uFill.value;
      fill[i + 1] += (painted - fill[i + 1]) * Math.min(1, delta * 1.5);
    });
  });
  return <primitive object={scene} />;
}

/** One animated sheet; depth and shore foam come from the terrain height map. */
function Water({ data }: { data: TerrainData }) {
  const { geometry, material } = useMemo(() => {
    const { xMin, zMin, step, nx, nz } = data.grid;
    const half = new Uint16Array(data.heights.length);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data.heights[i]);
    const map = new THREE.DataTexture(half, nx, nz, THREE.RedFormat, THREE.HalfFloatType);
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;

    const width = step * (nx - 1);
    const depth = step * (nz - 1);
    const plane = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
    plane.translate(xMin + width / 2, -0.03, zMin + depth / 2);

    const water = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.16, metalness: 0.15 });
    water.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        uTime: clockUniform,
        uHeight: { value: map },
        uOrigin: { value: new THREE.Vector2(xMin, zMin) },
        uStep: { value: step },
        uCells: { value: new THREE.Vector2(nx, nz) },
        uShallow: { value: new THREE.Color('#47bfb4') },
        uDeep: { value: new THREE.Color('#0f4f78') },
      });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWater;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWater = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime, uStep;
          uniform sampler2D uHeight;
          uniform vec2 uOrigin, uCells;
          uniform vec3 uShallow, uDeep;
          varying vec3 vWater;
          ${NOISE_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 huv = ((vWater.xz - uOrigin) / uStep + 0.5) / uCells;
          float bed = texture2D(uHeight, huv).r;
          if (bed > 0.06) discard;
          float deep = max(0.0, -bed);
          float n = vnoise(vWater.xz * 1.4 + vec2(uTime * 0.35, -uTime * 0.2));
          float foam = smoothstep(0.24, 0.0, deep) * smoothstep(0.45, 0.85, n + 0.32 * sin(deep * 42.0 - uTime * 2.4));
          diffuseColor.rgb = mix(uShallow, uDeep, smoothstep(0.06, 1.5, deep));
          diffuseColor.rgb *= 0.92 + 0.16 * vnoise(vWater.xz * 0.45 - uTime * 0.12);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), foam);
          diffuseColor.a = clamp(mix(0.66, 0.93, smoothstep(0.0, 0.9, deep)) + foam * 0.35, 0.0, 1.0);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec2 slope = vec2(0.0);
          vec2 wp = vWater.xz + vec2(vnoise(vWater.xz * 0.3), vnoise(vWater.xz * 0.3 + 7.0)) * 1.8;
          vec2 d1 = vec2(0.92, 0.39), d2 = vec2(-0.35, 0.94), d3 = vec2(0.55, -0.83);
          slope += d1 * cos(dot(wp, d1) * 2.1 + uTime * 1.6) * 0.085;
          slope += d2 * cos(dot(wp, d2) * 3.4 + uTime * 2.1) * 0.06;
          slope += d3 * cos(dot(wp, d3) * 6.3 + uTime * 2.9) * 0.035;
          normal = normalize((viewMatrix * vec4(-slope.x, 1.0, -slope.y, 0.0)).xyz);`,
        );
    };
    return { geometry: plane, material: water };
  }, [data]);

  return <mesh geometry={geometry} material={material} receiveShadow />;
}

const CHUNK = 40;
const TREE_KINDS = ['pine', 'oak', 'palm', 'cypress', 'bush', 'rock'] as const;

/** Instanced per species and per map tile, so off-screen tiles are frustum culled. */
function Vegetation({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/terrain/nature.glb', DRACO);
  const group = useMemo(() => {
    const root = new THREE.Group();
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();
    for (const kind of TREE_KINDS) {
      const model = scene.getObjectByName(kind);
      if (!model) continue;
      const tiles = new Map<string, TerrainData['trees'][string]>();
      for (const item of data.trees[kind] ?? []) {
        const key = `${Math.floor(item[0] / CHUNK)},${Math.floor(item[2] / CHUNK)}`;
        const tile = tiles.get(key) ?? [];
        tile.push(item);
        tiles.set(key, tile);
      }
      for (const part of partsOf(model)) {
        for (const tile of tiles.values()) {
          const mesh = new THREE.InstancedMesh(part.geometry, kind === 'rock' ? materials.paint : foliage, tile.length);
          tile.forEach(([x, y, z, s, r], i) => {
            mesh.setMatrixAt(i, compose(matrix, x, y - 0.04, z, r, s));
            const shade = 0.84 + ((i * 7919) % 100) / 300;
            mesh.setColorAt(i, tint.setRGB(shade * (i % 5 === 0 ? 1.12 : 1), shade, shade * 0.96));
          });
          mesh.computeBoundingSphere();
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          root.add(mesh);
        }
      }
    }
    return root;
  }, [scene, data]);
  return <primitive object={group} />;
}

function Harbours({ data }: { data: TerrainData }) {
  const { scene } = useGLTF('/buildings/buildings.glb', DRACO);
  const group = useMemo(() => {
    const root = new THREE.Group();
    const place = (name: string, x: number, y: number, z: number, ry: number, sx: number) => {
      const source = scene.getObjectByName(name);
      if (!source) return;
      const copy = source.clone(true);
      adopt(copy);
      copy.position.set(x, y, z);
      copy.rotation.set(0, ry, 0);
      copy.scale.set(sx, 1, 1);
      root.add(copy);
    };
    for (const b of data.bridges) place('bridge', b.x, 0.34, b.z, b.ry, b.len);
    for (const p of data.ports) place('port', p.x, 0.06, p.z, p.ry, 1);
    return root;
  }, [scene, data]);
  return <primitive object={group} />;
}

export function Landscape({ data }: { data: TerrainData }) {
  useFrame((_, delta) => {
    clockUniform.value += Math.min(delta, 0.1);
  });
  return (
    <>
      {/* open sea past the map's edges, where the view reaches further than the land does */}
      <mesh rotation-x={-Math.PI / 2} position={[-12, -6, -15]}>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial color="#14557d" roughness={0.7} />
      </mesh>
      <Terrain data={data} />
      <Water data={data} />
      <Vegetation data={data} />
      <Harbours data={data} />
    </>
  );
}
