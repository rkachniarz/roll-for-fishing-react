// @ts-check
// The art sheet (art.html, docs/art.md): every piece of the game's art on one
// page, for the owner and Claude to look at together. Trials first (options
// side by side), then the painted spots, then each sprite enlarged with its
// pixel grid, then the palettes. Nothing here is part of the game.
//
// Each section folds away, and builds what it shows only the first time it is
// opened, so the sheet doesn't load everything at once; the sections open
// last time open again (this browser only).
//
//   http://localhost:8001/art.html#seed=2   another layout of the scenery
//   http://localhost:8001/art.html#open=all every section open (the browser checks use this)
//
// The options go after a #, not a ?: the server sends art.html on to /art and
// drops a ? on the way, but the browser keeps the #. A ? still works on /art.

import { Graphics, Rectangle } from 'pixi.js';
import { SIZE, createScene } from './scene/scene.js';
import { POND, POND_SUMMER, POND_WINTER, createPondScene, paintPond, pondSeason } from './scene/pond.js';
import { REEDY, REEDY_AUTUMN, REEDY_SPRING, REEDY_WINTER, paintOpen, paintReedy, reedySeason } from './scene/reedy.js';
import { SKY_DAY, SKY_LAYER, SKY_LOW } from './scene/sky-layer.js';
import { MOON, facingOf } from './engine/sky.js';
import { windFrom, windKind } from './engine/wind.js';
import { TIME, clock } from './engine/time.js';
import { SWAMP, SWAMP_AUTUMN, SWAMP_H, SWAMP_SUMMER, SWAMP_W, SWAMP_WINTER, swampStill } from './scene/swamp-pixels.js';
import { paintSwamp } from './scene/swamp.js';
import { CLOUD_PATTERNS, FILM, rampColours, skySpec } from './scene/clouds.js';
import { SWAMP_UNDER, swampUnderStill } from './scene/swamp-under.js';
import { POND_UNDER, pondUnderStill } from './scene/pond-under.js';
import { REEDY_UNDER, reedyUnderStill } from './scene/reedy-under.js';
import { RIVER, RIVER_SEASONS, riverStill } from './scene/river-pixels.js';
import { RIVER_UNDER, riverUnderStill } from './scene/river-under.js';
import { BOBBER, BOBBER_DIPPED, BOBBER_FAR, PALETTE, SPLASH, WAVES, bobberKeys, paintGrid } from './scene/sprites.js';
import { ICONS, KEYS as ICON_KEYS, OWN_KEYS, paintIcon } from './scene/icons.js';
import { TRIALS } from './art-trials.js';
import { DIRECTIONS, SWIM_FRAMES, aboveFrames, aboveGrid, behindFrames, behindGrid, crop, fishFrames, paint, shapeOf } from './scene/fish-art.js';
import { content } from './generated/content.js';
import { t } from './strings.js';
import { createRng, deriveSeed, mulberry32 } from './rng.js';
import { createDice } from './scene/dice.js';
import { DEEP_BANDS, paintDeep } from './scene/deep.js';
import { faceColours, paintFace } from './scene/faces.js';
import { INN, INN_TABLE, drawBlockout } from './scene/blockout.js';
import { drawHotspots } from './scene/views.js';
import { hotspotsHere } from './engine/hotspots.js';
import { PLACES, jobOf, placeAt, seatDay, whoIsIn } from './engine/crowd.js';
import { diceFrom, newGame } from './engine/state.js';
import { CLOTHES, EYES, HAIR, PEOPLES, SKIN } from './engine/looks.js';
import { personName, rollPerson, townsperson } from './engine/people.js';
import { dayParts, firstFolk, forget, memoryKey, remember, rollInnDay, standingWithPlayer, stepInn, tendPeople, visitor } from './engine/inn.js';
import { diceFor } from './dice.js';
import { dayClass, runCaravan } from './engine/caravan.js';
import { cityMood } from './engine/city.js';
import { whenWords } from './ui/event-words.js';
import { FISH_BOMBS, bombStart, bombStep, bombTap } from './engine/fish-bombs.js';
import { drawBombRun } from './scene/fish-bombs.js';
import { CAT_PETTING, POSES as CAT_POSES, catLeave, catMove, catPress, catRelease, catStart, catStep, catTap } from './engine/cat-petting.js';
import { canvasPx, drawCatRun, drawHearth } from './scene/cat-petting.js';
import { FISH_RACE, RACE_LEVELS, RACE_SPOTS, raceCourse, raceRelease, raceStart, raceStep, raceTap } from './engine/fish-race.js';
import { drawRaceFrame } from './scene/fish-race.js';
import { bowlOf, potPicture, putFish, stepStew } from './engine/stew.js';
import { drawPot, potCssSize } from './ui/pot-picture.js';

/** The sheet's options, from after the # or the ? (see above). */
const options = new URLSearchParams(location.hash.slice(1) || location.search);
const seed = Number(options.get('seed') ?? 1);

/** @param {string} tag @param {Record<string, string>} [attrs] @param {(Node | string)[]} [children] */
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** @param {string} text */
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const sheet = /** @type {HTMLElement} */ (document.getElementById('sheet'));
const OPEN_ALL = options.get('open') === 'all';
const OPEN_KEY = 'roll-for-fishing-art-sheet-open';
/** @type {string[]} The sections open last time. */
let remembered = [];
try {
  remembered = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]');
} catch {
  remembered = [];
}
/** Sections build one after another, so the live scenes start in order. */
let building = Promise.resolve();
/**
 * A section that folds away and builds its contents the first time it opens.
 * @param {string} title @param {string} note @param {(body: HTMLElement) => void | Promise<void>} build
 */
function section(title, note, build) {
  const body = el('div', { class: 'body' }, note ? [el('p', { class: 'note' }, [note])] : []);
  const id = slug(title);
  const details = /** @type {HTMLDetailsElement} */ (el('details', { 'data-section': id }, [el('summary', {}, [el('h2', {}, [title])]), body]));
  sheet.append(details);
  let built = false;
  const open = () => {
    if (built) return;
    built = true;
    // A section that throws says so in its body; the ones after it still build.
    building = building
      .then(() => build(body))
      .catch((e) => {
        console.error(e);
        body.append(el('p', { class: 'note' }, [`This section failed to build: ${e instanceof Error ? e.message : String(e)}`]));
      });
  };
  details.addEventListener('toggle', () => {
    if (details.open) open();
    if (OPEN_ALL) return;
    try {
      const now = [...sheet.querySelectorAll('details[open]')].map((d) => /** @type {HTMLElement} */ (d).dataset.section);
      localStorage.setItem(OPEN_KEY, JSON.stringify(now));
    } catch {
      // Not remembered: the sheet works the same.
    }
  });
  if (OPEN_ALL || remembered.includes(id)) {
    details.open = true;
    open();
  }
}

// ---------- Scenes ----------

/** The bobber out on the water, waiting, so it shows. */
const WAITING = /** @type {import('./scene/scene.js').Cast} */ (/** @type {unknown} */ ({ phase: 'waiting', castAt: -1e9 }));
/** A sunrise and sunset for the lights below; the game's follow the year (D85). */
const SUN = { rise: 6, set: 20.5 };
/** @type {{ update: (cast: import('./scene/scene.js').Cast, now: number) => void }[]} */
const scenes = [];

/**
 * One live scene, captioned.
 * @param {HTMLElement} parent
 * @param {string} caption
 * @param {import('./scene/sky.js').World & { sun: { rise: number, set: number } }} world
 * @param {import('./scene/scene.js').SceneLook} look
 * @param {number} maxCss  The most CSS pixels across for the 256-pixel play area.
 * @param {number} [width]  The scene's width, strips included (D93).
 */
async function sceneCard(parent, caption, world, look, maxCss, width = SIZE) {
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas'));
  const save = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Save as PNG']));
  parent.append(el('figure', {}, [canvas, el('figcaption', {}, [caption, ' ', save])]));
  // The same seed for every scene, so they differ only in what's being compared.
  const rand = createRng(deriveSeed(seed, 'scenery'));
  const scene = await createScene(canvas, () => rand.next(), look);
  // No wider than a phone's screen, less the page's margins.
  const fit = Math.min(maxCss, ((document.documentElement.clientWidth - 32) * SIZE) / width);
  scene.fit((fit * width) / SIZE, fit, width);
  scene.aimAt({ x: 150, y: 118 });
  scene.setWorld(world);
  scenes.push(scene);
  save.addEventListener('click', () => saveScene(scene.app, `scene-${slug(caption)}-seed${seed}.png`));
}

/**
 * Saves the scene as it is now, at its real size (256×256 unless widened), for the owner to draw
 * over in Paint (docs/art.md). Read back from the renderer, since a WebGL
 * canvas can't be copied once it has been shown.
 * @param {import('pixi.js').Application} app
 * @param {string} name
 */
