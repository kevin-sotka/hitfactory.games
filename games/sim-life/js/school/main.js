// The school stage: seven grades of obstacle courses.
import { runStage } from './game.js';
import { SECTIONS, startYard } from './sections.js';
import { GRADES, SCHOOL } from './grades.js';
import { makePerson } from './people.js';

const last = GRADES.length - 1;
await runStage({
  name: 'school', key: 'Grade', rule: 'simLifeRule', title: SCHOOL, intro: 'Pick a grade. Ring every bell!', icon: '&#128276;', allDone: 'All done!', cars: true,
  rules: ['After an oof: back to the start of the grade', 'After an oof: back to the last bell'],
  makeKid: () => makePerson({ shirt: '#2f9e6e', backpack: '#e2583b' }),
  levels: GRADES.map((g, i) => ({ ...g, bells: g.day.length, won: i === last ? 'You graduated!' : undefined,
    build(L) { startYard(L); for (const name of g.day) SECTIONS[name](L, g.lv); } })),
});
