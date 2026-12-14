// @ts-check
// cat-petting (8.9, D252): the old cat asleep on the rug by the inn's fire, in a close-up of its own, petted by
// holding and dragging: back-and-forth scritches on the cheeks, chin and behind the ears, long slow strokes along
// the back (or the belly, where it shows) with the fur, circles on the belly. Good petting fills a hidden meter;
// about 20 seconds of it gives the buff "Warm and Calm". There is no losing in the feel of it: the run never ends by
// itself, only the Leave button (or Escape) ends it, `won` once the meter has filled, `lost` before. Ported from
// the owner's prototype (`prototypes/cat-petting/`, approved 2026-12-12) with its numbers and its order of draws
// kept, so a seed plays the same visit in both. Only a seed is rolled when the choice is taken (`rollMinigame`,
// src/engine/minigames.js); the run draws the pose and its chatter from it. Its drawing is
// src/scene/cat-petting.js.
//
// Input differs from the other games on purpose (the prototype's spec): a press starts a touch (`tap` with a
// point), the pointer's moves are `move` (down false: a mouse hovering, so the hand still shows), letting go is
// `release`, and `leave` ends the run. Space only starts it.
//
// Nothing here reads a clock (D7): a run moves on by the time gone by. `catPetting` is the game's rules in the
// shape every minigame has (D235).
//
// Trap: Nothing that decides a win may draw from Math.random or the scenery stream: the run draws from its seed,
//   carried in the run (`CatRun.rand`).
// Trap: `PURRS` and `MEHS` are how many lines the chatter has (`minigame.cat-petting.purr-1`…, src/strings.js): a
//   draw picks one by that count, so changing it changes which line a seed says, never anything else.

import { createRng, deriveSeed } from '../rng.js';
import { diceFor } from '../dice.js';
import { clockOf } from './time.js';

/** @typedef {import('./minigames.js').MinigameRules} MinigameRules */

/**
 * The old cat's petting (8.9), in the play area's pixels (256 × 256) and seconds: the prototype's KNOBS, the same
 * keys and numbers. @knob
 */
export const CAT_PETTING = {
  /** Seconds of good petting to fill the hidden meter and give the buff. The owner's: "around 20 seconds". */
  fill: 20,
  /** After a good movement, the meter keeps filling this long, seconds, so a short pause mid-stroke still counts. Claude's guess. */
  grace: 0.3,
  /** Extra pixels around every spot that still count as on it: fingers are fat. Claude's guess. */
  margin: 4,
  /** How far either side of a stroke path still counts, times the path's own width. The owner asked for more room; the value Claude's guess. */
  reach: 1.6,
  /** Slowest a stroke may go, pixels a second: slower is just resting the hand. The owner: was too slow; the value Claude's guess. */
  strokeMin: 8,
  /** Fastest a stroke may go, pixels a second: faster is rubbing, not stroking. The owner: was too slow at 150; the value Claude's guess. */
  strokeMax: 320,
  /** How close to the fur's direction a stroke must go: 1 exactly along it, 0 anything within a right angle. Claude's guess. */
  strokeAlign: 0.25,
  /** Pixels a stroke must run along the fur before it counts, so it is long, not a dab. A wrong move takes off what it went. Claude's guess. */
  strokeLen: 8,
  /** Circles on the belly: radians the finger must turn within circleWindow, one way round (6.3 is a full circle). Claude's guess. */
  circleTurn: 4,
  /** Seconds a circle's turning is counted over. Claude's guess. */
  circleWindow: 1.2,
  /** A scritch turns back after at least this many pixels one way. Claude's guess. */
  scritchAmp: 2,
  /** Turns back within scritchWindow seconds that make a scritch. Claude's guess. */
  scritchTurns: 3,
  /** Seconds the turns of a scritch are counted over. Claude's guess. */
  scritchWindow: 1,
  /** While petting well, chances a second of a purr line. The owner: less often than 0.9; the value Claude's guess. */
  purrChance: 0.35,
  /** Fewest seconds between two chatter lines. The owner: less often than 1.6; the value Claude's guess. */
  chatterGap: 4,
  /** Seconds of touching without petting well before the cat may say "meh". Claude's guess. */
  mehAfter: 1.5,
  /** While touching badly, chances a second of a "meh" line. Claude's guess. */
  mehChance: 0.25,
  /** Seconds with no touch before Z z z starts. Claude's guess. */
  zzzAfter: 4,
  /** Seconds between two Z z z. Claude's guess. */
  zzzEvery: 3.5,
  /** Seconds the cat shows it likes it (eyes squeezed, tail tip curled) after good petting. Claude's guess. */
  pleased: 0.8,
  /** Seconds a breath takes, in and out. Claude's guess: a sleeping cat breathes about 20 to 30 times a minute. */
  breath: 2.6,
  /** Seconds a sparkle lasts. Claude's guess. */
  sparkleLife: 0.5,
  /** Fewest seconds between two sparkles. Claude's guess. */
  sparkleGap: 0.07,
};

