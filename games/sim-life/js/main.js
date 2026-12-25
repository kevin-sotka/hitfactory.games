import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildWorld, buildPractice, LAP, groundHeight as townHeight, EDGE as TOWN_EDGE, START } from './world.js';
import { makeLook } from './look.js';
import * as sound from './sound.js';
import * as life from './life.js';
import { onHighway as inHighway } from './track.js';
import { makeTraffic } from './traffic.js';
import { makeBits } from './bits.js';
import { GRAVITY, contact } from './physics.js';
import { bake, makeDents } from './dents.js';
import { makeBaby, makePerson, soft } from './school/people.js';

// The vehicles he designed. Speeds are in metres per second.
const CARS = [
  { id: 'pickup-truck', name: 'Truck', size: 2.4, top: 27, go: 17, turn: 2.1, horn: 240, mass: 1.25 },
  { id: 'delivery-van', name: 'Van', size: 2.5, top: 23, go: 14, turn: 1.9, horn: 190, mass: 1.4 },
  { id: 'red-sedan', name: 'Car', size: 2.3, top: 32, go: 21, turn: 2.3, horn: 340, mass: 1 },
];
const CAR_R = 1.5;
// driving.html?home: the baby is at the wheel, and Mom and Dad want to get home in one piece.
const HOME = new URLSearchParams(location.search).has('home');
// driving.html?learn: three laps of a circular track marked with cones, with Dad in the passenger seat.
const LEARN = !HOME && new URLSearchParams(location.search).has('learn');
const groundHeight = LEARN ? () => 0 : townHeight, onHighway = LEARN ? () => false : inHighway, EDGE = LEARN ? 100 : TOWN_EDGE;
const [STAGE, CHAPTER] = HOME ? ['Hospital', 4] : ['Driving', LEARN ? 0 : 1];
if (!life.canPlay(STAGE, CHAPTER)) location.replace('./');      // Real Life: that's the future!
const FAST = 1.55;                  // how much faster you can go on the highway
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const light = makeLook(scene, renderer, { box: 45, far: 170 });
light.set('town');
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 600);

const world = (LEARN ? buildPractice : buildWorld)(scene);
const bits = makeBits(scene);
let traffic;
if (HOME) Object.assign(START, { x: -3.5, z: 12, h: 0 });
if (LEARN) Object.assign(START, { x: -Math.cos(0.95) * LAP.r, z: -Math.sin(0.95) * LAP.r, h: -0.95 });      // a little before the line, so the banner is in view

// ---- models ----
const loader = new GLTFLoader();
async function model(id, size, turn) {
  const holder = new THREE.Group();
  try {
    const url = `assets/models/${id}.glb`;
    const { scene: m } = await loader.loadAsync(url).catch(() => loader.loadAsync(url));   // one more try if it gets lost
    const b = new THREE.Box3().setFromObject(m);
    m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    m.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    const spin = new THREE.Group();
    spin.rotation.y = turn; spin.scale.setScalar(size); spin.add(m);
    holder.add(spin);
  } catch (err) {
    console.error(`Could not load ${id}, using a box`, err);
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 4.4), new THREE.MeshStandardMaterial({ color: '#3d7be0' }));
    m.position.y = 0.8; m.castShadow = true;
    holder.add(m);
  }
  return bake(holder);
}

// ---- state ----
const car = { x: START.x, y: 0, z: START.z, h: START.h, speed: 0, vy: 0, air: false, pitch: 0, roll: 0, kick: 0, kx: 0, kz: 0, w: 0, flip: 0, flipV: 0 };
// kx, kz and w are the shove and spin left over from a crash. They fade and the driver takes over again.
const CALM = { kx: 0, kz: 0, w: 0, flip: 0, flipV: 0 };
// Breaking down. One huge hit, or lots of smaller ones adding up, sets the car on fire or snaps the drive shaft.
const HUGE = 45;         // a hit this hard might break the car right away (highway head-on)
const WORN_OUT = 150;    // hits add up to this and it definitely breaks
let wear = 0, fire = false, snapped = false, hurtWait = 0, fireTick = 0;
let skid = 0;            // time until the brakes can squeal again
let pile = 0, pileFor = 0, wasFast = false;
let mode = 'loading';   // loading, garage, drive, win
let picked = 0;
let rigs = [], dents = [];
let cat, catY = 0, catV = 0;
let time = 0, shake = 0, sayFor = 0, won = false;
const keys = { left: false, right: false, go: false, back: false };

