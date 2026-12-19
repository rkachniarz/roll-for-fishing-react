// The 3D still water, a prototype (docs/3d/README.md): the game's own engine at the still water,
// shown in three.js in the pixel style, with three rods each with its own view.
//
//   click-scatter  the close-up (D270): touch the water, let go, the engine scatters the bobber round it (R2.1)
//   tap-release    the middle view: hold on the water, let go as the swing's needle is in the green
//   drag-throw     the wide view of the whole spot: pull back like a slingshot and let go
//
// How each is played and everything drawn while aiming is in aim.js; this file is the game.
// The roll, the log's lines and the catch's flight are the 2D game's own (src/ui/desk-dice.js,
// log-lines.js, flight.js), run through game-page.js; the bucket and bag they fly to are bag.js.
//
// Everything that decides anything is the engine's (src/engine/): the cast, the bite's time,
// the hidden rolls, the strike's d20, the catch, the pool's fish and where they are. All three
// rods work out a landing here, scattered in metres on the water from the state's own `scatter`
// stream (the engine's scatter is a disc in the box's pixels, a streak in depth on the 3D water:
// README "What it found"), and hand it to `castLine` as `landing`.
//
// URL: ?seed=N  ?wait=MS (fixes the bite delay, as the game's)  ?rod=click-scatter|tap-release|drag-throw
//      ?snap=0 (no palette snap)  ?outline=0  ?box (outline the engine's water box)
//      ?swing=MS (the swing's pace, whatever the wind)  ?channel (WoW's "Fishing" channel bar, aim.js)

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
// The 2D game's own log lines, dice on the desk, catch's flight and floating words, run here
// unchanged: index.html's import map stands game-page.js in for the 2D page they read.
import { describeRoll, logEvents } from '../../src/ui/log-lines.js';
import { finishDice, rollDice, updateDice } from '../../src/ui/desk-dice.js';
import { flyIcon } from '../../src/ui/flight.js';
import { floatText } from '../../src/ui/floater.js';
import { iconName } from '../../src/scene/icons.js';
import { bindLog, bindOnScreen, bindScene, setCast, setState } from './game-page.js';
import { createDiceLayer } from './dice-layer.js';
import { createSlots } from './bag.js';
import { PLAYER, bankHeight, boxOutline, buildWorld, closePose, pondDistance, REF, toEngine, toWorld } from './world.js';
import { createFish } from './fish.js';
import { createPixels } from './pixels.js';
import { createHud } from './hud.js';
import { createAim, MODES } from './aim.js';
import { paletteFor, BOBBER_COLOURS } from './palette.js';
import { fishColours } from './models.js';
import { createBobber } from './bobber.js';
import { BOBBER_SIZE, BOBBER_WATERLINE } from './models.js';
import { createWeather } from './weather.js';
import { moveToSeason } from './season.js';
import { ENV } from './world.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? 7);

// ---------- The game ----------

/**
 * A Rogue as test/game.test.js makes one, on a summer's day at noon (season.js; `?season=autumn`
 * for the autumn, `?weather=N` for a summer weather cell).
 */
const SEASON = params.get('season') === 'autumn' ? 'autumn' : 'summer';
let state = newGame({
  seed: SEED,
  month: SEASON === 'autumn' ? 9 : 6,
  character: { name: 'Proto', gender: 'f', classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 },
});
state = moveToSeason(state, SEASON, params.has('weather') ? Number(params.get('weather')) : null);
/** The season's palette (palette.js): the scene's colours and the snap's. */
const P = paletteFor(SEASON);
const logLines = [];
bindLog((parts, tone) => log(parts, tone));

// ---------- The log ----------

/**
 * A line in the log (index.html #log, over the bottom of the scene as WoW's chat frame): text, or
 * the 2D game's parts (its links, "[Roach]" in the fish's rarity colour). `tone`: 'roll' for the
 * d20's line, quieter as in the 2D log. Only the game's own lines and the cast's words go in: what
 * the prototype does in the player's place says nothing (the owner, 2026-12-19: "leave them out").
 * @param {string | (string | Node)[]} parts
 * @param {string} [tone]
 */
