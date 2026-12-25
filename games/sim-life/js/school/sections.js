// Every school activity. Each one builds itself onto the end of the course and finishes with a bell.
// lv is how hard it is: 0 = preschool, 1 = kindergarten, up to 6 = 5th grade.
import * as THREE from 'three';
import { FLOOR, label } from './level.js';
import { mat, plain, part } from './people.js';
import { SCHOOL } from './grades.js';

const any = (list) => list[Math.floor(Math.random() * list.length)];
const num = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = num(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ghost = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.18 });

// ---- questions: three pads, one is right, the others drop you ----
export function quiz(L, rows, color = '#7a5cc9') {
  rows.forEach((q, i) => {
    const from = L.z - 3, z = L.z + 2.1 + 1.7;
    let right;
    q.options.forEach((o, k) => {
      const x = (q.options.length === 2 ? [2.6, -2.6] : [4.4, 0, -4.4])[k], long = o.text.length > 9;
      const s = L.box(x, 0, z, 3.4, 0.5, 3.4, `${o.bg ?? color}|gloss`);
      s.tag = L.sign(o.text, x, 2.5, z + 0.6, { w: long ? 4.1 : 2.6, h: long ? 0.9 : 1.3, bg: '#ffffff', font: long ? 0.5 : o.text.length > 5 ? 0.4 : 0.66 });
      if (k === q.right) {
        right = s;
        s.onLand = () => { if (s.won) return; s.won = true; s.mesh.material = mat('#4fc96a|gloss'); L.events.right(i); if (q.after) L.events.board(q.after); };
      } else s.onLand = () => { if (!s.on) return; L.lastWrong = q.why; L.events.wrong(); L.drop(s); };
    });
    L.zone(from, z + 1.8, (on) => { if (on && !L.dead) L.events.board(q.ask); });
    L.go(right.x, z, { p: right });
    L.z = z + 1.7;
    L.slab(12, 3, '#e9e4da', { gap: 2.1 });
  });
  L.zone(L.z - 1, L.z + 3, (on) => { if (on) L.events.board(''); });
}
const pick3 = (right, others) => { const o = shuffle([right, ...others]); return { options: o, right: o.indexOf(right) }; };