// Points at the nearest star. Drawn flat, tip towards +z, and tipped up a little so it reads from behind.
const arrowShape = new THREE.Shape([[0, 1.1], [0.9, 0], [0.35, 0], [0.35, -0.9], [-0.35, -0.9], [-0.35, 0], [-0.9, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
const arrow = new THREE.Mesh(new THREE.ExtrudeGeometry(arrowShape, { depth: 0.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#c98a00', emissiveIntensity: 0.6 }));
arrow.geometry.rotateX(Math.PI / 2);
arrow.visible = false;
scene.add(arrow);

const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220);
const flakes = Array.from({ length: 220 }, (_, i) => {
  confetti.setColorAt(i, new THREE.Color().setHSL(Math.random(), 0.9, 0.6));
  return { x: 0, y: 0, z: 0, r: Math.random() * 6, s: 2 + Math.random() * 3 };
});
confetti.visible = false; confetti.frustumCulled = false;
scene.add(confetti);

let sayHold = 0;                     // big news stays up, small talk waits
function say(text, secs = 1.5) {
  if (time < sayHold && secs < 3) return;
  sayHold = secs >= 3 ? time + secs - 0.5 : 0;
  if (HOME || LEARN) talk(text);
  $('say').textContent = text; $('say').style.opacity = 1; sayFor = secs; }
function showCount() {
  if (HOME) { $('count').textContent = '❤️'.repeat(Math.max(0, trip.hearts)) + '🖤'.repeat(HEARTS - Math.max(0, trip.hearts)); return; }
  if (LEARN) { $('count').textContent = `Lap ${Math.min(LAPS, lesson.lap + 1)} / ${LAPS}`; return; }
  $('count').textContent = `\u2605 ${world.stars.filter((s) => s.got).length} / ${world.stars.length}`;
}
function pick(i) {
  picked = i;
  rigs.forEach((r, j) => { r.visible = i === j; });
  [...$('pick').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
}
const shaft = new THREE.Group();     // the drive shaft that falls out on the road
{
  const steel = new THREE.MeshStandardMaterial({ color: '#8b949e', roughness: 0.4, metalness: 0.3 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 12), steel);
  rod.rotation.x = Math.PI / 2; rod.castShadow = true; shaft.add(rod);
  for (const z of [-1.1, 1.1]) { const end = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.24), steel); end.position.z = z; end.castShadow = true; shaft.add(end); }
  shaft.visible = false; scene.add(shaft);
}
let shaftV = null;
function paintCar(shade) { rigs[picked]?.traverse((c) => { if (c.isMesh) c.material.color.setScalar(shade); }); }
function hurt(hit) {
  if (HOME) return scare(hit);
  if (LEARN) return false;                 // nobody's car breaks down at driving school
  if (hurtWait > 0) return false;          // one crash counts once, even if the cars scrape along
  hurtWait = 0.5; wear += hit;
  if (!(wear > WORN_OUT || (hit > HUGE && Math.random() < 0.35)) || (fire && snapped)) return false;
  wear = 0;
  breakDown(fire ? 'shaft' : snapped ? 'fire' : Math.random() < 0.5 ? 'fire' : 'shaft');
  return true;
}
function breakDown(what) {
  if (what === 'fire') { fire = true; paintCar(0.45); say("You're on fire! Go to the Garage!", 3); }
  else {
    snapped = true; sound.clank(); say('Your drive shaft broke! Go to the Garage!', 3);
    shaft.visible = true; shaft.position.set(car.x, car.y + 0.5, car.z); shaft.rotation.y = car.h;
    shaftV = { x: (Math.random() - 0.5) * 6, y: 5, z: (Math.random() - 0.5) * 6 };
  }
  $('swap').textContent = 'Fix it!'; $('swap').classList.add('help');
}
function repair() {
  const broken = fire || snapped;
  if (fire) paintCar(1);
  fire = snapped = false; wear = 0; shaft.visible = false; shaftV = null;
  $('swap').textContent = 'Garage'; $('swap').classList.remove('help');
  return dents.filter((d) => d.fix()).length > 0 || broken;
}
// ---- the drive home ----
const HEARTS = 5;
const STOPS = [
  { x: 40, z: 80, say: 'Mom: We need diapers! Follow the arrow!', got: 'Diapers! Good thinking, baby!' },
  { x: 170, z: 34, say: 'Dad: Nice. Now go straight home, okay?', got: 'Dad: That is NOT home! That is the HIGHWAY!' },
  { x: -10.2, z: -62, say: 'Mom: Home is the pink house. EASY now!', got: '' },
];
const trip = { hearts: HEARTS, stop: 0, wait: 0, chat: 6, over: 0 };
// Who says it out loud, and which recording it is.
const VOICES = { 'We need diapers': ['mom', 1], 'Home is': ['mom', 2], AAAAH: ['mom', 3], 'Watch the': ['mom', 4], 'Who gave': ['mom', 5], 'Is this': ['mom', 6], 'I heard': ['mom', 7], 'That is IT': ['mom', 8],
  'Nice. Now': ['papa', 1], 'That is NOT': ['papa', 2], Brake: ['papa', 3], 'My coffee': ['papa', 4], Honestly: ['papa', 5], 'Better than': ['papa', 6], 'Use your': ['papa', 7] };
function talk(text) {
  if (text.startsWith('Baby:')) { sound.babble(); return; }
  const line = Object.keys(VOICES).find((k) => text.includes(`: ${k}`)); if (line) sound.voice(...VOICES[line]);
}
const YELPS = ['Mom: AAAAH!', 'Dad: Brake! BRAKE!', 'Mom: Watch the road!', 'Dad: My coffee!', 'Mom: Who gave you the keys?!'];
const CHAT = ['Dad: Honestly, great steering.', 'Mom: Is this legal?', 'Baby: Goo goo VROOM!', 'Dad: Better than your mother drives.', 'Mom: I heard that.', 'Baby: Bababa BEEP!', 'Dad: Use your blinker, sweetie.'];
const beacon = new THREE.Group(); beacon.visible = false; scene.add(beacon);
{
  const glow = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 26, 40, 1, true), glow), hoop = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.22, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }));
  beam.position.y = 13; hoop.rotation.x = Math.PI / 2; hoop.position.y = 0.3; beacon.add(beam, hoop);
}
function scare(hit) {              // a real bump costs a heart
  if (trip.wait > 0 || hit < 9 || trip.over) return false;
  trip.wait = 1.6; trip.hearts--; showCount(); if (Math.random() < 0.4) sound.cry(); sayHold = 0;
  if (trip.hearts <= 0) { trip.over = 2.6; say('Mom: That is IT. Everybody back to the hospital!', 3); } else say(YELPS[Math.floor(Math.random() * YELPS.length)], 1.8);
  return true;
}
function startTrip() {
  Object.assign(trip, { hearts: HEARTS, stop: 0, wait: 0, chat: 9, over: 0 }); showCount(); sayHold = 0; say(STOPS[0].say, 4);
}
function stepTrip(dt) {
  trip.wait -= dt;
  if (trip.over) { car.speed *= Math.exp(-3 * dt); if ((trip.over -= dt) <= 0) { trip.over = 0; toGarage(); drive(); } return; }
  const s = STOPS[trip.stop], last = trip.stop === STOPS.length - 1;
  if (s && Math.hypot(car.x - s.x, car.z - s.z) < 5.2 && !car.air) {
    if (last && Math.abs(car.speed) > 6) { say('Mom: Slow down! Park it!', 0.6); return; }
    trip.stop++; sound.ding(trip.stop * 3);
    if (last) { win(); return; }
    sayHold = 0; say(s.got, 3.2); trip.chat = 3.4; trip.tell = STOPS[trip.stop].say;
  }
  if ((trip.chat -= dt) <= 0) { trip.chat = 8 + Math.random() * 4; if (trip.tell) { sayHold = 0; say(trip.tell, 3.6); trip.tell = ''; } else say(CHAT[Math.floor(Math.random() * CHAT.length)], 2.4); }
}
// ---- learning to drive ----
// The track has eight invisible gates. Pass them in order, on the track, and every eighth one is a lap. No shortcuts!
const LAPS = 3, FULL = Math.PI * 2;
const lesson = { gate: 1, lap: 0, cones: 0, time: 0, wrong: 0, chat: 0, bonk: 0 };
const gateAt = (n) => { const a = -Math.PI / 2 + (n / LAP.gates) * FULL; return { x: Math.sin(a) * LAP.r, z: Math.cos(a) * LAP.r }; };
const TIPS = ['Dad: Honestly, great steering.', 'Dad: Use your blinker, sweetie.', 'Dad: Better than your mother drives.'];
function startLesson() {
  Object.assign(lesson, { gate: 1, lap: 0, cones: 0, time: 0, wrong: 0, chat: 9, bonk: 0 }); showCount(); sayHold = 0;
  say(touchy ? 'Follow the cones! 3 laps!' : 'Arrow keys to drive. 3 laps!', 3.5);
}
function stepLesson(dt) {
  lesson.time += dt; lesson.bonk -= dt;
  const r = Math.hypot(car.x, car.z), on = Math.abs(r - LAP.r) < LAP.half + 1.5;
  const turn = ((Math.atan2(car.x, car.z) + Math.PI / 2 - (lesson.gate / LAP.gates) * FULL) % FULL + FULL * 1.5) % FULL - Math.PI;      // how far past the next gate, in radians
  if (on && turn >= 0 && turn < FULL / LAP.gates) {
    lesson.gate++;
    if ((lesson.gate - 1) % LAP.gates === 0) {
      lesson.lap++; showCount(); sound.star(lesson.lap * 3);
      if (lesson.lap >= LAPS) { win(); return; }
      sayHold = 0; say(lesson.lap === LAPS - 1 ? 'LAST LAP! Full speed!' : 'Lap 2! A little faster!', 3); lesson.chat = 5;
    }
  }
  const along = (Math.sin(car.h) * car.z - Math.cos(car.h) * car.x) / (r || 1) * Math.sign(car.speed);      // 1: the right way round, -1: backwards
  lesson.wrong = Math.abs(car.speed) > 3 && (!on || along < -0.4) ? lesson.wrong + dt : 0;
  if (lesson.wrong > 1.2) { say(on ? 'Turn around! Other way!' : 'Back to the cones! Follow the arrow!', 1.2); lesson.wrong = 0.4; }
  if ((lesson.chat -= dt) <= 0) { lesson.chat = 9 + Math.random() * 4; say(TIPS[Math.floor(Math.random() * TIPS.length)], 2.4); }
}
function bonkCone() {
  lesson.cones++;
  if (lesson.bonk > 0) return;
  lesson.bonk = 3.5; say(Math.random() < 0.5 ? 'Dad: My coffee!' : 'Dad: Brake! BRAKE!', 1.6);
}
let riders = [];
function seatFamily(rig) {         // everyone sticks out of the sunroof
  const top = new THREE.Box3().setFromObject(rig).max.y - rig.position.y, g = new THREE.Group(); rig.add(g);
  soft(g, 1.5, 0.06, 1.75, '#26313d|gloss', 0, top - 0.01, -0.35, 0.03);
  const seat = soft(g, 0.78, 0.36, 0.2, '#4fb4a0|cloth', 0.36, top + 0.14, -0.12, 0.09); seat.rotation.x = -0.1;
  const baby = makeBaby(); baby.group.scale.setScalar(1.15); baby.group.position.set(0.36, top - 0.3, 0.16); g.add(baby.group);
  const mom = makePerson({ shirt: '#d9568c', hair: '#6b4226', long: true }), dad = makePerson({ shirt: '#3f7fd0', hair: '#3a2a1e' });
  mom.group.position.set(-0.4, top - 0.95, -0.95); dad.group.position.set(-0.4, top - 0.88, 0.05); g.add(mom.group, dad.group);
  for (const q of [mom, dad]) for (const l of q.legs) l.visible = false;
  for (const l of baby.legs) l.visible = false;
  riders = [baby, mom, dad];
}
function moveFamily() {
  const [baby, mom, dad] = riders, steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), scared = trip.wait > 0 || car.air || Math.abs(car.speed) > 24;
  baby.pose('stand', time); baby.arms.forEach((a, i) => { a.rotation.set(-1.5 + (i ? 1 : -1) * steer * 0.5, 0, 0); }); baby.open(Math.abs(car.speed) > 15 ? 1 : 0.2); baby.group.rotation.z = -steer * 0.12;
  [mom, dad].forEach((q, i) => { q.pose('stand', time); q.arms.forEach((a, j) => { a.rotation.set(0, 0, (j ? 1 : -1) * (scared ? 2.6 + Math.sin(time * 18 + i) * 0.25 : 0.35)); }); q.group.rotation.z = -steer * 0.1; });
}

