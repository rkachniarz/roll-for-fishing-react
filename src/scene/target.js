// @ts-check
// Jump In's target (16.12, D218, D225): four red pieces, in the manner of
// Half-Life's damage indicators, fly in from the four edges of the screen,
// overshoot a touch and snap into a cross around the fish that got away, a
// comedy "target acquired", then stay locked on it as it swims. Each piece is
// a trapezoid, its long side out and its short side towards the fish, red at
// the inner edge fading to black at the outer, as the owner's reference
// (CR-22) describes; drawn in code, a placeholder until CR-22.
//
// Trap: Positions are rounded every frame and nothing is scaled (R7.3, D10): the four pieces are one
//   drawing turned by a quarter each, pixel for pixel, never a scaled one.

import { Graphics } from 'pixi.js';

/** How long a piece takes to fly in from its edge, in ms. @knob */
export const TARGET_FLY_MS = 480;
/** The most a piece waits before setting off, in ms: each its own wait, drawn from the scenery stream (D4). @knob */
export const TARGET_STAGGER_MS = 160;
/** How far a piece overshoots its place before it snaps back: the back-out easing's constant (1.7 is about 10%). @knob */
export const TARGET_OVERSHOOT = 2.2;
/** The gap between the fish's box and the point of each piece, in pixels. @knob */
export const TARGET_GAP = 3;

/** One piece, the top one, its inner edge down: each letter a shade, `a` the outer black to `e` the inner red (CR-22). */
const WEDGE = ['aaaaaaaaaaaaaaa', '.bbbbbbbbbbbbb.', '..ccccccccccc..', '...ddddddddd...', '....eeeeeee....'];
/** The placeholder's shades, from the outer edge in (CR-22). */
const SHADES = /** @type {Record<string, string>} */ ({ a: '#1c0304', b: '#4e080b', c: '#8c1116', d: '#cc1d23', e: '#ff3b3b' });

/**
 * The wedge turned to point the way given: each pixel moved, none scaled.
 * @param {'down' | 'up' | 'left' | 'right'} way  Where its point goes.
 * @returns {string[]}
 */
function turned(way) {
  const h = WEDGE.length;
  const w = WEDGE[0].length;
  if (way === 'down') return WEDGE;
  if (way === 'up') return [...WEDGE].reverse();
  // Pointing right: the down wedge's rows become columns.
  const right = Array.from({ length: w }, (_, x) => Array.from({ length: h }, (_, y) => WEDGE[y][x]).join(''));
  return way === 'right' ? right : right.map((row) => [...row].reverse().join(''));
}

const PIECES = /** @type {const} */ ([
  { side: 'top', art: turned('down') },
  { side: 'bottom', art: turned('up') },
  { side: 'left', art: turned('right') },
  { side: 'right', art: turned('left') },
]);

/**
 * Back-out easing: past 1 a touch, then back to it.
 * @param {number} t  0 to 1.
 */
function backOut(t) {
  const u = t - 1;
  return 1 + (TARGET_OVERSHOOT + 1) * u * u * u + TARGET_OVERSHOOT * u * u;
}

/**
 * The target, in a layer of its own over the fish.
 * @param {import('pixi.js').Container} parent
 * @param {() => number} rand  Cosmetic only: the scenery stream (D4).
 */
export function createTarget(parent, rand) {
  const g = new Graphics();
  parent.addChild(g);
  /** When it began, and each piece's wait; null while there is no target. */
  /** @type {{ at: number, waits: number[] } | null} */
  let run = null;
  let locked = false;

  return {
    /** A new target: the pieces set off from the edges. @param {number} now */
    start(now) {
      run = { at: now, waits: PIECES.map(() => Math.floor(rand() * TARGET_STAGGER_MS)) };
      locked = false;
    },
    /** No target. */
    stop() {
      run = null;
      locked = false;
      g.clear();
    },
    /** Every piece in its place: a click inside the cross counts from now. */
    locked: () => locked,
    /**
     * Draws the pieces where they are now, around the fish.
     * @param {number} now
     * @param {{ x: number, y: number, w: number, h: number } | null} fish  Its middle and size, in the play area's pixels.
     * @param {{ left: number, right: number, top: number, bottom: number }} edges  The screen's, in the same pixels.
     */
    update(now, fish, edges) {
      g.clear();
      if (!run || !fish) return;
      const box = cross(fish);
      let all = true;
      PIECES.forEach((p, i) => {
        const t = Math.min(1, Math.max(0, (now - run.at - run.waits[i]) / TARGET_FLY_MS));
        if (t < 1) all = false;
        const h = p.art.length;
        const w = p.art[0].length;
        // Its resting corner, its point at the cross's edge; and where it sets off, just off its own edge of the screen.
        const rest = {
          top: { x: fish.x - (w >> 1), y: box.y0 - h },
          bottom: { x: fish.x - (w >> 1), y: box.y1 + 1 },
          left: { x: box.x0 - w, y: fish.y - (h >> 1) },
          right: { x: box.x1 + 1, y: fish.y - (h >> 1) },
        }[p.side];
        const from = {
          top: { x: rest.x, y: edges.top - h },
          bottom: { x: rest.x, y: edges.bottom },
          left: { x: edges.left - w, y: rest.y },
          right: { x: edges.right, y: rest.y },
        }[p.side];
        const k = backOut(t);
        const x = Math.round(from.x + (rest.x - from.x) * k);
        const y = Math.round(from.y + (rest.y - from.y) * k);
        p.art.forEach((row, dy) => {
          for (let dx = 0; dx < row.length; dx++) if (row[dx] !== '.') g.rect(x + dx, y + dy, 1, 1).fill(SHADES[row[dx]]);
        });
      });
      locked = all;
    },
  };
}

/**
 * The cross around a fish: its box, the gap added each side. A click inside it lands the fish.
 * @param {{ x: number, y: number, w: number, h: number }} fish
 */
export function cross(fish) {
  const halfW = Math.ceil(fish.w / 2) + TARGET_GAP;
  const halfH = Math.ceil(fish.h / 2) + TARGET_GAP;
  return { x0: fish.x - halfW, y0: fish.y - halfH, x1: fish.x + halfW, y1: fish.y + halfH };
}
