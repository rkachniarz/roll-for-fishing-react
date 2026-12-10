// @ts-check
// The river mouth (CR-1), painted as code into plain pixel buffers, as the
// swamp is (src/scene/swamp-pixels.js), with no pixi here so the art sheet's
// stills and the tests can run it anywhere. A placeholder until the owner has
// photos of their own: drawn from Wikimedia Commons photos of the Biała
// Wisełka running into Jezioro Czerniańskie and of the Białka's stony bed
// (docs/design/river/, credits.csv there; docs/sources.md).
//
// Eye level, looking east down the last of the river into the lake. Forested
// hills beyond the lake, spruces close on either side, all under the shared
// sky layer (D169). The lake is calm and mirrors the hills. Willows on the left
// bank, which pushes a gravel spit out into the water; a pale gravel bar on the
// right with driftwood. Nearer, the river is shallow and clear over a bed of
// rounded stones, with a riffle across it where it steps down into the lake.
// Close up, big round stones in the bottom corners (the Białka photos).
//
// Seasons: spring's fresh green, summer, autumn's yellow and orange in the
// broadleaves (the spruces stay dark), winter's snow on the bars and the hills.

import { dot, has, lay, makeBuf, makeNoise, mix, ramp, sift, stream, swampBytes } from './swamp-pixels.js';

/** The painting's size: the play area's 256 plus a strip either side (D93). */
export const RIVER_W = 320;
export const RIVER_H = 256;
const W = RIVER_W;
const H = RIVER_H;
/** The lake's far waterline (D169): the sky layer fills what the land leaves above it. */
export const RIVER_HZ = 112;
const HZ = RIVER_HZ;
/** Where the lake gives way to the river, and the row of the riffle across it. */
const MOUTH = 152;
const RIFFLE = 180;

/** Summer's colours, by name (docs/art.md), picked by eye from the photos. */
export const RIVER = {
  hillFar: '#7d9a8e',
  hillFarLight: '#93ad97',
  hillFarDark: '#66817a',
  forest: '#4a6b3c',
  forestLight: '#6f8f45',
  forestDark: '#2f4a2c',
  spruce: '#243a26',
  spruceLight: '#36553a',
  spruceDark: '#16261a',
  bush: '#5f8a3a',
  bushLight: '#8fb14c',
  bushDark: '#3a5a28',
  grass: '#7aa046',
  grassDark: '#557a34',
  lakeFar: '#8fa9b8',
  lake: '#6f8f9c',
  lakeNear: '#56757e',
  lakeDark: '#3d5a58',
  bed: '#8a7e5e',
  bedLight: '#a89a72',
  bedDark: '#5e5a42',
  shallow: '#7f8f7a',
  stoneA: '#c2bcae',
  stoneB: '#a29c8f',
  stoneWarm: '#c4b296',
  stonePink: '#b88f82',
  stoneShade: '#706a5f',
  stoneDark: '#4f4a42',
  gravel: '#b5ab96',
  gravelLight: '#d2c9b4',
  gravelDark: '#8c8270',
  damp: '#77705f',
  foam: '#eef2ee',
  foamShade: '#bfcfcc',
  wood: '#6b5a48',
  woodLight: '#a8977d',
  snow: '#eef1f2',
  snowShade: '#c3ccd3',
  /** Only behind the art sheet's stills: in the game the sky layer is there (D169). */
  stillSky: '#a8cbe6',
};

/** @typedef {typeof RIVER} RiverPalette */
/** @typedef {{ palette: RiverPalette, snow: number, leaves: number }} RiverSeason  `snow`: how much lies, 0 to 1; `leaves`: autumn's share of turned broadleaves. */

