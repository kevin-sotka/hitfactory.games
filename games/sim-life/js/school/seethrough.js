// Keeps the view clear: anything between the camera and the kid, or the bit of course just ahead, turns to glass.
import * as THREE from 'three';

const ghosts = new Map();      // a see-through copy of each material
function ghost(m) {
  if (Array.isArray(m)) return m.map(ghost);
  if (!ghosts.has(m)) { const g = m.clone(); g.transparent = true; g.opacity = 0.13; g.depthWrite = false; ghosts.set(m, g); }
  return ghosts.get(m);
}
// Where we need to see: the kid, and the answers coming up. [sideways, up, ahead]
const SPOTS = [[0, 1.1, 0], [0, 0.3, 0], [0, 0.6, 4], [-3, 0.6, 5], [3, 0.6, 5], [0, 0.8, 9], [-3, 0.8, 9], [3, 0.8, 9]];

export function makeSeeThrough() {
  const ray = new THREE.Raycaster(), to = new THREE.Vector3(), hidden = new Map(), seen = [];
  let of = null, list = [], age = 0;
  const clear = (top) => { for (const [mesh, was] of hidden.get(top).meshes) mesh.material = was; hidden.delete(top); };
  return {
    hidden,
    // way: which way the course runs, in radians
    update(L, eye, p, way, dt) {
      if (of !== L) { hidden.clear(); of = L; age = 9; }
      if ((age += dt) > 1) {
        age = 0; list = [];
        L.group.traverse((c) => { if (c.isMesh && !c.isInstancedMesh) list.push(c); });
      }
      const fx = p.x - eye.x, fz = p.z - eye.z, flat = Math.hypot(fx, fz) || 1, s = Math.sin(way), c = Math.cos(way);
      for (const [side, up, ahead] of SPOTS) {
        to.set(p.x + side * c + ahead * s - eye.x, p.y + up - eye.y, p.z - side * s + ahead * c - eye.z);
        const deep = (to.x * fx + to.z * fz) / flat, long = to.length();
        if (deep <= 0.1) continue;
        ray.set(eye, to.normalize()); ray.near = 0; ray.far = Math.min(long, long * (flat - 0.5) / deep);      // only up to the kid, never past
        seen.length = 0; ray.intersectObjects(list, false, seen);
        for (const hit of seen) {
          let top = hit.object; while (top.parent && top.parent !== L.group) top = top.parent;
          if (!top.visible || !hit.object.visible) continue;
          if (hidden.has(top)) { hidden.get(top).left = 0.3; continue; }
          const meshes = []; top.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) { meshes.push([m, m.material]); m.material = ghost(m.material); } });
          hidden.set(top, { left: 0.3, meshes });
        }
      }
      for (const [top, h] of hidden) if ((h.left -= dt) <= 0) clear(top);
    },
  };
}
