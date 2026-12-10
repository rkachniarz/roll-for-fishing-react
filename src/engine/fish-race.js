// @ts-nocheck
// fish-race (14.4, D234): a one-button race against a rival fish, seen from above. The rules, ported
// from the owner's prototype (drafts/fish-race.html, made with the minigame-prototype skill, D227) with
// every number and the order of every draw kept, so a seed plays the same course. Hold to swim fast,
// let go to slow down; the fish steers itself along the course but turns tightly only when slow, so a
// fish held at full speed into a bend or a swerve crashes. Rocks, weed, roots and the tavern's junk
// stun it; a predator lunging across the course eats it, and it is put back a little before it. The
// rival learns the course when it is built (`learn`), and races at its level's share of its best line.
//
// What the game supplies, read here from content rather than the prototype's hand-typed copies: each
// fish's speeds (`speed`, burst and cruise, D232), each predator's size (`size.max`, for its length),
// a spot's predators (its fish marked `predator` that grow to at least `predatorLeast` cm, in the
// spot's own order) and whether the Mainland eel lives there. The event's `play:` sets the rest
// (RACE_SETUP: the course's kind, laps, length, the rival's fish and level, a ghost), the page passes
// the weather and the player's "Guided minigames" option (`guide`).
//
// A run is plain data; the course (its points, obstacles, predators, the rival's plan) is not in it,
// but a pure function of the seed, the spot and the knobs, built once by `raceCourse(run)` and kept.
//
// Trap: The course draws only from the seed's own `course` and `wind` streams (deriveSeed), never
//   from Math.random or the scenery stream: one draw more or fewer, or one predator more in a spot's
//   list, changes every course after it. A spot's predators are part of its courses: content that
//   adds one there changes that spot's races.
// Trap: Nothing here reads a clock (D7): `raceStep` takes the time gone by, played in fixed ticks
//   (`shape.tick`), so the tests and the art sheet play the same race the page does.
//
// `fishRace` is the game's rules in the shape every minigame has (D235); its drawing is src/scene/fish-race.js.
// `play: fish-race … again` races the last course again: the seed kept in `lastMinigame` (src/engine/events.js);
// `seed <n>` always the same one, and `upstream` turns the currents against the fish (the racing league, D237).
//
// Not type-checked: a port kept line for line with the prototype, whose loose shapes JSDoc would bury.

import { createRng, deriveSeed } from '../rng.js';
import { diceFor } from '../dice.js';
import { content } from '../generated/content.js';
import { windFrom, windKind } from './wind.js';

/**
 * Every number the race is tuned by, in the play area's pixels (256 × 256) and seconds: the prototype's
 * KNOBS, each with its comment. Distances and speeds are the owner's Fin Sprint prototype's times 0.3;
 * turning (radians a second) is unchanged, so the feel carries over. The art sheet's testbed (the fish
 * race) changes these as it plays. @knob
 */
