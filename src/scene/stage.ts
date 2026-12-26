import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createCharacter, type Pose } from './character';
import { clamp01, smooth } from './parts';
import { createContact, createDesk, createHeroProps, createMonitor, createShards, createShop, createSkills } from './props';

/** Where the scene sits above the text instead of beside it. Keep in sync with style.css. */
const STACKED = '(max-width: 699.98px), (max-width: 899.98px) and (min-height: 521px)';
/** Pixel density per quality step; step 0 also drops shadows. */
const DENSITY = [1, 1, 1.25, 1.5];
const MAX_PIXELS = 3_400_000;
const FOV = 30;
const DISTANCE = 12;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

// One entry per [data-scene] element, in page order: hero, current job, previous job, project, about, contact.
const SIDES = [1, -1, -1, 1, -1, 1];
const POSES: Pose[] = [
  { body: [0, -0.35, 0, 1.12, -0.22, 0.04], head: [0.02, 0, 0.06], armL: [0.35, 0.45, 0.7, 0], armR: [0, 2.35, 0, 0.35], legL: [0.55, 0.12, 0.85], legR: [0.05, 0.15, 0.45] },
  { body: [1.22, -0.24, 0.42, 0.8, -0.3, 0], head: [0.02, -0.2, 0], armL: [0.45, 0.25, 0.7, 0], armR: [0.35, 1.25, 0.2, 0.2], legL: [1.5, 0.1, 1.45], legR: [1.5, 0.1, 1.2] },
  { body: [1.22, -0.24, 0.42, 0.8, -0.1, 0], head: [0.04, 0.1, -0.08], armL: [0, 2.2, 0, 0.45], armR: [0.45, 0.25, 0.7, 0], legL: [1.5, 0.1, 1.2], legR: [1.5, 0.1, 1.45] },
  { body: [1.38, -0.72, 0.9, 0.74, -0.25, 0], head: [-0.05, -0.25, 0], armL: [-0.1, 0.55, 0.9, -0.5], armR: [0.25, 1.75, 0.1, 0.15], legL: [0, 0.12, 0.02], legR: [0, 0.12, 0.02] },
  { body: [0, -0.15, 0, 0.84, 0.12, 0], head: [0.02, 0.08, 0], armL: [0.5, 0.75, 0.6, 0.5], armR: [0.5, 0.75, 0.6, 0.5], legL: [1.35, 0.75, 2.2], legR: [1.35, 0.75, 2.2] },
  { body: [0.05, -0.29, 0, 0.98, -0.15, 0], head: [0.02, 0, -0.06], armL: [0, 2.35, 0, 0.35], armR: [0.95, 0.12, 0.55, 0], legL: [0, 0.1, 0], legR: [0, 0.1, 0] },
];
const MONITOR = [
  { at: [-0.72, 0.16, -0.25], scale: 1, turn: 0.14 },
  { at: [-0.7, 0.4, -0.2], scale: 1.32, turn: 0.2 },
];

function mixPose(from: Pose, to: Pose, amount: number): Pose {
  const mixed: Record<string, number[]> = {};
  for (const key of Object.keys(from) as (keyof Pose)[]) mixed[key] = from[key].map((value, index) => THREE.MathUtils.lerp(value, to[key][index], amount));
  return mixed as Pose;
}

/** 1 while the scroll is inside [from, to], easing to 0 within 0.55 of a scene either side. */
const presence = (progress: number, from: number, to = from) => smooth(1 - Math.max(from - progress, progress - to, 0) / 0.55);

