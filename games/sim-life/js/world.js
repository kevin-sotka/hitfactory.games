// The town: ground, roads, buildings, trees, ramps, cones and stars.
import * as THREE from 'three';
import { HIGHWAY, highwayLane, onHighway } from './track.js';
import { mat as boxMat, plain as mat, unit, leaves as leafShape, trunk as trunkShape, meadow } from './look.js';

export const EDGE = 204;            // how far out the car can go
const ROADS = [-80, 0, 80];         // road centre lines, both directions
const ROAD_W = 14;

export const START = { x: 0, z: -24, h: 0 };
export const STAR_SPOTS = [
  [0, 1.4, 30], [0, 1.4, 80], [0, 1.4, -80], [80, 1.4, 0], [-80, 1.4, 0],
  [170, 1.4, 40], [-40, 1.4, -170], [40, 1.4, -62], [-40, 1.4, 40], [30, 4.6, 61],
];
// x, z = middle; the car drives up towards +z when dir is 1, towards -z when -1
export const RAMPS = [
  { x: 30, z: 48, w: 8, len: 11, tall: 2.6, dir: 1 },
  { x: -98, z: 20, w: 8, len: 11, tall: 2.6, dir: -1 },
];

export function groundHeight(x, z) {
  for (const r of RAMPS) {
    if (Math.abs(x - r.x) > r.w / 2) continue;
    const t = ((z - r.z) * r.dir) / r.len + 0.5;
    if (t >= 0 && t <= 1) return t * r.tall;
  }
  return 0;
}


function sign(text, bg, w = 9, h = 2.2) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fff'; g.font = '800 82px ui-rounded, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 68, 480);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
}

const coneGeo = new THREE.LatheGeometry([[0, 0.65], [0.09, 0.65], [0.36, -0.52], [0.6, -0.55], [0.6, -0.65], [0, -0.65]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 20);
function putCones(scene, spots) {
  return spots.map(([x, z]) => {
    const mesh = new THREE.Mesh(coneGeo, mat('#ff6b2c|gloss'));
    mesh.position.set(x, 0.65, z); mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, x, z, v: null };
  });
}