/** How many purr lines and "meh" lines the cat has (`minigame.cat-petting.purr-1`…, `meh-1`…). */
export const PURRS = 7;
export const MEHS = 3;

/**
 * @typedef {{ kind: 'scritch', name: string, e: number[] }
 *   | { kind: 'stroke', name: string, path: number[][], w: number, circles?: boolean }} CatSpot  A scritch spot is
 *   an ellipse [cx, cy, rx, ry]; a stroke spot a path from head to tail (the fur's direction) and how far either side
 *   counts.
 * @typedef {{ id: string, head: number[], spots: CatSpot[] }} CatPose
 * @typedef {{ x: number, y: number, t: number, spot: number, along: number, sweep: number, sign: number,
 *   turns: number[], heading: number | null, spins: number[][] }} CatTouch  A finger down, and what it has done.
 * @typedef {{ id: number, kind: 'sparkle' | 'buff' | 'line' | 'purr' | 'meh' | 'zzz', x: number, y: number,
 *   at: number, line?: number }} CatFx  What the page shows once.
 * @typedef {{ rand: number, clock: number, started: boolean, over: 'won' | 'lost' | null, pose: number,
 *   meter: number, buffed: boolean, goodUntil: number, pleasedUntil: number, badSince: number, lastChatter: number,
 *   lastTouch: number, lastZzz: number, lastSparkle: number, hand: { x: number, y: number, down: boolean, seen: boolean },
 *   touch: CatTouch | null, fx: CatFx[], ids: number, lighting: 'day' | 'night' }} CatRun
 */

/**
 * The four poses (the owner's photos): where the spots are, in play-area pixels. `head` is where chatter comes
 * from. All of it the prototype's, drawn to match its art (src/scene/cat-petting-art.js).
 * @type {CatPose[]}
 */
export const POSES = [
  {
    id: 'curled', // curled tight, face tucked under a paw (photo 1): no chin
    head: [200, 100],
    spots: [
      { kind: 'scritch', name: 'behind the ears', e: [218, 124, 14, 8] },
      { kind: 'scritch', name: 'cheek', e: [230, 170, 10, 8] },
      { kind: 'stroke', name: 'back', path: [[196, 104], [160, 88], [120, 88], [80, 100], [52, 124]], w: 14 },
    ],
  },
  {
    id: 'loaf', // curled loaf, head resting at the front (photo 2): no chin
    head: [90, 70],
    spots: [
      { kind: 'scritch', name: 'behind the ears', e: [92, 92, 30, 8] },
      { kind: 'scritch', name: 'cheek', e: [48, 146, 10, 8] },
      { kind: 'scritch', name: 'cheek', e: [134, 146, 10, 8] },
      { kind: 'stroke', name: 'back', path: [[140, 76], [180, 70], [220, 90], [240, 130], [236, 170]], w: 16 },
    ],
  },
  {
    id: 'rolling', // on its back, paws up, face showing, chin towards the chest (photo 3): no back
    head: [218, 120],
    spots: [
      { kind: 'scritch', name: 'chin', e: [190, 166, 8, 10] },
      { kind: 'scritch', name: 'cheek', e: [204, 148, 8, 6] },
      { kind: 'scritch', name: 'cheek', e: [204, 186, 8, 6] },
      { kind: 'scritch', name: 'behind the ears', e: [240, 166, 8, 18] },
      { kind: 'stroke', name: 'belly', circles: true, path: [[170, 128], [130, 124], [90, 126], [48, 138]], w: 18 },
    ],
  },
  {
    id: 'side', // stretched out on its side, head on the left (the old cat's own photo): legs and belly towards us
    head: [30, 92],
    spots: [
      { kind: 'scritch', name: 'behind the ears', e: [38, 114, 14, 8] },
      { kind: 'scritch', name: 'cheek', e: [22, 144, 9, 7] },
      { kind: 'scritch', name: 'chin', e: [24, 158, 9, 6] },
      { kind: 'stroke', name: 'back', path: [[60, 104], [100, 96], [140, 96], [180, 108], [204, 118]], w: 14 },
      { kind: 'stroke', name: 'belly', circles: true, path: [[96, 158], [128, 164], [164, 160]], w: 12 },
    ],
  },
];

