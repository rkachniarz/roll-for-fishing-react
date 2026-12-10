// @ts-nocheck
// The fish race's view (14.4, D234): its own scene, top down, a stretch of lakebed seen from above
// following the player's fish, ported from the owner's prototype (drafts/fish-race.html, D227) with its
// drawing kept as it was. The rules are src/engine/fish-race.js's; this draws a run and says its moments, in
// the shape every minigame's drawing has (D235, src/scene/minigames.js: `fishRaceDrawing`).
//
// It draws as the prototype did, one whole pixel at a time (`px`), into a canvas the size of the visible
// scene, which `fishRaceDrawing` shows as a sprite, updated each frame: thousands of single pixels a
// frame (the bed, the porthole's every pixel) are cheap on a 2D canvas and dear as Pixi rectangles.
//
// The fish are the game's own (D230): each species' shape (shapeOf) drawn by the top and back views'
// models (aboveModel, behindModel in src/scene/fish-art.js) at the race's sizes, a new drawing per
// direction (16), frame (8) and size, never a scaled or turned picture (R7.3). The bed's colours are the
// game's underwater palettes (deep.js, swamp-under.js); the plants and junk are src/scene/race-sprites.js.
//
// Placeholders (D105, CR-21): the lakebed per spot (LOOKS: mixes of the game's palettes, until a top-down
// painting per spot), the things drawn by code (rocks, logs, roots, stumps, mussels), the bubble vent and
// the eel's burrow, the map, the progress bar and the porthole's rim.
//
// Trap: Everything random here is looks only, from the course's own `scenery` stream: the rules never read
//   it, so a seed's race is the same whatever is drawn.
// Trap: The porthole and the hold button stand in the bottom left and bottom middle of the visible scene: a
//   press anywhere on the scene still holds (src/main.js), they only show it.
//
// Not type-checked: a port kept line for line with the prototype.

import { Sprite, Texture } from 'pixi.js';
import { t } from '../strings.js';
import { mix, shapeOf, aboveModel, behindModel } from './fish-art.js';
import { RACE_SPRITES as SPRITES } from './race-sprites.js';
import { deriveSeed, mulberry32 } from '../rng.js';
import { FISH_RACE as KNOBS, at, ahead, beside, eelOut, learn, planKey, predatorAt, raceCourse as course, turned } from '../engine/fish-race.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** The game's palettes this is drawn in: the tank's water bands, sand and stones (src/scene/deep.js), and the swamp's
 * underwater colours (src/scene/swamp-under.js). */
const GAME = {
  deep: ['#2f8f9f', '#28808f', '#22717f', '#1c626f', '#16535f', '#11444f'],
  sand: ['#7a6a48', '#5f5238', '#4f4430'],
  stones: [['#4c4e3e', '#3f4232'], ['#5f5238', '#4f4430'], ['#384b43', '#2f4039']],
  swamp: { silt: '#a2ae80', siltDark: '#55623f', mudFar: '#2f3a28', mud: '#3b3d2a', mudNear: '#4a4431', mudGrain: '#2a271c', water1: '#6c8a52', duckweed: '#2f3c24',
    barkLight: '#9a9c8f', bark: '#7b7e73', barkShade: '#5a5e55', barkDark: '#3c413b', moss: '#67862d', limb: '#4a4232', limbShade: '#2d281f', crust: '#7b7154', crustLight: '#a39673', crustGreen: '#5c6a3b' },
};
/** The lakebed by the spot's look: the bank (deeper, weedy), its specks, the bed's edge and middle seen through the
 * water, the bed's grains, and which plants grow on the bank. From the game's palettes; the mixes are guesses (TBD:
 * a top-down painting per spot). */
function bedLook(bank, bankDark, bed2, bed, grains, tufts) { return { bank, bankDark, bed2, bed, grains, tufts }; }
const G = GAME, SW = GAME.swamp;
const LOOKS = {
  reed: bedLook(mix(G.deep[2], '#4c6a26', 0.5), mix(G.deep[3], '#2c4419', 0.55), mix(G.sand[1], G.deep[1], 0.35), mix(G.sand[0], G.deep[0], 0.28), [G.sand[1], G.sand[2], mix(G.sand[0], '#ffffff', 0.18)], ['hornwort', 'canadian-waterweed', 'quillwort']),
  pond: bedLook(G.deep[2], G.deep[3], mix(G.sand[1], G.deep[1], 0.4), mix(G.sand[0], G.deep[0], 0.34), [G.sand[1], G.sand[2], mix(G.sand[0], '#ffffff', 0.18)], ['lace-plant', 'water-lobelia', 'waterwheel-plant']),
  open: bedLook(G.deep[3], G.deep[4], mix(G.sand[1], G.deep[2], 0.45), mix(G.sand[0], G.deep[1], 0.42), [G.sand[1], G.sand[2], G.deep[1]], ['quillwort']),
  rock: bedLook(mix(G.deep[3], G.stones[0][0], 0.5), mix(G.deep[4], G.stones[0][1], 0.5), mix(G.stones[0][0], G.deep[1], 0.3), mix('#8a8a78', G.deep[0], 0.3), [G.stones[0][1], G.stones[1][0], G.stones[2][0]], ['quillwort']),
  deep: bedLook(G.deep[5], mix(G.deep[5], '#000000', 0.3), mix(G.sand[2], G.deep[3], 0.55), mix(G.sand[1], G.deep[2], 0.55), [G.deep[4], G.deep[3], G.sand[2]], []),
  river: bedLook(mix(G.stones[0][0], G.deep[2], 0.35), mix(G.stones[0][1], G.deep[3], 0.35), mix(G.sand[1], '#9a9c8f', 0.35), mix(G.sand[0], '#9a9c8f', 0.4), [G.stones[0][0], G.stones[1][0], SW.barkLight], ['quillwort']),
  bog: bedLook(SW.mud, SW.mudFar, mix(SW.siltDark, SW.water1, 0.3), mix(SW.silt, SW.water1, 0.4), [SW.siltDark, SW.crustGreen, SW.mudNear], ['hornwort', 'canadian-waterweed']),
  sewer: bedLook(SW.mudGrain, '#1d1a14', SW.mudNear, mix(SW.mudNear, SW.water1, 0.25), [SW.mud, SW.mudGrain, SW.limb], []),
};

/** The race's own colours: the coloured bubbles, the map, the hold button, the things drawn by code, from the game's
 * palettes and its page's tokens (docs/ui.md). Placeholders (CR-21) with the drawings they colour. */
