// @ts-check
// Under the still water (D159): what the Look Underwater and the dive show at
// the pond, in place of the clear teal water. Painted as code, like the swamp's
// (src/scene/swamp-under.js), into plain pixel buffers, from the owner's photo
// at the Gdynia aquarium (docs/design/photo-underwater-still-water.jpg; taken
// through thick glass, so its scratches and glare are left out).
//
// Hazy water, pale grey-blue where the light comes down in the middle, going
// olive and dark brown lower down. Far behind, a bank furred with brown algae.
// Across the back, a big sunk trunk: down from the top left, then lying along
// the bottom to the right, its top furred yellow-green with moss where the
// light falls. A bright sand bottom with dark algae clumps, a few shells and
// two furred stones. Close up, over the fish: tufts of long ribbon weed at
// either side, rising and flopping over, and one long ribbon lying across the
// sand, all kept low and to the sides so the fish have the open water.
//
// Painted UNDER_DRIFT wider than it is shown, the extra on the right, as the swamp's
// (src/scene/swamp-under.js): the water, bank, sand and silt go on across it; the trunk, the post,
// the stones and the weed stay where they are.
//
// Trap: The extra columns draw from a stream of their own (`strip`), never the part shown's.
//   The trunk's moss is found as if it ended at the shown edge, and the extra columns' moss is kept
//   out of the part shown, so it is as it was.

import { UNDER_DRIFT } from './deep.js';
import { dot, has, makeBuf, makeNoise, mix, ramp, sift, stream, swampBytes, lay } from './swamp-pixels.js';

/** The part shown, as the pond's painting: the play area's 256 plus a strip either side (D93). */
const SHOWN = 320;
/** The picture's size: what is shown, and UNDER_DRIFT more on the right. */
const W = SHOWN + UNDER_DRIFT;
const H = 256;
/** How far the silt drifts either way: its buffer is this much wider each side. */
export const POND_SILT_DRIFT = 20;
/** What a seed is turned by for the extra columns' own stream. */
const STRIP = 0x5eed;
/** How many of `n` things scattered over the part shown go in the extra columns, as thick. @param {number} n */
const more = (n) => Math.round((n * UNDER_DRIFT) / SHOWN);

/** Every colour, by name (docs/art.md), picked by eye from the photo and darkened a little. */
export const POND_UNDER = {
  surfaceLight: '#d4dcd6',
  surface: '#aebab4',
  water1: '#97a6a1',
  water2: '#7c8b84',
  water3: '#636f63',
  water4: '#4d5547',
  water5: '#3b3f31',
  water6: '#2c2d22',
  glare: '#c2ccc6',
  shaft: '#b1bdb5',
  fur: '#4f4a31',
  furLight: '#6d6942',
  furDark: '#38351f',
  log: '#3b3022',
  logLight: '#56482f',
  logDark: '#261f16',
  moss: '#8c9a3c',
  mossLight: '#b6bf5a',
  mossDark: '#5c6829',
  sandFar: '#9a9466',
  sandLight: '#d9c97c',
  sand: '#c2b066',
  sandShade: '#9e8e4d',
  sandGrain: '#7d6f3b',
  algae: '#7b5c2f',
  algaeDark: '#523e22',
  shell: '#e8e4d4',
  stone: '#4a402e',
  stoneLight: '#6b5d40',
  ribbonDark: '#3d5a22',
  ribbon: '#5e8a2e',
  ribbonLight: '#9fc447',
  ribbonBright: '#c3df5c',
  ribbonFur: '#8b8550',
  silt: '#cfd4c2',
  siltDark: '#8a8c70',
};

/** Where the sand starts at column x: far off, so high up the picture, gently uneven. @param {number} x */
export function pondUnderFloor(x) {
  return Math.round(200 + Math.sin(x * 0.03 + 0.6) * 3 + Math.sin(x * 0.11 + 2) * 1.2);
}

