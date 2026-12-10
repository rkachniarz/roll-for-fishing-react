// @ts-check
// Under the river mouth (D159): what the Look Underwater and the dive show
// there, painted as code like the others (src/scene/swamp-under.js,
// pond-under.js, reedy-under.js). A placeholder from Wikimedia Commons photos of
// the Białka's bed of rounded stones (docs/design/river/bialka-stones.jpg,
// bialka-boulders.jpg; credits.csv there), until the owner has photos of their
// own from under a mountain river.
//
// Clear, cold water, blue-green, bright under the surface, and a web of light
// (caustics) wavering on the bed and the stones' tops. The bed comes up towards the viewer: rounded
// stones, grey, warm and a few pink, small far off and big close up, with
// gravel between, a fur of brown-green algae on their tops. Long ribbons of
// water-crowfoot stream out with the current from a clump on the left. Close
// up, over the fish: two big stones in the bottom corners and a trail of
// crowfoot across the left.
//
// Painted UNDER_DRIFT wider than it is shown, the extra on the right, as the swamp's
// (src/scene/swamp-under.js): the water, the bed and its stones, the web of light and the silt go on
// across it; the crowfoot and the two near stones stay where they are.
//
// Trap: The extra columns draw from a stream of their own (`strip`), never the part shown's.
//   Their stones are kept out of the part shown, so it is as it was.

import { UNDER_DRIFT } from './deep.js';
import { dot, makeBuf, makeNoise, mix, ramp, sift, stream, swampBytes, lay } from './swamp-pixels.js';

/** The part shown, as the river's painting: the play area's 256 plus a strip either side (D93). */
const SHOWN = 320;
/** The picture's size: what is shown, and UNDER_DRIFT more on the right. */
const W = SHOWN + UNDER_DRIFT;
const H = 256;
/** How far the bubbles and silt drift either way: their buffer is this much wider each side. */
export const RIVER_SILT_DRIFT = 20;
/** What a seed is turned by for the extra columns' own stream. */
const STRIP = 0x5eed;
/** How many of `n` things scattered over the part shown go in the extra columns, as thick. @param {number} n */
const more = (n) => Math.round((n * UNDER_DRIFT) / SHOWN);

/** Every colour, by name (docs/art.md), by eye from the photos, under clear water. */
export const RIVER_UNDER = {
  surfaceLight: '#e4f2ee',
  surface: '#b6d8d4',
  water1: '#8cc4c0',
  water2: '#6eaeac',
  water3: '#559494',
  water4: '#427a7c',
  water5: '#335f63',
  water6: '#264a4f',
  caustic: '#a9dcd2',
  causticBright: '#d0eee4',
  gravel: '#8f8f78',
  gravelLight: '#b3b096',
  gravelDark: '#5f6352',
  stoneA: '#b8b8a8',
  stoneB: '#9a9c90',
  stoneWarm: '#bca88a',
  stonePink: '#b48a80',
  stoneShade: '#5e6560',
  stoneDark: '#3f4a48',
  algae: '#7a7a3e',
  algaeDark: '#565a30',
  weed: '#4f8a3a',
  weedLight: '#86b84e',
  weedDark: '#2f5a2c',
  bubble: '#e8f6f2',
  silt: '#c8e0d8',
};

/** Where the bed starts at column x, for the plants: it rises a little to the right. @param {number} x */
export function riverUnderFloor(x) {
  return Math.round(176 - x * 0.03 + Math.sin(x * 0.05) * 2);
}