// Learning to drive: a circular track in a field, marked with orange cones.
export const LAP = { r: 34, half: 8, gates: 8 };      // r: the middle of the track, half: how far it is from there to the cones
export function buildPractice(scene) {
  const circles = [], o = new THREE.Object3D();
  const disc = (geo, color, y) => { const m = new THREE.Mesh(geo, mat(color)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  const { r, half } = LAP;
  disc(new THREE.PlaneGeometry(700, 700), '#79c25a', 0);
  disc(new THREE.RingGeometry(r - half - 1.2, r + half + 1.2, 96), '#555c66', 0.04);
  for (const e of [r - half + 0.9, r + half - 0.9]) disc(new THREE.RingGeometry(e - 0.12, e + 0.12, 96), '#ffffff', 0.07);
  for (let i = 0; i < 24; i++) {                      // dashes down the middle
    const a = i / 24 * Math.PI * 2, d = disc(new THREE.PlaneGeometry(0.35, 3), '#ffe27a', 0.07);
    d.position.x = Math.sin(a) * r; d.position.z = Math.cos(a) * r; d.rotation.z = a + Math.PI / 2;
  }
  for (let i = 0; i < 14; i++) for (const k of [0, 1]) if ((i + k) % 2) {      // the checkered line
    const d = disc(new THREE.PlaneGeometry(1.05, 1.05), '#ffffff', 0.09); d.position.x = -r - 6.8 + i * 1.05; d.position.z = k * 1.05;
  }
  const spots = [];
  for (const [e, n] of [[r - half, 30], [r + half, 48]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; spots.push([Math.sin(a) * e, Math.cos(a) * e]); }
  const cones = putCones(scene, spots);

  const gate = new THREE.Group(); gate.position.set(-r, 0, 0.5); scene.add(gate);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(unit, boxMat('#8d97a3')); p.scale.set(0.6, 8, 0.6); p.position.set(s * (half + 1.8), 4, 0); p.castShadow = true; gate.add(p);
    circles.push({ x: -r + s * (half + 1.8), z: 0.5, r: 0.5 });
  }
  for (const s of [-1, 1]) { const b = sign('DRIVING SCHOOL', '#24508f', 16, 2.8); b.position.set(0, 7.4, s * 0.35); b.rotation.y = s < 0 ? Math.PI : 0; gate.add(b); }

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = Array.from({ length: 90 }, (_, i) => { const a = i * 2.39996, d = 58 + rnd() * 55; return [Math.sin(a) * d, Math.cos(a) * d]; });
  const trunks = new THREE.InstancedMesh(trunkShape(), mat('#80583a'), trees.length), leaves = new THREE.InstancedMesh(leafShape(), mat('#ffffff|leaf'), trees.length);
  trees.forEach(([x, z], i) => {
    const s = 0.8 + rnd() * 0.6;
    o.rotation.y = i * 2.1; o.scale.set(1.3 * s, 3.6 * s, 1.3 * s); o.position.set(x, 1.8 * s, z); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    o.scale.setScalar(1.35 * s); o.position.y = 4.9 * s; o.updateMatrix(); leaves.setMatrixAt(i, o.matrix);
    leaves.setColorAt(i, new THREE.Color().setHSL(0.26 + rnd() * 0.08, 0.5, 0.36 + rnd() * 0.12));
    circles.push({ x, z, r: 0.7 });
  });
  for (const m of [trunks, leaves]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  for (const [from, to, n] of [[0, r - half - 2, 420], [r + half + 2, r + half + 26, 1100]]) {
    meadow(scene, Array.from({ length: n }, (_, i) => { const a = i * 2.39996, d = Math.sqrt(from * from + rnd() * (to * to - from * from)); return [Math.sin(a) * d, 0, Math.cos(a) * d]; }), 0.16);
  }
  return { boxes: [], circles, cones, stars: [] };
}

export function buildWorld(scene) {
  const boxes = [];    // solid things: {x, z, hw, hd}
  const circles = [];  // solid round things: {x, z, r}

  const box = (parent, w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(unit, boxMat(color));
    m.scale.set(w, h, d); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const flat = (w, d, color, x, z, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };

  flat(700, 700, '#79c25a', 0, 0, 0);
  const long = 160 + ROAD_W;
  for (const r of ROADS) {
    flat(ROAD_W, long, '#555c66', r, 0, 0.03);
    flat(long, ROAD_W, '#555c66', 0, r, 0.04);
  }
  // Roads from town out to the highway
  for (const s of [-1, 1]) {
    flat(ROAD_W, 72, '#555c66', 0, s * 122, 0.03);
    flat(72, ROAD_W, '#555c66', s * 122, 0, 0.03);
  }
  // Sidewalks round every block, and crosswalks at the corners
  for (const r of ROADS) for (const q of [-40, 40]) for (const s of [-1, 1]) {
    flat(2.4, 66, '#cfc9bd', r + s * 8.2, q, 0.07); flat(66, 2.4, '#cfc9bd', q, r + s * 8.2, 0.075);
  }
  for (const r of ROADS) for (const q of ROADS) for (const s of [-1, 1]) for (let k = -5; k <= 5; k += 2) {
    flat(1, 2.6, '#f2f0e8|asphalt', r + k, q + s * 9, 0.08); flat(2.6, 1, '#f2f0e8|asphalt', r + s * 9, q + k, 0.08);
  }
  highway(scene, mat);
  for (const [x, z, turn] of [[0, 128, 0], [128, 0, 1], [0, -128, 2], [-128, 0, 3]]) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = turn * Math.PI / 2;
    for (const px of [-8.6, 8.6]) {
      box(g, 0.6, 8, 0.6, '#8d97a3', px, 4, 0);
      circles.push(turn % 2 ? { x, z: px, r: 0.5 } : { x: px, z, r: 0.5 });
    }
    const out = sign('HIGHWAY', '#1f7a4d', 14, 2.6), back = sign('TOWN', '#24508f', 14, 2.6);
    out.position.set(0, 7.4, -0.35); out.rotation.y = Math.PI; back.position.set(0, 7.4, 0.35);
    g.add(out, back);
    scene.add(g);
  }

  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.02, 3), mat('#ffe27a'), 200);
  const o = new THREE.Object3D();
  let n = 0;
  for (const r of ROADS) for (let t = -76; t <= 76; t += 8) {
    if (ROADS.some((q) => Math.abs(q - t) < 9)) continue;
    o.position.set(r, 0.06, t); o.rotation.y = 0; o.updateMatrix(); dashes.setMatrixAt(n++, o.matrix);
    o.position.set(t, 0.06, r); o.rotation.y = Math.PI / 2; o.updateMatrix(); dashes.setMatrixAt(n++, o.matrix);
  }
  dashes.count = n;
  scene.add(dashes);

  // Every building faces the middle road (x = 0).
  const building = (x, z, w, h, d, wall, label, labelColor) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);
    box(g, w, h, d, wall, 0, h / 2, 0);
    box(g, 2.7, 3.3, 0.3, '#ffffff|paint', 0, 1.65, d / 2); box(g, 2.2, 3, 0.4, label ? '#7fb3cc|gloss' : '#6b4a35', 0, 1.5, d / 2); box(g, w + 0.3, 0.7, d + 0.3, '#b9b2a4', 0, 0.35, 0);
    if (!label) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(leafShape(), mat('#3f8c52|leaf')); b.scale.set(0.42, 0.42, 0.42); b.position.set(s * (2.1 + k * 1.15), 0.5, d / 2 + 0.75); b.rotation.y = k * 2; b.castShadow = true; g.add(b); }
    for (let wx = -w / 2 + 2.5; wx <= w / 2 - 2; wx += 3.6) {
      for (let wy = 2.2; wy < h - 2.4; wy += 3.4) {
        if (Math.abs(wx) < 2 && wy < 4) continue;
        box(g, 2.1, 2, 0.2, '#ffffff|paint', wx, wy, d / 2); box(g, 1.7, 1.6, 0.3, '#bfe6ff', wx, wy, d / 2); box(g, 0.1, 1.6, 0.36, '#ffffff|paint', wx, wy, d / 2); box(g, 2.4, 0.16, 0.6, '#ffffff|paint', wx, wy - 1.05, d / 2 + 0.1);
      }
    }
    if (label) {
      const s = sign(label, labelColor);
      s.position.set(0, h - 1.2, d / 2 + 0.2);
      g.add(s);
      box(g, w + 0.8, 0.5, d + 0.8, '#e9e4da', 0, h + 0.25, 0);
    } else {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 4, 4), mat(labelColor));
      roof.position.y = h + 2; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
    }
    boxes.push({ x, z, hw: d / 2, hd: w / 2 });   // turned a quarter, so width and depth swap
  };
  building(-20, -20, 10, 5, 10, '#f6d79b', '', '#c4553d');
  building(-20, -42, 10, 5, 10, '#a9d3e8', '', '#4a5d8a');
  building(-20, -62, 10, 5, 10, '#ff9fb8|siding', '', '#7a4b3a');
  building(-58, -22, 10, 5, 10, '#cfe3a5', '', '#8a5a2b');
  building(-58, -56, 10, 5, 10, '#e7cdf0', '', '#5b4a8a');
  building(22, -40, 32, 9, 14, '#c96b4f', 'SCHOOL', '#24508f');
  building(-22, 22, 22, 13, 14, '#f4f6f8', 'HOSPITAL', '#d63c3c');
  building(-22, 58, 18, 17, 14, '#8fb3cc|concrete', 'WORK', '#2b6b56');

  // Pond in the park
  const pond = new THREE.Mesh(new THREE.CircleGeometry(9, 40), mat('#3fa4dc|glass'));
  pond.rotation.x = -Math.PI / 2; pond.position.set(56, 0.05, 28); pond.receiveShadow = true;
  scene.add(pond);

  for (const r of RAMPS) {
    const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(r.len, 0), new THREE.Vector2(r.len, r.tall)]);
    const geo = new THREE.ExtrudeGeometry(s, { depth: r.w, bevelEnabled: false });
    geo.translate(-r.len / 2, 0, -r.w / 2);
    const m = new THREE.Mesh(geo, mat('#ff9f43|wood'));
    m.position.set(r.x, 0, r.z);
    m.rotation.y = -r.dir * Math.PI / 2;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  // Trees: a ring around town plus a few in the park. Same places every time.
  const trees = [[14, 16], [16, 66], [66, 12], [68, 66], [44, 68], [-66, 66], [-64, 16], [-40, 68], [-38, -14], [64, -66], [62, -16]];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const t = -108 + rnd() * 216, side = 106 + rnd() * 12;
    trees.push([[t, side], [t, -side], [side, t], [-side, t]][i % 4]);
  }
  for (let i = 0; i < 110; i++) {     // and more trees outside the highway
    const t = -200 + rnd() * 400, side = 192 + rnd() * 10;
    trees.push([[t, side], [t, -side], [side, t], [-side, t]][i % 4]);
  }
  for (let i = trees.length - 1; i >= 0; i--) {   // none on the roads
    const [x, z] = trees[i], out = Math.max(Math.abs(x), Math.abs(z)) > 88;
    if (out && (Math.min(Math.abs(x), Math.abs(z)) < 12 || onHighway(x, z))) trees.splice(i, 1);
  }
  const trunks = new THREE.InstancedMesh(trunkShape(), mat('#80583a'), trees.length);
  const leaves = new THREE.InstancedMesh(leafShape(), mat('#ffffff|leaf'), trees.length);
  o.rotation.set(0, 0, 0);
  trees.forEach(([x, z], i) => {
    const s = 0.8 + rnd() * 0.5;
    o.rotation.y = i * 2.1; o.scale.set(1.3 * s, 3.6 * s, 1.3 * s);
    o.position.set(x, 1.8 * s, z); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    o.scale.setScalar(1.35 * s); o.position.y = 4.9 * s; o.updateMatrix(); leaves.setMatrixAt(i, o.matrix);
    leaves.setColorAt(i, new THREE.Color().setHSL(0.26 + rnd() * 0.08, 0.5, 0.36 + rnd() * 0.12));
    circles.push({ x, z, r: 0.7 });
  });
  for (const m of [trunks, leaves]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

  // Grass and flowers, in patches so far away ones can be skipped
  for (let px = -90; px < 90; px += 30) for (let pz = -90; pz < 90; pz += 30) {
    const spots = [];
    for (let i = 0; i < 260; i++) {
      const x = px + rnd() * 30, z = pz + rnd() * 30;
      if (ROADS.some((r) => Math.abs(x - r) < 10 || Math.abs(z - r) < 10) || Math.hypot(x - 56, z - 28) < 10 || boxes.some((b) => Math.abs(x - b.x) < b.hw + 0.3 && Math.abs(z - b.z) < b.hd + 0.3)) continue;
      spots.push([x, 0, z]);
    }
    if (spots.length) meadow(scene, spots, 0.16);
  }

  // Cones fly when you hit them.
  const cones = putCones(scene, [[0, 46], [0, 52], [0, 58], [44, 0], [50, 0], [56, 0], [-50, 80], [-44, 80], [-38, 80], [-80, -46], [-80, -40], [-80, -34], [0, 104], [104, 0], [0, -104], [-104, 0]]);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.5 : 1.1;
    starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#d98a00', emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.35 });
  const stars = STAR_SPOTS.map(([x, y, z]) => {
    const mesh = new THREE.Mesh(starGeo, starMat);
    mesh.position.set(x, y, z); mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, x, y, z, got: false };
  });

  return { boxes, circles, cones, stars };
}