/** The water's steps, top to bottom. */
const STEPS = () => {
  const P = POND_UNDER;
  return [P.water1, P.water2, P.water3, P.water4, P.water5, P.water6];
};
/** The light comes down in the middle (the photo's lamp): how much lighter the water is at x, 0 to 1. @param {number} x */
const lit = (x) => Math.max(0, 1 - Math.abs(x - 176) / 150);
/** The water's place on its ramp at a pixel: lighter in the middle, darker down and to the sides. @param {number} x @param {number} y */
const depthAt = (x, y) => y / H - lit(x) * 0.22 * (1 - y / H);

/**
 * The water: bands blended through dithered rows, lit in the middle, with
 * the surface's bright underside at the top and soft shafts of light.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintWater(b, rand, noise) {
  const P = POND_UNDER;
  const steps = STEPS();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = depthAt(x, y) + (noise(x * 0.025, y * 0.03) - 0.5) * 0.08;
      dot(b, x, y, ramp(steps, t, x, y));
    }
  }
  // A glare under the light, at the top in the middle: the photo's lamp through the water.
  for (let y = 0; y < 60; y++) {
    for (let x = 0; x < W; x++) {
      const k = lit(x) ** 2 * (1 - y / 60) * 0.9;
      if (sift(k, x, y)) dot(b, x, y, P.glare);
    }
  }
  // The surface's underside: a bright wavering line.
  for (let x = 0; x < W; x++) {
    const depth = 2 + Math.round(Math.sin(x * 0.13) + noise(x * 0.25, 7) * 2);
    for (let y = 0; y < depth; y++) dot(b, x, y, y < depth - 1 ? P.surfaceLight : sift(0.5, x, y) ? P.surface : P.water1);
  }
  // Soft shafts of light, slanting a little and fading, most of them near the middle.
  for (let i = 0; i < 5; i++) {
    const x0 = Math.round(176 + (rand() - 0.5) * 200);
    const wide = 8 + Math.floor(rand() * 12);
    const len = 120 + Math.floor(rand() * 70);
    for (let y = 3; y < len; y++) {
      const from = x0 - Math.floor(y * 0.18);
      for (let x = from; x < from + wide; x++) {
        // Thickest down its middle, fading to nothing at its edges and its foot.
        const across = 1 - Math.abs((x - from) / wide - 0.5) * 2;
        if (sift(0.3 * across * (1 - y / len) * (0.5 + lit(x)), x, y)) dot(b, x, y, P.shaft);
      }
    }
  }
}

/**
 * The far bank, behind everything: furred with brown algae in clumps, its
 * top ragged, mixed most of the way into the water; and a dim post standing
 * in front of it, furred the same, as the photo's middle.
 * @param {ReturnType<typeof makeBuf>} b @param {(x: number, y: number) => number} noise
 */
function paintBank(b, noise) {
  const P = POND_UNDER;
  const steps = STEPS();
  const water = (/** @type {number} */ x, /** @type {number} */ y) => steps[Math.min(steps.length - 1, Math.max(0, Math.floor(depthAt(x, y) * steps.length)))];
  for (let x = 0; x < W; x++) {
    // Lower where the light is, so the bright water opens up in the middle.
    const top = Math.round(70 + lit(x) * 40 + (noise(x * 0.06, 20) - 0.5) * 30);
    for (let y = top; y < 210; y++) {
      // Clumps, and strands hanging down from them.
      const clump = noise(x * 0.09, y * 0.09) * 0.6 + noise(x * 0.35, y * 0.05 + 70) * 0.4;
      const tone = clump > 0.6 ? P.furLight : clump < 0.42 ? P.furDark : P.fur;
      // Further into the water the higher it is, and at its ragged top.
      const far = 0.45 + 0.3 * (1 - (y - top) / 140) * (y - top < 6 ? 1.4 : 1);
      if (y - top < 4 && !sift(0.5 + (y - top) * 0.15, x, y)) continue;
      dot(b, x, y, mix(tone, water(x, y), Math.min(0.85, far)));
    }
  }
  // The post: up out of sight, a little lean, furred.
  for (let y = 0; y < 205; y++) {
    const cx = 214 - y * 0.04;
    const half = 7 + Math.round(noise(3, y * 0.15) * 4);
    for (let x = Math.round(cx - half); x <= cx + half; x++) {
      const clump = noise(x * 0.2, y * 0.12);
      if (Math.abs(x - cx) > half - 2 && clump < 0.5) continue;
      const tone = clump > 0.6 ? P.furLight : P.fur;
      dot(b, x, y, mix(tone, water(x, y), 0.72));
    }
  }
}