async function saveScene(app, name) {
  const frame = /** @type {HTMLCanvasElement} */ (
    app.renderer.extract.canvas({ target: app.stage, frame: new Rectangle(0, 0, app.renderer.width, app.renderer.height), resolution: 1 })
  );
  const blob = await new Promise((resolve) => frame.toBlob(resolve, 'image/png'));
  const link = /** @type {HTMLAnchorElement} */ (el('a', { href: URL.createObjectURL(blob), download: name }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const CLEAR = { temperature: 16, wind: 1, clouds: 0, precipitation: 0 };
const NOON = { hour: 12, minute: 0, season: 'spring', sun: SUN, weather: CLEAR };
const AS_DRAWN = { ...NOON, weather: { ...CLEAR, wind: 2 } };
const SUMMER_DAY = { ...NOON, season: 'summer', hour: 13, weather: { temperature: 22, wind: 2, clouds: 0, precipitation: 0 } };

section(
  `Trials (${TRIALS.length})`,
  TRIALS.length
    ? 'Options to choose between. Tell Claude which one, or what you like about each.'
    : 'Nothing to choose between right now.',
  async (trials) => {
    for (const trial of TRIALS) {
      const row = el('div', { class: 'row' });
      trials.append(el('h3', {}, [trial.question]), row);
      for (const option of trial.options) await sceneCard(row, option.label, NOON, option.look, 512);
      if (trial.sprites) {
        const sprites = el('div', { class: 'row sprites' });
        trials.append(sprites);
        for (const [name, rows] of trial.sprites) spriteCard(sprites, name, paintGrid(rows), PALETTE.waterMid);
      }
    }
  },
);

// ---------- Still pictures ----------

/**
 * A still picture at the painting's own size, shown enlarged, with a button
 * to save it as it is (to draw over in Paint, docs/art.md).
 * @param {HTMLElement} parent @param {string} caption @param {Uint8ClampedArray} pixels @param {string} file
 */
function stillCard(parent, caption, pixels, file) {
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { width: String(SWAMP_W), height: String(SWAMP_H) }));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const image = ctx.createImageData(SWAMP_W, SWAMP_H);
  image.data.set(pixels);
  ctx.putImageData(image, 0, 0);
  // Twice its size where there is room, in whole steps so the pixels stay square.
  const scale = document.documentElement.clientWidth - 32 >= SWAMP_W * 2 ? 2 : 1;
  canvas.style.width = `${SWAMP_W * scale}px`;
  canvas.style.height = `${SWAMP_H * scale}px`;
  const save = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Save as PNG']));
  save.addEventListener('click', () =>
    canvas.toBlob((blob) => {
      if (!blob) return;
      const link = /** @type {HTMLAnchorElement} */ (el('a', { href: URL.createObjectURL(blob), download: file }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, 'image/png'),
  );
  parent.append(el('figure', {}, [canvas, el('figcaption', {}, [caption, ' ', save])]));
}

// ---------- Fish that swim (D131) ----------

/** The underwater tank's size, in scene pixels. */
const TANK_W = 192;
const TANK_H = 96;
/**
 * A fish's frames on canvases, facing left and right, with its gulp.
 * @param {string} species
 */
function swimLook(species) {
  const f = /** @type {NonNullable<ReturnType<typeof fishFrames>>} */ (fishFrames(species));
  return {
    left: f.side.map((g) => paint(g)),
    right: f.side.map((g) => paint(g, true)),
    gulpLeft: paint(f.gulp),
    gulpRight: paint(f.gulp, true),
  };
}

/**
 * A live tank: water, weed swaying, bubbles, and fish swimming across and
 * back, each now and then bursting and gliding. A plain 2D canvas, so it
 * doesn't count against WebGL's limit.
 * @param {HTMLElement} parent
 * @param {string} caption
 * @param {string[]} species
 */
function tankCard(parent, caption, species) {
  const zoom = Math.max(2, Math.min(4, Math.floor((document.documentElement.clientWidth - 40) / TANK_W)));
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { style: `width:${TANK_W * zoom}px;height:${TANK_H * zoom}px` }));
  canvas.width = TANK_W;
  canvas.height = TANK_H;
  parent.append(el('figure', { class: 'tank' }, [canvas, el('figcaption', {}, [caption])]));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const rand = createRng(deriveSeed(seed, 'scenery'));
  const r = () => rand.next();
  const deep = paintDeep(TANK_W, TANK_H, r);
  const weeds = Array.from({ length: 7 }, (_, i) => ({ x: 8 + i * 27 + Math.floor(r() * 10), h: 14 + Math.floor(r() * 16) }));
  const bubbles = Array.from({ length: 5 }, () => ({ x: Math.floor(r() * TANK_W), y: r() * TANK_H, speed: 6 + r() * 8 }));
  const fish = species.map((id, i) => ({
    look: swimLook(id),
    x: 10 + r() * (TANK_W - 70),
    y: 8 + ((i * 23) % (TANK_H - 40)),
    dir: r() < 0.5 ? 1 : -1,
    beat: r() * 8,
    burstUntil: 0,
    nextBurst: 2000 + r() * 6000,
    glideUntil: 0,
    nextGulp: 1500 + r() * 4000,
    gulpUntil: 0,
    phase: r() * 6,
  }));
  let last = performance.now();
  /** @param {number} now */
  function draw(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    ctx.drawImage(deep, 0, 0);
    // Weed behind the fish, its top half swaying a pixel.
    const sway = Math.floor(now / 700) % 2;
    for (const wd of weeds) {
      for (let y = 0; y < wd.h; y++) {
        const off = y > wd.h / 2 ? sway : 0;
        ctx.fillStyle = y % 5 === 0 ? '#3f7f46' : '#2f6f3a';
        ctx.fillRect(wd.x + off + (y % 6 < 3 ? 0 : 1), TANK_H - 9 - y, 2, 1);
      }
    }
    for (const f of fish) {
      if (now > f.nextBurst) {
        f.burstUntil = now + 700;
        f.glideUntil = now + 2000;
        f.nextBurst = now + 5000 + r() * 5000;
      }
      if (now > f.nextGulp) {
        f.gulpUntil = now + 260;
        f.nextGulp = now + 2500 + r() * 4000;
      }
      const bursting = now < f.burstUntil;
      const gliding = now < f.glideUntil;
      const w = f.look.left[0].width;
      f.x += f.dir * (bursting ? 28 : gliding ? 8 : 12) * dt;
      if (f.x > TANK_W - w - 4) f.dir = -1;
      if (f.x < 4) f.dir = 1;
      // The beat: quick in a burst, easy cruising, still in a glide.
      if (!gliding || bursting) f.beat += dt * (bursting ? 22 : 8);
      const k = Math.floor(f.beat) % SWIM_FRAMES;
      const gulp = now < f.gulpUntil && k === 0;
      const img = f.dir > 0 ? (gulp ? f.look.gulpRight : f.look.right[k]) : gulp ? f.look.gulpLeft : f.look.left[k];
      ctx.drawImage(img, Math.round(f.x), Math.round(f.y + Math.sin(now / 1300 + f.phase) * 3));
    }
    // Bubbles in front.
    ctx.fillStyle = '#bfeff0';
    for (const b of bubbles) {
      b.y -= b.speed * dt;
      if (b.y < 0) b.y = TANK_H - 10;
      ctx.fillRect(b.x + (Math.floor(b.y / 6) % 2), Math.round(b.y), 1, 1);
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

/**
 * The scene's open water, far band at the top, near at the bottom, its waves
 * shimmering, with class fish below the surface at both distances.
 * @param {HTMLElement} parent
 * @param {[string, string]} species  Far out, close in.
 */
function surfaceCard(parent, species) {
  const W = 256;
  const H = 120;
  const zoom = Math.max(2, Math.min(3, Math.floor((document.documentElement.clientWidth - 40) / W)));
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { style: `width:${W * zoom}px;height:${H * zoom}px` }));
  canvas.width = W;
  canvas.height = H;
  parent.append(el('figure', {}, [canvas, el('figcaption', {}, [`Class fish below the surface, on the scene's water at its own size: a ${species[0]} far out, a ${species[1]} close in`])]));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const rand = createRng(deriveSeed(seed, 'scenery'));
  const r = () => rand.next();
  const still = /** @type {HTMLCanvasElement} */ (el('canvas'));
  still.width = W;
  still.height = H;
  const sctx = /** @type {CanvasRenderingContext2D} */ (still.getContext('2d'));
  const bands = [PALETTE.waterFar, PALETTE.waterMid, PALETTE.waterNear];
  for (let y = 0; y < H; y++) {
    const i = Math.min(2, Math.floor(y / 40));
    const edge = y % 40 === 39 && i < 2;
    for (let x = 0; x < W; x++) {
      sctx.fillStyle = bands[edge && (x + y) % 2 ? i + 1 : i];
      sctx.fillRect(x, y, 1, 1);
    }
  }
  const waves = [
    ...Array.from({ length: 14 }, () => ({ band: 'far', x: r() * W, y: 4 + r() * 32 })),
    ...Array.from({ length: 8 }, () => ({ band: 'mid', x: r() * W, y: 42 + r() * 34 })),
    ...Array.from({ length: 5 }, () => ({ band: 'near', x: r() * W, y: 82 + r() * 34 })),
  ].map((w) => ({ x: Math.floor(w.x), y: Math.floor(w.y), frames: WAVES[/** @type {'far' | 'mid' | 'near'} */ (w.band)].map((rows) => paintGrid(rows)) }));
  const fish = /** @type {const} */ (['far', 'near']).map((d, i) => {
    const f = /** @type {NonNullable<ReturnType<typeof fishFrames>>} */ (fishFrames(species[i]));
    return { left: f[d].map((g) => paint(g)), right: f[d].map((g) => paint(g, true)), x: i ? 40 : 150, y: i ? 86 : 12, dir: i ? 1 : -1, speed: i ? 9 : 5, beat: i * 3 };
  });
  let last = performance.now();
  /** @param {number} now */
  function draw(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    ctx.drawImage(still, 0, 0);
    for (const f of fish) {
      const w = f.left[0].width;
      f.x += f.dir * f.speed * dt;
      if (f.x > W - w - 10) f.dir = -1;
      if (f.x < 10) f.dir = 1;
      f.beat += dt * 6;
      const frames = f.dir > 0 ? f.right : f.left;
      ctx.drawImage(frames[Math.floor(f.beat) % SWIM_FRAMES], Math.round(f.x), Math.round(f.y + Math.sin(now / 1700 + f.speed) * 1.5));
    }
    const flip = Math.floor(now / 600) % 2;
    for (const w of waves) ctx.drawImage(w.frames[(flip + w.x) % w.frames.length], w.x, w.y);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

section(
  'Fish that swim',
  'Every fish drawn to swim (D131), after the carp trial: its shape from a preset for its kind of body ' +
    '(src/scene/fish-shapes.js), its colours read off its icon. Side on in the tank, the aquarium and the dive; ' +
    'from the bank, darkened, as a class fish or a big fish under the surface. Export one to mark up: ' +
    'npm run sprite export swim-common-carp.',
  async (swim) => {
    const live = el('div', { class: 'row' });
    swim.append(live);
    tankCard(live, 'A carp, a perch, a pike, a roach and a tench', ['common-carp', 'perch', 'northern-pike', 'roach', 'tench']);
    tankCard(live, 'Further afield: an arowana, a discus, a piranha, a bichir and an eel', ['silver-arowana', 'discus', 'red-bellied-piranha', 'ornate-bichir', 'mainland-eel']);
    surfaceCard(live, ['northern-pike', 'common-carp']);
    swim.append(el('h3', {}, ['Every fish, side on and below the surface (near and far), on the dive\'s water']));
    const all = el('div', { class: 'row sprites' });
    swim.append(all);
    // Drawn a few at a time, letting the page show itself between them: on a
    // phone the whole lot at once kept everything below waiting.
    const ids = Object.keys(content.fish).sort();
    for (const [i, id] of ids.entries()) {
      const f = fishFrames(id);
      if (!f) continue;
      spriteCard(all, `swim-${id}`, paint(f.side[0]), DEEP_BANDS[2]);
      if (i % 8 === 7) await new Promise((r) => setTimeout(r));
    }
    swim.append(el('h3', {}, ['Below the surface, from the bank, on the scene\'s water']));
    const below = el('div', { class: 'row sprites' });
    swim.append(below);
    for (const id of ids) {
      const f = fishFrames(id);
      if (!f) continue;
      spriteCard(below, `below-${id}`, paint(f.near[0]), PALETTE.waterNear);
    }
    swim.append(el('h3', {}, ['From above and from behind (D230), heading left, on the dive\'s water']));
    const views = el('div', { class: 'row' });
    swim.append(views);
    viewsCard(views, ['roach', 'northern-pike', 'perch', 'wels-catfish', 'mainland-eel', 'sterlet']);
    const above = el('div', { class: 'row sprites' });
    swim.append(above);
    // One frame each, as the sprite export has it: all eight would keep the sheet waiting.
    for (const [i, id] of ids.entries()) {
      const s = shapeOf(id);
      if (!s || s.disc) continue;
      spriteCard(above, `above-${id}`, paint(crop([aboveGrid(s, 0, 8)])[0]), DEEP_BANDS[2]);
      spriteCard(above, `behind-${id}`, paint(crop([behindGrid(s, 0)])[0]), DEEP_BANDS[2]);
      if (i % 4 === 3) await new Promise((r) => setTimeout(r));
    }
  },
);

/**
 * Live: each fish seen from above, turning through every direction as it
 * swims, beside its view from behind beating its tail. A plain 2D canvas.
 * @param {HTMLElement} parent
 * @param {string[]} species
 */
function viewsCard(parent, species) {
  const fish = species.filter((id) => content.fish[id] && behindFrames(id));
  const CELL = 72;
  const W = CELL * 2;
  const H = CELL * fish.length;
  const zoom = Math.max(2, Math.min(3, Math.floor((document.documentElement.clientWidth - 40) / W)));
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { style: `width:${W * zoom}px;height:${H * zoom}px` }));
  canvas.width = W;
  canvas.height = H;
  parent.append(el('figure', { class: 'tank' }, [canvas, el('figcaption', {}, [`${fish.map((id) => t(`fish.${id}.name`)).join(', ')}: from above, turning through all ${DIRECTIONS} directions; from behind`])]));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  // Each direction drawn when it first comes round, so the card shows at once.
  const looks = fish.map((id) => ({
    /** @type {HTMLCanvasElement[][]} */
    above: [],
    behind: /** @type {string[][][]} */ (behindFrames(id)).map((g) => paint(g)),
    id,
  }));
  /** @param {number} now */
  function draw(now) {
    ctx.fillStyle = DEEP_BANDS[2];
    ctx.fillRect(0, 0, W, H);
    const frame = Math.floor(now / 125) % SWIM_FRAMES;
    const dir = Math.floor(now / 700) % DIRECTIONS;
    looks.forEach((l, i) => {
      l.above[dir] ??= /** @type {string[][][]} */ (aboveFrames(l.id, dir)).map((g) => paint(g));
      const a = l.above[dir][frame];
      const b = l.behind[frame];
      ctx.drawImage(a, Math.round(CELL / 2 - a.width / 2), Math.round(i * CELL + CELL / 2 - a.height / 2));
      ctx.drawImage(b, Math.round(CELL * 1.5 - b.width / 2), Math.round(i * CELL + CELL / 2 - b.height / 2));
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

// ---------- A trial: a whole scene painted from a photo ----------

/**
 * One live pond scene, captioned, as sceneCard does for the game's.
 * @param {HTMLElement} parent @param {string} caption
 * @param {import('./scene/sky.js').World & { sun: { rise: number, set: number } }} world
 * @param {number} maxCss  The most CSS pixels across for the 256-pixel play area.
 * @param {number} width  How much of the 320-pixel painting shows.
 * @param {string} [season]
 * @param {(rand: () => number, season: any) => import('./scene/pond.js').Pond} [paint]  Which painting: the pond, or another drawn the same way.
 */
async function pondCard(parent, caption, world, maxCss, width, season = 'autumn', paint = paintPond) {
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas'));
  const save = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Save as PNG']));
  parent.append(el('figure', {}, [canvas, el('figcaption', {}, [caption, ' ', save])]));
  const rand = createRng(deriveSeed(seed, 'scenery'));
  const scene = await createPondScene(canvas, () => rand.next(), season, paint);
  const fit = Math.min(maxCss, ((document.documentElement.clientWidth - 32) * SIZE) / width);
  scene.fit((fit * width) / SIZE, fit, width);
  // The spot's own facing, so the sky layer puts the sun and moon where the game would (D166, D169).
  scene.setWorld({ facing: paint === paintPond ? facingOf('lake', 'still-water') : paint === paintReedy ? facingOf('lake', 'reedy-shore') : null, ...world });
  scenes.push(scene);
  save.addEventListener('click', () => saveScene(scene.app, `pond-${slug(caption)}-seed${seed}.png`));
}

section(
  'Still water (the pond)',
  'The whole scene painted as code from a photo of an autumn pond (docs/design/photo-autumn-pond.jpg), instead of from a sketch (D115, D116). Drawn 320 wide; a square screen sees the middle 256. Gusts roll across the reeds, the birch twigs and the beech leaves; the reflection wobbles; rings spread now and then, all over in rain.',
  async (pond) => {
    const pondBig = el('div', { class: 'row' });
    const pondLights = el('div', { class: 'row' });
    const pondSummer = el('div', { class: 'row' });
    const pondWinter = el('div', { class: 'row' });
    pond.append(
      pondBig, pondLights,
      el('h3', {}, ['The same spot in summer (docs/design/photo-summer-pond.png)']), pondSummer,
      el('h3', {}, ['And in winter (docs/design/photo-winter-pond.jpg, photo-winter-cattails.jpg), the water open as it always is (D149)']), pondWinter,
    );
    await pondCard(pondBig, 'Pond, as drawn, breezy', AS_DRAWN, 640, 320);
    await pondCard(pondBig, 'Pond, 256 wide', AS_DRAWN, 384, 256);
    for (const [caption, world] of /** @type {const} */ ([
      ['Pond, drizzle and wind, as in the photo', { ...NOON, season: 'autumn', hour: 14, weather: { temperature: 9, wind: 3, clouds: 4, precipitation: 3 } }],
      ['Pond, sunset', { ...AS_DRAWN, hour: 20, minute: 30 }],
      ['Pond, night', { ...AS_DRAWN, hour: 1 }],
    ])) {
      await pondCard(pondLights, caption, world, 300, 320);
    }
    await pondCard(pondSummer, 'Pond in summer, breezy', SUMMER_DAY, 640, 320, 'summer');
    // One card here, not two: the sheet keeps at most 16 live scenes (docs/art.md).
    await pondCard(pondWinter, 'Pond in winter, breezy', { ...NOON, season: 'winter', hour: 12, weather: { temperature: -2, wind: 2, clouds: 4, precipitation: 0 } }, 640, 320, 'winter');
    // Under its water (D159): what Look Underwater and the dive show here.
    const under = el('div', { class: 'row' });
    pond.append(el('h3', {}, ['Under the water (src/scene/pond-under.js), from the owner’s aquarium photo: the mossy sunk trunk, sand, ribbon weed']), under);
    const rand = createRng(deriveSeed(seed, 'scenery'));
    stillCard(under, 'Under the still water', pondUnderStill(() => rand.next()), `pond-under-seed${seed}.png`);
  },
);

// The reedy shore (D117, D118), painted the same way from a sketch and photos
// of the reeds, in all four seasons. The sheet keeps at most 16 live scenes
// (docs/art.md).
section(
  'The reedy shore',
  'Painted as code from the owner’s sketch (docs/design/sketch-reedy-shore.png, markup-reedy-shore.png) and photos of the reeds in summer (photo-reeds-dense.jpg) and late November (photo-reedy-shore-november.jpg): open lake to a bare horizon, two banks of reeds close up with a channel between. Winter is the November photo; spring and autumn are worked out from summer and winter.',
  async (reedy) => {
    const reedyRow = el('div', { class: 'row' });
    reedy.append(reedyRow);
    for (const [caption, world, season] of /** @type {const} */ ([
      ['Spring', { ...NOON, season: 'spring', hour: 11, weather: { temperature: 14, wind: 2, clouds: 1, precipitation: 0 } }, 'spring'],
      ['Summer', SUMMER_DAY, 'summer'],
      ['Autumn', { ...NOON, season: 'autumn', hour: 13, weather: { temperature: 10, wind: 2, clouds: 2, precipitation: 0 } }, 'autumn'],
      ['Winter', { ...NOON, season: 'winter', hour: 12, weather: { temperature: 1, wind: 2, clouds: 2, precipitation: 0 } }, 'winter'],
    ])) {
      await pondCard(reedyRow, `Reedy shore in ${caption.toLowerCase()}`, world, 480, 320, season, paintReedy);
    }
    // Under its water (D159): what Look Underwater and the dive show here.
    const under = el('div', { class: 'row' });
    reedy.append(el('h3', {}, ['Under the water (src/scene/reedy-under.js), from the owner’s aquarium photos, mostly their lower halves: rush stems fanning out of the murk, the dark log']), under);
    const rand = createRng(deriveSeed(seed, 'scenery'));
    stillCard(under, 'Under the reedy shore', reedyUnderStill(() => rand.next()), `reedy-under-seed${seed}.png`);
  },
);

// The river mouth (CR-1): a placeholder from Wikimedia Commons photos, as stills
// (the sheet keeps at most 16 live scenes, docs/art.md); it moves in the game.
section(
  'The river mouth',
  'A placeholder painted as code from Wikimedia Commons photos (docs/design/river/, credits in assets/CREDITS.md) until the owner has photos of their own: the Biała Wisełka running into Jezioro Czerniańskie for the scene, the Białka’s bed of rounded stones for under the water. Forested hills and spruces beyond a calm lake, willows and a gravel spit on the left, a gravel bar on the right, the shallow river over its stones with a riffle across it. Stills over a plain sky; in the game the sky layer shows there, the riffle and the current run and the lake’s mirror wobbles.',
  async (body) => {
    const seasons = el('div', { class: 'row' });
    body.append(seasons);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      const rand = createRng(deriveSeed(seed, 'scenery'));
      stillCard(seasons, `River mouth in ${season}`, riverStill(() => rand.next(), season), `river-${season}-seed${seed}.png`);
    }
    const under = el('div', { class: 'row' });
    body.append(el('h3', {}, ['Under the water (src/scene/river-under.js), from the Białka photos: clear water, rounded stones, water-crowfoot in the current']), under);
    const rand = createRng(deriveSeed(seed, 'scenery'));
    stillCard(under, 'Under the river mouth', riverUnderStill(() => rand.next()), `river-under-seed${seed}.png`);
  },
);

// The sky as its own layer (12.4, D169): one live scene per painting that
// shows sky, and the moments below as stills taken from it, so the sheet stays
// under its limit of live scenes (docs/art.md).

/** A game minute: the day of the year (0, the first of spring) and the hour. @param {number} day @param {number} hour */
const minuteOf = (day, hour) => day * 1440 + Math.round(hour * 60);
/**
 * The world at a game minute, as the game would give it.
 * @param {number} time @param {{ facing?: number | null, fullMoonAt?: number, weather?: typeof CLEAR }} [extra]
 */
function momentWorld(time, extra = {}) {
  const c = clock(time);
  return { hour: c.hour, minute: c.minute, season: c.season, sun: c.sun, weather: CLEAR, time, ...extra };
}

/**
 * A painting with the sky layer: live at the first moment, and every moment
 * as a still beside it, each with Save as PNG.
 * @param {HTMLElement} parent @param {string} name
 * @param {(rand: () => number, season: any) => import('./scene/pond.js').Pond} paint
 * @param {(season: string) => string} seasonOf  The painting's season for the game's.
 * @param {{ caption: string, world: ReturnType<typeof momentWorld>, paint?: typeof paint, seasonOf?: typeof seasonOf }[]} moments
 *   A moment may show another painting (`paint`, `seasonOf`), repainted into the same live scene.
 * @param {{ live?: boolean }} [options]  `live: false`: stills only, the scene stopped and its WebGL context let go after (docs/art.md's limit).
 */
async function skyCards(parent, name, paint, seasonOf, moments, { live: keepLive = true } = {}) {
  const live = el('div', { class: 'row' });
  const stills = el('div', { class: 'row' });
  parent.append(live, stills);
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas'));
  if (keepLive) live.append(el('figure', {}, [canvas, el('figcaption', {}, [`${name}: ${moments[0].caption} (live)`])]));
  const rand = createRng(deriveSeed(seed, 'scenery'));
  let painted = seasonOf(moments[0].world.season);
  let painter = paint;
  const scene = await createPondScene(canvas, () => rand.next(), painted, paint);
  const fit = Math.min(640, document.documentElement.clientWidth - 32);
  scene.fit(fit, (fit * SIZE) / 320, 320);
  const zoom = Math.max(1, Math.min(2, Math.floor((document.documentElement.clientWidth - 32) / 320)));
  for (const moment of moments) {
    const { caption, world } = moment;
    const season = (moment.seasonOf ?? seasonOf)(world.season);
    const nextPaint = moment.paint ?? paint;
    if (season !== painted || nextPaint !== painter) scene.repaint((painted = season), (painter = nextPaint));
    scene.setWorld(world);
    const still = scene.still(performance.now());
    still.style.width = `${still.width * zoom}px`;
    still.style.height = `${still.height * zoom}px`;
    const save = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Save as PNG']));
    save.addEventListener('click', () =>
      still.toBlob((blob) => {
        if (!blob) return;
        const link = /** @type {HTMLAnchorElement} */ (el('a', { href: URL.createObjectURL(blob), download: `sky-${slug(name)}-${slug(caption)}-seed${seed}.png` }));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }, 'image/png'),
    );
    stills.append(el('figure', {}, [still, el('figcaption', {}, [caption, ' ', save])]));
    await new Promise((r) => setTimeout(r));
  }
  // Stills only: the scene goes, so it doesn't count against the sheet's live scenes (docs/art.md).
  if (!keepLive) {
    // Stopped and its context let go, not destroyed: destroying a Pixi app beside others breaks their next render.
    scene.app.stop();
    /** @type {any} */ (scene.app.renderer).gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return;
  }
  // Live again at the first moment.
  const first = seasonOf(moments[0].world.season);
  if (first !== painted || painter !== paint) scene.repaint(first, paint);
  scene.setWorld(moments[0].world);
  scenes.push(scene);
}

section(
  'The sky (12.4)',
  'The sky as its own layer (D169), behind the still water and the reedy shore: its colour by the sun’s height, the sun and the moon where the engine puts them (4 px for each degree above the horizon; the 60° view across the middle 256 px, D166), the stars, and a path of glitter on the water under a low sun or moon. The land isn’t relit; the tints do the light. Clear skies here; the clouds are in the next section (12.5). “Turned” cards look another way than the spot faces, to show the scale: no painted spot faces south or west.',
  async (body) => {
    const reedy = facingOf('lake', 'reedy-shore');
    const pond = facingOf('lake', 'still-water');
    body.append(el('h3', {}, [`The reedy shore, facing ${reedy}° (east)`]));
    const spring = minuteOf(6, 0);
    await skyCards(body, 'Reedy shore', paintReedy, reedySeason, [
      { caption: 'spring sunrise, 06:30: the sun low in front, glitter on the water', world: momentWorld(spring + 390, { facing: reedy }) },
      { caption: 'spring, 05:30: before the sun, the glow', world: momentWorld(spring + 330, { facing: reedy }) },
      { caption: 'spring, 07:30: the sun 12° up, the glitter fainter', world: momentWorld(spring + 450, { facing: reedy }) },
      { caption: 'spring, 18:30, turned west: just after sunset', world: momentWorld(spring + 1110, { facing: 270 }) },
      { caption: 'spring, 19:30: the full moon rising, its glitter', world: momentWorld(spring + 1170, { facing: reedy, fullMoonAt: spring + 1170 }) },
      { caption: 'winter, 17:00: a full moon over the winter reeds', world: momentWorld(minuteOf(90, 17), { facing: reedy, fullMoonAt: minuteOf(90, 17) }) },
    ]);
    body.append(el('h3', {}, [`Still water, facing ${pond}° (north-east)`]));
    await skyCards(body, 'Still water', paintPond, pondSeason, [
      { caption: 'summer sunrise, 04:30: the sun still behind the trees, so no glitter (it shows here only on summer mornings)', world: momentWorld(minuteOf(34, 4.5), { facing: pond }) },
      { caption: 'winter noon, turned south: the sun 12° up, low over the trees', world: momentWorld(minuteOf(90, 11.5), { facing: 180 }) },
      { caption: 'summer noon, turned south: the sun 58° up, far over the top', world: momentWorld(minuteOf(34, 12), { facing: 180 }) },
      { caption: 'summer, 00:30, turned south: the full moon 12° up, as low as a summer full moon goes', world: momentWorld(minuteOf(34, 24.5), { facing: 180, fullMoonAt: minuteOf(34, 24.5) }) },
      { caption: 'autumn night, 01:00: stars, a waning crescent not yet up', world: momentWorld(minuteOf(62, 1), { facing: pond, fullMoonAt: minuteOf(62, 1) - 5 * 1440 }) },
    ]);
  },
);

// Clouds that follow the weather (12.5, D170): one live scene, the reedy
// shore, and every cloud level in every season as stills from it; then the
// still water's mirror, painted into the same scene (docs/art.md's limit).
section(
  'Clouds (12.5)',
  'Clouds drawn as code from references on Wikimedia Commons (docs/sources.md names them): fair-weather heaps, towering heaps, lumpy grey layers, high wisps, flat grey sheets (a rainy overcast), decks of cells with blue between (a dry one, the owner’s photos), rain cloud and a storm’s dark overcast (src/scene/clouds.js), picked per season and cloud level by content/rules/sky.json, in the season’s palette. A description that names a sky has its own patterns; fog hides the sky; black brings a dusk. The live scene drifts with the wind; a new weather fades in over the old. Noon, facing the spot, unless the caption says otherwise.',
  async (body) => {
    const reedy = facingOf('lake', 'reedy-shore');
    const pond = facingOf('lake', 'still-water');
    const words = content.rules['weather-scales'].clouds.map((/** @type {string} */ k) => t(k));
    const days = { spring: 20, summer: 48, autumn: 76, winter: 104 };
    /** @param {string} season @param {object} weather @param {number} [hour] @param {number | null} [facing] */
    const at = (season, weather, hour = 12, facing = reedy) =>
      momentWorld(minuteOf(days[/** @type {keyof typeof days} */ (season)], hour), { facing, weather: /** @type {any} */ ({ temperature: 10, wind: 2, clouds: 0, precipitation: 0, ...weather }) });
    /** @type {{ caption: string, world: ReturnType<typeof momentWorld>, paint?: any, seasonOf?: any }[]} */
    const moments = [{ caption: 'summer, scattered (2)', world: at('summer', { clouds: 2 }) }];
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      for (let level = 1; level <= 5; level++) moments.push({ caption: `${season}, ${words[level].toLowerCase()} (${level})`, world: at(season, { clouds: level }) });
    }
    moments.push(
      { caption: 'autumn, overcast with steady rain: rain cloud', world: at('autumn', { clouds: 4, precipitation: 3 }) },
      { caption: 'spring, overcast with light rain: the grey ceiling (a dry one shows blue)', world: at('spring', { clouds: 4, precipitation: 2 }) },
      { caption: 'summer, overcast at 17:00, turned west: the sun in the deck’s holes', world: at('summer', { clouds: 4 }, 17, 270) },
      { caption: 'black at 16:00 in summer, turned west: the dusk it brings', world: at('summer', { clouds: 5, precipitation: 4 }, 16, 270) },
      { caption: 'thick fog (autumn, clouds 4): the sky hidden', world: at('autumn', { clouds: 4, precipitation: 1, tags: ['fog'] }) },
      { caption: 'cold mist (winter, clouds 1): the sky hidden', world: at('winter', { clouds: 1, precipitation: 1, tags: ['fog'] }) },
      { caption: '“Big, still clouds…” (spring)', world: at('spring', { clouds: 2, description: 'weather.spring.weathers.5.descriptions.1' }) },
      { caption: '“…the sun hides behind the clouds” (summer, 19:00, turned west to the sun)', world: at('summer', { clouds: 2, description: 'weather.summer.weathers.11.descriptions.0' }, 19, 290) },
      { caption: '“A grey blanket of cloud…” (winter, clouds 3)', world: at('winter', { clouds: 3, description: 'weather.winter.weathers.3.descriptions.0' }) },
      { caption: 'still water, summer, broken: the clouds mirrored', world: at('summer', { clouds: 3 }, 12, pond), paint: paintPond, seasonOf: pondSeason },
      { caption: 'still water, autumn, black: no glints', world: at('autumn', { clouds: 5, precipitation: 4 }, 12, pond), paint: paintPond, seasonOf: pondSeason },
      { caption: 'scattered at sunset, turned west', world: at('spring', { clouds: 2 }, 18.5, 270) },
      { caption: 'broken at night under a full moon', world: momentWorld(minuteOf(20, 22), { facing: reedy, fullMoonAt: minuteOf(20, 22), weather: /** @type {any} */ ({ temperature: 8, wind: 2, clouds: 3, precipitation: 0 }) }) },
    );
    await skyCards(body, 'Reedy shore', paintReedy, reedySeason, moments);
  },
);

// Every cloud pattern, drawn as many times as a session draws it: the single
// clouds five times per band (VARIANTS in src/scene/clouds.js), the sky-wide
// ones once. For hunting shapes that look wrong, such as a side cut straight.
section(
  'Every cloud pattern (12.5)',
  'Each pattern in src/scene/clouds.js as one session draws it: a single cloud five times in each band (far, mid, near, left to right), a sky-wide one once, on a plain sky in the season’s palette. The game draws them in the order the sky asks for them, so these are the shapes a seed can give, not the exact ones a game with that seed shows. “Mark straight sides” paints in red any run of cloud 12 pixels or longer straight along the edge of its box: the place a cloud would look cut off. A heap’s, a tower’s and the low bank’s (mass-b) flat base is meant, so their bottom edge isn’t marked; a long flat streak’s top can be its own shape.',
  (body) => {
    const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
    const BANDS = /** @type {const} */ (['far', 'mid', 'near']);
    const VARIANTS = 5;
    const HORIZON = 110;
    const STRAIGHT = 12;
    const NIGHT = [22, 26, 44];
    const seasonPick = /** @type {HTMLSelectElement} */ (el('select', {}, SEASONS.map((s) => el('option', { value: s }, [s]))));
    seasonPick.value = 'summer';
    const seedInput = /** @type {HTMLInputElement} */ (el('input', { type: 'number', min: '1', step: '1', value: String(seed) }));
    const next = /** @type {HTMLButtonElement} */ (el('button', { type: 'button' }, ['Next seed']));
    const zoomPick = /** @type {HTMLSelectElement} */ (el('select', {}, ['1', '2', '3'].map((z) => el('option', { value: z }, [`${z}×`]))));
    const mark = /** @type {HTMLInputElement} */ (el('input', { type: 'checkbox' }));
    const found = el('span', { class: 'size' });
    body.append(
      el('div', { class: 'controls' }, [
        el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Season']), seasonPick]),
        el('div', { class: 'control' }, [el('span', { class: 'name' }, ['Seed']), seedInput, next]),
        el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Zoom']), zoomPick]),
        el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Mark']), el('span', {}, [mark, ' straight sides']), found]),
      ]),
    );
    const out = el('div');
    body.append(out);

    /** @param {string} hex */
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    /**
     * The runs of cloud along each side of a grid at least STRAIGHT long, as [x, y] pixels.
     * @param {import('./scene/clouds.js').CloudGrid} g @param {boolean} flatBase
     */
    const straightRuns = (g, flatBase) => {
      /** @type {number[][]} */
      const marked = [];
      /** @param {number} n @param {(i: number) => [number, number]} at */
      const side = (n, at) => {
        let run = [];
        for (let i = 0; i <= n; i++) {
          const p = i < n ? at(i) : null;
          if (p && g.data[p[1] * g.w + p[0]]) run.push(p);
          else {
            if (run.length >= STRAIGHT) marked.push(...run);
            run = [];
          }
        }
      };
      side(g.h, (i) => [0, i]);
      side(g.h, (i) => [g.w - 1, i]);
      side(g.w, (i) => [i, 0]);
      if (!flatBase) side(g.w, (i) => [i, g.h - 1]);
      return marked;
    };
    /**
     * A grid on a canvas, in a pattern's colours over the sky.
     * @param {string} id @param {import('./scene/clouds.js').CloudGrid} g @param {string} season @param {number} zoom
     * @returns {{ canvas: HTMLCanvasElement, straight: boolean }}
     */
    const gridCanvas = (id, g, season, zoom) => {
      const p = CLOUD_PATTERNS[id];
      const colours = rampColours(p.ramp, content.rules.sky.seasons[season].palette);
      const back = p.glow ? NIGHT : rgb(SKY_DAY[/** @type {keyof typeof SKY_DAY} */ (season)].mid);
      const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { width: String(g.w), height: String(g.h) }));
      const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
      const image = ctx.createImageData(g.w, g.h);
      for (let i = 0; i < g.w * g.h; i++) {
        const tone = g.data[i];
        let c = back;
        if (tone && p.glow) {
          const [r, gr, b, a] = FILM[tone - 1];
          c = [r, gr, b].map((v, k) => Math.round((v * a + back[k] * (255 - a)) / 255));
        } else if (tone) c = colours[Math.min(tone, 4) - 1];
        image.data.set([...c, 255], i * 4);
      }
      const flatBase = p.kind === 'heap' || p.kind === 'tower' || id === 'mass-b';
      const runs = mark.checked && !p.full ? straightRuns(g, flatBase) : [];
      for (const [x, y] of runs) image.data.set([230, 40, 40, 255], (y * g.w + x) * 4);
      ctx.putImageData(image, 0, 0);
      canvas.style.width = `${g.w * zoom}px`;
      canvas.style.height = `${g.h * zoom}px`;
      canvas.style.imageRendering = 'pixelated';
      if (runs.length) canvas.style.outline = '2px solid #e62828';
      return { canvas, straight: runs.length > 0 };
    };

    const draw = () => {
      const season = seasonPick.value;
      const zoom = Number(zoomPick.value);
      const s = Math.max(1, Math.floor(Number(seedInput.value) || 1));
      const rng = createRng(deriveSeed(s, 'cloud-patterns'));
      const rand = () => rng.next();
      out.replaceChildren();
      let straight = 0;
      let all = 0;
      const ids = Object.keys(CLOUD_PATTERNS);
      for (const id of ids.filter((i) => !CLOUD_PATTERNS[i].full)) {
        const bands = BANDS.map((band) => {
          const cards = [];
          for (let v = 0; v < VARIANTS; v++) {
            const card = gridCanvas(id, CLOUD_PATTERNS[id].paint(rand, band, HORIZON), season, zoom);
            all++;
            if (card.straight) straight++;
            cards.push(card.canvas);
          }
          return el('div', { style: 'display:flex;gap:4px;align-items:flex-end;flex-wrap:wrap' }, cards);
        });
        out.append(
          el('div', { style: 'display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;margin:0 0 10px' }, [
            el('span', { class: 'size', style: 'width:5em' }, [id]),
            ...bands,
          ]),
        );
      }
      const backdrops = ids.filter((i) => CLOUD_PATTERNS[i].full).map((id) =>
        el('figure', {}, [gridCanvas(id, CLOUD_PATTERNS[id].paint(rand, 'mid', HORIZON), season, zoom).canvas, el('figcaption', {}, [id])]),
      );
      out.append(el('div', { class: 'row', style: 'margin-top:16px' }, backdrops));
      found.textContent = mark.checked ? `${straight} of ${all} single clouds` : '';
    };
    for (const input of [seasonPick, zoomPick, mark]) input.addEventListener('change', draw);
    seedInput.addEventListener('change', draw);
    next.addEventListener('click', () => {
      seedInput.value = String(Math.max(1, Math.floor(Number(seedInput.value) || 1)) + 1);
      draw();
    });
    draw();
  },
);

// The special sky (D173): the magic of the land in the sky, from the owner's
// photo of alcohol drying on a guitar. Only here for now; the game never asks
// for it. Night first, as the photo is on black.
section(
  'The special sky (D173)',
  'The magic of the land reaching into the sky, from the owner’s photo of isopropyl alcohol drying on a guitar’s black finish: long smears brushed across on a slant with a grey sheen along them, and where the film pools, bands of colour ring on ring (the colours of a thin film as it thickens), here and there dried in a speckle (special-a: broad pools; special-b: thin ribbons and the speckle; src/scene/clouds.js, film). See-through, so the stars and the moon show behind, and never darkened by the night tint: it gives its own light. Not in the game yet: only a weather with sky: special shows it (content/rules/sky.json, special), and nothing in the game sets that. Night first; the day isn’t tuned. The open water below can show it at any hour too (Weather: Special).',
  async (body) => {
    const reedy = facingOf('lake', 'reedy-shore');
    const pond = facingOf('lake', 'still-water');
    /** @param {number} day @param {number} hour @param {{ facing?: number, moon?: number, wind?: number }} [o] */
    const at = (day, hour, o = {}) => {
      const time = minuteOf(day, hour);
      return momentWorld(time, {
        facing: o.facing ?? reedy,
        fullMoonAt: time - (o.moon ?? 14) * 1440,
        weather: /** @type {any} */ ({ temperature: 8, wind: o.wind ?? 1, clouds: 0, precipitation: 0, sky: 'special' }),
      });
    };
    await skyCards(body, 'Special sky', paintReedy, reedySeason, [
      { caption: 'spring, 23:00, no moon: the film over the stars', world: at(20, 23) },
      { caption: 'summer, 01:00, no moon', world: at(48, 1) },
      { caption: 'autumn, 22:00, under a full moon', world: at(76, 22, { moon: 0 }) },
      { caption: 'winter, 21:00, no moon', world: at(104, 21) },
      { caption: 'still water, summer, 00:30: mirrored', world: at(48, 0.5, { facing: pond }), paint: paintPond, seasonOf: pondSeason },
      { caption: 'spring, 20:30, turned west: the last of the dusk', world: at(20, 20.5, { facing: 270 }) },
      { caption: 'summer noon, by day (not tuned yet)', world: at(48, 12) },
    ]);
  },
);

// The blood moon (D174): a full moon gone blood red, its light over everything.
// Only here for now, as the special sky; the game never asks for it.
section(
  'The blood moon (D174)',
  'A full moon gone blood red: the whole disc very red, darkest blood red in the middle, lighter and coppery towards the rim, with a dark red ring round it, and its red glitter on the water (paintBloodMoon in src/scene/sky-layer.js). While it is up at night a red tint lies over the whole scene, sky and all, coming in as the sun goes down (bloodLight in src/scene/light.js; src/scene/sky.js). Only a full moon can be a blood moon: any other phase shows the moon as it always is. Not in the game yet: only a weather with sky: blood shows it, and nothing in the game sets that. Stills only, to keep the sheet under its live scenes: to see it move, the open water below can show it (Weather: Blood moon, with the Moon slider on full).',
  async (body) => {
    const reedy = facingOf('lake', 'reedy-shore');
    /** @param {number} day @param {number} hour @param {{ facing?: number, moon?: number, clouds?: number }} [o] */
    const at = (day, hour, o = {}) => {
      const time = minuteOf(day, hour);
      return momentWorld(time, {
        facing: o.facing ?? reedy,
        fullMoonAt: time - (o.moon ?? 0) * 1440,
        weather: /** @type {any} */ ({ temperature: 8, wind: 1, clouds: o.clouds ?? 0, precipitation: 0, sky: 'blood' }),
      });
    };
    await skyCards(body, 'Blood moon', paintReedy, reedySeason, [
      { caption: 'spring, 19:30: the blood moon over the reeds', world: at(6, 19.5) },
      { caption: 'spring, 21:00, turned south-east: rising in the dusk, the tint coming in', world: at(20, 21, { facing: 130 }) },
      { caption: 'winter, 17:00: over the winter reeds', world: at(90, 17) },
      { caption: 'spring, 22:30, turned south-east, scattered cloud (2): the clouds reddened', world: at(20, 22.5, { facing: 150, clouds: 2 }) },
      { caption: 'still water, summer, 00:30, turned south: low, as a summer full moon is, mirrored', world: at(34, 24.5, { facing: 180 }), paint: paintPond, seasonOf: pondSeason },
      { caption: 'spring, 23:00, turned south-east, a day after full: no blood moon, only a full moon can be one', world: at(6, 23, { facing: 135, moon: 1 }) },
    ], { live: false });
  },
);

// The green sun (D175): the blood moon's daytime twin, a summer sun gone green.
// Only here for now; the game never asks for it.
section(
  'The green sun (D175)',
  'A strong summer sun gone green, drawn as the blood moon is: the whole disc green, darkest in the middle, a bright yellow-green towards the rim, with a green ring of light round it, and its green glitter on the water (paintGreenSun in src/scene/sky-layer.js). While it is up a green tint lies over the whole scene, sky and all, coming in as it rises (greenLight in src/scene/light.js; src/scene/sky.js). Only in summer, with no cloud and no rain at all: any other day the sun is the sun. Not in the game yet: only a weather with sky: green shows it, and nothing in the game sets that. Stills only, to keep the sheet under its live scenes: to see it move, the open water below can show it (Weather: Green sun, in summer with Clouds and Rain at 0).',
  async (body) => {
    const reedy = facingOf('lake', 'reedy-shore');
    /** @param {number} day @param {number} hour @param {{ facing?: number, clouds?: number }} [o] */
    const at = (day, hour, o = {}) =>
      momentWorld(minuteOf(day, hour), {
        facing: o.facing ?? reedy,
        weather: /** @type {any} */ ({ temperature: 24, wind: 1, clouds: o.clouds ?? 0, precipitation: 0, sky: 'green' }),
      });
    await skyCards(body, 'Green sun', paintReedy, reedySeason, [
      { caption: 'summer, 06:30: the green sun over the reeds, its glitter', world: at(34, 6.5) },
      { caption: 'summer, 05:30, turned north-east: just risen, the tint coming in', world: at(34, 5.5, { facing: 60 }) },
      { caption: 'summer noon: the sun far overhead, the day all green', world: at(48, 12) },
      { caption: 'summer, 19:00, turned west: low in the evening', world: at(48, 19, { facing: 283 }) },
      { caption: 'still water, summer, 07:00, turned east: over the trees, mirrored', world: at(34, 7, { facing: 78 }), paint: paintPond, seasonOf: pondSeason },
      { caption: 'summer, 06:30, a few clouds (1): no green sun, only a cloudless day can have one', world: at(34, 6.5, { clouds: 1 }) },
      { caption: 'spring, 06:30: no green sun, only summer has one', world: at(20, 6.5) },
    ], { live: false });
  },
);

// The open water (D171): the default scene for every spot without a painting
// of its own, the reedy shore's lake with no reeds. One live scene, turned by
// hand, to try the sky in any facing; the spots' own facings are in the list.
section(
  'The open water (the default scene)',
  'The reedy shore’s water, horizon and sky with no reeds (paintOpen in src/scene/reedy.js, D171): every spot without a painting of its own shows it, facing its own way (look.facing, D166), its tint washed over the water in the game (not here). Pick a spot or turn the view by hand; the day, the hour, the moon, the clouds and the rain move the sky as the game would. Weather picks one of the descriptions that name a sky (content/rules/sky.json), with its own weather’s wind, rain and temperature, and moves to its season; its sky shows only at the cloud levels it suits, so the slider is put on one. “Sky from” says which rule picked the patterns (D170).',
  async (body) => {
    const spots = Object.entries(content.locations).flatMap(([location, l]) =>
      (/** @type {any[]} */ (l.spots ?? []))
        .filter((s) => !l.town && typeof s.look?.facing === 'number')
        .map((s) => ({ label: `${t(s.name)}${s.look.painting ? '' : ' (default scene)'}`, facing: s.look.facing })),
    );
    const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const compass = (/** @type {number} */ deg) => POINTS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
    const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
    const days = TIME.seasonDays * 4;

    const pick = /** @type {HTMLSelectElement} */ (el('select', {}, [el('option', { value: '' }, ['(by hand)']), ...spots.map((s, i) => el('option', { value: String(i) }, [`${s.label}: ${s.facing}°`]))]));
    /** @param {string} name @param {number} min @param {number} max @param {number} step @param {number} value */
    const slider = (name, min, max, step, value) => {
      const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) }));
      const shown = el('span', { class: 'size' });
      return { input, shown, row: el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), input, shown]) };
    };
    const facing = slider('Facing', 0, 355, 5, 90);
    const day = slider('Day', 0, days - 1, 1, 6);
    const hour = slider('Hour', 0, 23.75, 0.25, 6.5);
    const moon = slider('Moon', 0, MOON.cycleDays - 1, 1, 0);
    const clouds = slider('Clouds', 0, 5, 1, 0);
    const rainWords = content.rules['weather-scales'].precipitation;
    const rain = slider('Rain', 0, rainWords.length - 1, 1, 0);
    const windLevel = slider('Wind', 0, content.rules['weather-scales'].wind.length - 1, 1, 1);
    // The wind's direction (D176): a cell of its hexflower, or the scene as first drawn, blowing from the left.
    const windPick = /** @type {HTMLSelectElement} */ (
      el('select', {}, [
        el('option', { value: '' }, ['(as drawn: from the left of the view)']),
        ...content.rules.wind.cells.map((/** @type {{ from: number | null }} */ c, /** @type {number} */ i) =>
          el('option', { value: String(i) }, [c.from === null ? `cell ${i}: variable` : `cell ${i}: from ${c.from}° ${compass(c.from)}, ${windKind(i)}`]),
        ),
      ])
    );
    // The descriptions that name a sky, by season, and fog (D170).
    const named = Object.keys(content.rules.sky.descriptions);
    const weatherPick = /** @type {HTMLSelectElement} */ (
      el('select', {}, [
        el('option', { value: '' }, ['(by cloud level)']),
        el('option', { value: 'fog' }, ['Fog (a weather tagged fog)']),
        el('option', { value: 'special' }, ['Special (the magic of the land, D173)']),
        el('option', { value: 'blood' }, ['Blood moon (at full moon only, D174)']),
        el('option', { value: 'green' }, ['Green sun (summer, no cloud or rain, D175)']),
        ...SEASONS.map((season) =>
          el('optgroup', { label: season }, named.filter((k) => k.startsWith(`weather.${season}.`)).map((k) => el('option', { value: k }, [`${t(k.replace(/descriptions\.\d+$/, 'name'))}: “${t(k)}”`]))),
        ),
      ])
    );
    const from = el('span', { class: 'size' });
    const controls = el('div', { class: 'controls' }, [
      el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Spot']), pick]),
      facing.row, day.row, hour.row, moon.row,
      el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Weather']), weatherPick]),
      clouds.row, rain.row, windLevel.row,
      el('label', { class: 'control' }, [el('span', { class: 'name' }, ['Wind from']), windPick]),
      el('div', { class: 'control' }, [el('span', { class: 'name' }, ['Sky from']), from]),
    ]);
    /** A weather's value: some are ranges the game rolls in when the weather turns; the testbed takes the middle. @param {number | { min: number, max: number }} v */
    const mid = (v) => (typeof v === 'number' ? v : Math.round((v.min + v.max) / 2));
    /** The weather's own cell, for a picked description: its season, cell and values. @param {string} key */
    const cellOf = (key) => {
      const [, season, , cell] = key.split('.');
      return { season, cell: Number(cell), w: content.weather[season].weathers[Number(cell)] };
    };

    const canvas = /** @type {HTMLCanvasElement} */ (el('canvas'));
    const caption = el('span');
    const save = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Save as PNG']));
    body.append(controls, el('div', { class: 'row' }, [el('figure', {}, [canvas, el('figcaption', {}, [caption, ' ', save])])]));
    const rand = createRng(deriveSeed(seed, 'scenery'));
    const seasonAt = () => SEASONS[Math.floor(Number(day.input.value) / TIME.seasonDays) % 4];
    let painted = reedySeason(seasonAt());
    const scene = await createPondScene(canvas, () => rand.next(), painted, paintOpen);
    const fit = Math.min(640, document.documentElement.clientWidth - 32);
    scene.fit(fit, (fit * SIZE) / 320, 320);
    scenes.push(scene);

    const show = () => {
      const f = Number(facing.input.value);
      const d = Number(day.input.value);
      const h = Number(hour.input.value);
      const time = minuteOf(d, h);
      const season = reedySeason(seasonAt());
      if (season !== painted) scene.repaint((painted = season));
      const level = Number(clouds.input.value);
      const key = weatherPick.value;
      /** @type {any} */
      let weather = { ...CLEAR, clouds: level, precipitation: Number(rain.input.value), wind: Number(windLevel.input.value) };
      if (windPick.value !== '') weather = { ...weather, windFrom: windFrom(Number(windPick.value)), windKind: windKind(Number(windPick.value)) };
      if (key === 'fog') weather = { ...weather, tags: ['fog'] };
      else if (key === 'special') weather = { ...weather, sky: 'special' };
      else if (key === 'blood') weather = { ...weather, sky: 'blood' };
      else if (key === 'green') weather = { ...weather, sky: 'green' };
      else if (key) {
        const { season: ws, cell, w } = cellOf(key);
        weather = { ...weather, temperature: mid(w.temperature), description: key, season: ws, cell };
      }
      const spec = skySpec(weather, seasonAt());
      from.textContent = `${spec.from}: ${spec.patterns.join(', ') || 'clear'}`;
      scene.setWorld(momentWorld(time, { facing: f, fullMoonAt: time - Number(moon.input.value) * 1440, weather }));
      const c = clock(time);
      facing.shown.textContent = `${f}° ${compass(f)}`;
      day.shown.textContent = `${seasonAt()}, day ${(d % TIME.seasonDays) + 1}`;
      hour.shown.textContent = `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`;
      moon.shown.textContent = Number(moon.input.value) === 0 ? 'full' : `${moon.input.value} days after full`;
      clouds.shown.textContent = t(content.rules['weather-scales'].clouds[level]);
      rain.shown.textContent = t(rainWords[Number(rain.input.value)]);
      windLevel.shown.textContent = t(content.rules['weather-scales'].wind[Number(windLevel.input.value)]);
      caption.textContent = `Open water, facing ${f}° (${compass(f)}), ${seasonAt()} ${hour.shown.textContent}`;
    };
    pick.addEventListener('change', () => {
      if (pick.value !== '') facing.input.value = String(spots[Number(pick.value)].facing);
      show();
    });
    facing.input.addEventListener('input', () => {
      pick.value = '';
      show();
    });
    weatherPick.addEventListener('change', () => {
      const key = weatherPick.value;
      if (key && key !== 'fog' && key !== 'special' && key !== 'blood' && key !== 'green') {
        // To the description's season, the same day in it; its weather's rain; a cloud level its sky suits.
        const { season: ws, w } = cellOf(key);
        day.input.value = String(SEASONS.indexOf(ws) * TIME.seasonDays + (Number(day.input.value) % TIME.seasonDays));
        rain.input.value = String(mid(w.precipitation));
        windLevel.input.value = String(mid(w.wind));
        const range = content.rules.sky.descriptions[key].levels ?? {};
        const own = typeof w.clouds === 'number' ? w.clouds : (w.clouds.min ?? 0);
        clouds.input.value = String(Math.min(Math.max(own, range.min ?? 0), range.max ?? 5));
      }
      show();
    });
    for (const s of [day, hour, moon, clouds, rain, windLevel]) s.input.addEventListener('input', show);
    windPick.addEventListener('change', show);
    show();
    save.addEventListener('click', () => saveScene(scene.app, `open-${slug(caption.textContent ?? '')}-seed${seed}.png`));
  },
);

