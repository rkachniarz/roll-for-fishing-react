// @ts-check
// fish-bombs' drawing (14.3, D209): the water devil on the spot's water, his fish in five sizes, the
// hearts, the rings and the bangs, all placeholders drawn in code (CR-21): the devil a blue square with
// horns, a fish a dark blob with a sparking fuse (a red one with its counter on it), a heart a 7×6 pixel
// heart. Each size is a drawing of its own, never a scaled one (R7.3). Drawn over the spot's painting:
// no water of its own. The rules are src/engine/fish-bombs.js's; this draws a run and says its moments,
// in the shape every minigame's drawing has (D235, src/scene/minigames.js). The art sheet's testbed (the
// water devil) draws with `drawBombRun` too.
//
// Trap: Positions are rounded every frame (R7.3, D10); the shake is whole pixels.

import { Graphics } from 'pixi.js';
import { FISH_BOMBS, bombRadius } from '../engine/fish-bombs.js';
import { RADIUS as DIE_RADIUS } from './dice.js';
import { t } from '../strings.js';

/** fish-bombs' placeholder colours (CR-21): the devil, his fish, the hearts, the rings and the bangs. */
const BOMB = {
  devil: '#2f6fd8',
  devilDark: '#1d4590',
  horn: '#e8e0c8',
  eye: '#ffd36b',
  mouth: '#10204a',
  foam: '#dfeef2',
  fish: '#2b2a30',
  fishEdge: '#121216',
  red: '#b8322a',
  digit: '#fff4d6',
  fuse: '#8a6a40',
  spark: ['#ffd36b', '#ff8a2a'],
  heart: '#d8323c',
  heartEmpty: '#3a1a1e',
  gold: '#ffd36b',
  faint: '#eef7f4',
  boom: ['#fff1a8', '#ffb43a', '#e2542a', '#5a4a44'],
};
/** A heart, 7×6 pixels (a placeholder, CR-21). */
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
/** A red fish's counter, 3×5 pixels. */
const DIGITS = /** @type {Record<number, string[]>} */ ({
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'],
});


/** @type {import('./minigames.js').MinigameDrawing} */
export const fishBombsDrawing = {
  create({ play, width, offset }) {
    // Everything in one drawing, made again each frame.
    const g = new Graphics();
    play.addChild(g);
    return {
      /** @param {import('../engine/fish-bombs.js').BombRun} run */
      draw: (run) => drawBombRun(g, run, -offset, width - offset),
      destroy: () => g.destroy(),
    };
  },
  /**
   * A toss-back roll, a red fish armed, a bang: the d20 needed floats up, then the die (with the show dice
   * setting, D99) and the number with Hit! or Missed. Only looks: the run has decided all of it (D4).
   * @param {import('../engine/fish-bombs.js').BombFx} e
   */
  say(e) {
    const at = { x: e.x, y: e.y };
    if (e.kind === 'armed') return [{ at, text: t('minigame.fish-bombs.armed'), tone: 'wild' }];
    if (e.kind === 'boom' || e.kind === 'splash') return [{ at, sound: 'splash' }];
    if (e.kind !== 'toss') return [];
    // A small d20 over the scene, coming to rest on the roll beside where the fish was.
    const inside = (/** @type {number} */ v) => Math.round(Math.min(256 - DIE_RADIUS - 2, Math.max(DIE_RADIUS + 2, v)));
    return [
      {
        at,
        tally: 'bombTosses',
        text: t('minigame.fish-bombs.need', { need: e.need ?? 20 }),
        tone: 'roll',
        sound: 'dice',
        die: { value: e.value ?? 1, kept: Boolean(e.hit), crit: e.value === 20, at: { x: inside(e.x), y: inside(e.y - DIE_RADIUS - 6) } },
        then: { text: t(e.hit ? 'minigame.fish-bombs.hit' : 'minigame.fish-bombs.missed', { value: e.value ?? 0 }), tone: e.hit ? 'ok' : 'bad' },
      },
    ];
  },
  /** For tools/verify.mjs: the hearts, and where the fish coming in are on the page. */
  report: (run, toClient) => ({
    hearts: `${run.hearts.devil}-${run.hearts.player}`,
    bombFish: JSON.stringify(run.fish.filter((/** @type {any} */ f) => !f.back).map((/** @type {any} */ f) => ({ ...toClient(f), red: f.red, y0: f.y }))),
  }),
};

