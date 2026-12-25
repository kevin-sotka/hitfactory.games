// Dents. Pushes a car's surface in where it was hit.
// Car space: x is side to side, y is up, z is forwards, in metres, with the wheels at y = 0.
import * as THREE from 'three';
const DEEPEST = 0.6;     // no spot ever gets pushed in further than this

// Turn a loaded model into one group whose meshes are plain car-space shapes, ready to dent.
export function bake(rig) {
  rig.updateMatrixWorld(true);
  const toCar = rig.matrixWorld.clone().invert(), out = new THREE.Group(), v = new THREE.Vector3(), m = new THREE.Matrix4();
  rig.traverse((c) => {
    if (!c.isMesh) return;
    m.multiplyMatrices(toCar, c.matrixWorld);
    const from = c.geometry, n = from.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    if (!from.attributes.normal) from.computeVertexNormals();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(from.attributes.position, i).applyMatrix4(m).toArray(pos, i * 3);
      v.fromBufferAttribute(from.attributes.normal, i).transformDirection(m).toArray(nor, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (from.attributes.uv) g.setAttribute('uv', from.attributes.uv);
    g.setIndex(from.index);
    g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, c.material);
    mesh.castShadow = true;
    out.add(mesh);
  });
  return out;
}

export function makeDents(rig) {
  const parts = [];
  const box = new THREE.Box3();
  rig.traverse((c) => { if (c.isMesh) { parts.push({ mesh: c, clean: c.geometry, bent: null }); box.union(c.geometry.boundingBox); } });
  let dirty = false;

  // (cx, cy, cz) is the middle of the dent, (dx, dy, dz) the way the metal moves (length 1).
  function push(cx, cy, cz, dx, dy, dz, depth, radius) {
    dirty = true;
    const wob = Math.random() * 6;
    for (const p of parts) {
      if (!p.bent) {               // each car gets its own copy the first time it is hit
        p.bent = p.clean.clone();
        p.bent.setIndex(p.clean.index);
        if (p.clean.attributes.uv) p.bent.setAttribute('uv', p.clean.attributes.uv);
      }
      p.mesh.geometry = p.bent;
      const pos = p.bent.attributes.position.array, nor = p.bent.attributes.normal.array, was = p.clean.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i] - cx, y = pos[i + 1] - cy, z = pos[i + 2] - cz, r2 = (x * x + y * y + z * z) / (radius * radius);
        if (r2 >= 1) continue;
        // Crumpled, not smooth: ripples on top of a round dent.
        const crumple = 0.8 + 0.2 * Math.sin(was[i] * 9 + wob) * Math.sin(was[i + 1] * 11) * Math.sin(was[i + 2] * 9 + wob);
        const move = depth * (1 - r2) * (1 - r2) * crumple;
        let mx = pos[i] + dx * move - was[i], my = pos[i + 1] + dy * move - was[i + 1], mz = pos[i + 2] + dz * move - was[i + 2];
        const far = Math.hypot(mx, my, mz), keep = far > DEEPEST ? DEEPEST / far : 1;
        pos[i] = was[i] + mx * keep; pos[i + 1] = was[i + 1] + my * keep; pos[i + 2] = was[i + 2] + mz * keep;
        // Tilt the surface to match, so the light catches the dent.
        const k = (-4 * depth * (1 - r2) * crumple) / (radius * radius), gx = k * x, gy = k * y, gz = k * z;
        const s = (dx * nor[i] + dy * nor[i + 1] + dz * nor[i + 2]) / Math.max(0.4, 1 + gx * dx + gy * dy + gz * dz);
        const nx = nor[i] - gx * s, ny = nor[i + 1] - gy * s, nz = nor[i + 2] - gz * s, l = Math.hypot(nx, ny, nz) || 1;
        nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l;
      }
      p.bent.attributes.position.needsUpdate = p.bent.attributes.normal.needsUpdate = true;
    }
  }
  const size = (hit) => Math.min(0.5, 0.08 + hit * 0.013);

  return {
    // car: { x, z, h }. (wx, wz) is where it was hit and (nx, nz) which way it was shoved, both in the world.
    side(car, wx, wz, nx, nz, hit) {
      const s = Math.sin(car.h), c = Math.cos(car.h);
      const dx = nx * c - nz * s, dz = nx * s + nz * c;
      let x = (wx - car.x) * c - (wz - car.z) * s, z = (wx - car.x) * s + (wz - car.z) * c;
      // Slide out to the face that took the hit.
      const wide = box.max.x, long = box.max.z;
      if (Math.abs(dz) > 0.6) z = -Math.sign(dz) * long; else x = -Math.sign(dx) * wide;
      x = THREE.MathUtils.clamp(x, -wide, wide); z = THREE.MathUtils.clamp(z, -long, long);
      push(x, box.max.y * (0.35 + Math.random() * 0.15), z, dx, 0, dz, size(hit), 1.05 + Math.min(0.5, hit * 0.012));
    },
    roof(hit) { push((Math.random() - 0.5) * 0.8, box.max.y, (Math.random() - 0.5) * 1.2, 0, -1, 0, size(hit), 1.4); },
    fix() {
      if (!dirty) return false;
      dirty = false;
      for (const p of parts) {
        p.mesh.geometry = p.clean;
        if (!p.bent) continue;
        p.bent.attributes.position.array.set(p.clean.attributes.position.array);
        p.bent.attributes.normal.array.set(p.clean.attributes.normal.array);
      }
      return true;
    },
  };
}
