// The other cars. Normally each one follows its lane and slows down for whatever is ahead.
// When something hits it hard it goes "loose": physics takes over, it spins and flips,
// then it goes poof and comes back somewhere else.
import * as THREE from 'three';
import { makeTrack, highwayLane } from './track.js';
import { collide, contact, GRAVITY } from './physics.js';
import { makeDents } from './dents.js';
import { groundHeight, EDGE } from './world.js';

const CRASH = 4;         // hits softer than this are just a nudge
const LOOSE_TIME = 5;    // seconds before a crashed car goes poof
const BRAKE = 11;

// Each entry: a lane, how fast it goes (m/s) and how many cars are on it.
// No two lanes ever cross, so traffic can't jam itself up at the corners.
const LANES = [
  ...[[-40, -40], [40, -40], [-40, 40], [40, 40]].map(([x, z]) => ({ track: makeTrack(x, z, 36.2, 6, 1), speed: 9, cars: 2 })),
  { track: makeTrack(0, 0, 83.8, 8, -1), speed: 11, cars: 4 },
  { track: highwayLane(-11, 1), speed: 22, cars: 8, pack: 4 },
  { track: highwayLane(-5, 1), speed: 29, cars: 8, pack: 4 },
  { track: highwayLane(5, -1), speed: 29, cars: 8, pack: 4 },
  { track: highwayLane(11, -1), speed: 22, cars: 8, pack: 4 },
];
const HUES = [0, 0.9, 1.9, 3.1, 4.3, 5.3];