// The highway: a big rounded loop with two lanes each way.
function highway(scene, mat) {
  const strip = (from, to, color, y) => {
    const a = highwayLane(from), n = 240, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = a.at((i % n) / n * a.len);
      // Straight out from the inner edge, so both edges line up in the corners.
      const w = to - from;
      pos.push(p.x, y, p.z, p.x + Math.cos(p.h) * w, y, p.z - Math.sin(p.h) * w);
      if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, mat(color));
    m.receiveShadow = true;
    scene.add(m);
  };
  const w = HIGHWAY.width / 2;
  strip(-w, w, '#474d57', 0.06);
  strip(-0.6, -0.25, '#ffc93c', 0.1); strip(0.25, 0.6, '#ffc93c', 0.1);
  strip(-w + 0.6, -w + 1, '#ffffff', 0.1); strip(w - 1, w - 0.6, '#ffffff', 0.1);
  const lanes = [highwayLane(-8), highwayLane(8)], o = new THREE.Object3D();
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.02, 4), mat('#ffffff'), 400);
  marks.frustumCulled = false;
  let n = 0;
  for (const t of lanes) for (let s = 0; s < t.len - 5; s += 12) {
    const p = t.at(s);
    o.position.set(p.x, 0.1, p.z); o.rotation.y = p.h; o.updateMatrix(); marks.setMatrixAt(n++, o.matrix);
  }
  marks.count = n;
  scene.add(marks);
}
