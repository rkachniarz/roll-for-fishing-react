// The 3D still water, a prototype (docs/3d/README.md): the game's own engine at the still water,
// shown in three.js in the pixel style, with three rods each with its own view.
//
//   click-scatter  the close-up (D270): click the water, the engine scatters the bobber round it (R2.1)
//   tap-release    the middle view: press on the water and hold, release as the swing meter
//                  crosses its middle; the nearer, the tighter the scatter
//   drag-throw     the wide view of the whole spot: drag back from where you press, like a
//                  slingshot, and let go; the pull sets how far, its angle where
//
// Everything that decides anything is the engine's (src/engine/): the cast, the bite's time,
// the hidden rolls, the strike's d20, the catch, the pool's fish and where they are. The two
// new mechanics (R2.9, D269, not in the engine yet) only work out a landing here, drawing their
// scatter from the state's own `scatter` stream, and hand it to `castLine` as `landing`.
//
// URL: ?seed=N  ?wait=MS (fixes the bite delay, as the game's)  ?rod=click-scatter|tap-release|drag-throw
//      ?snap=0 (no palette snap)  ?outline=0  ?box (outline the engine's water box)

import * as THREE from 'three';
import { newGame, diceFrom } from '../../src/engine/state.js';
import { MISS_LIMIT, castLine, reelIn, releaseFish, scatter, strikeLine, tick, travel, valuesFor } from '../../src/engine/game.js';
import { waterAt } from '../../src/engine/features.js';
import { shadowsOf, tended } from '../../src/engine/pool.js';
import { poolKey } from '../../src/engine/champions.js';
import { choose, openSlide } from '../../src/engine/events.js';
import { GAME_VALUES } from '../../src/engine/values.js';
import { content } from '../../src/generated/content.js';
import { createRng, deriveSeed } from '../../src/rng.js';
import { t } from '../../src/strings.js';
import { PLAYER, bankHeight, boxOutline, buildWorld, closePose, pondDistance, REF, toEngine, toWorld } from './world.js';
import { createFish } from './fish.js';
import { createPixels } from './pixels.js';
import { createHud } from './hud.js';
import { POND } from './palette.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? 7);

// ---------- The game ----------

/** A Rogue as test/game.test.js makes one; October, so the still water is in its autumn. */
let state = newGame({
  seed: SEED,
  month: 9,
  character: { name: 'Proto', gender: 'f', classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 },
});
const logLines = [];
state = travel(state, 'lake', 'still-water', { force: true }).state;
closeEvents();
state = tended(state);
const water = waterAt(state.location, state.spot);

/** ?wait=MS, as the game's page (src/ui/page.js extraSources): never saved, only passed in. */
const extra = params.has('wait')
  ? [
      {
        label: '?wait',
        effects: [
          { value: 'biteDelayMin', add: Number(params.get('wait')) - GAME_VALUES.biteDelayMin.base },
          { value: 'biteDelayMax', add: Number(params.get('wait')) - GAME_VALUES.biteDelayMax.base },
        ],
      },
    ]
  : [];

/** @type {any} */
let cast = { phase: 'idle' };
/** When the line's last outcome came (to linger a moment before the line is in). */
let doneAt = 0;
let approached = false;
let fightShown = false;

// ---------- Rods and views ----------

const RODS = {
  'click-scatter': { view: 'close', band: 'close', label: 'Click & scatter', hint: 'Tap the water to cast. Tap the bobber when it splashes.' },
  'tap-release': { view: 'mid', band: 'near', label: 'Tap & release', hint: 'Press on the water and hold; let go as the swing crosses the middle.' },
  'drag-throw': { view: 'wide', band: 'far', label: 'Drag & throw', hint: 'Drag back from anywhere and let go: the pull sets how far, its angle where.' },
};
let rod = RODS[params.get('rod')] ? params.get('rod') : 'click-scatter';

/** Each view's camera: where it stands, where it looks, its least fields of view. */
function poseOf(view) {
  const bank = bankHeight();
  if (view === 'close') {
    const { pos, target } = closePose();
    // The engine's box must show across: as wide as the reference camera's.
    return { pos, target, vfov: REF.fov, hfov: 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(REF.fov / 2)) * REF.aspect) };
  }
  // Over the player's shoulder: the player, the near reeds, the water out to the far reeds.
  if (view === 'mid') return { pos: new THREE.Vector3(1.2, bank + 4.4, PLAYER.z + 4.5), target: new THREE.Vector3(0, 0, -9), vfov: 58, hfov: THREE.MathUtils.degToRad(50) };
  // High behind the bank, looking down over the whole pond to the hill.
  return { pos: new THREE.Vector3(2, bank + 19, PLAYER.z + 12), target: new THREE.Vector3(0, 0, -20), vfov: 58, hfov: THREE.MathUtils.degToRad(64) };
}

