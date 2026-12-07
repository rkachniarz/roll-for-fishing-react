// @ts-check
// Fish that swim (R20.1, D129): side-view sprites made from the fish icons,
// and a swimming motion like a fish's: cruising towards somewhere, turning in
// a curve, now and then a burst and a glide, the tail beating faster the
// faster it goes.
//
// The icons lie tilted (D98), head up and to the left. A side view is made
// once per species: the icon's body axis is measured from its pixels, and the
// grid turned level by sampling each new pixel at sixteen points and keeping
// the colour most of them land on, so the outline stays clean. It's a new
// sprite, made once, not one scaled at runtime (R7.3). The tail's beat is a
// few frames in which the columns towards the tail shift up or down a pixel.
//
// Trap: Shoaling, swim styles and hiding (D147, D151, D152) are looks only, on scenery randomness:
// the dive's scatter changes what a tap hits, never the rolls.

import { Container, Sprite, Texture } from 'pixi.js';
import { iconName, paintIcon } from './icons.js';
import { bodyAngle, fishFrames, paint, turnGrid } from './fish-art.js';
import { content } from '../generated/content.js';

/** Which quarter of the water, top to bottom, a fish keeps to (a fish's `swims`, D136). */
const QUARTER = { surface: 0, upper: 1, lower: 2, bottom: 3 };
/** How often a fish heads somewhere outside its quarter, so the water doesn't look ruled into bands. @knob */
const WANDER = 0.15;

/**
 * A species' middle length in cm, for a swimmer with no actual fish behind it (the title screen's).
 * @param {string} species
 */
function sizeOf(species) {
  const size = content.fish[species]?.size;
  return size ? (size.min + size.max) / 2 : 0;
}

/** Frames of the tail's beat. */
const FRAMES = 6;

/** @type {Map<string, { frames: Texture[], shadows: Texture[], small: Texture[], w: number, h: number, drawn: boolean }>} */
const cache = new Map();

/**
 * The icon's pixels as colours ('' for none).
 * @param {HTMLCanvasElement} canvas
 */
function pixelsOf(canvas) {
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  /** @type {string[][]} */
  const grid = [];
  for (let y = 0; y < height; y++) {
    grid.push([]);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      grid[y].push(data[i + 3] > 127 ? `${data[i]},${data[i + 1]},${data[i + 2]}` : '');
    }
  }
  return grid;
}

/**
 * Half the size, for the small shadows under the surface: each new pixel is
 * there if any of its four is.
 * @param {string[][]} grid
 */
function halve(grid) {
  /** @type {string[][]} */
  const out = [];
  for (let y = 0; y < grid.length; y += 2) {
    out.push([]);
    for (let x = 0; x < grid[0].length; x += 2) {
      const c = grid[y][x] || grid[y][x + 1] || grid[y + 1]?.[x] || grid[y + 1]?.[x + 1] || '';
      out[out.length - 1].push(c);
    }
  }
  return out;
}

/**
 * The tail's beat: frame `k`'s columns towards the tail shifted up or down,
 * more the nearer the tail. Head on the left.
 * @param {string[][]} grid
 * @param {number} k
 * @param {string | null} fill  One colour for all of it (a shadow), or null for its own.
 */
function beatFrame(grid, k, fill) {
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h + 4;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const phase = (2 * Math.PI * k) / FRAMES;
  for (let x = 0; x < w; x++) {
    const along = x / Math.max(1, w - 1);
    // Only the back half moves, the tail most.
    const bend = along < 0.45 ? 0 : ((along - 0.45) / 0.55) ** 1.5;
    const dy = Math.round(1.6 * bend * Math.sin(phase - along * Math.PI));
    for (let y = 0; y < h; y++) {
      const c = grid[y][x];
      if (!c) continue;
      ctx.fillStyle = fill ?? `rgb(${c})`;
      ctx.fillRect(x, y + 2 + dy, 1, 1);
    }
  }
  return Texture.from(canvas);
}

/**
 * A species' side view, turned level from its icon, head on the left: its
 * pixels as 'r,g,b' ('' for none).
 * @param {string} species
 */
export function sideView(species) {
  const grid = pixelsOf(paintIcon(iconName({ kind: 'fish', id: species })));
  const level = turnGrid(grid, -bodyAngle(grid));
  // The icons' heads are up and left, so after turning the head is the left
  // end; if the shape came out taller than it is long, it's a fish drawn
  // upright, kept as it was.
  return level.length > level[0].length ? grid : level;
}

