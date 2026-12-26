import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Vec3 = [number, number, number];

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number, from = 0, to = 1) => THREE.MathUtils.smoothstep(value, from, to);

/** Deterministic noise, so every visitor sees the same choreography. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export function addMesh(
  parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
  position: Vec3 = [0, 0, 0], rotation: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addGroup(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

/** One mesh per material for everything that sits still inside the same joint. */
function mergeStill(meshes: THREE.Mesh[]) {
  const geometry = mergeGeometries(meshes.map(mesh => {
    const copy = mesh.geometry.clone();
    for (const name of Object.keys(copy.attributes)) if (name !== 'position' && name !== 'normal') copy.deleteAttribute(name);
    if (!copy.index) copy.setIndex(Array.from({ length: copy.attributes.position.count }, (_, index) => index));
    mesh.updateMatrix();
    return copy.applyMatrix4(mesh.matrix);
  }));
  const merged = new THREE.Mesh(geometry, meshes[0].material);
  merged.castShadow = merged.receiveShadow = true;
  return merged;
}

/** Remembers how a model is assembled so it can be pulled apart and put back together. */
export class Assembly {
  private readonly parts: {
    mesh: THREE.Mesh; position: THREE.Vector3; rotation: THREE.Quaternion; scale: THREE.Vector3;
    direction: THREE.Vector3; axis: THREE.Vector3; turn: number;
  }[] = [];
  /** Drawn instead of the separate parts whenever the model is in one piece. */
  private readonly whole: THREE.Mesh[] = [];
  private readonly loose: THREE.Mesh[] = [];
  private readonly spin = new THREE.Quaternion();
  private last = '';

  constructor(readonly group: THREE.Group, seed: number, spread: number) {
    const random = seeded(seed);
    group.updateMatrixWorld(true);
    const origin = group.getWorldPosition(new THREE.Vector3());
    group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const outward = object.getWorldPosition(new THREE.Vector3()).sub(origin);
      const direction = outward.normalize()
        .add(new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1))
        .normalize().multiplyScalar(spread * (0.55 + random() * 0.75));
      this.parts.push({
        mesh: object, position: object.position.clone(), rotation: object.quaternion.clone(), scale: object.scale.clone(),
        direction, axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), turn: 2 + random() * 4,
      });
    });
    const joints = new Map<string, THREE.Mesh[]>();
    for (const { mesh } of this.parts) {
      const material = mesh.material as THREE.Material & { map?: THREE.Texture | null };
      if (material.map) continue;
      const id = `${mesh.parent!.uuid}:${material.uuid}`;
      joints.set(id, [...(joints.get(id) ?? []), mesh]);
    }
    for (const meshes of joints.values()) {
      if (meshes.length < 2) continue;
      const merged = mergeStill(meshes);
      meshes[0].parent!.add(merged);
      this.whole.push(merged);
      for (const mesh of meshes) mesh.castShadow = false;
      this.loose.push(...meshes);
    }
  }

  /** burst: 0 assembled, 1 fully apart. size: 0 hidden, 1 full size. */
  set(burst: number, size = 1) {
    this.group.visible = size > 0.004;
    const key = `${burst.toFixed(4)}:${size.toFixed(4)}`;
    if (!this.group.visible || key === this.last) return;
    this.last = key;
    const together = burst < 0.0005 && size > 0.9995;
    for (const mesh of this.whole) mesh.visible = together;
    for (const mesh of this.loose) mesh.visible = !together;
    for (const part of this.parts) {
      part.mesh.position.copy(part.position).addScaledVector(part.direction, burst);
      part.mesh.quaternion.copy(part.rotation).multiply(this.spin.setFromAxisAngle(part.axis, part.turn * burst));
      part.mesh.scale.copy(part.scale).multiplyScalar(size);
    }
  }
}