// ---------- The scene ----------

const glCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('gl'));
const hudCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('hud'));
const pixels = createPixels(glCanvas, { snap: params.get('snap') !== '0', outline: params.get('outline') !== '0' });
const hud = createHud(hudCanvas);
const scene = new THREE.Scene();
const scenery = createRng(deriveSeed(SEED, 'scenery'));
const world = buildWorld(scene, scenery, water);
const fish = createFish(scene, scenery);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
const look = new THREE.Vector3();
let camFrom = null;
let camTween = 1;

function syncFish() {
  const pool = state.escaped[poolKey(state)] ?? [];
  fish.sync(pool, new Set(shadowsOf(state).map((f) => f.n)));
}
syncFish();

// Rings on the water: where the bobber lands, the bite, and now and then a fish rising.
const rings = [];
const ringGeo = new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2);
function addRing(at, size, ms, colour = POND.glint) {
  const mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(colour), transparent: true, depthWrite: false }));
  mesh.position.set(at.x, 0.02, at.z);
  mesh.renderOrder = 6;
  scene.add(mesh);
  rings.push({ mesh, born: performance.now(), size, ms });
}

// ---------- The bobber ----------

/** The rod's tip and the hand, in the world (the player holds the rod out over the water). */
const hand = () => new THREE.Vector3(PLAYER.x + 0.35, bankHeight() + 1.0, PLAYER.z - 0.2);
const tipOf = () => new THREE.Vector3(PLAYER.x + 1.3, bankHeight() + 3.4, PLAYER.z - 2.6);
const bob = { shown: false, from: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, flyMs: 650, splashAt: -1 };

function startBobber(landing, now) {
  bob.shown = true;
  bob.from.copy(tipOf());
  bob.to.copy(toWorld(landing));
  bob.to.y = 0;
  bob.t0 = now;
  const d = bob.from.distanceTo(bob.to);
  bob.flyMs = 380 + d * 22;
  bob.splashAt = -1;
}

function bobberWorld(now) {
  const k = Math.min(1, (now - bob.t0) / bob.flyMs);
  const p = bob.from.clone().lerp(bob.to, k);
  p.y = bob.from.y * (1 - k) + Math.sin(Math.PI * k) * (2 + bob.from.distanceTo(bob.to) * 0.12);
  return { p, landed: k >= 1 };
}

// ---------- The log ----------


function log(text) {
  const logEl = document.getElementById('log');
  logLines.push(text);
  while (logLines.length > 60) logLines.shift();
  const div = document.createElement('div');
  div.textContent = text;
  logEl.append(div);
  while (logEl.children.length > 7) logEl.firstChild.remove();
}

const nameOf = (species) => t(content.fish[species]?.name ?? species);
const itemName = (id) => t(content.items[id]?.name ?? id);
function rollText(roll, required) {
  if (!roll) return '';
  const mods = (roll.mods ?? []).map((m) => `${m.value >= 0 ? '+' : ''}${m.value} ${m.label}`).join(' ');
  const kept = roll.dropped?.length ? ` (dropped ${roll.dropped.join(', ')})` : '';
  return ` d20 ${roll.result}${kept}${mods ? ' ' + mods : ''} = ${roll.total}${required !== undefined ? ` vs ${required}` : ''}.`;
}

