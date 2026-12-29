import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addGroup, addMesh, Assembly, seeded } from './parts';

const matte = (color: number, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false });

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { context: canvas.getContext('2d')!, texture };
}

export function createDesk() {
  const group = new THREE.Group();
  const top = matte(0xf0dcd6, 0.55);
  const metal = matte(0x3a2c31, 0.45);
  addMesh(group, new RoundedBoxGeometry(4.3, 0.14, 1.5, 4, 0.06), top, [0, -1.07, 0]);
  addMesh(group, new RoundedBoxGeometry(4.2, 0.04, 0.03, 2, 0.012), glow(0xff5472), [0, -1.1, 0.76]);
  for (const x of [-1.7, 1.7]) {
    addMesh(group, new RoundedBoxGeometry(0.16, 1.15, 0.22, 3, 0.05), metal, [x, -1.7, 0]);
    addMesh(group, new RoundedBoxGeometry(0.3, 0.1, 1.2, 3, 0.04), metal, [x, -2.28, 0]);
  }
  // Keyboard.
  addMesh(group, new RoundedBoxGeometry(1.5, 0.07, 0.46, 3, 0.03), metal, [-0.72, -0.965, 0.45]);
  const keys: THREE.BufferGeometry[][] = [[], [], []];
  const key = new RoundedBoxGeometry(0.105, 0.05, 0.1, 2, 0.02);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 11; column += 1) {
      const accent = (row === 2 && column === 10) || (row === 0 && column === 0) ? 2 : (column === 0 || column === 10 ? 1 : 0);
      keys[accent].push(key.clone().translate(-1.35 + column * 0.126, -0.92, 0.33 + row * 0.122));
    }
  }
  [0xfff1ee, 0xffb9c3, 0xf0405f].forEach((color, index) => addMesh(group, mergeGeometries(keys[index]), matte(color, 0.4)));
  // Coffee.
  addMesh(group, new THREE.CylinderGeometry(0.15, 0.13, 0.32, 28), matte(0xf0405f, 0.35), [-1.85, -0.84, 0.35]);
  addMesh(group, new THREE.TorusGeometry(0.09, 0.025, 10, 24), matte(0xf0405f, 0.35), [-2.02, -0.84, 0.35]);
  addMesh(group, new THREE.CylinderGeometry(0.13, 0.13, 0.01, 28), matte(0x3b1d14, 0.25), [-1.85, -0.685, 0.35]);
  return new Assembly(group, 97, 2.4);
}

const CODE = [
  ['const', ' developer = {'], ['  name: ', "'Tran Cuong',"], ['  role: ', "'Software Engineer',"],
  ['  focus: ', "'Frontend',"], ['  stack: ', "['React', 'Next.js'],"], ['  city: ', "'Ho Chi Minh City',"], ['}', ''],
];