/**
 * Pixels from a pattern of `#`s.
 * @param {Graphics} g @param {string[]} rows @param {number} x @param {number} y @param {string} colour
 */
function pattern(g, rows, x, y, colour) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') g.rect(x + i, y + j, 1, 1).fill(colour);
  });
}

/**
 * A ring of pixels, `r` out from its middle.
 * @param {Graphics} g @param {number} x @param {number} y @param {number} r @param {string} colour @param {number} alpha
 */
function ring(g, x, y, r, colour, alpha) {
  const n = Math.max(8, Math.round(r * 5));
  for (let a = 0; a < n; a++) {
    const t = (a / n) * Math.PI * 2;
    g.rect(Math.round(x + Math.cos(t) * r), Math.round(y + Math.sin(t) * r), 1, 1).fill({ color: colour, alpha });
  }
}

/**
 * One of a fish's five sizes, drawn whole at its radius (never scaled): a
 * round body, a tail, a fuse on top with a spark that flickers.
 * @param {Graphics} g @param {number} x @param {number} y @param {number} r @param {string} body @param {number} clock
 */
function bombAt(g, x, y, r, body, clock) {
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j + r * 0.6));
    g.rect(x - w, y + j, w * 2 + 1, 1).fill(body);
  }
  // A tail to the right, a pixel of edge under the belly.
  g.rect(x + r + 1, y - Math.max(1, r >> 1), 1, Math.max(2, r)).fill(BOMB.fishEdge);
  g.rect(x - r + 1, y + r, Math.max(1, r * 2 - 1), 1).fill(BOMB.fishEdge);
  // The fuse and its spark.
  const fuse = Math.max(1, r >> 1);
  g.rect(x - 1, y - r - fuse, 1, fuse).fill(BOMB.fuse);
  g.rect(x - 1 + (Math.floor(clock * 12) % 2), y - r - fuse - 1, 1, 1).fill(BOMB.spark[Math.floor(clock * 20) % 2]);
}

/**
 * The devil (a placeholder, CR-21): a blue square with horns, yellow eyes and
 * a grin, standing on the water, his feet on row `y`.
 * @param {Graphics} g @param {number} x @param {number} y @param {number} alpha @param {boolean} white
 */
function devilAt(g, x, y, alpha, white) {
  const body = white ? '#ffffff' : BOMB.devil;
  const dark = white ? '#ffffff' : BOMB.devilDark;
  g.rect(x - 9, y, 18, 1).fill({ color: BOMB.foam, alpha: 0.55 * alpha });
  g.rect(x - 4, y - 4, 3, 4).fill({ color: dark, alpha });
  g.rect(x + 1, y - 4, 3, 4).fill({ color: dark, alpha });
  g.rect(x - 6, y - 16, 12, 12).fill({ color: dark, alpha });
  g.rect(x - 5, y - 15, 10, 10).fill({ color: body, alpha });
  g.rect(x - 6, y - 19, 2, 3).fill({ color: BOMB.horn, alpha });
  g.rect(x + 4, y - 19, 2, 3).fill({ color: BOMB.horn, alpha });
  g.rect(x - 7, y - 20, 1, 2).fill({ color: BOMB.horn, alpha });
  g.rect(x + 6, y - 20, 1, 2).fill({ color: BOMB.horn, alpha });
  if (white) return;
  g.rect(x - 3, y - 13, 2, 2).fill({ color: BOMB.eye, alpha });
  g.rect(x + 1, y - 13, 2, 2).fill({ color: BOMB.eye, alpha });
  g.rect(x - 3, y - 9, 6, 1).fill({ color: BOMB.mouth, alpha });
  g.rect(x - 3, y - 10, 1, 1).fill({ color: BOMB.mouth, alpha });
  g.rect(x + 2, y - 10, 1, 1).fill({ color: BOMB.mouth, alpha });
}

