// The pool's fish under the 3D water (D139, D156): every fish of the spot's pool at its engine
// place (`toWorld`), each a small 3D model of its species (models.js: its shape, its icon's
// colours, the game's side view as its texture), at its depth (by its `swims`), the water's
// colour laid over it the deeper and the further off it is.
//
// How they move, all cosmetic (the scenery stream, D4): they wander round their place, with a
// body wave and a tail beat that quicken with speed, bending into their turns; now and then one
// darts off a little way, or noses down at the bed, or hangs still, fins paddling. A fish the
// engine has drifted swims to its new place. The fish on the line follows the cast's phases
// (src/engine/cast.js), never deciding anything:
//
//   waiting  it comes to the bobber to arrive at the bite, and in the last moments noses at the
//            bait: each poke twitches the bobber (`pokes`, read by bobber.js)
//   bite     it takes the bait and pulls down and away, thrashing
//   fight    (a manoeuvre held, D141) it runs, the line taut; at the manoeuvre it thrashes at the
//            surface
//   done     caught: it is lifted out of the water to the rod's tip, flapping; escaped: it darts
//            off deep; missed or struck too early: it turns away (darting, if spooked)
//
// Which fish are there, and where, is the engine's; nothing here changes an outcome.

import * as THREE from 'three';
import { content } from '../../src/generated/content.js';
import { groundHeight, toWorld } from './world.js';
import { fishMaterial, fishModel } from './models.js';

/** How far under the surface each kind swims, in metres (the engine's `swims`). */
const DEPTH = { surface: 0.18, upper: 0.4, lower: 0.75, bottom: 1.25 };
/** A fish not among the shadows (`shadowsOf`) keeps lower, and shows dimmer. */
const HIDDEN_DEEPER = 0.5;
/**
 * How long a fish looks, in metres per cm of its length: two and a half times life. The 2D
 * game's shadows are larger than life (32 scene pixels for any fish); the flat cards were three
 * times, but a body with depth and a lit back reads bigger than a silhouette, and at three times a
 * big carp near the bank filled a third of the phone. At true size a roach in the middle of the
 * box would be three pixels.
 */
const SCALE = 0.025;
const MIN_LEN = 0.4;
const MAX_LEN = 1.4;

/**
 * @param {THREE.Scene} scene
 * @param {{ next: () => number }} rng  The scenery stream.
 * @param {{ waterTint: string }} look
 */
