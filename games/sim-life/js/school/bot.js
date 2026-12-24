// A robot that plays the course by following L.route, to prove every grade can be finished.
// In the console: (await import('./js/school/bot.js')).play(simLife.school, 1)
export function makeBot(L, p, from = 0) {
  let i = from, started = false, last = null;
  const support = (x, z) => L.solids.some((s) => s.on && !s.bounce && Math.abs(x - s.x) < s.w / 2 + 0.1 && Math.abs(z - s.z) < s.d / 2 + 0.1 && s.y > p.y - 0.6 && s.y < p.y + 0.5);
  const wall = (x, z) => L.solids.some((s) => s.on && Math.abs(x - s.x) < s.w / 2 + 0.28 && Math.abs(z - s.z) < s.d / 2 + 0.28 && s.y > p.y + 0.46 && s.y - s.h < p.y + 1.4);
  return {
    get at() { return i; },
    think() {
      const none = { x: 0, z: 0, jump: false }, w = L.route[i];
      if (!w) return none;
      if (w.hold?.()) return none;
      if (w.ride) { if (w.ride()) { last = w; i++; return none; } return { ...none, jump: p.grounded && w.jumpIf(p), x: (w.p.x - p.x) * 0.5, z: p.grounded ? Math.max(-1, Math.min(1, (w.p.z - p.z) * 0.3)) : 0 }; }
      const tx = w.p ? w.p.x : w.x, tz = w.p ? w.p.z : w.z;
      if (!started && w.when && !w.when()) {
        if (!last) return none;
        const lx = last.p ? last.p.x : last.x, lz = last.p ? last.p.z : last.z;
        return { ...none, x: Math.max(-1, Math.min(1, (lx - p.x) * 1.5)), z: Math.max(-1, Math.min(1, (lz - p.z) * 1.5)) };
      }
      started = true;
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      const on = w.p ? p.stand === w.p && d < Math.max(0.5, Math.min(w.p.d, w.p.w) * 0.35) || (w.p.bounce && p.vy > 10 && Math.abs(dz) < 2) : p.grounded && d < 0.5;
      if (on) { last = w; i++; started = false; return none; }
      const k = Math.min(1, d * (p.grounded ? 3 : 1.6)) / (d || 1), ux = dx / (d || 1), uz = dz / (d || 1);
      const jump = p.grounded && d > 0.4 && (!support(p.x + ux * 0.4, p.z + uz * 0.4) || wall(p.x + ux * 0.9, p.z + uz * 0.9));
      return { x: dx * k, z: dz * k, jump };
    },
  };
}
// Plays one grade as fast as the computer can. On an oof it goes again from the last bell and counts it.
export function play(game, grade, maxOofs = 60) {
  const out = { grade, oofs: {}, times: {} };
  let bell = -1, secs = 0, total = 0, oofs = 0;
  while (oofs <= maxOofs) {
    const { L, p } = game.start(grade, bell), bot = makeBot(L, p, bell < 0 ? 0 : L.bells[bell].route);
    let t = 0, mark = 0;
    while (!L.dead && !L.done && t < 240) {
      L.step(1 / 60, p, L.auto ? L.auto(p) : bot.think()); t += 1 / 60;
      const n = L.bells.filter((b) => b.rung).length - 1;
      if (n > bell) { bell = n; out.times[L.bells[n].name] = +(t - mark).toFixed(1); total += t - mark; mark = t; }
    }
    if (L.done) { if (L.auto) total = t; out.done = true; break; }
    oofs++;
    const where = L.bells[bell + 1]?.name;
    (out.oofs[where] ??= []).push(`${L.dead ? game.why : 'STUCK'} @${bot.at} x${p.x.toFixed(1)} y${p.y.toFixed(1)} z${(p.z - (bell < 0 ? 0 : L.bells[bell].pad.z)).toFixed(1)}`);
    if (out.oofs[where].length > 7) break;
    secs += t;
  }
  out.cleanRunSecs = Math.round(total); out.length = Math.round(game.L.z); out.bells = game.L.bells.length;
  return out;
}