/**
 * A species' swimming sprite: its frames, the same as shadows, and small
 * shadows; made once and kept.
 * @param {string} species
 */
export function swimSprite(species) {
  const known = cache.get(species);
  if (known) return known;
  // Drawn to swim (D131): its own frames side on, and under the surface its
  // view from the bank, near for a big fish and far for a school's.
  const drawn = fishFrames(species);
  if (drawn) {
    const tex = (/** @type {string[][]} */ g) => Texture.from(paint(g));
    const sprite = {
      frames: drawn.side.map(tex),
      shadows: drawn.near.map(tex),
      small: drawn.far.map(tex),
      w: drawn.side[0][0].length,
      h: drawn.side[0].length,
      drawn: true,
    };
    cache.set(species, sprite);
    return sprite;
  }
  const level = sideView(species);
  const small = halve(level);
  const sprite = {
    frames: Array.from({ length: FRAMES }, (_, k) => beatFrame(level, k, null)),
    shadows: Array.from({ length: FRAMES }, (_, k) => beatFrame(level, k, '#0b2a33')),
    small: Array.from({ length: FRAMES }, (_, k) => beatFrame(small, k, '#0b2a33')),
    w: level[0].length,
    h: level.length + 4,
    drawn: false,
  };
  cache.set(species, sprite);
  return sprite;
}

/**
 * How see-through a look is: a drawn fish's view from the bank is already
 * darkened; a turned icon's is a shadow.
 * @param {{ drawn: boolean }} art @param {'own' | 'shadow' | 'small'} look
 */
function alphaOf(art, look) {
  if (look === 'own') return 1;
  return art.drawn ? (look === 'small' ? 0.75 : 0.9) : look === 'small' ? 0.3 : 0.45;
}

/**
 * @typedef {Object} Swimmer
 * @property {string} key  Who it is, so a fish keeps swimming when the list is set again.
 * @property {string} species
 * @property {Sprite} sprite
 * @property {number} x @property {number} y @property {number} vx @property {number} vy
 * @property {{ x: number, y: number }} goal
 * @property {number} cruise  Its own easy speed, pixels a second: its species', give or take a little (D147).
 * @property {{ rest: number, burst: number, lunge: number, wind: number }} way  How its species moves (D147).
 * @property {number} restUntil  Holding still until then.
 * @property {Swimmer | null} leader  The fish of its shoal it follows (D151), or none: it leads, or swims alone.
 * @property {{ x: number, y: number }} place  Where it keeps in its shoal, from the leader.
 * @property {number} scatterUntil  Bolting from a strike at its shoal until then (D151).
 * @property {number} fleeUntil  Keeping away from a passing predator until then (D152).
 * @property {number} size  Its length in cm: the fish's own, or its species' middle length (D203).
 * @property {number} burstUntil
 * @property {number} nextGoal
 * @property {number} beat  Where the tail is in its beat, in frames.
 * @property {boolean} right  Facing right.
 * @property {'own' | 'shadow' | 'small'} look
 * @property {{ x0: number, y0: number, x1: number, y1: number } | null} box  Its own box, if not the shoal's.
 * @property {number | null} quarter  The quarter of the water it keeps to (D136), or anywhere.
 */

/**
 * A shoal: fish swimming in a box.
 * @param {Container} parent
 * @param {() => number} rand  Cosmetic only (D4).
 */
/** How long a shoal bolts after a strike at one of it (D151). @knob */
const SCATTER_MS = 1500;