/**
 * A curve from `from` to `to`, pulled towards `via`, as a chain of discs `w0`
 * to `w1` across; `colour` is asked for each pixel with `v`, 0 at the disc's
 * top to 1 at its bottom.
 * @param {ReturnType<typeof makeBuf>} b @param {{ x: number, y: number }} from @param {{ x: number, y: number }} via
 * @param {{ x: number, y: number }} to @param {number} w0 @param {number} w1 @param {(x: number, y: number, v: number) => string} colour
 */
function tube(b, from, via, to, w0, w1, colour) {
  const steps = Math.ceil(Math.hypot(via.x - from.x, via.y - from.y) + Math.hypot(to.x - via.x, to.y - via.y)) * 2 + 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const cx = u * u * from.x + 2 * u * t * via.x + t * t * to.x;
    const cy = u * u * from.y + 2 * u * t * via.y + t * t * to.y;
    const r = (w0 + (w1 - w0) * t) / 2;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r + 0.25) continue;
        dot(b, x, y, colour(x, y, (y - (cy - r)) / Math.max(1, 2 * r)));
      }
    }
  }
}

/**
 * The sunk trunk, across the back: down from the top left, bending, and
 * lying along the bottom to the right; a branch stub up off it. Dark wood,
 * furred with moss on top where the light falls, in tufts that hang over its
 * sides; seen through some water.
 * @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 * @param {(x: number, y: number) => number} noise
 */
