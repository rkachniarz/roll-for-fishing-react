// @ts-check
// cat-petting's drawing (8.9, D252): the old cat asleep on the rug before the inn's fire, a close-up of its own, as
// the owner's prototype drew it (`prototypes/cat-petting/`): the hearth lit for day or night, its flames, steam and
// glow; the cat in its pose, breathing, pleased when petted well; sparkles where a stroke was good; the pixel hand
// following the finger. All of it a first draft drawn as code (CR-21), the art's data in
// src/scene/cat-petting-art.js. Drawn whole each frame on a 256 × 256 canvas in the play area, as the prototype
// drew it (`px` is a canvas rect here), with the strips either side dark. The rules are
// src/engine/cat-petting.js's; this draws a run and says its moments, in the shape every minigame's drawing has
// (D235, src/scene/minigames.js).
//
// Trap: Positions are rounded (R7.3, D10); the canvas is never smoothed. Flames, steam, glow and sparkles are looks
//   only: from the page's clock and the scenery stream, never the run's.

import { Graphics, Sprite, Texture } from 'pixi.js';
import { CAT_PETTING, POSES } from '../engine/cat-petting.js';
import { CAT_ART, HEARTH_PICTURES } from './cat-petting-art.js';
import { t } from '../strings.js';

/** @typedef {import('../engine/cat-petting.js').CatRun} CatRun */
/** @typedef {(x: number, y: number, w: number, h: number, colour: string, alpha?: number) => void} Px */

/** The old cat's palette, from its event picture, and the hand and sparkles: placeholders (CR-21). */
const CAT = {
  K: '#0f1015', A: '#1a1b22', B: '#272934', C: '#3a3d4b', D: '#5d6170', E: '#8f939c',
  Y: '#c9a12a', Z: '#e6cf6b', P: '#4a2e34', Q: '#6a4048', S: '#4d3f44', N: '#3a2a2e', W: '#b8b6b0',
  hand: '#e7c3a0', handEdge: '#5a3a2a', sparkle: '#ffe9a8', spotScritch: '#7ee07e', spotStroke: '#6bb8ff',
  /** Behind the hearth, and the strips either side. */
  dark: '#07060a',
};

/** Rows of palette letters from run-length coded rows. @param {string[]} rows */
function unrle(rows) {
  return rows.map((r) => r.replace(/(\d+)(\D)/g, (_, n, c) => c.repeat(Number(n))));
}

/** A frame's rows: the base with a list of changed pixels laid over it. @param {string[]} rows @param {string} changes */
function withChanges(rows, changes) {
  const grid = rows.map((r) => [...r]);
  for (const ch of changes.split(';')) {
    if (!ch) continue;
    const [x, y, c] = ch.split(',');
    grid[Number(y)][Number(x)] = c;
  }
  return grid.map((r) => r.join(''));
}

/** Runs of one colour per row, [y, x, w, letter], so drawing a frame is a few thousand rects. @param {string[]} rows */
function toSpans(rows) {
  /** @type {[number, number, number, string][]} */
  const spans = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let w = 1;
      while (row[x + w] === c) w++;
      if (c !== '.') spans.push([y, x, w, c]);
      x += w;
    }
  });
  return spans;
}

/** Every frame of every pose, CAT_FRAMES[pose][pleased][inhale], built the first time they are drawn. */
let frames = /** @type {[number, number, number, string][][][][] | null} */ (null);
function catFrames() {
  frames ??= POSES.map((p) => {
    const art = CAT_ART[p.id];
    const base = unrle(art.rows);
    return [
      [toSpans(base), toSpans(withChanges(base, art.in))],
      [toSpans(withChanges(base, art.pleased)), toSpans(withChanges(base, art.pleasedIn))],
    ];
  });
  return frames;
}

/** The petting hand, 11 × 11: o outline, h skin. A placeholder (CR-21). Its fingertips are the point (5, 0). */
const HAND = [
  '...o.o.o...',
  '..ohohoho..',
  '..ohohohoo.',
  '..ohohohoho',
  '.oohhhhhhho',
  'ohohhhhhhho',
  'ohhhhhhhhho',
  '.ohhhhhhho.',
  '..ohhhhho..',
  '...ohhho...',
  '....ooo....',
];

/**
 * The run in whole pixels on the play area: the cat, the sparkles, the hand (the prototype's `drawRun`).
 * @param {Px} px
 * @param {() => number} scenery  Cosmetic only.
 * @param {CatRun} run
 * @param {{ spots?: boolean }} [debug]  Show the spots (the art sheet's testbed), never in the game.
 */
