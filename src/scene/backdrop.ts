import * as THREE from 'three';
import { seeded } from './parts';

/** Keeps the hex value as written: these shaders output display colours directly. */
export const raw = (hex: number) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);

const FULL_SCREEN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';

const CLOUDS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uAspect, uDrift;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 5; i++) { sum += size * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; size *= 0.5; }
    return sum;
  }
  void main() {
    vec2 p = vUv * vec2(uAspect, 1.0) * 2.1 + vec2(uTime * 0.012, uDrift);
    vec2 bend = vec2(fbm(p + uTime * 0.03), fbm(p + 5.2 - uTime * 0.025));
    float body = fbm(p + 2.4 * bend);
    float wisps = 1.0 - abs(2.0 * fbm(p * 1.4 + 3.1 * bend + 9.0) - 1.0);
    gl_FragColor = vec4(smoothstep(0.28, 0.78, body), pow(wisps, 7.0), 0.0, 1.0);
  }
`;

const SKY = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uClouds;
  uniform vec3 uTint, uAccent, uPaper;
  uniform vec2 uCentre;
  uniform float uAspect, uLight, uFlight, uPlanet, uPlanetTop, uTime;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main() {
    vec2 p = vUv * vec2(uAspect, 1.0);
    vec2 centre = uCentre * vec2(uAspect, 1.0);
    vec2 cloud = texture2D(uClouds, vUv).rg;
    float away = distance(p, centre);
    float near = exp(-away * away * 3.2);

    vec3 dark = vec3(0.016, 0.012, 0.018) + uTint * (cloud.x * (near * 0.72 + 0.035) + near * 0.1) + uAccent * cloud.y * near * 0.3;
    vec3 light = mix(uPaper, mix(uTint, uPaper, 0.35), cloud.x * near * 0.42 + near * 0.08);
    light = mix(light, uAccent, cloud.y * near * 0.12);
    vec3 colour = mix(dark, light, uLight);

    // A planet's horizon under the character's feet.
    if (uPlanet > 0.001) {
      float radius = 1.7;
      float top = uPlanetTop - (1.0 - uPlanet) * 0.45;
      vec2 q = p - vec2(centre.x, top - radius);
      float edge = length(q) - radius;
      vec3 ground = mix(vec3(0.012, 0.008, 0.014) + uTint * 0.12 * smoothstep(-0.3, 0.0, edge), mix(uPaper, uTint, 0.16), uLight);
      vec2 grid = vec2(atan(q.x, q.y) * 150.0, edge * 190.0 / (0.6 - edge));
      float city = step(0.86, hash(floor(grid))) * smoothstep(0.42, 0.2, length(fract(grid) - 0.5));
      city *= smoothstep(-0.34, -0.05, edge) * (0.35 + 0.65 * hash(floor(grid / 6.0))) * smoothstep(0.75, 0.1, abs(q.x));
      ground += (mix(uAccent, vec3(1.0), 0.3) - ground) * city * 0.6;
      float inside = smoothstep(0.0015, -0.0015, edge);
      colour = mix(colour, ground, inside * uPlanet);
      float facing = exp(-pow(q.x - 0.24, 2.0) * 2.6);
      float air = (exp(-max(edge, 0.0) * 20.0) * (1.0 - inside) + exp(edge * 42.0) * inside) * facing;
      vec3 rim = mix(uTint, uAccent, 0.45);
      colour = mix(colour, rim, clamp(air * 0.62 * uPlanet, 0.0, 1.0));
      colour = mix(colour, mix(vec3(1.0), rim, uLight), exp(-abs(edge) * 420.0) * facing * uPlanet);
      // Sunrise on the rim.
      vec2 sun = q - normalize(vec2(0.24, radius)) * radius;
      float flare = exp(-dot(sun, sun) * 900.0) + 0.5 * exp(-dot(sun, sun) * 90.0) + 0.35 * exp(-abs(sun.y) * 260.0) * exp(-abs(sun.x) * 9.0);
      colour = mix(colour, vec3(1.0, 0.95, 0.92), clamp(flare * uPlanet * (1.0 - uLight * 0.45), 0.0, 1.0));
    }

    if (uFlight > 0.001) {
      float out_ = distance(p, vec2(uAspect, 1.0) * 0.5);
      vec3 tunnel = mix(uTint, uAccent, 0.12) * mix(0.14, 0.72, smoothstep(0.08, 0.95, out_)) * (0.72 + cloud.x * 0.5) + uAccent * exp(-out_ * out_ * 14.0) * 0.26;
      colour = mix(colour, tunnel, uFlight);
    }
    // Dither, so the dark gradients don't band.
    colour += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
    gl_FragColor = vec4(colour, 1.0);
  }
`;

