// The writer: run down the page, hop on words to make a silly story, and dodge writer's block.
import { label } from '../school/level.js';
import { part } from '../school/people.js';

const pick = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
const PARTS = [
  { ask: 'Once upon a time there was a...', words: ['toilet', 'dragon', 'grandma', 'pickle', 'robot', 'llama', 'burrito'], line: (w) => `Once upon a time there was a ${w}.` },
  { ask: 'It was very, very...', words: ['stinky', 'tiny', 'fancy', 'sleepy', 'bouncy', 'sticky', 'loud'], line: (w) => `It was very, very ${w}.` },
  { ask: 'One day it flew to...', words: ['the moon', 'the dentist', 'a volcano', 'school', 'Costa Rica', 'the bathtub'], line: (w) => `One day it flew to ${w}` },
  { ask: 'and it ate all the...', words: ['socks', 'homework', 'tacos', 'trombones', 'clouds', 'spinach'], line: (w) => `and ate all the ${w}.` },
  { ask: 'Then everybody yelled...', words: ['BANANA!', 'NOT AGAIN!', 'YEEHAW!', 'MOMMY!', 'KABOOM!', 'EWWWW!'], line: (w) => `Then everybody yelled "${w}"` },
];
export function writer(L) {
  L.theme = 'page'; const story = [];
  L.slab(12, 8, '#fffaf0|paint', { h: 0.8, go: false }); lines(L, 0, 8);
  PARTS.forEach((q, i) => {
    L.begin(['Write a story!', "Writer's block!", 'Keep going!', 'More blocks!', 'The big finish!'][i], { hint: i % 2 ? 'Wait for the block to lift, then RUN' : 'Hop on any word. There are no wrong answers!' });
    if (i % 2) blocks(L, 2 + i); else if (i) torn(L, i);
    words(L, q, i, story);
    const pad = L.slab(12, 5, i === 4 ? '#ffd23f|paint' : '#fffaf0|paint', { gap: 1.7, h: 0.8 }); lines(L, pad.z - 2.5, 5);
    L.addBell(pad, L.section.name, L.heart(4.2, 1.6, pad.z, 0.45), { last: i === 4, onRing: (_, again) => {
      if (again) for (let k = 0; k <= i; k++) story[k] ??= PARTS[k].line(PARTS[k].words[0]);      // starting again from here: keep the story whole
      L.events.board('');
      if (i === 4) { L.epilogue = `${story.join(' ')} The end.`; L.events.board('📖 THE END!'); L.events.speak(L.epilogue); }
    } });
  });
  // A giant pencil, and a desk far below
  L.deco(0, -3.6, L.z / 2, 90, 0.4, L.z + 90, '#a8743f|wood');
  for (let z = 14, k = 1; z < L.z; z += 26, k = -k) { part(L.group, 1.1, 1.1, 13, '#ffc93c|gloss', k * 13, -2.6, z).rotation.y = 0.3 * k; part(L.group, 1.12, 1.12, 1.5, '#ff8fab|cloth', k * 13 - k * 2.1, -2.6, z - 7 + 0.2).rotation.y = 0.3 * k; }
  L.begun = () => { if (!L.bells.some((b) => b.rung)) L.events.section({ name: 'Write a story!', hint: 'Hop on any word. There are no wrong answers!' }); };
  L.linger = 3.4;
}
function lines(L, z, d) { for (let y = z + 1; y < z + d; y += 1.1) L.deco(0, 0.02, y, 11.6, 0.03, 0.05, '#8fc7e8|paint'); L.deco(4.8, 0.02, z + d / 2, 0.06, 0.035, d, '#ff7f8f|paint'); }
function words(L, q, i, story) {
  const from = L.z - 4, z = L.z + 1.8 + 1.8, pads = pick(q.words, 3).map((w, k) => {
    const s = L.box([4.1, 0, -4.1][k], 0, z, 3.7, 0.5, 3.6, ['#ff9fb6|gloss', '#8fd0f0|gloss', '#ffd23f|gloss'][k]);
    s.tag = L.sign(w, s.x, 2.2, z + 0.8, { w: 3.5, h: 1.1, font: 0.55 });
    s.onLand = () => { if (story[i]) return; story[i] = q.line(w); L.events.play('click'); L.events.right(i); L.events.board(story[i]); for (const o of pads) if (o !== s) L.drop(o); };
    return s;
  });
  L.zone(from, z + 1, (on) => { if (on && !L.dead && !story[i]) L.events.board(q.ask); });
  const mine = pads[Math.floor(Math.random() * 3)]; L.go(mine.x, z, { p: mine }); L.z = z + 1.8;
}
function torn(L, i) { for (let k = 0; k < 2 + i / 2; k++) L.slab(3.4 - i * 0.15, 2.8, '#fffaf0|paint', { gap: 2, x: [2, -1.6, 1.2, -2][k], h: 0.3 }); }
// Big heavy blocks that go up and down.
function blocks(L, n) {
  const step = 5, hall = L.slab(12, n * step + 3, '#fffaf0|paint', { gap: 1.6, h: 0.8, go: false }), z0 = hall.z - hall.d / 2; lines(L, z0, hall.d);
  L.go(0, z0 + 0.9);
  for (let i = 0; i < n; i++) {
    const z = z0 + 3.2 + i * step, all = 3 - i * 0.08, open = 1.8, off = i * 0.9, h = { x: 0, y: 3, z, w: 12, h: 3, d: 2.2, off: true, why: "Writer's block!" };
    const phase = (t) => (t + off) % all, shut = (t) => phase(t) > open && phase(t) < all - 0.15;
    const b = [-1, 0, 1].map((k) => { const m = part(L.group, 3.8, 2.8, 2.2, '#8d97a3|concrete', k * 4, 0, z), t = label('BLOCK', { w: 3, h: 1, bg: null, fg: '#26313d', font: 0.8 }); m.attach(t); t.position.set(0, 0, -0.51); return m; });
    L.hazards.push(h); let was = 0;
    L.updates.push((_, p) => {
      const f = phase(L.t), y = f < open - 0.35 ? 1 : f < open ? 1 + Math.sin(L.t * 44) * 0.02 - (f - open + 0.35) * 0.3 : f < all - 0.35 ? Math.max(0, 0.9 - (f - open) / 0.1) : Math.min(1, (f - all + 0.35) / 0.35);
      for (const m of b) m.position.y = 1.4 + y * 3.6; h.off = !shut(L.t);
      if (y < 0.05 && was >= 0.05 && p && Math.abs(p.z - z) < 12) L.events.play('clunk', Math.max(4, 12 - Math.abs(p.z - z))); was = y;
    });
    L.go(0, z + 2.5, { when: () => { for (let s = 0; s < 1.05; s += 0.05) if (shut(L.t + s)) return false; return true; } });
  }
}
