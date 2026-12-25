// The two ways to play, and what you've finished.
// Real Life looks back in time: play any age up to your own, because you can't look into the future.
// Free Play: any age, any level. Each keeps its own progress.
import { GRADES } from './school/grades.js';

export const CHAPTERS = [
  { name: 'Get born', about: 'Escape! Follow the light' },
  { name: 'The milk heist', about: 'Sneak to the cafeteria and back' },
  { name: 'Bottle and burp', about: 'Drink up. Burp BIG' },
  { name: 'Buckle up', about: 'Your very first car seat' },
  { name: 'Drive home', about: 'Get Mom and Dad home safely', href: 'driving.html?home' },
  { name: 'Solid foods', about: 'Open wide!' },
];
export const JOBS = [
  { name: 'Nurse', about: 'Bring every patient what they need' },
  { name: 'Mechanic', about: 'Fix three very broken cars' },
  { name: 'Writer', about: "Write a silly story. Dodge writer's block" },
  { name: 'AI enablement specialist', about: 'Teach the robot to be helpful' },
  { name: 'Just a regular dad', about: "Cross the road. C'mon, Junior!" },
  { name: 'Single man', about: 'Cross alone for one last burrito' },
];
// The whole life, in order. age: how old you are in each level. pick: finishing one level is enough.
export const STAGES = [
  { key: 'Hospital', title: 'Being Born', page: 'hospital.html', age: () => 0, levels: CHAPTERS },
  { key: 'Grade', title: 'School', page: 'school.html', age: (i) => i + 4, levels: GRADES },
  { key: 'Driving', title: 'Driving', page: 'driving.html', age: (i) => i + 15, levels: [
    { name: 'Learning to drive', about: 'Three laps round the orange cones', href: 'driving.html?learn' },
    { name: 'Get your license', about: 'Cruise, crash, find every star', href: 'driving.html' },
  ] },
  { key: 'Job', title: 'Job', page: 'job.html', pick: true, age: () => 22, levels: JOBS },
];

const query = new URLSearchParams(location.search), mine = {};
const get = (k) => { try { return localStorage[k] ?? mine[k]; } catch { return mine[k]; } };
const set = (k, v) => { mine[k] = String(v); try { localStorage[k] = v; } catch { /* private window */ } };
const stage = (key) => STAGES.find((s) => s.key === key);

export const real = () => get('simLifeMode') !== 'free' && !query.has('all');      // ?all opens everything
export const setMode = (m) => set('simLifeMode', m);
// How old the player is in real life. Asked every time you come to play, kept only in this tab, never sent anywhere.
export function age() { try { const a = sessionStorage.simLifeAge; return a === undefined ? mine.age ?? null : +a; } catch { return mine.age ?? null; } }
export function setAge(a) { mine.age = a; try { if (a === null) { delete mine.age; delete sessionStorage.simLifeAge; } else sessionStorage.simLifeAge = a; } catch { /* private window */ } }
export const FUTURE = "You can't look into the future";
const TODAY = { label: "That's you today!", href: './' };

// What's finished in each mode: a list of level numbers for each stage. Real Life used to keep just a count.
const list = (k) => (get(k) ?? '').split(',').filter(Boolean).map(Number);
const name = (key) => `simLife${real() ? 'Real' : 'Free'}${key}`;
for (const s of STAGES) if (get(`simLifeReal${s.key}`) === undefined) { const n = +get(`simLife${s.key}`); if (n > 0) set(`simLifeReal${s.key}`, s.levels.map((_, i) => i).slice(0, n).join()); }
export const isDone = (key, i) => list(name(key)).includes(i);
export const canPlay = (key, i) => !real() || (age() !== null && stage(key).age(i) <= age());
export function finish(key, i) { if (canPlay(key, i)) set(name(key), [...new Set([...list(name(key)), i])].join()); }
// Real Life: the first thing not finished yet, up to your own age. null when you've caught up to today.
export function nextUp() {
  for (const s of STAGES) {
    const done = list(name(s.key)), i = s.levels.findIndex((_, n) => !done.includes(n) && canPlay(s.key, n));
    if (i >= 0 && !(s.pick && done.length)) return { stage: s, i, level: s.levels[i] };
  }
  return null;
}
export const newLife = () => STAGES.forEach((s) => set(`simLifeReal${s.key}`, ''));
export const linkTo = (s, i) => s.levels[i].href ?? `${s.page}?go=${i}`;
// Real Life: where to go after finishing a level, if it isn't simply the next one in the same stage.
export function after(key, i) {
  const s = stage(key), n = STAGES[STAGES.indexOf(s) + 1];
  if (!real()) return null;
  if (!s.pick && i + 1 < s.levels.length) return canPlay(key, i + 1) ? null : TODAY;
  if (!n) return null;
  return canPlay(n.key, 0) ? { label: `Next: ${n.title}!`, href: n.pick ? n.page : linkTo(n, 0) } : TODAY;
}