function toGarage() {
  for (const k in keys) keys[k] = false;
  Object.assign(car, { x: START.x, y: 0, z: START.z, h: START.h, speed: 0, vy: 0, air: false, pitch: 0, roll: 0, ...CALM });
  if (repair()) { sound.wrench(); sayHold = 0; say('Good as new!', 1.8); }   // the garage fixes everything
  mode = 'garage'; wasFast = false;
  traffic?.clearNear(START.x, START.z, 9);
  $('garage').hidden = false; $('win').hidden = true; $('hud').hidden = true; $('touch').hidden = true; arrow.visible = false;
  sound.engineSound(0, false); sound.loop('fire', 0);
}
const touchy = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const radio = () => sound.music(mode === 'drive' || mode === 'win' ? HOME ? 'drivehome' : LEARN ? 'learning' : 'driving' : null, { vol: 0.6 });      // the car radio
let loaded = false;
function drive() {
  if (mode !== 'garage') return;
  sound.startSound(); const early = !loaded; loaded = true;
  sound.useRecordings('driving', ...(HOME || LEARN ? ['home'] : [])).then(() => { if (early && HOME && trip.stop === 0 && mode === 'drive') talk(STOPS[0].say); });      // the first time, Mom waits for her recording
  if (won) {                      // a fresh set of stars for the next go
    won = false;
    world.stars.forEach((s) => { s.got = false; s.mesh.visible = true; });
  }
  mode = 'drive'; radio();
  camera.position.set(car.x, 6, car.z - 12);
  $('garage').hidden = true; $('hud').hidden = false; $('touch').hidden = !touchy;
  if (HOME) { startTrip(); return document.activeElement?.blur(); }
  if (LEARN) { startLesson(); return document.activeElement?.blur(); }
  showCount();
  say(touchy ? 'Find all the stars!' : 'Arrow keys to drive. Space to honk!', 3.5);
  document.activeElement?.blur();
}
function honk() {
  if (mode !== 'drive') return;
  sound.honk(CARS[picked].horn);
  if (cat && Math.hypot(car.x - cat.position.x, car.z - cat.position.z) < 25 && catY === 0) catV = 9;
}

