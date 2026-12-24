import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Level } from './level.js';
import { makeLook } from '../look.js';
import * as sound from '../sound.js';

// Runs a stage made of levels (school grades, hospital chapters): menu, controls, camera, checkpoints, starting over.
// stage: { key, title, intro, icon, levels, start, makeKid(), lost(level), allDone, cars }
// level: { name, size, scene, bells, button, build(L) or href }
export async function runStage(stage) {
const GRADES = stage.levels;

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchy = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const store = { get: (k, d) => { try { return localStorage[k] ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage[k] = v; } catch { /* private window */ } } };
const everything = new URLSearchParams(location.search).has('all');   // ?all opens every level

const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const light = makeLook(scene, renderer);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 130);

// ---- the kid ----
const p = {}, kid = stage.makeKid();
kid.group.rotation.order = 'YXZ';
scene.add(kid.group);
const spot = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }));
spot.rotation.x = -Math.PI / 2; scene.add(spot);      // shows where you will land

let L = null, grade = 0, mode = 'menu', clock = 0, oofs = 0, wait = 0, why = '', cars = [], silent = false, sayFor = 0;
let lastBell = store.get(stage.rule, stage.easy ? 'bell' : 'start') === 'bell';   // his rule for school: an oof sends you back to the start of the grade
let open = +store.get(`simLife${stage.key}`, 0);

function say(text, secs = 1.6) { $('say').textContent = text; $('say').style.opacity = text ? 1 : 0; sayFor = secs; }
// Up to two bars: [[label, 0 to 1, color, good from, good to], ...]
function meters(list = []) {
  const box = $('meters'); if (!box) return;
  box.hidden = !list.length;
  while (box.children.length < list.length) { const d = document.createElement('div'); d.innerHTML = '<span></span><i><u></u><b></b></i>'; box.append(d); }
  [...box.children].forEach((d, i) => {
    const m = list[i]; d.hidden = !m; if (!m) return;
    const [text, k, color, from = 0, to = 0] = m; d.firstChild.textContent = text;
    const [good, bar] = d.lastChild.children; const q = Math.max(0, Math.min(1, k)) * 100; d.classList.toggle('aim', to > 0); bar.style.width = to ? '10px' : `${q}%`; bar.style.left = to ? `calc(${q}% - 5px)` : 0; bar.style.background = color; good.style.left = `${from * 100}%`; good.style.width = `${(to - from) * 100}%`;
  });
}
function board(text) { $('board').textContent = text; $('board').hidden = !text; }
function where() {
  const n = L.bells.filter((b) => b.rung).length;
  $('where').innerHTML = `${GRADES[grade].name} &nbsp;${L.bells.length ? `<b>${stage.icon} ${n}/${L.bells.length}</b>&nbsp; ` : ''}${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}`;
}
const loud = (fn) => (...a) => { if (!silent) fn(...a); };
const events = {
  // The hint goes under the title. The blackboard belongs to the questions, so leave it alone here.
  section: loud((s) => { say(s.name, 3.5); const h = document.createElement('small'); h.textContent = s.hint === s.name ? '' : s.hint; $('say').append(h); }),
  bell: loud((i, b) => { (stage.ring ?? sound.schoolBell)(b); where(); if (b.last) finish(); }),
  win: () => { L.done = true; if (!silent) finish(); },
  play: loud((name, ...a) => sound[name](...a)), meters: loud(meters),
  oof(text) { why = text; if (silent) return; mode = 'oof'; wait = stage.easy ? 1.1 : 1.5; oofs++; (stage.oof ?? sound.oof)(); say(text === 'Oof!' ? 'Oof!' : text, 1.6); board(''); },
  splat: loud((n) => { sound.splat(); if (n < 3) say(`Splat! ${n} of 3`, 1); }),
  board: loud(board), right: loud((i) => sound.ding(i + 2)), wrong: loud(() => sound.buzz()), jump: loud(() => (stage.jump ?? sound.jump)(L)), bounce: loud(() => { sound.boing(); stage.land?.(L); }), land: loud(() => stage.land?.(L)),
  note: loud((i) => sound.note(i)), speak: loud((t) => sound.speak(t)), shout: loud(() => { say('Hey! Get back here!', 1.6); sound.buzz(); }),
};