// The water devil's game (14.3, D209), playable: the open water's painting,
// the game drawn over it as in the game, and sliders for its numbers
// (FISH_BOMBS), changed as it plays. Its live scene starts only on the button,
// so opening every section doesn't take one more of the sheet's live scenes
// (docs/art.md).
section(
  'The water devil (fish-bombs)',
  'The second minigame (14.3, src/engine/minigames.js and src/scene/minigames.js), playable here on the open water: tap or click a fish to throw it back (a d20: 20 just under the devil’s line, then 19+, 18+, 17+ lower down; above his line it can’t be thrown back). Red fish count down a tap at a time first. The sliders change FISH_BOMBS as it plays; “New game” starts over with the next seed. When it feels right, “The numbers” are what to put back in FISH_BOMBS. Everything but the painting is a placeholder (CR-21). The scene starts on the button, to keep the sheet under its live scenes.',
  async (body) => {
    const startButton = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Start the testbed']));
    body.append(el('p', {}, [startButton]));
    startButton.addEventListener('click', async () => {
      startButton.remove();
      /** @param {string} name @param {keyof typeof FISH_BOMBS} key @param {number} min @param {number} max @param {number} step */
      const slider = (name, key, min, max, step) => {
        const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(FISH_BOMBS[key]) }));
        const shown = el('span', { class: 'size' }, [String(FISH_BOMBS[key])]);
        input.addEventListener('input', () => {
          /** @type {any} */ (FISH_BOMBS)[key] = Number(input.value);
          shown.textContent = input.value;
          numbers.textContent = JSON.stringify(FISH_BOMBS);
        });
        return el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), input, shown]);
      };
      const numbers = el('code', { style: 'word-break: break-all' }, [JSON.stringify(FISH_BOMBS)]);
      const controls = el('div', { class: 'controls' }, [
        slider('Gravity', 'gravity', 80, 600, 2),
        slider('Ramp', 'gravityRamp', 0, 10, 0.1),
        slider('Ramp max', 'gravityMost', 0, 400, 2),
        slider('Throw every', 'throwEvery', 0.5, 4, 0.05),
        slider('Fastest', 'throwFastest', 0.3, 2, 0.05),
        slider('In the air', 'airMost', 1, 8, 1),
        slider('One more per', 'airEvery', 4, 60, 1),
        slider('Rise least', 'riseLeast', 0, 120, 1),
        slider('Top', 'top', 0, 120, 1),
        slider('Tap margin', 'clickMargin', 0, 16, 1),
        slider('Red after', 'redAfter', 0, 30, 1),
        slider('Red chance', 'redChance', 0, 1, 0.01),
        slider('Red most', 'redMost', 0, 1, 0.01),
        slider('Bump up', 'bumpUp', 20, 300, 1),
        slider('Bump side', 'bumpPush', 0, 150, 1),
        slider('Fizzle', 'fizzle', 0, 1, 0.01),
        slider('Pause', 'pause', 0.2, 3, 0.1),
        slider('Move least', 'moveLeast', 0, 140, 1),
      ]);
      const canvas = /** @type {HTMLCanvasElement} */ (el('canvas'));
      const status = el('span');
      const again = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['New game']));
      body.append(controls, el('div', { class: 'row' }, [el('figure', {}, [canvas, el('figcaption', {}, [status, ' ', again])])]), el('p', { class: 'note' }, ['The numbers: ', numbers]));
      const rand = createRng(deriveSeed(seed, 'scenery'));
      const scene = await createPondScene(canvas, () => rand.next(), reedySeason('summer'), paintOpen);
      const fit = Math.min(640, document.documentElement.clientWidth - 32);
      scene.fit(fit, (fit * SIZE) / 320, 320);
      scene.setWorld({ facing: facingOf('lake', 'open-water'), ...NOON, season: 'summer', weather: { ...CLEAR, wind: 1 } });
      scenes.push(scene);
      const width = scene.app.renderer.width;
      const offset = Math.floor((width - SIZE) / 2);
      const layer = new Graphics();
      layer.x = offset;
      scene.app.stage.addChild(layer);
      // The open water's horizon (src/scene/reedy.js), as the game's scene.horizon() gives it.
      const HORIZON = 110;
      const walls = { left: -offset, right: width - offset };
      let game = 0;
      let run = bombStart(deriveSeed(seed, `fish-bombs-${game}`), HORIZON);
      let last = 0;
      let said = '';
      again.addEventListener('click', () => {
        game++;
        run = bombStart(deriveSeed(seed, `fish-bombs-${game}`), HORIZON);
        said = '';
      });
      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const point = { x: ((e.clientX - rect.left) / rect.width) * width - offset, y: ((e.clientY - rect.top) / rect.height) * SIZE };
        run = bombTap(run, point);
        const toss = run.fx.filter((f) => f.kind === 'toss').at(-1);
        if (toss && run.clock - toss.at < 0.01) said = `${toss.need}+: rolled ${toss.value}, ${toss.hit ? 'hit!' : 'missed'}`;
      });
      /** @param {number} now */
      const tick = (now) => {
        if (!canvas.isConnected) return;
        let left = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        while (left > 0 && !run.over) {
          run = bombStep(run, Math.min(left, 1 / 120), walls);
          left -= 1 / 120;
        }
        const shake = drawBombRun(layer, run, walls.left, walls.right);
        scene.app.stage.position.set(shake.x, shake.y);
        const state = run.over ? `${run.over === 'won' ? 'Won' : 'Lost'}: New game to play again` : run.started ? `${run.t.toFixed(1)} s played` : 'Tap to start';
        status.textContent = `${state}. Hearts: devil ${run.hearts.devil}, you ${run.hearts.player}. ${said}`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
);

