/** The states' flags, drawn on canvas, and the waving cloth material. */
import { type KingdomId } from '@empire/shared';
import * as THREE from 'three';
import { clockUniform } from './materials';

const W = 256;
const H = 160;

type Ctx = CanvasRenderingContext2D;

/** equal stripes, from the top down, or from the pole outwards */
function stripes(ctx: Ctx, colours: string[], upright = false) {
  const n = colours.length;
  colours.forEach((colour, i) => {
    ctx.fillStyle = colour;
    if (upright) ctx.fillRect(Math.floor((i * W) / n), 0, Math.ceil(W / n), H);
    else ctx.fillRect(0, Math.floor((i * H) / n), W, Math.ceil(H / n));
  });
}

function disc(ctx: Ctx, x: number, y: number, r: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** `turn` is where the first point looks, in radians from the fly */
function star(ctx: Ctx, x: number, y: number, points: number, outer: number, inner: number, turn: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 ? inner : outer;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

const FLAGS: Record<KingdomId, (ctx: Ctx) => void> = {
  // the measures of the Turkish Flag Law, in heights of the flag; one point of the star looks at the crescent
  turk: (ctx) => {
    const red = '#e30a17';
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, W, H);
    disc(ctx, 0.5 * H, H / 2, 0.25 * H, '#ffffff');
    disc(ctx, 0.5625 * H, H / 2, 0.2 * H, red);
    star(ctx, 0.8208 * H, H / 2, 5, 0.125 * H, 0.0478 * H, Math.PI, '#ffffff');
  },
  kurdistan: (ctx) => {
    stripes(ctx, ['#ed2024', '#ffffff', '#278e43']);
    star(ctx, W / 2, H / 2, 21, 0.27 * H, 0.18 * H, -Math.PI / 2, '#febd11');
    disc(ctx, W / 2, H / 2, 0.18 * H, '#febd11');
  },
  // these two without the writing they carry: a flag here can be taken and hung on a beaten castle
  irak: (ctx) => stripes(ctx, ['#ce1126', '#ffffff', '#000000']),
  iran: (ctx) => stripes(ctx, ['#239f40', '#ffffff', '#da0000']),
  rus: (ctx) => stripes(ctx, ['#ffffff', '#0039a6', '#d52b1e']),
  lehistan: (ctx) => stripes(ctx, ['#ffffff', '#dc143c']),
  alman: (ctx) => stripes(ctx, ['#000000', '#dd0000', '#ffce00']),
  fransa: (ctx) => stripes(ctx, ['#0055a4', '#ffffff', '#ef4135'], true),
  ingiliz: (ctx) => {
    ctx.scale(W / 60, H / 30);
    ctx.fillStyle = '#012169';
    ctx.fillRect(0, 0, 60, 30);
    const saltire = new Path2D('M0,0 L60,30 M60,0 L0,30');
    const cross = new Path2D('M30,0 v30 M0,15 h60');
    const line = (path: Path2D, colour: string, width: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke(path);
    };
    line(saltire, '#ffffff', 6);
    ctx.save();
    // the red diagonals sit off centre, turning with the clock
    ctx.clip(new Path2D('M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z'));
    line(saltire, '#c8102e', 4);
    ctx.restore();
    line(cross, '#ffffff', 10);
    line(cross, '#c8102e', 6);
  },
  // the white banner of the Umayyads, with a palm so that it does not read as a surrender
  arap: (ctx) => {
    ctx.fillStyle = '#f5f1e4';
    ctx.fillRect(0, 0, W, H);
    const r = 56;
    ctx.translate(W / 2, H / 2);
    ctx.strokeStyle = ctx.fillStyle = '#0f6b3a';
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, r * 0.92);
    ctx.quadraticCurveTo(r * 0.14, r * 0.3, 0, -r * 0.3);
    ctx.stroke();
    ctx.lineWidth = r * 0.15;
    for (const [x, y] of [[-0.95, -0.05], [-0.72, -0.72], [0, -0.98], [0.72, -0.72], [0.95, -0.05]]) {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.3);
      ctx.quadraticCurveTo(r * x * 0.55, r * (y - 0.3), r * x, r * y);
      ctx.stroke();
    }
    ctx.fillRect(-r * 0.6, r * 0.86, r * 1.2, r * 0.12);
  },
};

export function flagCanvas(id: KingdomId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  FLAGS[id](ctx);
  ctx.restore();
  // a dark hem keeps the white flags apart from a pale sky or stone
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
  return canvas;
}

export const flagGeometry = new THREE.PlaneGeometry(1.25, 0.78, 16, 8).translate(0.625, -0.39, 0);

const cache = new Map<KingdomId, THREE.Material>();

export function flagMaterial(id: KingdomId): THREE.Material {
  let material = cache.get(id);
  if (material) return material;
  const map = new THREE.CanvasTexture(flagCanvas(id));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const cloth = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 });
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clockUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float phase = modelMatrix[3].x * 1.3 + modelMatrix[3].z;
        float wave = position.x * 5.2 - uTime * 6.0 + phase;
        transformed.z += sin(wave) * position.x * 0.17;
        transformed.y += sin(wave * 0.7) * position.x * 0.05 - position.x * position.x * 0.05;`,
      );
  };
  cache.set(id, cloth);
  material = cloth;
  return material;
}