export function createMonitor(onTexture: () => void) {
  const group = new THREE.Group();
  const shell = matte(0x2b2024, 0.35);
  addMesh(group, new RoundedBoxGeometry(2.42, 1.46, 0.12, 4, 0.05), shell);
  const { context, texture } = canvasTexture(1152, 648);
  const screen = addMesh(group, new THREE.PlaneGeometry(2.28, 1.2825), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), [0, 0.015, 0.063]);
  screen.castShadow = false;
  const stand = addGroup(group);
  addMesh(stand, new RoundedBoxGeometry(0.2, 0.5, 0.1, 3, 0.03), shell, [0, -0.9, -0.05]);
  addMesh(stand, new RoundedBoxGeometry(0.85, 0.05, 0.5, 3, 0.02), shell, [0, -1.13, 0]);

  let storefront: HTMLImageElement | undefined;
  let last = '';
  const image = new Image();
  image.onload = () => { storefront = image; last = ''; onTexture(); };
  image.src = '/fashion-storefront.webp';

  /** typed: 0 to 1. shop: how far the storefront has wiped over the editor. */
  function draw(typed: number, shop: number) {
    const lines = CODE;
    const total = lines.reduce((sum, line) => sum + line[0].length + line[1].length, 0);
    let left = Math.round(total * typed);
    const wipe = Math.round(shop * 48) / 48;
    const key = `${left}:${wipe}`;
    if (key === last) return;
    last = key;
    context.fillStyle = '#1a0d12';
    context.fillRect(0, 0, 1152, 648);
    context.fillStyle = '#2c161e';
    context.fillRect(0, 0, 1152, 74);
    ['#ff6b81', '#ffc3cd', '#8b4a59'].forEach((color, index) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(44 + index * 38, 37, 11, 0, Math.PI * 2);
      context.fill();
    });
    context.font = '600 30px ui-monospace, Menlo, monospace';
    context.fillStyle = '#ffc3cd';
    context.textAlign = 'center';
    context.fillText('about.ts', 576, 48);
    context.textAlign = 'left';
    context.font = '600 40px ui-monospace, Menlo, monospace';
    let cursor: [number, number] | undefined;
    lines.forEach((line, row) => {
      const y = 148 + row * 70;
      context.fillStyle = '#7b4654';
      context.fillText(String(row + 1), 40, y);
      let x = 100;
      line.forEach((text, part) => {
        const shown = text.slice(0, Math.max(0, left));
        if (left > 0 || (left === 0 && !cursor && row + part === 0)) cursor = [x + context.measureText(shown).width, y];
        left -= text.length;
        context.fillStyle = part ? '#ffe3e6' : '#ff7e94';
        context.fillText(shown, x, y);
        x += context.measureText(text).width;
      });
    });
    if (cursor) {
      context.fillStyle = '#ff4d6d';
      context.fillRect(cursor[0] + 5, cursor[1] - 36, 18, 46);
    }
    if (storefront && wipe > 0) {
      context.save();
      context.beginPath();
      context.rect(0, 0, 1152 * wipe, 648);
      context.clip();
      context.drawImage(storefront, 0, 0, 1152, 648);
      context.restore();
    }
    texture.needsUpdate = true;
  }
  draw(0, 0);
  return { assembly: new Assembly(group, 13, 1.8), stand, draw };
}

export function createShop() {
  const group = new THREE.Group();
  const red = matte(0xf0405f, 0.45);
  const cream = matte(0xfff0ec, 0.5);
  const bag = addGroup(group, -1.75, -1.5, 0.75);
  bag.rotation.set(0.05, 0.4, -0.06);
  addMesh(bag, new RoundedBoxGeometry(0.72, 0.8, 0.34, 3, 0.04), red);
  for (const z of [-0.12, 0.12]) addMesh(bag, new THREE.TorusGeometry(0.17, 0.022, 10, 28, Math.PI), cream, [0, 0.4, z]);
  addMesh(bag, new THREE.TorusGeometry(0.12, 0.022, 10, 28, Math.PI), cream, [0, 0.02, 0.18], [0, 0, Math.PI]);
  const box = addGroup(group, -0.78, -1.66, 0.95);
  box.rotation.y = -0.35;
  addMesh(box, new RoundedBoxGeometry(0.62, 0.46, 0.5, 3, 0.03), matte(0xd9a58a, 0.7));
  addMesh(box, new THREE.BoxGeometry(0.12, 0.47, 0.51), cream);
  return new Assembly(group, 59, 2);
}

