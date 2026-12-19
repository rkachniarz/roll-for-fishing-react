// The bobber as a 3D model (models.js bobberModel: a float with a quill, the 2D game's red and
// yellow) on the water, with the line from the rod's tip and the splash's drops.
//
// Its size: a set number of the render's pixels tall per view at the water's middle row (32 in the
// close-up, about D270's 32×48 CSS px on the owner's 427-px phone; 22 in the middle view, 15 in
// the wide one), larger near the bank and smaller far out, as the 2D game's BOBBER and BOBBER_FAR
// bands (the owner, 2026-12-19: the far bobber should look smaller). The model is scaled every
// frame to that height, in whole pixels. Its strike area is a square round where it floats
// (main.js), wherever the animation has pulled it to.
//
// How it moves, by the cast's phase (src/engine/cast.js; only shown, never decided here):
//   flying   an arc from the rod's tip, tumbling
//   landing  a plop under and back, settling, a ring
//   waiting  bobbing on the ripples, leaning with the wind; a twitch at each poke of the fish
//            (fish.js) before the bite
//   bite     pulled under to the quill, dragged a little toward the fish, jerking; the splash
//   fight    dragged after the running fish, the line taut; at the manoeuvre under again
//   done     back to the rod's tip with the line (a fish caught is lifted by fish.js); after a
//            miss it pops up and settles
// The line sags while it waits and pulls straight on the bite and in the fight.

import * as THREE from 'three';
import { BOBBER_SIZE, BOBBER_TOP, BOBBER_WATERLINE, bobberModel } from './models.js';
import { nearShare } from './world.js';

/** How tall the bobber stands in each view at the water box's middle row, in the render's pixels. */
export const BOBBER_PX = { close: 32, near: 22, far: 15 };
/**
 * Its height at the box's near row and its far row, as shares of BOBBER_PX, in every view; in
 * between it goes linearly by the rows (nearShare), 1 at the middle. 0.75 / 1.2 makes the far
 * bobber about 60% of the near one, as the 2D game's far band is to its near one.
 */
export const BOBBER_NEAR_FACTOR = 1.2;
export const BOBBER_FAR_FACTOR = 0.75;

/** The bobber's height in the render's pixels, whole, for a view's band and a point on the water. */
export function bobberPx(band, at) {
  const v = nearShare(at);
  const k = v < 0.5 ? BOBBER_FAR_FACTOR + (1 - BOBBER_FAR_FACTOR) * (v / 0.5) : 1 + (BOBBER_NEAR_FACTOR - 1) * ((v - 0.5) / 0.5);
  return Math.max(1, Math.round(BOBBER_PX[band] * k));
}

/**
 * @param {THREE.Scene} scene
 * @param {{ next: () => number }} rng  The scenery stream.
 * @param {string} dropColour
 */
