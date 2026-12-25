// The home page: say how old you are, pick a way to play, then look back.
import { STAGES, FUTURE, real, setMode, age, setAge, isDone, canPlay, nextUp, newLife, linkTo } from './life.js';
const $ = (id) => document.getElementById(id);
let sure = false;
// Coming back from a level keeps your age. Opening or reloading the game asks again.
function fresh() {
  const how = performance.getEntriesByType('navigation')[0]?.type, here = new URL('./', location.href).href;
  return how === 'reload' || (how === 'navigate' && !document.referrer.startsWith(here));
}
if (fresh()) setAge(null);
function ask(on) {
  $('ask').hidden = !on; $('top').hidden = $('cliff').hidden = on;
  if (on) { $('years').value = ''; $('oops').textContent = ''; if (matchMedia('(pointer: fine)').matches) $('years').focus(); } else show();
}
$('years').oninput = () => { $('years').value = $('years').value.replace(/\D/g, ''); $('oops').textContent = ''; };
$('ask').onsubmit = (e) => {
  e.preventDefault(); const v = $('years').value, n = +v;
  if (v === '' || n > 120) { $('oops').textContent = v === '' ? 'Type your age first.' : 'Nobody is that old! Try again.'; $('years').focus(); return; }
  setAge(n); $('years').blur(); ask(false); document.body.scrollTop = 0;
};
$('change').onclick = () => { sure = false; ask(true); };
function show() {
  const life = real(), next = nextUp(), me = age();
  $('free').setAttribute('aria-pressed', !life); $('life').setAttribute('aria-pressed', life);
  $('about').textContent = !life ? 'Any age, any level.' : me < 3 ? `You are ${me}, and you can already read?!` : next ? `You are ${me}. Look back at your life so far.` : `You are ${me}. You've caught up to today!`;
  $('change').textContent = `Not ${me}?`;
  $('go').hidden = !life || !next; $('again').hidden = !life;
  if (life && next) {
    $('go').textContent = `Age ${next.stage.age(next.i)}: ${next.stage.pick ? 'Pick a job' : next.level.name}`;
    $('go').href = next.stage.pick ? next.stage.page : linkTo(next.stage, next.i);
  }
  $('again').textContent = sure ? 'Really start over? Tap again' : 'Start a new life';
  $('list').replaceChildren(...STAGES.map((s) => {
    const box = document.createElement('section'), h = document.createElement('h2'), row = document.createElement('div');
    box.className = s.key; h.textContent = s.title;
    row.append(...s.levels.map((l, i) => {
      const ok = canPlay(s.key, i), a = document.createElement(ok ? 'a' : 'span'), small = document.createElement('small'), done = isDone(s.key, i);
      if (ok) a.href = linkTo(s, i); else a.setAttribute('aria-disabled', 'true');
      a.classList.toggle('next', life && next?.stage === s && (s.pick || next.i === i)); a.classList.toggle('done', done);
      small.textContent = `Age ${s.age(i)}. ${!ok ? FUTURE : done ? 'Finished!' : l.about ?? 'Ring every bell'}`;
      a.append(l.name, small); return a;
    }));
    box.append(h, row); return box;
  }));
}
$('free').onclick = () => { setMode('free'); sure = false; show(); };
$('life').onclick = () => { setMode('real'); sure = false; show(); };
$('again').onclick = () => { if (sure) newLife(); sure = !sure; show(); };
addEventListener('pageshow', (e) => { if (e.persisted) ask(age() === null); });      // back from a level: show what's new
ask(age() === null);