function paintTrunk(rand, strip, noise) {
  const P = POND_UNDER;
  const t = makeBuf(W, H);
  const wood = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ v) => {
    const grain = noise(x * 0.3, y * 0.08);
    return v < 0.25 ? P.logLight : v > 0.7 || grain < 0.3 ? P.logDark : P.log;
  };
  tube(t, { x: 18, y: -24 }, { x: 22, y: 150 }, { x: 140, y: 182 }, 34, 26, wood);
  tube(t, { x: 140, y: 182 }, { x: 240, y: 206 }, { x: 336, y: 196 }, 26, 18, wood);
  tube(t, { x: 186, y: 192 }, { x: 196, y: 176 }, { x: 188, y: 162 }, 8, 5, wood);
  // The moss: a coat on the trunk's lit side, the top and the right of the upright part, thick in patches,
  // shaggy where it stands off the wood; and dark fur hanging from the underside and the left. Found
  // first, then painted, so a tuft never grows another.
  // The shown part's edges as when it ended at SHOWN, its last column an edge, so its moss is as it was.
  /** @param {number} x0 @param {number} x1 */
  const find = (x0, x1) => {
    const on = (/** @type {number} */ x, /** @type {number} */ y) => x < x1 && has(t, x, y);
    /** @type {[number, number, 'lit' | 'shade'][]} */
    const edge = [];
    for (let y = 0; y < H; y++) {
      for (let x = x0; x < x1; x++) {
        if (!has(t, x, y)) continue;
        if (!on(x, y - 1) || !on(x + 1, y)) edge.push([x, y, 'lit']);
        else if (!on(x, y + 1) || !on(x - 1, y)) edge.push([x, y, 'shade']);
      }
    }
    return edge;
  };
  const shownEdge = find(0, SHOWN);
  const extraEdge = find(SHOWN, W);
  /**
   * The moss and fur along `edge`, painted only from column `x0` on, so the extra columns' never reach
   * into the part shown. @param {() => number} r @param {[number, number, 'lit' | 'shade'][]} edge @param {number} x0
   */
  const grow = (r, edge, x0) => {
    const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ c) => {
      if (x >= x0) dot(t, x, y, c);
    };
    for (const [x, y, side] of edge) {
      const thick = noise(x * 0.06, y * 0.06);
      if (side === 'shade') {
        // Strands of brown fur hanging down off it.
        if (r() < 0.45) {
          const len = 1 + Math.floor(r() * (2 + thick * 5));
          for (let k = 1; k <= len; k++) put(x, y + k, k === len ? P.fur : P.furDark);
        }
        continue;
      }
      if (thick < 0.22) continue;
      // Into the trunk from the edge, down from its top or in from its right: the moss coat, deep where
      // it is thick, in fluffy lumps.
      const top = !has(t, x, y - 1);
      const deep = 1 + Math.round((thick - 0.22) * 22);
      for (let k = 0; k < deep; k++) {
        const mx = top ? x - Math.round(k * 0.3) : x - k;
        const my = top ? y + k : y + Math.round(k * 0.2);
        if (!has(t, mx, my)) break;
        const lump = noise(mx * 0.5, my * 0.5 + 60);
        const c = k === 0 || lump > 0.66 ? P.mossLight : lump < 0.33 ? P.mossDark : P.moss;
        put(mx, my, c);
      }
      // Out from it: shaggy tufts standing up and off, longer where it is thick.
      if (r() < 0.3 + thick * 0.4) {
        const tall = 1 + Math.floor(r() * (2 + thick * 4));
        const drift = r() < 0.5 ? 0 : r() < 0.5 ? 1 : -1;
        // Up off a top, out off a side.
        const [ox, oy] = top ? [drift * 0.5, -1] : [1, drift * 0.5];
        for (let k = 1; k <= tall; k++)
          put(
            x + Math.round(ox * k),
            y + Math.round(oy * k),
            k === tall ? P.mossLight : r() < 0.4 ? P.mossDark : P.moss,
          );
      }
    }
  };
  grow(rand, shownEdge, 0);
  grow(strip, extraEdge, SHOWN);
  // The bark: furrows along it, and dark pits.
  for (const [r, x0, x1] of /** @type {const} */ ([
    [rand, 0, SHOWN],
    [strip, SHOWN, W],
  ])) {
    for (let y = 0; y < H; y++) {
      for (let x = x0; x < x1; x++) {
        if (!has(t, x, y)) continue;
        const c = t.px[y * W + x];
        if (c !== parseInt(P.log.slice(1), 16) && c !== parseInt(P.logLight.slice(1), 16)) continue;
        if (noise(x * 0.9, y * 0.25 + 30) < 0.25 || r() < 0.05) dot(t, x, y, P.logDark);
      }
    }
  }
  // Seen through water: further into it the further up, the trunk being further off at the top.
  const steps = STEPS();
  for (let i = 0; i < t.px.length; i++) {
    if (t.px[i] < 0) continue;
    const x = i % W;
    const y = Math.floor(i / W);
    const hex = `#${t.px[i].toString(16).padStart(6, '0')}`;
    const water = steps[Math.min(steps.length - 1, Math.max(0, Math.floor(depthAt(x, y) * steps.length)))];
    t.px[i] = parseInt(mix(hex, water, 0.32 - (y / H) * 0.14).slice(1), 16);
  }
  return t;
}

/**
 * The bottom: sand going away, hazed at the back, bright in the light, with
 * dark algae clumps, grains, shells and two furred stones.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 * @param {(x: number, y: number) => number} noise
 */