export function drawCatRun(px, scenery, run, debug = {}) {
  const inhale = run.clock % CAT_PETTING.breath < CAT_PETTING.breath / 2 ? 1 : 0;
  const pleased = run.clock < run.pleasedUntil ? 1 : 0;
  for (const [y, x, w, c] of catFrames()[run.pose][pleased][inhale]) px(x, y, w, 1, /** @type {Record<string, string>} */ (CAT)[c]);
  if (debug.spots) {
    for (const s of POSES[run.pose].spots) {
      if (s.kind === 'scritch') {
        const [cx, cy, rx, ry] = s.e;
        for (let a = 0; a < 64; a++) px(Math.round(cx + rx * Math.cos(a / 10.2)), Math.round(cy + ry * Math.sin(a / 10.2)), 1, 1, CAT.spotScritch);
      } else {
        for (let i = 0; i + 1 < s.path.length; i++) {
          const [ax, ay] = s.path[i];
          const [bx, by] = s.path[i + 1];
          const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
          for (let k = 0; k <= n; k++) px(Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n), 1, 1, CAT.spotStroke);
          px(bx - 1, by - 1, 3, 3, CAT.spotStroke);
        }
      }
    }
  }
  for (const e of run.fx) {
    const age = run.clock - e.at;
    if (e.kind !== 'sparkle' || age >= CAT_PETTING.sparkleLife) continue;
    const a = 1 - age / CAT_PETTING.sparkleLife;
    const x = Math.round(e.x + (scenery() - 0.5) * 6);
    const y = Math.round(e.y - age * 10 + (scenery() - 0.5) * 6);
    px(x, y, 1, 1, CAT.sparkle, a);
    if (age < CAT_PETTING.sparkleLife / 2) {
      px(x - 1, y, 1, 1, CAT.sparkle, a * 0.5);
      px(x + 1, y, 1, 1, CAT.sparkle, a * 0.5);
      px(x, y - 1, 1, 1, CAT.sparkle, a * 0.5);
      px(x, y + 1, 1, 1, CAT.sparkle, a * 0.5);
    }
  }
  if (run.hand.seen && !run.over) {
    const hx = Math.round(run.hand.x) - 5;
    const hy = Math.round(run.hand.y) - (run.hand.down ? 1 : 3);
    HAND.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === 'o') px(hx + i, hy + j, 1, 1, CAT.handEdge);
        else if (c === 'h') px(hx + i, hy + j, 1, 1, CAT.hand);
      }),
    );
  }
}

/** Where the fire burns and the pot hangs, per lighting, in the picture (the prototype's). */
const HEARTH = {
  day: { fire: [160, 58], flames: [[112, 9], [120, 13], [128, 16], [192, 16], [200, 13], [208, 10], [216, 7], [140, 8], [180, 8]], pot: [160, 4], steam: 8, glow: 0 },
  night: { fire: [160, 61], flames: [[134, 3], [146, 5], [158, 4], [171, 6], [184, 3], [197, 4], [210, 2]], pot: [244, 4], steam: 3, glow: 0.06 },
};
/** The fire's colours (CR-21). */
const FIRE = { tip: '#e8f0ff', hot: '#ffd27a', mid: '#ff8a2a', low: '#c4401a', steam: '#d8d2c8', glow: '#ff6a2a' };

/** The hearth's pictures, loaded once, the first time they are drawn. @type {Record<string, { back: HTMLImageElement, front: HTMLImageElement }> | null} */
let pictures = null;
function hearthPictures() {
  if (!pictures) {
    pictures = {};
    for (const [k, v] of Object.entries(HEARTH_PICTURES)) {
      pictures[k] = { back: new Image(), front: new Image() };
      pictures[k].back.src = v.back;
      pictures[k].front.src = v.front;
    }
  }
  return pictures;
}

/** @param {Px} px @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {string} colour @param {number} alpha */
function glowEllipse(px, cx, cy, rx, ry, colour, alpha) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    px(cx - half, cy + y, half * 2, 1, colour, alpha);
  }
}

/**
 * The hearth behind the cat (the prototype's `drawBackdrop`): its picture, flames flickering by the clock, the
 * front layer over them, steam from the pot, and at night the fire's light breathing on the room.
 * @param {CanvasRenderingContext2D} ctx @param {Px} px @param {'day' | 'night'} lighting
 * @param {number} time  Seconds on the page's clock, for the flicker only.
 */