// Same model, new paint: turns every colour round the colour wheel. Black, white and grey stay put.
function repaint(material, hue) {
  const m = material.clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.hue = { value: hue };
    s.fragmentShader = 'uniform float hue;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 k = vec3(0.57735);
      vec3 c0 = diffuseColor.rgb;
      diffuseColor.rgb = clamp(c0 * cos(hue) + cross(k, c0) * sin(hue) + k * dot(k, c0) * (1.0 - cos(hue)), 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => 'repaint';
  return m;
}

// kinds: [{ rig, mass }]; events: { crash(x, y, z, hardness, withPlayer), poof(x, y, z), honk(x, z) }
export function makeTraffic(scene, kinds, world, events) {
  const paints = new Map();
  const cars = [];
  // Spread out evenly, or in packs so that one crash can turn into a pile-up.
  const startAt = (lane, i) => {
    const pack = lane.pack ?? 1, packs = Math.ceil(lane.cars / pack);
    return ((Math.floor(i / pack) + LANES.indexOf(lane) * 0.3) / packs) * lane.track.len - (i % pack) * 20;
  };
  for (const lane of LANES) for (let i = 0; i < lane.cars; i++) {
    const n = cars.length, kind = n % kinds.length, hue = HUES[(Math.floor(n / kinds.length) + kind * 2 + 1) % HUES.length];
    const body = kinds[kind].rig.clone(true);
    body.traverse((c) => {
      if (!c.isMesh) return;
      const key = `${kind}/${hue}`;
      if (!paints.has(key)) paints.set(key, repaint(c.material, hue));
      c.material = paints.get(key);
    });
    // It tumbles round its middle, not its wheels.
    const holder = new THREE.Group(), tumble = new THREE.Group();
    tumble.position.y = 0.9; body.position.y = -0.9; tumble.rotation.order = 'YXZ';
    tumble.add(body); holder.add(tumble); scene.add(holder);
    cars.push({
      holder, tumble, lane, dents: makeDents(body), m: kinds[kind].mass, s: startAt(lane, i),
      cruise: lane.speed * (0.92 + ((n * 37) % 17) / 100), speed: lane.speed, loose: 0, stuck: 0,
      x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, w: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0, pop: 1,
    });
  }

  const follow = (c) => {
    const p = c.lane.track.at(c.s);
    c.x = p.x; c.z = p.z; c.h = p.h; c.y = 0; c.w = c.vy = 0;
    c.vx = Math.sin(p.h) * c.speed; c.vz = Math.cos(p.h) * c.speed;
  };
  cars.forEach(follow);

  function letGo(c, hit) {
    if (!c.loose) { c.loose = LOOSE_TIME; c.stuck = 0; }
    if (hit > 9) {
      c.vy = Math.max(c.vy, Math.min(11, hit * 0.24));
      c.rollV = (Math.random() < 0.5 ? -1 : 1) * Math.min(9, hit * 0.2);
      c.pitchV = (Math.random() - 0.5) * Math.min(6, hit * 0.12);
    }
  }

  function dentBoth(a, b, hit) {
    a.dents.side(a, contact.x, contact.z, contact.nx, contact.nz, hit);
    b.dents.side(b, contact.x, contact.z, -contact.nx, -contact.nz, hit);
  }

  // Put a car back in its lane, in the emptiest spot away from the player.
  function comeBack(c, player) {
    let best = c.s, room = -1;
    for (let i = 0; i < 24; i++) {
      const s = (i / 24) * c.lane.track.len, p = c.lane.track.at(s);
      let d = Math.min(120, Math.hypot(p.x - player.x, p.z - player.z)) * 0.5;
      for (const q of cars) if (q !== c) d = Math.min(d, Math.hypot(p.x - q.x, p.z - q.z));
      if (d > room) { room = d; best = s; }
    }
    Object.assign(c, { s: best, loose: 0, speed: c.cruise * 0.6, roll: 0, rollV: 0, pitch: 0, pitchV: 0, pop: 0 });
    c.dents.fix();
    follow(c);
  }

  function roomAhead(c, others, look) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    let gap = Infinity;
    for (const o of others) {
      if (o === c || Math.abs(o.y - c.y) > 2) continue;
      const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz;
      // Drivers spot a wreck late, so fast traffic piles up.
      if (ahead > 0 && ahead < (o.loose ? look * 0.35 : look) && Math.abs(dx * fz - dz * fx) < 2.3) gap = Math.min(gap, ahead);
    }
    if (others === cars) {   // cars in the same lane, even round a bend
      for (const o of cars) {
        if (o === c || o.lane !== c.lane || o.loose) continue;
        const d = (((o.s - c.s) % c.lane.track.len) + c.lane.track.len) % c.lane.track.len;
        if (d < look) gap = Math.min(gap, d);
      }
    }
    return gap;
  }

  function stepLane(c, dt, player) {
    const look = 9 + (c.speed * c.speed) / (2 * BRAKE);
    const gap = Math.min(roomAhead(c, cars, look), player ? roomAhead(c, [player], look) : Infinity);
    const safe = gap === Infinity ? c.cruise : Math.min(c.cruise, Math.sqrt(Math.max(0, 2 * BRAKE * (gap - 6.5))));
    c.speed = c.speed > safe ? Math.max(safe, c.speed - BRAKE * 1.8 * dt) : Math.min(safe, c.speed + 6 * dt);
    c.s += c.speed * dt;
    follow(c);
    c.stuck = c.speed < 0.5 ? c.stuck + dt : 0;
    if (c.stuck > 2.5 && player && Math.hypot(player.x - c.x, player.z - c.z) < 14) { c.stuck = -2; events.honk(c.x, c.z); }
  }

  function stepLoose(c, dt, player) {
    c.loose -= dt;
    c.x += c.vx * dt; c.z += c.vz * dt; c.h += c.w * dt;
    const g = groundHeight(c.x, c.z);
    c.vy -= GRAVITY * dt; c.y += c.vy * dt;
    if (c.y <= g) {
      if (c.vy < -6 && Math.cos(c.roll) < 0) c.dents.roof(-c.vy * 1.5);
      if (c.vy < -6) { events.crash(c.x, g, c.z, -c.vy, false); c.vy *= -0.3; } else c.vy = 0;
      c.y = g;
      const v = Math.hypot(c.vx, c.vz), slow = Math.max(0, v - 10 * dt) / (v || 1);
      c.vx *= slow; c.vz *= slow; c.w *= Math.exp(-1.8 * dt);
      // Settle on the wheels or the roof, whichever is nearer.
      c.rollV *= Math.exp(-6 * dt); c.pitchV = 0;
      c.roll += (Math.round(c.roll / Math.PI) * Math.PI - c.roll) * Math.min(1, 9 * dt);
      c.pitch *= Math.exp(-9 * dt);
    }
    c.roll += c.rollV * dt; c.pitch += c.pitchV * dt;

    const away = (nx, nz, depth) => {
      c.x += nx * depth; c.z += nz * depth;
      const into = -(c.vx * nx + c.vz * nz);
      if (into <= 0) return;
      c.vx += nx * into * 1.4; c.vz += nz * into * 1.4;
      if (into > 6) c.dents.side(c, c.x - nx * 1.5, c.z - nz * 1.5, nx, nz, into);
      if (into > 6) events.crash(c.x, c.y, c.z, into, false);
    };
    for (const b of world.boxes) {
      const px = THREE.MathUtils.clamp(c.x, b.x - b.hw, b.x + b.hw), pz = THREE.MathUtils.clamp(c.z, b.z - b.hd, b.z + b.hd);
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d > 1e-4 && d < 1.6) away((c.x - px) / d, (c.z - pz) / d, 1.6 - d);
    }
    for (const t of world.circles) {
      const d = Math.hypot(c.x - t.x, c.z - t.z) || 1e-4;
      if (d < 1.6 + t.r) away((c.x - t.x) / d, (c.z - t.z) / d, 1.6 + t.r - d);
    }
    if (Math.abs(c.x) > EDGE) away(-Math.sign(c.x), 0, Math.abs(c.x) - EDGE);
    if (Math.abs(c.z) > EDGE) away(0, -Math.sign(c.z), Math.abs(c.z) - EDGE);
    if (c.loose <= 0) { events.poof(c.x, c.y + 1, c.z); comeBack(c, player); }
  }

  return {
    cars,
    // player is a physics body, or null while nobody is driving. onHit(hardness, car) runs after the player is bounced.
    update(dt, player, onHit) {
      const near = player ?? { x: 0, z: 0 };
      for (const c of cars) c.loose ? stepLoose(c, dt, near) : stepLane(c, dt, player);
      for (let i = 0; i < cars.length; i++) {
        const a = cars[i];
        if (a.loose) for (let j = 0; j < cars.length; j++) {
          const b = cars[j];
          if (b === a || (b.loose && j < i)) continue;
          const hit = collide(a, b);
          if (hit > CRASH) { letGo(a, hit); letGo(b, hit); dentBoth(a, b, hit); events.crash((a.x + b.x) / 2, 1, (a.z + b.z) / 2, hit, false); }
          else if (hit >= 0 && !b.loose) follow(b);
        }
        if (!player) continue;
        const hit = collide(player, a);
        if (hit < 0) continue;
        if (hit > CRASH) { letGo(a, hit); a.dents.side(a, contact.x, contact.z, -contact.nx, -contact.nz, hit); }
        else if (!a.loose) { a.speed = 0; follow(a); }
        onHit(hit, a);
      }
      for (const c of cars) {
        c.pop = Math.min(1, c.pop + dt * 3);
        c.holder.position.set(c.x, c.y, c.z);
        c.holder.scale.setScalar(Math.max(0.01, c.pop));
        c.tumble.rotation.set(c.pitch, c.h, c.roll);
      }
    },
    clearNear(x, z, r) { for (const c of cars) if (Math.hypot(c.x - x, c.z - z) < r) comeBack(c, { x, z }); },
  };
}