function paintFloor(b, rand, strip, noise) {
  const P = POND_UNDER;
  for (const [r, x0, x1] of /** @type {const} */ ([
    [rand, 0, SHOWN],
    [strip, SHOWN, W],
  ]))
    sand(r, x0, x1);
  /** @param {() => number} rand @param {number} x0 @param {number} x1 */
  function sand(rand, x0, x1) {
    for (let x = x0; x < x1; x++) {
      const top = pondUnderFloor(x);
      for (let y = top; y < H; y++) {
        const t = (y - top) / (H - top);
        const light = lit(x) * 0.5 + 0.5;
        let c = ramp(
          [mix(P.sandFar, P.water3, 0.3), P.sandShade, P.sand, P.sandLight],
          Math.min(1, t * 1.6) * light + 0.05,
          x,
          y,
        );
        if (rand() < 0.08) c = P.sandGrain;
        // Algae clumps lying on it.
        // Algae lying on it in drifts, flattened by the view along the bottom, ragged at their edges.
        const clump = noise(x * 0.035, y * 0.1 + 40) * 0.7 + noise(x * 0.3, y * 0.4 + 9) * 0.3;
        if (clump > 0.7) c = clump > 0.76 ? P.algaeDark : P.algae;
        else if (clump > 0.64 && sift((clump - 0.64) / 0.06, x, y)) c = P.algae;
        dot(b, x, y, c);
      }
      dot(b, x, top, mix(P.sandFar, P.water4, 0.4));
    }
  }
  for (const [r, n, x0, x1] of /** @type {const} */ ([
    [rand, 10, 0, SHOWN],
    [strip, more(10), SHOWN, W],
  ])) {
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(r() * (x1 - x0));
      const y = pondUnderFloor(x) + 8 + Math.floor(r() * 44);
      dot(b, x, y, P.shell);
      if (r() < 0.5) dot(b, x + 1, y, P.shell);
    }
  }
  // Two stones, furred with algae, as the photo's.
  for (const [cx, cy, rx, ry] of [[70, 222, 22, 12], [232, 232, 26, 14]]) {
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.5;
        if (d > 1 || y > cy + ry * 0.6) continue;
        const v = (y - (cy - ry)) / (2 * ry);
        const fur = noise(x * 0.25, y * 0.25 + 90);
        dot(b, x, y, v < 0.25 && fur > 0.45 ? P.furLight : fur > 0.6 ? P.algae : v > 0.55 ? P.algaeDark : P.stone);
      }
      // Its shadow on the sand, to the front.
    }
    for (let x = cx - rx + 2; x <= cx + rx + 4; x++) {
      for (let y = cy + Math.round(ry * 0.6) + 1; y <= cy + Math.round(ry * 0.6) + 3; y++) if (sift(0.6, x, y)) dot(b, x, y, P.sandGrain);
    }
  }
}

/**
 * Silt and motes hanging in the water, on a buffer of its own so it can drift.
 * @param {() => number} rand @param {() => number} strip  The extra columns' stream.
 */
