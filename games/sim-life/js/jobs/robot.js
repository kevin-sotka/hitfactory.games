// The AI enablement specialist: teach the office robot. Catch it when it's wrong, ask it nicely and clearly, and survive its emails.
import { soft, ball } from '../school/people.js';
import { label } from '../school/level.js';
import { quiz } from '../school/sections.js';

const mix = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
const FACTS = [['Fish live in water', true], ['The moon is made of cheese', false], ['Dogs can drive buses', false], ['Ice is cold', true], ['2 + 2 = 22', false], ['Bees make honey', true], ['Cats have nine legs', false], ['The sun is hot', true], ['Pizza grows on trees', false], ['A week has 7 days', true], ['Elephants are tiny', false], ['Penguins are birds', true]];
const ASKS = [      // what the boss wants, the clear way to ask, and two ways that go wrong
  ['Boss: I want a cat in a hat!', 'Draw a cat wearing a hat', 'Draw something', 'Hat', 'You have to say what you want!'],
  ['Boss: Order lunch for 4 people!', 'Get 4 pizzas at noon', 'Get food', 'Get 4', 'How much? When? Be clear!'],
  ['Boss: Make this story shorter!', 'Make it 3 sentences', 'Fix it', 'Make it good', 'Tell it how short!'],
  ['Boss: Say happy birthday to Sam!', 'Write Sam a birthday card', 'Write to Sam', 'Birthday', 'Write WHAT to Sam?'],
  ['Boss: Is the robot sure about that?', 'Check the answer', 'Trust the robot', 'Ask it louder', 'Always check!'],
  ['Boss: Keep our passwords safe!', "Don't share them", 'Tell the robot', 'Post them online', 'Never share a password!'],
];
export function robot(L) {
  L.theme = 'office';
  L.slab(12, 8, '#cfd8dd|tile', { h: 1, go: false }); const from = 0;
  bot(L, 4.4, 5, 0);
  L.begin('Is the robot right?', { hint: 'Robots make mistakes. Catch them!' });
  quiz(L, [...mix(FACTS.filter((f) => f[1]), 2), ...mix(FACTS.filter((f) => !f[1]), 3)].sort(() => Math.random() - 0.5).map(([text, ok]) => ({ ask: `🤖 "${text}"`, right: ok ? 0 : 1, options: [{ text: '👍 Yes', bg: '#4fb4a0' }, { text: '👎 Nope', bg: '#e8574a' }], why: ok ? 'The robot was right!' : 'The robot was WRONG!' })));
  desk(L, 1);
  L.begin('Too many emails!', { hint: 'The robot sent them all. Dodge!' }); emails(L); desk(L, 2);
  L.begin('Ask it clearly', { hint: 'Which one tells the robot exactly what to do?' });
  quiz(L, mix(ASKS, 4).map(([ask, ...o]) => { const why = o.pop(), all = mix(o, 3); return { ask, right: all.indexOf(o[0]), options: all.map((text) => ({ text, bg: '#4a8fe0' })), why }; }));
  desk(L, 3, true);
  walls(L, from, L.z + 40); L.linger = 2;
  L.begun = () => { if (!L.bells.some((b) => b.rung)) L.events.section({ name: 'Is the robot right?', hint: 'Robots make mistakes. Catch them!' }); };
}
function desk(L, n, last = false) {
  const pad = L.slab(12, 7, last ? '#ffd23f|tile' : '#cfd8dd|tile', { gap: 1.6, h: 1 }), g = L.group, z = pad.z + 1.2;
  soft(g, 3, 0.16, 1.4, '#c79a62|wood', 4.2, 0.95, z, 0.05); for (const a of [-1.3, 1.3]) soft(g, 0.14, 0.9, 1.2, '#8d97a3|metal', 4.2 + a, 0.45, z, 0.04);
  soft(g, 1.2, 0.8, 0.1, '#26313d|gloss', 4.2, 1.55, z, 0.04); bot(L, -4.3, z, n);
  L.addBell(pad, L.section.name, L.heart(-2.2, 1.7, z, 0.42), { last });
  if (last) { const people = [['#d9568c', -2.6, true], ['#3f7fd0', 2.4], ['#ffb14a', 0.8, true]].map(([shirt, x, long]) => L.person({ shirt, long, hair: long ? '#6b4226' : '#2a1f1a' }, x, 0, pad.z + 2.9)); L.updates.push(() => people.forEach((q, i) => q.pose('wave', L.t + i))); }
}
// The robot gets a bit smarter (and taller) at every desk.
function bot(L, x, z, n) {
  const g = L.person({}, x, 0, z).group; g.clear(); g.scale.setScalar(1 + n * 0.12);
  soft(g, 0.8, 0.8, 0.6, '#e8eef0|gloss', 0, 0.75, 0, 0.16); const head = soft(g, 0.9, 0.62, 0.62, '#ffffff|gloss', 0, 1.55, 0, 0.18); soft(g, 0.72, 0.4, 0.06, '#1d2733|gloss', 0, 1.55, 0.3, 0.03);
  const eyes = [-0.17, 0.17].map((a) => ball(g, 0.07, '#5ff0e0|gloss', a, 1.58, 0.34, 1, 1.3, 0.4)); soft(g, 0.05, 0.3, 0.05, '#8d97a3|metal', 0, 1.98, 0, 0.02); const tip = ball(g, 0.09, '#ff5a4a|gloss', 0, 2.16, 0);
  for (const a of [-0.24, 0.24]) ball(g, 0.2, '#26313d|paint', a, 0.2, 0, 0.8, 1, 1); const arms = [-0.52, 0.52].map((a) => soft(g, 0.16, 0.6, 0.18, '#8fb3cc|metal', a, 0.85, 0, 0.07));
  L.updates.push(() => { eyes.forEach((e) => { e.scale.y = L.t % 3 < 0.12 ? 0.01 : 0.09; }); tip.position.y = 2.16 + Math.sin(L.t * 6) * 0.03; head.rotation.y = Math.sin(L.t * 1.3 + n) * 0.2; arms.forEach((a, i) => { a.rotation.z = Math.sin(L.t * 5 + i * 3) * 0.3; }); });
}
function emails(L) {
  const n = 6, step = 4.2, hall = L.slab(12, n * step + 3, '#cfd8dd|tile', { gap: 1.6, h: 1, go: false }), z0 = hall.z - hall.d / 2; L.go(0, z0 + 0.8);
  for (let i = 0; i < n; i++) {
    const z = z0 + 3 + i * step, dir = i % 2 ? 1 : -1, speed = 5 + i * 0.35, span = 26, mail = [0, 1].map((k) => {
      const m = label('✉️', { w: 1.5, h: 1.5, bg: null, font: 0.85 }); L.group.add(m); const h = { x: 0, y: 0.8, z, r: 0.55, vx: dir * speed, splat: true }; L.hazards.push(h); return { m, h, at: k * span / 2 + i * 3.1 }; });
    const where = (q, t) => dir * (((q.at + t * speed) % span) - span / 2);
    L.updates.push(() => { for (const q of mail) { q.h.x = where(q, L.t); q.m.position.set(q.h.x, 0.8 + Math.sin(L.t * 5 + q.at) * 0.12, z); q.m.rotation.z = Math.sin(L.t * 7 + q.at) * 0.25; } });
    L.go(0, z + 2.1, { when: () => { for (let s = 0; s < 0.95; s += 0.05) if (mail.some((q) => Math.abs(where(q, L.t + s)) < 1.5)) return false; return true; } });
  }
}
function walls(L, a, b) {
  const mid = (a + b) / 2, len = b - a;
  L.deco(0, -4, mid, 26, 0.4, len, '#7d8ea3|cloth');
  for (const s of [-1, 1]) { L.deco(s * 13, 4.6, mid, 0.4, 8.6, len, '#eef3f6|plaster'); L.deco(s * 12.9, -0.9, mid, 0.5, 3.1, len, '#4a8fe0|paint'); for (let z = a + 5; z < b; z += 8) { L.deco(s * 12.7, 3.4, z, 0.12, 2.6, 5.4, '#ffffff|paint'); L.deco(s * 12.62, 3.2, z, 0.12, 2.2, 5, '#a9dcff|gloss'); } }
}