export function createStage(canvas: HTMLCanvasElement, glow: HTMLElement, still: boolean) {
  const stacked = window.matchMedia(STACKED);
  const compact = window.innerWidth < 900;
  // Throws when WebGL is unavailable; the caller shows the photo-based layout instead.
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !compact;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0, DISTANCE);
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  generator.dispose();

  const key = new THREE.DirectionalLight(0xfff0e8, 2.3);
  key.position.set(-3, 5, 7);
  key.castShadow = !compact;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -6;
  key.shadow.camera.right = key.shadow.camera.top = 6;
  key.shadow.normalBias = 0.04;
  key.shadow.radius = 5;
  const rimLeft = new THREE.DirectionalLight(0xff5f7d, 3.4);
  rimLeft.position.set(-6, 3, -5);
  const rimRight = new THREE.DirectionalLight(0xff9fb0, 3);
  rimRight.position.set(6, 2, -4);
  scene.add(key, rimLeft, rimRight);

  const root = new THREE.Group();
  scene.add(root);
  const character = createCharacter();
  const hero = createHeroProps();
  const desk = createDesk();
  const monitor = createMonitor(() => { if (still) frame(0); });
  const shop = createShop();
  const skills = createSkills();
  const contact = createContact();
  const shards = createShards(compact ? 36 : 80);
  root.add(character.group, hero.assembly.group, desk.group, monitor.assembly.group, shop.group, skills.assembly.group, contact.assembly.group, shards.mesh);

  let ranges: { start: number; end: number }[] = [];
  let layout = { x: 0, y: 0, scale: 1 };
  let width = 0;
  let height = 0;
  let quality = DENSITY.length - 1;

  const density = () => Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2, DENSITY[quality], Math.sqrt(MAX_PIXELS / (width * height)));

  function measure() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (!nextWidth || !nextHeight) return;
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth;
      height = nextHeight;
      renderer.setPixelRatio(density());
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const unit = VIEW_HEIGHT / height;
    const header = document.querySelector('.header')?.clientHeight ?? 72;
    if (stacked.matches) {
      const band = window.innerHeight * 0.46 - header;
      layout = { x: 0, y: (height / 2 - header - band / 2) * unit + 0.02, scale: Math.min((band * unit) / 4.95, (width * unit) / 4.7) };
    } else {
      const x = Math.min(width * 0.235, 330);
      const room = (width / 2 - x) * unit;
      const tall = (height - header) * unit;
      // Fit the widest act (the project) to the window edge, and keep short windows clear of the footer.
      layout = { x: x * unit, y: 0.2 - (header / 2) * unit, scale: Math.min(1, room / 2.72, tall / (height < 700 ? 6.6 : 5.5)) };
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    ranges = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map(element => {
      const { top, height: tall } = element.getBoundingClientRect();
      const start = Math.min(max, Math.max(0, top + window.scrollY - header - 1));
      return { start, end: Math.max(start, Math.min(max, top + window.scrollY + tall - window.innerHeight)) };
    });
  }

  function scrollTarget() {
    const y = window.scrollY;
    for (let index = 0; index < ranges.length - 1; index += 1) {
      if (y <= ranges[index].end) return index;
      if (y < ranges[index + 1].start) return index + (y - ranges[index].end) / (ranges[index + 1].start - ranges[index].end);
    }
    return Math.max(0, ranges.length - 1);
  }

  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  let progress = 0;
  let time = 0;
  let hop = 0;
  let typed = 0;
  let file = -1;
  let shownScene = -1;

  function frame(delta: number) {
    if (!width || !ranges.length) return;
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-delta * speed));
    time += still ? 0 : delta;
    const position = scrollTarget();
    const target = still ? Math.round(position) : position;
    // Without the animated hand-over, fade the still scene while text scrolls across it.
    if (still) canvas.style.opacity = String(1 - 0.88 * smooth(Math.abs(position - target), 0.12, 0.35));
    progress += (target - progress) * ease(7);
    pointer.easedX += (pointer.x - pointer.easedX) * ease(5);
    pointer.easedY += (pointer.y - pointer.easedY) * ease(5);

    const from = THREE.MathUtils.clamp(Math.floor(progress), 0, POSES.length - 2);
    const step = smooth(progress - from, 0.18, 0.82);
    const travel = Math.sin(step * Math.PI);
    // The first transition takes the character fully apart; later ones only loosen it.
    const burst = travel * (from === 0 ? 0.85 : from === 1 ? 0 : 0.34);

    const side = THREE.MathUtils.lerp(SIDES[from], SIDES[from + 1], step);
    root.position.set(layout.x * side, layout.y, travel * (from === 0 ? -4.6 : from === 1 ? 0 : -2.2));
    root.scale.setScalar(layout.scale);
    root.rotation.set(pointer.easedY * 0.05, pointer.easedX * 0.12, 0);

    const pose = mixPose(POSES[from], POSES[from + 1], step);
    const floating = presence(progress, 0) + presence(progress, 4);
    pose.body[1] += Math.sin(time * 1.5) * 0.07 * floating + Math.sin(clamp01(hop) * Math.PI) * 0.4;
    pose.body[4] += from === 1 ? 0 : step * Math.PI * 2;
    pose.head[0] += pointer.easedY * 0.22 + Math.sin(time * 1.5) * 0.02;
    pose.head[1] += pointer.easedX * 0.45;
    pose.armR[3] += Math.sin(time * 5.5) * 0.3 * presence(progress, 0);
    pose.armL[3] += Math.sin(time * 5.5) * 0.3 * (presence(progress, 5) + presence(progress, 2));
    const swing = Math.sin(time * 2) * 0.16 * presence(progress, 1, 2);
    pose.legL[2] += swing;
    pose.legR[2] -= swing;
    character.apply(pose);
    character.assembly.set(burst);
    character.blink(!still && time % 3.8 > 3.66 ? 0.12 : 1);
    hop = hop > 0 ? hop - delta * 1.8 : 0;
    shards.set(burst, time);
    shards.mesh.position.set(pose.body[0], pose.body[1] + 0.3, 0);

    const atHero = presence(progress, 0);
    hero.assembly.set(1 - atHero, atHero);
    hero.ring.rotation.z = time * 0.1;
    hero.floats.forEach((tile, index) => {
      tile.rotation.set(Math.sin(time + index * 2) * 0.16, Math.cos(time * 0.8 + index) * 0.32, index ? 0.16 : -0.14);
      tile.position.y = (index ? 1.35 : -1.05) + Math.sin(time * 1.2 + index * 2) * 0.09;
    });

    const atDesk = presence(progress, 1, 2);
    desk.set(1 - atDesk, atDesk);
    const atMonitor = presence(progress, 1, 3);
    const enlarge = smooth(progress, 2.2, 2.85);
    const [small, large] = MONITOR;
    monitor.assembly.set(1 - atMonitor, atMonitor);
    monitor.assembly.group.position.set(...small.at.map((value, axis) => THREE.MathUtils.lerp(value, large.at[axis], enlarge)) as [number, number, number]);
    monitor.assembly.group.scale.setScalar(THREE.MathUtils.lerp(small.scale, large.scale, enlarge));
    monitor.assembly.group.rotation.y = THREE.MathUtils.lerp(small.turn, large.turn, enlarge);
    monitor.stand.scale.setScalar(Math.max(0.001, 1 - enlarge));
    if (atMonitor > 0) {
      const nextFile = progress > 1.5 ? 1 : 0;
      if (nextFile !== file) { file = nextFile; typed = 0; }
      typed = still ? 1 : Math.min(1, typed + (atMonitor > 0.8 ? delta * 0.4 : 0));
      monitor.draw(file, typed, smooth(progress, 2.4, 2.8));
    }

    const atShop = presence(progress, 3);
    shop.set(1 - atShop, atShop);
    const atSkills = presence(progress, 4);
    skills.assembly.set(1 - atSkills, atSkills);
    if (atSkills > 0) skills.spin(time * 0.16 + progress * 1.4, time);
    const atContact = presence(progress, 5);
    contact.assembly.set(1 - atContact, atContact);
    contact.letter.position.y = -0.32 + Math.sin(time * 1.6) * 0.05;

    const centreX = width / 2 + (root.position.x / VIEW_HEIGHT) * height;
    const centreY = height / 2 - (root.position.y / VIEW_HEIGHT) * height;
    glow.style.transform = `translate3d(${centreX.toFixed(1)}px,${centreY.toFixed(1)}px,0) translate(-50%,-50%)`;
    const current = Math.round(progress);
    if (current !== shownScene) { shownScene = current; glow.dataset.at = String(current); }
    renderer.render(scene, camera);
  }

  // Step down only when the graphics hardware stays slow; loading and one-off stalls don't count.
  let settled = 0;
  let sampled = 0;
  let frames = 0;
  let slowRuns = 0;
  function watchSpeed(delta: number) {
    settled += delta;
    if (!quality || settled < 3 || delta > 0.1) return;
    sampled += delta;
    frames += 1;
    if (frames < 90) return;
    slowRuns = sampled / frames > 1 / 45 ? slowRuns + 1 : 0;
    sampled = frames = 0;
    if (slowRuns < 2) return;
    slowRuns = 0;
    const before = density();
    do quality -= 1; while (quality && density() >= before);
    if (quality) {
      renderer.setPixelRatio(density());
      renderer.setSize(width, height, false);
    } else key.castShadow = false;
  }

  /** Upload every scene to the GPU up front, so none of them stalls the first scroll. */
  async function warmUp() {
    const hidden: THREE.Object3D[] = [];
    scene.traverse(object => { if (!object.visible) { hidden.push(object); object.visible = true; } });
    await renderer.compileAsync(scene, camera).catch(() => { /* Compiled on first use instead. */ });
    if (disposed) return;
    renderer.render(scene, camera);
    hidden.forEach(object => { object.visible = false; });
  }

  let disposed = false;
  let request = 0;
  let before = 0;
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    const delta = Math.max(0, (now - before) / 1000);
    watchSpeed(delta);
    frame(Math.min(0.05, delta));
    before = now;
  };
  const drawStill = () => frame(0);
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const chest = new THREE.Vector3();
  const onClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('a,button,p,h1,h2,h3,li')) return;
    character.group.getWorldPosition(chest).project(camera);
    const x = ((chest.x + 1) / 2) * width;
    const y = ((1 - chest.y) / 2) * height;
    if (Math.hypot(event.clientX - x, event.clientY - y) < height * 0.24 * layout.scale && hop <= 0) hop = 1;
  };
  const onVisibility = () => {
    cancelAnimationFrame(request);
    if (document.hidden) return;
    before = performance.now();
    request = requestAnimationFrame(loop);
  };
  const observer = new ResizeObserver(() => { measure(); if (still) drawStill(); });
  observer.observe(canvas);
  observer.observe(document.body);
  measure();
  progress = Math.round(scrollTarget());
  if (still) {
    window.addEventListener('scroll', drawStill, { passive: true });
    drawStill();
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('click', onClick);
    void warmUp().then(() => {
      if (disposed) return;
      document.addEventListener('visibilitychange', onVisibility);
      onVisibility();
    });
  }

  return () => {
    disposed = true;
    cancelAnimationFrame(request);
    observer.disconnect();
    window.removeEventListener('scroll', drawStill);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) {
        material.map?.dispose();
        material.dispose();
      }
    });
    environment.dispose();
    renderer.dispose();
  };
}
