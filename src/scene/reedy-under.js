// @ts-check
// Under the reedy shore (D159): what the Look Underwater and the dive show at
// the reedy shore, in place of the clear teal water. Painted as code, like the
// swamp's and the still water's (src/scene/swamp-under.js, pond-under.js), into
// plain pixel buffers, from the owner's two photos at the Gdynia aquarium
// (docs/design/photo-underwater-reedy-shore-1.jpg and -2.jpg; taken through
// thick glass, so its glints and glare are left out). Mostly the photos' lower
// halves: the stems, the dark log and the murk at their feet; the fluffy
// overgrown heads at the top of photo 1 are only a faint fringe far off.
//
// Hazy water, pale and warm where the light comes down, olive lower, near
// black at the bottom. A wall of rush stems across the back, far ones hazed
// pale; nearer, tufts of thin stems fanning up out of the dark (photo 2), lit
// yellow-green along their upper half, a few reddish, a few bent over. Across
// the bottom, photo 1's dark log, its top lit red-brown, its cut end on the
// right, and past it a pale stone in the murk (photo 2). Close up, over the
// fish: a few stems leaning in at either edge, kept to the sides.
//
// Painted UNDER_DRIFT wider than it is shown, the extra on the right, as the swamp's
// (src/scene/swamp-under.js): the water, the far stems, a tuft more and the silt go on across it;
// the log, its stone and the near stems stay where they are.
//
// Trap: The extra columns draw from a stream of their own (`strip`), never the part shown's.
//   What they paint is kept out of the part shown (`beyond`), so it is as it was.

import { UNDER_DRIFT } from './deep.js';
import { dot, makeBuf, makeNoise, mix, ramp, sift, stream, stroke, swampBytes, lay } from './swamp-pixels.js';

/** The part shown, as the reedy shore's painting: the play area's 256 plus a strip either side (D93). */
const SHOWN = 320;
/** The picture's size: what is shown, and UNDER_DRIFT more on the right. */
const W = SHOWN + UNDER_DRIFT;
const H = 256;
/** How far the silt drifts either way: its buffer is this much wider each side. */
export const REEDY_SILT_DRIFT = 20;
/** What a seed is turned by for the extra columns' own stream. */
const STRIP = 0x5eed;
/** How many of `n` things scattered over the part shown go in the extra columns, as thick. @param {number} n */
const more = (n) => Math.round((n * UNDER_DRIFT) / SHOWN);
/**
 * Paints with `paint` on a buffer of its own and lays only its columns from SHOWN on over `b`: what the
 * extra columns' stream paints never reaches into the part shown.
 * @param {ReturnType<typeof makeBuf>} b @param {(o: ReturnType<typeof makeBuf>) => void} paint
 */
function beyond(b, paint) {
  const o = makeBuf(b.w, b.h);
  paint(o);
  for (let y = 0; y < b.h; y++) {
    for (let x = SHOWN; x < b.w; x++) {
      const c = o.px[y * b.w + x];
      if (c >= 0) b.px[y * b.w + x] = c;
    }
  }
}

/** Every colour, by name (docs/art.md), picked by eye from the photos' lower halves and darkened a little. */
export const REEDY_UNDER = {
  surfaceLight: '#d6cfba',
  surface: '#b8b199',
  water1: '#a29d82',
  water2: '#878a6b',
  water3: '#6b7152',
  water4: '#50573b',
  water5: '#383e29',
  water6: '#25291b',
  murk: '#17180f',
  glare: '#c9c2a8',
  shaft: '#b6b096',
  fluff: '#8e8670',
  fluffLight: '#aca38a',
  stemDark: '#2c3a1d',
  stem: '#4b5e2c',
  stemLit: '#8fa23c',
  stemBright: '#c9d061',
  stemRed: '#6a4a30',
  log: '#2b1f15',
  logLight: '#45301f',
  logTop: '#654130',
  logDark: '#1b130c',
  logBlack: '#100b07',
  stone: '#4f563a',
  stoneLight: '#7d8659',
  silt: '#d9d3bc',
  siltDark: '#8e8b70',
};

/** Where the bottom is at column x, for the plants (behind the log, in the stems' feet). @param {number} x */
export function reedyUnderFloor(x) {
  return Math.round(198 + Math.sin(x * 0.04 + 1.3) * 3 + Math.sin(x * 0.13) * 1.2);
}
/** The log's top edge at column x: lower on the left, rising to the right, as photo 1's. @param {number} x */
const logTop = (x) => Math.round(228 - x * 0.05 + Math.sin(x * 0.09) * 0.8);
/** The log's cut end, the column where it stops. */
const LOG_END = 262;