function build(g, bell = -1) {
  L?.dispose();
  L = new Level(scene, events); L.cars = cars;
  light.set(GRADES[g].scene ?? 'day');
  GRADES[g].build(L);
  camera.far = L.far ?? 130; camera.updateProjectionMatrix();
  grade = g; L.spawn(p, bell);
  return L;
}
function play(g) {
  if (GRADES[g].href) { location.href = GRADES[g].href; return; }
  sound.startSound(); stage.sounds?.();
  silent = false; oofs = 0; clock = 0; build(g); go();
}
function go() {
  mode = 'play'; input.x = input.z = 0; input.jump = false;
  $('menu').hidden = $('done').hidden = true; $('hud').hidden = false; $('touch').hidden = !touchy;
  $('jump').textContent = GRADES[grade].button ?? 'Jump'; $('stick').hidden = !!L.still;
  board(''); meters(); where(); turn = L.flip ? Math.PI : 0; look(1);
  L.begun?.();
  document.activeElement?.blur();
}
function again() {
  const bell = lastBell ? L.bells.findLastIndex((b) => b.rung) : -1;
  if (bell < 0) clock = 0;
  build(grade, bell); go();
}
function finish() {
  mode = 'done'; board(''); meters(); wait = L.linger ?? 1.2; (stage.fanfare ?? sound.fanfare)(grade);
  if (grade + 1 > open) { open = grade + 1; store.set(`simLife${stage.key}`, open); }
  const last = grade === GRADES.length - 1;
  $('doneTitle').textContent = GRADES[grade].won ?? `You finished ${GRADES[grade].name}!`;
  $('doneText').textContent = `Time ${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}. Oofs: ${oofs}.`;
  $('next').textContent = last ? stage.allDone : GRADES[grade].next ?? `Go to ${GRADES[grade + 1].name}`;
}
function menu() {
  mode = 'menu'; board(''); meters(); say('', 0);
  $('menu').hidden = false; $('done').hidden = $('hud').hidden = $('touch').hidden = true;
  $('grades').replaceChildren(...GRADES.map((g, i) => {
    const b = document.createElement('button'), ok = everything || i <= open;
    b.innerHTML = `${g.name}<small>${i < open ? 'Finished!' : ok ? g.about ?? `${g.bells} bells` : `Finish ${GRADES[i - 1].name} first`}</small>`;
    b.disabled = !ok; b.classList.toggle('next', i === Math.min(open, GRADES.length - 1)); b.onclick = () => play(i);
    return b;
  }));
  $('rule').textContent = lastBell ? stage.rules[1] : stage.rules[0];
}

// ---- controls ----
const input = { x: 0, z: 0, jump: false, down: false }, held = new Set(), stick = { x: 0, z: 0 };
const KEYS = { ArrowLeft: [1, 0], KeyA: [1, 0], ArrowRight: [-1, 0], KeyD: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
addEventListener('keydown', (e) => {
  if (mode === 'done' && e.code === 'Enter' && wait <= 0 && e.target.tagName !== 'BUTTON') { $('next').click(); return; }
  if (mode !== 'play' && mode !== 'oof') return;
  if (KEYS[e.code]) { held.add(e.code); e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); input.down = true; if (!e.repeat && mode === 'play') input.jump = true; }
});
addEventListener('keyup', (e) => { held.delete(e.code); if (e.code === 'Space') input.down = false; });
addEventListener('blur', () => { held.clear(); input.down = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
{
  const pad = $('stick'), knob = $('knob');
  const move = (e) => {
    const b = pad.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / 48, y = (e.clientY - b.top - b.height / 2) / 48, k = Math.max(1, Math.hypot(x, y));
    stick.x = -x / k; stick.z = -y / k; if (Math.hypot(x, y) < 0.18) stick.x = stick.z = 0;
    knob.style.transform = `translate(${(x / k) * 38}px, ${(y / k) * 38}px)`;
  };
  const stop = () => { stick.x = stick.z = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); move(e); });
  pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) move(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, stop);
  $('jump').addEventListener('pointerdown', (e) => { e.preventDefault(); input.down = true; if (mode === 'play') input.jump = true; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => { input.down = false; });
}
$('mute').onclick = (e) => { const off = sound.toggleMute(); if (off) window.speechSynthesis?.cancel(); e.currentTarget.textContent = off ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); };
$('quit').onclick = menu;
$('rule').onclick = () => { lastBell = !lastBell; store.set(stage.rule, lastBell ? 'bell' : 'start'); menu(); };
$('next').onclick = () => { if (grade + 1 < GRADES.length) play(grade + 1); else menu(); };