export function createShoal(parent, rand) {
  const layer = new Container();
  parent.addChild(layer);
  /** @type {Swimmer[]} */
  let swimmers = [];
  let box = { x0: 0, y0: 0, x1: 256, y1: 256 };
  let last = 0;
  /** When the hiding was last checked (D152). */
  let lastHide = 0;

  /**
   * Where in the box a fish goes: anywhere, or mostly in its own quarter
   * (D136), a little over its edges, now and then anywhere at all.
   * @param {{ x0: number, y0: number, x1: number, y1: number }} b
   * @param {number | null} quarter
   */
  function depthIn(b, quarter) {
    const h = Math.max(1, b.y1 - b.y0);
    if (quarter === null || rand() < WANDER) return b.y0 + rand() * h;
    const from = Math.max(0, quarter / 4 - 0.05);
    const to = Math.min(1, (quarter + 1) / 4 + 0.05);
    return b.y0 + (from + rand() * (to - from)) * h;
  }

  /**
   * A goal the fish can get to: its middle stays half its own size from the
   * edges (update keeps it there), so a goal nearer the glass would never be
   * reached and the fish would press on it, tail beating. A shadow under the
   * surface only keeps its middle in its patch.
   * @param {Swimmer} s
   * @param {{ x: number, y: number }} goal
   */
  function reach(s, goal) {
    const b = s.box ?? box;
    const art = swimSprite(s.species);
    const halfW = s.box ? 0 : Math.min(art.w / 2, (b.x1 - b.x0) / 2);
    const halfH = s.box ? 0 : Math.min(art.h / 2, (b.y1 - b.y0) / 2);
    return { x: Math.min(b.x1 - halfW, Math.max(b.x0 + halfW, goal.x)), y: Math.min(b.y1 - halfH, Math.max(b.y0 + halfH, goal.y)) };
  }

  /**
   * How near its goal counts as there: 6 pixels, less in a small patch, where
   * every goal would be that near and a new one rolled every frame.
   * @param {Swimmer} s
   */
  function near(s) {
    const b = s.box ?? box;
    return Math.min(6, (b.x1 - b.x0) / 8, Math.max(1, (b.y1 - b.y0) / 2));
  }

  /** @param {Swimmer} s @param {number} now */
  function newGoal(s, now) {
    const b = s.box ?? box;
    const pad = Math.min(16, (b.x1 - b.x0) / 4);
    s.goal = reach(s, { x: b.x0 + pad + rand() * Math.max(1, b.x1 - b.x0 - 2 * pad), y: depthIn(b, s.quarter) });
    s.nextGoal = now + 2500 + rand() * 4000;
    // Its species' way (D147): a pike waits, then lunges; a trout holds its place; bleak dart.
    if (rand() < s.way.rest) {
      s.restUntil = now + 1500 + rand() * 2500;
      s.nextGoal = s.restUntil + 500;
    }
    if (rand() < s.way.burst) s.burstUntil = Math.max(now, s.restUntil) + 400 + rand() * 400;
  }

  return {
    layer,
    /**
     * Who swims, and where: fish already swimming keep going.
     * @param {{ key: string, species: string, size?: number, look?: 'own' | 'shadow' | 'small', x?: number, y?: number,
     *   box?: { x0: number, y0: number, x1: number, y1: number } }[]} list  `box`: where this one swims, if not the shoal's.
     *   `size`: the actual fish's length in cm, which hiding goes by (D203); left out, its species' middle length.
     * @param {{ x0: number, y0: number, x1: number, y1: number }} bounds
     */
    set(list, bounds) {
      box = bounds;
      const keep = new Map(swimmers.map((s) => [s.key, s]));
      const now = performance.now();
      swimmers = list.map((f) => {
        const old = keep.get(f.key);
        if (old) {
          keep.delete(f.key);
          old.box = f.box ?? null;
          // A fish that crossed into the far water (or back) changes its look: update sets the frames.
          const look = f.look ?? 'own';
          if (old.look !== look) {
            old.look = look;
            old.sprite.alpha = alphaOf(swimSprite(old.species), look);
          }
          return old;
        }
        const art = swimSprite(f.species);
        const look = f.look ?? 'own';
        /** How its species moves (D147). */
        const way = content.fish[f.species]?.swim ?? {};
        // Under the surface, in its patch, a fish goes anywhere; side on, it keeps to its quarter.
        const swims = /** @type {keyof typeof QUARTER | undefined} */ (content.fish[f.species]?.swims);
        const quarter = !f.box && swims ? QUARTER[swims] : null;
        const sprite = new Sprite((look === 'own' ? art.frames : look === 'shadow' ? art.shadows : art.small)[0]);
        sprite.anchor.set(0.5);
        sprite.alpha = alphaOf(art, look);
        layer.addChild(sprite);
        const s = {
          key: f.key,
          species: f.species,
          sprite,
          x: f.x ?? (f.box ?? box).x0 + rand() * ((f.box ?? box).x1 - (f.box ?? box).x0),
          y: f.y ?? depthIn(f.box ?? box, quarter),
          vx: (rand() - 0.5) * 10,
          vy: 0,
          goal: { x: 0, y: 0 },
          cruise: (way.cruise ?? 12) * (0.85 + rand() * 0.3),
          way: { rest: way.rest ?? 0.1, burst: way.burst ?? 0.2, lunge: way.lunge ?? 3.5, wind: way.wind ?? 0 },
          restUntil: 0,
          leader: null,
          place: { x: 0, y: 0 },
          scatterUntil: 0,
          fleeUntil: 0,
          size: f.size ?? sizeOf(f.species),
          burstUntil: 0,
          nextGoal: 0,
          beat: rand() * 6,
          right: rand() < 0.5,
          look,
          box: f.box ?? null,
          quarter,
        };
        newGoal(s, now);
        return /** @type {Swimmer} */ (s);
      });
      for (const gone of keep.values()) gone.sprite.destroy();
      // Shoals (D151): the first of a shoaling kind in a box leads, the rest keep their place behind it.
      /** @type {Map<string, Swimmer>} */
      const leaders = new Map();
      const was = new Map(swimmers.map((s) => [s, s.leader]));
      for (const s of swimmers) {
        s.leader = null;
        if (!content.fish[s.species]?.shoals) continue;
        const kind = `${s.species}|${s.box ? `${s.box.x0},${s.box.y0}` : ''}`;
        const lead = leaders.get(kind);
        if (!lead) {
          leaders.set(kind, s);
          continue;
        }
        // A fish already behind this leader keeps its place: set is called on every redraw.
        if (was.get(s) !== lead) s.place = { x: (rand() - 0.5) * 28, y: (rand() - 0.5) * 12 };
        s.leader = lead;
      }
    },
    /**
     * A strike at a fish (D151): the rest of its shoal bolt away from it,
     * fast and hard to tap, until they settle.
     * @param {number} i  The swimmer struck at.
     * @param {number} now
     */
    scatter(i, now) {
      const struck = swimmers[i];
      if (!struck || !content.fish[struck.species]?.shoals) return;
      for (const s of swimmers) {
        if (s === struck || s.species !== struck.species) continue;
        const dx = s.x - struck.x || rand() - 0.5;
        const dy = s.y - struck.y || rand() - 0.5;
        const d = Math.hypot(dx, dy) || 1;
        s.goal = reach(s, { x: s.x + (dx / d) * 70, y: s.y + (dy / d) * 30 });
        s.scatterUntil = now + SCATTER_MS;
        s.burstUntil = s.scatterUntil;
        s.restUntil = 0;
        s.nextGoal = s.scatterUntil;
      }
    },
    /** @param {number} now */
    update(now) {
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      // A fish keeps away from a predator swimming near that could eat it (D152, D203): the meal rule,
      // by the two fish's own lengths. Checked a few times a second.
      if (now - lastHide > 200) {
        lastHide = now;
        const prey = content.rules.tank?.preyRatio ?? 0.5;
        for (const s of swimmers) {
          if (now < s.fleeUntil) continue;
          for (const p of swimmers) {
            if (p === s || !content.fish[p.species]?.predator || (s.box ?? box) !== (p.box ?? box)) continue;
            if (!(s.size < p.size * prey)) continue;
            const dx = s.x - p.x;
            const dy = s.y - p.y;
            if (Math.abs(dx) > 40 || Math.abs(dy) > 18) continue;
            s.goal = reach(s, { x: s.x + Math.sign(dx || 1) * 60, y: s.y + Math.sign(dy || 1) * 20 });
            s.fleeUntil = now + 1200;
            s.burstUntil = now + 500;
            s.restUntil = 0;
            s.nextGoal = s.fleeUntil;
            break;
          }
        }
      }
      for (const s of swimmers) {
        const scattering = now < s.scatterUntil || now < s.fleeUntil;
        // A shoal-mate keeps its place behind its leader and does as it does: rests, bursts, turns (D151).
        if (s.leader && !scattering && s.leader.scatterUntil <= now) {
          s.goal = reach(s, { x: s.leader.x + (s.leader.right ? -1 : 1) * Math.abs(s.place.x) * 0.6 + s.place.x * 0.4, y: s.leader.y + s.place.y });
          s.restUntil = s.leader.restUntil;
          s.burstUntil = s.leader.burstUntil;
          s.nextGoal = now + 1000;
        } else if (now > s.nextGoal || (!scattering && now >= s.restUntil && Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < near(s))) newGoal(s, now);
        const bursting = (now < s.burstUntil && now >= s.restUntil) || now < s.scatterUntil;
        const resting = now < s.restUntil;
        // Under the surface, in a small patch, they mill about slowly. Resting, it hangs
        // in the water, a fin's worth of drift; bursting, its species' lunge (D147).
        const speed = (resting ? s.cruise * 0.08 : bursting ? s.cruise * s.way.lunge : s.cruise) * (s.box ? 0.35 : 1);
        const dx = s.goal.x - s.x;
        const dy = (s.goal.y - s.y) * 0.6; // fish swim mostly level
        const d = Math.hypot(dx, dy) || 1;
        // Turning in a curve: the velocity eases towards where it wants to go.
        const ease = Math.min(1, dt * (bursting ? 4 : 1.2));
        s.vx += ((dx / d) * speed - s.vx) * ease;
        s.vy += ((dy / d) * speed - s.vy) * ease;
        // Kept wholly inside the box: the glass of a tank, the dive's edges.
        // A shadow under the surface only keeps its middle in its patch.
        const b = s.box ?? box;
        const art0 = swimSprite(s.species);
        const halfW = s.box ? 0 : art0.w / 2;
        const halfH = s.box ? 0 : art0.h / 2;
        s.x = Math.min(b.x1 - halfW, Math.max(b.x0 + halfW, s.x + s.vx * dt));
        s.y = Math.min(b.y1 - halfH, Math.max(b.y0 + halfH, s.y + s.vy * dt));
        // The tail beats faster the faster it goes; slow, it glides.
        const v = Math.hypot(s.vx, s.vy);
        const art = swimSprite(s.species);
        s.beat = (s.beat + dt * (v < 4 ? 1.5 : 3 + v * 0.35)) % art.frames.length;
        if (s.vx > 3) s.right = true;
        else if (s.vx < -3) s.right = false;
        // Turning together: a shoal-mate near its leader faces as it does.
        // Only while it drifts: one swimming to its place faces the way it goes, never tail first.
        if (s.leader && Math.abs(s.vx) <= 3 && Math.hypot(s.leader.x - s.x, s.leader.y - s.y) < 30 && now >= s.scatterUntil && now >= s.fleeUntil) s.right = s.leader.right;
        const frames = s.look === 'own' ? art.frames : s.look === 'shadow' ? art.shadows : art.small;
        s.sprite.texture = frames[Math.floor(s.beat)];
        // The art faces left: facing right is a mirror, not a scaling (R7.3).
        s.sprite.scale.x = s.right ? -1 : 1;
        // Winding up and down as it goes, an eel's way (D147): drawn only, so it never leaves its box.
        const wind = s.way.wind && !resting ? Math.sin(now / 260 + s.beat) * s.way.wind * Math.min(1, v / 6) : 0;
        // The middle is the anchor, but it's the corner that must sit on a whole pixel (R7.3):
        // half an odd width or height is a half-pixel.
        const tex = s.sprite.texture;
        s.sprite.position.set(Math.round(s.x - tex.width / 2) + tex.width / 2, Math.round(s.y + wind - tex.height / 2) + tex.height / 2);
      }
    },
    /**
     * The swimmer at a point, if any: its place in the list.
     * @param {{ x: number, y: number }} p
     */
    hit(p) {
      const now = performance.now();
      for (let i = swimmers.length - 1; i >= 0; i--) {
        const s = swimmers[i];
        // A bolting fish is harder to tap: only its middle counts (D151).
        const shrink = now < s.scatterUntil ? 0.5 : 1;
        const w = (s.sprite.texture.width / 2) * shrink + 2;
        const h = (s.sprite.texture.height / 2) * shrink + 2;
        if (Math.abs(p.x - s.x) <= w && Math.abs(p.y - s.y) <= h) return i;
      }
      return -1;
    },
    /** @param {number} i */
    at(i) {
      const s = swimmers[i];
      return s ? { x: Math.round(s.x), y: Math.round(s.y), w: s.sprite.texture.width, h: s.sprite.texture.height } : null;
    },
    clear() {
      for (const s of swimmers) s.sprite.destroy();
      swimmers = [];
    },
  };
}