/**
 * A run of fish-bombs, all of it, made again in `g`.
 * @param {Graphics} g
 * @param {import('../engine/fish-bombs.js').BombRun} run
 * @param {number} left  The visible scene's edges, in the play area's pixels.
 * @param {number} right
 * @returns {{ x: number, y: number }}  The shake.
 */
export function drawBombRun(g, run, left, right) {
  g.clear();
  const s = FISH_BOMBS;
  const c = run.clock;
  // The devil: through a pause he fades out where he was and in where he's gone.
  let alpha = 1;
  let x = run.devil.x;
  if (run.pause) {
    const share = (run.pause - c) / s.pause;
    alpha = Math.abs(share * 2 - 1);
    if (share > 0.5) x = run.devil.from;
  }
  // Beaten, he's gone once his flash is over.
  if (!(run.over === 'won' && c > run.devil.flash)) devilAt(g, Math.round(x), run.devil.y, alpha, c < run.devil.flash);
  // The fish, each at its size where it is.
  for (const f of run.fish) {
    const r = bombRadius(run, f);
    const fx = Math.round(f.x);
    const fy = Math.round(f.y);
    const fizzing = f.landed !== null && Math.floor(c * 30) % 2 === 0;
    bombAt(g, fx, fy, r, fizzing ? BOMB.faint : f.red ? BOMB.red : BOMB.fish, c);
    const digit = DIGITS[f.red];
    // On it when it's big enough, else just over it.
    if (digit) pattern(g, digit, fx - 1, r >= 4 ? fy - 2 : fy - r - 8, BOMB.digit);
  }
  // What happened a moment ago.
  let shake = { x: 0, y: 0 };
  for (const e of run.fx) {
    const age = c - e.at;
    const ex = Math.round(e.x);
    const ey = Math.round(e.y);
    if (e.kind === 'ring' && age < 0.35) ring(g, ex, ey, 3 + age * 20, e.gold ? BOMB.gold : BOMB.faint, e.gold ? 1 : 0.5);
    else if (e.kind === 'splash' && age < 0.3) {
      for (let i = 0; i < 5; i++) g.rect(ex + Math.round(Math.cos(i * 1.3) * age * 30), ey - Math.round(age * 24 * (1 + (i % 3))), 1, 1).fill(BOMB.foam);
    } else if (e.kind === 'burst' && age < 0.45) {
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2 + e.id;
        const d = 2 + age * 26;
        g.rect(Math.round(ex + Math.cos(t) * d), Math.round(ey + Math.sin(t) * d), 1, 1).fill(BOMB.boom[Math.min(3, Math.floor(age * 8))]);
      }
    } else if (e.kind === 'boom' && age < 0.6) {
      const r = Math.round(4 + age * 18);
      const colour = BOMB.boom[Math.min(3, Math.floor(age * 7))];
      for (let j = -r; j <= r; j++) {
        // Rows left out as it goes, a dither, so it thins rather than fades.
        if (age > 0.3 && j & 1) continue;
        const w = Math.round(Math.sqrt(r * r - j * j));
        g.rect(ex - w, ey + j, w * 2 + 1, 1).fill(colour);
      }
      // On the ground, the scene shakes, by whole pixels.
      if (e.ground && age < 0.35) {
        const step = Math.floor(age * 40) % 2 ? 1 : -1;
        shake = { x: step * (age < 0.18 ? 2 : 1), y: age < 0.18 ? -step : 0 };
      }
    }
  }
  // The hearts: the devil's along the top, the player's along the bottom, in the middle of what shows.
  const middle = Math.round((left + right) / 2);
  const first = middle - Math.round((s.hearts * 9 - 2) / 2);
  for (const [side, y] of /** @type {const} */ ([['devil', 3], ['player', 247]])) {
    for (let i = 0; i < s.hearts; i++) pattern(g, HEART, first + i * 9, y, i < run.hearts[side] ? BOMB.heart : BOMB.heartEmpty);
  }
  return shake;
}
