// The obstacle course engine: solid boxes, things that hit you, bells, and the kid's running and jumping.
// The course runs towards +z. The camera looks the same way, so screen right is -x.
import * as THREE from 'three';
import { part, makePerson, plain } from './people.js';
import { drawing, leaves, trunk, meadow } from '../look.js';

export const FLOOR = -4;            // land down here and it's an oof
export const RUN = 6.5, JUMP = 10.5, GRAVITY = 28;
const STEP = 0.45, HALF = 0.28, TALL = 1.5;

const labelMats = new Map();
export function label(text, { w = 3, h = 1, bg = '#ffffff', fg = '#17324d', font = 0.62 } = {}) {
  const key = [text, w, h, bg, fg, font].join('|');
  if (!labelMats.has(key)) {
    const c = document.createElement('canvas'), k = 512 / Math.max(w, h);
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d');
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 26); g.fill(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${c.height * font}px ui-rounded, "Arial Rounded MT Bold", Arial, sans-serif`;
    g.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.92);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    labelMats.set(key, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), labelMats.get(key));
  m.rotation.y = Math.PI;           // face the player
  return m;
}

export class Level {
  // events: { bell(n, name), oof(why), board(text), say(text), sound }
  constructor(scene, events) {
    this.scene = scene; this.events = events;
    this.group = new THREE.Group(); scene.add(this.group);
    this.solids = []; this.hazards = []; this.updates = []; this.bells = []; this.route = []; this.zones = [];
    this.run = RUN; this.jump = JUMP; this.gravity = GRAVITY; this.tall = TALL;     // a stage can change these
    this.theme = 'school'; this.flip = false; this.turn = 0;       // flip: the camera has turned round to look back down the course
    this.t = 0; this.z = 0; this.done = false; this.dead = false; this.splats = 0;
    this.section = { from: 0, name: '', indoor: false };
  }
  // ---- building ----
  // x, y, z: middle of the TOP of the box.
  box(x, y, z, w, h, d, color, more = {}) {
    const mesh = part(this.group, w, h, d, color, x, y - h / 2, z);
    if (more.hidden) mesh.visible = false;
    const s = { x, y, z, w, h, d, mesh, on: true, dx: 0, dy: 0, dz: 0, ...more };
    this.solids.push(s);
    return s;
  }
  deco(x, y, z, w, h, d, color) { return part(this.group, w, h, d, color, x, y - h / 2, z); }
  sign(text, x, y, z, opt) { const m = label(text, opt); m.position.set(x, y, z); this.group.add(m); return m; }
  // Next platform along. gap = empty space before it.
  slab(w, d, color, { gap = 0, x = 0, y = 0, h = 0.6, go = true, ...more } = {}) {
    const s = this.box(x, y, this.z + gap + d / 2, w, h, d, color, more);
    this.z += gap + d;
    if (go) this.go(s.x, s.z, { p: s });
    return s;
  }
  // A step on the way for the test robot. when: wait for this before leaving; p: a platform to aim at.
  go(x, z, more = {}) { this.route.push({ x, z, ...more }); }
  slide(s, fn) {         // moving platform: fn(t) gives any of x, y, z
    const place = () => {
      const p = fn(this.t), nx = p.x ?? s.x, ny = p.y ?? s.y, nz = p.z ?? s.z;
      s.dx = nx - s.x; s.dy = ny - s.y; s.dz = nz - s.z; s.x = nx; s.y = ny; s.z = nz;
      s.mesh.position.set(nx, ny - s.h / 2, nz);
    };
    place(); s.dx = s.dy = s.dz = 0;
    this.updates.push(place);
    return s;
  }
  drop(s) {              // a platform falls away
    if (!s.on) return;
    s.on = false; let v = 0;
    this.updates.push((dt) => { v += 20 * dt; s.mesh.position.y -= v * dt; if (s.tag) s.tag.position.y -= v * dt; });
  }
  zone(from, to, fn) { this.zones.push({ from, to, fn, in: false }); }   // fn(true/false) when the player enters or leaves
  person(opt, x, y, z, turn = Math.PI) { const p = makePerson(opt); p.group.position.set(x, y, z); p.group.rotation.y = turn; this.group.add(p.group); return p; }
  tree(x, z, s = 1) {
    const t = new THREE.Mesh(trunk(), plain('#80583a')), l = new THREE.Mesh(leaves(), plain(['#4f9a45|leaf', '#62a83f|leaf', '#3f8c52|leaf'][Math.abs(Math.round(x * 3 + z)) % 3]));
    t.scale.set(s, 3.6 * s, s); t.position.set(x, FLOOR + 1.8 * s, z); l.scale.setScalar(1.25 * s); l.position.set(x, FLOOR + 4.9 * s, z); l.rotation.y = x * 7 + z;
    for (const m of [t, l]) { m.castShadow = m.receiveShadow = true; this.group.add(m); }
  }

  begin(name, { indoor = false, hint = name } = {}) {
    this.section = { from: this.z, name, indoor, hint };
    const s = this.section;
    this.zone(this.z - 1, this.z + 5, (on) => { if (on) { this.at = name; this.events.section(s); } });
  }
  // Every section ends at a school bell.
  bell(last = false) {
    if (this.theme === 'womb') return this.heartPad(last);
    const { from, name, indoor } = this.section, n = this.bells.length;
    const pad = this.slab(9, 5, last ? '#ffd23f' : '#e9e4da', { gap: this.nextGap ?? 1.6, h: 1 });
    this.nextGap = undefined;
    const post = new THREE.Group(); post.position.set(3.2, 0, pad.z + 1); this.group.add(post);
    part(post, 0.2, 2.6, 0.2, '#6b4a35', 0, 1.3, 0); part(post, 1.1, 0.18, 0.2, '#6b4a35', -0.45, 2.6, 0);
    const swing = new THREE.Group(); swing.position.set(-0.8, 2.5, 0); post.add(swing);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.55, 14), new THREE.MeshStandardMaterial({ color: '#e0a92e', metalness: 0.5, roughness: 0.3 }));
    cup.position.y = -0.35; cup.castShadow = true; swing.add(cup);
    this.addBell(pad, name, swing, { last });
    this.scenery(from, this.z + (last ? 90 : 0), indoor, n);
    return pad;
  }
  // more: { last, ok: () => true once it may ring, after: only counts once this many bells have rung, onRing }
  addBell(pad, name, swing, more = {}) { const b = { pad, name, rung: false, swing, ringing: 0, last: false, route: this.route.length, ...more }; this.bells.push(b); return b; }
  // A heart halfway through a section, so nobody has to do the whole thing again.
  halfway(gap) { const { name } = this.section; this.nextGap = gap; const pad = this.heartPad(false); this.bells.at(-1).name = `${name}, halfway`; return pad; }
  heartPad(last) {
    const pad = this.slab(7, 4, last ? '#ffe6a8|pillow' : '#ff9d8a|pillow', { gap: this.nextGap ?? 1.6, h: 1 }); this.nextGap = undefined;
    this.addBell(pad, this.section.name, this.heart(2.4, 1.5, pad.z + 0.6), { last });
    return pad;
  }
  // A glowing heart that beats, and jumps for joy when you reach it.
  heart(x, y, z, s = 0.5) {
    const g = new THREE.Group(), shape = new THREE.Shape(); g.position.set(x, y, z); this.group.add(g);
    shape.moveTo(0, -1); shape.bezierCurveTo(-1.6, 0.2, -0.9, 1.25, 0, 0.45); shape.bezierCurveTo(0.9, 1.25, 1.6, 0.2, 0, -1);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 5, curveSegments: 16 }), new THREE.MeshStandardMaterial({ color: '#ff3d5e', emissive: '#ff2348', emissiveIntensity: 0.7, roughness: 0.25 }));
    m.geometry.center(); m.castShadow = true; g.add(m);
    this.updates.push(() => { const b = this.t * 1.15 % 1, k = Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.28) * 16); m.scale.setScalar(s * (1 + k * 0.22)); m.rotation.y = this.t * 0.8; });
    return g;
  }
  scenery(a, b, indoor, n) {
    const mid = (a + b) / 2, len = b - a, side = 13;
    this.deco(0, FLOOR, mid, indoor ? side * 2 : 160, 0.4, len, indoor ? ['#d9cbb0', '#cfd8dd', '#d8c5c0'][n % 3] : '#79c25a');
    if (!indoor) { this.grass(a, b); for (let z = a + 4, i = n; z < b; z += 9, i++) { this.tree(-15 - (i * 7) % 9, z, 1 + (i % 3) * 0.2); this.tree(15 + (i * 5) % 9, z + 4, 1 + (i % 4) * 0.15); } return; }
    for (const s of [-1, 1]) {
      this.deco(s * side, 3.6, mid, 0.4, 3.6 - FLOOR, len, '#f3ead8');
      this.deco(s * (side - 0.05), -0.6, mid, 0.5, 3.4, len, '#c96b4f');
      this.deco(s * (side - 0.1), -0.45, mid, 0.62, 0.18, len, '#7a5230|wood'); this.deco(s * side, 3.85, mid, 0.6, 0.25, len, '#7a5230|wood');
      for (let z = a + 4, i = 0; z < b - 2; z += 7, i++) {
        if (i % 2) { this.deco(s * (side - 0.22), 3.05, z, 0.1, 2.2, 3.1, '#ffffff|paint'); this.deco(s * (side - 0.27), 2.9, z, 0.1, 1.9, 2.8, '#bfe6ff'); this.deco(s * (side - 0.3), 2.9, z, 0.1, 1.9, 0.09, '#ffffff|paint'); continue; }
        this.deco(s * (side - 0.22), 2.95, z, 0.08, 2, 2.9, '#c79a62|wood');
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.7), drawing(i / 2 + n + (s > 0 ? 3 : 0))); pic.position.set(s * (side - 0.3), 1.95, z); pic.rotation.y = -s * Math.PI / 2; this.group.add(pic);
      }
    }
  }

  grass(a, b) {
    const spots = [];
    for (let i = 0, n = Math.min(900, (b - a) * 14); i < n; i++) { const r = (i * 0.61803) % 1, x = (i % 2 ? 1 : -1) * (4.8 + r * r * 22); spots.push([x, FLOOR, a + ((i * 0.7548777) % 1) * (b - a)]); }
    meadow(this.group, spots);
  }

  // ---- playing ----
  spawn(player, bell = -1) {
    const at = bell < 0 ? this.start ?? { x: 0, y: 0, z: 2 } : this.bells[bell].pad;
    Object.assign(player, { x: at.x, y: at.y + 0.02, z: at.z, vx: 0, vy: 0, vz: 0, cx: 0, cz: 0, stand: null, grounded: true, coyote: 0, want: 0, face: 0 });
    for (let i = 0; i <= bell; i++) { this.bells[i].rung = true; this.bells[i].onRing?.(player, true); }
  }
  fail(why) { if (!this.dead && !this.done) { this.dead = true; this.events.oof(why); } }
  // Food and the like: a shove, and three of them is an oof.
  splat(player, dir) {
    if (this.t < (this.safeUntil ?? 0)) return;
    this.safeUntil = this.t + 0.9; this.splats++;
    player.vx = dir * 7; player.vy = 5; player.stand = null; player.grounded = false;
    this.events.splat(this.splats);
    if (this.splats >= 3) this.fail('Too much food!');
  }
  step(dt, p, input) {
    this.t += dt;
    for (const u of this.updates) u(dt, p);
    if (this.play) { if (!this.dead && !this.done) this.play(dt, p, input); return; }      // a stage with its own rules, like the bottle
    if (!this.dead) this.stepPlayer(dt, p, input);
    for (const z of this.zones) { const now = p.z >= z.from && p.z < z.to; if (now !== z.in) { z.in = now; z.fn(now); } }
    this.bells.forEach((b, i) => {
      b.ringing = Math.max(0, b.ringing - dt); b.swing.rotation.z = Math.sin(this.t * 22) * b.ringing * 0.7;
      if (b.rung || p.stand !== b.pad || (b.ok && !b.ok()) || (b.after && !this.bells[b.after - 1].rung)) return;
      b.rung = true; b.ringing = 1.2; this.splats = 0;
      b.onRing?.(p);
      if (b.last) this.done = true;
      this.events.bell(i, b);
    });
    if (this.dead || this.done) return;
    if (p.y < FLOOR + 0.1) this.fail(this.lastWrong ?? 'Oof!');
    for (const h of this.hazards) {
      if (h.off) continue;
      const nx = Math.max(p.x - HALF, Math.min(h.x, p.x + HALF)), ny = Math.max(p.y, Math.min(h.y, p.y + this.tall)), nz = Math.max(p.z - HALF, Math.min(h.z, p.z + HALF));
      const hit = h.r ? (nx - h.x) ** 2 + (ny - h.y) ** 2 + (nz - h.z) ** 2 < h.r * h.r
        : Math.abs(p.x - h.x) < h.w / 2 + HALF && Math.abs(p.z - h.z) < h.d / 2 + HALF && p.y < h.y && p.y + this.tall > h.y - h.h;
      if (hit) h.splat ? this.splat(p, Math.sign(h.vx) || 1) : this.fail(h.why ?? 'Oof!');
    }
  }
  hits(p, s) {
    return s.on && Math.abs(p.x - s.x) < s.w / 2 + HALF && Math.abs(p.z - s.z) < s.d / 2 + HALF && p.y < s.y - 0.001 && p.y + this.tall > s.y - s.h;
  }
  stepPlayer(dt, p, input) {
    if (p.stand && !p.stand.on) p.stand = null;
    if (p.stand) { p.x += p.stand.dx; p.y = p.stand.y; p.z += p.stand.dz; p.cx = p.stand.dx / dt; p.cz = p.stand.dz / dt; }
    const size = Math.hypot(input.x, input.z), k = size > 1 ? 1 / size : 1;
    const ax = input.x * k * this.run, az = input.z * k * this.run, grip = (p.stand?.slip ?? (p.grounded ? 70 : 34)) * dt;
    const ex = ax - p.vx, ez = az - p.vz, e = Math.hypot(ex, ez), m = e > grip ? grip / e : 1;
    p.vx += ex * m; p.vz += ez * m;
    if (size > 0.1) p.face = Math.atan2(input.x, input.z);

    p.want = input.jump ? 0.13 : p.want - dt; input.jump = false;
    p.coyote = p.grounded ? 0.11 : p.coyote - dt;
    if (p.want > 0 && p.coyote > 0) { p.vy = this.jump; p.want = p.coyote = 0; p.grounded = false; p.stand = null; this.events.jump(); }

    // In the air you keep moving with whatever you jumped off.
    const ride = p.grounded ? 0 : 1, was = p.y;
    for (const axis of ['x', 'z']) {
      p[axis] += (axis === 'x' ? p.vx + p.cx * ride : p.vz + p.cz * ride) * dt;
      for (const s of this.solids) {
        if (!this.hits(p, s)) continue;
        if (s.y - p.y <= STEP && p.vy <= 0.1) { p.y = s.y; continue; }
        const half = (axis === 'x' ? s.w : s.d) / 2 + HALF, side = Math.sign(p[axis] - s[axis]) || -1;
        if (Math.abs(p[axis] - s[axis]) > half - 0.5) { p[axis] = s[axis] + side * half; if (axis === 'x') p.vx = p.cx = 0; else p.vz = p.cz = 0; }
      }
    }
    p.vy -= this.gravity * dt; p.y += p.vy * dt;
    let on = null;
    for (const s of this.solids) {
      if (!s.on || Math.abs(p.x - s.x) >= s.w / 2 + HALF || Math.abs(p.z - s.z) >= s.d / 2 + HALF) continue;
      if (p.vy <= 0 && p.y <= s.y + 0.001 && Math.max(was, p.y) >= s.y - 0.35 - Math.max(0, s.dy) && (!on || s.y > on.y)) on = s;
      else if (p.vy > 0 && p.y + this.tall > s.y - s.h && was + this.tall <= s.y - s.h + 0.1) { p.vy = 0; p.y = s.y - s.h - this.tall; }
    }
    if (on) {
      p.y = on.y; p.vy = 0;
      if (p.stand !== on) { if (was > on.y + 0.05) this.events.land?.(on); on.landed ??= this.t; on.onLand?.(p); }
      if (on.bounce) { p.vy = on.bounce; p.grounded = false; p.stand = null; this.events.bounce(); return; }
      p.stand = on; p.grounded = true;
    } else { p.stand = null; p.grounded = false; }
  }
  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((c) => { if (c.isInstancedMesh) c.dispose(); if (c.isMesh && !c.geometry.userData.keep && !c.userData.model) c.geometry.dispose(); });
  }
}