export function drawHearth(ctx, px, lighting, time) {
  const pic = hearthPictures()[lighting];
  const h = HEARTH[lighting];
  if (!pic.back.complete || !pic.back.naturalWidth) {
    px(0, 0, 256, 256, CAT.dark);
    return;
  }
  ctx.drawImage(pic.back, 0, 0, 256, 256);
  // Flames: a tongue per column, tapering from a wide base, swaying, its height flickering by the column and tick.
  const tick = Math.floor(time * 8);
  const [, base] = h.fire;
  h.flames.forEach(([x, tall], i) => {
    const f = tall + (lighting === 'night' ? ((tick * 7 + i * 13) % 3) - 1 : ((tick * 7 + i * 13) % 5) - 2);
    if (f <= 0) return;
    for (let r = 0; r < f; r++) {
      const up = r / f;
      const w = Math.max(1, Math.round((lighting === 'night' ? 3 : 6) * (1 - up)));
      const sway = Math.round(Math.sin(time * 5 + i * 1.7 + r * 0.45) * up * 2);
      const colour = lighting === 'night' ? (up < 0.4 ? FIRE.mid : up < 0.7 ? FIRE.hot : FIRE.tip) : up < 0.35 ? FIRE.low : up < 0.7 ? FIRE.mid : FIRE.hot;
      px(x + sway - Math.floor(w / 2), base - r, w, 1, colour);
      if (up < 0.6 && w > 2) px(x + sway - Math.floor(w / 2) + 1, base - r, w - 2, 1, FIRE.hot);
    }
  });
  if (pic.front.complete && pic.front.naturalWidth) ctx.drawImage(pic.front, 0, 0, 256, 256);
  // Steam from the pot, rising and drifting, thinning as it goes.
  const [sx, sy] = h.pot;
  for (let k = 0; k < h.steam; k++) {
    const t = (time * 0.35 + k / h.steam) % 1;
    const y = Math.round(sy - t * 34);
    const x = Math.round(sx - 10 + ((k * 23) % 20) + Math.sin(t * 6 + k) * 3);
    px(x, y, 2, 1, FIRE.steam, 0.35 * (1 - t));
    px(x + 1, y - 1, 1, 1, FIRE.steam, 0.25 * (1 - t));
  }
  // The fire's light breathing on the room at night.
  if (h.glow) {
    const a = h.glow * (0.8 + 0.2 * ((tick % 3) / 2));
    for (let r = 1; r <= 4; r++) glowEllipse(px, h.fire[0], h.fire[1] + 20, 30 + r * 26, 8 + r * 10, FIRE.glow, a / r);
  }
}

/**
 * A canvas's `px`: a whole-pixel rect.
 * @param {CanvasRenderingContext2D} ctx
 * @returns {Px}
 */
export function canvasPx(ctx) {
  return (x, y, w, h, colour, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
    ctx.globalAlpha = 1;
  };
}

/** @type {import('./minigames.js').MinigameDrawing} */
export const catPettingDrawing = {
  // The strips either side dark, and a canvas over the play area that the hearth and the cat are painted on each frame.
  create({ back, play, width, rand }) {
    const dark = new Graphics().rect(0, 0, width, 256).fill(CAT.dark);
    back.addChild(dark);
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.imageSmoothingEnabled = false;
    const px = canvasPx(ctx);
    const texture = Texture.from(canvas);
    const sprite = new Sprite(texture);
    play.addChild(sprite);
    return {
      /** @param {CatRun} run @param {number} now */
      draw(run, now) {
        ctx.clearRect(0, 0, 256, 256);
        drawHearth(ctx, px, run.lighting ?? 'night', now / 1000);
        drawCatRun(px, rand, run);
        texture.source.update();
      },
      destroy() {
        dark.destroy();
        sprite.destroy();
        texture.destroy(true);
      },
    };
  },
  /**
   * A purr, a "meh", the Z z z, the buff and its line, as floating words in chatter's style (the prototype's
   * `speak`). Only looks: the run has decided all of it.
   * @param {import('../engine/cat-petting.js').CatFx} e
   */
  say(e) {
    const W = 'minigame.cat-petting.';
    const at = { x: e.x, y: e.y };
    if (e.kind === 'purr') return [{ at, text: t(`${W}purr-${(e.line ?? 0) + 1}`), tone: 'chatter' }];
    if (e.kind === 'meh') return [{ at, text: t(`${W}meh-${(e.line ?? 0) + 1}`), tone: 'chatter' }];
    if (e.kind === 'line') return [{ at, text: t(`${W}buffLine`), tone: 'chatter' }];
    if (e.kind === 'buff') return [{ at, text: t(`${W}buff`), tone: 'crit' }];
    if (e.kind === 'zzz') return [{ at, text: t(`${W}zzz`), tone: 'chatter' }];
    return [];
  },
  /** For tools/verify.mjs: the pose, and whether the meter has filled. */
  report: (run) => ({ catPose: POSES[run.pose].id, catBuffed: String(Boolean(run.buffed)) }),
};