const RACE = {
  ghostTint: '#bff3f3',
  vent: SW.barkShade, ventIn: SW.barkDeep ?? '#262b26', bubble: '#e8fbff',
  burrow: '#120d08',
  lineDot: '#fbf1d3',
  /** The bubbles coloured (setup.guide): green, fine at this speed or faster; red, slow down (--good, --bad). */
  guideGo: '#7bdc7f', guideEase: '#ff8000', guideSlow: '#ff8f8f', // --good; orange, the Legendary rarity's; --bad
  current: '#e8fbff', wind: '#e8fbff',
  /** On the map: stretches the wind speeds you up (--good) and slows you down (--bad), toned down to sit on it. */
  mapWith: mix('#7bdc7f', '#9cbcc4', 0.35), mapAgainst: mix('#ff8f8f', '#9cbcc4', 0.35), compass: '#9cbcc4',
  checkA: '#fbf1d3', checkB: '#3a2715',
  bonk: G.sand[0], blood: '#a01e16',
  hud: '#14232b', hudEdge: '#2c4f5e', meDot: '#ffd36b', rivalDot: '#8fe6e0', predDot: '#ff8f8f', mapBed: '#9cbcc4',
  holdDisk: '#1d3540', holdDiskOn: '#2c4f5e', holdRing: '#ffd36b',
  /** The things drawn by code: light, main, shade, dark, from the swamp's bark and crust and the tank's stones. */
  boulder: [SW.barkLight, SW.bark, SW.barkShade, SW.barkDark],
  stones: [mix(G.stones[1][0], '#ffffff', 0.25), G.stones[1][0], G.stones[1][1], G.stones[0][1]],
  log: [SW.crustLight, SW.crust, SW.limb, SW.limbShade],
  roots: [SW.crust, SW.limb, SW.limbShade, SW.barkDark],
  stump: [SW.crustLight, SW.crust, SW.limb, SW.limbShade],
  mussels: ['#5a7090', '#2c3d55', '#1a2433', '#10161f'],
  moss: SW.moss,
};

/** Your fish and the rival at this share of the game's swimming size (the game's "far" view is 0.42, "near" 0.62). Claude's guess. @knob */
const RACER_SCALE = 0.6;

/** Your fish's mark: a 1 px border round it, and a blinking arrow on the way to go at the start, in one colour from
 * the game's style guide (owner: gold for sure; the rest are options to try in the Knobs panel). */
const MARK_COLOURS = {
  gold: '#ffd36b',      // --accent, WoW's gold: headings, event choices (the default)
  ivory: '#f3ead2',     // the chatter text
  orange: '#ff8000',    // the Legendary rarity
  green: '#7bdc7f',     // --good, upsides
  cyan: '#7fd3e3',      // the fish's roll among the floating words (near the rival's dot on the map)
  off: null,            // no border, no arrow
};
/** The bubble stream coloured, Forza style (setup.guide, an option the player turns on in RoF's options): each bubble
 * ahead of your fish are one colour: red when you are too fast for some spot ahead even braking from now, orange
 * when a short let-go would do, green otherwise. It reads
 * your fish's own best line (learn, at its own speed), taken at `margin` of it so red comes a little early; `ahead`
 * track points are coloured, at `alpha` in the main view; `ease` is the seconds of letting go that still count as
 * orange. Looks only: the rules learn the line only when the option is on. Claude's guess: the numbers. @knob */
export const GUIDE = { margin: 0.95, ahead: 44, alpha: 0.8, ease: 0.25 }; // ease: seconds of letting go that still count as orange
/** The colour of the bubble k track points ahead of your fish, or null for the plain one. One colour for them all
 * (owner): green if you are fine for every spot ahead; orange if you are too fast for one, but letting go for at most
 * GUIDE.ease seconds would do (the owner's "slow down a little": on one button, a short let-go); red for more. */
let guideSeen = null, guideNow = null;
function guideColour(run, C, k) {
  if (!run.guide || k < 0 || k > GUIDE.ahead) return null;
  if (guideSeen !== run) { // worked out once a frame
    const K = KNOBS, f = run.me, plan = C.plans?.[planKey(f.mul, f.mulC)] ?? learn(C, f.mul, f.mulC);
    let most = Infinity; // the most you may be going now and still make every spot ahead
    for (let q = 0; q <= GUIDE.ahead; q++) {
      const may = plan[at(C, f.idx + q)] * GUIDE.margin;
      most = Math.min(most, Math.sqrt(may * may + 2 * K.brake * K.shape.brakeShare * q * C.pt));
    }
    const over = f.v - most; // too fast by this much: letting go sheds K.brake a second
    guideSeen = run;
    guideNow = over <= 0 ? RACE.guideGo : over <= K.brake * GUIDE.ease ? RACE.guideEase : RACE.guideSlow;
  }
  return guideNow;
}
/** Your fish's mark: its colour (one of MARK_COLOURS, the owner's gold), the start's arrow for `arrowAfter` seconds into
 * the race, `arrowAhead` pixels ahead of the fish, blinking `blinks` times a second, outlined as the game's words are.
 * Claude's guess: the numbers. @knob */
export const MARK = { colour: 'gold', arrowAfter: 1.5, arrowAhead: 15, blinks: 3, outline: '#000000' };
/** Frames to one beat of the tail, and beats a second slow and fast (the game's SWIM_FRAMES, BEAT_SINK, BEAT_KICK). */
const FISH_FRAMES = 8;
const BEAT = { slow: 5, fast: 16 };
/** The hold button's fish, from behind, at this many times the game's size: a drawing of its own at that size. Claude's guess. @knob */
const BEHIND_SCALE = 2.4;
/** Directions a fish from above is drawn in (the game's DIRECTIONS). */
const DIRECTIONS = 16;

/** A fish drawn from above, facing one of 16 directions, frame k: a list of [x, y, colour] from its middle. A new
 * drawing per direction, frame and size, never a scaled or rotated picture. */
const FISH_ART = new Map();
function fishFromAbove(species, scale, dir, k, tint) {
  const key = `${species}|${scale}|${dir}|${k}|${tint ?? ''}`;
  if (FISH_ART.has(key)) return FISH_ART.get(key);
  const s = shapeOf(species);
  if (!s) return [];
  const a = (dir / DIRECTIONS) * TAU, ca = Math.cos(a), sa = Math.sin(a), cells = new Map();
  const pivot = (s.len / (1 + s.tailLen)) * 0.55;
  aboveModel(s, k, 0.5 / scale, (x, z, layer, colour) => {
    const fwd = (pivot - x) * scale, side = z * scale;
    const X = Math.floor(fwd * ca - side * sa + 0.5), Y = Math.floor(fwd * sa + side * ca + 0.5), key2 = X + ',' + Y;
    const was = cells.get(key2);
    if (!was || layer >= was[3]) cells.set(key2, [X, Y, tint ? mix(colour, tint, 0.55) : colour, layer]);
  });
  const art = [...cells.values()];
  FISH_ART.set(key, art);
  return art;
}

