import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Level } from './level.js';
import { makeSeeThrough } from './seethrough.js';
import { makeLook } from '../look.js';
import * as sound from '../sound.js';
import * as life from '../life.js';

// Runs a stage made of levels (school grades, hospital chapters): menu, controls, camera, checkpoints, starting over.
// stage: { key, title, intro, icon, levels, start, makeKid(), lost(level), allDone, cars }
// level: { name, size, scene, bells, button, build(L) or href }
export async function runStage(stage) {
const GRADES = stage.levels;

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchy = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const store = { get: (k, d) => { try { return localStorage[k] ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage[k] = v; } catch { /* private window */ } } };

const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const light = makeLook(scene, renderer);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 130);

// ---- the kid ----
const p = {};
let kid, dressed = null;
function dress(g) {      // a level can have its own person to play
  const make = GRADES[g]?.makeKid ?? stage.makeKid; if (make === dressed) return;
  if (kid) scene.remove(kid.group);
  dressed = make; kid = make(); kid.group.rotation.order = 'YXZ'; scene.add(kid.group);
}
dress(-1);
const spot = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }));
spot.rotation.x = -Math.PI / 2; scene.add(spot);      // shows where you will land

let L = null, grade = 0, mode = 'menu', clock = 0, oofs = 0, wait = 0, why = '', cars = [], silent = false, sayFor = 0;
let lastBell = store.get(stage.rule, stage.easy ? 'bell' : 'start') === 'bell';   // where an oof sends you. The button under the levels changes it
if (life.real() && life.age() === null) location.replace('./');      // the home page asks how old you are
const first = () => { const i = stage.pick ? 0 : GRADES.findIndex((_, n) => !life.isDone(stage.key, n)); return i < 0 ? 0 : i; };      // the first one not finished yet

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
  section: loud((s) => { say(s.name, 3.5); stage.section?.(s); const h = document.createElement('small'); h.textContent = s.hint === s.name ? '' : s.hint; $('say').append(h); }),
  bell: loud((i, b) => { (stage.ring ?? sound.schoolBell)(b); where(); if (b.last) finish(); }),
  win: () => { L.done = true; if (!silent) finish(); },
  play: loud((name, ...a) => sound[name](...a)), meters: loud(meters),
  oof(text) { why = text; if (silent) return; mode = 'oof'; wait = L.open ? 1.9 : stage.easy ? 1.1 : 1.5; oofs++; (stage.oof ?? sound.oof)(text); say(text === 'Oof!' ? 'Oof!' : text, 1.6); board(''); },
  splat: loud((n) => { sound.splat(); if (n < 3) say(`Splat! ${n} of 3`, 1); }),
  board: loud(board), right: loud((i) => sound.right(i)), wrong: loud(() => sound.buzz()), jump: loud(() => (stage.jump ?? sound.jump)(L)), bounce: loud(() => { sound.boing(); stage.land?.(L); }), land: loud(() => stage.land?.(L)),
  note: loud((i) => sound.note(i)), speak: loud((t) => sound.speak(t)), shout: loud(() => { say('Hey! Get back here!', 1.6); if (!sound.voice('principal', 1)) sound.buzz(); }),
};

function build(g, bell = -1) {
  L?.dispose(); dress(g);
  L = new Level(scene, events); L.cars = cars;
  light.set(GRADES[g].scene ?? 'day');
  GRADES[g].build(L);
  camera.far = L.far ?? 130; camera.updateProjectionMatrix();
  grade = g; L.spawn(p, bell);
  return L;
}
function play(g) {
  if (!life.canPlay(stage.key, g)) return;
  if (GRADES[g].href) { location.href = GRADES[g].href; return; }
  sound.startSound(); stage.sounds?.();
  silent = false; oofs = 0; clock = 0; build(g); go(); band();
}
// The level's song. Started right from the button press, because phones won't play it otherwise.
function band() {
  const on = mode === 'play' || mode === 'oof' || mode === 'done';
  sound.music(on ? GRADES[grade].song ?? null : null, on ? stage.music?.(L, mode, p) : undefined);
}
function go() {
  mode = 'play'; input.x = input.z = 0; input.jump = false;
  $('menu').hidden = $('done').hidden = true; $('hud').hidden = false; $('touch').hidden = !touchy;
  $('jump').textContent = GRADES[grade].button ?? 'Jump'; $('stick').hidden = !!L.still;
  say('', 0); board(''); meters(); where(); turn = L.flip ? Math.PI : 0; view.yaw = view.tip = 0; look(1);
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
  life.finish(stage.key, grade);
  const last = stage.pick || grade === GRADES.length - 1;
  $('doneTitle').textContent = GRADES[grade].won ?? `You finished ${GRADES[grade].name}!`;
  $('doneText').textContent = L.epilogue ?? `Time ${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}. Oofs: ${oofs}.`;
  $('next').textContent = life.after(stage.key, grade)?.label ?? (last ? stage.allDone : GRADES[grade].next ?? `Go to ${GRADES[grade + 1].name}`);
}
let pickedOut = null;      // the one chosen on the home page
function menu() {
  mode = 'menu'; board(''); meters(); say('', 0);
  $('menu').hidden = false; $('done').hidden = $('hud').hidden = $('touch').hidden = true;
  $('grades').replaceChildren(...GRADES.map((g, i) => {
    const b = document.createElement('button'), ok = life.canPlay(stage.key, i), done = life.isDone(stage.key, i);
    b.innerHTML = `${g.name}<small>${done ? 'Finished!' : ok ? g.about ?? `${g.bells} bells` : life.FUTURE}</small>`;
    b.disabled = !ok; b.classList.toggle('done', done); b.classList.toggle('next', i === (pickedOut ?? first())); b.onclick = () => play(i);
    return b;
  }));
  $('start').hidden = pickedOut === null; if (pickedOut !== null) $('start').textContent = `Play ${GRADES[pickedOut].name}!`;
  $('modeName').textContent = life.real() ? `You are ${life.age()}. Look back at any age you've been` : 'Free Play: any age, any level';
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
// Drag anywhere to look around, scroll to zoom. Run, and it swings back behind you.
const view = { yaw: 0, tip: 0, zoom: 1, drag: null };
{
  const c = renderer.domElement; c.style.cursor = 'grab'; c.style.touchAction = 'none';
  c.addEventListener('pointerdown', (e) => { if (view.drag || !L || L.view) return; view.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; });
  c.addEventListener('pointermove', (e) => {
    const d = view.drag; if (d?.id !== e.pointerId) return;
    view.yaw = Math.max(-2.8, Math.min(2.8, view.yaw - (e.clientX - d.x) * 0.006)); view.tip = Math.max(-0.42, Math.min(0.75, view.tip + (e.clientY - d.y) * 0.005));
    d.x = e.clientX; d.y = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, (e) => { if (view.drag?.id === e.pointerId) { view.drag = null; c.style.cursor = 'grab'; } });
  c.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom = Math.max(0.6, Math.min(1.6, view.zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002))); }, { passive: false });
}
const glass = makeSeeThrough();
$('mute').onclick = (e) => { const off = sound.toggleMute(); if (off) window.speechSynthesis?.cancel(); e.currentTarget.textContent = off ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); };
$('quit').onclick = () => { pickedOut = null; menu(); };
$('start').onclick = () => play(pickedOut);
$('rule').onclick = () => { lastBell = !lastBell; store.set(stage.rule, lastBell ? 'bell' : 'start'); menu(); };
$('next').onclick = () => { pickedOut = null; const on = life.after(stage.key, grade); if (on) location.href = on.href; else if (!stage.pick && grade + 1 < GRADES.length) play(grade + 1); else menu(); };