const STEPS = () => {
  const P = RIVER_UNDER;
  return [P.water1, P.water2, P.water3, P.water4, P.water5, P.water6];
};
/** The water's place on its ramp: light near the surface, deepening down and away to the left. @param {number} x @param {number} y */
const depthAt = (x, y) => (y / H) * 0.9 + (1 - x / SHOWN) * 0.12;
/** The water's colour at a pixel, flat. @param {number} x @param {number} y */
const waterAt = (x, y) => {
  const s = STEPS();
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(depthAt(x, y) * s.length)))];
};
/** How many frames the light's web wavers through, and how far each cell's corner swings. */
export const RIVER_LIGHT_FRAMES = 4;
const SWING = 0.22;
/** A number in [0, 1) for a grid cell, the same every time. @param {number} i @param {number} j @param {number} k */
const hash = (i, j, k) => {
  let n = Math.imul(i * 374761393 + j * 668265263 + k * 2147483647, 1274126177);
  n ^= n >>> 13;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/**
 * The web of light the surface throws on the bed (caustics): bright where two
 * cells meet, 0 to 1. The cells are flattened, the bed being seen at a slant,
 * and grow towards the viewer; each cell's point swings round a little circle,
 * a step each frame, so the web wavers.
 * @param {number} x @param {number} y @param {number} frame
 */
function web(x, y, frame) {
  const size = 9 + Math.max(0, y - 170) * 0.3;
  // Bent, so the cells' edges curve as real caustics do, and a little differently each frame.
  const phase = (frame / RIVER_LIGHT_FRAMES) * Math.PI * 2;
  const u0 = x / size;
  const v0 = y / (size * 0.55);
  const u = u0 + 0.18 * Math.sin(v0 * 2.3 + phase) + 0.1 * Math.sin(v0 * 5.1 + u0);
  const v = v0 + 0.18 * Math.sin(u0 * 1.9 - phase) + 0.1 * Math.sin(u0 * 4.7 + v0);
  const i0 = Math.floor(u);
  const j0 = Math.floor(v);
  let d1 = 9;
  let d2 = 9;
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      const turn = hash(i, j, 3) * Math.PI * 2 + (frame / RIVER_LIGHT_FRAMES) * Math.PI * 2;
      const px = i + 0.25 + hash(i, j, 1) * 0.5 + Math.cos(turn) * SWING;
      const py = j + 0.25 + hash(i, j, 2) * 0.5 + Math.sin(turn) * SWING;
      const d = Math.hypot(u - px, v - py);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) d2 = d;
    }
  }
  // Thin where the two nearest are as near as each other: the line between them.
  return Math.max(0, 1 - (d2 - d1) * 3.5);
}

/**
 * The water: bands blended through dithered rows, the surface's bright
 * underside, and the net of light, strongest near the top.
 * @param {ReturnType<typeof makeBuf>} b @param {(x: number, y: number) => number} noise
 */
function paintWater(b, noise) {
  const P = RIVER_UNDER;
  const steps = STEPS();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      dot(b, x, y, ramp(steps, depthAt(x, y) + (noise(x * 0.02, y * 0.03) - 0.5) * 0.06, x, y));
    }
  }
  for (let x = 0; x < W; x++) {
    const depth = 2 + Math.round(Math.sin(x * 0.17) + noise(x * 0.3, 7) * 2);
    for (let y = 0; y < depth; y++) dot(b, x, y, y < depth - 1 ? P.surfaceLight : P.surface);
  }
}

/**
 * One rounded stone: lit on its top, the light's net on it, algae on its top
 * if `fur`, shaded and dark at its foot; seen through `far` of the water.
 * @param {ReturnType<typeof makeBuf>} b @param {number} cx @param {number} cy @param {number} rx @param {number} ry
 * @param {string} base @param {number} far @param {boolean} fur @param {(x: number, y: number) => number} noise
 * @param {number} [from]  The first column it may paint.
 */
function stone(b, cx, cy, rx, ry, base, far, fur, noise, from = -Infinity) {
  const P = RIVER_UNDER;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.max(from, Math.floor(cx - rx)); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy > 1 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.2) continue;
      const up = -dy - dx * 0.2;
      let c = up > 0.5 ? mix(base, '#ffffff', 0.18) : up < -0.5 ? P.stoneShade : base;
      if (dy > 0.7) c = P.stoneDark;
      // Speckled granite.
      if (noise(x * 1.3, y * 1.3 + cx) > 0.86) c = mix(c, P.stoneDark, 0.35);
      if (fur && dy < -0.45 && noise(x * 0.4, y * 0.4 + 9) > 0.55) c = noise(x, y + 3) > 0.6 ? P.algae : P.algaeDark;
      dot(b, x, y, mix(c, waterAt(x, y), far));
    }
  }
}