/** The same fish from behind, for the hold button: the game's behindModel, at a size of its own. */
function fishFromBehind(species, scale, k) {
  const key = `behind|${species}|${scale}|${k}`;
  if (FISH_ART.has(key)) return FISH_ART.get(key);
  const cells = new Map();
  const shape = shapeOf(species);
  if (!shape) return [];
  behindModel(shape, k, 0.4 / scale, (x, z, h, colour) => {
    const X = Math.floor(z * scale + 0.5), Y = Math.floor(-h * scale + 0.5), key2 = X + ',' + Y, was = cells.get(key2);
    if (!was || x >= was[3]) cells.set(key2, [X, Y, colour, x]);
  });
  // centred on the body's middle
  const list = [...cells.values()], ys = list.map((c) => c[1]), cy = Math.round((Math.min(...ys) + Math.max(...ys)) / 2);
  const art = list.map(([x, y, c, d]) => [x, y - cy, c, d]);
  FISH_ART.set(key, art);
  return art;
}

/** A picture turned by quarters and maybe mirrored, as [x, y, colour] from its middle: whole pixels, never smeared. */
const PICTURES = new Map();
function picture(id, turn, flip) {
  const key = `${id}|${turn}|${flip}`;
  if (PICTURES.has(key)) return PICTURES.get(key);
  const { rows, keys } = SPRITES[id], H = rows.length, W = rows[0].length, cells = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    let cx = x + 0.5 - W / 2, cy = y + 0.5 - H / 2;
    if (flip) cx = -cx;
    const p = turned(cx, cy, turn);
    cells.push([Math.floor(p.x), Math.floor(p.y), keys[ch]]);
  }));
  PICTURES.set(key, cells);
  return cells;
}

/** The camera: where the play area's middle is in the course, eased after the fish. Looks only. */
let camera = null;
function viewFor(run) {
  const f = run.me, lead = Math.min(66, f.v * 0.5), tx = f.x + Math.cos(f.h) * lead, ty = f.y + Math.sin(f.h) * lead;
  if (!camera || camera.seed !== run.seed || run.clock < camera.clock || Math.hypot(tx - camera.x, ty - camera.y) > 160) camera = { seed: run.seed, x: tx, y: ty, clock: run.clock };
  const k = 1 - Math.exp(-(run.clock - camera.clock) * 4.5);
  camera.x += (tx - camera.x) * k; camera.y += (ty - camera.y) * k; camera.clock = run.clock;
  return { x0: Math.round(camera.x) - 128, y0: Math.round(camera.y) - 128 };
}

/** Everything drawn once per course: the bed as rows of spans, specks, tufts, and the things drawn by code. */
const DECOR = new WeakMap();
function decorFor(C) {
  if (DECOR.has(C)) return DECOR.get(C);
  const scenery = mulberry32(deriveSeed(C.seed, 'scenery')), look = LOOKS[C.look];
  const spans = (rad) => {
    const rows = new Map();
    for (let i = 0; i < C.N; i++) {
      const cx = C.cx[i], cy = C.cy[i], top = Math.ceil(rad);
      for (let dy = -top; dy <= top; dy++) {
        const dx = Math.sqrt(Math.max(0, rad * rad - dy * dy)), y = Math.round(cy) + dy;
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push([Math.round(cx - dx), Math.round(cx + dx)]);
      }
    }
    for (const [y, list] of rows) {
      list.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const s of list) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1] + 1) l[1] = Math.max(l[1], s[1]); else merged.push([s[0], s[1]]); }
      rows.set(y, merged);
    }
    return rows;
  };
  const specks = [], tufts = [], dots = [];
  for (let i = 0; i < C.N; i++) {
    for (let k = 0; k < 3; k++) { const q = beside(C, i, scenery() * 6 - 3, (scenery() * 2 - 1) * C.hw * 0.9); specks.push([Math.round(q.x), Math.round(q.y), look.grains[Math.floor(scenery() * 3)]]); }
    for (const side of [-1, 1]) {
      if (look.tufts.length && scenery() < 0.35) { const q = beside(C, i, 0, side * (C.hw + 6 + scenery() * 26)); tufts.push({ x: Math.round(q.x), y: Math.round(q.y), id: look.tufts[Math.floor(scenery() * look.tufts.length)] + '-tuft', turn: Math.floor(scenery() * 4), flip: scenery() < 0.5 }); }
      for (let k = 0; k < 2; k++) { const q = beside(C, i, scenery() * 6 - 3, side * (C.hw + 6 + scenery() * 70)); dots.push([Math.round(q.x), Math.round(q.y)]); }
    }
  }
  // the things drawn by code: lit from the upper left, shaded through a dithered band, darkest at the far edge
  const things = C.obs.map((o) => {
    if (o.pic) return null;
    const pal = RACE[o.kind], cells = [], inside = (x, y) => o.wp.some((p) => Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) <= p.r * (o.kind === 'boulder' ? lumpy(o, x + 0.5 - o.x, y + 0.5 - o.y) : 1));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of o.wp) { x0 = Math.min(x0, p.x - p.r); y0 = Math.min(y0, p.y - p.r); x1 = Math.max(x1, p.x + p.r); y1 = Math.max(y1, p.y + p.r); }
    for (let y = Math.floor(y0) - 1; y <= Math.ceil(y1) + 1; y++) for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1) + 1; x++) {
      if (!inside(x, y)) continue;
      let best = null, bd = Infinity;
      for (const p of o.wp) { const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y); if (d < bd) { bd = d; best = p; } }
      const dx = (x + 0.5 - best.x) / best.r, dy = (y + 0.5 - best.y) / best.r, v = (dx + dy) * 0.7, even = (x + y) % 2 === 0;
      let c = v < -0.5 ? pal[0] : v < -0.25 ? (even ? pal[0] : pal[1]) : v < 0.3 ? pal[1] : v < 0.55 ? (even ? pal[1] : pal[2]) : pal[2];
      if (!inside(x + 1, y) || !inside(x, y + 1)) c = pal[3];
      if (o.kind === 'stump') { const ring = Math.floor(Math.hypot(dx, dy) * 4); if (ring < 3 && v < 0.55) c = ring % 2 ? pal[1] : pal[0]; }
      if (o.kind === 'mussels' && (x * 7 + y * 13) % 5 === 0) c = pal[3];
      if ((o.kind === 'boulder' || o.kind === 'log') && v < 0.2 && ((x * 31 + y * 17) % 23) < 2) c = RACE.moss;
      if (o.kind === 'roots' && Math.abs(Math.sin((x * 0.9 + y * 0.5) + o.id)) > 0.55 && v > -0.4) continue;
      cells.push([x, y, c]);
    }
    return cells;
  });
  const decor = { ringOut: ring(spans(C.hw + 6), spans(C.hw + 2)), bed2: spans(C.hw + 2), ringIn: ring(spans(C.hw - 1), spans(C.hw - 4)), bed: spans(C.hw - 4), specks, tufts, dots, things };
  DECOR.set(C, decor);
  return decor;
}
/** A boulder's outline wanders in and out with the angle. */
function lumpy(o, dx, dy) {
  const a = Math.atan2(dy, dx);
  return 0.86 + 0.1 * Math.sin(a * 3 + o.id) + 0.06 * Math.sin(a * 5 + o.id * 2);
}
/** The pixels in `outer` and not in `inner`, row by row, as spans. */
function ring(outer, inner) {
  const rows = new Map();
  for (const [y, list] of outer) {
    const cut = inner.get(y) ?? [], out = [];
    for (const [a, b] of list) {
      let x = a;
      for (const [c, d] of cut) { if (d < x || c > b) continue; if (c > x) out.push([x, c - 1]); x = Math.max(x, d + 1); }
      if (x <= b) out.push([x, b]);
    }
    rows.set(y, out);
  }
  return rows;
}

