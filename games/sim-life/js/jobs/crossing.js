// Crossing the road. The regular dad has kids following him, and a crawling baby who is always last.
// The single man has nobody to wait for, so his traffic is faster.
import { makePerson, makeBaby, soft, ball } from '../school/people.js';

const LANE = 3.4, STRIP = 6.5, SPAN = 84, SIDE = 9;
// Each road is a list of lanes: [speed, seconds between cars, which way].
const FAMILY = [[[7, 6.5, 1], [7, 6.5, -1]], [[8, 6, 1], [7, 6, 1], [9, 6, -1]], [[9, 5.6, -1], [10, 5.6, 1], [8, 6, -1]], [[9, 5.6, 1], [11, 5.4, 1], [10, 5.4, -1], [8, 6, -1]], [[12, 5.4, -1], [10, 5.6, 1]], [[10, 5.6, 1], [12, 5.4, -1], [9, 6, 1], [11, 5.4, -1]]];
const ALONE = [[[10, 3, 1], [10, 3, -1]], [[13, 2.7, 1], [11, 2.8, -1], [14, 2.6, 1]], [[12, 2.6, -1], [15, 2.4, -1], [13, 2.5, 1], [16, 2.5, 1]], [[14, 2.4, 1], [17, 2.3, -1], [15, 2.4, 1], [18, 2.4, -1], [12, 2.5, 1]], [[20, 2.3, 1], [20, 2.3, -1]], [[15, 2.4, -1], [18, 2.3, 1], [16, 2.4, -1], [20, 2.4, 1], [14, 2.5, -1]]];
let squashed = false;      // so Junior can pop back up next time

export const regularDad = (L) => crossing(L, FAMILY, true);
export const singleMan = (L) => crossing(L, ALONE, false);

