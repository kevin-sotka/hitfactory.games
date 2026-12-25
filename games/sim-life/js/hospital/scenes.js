// The small sit-down games: bottle and burp, buckling up, and solid foods.
// Each has L.play (the rules, every step), L.view (the camera) and L.auto (how the test robot plays it).
import * as THREE from 'three';
import { label } from '../school/level.js';
import { part, soft, ball, plain, makeBaby, makeBottle } from '../school/people.js';
import { drawing } from '../look.js';

const MOM = { shirt: '#d9568c', pants: '#3a4a6b', hair: '#6b4226', long: true }, DAD = { shirt: '#3f7fd0', pants: '#4a4038', hair: '#3a2a1e' };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function room(L, { wall, floor, stripe }) {
  L.hideKid = true; L.focus = 0;
  L.deco(0, 0, 0, 24, 0.4, 14, floor); L.deco(0, 18, -3.6, 40, 18, 0.4, wall); L.deco(0, 1.5, -3.36, 24, 1.5, 0.14, stripe); L.deco(0, 1.62, -3.3, 24, 0.14, 0.26, '#ffffff|paint');
  // A window with the sky outside
  L.deco(-4.4, 5.4, -3.36, 3.3, 3, 0.14, '#ffffff|paint'); const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.6), new THREE.MeshBasicMaterial({ color: '#9fdcff', toneMapped: false })); sky.position.set(-4.4, 3.9, -3.27); L.group.add(sky);
  L.deco(-4.4, 5.2, -3.24, 0.1, 2.6, 0.08, '#ffffff|paint'); L.deco(-4.4, 3.95, -3.24, 2.9, 0.1, 0.08, '#ffffff|paint'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) soft(L.group, 0.32, 3.4, 0.24, '#ff9fb6|cloth', -4.4 + s * (1.55 + i * 0.26), 3.9, -3.1 + (i % 2) * 0.08, 0.12);
  [[3.6, 4.4, 3], [5.6, 3.7, 1], [3.9, 2.9, 4]].forEach(([x, y, i]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.03), drawing(i)); m.position.set(x, y, -3.3); m.rotation.z = (i - 2.5) * 0.04; m.receiveShadow = true; L.group.add(m); });
}
const camera = (L, eye, aim) => { L.view = (e, a, aspect) => { e.set(...eye); if (aspect < 1) { e.z += 2.6; e.y += 0.6; } a.set(...aim); }; };