export function createBobber(scene, rng, dropColour) {
  const model = bobberModel();
  // Lit, but never dark: its own colours glow through, as a game's bobber stays readable against the sun.
  const mat = new THREE.MeshLambertMaterial({ map: model.texture, flatShading: true, emissive: 0xffffff, emissiveMap: model.texture, emissiveIntensity: 0.55 });
  const mesh = new THREE.Mesh(model.geometry, mat);
  // A pivot at the waterline: it tilts about where it floats.
  const pivot = new THREE.Group();
  mesh.position.y = -BOBBER_WATERLINE;
  pivot.add(mesh);
  pivot.visible = false;
  scene.add(pivot);

  // The splash's drops: pixels thrown up and falling back.
  const N = 28;
  const dropPos = new Float32Array(N * 3);
  const drops = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropPts = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: new THREE.Color(dropColour), size: 2, sizeAttenuation: false, depthWrite: false, transparent: true }));
  dropPts.frustumCulled = false;
  dropPts.renderOrder = 9;
  scene.add(dropPts);

  let lastSplash = -1;
  let landedAt = -1;
  let doneFrom = null;
  const drag = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const v = new THREE.Vector3();

  function splash(at, size, count = N) {
    for (let i = 0; i < Math.min(N, count); i++) {
      const d = drops[i];
      const a = rng.next() * Math.PI * 2;
      const s = (0.6 + rng.next()) * size;
      d.p.set(at.x + Math.cos(a) * 0.08 * size, 0.02, at.z + Math.sin(a) * 0.08 * size);
      d.v.set(Math.cos(a) * s * 0.9, (1.6 + rng.next() * 1.6) * size, Math.sin(a) * s * 0.9);
      d.life = 0.7;
    }
  }

  /**
   * @param {number} now  Milliseconds (the page's clock, as the engine's).
   * @param {number} dt  Seconds.
   * @param {{ shown: boolean, from: THREE.Vector3, to: THREE.Vector3, t0: number, flyMs: number, splashAt: number }} bob  The page's bobber: its flight and splash.
   * @param {{ phase: string, fightAt?: number, outcome?: any, pausing: boolean, band: 'close'|'near'|'far',
   *   camera: THREE.PerspectiveCamera, renderH: number, wind: number, windDir: THREE.Vector2,
   *   lastPoke: number, secs: number, fishPos: THREE.Vector3 | null, lifted?: THREE.Vector3 | null, tip: THREE.Vector3 }} ctx
   * @returns {{ line: THREE.Vector3[] | null, anchor: THREE.Vector3 | null, scale: number, px: number }}
   */
  function update(now, dt, bob, ctx) {
    // The drops, whatever else.
    let live = 0;
    for (let i = 0; i < N; i++) {
      const d = drops[i];
      if (d.life > 0) {
        d.life -= dt;
        d.v.y -= 9 * dt;
        d.p.addScaledVector(d.v, dt);
        if (d.p.y < 0) d.life = 0;
        live++;
      }
      if (d.life > 0) d.p.toArray(dropPos, i * 3);
      else dropPos.fill(-999, i * 3, i * 3 + 3);
    }
    dropGeo.attributes.position.needsUpdate = true;
    dropPts.visible = live > 0;

    if (!bob.shown) {
      pivot.visible = false;
      landedAt = -1;
      doneFrom = null;
      drag.set(0, 0, 0);
      return { line: null, anchor: null, scale: 0, px: 0 };
    }
    pivot.visible = true;
    const { camera, secs } = ctx;
    const k = Math.min(1, (now - bob.t0) / bob.flyMs);
    const anchor = tmp.copy(bob.to);
    let y = 0;
    /** A height in metres, when it is off the water (in flight, going in). */
    let yWorld = null;
    let tiltX = 0;
    let tiltZ = 0;
    let spin = 0;
    let slack = 1;

    if (k < 1) {
      // In flight: the arc the page draws (main.js bobberWorld), tumbling.
      anchor.lerpVectors(bob.from, bob.to, k);
      yWorld = bob.from.y * (1 - k) + Math.sin(Math.PI * k) * (2 + bob.from.distanceTo(bob.to) * 0.12);
      tiltX = k * 7;
      slack = 0.2;
    } else {
      if (landedAt < 0) {
        landedAt = now;
        splash(bob.to, 0.5, 10);
      }
      const since = (now - landedAt) / 1000;
      // The plop: under and back up, settling.
      const plop = -0.5 * Math.exp(-since * 5) * Math.cos(since * 13);
      const ripple = Math.sin(secs * 2.2) * 0.04 + Math.sin(secs * 3.7 + 1) * 0.025 * ctx.wind;
      y = plop + ripple;
      // Leaning with the wind and rocking on the ripples.
      const lean = 0.05 + ctx.wind * 0.08;
      tiltX = ctx.windDir.y * lean + Math.sin(secs * 1.7) * 0.06 * (0.4 + ctx.wind);
      tiltZ = -ctx.windDir.x * lean + Math.sin(secs * 1.3 + 2) * 0.06 * (0.4 + ctx.wind);
      // A poke of the fish at the bait: a twitch down and aside.
      const poke = secs - ctx.lastPoke;
      if (ctx.phase === 'waiting' && poke >= 0 && poke < 0.22) {
        const p = Math.sin((poke / 0.22) * Math.PI);
        y -= 0.22 * p;
        tiltZ += 0.3 * p;
      }
      // The fish's pull: under, and dragged toward it.
      const manoeuvre = ctx.phase === 'fight' && now >= (ctx.fightAt ?? Infinity);
      const pulled = ctx.phase === 'bite' || ctx.phase === 'fight';
      if (pulled) {
        const reach = ctx.phase === 'bite' ? 0.25 : 0.8;
        if (ctx.fishPos) {
          v.set(ctx.fishPos.x - bob.to.x, 0, ctx.fishPos.z - bob.to.z);
          if (v.length() > reach) v.setLength(reach);
          drag.lerp(v, Math.min(1, dt * 5));
        }
        const under = ctx.phase === 'bite' || manoeuvre ? 0.62 : 0.3;
        y = -under + Math.sin(secs * 23) * 0.05;
        tiltX += Math.sin(secs * 11) * 0.25 + (ctx.fishPos ? Math.sign(drag.z) * 0.35 : 0);
        tiltZ += Math.sin(secs * 9) * 0.2 - (ctx.fishPos ? Math.sign(drag.x) * 0.35 : 0);
        slack = 0;
      } else if (ctx.phase === 'done' && !ctx.pausing) {
        drag.multiplyScalar(Math.max(0, 1 - dt * 4));
      } else {
        drag.multiplyScalar(Math.max(0, 1 - dt * 2));
      }
      anchor.add(drag);
      // A splash the page has called (the bite, a manoeuvre): drops and a jerk.
      if (bob.splashAt >= 0 && bob.splashAt !== lastSplash) {
        lastSplash = bob.splashAt;
        splash(anchor, 1);
      }
      // A fish caught: the bobber rides the line just above its mouth as it is lifted out.
      if (ctx.phase === 'done' && ctx.lifted) {
        anchor.copy(ctx.lifted);
        yWorld = ctx.lifted.y + 0.35;
        tiltX = Math.sin(secs * 9) * 0.3;
        slack = 0;
      } else if (ctx.phase === 'done' && !ctx.pausing) {
        // In: back to the rod's tip with the line, after a moment on the water.
        if (!doneFrom) doneFrom = { at: now, p: anchor.clone() };
        const r = Math.max(0, Math.min(1, (now - doneFrom.at - 150) / 750));
        if (r > 0) {
          const e = r * r;
          anchor.lerpVectors(doneFrom.p, ctx.tip, e);
          yWorld = Math.sin(Math.PI * r) * 1.2 + ctx.tip.y * e;
          spin = r * 5;
        }
        slack = 0;
      } else doneFrom = null;
    }

    // Its size: a set height on the screen for the view and how far out it floats, whole pixels.
    const px = bobberPx(ctx.band, anchor);
    const view = v.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
    const depth = Math.max(0.5, -view.z);
    const perPx = (2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / ctx.renderH;
    const scale = (px * perPx) / BOBBER_SIZE.h;
    pivot.scale.setScalar(scale);
    pivot.position.set(anchor.x, yWorld ?? y * scale, anchor.z);
    pivot.rotation.set(tiltX, spin, tiltZ);
    pivot.updateMatrixWorld();

    // The line: from the tip to the quill's top, sagging as slack as it is.
    const end = mesh.localToWorld(new THREE.Vector3(0, BOBBER_TOP, 0));
    const line = [];
    const span = ctx.tip.distanceTo(end);
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const p = ctx.tip.clone().lerp(end, t);
      p.y -= Math.sin(Math.PI * t) * span * 0.035 * slack;
      // The wind bows a slack line aside.
      p.x += ctx.windDir.x * Math.sin(Math.PI * t) * span * 0.03 * ctx.wind * slack;
      p.z += ctx.windDir.y * Math.sin(Math.PI * t) * span * 0.03 * ctx.wind * slack;
      // A slack line lies on the water rather than under it.
      if (t > 0.05) p.y = Math.max(p.y, 0.02);
      line.push(p);
    }
    return { line, anchor: anchor.clone(), scale, px };
  }

  return {
    update,
    /** What the mirror leaves out: the drops. */
    hideInMirror: [dropPts],
    triangles: model.triangles,
  };
}
