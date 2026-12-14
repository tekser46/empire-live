/** Where a castle that pays tribute flies its two flags: on a tower at each side of its gate. */
import * as THREE from 'three';

/** a flag pole one unit tall, standing on its foot */
export const mastGeometry = new THREE.CylinderGeometry(0.025, 0.025, 1, 6).translate(0, 0.5, 0);
export const mastMaterial = new THREE.MeshStandardMaterial({ color: '#8a8f96', metalness: 0.6, roughness: 0.4 });

/** how far to the side of the gate a tower stands, and how far out the outer works reach (model units) */
const ASIDE = 0.65;
const REACH = 1.75;

/** The highest point to the left and to the right of a model's heart, the model standing at the origin. */
export function towerTops(geometries: THREE.BufferGeometry[]): [THREE.Vector3, THREE.Vector3] {
  const tops: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)];
  const point = new THREE.Vector3();
  for (const geometry of geometries) {
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      if (Math.abs(point.x) < ASIDE || Math.hypot(point.x, point.z) > REACH) continue;
      const top = tops[point.x < 0 ? 0 : 1];
      if (point.y > top.y) top.copy(point);
    }
  }
  return tops;
}
