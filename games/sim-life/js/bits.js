// Smoke puffs and flying bits for crashes.
import * as THREE from 'three';
const MAX = 160;

export function makeBits(scene) {
  const make = (geo, mat) => {
    const mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.frustumCulled = false;
    const list = Array.from({ length: MAX }, () => ({ life: 0 }));
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, new THREE.Color('#fff')); }
    scene.add(mesh);
    return { mesh, list, next: 0 };
  };
  const smoke = make(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshLambertMaterial());
  const junk = make(new THREE.BoxGeometry(0.45, 0.12, 0.3), new THREE.MeshLambertMaterial());
  const flame = make(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial());
  const o = new THREE.Object3D(), tint = new THREE.Color();
  const add = (set, bit, color) => {
    const i = set.next++ % MAX;
    set.list[i] = { ...bit, full: bit.life };
    set.mesh.setColorAt(i, tint.set(color));
    set.mesh.instanceColor.needsUpdate = true;
  };
  const r = (n) => (Math.random() - 0.5) * n;
  return {
    puff(x, y, z, n) {
      for (let i = 0; i < n; i++) add(smoke, { x: x + r(1.5), y: y + r(1), z: z + r(1.5), vx: r(6), vy: 1 + Math.random() * 3, vz: r(6), life: 0.5 + Math.random() * 0.6 }, i % 3 ? '#f2f2f2' : '#c9ccd1');
    },
    burst(x, y, z, hit) {
      const n = Math.min(22, Math.round(hit * 0.8));
      for (let i = 0; i < n; i++) add(junk, { x, y: y + 0.6, z, vx: r(hit), vy: 4 + Math.random() * 8, vz: r(hit), life: 1.2 + Math.random() }, ['#ffd23f', '#ff6b2c', '#3d4652', '#e8edf2'][i % 4]);
    },
    fire(x, y, z) {       // one lick of flame, and now and then a dark puff
      add(flame, { x: x + r(1), y: y + r(0.3), z: z + r(1), vx: r(1), vy: 2 + Math.random() * 2.5, vz: r(1), life: 0.3 + Math.random() * 0.35 }, ['#ff5a1f', '#ff9b21', '#ffd84a'][Math.floor(Math.random() * 3)]);
      if (Math.random() < 0.3) add(smoke, { x: x + r(0.6), y: y + 1.2, z: z + r(0.6), vx: r(1), vy: 3 + Math.random() * 2, vz: r(1), life: 0.8 + Math.random() * 0.7 }, '#3a3d42');
    },
    update(dt) {
      for (const [set, solid] of [[smoke, false], [junk, true], [flame, false]]) {
        set.list.forEach((b, i) => {
          if (b.life <= 0) return;
          b.life -= dt;
          b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          if (solid) { b.vy -= 24 * dt; if (b.y < 0.1) { b.y = 0.1; b.vy *= -0.4; b.vx *= 0.7; b.vz *= 0.7; } }
          const t = Math.max(0, b.life / b.full);
          o.position.set(b.x, b.y, b.z);
          o.rotation.set(solid ? b.life * 9 : 0, i, solid ? b.life * 7 : 0);
          o.scale.setScalar(solid ? Math.min(1, t * 4) : Math.sin(Math.PI * t) * 0.85);
          o.updateMatrix(); set.mesh.setMatrixAt(i, o.matrix);
          set.mesh.instanceMatrix.needsUpdate = true;
        });
      }
    },
  };
}