/** Draws the next number in [0, 1) from the run's stream. Changes the run. @param {CatRun} run */
function draw(run) {
  const rng = createRng(run.rand);
  const v = rng.next();
  run.rand = rng.state;
  return v;
}

/** A d4 from the run's stream: which pose the cat is in. @param {CatRun} run */
function rollD4(run) {
  const rng = createRng(run.rand);
  const v = diceFor(rng).roll4();
  run.rand = rng.state;
  return v;
}

/** Something for the page to show once. Changes the run. @param {CatRun} run @param {Omit<CatFx, 'id' | 'at'>} fx */
function show(run, fx) {
  run.fx.push({ ...fx, id: ++run.ids, at: run.clock });
}

/** How long an effect stays in run.fx, seconds. */
const FX_LIFE = 1.2;

/**
 * A new visit, waiting for the first touch.
 * @param {number} seed
 * @param {'day' | 'night'} [lighting]  The hearth's lighting (the game's time of day); looks only.
 * @returns {CatRun}
 */
export function catStart(seed, lighting = 'night') {
  /** @type {CatRun} */
  const run = {
    rand: deriveSeed(seed, 'cat-petting'),
    clock: 0,
    started: false,
    over: null,
    pose: 0,
    meter: 0,
    buffed: false,
    goodUntil: -1,
    pleasedUntil: -1,
    badSince: -1,
    lastChatter: -9,
    lastTouch: 0,
    lastZzz: -99,
    lastSparkle: -9,
    hand: { x: 128, y: 128, down: false, seen: false },
    touch: null,
    fx: [],
    ids: 0,
    lighting,
  };
  run.pose = rollD4(run) - 1;
  return run;
}

/**
 * The nearest point of a path to p: { d, dir } with dir the unit direction of that segment, head to tail.
 * @param {number[][]} path @param {{ x: number, y: number }} p
 */
function nearPath(path, p) {
  let best = { d: Infinity, dir: { x: 1, y: 0 } };
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * vx + (p.y - ay) * vy) / len2));
    const d = Math.hypot(ax + vx * t - p.x, ay + vy * t - p.y);
    if (d < best.d) best = { d, dir: { x: vx / Math.sqrt(len2), y: vy / Math.sqrt(len2) } };
  }
  return best;
}

/**
 * Which spot of the pose a point is on, or -1. Scritch spots win where they overlap a stroke.
 * @param {CatRun} run @param {{ x: number, y: number }} p
 */
export function catSpotAt(run, p) {
  const spots = POSES[run.pose].spots;
  const m = CAT_PETTING.margin;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (s.kind !== 'scritch') continue;
    const [cx, cy, rx, ry] = s.e;
    if (((p.x - cx) / (rx + m)) ** 2 + ((p.y - cy) / (ry + m)) ** 2 <= 1) return i;
  }
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (s.kind === 'stroke' && nearPath(s.path, p).d <= s.w * CAT_PETTING.reach + m) return i;
  }
  return -1;
}

