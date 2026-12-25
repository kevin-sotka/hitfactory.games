// Two kinds of sound: ones made live with Web Audio, and recordings in assets/sounds (see useRecordings).
// Every recording has a live-made stand-in, so a missing file is never a problem.
let ctx, out, engine, engineGain;
let muted = false;

export function startSound() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ctx.destination);
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 45;
  engine.connect(low).connect(engineGain).connect(out);
  engine.start();
}
export function toggleMute() {
  muted = !muted;
  if (out) out.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function engineSound(speed, on) {
  if (!ctx) return;
  if (loop('engine', on ? 0.16 + Math.min(0.2, Math.abs(speed) * 0.006) : 0, 0.65 + Math.abs(speed) * 0.024)) on = false;      // the recording takes over
  engine.frequency.setTargetAtTime(45 + Math.abs(speed) * 4, ctx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(on ? 0.12 : 0, ctx.currentTime, 0.1);
}
function tone(type, from, to, dur, vol = 0.3, wait = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + wait, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t); osc.stop(t + dur);
}
export const honk = (pitch) => { if (clip('horn', { vol: 0.6, rate: pitch / 290 })) return; tone('square', pitch, pitch, 0.35, 0.14); tone('square', pitch * 1.26, pitch * 1.26, 0.35, 0.14); };
export const ding = (i) => { const f = 520 * 2 ** (i / 12); tone('sine', f, f, 0.25); tone('sine', f * 1.5, f * 1.5, 0.4, 0.3, 0.09); };
export const boing = () => clip('boing', { vol: 0.45, rate: 0.9 + Math.random() * 0.25 }) || tone('sine', 130, 420, 0.28, 0.4);
export const pop = () => { if (clip('pop')) return; tone('triangle', 600, 160, 0.14, 0.35); };
export const fanfare = () => [0, 4, 7, 12, 7, 12].forEach((s, i) => { const f = 440 * 2 ** (s / 12); tone('triangle', f, f, 0.35, 0.35, i * 0.14); });
export const star = (i) => { clip('star', { vol: 0.5 }); ding(i); };
export const screech = () => clip('screech', { vol: 0.35, solo: true });
export const wrench = () => clip('wrench', { vol: 0.5 });
let hiss;
export function crash(hit, far = 0) {
  const vol = Math.min(0.7, hit * 0.025) / (1 + far * 0.06);
  if (!ctx || vol < 0.02) return;
  if (clip(hit > 14 ? 'bigcrash' : 'bonk', { vol: Math.min(0.9, vol * 1.5), rate: 0.85 + Math.random() * 0.3 })) return;
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = hiss; src.playbackRate.value = 0.7 + Math.random() * 0.5;
  f.type = 'lowpass'; f.frequency.value = 900 + hit * 90; g.gain.value = vol;
  src.connect(f).connect(g).connect(out); src.start();
  tone('sine', 120, 38, 0.3, vol);
}
export const beep = () => { if (clip('horn', { vol: 0.16, rate: 0.85 + Math.random() * 0.5 })) return; tone('square', 300, 300, 0.12, 0.07); tone('square', 300, 300, 0.25, 0.07, 0.18); };
export const clank = () => clip('shaft') || [0, 0.13, 0.3, 0.42].forEach((w, i) => { tone('square', 900 - i * 150, 260, 0.09, 0.14, w); tone('triangle', 1700 - i * 200, 700, 0.16, 0.16, w); });
export const crackle = () => loops.has('fire') || tone('sawtooth', 90 + Math.random() * 500, 50, 0.05, 0.08);
// ---- school ----
export const schoolBell = () => { if (clip('bell', { vol: 0.55 })) return; for (let i = 0; i < 14; i++) tone('triangle', i % 2 ? 1900 : 2350, i % 2 ? 1880 : 2330, 0.09, 0.2, i * 0.055); };
export const jump = () => clip('hop', { vol: 0.3, rate: 0.9 + Math.random() * 0.25 }) || tone('sine', 260, 520, 0.13, 0.12);
export const step = () => clip('step', { vol: 0.35, rate: 0.85 + Math.random() * 0.3 });
export const right = (i) => { if (!clip('right', { vol: 0.5, rate: 1 + (i % 6) * 0.05 })) ding(i + 2); };
export const buzz = () => clip('wrong', { vol: 0.5 }) || tone('sawtooth', 150, 90, 0.45, 0.3);
export const oof = () => { if (clip('oof', { vol: 0.7 })) return; tone('sine', 300, 90, 0.35, 0.45); tone('triangle', 180, 60, 0.3, 0.3, 0.05); };
export const splat = () => { if (clip('splat', { vol: 0.6 })) return; tone('sine', 500, 80, 0.12, 0.35); tone('triangle', 240, 60, 0.18, 0.3, 0.04); };
export const note = (i) => { if (clip('piano', { vol: 0.8, rate: 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i % 10] / 12) })) return; const f = 262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i % 10] / 12); tone('triangle', f, f, 0.6, 0.4); };
export function speak(text) {
  if (muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9; u.lang = 'en-US';
  speechSynthesis.speak(u);
  if (ctx) hush = ctx.currentTime + 2.5;      // the music makes room
}
// ---- hospital ----
export const heart = () => { tone('sine', 78, 46, 0.16, 0.6); tone('sine', 66, 40, 0.2, 0.5, 0.2); };
export const thump = () => { tone('sine', 78, 46, 0.16, 0.22); tone('sine', 66, 40, 0.2, 0.18, 0.22); };
export const chime = () => { if (clip('chime', { vol: 0.7 })) return; [0, 7, 12, 16].forEach((s, i) => { const f = 392 * 2 ** (s / 12); tone('sine', f, f, 0.5, 0.22, i * 0.09); }); };
export const squeak = () => { if (clip('squeak')) return; tone('square', 900, 1700, 0.09, 0.14); tone('square', 1500, 800, 0.12, 0.12, 0.1); };
export const gasp = () => tone('sawtooth', 380, 900, 0.18, 0.12);
export const slurp = () => { if (clip('slurp', { vol: 0.5, rate: 0.9 + Math.random() * 0.25 })) return; tone('triangle', 240 + Math.random() * 80, 420, 0.1, 0.16); };
export const click = () => { if (clip('click')) return; tone('square', 1500, 600, 0.04, 0.25); tone('square', 700, 300, 0.05, 0.25, 0.07); };
export const squish = (vol = 0.5) => { if (clip('squish', { vol, rate: 0.85 + Math.random() * 0.35 })) return; tone('sine', 240, 90, 0.1, vol * 0.6); };
export const squelch = (vol = 1) => { if (clip('squelch', { vol, rate: 0.8 + Math.random() * 0.3 })) return; tone('sine', 160, 60, 0.3, vol * 0.4); };
export const sadHorn = () => clip('wah', { vol: 0.6, rate: 1.1, wait: 0.25, solo: true });      // only ever for an oof
export const babble = () => clip(Math.random() < 0.5 ? 'goo' : 'gah', { vol: 0.6 });
export const pushNow = () => { if (!clip('doctor', { take: 1, muffled: true, vol: 1.5 })) crash(14); };
export const pat = () => clip('step', { vol: 0.8, rate: 0.7 }) || tone('sine', 190, 90, 0.1, 0.5);
export const burp = (big = 1) => { if (clip('burp', { rate: [1.5, 1.15, 0.85][big - 1] ?? 1, vol: 0.6 + big * 0.13 })) return; for (let i = 0; i < 9 * big; i++) tone('sawtooth', 120 - i * 3 + Math.random() * 40, 60, 0.1, 0.34, i * 0.065); };
export const cry = () => { if (clip('cry', { vol: 0.6 })) return; [0, 0.42, 0.84].forEach((w) => { tone('sawtooth', 520, 760, 0.16, 0.12, w); tone('sawtooth', 760, 430, 0.24, 0.12, w + 0.15); }); };
export const giggle = () => { if (clip('giggle', { vol: 0.6 })) return; [0, 0.12, 0.24, 0.36].forEach((w, i) => tone('triangle', 620 + (i % 2) * 160, 900, 0.09, 0.25, w)); };
export const munch = () => { if (clip('munch', { rate: 1.3 })) return; tone('triangle', 200, 120, 0.07, 0.3); tone('triangle', 220, 110, 0.07, 0.3, 0.12); };
export const spit = () => { if (clip('spit')) return; tone('sawtooth', 700, 120, 0.16, 0.25); tone('triangle', 300, 60, 0.12, 0.3, 0.05); };
// ---- jobs ----
export const junior = (take, wait = 0) => voice('junior', take, 0.9, wait);
export const clunk = (k = 10) => { tone('sine', 130, 42, 0.22, 0.035 * k); tone('triangle', 300, 70, 0.1, 0.02 * k); };
// ---- recordings (ElevenLabs sounds, and a song by The Deluxxe) ----
const TAKES = { squish: 2, squelch: 1, chime: 2, trumpet: 2, goo: 3, gah: 3, giggle: 2, cry: 2, uhoh: 2, wah: 2, pop: 2, cheer: 2, burp: 2, squeak: 1, slurp: 2, spit: 2, munch: 1, click: 1, splat: 2, doctor: 5, dad: 4 };
Object.assign(TAKES, { bell: 2, step: 2, hop: 2, wrong: 1, right: 1, oof: 2, boing: 2, kids: 2, bus: 2, piano: 1, teacher: 3, principal: 3,
  bigcrash: 3, bonk: 1, screech: 2, horn: 1, shaft: 1, cone: 1, wrench: 1, star: 1, mom: 8, papa: 7, engine: 1, fire: 1, playground: 1, canteen: 1, junior: 5 });
// Each stage only loads what it plays.
const PACKS = {
  hospital: 'squish squelch chime trumpet goo gah giggle cry uhoh wah pop cheer burp squeak slurp spit munch click splat doctor dad hop step boing wrong right',
  school: 'bell step hop wrong right oof wah boing kids trumpet bus piano splat pop teacher principal horn playground canteen',
  driving: 'bigcrash bonk screech horn shaft cone wrench star boing pop trumpet cheer engine fire',
  job: 'step hop wrong right oof wah boing trumpet cheer chime splat pop click wrench cone horn fire engine goo gah junior',
  home: 'mom papa goo gah giggle cry',
};
const SECS = { engine: 3, fire: 4, playground: 8, canteen: 8 };      // the ones that go round and round, and how long one lap is
const clips = new Map(), lastTake = {}, playing = {}, loops = new Map();
let room, asked = false;
export const heard = {};        // how many times each recording has played, for testing
export async function useRecordings(...packs) {
  if (!ctx || asked) return;
  asked = true;
  room = ctx.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 500; room.Q.value = 0.4; room.connect(out);     // the wall between you and the hospital room
  const names = [...new Set(packs.flatMap((k) => PACKS[k].split(' ')))];
  await Promise.all(names.map((k) => [k, TAKES[k]]).flatMap(([name, n]) => Array.from({ length: n }, async (_, i) => {
    try {
      const r = await fetch(`assets/sounds/${name}${i + 1}.mp3`); if (!r.ok) return;
      clips.set(name + (i + 1), await ctx.decodeAudioData(await r.arrayBuffer()));
    } catch { /* the live-made sound plays instead */ }
  })));
}
// A sound that keeps going. Call it every frame with how loud and how fast. Returns false if it isn't ready.
export function loop(name, vol, rate = 1) {
  let l = loops.get(name);
  if (!l) {
    const buffer = clips.get(name + 1); if (!buffer) return false;
    if (vol <= 0) return true;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffer; src.loop = true; src.loopStart = 0.15; src.loopEnd = 0.15 + SECS[name]; g.gain.value = 0;
    src.connect(g).connect(out); src.start(); loops.set(name, l = { src, g });
  }
  l.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.12); l.src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.08);
  return true;
}
// Somebody says something, and the music makes room.
export function voice(who, take, vol = 0.9, wait = 0) {
  const secs = clip(who, { take, vol, wait, solo: true });
  if (secs) hush = Math.max(hush, ctx.currentTime + wait + secs + 0.2);
  return secs;
}
// Plays a recording. Returns how long it lasts, or 0 if it isn't ready.
// take: which one (or any), muffled: heard through the wall, solo: cuts off the last one still playing
export function clip(name, { vol = 0.8, rate = 1, take, muffled = false, wait = 0, solo = false } = {}) {
  if (!ctx) return 0;
  let n = take;
  if (!TAKES[name]) return 0;
  if (!n) { const all = TAKES[name]; n = 1 + Math.floor(Math.random() * all); if (n === lastTake[name] && all > 1) n = n % all + 1; lastTake[name] = n; }
  const buffer = clips.get(name + n); if (!buffer) return 0;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buffer; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g).connect(muffled ? room : out); src.start(ctx.currentTime + wait);
  if (solo) { playing[name]?.stop(); playing[name] = src; src.onended = () => { if (playing[name] === src) playing[name] = null; }; }
  heard[name] = (heard[name] ?? 0) + 1;
  return buffer.duration / rate;
}