// Drag to look around. Drive off and it swings back behind you.
const peek = { yaw: 0, up: 0, drag: null };
{
  const c = renderer.domElement; c.style.touchAction = 'none';
  c.addEventListener('pointerdown', (e) => { if (!peek.drag && mode === 'drive') { peek.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); } });
  c.addEventListener('pointermove', (e) => {
    const d = peek.drag; if (d?.id !== e.pointerId) return;
    peek.yaw = Math.max(-3, Math.min(3, peek.yaw - (e.clientX - d.x) * 0.006)); peek.up = Math.max(-3.5, Math.min(9, peek.up + (e.clientY - d.y) * 0.03));
    d.x = e.clientX; d.y = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, (e) => { if (peek.drag?.id === e.pointerId) peek.drag = null; });
}
// ---- controls ----
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'go', KeyW: 'go', ArrowDown: 'back', KeyS: 'back' };
addEventListener('keydown', (e) => {
  if (mode === 'garage' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    pick((picked + (e.code === 'ArrowRight' ? 1 : CARS.length - 1)) % CARS.length);
    return;
  }
  if (mode === 'garage' && e.code === 'Enter' && e.target.tagName !== 'BUTTON') { drive(); return; }
  if (mode !== 'drive') return;
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) honk(); }
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
for (const b of $('touch').children) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); b.classList.add('on');
    if (k === 'horn') honk(); else { keys[k] = true; b.setPointerCapture(e.pointerId); }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    b.addEventListener(ev, () => { b.classList.remove('on'); if (k !== 'horn') keys[k] = false; });
  }
}
addEventListener('contextmenu', (e) => e.preventDefault());
$('drive').onclick = drive;
$('swap').onclick = toGarage;
$('mute').onclick = (e) => { e.currentTarget.textContent = sound.toggleMute() ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); };
$('more').onclick = () => { $('win').hidden = true; $('touch').hidden = !touchy; mode = 'drive'; };