/** The engine's events as plain log lines. */
function report(events) {
  for (const e of events) {
    switch (e.type) {
      case 'cast':
        log('You cast.');
        break;
      case 'wild-cast':
        log('A wild cast: way off target!');
        break;
      case 'shadow-hit':
        log("Right over a fish's shadow.");
        break;
      case 'feature-hit':
        log(`Into the ${t(content.features[e.feature]?.name ?? e.feature)}.`);
        break;
      case 'caught':
        log(`Caught: ${nameOf(e.fish.species)}, ${e.fish.size} cm.${rollText(e.roll, e.required)}`);
        break;
      case 'escaped':
        log(`It got away: ${nameOf(e.fish?.species)}.${rollText(e.roll, e.required)}`);
        break;
      case 'found':
        log(`You reel in: ${itemName(e.item)}.`);
        break;
      case 'empty':
        log('Nothing on the hook.');
        break;
      case 'too-early':
        log('Too early: the line comes in.');
        break;
      case 'missed':
        log('Too late: the fish is gone.');
        break;
      case 'recast':
        log('The bobber settles again.');
        break;
      case 'reeled-in':
        log('You reel in.');
        break;
      case 'level-up':
        log(`Level up! (${e.level ?? ''})`);
        break;
      case 'weather':
        log(`The weather turns: ${e.weather?.cell ?? ''}.`);
        break;
      case 'feature-appeared':
        log('Something shows on the water.');
        break;
      case 'bucket-full':
        log('The bucket is full.');
        break;
      case 'event-started':
        break;
      default:
        log(`(${e.type})`);
    }
  }
}

/** An event or a full bucket would ask the player: the prototype answers for them. */
function closeEvents() {
  for (let i = 0; i < 20 && state.event; i++) {
    if (state.minigame) {
      log(`(event ${state.event.id}: its minigame is skipped in the prototype)`);
      state = { ...state, minigame: null, event: null };
      break;
    }
    const slide = openSlide(state);
    if (!slide) break;
    if (i === 0) log(`(event "${state.event.id}": the prototype takes its last choice)`);
    state = choose(state, slide.choices.at(-1)?.index ?? 0).state;
  }
  if (state.pendingCatch) {
    log('(the bucket is full: the new fish goes back)');
    state = releaseFish(state, 'new').state;
  }
}

// ---------- Casting, striking ----------

/** The line goes out: the engine rolls everything on it now (D63). */
function doCast(opts, now = performance.now()) {
  if (cast.phase !== 'idle') return;
  const out = castLine(state, now, { ...opts, bounds: water, extra });
  report(out.events);
  if (out.cast.phase === 'idle') {
    closeEvents();
    return;
  }
  state = out.state;
  cast = out.cast;
  approached = false;
  fightShown = false;
  startBobber(cast.landing, now);
}

/** Where a prototype mechanic lands: round its aim, from the state's own `scatter` stream (D4, D53). */
function scatterAround(aim, radius) {
  state = tended(state);
  const { dice, commit } = diceFrom(state);
  const landing = scatter(aim, water, radius, dice.scatter);
  state = { ...state, streams: commit() };
  return landing;
}

const castScatter = () => valuesFor(state, extra).flat.castScatter;

/** Is the line out and waiting on the player? Not after it has come in. */
function lineOut() {
  if (cast.phase === 'idle') return false;
  if (cast.phase !== 'done') return true;
  return pausing();
}
const pausing = () => cast.phase === 'done' && cast.outcome.result === 'missed' && !cast.reeledIn && state.missStreak < MISS_LIMIT;

function apply(out, now) {
  const before = cast;
  state = out.state;
  cast = out.cast;
  report(out.events);
  if (out.events.some((e) => e.type === 'recast')) {
    approached = false;
    fightShown = false;
    bob.splashAt = -1;
  }
  if (before.phase === 'waiting' && cast.phase === 'bite') {
    log('Splash! Strike!');
    bob.splashAt = now;
    addRing(bob.to, 1.6, 900);
  }
  if (before.phase !== 'done' && cast.phase === 'done') {
    doneAt = now;
    const result = cast.outcome.result;
    if (result === 'missed' && !out.events.some((e) => e.type === 'missed')) log('Too late: the fish is gone.');
    if (cast.line.kind === 'fish' && (result === 'caught' || result === 'escaped')) fish.settle(result, new THREE.Vector3(PLAYER.x, 0, PLAYER.z - 1));
    else fish.release();
    closeEvents();
  }
}

function strike() {
  if (!lineOut()) return;
  const now = performance.now();
  apply(strikeLine(state, cast, now), now);
}

/** Gives the line up (Escape): through the engine's reelIn (D270). */
function giveUp() {
  if (!lineOut()) return;
  const now = performance.now();
  apply(reelIn(state, cast, now), now);
}

// ---------- Input ----------

const ray = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** A pointer event in the low-res render's pixels, and as NDC. */
function toLow(e) {
  const r = hudCanvas.getBoundingClientRect();
  const { w, h } = pixels.size;
  const x = ((e.clientX - r.left) / r.width) * w;
  const y = ((e.clientY - r.top) / r.height) * h;
  return { x, y, ndc: new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2) };
}

