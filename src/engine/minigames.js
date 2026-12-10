// @ts-check
// Minigames (14.1, D206; D209 for fish-bombs): small games an event switches to, the player not knowing
// one is coming. A choice's `play:` (tools/event-text.mjs) starts one: what is
// rolled for it is rolled then, from the `minigames` stream, and kept in
// `state.minigame` (D4, D53); the page plays it in real time and hands the
// result to `finishMinigame` (src/engine/events.js), which goes on to the
// choice's arrow on a win and its `else` slide on a loss. The dive (D128) is
// the model: its own view, everything rolled when it starts, and a reload
// mid-game ends it, here as a loss.
//
// Each game's physics are plain functions of the time gone by, never a clock
// (D7), so the tests play a whole run in a few lines.
//
// fish-swim: a fish that can't swim, side on under the water. It sinks; a tap,
// a click or Space kicks it up. Obstacles come from the right, each with a gap:
// touch one, or the bottom, and it's lost; through all of them, it's won. Pure
// skill: the dice set where the gaps fall, the player's hands do the rest.
//
// fish-bombs (14.3, D209): the water devil, drawn on the scene over the spot.
// He stands on the water and lobs exploding fish at the player, the bottom
// edge; a tap on a fish throws it back, on a d20 that gets harder the higher
// the fish is. Three hearts each. Only a seed is rolled when the choice is
// taken; the run draws everything else from it, in order (`draw`), so the same
// seed and the same taps play the same game.
//
// fish-race (14.4, D234): a one-button race against a rival fish, seen from above, in a view of its
// own. Its rules are src/engine/fish-race.js's (they read content, which tools/event-text.mjs, importing
// this file, must not); here only its name and its roll: one seed, as fish-bombs', from which the course
// is built. `play: fish-race … again` races the last course again: the seed kept in `lastMinigame`.
//
// Trap: Nothing that decides a win may draw from Math.random or the scenery stream: the gaps and
//   fish-bombs' seed are rolled in `rollMinigame`, from the `minigames` stream, when the choice is
//   taken; fish-bombs draws the rest from its seed, carried in the run (`BombRun.rand`).

import { createRng } from '../rng.js';
import { diceFor } from '../dice.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/** The games there are, by the name a `play:` gives. */
export const MINIGAMES = ['fish-swim', 'fish-bombs', 'fish-race'];

/**
 * The fish that can't swim (14.1), in the play area's pixels and seconds. A
 * placeholder feel, for the owner to tune by hand. @knob
 */
export const FISH_SWIM = {
  /** Where the fish stays across, from the left. */
  x: 64,
  /** The water's top: the fish can't leave it. */
  top: 24,
  /** The bottom: touching it loses. */
  bottom: 232,
  /** Pulling down, pixels a second each second. */
  gravity: 300,
  /** A kick's speed upwards, pixels a second. */
  kick: 120,
  /** The fastest it sinks, pixels a second. */
  sink: 170,
  /** How many obstacles to get through. */
  count: 8,
  /** How wide each obstacle is. */
  width: 14,
  /** How far apart they are, left edge to left edge. */
  spacing: 92,
  /** How fast they come, pixels a second. */
  speed: 52,
  /** The gap in each to swim through, pixels high. */
  gap: 70,
  /** How far the first is from the right edge when it starts. */
  lead: 40,
  /** Half the fish's box across: smaller than its picture, to forgive a pixel's touch. */
  halfW: 6,
  /** Half the fish's box down, as halfW. */
  halfH: 3,
};

/**
 * @typedef {{ game: string, species: string | null, gaps: number[], seed?: number, setup?: Record<string, any> | null,
 *   win: string, lose: string, moved: boolean }} Minigame  One under way (14.1): what was rolled for it (fish-swim's
 *   gaps, fish-bombs' and fish-race's seed), what the event set for it (fish-race's course and rival, D234), and
 *   where the event goes after.
 * @typedef {{ t: number, y: number, vy: number, started: boolean, over: 'won' | 'lost' | null }} SwimRun  A run of
 *   fish-swim on the page: the time since the first kick, the fish's height and speed.
 */

/**
 * What a game rolls when it starts, from the `minigames` stream.
 * @param {string} game
 * @param {Dice} dice  The `minigames` stream.
 * @returns {{ gaps: number[], seed?: number }}
 */
