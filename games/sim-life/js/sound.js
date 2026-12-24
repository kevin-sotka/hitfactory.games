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
export const honk = (pitch) => { tone('square', pitch, pitch, 0.35, 0.14); tone('square', pitch * 1.26, pitch * 1.26, 0.35, 0.14); };
export const ding = (i) => { const f = 520 * 2 ** (i / 12); tone('sine', f, f, 0.25); tone('sine', f * 1.5, f * 1.5, 0.4, 0.3, 0.09); };
export const boing = () => tone('sine', 130, 420, 0.28, 0.4);
export const pop = () => { if (clip('pop')) return; tone('triangle', 600, 160, 0.14, 0.35); };
export const fanfare = () => [0, 4, 7, 12, 7, 12].forEach((s, i) => { const f = 440 * 2 ** (s / 12); tone('triangle', f, f, 0.35, 0.35, i * 0.14); });
let hiss;
export function crash(hit, far = 0) {
  const vol = Math.min(0.7, hit * 0.025) / (1 + far * 0.06);
  if (!ctx || vol < 0.02) return;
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
export const beep = () => { tone('square', 300, 300, 0.12, 0.07); tone('square', 300, 300, 0.25, 0.07, 0.18); };
export const clank = () => [0, 0.13, 0.3, 0.42].forEach((w, i) => { tone('square', 900 - i * 150, 260, 0.09, 0.14, w); tone('triangle', 1700 - i * 200, 700, 0.16, 0.16, w); });
export const crackle = () => tone('sawtooth', 90 + Math.random() * 500, 50, 0.05, 0.08);
// ---- school ----
export const schoolBell = () => { for (let i = 0; i < 14; i++) tone('triangle', i % 2 ? 1900 : 2350, i % 2 ? 1880 : 2330, 0.09, 0.2, i * 0.055); };
export const jump = () => tone('sine', 260, 520, 0.13, 0.12);
export const buzz = () => tone('sawtooth', 150, 90, 0.45, 0.3);
export const oof = () => { tone('sine', 300, 90, 0.35, 0.45); tone('triangle', 180, 60, 0.3, 0.3, 0.05); };
export const splat = () => { if (clip('splat', { vol: 0.6 })) return; tone('sine', 500, 80, 0.12, 0.35); tone('triangle', 240, 60, 0.18, 0.3, 0.04); };
export const note = (i) => { const f = 262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i % 10] / 12); tone('triangle', f, f, 0.6, 0.4); };
export function speak(text) {
  if (muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9; u.lang = 'en-US';
  speechSynthesis.speak(u);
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
export const pat = () => tone('sine', 190, 90, 0.1, 0.5);
export const burp = (big = 1) => { if (clip('burp', { rate: [1.5, 1.15, 0.85][big - 1] ?? 1, vol: 0.6 + big * 0.13 })) return; for (let i = 0; i < 9 * big; i++) tone('sawtooth', 120 - i * 3 + Math.random() * 40, 60, 0.1, 0.34, i * 0.065); };
export const cry = () => { if (clip('cry', { vol: 0.6 })) return; [0, 0.42, 0.84].forEach((w) => { tone('sawtooth', 520, 760, 0.16, 0.12, w); tone('sawtooth', 760, 430, 0.24, 0.12, w + 0.15); }); };
export const giggle = () => { if (clip('giggle', { vol: 0.6 })) return; [0, 0.12, 0.24, 0.36].forEach((w, i) => tone('triangle', 620 + (i % 2) * 160, 900, 0.09, 0.25, w)); };
export const munch = () => { if (clip('munch', { rate: 1.3 })) return; tone('triangle', 200, 120, 0.07, 0.3); tone('triangle', 220, 110, 0.07, 0.3, 0.12); };
export const spit = () => { if (clip('spit')) return; tone('sawtooth', 700, 120, 0.16, 0.25); tone('triangle', 300, 60, 0.12, 0.3, 0.05); };
// ---- recordings (ElevenLabs sounds, and a song by The Deluxxe) ----
const TAKES = { squish: 2, squelch: 1, chime: 2, trumpet: 2, goo: 3, gah: 3, giggle: 2, cry: 2, uhoh: 2, wah: 2, pop: 2, cheer: 2, burp: 2, squeak: 1, slurp: 2, spit: 2, munch: 1, click: 1, splat: 2, doctor: 5, dad: 4 };
const clips = new Map(), lastTake = {}, playing = {};
let room, song, songGain, asked = false;
export const heard = {};        // how many times each recording has played, for testing
export async function useRecordings() {
  if (!ctx || asked) return;
  asked = true;
  room = ctx.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 500; room.Q.value = 0.4; room.connect(out);     // the wall between you and the hospital room
  song = new Audio('assets/sounds/song.mp3'); song.loop = true; song.preload = 'auto';
  songGain = ctx.createGain(); songGain.gain.value = 0; ctx.createMediaElementSource(song).connect(songGain).connect(room);
  await Promise.all(Object.entries(TAKES).flatMap(([name, n]) => Array.from({ length: n }, async (_, i) => {
    try {
      const r = await fetch(`assets/sounds/${name}${i + 1}.mp3`); if (!r.ok) return;
      clips.set(name + (i + 1), await ctx.decodeAudioData(await r.arrayBuffer()));
    } catch { /* the live-made sound plays instead */ }
  })));
}
// Plays a recording. Returns how long it lasts, or 0 if it isn't ready.
// take: which one (or any), muffled: heard through the wall, solo: cuts off the last one still playing
export function clip(name, { vol = 0.8, rate = 1, take, muffled = false, wait = 0, solo = false } = {}) {
  if (!ctx) return 0;
  let n = take;
  if (!n) { const all = TAKES[name]; n = 1 + Math.floor(Math.random() * all); if (n === lastTake[name] && all > 1) n = n % all + 1; lastTake[name] = n; }
  const buffer = clips.get(name + n); if (!buffer) return 0;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buffer; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g).connect(muffled ? room : out); src.start(ctx.currentTime + wait);
  if (solo) { playing[name]?.stop(); playing[name] = src; src.onended = () => { if (playing[name] === src) playing[name] = null; }; }
  heard[name] = (heard[name] ?? 0) + 1;
  return buffer.duration / rate;
}
// The hospital room outside. near: 0 deep inside, 1 almost out, 2 out in the open.
export function outside(on, near = 0) {
  if (!song) return;
  room.frequency.setTargetAtTime(near > 1 ? 16000 : 380 * 4.2 ** near, ctx.currentTime, 0.25);
  songGain.gain.setTargetAtTime(!on ? 0 : near > 1 ? 0.32 : 0.55, ctx.currentTime, on ? 0.6 : 0.2);
  if (on && song.paused && !outside.trying) { outside.trying = true; song.play().catch(() => {}).finally(() => { outside.trying = false; }); }
  if (!on && !song.paused) { song.pause(); song.currentTime = 0; }
}