// ---- driving ----
function bump(nx, nz, depth) {
  car.x += nx * depth; car.z += nz * depth;
  const shove = car.kx * nx + car.kz * nz;
  if (shove < 0) { car.kx -= nx * shove * 1.4; car.kz -= nz * shove * 1.4; }
  const into = -(Math.sin(car.h) * nx + Math.cos(car.h) * nz) * Math.sign(car.speed);
  if (into > 0.2 && Math.abs(car.speed) > 3) {
    if (Math.abs(car.speed) > 7) {
      dents[picked].side(car, car.x - nx * 1.5, car.z - nz * 1.5, nx, nz, Math.abs(car.speed) * into);
      const broke = hurt(Math.abs(car.speed) * into);
      sound.boing(); shake = calm ? 0 : 0.35; car.kick = 0.25;
      if (!broke) say(['Boing!', 'Oops!', 'Bonk!'][Math.floor(Math.random() * 3)], 0.8);
    }
    if (Math.abs(car.speed) > 20) { bits.burst(car.x, car.y, car.z, Math.abs(car.speed) * into); sound.crash(Math.abs(car.speed) * into); }
    car.speed *= -0.45 * into;
  } else if (into > 0.2) car.speed = 0;
}

function knockCones(who, vx, vz) {
  for (const k of world.cones) {
    if (k.v || Math.hypot(who.x - k.x, who.z - k.z) > 1.9 || who.y > 1) continue;
    k.v = { x: vx * 0.9 + (Math.random() - 0.5) * 6, y: 4 + Math.hypot(vx, vz) * 0.35, z: vz * 0.9 + (Math.random() - 0.5) * 6, t: 0 };
    if (LEARN && who === car) bonkCone();
    if (!sound.clip('cone', { vol: 0.6, rate: 0.85 + Math.random() * 0.4 })) sound.pop();
  }
}

// ---- crashing ----
const farAway = (x, z) => Math.hypot(x - car.x, z - car.z);
const events = {
  crash(x, y, z, hit) {
    const far = farAway(x, z);
    if (far > 110) return;
    bits.burst(x, y, z, hit); bits.puff(x, y + 0.5, z, 5);
    sound.crash(hit, far);
  },
  poof(x, y, z) { bits.puff(x, y, z, 12); if (farAway(x, z) < 50) sound.pop(); },
  honk() { sound.beep(); },
};
// The player drives by speed and heading, so hand physics a plain body and take the result back.
const body = { x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, w: 0, m: 1 };
function fillBody() {
  Object.assign(body, { x: car.x, y: car.y, z: car.z, h: car.h, w: car.w, m: CARS[picked].mass,
    vx: Math.sin(car.h) * car.speed + car.kx, vz: Math.cos(car.h) * car.speed + car.kz });
  return body;
}
function playerHit(hit, other) {
  const along = body.vx * Math.sin(car.h) + body.vz * Math.cos(car.h);
  car.x = body.x; car.z = body.z; car.w = body.w;
  car.speed = along;
  car.kx = body.vx - Math.sin(car.h) * along; car.kz = body.vz - Math.cos(car.h) * along;
  if (hit < 4) return;
  events.crash((car.x + other.x) / 2, 0.6, (car.z + other.z) / 2, hit);
  dents[picked].side(car, contact.x, contact.z, contact.nx, contact.nz, hit);
  shake = calm ? 0 : Math.min(1.4, hit * 0.035); car.kick = 0.25;
  pile = pileFor > 0 ? pile + 1 : 1; pileFor = 2.5;
  const broke = hurt(hit);
  if (hit > 26 && !car.air) {       // a huge one: up in the air and all the way over
    car.air = true; car.vy = 9; car.flip = 0;
    car.flipV = ((Math.random() < 0.5 ? -1 : 1) * Math.PI * 2) / ((2 * car.vy) / GRAVITY);
  }
  if (!broke) say(pile > 2 ? `${pile} car pile-up!` : hit > 26 ? 'KABOOM!' : hit > 12 ? 'CRASH!' : 'Bonk!', 1.3);
}