// ---- bottle and burp ----
export function bottle(L) {
  L.still = true;
  room(L, { wall: '#fbe3c4|plaster', floor: '#d9a35c|wood', stripe: '#8fc7e8|gloss' });
  camera(L, [0.9, 3.5, 5.4], [0, 2.35, 0]);
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.08, 48), plain('#ff9fb6|cloth')); rug.position.set(0, 0.04, 0.4); rug.receiveShadow = true; L.group.add(rug);
  const chair = new THREE.Group(); L.group.add(chair);
  soft(chair, 2, 0.35, 1.5, '#5fa9a3|cloth', 0, 0.95, -0.7, 0.14); soft(chair, 2, 2.6, 0.4, '#5fa9a3|cloth', 0, 2.1, -1.5, 0.18);
  for (const s of [-1, 1]) { soft(chair, 0.34, 0.7, 1.5, '#5fa9a3|cloth', s * 1.05, 1.35, -0.7, 0.14); for (const z of [-1.25, -0.1]) soft(chair, 0.15, 0.8, 0.15, '#8a5a35|wood', s * 0.8, 0.5, z, 0.05); for (let k = -4; k <= 4; k++) { const r = soft(chair, 0.16, 0.13, 0.34, '#8a5a35|wood', s * 0.8, 0.09 + k * k * 0.012, -0.68 + k * 0.29, 0.05); r.rotation.x = -k * 0.08; } }
  const mom = L.person(MOM, 0, 1.05, -0.85, 0); mom.group.scale.setScalar(1.75); chair.add(mom.group);
  const baby = makeBaby(); baby.group.scale.setScalar(1.35); chair.add(baby.group);
  const milk = makeBottle(baby.head, 0, 0.08, 0.82, 0.95); milk.rotation.x = -Math.PI / 2 - 0.35;
  const bubbles = Array.from({ length: 8 }, () => { const b = ball(L.group, 0.09, '#dff4ff|gloss', 0, 0, 0); b.visible = false; b.life = 0; return b; });

  const S = { milk: 1, gas: 0, phase: 'drink', pats: 0, round: 0, k: 0, wait: 0, sip: 0, wild: 0 }, ROUNDS = 3, NEED = 4;
  L.state = S;
  const zone = () => [0.58 - S.round * 0.02, 0.82 + (S.round === 0 ? 0.04 : 0)];
  const spot = (t) => 0.5 - Math.cos(t * (2.5 + S.round * 0.5)) * 0.5;        // the burp needle swings back and forth
  L.begun = () => L.events.section({ name: 'Drink your milk!', hint: 'Hold to drink. Let go when the bubbles get high!' });
  L.auto = () => ({ x: 0, z: 0, down: S.phase === 'drink' && S.gas < 0.7 && !(S.rest && S.gas > 0.25), jump: S.phase === 'burp' && S.wait <= 0 && spot(S.k) > zone()[0] + 0.04 && spot(S.k) < zone()[1] - 0.03 });
  L.play = (dt, p, input) => {
    const press = input.jump; input.jump = false; S.wait -= dt; S.k += dt;
    if (S.phase === 'drink') {
      const on = input.down && S.wait <= 0; S.rest = !on && S.gas > 0.2;
      S.gas = clamp(S.gas + (on ? 0.36 + S.round * 0.05 : -0.42) * dt, 0, 1.01);
      if (on) { S.milk -= 0.085 * dt * 1.3; if ((S.sip -= dt) <= 0) { S.sip = 0.24; L.events.play('slurp'); } }
      S.drinking = on;
      if (S.gas > 1) { L.events.play('spit'); L.fail('Too many bubbles! Spit-up!'); return; }
      L.events.meters([['Milk', S.milk, '#fffaf0'], ['Bubbles', S.gas, S.gas > 0.72 ? '#ff5a4a' : '#7cc4ff']]);
      if (S.milk <= 1 - (S.round + 1) / ROUNDS) { S.phase = 'burp'; S.pats = 0; S.wait = 0.9; S.drinking = false; L.events.section({ name: 'Time to burp!', hint: 'Press when the bar is in the green' }); L.events.play('chime'); }
    } else {
      const v = spot(S.k), [a, b] = zone();
      if (press && S.wait <= 0) {
        S.wait = 0.22;
        if (v >= a && v <= b) { S.pats++; S.hit = 0.25; L.events.play('pat'); L.events.board(['Pat!', 'Pat pat!', 'Almost...', 'BUUURP!'][Math.min(3, S.pats - 1)]); }
        else { S.pats = Math.max(0, S.pats - 1); L.events.play('buzz'); L.events.board('Hic! Too ' + (v < a ? 'soft' : 'hard')); }
        if (S.pats >= NEED) {
          S.round++; S.wild = 1.3; S.gas = 0; L.events.play('burp', S.round);
          for (const u of bubbles) { u.visible = true; u.life = 1.4; u.position.set((Math.random() - 0.5) * 0.4, 2.7, 0.5); u.v = [(Math.random() - 0.5) * 2, 1 + Math.random() * 1.6, 1 + Math.random() * 1.5]; }
          if (S.round >= ROUNDS) { L.events.meters(); L.events.board('💨 THE BIGGEST BURP EVER!'); L.events.win(); return; }
          S.phase = 'drink'; S.wait = 1.4; L.events.section({ name: ['', 'Good one! More milk!', 'Last bit of milk!'][S.round], hint: 'Hold to drink. Watch the bubbles!' });
        }
      }
      L.events.meters([['Burp', S.pats / NEED, '#ffd23f'], ['Pat!', v, '#ff8fab', a, b]]);
    }
  };
  L.updates.push((dt) => {
    S.wild = Math.max(0, S.wild - dt); S.hit = Math.max(0, (S.hit ?? 0) - dt);
    const burping = S.phase === 'burp', shake = S.wild > 0 ? Math.sin(L.t * 50) * 0.03 * S.wild : 0;
    chair.rotation.x = Math.sin(L.t * 1.3) * 0.045;
    mom.pose('sit', L.t); mom.body.position.y = -0.1; mom.arms[0].rotation.set(-1.15, 0, 0.35); mom.arms[1].rotation.set(burping ? -1.25 + (S.hit > 0.1 ? 0.35 : 0) : -1.35, 0, -0.35); mom.head.rotation.x = 0.2;
    baby.group.position.set(shake, burping ? 1.3 : 1.24, 0.2); baby.group.rotation.y = burping ? 0 : -0.75; baby.group.rotation.x = burping ? 0.14 + (S.hit > 0.1 ? 0.12 : 0) : -0.28;
    baby.pose('sit', L.t); baby.arms[0].rotation.set(burping ? 0 : -1.5, 0, burping ? -0.6 : 0.5); baby.arms[1].rotation.set(burping ? 0 : -1.5, 0, burping ? 0.6 : -0.5);
    baby.head.rotation.x = S.wild > 0 ? -0.35 : 0; baby.body.scale.x = 1 + S.gas * 0.12;
    baby.open(S.wild > 0 ? 1.5 : S.drinking ? 0.6 + Math.sin(L.t * 20) * 0.3 : 0.1);
    milk.visible = !burping && S.wild <= 0; milk.position.z = 0.82 + (S.drinking ? Math.sin(L.t * 20) * 0.015 : 0.1);
    for (const b of bubbles) { if (b.life <= 0) { b.visible = false; continue; } b.life -= dt; b.position.x += b.v[0] * dt; b.position.y += b.v[1] * dt; b.position.z += b.v[2] * dt; b.scale.setScalar(0.09 + (1.4 - b.life) * 0.1); }
  });
}