// ---- every frame ----
const eye = new THREE.Vector3(), aim = new THREE.Vector3();
let turn = 0;            // swings round to half a turn when the level says to go back
function look(k) {
  if (L.view) L.view(eye, aim, camera.aspect);
  else {
    const tall = camera.aspect < 1 ? 1.35 : 1, near = L.zoom ?? 1, c = Math.cos(turn), s = Math.sin(turn), up = Math.max(p.y, -1);
    const back = (v, x, y, z) => v.set(p.x * x[0] + z * s, up + y, p.z + z * c);
    back(eye, [0.55], 5.4 * tall * near, -8.2 * tall * near); back(aim, [0.7], 0.9, 4.5 * near);
  }
  if (k >= 1) { camera.position.copy(eye); look.at = aim.clone(); } else { camera.position.lerp(eye, k); look.at.lerp(aim, k); }
  camera.lookAt(look.at);
}
function draw(dt) {
  const g = kid.group, size = GRADES[grade].size ?? 1;
  g.visible = !L.hideKid; spot.visible = false;
  if (kid.bottle) kid.bottle.visible = !!L.milk;
  const to = L.flip ? Math.PI : 0; turn = calm ? to : turn + (to - turn) * Math.min(1, 5 * dt);
  if (L.hideKid) { light.follow(0, 0, L.focus ?? 0, L.t, true); return; }
  g.position.set(p.x, p.y, p.z); g.scale.setScalar(size);
  let veer = (p.face ?? 0) - g.rotation.y; veer = Math.atan2(Math.sin(veer), Math.cos(veer));
  g.rotation.y += veer * Math.min(1, 16 * dt);
  g.rotation.x = mode === 'oof' ? Math.max(-1.5, g.rotation.x - 7 * dt) : 0;
  kid.pose(mode === 'done' ? 'wave' : !p.grounded ? 'air' : Math.hypot(p.vx, p.vz) > 0.6 ? 'run' : 'stand', L.t);
  let under = -99;
  for (const s of L.solids) if (s.on && s.y <= p.y + 0.1 && s.y > under && Math.abs(p.x - s.x) < s.w / 2 + 0.2 && Math.abs(p.z - s.z) < s.d / 2 + 0.2) under = s.y;
  spot.visible = under > -50; spot.position.set(p.x, under + 0.03, p.z);
  light.follow(0, 0, p.z + 8 * Math.cos(turn), L.t);
}
function tick(dt) {
  if (mode === 'play') {
    let x = stick.x, z = stick.z;
    for (const c of held) { x += KEYS[c][0]; z += KEYS[c][1]; }
    const way = L.flip ? -1 : 1; input.x = x * way; input.z = z * way;
    clock += dt;
  }
  const n = 2;      // small steps keep fast things from passing through each other
  if (mode === 'play') for (let i = 0; i < n && mode === 'play'; i++) L.step(dt / n, p, input);
  else if (L && mode !== 'loading') { if (L.play || mode === 'done') L.t += dt; for (const u of L.updates) u(L.play ? dt : 0, null); L.after?.(dt, mode); }
  if (mode === 'oof') { if (!L.play) p.y = Math.max(p.y - 3 * dt, -3.8); if ((wait -= dt) <= 0) again(); }
  if (mode === 'done' && wait > 0 && (wait -= dt) <= 0) { $('done').hidden = false; $('touch').hidden = true; }
  $('flash').style.opacity = mode === 'oof' && wait < 0.3 ? 1 : mode === 'done' && L.white ? 0.92 : 0; $('flash').style.background = mode === 'done' && L.white ? '#fff' : '';
  if (sayFor > 0 && (sayFor -= dt) <= 0) $('say').style.opacity = 0;
}
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 84 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now(), sec = -1;
renderer.setAnimationLoop((now) => {
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  if (!L) return;
  const all = dt;
  while (dt > 0.0001) { const d = Math.min(dt, 1 / 60); tick(d); dt -= d; }
  if (mode === 'play' && Math.floor(clock) !== sec) { sec = Math.floor(clock); where(); }
  stage.tick?.(L, mode, all, p);
  draw(all); look(calm ? 1 : 1 - Math.exp(-9 * all));
  renderer.render(scene, camera);
});

// His cars turn up at pick-up time.
const loader = new GLTFLoader();
if (stage.cars) cars = await Promise.all([['pickup-truck', 2.4], ['delivery-van', 2.5], ['red-sedan', 2.3]].map(async ([id, size]) => {
  const g = new THREE.Group(), url = `assets/models/traffic/${id}.glb`;
  try {
    const { scene: m } = await loader.loadAsync(url).catch(() => loader.loadAsync(url)), b = new THREE.Box3().setFromObject(m), s = new THREE.Group();
    m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    s.rotation.y = Math.PI / 2; s.scale.setScalar(size); s.add(m); g.add(s);
    m.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  } catch {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 4.3), new THREE.MeshStandardMaterial({ color: '#3d7be0' })); m.position.y = 0.75; g.add(m);
  }
  return g;
}));
$('schoolName').textContent = stage.title;
$('status').textContent = stage.intro;
{ let g = Math.min(open, GRADES.length - 1); while (!GRADES[g].build) g--; build(g); draw(0); look(1); }
menu();
sessionStorage.removeItem('simLifeTries');

// For testing from the console (see bot.js).
window.simLife = { [stage.name]: {
  start(g, bell) { silent = true; mode = 'test'; build(g, bell); return { L, p }; }, light, kid, meters,
  live() { silent = false; go(); }, menu, play, tick, draw, look, camera, renderer, scene, GRADES,
  get L() { return L; }, get p() { return p; }, get why() { return why; }, get mode() { return mode; }, get input() { return input; }, get turn() { return turn; }, camera,
} };
const jumpTo = new URLSearchParams(location.search).get('go');      // coming back from the drive home
if (jumpTo && (everything || +jumpTo <= open) && GRADES[+jumpTo]?.build) { build(+jumpTo); menu(); $('menu').scrollTop = 0; }
}