export const FISH_RACE = {
  /** Predators are drawn, and bite, at this share of the game's swimming size: between the game's "near" view (0.62) and Fin Sprint's size. Claude's guess. */
  predatorScale: 0.75,
  /** Laps of a loop course, when the game doesn't say (setup.laps). Claude's guess. */
  laps: 2,
  /** An extra long course (setup.length 'extra long'): this many times the corners of a loop, or the legs of a run,
   * so it is longer without its bends changing. Claude's guess. */
  longBy: 1.8,
  /** When the game doesn't say which kind of course: the chance it is a loop rather than a run from A to B. Claude's guess. */
  loopChance: 0.5,
  /** Seconds of 3, 2, 1 after the first tap. Claude's guess. */
  countdown: 3,

  // --- the fish ---
  /** Top speed held down, pixels a second. Claude's guess. */
  top: 130,
  /** Speed let go, pixels a second: it never stops. Claude's guess. */
  crawl: 18,
  /** Speeding up while held, pixels a second each second. Claude's guess. */
  accel: 75,
  /** How much the speeding up fades near top speed, 0 to 1. Claude's guess. */
  accelFade: 0.45,
  /** Slowing down let go, pixels a second each second. Claude's guess. */
  brake: 96,
  /** How fast a vent's extra speed wears off, pixels a second each second. Claude's guess. */
  overDrop: 51,
  /** Turning at top speed, radians a second. Claude's guess. */
  turnFast: 0.8,
  /** Turning at a standstill, radians a second. Claude's guess. */
  turnSlow: 6,
  /** How sharply turning falls off with speed: higher keeps it tight longer. Claude's guess. */
  turnCurve: 1.6,
  /** How far ahead the fish aims along its line, pixels. Claude's guess. */
  look: 15,
  /** And more ahead per pixel a second of speed, seconds. Claude's guess. */
  lookSpeed: 0.18,
  /** The fish's round box, radius in pixels: smaller than its picture, to forgive a pixel's touch. Claude's guess. */
  fishRadius: 3.5,

  // --- crashes ---
  /** Into a bank faster than this (pixels a second, straight at it) is a crash; slower slides along. Claude's guess. */
  bankCrash: 16.5,
  /** Into an obstacle faster than this is a crash. Claude's guess. */
  bonkCrash: 19.5,
  /** Seconds stunned by a crash. Claude's guess. */
  stun: 0.7,
  /** Seconds stunned by the bank. Claude's guess. */
  stunBank: 0.65,
  /** Speed kept after a crash, a share. Claude's guess. */
  crashKeeps: 0.05,
  /** Slowing while stunned, pixels a second each second. Claude's guess. */
  stunDrag: 210,
  /** After a crash, seconds more spent steering back to the line close up. Claude's guess. */
  recover: 0.5,

  // --- the course ---
  /** Half the course's width, the narrowest, pixels. Claude's guess. */
  halfMin: 45,
  /** Half the course's width, the widest, pixels. Claude's guess. */
  halfMax: 53,
  /** Pixels between the course's points: the unit of track points below. Claude's guess. */
  pointGap: 6,
  /** Fewest track points between one thing and the next. Claude's guess, for the owner's 30% fewer. */
  gapMin: 8,
  /** Most track points between one thing and the next. Claude's guess, for the owner's 30% fewer. */
  gapMax: 18,
  /** The chance a slot is a clear stretch instead, to hold through. Claude's guess, for the owner's "hold for longer". */
  calm: 0.14,
  /** A clear stretch's fewest track points. Claude's guess. */
  calmMin: 24,
  /** A clear stretch's most track points. Claude's guess. */
  calmMax: 44,
  /** How steeply the line may swerve between two things: higher is gentler. Claude's guess. */
  swerve: 1.15,
  /** The share of obstacles that are natural (rocks, weed, logs); the rest is the tavern's junk. Claude's guess. */
  natural: 0.6,
  /** The chance a slot holds a predator, where the spot has any. Claude's guess. */
  predatorChance: 0.07,
  /** Fewest track points between two predators. Claude's guess. */
  predatorSpacing: 42,
  /** No predator in the first this many track points. Claude's guess. */
  predatorFrom: 50,
  /** The chance a slot holds a bubble vent. Claude's guess. */
  ventChance: 0.06,
  /** A vent's radius, pixels. Claude's guess. */
  ventRadius: 10,
  /** A vent's push, pixels a second added. Claude's guess. */
  ventBoost: 51,
  /** A vent can push you up to this times top speed. Claude's guess. */
  ventCap: 1.32,
  /** A vent's speed is at least this times top speed. Claude's guess. */
  ventFloor: 0.75,
  /** Seconds before the same vent pushes again. Claude's guess. */
  ventCooldown: 2,
  /** A current's top speed added, as a share of its strength. Claude's guess. */
  currentTop: 0.45,
  /** A current's drift along the course, as a share of its strength. Claude's guess. */
  currentDrift: 0.5,
  /** A current's strength, weakest and strongest, pixels a second. Claude's guess. */
  currentMin: 24,
  currentMax: 42,
  /** Raced upstream (setup.upstream, 14.5, D237): every current runs against the fish, and comes this many times as often. Claude's guess. */
  upstreamMore: 2,
  /** A current's length, fewest and most track points. Claude's guess. */
  currentLenMin: 25,
  currentLenMax: 60,

  // --- the weather and the fish (from the game's data, through RACE_SETUP) ---
  /** A wind lane's strength per step of the game's wind (0 none to 5 extreme), pixels a second: like a current's, but
   * blowing the wind's way, so stretches that run downwind are fast and stretches that run into it are slow. Claude's guess. */
  windPerLevel: 6,
  /** Track points between wind lanes, fewest and most; fewer the stronger the wind (divided by 1 + level / 3). Claude's guess. */
  windGapMin: 30,
  windGapMax: 70,
  /** A wind lane's length, fewest and most track points. Claude's guess. */
  windLenMin: 25,
  windLenMax: 55,
  /** How hard a wind lane blowing across the course pushes the fish sideways, a share of its drift. Claude's guess. */
  windCross: 0.6,
  /** An unsettled wind (the game's inner ring): each lane veers up to this far from the wind's way, radians (30°, the
   * game's step between directions). A variable wind (the centre) blows each lane its own way. Claude's guess. */
  windVeer: 0.52,
  /** The water's temperature, on the game's weather scale (0 extremely cold to 15 extremely hot, about 2 °C a step),
   * at which the fish swim at their usual speeds: "Just right". Claude's guess. */
  waterUsual: 8,
  /** Faster per step warmer, slower per step colder: a share of the speeds (top and let go). The owner's: warm is faster; the size Claude's guess. */
  waterPerStep: 0.02,
  /** The water's scale is held between these. (the game's: minWater and "Extremely hot") */
  waterMin: 0,
  waterMax: 16,
  /** A fish's speeds from the game's (D232, each species' `speed` in content): its burst sets its top speed, held; its cruise its speed
   * let go. Each step from speedUsual is this share faster or slower. Faster also turns wider, as any speed does.
   * The owner's, 2026-12-10: burst held, cruise let go, 6% a step. */
  speedPerStep: 0.06,
  /** The step that swims at the usual speeds, burst and cruise alike: 3, the middle of the game's 0 to 5 and the
   * roach's own. Claude's guess. */
  speedUsual: 3,
  /** A predator's lunge across the course: this share quicker for each step of its burst above speedUsual, slower
   * below, so a golden dorado is harder to time than a burbot. The owner's, 2026-12-10: yes, 6% a step. */
  predatorPerStep: 0.06,

  // --- predators and eels ---
  /** A spot's predators in the race are its fish marked predator that grow to at least this, centimetres: the
   * bigger ones. The owner's pick (2026-12-10: from content, by a size), the number Claude's guess. */
  predatorLeast: 75,
  /** How far past the bank a predator waits, pixels. Claude's guess. */
  predatorReach: 28,
  /** A predator's sweep across and back, shortest and longest, seconds. Claude's guess. */
  sweepMin: 3.6,
  sweepMax: 5.6,
  /** How much of its sweep a predator spends waiting at the ends: higher waits longer. Claude's guess. */
  sweepLinger: 1.3,
  /** Being eaten puts you back this many track points before the predator. The owner's: "enough distance to pass it". */
  respawnBack: 24,
  /** Seconds put back and still after being eaten. Claude's guess. */
  eatenPause: 1.6,
  /** The same for the rival. Claude's guess. */
  rivalEatenPause: 2.2,
  /** How far into the bank an eel's burrow is, pixels. Claude's guess. */
  eelBurrow: 5,
  /** An eel lunges this share of the course's half width, least and most. Claude's guess. */
  eelReachMin: 0.95,
  eelReachMax: 1.25,
  /** An eel's lunge, out and back, shortest and longest, seconds. Claude's guess. */
  eelEveryMin: 3,
  eelEveryMax: 4.6,
  /** Half an eel's thickness, pixels. Claude's guess. */
  eelThick: 3,
  /** Seconds before the same eel bites again. Claude's guess. */
  eelCooldown: 1,
  /** Seconds stunned by an eel. Claude's guess. */
  eelStun: 0.8,

  /** Shape numbers for building the course, not worth a slider. Claude's guess. */
  shape: {
    /** The physics' fixed step, seconds: everything is played in these. */
    tick: 1 / 60,
    /** Tries at a course before taking the last one. */
    tries: 60,
    /** Each failed try shrinks the wiggles by this. */
    retryDamp: 0.96,
    /** A loop: fewest and most corners, and its radius, pixels. */
    loopCornersMin: 10,
    loopCornersMax: 14,
    loopRadiusMin: 270,
    loopRadiusMax: 330,
    /** A loop's corners wander round by up to this share of their spacing. */
    loopJitter: 0.2,
    /** A loop's wiggle in and out, least and most, a share of its radius. */
    wobbleMin: 0.22,
    wobbleMax: 0.42,
    /** The chance a corner is pinched in, and by how much. */
    pinch: 0.22,
    pinchBy: 0.62,
    /** A loop is this much taller than wide. */
    stretch: 1.15,
    /** A run from A to B: fewest and most legs, and a leg's length, pixels. */
    legsMin: 20,
    legsMax: 26,
    legMin: 114,
    legMax: 156,
    /** A run turns up to this many radians at each corner, and strays at most this far from its first heading. */
    legTurn: 1.05,
    legStray: 1.4,
    /** Spline steps between corners. */
    smooth: 14,
    /** No bend tighter than the half width plus this, pixels. */
    bendRoom: 9,
    /** Two parts of the course pass no closer than twice the half width plus this, pixels. */
    armGap: 33,
    /** The straightest stretch for the start: points looked at either side. */
    straightLook: 10,
    /** The start's first track point on a run from A to B; the finish this many points before its end. */
    startPoint: 2,
    finishBack: 8,
    /** The first slot, in track points, on a loop and on a run. */
    firstLoop: 24,
    firstRun: 30,
    /** No slots in the last this many track points of a loop, and of a run. */
    endLoop: 18,
    endRun: 36,
    /** The rival and your fish start this share of the half width either side of the middle. */
    startSide: 0.35,
    /** Room either side of the fish's box to pass an obstacle, pixels. */
    passRoom: 9,
    /** The line keeps this far inside the bank, past the fish's box, pixels. */
    lineRoom: 4,
    /** The line clears an obstacle by this, pixels, past the fish's box. */
    lineClear: 5,
    /** Where both gaps beside an obstacle are this much wider than needed, either side may be the line's. */
    bothSides: 6,
    /** An obstacle at the course's edge may sit this share of itself in the bank. */
    inBank: 0.3,
    /** A predator's head is this share of its length ahead of its middle, with this share as its radius; its body's. */
    head: 0.3,
    headR: 0.15,
    bodyR: 0.13,
    /** A predator's swallow forgives this many pixels. */
    forgive: 2,
    /** Searching for the fish's point: back and ahead, track points. */
    searchBack: 10,
    searchAhead: 30,
    /** Lap counting: half way is between these shares of the loop; a lap is crossing from past the first to before the second. */
    halfFrom: 0.4,
    halfTo: 0.6,
    lapFrom: 0.75,
    lapTo: 0.25,
    /** The rival learning the course: tries, how far back from a crash it slows (track points), and by how much. */
    learnTries: 160,
    learnBack: 22,
    learnCut: 0.86,
    /** The rival brakes for what's ahead with this share of its real braking, and holds until this close to its plan. */
    brakeShare: 0.9,
    holdGap: 4,
    /** Near a predator, the rival tries waiting this many ticks before going, in this order. */
    waits: [0, 12, 24, 40, 60, 85, 115, 150],
    /** It looks at a predator from this many track points before the respawn distance, and forgets it this far past. */
    watchPast: 8,
    /** It sees this far ahead for its plan: most ticks played out. */
    planTicks: 300,
    /** And keeps a plan this many ticks before thinking again. */
    planKeep: 6,
    /** Pieces of track for the AI's braking look, extra. */
    brakeLook: 6,
  },
};

/**
 * What the game sets for each race, passed to raceStart(seed, view, setup); anything left out is this.
 *   spot:  where it happens: the bed's look, the predators, eels and currents (RACE_SPOTS and content)
 *   kind:  'loop' or 'run' (A to B); null leaves it to the seed (FISH_RACE.loopChance)
 *   fish:  the species you race as;  rivalFish: the rival's species, null for the same as yours
 *   speed: null for your fish's own (its `speed` in content, D232), or the event's own for a one-off:
 *          { burst, cruise }, each 0 to 6 (6 only a legend's, 14.5), or one number for both;  rivalSpeed: the same for the rival
 *   laps: a loop's laps, null for FISH_RACE.laps;  length: 'usual' or 'extra long' (FISH_RACE.longBy)
 *   guide: the player's option "Guided minigames", the bubble stream coloured green, orange or red
 *   weather: wind (state.weather.wind, 0 to 5), windFrom (windFrom(state.wind), degrees, null for variable),
 *          windKind (windKind(state.wind)), water (state.water, on the weather's scale)
 *   level: the rival's level, one of RACE_LEVELS;  ghost: the rival drawn pale and see-through
 *   upstream: a run against the river (14.5): every current against the fish (FISH_RACE.upstreamMore)
 * To race the same course again (`play: fish-race … again`), start again with the same seed and setup.
 */