/** A fish's bones, 7 × 3, by a predator's hunting ground. */
const BONES = ['#.#.#..', '#######', '#.#.#..'];

/**
 * @param {(x: number, y: number, w: number, h: number, colour: string, alpha?: number) => void} px
 * @param {(rows: string[], x: number, y: number, colour: string) => void} pattern
 */
function drawRun(px, pattern, run, view) {
  const C = course(run), D = decorFor(C), cam = frameView ?? viewFor(run), t = run.tick * KNOBS.shape.tick, look = LOOKS[C.look];
  const sx = (x) => Math.round(x) - cam.x0, sy = (y) => Math.round(y) - cam.y0, seen = (x, y, m) => sx(x) > view.left - m && sx(x) < view.right + m && sy(y) > -m && sy(y) < 256 + m;
  const ink = (cells, x, y, alpha = 1) => { for (const [cx, cy, c] of cells) px(x + cx, y + cy, 1, 1, c, alpha); };
  const shadow = mix(look.bed, '#000000', 0.32);
  const dirOf = (h) => ((Math.round((h / TAU) * DIRECTIONS) % DIRECTIONS) + DIRECTIONS) % DIRECTIONS;
  const frameOf = (beats) => ((Math.floor(beats * FISH_FRAMES) % FISH_FRAMES) + FISH_FRAMES) % FISH_FRAMES;
  // a racer's tail beats faster the faster it swims (the game's beats, slow to fast)
  const beats = (f) => run.clock * (BEAT.slow + (BEAT.fast - BEAT.slow) * Math.min(1, f.v / KNOBS.top));
  // the start and finish: a checker across the course
  const line = (i) => {
    for (let a = 0; a < 2; a++) for (let s = -C.hw; s < C.hw; s += 2) {
      const q = beside(C, i, a * 2 - 2, s);
      if (seen(q.x, q.y, 4)) px(sx(q.x), sy(q.y), 2, 2, ((a + s / 2) & 1) ? RACE.checkA : RACE.checkB, 0.85);
    }
  };
  line(C.start);
  if (!C.loop) line(C.finish);
  // the line the fish follow, a stream of bubbles 2 pixels across (owner: 1 was too small to notice); ahead of your
  // fish coloured green or red when the player has that option on (GUIDE)
  for (let i = 0; i < C.N; i += 2) {
    if (!seen(C.gx[i], C.gy[i], 2)) continue;
    const g = guideColour(run, C, ahead(C, i, run.me.idx)), x = sx(C.gx[i]), y = sy(C.gy[i]);
    if (g) { px(x - 1, y, 3, 1, g, GUIDE.alpha); px(x, y - 1, 1, 3, g, GUIDE.alpha); } // a round bubble, 3 across, twice as close
    else if (i % 4 === 0) px(x - 1, y - 1, 2, 2, RACE.lineDot, 0.45);
  }
  // wind lanes: pale streaks blowing the wind's way (north up), so you can tell a fast stretch from a slow one
  for (const L of C.lanes ?? []) for (let k = 0; k < L.len; k += 4) {
    const i = at(C, L.i + k);
    if (!seen(C.cx[i], C.cy[i], 60)) continue;
    const ramp = Math.min(1, (k + 1) / 6, (L.len - k) / 6), s = KNOBS.windPerLevel * run.wind.level, shift = ((run.clock * s * 0.9 + k * 5) % 16) - 8;
    for (const f of [-0.7, -0.3, 0.1, 0.5, 0.85]) {
      const q = beside(C, i, 0, f * C.hw), x = q.x + L.tx * shift + ((k * 13 + f * 40) % 7), y = q.y + L.ty * shift;
      for (let d = 0; d < 5; d++) px(sx(x + L.tx * d), sy(y + L.ty * d), 1, 1, RACE.wind, 0.18 + 0.12 * ramp * (d / 4));
    }
  }
  // currents: short streaks drifting along
  for (let i = 0; i < C.N; i += 3) {
    const s = C.cur[i];
    if (!s || !seen(C.cx[i], C.cy[i], 60)) continue;
    const shift = ((((run.clock * s * 0.9 + i * 7) % 18) + 18) % 18) - 9; // a current against the fish (upstream, 14.5) drifts back
    for (const f of [-0.6, -0.2, 0.25, 0.65]) {
      const q = beside(C, i, shift, f * C.hw);
      for (let k = 0; k < 4; k++) px(sx(q.x + C.tx[i] * k), sy(q.y + C.ty[i] * k), 1, 1, RACE.current, 0.4);
    }
  }
  // bones where a predator hunts
  for (const p of C.preds) for (let k = 0; k < 3; k++) {
    const q = beside(C, p.i, (k - 1) * 14, ((k * 37) % 5 - 2) * C.hw * 0.3);
    if (seen(q.x, q.y, 8)) pattern(k % 2 ? BONES.map((r) => [...r].reverse().join('')) : BONES, sx(q.x) - 3, sy(q.y) - 1, '#efe6cf');
  }
  // vents: a crater and rising rings
  for (const v of C.vents) {
    if (!seen(v.x, v.y, 20)) continue;
    for (let y = -v.r; y <= v.r; y++) for (let x = -v.r; x <= v.r; x++) {
      const d = Math.hypot(x, y);
      if (d <= v.r) px(sx(v.x) + x, sy(v.y) + y, 1, 1, d > v.r * 0.82 ? RACE.boulder[3] : d > v.r * 0.55 ? ((x + y) % 2 ? RACE.boulder[2] : RACE.boulder[3]) : '#1d2420');
    }
    for (let k = 0; k < 3; k++) {
      const u = (run.clock * 0.9 + k / 3) % 1, rr = 1 + Math.round(u * v.r * 0.8);
      for (let a = 0; a < 8; a++) px(sx(v.x) + Math.round(Math.cos((a / 8) * TAU) * rr), sy(v.y) + Math.round(Math.sin((a / 8) * TAU) * rr) - k, 1, 1, RACE.bubble, 1 - u);
    }
  }
  // obstacles, each on its shadow
  C.obs.forEach((o, n) => {
    if (!seen(o.x, o.y, o.r + 4)) return;
    if (o.pic) {
      const cells = picture(o.pic, o.turn, o.flip);
      for (const [x, y] of cells) px(sx(o.x) + x + 1, sy(o.y) + y + 2, 1, 1, shadow);
      ink(cells, sx(o.x), sy(o.y));
    } else {
      for (const [x, y] of D.things[n]) px(x - cam.x0 + 1, y - cam.y0 + 2, 1, 1, shadow);
      for (const [x, y, c] of D.things[n]) px(x - cam.x0, y - cam.y0, 1, 1, c);
    }
  });
  // eels: the game's Mainland eel, out of its burrow
  const EEL_LEN = shapeOf('mainland-eel')?.len ?? 40;
  for (const e of C.eels) {
    const b = beside(C, e.i, 0, e.side * (C.hw + KNOBS.eelBurrow));
    if (!seen(b.x, b.y, 90)) continue;
    px(sx(b.x) - 3, sy(b.y) - 2, 7, 5, RACE.burrow);
    const out = eelOut(e, t);
    if (out < 0.02) continue;
    const len = e.reach * out, ux = -C.nx[e.i] * e.side, uy = -C.ny[e.i] * e.side, scale = Math.round(((e.reach + 10) / EEL_LEN) * 20) / 20;
    const half = EEL_LEN * scale * 0.5, cx = b.x + ux * (len - half), cy = b.y + uy * (len - half);
    for (const [x, y, c] of fishFromAbove('mainland-eel', scale, dirOf(Math.atan2(uy, ux)), frameOf(run.clock * BEAT.fast), null)) {
      if ((cx + x - b.x) * ux + (cy + y - b.y) * uy < -1) continue; // still in the burrow
      px(sx(cx) + x, sy(cy) + y, 1, 1, c);
    }
  }
  // predators, under the bank's plants when they wait at the ends
  for (const p of C.preds) {
    const c0 = beside(C, p.i, 0, 0);
    if (!seen(c0.x, c0.y, C.hw + 60)) continue;
    const s = predatorAt(C, p, t), waiting = Math.abs(s.side) > C.hw;
    ink(fishFromAbove(p.kind, KNOBS.predatorScale, dirOf(s.h), frameOf(run.clock * (waiting ? BEAT.slow : BEAT.fast)), null), sx(s.x), sy(s.y));
  }
  // the rival (a fish of its own colours; a ghost, pale and see-through, only if the event says), then yours
  const g = run.rival, tint = run.ghost ? RACE.ghostTint : null;
  if (!(g.pause > 0 && Math.floor(run.clock * 8) % 2)) ink(fishFromAbove(run.rivalFish, RACER_SCALE, dirOf(g.h), frameOf(beats(g)), tint), sx(g.x), sy(g.y), run.ghost ? 0.6 : 1);
  const f = run.me;
  if (!(f.pause > 0 && Math.floor(run.clock * 8) % 2)) {
    const mine = fishFromAbove(run.fish, RACER_SCALE, dirOf(f.h), frameOf(beats(f)), null), mark = MARK_COLOURS[MARK.colour];
    if (mark) { // a 1 px border round your fish, so it stands out from the rival and the bed
      const at = new Set(mine.map(([x, y]) => x + ',' + y)), rim = new Set();
      for (const [x, y] of mine) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!at.has(x + dx + ',' + (y + dy))) rim.add(x + dx + ',' + (y + dy));
      for (const k of rim) { const [x, y] = k.split(',').map(Number); px(sx(f.x) + x, sy(f.y) + y, 1, 1, mark); }
    }
    ink(mine, sx(f.x), sy(f.y));
    // at the start: a small arrow the way to go, blinking, in the mark's colour with a black outline like the game's words
    if (mark && (!run.racing || run.t < MARK.arrowAfter) && Math.floor(run.clock * MARK.blinks * 2) % 2 === 0) {
      const c = Math.cos(f.h), s = Math.sin(f.h), cells = new Set();
      const at = (a, b) => cells.add(Math.round(f.x + c * a - s * b) + ',' + Math.round(f.y + s * a + c * b));
      for (let k = 0; k <= 4; k += 0.5) for (const w of [0, 0.6]) { at(MARK.arrowAhead + 4 - k - w, k); at(MARK.arrowAhead + 4 - k - w, -k); }
      const rim = new Set();
      for (const k of cells) { const [x, y] = k.split(',').map(Number); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (!cells.has(x + dx + ',' + (y + dy))) rim.add(x + dx + ',' + (y + dy)); }
      for (const k of rim) { const [x, y] = k.split(',').map(Number); px(sx(x), sy(y), 1, 1, MARK.outline, 0.8); }
      for (const k of cells) { const [x, y] = k.split(',').map(Number); px(sx(x), sy(y), 1, 1, mark); }
    }
    if (f.stun > 0) for (let k = 0; k < 3; k++) { const a = run.clock * 6 + (k * TAU) / 3; px(sx(f.x + Math.cos(a) * 9), sy(f.y + Math.sin(a) * 9), 1, 1, RACE.lineDot); }
  }
  // what just happened
  for (const e of run.fx) {
    const age = run.clock - e.at;
    if (e.wx === undefined || age > 0.5) continue;
    const colour = e.kind === 'eaten' ? RACE.blood : e.kind === 'vent' ? RACE.bubble : RACE.bonk;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + e.id; px(sx(e.wx + Math.cos(a) * age * 40), sy(e.wy + Math.sin(a) * age * 40), 1, 1, colour, 1 - age * 2); }
  }
  // plants on the bank, over the waiting predators
  for (const q of D.tufts) if (seen(q.x, q.y, 8)) ink(picture(q.id, q.turn, q.flip), sx(q.x), sy(q.y));
  drawHud(px, run, C, view);
  if (PORTHOLE.on) drawPorthole(px, run, C, D, view);
}

