// All sounds are made live with Web Audio. Nothing to download.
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
export const pop = () => tone('triangle', 600, 160, 0.14, 0.35);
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
export const splat = () => { tone('sine', 500, 80, 0.12, 0.35); tone('triangle', 240, 60, 0.18, 0.3, 0.04); };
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
export const chime = () => [0, 7, 12, 16].forEach((s, i) => { const f = 392 * 2 ** (s / 12); tone('sine', f, f, 0.5, 0.22, i * 0.09); });
export const squeak = () => { tone('square', 900, 1700, 0.09, 0.14); tone('square', 1500, 800, 0.12, 0.12, 0.1); };
export const gasp = () => tone('sawtooth', 380, 900, 0.18, 0.12);
export const slurp = () => tone('triangle', 240 + Math.random() * 80, 420, 0.1, 0.16);
export const click = () => { tone('square', 1500, 600, 0.04, 0.25); tone('square', 700, 300, 0.05, 0.25, 0.07); };
export const pat = () => tone('sine', 190, 90, 0.1, 0.5);
export const burp = (big = 1) => { for (let i = 0; i < 9 * big; i++) tone('sawtooth', 120 - i * 3 + Math.random() * 40, 60, 0.1, 0.34, i * 0.065); };
export const cry = () => [0, 0.42, 0.84].forEach((w) => { tone('sawtooth', 520, 760, 0.16, 0.12, w); tone('sawtooth', 760, 430, 0.24, 0.12, w + 0.15); });
export const giggle = () => [0, 0.12, 0.24, 0.36].forEach((w, i) => tone('triangle', 620 + (i % 2) * 160, 900, 0.09, 0.25, w));
export const munch = () => { tone('triangle', 200, 120, 0.07, 0.3); tone('triangle', 220, 110, 0.07, 0.3, 0.12); };
export const spit = () => { tone('sawtooth', 700, 120, 0.16, 0.25); tone('triangle', 300, 60, 0.12, 0.3, 0.05); };