export type Mood = {
  tint: THREE.Color; accent: THREE.Color; light: number; flight: number; planet: number; planetTop: number;
  /** Character position on screen, 0 to 1 from the bottom left. */
  x: number; y: number;
  /** Total distance travelled through the story, for parallax. */
  progress: number; time: number;
};

/** Drifting nebula, stars and a planet, recoloured for every scene. */
export function createBackdrop(starCount: number) {
  const plane = new THREE.PlaneGeometry(2, 2);
  const camera = new THREE.Camera();
  // Clouds are soft, so they are drawn small and stretched.
  const target = new THREE.WebGLRenderTarget(288, 162, { depthBuffer: false });
  const clouds = new THREE.ShaderMaterial({
    vertexShader: FULL_SCREEN, fragmentShader: CLOUDS, depthTest: false, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uDrift: { value: 0 } },
  });
  const cloudScene = new THREE.Scene();
  const cloudPlane = new THREE.Mesh(plane, clouds);
  cloudPlane.frustumCulled = false;
  cloudScene.add(cloudPlane);

  const sky = new THREE.ShaderMaterial({
    vertexShader: FULL_SCREEN, fragmentShader: SKY, depthTest: false, depthWrite: false,
    uniforms: {
      uClouds: { value: target.texture }, uTint: { value: raw(0) }, uAccent: { value: raw(0) }, uPaper: { value: raw(0xf8f5f4) },
      uCentre: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uLight: { value: 0 }, uFlight: { value: 0 },
      uPlanet: { value: 0 }, uPlanetTop: { value: 0 }, uTime: { value: 0 },
    },
  });
  const group = new THREE.Group();
  const skyPlane = new THREE.Mesh(plane, sky);
  skyPlane.frustumCulled = false;
  skyPlane.renderOrder = -100;
  group.add(skyPlane);

  const random = seeded(83);
  const places = new Float32Array(starCount * 3);
  const looks = new Float32Array(starCount * 2);
  for (let index = 0; index < starCount; index += 1) {
    places.set([random(), random(), random()], index * 3);
    looks.set([random(), random()], index * 2);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  starGeometry.setAttribute('look', new THREE.BufferAttribute(looks, 2));
  const stars = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDrift: { value: 0 }, uSize: { value: 1 }, uColour: { value: raw(0xffffff) }, uStrength: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec2 look;
      uniform float uTime, uDrift, uSize;
      varying float vAlpha;
      void main() {
        float depth = 0.25 + position.z;
        vec2 place = vec2(position.x + uTime * 0.0012 * depth, position.y + uDrift * depth);
        gl_Position = vec4(fract(place) * 2.1 - 1.05, 0.999, 1.0);
        gl_PointSize = uSize * (1.2 + pow(look.x, 9.0) * 3.2) * (0.6 + depth * 0.5);
        vAlpha = (0.25 + 0.75 * look.x) * (0.65 + 0.35 * sin(uTime * (0.6 + look.y * 1.8) + look.y * 40.0));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      uniform float uStrength;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColour, vAlpha * uStrength * smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)));
      }`,
  });
  const starField = new THREE.Points(starGeometry, stars);
  starField.frustumCulled = false;
  starField.renderOrder = -90;
  group.add(starField);

  let drawn = false;
  return {
    group,
    resize(width: number, height: number, density: number) {
      sky.uniforms.uAspect.value = clouds.uniforms.uAspect.value = width / height;
      stars.uniforms.uSize.value = density * 1.25;
    },
    set(mood: Mood) {
      const { uniforms } = sky;
      uniforms.uTint.value.copy(mood.tint);
      uniforms.uAccent.value.copy(mood.accent);
      uniforms.uCentre.value.set(mood.x, mood.y);
      uniforms.uLight.value = mood.light;
      uniforms.uFlight.value = mood.flight;
      uniforms.uPlanet.value = mood.planet;
      uniforms.uPlanetTop.value = mood.planetTop;
      clouds.uniforms.uTime.value = stars.uniforms.uTime.value = mood.time;
      clouds.uniforms.uDrift.value = mood.progress * -0.55;
      stars.uniforms.uDrift.value = mood.progress * 0.34;
      stars.uniforms.uColour.value.setRGB(1, 1, 1).lerp(mood.tint, mood.light);
      stars.uniforms.uStrength.value = (1 - mood.light * 0.55) * (1 - mood.flight);
    },
    /** Call before the main render. */
    draw(renderer: THREE.WebGLRenderer) {
      // The clouds drift slowly enough to be redrawn every other frame.
      drawn = !drawn;
      if (!drawn) return;
      renderer.setRenderTarget(target);
      renderer.render(cloudScene, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      plane.dispose();
      starGeometry.dispose();
      for (const material of [clouds, sky, stars]) material.dispose();
      target.dispose();
    },
  };
}