/** The four seasons: summer as above, the rest worked out from it. @type {Record<string, RiverSeason>} */
export const RIVER_SEASONS = {
  spring: {
    palette: { ...RIVER, forest: '#55783f', forestLight: '#8db357', bush: '#6c9a3e', bushLight: '#a6c75a', grass: '#86ad4c', lake: '#74929c' },
    snow: 0,
    leaves: 0,
  },
  summer: { palette: RIVER, snow: 0, leaves: 0 },
  autumn: {
    palette: {
      ...RIVER,
      forest: '#7a6a36',
      forestLight: '#c08a3a',
      forestDark: '#3e4a2c',
      hillFarLight: '#a8a084',
      bush: '#a08a3c',
      bushLight: '#d0a84a',
      bushDark: '#5f5a2c',
      grass: '#9a9a52',
      grassDark: '#6f6f3a',
      lake: '#6a8790',
      lakeFar: '#8aa2ae',
    },
    snow: 0,
    leaves: 0.6,
  },
  winter: {
    palette: {
      ...RIVER,
      hillFar: '#8c9a9e',
      hillFarLight: '#b8c2c6',
      hillFarDark: '#6c7a7e',
      forest: '#5a5a50',
      forestLight: '#9a9890',
      forestDark: '#34403a',
      bush: '#6e6050',
      bushLight: '#9a8a74',
      bushDark: '#4a4038',
      grass: '#c9d0d4',
      grassDark: '#a4aeb4',
      lakeFar: '#a2b2ba',
      lake: '#6c8088',
      lakeNear: '#4f6268',
      lakeDark: '#38484a',
      bed: '#6e6a58',
      bedLight: '#8a846c',
    },
    snow: 1,
    leaves: 0,
  },
};

/** The river's own season for the game's. @param {string} season */
export function riverSeason(season) {
  return season in RIVER_SEASONS ? season : 'summer';
}

/** The left bank's waterline: the land is left of it, its gravel spit poking out at the mouth. @param {number} y */
export function leftEdge(y) {
  const rough = Math.sin(y * 0.31) * 1.5 + Math.sin(y * 0.11 + 1) * 3;
  if (y < MOUTH - 2) return 40 + (y - HZ) * 0.6 + rough;
  if (y < MOUTH + 16) return 62 + 16 * Math.sin((Math.PI * (y - MOUTH + 2)) / 18) ** 0.7 + rough;
  return 62 - (y - MOUTH - 16) * 0.45 + rough;
}
/** The right bank's waterline: the gravel bar is right of it. @param {number} y */
export function rightEdge(y) {
  const rough = Math.sin(y * 0.27 + 2) * 1.5 + Math.sin(y * 0.09) * 3;
  if (y < MOUTH) return 296 - (y - HZ) * 0.9 + rough;
  return 262 - (y - MOUTH) * 0.5 + rough;
}
/** Whether a pixel is open water (lake or river). @param {number} x @param {number} y */
export function riverIsWater(x, y) {
  return y > HZ && x > leftEdge(y) + 1 && x < rightEdge(y) - 1;
}

/** A stone's size at a row: small far off, big close up. @param {number} y */
const stoneSize = (y) => 0.6 + Math.max(0, y - HZ) / 26;

/**
 * One rounded stone: lit on its top left, shaded below, `wet` a little darker.
 * @param {ReturnType<typeof makeBuf>} b @param {number} cx @param {number} cy @param {number} rx @param {number} ry
 * @param {string} base @param {RiverPalette} P @param {(x: number, y: number) => number} noise @param {number} [snow]
 */
function stone(b, cx, cy, rx, ry, base, P, noise, snow = 0) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy > 1 + (noise(x * 0.4, y * 0.4) - 0.5) * 0.25) continue;
      const lightSide = -dx * 0.5 - dy;
      let c = lightSide > 0.55 ? mix(base, '#ffffff', 0.25) : lightSide < -0.55 ? P.stoneShade : base;
      if (dy > 0.75) c = P.stoneDark;
      if (snow && dy < -0.2 && sift(snow * 0.9, x, y)) c = dy < -0.5 ? P.snow : P.snowShade;
      dot(b, x, y, c);
    }
  }
}