const WORDS = {
  0: ['CAT 🐱', 'DOG 🐶'], 1: ['CAT 🐱', 'DOG 🐶', 'PIG 🐷', 'COW 🐮', 'BUS 🚌', 'SUN ☀️'],
  2: ['FISH 🐟', 'FROG 🐸', 'STAR ⭐', 'TREE 🌳', 'MOON 🌙', 'CAKE 🎂'], 3: ['TRAIN 🚂', 'APPLE 🍎', 'PIZZA 🍕', 'TIGER 🐯', 'ROBOT 🤖'],
  4: ['ROCKET 🚀', 'BANANA 🍌', 'SPIDER 🕷️', 'MONKEY 🐵'], 5: ['PENGUIN 🐧', 'DOLPHIN 🐬', 'GIRAFFE 🦒', 'UNICORN 🦄'], 6: ['ELEPHANT 🐘', 'SANDWICH 🥪', 'SCORPION 🦂'],
};
function spelling(L, lv) {
  const [word, pic] = any(WORDS[lv]).split(' ');
  L.begin('Spelling bee', { indoor: true, hint: 'Hop on the letters in order' });
  L.zone(L.z - 2, L.z + 0.5, (on) => { if (on) L.events.speak(`Spell ${word.toLowerCase()}`); });
  quiz(L, [...word].map((c, i) => {
    const others = shuffle([...'ABCDEFGHIKLMNOPRSTUW'].filter((x) => x !== c)).slice(0, 2);
    const o = pick3(c, others), shown = (n) => [...word].map((x, j) => (j < n ? x : '_')).join(' ');
    return { ask: `${pic}  ${shown(i)}`, after: `${pic}  ${shown(i + 1)}`, right: o.right, options: o.options.map((text) => ({ text })), why: `It's ${word}!` };
  }), '#f0a23a');
  L.bell();
}
function sum(lv) {
  if (lv === 0) { const n = num(1, 5); return [any(['🍎', '⭐', '🐸', '🚗']).repeat(n), n]; }
  let a, b;
  if (lv === 1) { a = num(1, 5); b = num(1, 4); return [`${a} + ${b}`, a + b]; }
  if (lv === 2) { a = num(6, 12); b = num(2, 6); return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${a} - ${b}`, a - b]; }
  if (lv === 3) { a = num(11, 49); b = num(10, 40); return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${a + b} - ${b}`, a]; }
  a = num(2, lv === 4 ? 6 : 10); b = num(2, 10);
  if (lv === 4 || Math.random() < 0.4) return [`${a} × ${b}`, a * b];
  if (lv === 5 || Math.random() < 0.5) return [`${a * b} ÷ ${b}`, a];
  const c = num(1, 9); return [`${a} × ${b} + ${c}`, a * b + c];
}
function math(L, lv) {
  L.begin(lv ? 'Math' : 'Counting', { indoor: true, hint: lv ? 'Hop on the right answer' : 'How many do you see?' });
  quiz(L, Array.from({ length: 4 + Math.min(2, Math.floor(lv / 2)) }, () => {
    const [q, n] = sum(lv), near = shuffle([n - 1, n + 1, n + 2, n - 2, lv > 1 ? n + 10 : n + 3].filter((x) => x > 0)).slice(0, 2);
    const o = pick3(n, near);
    return { ask: lv ? `${q} = ?` : q, right: o.right, options: o.options.map((x) => ({ text: String(x) })), why: lv ? `${q} = ${n}` : `There were ${n}!` };
  }), '#4a8fe0');
  L.bell();
}
const PAINT = { Red: '#e23b3b', Yellow: '#ffd23f', Blue: '#2f6fe0', Orange: '#ff8c2b', Green: '#3fae55', Purple: '#8a4fd0', Pink: '#ff8fc0', Brown: '#8a5a35', Gray: '#8f979f', Black: '#262b33', White: '#fafafa' };
const MIX = [['Red', 'Yellow', 'Orange'], ['Yellow', 'Blue', 'Green'], ['Red', 'Blue', 'Purple'], ['Red', 'White', 'Pink'], ['Black', 'White', 'Gray'], ['Red', 'Green', 'Brown']];
function art(L, lv) {
  L.begin('Art', { indoor: true, hint: lv > 1 ? 'What color do they make?' : 'Find the color' });
  const mixes = shuffle(MIX.slice(0, lv > 3 ? 6 : 3)), rows = lv > 3 ? 5 : 4;
  quiz(L, Array.from({ length: rows }, (_, i) => {
    const [a, b, made] = mixes[i % mixes.length], right = lv > 1 ? made : any(['Red', 'Yellow', 'Blue', 'Green', 'Orange', 'Purple']);
    const o = pick3(right, shuffle(Object.keys(PAINT).filter((c) => c !== right && !(lv > 1 && (c === a || c === b)))).slice(0, 2));
    return { ask: lv > 1 ? `${a} + ${b} = ?` : `Find ${right.toUpperCase()}`, right: o.right, options: o.options.map((c) => ({ text: c, bg: PAINT[c] })), why: lv > 1 ? `${a} + ${b} = ${right}` : `That wasn't ${right.toLowerCase()}!` };
  }));
  L.bell();
}

