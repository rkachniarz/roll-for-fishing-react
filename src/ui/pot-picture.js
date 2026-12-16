// @ts-check
// The pot's picture (8.37, D258): the shared pot from above, in layers, over the list of what is in it in the stew
// window, a placeholder until CR-25 (the owner's photo of the perfect pot: thick grated carrot and cabbage over browned
// balls, little broth showing). What to draw is the engine's (`potPicture`, src/engine/stew.js): how much broth shows,
// a colour for each potent ingredient and its share, the player's fish as balls. This draws it: the pot's iron rim,
// the broth, the balls, then the flecks over them, as many as the solids cover.
//
// Trap: Where the balls and flecks fall is looks only, drawn from a seed the caller passes (never Math.random, never a
//   stream, D4), so the same pot draws the same each time the window is redrawn.

import { content } from '../generated/content.js';
import { createRng } from '../rng.js';

/** @typedef {ReturnType<typeof import('../engine/stew.js').potPicture>} PotPicture */

/**
 * The picture's size in its own pixels, a square (8.37): big enough for a few dozen flecks and a handful of balls.
 * Claude's placeholder until CR-25.
 * @knob
 */
export const POT_SIZE = 48;

/**
 * About how many CSS pixels each of its pixels takes in the stew window; rounded to a whole number of device pixels
 * on the page (`potCssSize`, D10). @knob
 */
export const POT_SCALE = 3;

/** The pot's width and height on the page in CSS pixels: a whole number of device pixels per pot pixel (D10). */
export function potCssSize() {
  const ratio = globalThis.devicePixelRatio || 1;
  return (POT_SIZE * Math.max(1, Math.round(POT_SCALE * ratio))) / ratio;
}

/** A colour lighter (f > 0) or darker (f < 0), by so much of the way to white or black. @param {string} hex @param {number} f */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f)));
  return `rgb(${ch.join(',')})`;
}

/**
 * Draws the pot on a canvas, at `POT_SIZE` of its own pixels; the caller sizes it on the page by `POT_SCALE`.
 * @param {HTMLCanvasElement} canvas
 * @param {PotPicture} picture
 * @param {number} seed  Where things fall: looks only.
 */
export function drawPot(canvas, picture, seed) {
  const N = POT_SIZE;
  canvas.width = N;
  canvas.height = N;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  ctx.clearRect(0, 0, N, N);
  const look = content.rules.stew.picture;
  const mid = (N - 1) / 2;
  const R = N / 2 - 0.5;
  const within = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => (x - mid) ** 2 + (y - mid) ** 2 <= r * r;
  const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, 1, 1);
  };
  // The rim, lit on its upper left; the broth inside, darker at its edge.
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!within(x, y, R)) continue;
      if (!within(x, y, R - 3)) dot(x, y, x + y < N - 6 ? shade(look.rim, 0.18) : look.rim);
      else dot(x, y, within(x, y, R - 5) ? look.broth : shade(look.broth, -0.25));
    }
  }
  const rand = createRng(seed);
  /** A spot within `r` of the middle. @param {number} r */
  const spot = (r) => {
    for (let tries = 0; tries < 50; tries++) {
      const x = Math.floor(rand.next() * N);
      const y = Math.floor(rand.next() * N);
      if (within(x, y, r)) return [x, y];
    }
    return [Math.round(mid), Math.round(mid)];
  };
  // The player's fish, browned balls under what is over them.
  for (let i = 0; i < picture.balls; i++) {
    const [bx, by] = spot(R - 8);
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) dot(bx + x, by + y, x + y >= 2 ? shade(look.ball, -0.3) : look.ball);
    dot(bx - 1, by - 1, shade(look.ball, 0.35));
  }
  // The flecks: as many as the solids cover, shared by grams; what dissolves shows as a few specks.
  const total = Math.round((1 - picture.broth) * look.flecks);
  for (const f of picture.flecks) {
    const count = f.share > 0 ? Math.max(1, Math.round(total * f.share)) : 4;
    for (let i = 0; i < count; i++) {
      const [x, y] = spot(R - 5);
      dot(x, y, f.colour);
      if (f.share > 0) {
        const wide = rand.next() < 0.5;
        dot(x + (wide ? 1 : 0), y + (wide ? 0 : 1), f.colour);
      }
    }
  }
}