export function rollMinigame(game, dice) {
  // fish-bombs (14.3): one seed, everything else drawn from it as the run goes.
  // fish-race (14.4) the same: the course is built from the seed.
  if (game === 'fish-bombs' || game === 'fish-race') return { gaps: [], seed: dice.getRandomNumber(1, 0xffffffff) };
  if (game !== 'fish-swim') return { gaps: [] };
  const s = FISH_SWIM;
  // The middle of each gap, with room above and below it.
  const lo = s.top + s.gap / 2 + 8;
  const hi = s.bottom - s.gap / 2 - 8;
  return { gaps: Array.from({ length: s.count }, () => dice.getRandomNumber(lo, hi)) };
}

/** A new run of fish-swim: the fish in the middle, waiting for the first kick. @returns {SwimRun} */
export function swimStart() {
  return { t: 0, y: Math.round((FISH_SWIM.top + FISH_SWIM.bottom) / 2), vy: 0, started: false, over: null };
}

/**
 * A kick upwards; the first one starts the run.
 * @param {SwimRun} run
 * @returns {SwimRun}
 */
export function swimKick(run) {
  if (run.over) return run;
  return { ...run, started: true, vy: -FISH_SWIM.kick };
}

/**
 * Where obstacle `i` is across, its left edge, at time `t`.
 * @param {number} i @param {number} t
 */
export function obstacleX(i, t) {
  const s = FISH_SWIM;
  return 256 + s.lead + i * s.spacing - s.speed * t;
}

/**
 * The run moves on by `dt` seconds: the fish sinks or rises, the obstacles
 * come on, and it is lost on touching one or the bottom, won once the last is
 * behind it. Nothing moves before the first kick.
 * @param {SwimRun} run
 * @param {number[]} gaps  The middle of each obstacle's gap (`rollMinigame`).
 * @param {number} dt  Seconds.
 * @returns {SwimRun}
 */
export function swimStep(run, gaps, dt) {
  if (run.over || !run.started) return run;
  const s = FISH_SWIM;
  const t = run.t + dt;
  const vy = Math.min(s.sink, run.vy + s.gravity * dt);
  let y = run.y + vy * dt;
  // The surface holds it under; the bottom loses it.
  if (y - s.halfH < s.top) y = s.top + s.halfH;
  if (y + s.halfH >= s.bottom) return { t, y: s.bottom - s.halfH, vy: 0, started: true, over: 'lost' };
  for (let i = 0; i < gaps.length; i++) {
    const x0 = obstacleX(i, t);
    if (x0 > s.x + s.halfW || x0 + s.width < s.x - s.halfW) continue;
    if (y - s.halfH < gaps[i] - s.gap / 2 || y + s.halfH > gaps[i] + s.gap / 2) return { t, y, vy, started: true, over: 'lost' };
  }
  const last = obstacleX(gaps.length - 1, t);
  return { t, y, vy, started: true, over: last + s.width < s.x - s.halfW ? 'won' : null };
}

// ---------- fish-bombs: the water devil (14.3) ----------

/**
 * The water devil's game (14.3), in the play area's pixels and seconds. The
 * owner's stand-alone page ("Bomb Toss", 800×560) had these numbers; its
 * distances are scaled here by the play area's height over its own, 256/560,
 * and its times kept. The devil-to-bottom drop is shorter here than there, so
 * the feel differs: the art sheet has a testbed with sliders for these (the
 * water devil's section), and what the owner settles on comes back here. @knob
 */