function crossing(L, roads, family) {
  L.run = family ? 5.4 : 6.6; L.zoom = 1.28; L.far = 170; L.open = true; L.theme = 'road';
  const strips = [], lanes = [];
  const strip = (last) => {
    const z = L.z + STRIP / 2, s = { from: L.z, to: L.z + STRIP, z };
    L.box(0, 0, z, 90, 0.6, STRIP, '#79c25a|grass'); L.deco(0, 0.03, L.z + 0.5, 90, 0.05, 1, '#cfc9bd|concrete'); L.deco(0, 0.03, L.z + STRIP - 0.5, 90, 0.05, 1, '#cfc9bd|concrete');
    for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) bush(L, k * (SIDE + 1.4 + i * 1.5), z + (i % 2) * 0.8); tree(L, k * (SIDE + 7), z); tree(L, k * (SIDE + 15), z + 1); }
    s.pad = L.box(0, 0.08, z, 3.2, 0.1, 2.6, last ? '#ffd23f|cloth' : '#ff9d8a|cloth');      // a picnic blanket is the safe spot
    strips.push(s); L.z += STRIP; return s;
  };
  const sidewalls = (len) => { for (const k of [-1, 1]) L.box(k * (SIDE + 0.5), 3, len / 2 - 3, 1, 3, len + 12, '#ffffff', { hidden: true }); };

  strip(); L.start = { x: 0, y: 0.1, z: strips[0].z };
  roads.forEach((road, r) => {
    const from = L.z;
    L.box(0, 0, from + road.length * LANE / 2, 90, 0.6, road.length * LANE, '#555c66|asphalt');
    road.forEach(([speed, every, dir], i) => {
      const z = from + (i + 0.5) * LANE, n = Math.max(1, Math.round(SPAN / (speed * every))), span = n * speed * every;
      for (let k = 0; k < n; k++) lanes.push(car(L, { z, speed, dir, span, at: (k + ((i * 0.37 + r * 0.21) % 1)) * span / n }, lanes.length));
      if (i) { const one = road[i - 1][2] === dir; for (let x = -42; x < 44; x += one ? 5 : 90) L.deco(one ? x : 0, 0.03, from + i * LANE, one ? 2.2 : 90, 0.05, 0.18, one ? '#ffffff|paint' : '#ffd23f|paint'); }
    });
    L.z += road.length * LANE;
    const last = r === roads.length - 1, s = strip(last);
    L.addBell(s.pad, `Road ${r + 1}`, L.heart(2.6, 1.6, s.z, 0.45), { last, ok: () => !family || crew.every((c) => c.z > s.from + 0.4) });
    L.nextGap = undefined;
  });
  sidewalls(L.z + 4); L.box(0, 3, -0.5, 90, 3, 1, '#ffffff', { hidden: true }); L.box(0, 3, L.z + 0.5, 90, 3, 1, '#ffffff', { hidden: true });
  L.box(0, 0, L.z + 14, 90, 0.6, 28, '#79c25a|grass'); L.deco(0, 0, -20, 90, 0.6, 40, '#79c25a|grass');
  treat(L, L.z + 3.4, family);

  // ---- the kids ----
  const kinds = family ? [{ gap: 1, v: 5.6, side: -0.7 }, { gap: 1.8, v: 5.4, side: 0.7 }, { gap: 2.5, v: 3.7, side: -0.1, baby: true }] : [];
  const crew = kinds.map((k, i) => {
    const who = k.baby ? makeBaby() : makePerson([{ shirt: '#ffb14a', hair: '#6b4226', long: true, backpack: '#a98bff', pants: '#a8436b' }, { shirt: '#4fb4e8', hair: '#3a2a1e', pants: '#5a6b3a' }][i]);
    who.group.scale.setScalar(k.baby ? 0.95 : 0.8 - i * 0.12); who.group.rotation.order = 'YXZ'; L.group.add(who.group);
    return { ...k, who, s: 0, x: 0, z: 0, face: 0, moving: false };
  });
  let path = [], long = 0, call = 0, waving = false;
  const at = (s) => {      // a spot on the trail Dad left behind
    let i = path.length - 1; while (i > 0 && path[i - 1].s > s) i--;
    const b = path[i], a = path[i - 1] ?? b, k = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 1;
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
  };
  const onStrip = (z) => strips.find((s) => z > s.from - 0.1 && z < s.to + 0.1);
  L.begun = () => {
    L.events.section(family ? { name: 'Cross the road!', hint: 'The kids follow you. Wait for the baby!' } : { name: 'Cross the road!', hint: 'No kids. No waiting. FAST cars.' });
    if (squashed) { squashed = false; L.events.board('BOING! Junior popped back up!'); L.events.play('boing'); L.events.play('babble'); setTimeout(() => L.t < 6 && L.events.board(''), 2500); }
  };
  L.updates.push((dt, p) => {
    for (const c of lanes) c.move();
    if (!p || !family) return;
    if (!path.length) {      // everybody starts next to Dad
      path = [{ x: p.x, z: p.z - 3, s: 0 }, { x: p.x, z: p.z, s: 3 }]; long = 3;
      for (const c of crew) c.s = 3 - c.gap * 0.4;
    }
    const end = path.at(-1), step = Math.hypot(p.x - end.x, p.z - end.z);
    if (step > 0.12) { long += step; path.push({ x: p.x, z: p.z, s: long }); if (path.length > 600) path.shift(); }
    const home = onStrip(p.z), safe = home && p.z > home.from + 1.8;
    for (const c of crew) {
      const want = long - c.gap * (safe ? 0.42 : 1), go = Math.min(c.v * dt, Math.max(0, want - c.s));
      c.s += go; c.moving = go > 0.2 * c.v * dt;
      const q = at(c.s), near = onStrip(q.z) && !c.moving ? 1 : 0;
      c.wide = (c.wide ?? 0) + (near - (c.wide ?? 0)) * Math.min(1, 5 * dt);
      const x = q.x + c.side * c.wide; if (c.moving) c.face = Math.atan2(x - c.x, q.z - c.z); c.x = x; c.z = q.z - (c.baby ? 0.5 * c.wide : 0);
      if (L.dead || L.done) continue;
      for (const m of lanes) if (Math.abs(m.x - c.x) < 2.25 && Math.abs(m.z - c.z) < 1.15) {
        c.flat = true; squashed ||= !!c.baby;
        L.fail(c.baby ? 'Junior got flattened!' : 'Too slow! SPLAT!'); L.events.board('AWWW, NO!'); break;
      }
    }
    const lag = crew.some((c) => !onStrip(c.z)); waving = !!safe && lag && Math.hypot(p.vx, p.vz) < 0.6;
    if (waving) { p.face = Math.PI; if ((call -= dt) <= 0) { call = 2.6; L.events.board("C'mon, Junior!!"); L.events.play('junior', 1); } } else if (!lag && call > 0) { call = 0; L.events.board(''); }
  });
  L.updates.push(() => {
    for (const c of crew) {
      const g = c.who.group, k = c.baby ? 0.95 : g.scale.x; g.position.set(c.x, 0.02, c.z); g.rotation.y = c.face;
      if (c.flat) { g.scale.set(1.5, 0.06, 1.5); g.rotation.x = 0; g.position.y = 0.06; continue; }
      if (!c.baby) { c.who.pose(L.done ? 'wave' : c.moving ? 'run' : 'stand', L.t + k); continue; }
      if (L.done) { g.rotation.x = 0; c.who.pose('wave', L.t); continue; }
      crawl(c.who, L.t, c.moving); g.rotation.x = 1.15; g.position.y = 0.28;      // on hands and knees
      c.who.head.rotation.x = -1; }
  });
  L.pose = () => ((waving || crew.some((c) => c.flat)) && !L.done ? 'wave' : null);
  L.linger = 2;

  // The test robot looks ahead: it goes when a steady walk gets everybody over, and waits when it doesn't.
  const pace = family ? 3.5 : 6.2;
  const clear = (z0, to, t0) => {
    for (let t = 0; t < (to - z0) / pace + 0.1; t += 0.06) for (const b of [0, ...kinds.map((k) => k.gap + 0.2)]) {
      const z = z0 + t * pace - b; if (z < z0 - 0.5) continue;
      for (const m of lanes) if (Math.abs(m.z - z) < 1.35 && Math.abs(m.where(t0 + t + 0.02)) < 2.7) return false;
    }
    return true;
  };
  let crossingNow = null;
  L.auto = (p) => {
    const here = onStrip(p.z), next = L.bells.find((b) => !b.rung); if (!next) return { x: 0, z: 0, jump: false };
    const goal = next.pad.z, start = strips.find((s) => s.pad.z < goal && s.pad.z > goal - 25 && strips[strips.indexOf(s) + 1]?.pad === next.pad);
    if (here === start) { const z = start.to - 0.2; if (p.z < z - 0.15) return { x: 0, z: 0.5, jump: false }; crossingNow = crew.every((c) => c.z > start.from + 2) && clear(p.z, next.pad.z - STRIP / 2 + 1.5, L.t) ? next : null; if (!crossingNow) return { x: 0, z: 0, jump: false }; }
    return { x: 0, z: p.z < goal ? Math.min(pace / L.run, (goal - p.z) * 2 + 0.05) : 0, jump: false };
  };
}