/** Where on the pond's water a pointer is, or null (sky, bank). */
function waterUnder(ndc) {
  ray.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  if (pondDistance(hit.x, hit.z) > 0.97) return null;
  return hit;
}

/** The press in progress: tap-release's swing or drag-throw's pull. */
let hold = null;

hudCanvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hudCanvas.setPointerCapture(e.pointerId);
  const p = toLow(e);
  if (lineOut()) {
    // With the line out only the bobber strikes (D270); elsewhere nothing.
    if (hud.onBobber(p.x, p.y)) strike();
    return;
  }
  if (cast.phase !== 'idle' || camTween < 1) return;
  if (rod === 'click-scatter') {
    const at = waterUnder(p.ndc);
    if (at) doCast({ aim: toEngine(at) });
  } else if (rod === 'tap-release') {
    const at = waterUnder(p.ndc);
    if (at) hold = { kind: 'swing', at, t0: performance.now() };
  } else if (rod === 'drag-throw') {
    hold = { kind: 'pull', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
  }
});

hudCanvas.addEventListener('pointermove', (e) => {
  if (!hold) return;
  if (hold.kind === 'swing') {
    const at = waterUnder(toLow(e).ndc);
    if (at) hold.at = at;
  } else {
    hold.x = e.clientX;
    hold.y = e.clientY;
  }
});

hudCanvas.addEventListener('pointerup', () => {
  if (!hold) return;
  const h = hold;
  hold = null;
  const now = performance.now();
  if (h.kind === 'swing') {
    const { q, phase } = swing(h, now);
    const radius = castScatter() * (0.3 + 1.7 * q);
    log(q < 0.16 ? 'A clean swing.' : phase < 0.5 ? 'Let go too soon.' : 'Let go too late.');
    doCast({ landing: scatterAround(toEngine(h.at), radius) }, now);
  } else {
    const th = throwOf(h);
    if (!th) return;
    const radius = castScatter() * (th.over > 0 ? 0.3 + th.over * 3 : 0.3);
    if (th.over > 0) log('Overthrown: it wobbles off line.');
    doCast({ landing: scatterAround(toEngine(th.at), radius) }, now);
  }
});

/** The swing: a needle crossing the meter and back; `q` 0 at its middle, 1 at either end. */
const SWING_MS = 1400;
function swing(h, now) {
  const phase = ((now - h.t0) % SWING_MS) / SWING_MS;
  return { phase, q: Math.abs(1 - 2 * phase) };
}

/** The throw from a pull: opposite the drag, as far as it was pulled. */
function throwOf(h) {
  const dx = h.x - h.x0;
  const dy = h.y - h.y0;
  const pull = Math.hypot(dx, dy) / (0.3 * window.innerHeight);
  if (dy <= 4 || pull < 0.08) return null;
  const yaw = Math.max(-0.9, Math.min(0.9, Math.atan2(-dx, dy)));
  const dist = 3 + Math.min(1, pull) * 42;
  const at = new THREE.Vector3(PLAYER.x + Math.sin(yaw) * dist, 0, PLAYER.z - Math.cos(yaw) * dist);
  return { at, power: pull, over: Math.max(0, pull - 1) };
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (lineOut()) strike();
    // The keyboard casts anywhere on the water, as the game's does (R2.1).
    else if (cast.phase === 'idle' && camTween >= 1) doCast({ aim: null });
  } else if (e.code === 'Escape') giveUp();
  else if (e.key === '1') setRod('click-scatter');
  else if (e.key === '2') setRod('tap-release');
  else if (e.key === '3') setRod('drag-throw');
});

// ---------- Rods: buttons ----------

const buttons = document.getElementById('rods');
const hintEl = document.getElementById('hint');
for (const [id, r] of Object.entries(RODS)) {
  const b = document.createElement('button');
  b.textContent = r.label;
  b.dataset.rod = id;
  b.addEventListener('click', () => setRod(id));
  buttons.append(b);
}

