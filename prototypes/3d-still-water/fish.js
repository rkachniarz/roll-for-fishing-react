// The pool's fish under the 3D water (D139, D156): every fish of the spot's pool at its engine
// place (`toWorld`), drawn as the game's own fish seen from above (aboveFrames,
// src/scene/fish-art.js) on a card lying flat at its depth, so the 3D view foreshortens it.
// They wander around their place as src/scene/swim.js's do; a fish the engine has drifted swims to
// its new place. The deeper, the dimmer (by its `swims`), and the water over them hides them
// the further off they are. A fish on the line comes for the bobber before the bite.
//
// Only the look: which fish are there, and where, is the engine's; the wandering is cosmetic,
// from the scenery stream (D4).

import * as THREE from 'three';
import { aboveFrames, SWIM_FRAMES } from '../../src/scene/fish-art.js';
import { content } from '../../src/generated/content.js';
import { groundHeight, toWorld } from './world.js';

/** How far under the surface each kind swims, in metres (the engine's `swims`). */
const DEPTH = { surface: 0.18, upper: 0.4, lower: 0.75, bottom: 1.25 };
/** A fish not among the shadows (`shadowsOf`) keeps lower, and shows dimmer. */
const HIDDEN_DEEPER = 0.5;
/**
 * How long a fish looks, in metres per cm of its length. Far larger than life, as the 2D
 * game's shadows are (32 scene pixels for any fish): three times life, or a 30 cm roach
 * out in the middle of the box would be two pixels.
 */
const SCALE = 0.03;
const MIN_LEN = 0.45;
const MAX_LEN = 1.5;

const atlasCache = new Map();

/** Every swim frame of a species from above, heading +x, side by side on one texture. */
function atlasFor(species) {
  if (atlasCache.has(species)) return atlasCache.get(species);
  const frames = aboveFrames(species, 0);
  let out = null;
  if (frames) {
    const w = frames[0][0].length;
    const h = frames[0].length;
    const c = document.createElement('canvas');
    c.width = w * frames.length;
    c.height = h;
    const g = c.getContext('2d');
    frames.forEach((grid, k) =>
      grid.forEach((row, y) =>
        row.forEach((col, x) => {
          if (!col) return;
          g.fillStyle = col;
          g.fillRect(k * w + x, y, 1, 1);
        }),
      ),
    );
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    out = { tex, aspect: h / w, frames: frames.length };
  }
  atlasCache.set(species, out);
  return out;
}