/** The corner map, the progress bar and the hold button: all inside the play area, in pixels. */
function drawHud(px, run, C, view) {
  const M = 44, mx = view.right - 50, my = 6;
  px(mx - 1, my - 1, M + 2, M + 2, RACE.hudEdge, 0.9); px(mx, my, M, M, RACE.hud, 0.85);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < C.N; i++) { x0 = Math.min(x0, C.cx[i]); y0 = Math.min(y0, C.cy[i]); x1 = Math.max(x1, C.cx[i]); y1 = Math.max(y1, C.cy[i]); }
  const k = (M - 6) / Math.max(x1 - x0, y1 - y0), ox = mx + 3 + ((M - 6) - (x1 - x0) * k) / 2, oy = my + 3 + ((M - 6) - (y1 - y0) * k) / 2;
  const mp = (x, y) => [Math.round(ox + (x - x0) * k), Math.round(oy + (y - y0) * k)];
  for (let i = 0; i < C.N; i += 3) { const [a, b] = mp(C.cx[i], C.cy[i]), w = C.wa?.[i] ?? 0; px(a, b, 1, 1, w > 3 ? RACE.mapWith : w < -3 ? RACE.mapAgainst : RACE.mapBed); }
  // the wind beside the map: an N (the map is north up, as the course is) and an arrow the way it blows, longer the stronger
  {
    const cx = mx - 9, cy = my + 16;
    ['#..#', '##.#', '#.##', '#..#'].forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && px(cx - 2 + x, my + 1 + y, 1, 1, RACE.compass)));
    const w = run.wind;
    if (w.level > 0 && w.from !== null) {
      const B = (w.from * Math.PI) / 180, tx = -Math.sin(B), ty = Math.cos(B), n = 2 + w.level;
      for (let d = -n; d <= n; d++) px(Math.round(cx + tx * d), Math.round(cy + ty * d), 1, 1, RACE.compass);
      for (const a of [2.5, -2.5]) for (let d = 1; d <= 2; d++) px(Math.round(cx + tx * n + (tx * Math.cos(a) - ty * Math.sin(a)) * d), Math.round(cy + ty * n + (tx * Math.sin(a) + ty * Math.cos(a)) * d), 1, 1, RACE.compass);
    } else if (w.level > 0) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; px(Math.round(cx + Math.cos(a) * 3), Math.round(cy + Math.sin(a) * 3), 1, 1, RACE.compass); }
  }
  for (const p of C.preds) { const [a, b] = mp(C.cx[p.i], C.cy[p.i]); px(a, b, 1, 1, RACE.predDot); }
  const [ga, gb] = mp(run.rival.x, run.rival.y); px(ga - 1, gb - 1, 2, 2, RACE.rivalDot);
  const [ma, mb] = mp(run.me.x, run.me.y); px(ma - 1, mb - 1, 3, 3, MARK_COLOURS[MARK.colour] ?? RACE.meDot);
  const bx = view.left + 8, by = 6, W = mx - 16 - bx, total = C.loop ? run.laps * C.length : C.finish * C.pt;
  px(bx - 1, by - 1, W + 2, 5, RACE.hudEdge, 0.9); px(bx, by, W, 3, RACE.hud, 0.85);
  px(bx, by, Math.round(clamp(run.me.prog / total, 0, 1) * W), 3, RACE.meDot);
  px(bx + Math.round(clamp(run.rival.prog / total, 0, 1) * (W - 1)), by - 1, 1, 5, RACE.rivalDot);
  // the hold button: your fish from behind, its tail beating fast while held (the game's beats). Not with the
  // porthole: it shows the hold itself (owner).
  if (PORTHOLE.on) return;
  const hx = 128, hy = 229, on = run.held && run.racing, R = 21;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y);
    if (d <= R) px(hx + x, hy + y, 1, 1, d > R - 1 ? RACE.holdRing : on ? RACE.holdDiskOn : RACE.holdDisk, d > R - 1 ? 1 : 0.88);
  }
  const frame = Math.floor(run.clock * (on ? BEAT.fast : BEAT.slow)) % FISH_FRAMES;
  for (const [x, y, c] of fishFromBehind(run.fish, BEHIND_SCALE, frame)) px(hx + x, hy + y, 1, 1, c);
}