function setRod(id, instant = false) {
  if (!RODS[id] || lineOut() || hold) return;
  rod = id;
  for (const b of buttons.children) b.classList.toggle('on', b.dataset.rod === id);
  hintEl.textContent = RODS[id].hint;
  const to = poseOf(RODS[id].view);
  camFrom = instant ? null : { pos: camera.position.clone(), target: look.clone(), fov: camera.fov };
  camTween = instant ? 1 : 0;
  camTo = to;
  if (instant) placeCamera(to, 1);
  document.body.dataset.rod = id;
}
let camTo = poseOf(RODS[rod].view);

function fovFor(pose) {
  const aspect = camera.aspect;
  const need = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(pose.hfov / 2) / aspect));
  // A tall phone would need a very tall view to fit a wide one across: past 82° the sides are cut instead.
  return Math.max(pose.vfov, Math.min(82, need));
}

function placeCamera(to, k) {
  const e = k * k * (3 - 2 * k);
  if (camFrom && k < 1) {
    camera.position.lerpVectors(camFrom.pos, to.pos, e);
    look.lerpVectors(camFrom.target, to.target, e);
    camera.fov = camFrom.fov + (fovFor(to) - camFrom.fov) * e;
  } else {
    camera.position.copy(to.pos);
    look.copy(to.target);
    camera.fov = fovFor(to);
  }
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function resize() {
  const size = pixels.resize();
  hud.resize(size);
  camera.aspect = size.w / size.h;
  placeCamera(camTo, 1);
}
window.addEventListener('resize', resize);
resize();
setRod(rod, true);

// ---------- The frame ----------

/** A world point on the low-res screen, or null behind the camera. */
function onScreen(v) {
  const p = v.clone().project(camera);
  if (p.z > 1) return null;
  const { w, h } = pixels.size;
  return { x: Math.round(((p.x + 1) / 2) * w), y: Math.round(((1 - p.y) / 2) * h) };
}

let last = performance.now();
let nextRise = 0;
const showBox = params.has('box');
const boxPts = boxOutline();

function frame() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const secs = now / 1000;

  // The camera's tween between views.
  if (camTween < 1) {
    camTween = Math.min(1, camTween + dt / 0.7);
    placeCamera(camTo, camTween);
  }

  // The engine moves on: the bite, a splash that runs out, the recast after a missed splash.
  if (cast.phase !== 'idle') {
    const { p } = bobberWorld(now);
    if (!approached && cast.phase === 'waiting' && cast.line.kind === 'fish' && now >= cast.biteAt - 1800) {
      approached = true;
      fish.approach(cast.line.fish, new THREE.Vector3(p.x, 0, p.z), cast.biteAt - now);
    }
    if (cast.phase === 'fight' && now >= cast.fightAt && !fightShown) {
      fightShown = true;
      log('It fights! Strike again!');
      bob.splashAt = now;
      addRing(bob.to, 1.8, 900);
    }
    if (cast.phase !== 'done' || pausing()) apply(tick(state, cast, now), now);
    // In, a moment after the outcome.
    if (cast.phase === 'done' && !pausing() && now - doneAt > 1000) {
      cast = { phase: 'idle' };
      bob.shown = false;
      syncFish();
    }
  }

  // The water's own life: a fish rising now and then (cosmetic, the scenery stream).
  if (now > nextRise) {
    nextRise = now + 900 + scenery.next() * 2600;
    const a = scenery.next() * Math.PI * 2;
    const r = Math.sqrt(scenery.next()) * 0.85;
    addRing(new THREE.Vector3(Math.cos(a) * 30 * r, 0, -24 + Math.sin(a) * 25 * r), 0.8 + scenery.next(), 1800, POND.waterSheen);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    const k = (now - r.born) / r.ms;
    if (k >= 1) {
      scene.remove(r.mesh);
      r.mesh.material.dispose();
      rings.splice(i, 1);
      continue;
    }
    r.mesh.scale.setScalar(0.2 + k * r.size);
    r.mesh.material.opacity = 1 - k;
  }

  world.waterMat.uniforms.time.value = secs;
  for (const leaf of world.leaves) leaf.position.y = 0.015 + Math.sin(secs * 1.3 + leaf.userData.phase) * 0.01;
  world.near.children.forEach((r, i) => (r.rotation.z = Math.sin(secs * 1.1 + i) * 0.03));
  world.spray.rotation.z = Math.sin(secs * 0.9) * 0.012;
  // The player's figure: hidden when we look out of its eyes.
  world.player.visible = RODS[rod].view !== 'close' || camTween < 0.6;
  world.spray.visible = RODS[rod].view === 'close' || camTween < 0.4;

  const biting = cast.phase === 'bite' || (cast.phase === 'fight' && now >= cast.fightAt);
  fish.update(dt, secs, biting, camera.position);

  pixels.render(scene, camera, look, { waterMat: world.waterMat, hideInMirror: [world.water, fish.group, world.spray] });

  // The overlay: the bobber, the line, the aids.
  const f = { bobber: null, tip: null, hand: null, ring: null, meter: null, arc: null, box: null };
  if (RODS[rod].view !== 'close') {
    f.tip = onScreen(tipOf());
    f.hand = onScreen(hand());
  } else {
    f.tip = onScreen(tipOf()) ?? { x: pixels.size.w + 20, y: -40 };
  }
  if (bob.shown) {
    const { p, landed } = bobberWorld(now);
    const s = onScreen(p);
    if (s) {
      const splashing = bob.splashAt >= 0 && now - bob.splashAt < 450;
      const dipped = landed && (cast.phase === 'bite' || (cast.phase === 'fight' && now >= cast.fightAt));
      f.bobber = {
        x: s.x,
        y: s.y,
        band: RODS[rod].band,
        dipped,
        bob: landed && !dipped ? (Math.floor(secs * 1.6) % 2) : 0,
        splash: splashing ? Math.floor((now - bob.splashAt) / 150) : null,
      };
      if (!landed) f.bobber.bob = 0;
    }
    if (landed && bob.splashAt === -1 && !bob.ringed) {
      addRing(bob.to, 1.2, 800);
    }
    bob.ringed = landed;
  } else bob.ringed = false;
  if (hold?.kind === 'swing') {
    const { phase, q } = swing(hold, now);
    const r = castScatter() * (0.3 + 1.7 * q);
    const aim = toEngine(hold.at);
    // The engine's scatter is a disc in its own pixels: drawn through the mapping, it shows
    // where the bobber may land, foreshortened as the water is.
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const s = onScreen(toWorld({ x: Math.min(water.x1, Math.max(water.x0, aim.x + Math.cos(a) * r)), y: Math.min(water.y1, Math.max(water.y0, aim.y + Math.sin(a) * r)) }));
      if (s) pts.push(s);
    }
    f.ring = { points: pts, good: q < 0.16 };
    f.meter = { phase };
  }
  if (hold?.kind === 'pull') {
    const th = throwOf(hold);
    if (th) {
      const from = tipOf();
      const pts = [];
      const land = toWorld(toEngine(th.at));
      for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        const p = from.clone().lerp(land, k);
        p.y = from.y * (1 - k) + Math.sin(Math.PI * k) * (2 + from.distanceTo(land) * 0.12);
        const s = onScreen(p);
        if (s) pts.push(s);
      }
      f.arc = { points: pts, over: th.over > 0 };
      const c = onScreen(land);
      if (c) f.ring = { x: c.x, y: c.y, rx: 4, ry: 2, good: th.over === 0 };
    }
  }
  if (showBox) f.box = boxPts.map(onScreen).filter(Boolean);
  hud.draw(f);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
