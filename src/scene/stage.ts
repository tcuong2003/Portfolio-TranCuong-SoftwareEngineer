import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createBackdrop, raw } from './backdrop';
import { createCharacter, type Pose } from './character';
import { clamp01, smooth } from './parts';
import { createContact, createDesk, createHeroProps, createMonitor, createShards, createShop, createSkills } from './props';
import { createWarp } from './warp';

/** Where the scene sits above the text instead of beside it. Keep in sync with style.css. */
const STACKED = '(max-width: 699.98px), (max-width: 899.98px) and (min-height: 521px)';
/** Pixel density per quality step; step 0 also drops shadows. */
const DENSITY = [1, 1, 1.25, 1.5];
const MAX_PIXELS = 3_400_000;
const FOV = 30;
const DISTANCE = 12;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

// One entry per [data-scene] element, in page order: hero, current job, previous job, project, about, skills, contact.
const SIDES = [1, -1, 1, -1, 1, -1, 1];
const POSES: Pose[] = [
  { body: [0, -0.35, 0, 1.12, -0.22, 0.04], head: [0.02, 0, 0.06], armL: [0.35, 0.45, 0.7, 0], armR: [0, 2.35, 0, 0.35], legL: [0.55, 0.12, 0.85], legR: [0.05, 0.15, 0.45] },
  { body: [0, -0.18, 0.2, 0.84, 0.12, 0.05], head: [0.02, 0.05, -0.04], armL: [0.1, 0.62, 0.35, 0.1], armR: [0.1, 0.62, 0.35, 0.1], legL: [0.2, 0.14, 0.4], legR: [0.05, 0.14, 0.3] },
  { body: [0, -0.18, 0.2, 0.84, -0.12, 0.05], head: [0.02, -0.05, 0.06], armL: [0.1, 0.62, 0.35, 0.1], armR: [0, 2.3, 0, 0.35], legL: [0.05, 0.14, 0.3], legR: [0.2, 0.14, 0.4] },
  { body: [1.38, -0.72, 0.9, 0.74, -0.25, 0], head: [-0.05, -0.25, 0], armL: [-0.1, 0.55, 0.9, -0.5], armR: [0.25, 1.75, 0.1, 0.15], legL: [0, 0.12, 0.02], legR: [0, 0.12, 0.02] },
  { body: [1.22, -0.24, 0.42, 0.8, -0.3, 0], head: [0.02, -0.2, 0], armL: [0.45, 0.25, 0.7, 0], armR: [0.35, 1.25, 0.2, 0.2], legL: [1.5, 0.1, 1.45], legR: [1.5, 0.1, 1.2] },
  { body: [0, -0.15, 0, 0.84, 0.12, 0], head: [0.02, 0.08, 0], armL: [0.5, 0.75, 0.6, 0.5], armR: [0.5, 0.75, 0.6, 0.5], legL: [1.35, 0.75, 2.2], legR: [1.35, 0.75, 2.2] },
  { body: [0.05, -0.29, 0, 0.98, -0.15, 0], head: [0.02, 0, -0.06], armL: [0, 2.35, 0, 0.35], armR: [0.95, 0.12, 0.55, 0], legL: [0, 0.1, 0], legR: [0, 0.1, 0] },
];
/** Flying away from the camera, between the two jobs. */
const FLYING: Pose = { body: [0, 0.1, 0, 0.72, 0, -0.85], head: [-0.45, 0, 0], armL: [-0.35, 0.62, 0.15, 0], armR: [-0.35, 0.62, 0.15, 0], legL: [-0.1, 0.16, 0.5], legR: [0.1, 0.16, 0.25] };
/** Nebula colours per scene: [main, highlight]. */
const COLOURS = ([
  [0xb8143c, 0xff7a6b], [0x1c5fe0, 0x4cc8ff], [0xd9601a, 0xffc05c], [0x8f22c4, 0xff66b8], [0x0c8a80, 0x5fe8bd], [0x3a3fe0, 0x9a78ff], [0xb8143c, 0xff7a6b],
] as const).map(pair => pair.map(raw));
/** Passed through mid-flight, so blue turns to orange without going grey. */
const FLIGHT_COLOURS = [0xa224c8, 0xff74c4].map(raw);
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