// ---- music: a song by The Deluxxe for every level, in assets/music ----
// Two players: the song, and (if it has one) its elevator mix, kept in step so one can melt into the other.
// Without its own mix, a song goes through a live-made ceiling speaker instead.
let deck, elevator, deckGain, elevatorGain, wall, dry, ceiling, hush = 0, wasLift = false;
export const nowPlaying = { song: null, lift: false };        // for testing
function makePlayers() {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = 0.5; n.connect(to); return n; };
  dry = gain(1, out); ceiling = gain(0, out);
  const echo = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 5); }
  echo.buffer = ir; echo.connect(gain(0.5, ceiling));
  const speaker = filter('lowpass', 2600, ceiling), thin = filter('highpass', 330, speaker), wobble = ctx.createOscillator(), depth = ctx.createGain();
  speaker.connect(echo); wobble.frequency.value = 5.2; depth.gain.value = 0.12; const trem = gain(0.9, thin); wobble.connect(depth).connect(trem.gain); wobble.start();
  wall = filter('lowpass', 18000, dry); wall.connect(trem);
  const player = () => { const a = new Audio(); a.loop = true; a.preload = 'auto'; return a; };
  deck = player(); elevator = player();
  deckGain = gain(0, wall); elevatorGain = gain(0, out);
  ctx.createMediaElementSource(deck).connect(deckGain); ctx.createMediaElementSource(elevator).connect(elevatorGain);
}
const start = (a) => { if (a.paused && !a.asking) { a.asking = true; a.play().catch(() => {}).finally(() => { a.asking = false; }); } };
// Call it every frame with what should be playing. name: a file in assets/music, or null for quiet.
// lift: we're in a cafeteria. mix: this song has its own elevator mix. behind: 0 to 1, how close the wall is to open (undefined: no wall)
export function music(name, { vol = 0.3, lift = false, mix = false, behind } = {}) {
  if (!ctx) return;
  if (!deck) { if (!name) return; makePlayers(); }
  const now = ctx.currentTime;
  if (name !== nowPlaying.song) {
    nowPlaying.song = name; wasLift = false; deckGain.gain.cancelScheduledValues(now); deckGain.gain.value = elevatorGain.gain.value = 0;
    deck.pause(); elevator.pause();
    if (name) { deck.src = `assets/music/${name}.mp3`; if (mix) elevator.src = `assets/music/${name}-elevator.mp3`; }
  }
  if (!name) return;
  start(deck); if (mix) start(elevator);
  if (lift !== wasLift) {
    wasLift = lift;
    if (mix && Math.abs(elevator.currentTime - deck.currentTime) > 0.08) elevator.currentTime = deck.currentTime;
    if (lift) { tone('sine', 1319, 1319, 0.7, 0.16); tone('sine', 1047, 1047, 1, 0.16, 0.35); }      // bing bong
  }
  nowPlaying.lift = lift;
  if (now < hush) vol *= 0.3;                      // quieter while someone is talking
  const own = lift && mix, live = lift && !mix;
  deckGain.gain.setTargetAtTime(own ? 0 : vol, now, 0.3); elevatorGain.gain.setTargetAtTime(own ? vol : 0, now, 0.3);
  dry.gain.setTargetAtTime(live ? 0 : 1, now, 0.3); ceiling.gain.setTargetAtTime(live ? 2.8 : 0, now, 0.3);
  wall.frequency.setTargetAtTime(behind === undefined ? 18000 : 380 * 4.2 ** behind, now, 0.25);
}
// How clear the voices in the hospital room are, from 0 deep inside to 1 almost out.
export function near(k) { room?.frequency.setTargetAtTime(380 * 4.2 ** k, ctx.currentTime, 0.25); }
document.addEventListener('visibilitychange', () => {      // no music from a hidden tab or a locked phone
  if (!ctx) return;
  if (document.hidden) { deck?.pause(); elevator?.pause(); ctx.suspend(); } else ctx.resume();
});