function stepCar(dt) {
  const base = HOME ? { ...CARS[picked], top: 25, go: 15 } : LEARN ? { ...CARS[picked], top: 14 + lesson.lap * 4, go: 11 } : CARS[picked], fast = onHighway(car.x, car.z);
  const c = fast ? { ...base, top: base.top * FAST, go: base.go * 1.5 } : { ...base };
  if (fire) { c.top *= 0.6; c.go *= 0.6; }      // burning engines are weak
  if (fast && !wasFast) say('Highway! Go fast!', 1.6);
  wasFast = fast;
  const wasSpeed = car.speed;
  const wasGround = groundHeight(car.x, car.z);
  if (!car.air) {
    // With no drive shaft the engine can't turn the wheels. Brakes and steering still work.
    if (keys.go && !(snapped && car.speed >= 0)) car.speed += (car.speed < 0 ? 40 : c.go * (1 - Math.max(0, car.speed) / c.top)) * dt;
    if (keys.back && !(snapped && car.speed <= 0)) car.speed -= Math.min(snapped ? Math.abs(car.speed) : Infinity, (car.speed > 0 ? 40 : 12) * dt);
    if (!keys.go && !keys.back) car.speed *= Math.exp(-0.9 * dt);
    car.speed = Math.max(-9, car.speed);
  }
  const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  const grip = Math.min(1, Math.abs(car.speed) / 7) * (1 - 0.35 * Math.min(1, Math.abs(car.speed) / base.top)) * Math.min(1, 26 / (Math.abs(car.speed) || 1));
  if (!car.air) car.h += steer * c.turn * grip * Math.sign(car.speed) * dt;
  car.h += car.w * dt;
  car.x += (Math.sin(car.h) * car.speed + car.kx) * dt;
  car.z += (Math.cos(car.h) * car.speed + car.kz) * dt;
  if (!car.air) { const fade = Math.exp(-2.6 * dt); car.kx *= fade; car.kz *= fade; car.w *= Math.exp(-3.2 * dt); }
  car.flip += car.flipV * dt;

  // The tall side of a ramp is a wall unless you are already up there.
  const ground = groundHeight(car.x, car.z);
  if (ground - Math.max(car.y, wasGround) > 1) {
    const s = Math.sign(car.speed) || 1;
    bump(-Math.sin(car.h) * s, -Math.cos(car.h) * s, Math.abs(car.speed) * dt + 0.05);
  }
  const g2 = groundHeight(car.x, car.z);
  if (car.air) {
    car.vy -= GRAVITY * dt; car.y += car.vy * dt;
    if (car.y <= g2) {
      car.y = g2; car.air = false; car.flip = car.flipV = 0; car.kick = Math.min(0.4, -car.vy * 0.03);
      if (car.vy < -5) { sound.boing(); say('Nice jump!', 1); }
      car.vy = 0;
    }
  } else if (car.y - g2 > 0.5) {
    car.air = true; car.y += car.vy * dt;
  } else {
    car.vy = Math.min(9, (g2 - car.y) / dt); car.y = g2;
  }

  for (const b of world.boxes) {
    const px = THREE.MathUtils.clamp(car.x, b.x - b.hw, b.x + b.hw), pz = THREE.MathUtils.clamp(car.z, b.z - b.hd, b.z + b.hd);
    const dx = car.x - px, dz = car.z - pz, d = Math.hypot(dx, dz);
    if (d >= CAR_R) continue;
    if (d > 1e-4) bump(dx / d, dz / d, CAR_R - d);
    else {                         // middle of the car got inside: leave by the nearest wall
      const ex = b.hw - Math.abs(car.x - b.x), ez = b.hd - Math.abs(car.z - b.z);
      if (ex < ez) bump(Math.sign(car.x - b.x) || 1, 0, ex + CAR_R); else bump(0, Math.sign(car.z - b.z) || 1, ez + CAR_R);
    }
  }
  for (const t of world.circles) {
    const dx = car.x - t.x, dz = car.z - t.z, d = Math.hypot(dx, dz) || 1e-4;
    if (d < CAR_R + t.r) bump(dx / d, dz / d, CAR_R + t.r - d);
  }
  if (car.x > EDGE) bump(-1, 0, car.x - EDGE);
  if (car.x < -EDGE) bump(1, 0, -EDGE - car.x);
  if (car.z > EDGE) bump(0, -1, car.z - EDGE);
  if (car.z < -EDGE) bump(0, 1, -EDGE - car.z);

  knockCones(car, Math.sin(car.h) * car.speed + car.kx, Math.cos(car.h) * car.speed + car.kz);

  if (HOME) stepTrip(dt);
  if (LEARN) stepLesson(dt);
  if (mode !== 'drive') return;
  for (const s of world.stars) {
    if (s.got || Math.hypot(car.x - s.x, car.z - s.z) > 3 || Math.abs(car.y + 1.2 - s.y) > 2.6) continue;
    s.got = true; s.mesh.visible = false;
    const n = world.stars.filter((q) => q.got).length;
    sound.star(n); showCount();
    if (n === world.stars.length) win(); else say(`${world.stars.length - n} to go!`, 1.2);
  }

  const uphill = groundHeight(car.x + Math.sin(car.h), car.z + Math.cos(car.h)) - groundHeight(car.x - Math.sin(car.h), car.z - Math.cos(car.h));
  const tilt = car.air ? -car.vy * 0.03 : Math.abs(uphill) < 1 ? -Math.atan2(uphill, 2) : car.pitch;
  const squat = THREE.MathUtils.clamp((wasSpeed - car.speed) / dt * 0.003, -0.06, 0.06);
  car.pitch += (tilt + squat - car.pitch) * Math.min(1, dt * 9);
  car.roll += (steer * grip * 0.09 - car.roll) * Math.min(1, dt * 7);
}