export const RACE_SETUP = { spot: 'reedy-shore', kind: null, laps: null, length: 'usual', fish: 'roach', speed: null, rivalFish: null, rivalSpeed: null, level: 'medium', ghost: false, upstream: false,
  guide: false,
  weather: { wind: 2, windFrom: 270, windKind: 'steady', water: 8 } };

/** The rival's levels: its pace against its best line, and the share of predators it times carefully until one eats
 * it (then it watches that one too). The owner's four levels; the numbers Claude's guess. @knob */
export const RACE_LEVELS = { easy: { pace: 0.68, wary: 0.4 }, medium: { pace: 0.8, wary: 0.55 }, hard: { pace: 0.91, wary: 0.85 }, 'very hard': { pace: 1, wary: 1 } };

/**
 * The spots' looks on the race, and what of theirs is the race's own: how the bed looks, the chance of an eel's
 * burrow per slot (only where the Mainland eel lives, by content) and of a current per slot. The predators are
 * content's (`racePredators`). A spot not here races on the reedy shore's look. Claude's guess: the chances. @knob
 */
export const RACE_SPOTS = {
  'reedy-shore': { look: 'reed', eel: 0, current: 0.03 },
  swamp: { look: 'bog', eel: 0.09, current: 0 },
  'still-water': { look: 'pond', eel: 0, current: 0 },
  'rocky-shore': { look: 'rock', eel: 0, current: 0.02 },
  'open-water': { look: 'open', eel: 0, current: 0.02 },
  'deep-water': { look: 'deep', eel: 0, current: 0.02 },
  'the-first-pool': { look: 'pond', eel: 0, current: 0 },
  'upper-river': { look: 'river', eel: 0, current: 0.16 },
  'lower-river': { look: 'river', eel: 0, current: 0.16 },
  'river-mouth': { look: 'river', eel: 0.04, current: 0.12 },
  outflow: { look: 'sewer', eel: 0.09, current: 0.08 },
};

/** A spot's fish, by id, in the order content lists them. @param {string} spotId @returns {string[]} */
function spotFish(spotId) {
  for (const loc of Object.values(content.locations)) {
    const spot = (loc.spots ?? []).find((s) => s.id === spotId);
    if (spot) return (spot.fish ?? []).map((f) => (typeof f === 'string' ? f : f.id));
  }
  return [];
}

/** A spot's predators in the race: its fish marked predator that grow to at least `predatorLeast`, in its order. @param {string} spotId */
export function racePredators(spotId) {
  return spotFish(spotId).filter((id) => content.fish[id]?.predator && (content.fish[id].size?.max ?? 0) >= FISH_RACE.predatorLeast);
}

/** A spot as the course is built at it: its look and chances, and its predators from content. @param {string} spotId */
function raceSpot(spotId) {
  const own = RACE_SPOTS[spotId] ?? RACE_SPOTS['reedy-shore'];
  return { ...own, eel: spotFish(spotId).includes('mainland-eel') ? own.eel : 0, predators: racePredators(spotId) };
}

/** A fish's speeds from content (D232), [burst, cruise], or null for a fish with none. @param {string} fish */
function fishSpeed(fish) {
  const s = content.fish[fish]?.speed;
  return s ? [s.burst, s.cruise] : null;
}

/** The game's rule for a swimming fish's length from its size (shapeOf, src/scene/fish-art.js): copied, not tuned. */
const FISH_LENGTH = { base: 14, perDoubling: 9.5, from: 10, min: 18, max: 62 };

const OBSTACLES = {
  boulder: { natural: true, r: [9, 15] },
  stones: { natural: true, r: [7, 10] },
  log: { natural: true, r: [4, 6], long: 7 },
  roots: { natural: true, r: [8, 12] },
  stump: { natural: true, r: [7, 9] },
  mussels: { natural: true, r: [6, 8] },
  plant: { natural: true, pictures: ['hornwort', 'canadian-waterweed', 'quillwort', 'water-lobelia', 'lace-plant', 'waterwheel-plant', 'marimo'] },
  bigPlant: { natural: true, pictures: ['marimo-big', 'lace-plant-big', 'quillwort-big'] },
  dagger: { pictures: ['dagger'] },
  stein: { pictures: ['stein'] },
  candle: { pictures: ['candle'] },
  flask: { pictures: ['flask'] },
  boot: { pictures: ['boot'] },
  chest: { pictures: ['chest'] },
  saucepan: { pictures: ['saucepan'] },
  wheel: { pictures: ['wheel'] },
  skull: { pictures: ['skull'] },
  chain: { pictures: ['chain'] },
  skeleton: { pictures: ['skeleton'] },
  lute: { pictures: ['lute'] },
  dicecup: { pictures: ['dicecup'] },
};
/** Which natural things come up, and how often: plants three times as often as one rock kind. Claude's guess. */
const NATURAL = ['boulder', 'stones', 'log', 'roots', 'stump', 'mussels', 'plant', 'plant', 'plant', 'bigPlant'];
/** The junk. */
const JUNK = Object.keys(OBSTACLES).filter((k) => !OBSTACLES[k].natural);
/** A long obstacle's parts are this many radii apart. Claude's guess. */
const PART_EVERY = 1.3;

/** Each pictured obstacle's collision circles, read off its pixels: [x, y, radius] from the picture's middle,
 * unturned. One circle for a roundish thing, a row along a long one. From the art (src/scene/race-sprites.js): redo if it changes. */
const PICTURE_PARTS = {"hornwort":[[0.23,-0.25,4.93]],"canadian-waterweed":[[-0.87,-0.73,4.58]],"quillwort":[[-0.01,-0.74,5.06]],"quillwort-big":[[-0.14,-1.88,10.18]],"water-lobelia":[[0.61,1.72,4.42]],"lace-plant":[[-0.74,-0.07,4.91]],"lace-plant-big":[[-1.11,-0.27,9.64]],"waterwheel-plant":[[-0.04,-0.13,4.71]],"marimo":[[-0.11,-0.43,5.34]],"marimo-big":[[-0.12,-1.12,10.61]],"boot":[[-0.88,0.88,4.82]],"chest":[[0.0,0.0,4.89]],"flask":[[0.0,0.95,4.16]],"dagger":[[-4.75,0.0,2.25],[-2.38,0.0,2.25],[-0.0,0.0,2.25],[2.37,0.0,2.25],[4.75,0.0,2.25]],"stein":[[0.0,-0.6,5.69]],"candle":[[0.0,0.0,2.85]],"saucepan":[[-1.69,0.0,6.08]],"wheel":[[0.0,0.0,4.1]],"skull":[[0.0,-0.28,4.06]],"chain":[[-6.2,0.0,1.8],[-4.13,0.0,1.8],[-2.07,0.0,1.8],[0.0,0.0,1.8],[2.07,0.0,1.8],[4.13,0.0,1.8],[6.2,0.0,1.8]],"skeleton":[[-4.25,0.0,2.25],[-1.42,0.0,2.25],[1.42,0.0,2.25],[4.25,0.0,2.25]],"lute":[[-4.4,0.0,3.6],[0.0,0.0,3.6],[4.4,0.0,3.6]],"dicecup":[[0.15,-0.37,4.63]]};

const TAU = Math.PI * 2;
const angW = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Something for the page to show once. Changes the run. */
function show(run, fx) {
  run.fx.push({ ...fx, id: ++run.ids, at: run.clock });
}

/** How long an effect stays in run.fx, seconds. */
const FX_LIFE = 1.2;
/** Where floating words appear: above the fish, which the view keeps near the middle. */
const WORDS_AT = { x: 128, y: 100 };
/** Where the countdown stands: big, above the fish (which the view keeps near the middle): its words' foot. */
const COUNT_AT = { x: 128, y: 98 };

