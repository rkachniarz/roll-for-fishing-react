// @ts-check
// A small pixel canvas for drawing sprites and icons as code (the draw-sprite skill).
// Everything is a grid of colours ('' for nothing); `toDraft` turns it into the game's form, a grid of
// one-letter keys and a palette (src/scene/icons.js, D9), saved as JSON for preview.mjs to show.
//
//   import { Canvas, fromFishShape, saveDraft } from './.claude/skills/draw-sprite/draw.mjs';
//
// Hard pixels only: no anti-aliasing anywhere, every shape is filled or not, pixel by pixel.

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { KEYS } from '../../../src/scene/icons.js';
import { shapeOf, sideGrid, turnGrid, crop } from '../../../src/scene/fish-art.js';

/** The icons' outline (`k` in src/scene/icons.js). */
export const OUTLINE = KEYS.k;

export class Canvas {
  /** @param {number} w @param {number} h @param {string[][]} [grid] */
  constructor(w, h, grid) {
    this.w = w;
    this.h = h;
    /** @type {string[][]} */
    this.g = grid ?? Array.from({ length: h }, () => Array(w).fill(''));
  }

  /** @param {number} x @param {number} y */
  get(x, y) {
    return this.g[y]?.[x] ?? '';
  }

  /** One pixel; off the canvas is ignored. @param {number} x @param {number} y @param {string} c */
  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c;
    return this;
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} c */
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }

  /** A stepped line (Bresenham). @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {string} c */
  line(x0, y0, x1, y1, c) {
    [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) (err += dy), (x0 += sx);
      if (e2 <= dx) (err += dx), (y0 += sy);
    }
    return this;
  }

  /**
   * A filled ellipse, turned by `deg` (positive lifts the right end... as on screen, y down: clockwise).
   * A pixel is in when its centre is.
   * @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {string} c @param {number} [deg]
   */
  ellipse(cx, cy, rx, ry, c, deg = 0) {
    const a = (deg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const u = dx * cos + dy * sin;
        const v = -dx * sin + dy * cos;
        if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) this.g[y][x] = c;
      }
    }
    return this;
  }

  /** A filled polygon (even-odd, pixel centres). @param {[number, number][]} pts @param {string} c */
  poly(pts, c) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.g[y][x] = c;
      }
    }
    return this;
  }

  /**
   * Recolours the filled pixels where `test(x, y, colour)` holds: shading bands, a belly, a pattern.
   * @param {(x: number, y: number, c: string) => string | false | null | undefined} fn  The new colour, or falsy to keep.
   */
  map(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.g[y][x];
      if (!c) continue;
      const n = fn(x, y, c);
      if (n) this.g[y][x] = n;
    }
    return this;
  }

  /** Swaps one colour for another everywhere. @param {string} from @param {string} to */
  swap(from, to) {
    return this.map((_x, _y, c) => (c === from ? to : null));
  }

  /**
   * A one-pixel outline round everything filled (four neighbours: no doubled corners), in the icons' `k`.
   * @param {string} [c]
   */
  outline(c = OUTLINE) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.g[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.get(x + dx, y + dy) && this.get(x + dx, y + dy) !== c)) add.push([x, y]);
    }
    for (const [x, y] of add) this.g[y][x] = c;
    return this;
  }

  /** A mirror image, left to right (D98: fish face left). */
  flip() {
    this.g = this.g.map((r) => [...r].reverse());
    return this;
  }

  /**
   * Turned by `deg` about the middle (positive lifts the left end, as the icons' 30°), cropped to what's
   * there. Uses the swimming fish's turn (src/scene/fish-art.js), so thin parts can drop out: outline after.
   * @param {number} deg
   */
  turn(deg) {
    const g = turnGrid(this.g, (deg * Math.PI) / 180);
    return new Canvas(g[0].length, g.length, g);
  }

  /**
   * A body drawn along a turned frame (`frame()`), from its outline: at each point `t` along it (0 the snout,
   * 1 the end), `back(t)` pixels above the middle line and `belly(t)` below, filled in bands from the back to
   * the belly, `bands[0]` the back. A fish, an eel, a bottle, a rod: anything long.
   * @param {Frame} f
   * @param {(t: number) => number} back
   * @param {(t: number) => number} belly
   * @param {string[]} bands
   */
  profile(f, back, belly, bands) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const [u, v] = f.uv(x + 0.5, y + 0.5);
      if (u < 0 || u > f.len) continue;
      const t = u / f.len;
      const top = -back(t);
      const bot = belly(t);
      if (v < top || v > bot || bot - top < 0.5) continue;
      this.g[y][x] = bands[Math.min(bands.length - 1, Math.floor(((v - top) / (bot - top)) * bands.length))];
    }
    return this;
  }

  /** A polygon given along a frame, in its `u`, `v`. @param {Frame} f @param {[number, number][]} pts @param {string} c */
  polyAt(f, pts, c) {
    return this.poly(pts.map(([u, v]) => f.xy(u, v)), c);
  }

  /** One pixel at a frame's `u`, `v`. @param {Frame} f @param {number} u @param {number} v @param {string} c */
  pxAt(f, u, v, c) {
    const [x, y] = f.xy(u, v);
    return this.px(Math.floor(x), Math.floor(y), c);
  }

  /** A border of `n` empty pixels all round, room for an outline. @param {number} n */
  pad(n) {
    const out = new Canvas(this.w + 2 * n, this.h + 2 * n);
    this.g.forEach((row, y) => row.forEach((col, x) => col && out.px(x + n, y + n, col)));
    return out;
  }

  /** Cropped to what's drawn. */
  crop() {
    const g = crop([this.g])[0];
    return new Canvas(g[0].length, g.length, g);
  }

  /**
   * Pasted, centred, onto a new canvas of this size; `dx`, `dy` nudge it.
   * @param {number} w @param {number} h @param {number} [dx] @param {number} [dy]
   */
  centre(w, h, dx = 0, dy = 0) {
    const c = this.crop();
    const out = new Canvas(w, h);
    const ox = Math.floor((w - c.w) / 2) + dx;
    const oy = Math.floor((h - c.h) / 2) + dy;
    c.g.forEach((row, y) => row.forEach((col, x) => col && out.px(ox + x, oy + y, col)));
    return out;
  }

  /** Every colour used, with its pixel count, most first. */
  colours() {
    /** @type {Map<string, number>} */
    const n = new Map();
    for (const row of this.g) for (const c of row) if (c) n.set(c, (n.get(c) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  }

  /**
   * The game's form: rows of keys and the palette. A colour that is one of the shared KEYS keeps its letter
   * (the outline is `k`); every other colour gets a letter of its own, in `notes` order first.
   * @param {string} name  The sprite's name in the code: `fish/<id>`, `item/<id>`, `event/<name>`.
   * @param {Record<string, string>} [notes]  What each colour is for, by hex: `{ '#4a3c2a': 'back' }`.
   */
  toDraft(name, notes = {}) {
    const shared = new Map(Object.entries(KEYS).map(([k, c]) => [c.toLowerCase(), k]));
    const free = 'ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijlmnopqrstuvxyz0123456789'.split('').filter((k) => k !== 'k');
    /** @type {Map<string, string>} */
    const letter = new Map();
    /** @type {Record<string, string>} */
    const own = {};
    const order = [...Object.keys(notes).map((c) => c.toLowerCase()), ...this.colours().map(([c]) => c.toLowerCase())];
    for (const c of order) {
      if (letter.has(c) || !this.colours().some(([u]) => u.toLowerCase() === c)) continue;
      if (shared.has(c)) {
        letter.set(c, /** @type {string} */ (shared.get(c)));
        continue;
      }
      const k = free.shift();
      if (!k) throw new Error('more colours than letters: merge some');
      letter.set(c, k);
      own[k] = c;
    }
    const rows = this.g.map((r) => r.map((c) => (c ? letter.get(c.toLowerCase()) : '.')).join(''));
    /** @type {Record<string, string>} */
    const why = {};
    for (const [c, n] of Object.entries(notes)) {
      const k = letter.get(c.toLowerCase());
      if (k && own[k]) why[k] = n;
    }
    return { name, keys: own, notes: why, rows };
  }
}

/**
 * @typedef {{ len: number, xy: (u: number, v: number) => [number, number], uv: (x: number, y: number) => [number, number] }} Frame
 */

/**
 * A frame to draw a long thing along: `u` from its front end (0) to its back end (`len`), `v` across it,
 * negative towards its back (up when level). Centred on `cx`, `cy` and turned so the back end drops by
 * `deg`: 30 is the fish icons' tilt, head up and left (D98).
 * @param {number} cx @param {number} cy @param {number} len @param {number} [deg]
 * @returns {Frame}
 */
export function frame(cx, cy, len, deg = 30) {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return {
    len,
    xy: (u, v) => [cx + (u - len / 2) * cos - v * sin, cy + (u - len / 2) * sin + v * cos],
    uv: (x, y) => [(x - cx) * cos + (y - cy) * sin + len / 2, -(x - cx) * sin + (y - cy) * cos],
  };
}

/**
 * A fish's first draft from its swimming shape (src/scene/fish-shapes.js), drawn `len` long, turned to
 * the icons' tilt (D98) and outlined, centred in a 32×32 square. Its colours are the shape's own, or its
 * icon's if it has one. Needs a hand pass: an eye, fins that read, a pattern at icon size.
 * @param {string} species
 * @param {{ len?: number, deg?: number, size?: number }} [opts]
 */
export function fromFishShape(species, { len = 30, deg = 30, size = 32 } = {}) {
  const s = shapeOf(species);
  if (!s) throw new Error(`no shape for "${species}" in src/scene/fish-shapes.js`);
  // Shortened a step at a time until it fits inside the square with its outline and a pixel to spare.
  for (let l = len; l > 8; l--) {
    const g = crop([sideGrid({ ...s, len: l }, 0, { outline: false })])[0];
    const c = new Canvas(g[0].length, g.length, g).turn(deg).pad(1).outline();
    if (c.w <= size - 2 && c.h <= size - 2) return c.centre(size, size);
  }
  throw new Error(`"${species}" doesn't fit ${size}×${size}`);
}

/** Writes a draft (from `toDraft`) as JSON. @param {string} path @param {ReturnType<Canvas['toDraft']>} draft */
export async function saveDraft(path, draft) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(draft, null, 2) + '\n');
  console.log(`wrote ${path}`);
}