function win() {
  won = true; mode = 'win'; car.speed = 0;
  life.finish(STAGE, CHAPTER);
  if (LEARN) {
    const s = Math.round(lesson.time), n = lesson.cones;
    document.querySelector('#license p').textContent = `3 laps in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. ${n ? `You bonked ${n} cone${n > 1 ? 's' : ''}!` : 'You did not touch ONE cone!'}`;
  }
  Object.assign(car, CALM, { y: groundHeight(car.x, car.z), vy: 0, air: false });
  for (const k in keys) keys[k] = false;
  const n = !HOME && life.after(STAGE, CHAPTER);
  if (n) { $('more').textContent = n.label; $('more').onclick = () => { location.href = n.href; }; }
  if (!sound.clip('trumpet', { vol: 0.5 })) sound.fanfare();
  sound.clip('cheer', { vol: 0.6, wait: 0.6 });
  $('say').style.opacity = 0; sayFor = 0;
  flakes.forEach((b) => { b.x = car.x + (Math.random() - 0.5) * 30; b.y = 6 + Math.random() * 18; b.z = car.z + (Math.random() - 0.5) * 30; });
  confetti.visible = true;
  $('win').hidden = false; $('touch').hidden = true;
}

// ---- every frame ----
const want = new THREE.Vector3(), o = new THREE.Object3D();
function update(dt) {
  time += dt;
  if (mode === 'drive') stepCar(dt);
  pileFor -= dt;
  if (traffic) {
    traffic.update(dt, mode === 'drive' || mode === 'win' ? fillBody() : null, playerHit);
    for (const c of traffic.cars) if (c.loose) knockCones(c, c.vx, c.vz);
  }
  bits.update(dt);
  car.kick *= Math.exp(-8 * dt);
  const rig = rigs[picked];
  if (rig) {
    rig.position.set(car.x, car.y, car.z);
    rig.rotation.set(car.pitch, car.h, car.roll + car.flip, 'YXZ');
    if (car.flip) {                 // roll round the middle of the car, not the wheels
      const up = 0.9 * (1 - Math.cos(car.flip)), side = 0.9 * Math.sin(car.flip);
      rig.position.x += Math.cos(car.h) * side; rig.position.z -= Math.sin(car.h) * side; rig.position.y += up;
    }
    const idle = mode === 'drive' ? Math.sin(time * 38) * 0.006 : 0;   // engine wobble
    rig.scale.set(1 + car.kick * 0.4, 1 - car.kick + idle, 1 + car.kick * 0.4);
  }
  // A snapped shaft lets the engine rev like crazy while the car goes nowhere.
  sound.engineSound(snapped && (keys.go || keys.back) ? 34 : car.speed, mode === 'drive');
  hurtWait -= dt; skid -= dt;
  if (keys.back && car.speed > 15 && !car.air && skid <= 0 && mode === 'drive') { skid = 1.8; sound.screech(); }
  sound.loop('fire', fire && mode === 'drive' ? 0.4 : 0);
  if (fire && rig) {
    for (fireTick += dt; fireTick > 0.022; fireTick -= 0.022) {
      const p = rig.localToWorld(new THREE.Vector3(0, 1.25, 1.35));
      bits.fire(p.x, p.y, p.z);
      if (Math.random() < 0.12) sound.crackle();
    }
  }
  if (shaftV) {
    const p = shaft.position;
    shaftV.y -= GRAVITY * dt; p.x += shaftV.x * dt; p.y += shaftV.y * dt; p.z += shaftV.z * dt; shaft.rotation.y += shaftV.x * dt;
    if (p.y < 0.2) { p.y = 0.2; shaftV.y *= -0.4; shaftV.x *= 0.6; shaftV.z *= 0.6; if (Math.abs(shaftV.y) < 0.6) shaftV = null; }
  }

  for (const s of world.stars) { s.mesh.rotation.y = time * 2; s.mesh.position.y = s.y + Math.sin(time * 3 + s.x) * 0.2; }
  for (const k of world.cones) {
    if (!k.v) continue;
    const p = k.mesh.position;
    k.v.t += dt; k.v.y -= GRAVITY * dt;
    p.x += k.v.x * dt; p.y += k.v.y * dt; p.z += k.v.z * dt;
    k.mesh.rotation.x += dt * 9; k.mesh.rotation.z += dt * 6;
    if (p.y < 0.5) { p.y = 0.5; k.v.y *= -0.45; k.v.x *= 0.6; k.v.z *= 0.6; }
    if (k.v.t > 6) { k.v = null; p.set(k.x, 0.65, k.z); k.mesh.rotation.set(0, 0, 0); }
  }
  if (cat) {
    catY += catV * dt; catV -= GRAVITY * dt;
    if (catY <= 0) { catY = 0; catV = 0; }
    cat.position.y = catY;
  }
  if (confetti.visible) {
    flakes.forEach((b, i) => {
      b.y -= b.s * dt; if (b.y < 0) b.y += 22;
      o.position.set(b.x + Math.sin(time * 2 + b.r) * 0.6, b.y, b.z); o.rotation.set(time * b.s, b.r, time); o.updateMatrix();
      confetti.setMatrixAt(i, o.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
    if (mode !== 'win') confetti.visible = false;
  }

  if (riders.length) moveFamily();
  const next = HOME ? STOPS[trip.stop] : LEARN ? gateAt(lesson.gate) : world.stars.filter((s) => !s.got).sort((a, b) => Math.hypot(a.x - car.x, a.z - car.z) - Math.hypot(b.x - car.x, b.z - car.z))[0];
  arrow.visible = mode === 'drive' && !!next;
  if (HOME) { beacon.visible = mode === 'drive' && !!next; if (beacon.visible) { beacon.position.set(next.x, 0, next.z); beacon.children[1].scale.setScalar(1 + Math.sin(time * 4) * 0.05); } }
  if (arrow.visible) { arrow.position.set(car.x, car.y + (HOME ? 5 : 4.3) + Math.sin(time * 4) * 0.15, car.z); arrow.lookAt(next.x, arrow.position.y, next.z); }

  if (mode === 'drive' || mode === 'win') {
    const back = 9.5 + Math.abs(car.speed) * 0.08;
    if (!peek.drag && Math.abs(car.speed) > 3) { peek.yaw *= Math.exp(-2 * dt); peek.up *= Math.exp(-2 * dt); }
    const way = car.h + peek.yaw;
    want.set(car.x - Math.sin(way) * back, car.y + 5 + peek.up, car.z - Math.cos(way) * back);
    camera.position.lerp(want, 1 - Math.exp(-(5 + Math.abs(car.speed) * 0.12) * dt));
    shake *= Math.exp(-5 * dt);
    const wide = calm ? 60 : 60 + 16 * Math.min(1, Math.max(0, Math.abs(car.speed) - 18) / 24);
    if (Math.abs(wide - camera.fov) > 0.05) { camera.fov += (wide - camera.fov) * Math.min(1, 4 * dt); camera.updateProjectionMatrix(); }
    camera.lookAt(car.x + Math.sin(way) * 4, car.y + 1.6 + (Math.random() - 0.5) * shake, car.z + Math.cos(way) * 4);
  } else {
    const a = calm ? 0.7 : time * 0.35, far = camera.aspect < 1 ? 12 : 8;
    camera.position.set(car.x + Math.sin(a) * far, 3.2, car.z + Math.cos(a) * far);
    camera.lookAt(car.x, 1.1, car.z);
  }
  light.follow(car.x, 0, car.z, time);
  if (sayFor > 0 && (sayFor -= dt) <= 0) $('say').style.opacity = 0;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  while (dt > 0) { update(Math.min(dt, 1 / 60)); dt -= 1 / 60; }   // small steps, so a slow frame can't drive through a wall
  radio();
  renderer.render(scene, camera);
});

rigs = await Promise.all(CARS.map((c) => model(c.id, c.size, Math.PI / 2)));
rigs.forEach((r) => scene.add(r));
dents = rigs.map(makeDents);
CARS.forEach((c, i) => {
  const b = document.createElement('button');
  b.textContent = c.name; b.onclick = () => pick(i);
  $('pick').append(b);
});
const extras = LEARN ? [] : await Promise.all(CARS.map((c) => model(`traffic/${c.id}`, c.size, Math.PI / 2)));
if (!LEARN) traffic = makeTraffic(scene, extras.map((rig, i) => ({ rig, mass: CARS[i].mass })), world, events);
pick(HOME ? 2 : 0);
if (HOME) {
  seatFamily(rigs[2]);
  world.stars.forEach((s) => { s.got = true; s.mesh.visible = false; });
  document.title = 'Sim Life: Drive home'; document.querySelector('#garage h1').textContent = 'Drive Home';
  $('pick').hidden = $('swap').hidden = true; $('drive').textContent = 'Goo goo go!';
  document.querySelector('#license h2').textContent = 'Home sweet home!'; document.querySelector('#license p').textContent = 'Everybody made it. Mom and Dad need a nap. You need a snack.';
  $('more').textContent = 'Solid foods!'; $('more').onclick = () => { location.href = 'hospital.html?go=5'; };
}
if (LEARN) {
  document.title = 'Sim Life: Learning to drive'; document.querySelector('#garage h1').textContent = 'Learning to Drive';
  document.querySelector('#license h2').textContent = 'You can drive!';
  $('more').textContent = 'Get your license!'; $('more').onclick = () => { location.href = 'driving.html'; };
}
toGarage();
$('status').textContent = HOME ? "You're in the driver's seat. I guess you're driving!" : LEARN ? 'Three laps round the orange cones. Pick your ride' : 'Pick your ride';
$('choose').hidden = false;

// Mr. Whiskers waits in the park. Honk near him and he jumps.
model('mr-whiskers', 1.3, 0).then((m) => {
  const [x, z] = LEARN ? [-13, 13] : [44, 44];
  cat = m; cat.position.set(x, 0, z); cat.rotation.y = -Math.PI * 0.75;
  scene.add(cat);
  world.circles.push({ x, z, r: 0.9 });
});

// For testing from the console.
sessionStorage.removeItem('simLifeTries');
window.simLife = { lesson, gateAt, trip, STOPS, scare, hurt, breakDown, get state() { return { wear, fire, snapped }; }, renderer, camera, dents, rigs, traffic, onHighway, car, keys, world, update, render: () => renderer.render(scene, camera), get mode() { return mode; } };