// ---- outside ----
function house(L, z, wall = '#a9d3e8') {
  L.deco(-9, 4, z, 9, 4 - FLOOR, 8, wall); L.deco(-9, 5, z, 10, 1, 9, '#7a4b3a'); L.deco(-9, 6, z, 7, 1, 6, '#7a4b3a');
  L.deco(-4.45, 2.4, z, 0.2, 2.4, 1.3, '#c4553d|paint'); for (const k of [-2.6, 0, 2.6]) L.deco(-4.5, k ? 2.95 : 2.55, z + k, 0.12, k ? 1.7 : 2.6, 1.7, '#ffffff|paint'); L.deco(-4.45, 2.8, z + 2.6, 0.2, 1.4, 1.5, '#bfe6ff'); L.deco(-4.45, 2.8, z - 2.6, 0.2, 1.4, 1.5, '#bfe6ff');
}
function facade(L) {
  const s = L.slab(14, 9, '#d9d2c5', { gap: 0, h: 1 }), z = s.z + 1.5;
  for (const k of [-1, 1]) {
    L.box(k * 7, 5, z, 8, 5, 3, '#b5593c');
    L.deco(k * 7, 7.4, z, 8, 2.4, 3, '#f0ead9');
    L.deco(k * 2.7, 3.2, z - 0.4, 0.6, 3.2, 2.4, '#7fb3cc');       // the blue doors, wide open
    L.deco(k * 6.6, 3.6, z - 1.55, 2.6, 1.7, 0.1, '#bfe6ff');
    L.tree(k * 13, z - 3, 1.5);
  }
  const top = L.deco(0, 5.4, z - 1.2, 8.5, 1.5, 5, '#f0ead9');
  top.attach(L.sign(SCHOOL.toUpperCase(), 0, 4.65, z - 3.75, { w: 8, h: 1, bg: null, fg: '#2b2b2b' }));      // so they turn to glass together
}
// Hop on the bus roof, then jump the branches.
function bus(L, lv, home) {
  L.begin(home ? 'Bus ride home' : 'Catch the bus', { hint: 'Hop on the bus roof. Jump the branches!' });
  L.slab(9, 6, '#cfc9bd', { gap: home ? 1.6 : 0, h: 1 });
  for (let i = 0; i < 3; i++) L.slab(3.4 - lv * 0.12, 2.8, '#b9b2a4', { gap: 1.9 + lv * 0.13, x: [1, -1, 0][i] });
  const D = 66 + lv * 9, z0 = L.z + 1.2 + 4.5;
  const b = L.box(0, 0, z0, 3.8, 0.3, 9, '#f2b21b');
  const g = new THREE.Group(); L.group.add(g);
  part(g, 3.8, 2.5, 9, '#f2b21b', 0, -1.55, 0); part(g, 3.9, 0.7, 7.6, '#26313d', 0, -1.1, -0.3); part(g, 3.92, 0.16, 9.02, '#26313d', 0, -2.1, 0);
  part(g, 3.4, 1.2, 1.6, '#f2b21b', 0, -2.2, 5.2);
  for (const x of [-1.6, 1.6]) for (const z of [-2.8, 3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 22), plain('#1d2126|paint')); w.rotation.z = Math.PI / 2; w.position.set(x, -3.2, z); w.castShadow = true; g.add(w); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.54, 14), plain('#d5dde3|metal')); c.rotation.z = Math.PI / 2; c.position.copy(w.position); g.add(c); }
  const tag = label('SCHOOL BUS', { w: 3, h: 0.6, bg: null, fg: '#26313d' }); tag.position.set(0, -0.68, -4.53); g.add(tag);
  const bars = [];
  for (let d = 20; d < D - 6; d += 15 - lv * 0.7) {
    const z = z0 + d, h = { x: 0, y: 0.75, z, w: 5, h: 0.6, d: 0.4, why: 'Bonk! A branch!' };
    L.hazards.push(h); bars.push(z);
    L.deco(0, 0.7, z, 9, 0.35, 0.35, '#7a5230'); L.deco(4.3, 1.4, z, 0.8, 1.4, 0.8, '#7a5230').scale.y = 1.4 - FLOOR; L.tree(6.4, z, 1.15);
    L.group.children.at(-3).position.y = (1.4 + FLOOR) / 2;
  }
  let went = 0, v = 0, waited = 0, over = false;
  L.updates.push((dt, p) => {
    b.dz = 0;
    if (p?.stand === b) waited += dt;
    if (waited > 0.5 && !over) {
      v = Math.min(v + 7 * dt, 9 + lv * 0.25, Math.sqrt(2 * 9 * Math.max(0, D - went)) + 0.4);
      const m = Math.min(v * dt, D - went); went += m; b.z += m; b.dz = m; b.mesh.position.z = b.z;
      if (went >= D - 0.001) over = true;
    }
    g.position.z = b.z;
  });
  L.go(0, z0, { p: b });
  L.go(0, z0 + D, { p: b, ride: () => over, jumpIf: (p) => bars.some((z) => z - p.z > 0 && z - p.z < 2.9) });
  L.deco(0, FLOOR + 0.08, z0 + D / 2, 9, 0.1, D + 26, '#555c66');
  L.z = z0 + D + 4.5;
  if (home) { L.nextGap = 1; house(L, L.z + 6); const m = L.bell(true); family(L, m.z + 1); return; }
  L.slab(9, 4, '#cfc9bd', { gap: 1, h: 1 });
  facade(L);
  L.nextGap = 0;
  L.bell();
}
function family(L, z) {
  const mom = L.person({ shirt: '#d9568c', pants: '#3a4a6b', hair: '#6b4226', long: true, size: 1.2 }, 1.6, 0, z), dad = L.person({ shirt: '#3f7fd0', pants: '#4a4038', hair: '#3a2a1e', size: 1.3 }, -1.2, 0, z);
  L.updates.push(() => { mom.pose('wave', L.t); dad.pose('wave', L.t + 0.4); });
}
// Preschool ends with crossing the car line to Mom and Dad.
function pickup(L, lv) {
  L.begin('Pick-up time', { hint: 'Look both ways! Get to Mom and Dad' });
  L.slab(12, 4, '#cfc9bd', { gap: 1.6, h: 1 });
  for (let i = 0; i < 4; i++) {
    const road = L.slab(44, 4.6, '#555c66', { go: false, h: 0.4, gap: 0 }), dir = i % 2 ? 1 : -1, speed = 7 + i + lv, cars = [];
    const at = (t, k) => { const w = 44; return dir * ((((t * speed + k * 22 + i * 9) % w) + w) % w - w / 2); };
    for (let k = 0; k < 2; k++) {
      const m = any(L.cars).clone(true); m.rotation.y = dir * Math.PI / 2; L.group.add(m);
      const h = { x: 0, y: 1.5, z: road.z, w: 4.3, h: 1.4, d: 2, why: 'Honk! Look both ways!' };
      L.hazards.push(h); cars.push(k);
      L.updates.push(() => { h.x = at(L.t, k); m.position.set(h.x, 0, road.z); });
    }
    const walk = L.slab(12, 2.6, '#cfc9bd', { gap: 0, go: false, h: 0.5 });
    L.go(0, walk.z, { p: walk, when: () => cars.every((k) => { for (let s = 0; s < 1.3; s += 0.1) if (Math.abs(at(L.t + s, k)) < 3.4) return false; return true; }) });
  }
  L.nextGap = 0;
  const pad = L.bell(true);
  family(L, pad.z + 1);
  const car = L.cars[2].clone(true); car.position.set(-6.5, -0.2, pad.z); L.group.add(car);
  L.deco(-6.5, -0.2, pad.z, 5, 0.5, 7, '#555c66');
}
function recess(L, lv) {
  L.begin('Recess', { hint: 'Climb, swing and slide' });
  L.slab(11, 5, '#c79a62', { gap: 1.6 });
  // Climbing wall
  let y = 0; const z = L.z, steps = 4;
  for (let i = 0; i < steps; i++) {
    y += 1.25 + lv * 0.05;
    const s = L.box([1.3, -1.3, 1.1, 0][i], y, z + 0.9 + i * 1.5, i === 3 ? 6 : 3, y - FLOOR, 1.6, ['#b99a6b', '#c4a677', '#ad8d5f', '#c4a677'][i]);
    L.deco(s.x - 0.8, y - 0.4, s.z - 0.85, 0.5, 0.35, 0.25, '#3f7fb0'); L.deco(s.x + 0.7, y - 0.8, s.z - 0.85, 0.5, 0.35, 0.25, '#3f7fb0');
    L.go(s.x, s.z, { p: s });
  }
  L.z = z + 0.9 + 3 * 1.5 + 0.8;
  // Monkey bars, run across the top
  const n = 5 + Math.floor(lv / 2), gap = 1.5 + lv * 0.12, zb = L.z;
  for (let i = 0; i < n; i++) L.slab(4, 0.8, '#c9a86a', { gap, y, h: 0.25 });
  for (const x of [-2.1, 2.1]) { L.deco(x, y - 0.05, (zb + L.z) / 2, 0.2, 0.2, L.z - zb, '#2d5a3f'); L.deco(x, y, zb + 0.4, 0.35, y - FLOOR, 0.35, '#2d5a3f'); L.deco(x, y, L.z - 0.2, 0.35, y - FLOOR, 0.35, '#2d5a3f'); }
  // Swings
  const swings = 1 + (lv > 1) + (lv > 4);
  L.slab(5, 2.5, '#2d5a3f', { gap: 1.8, y });
  for (let i = 0; i < swings; i++) {
    const mid = L.z + 4.2, s = L.box(0, y, mid, 3, 0.3, 2, '#3f7fb0'), rope = [-1.3, 1.3].map((x) => L.deco(x, y + 7, mid, 0.08, 7, 0.08, '#6b5a45'));
    const w = 1.25 + lv * 0.06, at = (t) => Math.sin(t * w + i * 2) * 2.1;
    L.slide(s, (t) => ({ z: mid + at(t), y: y + at(t) ** 2 * 0.06 }));
    L.updates.push(() => { const o = s.z - mid; rope.forEach((r) => { r.position.z = mid + o / 2; r.rotation.x = -Math.atan2(o, 7); }); });
    L.go(0, mid, { p: s, when: () => at(L.t) < -1 });
    L.z = mid + 1;
    const next = L.slab(5, 2.5, '#2d5a3f', { gap: 3.2, y, go: false });
    L.go(0, next.z, { p: next, when: () => at(L.t) > 1 });
  }
  // Slide
  const len = y * 1.7, z1 = L.z;
  for (let d = 0; d < len; d += 0.5) L.box(0, y * (1 - (d + 0.5) / len), z1 + d + 0.25, 3, 0.5, 0.5, '#e23b3b', { hidden: true });
  const chute = L.deco(0, 0, z1 + len / 2, 3, 0.25, Math.hypot(len, y), '#e23b3b'); chute.position.y = y / 2 - 0.1; chute.rotation.x = Math.atan2(y, len);
  L.z = z1 + len; L.go(0, L.z - 0.3);
  L.nextGap = 0;
  L.bell();
}