export function createStage(canvas: HTMLCanvasElement, hint: HTMLElement, still: boolean) {
  const stacked = window.matchMedia(STACKED);
  const compact = window.innerWidth < 900;
  // Throws when WebGL is unavailable; the caller shows the photo-based layout instead.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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
  const backdrop = createBackdrop(compact ? 160 : 340);
  const warp = createWarp(compact ? 230 : 420);
  const shockwave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 8, 120), new THREE.MeshBasicMaterial({ color: 0xffd9de, transparent: true, depthWrite: false, toneMapped: false }));
  shockwave.rotation.x = Math.PI / 2 - 0.16;
  scene.add(backdrop.group, warp.group);
  root.add(character.group, hero.assembly.group, desk.group, monitor.assembly.group, shop.group, skills.assembly.group, contact.assembly.group, shards.mesh, shockwave);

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
      backdrop.resize(width, height, density());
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
      layout = { x: x * unit, y: 0.3 - (header / 2) * unit, scale: Math.min(1, room / 2.72, tall / (height < 700 ? 6.6 : 5.85)) };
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
  /** Turning the character by hand: it follows the drag, then swings back. */
  const drag = { id: -1, from: 0, moved: 0, target: 0, turn: 0 };
  const tint = raw(0);
  const accent = raw(0);
  const isLight = () => (document.documentElement.dataset.theme === 'light' ? 1 : 0);
  let light: number = isLight();
  let progress = 0;
  let time = 0;
  let hop = 0;
  let typed = 0;
  let travelled = 0;
  /** Seconds since the first frame; the character builds itself during the first two. */
  let age = still ? 99 : 0;
  let flying = false;
  /** Stays false until the shaders are compiled. */
  let ready = still;

  function paint(from: number, step: number) {
    [tint, accent].forEach((colour, index) => {
      if (from === 1) {
        const [start, end] = step < 0.5 ? [COLOURS[1][index], FLIGHT_COLOURS[index]] : [FLIGHT_COLOURS[index], COLOURS[2][index]];
        colour.copy(start).lerp(end, step < 0.5 ? step * 2 : step * 2 - 1);
      } else colour.copy(COLOURS[from][index]).lerp(COLOURS[from + 1][index], step);
    });
    rimLeft.color.copy(accent).convertSRGBToLinear();
    rimRight.color.copy(accent).lerp(tint, 0.3).convertSRGBToLinear();
  }

  function frame(delta: number) {
    if (!width || !ranges.length) return;
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-delta * speed));
    time += still ? 0 : delta;
    age += delta;
    light += (isLight() - light) * ease(6);
    const position = scrollTarget();
    const target = still ? Math.round(position) : position;
    // Without the animated hand-over, fade the still scene while text scrolls across it.
    if (still) canvas.style.opacity = String(1 - 0.88 * smooth(Math.abs(position - target), 0.12, 0.35));
    const before_ = progress;
    progress += (target - progress) * ease(7);
    pointer.easedX += (pointer.x - pointer.easedX) * ease(5);
    pointer.easedY += (pointer.y - pointer.easedY) * ease(5);
    if (drag.id < 0) drag.target *= Math.exp(-delta * 1.6);
    drag.turn += (drag.target - drag.turn) * ease(9);

    const from = THREE.MathUtils.clamp(Math.floor(progress), 0, POSES.length - 2);
    const along = progress - from;
    const step = smooth(along, 0.18, 0.82);
    const travel = Math.sin(step * Math.PI);
    // Between the two jobs the portal swallows the character and opens into a tunnel.
    const launch = from === 1 ? smooth(along, 0.06, 0.28) : 0;
    const landing = from === 1 ? smooth(along, 0.76, 0.95) : 0;
    const flight = launch * (1 - landing);
    if (flying !== flight > 0.35) {
      flying = !flying;
      document.documentElement.classList.toggle('in-flight', flying);
    }
    paint(from, from === 1 ? along : step);

    // Opening: the pieces fly in and lock together, then a ring of light rolls out.
    const built = 1 - (1 - clamp01((age - 0.15) / 1.75)) ** 3;
    const burst = Math.max(0, 1 - built * 1.002);
    const wave = clamp01((age - 1.7) / 1.3);
    shockwave.visible = wave > 0 && wave < 1;
    shockwave.position.set(POSES[from].body[0], -2.05, 0);
    shockwave.scale.setScalar(0.3 + (1 - (1 - wave) ** 2) * 3.1);
    shockwave.material.opacity = (1 - wave) * 0.9;

    const side = THREE.MathUtils.lerp(SIDES[from], SIDES[from + 1], step) * (1 - flight);
    root.position.set(layout.x * side, THREE.MathUtils.lerp(layout.y, 0, flight), from === 1 ? 0 : travel * -2.6);
    root.scale.setScalar(THREE.MathUtils.lerp(layout.scale, Math.min(1, camera.aspect * 0.95), flight));
    root.rotation.set(pointer.easedY * 0.05 * (1 - flight), pointer.easedX * 0.12 * (1 - flight), 0);

    const pose = mixPose(mixPose(POSES[from], POSES[from + 1], step), FLYING, flight);
    const floating = presence(progress, 0, 2) + presence(progress, 5);
    pose.body[1] += Math.sin(time * 1.5) * 0.07 * floating + Math.sin(clamp01(hop) * Math.PI) * 0.4;
    pose.body[4] += (launch + landing) * Math.PI + drag.turn;
    pose.head[0] += pointer.easedY * 0.22 * (1 - flight) + Math.sin(time * 1.5) * 0.02;
    pose.head[1] += pointer.easedX * 0.45 * (1 - flight);
    // Drift between scenes: look down, let the limbs trail.
    if (from !== 1) {
      pose.body[5] += travel * 0.16;
      pose.head[0] += travel * 0.12;
      for (const arm of [pose.armL, pose.armR]) arm[1] += travel * 0.35;
      for (const leg of [pose.legL, pose.legR]) leg[2] += travel * 0.35;
    }
    pose.body[0] += (pointer.easedX * 1.15 + Math.sin(time * 1.1) * 0.12) * flight;
    pose.body[1] += (-pointer.easedY * 0.7 + Math.sin(time * 1.7) * 0.1) * flight;
    pose.armR[3] += Math.sin(time * 5.5) * 0.3 * (presence(progress, 0) + presence(progress, 2)) * (1 - flight);
    pose.armL[3] += Math.sin(time * 5.5) * 0.3 * presence(progress, 6);
    const swing = Math.sin(time * 2) * 0.16 * presence(progress, 4);
    pose.legL[2] += swing;
    pose.legR[2] -= swing;
    character.apply(pose);
    character.group.rotation.z = -(pointer.easedX * 0.4 + Math.sin(time * 1.1) * 0.1) * flight;
    character.assembly.set(burst);
    character.blink(age < 1.75 ? 0.08 : !still && time % 3.8 > 3.66 ? 0.12 : 1);
    character.wear(smooth(launch, 0, 0.6) * (1 - landing), smooth(presence(progress, 4), 0.35, 1), flight, time, accent);
    hop = hop > 0 ? hop - delta * 1.8 : 0;
    shards.set(burst * 0.9, time);
    shards.mesh.position.set(pose.body[0], pose.body[1] + 0.3, 0);

    const atHero = presence(progress, 0);
    hero.assembly.set(Math.max(1 - atHero, burst), atHero);
    hero.circle(time);
    hero.ring.rotation.z = time * 0.1;
    hero.floats.forEach((tile, index) => {
      tile.rotation.set(Math.sin(time + index * 2) * 0.16, Math.cos(time * 0.8 + index) * 0.32, index ? 0.16 : -0.14);
      tile.position.y = (index ? 1.35 : -1.05) + Math.sin(time * 1.2 + index * 2) * 0.09;
    });

    const atMonitor = presence(progress, 3, 4);
    const enlarge = 1 - smooth(progress, 3.15, 3.85);
    const [small, large] = MONITOR;
    monitor.assembly.set(1 - atMonitor, atMonitor);
    monitor.assembly.group.position.set(...small.at.map((value, axis) => THREE.MathUtils.lerp(value, large.at[axis], enlarge)) as [number, number, number]);
    monitor.assembly.group.scale.setScalar(THREE.MathUtils.lerp(small.scale, large.scale, enlarge));
    monitor.assembly.group.rotation.y = THREE.MathUtils.lerp(small.turn, large.turn, enlarge);
    monitor.stand.scale.setScalar(Math.max(0.001, 1 - enlarge));
    if (atMonitor > 0) {
      typed = still ? 1 : progress < 3.5 ? 0 : Math.min(1, typed + (progress > 3.75 ? delta * 0.4 : 0));
      monitor.draw(typed, smooth(progress, 2.5, 2.9) * (1 - smooth(progress, 3.15, 3.55)));
    }
    const atShop = presence(progress, 3);
    shop.set(1 - atShop, atShop);
    const atDesk = presence(progress, 4);
    desk.set(1 - atDesk, atDesk);
    const atSkills = presence(progress, 5);
    skills.assembly.set(1 - atSkills, atSkills);
    if (atSkills > 0) skills.spin(time * 0.16 + progress * 1.4, time);
    const atContact = presence(progress, 6);
    contact.assembly.set(1 - atContact, atContact);
    contact.shine(time, smooth(atContact, 0.6, 1));
    contact.letter.position.y = -0.32 + Math.sin(time * 1.6) * 0.05;

    travelled += delta * (1.4 + flight * 11) + Math.abs(progress - before_) * 26 * flight;
    const scale = root.scale.x;
    warp.set({
      strength: smooth(presence(progress, 1, 2), 0.25, 1), flight, travel: travelled, time, light, tint, accent,
      scale: THREE.MathUtils.lerp(scale, 1, flight), x: root.position.x, y: root.position.y + 0.12 * scale,
    });
    const atX = 0.5 + root.position.x / (VIEW_HEIGHT * camera.aspect);
    const feet = 0.5 + (layout.y - 2.08 * layout.scale) / VIEW_HEIGHT;
    backdrop.set({ tint, accent, light, flight, planet: atHero, planetTop: feet, x: atX, y: 0.5 + root.position.y / VIEW_HEIGHT, progress, time });
    hint.style.transform = `translate3d(${(atX * width).toFixed(1)}px,${((1 - feet) * height + 24).toFixed(1)}px,0) translateX(-50%)`;
    hint.style.opacity = String(Math.round(smooth(atHero, 0.8, 1) * smooth(age, 2.4, 3.2) * 100) / 100);
    if (ready) {
      backdrop.draw(renderer);
      renderer.render(scene, camera);
    }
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
      backdrop.resize(width, height, density());
    } else key.castShadow = false;
  }

  /** Upload every scene to the GPU up front, so none of them stalls the first scroll. */
  async function warmUp() {
    frame(0);
    const hidden: THREE.Object3D[] = [];
    scene.traverse(object => { if (!object.visible) { hidden.push(object); object.visible = true; } });
    await renderer.compileAsync(scene, camera).catch(() => { /* Compiled on first use instead. */ });
    if (disposed) return;
    backdrop.draw(renderer);
    renderer.render(scene, camera);
    ready = true;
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
  /** True when the pointer is on the character and not on something readable or clickable. */
  const touches = (event: MouseEvent) => {
    if (flying || !(event.target instanceof Element) || event.target.closest('a,button,p,h1,h2,h3,li,.header,.hud')) return false;
    character.group.getWorldPosition(chest).project(camera);
    return Math.hypot(event.clientX - ((chest.x + 1) / 2) * width, event.clientY - ((1 - chest.y) / 2) * height) < height * 0.3 * layout.scale;
  };
  const onDown = (event: PointerEvent) => {
    drag.moved = 0;
    if (event.button || !touches(event)) return;
    drag.id = event.pointerId;
    drag.from = event.clientX - drag.target * 110;
    document.documentElement.classList.add('is-dragging');
  };
  const onDrag = (event: PointerEvent) => {
    if (event.pointerId !== drag.id) return;
    const turn = (event.clientX - drag.from) / 110;
    drag.moved += Math.abs(turn - drag.target);
    drag.target = turn;
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== drag.id) return;
    drag.id = -1;
    // Swing back the short way round.
    const turns = Math.round(drag.target / (Math.PI * 2)) * Math.PI * 2;
    drag.target -= turns;
    drag.turn -= turns;
    document.documentElement.classList.remove('is-dragging');
  };
  const onClick = (event: MouseEvent) => {
    if (drag.moved < 0.08 && hop <= 0 && touches(event)) hop = 1;
  };
  const onVisibility = () => {
    cancelAnimationFrame(request);
    if (document.hidden) return;
    before = performance.now();
    request = requestAnimationFrame(loop);
  };
  const observer = new ResizeObserver(() => { measure(); if (still) drawStill(); });
  observer.observe(canvas);
  const themes = new MutationObserver(() => { if (still) frame(0); });
  themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  observer.observe(document.body);
  measure();
  progress = Math.round(scrollTarget());
  if (still) {
    window.addEventListener('scroll', drawStill, { passive: true });
    drawStill();
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onDrag, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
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
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onDrag);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    themes.disconnect();
    document.documentElement.classList.remove('in-flight', 'is-dragging');
    backdrop.dispose();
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