/** The course's own stream of numbers, from the seed: drawing more here never shifts anything else. */
function courseDraws(seed, stream = 'course') {
  const rng = createRng(deriveSeed(seed, stream));
  const dice = diceFor(rng);
  return {
    f: () => rng.next(),
    range: (a, b) => a + (b - a) * rng.next(),
    int: (a, b) => dice.getRandomNumber(a, b),
    pick: (list) => list[rng.int(list.length)],
    chance: (p) => rng.next() < p,
    sign: () => (rng.next() < 0.5 ? -1 : 1),
  };
}

function catmull(p, closed, steps) {
  const out = [], n = p.length, segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = p[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  if (!closed) out.push({ x: p[n - 1].x, y: p[n - 1].y });
  return out;
}

function resample(p, closed, gap) {
  const out = [{ x: p[0].x, y: p[0].y }];
  let need = gap;
  const m = closed ? p.length : p.length - 1;
  for (let i = 0; i < m; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b.x - a.x, b.y - a.y);
    let pos = 0;
    while (L - pos >= need) { pos += need; const t = pos / L; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); need = gap; }
    need -= L - pos;
  }
  if (closed) { const l = out[out.length - 1]; if (Math.hypot(l.x - out[0].x, l.y - out[0].y) < gap / 2) out.pop(); }
  return out;
}

/** No bend tighter than the course is wide, and no two parts of it too close. */
function validCourse(cl, closed, hw) {
  const S = FISH_RACE.shape, N = cl.length, g = 3;
  for (let i = 0; i < N; i++) {
    const ia = closed ? (i - g + N) % N : i - g, ic = closed ? (i + g) % N : i + g;
    if (ia < 0 || ic >= N) continue;
    const a = cl[ia], b = cl[i], c = cl[ic];
    const ab = Math.hypot(b.x - a.x, b.y - a.y), bc = Math.hypot(c.x - b.x, c.y - b.y), ca = Math.hypot(a.x - c.x, a.y - c.y);
    const area = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    if (area > 1e-6 && (ab * bc * ca) / (4 * area) < hw + S.bendRoom) return false;
  }
  const clear = 2 * hw + S.armGap, skip = Math.ceil((clear * 1.7) / FISH_RACE.pointGap);
  for (let i = 0; i < N; i += 2) for (let j = i + skip; j < N; j += 2) {
    if (closed && N - (j - i) < skip) continue;
    if (Math.hypot(cl[i].x - cl[j].x, cl[i].y - cl[j].y) < clear) return false;
  }
  return true;
}

/** The track point i, wrapped round a loop or held to a run's ends. */
export const at = (C, i) => (C.loop ? ((i % C.N) + C.N) % C.N : clamp(i, 0, C.N - 1));
/** Track points from b to a, the short way round a loop. */
export function ahead(C, a, b) {
  let d = a - b;
  if (C.loop) { d = ((d % C.N) + C.N) % C.N; if (d > C.N / 2) d -= C.N; }
  return d;
}
/** A point beside track point i: `along` pixels along it, `side` pixels across it (positive to its right). */
export function beside(C, i, along, side) {
  return { x: C.cx[i] + C.tx[i] * along + C.nx[i] * side, y: C.cy[i] + C.ty[i] * along + C.ny[i] * side };
}