// ---- inside ----
// Two floors of doors. Read the number, take the stairs if you need to.
function findRoom(L, lv) {
  const rounds = 1 + (lv > 2) + (lv > 4), names = shuffle(['Your classroom', 'The art room', 'The science lab', 'The music room']);
  L.begin('Find your classroom', { indoor: true, hint: '100s are downstairs. 200s are upstairs.' });
  for (let r = 0; r < rounds; r++) {
    const step = lv > 3 ? 1 : num(2, 3), base = num(1, 9), rooms = shuffle([100 + base, 100 + base + step, 200 + base, 200 + base + step]), goal = any(rooms);
    const down = rooms.filter((n) => n < 200), up = rooms.filter((n) => n >= 200), a = L.z;
    L.zone(a - 2, a + 20, (on) => { if (on && !L.dead) L.events.board(`${names[r]}: Room ${goal}`); });
    const hall = L.slab(20, 5, '#dcd3c0', { gap: r ? 0 : 1.6 });
    L.sign('⬇ 100s', 5, 3.4, hall.z + 2, { w: 3.4, h: 1, bg: '#24508f', fg: '#ffffff' }); L.sign('⬆ 200s', -5, 3.4, hall.z + 2, { w: 3.4, h: 1, bg: '#24508f', fg: '#ffffff' });
    const z = L.z, H = 4;
    L.box(5, 0, z + 7, 9.4, 0.6, 14, '#dcd3c0');
    for (let i = 0; i < 10; i++) L.box(-5, (i + 1) * 0.4, z + 0.4 + i * 0.8, 9.4, (i + 1) * 0.4 + 0.6, 0.8, i % 2 ? '#a9b7c4' : '#b9c6d2');
    L.box(-5, H, z + 11, 9.4, 0.6, 6, '#c9d5de');
    L.deco(0, H + 1, z + 11, 0.2, 1, 6, '#24508f'); L.box(0, H, z + 7, 0.5, H - 0.1, 14, '#c96b4f');
    const zd = z + 14;
    for (const [list, x0, y] of [[down, 5, 0], [up, -5, H]]) {
      for (const [x, w] of [[x0 + 4.35, 0.7], [x0, 1.6], [x0 - 4.35, 0.7]]) L.box(x, y + 3.6, zd + 0.25, w, 3.6, 0.5, '#c96b4f');
      L.box(x0, y + 3.6, zd + 0.25, 9.4, 1, 0.5, '#c96b4f');
      list.forEach((n, i) => {
        const x = x0 + (i ? -2.4 : 2.4), floor = L.box(x, y, zd + 2.9, 4, 0.5, 4.8, '#efe6d2');
        L.sign(String(n), x, y + 3.1, zd - 0.05, { w: 1.9, h: 0.9, bg: '#ffffff' });
        for (const k of [-1, 1]) L.deco(x + k * 1.45, y + 2.6, zd + 0.2, 0.3, 2.6, 0.7, '#7fb3cc');
        if (n === goal) {
          floor.onLand = () => { if (floor.won) return; floor.won = true; floor.mesh.material = mat('#4fc96a'); L.events.right(r); L.events.board(`Room ${goal}!`); };
          if (y) { L.go(-5, hall.z + 1); L.go(-5, z + 10); }
          else L.go(5, z + 4);
          L.go(x, zd - 1.2); L.go(x, zd + 3.5);
        } else floor.onLand = () => { if (!floor.on) return; L.lastWrong = `That was room ${n}. You need ${goal}!`; L.events.wrong(); L.drop(floor); };
      });
    }
    L.z = zd + 5.3;
    for (let i = 0; i < 9; i++) L.box(-5, H - 0.4 - i * 0.4, L.z + 0.35 + i * 0.7, 9.4, 0.6, 0.7, '#b9c6d2');
    L.box(5, 0, L.z + 3.5, 9.6, 0.6, 7, '#dcd3c0');
    L.z += 6.3; L.go(goal < 200 ? 4 : -4, L.z - 0.5);
  }
  L.zone(L.z, L.z + 5, (on) => { if (on) L.events.board(''); });
  L.slab(20, 4, '#dcd3c0');
  L.bell();
}
// Red light, green light with a teacher.
function teacher(L, lv) {
  const nap = lv === 0, len = 26 + lv * 3;
  L.begin(nap ? 'Nap time' : 'No running in the hall!', { indoor: true, hint: nap ? 'Sneak while the teacher sleeps. FREEZE when she wakes up!' : 'Go when the teacher looks away. FREEZE when she turns around!' });
  const hall = L.slab(12, len, '#d5dde3', { gap: 1.6, go: false }), z0 = hall.z - len / 2;
  for (let z = z0 + 5, i = 0; z < z0 + len - 5; z += 5, i++) nap ? L.box(i % 2 ? 2.4 : -2.4, 0.35, z, 3.6, 0.35, 2, any(['#7cc4ff', '#ff8fab', '#ffd23f'])) : L.box(i % 2 ? 3.6 : -3.6, 2, z, 4.6, 2, 1, i % 2 ? '#3f7fb0' : '#d2703f');
  const who = L.person({ shirt: '#8a4fd0', pants: '#3b3350', hair: '#7a4b2a', long: true, size: 1.35 }, 0, 0, z0 + len - 1.2, 0);
  const go = 3 - lv * 0.12, warn = 0.75 - lv * 0.05, stop = 1.7, all = go + warn + stop;
  const state = (t) => { const k = t % all; return k < go ? 'go' : k < go + warn ? 'warn' : 'stop'; };
  let was = '', inside = false, grace = 0;
  L.zone(z0, z0 + len - 2.5, (on) => { inside = on; was = ''; if (!on && !L.dead) L.events.board(''); });
  L.updates.push((dt, p) => {
    const s = state(L.t), face = s === 'stop' ? Math.PI : s === 'warn' ? 0.9 : 0;
    who.group.rotation.y += (face - who.group.rotation.y) * Math.min(1, 14 * dt);
    who.pose(s === 'stop' ? 'wave' : 'stand', L.t);
    if (!inside || !p) return;
    if (s !== was) { was = s; grace = 0.28; L.events.board(s === 'stop' ? '🛑 FREEZE!' : s === 'warn' ? '⚠️ Get ready to stop...' : nap ? '💤 Tiptoe...' : '🟢 Go!'); }
    grace -= dt;
    if (s === 'stop' && grace <= 0 && (Math.hypot(p.vx, p.vz) > 0.8 || !p.grounded)) L.fail(nap ? 'You woke the teacher!' : "Caught! Go to the principal's office!");
  });
  const hold = () => { const k = L.t % all; return k > go + 0.1; };
  for (let z = z0 + 5, i = 0; z < z0 + len - 5; z += 5, i++) L.go(nap ? 0 : i % 2 ? -1.2 : 1.2, z, { hold });
  L.go(0, z0 + len - 2, { hold });
  L.nextGap = 1.4;
  L.bell();
}
// The principal is right behind you.
function principal(L, lv) {
  L.begin('The principal!', { indoor: true, hint: "You're in trouble. RUN!" });
  L.slab(12, 6, '#d5dde3', { gap: 1.6 });
  const start = L.z, n = 5 + Math.floor(lv / 2);
  for (let i = 0; i < n; i++) {
    const s = L.slab(12, 7.5, '#d5dde3', { gap: i ? 1.9 + lv * 0.1 : 0, go: false }), kind = i % 3;
    if (kind === 1) { L.box(0, 0.8, s.z, 12, 0.8, 0.5, '#d2703f'); L.go(0, s.z + 2.6); }
    else { const k = kind ? 1 : -1; L.box(k * 2.6, 2.4, s.z, 6.8, 2.4, 0.9, '#3f7fb0'); L.go(-k * 3.4, s.z - 1); L.go(-k * 3.4, s.z + 2.4); }
  }
  const end = L.z, boss = L.person({ shirt: '#333c4a', pants: '#262d38', hair: '#8c8c8c', tie: '#e23b3b', size: 1.6 }, 0, 0, start - 8, 0);
  const speed = 4 + lv * 0.13; let on = false, z = start - 9, x = 0;
  boss.group.visible = false;
  L.zone(start - 2, start + 2, (now) => { if (now && !on) { on = true; boss.group.visible = true; L.events.board('🏃 RUN!'); L.events.shout(); } });
  L.zone(end, end + 5, (now) => { if (!L.dead) L.events.board(now ? 'Phew! You got away' : ''); });
  L.updates.push((dt, p) => {
    if (!on || !p) return;
    const free = p.z > end + 0.5;
    if (!free) { z += speed * dt; x += (p.x - x) * dt * 2; }
    boss.group.position.set(x, 0, Math.min(z, end - 2)); boss.pose(free ? 'stand' : 'run', L.t);
    if (!free && z > p.z - 1) L.fail('The principal got you!');
  });
  L.bell();
}
const FOOD = ['🍕', '🍎', '🥦', '🍩', '🌭', '🍌', '🧁', '🥕'];
function lunch(L, lv) {
  L.begin(lv ? 'Food fight!' : 'Snack time', { indoor: true, hint: 'Three splats and you are out' });
  L.slab(12, 4, '#cfd8dd', { gap: 1.6 });
  for (let i = 0; i < 6 + Math.min(4, lv); i++) {
    const table = L.slab(5.4 - lv * 0.2, 4, i % 2 ? '#e8d9b8' : '#cfe3d6', { gap: 1.8 + lv * 0.13, x: lv ? [0, 1, 0, -1][i % 4] : 0, go: false });
    const dir = i % 2 ? 1 : -1, speed = 6.5 + lv * 0.6, span = 30, off = i * 11, at = (t) => dir * (((t * speed + off) % span) - span / 2);
    const m = label(FOOD[(i + lv) % FOOD.length], { w: 1.5, h: 1.5, bg: null, font: 0.8 }); L.group.add(m);
    const h = { x: 0, y: 1, z: table.z, r: 0.5, vx: dir * speed, splat: true };
    L.hazards.push(h);
    L.updates.push(() => { h.x = at(L.t); h.y = 1.1 + Math.sin(L.t * 3 + i) * 0.25; m.position.set(h.x, h.y, h.z); m.rotation.z = L.t * 5 * dir; });
    L.go(table.x, table.z, { p: table, when: () => { for (let s = 0.2; s < 1.6; s += 0.1) if (Math.abs(at(L.t + s) - table.x) < 1.8) return false; return true; } });
  }
  L.bell();
}
function pe(L, lv) {
  L.begin('PE', { indoor: true, hint: 'Dodge, jump, bounce, balance' });
  const rows = 3 + Math.floor(lv / 2), len = 6 + rows * 6, gym = L.slab(14, len, '#d9a35c', { gap: 1.6, go: false }), z0 = gym.z - len / 2;
  L.deco(0, 0.02, gym.z, 0.15, 0.03, len, '#ffffff'); L.go(0, z0 + 2);
  for (let i = 0; i < rows; i++) {
    const z = z0 + 5 + i * 6, w = 1.15 + lv * 0.07, at = (t) => Math.sin(t * w + i * 1.7) * 6, ball = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 18), plain(['#e23b3b|gloss', '#2f6fe0|gloss', '#ff8c2b|gloss'][i % 3]));
    ball.castShadow = true; L.group.add(ball);
    const h = { x: 0, y: 0.75, z, r: 0.75, why: 'Dodgeball! Oof!' }; L.hazards.push(h);
    L.updates.push(() => { h.x = at(L.t); ball.position.set(h.x, 0.75, z); ball.rotation.z = -h.x / 0.75; });
    L.go(0, z + 2.2, { when: () => { for (let s = 0; s < 0.9; s += 0.1) if (Math.abs(at(L.t + s)) < 1.8) return false; return true; } });
    if (i % 2) { L.box(0, 0.7, z + 3.2, 14, 0.7, 0.35, '#ffffff'); L.go(0, z + 4); }
  }
  const tr = L.slab(3.4, 3, '#26313d', { gap: 1.4, h: 0.4, bounce: 15 }); L.deco(0, -0.05, tr.z, 3.9, 0.3, 3.5, '#2f6fe0');
  L.slab(6, 3, '#7cc4ff', { gap: 1.2, y: 3 });
  L.slab(1.3 - lv * 0.09, 9 + lv, '#e8c07a', { y: 3, h: 0.35 });
  L.slab(6, 3, '#7cc4ff', { y: 3 });
  L.slab(8, 4, '#2f6fe0', { gap: 1.2, y: 0 });
  L.bell();
}
function music(L, lv) {
  L.begin('Music', { indoor: true, hint: 'Hop on the beat. Keys come and go!' });
  L.slab(9, 3, '#e9e4da', { gap: 1.6 });
  const beat = 3.4 - lv * 0.12, stay = 0.66;
  for (let i = 0; i < 6 + Math.min(4, lv); i++) {
    const k = L.slab(4, 2.7, i % 2 ? '#2b2f38|gloss' : '#fbfbf6|gloss', { gap: 1.5 + lv * 0.1, x: [0, 1.2, 0, -1.2][i % 4], go: false });
    const own = k.mesh.material, phase = (t) => ((t / beat + (i % 2) / 2) % 1);
    k.onLand = () => L.events.note(i);
    L.updates.push(() => { const f = phase(L.t); k.on = f < stay; k.mesh.material = !k.on ? ghost : f > stay - 0.14 && Math.floor(L.t * 12) % 2 ? mat('#ff8fab|gloss') : own; });
    L.go(k.x, k.z, { p: k, when: () => { const f = phase(L.t + 0.3); return f < 0.18; } });
  }
  L.bell();
}
function library(L, lv) {
  L.begin('Library', { indoor: true, hint: 'Shhh! The books are wobbly' });
  L.slab(9, 3, '#e9e4da', { gap: 1.6 });
  const colors = ['#c4553d', '#2f6fe0', '#3fae55', '#8a4fd0', '#f0a23a'], hold = 1.25 - lv * 0.07;
  for (let i = 0; i < 5 + Math.floor(lv / 2); i++) {
    const y = [0.3, 1.1, 1.8, 1, 0.4][i % 5], s = L.slab(2.8, 2.4, `${colors[i % 5]}|cloth`, { gap: 1.7 + lv * 0.12, x: [0, 1.4, 0, -1.4][i % 4], y, h: 0.9 });
    L.deco(s.x, y - 0.3, s.z - 1.21, 2.6, 0.25, 0.05, '#fbf6e8').position.y = y - 0.45;
    s.onLand = () => { s.falling = true; let t = 0; if (s.set) return; s.set = true; L.updates.push((dt) => { if (!s.on) return; t += dt; s.mesh.position.x = s.x + Math.sin(t * 40) * 0.05; if (t > hold) L.drop(s); }); };
  }
  L.slab(9, 2.6, '#e9e4da', { gap: 1.7 });       // somewhere safe to wait for the shelves
  for (let i = 0; i < 2 + Math.floor(lv / 3); i++) {
    const s = L.slab(3.4, 2.6, '#8a5a35', { gap: 1.8, go: false, h: 1.2 }), w = 0.9 + lv * 0.07, at = (t) => Math.sin(t * w + i * 0.9) * 2.3;
    L.slide(s, (t) => ({ x: at(t) }));
    const prev = L.route.at(-1).p;
    L.go(0, s.z, { p: s, when: () => Math.abs(at(L.t + 0.5) - prev.x) < 1.1 });
  }
  L.slab(9, 3, '#e9e4da', { gap: 1.8, go: true });
  L.bell();
}

export const SECTIONS = {
  bus: (L, lv) => bus(L, lv, false), home: (L, lv) => bus(L, lv, true),
  arrive(L) { L.begin(`Welcome to ${SCHOOL}`, { hint: 'Every bell is a checkpoint' }); L.slab(9, 5, '#cfc9bd', { gap: 0, h: 1 }); L.slab(4, 3, '#b9b2a4', { gap: 1.6 }); L.slab(4, 3, '#b9b2a4', { gap: 1.6, x: 1 }); L.slab(9, 3, '#cfc9bd', { gap: 1.6 }); facade(L); L.nextGap = 0; L.bell(); },
  spelling, math, art, pickup, recess, findRoom, teacher, principal, lunch, pe, music, library,
};
export function startYard(L) { L.slab(10, 8, '#cfc9bd', { h: 1, go: false }); house(L, 0); house(L, -12, '#f6d79b'); L.deco(0, FLOOR, -36, 160, 0.4, 88, '#79c25a'); L.grass(-20, 8); }