function log(parts, tone = '') {
  const logEl = document.getElementById('log');
  const div = document.createElement('div');
  if (tone) div.className = tone;
  div.append(...(typeof parts === 'string' ? [parts] : parts));
  logLines.push(div.textContent);
  while (logLines.length > 60) logLines.shift();
  logEl.append(div);
  while (logEl.children.length > 7) logEl.firstChild.remove();
}

/** The events that end a cast: their line is the status line's after (aim.js). */
const OUTCOMES = new Set(['caught', 'escaped', 'found', 'empty', 'too-early', 'missed', 'reeled-in']);
/** The cast's outcome as the log said it, for the status line; null until the dice land. */
let outcomeLine = null;

/**
 * The engine's events as the 2D game's log says them (src/ui/log-lines.js `logEvents`, with t()):
 * an event the 2D log says nothing of (the cast going out, a shadow hit) says nothing here.
 */
function report(events) {
  for (const e of events) {
    const n = logLines.length;
    logEvents([e]);
    if (OUTCOMES.has(e.type) && logLines.length > n) outcomeLine = logLines.at(-1);
  }
}

/** The bucket and the bag (bag.js), made further down once the scene is up; null until then. */
let slots = null;

/**
 * An event or a full bucket would ask the player: the prototype answers for them, silently (an
 * event takes its last choice, a minigame is skipped, the new fish goes back). What that brings is
 * still said, in the game's own lines ("You receive: [Shiny pebble]", "You let the [Roach] go.").
 */
function closeEvents() {
  for (let i = 0; i < 20 && state.event; i++) {
    if (state.minigame) {
      state = { ...state, minigame: null, event: null };
      break;
    }
    const slide = openSlide(state);
    if (!slide) break;
    const out = choose(state, slide.choices.at(-1)?.index ?? 0);
    state = out.state;
    report(out.events ?? []);
  }
  if (state.pendingCatch) {
    const out = releaseFish(state, 'new');
    state = out.state;
    report(out.events ?? []);
  }
  setState(state);
  // An event's gift lands in the bag with no flight: the counts and any open window catch up.
  slots?.refresh();
}

{
  const moved = travel(state, 'lake', 'still-water', { force: true });
  state = moved.state;
  report(moved.events);
}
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