export const FISH_BOMBS = {
  /** Hearts each side starts with. */
  hearts: 3,
  /** A throw's pull down at the start, pixels a second each second: the spec's 520, scaled. */
  gravity: 238,
  /** What it gains each second played: the spec's 5, scaled. */
  gravityRamp: 2.3,
  /** The most it gains in all: the spec's 380, scaled. */
  gravityMost: 174,
  /** Seconds between throws at the start (the spec's), less `throwRamp` each second played. */
  throwEvery: 2.1,
  /** Seconds taken off the wait between throws each second played (the spec's). */
  throwRamp: 0.025,
  /** The shortest wait between throws, seconds (the spec's). */
  throwFastest: 0.75,
  /** Each wait is the above times a share from here (the spec's 0.8)… */
  jitterLow: 0.8,
  /** …to here (the spec's 1.2). */
  jitterHigh: 1.2,
  /** Seconds from the first tap to the first throw, and after a heart lost to the next. Claude's guess. */
  firstThrow: 0.8,
  /** Fish coming in at once at the start (the spec's 1)… */
  airStart: 1,
  /** …one more every this many seconds played (the spec's 18)… */
  airEvery: 18,
  /** …up to this many (the spec's 4). */
  airMost: 4,
  /** A throw rises at least this far above the devil's hands: the spec's 70, scaled. */
  riseLeast: 32,
  /** And at most to this far below the scene's top (the spec's margin, not given): Claude's guess, under the devil's hearts. */
  top: 18,
  /** How far above the devil's feet a throw starts: his hands. */
  hands: 8,
  /** A throw lands at least this far inside the walls. Claude's guess. */
  landMargin: 12,
  /** The bottom edge, the player: a fish reaching this row lands. */
  ground: 250,
  /** How long a landed fish fizzles before it explodes, seconds (the spec's); it can still be thrown back. */
  fizzle: 0.15,
  /** The fish's five sizes, by band (`bombBand`): its radius in pixels, the smallest above the devil's line. */
  radius: [2, 3, 4, 5, 6],
  /** What the d20 must reach to throw a fish back, by band: 0 can't, then 20, 19+, 18+, 17+ (the owner's). */
  needs: [0, 20, 19, 18, 17],
  /** A tap hits a fish this many pixels outside its radius too. Claude's guess (the spec's margin, not given). */
  clickMargin: 6,
  /** And where the fish was over this many seconds back (the spec's ~100 ms). */
  trail: 0.1,
  /** No red fish before this many seconds played (the spec's 6). */
  redAfter: 6,
  /** Then a throw is red with this chance (the spec's 0.12)… */
  redChance: 0.12,
  /** …plus this much a second played (the spec's 0.006)… */
  redRamp: 0.006,
  /** …up to this (the spec's 0.40). */
  redMost: 0.4,
  /** A red fish bumped by a tap goes up at this speed, pixels a second. Claude's guess, about 300 of the spec's pixels. */
  bumpUp: 137,
  /** And is pushed sideways this much more, left or right at random. Claude's guess, about 120 of the spec's. */
  bumpPush: 55,
  /** After a bump it ignores taps this long, seconds, so a double tap counts once (the spec's). */
  bumpGuard: 0.12,
  /** A fish coming in bounces off a wall with this share of its sideways speed (the spec's). */
  bounce: 0.8,
  /** A fish thrown back flies this many seconds at least (the spec's)… */
  backLeast: 0.75,
  /** …and at most (the spec's). */
  backMost: 1,
  /** A missed throw flies to the devil's left or right by this much at least… Claude's guess. */
  missSideLeast: 18,
  /** …and at most. */
  missSideMost: 34,
  /** And this much above his hands at least… Claude's guess. */
  missUpLeast: 12,
  /** …and at most. */
  missUpMost: 28,
  /** The pause after a heart lost, either side, seconds (the spec's ~1.3): the devil fades out, moves and fades in. */
  pause: 1.3,
  /** He moves at least this far: the spec's 160, scaled. */
  moveLeast: 73,
  /** He stands at least this far inside the play area's edges. Claude's guess. */
  devilMargin: 24,
  /** How long he flashes white when hit, seconds. Claude's guess. */
  flash: 0.3,
};

/**
 * @typedef {{ x0: number, y0: number, vx: number, vy: number, g: number, t0: number }} Arc  A throw's path: from
 *   (x0, y0) at clock t0, its speeds in pixels a second, pulled down by g.
 * @typedef {{ id: number, arc: Arc, x: number, y: number, red: number, guard: number, landed: number | null,
 *   back: { hit: boolean, until: number } | null, trail: { at: number, x: number, y: number }[] }} Bomb  A fish in
 *   the air: where it is, its red counter (0: a plain fish), until when it ignores taps, when it landed, and,
 *   thrown back, whether it will hit and when it gets there; `trail` is where it was lately, for forgiving taps.
 * @typedef {{ id: number, kind: 'ring' | 'toss' | 'armed' | 'splash' | 'burst' | 'boom', x: number, y: number,
 *   at: number, gold?: boolean, need?: number, value?: number, hit?: boolean, ground?: boolean }} BombFx  What the
 *   page shows for a moment: a ring where a tap landed (gold on a fish), a toss-back roll, a red fish armed, a
 *   splash on a wall, a harmless burst, an explosion (on the devil, or on the ground: the scene shakes).
 * @typedef {{ left: number, right: number }} Walls  The visible scene's edges, in the play area's pixels (D93).
 * @typedef {{ t: number, clock: number, rand: number, started: boolean, over: 'won' | 'lost' | null,
 *   devil: { x: number, y: number, from: number, flash: number }, hearts: { devil: number, player: number },
 *   fish: Bomb[], nextThrow: number, pause: number, fx: BombFx[], ids: number }} BombRun  A run of fish-bombs:
 *   `t` the time played (pauses not counted) and `clock` all the time since the first tap, both in seconds; `rand`
 *   the seed's stream, where it has got to; the devil where he stands (and `from`, where he stood before a pause);
 *   the pause's end on the clock (0: none).
 */