/** A stone colour, mostly grey, some warm, a few pink (the Białka's granite). @param {() => number} rand @param {RiverPalette} P */
const stoneColour = (rand, P) => {
  const r = rand();
  return r < 0.4 ? P.stoneA : r < 0.7 ? P.stoneB : r < 0.9 ? P.stoneWarm : P.stonePink;
};

/**
 * The land behind the water: the far ridge, the forested hill beyond the
 * lake, the spruces on either side, the banks' willows, the gravel spit and
 * the bar. Returns it with the top of the land in each column.
 * @param {RiverSeason} S @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintLand(S, rand, noise) {
  const P = S.palette;
  const b = makeBuf();
  // The far ridge, hazed: a long back with a rise in the middle.
  for (let x = 0; x < W; x++) {
    const top = Math.round(74 + 8 * Math.sin(x * 0.017 + 0.6) - 9 * Math.exp(-(((x - 170) / 60) ** 2)) + (noise(x * 0.08, 3) - 0.5) * 4);
    for (let y = top; y < HZ; y++) {
      const crown = noise(x * 0.35, y * 0.35 + 10);
      dot(b, x, y, y === top ? P.hillFarLight : crown > 0.62 ? P.hillFarLight : crown < 0.35 ? P.hillFarDark : P.hillFar);
    }
  }
  // The nearer hill over the lake: a forest of round crowns, broadleaves and spruce mixed.
  for (let x = 0; x < W; x++) {
    const top = Math.round(92 + 5 * Math.sin(x * 0.03 + 2) + (noise(x * 0.15, 8) - 0.5) * 6);
    for (let y = top; y < HZ; y++) {
      const crown = noise(x * 0.3, y * 0.3 + 30);
      const turned = S.leaves && noise(x * 0.12, y * 0.12 + 77) < S.leaves * 0.7;
      let c = crown > 0.6 ? (turned ? P.forestLight : mix(P.forestLight, P.forest, 0.4)) : crown < 0.36 ? P.forestDark : P.forest;
      if (noise(x * 0.5, y * 0.2 + 5) < 0.18) c = P.spruce;
      if (S.snow && sift(S.snow * 0.45 * (1 - (y - top) / 20), x, y)) c = P.snowShade;
      dot(b, x, y, mix(c, P.hillFar, 0.25));
    }
  }
  // Spruces: a stand on the left reaching out to the middle, and taller ones on the right, close.
  /** @param {number} cx @param {number} foot @param {number} tall @param {number} haze */
  const spruce = (cx, foot, tall, haze) => {
    const half = tall * 0.22;
    for (let y = foot - tall; y < foot; y++) {
      const t = (y - (foot - tall)) / tall;
      // Tiers of drooping boughs: wider at the bottom of each.
      const tier = ((y - (foot - tall)) % 6) / 6;
      const w = Math.max(0.5, half * t * (0.75 + tier * 0.35));
      for (let x = Math.round(cx - w); x <= cx + w; x++) {
        const side = (x - cx) / Math.max(1, w);
        let c = side < -0.35 && tier > 0.4 ? P.spruceLight : side > 0.4 ? P.spruceDark : P.spruce;
        if (S.snow && tier < 0.35 && sift(S.snow * 0.7, x, y)) c = P.snow;
        dot(b, x, y, haze ? mix(c, P.hillFar, haze) : c);
      }
    }
  };
  for (let x = 2; x < 120; x += 6 + Math.floor(rand() * 6)) spruce(x, HZ + 4, 34 + rand() * 30 - x * 0.12, 0.05);
  for (let x = 236; x < W; x += 7 + Math.floor(rand() * 6)) spruce(x, HZ + 8, 40 + rand() * 30 + (x - 236) * 0.3, 0);
  // The willows along the left bank, in front of the spruces: round clumps, lit on top.
  for (let i = 0; i < 26; i++) {
    const cx = rand() * 150;
    const cy = HZ - 4 - (1 - cx / 150) * 12 + rand() * 6;
    const r = 5 + rand() * 7;
    for (let y = Math.floor(cy - r); y <= cy + r * 0.6; y++) {
      for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
        const d = ((x - cx) / (r * 1.3)) ** 2 + ((y - cy) / r) ** 2 + (noise(x * 0.5, y * 0.5) - 0.5) * 0.5;
        if (d > 1) continue;
        // Bare in winter: twigs, the sky between them.
        if (S.snow && noise(x * 0.9, y * 0.9 + 17) < 0.5) continue;
        const v = (y - (cy - r)) / (1.6 * r);
        let c = v < 0.3 && noise(x * 0.6, y * 0.6 + 4) > 0.4 ? P.bushLight : v > 0.7 ? P.bushDark : P.bush;
        if (S.snow && v < 0.25 && sift(S.snow * 0.6, x, y)) c = P.snow;
        dot(b, x, y, c);
      }
    }
  }
  // The right bank's bushes and the grass bank under the spruces.
  for (let i = 0; i < 12; i++) {
    const cx = 250 + rand() * 70;
    const cy = HZ + 2 + rand() * 8;
    const r = 4 + rand() * 5;
    for (let y = Math.floor(cy - r); y <= cy + r * 0.5; y++) {
      for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
        if (((x - cx) / (r * 1.3)) ** 2 + ((y - cy) / r) ** 2 > 1) continue;
        const v = (y - (cy - r)) / (1.5 * r);
        dot(b, x, y, S.snow && v < 0.3 ? P.snow : v < 0.3 ? P.bushLight : v > 0.7 ? P.bushDark : P.bush);
      }
    }
  }
  // The banks below the horizon: grass on top, gravel down to the water, damp at its edge.
  for (let y = HZ; y < H; y++) {
    const l = leftEdge(y);
    const r = rightEdge(y);
    for (let x = 0; x < W; x++) {
      const inLeft = x <= l;
      const inRight = x >= r;
      if (!inLeft && !inRight) continue;
      const fromEdge = inLeft ? l - x : x - r;
      const depth = (y - HZ) / (H - HZ);
      // How wide the gravel is along the water: the spit and the bar are all gravel.
      const shingle = inLeft ? (y > MOUTH - 4 && y < MOUTH + 20 ? 40 : 4 + depth * 50) : y < MOUTH - 10 ? 6 : 400;
      let c;
      if (fromEdge < 1 + depth * 2) c = P.damp;
      else if (fromEdge < shingle) {
        const g = noise(x * 0.4, y * 0.6 + 50);
        c = g > 0.66 ? P.gravelLight : g < 0.3 ? P.gravelDark : P.gravel;
        if (S.snow && fromEdge > 3 && sift(S.snow * 0.85, x, y)) c = noise(x * 0.3, y * 0.3) > 0.5 ? P.snow : P.snowShade;
      } else {
        const g = noise(x * 0.3, y * 0.5 + 20);
        c = g > 0.55 ? P.grass : P.grassDark;
        if (g > 0.75 && !S.snow) c = P.bush;
      }
      dot(b, x, y, c);
    }
  }
  // Pebbles on the gravel, sized by how close they are.
  for (let i = 0; i < 900; i++) {
    const y = HZ + 6 + Math.floor((H - HZ - 6) * rand() ** 0.8);
    const x = Math.floor(rand() * W);
    if (!has(b, x, y) || y < HZ + 2) continue;
    const l = leftEdge(y);
    const r = rightEdge(y);
    const onBar = (x <= l && l - x < 40) || (x >= r && y >= MOUTH - 10);
    if (!onBar) continue;
    const s = stoneSize(y);
    if (s < 1.4) dot(b, x, y, rand() < 0.5 ? P.gravelLight : P.gravelDark);
    else stone(b, x, y, s * (0.6 + rand() * 0.5), s * 0.45 * (0.6 + rand() * 0.5), stoneColour(rand, P), P, noise, S.snow);
  }
  // Driftwood on the bar: grey-brown sticks lying along it.
  for (let i = 0; i < 6; i++) {
    const y = MOUTH + 6 + Math.floor(rand() * 60);
    const x0 = rightEdge(y) + 8 + rand() * 30;
    const len = 6 + rand() * 14;
    const slope = (rand() - 0.5) * 0.4;
    for (let k = 0; k < len; k++) {
      dot(b, x0 + k, y + k * slope, P.wood);
      if (k % 3) dot(b, x0 + k, y + k * slope - 1, S.snow ? P.snow : P.woodLight);
    }
  }
  // The top of the land in each column, for the sky layer.
  const skyline = Array.from({ length: W }, (_, x) => {
    for (let y = 0; y <= HZ; y++) if (has(b, x, y)) return y;
    return HZ;
  });
  return { land: b, skyline };
}