/** A stone colour, mostly grey, some warm, a few pink. @param {() => number} rand */
const stoneColour = (rand) => {
  const P = RIVER_UNDER;
  const r = rand();
  return r < 0.4 ? P.stoneA : r < 0.7 ? P.stoneB : r < 0.9 ? P.stoneWarm : P.stonePink;
};

/**
 * The bed: gravel coming up to the viewer, and stones on it back to front,
 * small and hazed far off, big and clear close up. The extra columns' stones,
 * from their own stream, are mixed in among the rest by distance but kept out
 * of the part shown.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 * @param {(x: number, y: number) => number} noise
 */
function paintBed(b, rand, strip, noise) {
  const P = RIVER_UNDER;
  for (let x = 0; x < W; x++) {
    const top = riverUnderFloor(x);
    for (let y = top; y < H; y++) {
      const g = noise(x * 0.3, y * 0.5 + 40);
      const near = (y - top) / (H - top);
      const c = g > 0.64 ? P.gravelLight : g < 0.33 ? P.gravelDark : P.gravel;
      dot(b, x, y, mix(c, waterAt(x, y), 0.75 - Math.sqrt(near) * 0.7));
    }
  }
  // Back to front, so the near ones overlap the far. Each stone's size and
  // colour drawn in that order, then all of them painted.
  /** @param {() => number} r @param {number} n @param {number} x0 @param {number} x1 @param {number} from */
  const scatter = (r, n, x0, x1, from) => {
    const stones = [];
    for (let i = 0; i < n; i++) stones.push({ x: x0 + r() * (x1 - x0), u: r() ** 0.8 });
    stones.sort((a, c) => a.u - c.u);
    return stones.map((s) => ({
      ...s,
      size: 2 + s.u ** 1.5 * 22 * (0.6 + r() * 0.5),
      colour: stoneColour(r),
      fur: r() < 0.5,
      from,
    }));
  };
  const stones = [
    ...scatter(rand, 150, -10, SHOWN + 10, -Infinity),
    ...scatter(strip, more(150), SHOWN + 10, W + 10, SHOWN),
  ];
  // Stable: the part shown's stones keep their order among themselves.
  stones.sort((a, c) => a.u - c.u);
  for (const s of stones) {
    const top = riverUnderFloor(s.x);
    const y = top + s.u * (H - top + 6);
    stone(b, s.x, y, s.size, s.size * (0.5 + s.u * 0.2), s.colour, 0.7 - Math.sqrt(s.u) * 0.66, s.fur, noise, s.from);
  }
}

/**
 * Water-crowfoot: long ribbons streaming out downstream (to the right) from
 * a clump rooted at `x`, each a wavy line of fine leaves.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {number} x @param {number} y
 * @param {number} n @param {number} len @param {number} far
 */
function crowfoot(b, rand, x, y, n, len, far) {
  const P = RIVER_UNDER;
  for (let i = 0; i < n; i++) {
    const lift = 8 + rand() * 40;
    const wave = rand() * 6;
    const long = len * (0.5 + rand() * 0.5);
    for (let k = 0; k < long; k++) {
      const t = k / long;
      const px = x + k;
      const py = y - lift * Math.sin(Math.min(1, t * 3) * Math.PI / 2) + Math.sin(k * 0.12 + wave) * 3 * t;
      const c = (k + i) % 5 === 0 ? P.weedLight : t > 0.8 ? P.weedDark : P.weed;
      dot(b, px, py, mix(c, waterAt(px, py), far));
      // The fine leaves either side, now and then.
      if (k % 3 === 0) dot(b, px, py - 1, mix(P.weedLight, waterAt(px, py), far));
      if (k % 4 === 1) dot(b, px, py + 1, mix(P.weedDark, waterAt(px, py), far));
    }
  }
}