function car(L, c, n) {
  const g = L.cars?.[n % L.cars.length]?.clone();
  if (g) L.group.add(g); g?.traverse((m) => { m.userData.model = true; }); if (g) g.rotation.y = c.dir * Math.PI / 2;
  const h = { x: 0, y: 1.5, z: c.z, w: 4.3, h: 1.5, d: 1.9, why: 'HONK! Look both ways!' }; L.hazards.push(h);
  c.where = (t) => c.dir * (((c.at + t * c.speed) % c.span) - c.span / 2);
  c.move = () => { c.x = h.x = c.where(L.t); g?.position.set(c.x, 0, c.z); };
  c.move(); return c;
}
function crawl(b, t, on) {
  const s = on ? Math.sin(t * 13) : 0;
  b.legs[0].rotation.set(-0.9 + s * 0.5, 0, 0); b.legs[1].rotation.set(-0.9 - s * 0.5, 0, 0);
  b.arms[0].rotation.set(-1.4 - s * 0.6, 0, -0.1); b.arms[1].rotation.set(-1.4 + s * 0.6, 0, 0.1); b.body.rotation.z = s * 0.08; b.body.position.y = 0; b.blink(t);
}
function bush(L, x, z) { ball(L.group, 0.75, '#3f8c52|leaf', x, 0.45, z, 1.1, 0.8, 1); }
function tree(L, x, z) { soft(L.group, 0.6, 3, 0.6, '#80583a|bark', x, 1.5, z, 0.2); ball(L.group, 1.9, '#4f9a45|leaf', x, 4.2, z, 1, 0.9, 1); ball(L.group, 1.2, '#62a83f|leaf', x + 0.9, 5.2, z - 0.3); }
// What was worth crossing for: ice cream for a family, one last burrito for a single man.
function treat(L, z, family) {
  const g = L.group, c = family ? '#ffd6e4' : '#f2b21b';
  soft(g, 6, 3, 2.6, `${c}|gloss`, 0, 1.9, z, 0.3); soft(g, 4.4, 1.3, 0.2, '#26313d|gloss', 0, 2.3, z - 1.28, 0.08); soft(g, 5, 0.16, 1, '#ffffff|paint', 0, 1.6, z - 1.5, 0.05);
  for (let i = -3; i <= 3; i++) soft(g, 0.72, 0.12, 1.3, i % 2 ? '#ffffff|cloth' : family ? '#ff6f9c|cloth' : '#d8332f|cloth', i * 0.72, 3.15, z - 1.7, 0.04).rotation.x = -0.3;
  L.sign(family ? 'ICE CREAM' : 'BURRITOS', 0, 4.1, z - 1.2, { w: 5, h: 1, bg: family ? '#ff6f9c' : '#d8332f', fg: '#ffffff' });
  L.sign(family ? '🍦' : '🌯', 2.6, 5.4, z, { w: 1.8, h: 1.8, bg: null, font: 0.8 });
  const who = L.person({ shirt: '#ffffff', hair: '#3a2a1e' }, 0, 0.9, z - 0.95, Math.PI); L.updates.push(() => who.pose('wave', L.t));
}