/**
 * The porthole (the owner's, 2026-12-09; on, in place of the hold button): what your fish sees, the same moment
 * through a second camera, a little above and behind it, turning with it, through a fisheye. The banks are the
 * course's points pushed through the lens and filled between as flat shapes; things on the course are placed where
 * the lens puts them, as a near or a far drawing; nothing is resampled or scaled. Looks only. Claude's guess, all of
 * it but its size (the owner's 80 across) and the zoom (the owner's "bigger fish"). @knob
 */
export const PORTHOLE = {
  on: true,
  /** Its radius, pixels (80 across: the owner's pick over 64). It sits in the bottom left corner of the view. */
  r: 40,
  /** The camera: pixels behind the fish and above the bed, how far it looks down (radians), and the lens's whole
   * width (radians): a fisheye sees wide. */
  back: 24, height: 34, pitch: 0.95, fov: 1.9,
  /** How far ahead it shows, in track points (6 pixels each), and how much behind. */
  ahead: 34, behind: 3,
  /** Beyond this distance (pixels) a thing is drawn far, nearer it is near. */
  near: 70,
  /** The water closing in with distance, pixels: a few dots from the first, half from the second, all from the third. */
  fog: [90, 125, 165],
  /** Your fish from behind in the porthole, at this many times the game's size (before zoom). */
  fish: 1.05,
  /** Zoom (owner: bigger fish in the porthole): every fish drawn in it this many times larger, and the lens this
   * much narrower to the power 0.6, so the course closes in a little with them. Claude's guess: the size. */
  zoom: 1.6,
};

/** A point on the course (z pixels above the bed) as the porthole sees it: { x, y, d } with d its distance, or null
 * if it is behind the camera. The lens is equidistant: the angle from the middle maps straight to the radius. */
function lens(cam, x, y, z, P) {
  const dx = x - cam.x, dy = y - cam.y, f = dx * cam.ux + dy * cam.uy, l = -dx * cam.uy + dy * cam.ux, up = z - cam.z;
  const c = Math.cos(P.pitch), s = Math.sin(P.pitch), depth = f * c - up * s, rise = up * c + f * s;
  if (depth < 0.5) return null;
  const ang = Math.atan2(Math.hypot(l, rise), depth), around = Math.atan2(-rise, l), r = (ang / (P.fov / 2)) * P.r;
  return { x: P.x + Math.cos(around) * r, y: P.y + Math.sin(around) * r, d: Math.hypot(f, up), ang };
}

