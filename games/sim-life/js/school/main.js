// The school stage: seven grades of obstacle courses.
import { runStage } from './game.js';
import { SECTIONS, startYard } from './sections.js';
import { GRADES, SCHOOL } from './grades.js';
import { makePerson } from './people.js';
import * as sound from '../sound.js';

const last = GRADES.length - 1;
await runStage({
  name: 'school', key: 'Grade', rule: 'simLifeRule', title: SCHOOL, easy: true, intro: 'Pick a grade. Ring every bell!', icon: '&#128276;', allDone: 'All done!', cars: true,
  rules: ['After an oof: back to the start of the grade', 'After an oof: back to the last bell'],
  sounds: () => sound.useRecordings('school'),
  land: () => sound.step(),
  section: (s) => {
    if (/bus/i.test(s.name)) sound.clip('bus', { vol: 0.5 });
    if (s.name.startsWith('No running')) sound.voice('teacher', 1);
  },
  oof: (why) => {
    if (!/Caught|woke/.test(why) || !sound.voice('teacher', 2)) { if (why.startsWith('Honk')) sound.honk(300); if (!why.startsWith('The principal') || !sound.voice('principal', 2)) sound.oof(); }
    sound.sadHorn();
  },
  fanfare: () => { if (!sound.clip('trumpet', { vol: 0.5 })) sound.fanfare(); sound.clip('kids', { vol: 0.55, wait: 0.5 }); sound.voice('teacher', 3, 0.9, 1.2); },
  tick: (L, mode) => {       // children playing outside, and a noisy lunch room
    const on = mode === 'play' || mode === 'oof', at = L?.at ?? '';
    sound.loop('playground', on && /Recess|Pick-up|Welcome|[Bb]us/.test(at) ? 0.22 : 0);
    sound.loop('canteen', on && /Food fight|Snack/.test(at) ? 0.25 : 0);
  },
  makeKid: () => makePerson({ shirt: '#2f9e6e', backpack: '#e2583b' }),
  // Lunch gets elevator music. It goes quiet for the piano keys and in the library. Shhh!
  music: (L) => ({ vol: { Music: 0.14, Library: 0.2 }[L.at] ?? 0.48, lift: /Food fight|Snack/.test(L.at) }),
  levels: GRADES.map((g, i) => ({ ...g, song: g.id, bells: g.day.length, won: i === last ? 'You graduated!' : undefined,
    build(L) { startYard(L); for (const name of g.day) SECTIONS[name](L, g.lv); } })),
});
