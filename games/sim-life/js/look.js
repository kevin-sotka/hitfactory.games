// How everything looks: textures made in code, soft edges, sky, light, trees and grass. Shared by every stage.
// A color can name a texture after a bar: '#c96b4f|brick'. Without one, USUAL below decides.
import * as THREE from 'three';

// ---- textures ----
const N = 256;
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// Noise that repeats every fx by fy cells, so the texture tiles.
function noise(u, v, fx, fy, s) {
  const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const g = (m, n) => hash(((m % fx) + fx) % fx, ((n % fy) + fy) % fy, s);
  return (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q;
}
const cloudy = (u, v, f, s) => noise(u, v, f, f, s) * 0.5 + noise(u, v, f * 2, f * 2, s + 1) * 0.27 + noise(u, v, f * 4, f * 4, s + 2) * 0.15 + noise(u, v, f * 8, f * 8, s + 3) * 0.08;
const seam = (x, w) => Math.min(1, Math.min(x, 1 - x) / w);      // 0 at the edges of a cell, 1 inside
// Each gives [height, shade, roughness] for a spot on the tile. Shade 0.5 leaves the color alone.
const DRAW = {
  paint: (u, v) => { const n = cloudy(u, v, 6, 1); return [n * 0.25, 0.47 + n * 0.06, 0.55 + n * 0.1]; },
  plaster: (u, v) => { const n = cloudy(u, v, 10, 4); return [n, 0.47 + n * 0.07, 0.85]; },
  concrete: (u, v) => { const n = cloudy(u, v, 5, 7), s = hash(u * N | 0, v * N | 0, 3), e = Math.min(seam(u, 0.012), seam(v, 0.012)); return [n * 0.6 + s * 0.15 + e * 0.5, (0.36 + n * 0.22 + (s - 0.5) * 0.08) * (0.7 + 0.3 * e), 0.9]; },
  asphalt: (u, v) => { const n = cloudy(u, v, 4, 9), s = noise(u, v, 90, 90, 5); return [s, 0.32 + s * 0.24 + n * 0.12, 0.95 - s * 0.15]; },
  grass: (u, v) => { const a = noise(u, v, 70, 16, 11), b = noise(u, v, 18, 64, 12), n = cloudy(u, v, 4, 13); return [Math.max(a, b), 0.2 + Math.max(a, b) * 0.33 + n * 0.17, 0.95]; },
  brick: (u, v) => { const r = v * 6, row = Math.floor(r), c = u * 3 + (row % 2) * 0.5, col = Math.floor(c) % 3, e = Math.min(seam(c - Math.floor(c), 0.045), seam(r - row, 0.1)), t = hash(col, row, 21), n = cloudy(u, v, 12, 22); return [e * 0.8 + n * 0.3, e > 0.6 ? 0.32 + t * 0.2 + n * 0.14 : 0.62 + n * 0.1, 0.9]; },
  wood: (u, v) => { const p = v * 4, k = Math.floor(p), e = seam(p - k, 0.035), t = hash(k, 1, 31), g = noise(u + t, v, 5, 80, 32), g2 = noise(u + t, v, 3, 24, 33); return [e * 0.6 + g * 0.3, (0.34 + t * 0.1 + g * 0.12 + g2 * 0.1) * (0.55 + 0.45 * e), 0.5 + g * 0.2]; },
  tile: (u, v) => { const x = u * 2, y = v * 2, i = Math.floor(x), j = Math.floor(y), e = Math.min(seam(x - i, 0.018), seam(y - j, 0.018)), s = noise(u, v, 60, 60, 41), n = cloudy(u, v, 5, 42); return [e * 0.5, (((i + j) % 2 ? 0.45 : 0.5) + (s - 0.5) * 0.05 + (n - 0.5) * 0.06) * (0.72 + 0.28 * e), 0.2 + n * 0.2 + (1 - e) * 0.5]; },
  siding: (u, v) => { const r = v * 5, k = r - Math.floor(r), n = noise(u, v, 4, 60, 51); return [k * 0.9 + n * 0.06, (0.44 + n * 0.08) * (k > 0.93 || k < 0.05 ? 0.68 : 1), 0.7]; },
  shingle: (u, v) => { const r = v * 6, row = Math.floor(r), c = u * 5 + (row % 2) * 0.5, k = r - row, e = seam(c - Math.floor(c), 0.05), t = hash(Math.floor(c) % 5, row, 61), n = cloudy(u, v, 12, 62); return [(1 - k) * 0.6 * e + n * 0.2, (0.33 + t * 0.2 + n * 0.1) * (k < 0.1 ? 0.62 : 1) * (0.75 + 0.25 * e), 0.95]; },
  leaf: (u, v) => { const n = noise(u, v, 26, 26, 71), m = noise(u, v, 48, 48, 72), c = cloudy(u, v, 5, 73); return [n * 0.7 + m * 0.5, 0.16 + n * 0.28 + m * 0.18 + c * 0.14, 0.85]; },
  bark: (u, v) => { const n = noise(u, v, 26, 5, 81), m = noise(u, v, 60, 12, 82); return [n + m * 0.4, 0.28 + n * 0.28 + m * 0.1, 0.95]; },
  cloth: (u, v) => { const a = Math.sin(u * Math.PI * 128), b = Math.sin(v * Math.PI * 128), n = cloudy(u, v, 5, 91); return [(a * b) * 0.3 + n * 0.5, 0.42 + a * b * 0.03 + n * 0.14, 0.95]; },
  skin: (u, v) => { const n = cloudy(u, v, 5, 95); return [n * 0.12, 0.47 + n * 0.06, 0.55]; },
  rock: (u, v) => { const n = cloudy(u, v, 4, 97), m = Math.abs(noise(u, v, 7, 7, 98) - 0.5) * 2; return [n + m * 0.7, 0.26 + n * 0.28 + m * 0.18, 0.9]; },
  metal: (u, v) => { const n = noise(u, v, 3, 110, 99); return [n * 0.2, 0.44 + n * 0.12, 0.3 + n * 0.15]; },
  gloss: (u, v) => { const n = cloudy(u, v, 4, 101); return [0, 0.49 + n * 0.02, 0.22]; },
  glass: (u, v) => { const n = noise(u, v, 2, 2, 103); return [0, 0.36 + v * 0.2 + n * 0.08, 0.06]; },
  pillow: (u, v) => { const n = cloudy(u, v, 3, 105), m = noise(u, v, 14, 14, 106); return [n + m * 0.25, 0.4 + n * 0.2, 0.26 + n * 0.18]; },
};
// size: metres per tile. bump: how deep. edge: how soft the corners look. drift: big light and dark patches.
const KINDS = {
  paint: { size: 3, bump: 0.5, edge: 0.07 }, plaster: { size: 3.2, bump: 0.9, edge: 0.05, drift: 0.1 }, concrete: { size: 3, bump: 1.6, edge: 0.09, drift: 0.3 },
  asphalt: { size: 2.6, bump: 1.4, edge: 0.03, drift: 0.45 }, grass: { size: 2.4, bump: 2.6, edge: 0.05, drift: 0.8 }, brick: { size: 2.4, bump: 3, edge: 0.04, drift: 0.3 },
  wood: { size: 2, bump: 1.4, edge: 0.05, drift: 0.2 }, tile: { size: 2.4, bump: 0.9, edge: 0.05, drift: 0.1 }, siding: { size: 1.8, bump: 3, edge: 0.04, drift: 0.1 },
  shingle: { size: 2.4, bump: 3, edge: 0.05, drift: 0.3 }, leaf: { size: 2.6, bump: 4, edge: 0, drift: 0.4 }, bark: { size: 1.4, bump: 3, edge: 0.05 },
  cloth: { size: 0.8, bump: 1, edge: 0 }, skin: { size: 1.4, bump: 0.4, edge: 0 }, rock: { size: 3, bump: 3.2, edge: 0.14, drift: 0.3 },
  metal: { size: 1.6, bump: 0.4, edge: 0.04, metal: 0.55 }, gloss: { size: 2, bump: 0, edge: 0.1 }, glass: { size: 3, bump: 0, edge: 0.03, metal: 0.25 },
  pillow: { size: 4, bump: 1.6, edge: 0.32, drift: 0.2 },
};
const textures = new Map();
function texture(kind) {
  if (textures.has(kind)) return textures.get(kind);
  const h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), bump = KINDS[kind].bump;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [a, b, c] = DRAW[kind]((i + 0.5) / N, (j + 0.5) / N), k = j * N + i;
    h[k] = a; d[k * 4 + 2] = Math.max(0, Math.min(255, b * 255)); d[k * 4 + 3] = c * 255;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, dx = h[j * N + ((i + 1) % N)] - h[j * N + ((i + N - 1) % N)], dy = h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i];
    d[k * 4] = Math.max(0, Math.min(255, 128 - dx * bump * 127)); d[k * 4 + 1] = Math.max(0, Math.min(255, 128 - dy * bump * 127));
  }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  textures.set(kind, t);
  return t;
}

