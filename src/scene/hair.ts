import * as THREE from 'three';
import { addMesh, seeded } from './parts';

const HEAD = new THREE.Vector3(0.86, 0.82, 0.78);

/** A flat, pointed clump of hair lying along the head. */
function clump(points: THREE.Vector3[], width: number, thickness: number) {
  const rings = 18;
  const sides = 10;
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const out = p.clone().addScaledVector(tangent, -p.dot(tangent)).normalize();
    const across = tangent.clone().cross(out).normalize();
    const taper = r === 0 || r === rings ? 0 : Math.min(1, t * 5) ** 0.5 * (1 - t ** 3) ** 0.75;
    for (let s = 0; s < sides; s += 1) {
      const a = (s / sides) * Math.PI * 2;
      const v = p.clone().addScaledVector(across, Math.cos(a) * width * taper).addScaledVector(out, Math.sin(a) * thickness * taper);
      positions.push(v.x, v.y, v.z);
      if (r < rings) {
        const n = r * sides + s;
        const m = r * sides + ((s + 1) % sides);
        index.push(n, n + sides, m, m, n + sides, m + sides);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** turn: 0 faces forward, positive is the viewer's right. rise: 0 is ear height, 90 is the crown. */
function direction(turn: number, rise: number) {
  const a = THREE.MathUtils.degToRad(turn);
  const b = THREE.MathUtils.degToRad(rise);
  return new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
}

/** A 7/3 side part: most of the hair swept up and across, the rest combed down flat. */
export function buildHair(head: THREE.Object3D, material: THREE.Material) {
  const random = seeded(17);
  const jitter = (amount: number) => (random() - 0.5) * 2 * amount;
  const strand = (from: [number, number], to: [number, number], lift: number, tip: number, width: number, bow = 0) => {
    const a = direction(...from);
    const b = direction(...to);
    const side = a.clone().cross(b).normalize();
    addMesh(head, clump([0, 0.2, 0.42, 0.7, 1].map(t => {
      const d = a.clone().lerp(b, t).normalize().addScaledVector(side, Math.sin(t * Math.PI) * bow).normalize();
      return d.multiply(HEAD).multiplyScalar(1.01 + lift * Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 0.8 + tip * t * t);
    }), width, width * 0.5), material);
  };
  // Close-cropped base following the head, tilted back for a natural hairline.
  addMesh(head, new THREE.SphereGeometry(1, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.47).rotateX(-0.92).scale(HEAD.x * 1.05, HEAD.y * 1.05, HEAD.z * 1.05), material);
  for (const layer of [0, 1]) {
    for (let turn = 78; turn <= 282; turn += 17) {
      const back = 1 - Math.abs(turn - 180) / 102;
      strand([turn + jitter(6), 76 - layer * 26], [turn + jitter(5), (layer ? 4 : 22) - back * 34 + jitter(4)], 0.13 - layer * 0.05, 0.02, 0.23, jitter(0.06));
    }
  }
  // The seven: from the parting, up over the forehead and round to the far temple.
  for (const [lift, bow] of [[0.1, -0.06], [0.2, -0.1]]) strand([31, 45], [-64, 25], lift, 0.02, 0.21, bow);
  for (let i = 0; i < 13; i += 1) strand([30 + i * 2.6, 42 + i * 3], [-50 - i * 10, 30 - (i % 3) * 3], 0.33 - i * 0.011 + jitter(0.014), 0.05, 0.16 + i * 0.006, -0.15 + i * 0.008);
  // The three: close to the head on the near side.
  for (let i = 0; i < 8; i += 1) strand([34 + i * 4, 43 + i * 4.5], [62 + i * 13, 17 - (i % 2) * 4], 0.12 + i * 0.01, 0.03, 0.155, 0.05);
  strand([-44, 36], [-80, 13], 0.1, 0.02, 0.17);
}