// The fish race (14.4, D234), playable: its own view, drawn on a plain canvas as in the game, the
// setup an event and the page pass in as menus, and sliders for its numbers (FISH_RACE) from the
// owner's prototype, the same ranges, changed as it plays. "The numbers" are what to put back.
section(
  'The fish race (fish-race)',
  'The third minigame (14.4, src/engine/fish-race.js and src/scene/fish-race.js), ported from the owner’s prototype: press and hold on the picture (or Space) to swim fast, let go to slow down and turn tighter. The first press starts the countdown. The menus are what the event and the page set (the spot, the course, the fish, the rival, the weather, Guided minigames); a change starts a new race on the same seed. The sliders change FISH_RACE as it plays: the course’s numbers on the next course (New course), the rest at once. When it feels right, “The numbers” are what to put back in FISH_RACE. Everything but the fish is a placeholder (CR-21).',
  async (body) => {
    const startButton = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Start the testbed']));
    body.append(el('p', {}, [startButton]));
    startButton.addEventListener('click', () => {
      startButton.remove();
      const numbers = el('code', { style: 'word-break: break-all' }, [JSON.stringify(FISH_RACE)]);
      /** @param {string} name @param {keyof typeof FISH_RACE} key @param {number} min @param {number} max @param {number} step */
      const slider = (name, key, min, max, step) => {
        const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(FISH_RACE[key]) }));
        const shown = el('span', { class: 'size' }, [String(FISH_RACE[key])]);
        input.addEventListener('input', () => {
          /** @type {any} */ (FISH_RACE)[key] = Number(input.value);
          shown.textContent = input.value;
          numbers.textContent = JSON.stringify(FISH_RACE);
        });
        return el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), input, shown]);
      };
      /** @type {Record<string, any>} */
      const setup = { spot: 'reedy-shore', kind: 'run', laps: null, length: 'usual', fish: 'roach', rivalFish: null, level: 'easy', ghost: false, guide: true, weather: { wind: 2, windFrom: 270, windKind: 'steady', water: 8 } };
      /** @param {string} name @param {Record<string, any>} into @param {string} key @param {[any, string][]} choices */
      const menu = (name, into, key, choices) => {
        const select = /** @type {HTMLSelectElement} */ (el('select', {}, choices.map(([v, label]) => el('option', { value: JSON.stringify(v) }, [label]))));
        select.value = JSON.stringify(into[key]);
        select.addEventListener('change', () => {
          into[key] = JSON.parse(select.value);
          newRace();
        });
        return el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), select]);
      };
      const racers = ['roach', 'perch', 'rudd', 'common-bream', 'tench', 'bleak', 'pumpkinseed', 'grayling', 'brown-bullhead', 'ruffe', 'brown-trout'];
      const fishName = (/** @type {string} */ id) => t(`fish.${id}.name`);
      const choices = el('div', { class: 'controls' }, [
        menu('Where', setup, 'spot', Object.keys(RACE_SPOTS).map((id) => [id, id])),
        menu('Course', setup, 'kind', [[null, 'Either, by the seed'], ['loop', 'A loop'], ['run', 'A to B']]),
        menu('Laps', setup, 'laps', [[null, `Usual (${FISH_RACE.laps})`], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]),
        menu('Length', setup, 'length', [['usual', 'Usual'], ['extra long', 'Extra long']]),
        menu('Your fish', setup, 'fish', racers.map((id) => [id, fishName(id)])),
        menu('The rival', setup, 'rivalFish', [[null, 'The same as yours'], ...racers.map((id) => /** @type {[any, string]} */ ([id, fishName(id)]))]),
        menu('Rival’s level', setup, 'level', Object.keys(RACE_LEVELS).map((v) => [v, v])),
        menu('Ghost', setup, 'ghost', [[false, 'A real fish'], [true, 'A ghost']]),
        menu('Guided minigames', setup, 'guide', [[true, 'On'], [false, 'Off']]),
        menu('Wind', setup.weather, 'wind', [0, 1, 2, 3, 4, 5].map((v) => [v, String(v)])),
        menu('Wind from', setup.weather, 'windFrom', [[null, 'Variable'], ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((v) => /** @type {[any, string]} */ ([v, `${v}°`]))]),
        menu('Wind is', setup.weather, 'windKind', [['steady', 'Steady'], ['unsettled', 'Unsettled']]),
        menu('Water', setup.weather, 'water', [...Array(17).keys()].map((v) => [v, String(v)])),
      ]);
      // The prototype's Knobs panel's sliders, the same ranges.
      const controls = el('div', { class: 'controls' }, [
        slider('Laps on a loop', 'laps', 1, 5, 1),
        slider('Extra long', 'longBy', 1.2, 3, 0.1),
        slider('Loops vs. A to B', 'loopChance', 0, 1, 0.05),
        slider('Top speed', 'top', 60, 200, 1),
        slider('Drifting speed', 'crawl', 0, 60, 1),
        slider('Speeding up', 'accel', 20, 200, 1),
        slider('Slowing down', 'brake', 20, 250, 1),
        slider('Turning at top speed', 'turnFast', 0.2, 3, 0.05),
        slider('Turning when slow', 'turnSlow', 1, 12, 0.1),
        slider('How turning fades', 'turnCurve', 0.5, 4, 0.1),
        slider('Stunned after a crash', 'stun', 0, 2, 0.05),
        slider('Closest things', 'gapMin', 3, 30, 1),
        slider('Furthest things', 'gapMax', 4, 40, 1),
        slider('Clear stretches', 'calm', 0, 0.5, 0.01),
        slider('How many predators', 'predatorChance', 0, 0.3, 0.01),
        slider('Bubble vents', 'ventChance', 0, 0.3, 0.01),
        slider('Put back this far', 'respawnBack', 8, 60, 1),
        slider('Still after being eaten', 'eatenPause', 0, 4, 0.1),
        slider('Countdown', 'countdown', 0, 5, 0.5),
        slider('Wind lanes’ strength', 'windPerLevel', 0, 15, 0.5),
        slider('Wind’s sideways push', 'windCross', 0, 2, 0.05),
        slider('Warm water’s boost', 'waterPerStep', 0, 0.06, 0.005),
        slider('Speed step’s effect', 'speedPerStep', 0, 0.15, 0.01),
        slider('Predator speed’s effect', 'predatorPerStep', 0, 0.15, 0.01),
      ]);
      const view = { left: -32, right: 288 };
      const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { style: 'image-rendering: pixelated; touch-action: none; user-select: none' }));
      const scale = Math.max(1, Math.floor(Math.min(640, document.documentElement.clientWidth - 32) / (view.right - view.left)));
      canvas.style.width = `${(view.right - view.left) * scale}px`;
      canvas.style.height = `${SIZE * scale}px`;
      const status = el('span');
      const again = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['New course']));
      const retry = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Same course again']));
      body.append(choices, controls, el('div', { class: 'row' }, [el('figure', {}, [canvas, el('figcaption', {}, [status, ' ', again, ' ', retry])])]), el('p', { class: 'note' }, ['The numbers: ', numbers]));
      let raceSeed = deriveSeed(seed, 'fish-race-0');
      let games = 0;
      /** @type {any} */
      let run = null;
      let last = 0;
      const newRace = () => {
        run = raceStart(raceSeed, view, setup);
      };
      newRace();
      again.addEventListener('click', () => {
        raceSeed = deriveSeed(seed, `fish-race-${++games}`);
        newRace();
      });
      retry.addEventListener('click', newRace);
      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        if (!run.over) run = raceTap(run, null);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => (run = raceRelease(run)));
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' || e.repeat || !canvas.isConnected || !canvas.matches(':hover')) return;
        e.preventDefault();
        if (!run.over) run = raceTap(run, null);
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') run = raceRelease(run);
      });
      /** @param {number} now */
      const tick = (now) => {
        if (!canvas.isConnected) return;
        let left = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        while (left > 0 && !run.over) {
          run = raceStep(run, Math.min(left, 1 / 120), view);
          left -= 1 / 120;
        }
        drawRaceFrame(canvas, run, view);
        const C = raceCourse(run);
        const where = C.loop ? `lap ${Math.min(run.laps, run.me.lap + 1)} of ${run.laps}` : `${Math.round(Math.min(1, run.me.prog / (C.finish * C.pt)) * 100)}% of the way`;
        const state = run.over ? `${run.over === 'won' ? 'Won' : 'Lost'} in ${run.t.toFixed(2)} s` : run.racing ? `${run.t.toFixed(1)} s, ${where}` : run.started ? 'Get ready…' : 'Press to start';
        status.textContent = `${state}. Crashes ${run.me.hits}, eaten ${run.me.deaths}. Seed ${raceSeed}.`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
);

