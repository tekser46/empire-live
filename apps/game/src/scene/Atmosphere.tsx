/** Sun and moon, sky and fog, clouds and weather. */
import { useFrame, useThree } from '@react-three/fiber';
import type { Weather } from '@empire/shared';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { live } from '../store';
import { rig } from './rig';
import { clockUniform, materials } from './materials';

const color = (hex: string) => new THREE.Color(hex);
const SKY = { day: color('#9fc4e8'), dusk: color('#e79a68'), night: color('#101b36') };
const SUN = { day: color('#fff0d6'), dusk: color('#ff9548'), night: color('#8fb0ff') };
const TINT: Record<Weather, { fog: THREE.Color; near: number; far: number; sun: number; clouds: number }> = {
  clear: { fog: color('#bcd4ea'), near: 1.25, far: 3.0, sun: 1, clouds: 0.3 },
  cloudy: { fog: color('#b6c2cd'), near: 1.15, far: 2.6, sun: 0.66, clouds: 0.75 },
  rain: { fog: color('#7d8b99'), near: 0.9, far: 2.2, sun: 0.45, clouds: 0.85 },
  fog: { fog: color('#c9d0d6'), near: 0.72, far: 1.55, sun: 0.6, clouds: 0.5 },
  sandstorm: { fog: color('#c99a5b'), near: 0.66, far: 1.7, sun: 0.62, clouds: 0.25 },
};

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

function cloudTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const x = 128 + Math.sin(i * 2.4) * (20 + (i % 5) * 16);
    const y = 128 + Math.cos(i * 1.7) * (8 + (i % 4) * 9);
    const r = 24 + (i % 6) * 7;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const CLOUD_COUNT = 16;

function useWeatherParticles(count: number, spread: [number, number, number], streak: [number, number, number], hex: string) {
  return useMemo(() => {
    const positions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const p = [(Math.random() - 0.5) * spread[0], Math.random() * spread[1], (Math.random() - 0.5) * spread[2]];
      positions.set([...p, p[0] + streak[0], p[1] + streak[1], p[2] + streak[2]], i * 6);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false });
    const lines = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false;
    return lines;
  }, []);
}