/** How long a moment's effect lasts, seconds: the longest the page draws one. */
const FX_LIFE = 1.2;

/**
 * Draws the next number from the run's own stream (D4), in order.
 * @param {BombRun} run  Changed in place.
 */
function draw(run) {
  const rng = createRng(run.rand);
  const v = rng.next();
  run.rand = rng.state;
  return v;
}

/** @param {BombRun} run @param {number} lo @param {number} hi */
const between = (run, lo, hi) => lo + draw(run) * (hi - lo);

/**
 * The toss-back d20, one of the named dice (D5), from the run's stream.
 * @param {BombRun} run  Changed in place.
 */
function tossDie(run) {
  const rng = createRng(run.rand);
  const value = diceFor(rng).roll20();
  run.rand = rng.state;
  return value;
}

/**
 * A new run, waiting for the first tap. The devil stands halfway between the
 * spot's horizon and the bottom edge, at a rolled x in the play area.
 * @param {number} seed  `rollMinigame`'s.
 * @param {number} horizon  The painting's horizon row (D169).
 * @returns {BombRun}
 */
export function bombStart(seed, horizon) {
  const s = FISH_BOMBS;
  /** @type {BombRun} */
  const run = {
    t: 0,
    clock: 0,
    rand: seed >>> 0,
    started: false,
    over: null,
    devil: { x: 128, y: Math.round((horizon + 256) / 2), from: 128, flash: -1 },
    hearts: { devil: s.hearts, player: s.hearts },
    fish: [],
    nextThrow: s.firstThrow,
    pause: 0,
    fx: [],
    ids: 0,
  };
  run.devil.x = run.devil.from = Math.round(between(run, s.devilMargin, 256 - s.devilMargin));
  return run;
}

/**
 * Which size a fish is at a height, and so its toss-back band: 0 above the
 * devil's line (can't be thrown back), then 1 to 4 in equal bands from his
 * line down to the ground.
 * @param {BombRun} run @param {number} y
 */
export function bombBand(run, y) {
  const line = run.devil.y;
  if (y < line) return 0;
  return 1 + Math.min(3, Math.floor(((y - line) / (FISH_BOMBS.ground - line)) * 4));
}

/** What the d20 must reach for a fish at this height, 0 if it can't be thrown back. @param {BombRun} run @param {number} y */
export const bombNeed = (run, y) => FISH_BOMBS.needs[bombBand(run, y)];

/** A fish's radius where it is now. @param {BombRun} run @param {{ y: number }} fish */
export const bombRadius = (run, fish) => FISH_BOMBS.radius[bombBand(run, fish.y)];

/** Where an arc is at a moment, and how fast it's falling. @param {Arc} arc @param {number} clock */
function along(arc, clock) {
  const d = clock - arc.t0;
  return { x: arc.x0 + arc.vx * d, y: arc.y0 + arc.vy * d + 0.5 * arc.g * d * d, vy: arc.vy + arc.g * d };
}

/** The pull on a throw at time played `t`. @param {number} t */
const gravityAt = (t) => FISH_BOMBS.gravity + Math.min(FISH_BOMBS.gravityMost, FISH_BOMBS.gravityRamp * t);

/** How many fish may be coming in at once at time played `t`. @param {number} t */
export const bombAir = (t) => Math.min(FISH_BOMBS.airMost, FISH_BOMBS.airStart + Math.floor(t / FISH_BOMBS.airEvery));

/** A throw's chance of a red fish at time played `t`. @param {number} t */
export const bombRedChance = (t) => (t < FISH_BOMBS.redAfter ? 0 : Math.min(FISH_BOMBS.redMost, FISH_BOMBS.redChance + FISH_BOMBS.redRamp * t));

/**
 * @param {BombRun} run  Changed in place.
 * @param {Omit<BombFx, 'id' | 'at'>} fx
 */
function show(run, fx) {
  run.fx.push({ ...fx, id: ++run.ids, at: run.clock });
}