/** Builds the course for a seed at a spot: its middle line, obstacles, hazards and the line the fish follow. */
function buildCourse(seed, spotId, kind, wind = null, long = 1, upstream = false) {
  const K = FISH_RACE, S = K.shape, spot = raceSpot(spotId), r = courseDraws(seed), PT = K.pointGap;
  const rolled = r.chance(K.loopChance), loop = kind ? kind === 'loop' : rolled; // drawn either way: the seed's course stays the seed's
  const dir0 = r.chance(0.5) ? -Math.PI / 2 : 0; // up or right (owner)
  let cl = null, hw = 0;
  for (let tryNo = 0; tryNo < S.tries; tryNo++) {
    const damp = Math.pow(S.retryDamp, tryNo), ctrl = [];
    hw = r.range(K.halfMin, K.halfMax);
    if (loop) {
      // longer: more corners round a wider loop, the same distance apart, so the bends stay as they are
      const n = Math.round(r.int(S.loopCornersMin, S.loopCornersMax) * long), R = r.range(S.loopRadiusMin, S.loopRadiusMax) * long, amp = r.range(S.wobbleMin, S.wobbleMax) * damp;
      for (let k = 0; k < n; k++) {
        const a = ((k + r.range(-S.loopJitter, S.loopJitter)) / n) * TAU;
        let rad = R * (1 + amp * (r.f() * 2 - 1));
        if (r.chance(S.pinch * damp)) rad *= S.pinchBy;
        ctrl.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad * S.stretch });
      }
    } else {
      const n = Math.round(r.int(S.legsMin, S.legsMax) * long); // longer: more legs, each as long as ever
      let h = dir0, x = 0, y = 0;
      ctrl.push({ x, y });
      for (let k = 0; k < n; k++) {
        if (k > 1) h += r.range(-S.legTurn, S.legTurn) * damp;
        h = clamp(h, dir0 - S.legStray, dir0 + S.legStray);
        const leg = r.range(S.legMin, S.legMax);
        x += Math.cos(h) * leg; y += Math.sin(h) * leg;
        ctrl.push({ x, y });
      }
    }
    cl = resample(catmull(ctrl, loop, S.smooth), loop, PT);
    if (validCourse(cl, loop, hw)) break;
  }
  if (loop) { // start on the straightest stretch, then turn the loop so the start heads up or right (owner)
    const M = cl.length, hd = (i) => { const a = cl[(i - 1 + M) % M], b = cl[(i + 1) % M]; return Math.atan2(b.y - a.y, b.x - a.x); };
    let best = 0, bestTurn = Infinity;
    for (let i = 0; i < M; i++) {
      let turn = 0;
      for (let q = -S.straightLook; q < S.straightLook; q++) turn += Math.abs(angW(hd((i + q + 1 + M) % M) - hd((i + q + M) % M)));
      if (turn < bestTurn - 1e-9) { bestTurn = turn; best = i; }
    }
    cl = cl.slice(best).concat(cl.slice(0, best));
    const rot = dir0 - hd(0), cs = Math.cos(rot), sn = Math.sin(rot);
    cl = cl.map((p) => ({ x: p.x * cs - p.y * sn, y: p.x * sn + p.y * cs }));
  }
  const N = cl.length;
  const C = { seed, spot: spotId, look: spot.look, loop, N, hw, pt: PT, cx: [], cy: [], tx: [], ty: [], nx: [], ny: [], th: [] };
  for (let i = 0; i < N; i++) { C.cx.push(cl[i].x); C.cy.push(cl[i].y); }
  for (let i = 0; i < N; i++) {
    const a = at(C, i - 1), b = at(C, i + 1), th = Math.atan2(C.cy[b] - C.cy[a], C.cx[b] - C.cx[a]);
    C.th.push(th); C.tx.push(Math.cos(th)); C.ty.push(Math.sin(th)); C.nx.push(-Math.sin(th)); C.ny.push(Math.cos(th));
  }
  const obs = [], preds = [], eels = [], vents = [], cons = [], cur = new Array(N).fill(0);
  const fr = K.fishRadius, lim = hw - fr - S.lineRoom, need = 2 * fr + S.passRoom;
  const last = () => cons[cons.length - 1];
  const spacedFrom = (w, off) => { const p = last(); return p ? p.i + p.w + w + Math.ceil((Math.abs(off - p.off) / PT) * K.swerve) + 2 : 0; };
  const end = loop ? N - S.endLoop : N - S.endRun;
  let i = loop ? S.firstLoop : S.firstRun, lastPred = -Infinity;
  while (i < end) {
    if (i > S.firstRun + 10 && r.chance(K.calm)) { i += r.int(K.calmMin, K.calmMax); continue; } // a clear stretch
    // upstream (14.5) the currents run against the fish (a negative strength) and come more often; the draws are the same
    if (r.chance(spot.current * (upstream ? K.upstreamMore : 1))) { const len = r.int(K.currentLenMin, K.currentLenMax), s = r.range(K.currentMin, K.currentMax) * (upstream ? -1 : 1); for (let k = 0; k < len; k++) cur[at(C, i + k)] = s; }
    if (spot.predators.length && i > K.predatorFrom && i - lastPred > K.predatorSpacing && r.chance(K.predatorChance)) {
      const kind = r.pick(spot.predators), burst = fishSpeed(kind)?.[0] ?? K.speedUsual; // its own burst: quicker lunges, shorter sweeps
      preds.push({ kind, i, reach: hw + K.predatorReach, every: r.range(K.sweepMin, K.sweepMax) / (1 + K.predatorPerStep * (burst - K.speedUsual)), phase: r.range(0, TAU) });
      lastPred = i; i += r.int(K.gapMin + 6, K.gapMax + 2); continue;
    }
    if (r.chance(spot.eel)) {
      const side = r.sign(), off = -side * (hw - S.lineRoom - fr - 2 * S.passRoom), w = 3, ii = Math.max(i, spacedFrom(w, off));
      if (ii >= end) break;
      eels.push({ i: ii, side, reach: hw * r.range(K.eelReachMin, K.eelReachMax), every: r.range(K.eelEveryMin, K.eelEveryMax), phase: r.f() });
      cons.push({ i: ii, off, w }); i = ii + r.int(K.gapMin, K.gapMax); continue;
    }
    if (r.chance(K.ventChance)) {
      const off = r.range(-hw * 0.55, hw * 0.55), w = 2, ii = Math.max(i, spacedFrom(w, off));
      if (ii >= end) break;
      vents.push({ i: ii, side: off, r: K.ventRadius }); cons.push({ i: ii, off, w }); i = ii + r.int(K.gapMin, K.gapMax); continue;
    }
    // an obstacle: a natural one (rock, plant, log) or the tavern's junk, as the game's junk table names it
    const kind = r.chance(K.natural) ? r.pick(NATURAL) : r.pick(JUNK), d = OBSTACLES[kind];
    let pic = null, turn = 0, flip = false, rot = 0, offsets;
    if (d.pictures) { // a picture: its own collision circles, turned by quarters and maybe mirrored
      pic = r.pick(d.pictures); turn = r.int(0, 3); flip = r.chance(0.5);
      offsets = PICTURE_PARTS[pic].map(([x, y, rad]) => { const p = turned(flip ? -x : x, y, turn); return { dx: p.x, dy: p.y, r: rad }; });
    } else { // drawn by code: round, or long along any angle
      const rad = r.range(d.r[0], d.r[1]), L = d.long ? rad * d.long : 0;
      rot = r.range(0, TAU);
      if (!L) offsets = [{ dx: 0, dy: 0, r: rad }];
      else {
        const n = Math.max(2, Math.ceil(L / (rad * PART_EVERY)) + 1);
        offsets = Array.from({ length: n }, (_, k) => { const s2 = (-0.5 + k / (n - 1)) * (L - 2 * rad); return { dx: Math.cos(rot) * s2, dy: Math.sin(rot) * s2, r: rad }; });
      }
    }
    // how far it reaches along the course and across it, from its middle
    const tx0 = C.tx[i], ty0 = C.ty[i], nx0 = C.nx[i], ny0 = C.ny[i];
    let lo = Infinity, hi = -Infinity, eA = 0;
    for (const p of offsets) {
      const along = p.dx * tx0 + p.dy * ty0, across = p.dx * nx0 + p.dy * ny0;
      lo = Math.min(lo, across - p.r); hi = Math.max(hi, across + p.r); eA = Math.max(eA, Math.abs(along) + p.r);
    }
    const eS = (hi - lo) / 2;
    let side = r.range(-hw + eS * S.inBank, hw - eS * S.inBank) - (hi + lo) / 2;
    let gl = side + lo + hw, gr = hw - side - hi;
    if (Math.max(gl, gr) < need) { side = gl > gr ? -hw + need - lo : hw - need - hi; gl = side + lo + hw; gr = hw - side - hi; }
    let left = gl >= gr;
    if (gl >= need + S.bothSides && gr >= need + S.bothSides) left = r.chance(0.5);
    const off = clamp(left ? (-hw + side + lo) / 2 : (hw + side + hi) / 2, -lim, lim);
    const w = Math.ceil((eA + fr + S.lineClear) / PT), ii = Math.max(i, spacedFrom(w, off));
    if (ii >= end) break;
    const o = { id: obs.length, kind, pic, turn, flip, rot, i: ii, side, offsets, eA, w, r: Math.max(...offsets.map((p) => Math.hypot(p.dx, p.dy) + p.r)) };
    cons.push({ i: ii, off, w, o }); obs.push(o);
    i = ii + r.int(K.gapMin, K.gapMax);
  }
  for (const o of obs) {
    const c = beside(C, o.i, 0, o.side);
    o.x = c.x; o.y = c.y;
    o.wp = o.offsets.map((p) => ({ x: o.x + p.dx, y: o.y + p.dy, r: p.r }));
  }
  // the line the fish follow, weaving round the obstacles; any obstacle it can't clear is taken out
  C.off = new Array(N).fill(0); C.gx = new Array(N).fill(0); C.gy = new Array(N).fill(0);
  for (let round = 0; round < 40; round++) {
    cons.sort((a, b) => a.i - b.i);
    buildLine(C, cons);
    const bad = new Set();
    for (const c of cons) {
      if (!c.o) continue;
      for (let k = -c.o.w - 6; k <= c.o.w + 6 && !bad.has(c); k++) {
        const j = at(C, c.o.i + k);
        for (const p of c.o.wp) if (Math.hypot(C.gx[j] - p.x, C.gy[j] - p.y) < p.r + fr + 1) { bad.add(c); break; }
      }
    }
    if (!bad.size) break;
    for (const c of bad) { cons.splice(cons.indexOf(c), 1); obs.splice(obs.indexOf(c.o), 1); }
  }
  for (const v of vents) { const q = beside(C, v.i, 0, v.side); v.x = q.x; v.y = q.y; }
  for (const p of preds) p.len = Math.round(fishLength(content.fish[p.kind]?.size?.max ?? 40) * K.predatorScale);
  Object.assign(C, { obs, preds, eels, vents, cur, start: loop ? 0 : S.startPoint, finish: loop ? 0 : N - S.finishBack });
  C.length = (loop ? N : N - 1) * PT;
  windLanes(C, seed, wind);
  return C;
}

/** The wind's lanes (from the seed's own 'wind' stream, so the course's shape is the same in any weather): stretches
 * where the water flows the wind's way. wa is the flow along the course (+ with you), wc across it. The world is
 * north up: x east, y south, so a wind from bearing B blows toward (−sin B, cos B). */
function windLanes(C, seed, wind) {
  const K = FISH_RACE, N = C.N, wa = new Array(N).fill(0), wc = new Array(N).fill(0);
  Object.assign(C, { wa, wc, lanes: [] });
  if (!wind || !(wind.level > 0)) return;
  const r = courseDraws(seed, 'wind'), s = K.windPerLevel * wind.level, dense = 1 + wind.level / 3;
  const base = wind.from === null || wind.kind === 'variable' ? null : (wind.from * Math.PI) / 180;
  const end = C.loop ? N : N - FISH_RACE.shape.endRun;
  let i = Math.round(r.range(K.windGapMin, K.windGapMax) / dense / 2);
  while (i < end) {
    const len = Math.round(r.range(K.windLenMin, K.windLenMax)), veer = r.range(-K.windVeer, K.windVeer), any = r.range(0, TAU);
    const B = base === null ? any : base + (wind.kind === 'unsettled' ? veer : 0), tx = -Math.sin(B), ty = Math.cos(B);
    C.lanes.push({ i, len, tx, ty });
    for (let k = 0; k < len; k++) {
      const j = at(C, i + k), ramp = Math.min(1, (k + 1) / 6, (len - k) / 6);
      wa[j] = (tx * C.tx[j] + ty * C.ty[j]) * s * ramp;
      wc[j] = (tx * C.nx[j] + ty * C.ny[j]) * s * ramp;
    }
    i += len + Math.round(r.range(K.windGapMin, K.windGapMax) / dense);
  }
}