export function createFish(scene, rng, look) {
  const group = new THREE.Group();
  scene.add(group);
  /** Shared by every fish's material: the light and the water's colour (set by weather.js). */
  const light = {
    waterTint: { value: new THREE.Color(look.waterTint) },
    sunDir: { value: new THREE.Vector3(0.3, 0.9, 0.3).normalize() },
    sunCol: { value: new THREE.Color(0.75, 0.72, 0.62) },
    ambient: { value: new THREE.Color(0.55, 0.58, 0.62) },
  };
  /** @type {Map<string, any>} */
  const fish = new Map();
  /** A fish coming for the bobber, or on the line, or being lifted out, or getting away. */
  let actor = null;
  /** The bait's pokes: when each was (seconds), read by the bobber to twitch. */
  let lastPoke = -10;
  let triangles = 0;

  function make(key, species, size, depth, at) {
    const model = fishModel(species);
    const mat = fishMaterial(model, light);
    // After the water's surface (it is drawn transparent), but solid, so its own faces sort.
    mat.transparent = true;
    mat.depthWrite = true;
    const mesh = new THREE.Mesh(model.geometry, mat);
    const holder = new THREE.Group();
    holder.add(mesh);
    mesh.renderOrder = 7;
    const len = Math.min(MAX_LEN, Math.max(MIN_LEN, (size ?? 30) * SCALE));
    mesh.scale.setScalar(len / model.len);
    group.add(holder);
    triangles += model.triangles;
    const f = {
      key,
      species,
      model,
      holder,
      mesh,
      mat,
      len,
      depth,
      pos: at.clone(),
      home: at.clone(),
      goal: at.clone(),
      heading: rng.next() * Math.PI * 2,
      turnRate: 0,
      speed: 0,
      cruise: 0.3 + rng.next() * 0.3,
      phase: rng.next() * 6,
      rest: rng.next() * 2,
      dart: 0,
      nose: 0,
      pitch: 0,
      roll: 0,
      dim: 1,
      mode: null,
    };
    fish.set(key, f);
    return f;
  }

  /** Where a fish would be in the 3D water: over the bed, under the surface. */
  function placed(p, depth) {
    const bed = groundHeight(p.x, p.z);
    return new THREE.Vector3(p.x, Math.max(bed + 0.15, -depth), p.z);
  }

  /**
   * The engine's pool as it is now: who is there, where, and which show as shadows.
   * @param {any[]} pool  state.escaped[poolKey]
   * @param {Set<number>} shown  The `n` of every fish shadowsOf shows.
   */
  function sync(pool, shown) {
    const seen = new Set();
    for (const p of pool) {
      if (p.x === undefined || p.n === undefined) continue;
      const key = `n${p.n}`;
      if (actor && actor.key === key) continue;
      seen.add(key);
      const depth = (DEPTH[content.fish[p.species]?.swims] ?? 0.8) + (shown.has(p.n) ? 0 : HIDDEN_DEEPER);
      const at = placed(toWorld({ x: p.x, y: p.y }), depth);
      const f = fish.get(key) ?? make(key, p.species, p.size, depth, at);
      f.depth = depth;
      f.dim = shown.has(p.n) ? 1 : 0.75;
      f.home.copy(at);
      // Drifted by the engine: it swims there.
      if (!f.mode && f.goal.distanceTo(at) > 3) f.goal.copy(at);
    }
    for (const [key, f] of fish) {
      if (!seen.has(key) && (!actor || actor.key !== key)) remove(f);
    }
  }

  function remove(f) {
    group.remove(f.holder);
    f.mat.dispose();
    triangles -= f.model.triangles;
    fish.delete(f.key);
  }

  /**
   * The line's fish comes for the bobber, to arrive as it bites.
   * @param {{ species: string, size?: number, n?: number }} line
   * @param {THREE.Vector3} bobber
   * @param {number} ms  Until the bite.
   */
  function approach(line, bobber, ms) {
    const key = line.n !== undefined ? `n${line.n}` : null;
    let f = key ? fish.get(key) : null;
    if (!f) {
      // Not one of the shown fish: it comes up from below, from a little way off.
      const a = rng.next() * Math.PI * 2;
      const depth = DEPTH[content.fish[line.species]?.swims] ?? 0.8;
      const from = placed(bobber.clone().add(new THREE.Vector3(Math.cos(a) * 4, 0, Math.sin(a) * 4)), depth + 0.6);
      f = make(`line-${line.species}-${Math.round(bobber.x * 100)}`, line.species, line.size, depth + 0.6, from);
    }
    actor = f;
    f.mode = 'approach';
    f.anchor = bobber.clone();
    // It stops a little short of the bait, its nose under it.
    f.goal.copy(bobber);
    f.goal.y = -Math.max(0.3, f.len * 0.35);
    f.arriveIn = Math.max(300, ms - 700);
    f.nextPoke = 0;
    f.dim = 1;
  }

  /**
   * What becomes of the fish on the line.
   * @param {'caught' | 'escaped'} result
   * @param {THREE.Vector3} bank  The water at the player's feet.
   * @param {THREE.Vector3} [tip]  The rod's tip, where a caught fish is lifted to.
   */
  function settle(result, bank, tip) {
    if (!actor) return;
    const f = actor;
    f.t0 = 0;
    if (result === 'caught') {
      f.mode = 'lift';
      f.from = f.pos.clone();
      f.to = (tip ?? bank).clone();
      f.goal.copy(f.to);
    } else {
      f.mode = 'flee';
      const away = f.pos.clone().sub(bank).setY(0).normalize();
      away.applyAxisAngle(new THREE.Vector3(0, 1, 0), (rng.next() - 0.5) * 1.6);
      f.goal.copy(f.pos).add(away.multiplyScalar(8));
      f.goal.y = -1.6;
      f.arriveIn = 900;
    }
  }

  /** The line came in with nothing, or too early: whoever was coming turns away. */
  function release(spooked = false) {
    if (!actor) return;
    const f = actor;
    f.mode = null;
    f.goal.copy(f.home);
    if (spooked) {
      f.dart = 0.6;
      f.heading += Math.PI * (0.7 + rng.next() * 0.6);
    }
    actor = null;
  }

  const tmp = new THREE.Vector3();

  /**
   * @param {number} dt  Seconds.
   * @param {number} t   Seconds.
   * @param {boolean} biting  The line's fish has the bait (bite, or a fight's manoeuvre).
   * @param {THREE.Vector3} eye  The camera: the further off, the less shows through the water's glare.
   * @param {{ phase?: string, now?: number, fightAt?: number }} [cast]  The cast's phase, to fight in.
   */
  function update(dt, t, biting, eye, cast = {}) {
    for (const f of [...fish.values()]) {
      const far = Math.hypot(f.pos.x - eye.x, f.pos.z - eye.z);
      const slant = Math.max(0, Math.min(1, ((eye.y + 0.5) / Math.max(1, far)) * 3));
      const vis = Math.max(0, Math.min(1, 1.35 - far / 32)) * (0.35 + 0.65 * slant) * (0.65 + 0.35 * f.dim);
      f.mat.uniforms.murk.value = 0.15 + 0.75 * (1 - vis);
      f.mat.uniforms.dim.value = f.dim;

      const to = tmp.copy(f.goal).sub(f.pos);
      const flat = Math.hypot(to.x, to.z);
      let speed = 0;
      let beat = 0.9;
      let amp = 0.3;
      let pitchWant = 0;
      let rollWant = 0;
      let steer = 3;
      let thrash = 0;

      if (f.mode === 'approach') {
        speed = flat / Math.max(0.25, f.arriveIn / 1000);
        f.arriveIn -= dt * 1000;
        steer = 6;
        if (flat < 0.35) {
          // At the bait: it hangs nose up under it, and pokes at it.
          speed = 0;
          tmp.copy(f.anchor).sub(f.pos);
          const want = Math.atan2(-tmp.z, tmp.x);
          f.heading += wrap(want - f.heading) * Math.min(1, dt * 4);
          pitchWant = 0.35;
          if (!biting) {
            f.nextPoke -= dt;
            if (f.nextPoke <= 0) {
              f.nextPoke = 0.25 + rng.next() * 0.45;
              f.poke = 0.18;
              lastPoke = t;
            }
          }
        }
        if (biting) {
          // It has the bait: down and away, thrashing.
          thrash = 1;
          f.pos.x += Math.sin(t * 31) * 0.012;
          pitchWant = -0.25;
        }
        if (cast.phase === 'fight' && cast.now < cast.fightAt) {
          // A manoeuvre to come: it runs, the line taut.
          f.mode = 'run';
          f.runA = rng.next() * Math.PI * 2;
        }
      } else if (f.mode === 'run') {
        const surge = cast.phase === 'fight' && cast.now >= cast.fightAt;
        f.runA += dt * 1.4;
        const r = surge ? 0.2 : 1.1;
        f.goal.set(f.anchor.x + Math.cos(f.runA) * r, surge ? -0.08 : -0.5, f.anchor.z + Math.sin(f.runA) * r * 0.6);
        speed = surge ? 2.5 : 1.6;
        steer = 7;
        thrash = surge ? 1.4 : 0.6;
        if (surge) rollWant = Math.sin(t * 13) * 0.8;
        if (cast.phase !== 'fight') f.mode = 'approach';
      } else if (f.mode === 'lift') {
        // Caught: a moment's thrash at the surface, then up on the line to the rod's tip, on the
        // page's clock (the page takes the line in a second after the catch, however slow the frames).
        if (f.liftStart === undefined) f.liftStart = cast.now ?? 0;
        f.t0 = ((cast.now ?? 0) - f.liftStart) / 1000 || f.t0 + dt;
        const k = Math.max(0, (f.t0 - 0.2) / 0.7);
        if (k <= 0) {
          f.pos.y += (-0.02 - f.pos.y) * Math.min(1, dt * 12);
          thrash = 1.5;
          rollWant = Math.sin(t * 15) * 0.7;
        } else {
          const e = Math.min(1, k);
          f.pos.lerpVectors(f.from, f.to, e * e * (3 - 2 * e));
          f.pos.y = f.from.y * (1 - e) + f.to.y * e + Math.sin(Math.PI * e) * 1.2;
          // Hanging from its lip: nose up, swinging, flapping.
          pitchWant = 1.35;
          rollWant = Math.sin(t * 9) * 0.5;
          thrash = 1.8;
          if (k >= 1.05) {
            if (actor === f) actor = null;
            remove(f);
            continue;
          }
        }
      } else if (f.mode === 'flee') {
        speed = 6;
        steer = 10;
        thrash = 0.8;
        pitchWant = -0.3;
        f.arriveIn -= dt * 1000;
        if (f.arriveIn < -300) {
          if (actor === f) actor = null;
          remove(f);
          continue;
        }
      } else {
        // Wandering about its place, as swim.js's do: now and then a rest, a dart, a nose at the bed.
        f.rest -= dt;
        f.dart = Math.max(0, f.dart - dt);
        f.nose = Math.max(0, f.nose - dt);
        if (flat < 0.3 || f.rest < -7) {
          if (f.rest <= 0) {
            const a = rng.next() * Math.PI * 2;
            const r = 0.5 + rng.next() * 2.2;
            f.goal.set(f.home.x + Math.cos(a) * r, f.home.y, f.home.z + Math.sin(a) * r);
            const roll = rng.next();
            f.rest = roll < 0.3 ? 1 + rng.next() * 2.5 : 0;
            if (roll > 0.85) f.dart = 0.35 + rng.next() * 0.3;
            else if (roll > 0.7) {
              f.nose = 1.2 + rng.next() * 1.5;
              f.rest = f.nose;
            }
          }
        }
        speed = f.rest > 0 ? 0 : f.cruise * (f.dart > 0 ? 4 : 1);
        if (f.nose > 0) {
          // Nosing at the bed: head down, a little lower, fins busy.
          pitchWant = -0.5;
          f.pos.y += (Math.max(groundHeight(f.pos.x, f.pos.z) + 0.25, f.home.y - 0.3) - f.pos.y) * Math.min(1, dt);
        }
      }

      // Steering and moving.
      const before = f.heading;
      if (flat > 0.02 && speed > 0) {
        const want = Math.atan2(-to.z, to.x);
        f.heading += Math.max(-dt * steer, Math.min(dt * steer, wrap(want - f.heading)));
        const step = Math.min(flat, speed * dt);
        f.pos.x += (to.x / flat) * step;
        f.pos.z += (to.z / flat) * step;
      }
      if (f.mode !== 'lift') f.pos.y += (f.goal.y - f.pos.y) * Math.min(1, dt * (f.nose > 0 ? 0.6 : 1.5));
      f.turnRate += ((f.heading - before) / Math.max(dt, 1e-3) - f.turnRate) * Math.min(1, dt * 8);
      f.speed += (speed - f.speed) * Math.min(1, dt * 6);

      // The swim: the tail beats faster and wider the faster it goes (in body lengths a second).
      const rel = f.speed / f.len;
      beat = 0.9 + Math.min(3.5, rel * 1.6) + thrash * 4;
      amp = (0.3 + Math.min(1, rel * 0.6) + thrash * 0.7) * (f.model.stiff ? 0.5 : 1);
      f.phase += dt * Math.PI * 2 * beat;
      if (f.poke) {
        f.poke = Math.max(0, f.poke - dt);
        pitchWant += 0.4;
      }
      f.pitch += (pitchWant - f.pitch) * Math.min(1, dt * 6);
      f.roll += (rollWant - f.roll) * Math.min(1, dt * 10);

      const u = f.mat.uniforms;
      u.phase.value = f.phase;
      u.amp.value = amp;
      u.bendTurn.value = Math.max(-0.9, Math.min(0.9, -f.turnRate * 0.25));
      u.paddle.value = Math.sin(t * (f.speed < 0.05 ? 5 : 9) + f.phase * 0.1) * (f.speed < 0.05 ? 1 : 0.4);

      // A poke: a little lunge at the bait.
      const lunge = f.poke ? Math.sin((f.poke / 0.18) * Math.PI) * 0.08 : 0;
      f.holder.position.set(f.pos.x + Math.cos(f.heading) * lunge, f.pos.y + lunge * 0.6, f.pos.z - Math.sin(f.heading) * lunge);
      f.holder.rotation.y = f.heading;
      f.mesh.rotation.set(f.roll, 0, f.pitch);
      if (f === actor) {
        // Its mouth, where the hook is: the line runs there while it is lifted out.
        f.holder.updateMatrixWorld();
        hook.set(f.model.Lb * 0.4, 0, 0);
        f.mesh.localToWorld(hook);
      }
    }
  }
  const hook = new THREE.Vector3();

  return {
    group,
    light,
    sync,
    approach,
    settle,
    release,
    update,
    /** The seconds when the fish last poked at the bait. */
    get lastPoke() {
      return lastPoke;
    },
    /** Where the fish on the line is, or null. */
    get actorPos() {
      return actor ? actor.pos : null;
    },
    get actorMode() {
      return actor ? actor.mode : null;
    },
    /** The hooked fish's mouth while it is lifted out of the water, or null. */
    get liftedAt() {
      return actor && actor.mode === 'lift' && actor.t0 > 0.2 ? hook : null;
    },
    get count() {
      return fish.size;
    },
    get triangles() {
      return triangles;
    },
  };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