// ---- strapped in ----
export function buckle(L) {
  L.still = true;
  L.hideKid = true; L.focus = 0;
  camera(L, [2.5, 4.2, 4.3], [0.05, 2.15, -0.7]);
  L.deco(0, 0, 0, 40, 0.4, 30, '#555c66|asphalt');
  for (let i = 0; i < 7; i++) L.deco(-9 + i * 3, 0.02, -8, 0.16, 0.03, 6, '#ffffff|paint');
  L.deco(0, 12, -14, 40, 12, 2, '#f4f6f8|plaster'); L.deco(0, 1, -12.9, 40, 1, 0.3, '#7fc4c0|gloss');
  for (let i = -5; i < 6; i++) for (const y of [4.6, 8.4]) { L.deco(i * 3.4, y + 0.2, -12.95, 2.4, 2.4, 0.2, '#ffffff|paint'); L.deco(i * 3.4, y, -12.85, 2, 2, 0.2, '#bfe6ff'); }
  L.sign('HOSPITAL', 0, 5.75, -12.7, { w: 7, h: 1.2, bg: '#d63c3c', fg: '#ffffff' }).rotation.y = 0;
  // A cut-open car, so you can see who is sitting where
  const car = new THREE.Group(); L.group.add(car);
  soft(car, 3.5, 0.75, 5.6, '#d8332f|gloss', 0, 0.75, -0.6, 0.3); soft(car, 3.1, 0.3, 4.4, '#3b4252|cloth', 0, 1.02, -0.6, 0.1);
  for (const s of [-1, 1]) soft(car, 0.26, 0.55, 4.6, '#d8332f|gloss', s * 1.62, 1.3, -0.8, 0.12);
  for (const x of [-1.7, 1.7]) for (const z of [-2.4, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 26), plain('#1d2126|paint')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; car.add(w); ball(car, 0.26, '#d5dde3|metal', x * 1.1, 0.55, z, 0.4, 1, 1); }
  for (const x of [-0.78, 0.78]) { soft(car, 1.25, 0.3, 1.1, '#6a7388|cloth', x, 1.3, -2.1, 0.12); soft(car, 1.25, 1.4, 0.3, '#6a7388|cloth', x, 1.95, -2.7, 0.14); }
  soft(car, 1.25, 0.3, 1.1, '#6a7388|cloth', -0.78, 1.3, 0, 0.12); soft(car, 1.25, 0.8, 0.3, '#6a7388|cloth', -0.78, 1.65, -0.62, 0.14);
  // The baby's car seat, in the wrong place
  soft(car, 1.25, 0.4, 1.1, '#4fb4a0|cloth', 0.78, 1.36, 0, 0.18); soft(car, 1.3, 1.05, 0.34, '#4fb4a0|cloth', 0.78, 1.8, -0.56, 0.17); for (const s of [-1, 1]) soft(car, 0.24, 0.75, 0.9, '#3f9886|cloth', 0.78 + s * 0.6, 1.75, -0.1, 0.11);
  const dash = soft(car, 3.2, 0.55, 0.5, '#2c313d|paint', 0, 1.35, 1.6, 0.16); void dash;
  const wheel = new THREE.Group(); wheel.position.set(0.78, 1.72, 1.02); wheel.rotation.x = -0.45; car.add(wheel);
  { const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 12, 36), plain('#1d2126|gloss')); r.castShadow = true; wheel.add(r); for (let i = 0; i < 3; i++) { const b = soft(wheel, 0.07, 0.4, 0.05, '#1d2126|gloss', 0, 0, 0, 0.02); b.rotation.z = i * 2.09; b.position.set(-Math.sin(i * 2.09) * -0.2, Math.cos(i * 2.09) * -0.2, 0); } ball(wheel, 0.12, '#d8332f|gloss', 0, 0, 0.02, 1, 1, 0.5); }
  const baby = makeBaby(); baby.group.position.set(0.78, 1.42, -0.08); baby.group.scale.setScalar(1.05); car.add(baby.group);
  const mom = L.person(MOM, -0.8, 1.72, -2.15, 0), dad = L.person(DAD, 0.8, 1.72, -2.15, 0); car.add(mom.group, dad.group);
  const straps = [[-0.13, 0.52, 0.17, 0.09, 0.36, 0.1], [0.13, 0.52, 0.17, 0.09, 0.36, -0.1], [0, 0.36, 0.2, 0.44, 0.08, 0]].map(([x, y, z, w, h, r]) => { const m = soft(baby.group, w, h, 0.04, '#26313d|cloth', x, y, z, 0.015); m.rotation.z = r; m.visible = false; return m; });
  const clip = soft(baby.group, 0.16, 0.14, 0.07, '#e23b3b|gloss', 0, 0.4, 0.23, 0.03); clip.visible = false;

  const S = { n: 0, k: 0, wait: 0.6, talk: -1, line: -1 }; L.state = S;
  const TALK = [['Dad: All buckled up. Good job!', 2.3], ['Mom: Honey... why are WE in the back?', 2.6], ["Dad: Then who's driving?!", 2.2], ['Baby: Goo goo VROOM!', 1.8]];
  const spot = (t) => 0.5 - Math.cos(t * (2.2 + S.n * 0.55)) * 0.5;
  const zone = () => [0.55 - S.n * 0.02, 0.8 - S.n * 0.02];
  L.begun = () => L.events.section({ name: 'Buckle up!', hint: 'Press when the bar is in the green. Three clicks!' });
  L.auto = () => ({ x: 0, z: 0, down: false, jump: S.talk < 0 && S.wait <= 0 && spot(S.k) > zone()[0] + 0.04 && spot(S.k) < zone()[1] - 0.04 });
  L.play = (dt, p, input) => {
    const press = input.jump; input.jump = false; S.wait -= dt; S.k += dt;
    if (S.talk < 0) {
      const v = spot(S.k), [a, b] = zone();
      L.events.meters([['Strap', S.n / 3, '#ffd23f'], ['Click!', v, '#ff8fab', a, b]]);
      if (!press || S.wait > 0) return;
      S.wait = 0.35;
      if (v < a || v > b) { L.events.play('buzz'); L.events.board('Missed the buckle!'); return; }
      straps[S.n++].visible = true; L.events.play('click'); L.events.board(['CLICK!', 'CLICK CLICK!', 'All strapped in!'][S.n - 1]);
      if (S.n === 3) { clip.visible = true; S.talk = 1.1; L.events.meters(); }
    } else if ((S.talk -= dt) <= 0) {
      S.line++;
      if (S.line >= TALK.length) { L.events.board(''); L.events.win(); return; }
      L.events.board(TALK[S.line][0]); S.talk = TALK[S.line][1]; if (S.line === 3) L.events.play('giggle');
    }
  };
  L.updates.push((dt) => {
    const shock = S.line >= 2; S.look = (S.look ?? 0) + ((S.line >= 0 ? 1 : 0) - (S.look ?? 0)) * Math.min(1, dt * 3);
    baby.pose('sit', L.t); baby.body.position.y = -0.02;
    for (const [i, a] of baby.arms.entries()) a.rotation.set(-1.4 * S.look, 0, (i ? 1 : -1) * (0.5 - S.look * 0.7));
    wheel.rotation.z = Math.sin(L.t * 5) * 0.5 * S.look; baby.open(S.line >= 3 ? 1.1 : 0.15);
    for (const [i, q] of [mom, dad].entries()) { q.pose('sit', L.t); q.body.position.y = -0.42; if (shock) for (const [j, a] of q.arms.entries()) { a.rotation.x = 0; a.rotation.z = (j ? 1 : -1) * (2.4 + Math.sin(L.t * 16 + i) * 0.2); } q.head.rotation.y = S.line === 1 ? (i ? -0.7 : 0.7) : 0; }
    car.position.y = Math.sin(L.t * 38) * 0.008 * S.look;
  });
}