/** A plain dark spindle for a fish with no shape yet (a placeholder). */
function placeholderAtlas() {
  if (atlasCache.has('?')) return atlasCache.get('?');
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 6;
  const g = c.getContext('2d');
  g.fillStyle = '#3d3b37';
  g.fillRect(2, 1, 11, 4);
  g.fillRect(0, 2, 16, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.NoColorSpace;
  const out = { tex, aspect: 6 / 16, frames: 1 };
  atlasCache.set('?', out);
  return out;
}

/**
 * @param {THREE.Scene} scene
 * @param {{ next: () => number }} rng  The scenery stream.
 */
export function createFish(scene, rng) {
  const group = new THREE.Group();
  scene.add(group);
  /** @type {Map<string, any>} */
  const fish = new Map();
  /** A fish coming for the bobber, or being pulled in, or getting away. */
  let actor = null;

  function make(key, species, size, depth, at) {
    const atlas = atlasFor(species) ?? placeholderAtlas();
    const tex = atlas.tex.clone();
    tex.repeat.set(1 / atlas.frames, 1);
    const len = Math.min(MAX_LEN, Math.max(MIN_LEN, (size ?? 30) * SCALE));
    // Drawn after the surface, faded by its depth and distance, so how much shows is set here
    // rather than by the water's own alpha (which also has to carry the mirror).
    const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, len * atlas.aspect).rotateX(-Math.PI / 2), mat);
    mesh.renderOrder = 7;
    group.add(mesh);
    const f = {
      key,
      species,
      mesh,
      tex,
      atlas,
      len,
      depth,
      pos: at.clone(),
      home: at.clone(),
      goal: at.clone(),
      heading: rng.next() * Math.PI * 2,
      speed: 0,
      cruise: 0.35 + rng.next() * 0.3,
      frame: rng.next() * 8,
      rest: rng.next() * 2,
      dim: 1,
    };
    tint(f);
    fish.set(key, f);
    return f;
  }

  /** Darker and greener the deeper it is: the water's colour over it. */
  function tint(f) {
    const k = Math.max(0.45, 1 - f.depth * 0.3) * f.dim;
    f.mesh.material.color.setRGB(0.86 * k + 0.06, 0.92 * k + 0.05, 0.9 * k + 0.05);
    f.alpha = Math.max(0.3, 0.92 - f.depth * 0.32) * (0.6 + 0.4 * f.dim);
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
      f.dim = shown.has(p.n) ? 1 : 0.7;
      f.home.copy(at);
      // Drifted by the engine: it swims there.
      if (f.goal.distanceTo(at) > 3) f.goal.copy(at);
      tint(f);
    }
    for (const [key, f] of fish) {
      if (!seen.has(key) && (!actor || actor.key !== key)) remove(f);
    }
  }

  function remove(f) {
    group.remove(f.mesh);
    f.mesh.geometry.dispose();
    f.mesh.material.dispose();
    f.tex.dispose();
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
      f = make(`line-${Date.now()}`, line.species, line.size, depth + 0.6, from);
    }
    actor = f;
    f.mode = 'approach';
    f.goal.copy(bobber);
    f.goal.y = -0.35;
    f.arriveIn = Math.max(300, ms);
    f.dim = 1;
  }

  /** What becomes of the fish on the line: pulled to the bank, or away. */
  function settle(result, bank) {
    if (!actor) return;
    const f = actor;
    if (result === 'caught') {
      f.mode = 'reeled';
      f.goal.copy(bank);
      f.goal.y = -0.1;
      f.arriveIn = 900;
    } else {
      f.mode = 'flee';
      const away = f.pos.clone().sub(bank).setY(0).normalize().multiplyScalar(7);
      f.goal.copy(f.pos).add(away);
      f.goal.y = -1.6;
      f.arriveIn = 900;
    }
  }

  /** The line came in with nothing: whoever was coming turns back. */
  function release() {
    if (!actor) return;
    actor.mode = null;
    actor.goal.copy(actor.home);
    actor = null;
  }

  /**
   * @param {number} dt  Seconds.
   * @param {number} t   Seconds, for the wiggle.
   * @param {boolean} biting  The line's fish is at the bobber, pulling.
   * @param {THREE.Vector3} eye  The camera: the further off, the less shows through the water's glare.
   */
  function update(dt, t, biting, eye) {
    for (const f of fish.values()) {
      const far = Math.hypot(f.pos.x - eye.x, f.pos.z - eye.z);
      const slant = Math.max(0, Math.min(1, (eye.y + 0.5) / Math.max(1, far) * 3));
      f.mesh.material.opacity = f.alpha * Math.max(0, Math.min(1, 1.35 - far / 32)) * (0.35 + 0.65 * slant);
      const to = f.goal.clone().sub(f.pos);
      const flat = Math.hypot(to.x, to.z);
      let speed;
      if (f.mode) {
        // Steered to arrive on time.
        speed = f.arriveIn > 0 ? flat / Math.max(0.05, f.arriveIn / 1000) : 0;
        f.arriveIn -= dt * 1000;
        if (f.mode === 'approach' && flat < 0.2 && biting) {
          // At the bobber: it pulls, shaking.
          f.pos.x = f.goal.x + Math.sin(t * 30) * 0.06;
          f.heading += Math.sin(t * 22) * 0.1;
          f.frame += dt * 30;
        }
        if ((f.mode === 'reeled' || f.mode === 'flee') && f.arriveIn < -200) {
          if (actor === f) actor = null;
          remove(f);
          continue;
        }
      } else {
        // Wandering about its place, now and then resting, as swim.js's fish do.
        f.rest -= dt;
        if (flat < 0.3 || f.rest < -6) {
          if (f.rest <= 0) {
            const a = rng.next() * Math.PI * 2;
            const r = 0.5 + rng.next() * 2.2;
            f.goal.set(f.home.x + Math.cos(a) * r, f.home.y, f.home.z + Math.sin(a) * r);
            f.rest = rng.next() < 0.4 ? 1 + rng.next() * 2.5 : 0;
          }
        }
        speed = f.rest > 0 ? 0 : f.cruise;
      }
      if (flat > 0.02 && speed > 0) {
        const want = Math.atan2(-to.z, to.x);
        let d = want - f.heading;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        f.heading += Math.max(-dt * 3.5, Math.min(dt * 3.5, d)) * (f.mode ? 3 : 1);
        const step = Math.min(flat, speed * dt);
        f.pos.x += (to.x / flat) * step;
        f.pos.z += (to.z / flat) * step;
        f.frame += step * 9;
      } else {
        f.frame += dt * 2;
      }
      f.pos.y += (f.goal.y - f.pos.y) * Math.min(1, dt * 1.5);
      f.mesh.position.copy(f.pos);
      f.mesh.rotation.y = f.heading;
      f.tex.offset.x = Math.floor(f.frame % f.atlas.frames) / f.atlas.frames;
    }
  }

  return { group, sync, approach, settle, release, update, get count() { return fish.size; } };
}

export { SWIM_FRAMES };