/** @param {CatRun} run @param {{ x: number, y: number }} p @returns {CatTouch} */
function newTouch(run, p) {
  return { x: p.x, y: p.y, t: run.clock, spot: catSpotAt(run, p), along: 0, sweep: 0, sign: 0, turns: [], heading: null, spins: [] };
}

/**
 * A finger or button goes down at a point; the first one also starts the run.
 * @param {CatRun} run @param {{ x: number, y: number }} point
 */
export function catPress(run, point) {
  if (run.over) return run;
  const next = structuredClone(run);
  next.started = true;
  next.hand = { x: point.x, y: point.y, down: true, seen: true };
  next.touch = newTouch(next, point);
  next.lastTouch = next.clock;
  return next;
}

/** The finger or button comes up. @param {CatRun} run */
export function catRelease(run) {
  if (!run.touch && !run.hand.down) return run;
  const next = structuredClone(run);
  next.touch = null;
  next.hand.down = false;
  next.badSince = -1;
  return next;
}

/** Space starts the run and does nothing else. @param {CatRun} run */
export function catTap(run) {
  if (run.started || run.over) return run;
  return { ...structuredClone(run), started: true };
}

/** The Leave button: the run is over, won if the buff was given, else lost. @param {CatRun} run @returns {CatRun} */
export function catLeave(run) {
  if (run.over) return run;
  return { ...structuredClone(run), over: run.buffed ? 'won' : 'lost', touch: null };
}

/** Good petting just now: fill the meter for a little while, show it. Changes the run. @param {CatRun} run @param {{ x: number, y: number }} p */
function good(run, p) {
  run.goodUntil = run.clock + CAT_PETTING.grace;
  run.pleasedUntil = run.clock + CAT_PETTING.pleased;
  run.badSince = -1;
  if (run.clock - run.lastSparkle >= CAT_PETTING.sparkleGap) {
    run.lastSparkle = run.clock;
    show(run, { kind: 'sparkle', x: p.x, y: p.y });
  }
}

/**
 * The pointer moved; down false is a mouse hovering.
 * @param {CatRun} run @param {{ x: number, y: number }} point @param {boolean} down
 */
export function catMove(run, point, down) {
  if (run.over) return run;
  const next = structuredClone(run);
  next.hand = { x: point.x, y: point.y, down: !!down && !!next.touch, seen: true };
  const touch = next.touch;
  if (!touch || !down) return next;
  next.lastTouch = next.clock;
  const dt = next.clock - touch.t;
  const dx = point.x - touch.x;
  const dy = point.y - touch.y;
  const dist = Math.hypot(dx, dy);
  // Several moves can come between two steps: wait until time has passed and the pointer has gone a pixel.
  if (dt <= 0 || dist < 1) return next;
  const spot = catSpotAt(next, point);
  if (spot !== touch.spot) {
    next.touch = newTouch(next, point);
    return next;
  }
  touch.x = point.x;
  touch.y = point.y;
  touch.t = next.clock;
  if (spot < 0) return next;
  const s = POSES[next.pose].spots[spot];
  if (s.kind === 'stroke') {
    const { dir } = nearPath(s.path, point);
    const along = (dx * dir.x + dy * dir.y) / dist;
    const speed = dist / dt;
    if (along >= CAT_PETTING.strokeAlign && speed >= CAT_PETTING.strokeMin && speed <= CAT_PETTING.strokeMax) touch.along += dist;
    else touch.along = Math.max(0, touch.along - dist);
    let circling = false;
    if (s.circles) {
      // Circles on the belly (the owner's): how far the finger's heading has turned lately, one way round.
      const heading = Math.atan2(dy, dx);
      if (touch.heading !== null) {
        let turn = heading - touch.heading;
        if (turn > Math.PI) turn -= 2 * Math.PI;
        if (turn < -Math.PI) turn += 2 * Math.PI;
        touch.spins.push([next.clock, turn]);
      }
      touch.heading = heading;
      touch.spins = touch.spins.filter(([t]) => next.clock - t <= CAT_PETTING.circleWindow);
      circling = Math.abs(touch.spins.reduce((sum, [, turn]) => sum + turn, 0)) >= CAT_PETTING.circleTurn;
    }
    if (touch.along >= CAT_PETTING.strokeLen || circling) good(next, point);
  } else {
    // A scritch: back and forth along whichever way the finger mostly goes.
    const way = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    const sign = Math.sign(way);
    if (touch.sign && sign !== touch.sign && Math.abs(touch.sweep) >= CAT_PETTING.scritchAmp) {
      touch.turns.push(next.clock);
      touch.sweep = 0;
    }
    if (sign !== touch.sign) touch.sweep = 0;
    touch.sign = sign;
    touch.sweep += Math.abs(way);
    touch.turns = touch.turns.filter((t) => next.clock - t <= CAT_PETTING.scritchWindow);
    if (touch.turns.length >= CAT_PETTING.scritchTurns) good(next, point);
  }
  return next;
}

