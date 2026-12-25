// The nurse: patients call out what they need. Grab it from the shelf and run it to the right bed.
import * as THREE from 'three';
import { label } from '../school/level.js';
import { makePerson, soft, ball, plain } from '../school/people.js';

const NEEDS = ['🩹', '💊', '🧃', '🧸'], NAMES = { '🩹': 'bandage', '💊': 'medicine', '🧃': 'juice', '🧸': 'teddy' }, CURED = 12, GRUMPS = 3;
export function nurse(L) {
  L.run = 7.2; L.jump = 8; L.theme = 'clinic'; L.start = { x: 0, y: 0, z: 0 };
  L.box(0, 0, 0, 19, 0.6, 18, '#dfe8ea|tile');
  L.deco(0, 4, 9.3, 20, 4, 0.5, '#bfe3e0|plaster'); L.deco(0, 1.2, 9, 20, 0.14, 0.2, '#ffffff|paint');
  for (const k of [-1, 1]) { L.deco(k * 9.8, 2.2, 0, 0.5, 2.2, 19, '#bfe3e0|plaster'); L.box(k * 9.9, 4, 0, 1, 4, 20, '#ffffff', { hidden: true }); }
  L.box(0, 4, 9.4, 20, 4, 1, '#ffffff', { hidden: true }); L.box(0, 4, -8.6, 20, 4, 1, '#ffffff', { hidden: true });
  for (const x of [-5, 5]) { L.deco(x, 3.3, 9, 2.6, 1.6, 0.12, '#ffffff|paint'); L.deco(x, 3.15, 8.95, 2.3, 1.3, 0.12, '#9fdcff|gloss'); }
  const shelf = NEEDS.map((text, i) => {
    const x = 5.1 - i * 3.4, z = 7.6;
    L.box(x, 0.9, z, 2.3, 0.9, 1.4, '#ffffff|gloss'); L.deco(x, 0.98, z, 2.5, 0.1, 1.6, ['#ff8fab', '#7cc4ff', '#ffb14a', '#c9a27a'][i]);
    const m = label(text, { w: 1.5, h: 1.5, bg: null, font: 0.8 }); m.position.set(x, 1.9, z); L.group.add(m); L.updates.push(() => { m.position.y = 1.9 + Math.sin(L.t * 3 + i) * 0.08; });
    return { x, z, text };
  });
  const looks = [{ shirt: '#8fd0f0', hair: '#5b3a24' }, { shirt: '#ffd23f', hair: '#2a1f1a', skin: '#a9714b', long: true }, { shirt: '#a98bff', hair: '#c9b8a0' }, { shirt: '#7be07b', hair: '#b5532a', long: true }, { shirt: '#ff9fb6', hair: '#3a2a1e', skin: '#c98d62' }, { shirt: '#ffb14a', hair: '#e0c068' }];
  const beds = [[6.6, 3.2], [6.6, -1.2], [6.6, -5.6], [-6.6, 3.2], [-6.6, -1.2], [-6.6, -5.6]].map(([x, z], i) => {
    const s = Math.sign(x);
    L.box(x, 0.75, z, 3.6, 0.75, 2, '#ffffff', { hidden: true });
    soft(L.group, 3.6, 0.3, 2, '#e8eef0|metal', x, 0.42, z, 0.08); soft(L.group, 3.4, 0.3, 1.8, '#ffffff|cloth', x, 0.65, z, 0.12); soft(L.group, 0.16, 1.4, 2, '#8fb3cc|paint', x + s * 1.8, 0.85, z, 0.07); soft(L.group, 0.8, 0.24, 1.3, '#f4f6f8|cloth', x + s * 1.2, 0.88, z, 0.11);
    for (const a of [-1.5, 1.5]) for (const b of [-0.8, 0.8]) ball(L.group, 0.13, '#26313d|gloss', x + a, 0.13, z + b);
    const who = makePerson(looks[i]); who.group.position.set(x + s * 0.7, 0.78, z); who.group.rotation.y = -s * Math.PI / 2; L.group.add(who.group);
    soft(L.group, 1.9, 0.16, 1.85, ['#7cc4ff|cloth', '#ff9fb6|cloth', '#9bcf5a|cloth'][i % 3], x - s * 0.55, 1.05, z, 0.07);
    const tags = Object.fromEntries(NEEDS.map((n) => { const m = label(n, { w: 1.7, h: 1.7, bg: '#ffffff', font: 0.66 }); m.position.set(x, 3.5, z); m.visible = false; L.group.add(m); return [n, m]; }));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.24), new THREE.MeshBasicMaterial({ color: '#26313d' })), bar = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16), new THREE.MeshBasicMaterial({ color: '#58d66a' }));
    for (const m of [back, bar]) { m.rotation.y = Math.PI; m.position.set(x, 2.45, z - (m === bar ? 0.03 : 0)); m.visible = false; L.group.add(m); }
    return { x, z, s, who, tags, back, bar, need: null, left: 0, full: 1, glad: 0 };
  });
  const S = { cured: 0, grumps: 0, hold: null, next: 1, last: -1, touch: '' }; L.state = S;
  const held = Object.fromEntries(NEEDS.map((n) => { const m = label(n, { w: 1.2, h: 1.2, bg: null, font: 0.8 }); m.visible = false; L.group.add(m); return [n, m]; }));
  L.view = (eye, aim, aspect) => { const k = aspect < 1 ? 1.5 : 1.05; eye.set(0, 13 * k, -12.5 * k); aim.set(0, 0, aspect < 1 ? 0.2 : 0.6); };
  L.begun = () => L.events.section({ name: 'Help the patients!', hint: 'Grab what they want. Run it to their bed!' });
  const close = (p, q, w, d) => Math.abs(p.x - q.x) < w && Math.abs(p.z - q.z) < d;
  L.updates.push((dt, p) => {
    for (const b of beds) {
      b.glad -= dt; b.who.pose(b.glad > 0 ? 'wave' : 'sit', L.t + b.z); b.who.body.position.y = -0.42; for (const l of b.who.legs) l.rotation.x = -1.5;
      b.who.head.rotation.z = b.need && b.left < b.full * 0.35 ? Math.sin(L.t * 24) * 0.12 : 0;
      for (const n of NEEDS) b.tags[n].visible = b.need === n; b.back.visible = b.bar.visible = !!b.need;
      if (b.need) { const k = Math.max(0.01, b.left / b.full); b.bar.scale.x = k; b.bar.material.color.set(k > 0.5 ? '#58d66a' : k > 0.25 ? '#ffd23f' : '#ff5a4a'); }
    }
    for (const n of NEEDS) { held[n].visible = S.hold === n; if (p) held[n].position.set(p.x, p.y + 2.35, p.z); }
    if (!p || L.dead || L.done) return;
    if ((S.next -= dt) <= 0) {
      const free = beds.filter((b, i) => !b.need && b.glad <= 0 && i !== S.last);
      if (free.length && beds.filter((b) => b.need).length < 2 + (S.cured > 3) + (S.cured > 7)) {
        const b = free[Math.floor(Math.random() * free.length)]; S.last = beds.indexOf(b); b.need = NEEDS[Math.floor(Math.random() * 4)]; b.full = b.left = 17 - S.cured * 0.5; L.events.play('beep');
      }
      S.next = Math.max(1.6, 3.6 - S.cured * 0.16);
    }
    for (const b of beds) if (b.need && (b.left -= dt) <= 0) {
      b.need = null; b.glad = -1; S.grumps++; L.events.play('buzz'); L.events.board(`Too slow! ${S.grumps} of ${GRUMPS}`);
      if (S.grumps >= GRUMPS) { L.fail('Too many grumpy patients!'); return; }
    }
    const at = shelf.find((s) => close(p, s, 1.45, 1.35)), bed = beds.find((b) => close(p, b, 2.4, 1.6)), touch = at ? `s${at.text}` : bed ? `b${beds.indexOf(bed)}${bed.need}` : '';
    if (touch !== S.touch) {
      S.touch = touch;
      if (at && S.hold !== at.text) { S.hold = at.text; L.events.play('click'); L.events.board(`Got the ${NAMES[at.text]}!`); }
      if (bed?.need && S.hold) {
        if (bed.need === S.hold) { bed.need = null; bed.glad = 2; S.hold = null; S.cured++; L.events.play('chime'); L.events.board(['Thank you, nurse!', 'All better!', 'You are the best!'][S.cured % 3]); if (S.cured >= CURED) { L.events.meters(); L.events.win(); return; } }
        else { L.events.play('buzz'); L.events.board(`I wanted the ${NAMES[bed.need]}!`); }
      }
    }
    L.events.meters([['Better', S.cured / CURED, '#7be07b'], ['Grumpy', S.grumps / GRUMPS, '#ff5a4a']]);
  });
  L.auto = (p) => {
    const want = beds.filter((b) => b.need).sort((a, b) => a.left - b.left)[0]; if (!want) return { x: 0, z: 0, jump: false };
    const q = S.hold === want.need ? { x: want.x - want.s * 2.15, z: want.z } : { x: shelf.find((s) => s.text === want.need).x, z: 6.5 };
    const off = Math.abs(p.z - q.z) > 0.7, tx = off && Math.abs(p.z) < 7.5 && !(p.z > 5 && q.z > 5) && Math.abs(p.x) > 3.8 ? 0 : off && q.z < 5 ? 0 : q.x, tz = tx === 0 && Math.abs(p.x) > 3.8 && p.z < 5 ? p.z : q.z;
    return { x: Math.max(-1, Math.min(1, (tx - p.x) * 3)), z: Math.max(-1, Math.min(1, (tz - p.z) * 3)), jump: false };
  };
}
