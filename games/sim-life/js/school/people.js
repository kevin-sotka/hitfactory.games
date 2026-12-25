// Blocky people with soft corners, all built the same way: the kid you play, the baby, teachers, nurses, Mom and Dad.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat, plain, unit } from '../look.js';
export { mat, plain };

export function part(parent, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(unit, mat(color));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const shapes = new Map();
const keep = (key, make) => { if (!shapes.has(key)) { const g = make(); g.userData.keep = true; shapes.set(key, g); } return shapes.get(key); };
export function soft(parent, w, h, d, color, x, y, z, r = 0.07) {
  r = Math.min(r, w * 0.49, h * 0.49, d * 0.49);
  const m = new THREE.Mesh(keep([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 3, r)), plain(color.includes('|') ? color : `${color}|paint`));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  return m;
}
export function ball(parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(keep('ball', () => new THREE.SphereGeometry(1, 24, 16)), plain(color.includes('|') ? color : `${color}|gloss`));
  m.scale.set(r * sx, r * sy, r * sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  return m;
}
function face(head, y = 0.02, z = 0.215, wide = 0.1, big = 1) {
  const eyes = [];
  for (const x of [-wide, wide]) {
    const e = new THREE.Group(); e.position.set(x, y, z); head.add(e); eyes.push(e);
    ball(e, 0.052 * big, '#ffffff|gloss', 0, 0, 0, 1, 1.15, 0.4); ball(e, 0.034 * big, '#2a1f1a|gloss', 0, -0.004, 0.014 * big, 1, 1.1, 0.4); ball(e, 0.011 * big, '#ffffff|gloss', 0.012, 0.018, 0.028 * big);
    ball(head, 0.05 * big, '#f59a8c|skin', x * 1.6, y - 0.09 * big, z - 0.012, 1, 0.7, 0.3);
  }
  return eyes;
}
// Feet at y = 0, about 1.6 tall, looking towards +z.
export function makePerson({ shirt = '#2f9e6e', pants = '#34507a', skin = '#e8b48c', hair = '#5b3a24', size = 1, long = false, backpack, tie, nurse } = {}) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const limb = (x, y, w, h, color, end, endColor) => { const p = new THREE.Group(); p.position.set(x, y, 0); soft(p, w, h, w, `${color}|cloth`, 0, -h / 2, 0); if (end) soft(p, ...end, endColor, 0, -h + end[1] / 2 - 0.02, 0.03); body.add(p); return p; };
  const legs = [-0.15, 0.15].map((x) => limb(x, 0.6, 0.24, 0.6, pants, [0.25, 0.13, 0.34], '#f4f1ea|cloth'));
  soft(body, 0.6, 0.55, 0.34, `${shirt}|cloth`, 0, 0.86, 0, 0.1);
  soft(body, 0.57, 0.06, 0.33, `${pants}|cloth`, 0, 0.6, 0, 0.03);
  const arms = [-0.4, 0.4].map((x) => { const p = limb(x, 1.12, 0.18, 0.5, skin); soft(p, 0.22, 0.24, 0.22, `${shirt}|cloth`, 0, -0.08, 0); return p; });
  const head = new THREE.Group(); head.position.y = 1.36; body.add(head);
  soft(head, 0.44, 0.42, 0.42, `${skin}|skin`, 0, 0, 0, 0.11);
  soft(head, 0.48, 0.16, 0.46, `${hair}|bark`, 0, 0.2, -0.01, 0.07);
  soft(head, 0.48, long ? 0.62 : 0.32, 0.14, `${hair}|bark`, 0, long ? -0.06 : 0.07, -0.19, 0.06);
  soft(head, 0.3, 0.07, 0.06, `${hair}|bark`, 0.05, 0.16, 0.21, 0.03);
  if (long) for (const x of [-0.23, 0.23]) soft(head, 0.07, 0.42, 0.2, `${hair}|bark`, x, 0, -0.08, 0.03);
  face(head);
  ball(head, 0.032, `${skin}|skin`, 0, -0.04, 0.22);
  const smile = new THREE.Mesh(keep('smile', () => new THREE.TorusGeometry(0.075, 0.017, 8, 18, Math.PI)), plain('#a8483f|skin')); smile.rotation.z = Math.PI; smile.position.set(0, -0.085, 0.212); head.add(smile);
  if (backpack) { soft(body, 0.46, 0.48, 0.22, `${backpack}|cloth`, 0, 0.88, -0.27, 0.09); soft(body, 0.34, 0.2, 0.08, `${backpack}|cloth`, 0, 0.8, -0.4, 0.04); for (const x of [-0.2, 0.2]) soft(body, 0.07, 0.5, 0.02, `${backpack}|cloth`, x, 0.88, 0.175, 0.01); }
  if (tie) part(body, 0.1, 0.36, 0.02, tie, 0, 0.9, 0.18);
  if (nurse) { soft(head, 0.36, 0.14, 0.2, '#ffffff|cloth', 0, 0.33, 0.06, 0.05); part(head, 0.12, 0.035, 0.02, '#e23b3b', 0, 0.33, 0.165); part(head, 0.035, 0.12, 0.02, '#e23b3b', 0, 0.33, 0.165); }
  g.scale.setScalar(size);
  return {
    group: g, head, arms, legs, body,
    // how: stand, run, air, wave, sit
    pose(how, t) {
      const s = how === 'run' ? Math.sin(t * 13) * 0.9 : 0;
      legs[0].rotation.x = how === 'sit' ? -1.5 : how === 'air' ? -0.5 : s; legs[1].rotation.x = how === 'sit' ? -1.5 : how === 'air' ? 0.5 : -s;
      arms[0].rotation.x = how === 'air' ? -2.6 : -s; arms[1].rotation.x = how === 'air' ? -2.6 : how === 'wave' ? 0 : s;
      arms[1].rotation.z = how === 'wave' ? 2.6 + Math.sin(t * 9) * 0.35 : 0;
      body.position.y = how === 'run' ? Math.abs(Math.sin(t * 13)) * 0.06 : how === 'sit' ? -0.5 : Math.sin(t * 2) * 0.008;
    },
  };
}
export function makeBottle(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tube = (r1, r2, h, c, py) => { const m = new THREE.Mesh(keep(`tube${r1},${r2},${h}`, () => new THREE.CylinderGeometry(r1, r2, h, 20)), plain(c)); m.position.y = py; m.castShadow = true; g.add(m); return m; };
  tube(0.13, 0.13, 0.42, '#fffaf0|gloss', 0.21); tube(0.145, 0.145, 0.09, '#4fb4e8|gloss', 0.45); tube(0.03, 0.09, 0.13, '#f3c48a|gloss', 0.55);
  for (let i = 0; i < 3; i++) soft(g, 0.1, 0.015, 0.02, '#4fb4e8|gloss', 0, 0.12 + i * 0.09, 0.125, 0.007);
  return g;
}
// The baby: big head, one curl, a diaper. About 1 tall. Runs around, which is not normal.
export function makeBaby({ skin = '#f0bd98', hair = '#6b4226' } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const limb = (x, y, z, w, h) => { const p = new THREE.Group(); p.position.set(x, y, z); soft(p, w, h, w, `${skin}|skin`, 0, -h / 2, 0, w * 0.45); body.add(p); return p; };
  const legs = [-0.12, 0.12].map((x) => { const p = limb(x, 0.24, 0, 0.17, 0.24); soft(p, 0.17, 0.09, 0.24, `${skin}|skin`, 0, -0.2, 0.04, 0.04); return p; });
  soft(body, 0.42, 0.36, 0.32, `${skin}|skin`, 0, 0.42, 0, 0.14);
  soft(body, 0.46, 0.22, 0.38, '#ffffff|cloth', 0, 0.28, 0, 0.09);
  for (const x of [-0.16, 0.16]) soft(body, 0.1, 0.05, 0.03, '#7cc4ff|gloss', x, 0.34, 0.185, 0.015);
  const arms = [-0.25, 0.25].map((x) => limb(x, 0.55, 0, 0.13, 0.28));
  const head = new THREE.Group(); head.position.y = 0.8; body.add(head);
  soft(head, 0.54, 0.48, 0.48, `${skin}|skin`, 0, 0, 0, 0.2);
  for (const x of [-0.28, 0.28]) ball(head, 0.065, `${skin}|skin`, x, -0.02, 0);
  const curl = new THREE.Mesh(keep('curl', () => new THREE.TorusGeometry(0.06, 0.022, 8, 18, 5)), plain(`${hair}|gloss`)); curl.position.set(0, 0.28, 0.06); curl.castShadow = true; head.add(curl);
  ball(head, 0.2, `${hair}|bark`, 0, 0.13, -0.06, 1.05, 0.6, 1);
  const eyes = face(head, 0.02, 0.235, 0.115, 1.35);
  ball(head, 0.035, `${skin}|skin`, 0, -0.045, 0.245);
  const mouth = ball(head, 0.05, '#8e2f36|gloss', 0, -0.125, 0.225, 1, 0.4, 0.5);
  const bottle = makeBottle(body, 0, 0.32, -0.32, 0.9); bottle.visible = false;
  return {
    group: g, head, arms, legs, body, bottle, eyes, mouth,
    open(k) { mouth.scale.set(0.05 * (1 + k * 0.6), 0.02 + k * 0.075, 0.025 + k * 0.02); },
    blink(t) { const k = t % 3.4 < 0.12 ? 0.1 : 1; for (const e of eyes) e.scale.y = k; },
    pose(how, t) {
      const s = how === 'run' ? Math.sin(t * 17) : 0;
      legs[0].rotation.x = how === 'sit' ? -1.4 : how === 'air' ? -0.7 : s; legs[1].rotation.x = how === 'sit' ? -1.4 : how === 'air' ? 0.7 : -s;
      legs[0].rotation.z = how === 'sit' ? -0.3 : 0; legs[1].rotation.z = how === 'sit' ? 0.3 : 0;
      const up = how === 'run' ? 1.1 : how === 'air' || how === 'wave' ? 2.6 : 0.35;      // toddler arms: up and out for balance
      arms[0].rotation.z = -up - (how === 'wave' ? Math.sin(t * 11) * 0.3 : s * 0.25); arms[1].rotation.z = up + (how === 'wave' ? Math.sin(t * 11) * 0.3 : -s * 0.25);
      body.rotation.z = how === 'run' ? s * 0.1 : 0; body.position.y = how === 'run' ? Math.abs(s) * 0.05 : 0;
      this.blink(t);
    },
  };
}
