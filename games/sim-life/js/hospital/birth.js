// Being born: a soft, glowing, floaty obstacle course towards the light.
import * as THREE from 'three';
import { FLOOR } from '../school/level.js';
import { plain, ball } from '../school/people.js';

const PINK = ['#ffc0a8|pillow', '#ff9fbc|pillow', '#ffd79c|pillow', '#d8a6f2|pillow'];

export function birth(L) {
  L.theme = 'womb'; L.gravity = 15; L.jump = 8; L.run = 5.6; L.tall = 1; L.white = true; L.far = 420;
  L.slab(9, 9, PINK[0], { h: 1.4, go: false });
  wake(L); bubbles(L); cord(L); squeeze(L); push(L);
  tunnel(L);
}

function wake(L) {
  L.begin('Time to get out!', { hint: 'Follow the light. Hearts are checkpoints' });
  for (let i = 0; i < 3; i++) L.slab(3.4 - i * 0.3, 3, PINK[i + 1], { gap: 2.6 + i * 0.3, x: [0, 1.6, -1.2][i], y: i * 0.5, h: 1.2 });
  const b = L.slab(3.2, 3, '#ffd27a|pillow', { gap: 2, h: 0.9, bounce: 12 });
  L.updates.push(() => { b.mesh.scale.y = 0.9 + Math.sin(L.t * 5) * 0.05; });
  L.slab(5, 4, PINK[1], { gap: 2, y: 3.2, h: 1.4 });
  L.heartPad(false);
}
function bubbles(L) {
  L.begin('Bubble ride', { hint: 'Some bubbles float. Some bubbles POP!' });
  const skin = new THREE.MeshPhysicalMaterial({ color: '#ffd9ee', transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.1, emissive: '#ff7fb0', emissiveIntensity: 0.18, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    if (i === 4) L.halfway();
    const pops = i % 2 === 1, s = L.slab(2.5, 2.5, PINK[0], { gap: 2.1, hidden: true, h: 0.4, go: false, y: [0, 0.6, 1, 0.6][i % 4], x: 0 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 20), pops ? skin.clone() : skin); L.group.add(m);
    if (pops) { m.material.color.set('#ffe58a'); m.material.emissive.set('#ffb12e'); }
    const y0 = s.y, prev = L.route.at(-1).p, at = (t) => Math.sin(t * 1.05 + i) * 2.1;
    if (!pops) L.slide(s, (t) => ({ x: at(t), y: y0 + Math.sin(t * 1.4 + i) * 0.2 }));
    let left = 0;
    s.onLand = () => { if (pops && !left) left = 2.7; };
    L.updates.push((dt) => {
      if (left > 0 && (left -= dt) <= 0) { L.drop(s); m.visible = false; L.events.play('pop'); }
      const k = left > 0 ? 1 + Math.sin(L.t * 34) * 0.02 * (3 - left) : 1 + Math.sin(L.t * 2.4 + i) * 0.03;
      m.position.set(s.x, s.y - 1.42, s.z); m.scale.set(k, 2 - k, k);
    });
    L.go(s.x, s.z, { p: s, when: pops ? () => Math.abs(prev.x - s.x) < 1.5 : () => Math.abs(at(L.t + 0.8) - prev.x) < 1.2 });
  }
  L.heartPad(false);
}
function cord(L) {
  L.begin('The wiggly cord', { hint: 'Hold on! It never stops moving' });
  L.z += 1.2;
  for (let i = 0; i < 20; i++) {
    if (i === 10) { L.halfway(1.2); L.z += 1.2; }
    const s = L.slab(1.7, 1.05, PINK[0], { hidden: true, h: 0.5, go: i % 2 === 0 }), k = Math.sin((i % 10 + 0.5) / 10 * Math.PI) * 2;
    L.slide(s, (t) => ({ x: Math.sin(t * 1.15 + i * 0.4) * k, y: Math.sin(t * 1.7 + i * 0.5) * 0.16 }));
    const a = ball(L.group, 0.95, '#ffc4b3|pillow', 0, 0, 0, 1, 0.55, 0.85), b = ball(L.group, 0.4, i % 2 ? '#8f8cf0|gloss' : '#ff5f7c|gloss', 0, 0, 0);
    L.updates.push(() => { a.position.set(s.x, s.y - 0.5, s.z); const q = i * 0.75 + L.t * 0.8; b.position.set(s.x + Math.cos(q) * 0.85, s.y - 0.55 - Math.abs(Math.sin(q)) * 0.25, s.z); });
  }
  L.nextGap = 1.2;
  L.heartPad(false);
}
function squeeze(L) {
  L.begin('The big squeeze', { hint: 'Wait in the gaps. Go when it opens!' });
  const n = 5, step = 5.6, hall = L.slab(11, n * step + 3, PINK[2], { gap: 1.4, h: 1.4, go: false }), z0 = hall.z - hall.d / 2;
  L.go(0, z0 + 0.9);
  for (let i = 0; i < n; i++) {
    const z = z0 + 3.4 + i * step, all = 2.9 - i * 0.1, open = 1.75 - i * 0.07, h = { x: 0, y: 3, z, w: 11, h: 3.2, d: 2.5, off: true, why: 'Squished! Too tight!' };
    const phase = (t) => (t + i * 0.8) % all, shut = (t) => phase(t) > open + 0.15 && phase(t) < all - 0.2;
    const sides = [-1, 1].map((s) => ball(L.group, 1, PINK[(i + 3) % 4], s * 7, 1.2, z, 3.2, 3.4, 1.5));
    L.hazards.push(h);
    let was = 0, low = 0;      // low: walls behind you sink out of the way, so you can always see the baby
    L.updates.push((_, q) => {
      const f = phase(L.t), k = f < open - 0.35 ? 0 : f < open ? Math.sin(L.t * 40) * 0.03 + 0.1 : f < all - 0.3 ? Math.min(1, (f - open) / 0.22) : Math.max(0, (all - f) / 0.3);
      sides.forEach((m, j) => { m.position.x = (j ? 1 : -1) * (7 - k * 4.2); m.scale.set(3.2 + k * 0.3, 3.4 - k * 0.3, 1.5 - k * 0.15); });
      low += ((q && q.z > z + 1.7 ? 1 : 0) - low) * 0.12;
      for (const m of sides) m.position.y = 1.2 - low * 4.2;
      h.off = low > 0.5 || !shut(L.t);
      if (k > 0.5 && was <= 0.5 && q && Math.abs(q.z - z) < 9) L.events.play('squelch', 1 / (1 + Math.abs(q.z - z) * 0.35));
      was = k;
    });
    L.go(0, z + 2.8, { when: () => { for (let s = 0; s < 1.15; s += 0.05) if (shut(L.t + s)) return false; return true; } });
    if (i === 1 || i === 3) { const pad = L.box(0, 0.1, z + 2.8, 11, 0.1, 1.5, '#ff9d8a|pillow'); L.addBell(pad, `The big squeeze, gap ${i + 1}`, L.heart(3.6, 1.8, z + 2.8, 0.4)); }
  }
  L.heartPad(false);
}
function push(L) {
  L.begin('PUSH!', { hint: 'RUN for the light!' });
  L.slab(9, 6, PINK[0], { gap: 1.4, h: 1.4 });
  const start = L.z; let half;
  for (let i = 0; i < 8; i++) {
    if (i === 4) { half = L.halfway(2.3); L.nextGap = undefined; }
    const s = L.slab(i % 2 ? 4 : 6.5, 6.5, PINK[i % 4], { gap: i ? 2.3 + i * 0.1 : 0, x: [0, 1.4, 0, -1.4][i % 4], h: 1.4, go: false });
    if (i % 2 === 0) { L.box(s.x, 0.8, s.z, 6.5, 0.8, 0.7, '#ffd27a|pillow'); L.go(s.x, s.z + 2.4); } else L.go(s.x, s.z + 1.5);
  }
  const end = L.z, wave = new THREE.Group(); L.group.add(wave); wave.visible = false;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, r = 5.2; ball(wave, 2.7, PINK[i % 4], Math.cos(a) * r, 1 + Math.sin(a) * r, 0, 1, 1, 0.8); }
  ball(wave, 4, '#a63f78|pillow', 0, 1, -1.5);
  let on = false, z = start - 11;
  const go = () => { on = L.pushing = true; wave.visible = true; };
  let hold = false;
  L.bells.at(-1).onRing = (_, again) => { go(); z = half.z - 13; hold = !!again; };      // a head start, and after an oof the wave waits until you set off
  L.zone(start - 1, start + 2, (now) => { if (now && !on) { go(); L.events.board('💪 PUSH!'); L.events.play('pushNow'); } });
  L.updates.push((dt, p) => {
    if (hold && p && p.z > half.z + 2.2) hold = false;
    if (on && p && !L.dead && !hold) { z += (4.05 + Math.max(0, p.z - z - 11) * 0.5) * dt; if (z > p.z - 1.6 && p.z < end) L.fail('Too slow! Push harder!'); }
    const close = on && p && p.z < end + 1 ? Math.max(0, Math.min(1, (11 - (p.z - z)) / 6)) : 0;      // the camera swings up and round as the wave gets near, so you can still see the baby
    L.swing = (L.swing ?? 0) + (close - (L.swing ?? 0)) * Math.min(1, 3 * dt);
    wave.position.z = Math.min(z, end + 1); wave.rotation.z = L.t * 1.4; const k = 1 + Math.sin(L.t * 9) * 0.04; wave.scale.set(k, k, 1);
  });
  L.heartPad(true);
}
// The soft walls all round, drifting sparkles, and the light at the end.
function tunnel(L) {
  const len = L.z + 60, g = new THREE.CylinderGeometry(13, 13, len, 56, Math.round(len / 1.6), true), p = g.attributes.position;
  g.rotateX(Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = 1 + 0.07 * Math.sin(z * 0.55 + Math.sin(a * 3) * 1.4) + 0.05 * Math.sin(a * 6 + z * 0.22);
    p.setXYZ(i, -x * k, y * k * 0.92, z);
  }
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, plain('#f27c92|pillow')); wall.position.set(0, 2.2, len / 2 - 28); wall.receiveShadow = true; L.group.add(wall);
  const beat = () => { const b = L.t * 1.15 % 1; return Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.28) * 16); };
  L.updates.push(() => { const k = 1 - beat() * 0.018; wall.scale.set(k, k, 1); });

  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#fff6dcd0'); r.addColorStop(1, '#ffe6b800'); x.fillStyle = r; x.fillRect(0, 0, 128, 128);
  const glow = new THREE.CanvasTexture(c);
  const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, fog: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); light.position.set(0, 2.5, L.z + 16); L.group.add(light);
  L.updates.push((_, q) => { const near = q ? Math.max(0, Math.min(1, 1 - (L.z - q.z) / L.z)) : 0; L.near = Math.max(L.near ?? 0, near); light.scale.setScalar(26 + L.near * 26 + beat() * 2); });

  const n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = i * 2.39996, d = 3 + ((i * 0.618) % 1) * 7.5; pos.set([Math.cos(a) * d, 2 + Math.sin(a) * d * 0.8, ((i * 0.7548) % 1) * (len - 20) - 8], i * 3); }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ map: glow, size: 0.5, transparent: true, opacity: 0.75, color: '#ffe0c8', depthWrite: false, blending: THREE.AdditiveBlending }));
  L.group.add(dust);
  L.updates.push(() => { dust.position.y = Math.sin(L.t * 0.5) * 0.5; dust.position.x = Math.sin(L.t * 0.31) * 0.4; });
}