// ---- materials ----
const USUAL = {
  grass: '#79c25a', asphalt: '#555c66 #474d57', brick: '#b5593c #c96b4f', concrete: '#cfc9bd #d9d2c5 #b9b2a4 #e9e4da #b9c6d2 #a9b7c4 #c9d5de',
  plaster: '#f3ead8 #f0ead9 #f4f6f8', wood: '#d9a35c #c79a62 #6b4a35 #7a5230 #8a5a35 #c9a86a #e8c07a #6b5a45', leaf: '#4f9a45', bark: '#80583a',
  tile: '#d9cbb0 #cfd8dd #d8c5c0 #dcd3c0 #d5dde3 #efe6d2', siding: '#a9d3e8 #f6d79b #f3b7b0 #cfe3a5 #e7cdf0', shingle: '#7a4b3a #c4553d #4a5d8a #8a5a2b #5b4a8a',
  glass: '#bfe6ff', rock: '#b99a6b #c4a677 #ad8d5f', gloss: '#f2b21b #26313d #e23b3b', metal: '#8d97a3 #2d5a3f',
};
const usual = new Map(Object.entries(USUAL).flatMap(([k, list]) => list.split(' ').map((c) => [c, k])));

const VERT = `#include <begin_vertex>
  mat4 lm = modelMatrix;
  #ifdef USE_INSTANCING
    lm = lm * instanceMatrix;
  #endif
  vec3 sc = vec3(length(lm[0].xyz), length(lm[1].xyz), length(lm[2].xyz));
  vBox = position * sc; vHalf = 0.5 * sc; vLN = normal;
  vAx = normalize((viewMatrix * vec4(lm[0].xyz, 0.0)).xyz); vAy = normalize((viewMatrix * vec4(lm[1].xyz, 0.0)).xyz); vAz = normalize((viewMatrix * vec4(lm[2].xyz, 0.0)).xyz);`;