const INK = '#2a1319';
const TILES: [string, (draw: CanvasRenderingContext2D) => void][] = [
  ['#221217', draw => { // React
    draw.strokeStyle = '#62d6f5';
    draw.lineWidth = 9;
    for (const turn of [0, 1, 2]) {
      draw.beginPath();
      draw.ellipse(128, 128, 84, 32, (turn * Math.PI) / 3, 0, Math.PI * 2);
      draw.stroke();
    }
    draw.fillStyle = '#62d6f5';
    draw.beginPath();
    draw.arc(128, 128, 15, 0, Math.PI * 2);
    draw.fill();
  }],
  ['#3178c6', draw => { draw.fillStyle = '#fff'; draw.font = '700 118px "Be Vietnam Pro", sans-serif'; draw.fillText('TS', 134, 146); }],
  ['#fff5f3', draw => { draw.fillStyle = INK; draw.font = '700 158px "Be Vietnam Pro", sans-serif'; draw.fillText('N', 128, 138); }],
  ['#0e2b36', draw => { // Tailwind CSS
    draw.strokeStyle = '#3ac1f2';
    draw.lineWidth = 25;
    draw.lineCap = 'round';
    for (const [x, y] of [[74, 106], [44, 160]]) {
      draw.beginPath();
      draw.moveTo(x, y);
      draw.bezierCurveTo(x + 28, y - 52, x + 62, y - 26, x + 74, y - 8);
      draw.bezierCurveTo(x + 92, y + 16, x + 122, y + 14, x + 138, y - 20);
      draw.stroke();
    }
  }],
  ['#fff5f3', draw => { // Node.js
    draw.fillStyle = '#4c9a45';
    draw.beginPath();
    for (let corner = 0; corner < 6; corner += 1) draw.lineTo(128 + Math.sin((corner * Math.PI) / 3) * 92, 128 + Math.cos((corner * Math.PI) / 3) * 92);
    draw.fill();
    draw.fillStyle = '#fff';
    draw.font = '700 66px "Be Vietnam Pro", sans-serif';
    draw.fillText('JS', 128, 134);
  }],
  ['#1f8fe5', draw => { // Docker
    draw.fillStyle = '#fff';
    for (const [column, row] of [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 0]]) draw.fillRect(48 + column * 33, 66 + row * 33, 28, 28);
    draw.beginPath();
    draw.moveTo(34, 136);
    draw.lineTo(204, 136);
    draw.quadraticCurveTo(212, 112, 230, 118);
    draw.quadraticCurveTo(226, 148, 200, 152);
    draw.quadraticCurveTo(176, 206, 104, 204);
    draw.quadraticCurveTo(38, 200, 34, 136);
    draw.fill();
  }],
  ['#f05133', draw => { // Git
    draw.strokeStyle = draw.fillStyle = '#fff';
    draw.lineWidth = 15;
    draw.beginPath();
    draw.moveTo(92, 60);
    draw.lineTo(92, 196);
    draw.moveTo(92, 104);
    draw.lineTo(166, 150);
    draw.stroke();
    for (const [x, y] of [[92, 58], [92, 198], [168, 152]]) { draw.beginPath(); draw.arc(x, y, 22, 0, Math.PI * 2); draw.fill(); }
  }],
  ['#221217', draw => { // Figma
    const cell = (color: string, x: number, y: number, corners: number[]) => { draw.fillStyle = color; draw.beginPath(); draw.roundRect(x, y, 52, 52, corners); draw.fill(); };
    cell('#f24e1e', 76, 50, [26, 0, 0, 26]);
    cell('#ff7262', 128, 50, [0, 26, 26, 0]);
    cell('#a259ff', 76, 102, [26, 0, 0, 26]);
    cell('#1abcfe', 128, 102, [26, 26, 26, 26]);
    cell('#0acf83', 76, 154, [26, 0, 26, 26]);
  }],
];

export function createSkills() {
  const group = new THREE.Group();
  const orbit = addGroup(group);
  orbit.rotation.set(0.32, 0, 0.12);
  const line = glow(0xff6d86, 0.6);
  addMesh(orbit, new THREE.TorusGeometry(2.05, 0.012, 8, 140), line, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(orbit, new THREE.TorusGeometry(1.7, 0.008, 8, 140), glow(0xffb3bf, 0.4), [0, 0, 0], [Math.PI / 2 - 0.5, 0.4, 0]);
  const tiles = TILES.map(([background, paint]) => {
    const { context, texture } = canvasTexture(256, 256);
    context.fillStyle = background;
    context.fillRect(0, 0, 256, 256);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    paint(context);
    const tile = addGroup(group);
    addMesh(tile, new RoundedBoxGeometry(0.62, 0.62, 0.16, 4, 0.07), matte(new THREE.Color(background).getHex(), 0.4));
    addMesh(tile, new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }), [0, 0, 0.083]);
    return tile;
  });
  const point = new THREE.Vector3();
  const spin = (angle: number, time: number) => tiles.forEach((tile, index) => {
    const at = angle + (index / tiles.length) * Math.PI * 2;
    point.set(Math.cos(at) * 2.05, 0, Math.sin(at) * 2.05).applyEuler(orbit.rotation);
    tile.position.set(point.x, point.y * 1.9 + Math.sin(time + index * 1.7) * 0.06, point.z);
    tile.rotation.set(0.05, Math.cos(at) * 0.35, Math.sin(time * 0.7 + index) * 0.08);
  });
  spin(0, 0);
  return { assembly: new Assembly(group, 71, 1.6), spin };
}