// The old cat's petting (8.9, D252), playable: the hearth and the cat drawn on a plain canvas as in the game, and
// sliders for its numbers (CAT_PETTING) from the owner's prototype, the same ranges, changed as it plays.
section(
  'The old cat (cat-petting)',
  'The fourth minigame (8.9, src/engine/cat-petting.js and src/scene/cat-petting.js), ported from the owner’s prototype: hold and drag on the picture to pet the old cat, scritches back and forth on the cheeks, chin and behind the ears, long slow strokes along the back with the fur, circles on the belly where it shows. About 20 s of good petting fills the hidden meter (the buff, Warm and Calm). Leave ends the visit; New visit starts another with the next seed (another pose). Show spots draws where petting counts. The sliders change CAT_PETTING as it plays; “The numbers” are what to put back. The cat, the hearth and the hand are a first draft drawn as code (CR-21).',
  async (body) => {
    const startButton = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Start the testbed']));
    body.append(el('p', {}, [startButton]));
    startButton.addEventListener('click', () => {
      startButton.remove();
      const numbers = el('code', { style: 'word-break: break-all' }, [JSON.stringify(CAT_PETTING)]);
      /** @param {string} name @param {keyof typeof CAT_PETTING} key @param {number} min @param {number} max @param {number} step */
      const slider = (name, key, min, max, step) => {
        const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(CAT_PETTING[key]) }));
        const shown = el('span', { class: 'size' }, [String(CAT_PETTING[key])]);
        input.addEventListener('input', () => {
          /** @type {any} */ (CAT_PETTING)[key] = Number(input.value);
          shown.textContent = input.value;
          numbers.textContent = JSON.stringify(CAT_PETTING);
        });
        return el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), input, shown]);
      };
      // The prototype's Knobs panel's sliders, the same ranges.
      const controls = el('div', { class: 'controls' }, [
        slider('Seconds to fill', 'fill', 3, 60, 1),
        slider('Grace after a good move', 'grace', 0, 1, 0.05),
        slider('Fat fingers', 'margin', 0, 16, 1),
        slider('Reach either side of a stroke', 'reach', 0.5, 3, 0.1),
        slider('Slowest stroke', 'strokeMin', 0, 60, 1),
        slider('Fastest stroke', 'strokeMax', 40, 600, 5),
        slider('Along the fur', 'strokeAlign', 0, 1, 0.05),
        slider('Stroke length', 'strokeLen', 0, 40, 1),
        slider('Scritch size', 'scritchAmp', 1, 10, 1),
        slider('Scritch turns', 'scritchTurns', 1, 8, 1),
        slider('Scritch window', 'scritchWindow', 0.3, 3, 0.1),
        slider('Circle turn', 'circleTurn', 1, 12, 0.5),
        slider('Circle window', 'circleWindow', 0.3, 3, 0.1),
        slider('Purrs', 'purrChance', 0, 3, 0.1),
        slider('Between lines', 'chatterGap', 0.5, 5, 0.1),
        slider('Meh after', 'mehAfter', 0.5, 5, 0.1),
        slider('Mehs', 'mehChance', 0, 2, 0.05),
        slider('Z z z after', 'zzzAfter', 1, 15, 0.5),
        slider('Z z z every', 'zzzEvery', 1, 10, 0.5),
        slider('Pleased for', 'pleased', 0.2, 3, 0.1),
        slider('A breath', 'breath', 1, 6, 0.1),
      ]);
      const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { width: String(SIZE), height: String(SIZE), style: 'image-rendering: pixelated; touch-action: none; user-select: none; cursor: none' }));
      const scale = Math.max(1, Math.floor(Math.min(640, document.documentElement.clientWidth - 32) / SIZE));
      canvas.style.width = canvas.style.height = `${SIZE * scale}px`;
      const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
      ctx.imageSmoothingEnabled = false;
      const px = canvasPx(ctx);
      const status = el('span');
      const button = (/** @type {string} */ label) => /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, [label]));
      const again = button('New visit');
      const leave = button('Leave');
      const light = button('Day');
      const spots = button('Show spots');
      body.append(controls, el('div', { class: 'row' }, [el('figure', {}, [canvas, el('figcaption', {}, [status, ' ', leave, ' ', again, ' ', light, ' ', spots])])]), el('p', { class: 'note' }, ['The numbers: ', numbers]));
      let visits = 0;
      /** @type {'day' | 'night'} */
      let lighting = 'night';
      let showSpots = false;
      let catSeed = deriveSeed(seed, 'cat-petting-0');
      let run = catStart(catSeed, lighting);
      const sceneryRand = createRng(deriveSeed(seed, 'scenery'));
      let last = 0;
      const toPlay = (/** @type {PointerEvent} */ e) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
      };
      again.addEventListener('click', () => {
        catSeed = deriveSeed(seed, `cat-petting-${++visits}`);
        run = catStart(catSeed, lighting);
      });
      leave.addEventListener('click', () => (run = catLeave(run)));
      light.addEventListener('click', () => {
        lighting = lighting === 'day' ? 'night' : 'day';
        light.textContent = lighting === 'day' ? 'Night' : 'Day';
        run = { ...run, lighting };
      });
      spots.addEventListener('click', () => {
        showSpots = !showSpots;
        spots.textContent = showSpots ? 'Hide spots' : 'Show spots';
      });
      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        run = catPress(run, toPlay(e));
      });
      canvas.addEventListener('pointermove', (e) => (run = catMove(run, toPlay(e), e.buttons > 0 || e.pointerType === 'touch')));
      for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => (run = catRelease(run)));
      canvas.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') run = { ...catRelease(run), hand: { ...run.hand, seen: false, down: false } };
      });
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' || !canvas.isConnected || !canvas.matches(':hover')) return;
        e.preventDefault();
        run = catTap(run);
      });
      /** @param {number} now */
      const tick = (now) => {
        if (!canvas.isConnected) return;
        let left = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        while (left > 0 && !run.over) {
          run = catStep(run, Math.min(left, 1 / 120));
          left -= 1 / 120;
        }
        ctx.clearRect(0, 0, SIZE, SIZE);
        drawHearth(ctx, px, lighting, now / 1000);
        drawCatRun(px, () => sceneryRand.next(), run, { spots: showSpots });
        const pose = CAT_POSES[run.pose].id;
        const state = run.over ? `${run.over === 'won' ? 'Left warm and calm' : 'Left before the meter filled'}` : run.started ? `Meter ${run.meter.toFixed(1)} of ${CAT_PETTING.fill} s${run.buffed ? ', the buff given' : ''}` : 'Waiting for a touch';
        status.textContent = `Pose: ${pose}. ${state}. Seed ${catSeed}.`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
);