/**
 * A fish on an arc, for the run and for the tests.
 * @param {BombRun} run  Changed in place: the ids it has given.
 * @param {Arc} arc
 * @param {number} [red]  Its red counter: 0 for a plain fish.
 * @returns {Bomb}
 */
export function bombFish(run, arc, red = 0) {
  const at = along(arc, run.clock);
  return { id: ++run.ids, arc, x: at.x, y: at.y, red, guard: -1, landed: null, back: null, trail: [] };
}

/**
 * The devil throws: from his hands, up at least `riseLeast` and at most to
 * `top`, down to a rolled x on the ground, with the pull of the moment. Then
 * whether it's red, and its counter: both always drawn, so the draws keep in step.
 * @param {BombRun} run  Changed in place.
 * @param {Walls} walls
 */
function throwFish(run, walls) {
  const s = FISH_BOMBS;
  const x0 = run.devil.x;
  const y0 = run.devil.y - s.hands;
  const rise = between(run, s.riseLeast, Math.max(s.riseLeast, y0 - s.top));
  const land = between(run, walls.left + s.landMargin, walls.right - s.landMargin);
  const redRoll = draw(run);
  const twoRoll = draw(run);
  const g = gravityAt(run.t);
  const apex = y0 - rise;
  const time = Math.sqrt((2 * rise) / g) + Math.sqrt((2 * (s.ground - apex)) / g);
  const arc = { x0, y0, vx: (land - x0) / time, vy: -Math.sqrt(2 * g * rise), g, t0: run.clock };
  run.fish.push(bombFish(run, arc, redRoll < bombRedChance(run.t) ? (twoRoll < 0.5 ? 1 : 2) : 0));
}

/**
 * A heart lost, either side: every fish in the air bursts, and unless it was
 * the last heart, a pause while the devil fades out, moves at least
 * `moveLeast` and fades in.
 * @param {BombRun} run  Changed in place.
 * @param {'devil' | 'player'} side
 */
function loseHeart(run, side) {
  const s = FISH_BOMBS;
  run.hearts[side] -= 1;
  for (const f of run.fish) show(run, { kind: 'burst', x: f.x, y: f.y });
  run.fish = [];
  if (side === 'devil') run.devil.flash = run.clock + s.flash;
  if (run.hearts[side] <= 0) {
    run.over = side === 'devil' ? 'won' : 'lost';
    return;
  }
  run.pause = run.clock + s.pause;
  run.nextThrow = Math.max(run.nextThrow, run.t + s.firstThrow);
  // Anywhere in the play area at least `moveLeast` from where he was: the room either side, in one draw.
  const lo = s.devilMargin;
  const hi = 256 - s.devilMargin;
  const was = run.devil.x;
  const left = Math.max(0, was - s.moveLeast - lo);
  const right = Math.max(0, hi - (was + s.moveLeast));
  const u = draw(run) * (left + right);
  run.devil.from = was;
  run.devil.x = Math.round(left + right === 0 ? (was < 128 ? hi : lo) : u < left ? lo + u : was + s.moveLeast + (u - left));
}

/**
 * The run moves on by `dt` seconds: the devil throws when it's time and
 * there's room in the air, the fish fly, bounce off the walls on the way in,
 * land, fizzle and explode; fish thrown back reach the devil or burst beside
 * him. Nothing moves before the first tap or once it's over; through a pause
 * only the clock runs.
 * @param {BombRun} run
 * @param {number} dt  Seconds.
 * @param {Walls} walls
 * @returns {BombRun}
 */
