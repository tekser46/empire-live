/** Original emblems of the alternative universe, drawn on canvas, and the waving cloth material. */
import { KINGDOMS, type KingdomId } from '@empire/shared';
import * as THREE from 'three';
import { clockUniform } from './materials';

export function drawEmblem(ctx: CanvasRenderingContext2D, id: KingdomId, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.16;
  ctx.lineCap = 'round';
  const star = (points: number, outer: number, inner: number) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? inner : outer;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  };
  if (id === 'turk') {
    star(8, r, r * 0.55);
    ctx.fillStyle = KINGDOMS.turk.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'kurdistan') {
    ctx.save();
    ctx.translate(0, -r * 0.35);
    star(14, r * 0.62, r * 0.38);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.8);
    ctx.lineTo(-r * 0.3, -r * 0.05);
    ctx.lineTo(0, r * 0.35);
    ctx.lineTo(r * 0.38, -r * 0.12);
    ctx.lineTo(r, r * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'irak') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.25);
      ctx.quadraticCurveTo(Math.cos(a) * r * 0.5, -r * 0.25 + Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.95, -r * 0.25 + Math.sin(a) * r * 0.45);
      ctx.stroke();
    }
    ctx.fillRect(-r * 0.09, -r * 0.25, r * 0.18, r * 0.65);
    for (const yy of [0.55, 0.88]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * yy);
      ctx.bezierCurveTo(-r * 0.4, r * (yy - 0.25), r * 0.4, r * (yy + 0.25), r * 0.9, r * yy);
      ctx.stroke();
    }
  } else if (id === 'iran') {
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.6, r * 0.2, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'rus') {
    // a six-armed snowflake
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.95);
      ctx.moveTo(-r * 0.26, -r * 0.8);
      ctx.lineTo(0, -r * 0.56);
      ctx.lineTo(r * 0.26, -r * 0.8);
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'lehistan') {
    // the two wings of a winged rider
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.1, r * 0.75);
        ctx.quadraticCurveTo(side * r * (0.3 + i * 0.17), r * (0.1 - i * 0.05), side * r * (0.22 + i * 0.19), -r * (0.95 - i * 0.2));
        ctx.stroke();
      }
    }
  } else if (id === 'alman') {
    // a keep with three battlements
    ctx.fillRect(-r * 0.55, -r * 0.45, r * 1.1, r * 1.35);
    for (const x of [-0.55, -0.14, 0.27]) ctx.fillRect(r * x, -r * 0.9, r * 0.28, r * 0.46);
    ctx.fillStyle = KINGDOMS.alman.color;
    ctx.beginPath();
    ctx.arc(0, r * 0.4, r * 0.22, Math.PI, 0);
    ctx.lineTo(r * 0.22, r * 0.9);
    ctx.lineTo(-r * 0.22, r * 0.9);
    ctx.fill();
  } else if (id === 'fransa') {
    // a lily
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.35, r * 0.24, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.12, r * 0.3);
      ctx.bezierCurveTo(side * r * 0.3, -r * 0.55, side * r * 1.15, -r * 0.45, side * r * 0.82, r * 0.18);
      ctx.bezierCurveTo(side * r * 0.75, -r * 0.14, side * r * 0.45, -r * 0.1, side * r * 0.12, r * 0.3);
      ctx.fill();
    }
    ctx.fillRect(-r * 0.55, r * 0.3, r * 1.1, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.45);
    ctx.lineTo(r * 0.2, r * 0.45);
    ctx.lineTo(0, r * 0.95);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'ingiliz') {
    // a sailing ship
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.35);
    ctx.lineTo(r, r * 0.35);
    ctx.lineTo(r * 0.55, r * 0.85);
    ctx.lineTo(-r * 0.62, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-r * 0.05, -r * 0.95, r * 0.1, r * 1.32);
    for (const [top, width] of [[-0.82, 0.55], [-0.28, 0.72]]) {
      ctx.beginPath();
      ctx.moveTo(-r * width, r * top);
      ctx.quadraticCurveTo(0, r * (top + 0.2), r * width, r * top);
      ctx.lineTo(r * width * 0.86, r * (top + 0.45));
      ctx.quadraticCurveTo(0, r * (top + 0.62), -r * width * 0.86, r * (top + 0.45));
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'arap') {
    // a date palm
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
  } else {
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.85);
    ctx.lineTo(0, -r * 0.1);
    ctx.lineTo(r, r * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function flagCanvas(id: KingdomId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const { color, accent } = KINGDOMS[id];
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 148);
  drawEmblem(ctx, id, 124, 80, 52, accent);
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
