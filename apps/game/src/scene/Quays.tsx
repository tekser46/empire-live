/**
 * Lays stone under whatever still reaches into water (quay.ts). The map keeps capitals and castle sites dry
 * (terrain.py), so this is for the rare rest: a palace moved to a small post by the shore, a crowded islet.
 */
import { KINGDOM_IDS, capitalPoint, isCastle } from '@empire/shared';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { QUAY_CELL, lay, quayBlocks, townFootings, type Footing } from '../quay';
import { useSnapshot } from '../store';
import { capitalPosition, heightAt, type TerrainData } from '../world';
import { castleFacing } from './Castles';
import { compose } from './materials';
import { REACH } from './posts';

const CAPACITY = 24_000;
/** a block reaches down to the bed of the shallows */
const FOOT = -0.5;
/** a palace that had to move stands as a smaller town (Kingdoms.tsx) */
const MOVED_LAYERS = 3;

const block = new THREE.BoxGeometry(QUAY_CELL, 1, QUAY_CELL).translate(0, -0.5, 0);
const stone = new THREE.MeshStandardMaterial({ roughness: 0.95 });

export function Quays({ data }: { data: TerrainData }) {
  // where everything stands, as one line of text: the stone is laid again only when that changes
  const places = useSnapshot((s) =>
    (s?.kingdoms ?? [])
      .map((k) => {
        const town = k.landless ? '' : `${k.seat?.join('/') ?? ''}~${k.level}`;
        return `${k.id}|${town}|${k.castles.map((c) => `${c.x}/${c.z}/${isCastle(c.garrisons) ? 'k' : 'c'}${c.garrisons}${c.palace ? 'p' : ''}`).join(' ')}`;
      })
      .join(';'),
  );

  const blocks = useMemo(() => {
    const footings: Footing[] = [];
    for (const entry of places.split(';')) {
      const [name, town, list] = entry.split('|');
      const id = KINGDOM_IDS.find((k) => k === name);
      if (!id) continue;
      if (town) {
        const [seat, level] = town.split('~');
        const moved = Boolean(seat);
        const [x, y, z] = capitalPosition(id);
        footings.push(...townFootings(x, y, z, moved ? Math.min(MOVED_LAYERS, Number(level)) : Number(level)));
      }
      const [hx, hz] = town?.split('~')[0] ? town.split('~')[0]!.split('/').map(Number) : [capitalPoint(id)[0], capitalPoint(id)[1]];
      for (const item of (list ?? '').split(' ').filter(Boolean)) {
        const [xs, zs, what] = item.split('/');
        const x = Number(xs);
        const z = Number(zs);
        const y = heightAt(data, x, z);
        // the palace moved in here is the town above; a second palace is a small town of its own
        if (town && Math.hypot(x - hx!, z - hz!) < 1) continue;
        if (what!.endsWith('p')) {
          footings.push({ x, z, radius: 1.9, level: Math.max(y, 0.05) });
          continue;
        }
        const done = what!.startsWith('k');
        footings.push({ x, z, radius: done ? REACH.castle : REACH.tower, level: y });
      }
    }
    const stones = quayBlocks(data, footings);
    lay(stones);
    return stones;
  }, [places, data]);

  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();
    const count = Math.min(blocks.length, CAPACITY);
    for (let i = 0; i < count; i++) {
      const b = blocks[i]!;
      target.setMatrixAt(i, compose(matrix, b.x, b.top, b.z, 0, 1, b.top - FOOT, 1));
      // paving: no two stones quite alike
      const shade = 0.9 + (Math.abs(Math.round(b.x * 4) * 31 + Math.round(b.z * 4) * 17) % 7) / 40;
      target.setColorAt(i, tint.set('#b09a74').multiplyScalar(shade));
    }
    target.count = count;
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
  }, [blocks]);

  return <instancedMesh ref={mesh} args={[block, stone, CAPACITY]} receiveShadow frustumCulled={false} />;
}
