/** One material per surface type, shared by every model (fewer state changes, one place to animate). */
import { KINGDOM_IDS } from '@empire/shared';
import * as THREE from 'three';
import type { LandMap } from './territory';

export const clockUniform = { value: 0 };

export const NOISE_GLSL = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + 1.0), f.x), f.y);
}
`;

/** Adds fine world-space grain so flat vertex colours read as stone, plaster and soil. */
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];

function grain(material: THREE.MeshStandardMaterial, scale: number, strength: number, sway = false, extend?: (shader: Shader) => void) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clockUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrain;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${sway ? `#ifdef USE_INSTANCING
          float phase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
          transformed.x += sin(uTime * 1.7 + phase) * 0.05 * max(transformed.y, 0.0);
          transformed.z += cos(uTime * 1.3 + phase) * 0.03 * max(transformed.y, 0.0);
        #endif` : ''}
        vec4 gp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          gp = instanceMatrix * gp;
        #endif
        vGrain = (modelMatrix * gp).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGrain;\n${NOISE_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 gq = vGrain.xz * ${scale.toFixed(2)} + vGrain.y * ${(scale * 0.83).toFixed(2)};
        float gn = vnoise(gq) * 0.65 + vnoise(gq * 3.1) * 0.35;
        diffuseColor.rgb *= 1.0 + (gn - 0.5) * ${strength.toFixed(2)};`,
      );
    extend?.(shader);
  };
  material.customProgramCacheKey = () => `grain-${scale}-${strength}-${sway}-${extend ? 'x' : ''}`;
  return material;
}

const standard = (params: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, ...params });

export const materials = {
  paint: grain(standard({ roughness: 0.88 }), 5.5, 0.34),
  metal: standard({ roughness: 0.3, metalness: 0.88 }),
  glaze: grain(standard({ roughness: 0.26, metalness: 0.15 }), 9, 0.2),
  /** windows and fires: brightened at night by the Atmosphere component */
  glow: standard({ roughness: 0.5, emissive: new THREE.Color('#ff9a3c'), emissiveIntensity: 0.15 }),
  water: standard({ roughness: 0.1, metalness: 0.2, emissive: new THREE.Color('#0a4a63'), emissiveIntensity: 0.25 }),
};

// a model that was already given these materials can still be read by name
for (const [name, material] of Object.entries(materials)) material.name = name;

export const foliage = grain(standard({ roughness: 0.9 }), 7, 0.3, true);

/** Owner index 0 is unclaimed ground, then one for each state. */
const OWNERS = KINGDOM_IDS.length + 1;

/** Per owner index: whose colour the land wears, and whether it is occupied (striped). */
export const territoryUniforms = {
  uOwnerColor: { value: Array.from({ length: OWNERS }, () => new THREE.Color()) },
  uStripeColor: { value: Array.from({ length: OWNERS }, () => new THREE.Color()) },
  uStripe: { value: new Array<number>(OWNERS).fill(0) },
  /** 0..1: how strongly a state's land is painted; 0 leaves just its border */
  uFill: { value: new Array<number>(OWNERS).fill(0) },
};

/** The terrain material: state borders, land colours and rivers drawn from the land map. */
export function territoryGround(map: LandMap, xMin: number, zMin: number) {
  const uniforms = {
    ...territoryUniforms,
    uOwner: { value: map.owner },
    uBorder: { value: map.border },
    uMapOrigin: { value: new THREE.Vector2(xMin, zMin) },
    uMapStep: { value: map.step },
    uMapCells: { value: map.cells },
  };
  return grain(standard({ roughness: 0.96 }), 2.3, 0.3, false, (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uOwner, uBorder;
        uniform vec2 uMapOrigin, uMapCells;
        uniform float uMapStep;
        uniform vec3 uOwnerColor[${OWNERS}], uStripeColor[${OWNERS}];
        uniform float uStripe[${OWNERS}], uFill[${OWNERS}];`,
      )
      .replace(
        'diffuseColor.rgb *= 1.0 + (gn - 0.5) * 0.30;',
        `diffuseColor.rgb *= 1.0 + (gn - 0.5) * 0.30;
        vec2 muv = ((vGrain.xz - uMapOrigin) / uMapStep + 0.5) / uMapCells;
        int land = int(texture2D(uOwner, muv).r * 255.0 + 0.5);
        vec4 marks = texture2D(uBorder, muv);
        vec3 landGlow = vec3(0.0);

        // rivers: winding, uneven in width, the colour of deep water, with green banks
        vec2 bend = vec2(vnoise(vGrain.xz * 0.55), vnoise(vGrain.xz * 0.55 + 31.0)) - 0.5;
        float stream = texture2D(uBorder, muv + bend * 1.3 / (uMapCells * uMapStep)).b * 4.0;
        stream += (vnoise(vGrain.xz * 1.9) - 0.5) * 0.3;
        float low = step(0.0, vGrain.y) * (1.0 - smoothstep(3.2, 5.0, vGrain.y));
        float bank = smoothstep(2.3, 1.0, stream + (vnoise(vGrain.xz * 0.9) - 0.5)) * low;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.15, 0.035), bank * 0.5);

        if (land > 0) {
          vec3 tint = uOwnerColor[land];
          if (uStripe[land] > 0.5 && fract((vGrain.x + vGrain.z) * 0.3) < 0.5) tint = uStripeColor[land];
          float inside = marks.r * 4.0;
          float held = smoothstep(0.25, 0.75, marks.a);
          float line = smoothstep(0.92, 0.66, inside) * held;
          float rim = smoothstep(0.3, 0.12, inside) * held;
          // the paint, once earned: lighter on the snow peaks
          float wash = uFill[land] * held * (0.4 + 0.24 * smoothstep(2.6, 0.5, inside)) * (1.0 - 0.6 * smoothstep(3.8, 6.2, vGrain.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, tint, max(wash, line));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.03, 0.02), rim * 0.65);
          landGlow = tint * line * (1.0 - rim) * 0.7;
        }

        float water = smoothstep(1.1, 0.9, stream) * step(0.0, vGrain.y);
        vec3 deep = mix(vec3(0.02, 0.13, 0.17), vec3(0.035, 0.2, 0.24), vnoise(vGrain.xz * 0.8));
        diffuseColor.rgb = mix(diffuseColor.rgb, deep, water);
        landGlow = mix(landGlow, vec3(0.0), water);`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += landGlow;');
  });
}