/** The water's steps, top to bottom. */
const STEPS = () => {
  const P = REEDY_UNDER;
  return [P.water1, P.water2, P.water3, P.water4, P.water5, P.water6];
};
/** The light comes down a little right of the middle: how much lighter the water is at x, 0 to 1. @param {number} x */
const lit = (x) => Math.max(0, 1 - Math.abs(x - 184) / 160);
/** The water's place on its ramp at a pixel: lighter at the top and under the light. @param {number} x @param {number} y */
const depthAt = (x, y) => (y / H) * 1.1 - lit(x) * 0.2 * (1 - y / H) - 0.05;
/** The water's colour at a pixel, flat (no dither), for hazing things into it. @param {number} x @param {number} y */
const waterAt = (x, y) => {
  const steps = STEPS();
  return steps[Math.min(steps.length - 1, Math.max(0, Math.floor(depthAt(x, y) * steps.length)))];
};

/**
 * The water: bands blended through dithered rows, pale and warm at the top,
 * a glare under the light, the surface's underside, and soft shafts.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintWater(b, rand, noise) {
  const P = REEDY_UNDER;
  const steps = STEPS();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = depthAt(x, y) + (noise(x * 0.02, y * 0.03) - 0.5) * 0.08;
      dot(b, x, y, ramp(steps, t, x, y));
    }
  }
  for (let y = 0; y < 70; y++) {
    for (let x = 0; x < W; x++) {
      if (sift(lit(x) ** 2 * (1 - y / 70) * 0.85, x, y)) dot(b, x, y, P.glare);
    }
  }
  for (let x = 0; x < W; x++) {
    const depth = 2 + Math.round(Math.sin(x * 0.11) + noise(x * 0.25, 7) * 2);
    for (let y = 0; y < depth; y++) dot(b, x, y, y < depth - 1 ? P.surfaceLight : sift(0.5, x, y) ? P.surface : P.water1);
  }
  for (let i = 0; i < 4; i++) {
    const x0 = Math.round(190 + (rand() - 0.5) * 180);
    const wide = 10 + Math.floor(rand() * 12);
    const len = 90 + Math.floor(rand() * 60);
    for (let y = 3; y < len; y++) {
      const from = x0 - Math.floor(y * 0.12);
      for (let x = from; x < from + wide; x++) {
        const across = 1 - Math.abs((x - from) / wide - 0.5) * 2;
        if (sift(0.28 * across * (1 - y / len) * (0.5 + lit(x)), x, y)) dot(b, x, y, P.shaft);
      }
    }
  }
}

/**
 * One stem, 1 pixel across, from its foot up and out to its tip, bending
 * over if `droop`. `kind` picks its colouring: dark all the way, lit along
 * its upper part, bright, or reddish. Hazed `far` (0 to 1) into the water,
 * and sinking into the murk near its foot.
 * @param {ReturnType<typeof makeBuf>} b @param {{ x: number, y: number }} foot @param {number} high @param {number} lean
 * @param {boolean} droop @param {'dark' | 'lit' | 'bright' | 'red'} kind @param {number} far
 */
function stem(b, foot, high, lean, droop, kind, far) {
  const P = REEDY_UNDER;
  const tip = droop
    ? { x: foot.x + lean * high * 1.5, y: foot.y - high * 0.7 }
    : { x: foot.x + lean * high, y: foot.y - high };
  const via = droop
    ? { x: foot.x + lean * high * 0.35, y: foot.y - high * 1.05 }
    : { x: foot.x + lean * high * 0.25, y: foot.y - high * 0.55 };
  stroke(b, foot, via, tip, 1, 1, (x, y, _u, t) => {
    let c = kind === 'red' ? (t > 0.3 ? P.stemRed : P.stemDark)
      : t < 0.3 ? P.stemDark
      : kind === 'dark' ? P.stem
      : kind === 'bright' ? (t > 0.45 ? P.stemBright : P.stemLit)
      : t > 0.45 ? P.stemLit : P.stem;
    // The tip thins into the haze.
    if (t > 0.9 && !sift(1 - (t - 0.9) * 8, x, y)) return null;
    c = mix(c, waterAt(x, y), far);
    // Down at the foot, into the dark.
    const sink = Math.min(1, Math.max(0, (y - 186) / 34));
    return sift(sink, x, y) ? REEDY_UNDER.water6 : c;
  });
}