function paintSilt(rand, strip) {
  const P = POND_UNDER;
  const b = makeBuf(W + 2 * POND_SILT_DRIFT, H);
  const shown = SHOWN + 2 * POND_SILT_DRIFT;
  for (const [r, n, x0, x1] of /** @type {const} */ ([
    [rand, 180, 0, shown],
    [strip, more(180), shown, b.w],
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
 * One ribbon of weed, 2 pixels across: up from its foot, leaning, then
 * flopping over and hanging; lit along one edge, a twist now and then
 * showing its bright face, fur caught on it here and there.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand
 * @param {{ x: number, y: number }[]} points  Its foot, then where it bends, to its tip.
 */
function ribbon(b, rand, points) {
  const P = POND_UNDER;
  const twist = rand() * 10;
  let along = 0;
  for (let s = 0; s + 2 < points.length || s === 0; s += 2) {
    const [from, via, to] = [points[s], points[s + 1], points[s + 2] ?? points[s + 1]];
    const steps = Math.ceil(Math.hypot(via.x - from.x, via.y - from.y) + Math.hypot(to.x - via.x, to.y - via.y)) * 2 + 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = Math.round(u * u * from.x + 2 * u * t * via.x + t * t * to.x);
      const y = Math.round(u * u * from.y + 2 * u * t * via.y + t * t * to.y);
      along += 0.5;
      const face = Math.sin(along * 0.06 + twist);
      dot(b, x, y, face > 0.75 ? P.ribbonBright : face > 0.1 ? P.ribbonLight : P.ribbon);
      dot(b, x + 1, y, face > 0.75 ? P.ribbonLight : face < -0.6 ? P.ribbonDark : P.ribbon);
      if (rand() < 0.012) dot(b, x + (rand() < 0.5 ? -1 : 2), y, P.ribbonFur);
    }
    if (s + 2 >= points.length) break;
  }
}

/**
 * A tuft of ribbon weed rooted at `x`, `n` ribbons, up to `tall` high, some
 * flopping over to the left and some to the right.
 * @param {ReturnType<typeof makeBuf>} b @param {() => number} rand @param {number} x @param {number} n @param {number} tall @param {number} lean
 */
function tuft(b, rand, x, n, tall, lean) {
  const foot = 250;
  for (let i = 0; i < n; i++) {
    const fx = x + Math.round((rand() - 0.5) * 8);
    const high = tall * (0.45 + rand() * 0.55);
    const side = (rand() < 0.7 ? lean : -lean) * (0.4 + rand() * 0.8);
    const topY = foot - high;
    const topX = fx + side * high * 0.25;
    // Up, a little lean; then over, the tip hanging down a way.
    ribbon(b, rand, [
      { x: fx, y: foot },
      { x: fx + side * high * 0.05, y: foot - high * 0.6 },
      { x: topX, y: topY },
      { x: topX + side * high * 0.25, y: topY - high * 0.08 },
      { x: topX + side * high * 0.42, y: topY + high * (0.15 + rand() * 0.35) },
    ]);
  }
}

/**
 * What's close up, over the fish: ribbon weed in a tuft at either side, and
 * one long ribbon lying in a loop across the sand, as in the photo.
 * @param {() => number} rand
 */
function paintWeed(rand) {
  const b = makeBuf(W, H);
  tuft(b, rand, 30, 9, 120, 1);
  tuft(b, rand, 288, 8, 150, -1);
  tuft(b, rand, 160, 3, 46, 1);
  ribbon(b, rand, [{ x: 40, y: 252 }, { x: 120, y: 226 }, { x: 196, y: 238 }, { x: 250, y: 248 }, { x: 282, y: 224 }]);
  ribbon(b, rand, [{ x: 60, y: 254 }, { x: 140, y: 232 }, { x: 220, y: 243 }]);
  // Seen through a little water even close up.
  for (let i = 0; i < b.px.length; i++) {
    if (b.px[i] < 0) continue;
    const hex = `#${b.px[i].toString(16).padStart(6, '0')}`;
    b.px[i] = parseInt(mix(hex, POND_UNDER.water4, 0.1).slice(1), 16);
  }
  return b;
}

/**
 * The still water under its surface: `back` (the water, the far bank, the
 * sunk trunk, the sand), `silt` (POND_SILT_DRIFT wider each side, to drift)
 * and `front` (the ribbon weed, over the fish), each a buffer W×256: the
 * painting above the water's 320, and UNDER_DRIFT more on the right.
 * @param {() => number} rand  The scenery stream.
 */
export function paintPondUnder(rand) {
  const seed = () => Math.floor(rand() * 2 ** 31);
  // A part's stream, and the extra columns' own beside it.
  const twin = () => {
    const s = seed();
    return /** @type {const} */ ([stream(s), stream(s ^ STRIP)]);
  };
  const noise = makeNoise(seed());
  const back = makeBuf(W, H);
  paintWater(back, stream(seed()), noise);
  paintBank(back, noise);
  paintFloor(back, ...twin(), noise);
  lay(back, paintTrunk(...twin(), noise));
  return { back, silt: paintSilt(...twin()), front: paintWeed(stream(seed())) };
}

/** As one still picture, for the art sheet. @param {() => number} rand @returns {Uint8ClampedArray} */
export function pondUnderStill(rand) {
  const layers = paintPondUnder(rand);
  const all = makeBuf();
  lay(all, layers.back);
  lay(all, layers.silt, POND_SILT_DRIFT);
  lay(all, layers.front);
  return swampBytes(all);
}