function drawPorthole(px, run, C, D, view) {
  const P = { ...PORTHOLE, x: view.left + PORTHOLE.r + 10, y: 256 - PORTHOLE.r - 12, fov: PORTHOLE.fov / PORTHOLE.zoom ** 0.6 }, Z = PORTHOLE.zoom, look = LOOKS[C.look], f = run.me, t = run.tick * KNOBS.shape.tick;
  const cam = { x: f.x - Math.cos(f.h) * P.back, y: f.y - Math.sin(f.h) * P.back, z: P.height, ux: Math.cos(f.h), uy: Math.sin(f.h) };
  const inside = (x, y) => (x - P.x + 0.5) ** 2 + (y - P.y + 0.5) ** 2 <= P.r * P.r;
  const rows = [];
  for (let y = P.y - P.r; y <= P.y + P.r; y++) { const half = Math.sqrt(Math.max(0, P.r * P.r - (y + 0.5 - P.y) ** 2)); rows.push([y, Math.ceil(P.x - half), Math.floor(P.x + half)]); }
  // each pixel's line of sight followed down to the bed: where it lands is the bank, the bed's edge or the bed, in flat
  // colours (nothing scaled: the lens only decides which); the further it lands, the more of the game's water shows,
  // dithered in as its water bands blend; where it never lands (above the bed) it is all water
  const water = C.look === 'bog' || C.look === 'sewer' ? mix(look.bank, GAME.swamp.water1, 0.5) : mix(GAME.deep[1], look.bank, 0.3);
  const cp = Math.cos(P.pitch), sp = Math.sin(P.pitch), from = f.idx - P.behind - 6, to = f.idx + P.ahead + 10;
  for (const [y, a, b] of rows) for (let x = a; x <= b; x++) {
    const dx = x + 0.5 - P.x, dy = y + 0.5 - P.y, ang = (Math.hypot(dx, dy) / P.r) * (P.fov / 2), around = Math.atan2(dy, dx);
    const depth = Math.cos(ang), side = Math.cos(around) * Math.sin(ang), rise = -Math.sin(around) * Math.sin(ang);
    const fwd = depth * cp + rise * sp, up = rise * cp - depth * sp;
    if (up >= -1e-3) { px(x, y, 1, 1, water); continue; }
    const t2 = cam.z / -up, wx = cam.x + (fwd * cam.ux - side * cam.uy) * t2, wy = cam.y + (fwd * cam.uy + side * cam.ux) * t2, far = t2 * Math.hypot(fwd, side);
    let best = Infinity, lat = 0;
    for (let k = from; k <= to; k++) { const i = at(C, k), ex = wx - C.cx[i], ey = wy - C.cy[i], d = ex * ex + ey * ey; if (d < best) { best = d; lat = Math.abs(ex * C.nx[i] + ey * C.ny[i]); } }
    const even = (x + y) % 2 === 0;
    let colour = lat < C.hw - 3 ? look.bed : lat < C.hw + 2 ? (even ? look.bed : look.bed2) : lat < C.hw + 6 ? (even ? look.bed2 : look.bank) : look.bank;
    if (far > P.fog[2] || (far > P.fog[1] && even) || (far > P.fog[0] && x % 2 === 0 && y % 2 === 0)) colour = water;
    px(x, y, 1, 1, colour);
  }
  // the bed's specks and the silt line, through the lens: they show the course curving and going by
  const near2 = (x, y) => { const dx = x - f.x, dy = y - f.y; const fw = dx * cam.ux + dy * cam.uy; return fw > -P.back && fw < P.ahead * C.pt && Math.abs(-dx * cam.uy + dy * cam.ux) < C.hw * 2.2; };
  for (const [x, y, c] of D.specks) if (near2(x, y)) { const p = lens(cam, x, y, 0, P); if (p && inside(Math.round(p.x), Math.round(p.y))) px(Math.round(p.x), Math.round(p.y), 1, 1, c); }
  for (let k = -P.behind; k <= P.ahead; k += 2) { const i = at(C, f.idx + k), p = lens(cam, C.gx[i], C.gy[i], 0, P); if (p && inside(Math.round(p.x), Math.round(p.y))) { const g = guideColour(run, C, k); px(Math.round(p.x), Math.round(p.y), 1, 1, g ?? RACE.lineDot, g ? 0.9 : 0.4); } }
  // things ahead, far first: a near or a far drawing each, stood where the lens puts them
  const things = [];
  for (const q of D.tufts) if (near2(q.x, q.y)) things.push({ x: q.x, y: q.y, draw: (p, near) => { if (!near) return; for (const [x, y, c] of picture(q.id, 0, q.flip)) if (inside(Math.round(p.x) + x, Math.round(p.y) + y - 2)) px(Math.round(p.x) + x, Math.round(p.y) + y - 2, 1, 1, c); } });
  const ahead = (i) => { const d = ahead2(C, i, f.idx); return d >= -P.behind && d <= P.ahead; };
  for (const o of C.obs) if (ahead(o.i)) things.push({ x: o.x, y: o.y, draw: (p, near) => {
    if (o.pic) { const cells = picture(near ? o.pic : smaller(o.pic), o.turn, o.flip); for (const [x, y, c] of cells) if (inside(p.x + x, p.y + y)) px(Math.round(p.x) + x, Math.round(p.y) + y, 1, 1, c); }
    else { const pal = RACE[o.kind], r = Math.max(1, Math.round(o.r * (near ? 0.6 : 0.3))); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const X = Math.round(p.x) + x, Y = Math.round(p.y) + y - r; if (inside(X, Y)) px(X, Y, 1, 1, x + y < -r * 0.6 ? pal[0] : x + y > r * 0.5 ? pal[2] : pal[1]); } }
  } });
  for (const pr of C.preds) if (ahead(pr.i)) { const s = predatorAt(C, pr, t); things.push({ x: s.x, y: s.y, z: 4, draw: (p, near) => {
    const rel = s.h - f.h - Math.PI / 2, dir = ((Math.round((rel / TAU) * DIRECTIONS) % DIRECTIONS) + DIRECTIONS) % DIRECTIONS;
    for (const [x, y, c] of fishFromAbove(pr.kind, (near ? 0.4 : 0.22) * Z, dir, Math.floor(run.clock * BEAT.fast) % FISH_FRAMES, null)) if (inside(p.x + x, p.y + y)) px(Math.round(p.x) + x, Math.round(p.y) + y, 1, 1, c);
  } }); }
  const g = run.rival;
  if (ahead(g.idx)) things.push({ x: g.x, y: g.y, z: 3, draw: (p, near) => {
    for (const [x, y, c] of fishFromBehind(run.rivalFish, (near ? 0.6 : 0.35) * Z, Math.floor(run.clock * BEAT.fast) % FISH_FRAMES)) if (inside(p.x + x, p.y + y)) px(Math.round(p.x) + x, Math.round(p.y) + y, 1, 1, run.ghost ? mix(c, RACE.ghostTint, 0.55) : c, run.ghost ? 0.7 : 1);
  } });
  for (const th of things) th.p = lens(cam, th.x, th.y, th.z ?? 0, P);
  for (const th of things.filter((q) => q.p && q.p.d < P.fog[2]).sort((m, n) => n.p.d - m.p.d)) th.draw(th.p, th.p.d < P.near);
  // your fish, from behind, swimming into it
  const on = run.held && run.racing, frame = Math.floor(run.clock * (on ? BEAT.fast : BEAT.slow)) % FISH_FRAMES;
  for (const [x, y, c] of fishFromBehind(run.fish, P.fish * Z, frame)) { const X = P.x + x, Y = P.y + Math.round(P.r * 0.55) + y; if (inside(X, Y)) px(X, Y, 1, 1, c); }
  // the rim: brass, lit while held, as the hold button's was (the porthole replaces it)
  const rim = on ? RACE.holdRing : mix(RACE.holdRing, RACE.hud, 0.55);
  for (let y = -P.r - 3; y <= P.r + 3; y++) for (let x = -P.r - 3; x <= P.r + 3; x++) {
    const d = Math.hypot(x + 0.5, y + 0.5);
    if (d > P.r && d <= P.r + (on ? 2.2 : 1.2)) px(P.x + x, P.y + y, 1, 1, rim); else if (d > P.r + (on ? 2.2 : 1.2) && d <= P.r + 3.4) px(P.x + x, P.y + y, 1, 1, RACE.hud);
  }
}
/** Track points from b to a, forward (the short way round a loop). */
const ahead2 = (C, a, b) => ahead(C, a, b);
/** A picture's far drawing: the half-size one where there is one, else the quarter-size one (new drawings, not scaled). */
function smaller(id) { return SPRITES[id + '-tuft'] ? id + '-tuft' : SPRITES[id.replace('-big', '')] ? id.replace('-big', '') : id; }