// The swamp (D158), painted the same way from the owner's eight photos: one
// live scene, to see it move, and each season as a still picture, so the
// sheet stays under its limit of live scenes (docs/art.md).
section(
  'The swamp',
  'Painted as code from the owner’s photos (docs/design/swamp/, notes.md there says what each gives): a beech wood standing in dark water, the trees on gnarly roots, moss, a burl, weed and pale floating rafts, tussocks, a grass bed and a little island. The owner chose the third of three trial compositions, with the second’s big mossy tree. The live scene moves: the water shimmers, rings spread now and then (all over, in rain), the mists drift, gusts push the sedge. The seasons below are stills.',
  async (swamp) => {
    const swampLive = el('div', { class: 'row' });
    const swampSeasons = el('div', { class: 'row' });
    swamp.append(swampLive, el('h3', {}, ['The four seasons']), swampSeasons);
    await pondCard(swampLive, 'Swamp in spring, breezy', { ...NOON, weather: { ...CLEAR, wind: 2 } }, 640, 320, 'spring', paintSwamp);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      const rand = createRng(deriveSeed(seed, 'scenery'));
      stillCard(swampSeasons, `Swamp in ${season}`, swampStill(() => rand.next(), season), `swamp-${season}-seed${seed}.png`);
    }
    // Under its water (D159): what Look Underwater and the dive show here.
    const under = el('div', { class: 'row' });
    swamp.append(el('h3', {}, ['Under the water (src/scene/swamp-under.js): the branch from the owner’s photo close up, the beech foot from photo 3 far behind']), under);
    const rand = createRng(deriveSeed(seed, 'scenery'));
    stillCard(under, 'Under the swamp', swampUnderStill(() => rand.next()), `swamp-under-seed${seed}.png`);
  },
);

/** @param {number} now */
function frame(now) {
  for (const s of scenes) s.update(WAITING, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- Sprites, enlarged ----------

/**
 * A sprite at its real size and enlarged with its pixel grid, on a backing
 * colour like the one it's seen on.
 * @param {HTMLElement} parent
 * @param {string} name  As `node tools/sprite-png.mjs list` names it.
 * @param {HTMLCanvasElement} art
 * @param {string} backing
 */
function spriteCard(parent, name, art, backing) {
  const zoom = Math.max(4, Math.min(12, Math.floor(160 / Math.max(art.width, art.height))));
  const big = /** @type {HTMLCanvasElement} */ (el('canvas'));
  big.width = art.width * zoom + 1;
  big.height = art.height * zoom + 1;
  const ctx = /** @type {CanvasRenderingContext2D} */ (big.getContext('2d'));
  ctx.fillStyle = backing;
  ctx.fillRect(0, 0, big.width, big.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, 0, 0, art.width * zoom, art.height * zoom);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let x = 0; x <= art.width; x++) ctx.fillRect(x * zoom, 0, 1, big.height);
  for (let y = 0; y <= art.height; y++) ctx.fillRect(0, y * zoom, big.width, 1);
  const small = /** @type {HTMLCanvasElement} */ (el('canvas', { class: 'actual', style: `background:${backing}` }));
  small.width = art.width;
  small.height = art.height;
  /** @type {CanvasRenderingContext2D} */ (small.getContext('2d')).drawImage(art, 0, 0);
  parent.append(
    el('figure', { class: 'sprite' }, [big, el('figcaption', {}, [small, ` ${name} `, el('span', { class: 'size' }, [`${art.width}×${art.height}`])])]),
  );
}

section(
  'Scene sprites',
  'Enlarged, with the real size beside the name. Export one to draw on: node tools/sprite-png.mjs export <name>.',
  (body) => {
    const sceneSprites = el('div', { class: 'row sprites' });
    body.append(sceneSprites);
    const water = PALETTE.waterMid;
    spriteCard(sceneSprites, 'bobber', paintGrid(BOBBER), water);
    spriteCard(sceneSprites, 'bobber, bitten', paintGrid(BOBBER_DIPPED), water);
    spriteCard(sceneSprites, 'bobber-far', paintGrid(BOBBER_FAR), PALETTE.waterFar);
    SPLASH.forEach((rows, i) => spriteCard(sceneSprites, `splash-${i + 1}`, paintGrid(rows), water));
    for (const [band, frames] of Object.entries(WAVES)) {
      const backing = band === 'far' ? PALETTE.waterFar : band === 'mid' ? PALETTE.waterMid : PALETTE.waterNear;
      frames.forEach((rows, i) => spriteCard(sceneSprites, `wave-${band}-${i + 1}`, paintGrid(rows), backing));
    }
  },
);

// ---------- The desk's dice (D99) ----------

/**
 * Dice landed as the game throws them, the player's below and the fish's above, enlarged in whole steps.
 * @param {HTMLElement} parent @param {string} caption
 * @param {{ value: number, kept: boolean, crit?: boolean, fish?: boolean }[]} values
 */
function diceCard(parent, caption, values) {
  const W = 128;
  const H = 128;
  const dice = createDice(() => {}, mulberry32(seed));
  dice.setSize(W, H);
  const now = performance.now();
  // Long since thrown: still, on the numbers given.
  dice.roll(values, { x: W / 2, y: 96 }, now - 1e5, { x: W / 2, y: 32 }, { stay: true });
  dice.update(now);
  const zoom = 3;
  const big = /** @type {HTMLCanvasElement} */ (el('canvas', { width: String(W * zoom), height: String(H * zoom) }));
  const ctx = /** @type {CanvasRenderingContext2D} */ (big.getContext('2d'));
  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(0, 0, big.width, big.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(dice.canvas(), 0, 0, W * zoom, H * zoom);
  dice.destroy();
  parent.append(el('figure', { class: 'dice' }, [big, el('figcaption', {}, [caption])]));
}

section(
  "The desk's dice",
  "Landed, three times their size: the player's d20 below and the fish's above, as in the game and the dive (D202). A natural 20 is gold on the player's die and red on the fish's.",
  (body) => {
    const row = el('div', { class: 'row' });
    body.append(row);
    diceCard(row, 'A natural 20 on both', [
      { value: 20, kept: true, crit: true },
      { value: 20, kept: true, crit: true, fish: true },
    ]);
    diceCard(row, 'Plain rolls', [
      { value: 13, kept: true },
      { value: 7, kept: true, fish: true },
    ]);
    diceCard(row, 'Advantage: a 20 kept, a 4 that did not count', [
      { value: 4, kept: false },
      { value: 20, kept: true, crit: true },
    ]);
  },
);

section(
  'Icons',
  '32×32, on the page rather than the scene (D98). The first ones were drawn at 16 and show doubled until redrawn. Export one to mark up: npm run sprite export icon-fish-carp.',
  (body) => {
    const icons = el('div', { class: 'row sprites' });
    body.append(icons);
    for (const name of Object.keys(ICONS)) spriteCard(icons, `icon-${name.replace('/', '-')}`, paintIcon(name), '#14232b');
  },
);

// ---------- Faces (8.13) ----------

section(
  'Faces: thirty at once',
  'Thirty people rolled from parts (D187), each with the name they would have, to see how many look like twins. ' +
    'Every part is a placeholder shape until CR-19. "The town" rolls peoples as strangers come (mostly human, D188); ' +
    'the others roll one people only. Then the named townsfolk, rolled from their ids.',
  (body) => {
    let first = seed;
    let mix = 'town';
    const grid = el('div', { class: 'row faces' });
    const seedLabel = el('span', { class: 'size' });
    const draw = () => {
      seedLabel.textContent = `seeds ${first * 100}…${first * 100 + 29}`;
      grid.replaceChildren(
        ...Array.from({ length: 30 }, (_, n) => {
          const person = rollPerson(first * 100 + n, mix === 'town' ? {} : { people: /** @type {any} */ (mix) });
          return faceCard(person);
        }),
      );
    };
    const reroll = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, ['Roll thirty more']));
    reroll.addEventListener('click', () => {
      first++;
      draw();
    });
    const pick = /** @type {HTMLSelectElement} */ (
      el('select', {}, [el('option', { value: 'town' }, ['The town']), ...PEOPLES.map((p) => el('option', { value: p }, [p]))])
    );
    pick.addEventListener('change', () => {
      mix = pick.value;
      draw();
    });
    body.append(el('p', {}, [pick, ' ', reroll, ' ', seedLabel]), grid);
    draw();
    body.append(el('h3', {}, ['The named townsfolk (content/people/)']), el('div', { class: 'row faces' }, Object.keys(content.people).map((id) => faceCard(townsperson(id)))));
  },
);