/** The line the fish follow: held beside each obstacle, eased from one to the next. */
function buildLine(C, cons) {
  const N = C.N, off = C.off;
  off.fill(0);
  const ease = (a, b, va, vb) => {
    const len = b - a;
    if (len <= 0) return;
    for (let k = 0; k <= len; k++) { const s = (1 - Math.cos((Math.PI * k) / len)) / 2; off[at(C, a + k)] = va + (vb - va) * s; }
  };
  if (cons.length) {
    for (let q = 0; q < cons.length - 1; q++) { const a = cons[q], b = cons[q + 1]; ease(a.i + a.w, b.i - b.w, a.off, b.off); }
    const f = cons[0], l = cons[cons.length - 1];
    if (C.loop) ease(l.i + l.w, f.i - f.w + N, l.off, f.off);
    else { ease(0, f.i - f.w, 0, f.off); ease(l.i + l.w, N - 1, l.off, 0); }
    for (const c of cons) for (let k = -c.w; k <= c.w; k++) off[at(C, c.i + k)] = c.off;
  }
  for (let i = 0; i < N; i++) { C.gx[i] = C.cx[i] + C.nx[i] * off[i]; C.gy[i] = C.cy[i] + C.ny[i] * off[i]; }
}

/** A quarter turn, `q` times: whole pixels stay whole. */
export function turned(x, y, q) {
  for (let k = 0; k < q; k++) [x, y] = [-y, x];
  return { x, y };
}

/** A fish's length in pixels from the most it grows, the game's rule (shapeOf in src/scene/fish-art.js). */
function fishLength(cm) {
  return Math.round(Math.max(FISH_LENGTH.min, Math.min(FISH_LENGTH.max, FISH_LENGTH.base + FISH_LENGTH.perDoubling * Math.log2(cm / FISH_LENGTH.from))));
}

/** How fast the fish turns at a speed, radians a second. */
function turnRate(v) {
  const K = FISH_RACE;
  if (v >= K.top) return (K.turnFast * K.top) / v;
  return K.turnFast + (K.turnSlow - K.turnFast) * Math.pow(1 - v / K.top, K.turnCurve);
}

/** The track point nearest (x, y), looked for near `from`. */
function nearest(C, x, y, from, back, fwd) {
  let best = from, bd = Infinity;
  for (let k = -back; k <= fwd; k++) {
    let j = from + k;
    if (C.loop) j = ((j % C.N) + C.N) % C.N;
    else if (j < 0 || j >= C.N) continue;
    const dx = C.cx[j] - x, dy = C.cy[j] - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = j; }
  }
  return best;
}

/** A predator at time t: where it is across the course, and which way it faces. */
export function predatorAt(C, p, t) {
  const ph = (TAU * t) / p.every + p.phase, u = clamp(Math.sin(ph) * FISH_RACE.sweepLinger, -1, 1), side = p.reach * u, dir = Math.cos(ph) >= 0 ? 1 : -1, i = p.i;
  return { x: C.cx[i] + C.nx[i] * side, y: C.cy[i] + C.ny[i] * side, h: Math.atan2(C.ny[i] * dir, C.nx[i] * dir), side };
}
/** How far out an eel is, 0 in its burrow to 1 at full lunge, at time t. */
export function eelOut(e, t) {
  const u = (((t / e.every + e.phase) % 1) + 1) % 1;
  return u < 0.12 ? u / 0.12 : u < 0.42 ? 1 : u < 0.56 ? 1 - (u - 0.42) / 0.14 : 0;
}

/** A racing fish, at the start, `side` pixels across. */
function newFish(C, side, ai, mul = 1, laps = FISH_RACE.laps, mulC = mul) {
  const i = C.start;
  return { x: C.cx[i] + C.nx[i] * side, y: C.cy[i] + C.ny[i] * side, h: C.th[i], v: 0, idx: i, lap: 0, half: false,
    stun: 0, rec: 0, pause: 0, done: false, finish: 0, hits: 0, deaths: 0, cd: {}, wary: [], ai, prog: 0, plan: null, mul, mulC, laps };
}

function crash(f, thing, ev, stun) {
  f.v *= FISH_RACE.crashKeeps; f.stun = stun; f.rec = stun + FISH_RACE.recover; f.hits += 1;
  if (ev) ev({ kind: 'bonk', thing, wx: f.x, wy: f.y });
}