export function bombStep(run, dt, walls) {
  if (!run.started || run.over) return run;
  const s = FISH_BOMBS;
  const next = structuredClone(run);
  next.clock += dt;
  next.fx = next.fx.filter((f) => next.clock - f.at < FX_LIFE);
  if (next.pause) {
    if (next.clock >= next.pause) {
      next.pause = 0;
      next.devil.from = next.devil.x;
    }
    return next;
  }
  next.t += dt;
  if (next.t >= next.nextThrow && next.fish.filter((f) => !f.back).length < bombAir(next.t)) {
    throwFish(next, walls);
    const wait = Math.max(s.throwFastest, s.throwEvery - s.throwRamp * next.t);
    next.nextThrow = next.t + wait * between(next, s.jitterLow, s.jitterHigh);
  }
  for (const f of [...next.fish]) {
    // A heart lost burst them all.
    if (next.over || next.pause) break;
    if (f.landed !== null) {
      // On the ground: it fizzles a moment, then explodes under the player.
      if (next.clock - f.landed < s.fizzle) continue;
      show(next, { kind: 'boom', x: f.x, y: f.y, ground: true });
      next.fish = next.fish.filter((o) => o !== f);
      loseHeart(next, 'player');
      continue;
    }
    const at = along(f.arc, next.clock);
    f.x = at.x;
    f.y = at.y;
    if (f.back) {
      if (next.clock < f.back.until) continue;
      next.fish = next.fish.filter((o) => o !== f);
      if (f.back.hit) {
        show(next, { kind: 'boom', x: f.x, y: f.y });
        loseHeart(next, 'devil');
      } else show(next, { kind: 'burst', x: f.x, y: f.y });
      continue;
    }
    const r = bombRadius(next, f);
    // Coming in, it bounces off the visible scene's edges.
    if ((f.x - r < walls.left && f.arc.vx < 0) || (f.x + r > walls.right && f.arc.vx > 0)) {
      f.x = f.x - r < walls.left ? walls.left + r : walls.right - r;
      f.arc = { x0: f.x, y0: f.y, vx: -f.arc.vx * s.bounce, vy: at.vy, g: f.arc.g, t0: next.clock };
      show(next, { kind: 'splash', x: f.x, y: f.y });
    }
    if (f.y >= s.ground) {
      f.y = s.ground;
      f.landed = next.clock;
    }
    f.trail = [...f.trail.filter((p) => next.clock - p.at <= s.trail), { at: next.clock, x: f.x, y: f.y }];
  }
  return next;
}

/**
 * A tap or a click at a point in the play area. The first starts the run.
 * Then it takes the closest fish coming in within its radius and
 * `clickMargin` of where it is or was over the last `trail` seconds: a red
 * one counts down and is bumped up, a plain one is thrown back on a d20 (not
 * one above the devil's line). Nothing during a pause or once it's over.
 * @param {BombRun} run
 * @param {{ x: number, y: number }} point
 * @returns {BombRun}
 */
export function bombTap(run, point) {
  if (run.over || run.pause) return run;
  const s = FISH_BOMBS;
  const next = structuredClone(run);
  if (!next.started) {
    next.started = true;
    return next;
  }
  /** @type {{ fish: Bomb, d: number } | null} */
  let best = null;
  for (const f of next.fish) {
    if (f.back) continue;
    const d = Math.min(...[...f.trail, f].map((p) => Math.hypot(p.x - point.x, p.y - point.y)));
    if (d <= bombRadius(next, f) + s.clickMargin && (!best || d < best.d)) best = { fish: f, d };
  }
  if (!best) {
    show(next, { kind: 'ring', x: point.x, y: point.y, gold: false });
    return next;
  }
  const f = best.fish;
  // Just bumped: a double tap counts once.
  if (next.clock < f.guard) return run;
  if (f.red > 0) {
    f.red -= 1;
    f.guard = next.clock + s.bumpGuard;
    const side = draw(next) < 0.5 ? -1 : 1;
    f.landed = null;
    f.arc = { x0: f.x, y0: f.y, vx: f.arc.vx * 0.5 + side * s.bumpPush, vy: -s.bumpUp, g: f.arc.g, t0: next.clock };
    f.trail = [];
    show(next, { kind: 'ring', x: f.x, y: f.y, gold: true });
    if (f.red === 0) show(next, { kind: 'armed', x: f.x, y: f.y });
    return next;
  }
  const need = bombNeed(next, f.y);
  if (!need) {
    show(next, { kind: 'ring', x: point.x, y: point.y, gold: false });
    return next;
  }
  const value = tossDie(next);
  const hit = value >= need;
  const time = between(next, s.backLeast, s.backMost);
  const side = draw(next) < 0.5 ? -1 : 1;
  const target = hit
    ? { x: next.devil.x, y: next.devil.y - s.hands }
    : { x: next.devil.x + side * between(next, s.missSideLeast, s.missSideMost), y: next.devil.y - s.hands - between(next, s.missUpLeast, s.missUpMost) };
  const g = f.arc.g;
  f.arc = { x0: f.x, y0: f.y, vx: (target.x - f.x) / time, vy: (target.y - f.y - 0.5 * g * time * time) / time, g, t0: next.clock };
  f.back = { hit, until: next.clock + time };
  f.landed = null;
  show(next, { kind: 'ring', x: f.x, y: f.y, gold: true });
  show(next, { kind: 'toss', x: f.x, y: f.y, need, value, hit });
  return next;
}