// ---- solid foods ----
const YUM = ['🍌', '🥕', '🍎', '🍐', '🥣', '🍠', '🧀', '🥑', '🫐'], YUCK = ['🧦', '🧼', '🌶️', '🪨', '🔑'];
export function solids(L) {
  room(L, { wall: '#d6ecd2|plaster', floor: '#e9d8bd|tile', stripe: '#ffffff|gloss' });
  camera(L, [0, 3.5, 6.9], [0, 3, 0]);
  L.deco(0, 2, -2.7, 9, 2, 1.1, '#6fa8b5|paint').position.x = 6.6; L.deco(6.6, 2.1, -2.6, 9.2, 0.14, 1.3, '#e8dcc6|concrete');
  soft(L.group, 1.9, 4.2, 1.2, '#f7f7f2|gloss', -8.2, 2.1, -2.6, 0.2); soft(L.group, 0.1, 0.9, 0.12, '#8d97a3|metal', -7.5, 2.8, -1.95, 0.04);
  const mom = L.person({ ...MOM, size: 1.7 }, -4.7, 0, -1.4, 0.55), dad = L.person({ ...DAD, size: 1.8 }, 4.8, 0, -1.5, -0.55);
  const chair = new THREE.Group(); L.group.add(chair);
  for (const a of [-0.62, 0.62]) for (const b of [-0.5, 0.5]) { const l = soft(chair, 0.13, 1.35, 0.13, '#c79a62|wood', a, 0.8, b, 0.05); l.rotation.z = a * 0.16; ball(chair, 0.14, '#26313d|gloss', a * 1.12, 0.14, b); }
  soft(chair, 1.25, 0.16, 1.1, '#ffd23f|gloss', 0, 1.45, 0, 0.07); soft(chair, 1.25, 1.35, 0.18, '#ffd23f|gloss', 0, 2.05, -0.55, 0.09); soft(chair, 1.75, 0.12, 0.85, '#ffffff|gloss', 0, 1.95, 0.68, 0.05); soft(chair, 1.55, 0.06, 0.65, '#e6eef2|gloss', 0, 2, 0.68, 0.03);
  const baby = makeBaby(); baby.group.position.set(0, 1.5, 0); baby.group.scale.setScalar(1.35); chair.add(baby.group);
  soft(baby.group, 0.4, 0.3, 0.03, '#8fd0f0|cloth', 0, 0.46, 0.175, 0.015);
  const mess = [];
  const S = { x: 0, full: 0.12, yucks: 0, next: 0.8, held: 0, chew: 0, n: 0, plane: 0, face: 0 }, MOUTH = 2.42; L.state = S;
  const foods = [];
  const make = (text, size) => { const m = label(text, { w: size, h: size, bg: null, font: 0.8 }); m.rotation.y = 0; m.castShadow = true; L.group.add(m); return m; };
  function toss() {
    S.n++;
    const hard = S.full, plane = S.n % 9 === 0, yuck = !plane && Math.random() < 0.24 + hard * 0.16;
    const x = clamp(S.x + (Math.random() - 0.5) * (plane ? 3 : 5.4), -3.2, 3.2), side = Math.random() < 0.5 ? -1 : 1;
    const f = { x, from: x + side * (1 + Math.random() * 1.4), y: plane ? 6.4 : 6.8, v: plane ? 1.35 : 2 + hard * 1.5 + Math.random() * 0.5, yuck, plane, spin: (Math.random() - 0.5) * 4, m: make(plane ? '✈️' : yuck ? YUCK[S.n % YUCK.length] : YUM[Math.floor(Math.random() * YUM.length)], plane ? 1.5 : 0.95) };
    if (plane) { f.spoon = soft(L.group, 0.12, 0.09, 1, '#d5dde3|metal', 0, 0, 0, 0.04); f.bowl = ball(L.group, 0.24, '#ffb14a|gloss', 0, 0, 0, 1, 0.6, 1); L.events.board('✈️ Here comes the airplane!'); }
    f.at = (y) => { const k = clamp((y - MOUTH) / (6.6 - MOUTH)); return f.x + (f.from - f.x) * k * k + (plane ? Math.sin(y * 2.4) * 1.1 * Math.min(1, k * 4) : 0); };
    foods.push(f);
  }
  const drop = (f) => { L.group.remove(f.m); if (f.spoon) L.group.remove(f.spoon, f.bowl); foods.splice(foods.indexOf(f), 1); };
  const splash = (x, y, z, c, n = 3) => { for (let i = 0; i < n; i++) { const b = ball(L.group, 0.1 + Math.random() * 0.1, c, x, y, z); mess.push({ b, v: [(Math.random() - 0.5) * 4, 2 + Math.random() * 2, Math.random() * 2], still: false }); } while (mess.length > 60) L.group.remove(mess.shift().b); };
  L.begun = () => L.events.section({ name: 'Your first real food!', hint: 'Roll left and right to catch it. Yucky? Press SPIT!' });
  L.auto = () => {
    const good = foods.filter((f) => !f.yuck).sort((a, b) => (a.y - MOUTH) / a.v - (b.y - MOUTH) / b.v)[0]; let dx = good ? good.at(MOUTH) - S.x : 0;
    const bad = foods.find((f) => f.yuck && f.y < 3.6 && f.y > 2 && Math.abs(f.at(f.y) - S.x) < 0.95); if (bad) dx = S.x > bad.at(bad.y) ? (S.x > 3 ? -9 : 1) : (S.x < -3 ? 9 : -1);
    return { x: Math.abs(dx) > 0.08 ? -clamp(dx * 3, -1, 1) : 0, z: 0, down: false, jump: S.held > 0 && S.held < 0.8 };
  };
  L.play = (dt, p, input) => {
    const press = input.jump; input.jump = false;
    S.x = clamp(S.x - clamp(input.x, -1, 1) * 6.4 * dt, -3.4, 3.4); S.lean = -clamp(input.x, -1, 1);
    S.full -= 0.008 * dt; S.chew -= dt; S.face -= dt;
    if ((S.next -= dt) <= 0) { toss(); S.next = 1.35 - S.full * 0.5; }
    if (S.held > 0) {
      if (press) { S.held = 0; S.face = 0; L.events.play('spit'); L.events.board('PTOOEY!'); splash(S.x, MOUTH, 1.2, '#a4cf5f|gloss', 4); }
      else if ((S.held -= dt) <= 0) { S.yucks++; L.events.play('splat'); L.events.board(`🤢 Yuck! ${S.yucks} of 3`); if (S.yucks >= 3) { L.fail('Too much yuck!'); return; } }
    }
    for (const f of [...foods]) {
      const was = f.y; f.y -= f.v * dt; const x = f.at(f.y);
      if (was > MOUTH - 0.1 && f.y <= MOUTH + 0.22 && f.y > MOUTH - 0.35 && Math.abs(x - S.x) < (f.plane ? 0.72 : 0.6)) {
        drop(f);
        if (f.yuck) { S.held = 0.95; S.face = 0.95; L.events.play('gasp'); L.events.board('🤢 SPIT IT OUT!'); }
        else { S.full += f.plane ? 0.12 : 0.045; S.chew = 0.5; L.events.play('munch'); if (f.plane) { L.events.play('giggle'); L.events.board('Yum yum yum!'); } }
        if (S.full >= 1) { L.events.meters(); L.events.board('🎉 All full! Such a big kid!'); L.events.win(); return; }
      } else if (f.y < 0.25) { splash(x, 0.2, 0.7, f.yuck ? '#8a7f6a|gloss' : ['#ffb14a|gloss', '#e8574a|gloss', '#9bcf5a|gloss'][S.n % 3]); L.events.play('splat'); drop(f); }
    }
    if (S.full <= 0) { L.fail('Still hungry! WAAAH!'); return; }
    L.events.meters([['Tummy', S.full, '#7be07b'], ['Yucks', S.yucks / 3, '#ff5a4a']]);
  };
  L.updates.push((dt) => {
    chair.position.x += (S.x - chair.position.x) * Math.min(1, 24 * dt); chair.rotation.z = -(S.lean ?? 0) * 0.05;
    baby.pose(L.done ? 'wave' : 'sit', L.t); baby.legs[0].rotation.x = baby.legs[1].rotation.x = -1.4;
    const near = foods.some((f) => f.y < MOUTH + 1.2 && f.y > MOUTH && Math.abs(f.at(MOUTH) - S.x) < 1);
    baby.open(S.chew > 0 ? 0.4 + Math.sin(L.t * 24) * 0.4 : S.held > 0 ? 0.2 : near ? 1.4 : 0.25); baby.head.rotation.z = S.held > 0 ? Math.sin(L.t * 30) * 0.12 : 0; baby.body.scale.x = 1 + S.full * 0.16;
    mom.pose('wave', L.t); dad.pose(foods.some((f) => f.plane) ? 'wave' : 'stand', L.t);
    if (L.done) for (const f of [...foods]) drop(f);
    for (const f of foods) { const x = f.at(f.y); f.m.position.set(x, f.y + (f.plane ? 0.55 : 0), 0.75); f.m.rotation.z = f.plane ? 0.2 : f.spin * L.t * 0.4; if (f.spoon) { f.bowl.position.set(x, f.y, 0.75); f.spoon.position.set(x, f.y + 0.05, 1.35); } }
    for (const q of mess) { if (q.still) continue; q.v[1] -= 14 * dt; q.b.position.x += q.v[0] * dt; q.b.position.y += q.v[1] * dt; q.b.position.z += q.v[2] * dt; if (q.b.position.y < 0.05) { q.still = true; q.b.position.y = 0.03; q.b.scale.y *= 0.25; q.b.scale.x *= 1.7; q.b.scale.z *= 1.7; } }
  });
}