/** One physics tick for one fish: `hold` is the button. ev(fx) hears what happens, for the player. */
function swim(C, f, hold, tick, ev) {
  const K = FISH_RACE, S = K.shape, dt = S.tick, fr = K.fishRadius;
  if (f.done) return;
  if (f.pause > 0) { f.pause -= dt; return; }
  const t = tick * dt, prev = f.idx;
  f.idx = nearest(C, f.x, f.y, prev, S.searchBack, S.searchAhead);
  // a fish's speeds: its burst (top, f.mul) and cruise (let go, f.mulC), with the water's warmth; a current or wind
  // lane with it raises its top, into it lowers it
  const m = f.mul ?? 1, top = K.top * m, crawl = K.crawl * (f.mulC ?? m), c = C.cur[f.idx] + (C.wa?.[f.idx] ?? 0), side = C.wc?.[f.idx] ?? 0;
  const cap = Math.max(crawl, top + c * K.currentTop);
  if (f.stun > 0) { f.stun -= dt; f.v = Math.max(0, f.v - K.stunDrag * dt); }
  else if (hold) { if (f.v < cap) f.v = Math.min(cap, f.v + K.accel * (1 - K.accelFade * Math.min(1, f.v / top)) * dt); }
  else if (f.v > crawl) f.v = Math.max(crawl, f.v - K.brake * dt);
  else f.v = Math.min(crawl, f.v + K.accel * dt);
  if (f.v > cap) f.v = Math.max(cap, f.v - K.overDrop * dt);
  if (f.rec > 0) f.rec -= dt;
  // it steers itself toward its line, a little ahead: slower turns tighter
  const look = f.rec > 0 ? C.pt * 2 : K.look + K.lookSpeed * f.v, j = at(C, f.idx + Math.round(look / C.pt));
  const want = Math.atan2(C.gy[j] - f.y, C.gx[j] - f.x), most = turnRate(f.v) * (f.stun > 0 ? 0.5 : 1) * dt;
  f.h = angW(f.h + clamp(angW(want - f.h), -most, most));
  f.x += Math.cos(f.h) * f.v * dt + (c ? C.tx[f.idx] * c * K.currentDrift * dt : 0) + (side ? C.nx[f.idx] * side * K.currentDrift * K.windCross * dt : 0);
  f.y += Math.sin(f.h) * f.v * dt + (c ? C.ty[f.idx] * c * K.currentDrift * dt : 0) + (side ? C.ny[f.idx] * side * K.currentDrift * K.windCross * dt : 0);
  // the banks
  {
    const i = f.idx, dx = f.x - C.cx[i], dy = f.y - C.cy[i], d = dx * C.nx[i] + dy * C.ny[i], edge = C.hw - fr;
    if (Math.abs(d) > edge) {
      const s = Math.sign(d), nx = C.nx[i] * s, ny = C.ny[i] * s;
      f.x -= nx * (Math.abs(d) - edge); f.y -= ny * (Math.abs(d) - edge);
      const into = (Math.cos(f.h) * nx + Math.sin(f.h) * ny) * f.v;
      if (into > K.bankCrash && f.stun <= 0) { crash(f, 'bank', ev, K.stunBank); f.h = angW(C.th[i] - s * 0.45); }
      else { f.h = angW(f.h + clamp(angW(C.th[i] - f.h), -0.08, 0.08)); f.v *= 0.985; }
    }
  }
  // obstacles
  for (const o of C.obs) {
    if (Math.abs(ahead(C, o.i, f.idx)) > o.w + 4) continue;
    for (const p of o.wp) {
      const dx = f.x - p.x, dy = f.y - p.y, dd = Math.hypot(dx, dy), m = p.r + fr;
      if (dd >= m || dd < 1e-6) continue;
      const nx = dx / dd, ny = dy / dd, dn = Math.cos(f.h) * nx + Math.sin(f.h) * ny, into = -dn * f.v;
      f.x = p.x + nx * m; f.y = p.y + ny * m;
      if (into > K.bonkCrash && f.stun <= 0) {
        crash(f, o.pic ?? o.kind, ev, K.stun);
        f.h = Math.atan2(Math.sin(f.h) - 2 * ny * Math.min(0, dn), Math.cos(f.h) - 2 * nx * Math.min(0, dn));
      } else if (into > 0) { // slide round it; head on, slide toward the line
        let sx = Math.cos(f.h) - nx * dn, sy = Math.sin(f.h) - ny * dn;
        if (Math.hypot(sx, sy) < 0.3) { const s2 = Math.sign((C.gx[f.idx] - p.x) * -ny + (C.gy[f.idx] - p.y) * nx) || 1; sx = -ny * s2; sy = nx * s2; }
        f.h = Math.atan2(sy, sx); f.v *= 0.97;
      }
    }
  }
  // predators: eaten means back before it (owner)
  for (let q = 0; q < C.preds.length; q++) {
    const p = C.preds[q];
    if (Math.abs(ahead(C, p.i, f.idx)) > 8) continue;
    const s = predatorAt(C, p, t), hx = s.x + Math.cos(s.h) * p.len * S.head, hy = s.y + Math.sin(s.h) * p.len * S.head;
    if (Math.hypot(f.x - hx, f.y - hy) < p.len * S.headR + fr - S.forgive || Math.hypot(f.x - s.x, f.y - s.y) < p.len * S.bodyR + fr - S.forgive) {
      const ox = f.x, oy = f.y, back = p.i - K.respawnBack, ni = C.loop ? at(C, back) : Math.max(C.start, back);
      if (C.loop && back < 0) { f.lap = Math.max(0, f.lap - 1); f.half = true; }
      Object.assign(f, { idx: ni, x: C.gx[ni], y: C.gy[ni], h: C.th[ni], v: 0, stun: 0, rec: 0, pause: f.ai ? K.rivalEatenPause : K.eatenPause, plan: null });
      f.deaths += 1;
      if (!f.wary.includes(q)) f.wary.push(q);
      if (ev) ev({ kind: 'eaten', fish: p.kind, wx: ox, wy: oy });
      return;
    }
  }
  const coolTicks = (s) => Math.round(s / dt);
  for (let k = 0; k < C.eels.length; k++) {
    const e = C.eels[k];
    if (Math.abs(ahead(C, e.i, f.idx)) > 4) continue;
    const out = eelOut(e, t);
    if (out < 0.05 || (f.cd['e' + k] ?? -Infinity) > tick - coolTicks(K.eelCooldown)) continue;
    const i = e.i, dx = f.x - C.cx[i], dy = f.y - C.cy[i], a = dx * C.tx[i] + dy * C.ty[i], l = dx * C.nx[i] + dy * C.ny[i], tip = e.side * (C.hw + K.eelBurrow - e.reach * out);
    if (Math.abs(a) < K.eelThick + fr && (e.side > 0 ? l > tip - fr : l < tip + fr)) {
      f.cd['e' + k] = tick;
      crash(f, 'eel', ev, K.eelStun);
      const push = (K.eelThick + fr - Math.abs(a)) * (a > 0 ? 1 : -1);
      f.x += C.tx[i] * push; f.y += C.ty[i] * push;
    }
  }
  for (let k = 0; k < C.vents.length; k++) {
    const v = C.vents[k];
    if (Math.abs(ahead(C, v.i, f.idx)) > 4 || (f.cd['v' + k] ?? -Infinity) > tick - coolTicks(K.ventCooldown)) continue;
    if (Math.hypot(f.x - v.x, f.y - v.y) < v.r + fr / 2) {
      f.cd['v' + k] = tick;
      f.v = Math.min(K.top * K.ventCap, Math.max(f.v, K.top * K.ventFloor) + K.ventBoost); f.stun = 0;
      if (ev) ev({ kind: 'vent', wx: v.x, wy: v.y });
    }
  }
  // how far along, laps, the finish
  const ni = f.idx;
  if (C.loop) {
    if (ni > C.N * S.halfFrom && ni < C.N * S.halfTo) f.half = true;
    if (prev > C.N * S.lapFrom && ni < C.N * S.lapTo && f.half) {
      f.lap += 1; f.half = false;
      if (f.lap >= (f.laps ?? K.laps)) { f.done = true; f.finish = tick + 1; }
      else if (ev) ev({ kind: 'lap', lap: f.lap, last: f.lap === (f.laps ?? K.laps) - 1 });
    }
    f.prog = (f.lap * C.N + ni + (f.half || ni < C.N / 2 ? 0 : -C.N)) * C.pt;
  } else {
    f.prog = ni * C.pt;
    if (ni >= C.finish) { f.done = true; f.finish = tick + 1; }
  }
}

/** The rival's button: hold while slower than its plan allows, braking ahead for bends and for predators. */
function rivalHolds(C, f, tick, pace, wary) {
  const K = FISH_RACE, S = K.shape;
  if (f.stun > 0 || f.pause > 0) return false;
  const plan = C.plans?.[planKey(f.mul ?? 1, f.mulC ?? f.mul ?? 1)] ?? learn(C, f.mul ?? 1, f.mulC ?? f.mul ?? 1), v = f.v, look = Math.ceil((v * v) / (2 * K.brake) / C.pt) + S.brakeLook;
  let target = Infinity;
  for (let k = 0; k <= look; k++) {
    const j = at(C, f.idx + k), vs = plan[j] * pace, can = Math.sqrt(vs * vs + 2 * K.brake * S.brakeShare * k * C.pt);
    if (can < target) target = can;
  }
  // near a predator it watches: try waiting a few ticks before going, on a copy of itself, and pick what survives
  for (let q = 0; q < C.preds.length; q++) {
    const p = C.preds[q], d = ahead(C, p.i, f.idx);
    if (d < -2 || d > K.respawnBack + 2) continue;
    if (((q * 7 + 3) % 20) / 20 >= wary && !f.wary.includes(q)) continue;
    if (!f.plan || f.plan.q !== q || tick >= f.plan.until) {
      let pick = -1;
      for (const w of S.waits) {
        const copy = structuredClone(f);
        let k = 0, ok = true;
        while (k < S.planTicks) {
          const before = copy.deaths;
          swim(C, copy, k >= w, tick + k, null);
          if (copy.deaths > before) { ok = false; break; }
          if (ahead(C, copy.idx, p.i) > S.watchPast) break;
          k++;
        }
        if (ok) { pick = w; break; }
      }
      f.plan = { q, until: tick + S.planKeep, hold: pick === 0 };
    }
    return f.plan.hold;
  }
  return v < target - S.holdGap;
}

/** The rival learns the course: it races it, and wherever it crashes it slows before that spot, again and again. */
export const planKey = (mul, mulC) => `${mul}/${mulC}`;
export function learn(C, mul = 1, mulC = mul) {
  const K = FISH_RACE, S = K.shape, plan = C.cur.map((c, j) => Math.max(K.crawl * mulC, K.top * mul + (c + C.wa[j]) * K.currentTop)), stuck = new Set();
  C.plans = C.plans ?? {};
  C.plans[planKey(mul, mulC)] = plan; // one line per pair of speeds: a faster fish turns wider, so it must brake in other places
  for (let tryNo = 0; tryNo < S.learnTries; tryNo++) {
    const f = newFish(C, 0, true, mul, FISH_RACE.laps, mulC);
    let hit = -1, k = 0;
    while (!f.done && k < 60 * 300) {
      swim(C, f, rivalHolds(C, f, k, 1, 1), k, (e) => { if (e.kind === 'bonk' && hit < 0 && !stuck.has(f.idx)) hit = f.idx; });
      if (hit >= 0) break;
      k++;
    }
    if (hit < 0) break;
    let low = true;
    for (let q = -S.learnBack; q <= 1; q++) { const j = at(C, hit + q); if (plan[j] > K.crawl * mulC + 2) { plan[j] = Math.max(K.crawl * mulC, plan[j] * S.learnCut); low = false; } }
    if (low) stuck.add(hit);
  }
  return plan;
}