// ---- every frame ----
const eye = new THREE.Vector3(), aim = new THREE.Vector3();
let turn = 0;            // swings round to half a turn when the level says to go back
function look(k) {
  if (L.view) L.view(eye, aim, camera.aspect);
  else {
    const tall = (camera.aspect < 1 ? 1.35 : 1) * view.zoom, near = L.zoom ?? 1, swing = calm ? (L.swing ?? 0) * 0.4 : L.swing ?? 0, way = turn + view.yaw + swing * 0.75, c = Math.cos(way), s = Math.sin(way), up = Math.max(p.y, -1);
    const far = Math.hypot(5.4, 8.2) * tall * near, tip = Math.atan2(5.4, 8.2) + view.tip + swing * 0.2, side = Math.min(1, 0.55 + Math.abs(way - turn));
    const back = (v, x, y, z) => v.set(p.x * x[0] + z * s, up + y, p.z + z * c);
    back(eye, [side], far * Math.sin(tip), -far * Math.cos(tip)); back(aim, [Math.max(0.7, side)], 0.9, 4.5 * near);
  }
  if (k >= 1) { camera.position.copy(eye); look.at = aim.clone(); } else { camera.position.lerp(eye, k); look.at.lerp(aim, k); }
  camera.lookAt(look.at);
}
function settle(dt) {      // the view goes back behind you once you're off and running
  if (view.drag || mode !== 'play' || Math.hypot(input.x, input.z) < 0.2) return;
  const k = Math.exp(-2.6 * dt); view.yaw *= k; view.tip *= k;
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
  kid.pose(mode === 'done' ? 'wave' : (mode === 'play' || mode === 'oof') && L.pose?.() ? L.pose() : !p.grounded ? 'air' : Math.hypot(p.vx, p.vz) > 0.6 ? 'run' : 'stand', L.t);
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
  else if (L && mode !== 'loading') { if (L.play || L.open || mode === 'done') L.t += dt; for (const u of L.updates) u(L.play ? dt : 0, null); L.after?.(dt, mode); }
  if (mode === 'oof') { if (!L.play && !L.open) p.y = Math.max(p.y - 3 * dt, -3.8); if ((wait -= dt) <= 0) again(); }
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
  band(); stage.tick?.(L, mode, all, p);
  settle(all); draw(all); look(calm ? 1 : 1 - Math.exp(-9 * all));
  if (!L.view && !L.open) glass.update(L, camera.position, p, turn, all);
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
{ let g = first(); while (!GRADES[g].build) g--; build(g); draw(0); look(1); }
menu();
sessionStorage.removeItem('simLifeTries');

// For testing from the console (see bot.js).
window.simLife = { [stage.name]: {
  start(g, bell) { silent = true; mode = 'test'; build(g, bell); return { L, p }; }, light, get kid() { return kid; }, meters,
  live() { silent = false; go(); }, menu, play, tick, draw, look, view, glass, camera, renderer, scene, GRADES,
  get L() { return L; }, get p() { return p; }, get why() { return why; }, get mode() { return mode; }, get input() { return input; }, get turn() { return turn; }, camera,
} };
const go2 = new URLSearchParams(location.search).get('go');      // chosen on the home page, or coming back from the drive home
if (go2 !== null && GRADES[+go2]?.build && life.canPlay(stage.key, +go2)) { pickedOut = +go2; build(pickedOut); menu(); $('menu').scrollTop = 0; }
}