/** Each rod's view and bobber band; its words, buttons and aiming are in aim.js (MODES). */
const RODS = {
  'click-scatter': { view: 'close', band: 'close' },
  'tap-release': { view: 'mid', band: 'near' },
  'drag-throw': { view: 'wide', band: 'far' },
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
// The snap's colours: the season's, the bobber's, and every fish's of the spot (their icons').
const snapPalette = [...Object.values(P), ...Object.values(BOBBER_COLOURS), ...(content.locations.lake.spots.find?.((s) => s.id === 'still-water')?.fish ?? []).flatMap((f) => fishColours(f.id))];
const pixels = createPixels(glCanvas, { snap: params.get('snap') !== '0', outline: params.get('outline') !== '0', palette: snapPalette });
const hud = createHud(hudCanvas);
/** The log's room over the bottom of the page, in CSS px: index.html's #log, 36 from the bottom, seven lines of 15 px at 1.25. */
const LOG_ROOM_CSS = 36 + 7 * 19;
// The 2D game's dice over the scene (dice-layer.js), resting above the log's room.
const logTop = () => window.innerHeight - LOG_ROOM_CSS;
const scene = new THREE.Scene();
const scenery = createRng(deriveSeed(SEED, 'scenery'));
const diceLayer = createDiceLayer(() => scenery.next(), logTop);
bindScene({ rollDice: diceLayer.rollDice, clearDice: diceLayer.clear, toClient: diceLayer.toClient, pixelScale: diceLayer.pixelScale });
bindOnScreen((p) => onScreen(toWorld(p)) ?? { x: -100, y: -100 });
const world = buildWorld(scene, scenery, water, { palette: P, summer: SEASON === 'summer' });
const fish = createFish(scene, scenery, { waterTint: P.waterDark });
const bobber = createBobber(scene, scenery, P.glint);
const weather = createWeather(scene, scenery, world, P, fish);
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
function addRing(at, size, ms, colour = P.glint) {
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

// ---------- Casting, striking ----------

/** The line goes out: the engine rolls everything on it now (D63). */
function doCast(opts, now = performance.now()) {
  if (cast.phase !== 'idle') return;
  // Whatever the last dice held back happens now (as the 2D game's apply): the game never waits for them (R7.6).
  finishDice();
  const out = castLine(state, now, { ...opts, bounds: water, extra });
  report(out.events);
  if (out.cast.phase === 'idle') {
    closeEvents();
    return;
  }
  state = out.state;
  cast = out.cast;
  setState(state);
  setCast(cast);
  outcomeLine = null;
  delete document.body.dataset.outcome;
  // One cast in a hundred flies way off (D85): said over where it landed, as the 2D game does.
  if (out.events.some((e) => e.type === 'wild-cast')) {
    const s = onScreen(toWorld(cast.landing));
    if (s) floatText({ text: t('float.wild'), tone: 'wild', at: diceLayer.toClient(s), scale: diceLayer.pixelScale() });
  }
  approached = false;
  fightShown = false;
  startBobber(cast.landing, now);
}

/** Where a prototype mechanic lands: round its aim, from the state's own `scatter` stream (D4, D53). */
function scatterAround(aim, radius, bounds = water) {
  state = tended(state);
  const { dice, commit } = diceFrom(state);
  const landing = scatter(aim, bounds, radius, dice.scatter);
  state = { ...state, streams: commit() };
  return landing;
}

/**
 * Where a prototype mechanic lands when it scatters in metres on the water (aim.js): a round patch
 * of `radiusM` round a world point, drawn from the `scatter` stream in tenths of a metre, then
 * the box pixel under it (the engine's whole pixels).
 */
function scatterOnWater(at, radiusM) {
  const r = Math.max(0, Math.round(radiusM * 10));
  const off = scatterAround({ x: 0, y: 0 }, r, { x0: -r, y0: -r, x1: r, y1: r });
  return toEngine(new THREE.Vector3(at.x + off.x / 10, 0, at.z + off.y / 10));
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
  setState(state);
  setCast(cast);
  const ended = before.phase !== 'done' && cast.phase === 'done';
  // The roll first, then what came of it, when the dice land (D99): src/ui/desk-dice.js, as the 2D game's apply.
  if (!ended) report(out.events);
  if (out.events.some((e) => e.type === 'recast')) {
    approached = false;
    fightShown = false;
    bob.splashAt = -1;
  }
  if (before.phase === 'waiting' && cast.phase === 'bite') {
    bob.splashAt = now;
    addRing(bob.to, 1.6, 900);
  }
  if (before.phase !== 'done' && cast.phase === 'done') {
    doneAt = now;
    const result = cast.outcome.result;
    if (cast.line.kind === 'fish' && (result === 'caught' || result === 'escaped')) fish.settle(result, new THREE.Vector3(PLAYER.x, 0, PLAYER.z - 1), tipOf());
    else fish.release(result === 'too-early');
    // The total over the die in the outcome's colour (index.html, body[data-outcome]): the prototype's touch.
    document.body.dataset.outcome = result;
    const roll = describeRoll();
    const bobberAt = shownBobber && { x: shownBobber.x + shownBobber.w / 2, y: shownBobber.y };
    const reveal = () => {
      if (roll) log(roll, 'roll');
      report(out.events);
      if (result === 'missed' && !out.events.some((e) => e.type === 'missed')) report([{ type: 'missed', fish: cast.line.kind === 'fish' ? cast.line.fish : null }]);
      // A thing found flies from the bobber to the bag, where it came up (the 2D game's flight, from the landing).
      for (const e of out.events) if (e.type === 'found' && !e.alt) fly({ kind: 'item', id: e.item }, content.items[e.item]?.rarity, bobberAt);
      closeEvents();
    };
    // A caught fish flies to the bucket once it has been lifted out (fish.js), from where it was last seen.
    const caught = out.events.find((e) => e.type === 'caught');
    if (caught) liftFlight = { thing: { kind: 'fish', id: caught.fish.species }, rarity: caught.fish.rarity, at: now, last: null, seen: false, fallback: bobberAt };
    if (roll) rollDice(cast.outcome.rolls[0], reveal, () => {});
    else reveal();
  }
}

// ---------- The catch flies to the bucket, a find to the bag ----------

// The log stops short of the bucket and bag's column, a little gap between.
slots = createSlots((width) => (document.getElementById('log').style.right = `${Math.ceil(width + 8)}px`), () => state);
const { bag, bucket } = slots;
/** A caught fish waiting to fly to the bucket once its lift is done (frame()). */
let liftFlight = null;
/** How long after the catch a fish flies anyway, if its lift was never seen on screen, in ms. */
const LIFT_FLIGHT_LATEST_MS = 1600;
/** How long src/ui/flight.js's icon takes from its pop to the slot (its POP_MS + FLIGHT_MS), when the slot hops. */
const FLIGHT_LANDS_MS = 900;

/**
 * A fish's icon flies to the bucket, an item's to the bag, from a point on the render
 * (src/ui/flight.js, the game's own icon at whole device pixels, edged in its rarity colour), as the
 * 2D game's (src/main.js); the slot hops and counts as it lands.
 * @param {{ kind: 'fish' | 'item', id: string }} thing
 * @param {string | undefined} rarity
 * @param {{ x: number, y: number } | null} from  Render pixels.
 */
function fly(thing, rarity, from) {
  const at = from ?? { x: pixels.size.w / 2, y: pixels.size.h / 2 };
  const slot = thing.kind === 'fish' ? bucket : bag;
  flyIcon({ icon: iconName(thing), rarity: rarity ?? 'common', from: diceLayer.toClient(at), to: slot.el, scale: diceLayer.pixelScale() });
  flights++;
  setTimeout(() => slot.land(), FLIGHT_LANDS_MS);
}
let flights = 0;

/** Each frame: the lifted fish's mouth while on screen; it flies when it leaves the screen or the lift ends. */
function followLift(now) {
  if (!liftFlight) return;
  const m = fish.liftedAt;
  const { w, h, cssW } = pixels.size;
  // Clear of the screen's edges and of the rod buttons along the top.
  const edge = 6;
  const top = Math.round((64 * w) / cssW);
  if (m) {
    liftFlight.seen = true;
    const s = onScreen(m);
    if (s && s.x >= edge && s.x < w - edge && s.y >= top && s.y < h - edge) {
      liftFlight.last = s;
      return;
    }
    if (!liftFlight.last) return;
  } else if (!liftFlight.seen && now - liftFlight.at < LIFT_FLIGHT_LATEST_MS) return;
  const f = liftFlight;
  liftFlight = null;
  fly(f.thing, f.rarity, f.last ?? f.fallback);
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

// ---------- Input: the rods' aiming, in aim.js ----------

const ray = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Where on the pond's water a pointer (as NDC) is, or null (sky, bank). */
function waterUnder(ndc) {
  ray.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  if (pondDistance(hit.x, hit.z) > 0.97) return null;
  return hit;
}

const aim = createAim({
  input: hudCanvas,
  size: () => pixels.size,
  rod: () => rod,
  view: () => RODS[rod].view,
  cast: () => cast,
  lineOut,
  ready: () => cast.phase === 'idle' && camTween >= 1,
  water,
  waterUnder,
  onScreen: (v) => onScreen(v),
  tip: () => tipOf(),
  castScatter,
  castAim: (at) => doCast({ aim: at }),
  castLanding: (landing) => doCast({ landing }),
  scatterOnWater,
  strike,
  giveUp,
  bobberBox: () => hud.bobberBox,
  onBobber: (x, y) => hud.onBobber(x, y),
  setRod: (id) => setRod(id),
  log,
  // The status line after the outcome: the outcome's own line, once the dice have landed.
  lastLog: () => outcomeLine ?? '',
  // The engine's wind now (0 none to 5 extreme): the swing's pace (aim.js SWING_WIND_MS).
  wind: () => state.weather?.wind ?? 0,
});

// ---------- Rods ----------

function setRod(id, instant = false) {
  if (!RODS[id] || lineOut() || aim.holding) return;
  rod = id;
  aim.rodChanged(id);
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
  diceLayer.resize(size);
  aim.resize(size);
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

/**
 * The bobber's strike area: a square centred on its float, BOBBER_HIT_SCALE times its height on
 * the screen across, never less than BOBBER_HIT_MIN_CSS CSS px (touch) or BOBBER_HIT_MIN_CSS_MOUSE
 * (a mouse), so a small far bobber is still easy to tap (the owner, 2026-12-19: a more generous,
 * square hit area). 1.8 reaches past the quill's tip above the float.
 */
const BOBBER_HIT_SCALE = 1.8;
/** The strike square's least side on a touch screen, in CSS px (a fingertip and some). */
const BOBBER_HIT_MIN_CSS = 56;
/** The strike square's least side with a mouse, in CSS px. */
const BOBBER_HIT_MIN_CSS_MOUSE = 36;
const MOUSE_ONLY = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;
/** The share of the bobber's height above the waterline (models.js PROFILE). */
const ABOVE_WATER = (BOBBER_SIZE.h + BOBBER_SIZE.bottom - BOBBER_WATERLINE) / BOBBER_SIZE.h;
/** Where the bobber was last drawn (its own box, render pixels), for the checks. */
let shownBobber = null;

/** The strike square round the float at screen point s, for a bobber bh render pixels tall. */
function bobberHit(s, bh) {
  const { w, cssW } = pixels.size;
  const cssPerPx = cssW / w;
  const min = Math.ceil((MOUSE_ONLY ? BOBBER_HIT_MIN_CSS_MOUSE : BOBBER_HIT_MIN_CSS) / cssPerPx);
  const side = Math.max(min, Math.round(bh * BOBBER_HIT_SCALE));
  // The float's middle: a little under the waterline point.
  const cy = s.y + Math.round(bh * 0.04);
  return { x: s.x - Math.floor(side / 2), y: cy - Math.floor(side / 2), w: side, h: side };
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
      bob.splashAt = now;
      addRing(bob.to, 1.8, 900);
    }
    if (cast.phase !== 'done' || pausing()) apply(tick(state, cast, now), now);
    // The dice's own clock: the log's lines when they land, the end of the show when they go.
    updateDice(now);
    // In, a moment after the outcome.
    if (cast.phase === 'done' && !pausing() && now - doneAt > 1000) {
      updateDice(now);
      cast = { phase: 'idle' };
      setCast(cast);
      bob.shown = false;
      syncFish();
    }
  }

  // The water's own life: a fish rising now and then (cosmetic, the scenery stream).
  if (now > nextRise) {
    nextRise = now + 900 + scenery.next() * 2600;
    const a = scenery.next() * Math.PI * 2;
    const r = Math.sqrt(scenery.next()) * 0.85;
    addRing(new THREE.Vector3(Math.cos(a) * 30 * r, 0, -24 + Math.sin(a) * 25 * r), 0.8 + scenery.next(), 1800, P.waterSheen);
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
  fish.update(dt, secs, biting, camera.position, { phase: cast.phase, now, fightAt: cast.fightAt });
  weather.update(dt, secs, state, camera);
  // The bobber as a model (bobber.js): its pose, the line, its strike area.
  const bobbed = bobber.update(now, dt, bob, {
    phase: cast.phase,
    fightAt: cast.fightAt,
    pausing: pausing(),
    band: RODS[rod].band,
    camera,
    renderH: pixels.size.h,
    wind: ENV.wind.value,
    windDir: ENV.windDir.value,
    lastPoke: fish.lastPoke,
    secs,
    fishPos: fish.actorPos,
    lifted: fish.liftedAt,
    tip: tipOf(),
  });

  pixels.render(scene, camera, look, { waterMat: world.waterMat, hideInMirror: [world.water, fish.group, world.spray, ...weather.hideInMirror, ...bobber.hideInMirror] });

  followLift(now);
  diceLayer.update(now);

  // The overlay: the bobber, the line, the aids.
  const f = { bobber: null, tip: null, hand: null, box: null };
  if (RODS[rod].view !== 'close') {
    f.tip = onScreen(tipOf());
    f.hand = onScreen(hand());
  } else {
    f.tip = onScreen(tipOf()) ?? { x: pixels.size.w + 20, y: -40 };
  }
  if (bob.shown) {
    const { landed } = bobberWorld(now);
    // The line, and the strike area: a square round where the bobber floats (bobberHit).
    if (bobbed.line) f.line = bobbed.line.map(onScreen).filter(Boolean);
    const s = bobbed.anchor && onScreen(landed ? bobbed.anchor : bobberWorld(now).p);
    if (s) {
      const bh = bobbed.px;
      const bw = Math.max(1, Math.round((bh * BOBBER_SIZE.w) / BOBBER_SIZE.h));
      shownBobber = { x: s.x - Math.floor(bw / 2), y: s.y - Math.round(bh * ABOVE_WATER), w: bw, h: bh };
      f.hit = bobberHit(s, bh);
    } else shownBobber = null;
    if (landed && bob.splashAt === -1 && !bob.ringed) {
      addRing(bob.to, 1.2, 800);
    }
    bob.ringed = landed;
  } else bob.ringed = false;
  if (showBox) f.box = boxPts.map(onScreen).filter(Boolean);
  hud.draw(f);
  // The aiming aids, the bobber's brackets, the status line: over the bobber (aim.js).
  aim.draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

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
  /** The aiming's state (aim.js): the press in progress, the status line, the first-time card. */
  get aim() {
    return aim.debug;
  },
  setRod,
  /** The strike square's middle in CSS pixels, the bobber's own size (w, h) and the square's side, or null. */
  bobberClient() {
    const b = hud.bobberBox;
    if (!b || !shownBobber) return null;
    const r = hudCanvas.getBoundingClientRect();
    const { w, h } = pixels.size;
    return {
      x: r.left + ((b.x + b.w / 2) / w) * r.width,
      y: r.top + ((b.y + b.h / 2) / h) * r.height,
      w: (shownBobber.w / w) * r.width,
      h: (shownBobber.h / h) * r.height,
      hit: (b.w / w) * r.width,
    };
  },
  /** An engine water point in CSS pixels. */
  engineClient(x, y) {
    const s = onScreen(toWorld({ x, y }));
    if (!s) return null;
    const r = hudCanvas.getBoundingClientRect();
    const { w, h } = pixels.size;
    return { x: r.left + ((s.x + 0.5) / w) * r.width, y: r.top + ((s.y + 0.5) / h) * r.height };
  },
  /** How many icons have flown, and how many have landed in the bucket (fish) and the bag (things). */
  get flights() {
    return flights;
  },
  get bucketCount() {
    return bucket.count;
  },
  get bagCount() {
    return bag.count;
  },
  fishShown: () => fish.count,
  pixelScale: () => pixels.size.scale,
};
document.body.dataset.ready = '1';