export function Atmosphere() {
  const { scene, gl } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const state = useRef({ sun: 1, near: 1.25, far: 3, clouds: 0.3, fog: color('#bcd4ea'), rain: 0, sand: 0, time: 0.36 });
  const target = useMemo(() => new THREE.Object3D(), []);
  const rain = useWeatherParticles(3200, [130, 45, 130], [0.12, 1.3, 0.05], '#cfe3ff');
  const sand = useWeatherParticles(3600, [150, 16, 150], [2.2, 0.12, 0.35], '#f0cd8c');
  const clouds = useMemo(() => {
    const map = cloudTexture();
    return Array.from({ length: CLOUD_COUNT }, (_, i) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
      sprite.scale.set(20 + (i % 4) * 7, 11 + (i % 3) * 4, 1);
      sprite.position.set(((i * 47) % 240) - 135, 19 + (i % 4) * 2.5, ((i * 71) % 210) - 125);
      sprite.renderOrder = 4;
      return sprite;
    });
  }, []);

  useEffect(() => {
    // image-based light for gilding and glazed tiles, generated locally
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.background = color('#9fc4e8');
    scene.fog = new THREE.Fog('#bcd4ea', 300, 900);
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [scene, gl]);

  useFrame((_, delta) => {
    const s = state.current;
    const env = live.snapshot?.env;
    const weather = TINT[env?.weather ?? 'clear'];
    const k = 1 - Math.exp(-delta * 0.8);
    s.sun += (weather.sun - s.sun) * k;
    s.near += (weather.near - s.near) * k;
    s.far += (weather.far - s.far) * k;
    s.clouds += (weather.clouds - s.clouds) * k;
    s.rain += ((env?.weather === 'rain' ? 1 : 0) - s.rain) * k;
    s.sand += ((env?.weather === 'sandstorm' ? 1 : 0) - s.sand) * k;
    if (env) {
      const diff = ((env.timeOfDay - s.time + 1.5) % 1) - 0.5;
      s.time = (s.time + diff * Math.min(1, delta * 2) + 1) % 1;
    }

    const angle = (s.time - 0.25) * Math.PI * 2;
    const height = Math.sin(angle);
    const day = smooth(-0.12, 0.3, height);
    const dusk = 1 - smooth(0.0, 0.55, Math.abs(height));
    const night = 1 - day;

    const sky = SKY.night.clone().lerp(SKY.day, day).lerp(SKY.dusk, dusk * 0.65);
    const fog = sky.clone().lerp(weather.fog, 0.6 * day + 0.12);
    s.fog.lerp(fog, k * 3);
    (scene.background as THREE.Color | null)?.copy(sky);
    const sceneFog = scene.fog as THREE.Fog | null;
    if (sceneFog) {
      sceneFog.color.copy(s.fog);
      sceneFog.near = rig.distance * s.near;
      sceneFog.far = rig.distance * s.far;
    }

    const light = sun.current;
    if (light) {
      // after sunset the same light serves as a soft moon, so the stream stays readable
      const moon = height < -0.05;
      const elevation = Math.max(0.28, Math.abs(height));
      const azimuth = moon ? 0.9 : Math.cos(angle) * 1.15;
      const extent = THREE.MathUtils.clamp(rig.distance * 0.3, 24, 88);
      target.position.copy(rig.target);
      target.updateMatrixWorld();
      light.target = target;
      light.position.set(rig.target.x + Math.sin(azimuth) * 110, rig.target.y + elevation * 120, rig.target.z + 50);
      light.color.copy(SUN.night).lerp(SUN.day, day).lerp(SUN.dusk, dusk * day * 0.9);
      light.intensity = (moon ? 0.85 : 0.6 + 2.5 * day) * (0.35 + 0.65 * s.sun);
      const camera = light.shadow.camera;
      if (Math.abs(camera.right - extent) > 1) {
        camera.left = camera.bottom = -extent;
        camera.right = camera.top = extent;
        camera.updateProjectionMatrix();
      }
    }
    if (hemi.current) {
      hemi.current.color.copy(sky).lerp(color('#ffffff'), 0.35);
      hemi.current.intensity = 0.55 + 0.55 * day;
    }
    scene.environmentIntensity = 0.16 + 0.34 * day * s.sun;
    materials.glow.emissiveIntensity = 0.12 + night * 2.6 + (1 - s.sun) * 0.8;
    gl.toneMappingExposure = 1;

    const t = clockUniform.value;
    const closeness = smooth(70, 190, rig.distance);
    clouds.forEach((cloud, i) => {
      cloud.position.x += delta * (0.6 + (i % 3) * 0.25);
      if (cloud.position.x > 130) cloud.position.x = -130;
      const material = cloud.material;
      material.opacity = s.clouds * closeness * (i < CLOUD_COUNT * (0.35 + s.clouds * 0.65) ? 0.72 : 0);
      material.color.copy(sky).lerp(color('#ffffff'), 0.35 + 0.6 * day);
      cloud.visible = material.opacity > 0.02;
    });

    rain.visible = s.rain > 0.02;
    (rain.material as THREE.LineBasicMaterial).opacity = s.rain * 0.5;
    rain.position.set(rig.target.x, 30 - ((t * 34) % 30) - 28, rig.target.z);
    sand.visible = s.sand > 0.02;
    (sand.material as THREE.LineBasicMaterial).opacity = s.sand * 0.55;
    sand.position.set(rig.target.x + ((t * 26) % 40) - 20, 0.5, rig.target.z + Math.sin(t * 0.7) * 3);
  });

  return (
    <>
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-near={20}
        shadow-camera-far={320}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      <hemisphereLight ref={hemi} groundColor="#7a6648" />
      <primitive object={target} />
      {clouds.map((cloud, i) => (
        <primitive key={i} object={cloud} />
      ))}
      <primitive object={rain} />
      <primitive object={sand} />
    </>
  );
}
