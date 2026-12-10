// @ts-check
// Minigames on the scene (14.1, D206, D209): each is drawn over the water and any view
// while an event's `play:` is under way, taking the whole scene (fish-swim) or
// drawn over the spot's painting (fish-bombs). The game's rules and its
// physics are src/engine/minigames.js's; this only draws a run.
//
// fish-swim: under the water side on, as the dive (D128), the fish drawn with
// its swimming art (src/scene/swim.js), the obstacles coming from the right.
// The obstacles are placeholders (D105, CR-21): plain bars, reeds from the
// bottom and a root from the top, with the gap between them.
//
// fish-bombs (14.3): the water devil on the spot's water, his fish in five
// sizes, the hearts, the rings and the bangs, all placeholders drawn in code
// (CR-21): the devil a blue square with horns, a fish a dark blob with a
// sparking fuse (a red one with its counter on it), a heart a 7×6 pixel heart.
// Each size is a drawing of its own, never a scaled one (R7.3).
//
// fish-race (14.4, D234): a view of its own, top down, following the player's fish along a course
// bigger than the play area. src/scene/fish-race.js draws each frame into a canvas the size of the
// visible scene, shown here as one sprite, its texture made again when the scene's width changes.
//
// Trap: Positions are rounded every frame and sprites never scaled (R7.3, D10); the fish turns to
//   face right by mirroring, as the shoal's fish do, which is not a scaling.

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { paintWater } from './deep.js';
import { swimSprite } from './swim.js';
import { FISH_BOMBS, FISH_SWIM, bombRadius, obstacleX } from '../engine/minigames.js';
import { drawRaceFrame } from './fish-race.js';

/** The scene's height and the play area's width (scene.js). */
const SIZE = 256;
/** How many frames a second the fish's tail beats while it kicks, and while it sinks. */
const BEAT_KICK = 16;
const BEAT_SINK = 5;
/** The placeholder colours (CR-21): reeds from the bottom, a root from the top, and their dark edges. */
const REED = '#4f7a3a';
const REED_EDGE = '#2f4d22';
const ROOT = '#5a4230';
const ROOT_EDGE = '#3a2a1e';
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

/**
 * @param {Container} parent
 * @param {() => number} rand  Cosmetic only (D4).
 */
export function createMinigames(parent, rand) {
  const root = new Container();
  root.visible = false;
  parent.addChild(root);
  const back = new Container();
  root.addChild(back);
  const play = new Container();
  root.addChild(play);
  const bars = new Graphics();
  play.addChild(bars);
  // fish-bombs: everything in one drawing, made again each frame.
  const bombs = new Graphics();
  play.addChild(bombs);
  /** @type {Sprite | null} */
  let fish = null;
  /** @type {Texture[]} */
  let frames = [];
  /** @type {{ game: string, species: string | null } | null} */
  let shown = null;
  let width = SIZE;
  let offset = 0;
  /** @type {Texture | null} */
  let water = null;
  // fish-race: its canvas, and the sprite showing it, made when the race shows.
  /** @type {HTMLCanvasElement | null} */
  let raceCanvas = null;
  /** @type {Sprite | null} */
  let race = null;

  function paint() {
    for (const child of back.removeChildren()) child.destroy();
    water?.destroy(true);
    water = null;
    play.x = offset;
    race = null;
    raceCanvas = null;
    // fish-bombs is drawn over the spot's painting: no water of its own.
    if (!shown || shown.game === 'fish-bombs') return;
    // fish-race paints its own lakebed each frame (drawRace): a canvas as wide as the scene, behind the play area.
    if (shown.game === 'fish-race') {
      raceCanvas = Object.assign(document.createElement('canvas'), { width, height: SIZE });
      water = Texture.from(raceCanvas);
      race = new Sprite(water);
      back.addChild(race);
      return;
    }
    // The sand where the fish loses: the run's bottom.
    water = Texture.from(paintWater(width, SIZE, SIZE - FISH_SWIM.bottom, rand));
    back.addChild(new Sprite(water));
  }

  return {
    /**
     * Which game shows, or none.
     * @param {{ game: string, species: string | null } | null} next
     */
    set(next) {
      const same = JSON.stringify(next) === JSON.stringify(shown);
      shown = next;
      root.visible = Boolean(next);
      if (same) return;
      paint();
      fish?.destroy();
      fish = null;
      bars.clear();
      bombs.clear();
      if (next?.species && next.game === 'fish-swim') {
        frames = swimSprite(next.species).frames;
        fish = new Sprite(frames[0]);
        fish.anchor.set(0.5);
        // Head on the left in the art: mirrored, it swims right, into what comes.
        fish.scale.x = -1;
        play.addChild(fish);
      }
    },
    /** @param {number} w @param {number} o */
    setSize(w, o) {
      width = w;
      offset = o;
      paint();
    },
    /**
     * Draws a run of fish-swim where it is now.
     * @param {import('../engine/minigames.js').SwimRun} run
     * @param {number[]} gaps
     * @param {number} now  For the tail's beat only.
     */
    drawSwim(run, gaps, now) {
      if (!shown) return;
      const s = FISH_SWIM;
      bars.clear();
      for (let i = 0; i < gaps.length; i++) {
        const x = Math.round(obstacleX(i, run.t));
        if (x > width - offset || x + s.width < -offset) continue;
        const top = Math.round(gaps[i] - s.gap / 2);
        const low = Math.round(gaps[i] + s.gap / 2);
        bars.rect(x, 0, s.width, top).fill(ROOT).rect(x, top - 2, s.width, 2).fill(ROOT_EDGE);
        bars.rect(x, low, s.width, SIZE - low).fill(REED).rect(x, low, s.width, 2).fill(REED_EDGE);
      }
      if (fish) {
        const rate = run.vy < 0 ? BEAT_KICK : BEAT_SINK;
        fish.texture = frames[Math.floor((now / 1000) * rate) % frames.length];
        // The middle is the anchor, but the corner must sit on a whole pixel (R7.3), as in swim.js.
        const tex = fish.texture;
        fish.position.set(Math.round(s.x - tex.width / 2) + tex.width / 2, Math.round(run.y - tex.height / 2) + tex.height / 2);
        // Lost: belly up.
        fish.scale.y = run.over === 'lost' ? -1 : 1;
      }
    },
    /**
     * Draws a run of fish-bombs where it is now (14.3).
     * @param {import('../engine/minigames.js').BombRun} run
     * @returns {{ x: number, y: number }}  How far the scene is shaken this frame, whole pixels.
     */
    drawBombs(run) {
      if (!shown) return { x: 0, y: 0 };
      return drawBombRun(bombs, run, -offset, width - offset);
    },
    /**
     * Draws a run of the fish race where it is now (14.4): the whole view, made again.
     * @param {import('../engine/fish-race.js').RaceRun} run
     */
    drawRace(run) {
      if (!shown || !raceCanvas || !water) return;
      drawRaceFrame(raceCanvas, run, { left: -offset, right: width - offset });
      water.source.update();
    },
    active: () => Boolean(shown),
  };
}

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
 * @param {import('../engine/minigames.js').BombRun} run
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