/** The view this frame, worked out once by the backdrop and used by drawRun. */
let frameView = null;
function drawBackdrop(px, view, run) {
  const C = course(run), D = decorFor(C), look = LOOKS[C.look];
  frameView = viewFor(run);
  const { x0, y0 } = frameView;
  const L = view.left, R = view.right;
  const inView = (x, y) => x - x0 >= L && x - x0 < R && y - y0 >= 0 && y - y0 < 256;
  px(L, 0, R - L, 256, look.bank);
  for (const [x, y] of D.dots) if (inView(x, y)) px(x - x0, y - y0, 2, 2, look.bankDark);
  // solid layers, and between them a dithered row or three, as the game blends its water bands
  const solid = (rows, colour) => {
    for (let y = 0; y < 256; y++) for (const [a, b] of rows.get(y + y0) ?? []) { const l = Math.max(a - x0, L), r = Math.min(b - x0, R - 1); if (r >= l) px(l, y, r - l + 1, 1, colour); }
  };
  const dither = (rows, colour) => {
    for (let y = 0; y < 256; y++) for (const [a, b] of rows.get(y + y0) ?? []) for (let x = Math.max(a, x0 + L); x <= Math.min(b, x0 + R - 1); x++) if ((x + y + y0) % 2 === 0) px(x - x0, y, 1, 1, colour);
  };
  dither(D.ringOut, look.bed2);
  solid(D.bed2, look.bed2);
  dither(D.ringIn, look.bed);
  solid(D.bed, look.bed);
  for (const [x, y, c] of D.specks) if (inView(x, y)) px(x - x0, y - y0, 1, 1, c);
}

/**
 * A run of the race, all of it, drawn into `canvas`: the lakebed, then the course and everything on it, the map,
 * the progress bar and the porthole, whole pixels at the visible scene's size (D93), the play area at x 0.
 * @param {HTMLCanvasElement | OffscreenCanvas} canvas  Sized here to the view.
 * @param {import('../engine/fish-race.js').RaceRun} run
 * @param {{ left: number, right: number }} view  The visible scene's edges in the play area's pixels.
 */
export function drawRaceFrame(canvas, run, view) {
  const wide = view.right - view.left;
  if (canvas.width !== wide) canvas.width = wide;
  if (canvas.height !== 256) canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, w, h, colour, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x) - view.left, Math.round(y), w, h);
  };
  const pattern = (rows, x, y, colour) => rows.forEach((row, j) => [...row].forEach((c, i) => c === '#' && px(x + i, y + j, 1, 1, colour)));
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, canvas.width, 256);
  drawBackdrop(px, view, run);
  drawRun(px, pattern, run, view);
  ctx.globalAlpha = 1;
}

/** A fish's name with "A" or "An" before it, for the race's words. */
const withArticle = (name) => `${/^[aeiou]/i.test(name) ? 'An' : 'A'} ${name}`;

/** What the fish bumped into, in words: an obstacle's or the bank's, or the eel's. */
function raceThing(thing) {
  if (thing === 'eel') return withArticle(t('fish.mainland-eel.name'));
  return t(`minigame.fish-race.thing.${thing}`);
}

/** The fish race in the shape every minigame's drawing has (D235): its own view, drawn whole each frame. */
export const fishRaceDrawing = {
  // A canvas as wide as the scene, behind the play area: the race paints its own lakebed each frame.
  create({ back, width, offset }) {
    const canvas = Object.assign(document.createElement('canvas'), { width, height: 256 });
    const texture = Texture.from(canvas);
    const sprite = new Sprite(texture);
    back.addChild(sprite);
    return {
      draw(run) {
        drawRaceFrame(canvas, run, { left: -offset, right: width - offset });
        texture.source.update();
      },
      destroy() {
        sprite.destroy();
        texture.destroy(true);
      },
    };
  },
  /**
   * What a moment of the race says over the scene, as floating words (the prototype's `speak`): the countdown
   * big, in chatter's style; a lap, a bump, a vent, being eaten. Only looks: the run has decided all of it.
   */
  say(e) {
    const R = 'minigame.fish-race.';
    if (e.kind === 'count' || e.kind === 'go') return [{ at: { x: e.x, y: e.y }, text: e.kind === 'go' ? t(R + 'go') : t(R + 'count', { n: e.n ?? 0 }), tone: 'chatter', big: true }];
    // The prototype stands its words' foot at (x, y): the floater lifts its own by 24 scene pixels.
    const at = { x: e.x, y: e.y + 24 };
    const sound = e.kind === 'bonk' || e.kind === 'eaten' ? 'splash' : undefined;
    if (e.kind === 'lap') return [{ at, text: e.last ? t(R + 'lastLap') : t(R + 'lap', { n: (e.lap ?? 0) + 1 }), tone: 'fast' }];
    if (e.kind === 'vent') return [{ at, text: t(R + 'vent'), tone: 'fast' }];
    if (e.kind === 'bonk') return [{ at, sound, text: t(e.thing === 'eel' ? R + 'bite' : R + 'bonk', { thing: raceThing(e.thing ?? '') }), tone: 'bad' }];
    if (e.kind === 'eaten') return [{ at, sound, text: t(R + 'eaten', { fish: withArticle(t(`fish.${e.fish}.name`)) }), tone: 'early' }];
    return [];
  },
  /** For tools/verify.mjs: how far along each fish is, and whether the press is held. */
  report(run) {
    const C = course(run);
    const total = C.loop ? run.laps * C.length : C.finish * C.pt;
    return { race: JSON.stringify({ me: Math.round((run.me.prog / total) * 100), rival: Math.round((run.rival.prog / total) * 100), held: run.held }) };
  },
};