const VARY = 'varying vec3 vBox, vHalf, vLN, vAx, vAy, vAz;\n';
const FRAG = `#include <color_fragment>
  vec3 an = abs(vLN); vec2 tuv; vec3 tT, tB;
  if (an.y > an.x && an.y > an.z) { tuv = vBox.xz; tT = vAx; tB = vAz; } else if (an.x > an.z) { tuv = vBox.zy; tT = vAz; tB = vAy; } else { tuv = vBox.xy; tT = vAx; tB = vAy; }
  vec4 tx = texture2D(uTex, tuv / uInfo.x);
  float shade = tx.b * 2.0 * mix(1.0, texture2D(uTex, tuv / (uInfo.x * 9.3) + 0.37).b * 2.0, uInfo.z);
  vec3 bend = vec3(0.0);
  #ifdef BOXY
    vec3 gap = vHalf - abs(vBox), rr = min(vec3(uInfo.y), vHalf * 0.6) + 1e-4;
    vec3 kk = clamp(1.0 - gap / rr, 0.0, 1.0) * (1.0 - step(0.5, an)) * clamp(rr / (fwidth(vBox) * 1.5 + 1e-5), 0.0, 1.0);
    bend = (vAx * sign(vBox.x) * kk.x + vAy * sign(vBox.y) * kk.y + vAz * sign(vBox.z) * kk.z) * 0.9;
    shade *= 1.0 + 0.1 * max(kk.x, max(kk.y, kk.z));
    // Dirt and shade gather at the foot of tall things.
    if (an.y < 0.5) shade *= mix(1.0, mix(0.62, 1.0, smoothstep(0.0, 1.6, vBox.y + vHalf.y)), smoothstep(0.4, 1.4, vHalf.y));
  #endif
  diffuseColor.rgb *= shade;`;