export function createContact() {
  const group = new THREE.Group();
  addMesh(group, new THREE.CylinderGeometry(1.5, 1.62, 0.2, 72), matte(0x2f2025, 0.35), [0, -2.02, 0]);
  addMesh(group, new THREE.TorusGeometry(1.47, 0.026, 10, 96), glow(0xff5472), [0, -1.92, 0], [Math.PI / 2, 0, 0]);
  addMesh(group, new THREE.TorusGeometry(0.98, 0.014, 10, 96), glow(0xffb3bf), [0, -1.915, 0], [Math.PI / 2, 0, 0]);
  const letter = addGroup(group, -0.62, -0.32, 0.98);
  letter.rotation.set(-0.08, 0.22, 0.08);
  const paper = matte(0xfff3f0, 0.55);
  const seam = matte(0xe2a9b0, 0.6);
  addMesh(letter, new RoundedBoxGeometry(0.94, 0.62, 0.07, 3, 0.03), paper);
  for (const side of [-1, 1]) {
    addMesh(letter, new THREE.CapsuleGeometry(0.011, 0.54, 4, 8), seam, [side * 0.225, 0.13, 0.038], [0, 0, side * -1.02]);
    addMesh(letter, new THREE.CapsuleGeometry(0.008, 0.34, 4, 8), seam, [side * 0.29, -0.16, 0.036], [0, 0, side * 0.95]);
  }
  addMesh(letter, new THREE.SphereGeometry(0.085, 24, 16), matte(0xf0405f, 0.35), [0, -0.02, 0.04], [0, 0, 0], [1, 1, 0.4]);
  // Projector light rising from the platform.
  const assembly = new Assembly(group, 23, 1.8);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.4, 2.6, 64, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uStrength: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uTime, uStrength; void main() { float bands = 0.7 + 0.3 * sin(vUv.y * 70.0 - uTime * 3.0); float rays = 0.65 + 0.35 * sin(vUv.x * 88.0 + uTime * 0.6) * sin(vUv.x * 37.0 - uTime * 0.4); gl_FragColor = vec4(1.0, 0.42, 0.52, pow(1.0 - vUv.y, 2.2) * bands * rays * 0.42 * uStrength); }',
  }));
  beam.position.y = -0.62;
  group.add(beam);
  const shine = (time: number, strength: number) => {
    beam.visible = strength > 0.01;
    beam.material.uniforms.uTime.value = time;
    beam.material.uniforms.uStrength.value = strength;
  };
  return { assembly, letter, shine };
}