/**
 * The web of light on the bed and the stones, one buffer per frame, laid over
 * `back`: lighter where the web runs, strongest close up where the water is
 * shallowest, faint far off, little on the stones' shaded sides.
 * @param {ReturnType<typeof makeBuf>} back
 */
function paintLight(back) {
  const P = RIVER_UNDER;
  return Array.from({ length: RIVER_LIGHT_FRAMES }, (_, frame) => {
    const b = makeBuf(W, H);
    for (let x = 0; x < W; x++) {
      const top = riverUnderFloor(x) - 2;
      for (let y = top; y < H; y++) {
        const near = (y - top) / (H - top);
        const k = web(x, y, frame) * (0.55 + near * 0.45);
        if (k < 0.45) continue;
        const was = `#${back.px[y * W + x].toString(16).padStart(6, '0')}`;
        // The shaded sides catch less: the dark is kept darker.
        const dark = parseInt(was.slice(1, 3), 16) < 0x70;
        const strong = k > 0.7 && !dark;
        if (!strong && !sift((k - 0.45) * 2.5, x, y)) continue;
        dot(b, x, y, mix(was, strong ? P.causticBright : P.caustic, strong ? 0.6 : 0.4));
      }
    }
    return b;
  });
}

/**
 * Bubbles and specks carried in the water, on a buffer of their own so they can drift.
 * @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 */
function paintSilt(rand, strip) {
  const P = RIVER_UNDER;
  const b = makeBuf(W + 2 * RIVER_SILT_DRIFT, H);
  const shown = SHOWN + 2 * RIVER_SILT_DRIFT;
  for (const [r, n, x0, x1] of /** @type {const} */ ([
    [rand, 110, 0, shown],
    [strip, more(110), shown, b.w],
  ])) {
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(r() * (x1 - x0));
      const y = 6 + Math.floor(r() * 180);
      dot(b, x, y, r() < 0.3 ? P.bubble : P.silt);
    }
  }
  return b;
}

/** Close up, over the fish: two big stones in the bottom corners, crowfoot across the left. @param {() => number} rand @param {(x: number, y: number) => number} noise */
function paintFront(rand, noise) {
  const b = makeBuf(W, H);
  stone(b, 22, 250, 46, 24, RIVER_UNDER.stonePink, 0.12, true, noise);
  stone(b, 300, 246, 40, 26, RIVER_UNDER.stoneB, 0.12, true, noise);
  crowfoot(b, rand, 0, 238, 5, 110, 0.05);
  return b;
}

/**
 * The river mouth under its surface: `back` (the water, the bed, the far
 * crowfoot), `light` (the web of light on the bed, RIVER_LIGHT_FRAMES frames), `silt` (RIVER_SILT_DRIFT wider each side, to drift) and `front`
 * (over the fish), each a buffer W×256: the painting above's 320, and
 * UNDER_DRIFT more on the right.
 * @param {() => number} rand  The scenery stream.
 */
export function paintRiverUnder(rand) {
  const seed = () => Math.floor(rand() * 2 ** 31);
  // A part's stream, and the extra columns' own beside it.
  const twin = () => {
    const s = seed();
    return /** @type {const} */ ([stream(s), stream(s ^ STRIP)]);
  };
  const noise = makeNoise(seed());
  const back = makeBuf(W, H);
  paintWater(back, noise);
  const r = stream(seed());
  crowfoot(back, r, 20, 186, 9, 160, 0.4);
  paintBed(back, ...twin(), noise);
  crowfoot(back, r, 150, 212, 6, 120, 0.2);
  return { back, light: paintLight(back), silt: paintSilt(...twin()), front: paintFront(stream(seed()), noise) };
}

/** As one still picture, for the art sheet. @param {() => number} rand @returns {Uint8ClampedArray} */
export function riverUnderStill(rand) {
  const layers = paintRiverUnder(rand);
  const all = makeBuf();
  lay(all, layers.back);
  lay(all, layers.light[0]);
  lay(all, layers.silt, RIVER_SILT_DRIFT);
  lay(all, layers.front);
  return swampBytes(all);
}