const mats = new Map();
function make(key, boxy) {
  const id = key + (boxy ? '#box' : '');
  if (mats.has(id)) return mats.get(id);
  const [color, named] = key.split('|'), kind = named ?? usual.get(color) ?? 'paint', k = KINDS[kind];
  const m = new THREE.MeshStandardMaterial({ color, metalness: k.metal ?? 0, roughness: 1 });
  m.userData.keep = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTex = { value: texture(kind) }; s.uniforms.uInfo = { value: new THREE.Vector4(k.size, k.edge || 1e-4, k.drift ?? 0, 0) };
    s.vertexShader = VARY + s.vertexShader.replace('#include <begin_vertex>', VERT);
    s.fragmentShader = `${boxy ? '#define BOXY\n' : ''}uniform sampler2D uTex; uniform vec4 uInfo;\n${VARY}` + s.fragmentShader
      .replace('#include <color_fragment>', FRAG)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor *= tx.a;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (tT * (tx.r - 0.502) + tB * (tx.g - 0.502)) * 2.0 + bend);');
  };
  m.customProgramCacheKey = () => (boxy ? 'look-box' : 'look-plain');
  mats.set(id, m);
  return m;
}
export const mat = (key) => make(key, true);        // for the unit box below
export const plain = (key) => make(key, false);     // for every other shape
export const unit = new THREE.BoxGeometry(1, 1, 1);
unit.userData.keep = true;