/**
 * A tuft of stems from one root, fanning out (photo 2).
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {number} x @param {number} n
 * @param {number} tall @param {number} far @param {number} [lean]  Which way it fans most, -1 to 1.
 */
function tuft(b, rand, x, n, tall, far, lean = 0) {
  for (let i = 0; i < n; i++) {
    const fx = x + Math.round((rand() - 0.5) * 14);
    const high = tall * (0.5 + rand() * 0.5);
    const out = (rand() - 0.5) * 0.7 + lean * 0.15 + (fx - x) * 0.01;
    const r = rand();
    const kind = r < 0.35 ? 'lit' : r < 0.5 ? 'bright' : r < 0.58 ? 'red' : 'dark';
    stem(b, { x: fx, y: 232 + Math.floor(rand() * 10) }, high, out, rand() < 0.12, kind, far);
  }
}

/**
 * The stems behind the fish: a hazy wall far off with a faint fringe of
 * fluffy heads along its top (photo 1, kept faint), then tufts in two rows,
 * nearer ones darker and clearer; then the murk at their feet.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 * @param {(x: number, y: number) => number} noise
 */
function paintStems(b, rand, strip, noise) {
  const P = REEDY_UNDER;
  // The far wall's fringe: soft clumps along the top of the stems, mostly melted into the water.
  for (let x = 0; x < W; x++) {
    const top = Math.round(92 + (noise(x * 0.05, 40) - 0.5) * 26);
    for (let y = top; y < top + 22; y++) {
      const clump = noise(x * 0.14, y * 0.12 + 13);
      if (clump < 0.5 || !sift(0.4 + (y - top) * 0.03, x, y)) continue;
      dot(b, x, y, mix(clump > 0.68 ? P.fluffLight : P.fluff, waterAt(x, y), 0.6));
    }
  }
  // The far wall: dense, nearly upright, hazed.
  const wall = (
    /** @type {typeof b} */ o,
    /** @type {() => number} */ r,
    /** @type {number} */ n,
    /** @type {number} */ x0,
    /** @type {number} */ x1,
  ) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0);
      const high = 110 + r() * 40 + (noise(x * 0.05, 40) - 0.5) * 26;
      stem(o, { x, y: 236 }, high, (r() - 0.5) * 0.12, false, r() < 0.4 ? 'lit' : 'dark', 0.62);
    }
  };
  wall(b, rand, 260, 0, SHOWN);
  // The extra columns' from a little left of them, so the wall runs on unbroken, kept out of the part shown.
  beyond(b, (o) => wall(o, strip, more(260) + 4, SHOWN - 8, W));
  // Tufts in the middle distance, then nearer; the middle row's goes on into the extra columns.
  for (const x of [20, 70, 128, 182, 236, 296]) tuft(b, rand, x + Math.round((rand() - 0.5) * 16), 34, 150, 0.35);
  beyond(b, (o) => tuft(o, strip, 350 + Math.round((strip() - 0.5) * 16), 34, 150, 0.35));
  for (const [x, lean] of [
    [6, 1],
    [92, -0.5],
    [214, 0.5],
    [312, -1],
  ])
    tuft(b, rand, x, 42, 175, 0.12, lean);
  // The murk at the bottom, deepening down.
  for (let y = 196; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = (y - 196) / 40 + (noise(x * 0.08, y * 0.08 + 50) - 0.5) * 0.3;
      if (sift(k, x, y)) dot(b, x, y, k > 1 ? P.murk : P.water6);
    }
  }
}

