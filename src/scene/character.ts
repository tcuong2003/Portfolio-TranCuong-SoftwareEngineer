import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildHair } from './hair';
import { addGroup, addMesh, Assembly } from './parts';

/**
 * Arms are [forward, outward, elbow forward, elbow outward]; legs are [forward, outward, knee].
 * "Right" is the character's own right, which is the viewer's left.
 */
export type Pose = {
  body: [x: number, y: number, z: number, scale: number, turn: number, lean: number];
  head: [nod: number, turn: number, tilt: number];
  armL: [number, number, number, number];
  armR: [number, number, number, number];
  legL: [number, number, number];
  legR: [number, number, number];
};

const HEAD = { x: 0.86, y: 0.82, z: 0.78 };
const faceZ = (x: number, y: number) => HEAD.z * Math.sqrt(Math.max(0, 1 - (x / HEAD.x) ** 2 - (y / HEAD.y) ** 2));

function headGeometry() {
  const geometry = new THREE.SphereGeometry(1, 48, 36);
  const points = geometry.attributes.position;
  for (let index = 0; index < points.count; index += 1) {
    const y = points.getY(index);
    const jaw = y < 0 ? 1 - 0.13 * y * y : 1;
    points.setXYZ(index, points.getX(index) * HEAD.x * jaw, y * HEAD.y, points.getZ(index) * HEAD.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createCharacter() {
  const skin = new THREE.MeshStandardMaterial({ color: 0xeeb088, roughness: 0.6 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.5 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x1d1b20, roughness: 0.62 });
  const shirtTrim = new THREE.MeshStandardMaterial({ color: 0x2d2a31, roughness: 0.6 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x4a4f63, roughness: 0.75 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfaf4f2, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xf0405f, roughness: 0.4 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x1b100c, roughness: 0.12 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lips = new THREE.MeshStandardMaterial({ color: 0xa9483f, roughness: 0.5 });
  const blush = new THREE.MeshBasicMaterial({ color: 0xff7d78, transparent: true, opacity: 0.24, depthWrite: false });

  const group = new THREE.Group();

  // Torso, open collar, placket and chest pockets.
  addMesh(group, new RoundedBoxGeometry(1, 1.02, 0.66, 6, 0.27), shirt, [0, -0.28, 0]);
  addMesh(group, new THREE.CylinderGeometry(0.2, 0.23, 0.3, 24), skin, [0, 0.27, 0.02]);
  const opening = new THREE.Shape([new THREE.Vector2(-0.17, 0), new THREE.Vector2(0.17, 0), new THREE.Vector2(0, -0.3)]);
  addMesh(group, new THREE.ExtrudeGeometry(opening, { depth: 0.03, bevelEnabled: false }), skin, [0, 0.2, 0.305], [-0.08, 0, 0]);
  for (const side of [-1, 1]) {
    addMesh(group, new RoundedBoxGeometry(0.15, 0.36, 0.05, 3, 0.022), shirtTrim, [side * 0.15, 0.1, 0.335], [-0.14, side * 0.25, side * 0.5]);
    addMesh(group, new RoundedBoxGeometry(0.27, 0.27, 0.035, 3, 0.016), shirtTrim, [side * 0.27, -0.3, 0.325]);
    addMesh(group, new RoundedBoxGeometry(0.29, 0.085, 0.045, 3, 0.02), shirtTrim, [side * 0.27, -0.2, 0.333]);
  }
  addMesh(group, new THREE.BoxGeometry(0.075, 0.62, 0.02), shirtTrim, [0, -0.42, 0.327]);
  for (const y of [-0.2, -0.38, -0.56]) addMesh(group, new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), white, [0, y, 0.342], [Math.PI / 2, 0, 0]);
  addMesh(group, new RoundedBoxGeometry(0.13, 0.035, 0.015, 2, 0.006), white, [0.27, -0.11, 0.334]);
  addMesh(group, new RoundedBoxGeometry(0.9, 0.24, 0.6, 5, 0.11), trousers, [0, -0.74, 0]);

  // Head.
  const headPivot = addGroup(group, 0, 0.34, 0);
  const head = addGroup(headPivot, 0, 0.82, 0.02);
  addMesh(head, headGeometry(), skin);
  for (const side of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.16, 20, 16), skin, [side * 0.86, -0.1, 0], [0, 0, 0], [0.55, 1, 0.8]);
    addMesh(head, new THREE.CapsuleGeometry(0.032, 0.21, 4, 12), hair, [side * 0.31, 0.17, faceZ(0.31, 0.17) + 0.005], [0.12, side * 0.38, Math.PI / 2 + side * -0.1]);
    addMesh(head, new THREE.CircleGeometry(0.12, 24), blush, [side * 0.46, -0.3, faceZ(0.46, 0.3) + 0.028], [0.3, side * 0.62, 0], [1, 0.68, 1]);
  }
  const eyes = [-1, 1].map(side => {
    const socket = addGroup(head, side * 0.3, -0.08, faceZ(0.3, 0.08));
    socket.rotation.y = side * 0.32;
    addMesh(socket, new THREE.SphereGeometry(1, 24, 20), eye, [0, 0, 0], [0, 0, 0], [0.09, 0.125, 0.04]);
    addMesh(socket, new THREE.SphereGeometry(0.03, 12, 10), glint, [0.028, 0.048, 0.034]);
    addMesh(socket, new THREE.SphereGeometry(0.014, 10, 8), glint, [-0.03, -0.045, 0.036]);
    return socket;
  });
  addMesh(head, new THREE.SphereGeometry(0.06, 16, 12), skin, [0, -0.2, faceZ(0, 0.2) + 0.01], [0, 0, 0], [1, 0.8, 0.8]);
  addMesh(head, new THREE.TorusGeometry(0.13, 0.02, 8, 24, Math.PI * 0.7), lips, [0, -0.3, faceZ(0, 0.4) + 0.075], [0.42, 0, Math.PI * 1.15]);

  buildHair(head, hair);

  const arms = [-1, 1].map(side => {
    const shoulder = addGroup(group, side * 0.47, 0.03, 0);
    addMesh(shoulder, new THREE.CapsuleGeometry(0.155, 0.27, 6, 20), shirt, [0, -0.17, 0]);
    const elbow = addGroup(shoulder, 0, -0.38, 0);
    addMesh(elbow, new THREE.CapsuleGeometry(0.135, 0.22, 6, 20), shirt, [0, -0.13, 0]);
    addMesh(elbow, new THREE.CylinderGeometry(0.142, 0.142, 0.07, 24), shirtTrim, [0, -0.29, 0]);
    addMesh(elbow, new THREE.SphereGeometry(0.145, 24, 18), skin, [0, -0.41, 0], [0, 0, 0], [0.95, 1.05, 0.8]);
    addMesh(elbow, new THREE.CapsuleGeometry(0.045, 0.08, 4, 12), skin, [side * -0.12, -0.38, 0.03], [0, 0, side * -0.7]);
    return { shoulder, elbow, side };
  });

  const legs = [-1, 1].map(side => {
    const hip = addGroup(group, side * 0.23, -0.76, 0);
    addMesh(hip, new THREE.CapsuleGeometry(0.19, 0.24, 6, 20), trousers, [0, -0.15, 0]);
    const knee = addGroup(hip, 0, -0.36, 0);
    addMesh(knee, new THREE.CapsuleGeometry(0.17, 0.2, 6, 20), trousers, [0, -0.14, 0]);
    addMesh(knee, new RoundedBoxGeometry(0.33, 0.2, 0.5, 5, 0.09), white, [0, -0.4, 0.08]);
    addMesh(knee, new RoundedBoxGeometry(0.35, 0.07, 0.52, 4, 0.03), red, [0, -0.5, 0.08]);
    return { hip, knee, side };
  });

  const assembly = new Assembly(group, 41, 2.1);

  // Extras worn in single scenes. Added after the assembly, so they never scatter with the body.
  const helmet = addMesh(head, new THREE.SphereGeometry(1.24, 40, 28), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uStrength: { value: 0 } },
    vertexShader: 'varying vec3 vNormal_, vView; void main() { vec4 at = modelViewMatrix * vec4(position, 1.0); vNormal_ = normalize(normalMatrix * normal); vView = normalize(-at.xyz); gl_Position = projectionMatrix * at; }',
    fragmentShader: 'uniform float uStrength; varying vec3 vNormal_, vView; void main() { float edge = pow(1.0 - abs(dot(normalize(vNormal_), normalize(vView))), 2.6); float shine = smoothstep(0.93, 0.99, dot(normalize(vNormal_), normalize(vec3(-0.55, 0.6, 0.6)))); gl_FragColor = vec4(0.93, 0.96, 1.0, (edge * 0.75 + shine * 0.5 + 0.03) * uStrength); }',
  }), [0, 0.06, 0]);
  const cap = addGroup(head, 0, 0.92, -0.04);
  cap.rotation.set(-0.1, 0, -0.07);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x29222b, roughness: 0.6 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc457, roughness: 0.4 });
  addMesh(cap, new THREE.CylinderGeometry(0.6, 0.66, 0.3, 36), cloth, [0, 0, 0]);
  addMesh(cap, new RoundedBoxGeometry(1.42, 0.07, 1.42, 3, 0.03), cloth, [0, 0.18, 0], [0, Math.PI / 4, 0]);
  addMesh(cap, new THREE.SphereGeometry(0.055, 16, 12), gold, [0, 0.23, 0]);
  addMesh(cap, new THREE.CylinderGeometry(0.014, 0.014, 0.72, 8), gold, [0.34, 0.225, 0.12], [0, -0.34, Math.PI / 2]);
  const tassel = addGroup(cap, 0.68, 0.22, 0.24);
  addMesh(tassel, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8), gold, [0, -0.15, 0]);
  addMesh(tassel, new THREE.CylinderGeometry(0.025, 0.055, 0.17, 12), gold, [0, -0.37, 0]);
  const fire = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const halo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const jets = legs.map(({ knee }) => {
    const jet = addGroup(knee, 0, -0.55, 0.05);
    for (const [radius, length, material] of [[0.09, 0.62, fire], [0.17, 1, halo]] as const) {
      addMesh(jet, new THREE.ConeGeometry(radius, length, 20, 1, true), material, [0, -length / 2, 0], [Math.PI, 0, 0]).castShadow = false;
    }
    return jet;
  });

  /** Each value runs from 0 (off) to 1 (worn). */
  function wear(glass: number, graduation: number, thrust: number, time: number, glowColour: THREE.Color) {
    helmet.visible = glass > 0.01;
    (helmet.material as THREE.ShaderMaterial).uniforms.uStrength.value = glass;
    cap.visible = graduation > 0.01;
    cap.scale.setScalar(Math.max(0.001, graduation));
    cap.position.y = 0.92 + (1 - graduation) * 0.9;
    tassel.rotation.set(Math.sin(time * 1.7) * 0.12, 0, Math.sin(time * 2.1) * 0.16);
    halo.color.copy(glowColour);
    jets.forEach((jet, index) => {
      jet.visible = thrust > 0.01;
      jet.scale.set(thrust, Math.max(0.001, thrust * (0.85 + Math.sin(time * 31 + index * 2) * 0.13 + Math.sin(time * 47) * 0.08)), thrust);
    });
  }

  function apply(pose: Pose) {
    const [x, y, z, scale, turn, lean] = pose.body;
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    group.rotation.set(lean, turn, 0);
    headPivot.rotation.set(...pose.head);
    for (const { shoulder, elbow, side } of arms) {
      const [forward, outward, bend, flare] = side < 0 ? pose.armR : pose.armL;
      shoulder.rotation.set(-forward, 0, side * outward);
      elbow.rotation.set(-bend, 0, side * flare);
    }
    for (const { hip, knee, side } of legs) {
      const [forward, outward, bend] = side < 0 ? pose.legR : pose.legL;
      hip.rotation.set(-forward, side * outward, side * outward * 0.35);
      knee.rotation.set(bend, 0, 0);
    }
  }

  return { group, assembly, apply, wear, blink: (open: number) => eyes.forEach(socket => { socket.scale.y = open; }) };
}