/**
 * The run moved on by dt seconds (at most 1/120 at a time).
 * @param {CatRun} run @param {number} dt
 */
export function catStep(run, dt) {
  if (!run.started || run.over) return run;
  const next = structuredClone(run);
  next.clock += dt;
  next.fx = next.fx.filter((f) => next.clock - f.at < Math.max(FX_LIFE, CAT_PETTING.sparkleLife));
  const [hx, hy] = POSES[next.pose].head;
  const petting = next.touch && next.clock <= next.goodUntil;
  if (petting) {
    next.meter += dt;
    if (!next.buffed && next.meter >= CAT_PETTING.fill) {
      next.buffed = true;
      next.lastChatter = next.clock;
      show(next, { kind: 'buff', x: 128, y: 40 });
      show(next, { kind: 'line', x: hx, y: hy - 12 });
    } else if (next.clock - next.lastChatter >= CAT_PETTING.chatterGap && draw(next) < CAT_PETTING.purrChance * dt) {
      next.lastChatter = next.clock;
      show(next, { kind: 'purr', x: hx, y: hy - 8, line: Math.floor(draw(next) * PURRS) });
    }
  } else if (next.touch) {
    if (next.badSince < 0) next.badSince = next.clock;
    if (next.clock - next.badSince >= CAT_PETTING.mehAfter && next.clock - next.lastChatter >= CAT_PETTING.chatterGap * 2 && draw(next) < CAT_PETTING.mehChance * dt) {
      next.lastChatter = next.clock;
      show(next, { kind: 'meh', x: hx, y: hy - 8, line: Math.floor(draw(next) * MEHS) });
    }
  } else if (next.clock - next.lastTouch >= CAT_PETTING.zzzAfter && next.clock - next.lastZzz >= CAT_PETTING.zzzEvery) {
    next.lastZzz = next.clock;
    show(next, { kind: 'zzz', x: hx + 6, y: hy - 6 });
  }
  return next;
}

/**
 * The hearth's lighting for the time of day (the prototype's spec, the owner's): night at night and in the evening,
 * day otherwise, dawn too ("the townsfolk are morning people").
 * @param {{ time: number, firstWeekday?: number }} state
 * @returns {'day' | 'night'}
 */
export function catLighting(state) {
  const part = clockOf(state).partOfDay;
  return part === 'night' || part === 'evening' ? 'night' : 'day';
}

/**
 * cat-petting's rules in every minigame's shape (D235), with the two words only it has: `move`, the pointer's moves,
 * and `leave`, the Leave button. A press with a point is a touch; a key (null) only starts the run.
 * @type {MinigameRules}
 */
export const catPetting = {
  start: (game, _view, setup) => catStart(game.seed ?? 1, setup.lighting ?? 'night'),
  tap: (run, point) => (point ? catPress(run, point) : catTap(run)),
  release: (run) => catRelease(run),
  step: (run, dt) => catStep(run, dt),
  status: (run) => run.over ?? (run.started ? 'playing' : 'waiting'),
  setup: (state) => ({ lighting: catLighting(state) }),
  // The pointer gone from the scene (a mouse leaving it): the touch ends and the hand hides.
  move: (run, point, down) => (point ? catMove(run, point, down) : { ...catRelease(run), hand: { ...run.hand, seen: false, down: false } }),
  leave: (run) => catLeave(run),
};
