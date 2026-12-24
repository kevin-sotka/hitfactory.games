// Tracks are rounded squares that cars follow round and round.
// The town blocks, the outer town road and the highway are all tracks.
export const HIGHWAY = { half: 170, corner: 70, width: 30 };   // measured at the middle line

// half = middle to straight side, r = corner radius.
// dir 1 keeps the middle of the square on the driver's right, dir -1 on the left.
export function makeTrack(cx, cz, half, r, dir = 1) {
  const c = half - r, side = 2 * c, arc = (Math.PI / 2) * r, quarter = side + arc, len = quarter * 4;
  return {
    len,
    at(s) {
      s = ((s % len) + len) % len;
      if (dir < 0) s = len - s;
      const k = Math.floor(s / quarter) % 4, t = s % quarter;
      let x = half, z = -c + t, a = 0;
      if (t > side) { a = (t - side) / r; x = c + r * Math.cos(a); z = c + r * Math.sin(a); }
      for (let i = 0; i < k; i++) [x, z] = [-z, x];
      return { x: cx + x, z: cz + z, h: -a - (k * Math.PI) / 2 + (dir < 0 ? Math.PI : 0) };
    },
  };
}
// The same shape, but shifted sideways: positive is towards the outside.
export const highwayLane = (off, dir = 1) => makeTrack(0, 0, HIGHWAY.half + off, HIGHWAY.corner + off, dir);

// How far a point is from the highway's middle line.
export function highwayDistance(x, z) {
  const c = HIGHWAY.half - HIGHWAY.corner, qx = Math.abs(x) - c, qz = Math.abs(z) - c;
  return Math.abs(Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - HIGHWAY.corner);
}
export const onHighway = (x, z) => highwayDistance(x, z) < HIGHWAY.width / 2;