// ---------- The inn, day by day (D242, D254) ----------

section(
  'The inn, day by day',
  'The world sim’s first deliverable as a dice mock (D242): each day, from sunrise to the next sunrise (D241), the people ' +
    'about are tended (D254: the locals stay for years, a newcomer replacing one who moves away; a few travellers arrive, more on the tax rounds, a face met before now and then, and lodge a few nights; the dwarves’ caravan is a sim of its own, in the next section, and doesn’t come here) ' +
    'and every traveller lodging is in from the afternoon through the night, each local by their kind’s chance, in a mood rolled for the visit, the Onion Grandma every day and a few other regulars by chance; a d12 for the ' +
    'part of the day each walks in, a d4 parts for how long they stay, out by dawn at the latest. Each guest is rolled ' +
    'whole by the NPC generator (D240: group, home, traits, mood, goals), and what changes is remembered from the first day on (D243): visits, when first seen, standing with the player. In the game it is rolled at each sunrise from a stream of its own and listed at the inn’s big table (D248, D253); the dice here are the ' +
    'sheet’s own, seeded by the day.',
  (body) => {
    let day = 0;
    const out = el('div');
    const label = el('span', { class: 'size' });
    const draw = () => {
      const noon = day * 24 * 60 + 12 * 60;
      const c = clock(noon);
      label.textContent = `${whenWords(noon).day}, from sunrise to the next (D241)`;
      // The people about tended and the day rolled, from the first day to this one, as the game does (D243, D254).
      let folk = firstFolk(seed, 12 * 60);
      /** @type {import('./engine/inn.js').Memories} */
      let memories = {};
      /** @type {import('./engine/inn.js').InnDay} */
      let inn = { from: 0, to: 0, visits: [] };
      for (let d = 0; d <= day; d++) {
        const dice = diceFor(createRng(deriveSeed(seed, `art/inn/${d}`)));
        const noonOf = d * 24 * 60 + 12 * 60;
        folk = tendPeople(folk, noonOf, dice);
        inn = rollInnDay(noonOf, dice, folk);
        memories = remember(forget(memories, folk), inn);
      }
      /** @type {Record<string, number>} */
      const groups = {};
      for (const f of folk.faces) groups[f.group] = (groups[f.group] ?? 0) + 1;
      const lodgers = folk.faces.filter((f) => f.nights !== undefined).length;
      const back = inn.visits.filter((v) => v.guest && (memories[memoryKey(v)]?.visits ?? 0) > 1).length;
      // As the time and weather panel words it (D244).
      const when = (/** @type {number} */ m) => {
        const w = whenWords(m);
        return `${w.day}, ${w.time}`;
      };
      const parts = dayParts(noon).map((s) => {
        const names = inn.visits.filter((v) => v.arrive < s.to && v.leave > s.from).map((v) => personName(visitor(seed, v, memories)));
        return el('li', {}, [el('b', {}, [when(s.from)]), ': ', names.length ? names.join(', ') : el('span', { class: 'size' }, ['empty'])]);
      });
      out.replaceChildren(
        el('h3', {}, ['The people about (D254)']),
        el('p', { class: 'size' }, [
          `${folk.faces.length - lodgers} locals and ${lodgers} travellers lodging: ${Object.entries(groups).map(([g, n]) => `${g} ${n}`).join(', ')}; ${folk.away.length} gone home who may come back; ` +
            `${folk.next - 1} faces so far. ${inn.visits.filter((v) => v.guest).length} guests today, ${back} of them seen before.`,
        ]),
        el('h3', {}, ['Who is in, part by part (in at any time during it)']),
        el('ul', {}, parts),
        el('h3', {}, ['The visits']),
        el('div', { class: 'row faces' }, inn.visits.map((v) => {
          const p = visitor(seed, v, memories);
          const m = memories[memoryKey(v)];
          const card = faceCard(p);
          card.querySelector('figcaption')?.append(
            el('br'),
            el('span', { class: 'size' }, [
              `${v.id ? 'named' : `guest ${v.guest}`}, ${p.group} from ${p.home}${p.ring ? ` (ring ${p.ring})` : ''}`,
              el('br'),
              `in ${when(v.arrive)}, out ${when(v.leave)}`,
              el('br'),
              `${p.traits.join(', ')}; ${p.mood}`,
              el('br'),
              `here to ${p.goals.visit}; in life: ${p.goals.life}`,
              el('br'),
              `visit ${m.visits}, first seen ${when(m.first)}; ${standingWithPlayer(m)} with the player`,
              el('br'),
              `age ${c.year - p.born}${p.land ? ', owns land' : ''}${p.yearsByLake ? `, ${p.yearsByLake} years by the lake` : ''}`,
              ...(p.relationships?.some((r) => r.group === p.group) ? [el('br'), `odd one out: ${p.relationships.find((r) => r.group === p.group)?.standing} with their own`] : []),
            ]),
          );
          return card;
        })),
      );
    };
    const step = (/** @type {number} */ by, /** @type {string} */ text) => {
      const b = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, [text]));
      b.addEventListener('click', () => {
        day = Math.max(0, day + by);
        draw();
      });
      return b;
    };
    body.append(el('p', {}, [step(-28, 'Season before'), ' ', step(-1, 'Day before'), ' ', step(1, 'Next day'), ' ', step(28, 'Next season'), ' ', label]), out);
    draw();
  },
);

// ---------- The dwarves' caravan (8.44, D272) ----------

section(
  'The dwarves’ caravan, a year by seed',
  'The caravan as a sim of its own (D272, src/engine/caravan.js): twice a year it leaves Ferrstad (spring on day d4; autumn after Ferrstad’s harvest, later after a wet summer) and its arrival falls out of the road: five days to the town, two nights at the inn, four days to the City, two days there, four back, one night at the inn, five home. The town’s weather stands in for the road’s, day by day: a heavy day (intense rain, a storm, snow) costs half a day, rounded up at the leg’s end; a leg with two rainy days sours the mood. Late, the City stay shrinks first, then the town’s first stay loses a night; the return night is always kept. Its mood, 1 to 5, is worked out at each arrival in town, with its reasons; what it brings to the pot is rolled then. Here its world runs on its own (the weather, the farms’ harvest, the City’s and Ferrstad’s moods), from the start of spring of year 1 on the sheet’s seed (#seed=N), each from its own stream, as in a game; `npm run sim caravan` runs many years. The days’ strip: · dry, r rainy, H heavy; the road’s days in capitals.',
  (body) => {
    let year = 1;
    /** @type {{ j: import('./engine/caravan.js').Journey, c: import('./engine/caravan.js').Caravan }[]} */
    let journeys = [];
    let ran = 0;
    const out = el('div');
    const label = el('span', { class: 'size' });
    const when = (/** @type {number} */ d) => {
      const c = clock(d * 24 * 60);
      return `${c.season} ${c.day}`;
    };
    const draw = () => {
      if (year > ran) {
        journeys = [];
        runCaravan(seed, 112 * year, { home: (j, w) => journeys.push({ j: structuredClone(j), c: structuredClone(/** @type {import('./engine/caravan.js').Caravan} */ (w.caravan)) }) });
        ran = year;
      }
      label.textContent = `year ${year}, seed ${seed}`;
      const these = journeys.filter((x) => x.j.year === year);
      out.replaceChildren(
        ...these.flatMap(({ j, c }) => {
          const strip = [];
          for (let d = j.leave - 2; d <= /** @type {number} */ (j.home); d++) {
            const k = dayClass(c, d);
            const mark = k === 'heavy' ? 'H' : k === 'rain' ? 'r' : '·';
            const where = (j.out && d >= j.out.arrive && d < j.out.arrive + j.out.nights) || (j.back && d >= j.back.arrive && d < j.back.arrive + j.back.nights) ? 'inn' : j.city && d >= j.city.arrive && d < j.city.arrive + j.city.days ? 'city' : d < j.leave ? 'home' : 'road';
            strip.push(where === 'road' ? mark.toUpperCase() : where === 'inn' ? `[${mark}]` : where === 'city' ? `{${mark}}` : mark);
          }
          const stop = (/** @type {import('./engine/caravan.js').Stop | undefined} */ s, /** @type {string} */ way) =>
            s
              ? el('li', {}, [
                  el('b', {}, [`${way}: ${when(s.arrive)}`]),
                  `, ${s.nights} night${s.nights > 1 ? 's' : ''}${s.late ? `, ${s.late} day${s.late > 1 ? 's' : ''} late` : ', on time'}${s.grim ? ', not home before winter' : ''}; mood ${s.mood} (${s.reasons.join(', ') || 'nothing moved it'}); brings ${s.brings.join(', ') || 'nothing'}`,
                ])
              : el('li', {}, [`${way}: not yet`]);
          return [
            el('h3', {}, [`${j.season === 'spring' ? 'Spring' : 'Autumn'}: ${j.size} dwarves, ${j.season === 'autumn' ? 'Ferrstad’s harvest' : 'the goods'} ${j.grade}, Ferrstad ${j.ferrstad}`]),
            el('ul', {}, [
              el('li', {}, [`leaves Ferrstad ${when(j.leave)} (planned: town ${when(j.plan.town)}, back ${when(j.plan.back)}, home ${when(j.plan.home)})`]),
              el('li', {}, [j.accident ? `accident on leg ${j.accident.leg}: ${j.accident.clean ? 'bandits, beaten off clean' : `${j.accident.kind}, ${j.accident.halves / 2} days lost`}` : 'no accident']),
              stop(j.out, 'into town'),
              el('li', {}, [j.city ? `the City ${when(j.city.arrive)}, ${j.city.days} day${j.city.days > 1 ? 's' : ''}` : 'the City: not yet']),
              stop(j.back, 'back in town'),
              el('li', {}, [`home ${when(/** @type {number} */ (j.home))}; bought at the inn ${j.bought !== undefined ? when(j.bought) : '—'}`]),
              el('li', { class: 'size' }, [el('code', {}, [strip.join(' ')])]),
            ]),
          ];
        }),
      );
    };
    const step = (/** @type {number} */ by, /** @type {string} */ text) => {
      const b = /** @type {HTMLButtonElement} */ (el('button', { type: 'button', class: 'save' }, [text]));
      b.addEventListener('click', () => {
        year = Math.max(1, Math.min(20, year + by));
        draw();
      });
      return b;
    };
    body.append(el('p', {}, [step(-1, 'Year before'), ' ', step(1, 'Next year'), ' ', label]), out);
    draw();
  },
);

// ---------- The grain trade (8.45, D273) ----------

section(
  'The grain trade, years by seed',
  'The Breadbasket’s harvest and the tariffs (8.45, D273): Ferrstad can’t feed itself, so the dwarves buy the Breadbasket’s grain. Its harvest is graded with the town’s farms, late in summer, on a 2d6 of its own nudged by the town’s year (+1 with more of the town’s rings exceptional than bad, −1 with more bad; the same sky a day later). A bad year makes tariff trouble likelier at the City’s and Ferrstad’s weekly rolls (one more Calm face turns Tense over the tariffs, and the tariffs weigh three times as much among the Tense reasons); an exceptional year halves their weight; still a roll. Here the caravan’s world runs on its own from the start of spring of year 1 on the sheet’s seed (#seed=N), as in the caravan’s testbed above; each year runs from one grading to the next (year 1 starts good, before any grading). Per place: the days Tense over the tariffs, and Tense at all. `npm run sim caravan` runs many years.',
  (body) => {
    const YEARS = 12;
    const out = el('div');
    const draw = () => {
      /** @type {{ year: number, grade: string, rings: string, days: number, city: number, ferrstad: number, cityTense: number, ferrstadTense: number }[]} */
      const rows = [{ year: 1, grade: 'good (before any grading)', rings: '—', days: 0, city: 0, ferrstad: 0, cityTense: 0, ferrstadTense: 0 }];
      const tariffs = 'ferrstad-tariffs';
      runCaravan(seed, 112 * YEARS, {
        graded: (g, w) => rows.push({ year: clock(w.time).year, grade: g, rings: Object.values(w.harvest?.grades ?? {}).map((x) => x[0]).join(''), days: 0, city: 0, ferrstad: 0, cityTense: 0, ferrstadTense: 0 }),
        day: (w) => {
          const r = rows[rows.length - 1];
          r.days++;
          for (const place of /** @type {const} */ (['city', 'ferrstad'])) {
            const m = cityMood(w, place);
            if (m.mood === 'tense') r[`${place}Tense`]++;
            if (m.mood === 'tense' && m.reason === tariffs) r[place]++;
          }
        },
      });
      out.replaceChildren(
        el('ul', {}, rows.map((r) =>
          el('li', {}, [
            el('b', {}, [`from summer ${r.year === 1 && r.rings === '—' ? 'of year 1, the start' : `of year ${r.year}`}: the Breadbasket ${r.grade}`]),
            r.rings === '—' ? '' : ` (the town’s rings ${r.rings}: b bad, g good, e exceptional)`,
            `; over ${r.days} days the City Tense over the tariffs ${r.city} (Tense ${r.cityTense}), Ferrstad ${r.ferrstad} (Tense ${r.ferrstadTense})`,
          ]),
        )),
      );
    };
    body.append(el('p', { class: 'size' }, [`${YEARS} years, seed ${seed}`]), out);
    draw();
  },
);

// ---------- The inn's crowd (8.34, D256) ----------

