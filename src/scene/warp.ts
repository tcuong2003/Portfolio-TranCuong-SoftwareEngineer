import * as THREE from 'three';
import { seeded } from './parts';

const SEGMENTS = 26;
const RING_SEGMENTS = 144;

/** A flat strip: position.x runs 0 to 1 along it, position.y is the side, -1 or 1. */
function strip(segments: number, seeds: Float32Array) {
  const geometry = new THREE.InstancedBufferGeometry();
  const points: number[] = [];
  const index: number[] = [];
  for (let step = 0; step <= segments; step += 1) {
    points.push(step / segments, -1, 0, step / segments, 1, 0);
    if (step < segments) index.push(step * 2, step * 2 + 1, step * 2 + 2, step * 2 + 2, step * 2 + 1, step * 2 + 3);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.setIndex(index);
  geometry.instanceCount = seeds.length / 4;
  return geometry;
}

const TUNNEL = /* glsl */ `
  attribute vec4 seed;
  uniform float uFront, uTravel, uFlight, uTime, uScale, uCamera;
  uniform vec2 uCentre;
  varying float vAlpha, vSide, vCore;
  const float LENGTH = 34.0;
  const float RADIUS = 2.2;
  // The portal narrows into a funnel; in flight it opens into a straight tunnel.
  float funnel(float depth) { return mix(max(0.12, 1.0 - depth * 0.14), 1.0, uFlight); }
  float fade(float depth) { return exp(-max(depth, 0.0) * mix(0.42, 0.075, uFlight)); }
  // Slide towards the camera's axis with depth, so every point keeps the same vanishing point.
  vec3 place(vec2 around, float z) { return vec3(around * uScale + uCentre * (uCamera - z) / uCamera, z); }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uTint, uAccent;
  uniform float uStrength, uDeep;
  varying float vAlpha, vSide, vCore;
  void main() {
    float d = vSide * vSide;
    float core = exp(-d * vCore);
    float halo = exp(-d * 5.0) * (1.0 - d);
    vec3 hot = mix(mix(uAccent, vec3(1.0), 0.82), uTint * 0.8, uDeep);
    float alpha = clamp((core + halo * 0.55) * vAlpha, 0.0, 1.0) * uStrength;
    gl_FragColor = vec4(mix(mix(uTint, uAccent, 0.45), hot, core), alpha);
  }
`;

/** Rings of light and speed lines: a portal around the character that opens into a tunnel. */
export function createWarp(lineCount: number) {
  const random = seeded(211);
  const seeds = (count: number) => Float32Array.from({ length: count * 4 }, () => random());
  const uniforms = {
    uFront: { value: 0 }, uTravel: { value: 0 }, uFlight: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 }, uCamera: { value: 12 },
    uCentre: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() },
    uStrength: { value: 0 }, uDeep: { value: 0 },
  };
  const material = (vertexShader: string) => new THREE.ShaderMaterial({
    uniforms, vertexShader: TUNNEL + vertexShader, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });

  const lines = new THREE.Mesh(strip(SEGMENTS, seeds(lineCount)), material(/* glsl */ `
    void main() {
      // One line in eight is a long, faint thread that ties the rings together.
      float thread = step(0.875, seed.y);
      float length_ = mix(0.9 + seed.y * 2.2, 9.0, thread) * mix(0.55, 1.0, uFlight);
      float z = uFront - LENGTH + mod(seed.x * LENGTH + uTravel * (0.75 + seed.y * 0.5), LENGTH) - position.x * length_;
      float depth = uFront - z;
      float angle = seed.z * 6.2832 + z * mix(0.16, 0.34, thread) + 0.26 * sin(z * 0.62 + seed.x * 30.0) + uTime * 0.05;
      float radius = RADIUS * mix(0.72 + seed.w * 0.62, 0.95, thread) * funnel(depth);
      vec2 out_ = vec2(cos(angle), sin(angle));
      float wide = mix(0.022 + seed.w * 0.024, 0.075, thread) * mix(1.0, 1.25, uFlight) * (1.0 + max(depth, 0.0) * 0.07);
      vec3 at = place(out_ * radius + vec2(-out_.y, out_.x) * position.y * wide, z);
      vAlpha = fade(depth) * smoothstep(0.0, 0.7, depth) * mix(1.25 * (1.0 - position.x * 0.8), 0.6, thread);
      vSide = position.y;
      vCore = mix(3.5, 34.0, thread);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    }`));

  const rings = new THREE.Mesh(strip(RING_SEGMENTS, seeds(11)), material(/* glsl */ `
    void main() {
      // The first ring stays around the character; the rest rush past.
      float held = step(float(gl_InstanceID), 0.5);
      float z = mix(uFront - LENGTH + mod(seed.x * LENGTH + uTravel, LENGTH), -0.35, held);
      float depth = max(uFront - z, 0.0) * (1.0 - held);
      float angle = position.x * 6.2832;
      float wave = 0.065 * sin(angle * 3.0 + seed.y * 6.0 + uTime * 0.8) + 0.045 * sin(angle * 5.0 - uTime * 1.1 + seed.z * 6.0) + 0.02 * sin(angle * 9.0 + uTime * 1.7);
      float radius = RADIUS * (0.94 + wave + (seed.w - 0.5) * 0.12 * (1.0 - held)) * funnel(depth) + position.y * mix(0.4, 0.55, uFlight);
      vAlpha = mix(fade(depth) * mix(0.6, 1.2, uFlight) * smoothstep(0.0, 1.2, uFront - z), mix(1.0, 0.7, uFlight), held);
      vAlpha *= 0.72 + 0.28 * sin(angle * 2.0 + uTime * 1.3 + seed.y * 9.0);
      vSide = position.y;
      vCore = 70.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(place(vec2(cos(angle), sin(angle)) * radius, z), 1.0);
    }`));

  const group = new THREE.Group();
  for (const mesh of [lines, rings]) {
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return {
    group,
    set(state: { strength: number; flight: number; travel: number; time: number; scale: number; x: number; y: number; light: number; tint: THREE.Color; accent: THREE.Color }) {
      group.visible = state.strength > 0.004;
      if (!group.visible) return;
      uniforms.uStrength.value = state.strength;
      uniforms.uFlight.value = state.flight;
      uniforms.uFront.value = 0.5 + state.flight * 11.2;
      uniforms.uTravel.value = state.travel;
      uniforms.uTime.value = state.time;
      uniforms.uScale.value = state.scale;
      uniforms.uCentre.value.set(state.x, state.y);
      uniforms.uDeep.value = state.light * (1 - state.flight);
      uniforms.uTint.value.copy(state.tint);
      uniforms.uAccent.value.copy(state.accent);
    },
  };
}