/**
 * The water, in three frames: the lake calm and mirroring the land, darker
 * near the banks; then the river, shallow and clear over its stony bed, with
 * the riffle across it and streaks of current running out into the lake.
 * @param {RiverSeason} S @param {ReturnType<typeof makeBuf>} land @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintWater(S, land, rand, noise) {
  const P = S.palette;
  // The bed first, as one picture: stones on stones, seen through the water later.
  const bed = makeBuf();
  for (let y = MOUTH - 8; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const g = noise(x * 0.25, y * 0.4 + 90);
      dot(bed, x, y, g > 0.64 ? P.bedLight : g < 0.34 ? P.bedDark : P.bed);
    }
  }
  /** Stones on the bed, their place kept, so the riffle can foam round the ones that break the surface. */
  const above = [];
  for (let i = 0; i < 450; i++) {
    const y = MOUTH - 6 + Math.floor((H - MOUTH + 6) * rand() ** 0.7);
    const x = Math.floor(rand() * W);
    const s = stoneSize(y) * 0.9;
    if (s < 1.2) dot(bed, x, y, rand() < 0.5 ? P.bedLight : P.stoneB);
    else stone(bed, x, y, s * (0.6 + rand() * 0.6), s * 0.5 * (0.6 + rand() * 0.6), stoneColour(rand, P), P, noise);
    if (Math.abs(y - RIFFLE) < 5 && rand() < 0.25) above.push({ x, y, s });
  }
  const frames = [0, 1, 2].map((frame) => {
    const b = makeBuf();
    for (let y = HZ; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!(x > leftEdge(y) - 2 && x < rightEdge(y) + 2)) continue;
        const t = (y - HZ) / (H - HZ);
        let c = ramp([P.lakeFar, P.lake, P.lakeNear], Math.sqrt(t) * 1.3, x, y);
        // The land mirrored: as far below the horizon as it stands above, a little wobbly.
        const wobble = frame === 1 && (y & 1) ? 1 : frame === 2 && !(y & 1) ? -1 : 0;
        const my = HZ - (y - HZ) - 1;
        if (my >= 0 && has(land, x + wobble, my) && y < MOUTH + 4) {
          const hex = `#${land.px[my * W + x + wobble].toString(16).padStart(6, '0')}`;
          c = mix(hex, P.lakeDark, 0.45);
        }
        // Over the bed, the water thins towards the viewer: the stones show through.
        if (y > MOUTH - 8) {
          const clear = Math.min(1, (y - (MOUTH - 8)) / 50);
          const seen = bed.px[y * W + x];
          if (seen >= 0) {
            const hex = `#${seen.toString(16).padStart(6, '0')}`;
            const through = mix(hex, P.shallow, 0.72 - clear * 0.35);
            if (sift(clear * 1.2, x, y)) c = through;
          }
        }
        // The current: light streaks running out along the river, moving a frame at a time.
        if (y > MOUTH) {
          const along = noise(x * 0.2, (y + frame * 3) * 0.9 + 200);
          if (along > 0.78 && sift(0.6, x, y)) c = P.foamShade;
        }
        dot(b, x, y, c);
      }
    }
    // The riffle: a broken band of foam where the river steps down, in short dashes that shift each frame.
    for (let x = 0; x < W; x++) {
      if (x <= leftEdge(RIFFLE) || x >= rightEdge(RIFFLE)) continue;
      const lumpy = Math.round(Math.sin(x * 0.07) * 2 + (noise(x * 0.1, 40) - 0.5) * 4);
      for (let dy = -2; dy <= 3; dy++) {
        const y = RIFFLE + lumpy + dy;
        const on = noise((x + frame * 2) * 0.35, y * 0.8 + frame * 5);
        if (on > 0.55) dot(b, x, y, dy < 1 && on > 0.66 ? P.foam : P.foamShade);
      }
    }
    // Stones breaking the surface at the riffle, white water round their foot.
    for (const s of above) {
      stone(b, s.x, s.y - 1, s.s * 0.8, s.s * 0.4, P.stoneB, P, noise, S.snow);
      for (let k = -2; k <= 2; k++) if ((k + frame) % 2) dot(b, s.x + k * s.s * 0.5, s.y + s.s * 0.4, P.foam);
    }
    return b;
  });
  return frames;
}

