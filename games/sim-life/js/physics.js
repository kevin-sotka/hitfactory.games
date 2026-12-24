// Crash physics. Every vehicle is three circles in a row, so a hit on a corner makes it spin.
//
// A body has: x, y, z, h (heading), vx, vy, vz, w (spin), m (weight).
export const GRAVITY = 24;
export const R = 1.15;
export const contact = { x: 0, z: 0, nx: 0, nz: 0 };   // where the last collide() touched; nx, nz points from b to a
const SPOTS = [-1.25, 0, 1.25];
const BOUNCE = 0.35;
const INERTIA = 2.1;

// If a and b touch, push them apart and bounce them. Returns how hard they hit, or -1 for no touch.
export function collide(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  if (dx * dx + dz * dz > 25 || Math.abs(a.y - b.y) > 1.5) return -1;
  let deep = 0, nx = 0, nz = 0, px = 0, pz = 0;
  const as = Math.sin(a.h), ac = Math.cos(a.h), bs = Math.sin(b.h), bc = Math.cos(b.h);
  for (const i of SPOTS) for (const j of SPOTS) {
    const ax = a.x + as * i, az = a.z + ac * i, bx = b.x + bs * j, bz = b.z + bc * j;
    const ex = ax - bx, ez = az - bz, d = Math.hypot(ex, ez) || 1e-4, over = 2 * R - d;
    if (over > deep) { deep = over; nx = ex / d; nz = ez / d; px = (ax + bx) / 2; pz = (az + bz) / 2; }
  }
  if (!deep) return -1;
  contact.x = px; contact.z = pz; contact.nx = nx; contact.nz = nz;
  const share = b.m / (a.m + b.m);
  a.x += nx * deep * share; a.z += nz * deep * share;
  b.x -= nx * deep * (1 - share); b.z -= nz * deep * (1 - share);

  const rax = px - a.x, raz = pz - a.z, rbx = px - b.x, rbz = pz - b.z;
  const closing = -((a.vx + a.w * raz - b.vx - b.w * rbz) * nx + (a.vz - a.w * rax - b.vz + b.w * rbx) * nz);
  if (closing <= 0) return 0;
  const ca = raz * nx - rax * nz, cb = rbz * nx - rbx * nz, ia = a.m * INERTIA, ib = b.m * INERTIA;
  const j = ((1 + BOUNCE) * closing) / (1 / a.m + 1 / b.m + (ca * ca) / ia + (cb * cb) / ib);
  a.vx += (j * nx) / a.m; a.vz += (j * nz) / a.m; a.w += (j * ca) / ia;
  b.vx -= (j * nx) / b.m; b.vz -= (j * nz) / b.m; b.w -= (j * cb) / ib;
  a.w = Math.max(-9, Math.min(9, a.w)); b.w = Math.max(-9, Math.min(9, b.w));
  return closing;
}
