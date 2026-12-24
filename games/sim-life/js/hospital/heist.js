// The great milk heist: out of the crib, down the hall to the cafeteria, and all the way back.
import * as THREE from 'three';
import { FLOOR, label } from '../school/level.js';
import { part, soft, ball, plain, makeBaby, makeBottle } from '../school/people.js';
import { drawing } from '../look.js';

const TIME = 180, BACK = 100;       // seconds until visiting hours, and what you get back at the milk checkpoint
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function heist(L) {
  L.theme = 'ward'; L.run = 5; L.jump = 9; L.tall = 0.95; L.zoom = 0.86; L.left = TIME; L.milk = false;
  L.box(0, 0, 40, 17, 0.6, 116, '#cfe0e4|tile');
  walls(L); nursery(L); hall(L); beds(L); waiting(L);
  const counter = cafeteria(L);
  route(L, counter);

  L.section = { from: 0, name: 'Sneak out' };
  L.zone(-3, 4, (on) => { if (on && !L.milk) L.events.section({ name: 'So... hungry...', hint: 'Sneak to the cafeteria. Stay out of the lights!' }); });
  L.addBell(counter, 'Milk', L.milkSpin, { onRing: (p, again) => {
    L.milk = true; L.flip = true; L.milkSpin.visible = false;
    if (again) { L.left = BACK; p.face = Math.PI; }
    L.events.section({ name: 'Got the milk!', hint: 'Now get back to your crib. Fast!' });
  } });
  L.addBell(L.crib, 'Back in bed', new THREE.Group(), { last: true, after: 1, onRing: () => { L.family.visible = true; L.milk = true; } });
  L.linger = 2.6;
  let shown = -1;
  L.updates.push((dt, p) => {
    if (!p || L.done || L.dead) return;
    if (p.stand !== L.crib || L.milk) L.left -= dt;
    const s = Math.max(0, Math.ceil(L.left));
    if (s !== shown) { shown = s; L.events.board(`⏰ Visiting hours in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }
    if (L.left <= 0) L.fail(L.milk ? 'Visiting hours! Your crib was empty!' : 'Too slow! Visiting hours!');
  });
}

// ---- the building ----
function pane(L, x, z, w) {       // glass wall: low part you can see, glass on top, solid all the way up
  L.box(x, 3.2, z, w, 3.2, 0.3, '#ffffff', { hidden: true });
  L.deco(x, 1.1, z, w, 1.1, 0.34, '#7fc4c0|gloss'); L.deco(x, 1.2, z, w, 0.12, 0.44, '#c79a62|wood'); L.deco(x, 3.25, z, w, 0.14, 0.36, '#e8eef0|metal');
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w, 2), glass()); g.position.set(x, 2.2, z); L.group.add(g);
}
let pale; const glass = () => (pale ??= new THREE.MeshStandardMaterial({ color: '#cfeeff', transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
function door(L, z) {             // a glass wall with a way through the middle
  for (const s of [-1, 1]) { pane(L, s * 5, z, 6.6); L.deco(s * 1.75, 3.25, z, 0.22, 3.25, 0.5, '#e8eef0|metal'); }
}
function walls(L) {
  for (const s of [-1, 1]) {
    L.box(s * 8.4, 3.4, 40, 0.6, 4, 116, '#eef3f0|plaster');
    L.deco(s * 8.07, 1.15, 44, 0.12, 1.15, 108, '#7fc4c0|gloss'); L.deco(s * 8, 1.3, 44, 0.24, 0.16, 108, '#c79a62|wood'); L.deco(s * 8.4, 3.6, 44, 0.9, 0.22, 108, '#c79a62|wood');
    for (let z = 19, i = 0; z < 72; z += 8, i++) {
      if (z > 44 && z < 57) continue;
      L.deco(s * 8.05, 2.75, z, 0.14, 2.75, 1.9, '#ffffff|paint'); L.deco(s * 8, 2.6, z, 0.14, 2.6, 1.6, ['#8fc7e8|gloss', '#f6b8c4|gloss', '#ffe08a|gloss'][i % 3]); ball(L.group, 0.08, '#8d97a3|metal', s * 7.9, 1.25, z + 0.55);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), drawing(i + (s > 0 ? 3 : 0))); pic.position.set(s * 8.05, 2.2, z + 3.6); pic.rotation.y = -s * Math.PI / 2; L.group.add(pic);
      L.deco(s * 8.08, 2.78, z + 3.6, 0.06, 1.16, 1.66, '#c79a62|wood');
    }
  }
  L.deco(0, FLOOR, 44, 120, 0.4, 170, '#2e3a63|paint');
  // Colored lines on the floor, like real hospitals: follow the yellow one to the food.
  L.deco(-0.35, 0.012, 50, 0.22, 0.02, 76, '#ffc93c|gloss'); L.deco(0, 0.012, 50, 0.22, 0.02, 76, '#ff7f93|gloss');
}
function crib(L, x, z, mine) {
  const c = mine ? '#ffe08a|gloss' : '#ffffff|gloss';
  const s = L.box(x, 0.95, z, 1.7, 0.3, 2.3, mine ? '#fff7dc|cloth' : '#dff1ff|cloth');
  L.deco(x, 0.65, z, 1.5, 0.65, 2, '#e8eef0|metal');
  for (const k of [-1, 1]) for (const j of [-1, 1]) { L.deco(x + k * 0.86, 1.35, z + j * 1.12, 0.1, 1.35, 0.1, c); ball(L.group, 0.09, c, x + k * 0.86, 1.38, z + j * 1.12); }
  for (const k of [-1, 1]) { L.deco(x + k * 0.86, 1.3, z, 0.07, 0.07, 2.2, c); for (let j = -3; j < 4; j++) L.deco(x + k * 0.86, 1.28, z + j * 0.31, 0.045, 0.4, 0.045, c); }
  for (const j of [-1, 1]) L.deco(x, 1.3, z + j * 1.12, 1.7, 0.07, 0.07, c);
  if (mine) { L.sign('YOU', x, 0.62, z - 1.17, { w: 0.9, h: 0.34, bg: '#ffd23f' }); return s; }
  const nap = makeBaby({ hair: ['#2b1d14', '#d8a24a', '#8a4b2a'][Math.abs(Math.round(x * 2 + z)) % 3], skin: ['#f0bd98', '#a9714b', '#d79a70', '#7b4d33'][Math.abs(Math.round(x + z * 3)) % 4] }), b = nap.group; for (const e of nap.eyes) e.scale.y = 0.14;
  b.rotation.x = -Math.PI / 2; b.position.set(x, 1.1, z + 0.5); L.group.add(b);
  const quilt = soft(L.group, 1.2, 0.3, 1.1, ['#ff9fb6|cloth', '#8fd0f0|cloth', '#b7e08f|cloth'][Math.abs(Math.round(x)) % 3], x, 1.14, z + 0.35, 0.14);
  L.updates.push(() => { quilt.scale.y = 1 + Math.sin(L.t * 2 + x + z) * 0.08; });
  return s;
}
function nursery(L) {
  L.crib = crib(L, 0, 0, true); L.start = { x: 0, y: 0.95, z: 0 };
  for (const [x, z] of [[-3.4, 0], [3.4, 0], [-6.6, 0], [6.6, 0], [-5, 5.5], [5, 5.5], [-5, -6], [-1.7, -6], [1.7, -6], [5, -6]]) crib(L, x, z, false);
  L.box(0, 1.2, -10.5, 17, 1.2, 0.4, '#7fc4c0|gloss'); L.box(0, 4.2, -10.5, 17, 0.8, 0.4, '#eef3f0|plaster');
  const g = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.2), glass()); g.position.set(0, 2.3, -10.5); L.group.add(g);
  L.sign('NURSERY', 0, 3.8, -10.25, { w: 4, h: 0.7, bg: null, fg: '#2f7d88' }).rotation.y = 0;
  // Visitors at the window, once you are safely back in bed.
  L.family = new THREE.Group(); L.family.visible = false; L.group.add(L.family);
  L.deco(0, 0.3, -13, 17, 0.4, 4.6, '#d9cbb0');
  [[-1.7, { shirt: '#d9568c', pants: '#3a4a6b', hair: '#6b4226', long: true, size: 1.35 }], [0, { shirt: '#3f7fd0', pants: '#4a4038', hair: '#3a2a1e', size: 1.45 }], [1.8, { shirt: '#8a6fc0', hair: '#d9d9d9', long: true, size: 1.25 }], [3.3, { shirt: '#6b8f4a', hair: '#cfcfcf', size: 1.3 }]].forEach(([x, o], i) => {
    const p = L.person(o, x, 0.3, -11.7, 0); L.family.add(p.group); L.updates.push(() => p.pose('wave', L.t + i * 0.3));
  });
  // Rubber ducks. Do not step on the ducks.
  L.ducks = [];
  for (const [x, z] of [[-1.3, 7.6], [1.2, 8.4], [-0.5, 9.7], [1.6, 10.8], [-2.2, 10.6]]) {
    const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = x * 5; L.group.add(d); L.ducks.push({ x, z, g: d, wait: 0 });
    ball(d, 0.24, '#ffd23f|gloss', 0, 0.2, 0, 1, 0.8, 1.25); ball(d, 0.16, '#ffd23f|gloss', 0, 0.45, 0.14); ball(d, 0.08, '#ff8c2b|gloss', 0, 0.42, 0.3, 1.2, 0.5, 1);
    for (const e of [-0.07, 0.07]) ball(d, 0.025, '#222222|gloss', e, 0.5, 0.27);
  }
  // The night nurse is asleep in the chair by the door... for now.
  L.box(4, 0.55, 11.6, 1.1, 0.55, 1.1, '#5b8fb0|cloth'); L.deco(4.5, 1.6, 11.6, 0.2, 1.1, 1.1, '#5b8fb0|cloth');
  watcher(L, { shirt: '#7fc4e8', pants: '#7fc4e8', hair: '#c98a3a', long: true }, () => ({ x: 4, z: 11.6, a: -Math.PI / 2 }), { asleep: true, range: 7, sit: true });
  L.updates.push((dt, p) => {
    for (const d of L.ducks) {
      d.wait -= dt; d.g.scale.y = d.wait > 0.9 ? 0.45 : 1;
      if (!p || d.wait > 0 || p.y > 0.4 || Math.hypot(p.x - d.x, p.z - d.z) > 0.5) continue;
      d.wait = 1.2; L.events.play('squeak'); L.events.board('🦆 SQUEAK!');
      for (const w of L.watchers) if (Math.hypot(w.x - d.x, w.z - d.z) < 12) { w.look = Math.atan2(p.x - w.x, p.z - w.z); w.until = L.t + 2.4; }
    }
  });
  door(L, 13.5);
}
function cart(L, x, z, color) {     // laundry carts are for hiding behind
  L.box(x, 1.5, z, 2.8, 1.25, 1.5, color); soft(L.group, 2.5, 0.5, 1.2, '#ffffff|cloth', x, 1.55, z, 0.22); soft(L.group, 1.2, 0.4, 0.9, '#cfe8ff|cloth', x + 0.4, 1.8, z, 0.18);
  for (const a of [-1.1, 1.1]) for (const b of [-0.5, 0.5]) ball(L.group, 0.15, '#26313d|gloss', x + a, 0.14, z + b);
}
function plant(L, x, z) {
  L.box(x, 0.8, z, 0.9, 0.8, 0.9, '#d07a52|plaster');
  for (let i = 0; i < 9; i++) { const l = ball(L.group, 0.5, ['#4f9a45|leaf', '#62a83f|leaf'][i % 2], x + Math.cos(i * 2.4) * 0.35, 1.35 + (i % 3) * 0.3, z + Math.sin(i * 2.4) * 0.35, 0.28, 1, 0.16); l.rotation.set(Math.sin(i * 2.4) * 0.6, i, -Math.cos(i * 2.4) * 0.6); }
}
function hall(L) {
  for (const [x, z, c] of [[-4.4, 19.5, '#6fb7d6|cloth'], [4.4, 25, '#f0a07a|cloth'], [-4.4, 31, '#a4cf7f|cloth'], [4.4, 37, '#6fb7d6|cloth']]) cart(L, x, z, c);
  for (const [x, z] of [[7.2, 16], [-7.2, 26], [7.2, 41], [-7.2, 40]]) plant(L, x, z);
  watcher(L, { shirt: '#ff9fb6', pants: '#ff9fb6', hair: '#3a2a1e', long: true }, patrol(0, 41, 0, 17, 2.4, 1.3), {});
}
function beds(L) {
  door(L, 43.5);
  L.box(0, 0.03, 46, 16.4, 0.05, 2.6, '#8fd3ff|glass', { slip: 7 });
  L.sign('⚠️ Wet floor', 5.6, 0.9, 44.4, { w: 2, h: 0.6, bg: '#ffd23f' });
  [48.6, 51.6, 54.6].forEach((z, i) => {
    const dir = i % 2 ? 1 : -1, speed = 4.4 + i * 0.5, span = 22, at = (t, k) => dir * (((t * speed + k * 11 + i * 5) % span) - span / 2);
    for (const k of [0, 1]) {
      const g = new THREE.Group(), h = { x: 0, y: 1, z, w: 2.6, h: 1, d: 1.2, why: 'Bonk! Rolling bed!' }; L.group.add(g); L.hazards.push(h);
      soft(g, 2.6, 0.28, 1.25, '#ffffff|cloth', 0, 0.85, 0, 0.12); soft(g, 1.5, 0.32, 1.3, ['#8fd0f0|cloth', '#b7e08f|cloth', '#ffd27a|cloth'][i], -0.45, 0.88, 0, 0.13); soft(g, 0.6, 0.2, 0.9, '#eaf4ff|cloth', 1, 1.02, 0, 0.09);
      part(g, 2.5, 0.1, 1.1, '#8d97a3', 0, 0.66, 0); part(g, 0.08, 0.7, 1.2, '#8d97a3', 1.33, 1, 0); part(g, 0.08, 0.5, 1.2, '#8d97a3', -1.33, 0.9, 0);
      for (const a of [-1.1, 1.1]) for (const b of [-0.45, 0.45]) { part(g, 0.07, 0.5, 0.07, '#8d97a3', a, 0.38, b); ball(g, 0.13, '#26313d|gloss', a, 0.13, b); }
      L.updates.push(() => { h.x = at(L.t, k); g.position.set(h.x, 0, z); });
    }
    (L.lanes ??= []).push({ z, clear: (t) => [0, 1].every((k) => Math.abs(at(t, k)) > 2) });
    for (const s of [-1, 1]) L.deco(s * 8.05, 2.6, z, 0.16, 2.6, 2.4, '#3b4a6b|paint');
  });
  door(L, 57);
}
function waiting(L) {
  const row = (x, z, c) => { L.box(x, 0.55, z, 6, 0.55, 0.9, c); L.box(x, 1.35, z + 0.5, 6, 1.35, 0.2, c); for (let i = -2; i < 3; i++) L.deco(x + i * 1.2 - 0.6, 0.85, z, 0.09, 0.3, 0.9, '#8d97a3'); };
  row(-3.6, 60.5, '#e8896b|cloth'); row(3.6, 64.5, '#5fa9a3|cloth'); row(-3.6, 68.5, '#e8896b|cloth');
  L.box(6.3, 0.6, 60, 1.6, 0.6, 1.6, '#c79a62|wood'); plant(L, -7.2, 64); plant(L, 7.2, 70);
  L.sign('CAFETERIA ⬆', 0, 3.75, 72.6, { w: 4.4, h: 0.75, bg: '#ffc93c' });
  watcher(L, { shirt: '#ffffff', pants: '#4a5d8a', hair: '#8c8c8c', tie: '#2f7d88' }, (t) => ({ x: 0, z: 71.2, a: Math.PI + Math.sin(t * 0.85) * 0.95 }), { range: 12.5, half: 0.3 });
  // After the milk goes missing, someone starts looking for it.
  watcher(L, { shirt: '#b69be0', pants: '#b69be0', hair: '#8a4b2a', long: true }, patrol(-5.6, 45, 5.6, 45, 2.2, 0.9), { late: true, range: 5 });
  door(L, 72.8);
}
function cafeteria(L) {
  const table = (x, z) => { L.box(x, 1.1, z, 3, 0.2, 2, '#ffd9a0|gloss'); L.box(x, 0.9, z, 0.5, 0.9, 0.5, '#8d97a3'); for (const k of [-1, 1]) { L.box(x + k * 2.1, 0.55, z, 0.9, 0.55, 0.9, '#ff7f6b|gloss'); } L.box(x, 0.9, z, 2.6, 0.9, 1.5, '#ffffff', { hidden: true }); };
  table(-4, 77); table(4, 80.5); table(-4, 83.5); table(0, 87.4);
  for (const [x, z, f] of [[-4, 77, '🍎'], [4, 80.5, '🥪'], [-4, 83.5, '🧁']]) { const s = L.sign(f, x, 1.5, z, { w: 0.8, h: 0.8, bg: null, font: 0.8 }); L.updates.push(() => { s.rotation.y = L.t; }); }
  const c = L.box(0, 1.95, 90.6, 13, 1.95, 2, '#f4f6f8|gloss'); L.deco(0, 1.4, 89.56, 13, 0.5, 0.1, '#ff7f6b|gloss'); L.deco(0, 2.03, 90.6, 13.2, 0.1, 2.2, '#8d97a3|metal');
  L.box(0, 4, 95, 17, 4, 0.5, '#ffe3b5|plaster'); L.sign('CAFETERIA', 0, 3.3, 94.7, { w: 6, h: 1.1, bg: null, fg: '#c4553d' });
  for (const x of [-5, -3.6, 3.6, 5]) { ball(L.group, 0.5, '#8d97a3|metal', x, 2.3, 90.6, 1, 0.7, 1); }
  const g = new THREE.Group(); g.position.set(0, 1.95, 90.7); L.group.add(g); L.milkSpin = g; makeBottle(g, 0, 0.15, 0, 1.9);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), new THREE.MeshBasicMaterial({ color: '#fff3a8', toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.1; g.add(halo);
  L.updates.push(() => { g.rotation.y = L.t * 1.5; });
  watcher(L, { shirt: '#ffffff', pants: '#e8896b', hair: '#5b3a24', long: true, chef: true }, patrol(-5.5, 85.4, 5.5, 85.4, 2, 1.6), { range: 5.5 });
  return c;
}

// ---- people who must not see you ----
// Walks from a to b and back, turning round at each end. Always the same, so it can be learned.
function patrol(ax, az, bx, bz, speed, pause) {
  const len = Math.hypot(bx - ax, bz - az), walk = len / speed, all = 2 * (walk + pause), a = Math.atan2(bx - ax, bz - az);
  return (t) => {
    let k = t % all, back = k >= all / 2; k %= all / 2;
    const f = Math.min(1, k / walk), q = back ? 1 - f : f, spin = k > walk ? ((k - walk) / pause) * Math.PI : 0;
    return { x: ax + (bx - ax) * q, z: az + (bz - az) * q, a: a + (back ? Math.PI : 0) + spin, walking: k < walk };
  };
}
function blocked(L, ax, az, bx, bz) {     // how far along the line you can see: 1 is all the way
  let far = 1; const dx = bx - ax, dz = bz - az;
  for (const s of L.solids) {
    if (s.y < 1.05 || s.y - s.h > 0.6 || !s.on) continue;
    const hw = s.w / 2, hd = s.d / 2;
    if (Math.abs(ax - s.x) < hw && Math.abs(az - s.z) < hd) continue;
    let lo = 0, hi = 1;
    for (const [o, d, c, h] of [[ax, dx, s.x, hw], [az, dz, s.z, hd]]) {
      if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) > h) { lo = 2; break; } continue; }
      const p = (c - h - o) / d, q = (c + h - o) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q));
    }
    if (lo <= hi && lo < far) far = lo;
  }
  return far;
}
const RAYS = 22;
function watcher(L, look, path, { range = 7.5, half = 0.46, asleep = false, late = false, sit = false }) {
  const who = L.person({ size: 1.3, nurse: !look.tie, ...look }, 0, 0, 0), w = { ...path(0), until: -1, look: 0, spot: 0, path, range, half, asleep, late };
  (L.watchers ??= []).push(w);
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((RAYS + 2) * 3), col = new Float32Array((RAYS + 2) * 4), idx = [];
  for (let i = 0; i < RAYS; i++) idx.push(0, i + 1, i + 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
  const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); cone.frustumCulled = false; cone.renderOrder = 2; L.group.add(cone);
  const mark = label(asleep ? '💤' : '❗', { w: 0.9, h: 0.9, bg: null, font: 0.8 }); L.group.add(mark);
  const tint = new THREE.Color();
  // Would someone at x, z be seen at time t? The robot asks this too.
  w.sees = (x, z, t) => {
    if (asleep || (late && !L.milk)) return false;
    const q = path(t), dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
    return d < 1.1 || (d < range && Math.abs(wrap(Math.atan2(dx, dz) - q.a)) < half && blocked(L, q.x, q.z, x, z) >= 1);
  };
  L.updates.push((dt, p) => {
    const here = !late || L.milk; who.group.visible = cone.visible = here; mark.visible = false;
    if (!here) return;
    const q = path(L.t), alert = L.t < w.until; w.x = q.x; w.z = q.z;
    w.a = alert ? w.a + wrap(w.look - w.a) * Math.min(1, 9 * dt) : dt ? w.a + wrap(q.a - w.a) * Math.min(1, 14 * dt) : q.a;
    who.group.position.set(q.x, sit && !alert ? 0.25 : 0, q.z); who.group.rotation.y = w.a; who.pose(sit && !alert ? 'sit' : q.walking && !alert ? 'run' : 'stand', L.t * 0.55);
    who.head.rotation.x = asleep && !alert ? 0.5 : 0;
    const awake = !asleep || alert; cone.visible = awake;
    if (asleep && !alert) { mark.visible = true; mark.position.set(q.x, 2.6 + Math.sin(L.t * 2) * 0.1, q.z); mark.rotation.y = L.flip ? 0 : Math.PI; }
    if (!awake) { w.spot = 0; return; }
    let seen = false;
    if (p && !L.dead && !L.done) {
      const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
      seen = d < 1 || (d < range && Math.abs(wrap(Math.atan2(dx, dz) - w.a)) < half && blocked(L, q.x, q.z, p.x, p.z) >= 1);
      if (p.stand === L.crib) seen = false;                 // tucked in: just a normal baby
      if (seen && w.spot === 0) L.events.play('gasp');
      w.spot = seen ? w.spot + dt : Math.max(0, w.spot - dt * 0.8);
      if (w.spot > 0.42) L.fail(look.tie ? 'The doctor saw you!' : look.chef ? 'The lunch lady saw you!' : 'A nurse saw you!');
    }
    if (w.spot > 0) { mark.visible = true; mark.position.set(q.x, 3 + w.spot, q.z); mark.rotation.y = L.flip ? 0 : Math.PI; }
    tint.set(w.spot > 0 ? '#ff4a3d' : '#ffe45c');
    pos.set([q.x, 0.06, q.z], 0); col.set([tint.r, tint.g, tint.b, 0.6], 0);
    for (let i = 0; i <= RAYS; i++) {
      const a = w.a - half + (i / RAYS) * half * 2, x = q.x + Math.sin(a) * range, z = q.z + Math.cos(a) * range, k = blocked(L, q.x, q.z, x, z);
      pos.set([q.x + (x - q.x) * k, 0.06, q.z + (z - q.z) * k], (i + 1) * 3); col.set([tint.r, tint.g, tint.b, 0.6 - 0.42 * k], (i + 1) * 4);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  });
}

// ---- the way, for the test robot ----
function route(L, counter) {
  // Goes from one hiding place to the next, and only sets off when the whole dash is safe. stay: 0 means keep running.
  let x0 = 0, z0 = 0, legs = [];
  const go = (x, z, more = {}) => {
    legs.push([x0, z0, x, z]); x0 = x; z0 = z;
    const step = { x, z, ...more }; L.route.push(step);
    if (legs.length === 1) legs.first = step;
    if ((more.stay ?? 0.5) === 0 && !more.p) return;
    const dash = legs, stay = more.stay ?? 0.5; legs = [];
    dash.first.when = () => {
      let t = L.t;
      for (const [ax, az, bx, bz] of dash) {
        const d = Math.hypot(bx - ax, bz - az), secs = d / 4.6 + 0.12;
        for (let s = 0; s < secs; s += 0.08, t += 0.08) if (!safe(ax + (bx - ax) * s / secs, az + (bz - az) * s / secs, t)) return false;
      }
      const [, , ex, ez] = dash.at(-1);
      for (let s = 0; s < stay; s += 0.08) if (!safe(ex, ez, t + s)) return false;
      return true;
    };
  };
  const safe = (x, z, t) => !L.watchers.some((w) => w.sees(x, z, t)) && !L.lanes.some((l) => Math.abs(l.z - z) < 1.3 && !l.clear(t));
  go(0, 3); go(2.6, 7); go(2.6, 12, { stay: 0 }); go(0, 12.4); go(0, 14.8, { stay: 0 });
  go(-4.6, 17.6); go(-1.6, 19, { stay: 0 }); go(4.6, 23.2); go(1.6, 25, { stay: 0 }); go(-4.6, 29.2); go(-1.6, 31, { stay: 0 }); go(4.6, 35.2); go(1.6, 37, { stay: 0 }); go(0, 42.6, { stay: 0 }); go(0, 46.9);
  go(0, 50.1); go(0, 53.1); go(0, 56.2); go(0, 58, { stay: 0 }); go(-4, 59.4); go(0.6, 60.4, { stay: 0 }); go(4, 63.4); go(-0.4, 64.6, { stay: 0 }); go(-4, 67.4); go(0.8, 69, { stay: 0 }); go(2.4, 71.6, { stay: 0 }); go(1, 71.8, { stay: 0 }); go(1, 74.2);
  go(-4, 75.4); go(0, 77, { stay: 0 }); go(4, 79); go(0.8, 82, { stay: 0 }); go(-1.2, 83.5, { stay: 0 });
  go(2.1, 87.4, { stay: 0 }); go(0.6, 87.4, { stay: 0 }); go(0, 90.6, { stay: 0, p: counter });
  L.bellRoute = L.route.length;
  go(0, 87.4, { stay: 0 }); go(1.2, 85.9, { stay: 0 }); go(1.6, 82.2, { stay: 0 }); go(1, 78, { stay: 0 }); go(1, 74.2); go(1.3, 71.8, { stay: 0 }); go(2, 70, { stay: 0 }); go(0.4, 68.2, { stay: 0 }); go(-4, 67.3); go(0, 65.2, { stay: 0 }); go(4, 63.4); go(0.2, 61, { stay: 0 }); go(-4, 59.4); go(0, 58, { stay: 0 }); go(0, 56.1);
  go(0, 53.1); go(0, 50.1); go(0, 47.2, { stay: 0 }); go(0, 42.2, { stay: 0 }); go(4.6, 38.8); go(1.6, 37, { stay: 0 }); go(-4.6, 32.8); go(-1.6, 31, { stay: 0 }); go(4.6, 26.8); go(1.6, 25, { stay: 0 }); go(-4.6, 21.3); go(-1.6, 19, { stay: 0 }); go(0, 14.8, { stay: 0 }); go(0, 12.4); go(2.6, 12); go(2.6, 7); go(0, 3); go(0, 0, { p: L.crib });
  const ring = L.addBell; L.addBell = (pad, name, swing, more) => ring.call(L, pad, name, swing, { route: name === 'Milk' ? L.bellRoute : L.route.length, ...more });
}