section(
  'The inn’s crowd',
  'Who is in the inn at an hour of a day, as the game has it (src/engine/crowd.js, D256): a new game on this seed, its people tended and its days rolled sunrise by sunrise from its own inn stream (D248, D254), and the room drawn as the game draws it: the main room and the big table from the player’s seat (D253), on their block-outs. The named people stand at their own places while the list has them in (the Drunk late in the day, the Onion Grandma by the hearth); the crowd take places as they walk in and keep them till they go, mostly at the big table, the rest by what they came for, about six figures at most; anyone past that is in the list only until a place frees, and takes the next that does (8.41). A guest’s clothes are their group’s tint, their skin and hair their own. Placeholders until CR-5 and 8.14. Move the day and the hour to watch them come and go; “Places” outlines every place.',
  (body) => {
    const start = newGame({ seed, character: { name: 'Art', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0, look: /** @type {any} */ ({ people: 'human' }) } });
    /** The game's state at the sunrise of each day, the inn tended and rolled day by day. @type {import('./engine/state.js').GameState[]} */
    const days = [{ ...start, location: 'town', spot: 'inn', flags: { ...start.flags, 'met-innkeeper': true } }];
    const dayState = (/** @type {number} */ d) => {
      while (days.length <= d) {
        const prev = days[days.length - 1];
        const next = structuredClone(prev);
        // Just past the next sunrise, from the day before's own end: sunrise moves with the season, so a whole day's
        // minutes from the first sunrise could fall short of it.
        next.time = /** @type {any} */ (dayParts(prev.time).at(-1)).to + 1;
        const { dice, commit } = diceFrom(next);
        stepInn(next, dice.inn);
        next.streams = commit();
        days.push(next);
      }
      return days[d];
    };
    const sliders = el('p');
    const slider = (/** @type {string} */ name, /** @type {number} */ max, /** @type {number} */ step, /** @type {number} */ value) => {
      const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: '0', max: String(max), step: String(step), value: String(value) }));
      input.addEventListener('input', draw);
      sliders.append(el('label', {}, [`${name} `, input]), ' ');
      return input;
    };
    const day = slider('Day', 111, 1, 0);
    const hour = slider('Hours after sunrise', 23.5, 0.5, 12);
    const outline = /** @type {HTMLInputElement} */ (el('input', { type: 'checkbox' }));
    outline.addEventListener('change', draw);
    sliders.append(el('label', {}, [outline, ' Places']));
    const label = el('p', { class: 'size' });
    const views = /** @type {const} */ (['inn', 'inn-table']).map((spot) => {
      const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { width: String(SIZE), height: String(SIZE) }));
      canvas.style.width = canvas.style.height = `${SIZE * 2}px`;
      return { spot, canvas };
    });
    const list = el('div');
    body.append(sliders, label, el('div', { class: 'row' }, views.map((v) => el('figure', {}, [v.canvas, el('figcaption', {}, [v.spot === 'inn' ? 'The main room' : 'The big table'])]))), list);
    function draw() {
      const base = dayState(Number(day.value));
      const s = { ...base, time: dayParts(base.time)[0].from + Math.round(Number(hour.value) * 60) };
      const night = ['evening', 'night'].includes(clock(s.time).partOfDay);
      const w = whenWords(s.time);
      label.textContent = `${w.day}, ${w.time} (${clock(s.time).partOfDay})`;
      for (const v of views) {
        const here = { ...s, spot: v.spot };
        const ctx = /** @type {CanvasRenderingContext2D} */ (v.canvas.getContext('2d'));
        const g = canvasGraphics(ctx);
        const b = v.spot === 'inn' ? INN : INN_TABLE;
        g.rect(0, 0, SIZE, SIZE).fill(b.room.left);
        drawBlockout(/** @type {any} */ (g), b, 0);
        if (night) g.rect(0, 0, SIZE, SIZE).fill({ color: '#0a0610', alpha: 0.35 });
        drawHotspots(/** @type {any} */ (g), hotspotsHere(here).map(artHotspot), 0, night);
        if (outline.checked) {
          ctx.strokeStyle = '#ff00ff';
          for (const p of PLACES) {
            const box = p[v.spot === 'inn' ? 'inn' : 'table'];
            if (box) ctx.strokeRect(box[0] + 0.5, box[1] + 0.5, box[2] - 1, box[3] - 1);
          }
        }
      }
      const seating = seatDay(s);
      list.replaceChildren(
        el('h3', {}, ['Who is in now, as the Who list shows them']),
        el('ul', {}, whoIsIn(s).map((v) => {
          const p = visitor(seed, v, s.inn?.memories);
          const place = v.id && !seating.has(memoryKey(v)) ? 'their own place' : placeAt(seating, memoryKey(v), s.time) ?? 'the list only';
          return el('li', {}, [`${t('person.fullName', { name: t(p.name), surname: p.surname ? t(p.surname) : '' }).trim()} <${jobOf(p)}>, ${p.group}, ${p.mood}, here to ${p.goals.visit}: ${place}`]);
        })),
      );
    }
    draw();
  },
);

/**
 * A hotspot in the colours the game gives it (viewHotspot, src/ui/places.js): a figure's townsperson's, or a guest's
 * own skin and hair with their group's tint (8.34).
 * @param {import('./engine/hotspots.js').Hotspot} h
 */
function artHotspot(h) {
  const look = h.person && content.people[h.person] ? faceColours(townsperson(h.person)) : h.look ? faceColours(/** @type {any} */ (h.look)) : null;
  return { ...h, shape: h.shape ?? 'rect', ...(look ? { skin: look.skin, hair: look.hair, clothes: h.look ? h.colour : look.clothes } : {}) };
}

/**
 * Pixi's Graphics calls the block-outs and hotspots make, drawn on a 2D canvas instead, for a still on the sheet.
 * @param {CanvasRenderingContext2D} ctx
 */
function canvasGraphics(ctx) {
  /** @type {Path2D} */
  let path = new Path2D();
  const g = {
    /** @param {number[]} p */
    poly(p) {
      path = new Path2D();
      path.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
      path.closePath();
      return g;
    },
    /** @param {number} x @param {number} y @param {number} w @param {number} h */
    rect(x, y, w, h) {
      path = new Path2D();
      path.rect(x, y, w, h);
      return g;
    },
    /** @param {number} x @param {number} y @param {number} r */
    circle(x, y, r) {
      path = new Path2D();
      path.arc(x, y, r, 0, Math.PI * 2);
      return g;
    },
    /** @param {number} x @param {number} y @param {number} rx @param {number} ry */
    ellipse(x, y, rx, ry) {
      path = new Path2D();
      path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      return g;
    },
    /** @param {string | { color: string, alpha?: number }} c */
    fill(c) {
      ctx.globalAlpha = typeof c === 'string' ? 1 : c.alpha ?? 1;
      ctx.fillStyle = typeof c === 'string' ? c : c.color;
      ctx.fill(path);
      ctx.globalAlpha = 1;
      return g;
    },
  };
  return g;
}

/**
 * One face at twice its size, its name under it, and its people and name list in grey.
 * @param {import('./engine/people.js').Person} person
 */
function faceCard(person) {
  const canvas = paintFace(person);
  canvas.style.width = canvas.style.height = '128px';
  canvas.style.borderRadius = '50%';
  canvas.style.background = '#22343c';
  return el('figure', { class: 'face' }, [canvas, el('figcaption', {}, [personName(person), el('br'), el('span', { class: 'size' }, [`${person.people}, ${person.sex}`])])]);
}

// ---------- The stew's pot (8.37, D258) ----------

section(
  'The stew’s pot',
  'The pot’s picture in the stew window (src/ui/pot-picture.js, from potPicture in src/engine/stew.js, D258), a placeholder until CR-25: the iron rim, the broth showing as much as the potent solids leave it (all covered at picture.covers grams a bowl, content/rules/stew.json), browned balls for the player’s fish, and over them a fleck in each potent ingredient’s colour, by its grams (what dissolves, a few specks). By hand: pick what is potent, its grams in a bowl and the fish balls. Below, a new game’s pot as the game cooks it, at supper (20:00) day by day, with a 45 cm bream put in at 15:00 and the list the window shows under it.',
  (body) => {
    const picks = content.rules.pantry.ingredients.filter((/** @type {any} */ i) => !i.retired);
    const chosen = new Set(['carrots', 'white-cabbage', 'dill', 'beetroot']);
    /** @param {string} name @param {number} min @param {number} max @param {number} value */
    const slider = (name, min, max, value) => {
      const input = /** @type {HTMLInputElement} */ (el('input', { type: 'range', min: String(min), max: String(max), step: '1', value: String(value) }));
      const shown = el('span', { class: 'size' });
      return { input, shown, row: el('label', { class: 'control' }, [el('span', { class: 'name' }, [name]), input, shown]) };
    };
    const grams = slider('Solids, g a bowl', 0, 300, 160);
    const balls = slider('Fish balls', 0, 16, 4);
    const out = el('div', { class: 'row' });
    const boxes = el('div', { class: 'row' }, picks.map((/** @type {any} */ i) => {
      const box = /** @type {HTMLInputElement} */ (el('input', { type: 'checkbox' }));
      box.checked = chosen.has(i.id);
      box.addEventListener('change', () => {
        if (box.checked) chosen.add(i.id);
        else chosen.delete(i.id);
        draw();
      });
      return el('label', { class: 'size' }, [box, ` ${t(i.name)} `]);
    }));
    const canvasOf = (/** @type {import('./ui/pot-picture.js').PotPicture} */ picture, /** @type {number} */ s) => {
      const c = /** @type {HTMLCanvasElement} */ (el('canvas'));
      drawPot(c, picture, s);
      c.style.width = c.style.height = `${potCssSize()}px`;
      c.style.imageRendering = 'pixelated';
      return c;
    };
    const draw = () => {
      const g = Number(grams.input.value);
      grams.shown.textContent = `${g} (broth ${Math.round(100 * Math.max(0, 1 - g / content.rules.stew.picture.covers))}%)`;
      balls.shown.textContent = balls.input.value;
      const solid = picks.filter((/** @type {any} */ i) => chosen.has(i.id));
      const weight = solid.reduce((sum, /** @type {any} */ i) => sum + i.grams, 0);
      const flecks = solid.map((/** @type {any} */ i) => ({ id: i.id, colour: i.colour ?? content.rules.stew.kinds[i.kind].colour, share: weight ? i.grams / weight : 0 }));
      const picture = { broth: Math.max(0, 1 - g / content.rules.stew.picture.covers), flecks, balls: Number(balls.input.value) };
      out.replaceChildren(...[seed, seed + 1, seed + 2].map((s) => el('figure', {}, [canvasOf(picture, s), el('figcaption', { class: 'size' }, [`seed ${s}`])])));
    };
    grams.input.addEventListener('input', draw);
    balls.input.addEventListener('input', draw);
    // A new game's pot, cooked as the game does: the inn's day and the pot stepped every half hour, a bream at 15:00.
    const start = newGame({ seed, character: { name: 'Art', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0, look: /** @type {any} */ ({ people: 'human' }) } });
    const state = structuredClone(start);
    state.time = Math.floor(state.time / (24 * 60)) * 24 * 60 + 6 * 60;
    const { dice } = diceFrom(state);
    const bream = { species: 'common-bream', subname: -1, band: 2, size: 45, difficulty: 1, xp: 1, rarity: 'common' };
    /** @type {HTMLElement[]} */
    const suppers = [];
    while (suppers.length < 6) {
      const before = state.time;
      const day = state.inn.day;
      state.time += 30;
      stepInn(state, dice.inn);
      stepStew(state, before, [day, state.inn.day], dice.stew);
      const c = clock(state.time);
      if (c.hour === 15 && c.minute === 0) state.stew = putFish(state.stew, bream, state.time);
      if (c.hour === 20 && c.minute === 0) {
        const bowl = bowlOf(state.stew.pot, state.time);
        suppers.push(el('figure', {}, [
          canvasOf(potPicture(state.stew.pot, state.time), deriveSeed(seed, 'pot-picture')),
          el('figcaption', { class: 'size' }, [`${whenWords(state.time).day}${bowl.hearty ? ', Hearty' : ''}`, el('br'), bowl.potent.map((n) => t(n)).join(', ') || 'only the broth']),
        ]));
      }
    }
    body.append(grams.row, balls.row, boxes, out, el('h3', {}, ['A new game’s pot at supper']), el('div', { class: 'row' }, suppers));
    draw();
  },
);

// ---------- Palettes ----------

/** @param {string} title @param {Record<string, string>} colours */
function palette(title, colours) {
  const list = el('div', { class: 'swatches' });
  for (const [name, hex] of Object.entries(colours)) {
    list.append(el('div', { class: 'swatch' }, [el('span', { class: 'chip', style: `background:${hex}` }), el('code', {}, [name]), ` ${hex}`]));
  }
  return el('div', {}, [el('h3', {}, [title]), list]);
}
section('Palettes', 'Every colour the art uses. A new colour gets a name here before it is used.', (body) => body.append(
  palette('Scene (PALETTE in src/scene/sprites.js)', PALETTE),
  palette('Scene sprite keys', bobberKeys(null)),
  palette('Still water, the pond (POND in src/scene/pond.js)', POND),
  palette('Still water in summer (POND_SUMMER in src/scene/pond.js)', POND_SUMMER),
  palette('Still water in winter (POND_WINTER in src/scene/pond.js)', POND_WINTER),
  palette('Under the still water (POND_UNDER in src/scene/pond-under.js)', POND_UNDER),
  palette('Under the reedy shore (REEDY_UNDER in src/scene/reedy-under.js)', REEDY_UNDER),
  palette('The river mouth in summer (RIVER in src/scene/river-pixels.js)', RIVER),
  palette('The river mouth in autumn', RIVER_SEASONS.autumn.palette),
  palette('The river mouth in winter', RIVER_SEASONS.winter.palette),
  palette('Under the river mouth (RIVER_UNDER in src/scene/river-under.js)', RIVER_UNDER),
  palette('The sky by day, spring (SKY_DAY in src/scene/sky-layer.js)', SKY_DAY.spring),
  palette('The sky by day, summer', SKY_DAY.summer),
  palette('The sky by day, autumn', SKY_DAY.autumn),
  palette('The sky by day, winter', SKY_DAY.winter),
  palette('The sky, golden (SKY_LOW)', SKY_LOW.golden),
  palette('The sky, twilight', SKY_LOW.twilight),
  palette('The sky, night', SKY_LOW.night),
  palette('The sun, the moon, the stars, the glitter (SKY_LAYER)', SKY_LAYER),
  palette('Clouds, spring (content/rules/sky.json, D170)', content.rules.sky.seasons.spring.palette),
  palette('Clouds, summer', content.rules.sky.seasons.summer.palette),
  palette('Clouds, autumn', content.rules.sky.seasons.autumn.palette),
  palette('Clouds, winter', content.rules.sky.seasons.winter.palette),
  palette('The reedy shore in spring (REEDY_SPRING in src/scene/reedy.js)', REEDY_SPRING),
  palette('The reedy shore in summer (REEDY in src/scene/reedy.js)', REEDY),
  palette('The reedy shore in autumn (REEDY_AUTUMN in src/scene/reedy.js)', REEDY_AUTUMN),
  palette('The reedy shore in winter (REEDY_WINTER in src/scene/reedy.js)', REEDY_WINTER),
  palette('The swamp in spring (SWAMP in src/scene/swamp-pixels.js)', SWAMP),
  palette('The swamp in summer (SWAMP_SUMMER)', SWAMP_SUMMER),
  palette('The swamp in autumn (SWAMP_AUTUMN)', SWAMP_AUTUMN),
  palette('The swamp in winter (SWAMP_WINTER)', SWAMP_WINTER),
  palette('Under the swamp (SWAMP_UNDER in src/scene/swamp-under.js)', SWAMP_UNDER),
  palette('Skin (SKIN in src/engine/looks.js, D188)', SKIN),
  palette('Hair (HAIR)', HAIR),
  palette('Eyes (EYES)', EYES),
  palette('Clothes and hats (CLOTHES)', CLOTHES),
  palette('Icon keys (src/scene/icons.js)', ICON_KEYS),
  ...Object.entries(OWN_KEYS).map(([name, keys]) => palette(`The ${name} icon's own colours (OWN_KEYS)`, keys)),
));

// Ready once the sections open at load have built.
await building;
document.body.dataset.ready = 'true';