// ---- sky and light ----
const SCENES = {
  day: { top: '#1f7fe6', low: '#aee0fb', fog: '#b4dff5', near: 50, far: 125, sun: '#ffe6b8', power: 3.7, up: '#dcecff', down: '#b59a62', fill: 0.85, env: 0.5, clouds: 1 },
  town: { top: '#1f7fe6', low: '#b4e2fa', fog: '#b9e0f2', near: 100, far: 330, sun: '#ffe6b8', power: 3.7, up: '#cfe6ff', down: '#7f9660', fill: 0.75, env: 0.5, clouds: 1 },
  womb: { top: '#8c2743', low: '#ffb08f', fog: '#e0657a', near: 16, far: 84, sun: '#ffe2c4', power: 2.4, up: '#ffd0c4', down: '#c2528e', fill: 2.5, env: 0.55, clouds: 0 },
  ward: { top: '#17264f', low: '#5d74ad', fog: '#5a70a6', near: 34, far: 100, sun: '#ffe2b4', power: 3.1, up: '#d5defc', down: '#8d8590', fill: 1.35, env: 0.45, clouds: 0.35 },
  home: { top: '#5aa9e6', low: '#fff0d2', fog: '#f8e6cc', near: 40, far: 120, sun: '#ffe9c4', power: 3.3, up: '#fff3df', down: '#b98d6a', fill: 0.8, env: 0.5, clouds: 1 },
};
const SUN = new THREE.Vector3(0.42, 0.78, -0.46).normalize();
let puffs;
function cloudMap() {
  if (puffs) return puffs;
  const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = cloudy(i / N, j / N, 4, 200); d.fill(n * 255, (j * N + i) * 4, (j * N + i) * 4 + 4); }
  puffs = new THREE.DataTexture(d, N, N); puffs.wrapS = puffs.wrapT = THREE.RepeatWrapping; puffs.magFilter = THREE.LinearFilter; puffs.minFilter = THREE.LinearMipmapLinearFilter; puffs.generateMipmaps = true; puffs.needsUpdate = true;
  return puffs;
}
export function setUp(renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
}
export function makeLook(scene, renderer, { box = 24, far = 90, map = 2048 } = {}) {
  setUp(renderer);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(map, map); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0003;
  Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, sunDir: { value: SUN }, amount: { value: 1 }, t: { value: 0 }, map: { value: cloudMap() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p; }',
    fragmentShader: `varying vec3 vD; uniform vec3 top, low, warm, sunDir; uniform float amount, t; uniform sampler2D map;
      void main() {
        vec3 d = normalize(vD); float h = max(d.y, 0.0);
        vec3 c = mix(low, top, pow(smoothstep(0.0, 0.6, h), 0.55));
        float s = max(dot(d, sunDir), 0.0); c += warm * (pow(s, 6.0) * 0.12 + pow(s, 180.0) * 0.5);
        vec2 q = d.xz / (h + 0.22) * 0.13 + vec2(t * 0.0016, 0.0);
        float n = texture2D(map, q).r * 0.62 + texture2D(map, q * 2.7 + 0.3).r * 0.38, m = smoothstep(0.47, 0.66, n) * smoothstep(0.0, 0.1, h) * amount;
        float thick = smoothstep(0.5, 0.8, n);
        c = mix(c, mix(vec3(1.0), vec3(0.78, 0.84, 0.93), thick), m * 0.92);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -1000;
  scene.add(hemi, sun, sun.target, dome);
  scene.fog = new THREE.Fog('#fff', 1, 2);
  const pm = new THREE.PMREMGenerator(renderer), envs = {}, away = SUN.clone().multiplyScalar(far * 0.5);
  let now = '';
  const texel = (box * 2) / map, right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right), at = new THREE.Vector3();
  return {
    sun, hemi, dome,
    set(name) {
      if (name === now) return;
      now = name; const s = SCENES[name];
      u.top.value.set(s.top); u.low.value.set(s.low); u.warm.value.set(s.sun); u.amount.value = s.clouds;
      scene.fog.color.set(s.fog); scene.fog.near = s.near; scene.fog.far = s.far;
      sun.color.set(s.sun); sun.intensity = s.power; hemi.color.set(s.up); hemi.groundColor.set(s.down); hemi.intensity = s.fill;
      if (!envs[name]) {
        const sc = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), new THREE.ShaderMaterial({ uniforms: { a: { value: u.top.value.clone() }, b: { value: u.low.value.clone() }, c: { value: new THREE.Color(s.down) }, s: { value: SUN } }, side: THREE.BackSide,
          vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'varying vec3 vD; uniform vec3 a, b, c, s; void main() { vec3 d = normalize(vD); vec3 k = d.y > 0.0 ? mix(b, a, sqrt(d.y)) : mix(b * 0.7, c * 0.6, min(1.0, -d.y * 4.0)); k += pow(max(dot(d, s), 0.0), 60.0) * 5.0; gl_FragColor = vec4(k, 1.0); }' }));
        sc.add(ball); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; envs[name] = pm.fromScene(sc, 0, 0.1, 20).texture; renderer.toneMapping = tm;
        ball.geometry.dispose(); ball.material.dispose();
      }
      scene.environment = envs[name]; scene.environmentIntensity = s.env;
    },
    // Keeps the shadows round the player. Moves in whole shadow pixels so the edges don't crawl.
    // front: light from in front, for scenes that look back at a face.
    follow(x, y, z, t = 0, front = false) {
      u.t.value = t;
      if (front) { sun.target.position.set(x, y, z); sun.position.set(x - SUN.x * far * 0.35, y + SUN.y * far * 0.5, z + far * 0.38); return; }
      at.set(x, y, z);
      const a = at.dot(right), b = at.dot(up);
      at.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
      sun.target.position.copy(at); sun.position.copy(at).add(away);
    },
  };
}

// ---- trees and grass ----
function lump(blobs) {        // a leafy bunch of round shapes
  const pos = [], nor = [], v = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [x, y, z, r] of blobs) {
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); c.copy(v);
      const k = 1 + 0.13 * Math.sin(v.x * 9 + x * 5) * Math.sin(v.y * 8 + r) * Math.sin(v.z * 9 + z * 3) + 0.05 * Math.sin(v.x * 21 + v.y * 17 + v.z * 19);
      v.multiplyScalar(r * k); pos.push(v.x + x, v.y * 0.86 + y, v.z + z); nor.push(c.x, c.y, c.z);
    }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.userData.keep = true;
  return g;
}
let leafy, trunky;
export const leaves = () => (leafy ??= lump([[0, 0, 0, 1.55], [1.15, -0.45, 0.3, 1], [-1.05, -0.35, -0.4, 1.1], [0.2, -0.4, 1.1, 0.95], [-0.1, 1.05, -0.1, 1.05], [0.1, -0.5, -1.1, 0.9]]));
export const trunk = () => { if (!trunky) { trunky = new THREE.CylinderGeometry(0.22, 0.42, 1, 9); trunky.userData.keep = true; } return trunky; };
let blade, bloom, bladeMat, bloomMat;
// Tufts of grass with a few flowers. spots: [x, y, z] each.
export function meadow(parent, spots, flowers = 0.12) {
  if (!blade) {
    const pos = [], nor = [], col = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.05 + (i % 4) * 0.055, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.34 + (i * 7 % 5) * 0.07, w = 0.035, lx = Math.cos(a) * 0.14, lz = Math.sin(a) * 0.14;
      pos.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x + lx, h, z + lz);
      for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
      col.push(0.8, 0.85, 0.7, 0.8, 0.85, 0.7, 1.35, 1.35, 1);
    }
    blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); blade.userData.keep = true;
    bladeMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: 0.9 }); bloom = new THREE.IcosahedronGeometry(0.09, 1); bloom.userData.keep = true; bloomMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  }
  const o = new THREE.Object3D(), tint = new THREE.Color(), n = Math.round(spots.length * flowers);
  const g = new THREE.InstancedMesh(blade, bladeMat, spots.length), f = new THREE.InstancedMesh(bloom, bloomMat, Math.max(1, n));
  spots.forEach(([x, y, z], i) => {
    const r = hash(i, 3, 7), s = 0.9 + r * 0.9;
    o.position.set(x, y, z); o.rotation.set(0, r * 40, 0); o.scale.setScalar(s); o.updateMatrix(); g.setMatrixAt(i, o.matrix); g.setColorAt(i, tint.setHSL(0.25 + r * 0.07, 0.5, 0.36 + hash(i, 5, 9) * 0.14));
    if (i < n) { o.position.y = y + 0.42 * s; o.scale.set(1.2, 0.7, 1.2); o.updateMatrix(); f.setMatrixAt(i, o.matrix); f.setColorAt(i, tint.set(['#ffffff', '#ffd84a', '#ff7fae', '#a98bff'][i % 4])); }
  });
  g.receiveShadow = true;
  for (const m of [g, f]) { m.userData.own = true; m.computeBoundingSphere(); parent.add(m); }
  return g;
}

// ---- pictures kids drew, for the walls ----
const art = [];
export function drawing(i) {
  i %= 6;
  if (art[i]) return art[i];
  const c = document.createElement('canvas'); c.width = 256; c.height = 176;
  const g = c.getContext('2d'), line = (col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }, dot = (col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = '#fffdf4'; g.fillRect(0, 0, 256, 176);
  const ground = () => { for (let x = 12; x < 244; x += 7) line('#58b84a', 5, [x, 164], [x + 5, 146 + (x % 5) * 2]); };
  const guy = (x, col) => { line(col, 7, [x, 88], [x, 122], [x - 14, 150]); line(col, 7, [x, 122], [x + 14, 150]); line(col, 6, [x - 20, 92], [x, 102], [x + 20, 90]); dot('#ffcf9e', x, 74, 16); dot('#222', x - 5, 72, 2.5); dot('#222', x + 5, 72, 2.5); line('#d33', 3, [x - 6, 80], [x, 84], [x + 6, 80]); };
  if (i === 0) { ground(); dot('#ffc928', 216, 34, 20); for (let a = 0; a < 6.2; a += 0.7) line('#ffc928', 5, [216 + Math.cos(a) * 26, 34 + Math.sin(a) * 26], [216 + Math.cos(a) * 36, 34 + Math.sin(a) * 36]); line('#e2583b', 8, [60, 150], [60, 90], [104, 52], [148, 90], [148, 150], [60, 150]); line('#3d7be0', 7, [94, 148], [94, 114], [114, 114], [114, 148]); }
  if (i === 1) ['#e8413c', '#ff9a2e', '#ffd93b', '#54bd58', '#3f87e6', '#8c55d6'].forEach((col, k) => { g.strokeStyle = col; g.lineWidth = 11; g.beginPath(); g.arc(128, 160, 118 - k * 11, Math.PI, 0); g.stroke(); });
  if (i === 2) { ground(); guy(70, '#3d7be0'); guy(128, '#e2583b'); guy(186, '#54bd58'); }
  if (i === 3) { for (let k = 0; k < 14; k++) dot('#ffd23f', (k * 83) % 250, (k * 47) % 160, 3); g.fillStyle = '#e8edf2'; g.beginPath(); g.ellipse(128, 84, 24, 56, 0, 0, 7); g.fill(); line('#e2583b', 9, [106, 112], [84, 142], [110, 134]); line('#e2583b', 9, [150, 112], [172, 142], [146, 134]); dot('#3f87e6', 128, 72, 11); line('#ff9a2e', 12, [128, 146], [128, 166]); }
  if (i === 4) { ground(); line('#e23b3b', 26, [54, 122], [200, 122]); line('#e23b3b', 22, [92, 98], [160, 98]); dot('#222', 88, 142, 15); dot('#222', 170, 142, 15); dot('#bfe6ff', 110, 98, 9); dot('#bfe6ff', 144, 98, 9); }
  if (i === 5) { ground(); dot('#ff9a2e', 128, 94, 40); line('#ff9a2e', 14, [98, 66], [94, 40], [118, 58]); line('#ff9a2e', 14, [158, 66], [162, 40], [138, 58]); dot('#222', 114, 88, 5); dot('#222', 142, 88, 5); dot('#ff7fae', 128, 102, 5); line('#444', 3, [92, 98], [66, 92]); line('#444', 3, [164, 98], [190, 92]); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return (art[i] = new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
}