/**
 * Photo 1's log across the bottom: dark, its top edge lit red-brown and
 * rough, grain running along it, black underneath; its cut end on the right,
 * and past it a pale stone in the murk.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintLog(b, rand, noise) {
  const P = REEDY_UNDER;
  for (let x = 0; x < LOG_END; x++) {
    // The bark is rough at its top: a lump here, a notch there.
    const top = logTop(x) + Math.round((noise(x * 0.3, 5) - 0.5) * 3);
    for (let y = top; y < H; y++) {
      const d = y - top;
      const grain = noise(x * 0.06, y * 0.7 + 20);
      // Lit only along its top; the rest dark, going black underneath, as photo 1's.
      let c = d < 1 ? P.logTop : d < 3 ? (grain > 0.4 ? P.logTop : P.logLight) : d < 7 ? (grain > 0.55 ? P.logLight : P.log) : d < 14 ? (grain < 0.35 ? P.logDark : P.log) : grain > 0.75 ? P.log : P.logDark;
      if (d > 16 && sift((d - 16) / 12, x, y)) c = P.logBlack;
      if (d > 1 && rand() < 0.03) c = P.logDark;
      dot(b, x, y, c);
    }
  }
  // The cut end: no higher than the log, bulging a little out to the right, its face dark, its edge lit.
  const endTop = logTop(LOG_END) + 1;
  for (let y = endTop; y < H; y++) {
    const d = y - endTop;
    const w = Math.round(Math.min(5, d * 0.8) + Math.sin(d * 0.25) + noise(9, y * 0.3) * 1.5);
    for (let x = LOG_END - 1; x < LOG_END + w; x++) {
      const edge = x === LOG_END + w - 1 || d === 0;
      const c = d > 16 ? P.logBlack : edge ? P.logLight : sift(0.5, x, y) ? P.log : P.logDark;
      dot(b, x, y, c);
    }
  }
  // A pale stone past the log's end, in the light (photo 2's bottom right).
  const [cx, cy, rx, ry] = [294, 242, 10, 6];
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dd = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.4;
      if (dd > 1) continue;
      const v = (y - (cy - ry)) / (2 * ry);
      dot(b, x, y, v < 0.3 && x > cx - rx / 2 ? P.stoneLight : v > 0.7 ? P.water5 : P.stone);
    }
  }
}

/**
 * Silt and motes hanging in the water, on a buffer of its own so it can drift.
 * @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 */
function paintSilt(rand, strip) {
  const P = REEDY_UNDER;
  const b = makeBuf(W + 2 * REEDY_SILT_DRIFT, H);
  const shown = SHOWN + 2 * REEDY_SILT_DRIFT;
  for (const [r, n, x0, x1] of /** @type {const} */ ([
    [rand, 160, 0, shown],
    [strip, more(160), shown, b.w],
  ])) {
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(r() * (x1 - x0));
      const y = 6 + Math.floor(r() * 200);
      dot(b, x, y, r() < 0.6 ? P.silt : P.siltDark);
    }
  }
  return b;
}

/**
 * What's close up, over the fish: a few stems leaning in from either edge,
 * 2 pixels across, dark with a lit edge, kept out of the middle.
 * @param {() => number} rand
 */
function paintFront(rand) {
  const P = REEDY_UNDER;
  const b = makeBuf(W, H);
  for (const [x, lean, n] of [
    [4, 0.5, 5],
    [316, -0.45, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      const fx = x + Math.round((rand() - 0.5) * 12);
      const high = 120 + rand() * 100;
      const out = lean * (0.4 + rand() * 0.6);
      const tip = { x: fx + out * high, y: H - high };
      const via = { x: fx + out * high * 0.3, y: H - high * 0.55 };
      stroke(b, { x: fx, y: H + 2 }, via, tip, 2, 2, (px, py, u, t) => {
        if (t > 0.92 && !sift(1 - (t - 0.92) * 10, px, py)) return null;
        const litSide = lean > 0 ? u > 0.5 : u < 0.5;
        const c = t < 0.25 ? P.stemDark : litSide ? (t > 0.5 ? P.stemBright : P.stemLit) : P.stem;
        return mix(c, P.water4, 0.12);
      });
    }
  }
  return b;
}

/**
 * The reedy shore under its surface: `back` (the water, the stems, the log),
 * `silt` (REEDY_SILT_DRIFT wider each side, to drift) and `front` (the stems
 * close up, over the fish), each a buffer W×256: the painting above's 320, and
 * UNDER_DRIFT more on the right.
 * @param {() => number} rand  The scenery stream.
 */
export function paintReedyUnder(rand) {
  const seed = () => Math.floor(rand() * 2 ** 31);
  // A part's stream, and the extra columns' own beside it.
  const twin = () => {
    const s = seed();
    return /** @type {const} */ ([stream(s), stream(s ^ STRIP)]);
  };
  const noise = makeNoise(seed());
  const back = makeBuf(W, H);
  paintWater(back, stream(seed()), noise);
  paintStems(back, ...twin(), noise);
  paintLog(back, stream(seed()), noise);
  return { back, silt: paintSilt(...twin()), front: paintFront(stream(seed())) };
}

/** As one still picture, for the art sheet. @param {() => number} rand @returns {Uint8ClampedArray} */
export function reedyUnderStill(rand) {
  const layers = paintReedyUnder(rand);
  const all = makeBuf();
  lay(all, layers.back);
  lay(all, layers.silt, REEDY_SILT_DRIFT);
  lay(all, layers.front);
  return swampBytes(all);
}