export interface Part {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

const byName = (material: THREE.Material | THREE.Material[]) =>
  materials[(material as THREE.Material).name as keyof typeof materials] ?? materials.paint;

/** Swap a loaded model's materials for the shared ones and enable shadows. */
export function adopt(object: THREE.Object3D): void {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!mesh.userData.adopted) {
      mesh.material = byName(mesh.material);
      mesh.userData.adopted = true;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
}

/** Geometry/material pairs of a model node, ready for instancing. */
export function partsOf(object: THREE.Object3D): Part[] {
  const parts: Part[] = [];
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) parts.push({ geometry: mesh.geometry, material: byName(mesh.material) });
  });
  return parts;
}

/** A set of InstancedMeshes (one per material) that behaves like one instanced model. */
export class InstancedModel {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.InstancedMesh[];
  count = 0;

  constructor(parts: Part[], readonly capacity: number, options: { shadow?: boolean; material?: THREE.Material } = {}) {
    this.meshes = parts.map((part) => {
      const mesh = new THREE.InstancedMesh(part.geometry, options.material ?? part.material, capacity);
      mesh.frustumCulled = false;
      mesh.castShadow = options.shadow ?? true;
      mesh.receiveShadow = true;
      mesh.count = 0;
      this.group.add(mesh);
      return mesh;
    });
  }

  begin(): void {
    this.count = 0;
  }

  push(matrix: THREE.Matrix4, color?: THREE.Color): void {
    if (this.count >= this.capacity) return;
    for (const mesh of this.meshes) {
      mesh.setMatrixAt(this.count, matrix);
      if (color) mesh.setColorAt(this.count, color);
    }
    this.count++;
  }

  end(): void {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
}

const position = new THREE.Vector3();
const quaternion = new THREE.Quaternion();
const scaling = new THREE.Vector3();
const euler = new THREE.Euler();

export function compose(matrix: THREE.Matrix4, x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0): THREE.Matrix4 {
  return matrix.compose(position.set(x, y, z), quaternion.setFromEuler(euler.set(0, ry, rz, 'YXZ')), scaling.set(sx, sy, sz));
}