export function createHeroProps() {
  const group = new THREE.Group();
  const ring = addGroup(group, 0, -0.95, 0);
  ring.rotation.set(1.36, 0.14, 0);
  addMesh(ring, new THREE.TorusGeometry(2.02, 0.016, 10, 160), glow(0xff6d86, 0.85));
  addMesh(ring, new THREE.TorusGeometry(2.3, 0.008, 8, 160), glow(0xffb3bf, 0.4), [0, 0, 0], [0.16, 0.1, 0]);
  const floats = (['</>', '{ }'] as const).map((label, index) => {
    const { context, texture } = canvasTexture(256, 256);
    context.fillStyle = index ? '#fff0ed' : '#f0405f';
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = index ? '#c21f43' : '#fff';
    context.font = '700 100px ui-monospace, Menlo, monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, 128, 134);
    const tile = addGroup(group, index ? 1.85 : -1.75, index ? 1.35 : -1.05, index ? -0.3 : 0.7);
    addMesh(tile, new RoundedBoxGeometry(0.7, 0.7, 0.2, 4, 0.09), matte(index ? 0xfff0ed : 0xf0405f, 0.4));
    addMesh(tile, new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }), [0, 0, 0.103]);
    return tile;
  });
  addMesh(group, new THREE.SphereGeometry(0.17, 32, 24), matte(0xff7f95, 0.2), [1.9, -0.75, 0.6]);
  addMesh(group, new THREE.SphereGeometry(0.09, 24, 18), matte(0xfff0ed, 0.25), [-1.8, 1.25, 0.1]);
  // Wide orbits, with a satellite and a moon travelling along them.
  const orbits = ([[2.55, 1.25, 0.5, 0.38], [2.4, 1.05, -0.62, 0.3]] as const).map(([radius, tilt, lean, opacity]) => {
    const orbit = addGroup(group, 0, -0.1, -0.2);
    orbit.rotation.set(tilt, lean, 0);
    addMesh(orbit, new THREE.TorusGeometry(radius, 0.009, 8, 180), glow(0xffa3b2, opacity)).castShadow = false;
    return { orbit, radius };
  });
  const satellite = addGroup(orbits[0].orbit);
  addMesh(satellite, new RoundedBoxGeometry(0.17, 0.17, 0.24, 3, 0.03), matte(0xf2c06b, 0.35));
  addMesh(satellite, new THREE.ConeGeometry(0.09, 0.07, 20, 1, true), matte(0xfff5f2, 0.4), [0, 0, 0.17], [-Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    addMesh(satellite, new THREE.BoxGeometry(0.34, 0.2, 0.015), matte(0x27345f, 0.25), [side * 0.29, 0, 0]);
    addMesh(satellite, new THREE.BoxGeometry(0.012, 0.21, 0.02), matte(0xc9d3ee, 0.3), [side * 0.29, 0, 0]);
  }
  const moon = addGroup(orbits[1].orbit);
  addMesh(moon, new THREE.SphereGeometry(0.14, 28, 20), matte(0xf3e8e6, 0.55));
  const circle = (time: number) => {
    satellite.position.set(Math.cos(time * 0.34 + 0.4) * 2.55, Math.sin(time * 0.34 + 0.4) * 2.55, 0);
    satellite.rotation.set(-1.1, time * 0.4, 0.3);
    moon.position.set(Math.cos(2.4 - time * 0.27) * 2.4, Math.sin(2.4 - time * 0.27) * 2.4, 0);
  };
  circle(0);
  return { assembly: new Assembly(group, 31, 2), ring, floats, circle };
}

/** Fragments that only appear while the character is in pieces. */
export function createShards(count: number) {
  const random = seeded(7);
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.22), new THREE.MeshStandardMaterial({ roughness: 0.35 }), count);
  mesh.frustumCulled = false;
  const palette = [0xf0405f, 0xffb9c3, 0xfff0ed, 0x2b2226, 0xf1bd99].map(color => new THREE.Color(color));
  const shards = Array.from({ length: count }, (_, index) => {
    mesh.setColorAt(index, palette[index % palette.length]);
    const direction = new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    return { direction, reach: 1 + random() * 2.6, size: 0.035 + random() * 0.1, phase: random() * 6 };
  });
  const dummy = new THREE.Object3D();
  return {
    mesh,
    set(burst: number, time: number) {
      mesh.visible = burst > 0.01;
      if (!mesh.visible) return;
      shards.forEach((shard, index) => {
        dummy.position.copy(shard.direction).multiplyScalar(shard.reach * (0.25 + burst));
        dummy.rotation.set(shard.phase + burst * 4, shard.phase + time * 0.5, burst * 3);
        dummy.scale.setScalar(shard.size * burst);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