/**
 * Close up, over the bobber: big round stones in the bottom corners, as in the
 * Białka photos, and tufts of grass between them.
 * @param {RiverSeason} S @param {() => number} rand @param {(x: number, y: number) => number} noise
 */
function paintFront(S, rand, noise) {
  const P = S.palette;
  const b = makeBuf();
  for (const [cx, cy, rx, ry] of [[6, 250, 26, 16], [36, 254, 18, 11], [-4, 232, 14, 10], [300, 246, 30, 18], [270, 254, 18, 10], [318, 226, 14, 12], [286, 232, 10, 7]]) {
    stone(b, cx, cy, rx, ry, stoneColour(rand, P), P, noise, S.snow);
  }
  // Grass between them, leaning.
  for (const [x0, x1] of [[0, 50], [262, 320]]) {
    for (let i = 0; i < 14; i++) {
      const x = x0 + rand() * (x1 - x0);
      const foot = 256 - rand() * 18;
      const tall = 8 + rand() * 16;
      const lean = (rand() - 0.5) * 0.6;
      for (let k = 0; k < tall; k++) dot(b, x + lean * k, foot - k, S.snow ? (k > tall * 0.7 ? P.snow : P.bushDark) : k > tall * 0.6 ? P.grass : P.grassDark);
    }
  }
  return b;
}

/**
 * The river mouth painted for a season: `water` (three frames), `land` (over
 * the water) and `front` (over the bobber), each a buffer 320×256, and the
 * top of the land in each column for the sky layer.
 * @param {() => number} rand  The scenery stream. @param {string} [season]  One of the game's seasons.
 */
export function paintRiverLayers(rand, season = 'summer') {
  const S = RIVER_SEASONS[riverSeason(season)];
  const seed = () => Math.floor(rand() * 2 ** 31);
  const noise = makeNoise(seed());
  const { land, skyline } = paintLand(S, stream(seed()), noise);
  const water = paintWater(S, land, stream(seed()), noise);
  return { water, land, front: paintFront(S, stream(seed()), noise), skyline };
}

/**
 * As one still picture, for the art sheet: the first frame of the water, the
 * land and the front, over a plain sky (the game's sky layer moves).
 * @param {() => number} rand @param {string} [season] @returns {Uint8ClampedArray}
 */
export function riverStill(rand, season = 'summer') {
  const layers = paintRiverLayers(rand, season);
  const all = makeBuf();
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) dot(all, x, y, RIVER.stillSky);
  lay(all, layers.water[0]);
  lay(all, layers.land);
  lay(all, layers.front);
  return swampBytes(all);
}
