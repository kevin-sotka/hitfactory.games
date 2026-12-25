// The hospital stage: getting born, and everything that goes wrong right after.
import { runStage } from '../school/game.js';
import { makeBaby } from '../school/people.js';
import * as sound from '../sound.js';
import { CHAPTERS } from '../life.js';
import { birth } from './birth.js';
import { heist } from './heist.js';
import { bottle, buckle, solids } from './scenes.js';

// What you hear from inside: a heartbeat, Dad's playlist by the bed, and Dad and the doctor talking.
// Everything gets clearer as you get closer to the light.
let talk = 2.5, beat = 0, stepped = 0, lines = [];
const womb = (L) => L?.theme === 'womb';
function listen(L, mode, dt, p) {
  const inside = womb(L) && (mode === 'play' || mode === 'oof');
  if (!inside) { talk = 2.5; return; }
  sound.near(L.near ?? 0);
  const b = Math.floor(L.t * 1.15); if (b !== beat) { beat = b; sound.thump(); }
  if (mode === 'oof') talk = Math.max(talk, 3);      // let the sad trombone have its moment
  if ((talk -= dt) > 0) return;
  const pushing = L.pushing;
  if (!lines.length) lines = [['dad', 1], ['doctor', 3], ['dad', 2], ['doctor', 4], ['dad', 3]].sort(() => Math.random() - 0.5);      // everyone gets a turn before anyone repeats
  const [who, take] = pushing ? ['doctor', 1 + Math.floor(Math.random() * 4)] : lines.pop();
  const secs = sound.clip(who, { muffled: true, vol: pushing ? 1.6 : 1.3, take });
  talk = secs + (pushing ? 0.5 + Math.random() * 0.8 : 3 + Math.random() * 4);
}

await runStage({
  name: 'hospital', key: 'Hospital', rule: 'simLifeHospitalRule', title: 'Being Born', easy: true, intro: 'The first big test. Are you ready?', icon: '&#10084;&#65039;', allDone: 'All done!',
  rules: ['After an oof: back to the start of the chapter', 'After an oof: back to the last heart'],
  makeKid: () => makeBaby(), sounds: () => sound.useRecordings('hospital'), tick: listen,
  music: (L, mode, p) => womb(L) ? (mode === 'done' ? { vol: 0.55 } : { vol: 0.55, behind: L.near ?? 0 }) : L.theme === 'ward' ? { vol: 0.5, mix: true, lift: p.z > 73 } : { vol: 0.5 },
  ring: (b) => { sound.chime(); if (!b.last) setTimeout(sound.babble, 650); },
  land: (L) => { if (womb(L) && Math.abs(L.t - stepped) > 0.12) { stepped = L.t; sound.squish(); } else if (!womb(L)) sound.step(); },
  jump: (L) => { if (womb(L)) sound.squish(0.25); else sound.jump(); if (Math.random() < 0.14) sound.babble(); },
  oof: () => { if (!sound.clip('uhoh')) sound.oof(); sound.sadHorn(); },
  fanfare: (n) => {
    if (!sound.clip('trumpet', { vol: 0.55 })) sound.fanfare();
    if (n) { sound.clip('giggle', { vol: 0.6, wait: 1.6 }); return; }
    sound.cry(); sound.clip('cheer', { vol: 0.7, wait: 0.9 }); sound.clip('doctor', { take: 5, wait: 0.2, vol: 0.7 }); sound.clip('dad', { take: 4, wait: 1.7, vol: 0.9 });
  },
  levels: [      // names are in life.js
    { scene: 'womb', bells: 10, song: 'born', build: birth, won: "It's a baby!", next: 'Wake up... hungry' },
    { scene: 'ward', bells: 2, song: 'heist', build: heist, won: 'Nobody noticed!', next: 'Drink the milk' },
    { scene: 'home', button: 'Drink', song: 'bottle', build: bottle, won: 'BUUUURP!', next: 'Time to go home' },
    { scene: 'day', button: 'Click', song: 'buckle', build: buckle, won: "You're in the driver's seat?!", next: 'I guess I drive!' },
    {},
    { scene: 'home', button: 'SPIT!', song: 'solids', build: solids, won: "You're a big kid now!" },
  ].map((l, i) => ({ ...CHAPTERS[i], ...l })),
});
