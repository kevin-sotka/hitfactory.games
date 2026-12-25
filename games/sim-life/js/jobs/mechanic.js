// The mechanic: three broken cars. Pick the right tool, then fix a flat, put out a fire and bolt on a drive shaft.
import * as THREE from 'three';
import { makePerson, soft, ball, plain, part } from '../school/people.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const TOOLS = [['🛞', 'air pump'], ['🧯', 'fire extinguisher'], ['🔧', 'wrench']];
const JOBS = [
  { say: '"It goes flup, flup, flup!"', hint: 'Which tool fixes a flat tire?', tool: 0, car: 0 },
  { say: '"Is it supposed to be ON FIRE?!"', hint: 'Which tool puts out a fire?', tool: 1, car: 1 },
  { say: '"Something fell out on the road..."', hint: 'Which tool bolts on a drive shaft?', tool: 2, car: 2 },
];
export function mechanic(L) {
  L.hideKid = true; L.focus = 0; L.theme = 'garage';
  L.deco(0, 0, 0, 40, 0.4, 24, '#b9bec4|concrete'); L.deco(0, 11, -5, 40, 11, 0.4, '#c96b4f|brick'); L.deco(0, 1.6, -4.75, 40, 1.6, 0.2, '#24508f|paint');
  L.sign('FIX IT GARAGE', 1.9, 5.3, -4.6, { w: 6.6, h: 1.1, bg: '#ffd23f', fg: '#26313d' }).rotation.y = 0;
  for (const s of [-1, 1]) { soft(L.group, 3.4, 2.4, 1.1, '#d8332f|gloss', s * 7.6, 1.2, -3.9, 0.1); for (let i = 0; i < 4; i++) { soft(L.group, 3.1, 0.44, 0.1, '#e8574a|gloss', s * 7.6, 0.45 + i * 0.52, -3.32, 0.04); soft(L.group, 1, 0.07, 0.1, '#d5dde3|metal', s * 7.6, 0.52 + i * 0.52, -3.24, 0.03); } }
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.24, 12, 28), plain('#1d2126|paint')); t.position.set(-5 + (i % 3 === 2 ? 0.6 : (i % 3) * 1.2), i > 2 ? 4.4 : 5.4, -4.5); if (i > 2) t.position.x = -4.4 + (i - 3) * 1.2; t.castShadow = true; L.group.add(t); }
  for (const z of [-1.1, 1.1]) soft(L.group, 6, 0.18, 0.5, '#ffb14a|paint', 0, 0.1, z, 0.06);
  L.view = (eye, aim, aspect) => { eye.set(1.5, 3.7, aspect < 1 ? 12.5 : 8.6); aim.set(0, 1.9, 0); };
  L.still = false;
  const me = makePerson({ shirt: '#24508f', pants: '#24508f', hair: '#6b4226', size: 1.45 }); me.group.position.set(-3.9, 0, 1.6); me.group.rotation.y = 0.9; L.group.add(me.group);
  const cap = soft(me.head, 0.52, 0.16, 0.5, '#d8332f|cloth', 0, 0.26, 0, 0.07); void cap; soft(me.head, 0.4, 0.05, 0.26, '#d8332f|cloth', 0, 0.21, 0.32, 0.02);
  const owner = makePerson({ shirt: '#ffb14a', hair: '#3a2a1e', long: true, size: 1.4 }); owner.group.position.set(4.3, 0, 1.4); owner.group.rotation.y = -0.7; L.group.add(owner.group);

  const rigs = JOBS.map((j) => { const g = new THREE.Group(), m = L.cars?.[j.car]?.clone(); if (m) { m.traverse((c) => { c.userData.model = true; }); m.rotation.y = -Math.PI / 2; m.position.set(0, 0, 0); g.add(m); } g.scale.setScalar(1.25); g.visible = false; L.group.add(g); return g; });
  const flames = Array.from({ length: 4 }, (_, i) => { const x = -2.1 + i * 1.4, g = new THREE.Group(); g.position.set(x, 1.7, 1.1); L.group.add(g); const f = [['#ff5a1f', 0.5, 0], ['#ffb12e', 0.36, 0.05], ['#fff0a0', 0.2, 0.1]].map(([c, r, y]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, toneMapped: false })); m.position.y = y; m.position.z = y * 4; g.add(m); return m; }); void f; g.visible = false; return { g, x, hp: 0 }; });
  const foam = Array.from({ length: 26 }, () => { const b = ball(L.group, 0.16, '#ffffff|cloth', 0, -9, 0); b.life = 0; return b; }); let puff = 0;
  const shaft = new THREE.Group(); L.group.add(shaft); { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 16), plain('#aab4bd|metal')); r.rotation.z = Math.PI / 2; r.castShadow = true; shaft.add(r); for (const x of [-1.6, 1.6]) part(shaft, 0.3, 0.5, 0.5, '#8b949e|metal', x, 0, 0); } shaft.visible = false;
  const nozzle = new THREE.Group(); L.group.add(nozzle); ball(nozzle, 0.32, '#d8332f|gloss', 0, 0, 0, 0.8, 1.5, 0.8); ball(nozzle, 0.12, '#26313d|gloss', 0, 0.5, -0.12); nozzle.visible = false;

  const S = { n: 0, phase: 'in', t: 0, pick: 1, edge: 0, bad: 0, air: 0, tires: 0, bolts: 0, k: 0, wait: 0, x: 0, burn: 0, was: false }; L.state = S;
  const job = () => JOBS[S.n], spot = (t) => 0.5 - Math.cos(t * 2.9) * 0.5, green = [0.6, 0.82], full = [0.74, 0.9];
  const strike = (why) => { S.bad++; L.events.play('buzz'); L.events.board(`${why} Oopsies: ${S.bad} of 3`); if (S.bad >= 3) L.fail('You broke it MORE!'); };
  const menu = () => L.events.board(TOOLS.map(([t], i) => (i === S.pick ? `[ ${t} ]` : `  ${t}  `)).join('  '));
  const arrive = () => { S.phase = 'in'; S.t = 0; S.air = 0.2; S.tires = S.bolts = 0; S.burn = 0.2; S.pick = 1; rigs.forEach((r, i) => { r.visible = i === S.n; }); L.events.meters(); L.events.board(''); L.events.play('honk', 300); };
  L.begun = () => { arrive(); L.events.section({ name: 'Open for business!', hint: 'Left and right to choose. Press Fix!' }); };
  const fixed = () => { S.phase = 'out'; S.t = 0; L.events.meters(); L.events.play('wrench'); L.events.board(['Good as new!', 'Not on fire anymore!', 'It drives again!'][S.n]); };
  L.auto = () => {
    if (S.phase === 'pick') return { x: S.edge ? 0 : S.pick > job().tool ? 1 : S.pick < job().tool ? -1 : 0, z: 0, jump: S.pick === job().tool, down: false };
    if (S.phase !== 'work') return { x: 0, z: 0, jump: false, down: false };
    if (S.n === 0) return { x: 0, z: 0, jump: false, down: !S.was && S.air < 0.8 };
    if (S.n === 1) { const f = flames.filter((q) => q.hp > 0).sort((a, b) => Math.abs(a.x - S.x) - Math.abs(b.x - S.x))[0]; return { x: f ? -clamp((f.x - S.x) * 3, -1, 1) : 0, z: 0, jump: false, down: true }; }
    return { x: 0, z: 0, down: false, jump: S.wait <= 0 && spot(S.k) > green[0] + 0.04 && spot(S.k) < green[1] - 0.04 };
  };
  L.play = (dt, p, input) => {
    const press = input.jump, down = !!input.down, side = -Math.sign(Math.abs(input.x) > 0.4 ? input.x : 0); input.jump = false; S.t += dt; S.wait -= dt; S.k += dt;
    if (S.phase === 'in' && S.t > 1.3) { S.phase = 'say'; S.t = 0; L.events.board(job().say); }
    else if (S.phase === 'say' && S.t > 2.2) { S.phase = 'pick'; S.edge = 0; menu(); L.events.section({ name: job().hint, hint: 'Left, right, then Fix!' }); }
    else if (S.phase === 'pick') {
      if (side && !S.edge) { S.pick = clamp(S.pick + side, 0, 2); L.events.play('click'); menu(); } S.edge = side;
      if (press) {
        if (S.pick !== job().tool) strike(`Not the ${TOOLS[S.pick][1]}!`);
        else { S.phase = 'work'; S.t = 0; S.was = true; L.events.play('chime'); L.events.board(''); if (S.n === 1) for (const f of flames) f.hp = 1; L.events.section([{ name: 'Pump it up!', hint: 'Hold Fix. Let go in the green!' }, { name: 'Put it out!', hint: 'Hold Fix to spray. Move left and right!' }, { name: 'Tighten the bolts!', hint: 'Press when the bar is in the green' }][S.n]); }
      }
    } else if (S.phase === 'work' && S.n === 0) {
      if (S.was) { if (!down) S.was = false; }      // let go of the button first
      else if (down) { S.air += 0.42 * dt; S.pump = true; if (S.air > 1) { L.events.play('pop'); S.air = 0.1; S.pump = false; S.was = true; strike('POP!'); return; } }
      else if (S.pump) { S.pump = false; if (S.air >= full[0] && S.air <= full[1]) { S.tires++; S.air = 0.1; L.events.play('right', S.tires); L.events.board(`Tire ${S.tires} of 3!`); if (S.tires === 3) { fixed(); return; } } }
      L.events.meters([['Tires', S.tires / 3, '#7be07b'], ['Air', S.air, '#ffd23f', ...full]]);
    } else if (S.phase === 'work' && S.n === 1) {
      S.x = clamp(S.x + side * Math.min(1, Math.abs(input.x)) * 3.6 * dt, -2.6, 2.6); S.spray = down;
      let left = 0; for (const f of flames) { if (f.hp <= 0) continue; f.hp = down && Math.abs(f.x - S.x) < 0.75 ? f.hp - 0.62 * dt : Math.min(1, f.hp + 0.05 * dt); left += Math.max(0, f.hp); if (f.hp <= 0) L.events.play('splat'); }
      S.burn += 0.045 * dt; if (S.burn > 1) { L.fail('The whole car is toast!'); return; }
      L.events.meters([['Fire', left / 4, '#ff7a2e'], ['Toast', S.burn, '#26313d']]); if (left <= 0) { S.spray = false; fixed(); }
    } else if (S.phase === 'work') {
      const v = spot(S.k);
      if (press && S.wait <= 0 && S.t > 0.4) { S.wait = 0.3; if (v >= green[0] && v <= green[1]) { S.bolts++; L.events.play('pat'); L.events.play('right', S.bolts); if (S.bolts === 4) { fixed(); return; } } else strike(v < green[0] ? 'Too loose!' : 'Too tight!'); }
      L.events.meters([['Bolts', S.bolts / 4, '#7be07b'], ['Turn!', v, '#ff8fab', ...green]]);
    } else if (S.phase === 'out' && S.t > 2.4) { if (S.n === 2) { S.phase = 'done'; L.events.board('Three cars fixed! Keep the change!'); L.events.win(); return; } S.n++; arrive(); }
  };
  L.updates.push((dt) => {
    const g = rigs[S.n], k = clamp(S.t / 1.3), lift = S.n === 2 && S.phase !== 'in' ? 1 : 0; S.up = (S.up ?? 0) + ((S.phase === 'out' || S.phase === 'done' ? 0 : lift) - (S.up ?? 0)) * Math.min(1, 4 * dt);
    const gone = S.phase === 'out' ? Math.max(0, S.t - 1.3) : 0;
    g.position.set(S.phase === 'in' ? 16 * (1 - k) ** 2 : -gone * gone * 16, S.up * 1.15 + (S.phase === 'done' ? 0 : Math.sin(L.t * 40) * 0.006), 0);
    const flat = S.n === 0 && !['out', 'done'].includes(S.phase); g.rotation.z = flat ? 0.07 * (1 - S.tires / 3) : 0;
    const lit = S.n === 1 && !['out', 'done'].includes(S.phase);
    for (const f of flames) { const hp = S.phase === 'work' ? f.hp : 1; f.g.visible = lit && hp > 0; f.g.position.x = f.x + (S.phase === 'in' ? g.position.x : 0); f.g.scale.set(0.5 + hp * 0.7, (0.5 + hp * 0.9) * (1 + Math.sin(L.t * 17 + f.x * 5) * 0.18), 0.8); }
    nozzle.visible = S.n === 1 && S.phase === 'work'; nozzle.position.set(S.x, 0.9, 3.4);
    if (S.spray && S.n === 1 && S.phase === 'work') for (puff += dt; puff > 0.03; puff -= 0.03) { const b = foam.find((q) => q.life <= 0); if (b) { b.life = 0.45; b.position.set(S.x, 1.4, 3.2); b.v = (Math.random() - 0.5) * 1.4; } }
    for (const b of foam) { if (b.life > 0) { b.life -= dt; b.position.x += b.v * dt; b.position.y += 0.9 * dt; b.position.z -= 4.6 * dt; b.scale.setScalar(0.12 + (0.45 - b.life) * 0.5); } b.visible = b.life > 0; }
    shaft.visible = S.n === 2 && S.phase !== 'done' && (S.phase !== 'out'); const b = S.phase === 'work' ? S.bolts / 4 : 0; shaft.position.set(0, S.phase === 'work' ? 0.9 + b * 0.35 : 0.35, 1.2); shaft.rotation.z = S.phase === 'work' ? (1 - b) * 0.16 : 0.1; shaft.rotation.y = S.phase === 'work' ? 0 : 0.3;
    const busy = S.phase === 'work'; me.pose(S.phase === 'done' || S.phase === 'out' ? 'wave' : 'stand', L.t); if (busy) { me.arms[0].rotation.x = -1.4 + Math.sin(L.t * 12) * 0.25; me.arms[1].rotation.x = -1.4 - Math.sin(L.t * 12) * 0.25; }
    owner.group.visible = S.phase !== 'in'; owner.pose(S.phase === 'out' || S.phase === 'done' || lit ? 'wave' : 'stand', L.t); if (lit) owner.arms[0].rotation.z = -2.6 - Math.sin(L.t * 20) * 0.3;
  });
  L.burning = () => S.n === 1 && !['in', 'out', 'done'].includes(S.phase);
}