/** The course for a run, built once per seed, spot and shape, and kept: the last few, so a retry finds its own. */
const COURSES = new Map();
/** How many courses are kept. */
const COURSES_KEPT = 6;
const SHAPE_KEYS = ['upstreamMore', 'windPerLevel', 'windGapMin', 'windGapMax', 'windLenMin', 'windLenMax', 'windVeer', 'loopChance', 'predatorScale', 'halfMin', 'halfMax', 'pointGap', 'gapMin', 'gapMax', 'calm', 'calmMin', 'calmMax', 'swerve', 'natural', 'predatorChance', 'predatorSpacing', 'predatorFrom', 'ventChance', 'ventRadius', 'fishRadius', 'currentMin', 'currentMax', 'currentLenMin', 'currentLenMax', 'predatorLeast', 'predatorReach', 'sweepMin', 'sweepMax', 'eelReachMin', 'eelReachMax', 'eelEveryMin', 'eelEveryMax', 'predatorPerStep', 'speedUsual'];
const PLAN_KEYS = Object.keys(FISH_RACE).filter((k) => !SHAPE_KEYS.includes(k) && !['countdown', 'laps', 'predatorScale', 'eatenPause', 'respawnBack'].includes(k));
function courseKey(seed, spot, kind, wind = null, long = 1, upstream = false) {
  return `${seed}|${spot}|${kind}|${long}|${upstream}|${JSON.stringify(wind)}|${JSON.stringify(SHAPE_KEYS.map((k) => FISH_RACE[k]))}|${JSON.stringify(FISH_RACE.shape)}`;
}
/** The run's course, as it was built when the run started (shape knobs changed later wait for the next course). */
export function raceCourse(run) {
  const key = run.courseKey ?? courseKey(run.seed, run.spot, run.kind, run.wind, run.long, !!run.upstream);
  let C = COURSES.get(key);
  if (!C) {
    C = buildCourse(run.seed, run.spot, run.kind, run.wind, run.long ?? 1, !!run.upstream);
    COURSES.set(key, C);
    if (COURSES.size > COURSES_KEPT) COURSES.delete(COURSES.keys().next().value);
  }
  const planKey = JSON.stringify(PLAN_KEYS.map((k) => FISH_RACE[k]));
  if (C.planKey !== planKey) { C.plans = {}; C.planKey = planKey; }
  return C;
}

/** The wind as the game gives it (weather.wind, windFrom, windKind), held to the game's scales. */
function windOf(w = {}) {
  const level = clamp(Math.round(w.wind ?? 0), 0, 5), from = typeof w.windFrom === 'number' ? ((Math.round(w.windFrom) % 360) + 360) % 360 : null;
  const kind = from === null ? 'variable' : w.windKind === 'unsettled' ? 'unsettled' : 'steady';
  return { level, from, kind };
}
/** A fish's speeds, { burst, cruise }: the event's own if it gave them (one number for both), else its species'. */
function speedOf(fish, given) {
  const u = FISH_RACE.speedUsual, own = fishSpeed(fish);
  if (given === null || given === undefined) return own ? { burst: own[0], cruise: own[1] } : { burst: u, cruise: u };
  if (typeof given === 'number') return { burst: given, cruise: given };
  return { burst: given.burst ?? u, cruise: given.cruise ?? u };
}
/** A fish's speeds as shares of the usual, top (held, from burst) and crawl (let go, from cruise), with the water's
 * warmth: all from the game. */
/** The fastest a fish may be: 5 for a real one, 6 for a legend (14.5, the league's dorado). */
const SPEED_MOST = 6;
function paceOf(sp, water) {
  const K = FISH_RACE, w = clamp(water, K.waterMin, K.waterMax), warm = 1 + K.waterPerStep * (w - K.waterUsual);
  const one = (s) => Math.round((1 + K.speedPerStep * (clamp(s, 0, SPEED_MOST) - K.speedUsual)) * warm * 1000) / 1000;
  return { top: one(sp.burst), crawl: one(sp.cruise) };
}

/** A new race, waiting for the first tap. `setup` is what the game sets (RACE_SETUP: spot, kind, laps, length, fish, speed,
 * rivalFish, rivalSpeed, level, ghost, guide, weather). */
export function raceStart(seed, view, setup = {}) {
  const S = { ...RACE_SETUP, ...setup }, W = { ...RACE_SETUP.weather, ...(setup.weather ?? {}) };
  const water = W.water ?? W.temperature ?? FISH_RACE.waterUsual, speed = speedOf(S.fish, S.speed), rivalSpeed = speedOf(S.rivalFish ?? S.fish, S.rivalSpeed);
  const laps = clamp(Math.round(S.laps ?? FISH_RACE.laps), 1, 99), long = S.length === 'extra long' ? FISH_RACE.longBy : 1;
  const run = { seed: seed >>> 0, spot: S.spot, kind: S.kind ?? null, laps, long, guide: !!S.guide, fish: S.fish, rivalFish: S.rivalFish ?? S.fish, level: S.level, ghost: !!S.ghost, upstream: !!S.upstream,
    wind: windOf(W), water, speed, rivalSpeed, rand: deriveSeed(seed, 'race'), clock: 0, t: 0, started: false, racing: false,
    count: FISH_RACE.countdown, said: 0, over: null, held: false, spare: 0, tick: 0, me: null, rival: null, fx: [], ids: 0 };
  run.courseKey = courseKey(run.seed, run.spot, run.kind, run.wind, run.long, run.upstream);
  const C = raceCourse(run), mine = paceOf(speed, water), theirs = paceOf(rivalSpeed, water);
  if (!C.plans?.[planKey(theirs.top, theirs.crawl)]) learn(C, theirs.top, theirs.crawl);
  if (run.guide && !C.plans?.[planKey(mine.top, mine.crawl)]) learn(C, mine.top, mine.crawl); // the coloured bubbles read your fish's own best line (DRAW)
  run.me = newFish(C, -C.hw * FISH_RACE.shape.startSide, false, mine.top, laps, mine.crawl);
  run.rival = newFish(C, C.hw * FISH_RACE.shape.startSide, true, theirs.top, laps, theirs.crawl);
  return run;
}

/** The run moved on by dt seconds (at most 1/120 at a time): the countdown, then both fish, tick by tick. */
export function raceStep(run, dt, view) {
  if (!run.started || run.over) return run;
  const next = structuredClone(run), K = FISH_RACE;
  next.clock += dt;
  next.fx = next.fx.filter((f) => next.clock - f.at < FX_LIFE);
  if (!next.racing) {
    next.count -= dt;
    const n = Math.ceil(next.count);
    if (n > 0 && n !== next.said) { next.said = n; show(next, { kind: 'count', n, ...COUNT_AT }); }
    if (next.count <= 0) { next.racing = true; show(next, { kind: 'go', ...COUNT_AT }); }
    return next;
  }
  const C = raceCourse(next), tick = K.shape.tick;
  next.t += dt;
  next.spare += dt;
  const heard = (e) => show(next, { ...e, ...WORDS_AT });
  while (next.spare >= tick && !next.over) {
    next.spare -= tick;
    const rivalWasDone = next.rival.done;
    swim(C, next.me, next.held, next.tick, heard);
    const L = RACE_LEVELS[next.level] ?? RACE_LEVELS.medium;
    swim(C, next.rival, rivalHolds(C, next.rival, next.tick, L.pace, L.wary), next.tick, null);
    next.tick += 1;
    if (next.me.done && !rivalWasDone) next.over = 'won';
    else if (rivalWasDone || next.rival.done) next.over = 'lost';
  }
  return next;
}

/** A press: the first one starts the countdown; after that, held down is swimming fast. */
export function raceTap(run, point) {
  if (run.over) return run;
  const next = structuredClone(run);
  if (!next.started) { next.started = true; return next; }
  next.held = true;
  return next;
}

/** The press let go. */
export function raceRelease(run) {
  if (!run.held) return run;
  return { ...run, held: false };
}

/**
 * fish-race's rules in every minigame's shape (D235). The first press starts the countdown; then held is
 * swimming fast, until let go.
 * @type {import('./minigames.js').MinigameRules}
 */
export const fishRace = {
  start: (game, view, setup) => raceStart(game.seed ?? 1, view, setup),
  tap: raceTap,
  release: raceRelease,
  step: raceStep,
  status: (run) => run.over ?? (run.racing ? 'playing' : run.started ? 'countdown' : 'waiting'),
  // What the game sets for a race (D234): the event's own (`play:`'s words), the spot, the fish, the weather now
  // and the player's "Guided minigames" option.
  setup: (state, game, options) => ({
    spot: state.spot,
    fish: game.species ?? 'roach',
    ...(game.setup ?? {}),
    guide: options.guided,
    weather: { wind: state.weather.wind, windFrom: windFrom(state.wind), windKind: windKind(state.wind), water: state.water },
  }),
};