log('At the still water. ' + RODS[rod].hint);

// ---------- For the checks (tools in this folder) ----------

window.proto = {
  get state() {
    return state;
  },
  get cast() {
    return cast;
  },
  get rod() {
    return rod;
  },
  get log() {
    return [...logLines];
  },
  get settled() {
    return camTween >= 1;
  },
  setRod,
  /** The bobber's middle in CSS pixels, or null. */
  bobberClient() {
    const b = hud.bobberBox;
    if (!b) return null;
    const r = hudCanvas.getBoundingClientRect();
    const { w, h } = pixels.size;
    return { x: r.left + ((b.x + b.w / 2) / w) * r.width, y: r.top + ((b.y + b.h / 2) / h) * r.height, w: (b.w / w) * r.width, h: (b.h / h) * r.height };
  },
  /** An engine water point in CSS pixels. */
  engineClient(x, y) {
    const s = onScreen(toWorld({ x, y }));
    if (!s) return null;
    const r = hudCanvas.getBoundingClientRect();
    const { w, h } = pixels.size;
    return { x: r.left + ((s.x + 0.5) / w) * r.width, y: r.top + ((s.y + 0.5) / h) * r.height };
  },
  fishShown: () => fish.count,
  pixelScale: () => pixels.size.scale,
};
document.body.dataset.ready = '1';
