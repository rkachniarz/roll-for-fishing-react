// @ts-check
// The fishing view (docs/spec.md, R7): pixel art drawn at its native size and
// scaled up by whole device pixels only. The play area is a 256-pixel square;
// on a screen with room to spare, strips of scenery either side widen the
// view to fill it (D93), and everything the engine places stays in the square. It animates whatever
// phase the cast is in and never changes the cast itself - the engine doesn't
// wait for it (docs/decisions.md, D7).
//
// Trap: `createScene` takes a `SceneLook` only for the art sheet's trials (`src/art-trials.js`);
// the game passes none, and a knob goes once its trial is settled.
//
// Trap: A painting is seen from eye level, so each painted spot has its own open water (`water`) or
// the default `WATER` (rows 118-190); the swamp's comes from its layout (`SWAMP_LAYOUT`, 32 columns
// further right): change the two together.
//  Painted spots (D115-D118, D158, D171): a spot's `look.painting` names one (`pond`:
//   `src/scene/pond.js`; `reedy`: `src/scene/reedy.js`; `swamp`: `src/scene/swamp.js`, painted in
//   `swamp-pixels.js`; `open`: the reedy shore without reeds, which every spot naming none shows,
//   its `tint` over the water; `sewers`: `src/scene/sewers.js`, flat placeholder shapes under a
//   roof, 8.20). `PAINTINGS` hides the scene's own water, waves, cloud shadows and
//   reeds for the painting's back and front layers, repainted when the spot or the painting's own
//   season changes (the pond has two seasons, the reedy shore and the swamp four). A painting can
//   also have a picture under the water (`UNDER` in `src/scene/views.js`, D159), shown for Look
//   Underwater and the dive; `body[data-under]` names the one showing, for `tools/verify.mjs`.

import { Application, Container, Graphics, Sprite, Texture, TextureStyle } from 'pixi.js';
import { createSky } from './sky.js';
import { createSkyLayer, minutesOf } from './sky-layer.js';
import { createDice } from './dice.js';
import { createViews, drawHotspots } from './views.js';
import { createMinigames } from './minigames.js';
import { createShoal } from './swim.js';
import { createRings } from './rings.js';
import { paintPond, pondSeason } from './pond.js';
import { paintOpen, paintReedy, reedySeason } from './reedy.js';
import { paintSwamp, swampSeason } from './swamp.js';
import { paintSewers } from './sewers.js';
import {
  BOBBER,
  BOBBER_DIPPED,
  BOBBER_FAR,
  BOBBER_FAR_DIPPED,
  WATERLINE,
  PALETTE,
  SPLASH,
  WAVES,
  bobberKeys,
  paintBackdrop,
  paintGrid,
  paintReeds,
  shoreY,
} from './sprites.js';

/** The play area's side, and the scene's height, in pixels before scaling (R7.2). */
export const SIZE = 256;
/** The widest the scene gets, strips included (D93). */
export const MAX_WIDTH = 320;

/** How long the bobber is in the air after a cast. @knob */
const FLIGHT_MS = 450;
/** Casts landing above this line use the far-band sprites. */
const FAR_LINE = 95;
/**
 * The painting a spot shows: its own, or the open water (D171) for a spot
 * with none. A null look (the title, the town) shows no painting.
 * @param {SpotLook | null} look
 */
export function paintingOf(look) {
  return look ? (look.painting ?? 'open') : null;
}
/**
 * The painted spots (D115, D117): how each is painted, which of its own
 * seasons shows in the game's (the pond has two, the reedy shore all four,
 * D118), and where its casts turn to the far-band sprites (seen from eye
 * level, the water starts at row 110). `roofed`: under a roof (the sewers,
 * 8.20), so no rain, no cloud shadows, no wind and no light of the hour.
 * @type {Record<string, { paint: (rand: () => number, season: any) => import('./pond.js').Pond, season: (s: string) => string, farLine: number, roofed?: boolean }>}
 */
const PAINTINGS = {
  pond: { paint: paintPond, season: pondSeason, farLine: 145 },
  reedy: { paint: paintReedy, season: reedySeason, farLine: 136 },
  open: { paint: paintOpen, season: reedySeason, farLine: 136 },
  swamp: { paint: paintSwamp, season: swampSeason, farLine: 150 },
  sewers: { paint: paintSewers, season: () => 'all', farLine: 175, roofed: true },
};

/**
 * The world as a roofed painting sees it (8.20): lamp-lit at any hour, dry and still.
 * @param {import('./sky.js').World} world
 * @returns {import('./sky.js').World}
 */
function underRoof(world) {
  return { ...world, hour: 12, minute: 0, weather: { ...world.weather, precipitation: 0, clouds: 0, wind: 0 } };
}
/** How far a painting (320 wide) reaches left of the play area. */
const PAINTING_LEFT = 32;
/** Where the line comes from: the rod, just below the bottom edge (in the play area, as is everything below). */
const ROD_TIP = { x: SIZE / 2, y: SIZE + 6 };

/**
 * The cast as the scene sees it. `recast`: the line counts as cast again after
 * a missed splash, with the bobber still where it was (D64). `reeledIn`: a
 * missed splash after which the line comes in.
 * @typedef {import('../engine/cast.js').Cast & { recast?: boolean, reeledIn?: boolean }} Cast
 */

/**
 * A surface feature as the scene draws it (R14): where it is, what kind, and
 * how much is left of it.
 * @typedef {{ id: string, kind: string, x: number, y: number, uses: number, born: number, aura?: string, species?: string }} SceneFeature
 *   `aura`: a class fish's colour (D114); `species`: a school's or big fish's, for its shadows (R20.2).
 */

/**
 * Knobs on how the scene looks, for trying options side by side on the art
 * sheet (art.html, docs/art.md). The game passes none, so it gets the
 * defaults; a knob whose option the owner picks becomes the default and
 * leaves this list.
 * @typedef {{ tint?: string, tintAlpha?: number, shapes?: { shape: 'rect' | 'ellipse' | 'triangle' | 'band', x?: number, y: number,
 *   w?: number, h: number, colour: string }[], painting?: 'pond' | 'reedy' | 'swamp' | 'open' | 'sewers', facing?: number }} SpotLook  A spot's placeholder look (4.2),
 *   or a painting in its place (`painting`: src/scene/pond.js, D115; src/scene/reedy.js, D117; src/scene/swamp.js, D158;
 *   src/scene/sewers.js, 8.20).
 *   A spot without one shows the open water (`paintOpen`, D171), its `tint` washed over the water; the `shapes` don't show.
 *
 * @typedef {Object} SceneLook
 * (None at the moment.)
 */

/** The open water a cast may land on (the engine's, so features and casts agree). */
export { WATER } from '../engine/features.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {() => number} rand  Uniform [0, 1), for cosmetic variety only.
 * @param {SceneLook} [look]
 */
export async function createScene(canvas, rand, look = {}) {
  // Nearest-neighbour everywhere: a pixel stays a hard-edged square.
  TextureStyle.defaultOptions.scaleMode = 'nearest';
  const app = new Application();
  await app.init({
    canvas,
    width: SIZE,
    height: SIZE,
    resolution: 1,
    autoDensity: false,
    antialias: false,
    background: PALETTE.waterMid,
  });

  /** @param {HTMLCanvasElement} c */
  const tex = (c) => Texture.from(c);

  /** The scene's width, strips included, and where the play area starts in it. */
  let width = SIZE;
  let offset = 0;

  const backdrop = new Sprite();
  app.stage.addChild(backdrop);

  // Waves: many small pale ones far out, a few big ones close in; more of
  // them for the width of the strips.
  const waveLayer = new Container();
  app.stage.addChild(waveLayer);
  /** @type {{ sprite: Sprite, frames: Texture[], next: number, frame: number }[]} */
  let waves = [];
  const waveBands = [
    { frames: WAVES.far.map((rows) => tex(paintGrid(rows))), count: 18, top: 6, bottom: 80 },
    { frames: WAVES.mid.map((rows) => tex(paintGrid(rows))), count: 12, top: 85, bottom: 160 },
    { frames: WAVES.near.map((rows) => tex(paintGrid(rows))), count: 7, top: 165, bottom: shoreY(0, SIZE) - 10 },
  ];

  /** Paints what spans the whole width: the water and sand, and the waves on them. */
  function paintWidth() {
    const old = backdrop.texture;
    backdrop.texture = tex(paintBackdrop(width, SIZE, offset, rand));
    if (old && old !== Texture.EMPTY) old.destroy(true);
    waveLayer.removeChildren();
    waves = [];
    for (const band of waveBands) {
      const count = Math.round((band.count * width) / SIZE);
      for (let i = 0; i < count; i++) {
        const sprite = new Sprite(band.frames[0]);
        sprite.position.set(
          Math.floor(rand() * (width - 24)) + 8,
          Math.floor(band.top + rand() * (band.bottom - band.top)),
        );
        waveLayer.addChild(sprite);
        waves.push({ sprite, frames: band.frames, next: rand() * 2000, frame: 0 });
      }
    }
  }
  paintWidth();

  // A spot's placeholder look (4.2): a tint and plain shapes, over the water
  // and under everything that floats, until the spot is painted (CR-1).
  const spotLayer = new Graphics();
  app.stage.addChild(spotLayer);
  /** @type {SpotLook | null} */
  let spotLook = null;
  let spotKey = 'null';
  function paintSpot() {
    spotLayer.clear();
    if (!spotLook) return;
    const shore = shoreY(0, SIZE);
    if (spotLook.tint) spotLayer.rect(0, 0, width, shore).fill({ color: spotLook.tint, alpha: spotLook.tintAlpha ?? 0.25 });
    for (const s of spotLook.shapes ?? []) {
      const x = offset + (s.x ?? 0);
      if (s.shape === 'band') spotLayer.rect(0, s.y, width, s.h).fill(s.colour);
      else if (s.shape === 'rect') spotLayer.rect(x, s.y, s.w ?? 1, s.h).fill(s.colour);
      else if (s.shape === 'ellipse') spotLayer.ellipse(x, s.y, s.w ?? s.h, s.h).fill(s.colour);
      else if (s.shape === 'triangle') spotLayer.poly([x - (s.w ?? s.h) / 2, s.y, x + (s.w ?? s.h) / 2, s.y, x, s.y - s.h]).fill(s.colour);
    }
  }

  // A painted spot (D115, D117): its back layer under the play area in place
  // of the water, the waves, the placeholder look, the cloud shadows and the
  // reeds; its front layer (trees, reeds) over the bobber. Painted when the
  // spot or the season changes. Under a painting that shows sky, the sky
  // layer (12.4, D169): the sky's colour, the sun or the moon, the clouds.
  const skyPainted = createSkyLayer(rand);
  app.stage.addChild(skyPainted.back);
  const paintingBack = new Container();
  app.stage.addChild(paintingBack);
  // The spot's tint over the open water's water (D171), the one thing that tells the unpainted spots apart.
  const paintingTint = new Graphics();
  app.stage.addChild(paintingTint);
  /** @type {import('./pond.js').Pond | null} */
  let painting = null;
  let paintedKey = '';
  /** @type {string | null} The game's season; null until the world is known, so nothing is painted twice. */
  let paintingSeason = null;
  let raining = false;
  /** @type {import('./sky.js').World | null} */
  let lastWorld = null;
  /** Where casts turn to the far-band sprites: a painting sees the water from lower down. */
  let farLine = FAR_LINE;

  // Cloud shadows lie on the water, under everything that floats.
  const shadowLayer = new Container();
  app.stage.addChild(shadowLayer);

  // The play area: everything the engine places, and the cast, in its own
  // 256-pixel coordinates, moved right past the left strip.
  const play = new Container();
  app.stage.addChild(play);

  // Fish just under the surface (R20.2): schools and big fish, as swimming shadows.
  const surfaceFish = createShoal(play, rand);

  const ripples = createRings(PALETTE.ripple);
  play.addChild(ripples.layer);

  // A fishing spot's own hotspots (8.20: the sewers' ladder), over its painting, under all that floats.
  const hotspotLayer = new Graphics();
  play.addChildAt(hotspotLayer, 0);
  let hotspotKey = '[]';

  // Surface features (R14), under the line and the bobber.
  const featureLayer = new Graphics();
  play.addChild(featureLayer);
  /** Where each feature is drawn, gliding towards where the engine says it is. */
  /** @type {Map<string, { x: number, y: number }>} */
  const shownAt = new Map();
  /** @type {SceneFeature[]} */
  let features = [];

  const line = new Graphics();
  play.addChild(line);

  /** @param {import('./sprites.js').BobberLook | null} look */
  const paintBobber = (look) => {
    const keys = bobberKeys(look);
    return {
      near: tex(paintGrid(BOBBER, keys)),
      nearDipped: tex(paintGrid(BOBBER_DIPPED, keys)),
      far: tex(paintGrid(BOBBER_FAR, keys)),
      farDipped: tex(paintGrid(BOBBER_FAR_DIPPED, keys)),
    };
  };
  let bobberTextures = paintBobber(null);
  let bobberLook = 'null';
  const bobber = new Sprite(bobberTextures.near);
  bobber.visible = false;
  play.addChild(bobber);

  const splashFrames = SPLASH.map((rows) => tex(paintGrid(rows)));
  const splash = new Sprite(splashFrames[0]);
  splash.visible = false;
  play.addChild(splash);

  // Reeds in front of everything, framing the view at both edges (of the
  // whole width, not the play area).
  const reedHeight = 110;
  const reedFrames = {
    left: paintReeds(26, reedHeight, 'left', rand).map(tex),
    right: paintReeds(26, reedHeight, 'right', rand).map(tex),
  };
  const reedsLeft = new Sprite(reedFrames.left[0]);
  reedsLeft.position.set(0, SIZE - reedHeight);
  const reedsRight = new Sprite(reedFrames.right[0]);
  reedsRight.position.set(SIZE - 26, SIZE - reedHeight);
  app.stage.addChild(reedsLeft, reedsRight);
  const paintingFront = new Container();
  app.stage.addChild(paintingFront);

  // Rain, snow and the light of the hour, over everything (R7.5).
  const skyLayer = new Container();
  app.stage.addChild(skyLayer);
  const sky = createSky(shadowLayer, skyLayer, SIZE, rand);
  // The special sky (D173) gives its own light: over the light of the hour, cut to the sky.
  app.stage.addChild(skyPainted.over);

  // The town, the room, the dive: in the water's place when there is one (R17.1, R20.3).
  const views = createViews(app.stage, rand);
  // A minigame an event started (14.1), over the water and any view.
  const minigames = createMinigames(app.stage, rand);

  // Dice, over everything: they're on the desk, not in the picture, so the
  // light of the hour doesn't tint them (D99).
  const dice = createDice((s) => app.stage.addChild(s), rand);

  /**
   * Widens the scene to `next` pixels: the play area in the middle, strips
   * of scenery either side.
   * @param {number} next
   */
  function setWidth(next) {
    next = Math.max(SIZE, Math.round(next));
    if (next === width) return;
    width = next;
    const was = offset;
    offset = Math.floor((width - SIZE) / 2);
    app.renderer.resize(width, SIZE);
    play.position.x = offset;
    reedsRight.position.x = width - 26;
    sky.setWidth(width);
    // Dice already thrown keep their place in the play area, which has moved.
    dice.setSize(width, SIZE, offset - was);
    views.setSize(width, offset);
    minigames.setSize(width, offset);
    paintWidth();
    paintSpot();
    showPainting();
  }

  /** Shows the spot's painting, if it has one, painting it for this season first. */
  function showPainting() {
    const name = paintingOf(spotLook);
    const which = name ? PAINTINGS[name] : null;
    const painted = Boolean(which) && paintingSeason !== null;
    const season = which && paintingSeason ? which.season(paintingSeason) : null;
    const key = `${name}:${season}`;
    if (which && season && paintedKey !== key) {
      // The glitter hangs on the old painting's water: off it before it goes.
      skyPainted.attach(null);
      // Every frame it made, not only the one each sprite shows: a repaint would leak the rest.
      painting?.destroy();
      painting = which.paint(rand, season);
      paintingBack.addChild(painting.back);
      paintingFront.addChild(painting.front);
      paintedKey = key;
      const p = painting;
      skyPainted.attach(p.horizon !== undefined && p.waterLayer && p.isWater ? { horizon: p.horizon, skyline: p.skyline ?? [], waterLayer: p.waterLayer, isWater: p.isWater, mirrorSky: p.mirrorSky, front: p.front } : null);
    }
    paintingBack.visible = paintingFront.visible = painted;
    // For tools/verify.mjs, which can't read a WebGL canvas back.
    canvas.dataset.painting = painted && name ? name : '';
    // And its horizon row, for the minigame skill's pictures (tools/minigame-skill.mjs, D227).
    canvas.dataset.horizon = painted && painting?.horizon !== undefined ? String(painting.horizon) : '';
    paintingTint.clear();
    if (painted && name === 'open' && spotLook?.tint && painting?.horizon !== undefined) {
      paintingTint.rect(0, painting.horizon, width, SIZE - painting.horizon).fill({ color: spotLook.tint, alpha: spotLook.tintAlpha ?? 0.25 });
    }
    skyPainted.back.visible = skyPainted.over.visible = painted && painting?.horizon !== undefined;
    skyPainted.back.x = skyPainted.over.x = offset - PAINTING_LEFT;
    tellSky();
    for (const layer of [backdrop, waveLayer, spotLayer, shadowLayer, reedsLeft, reedsRight]) layer.visible = !painted;
    paintingBack.x = paintingFront.x = offset - PAINTING_LEFT;
    farLine = painted && which ? which.farLine : FAR_LINE;
  }
  let lastFrame = 0;

  /** Gives the sky layer the world and the spot's facing. */
  function tellSky() {
    if (!lastWorld) return;
    const facing = typeof spotLook?.facing === 'number' ? spotLook.facing : null;
    skyPainted.setWorld({ time: minutesOf(lastWorld), season: lastWorld.season, weather: lastWorld.weather, facing, fullMoonAt: lastWorld.fullMoonAt });
  }

  // ---------- What the scene remembers between frames ----------

  /** Where the current cast lands. */
  let target = { x: SIZE / 2, y: 120 };
  /** @type {{ x: number, y: number, born: number, life: number, maxRx: number }[]} */
  let rippleList = [];
  /** Where a fish was just taken under the surface (D157). @type {{ x: number, y: number, born: number }[]} */
  let swirls = [];
  let splashAt = -Infinity;
  /** @type {Cast['phase'] | null} */
  let lastPhase = null;
  let nextAmbientRipple = 0;
  /** When the current 'done' phase began, for the reel-in. */
  let doneAt = 0;
  /** The cast whose landing has been shown, so each lands with one plop. */
  let landedCastAt = -1;

  /**
   * Chooses where the next cast lands: where the player tapped, if they did,
   * kept within the open water; otherwise somewhere in the middle.
   * @param {{ x: number, y: number } | null} point  In scene pixels.
   */
  function aimAt(point) {
    const p = point ?? { x: 70 + rand() * (SIZE - 140), y: 70 + rand() * 90 };
    target = {
      x: Math.round(Math.min(Math.max(p.x, 40), SIZE - 40)),
      y: Math.round(Math.min(Math.max(p.y, 30), shoreY(p.x, SIZE) - 30)),
    };
  }

  /**
   * The features on the water now.
   * @param {SceneFeature[]} list
   */
  function setFeatures(list) {
    features = list;
  }

  /**
   * The pool's fish (D139), as small shadows under the surface (R20.2): each
   * keeps to its own patch of the water.
   * @type {{ key: string, species: string, box: { x0: number, y0: number, x1: number, y1: number } }[]}
   */
  let poolFish = [];
  /** @param {typeof poolFish} list */
  function setPoolFish(list) {
    poolFish = list;
  }

  /** @param {number} now */
  function drawFeatures(now) {
    featureLayer.clear();
    const live = new Set();
    /** @type {{ key: string, species: string, look: 'shadow' | 'small', box: { x0: number, y0: number, x1: number, y1: number } }[]} */
    const shadows = [];
    features.forEach((f, i) => {
      // Known by when it appeared, so it glides between casts instead of jumping.
      const key = `${f.id}@${f.born}`;
      live.add(key);
      const at = shownAt.get(key) ?? { x: f.x, y: f.y };
      at.x += (f.x - at.x) * 0.04;
      at.y += (f.y - at.y) * 0.04;
      shownAt.set(key, at);
      const cx = Math.round(at.x);
      const cy = Math.round(at.y);
      const far = cy < farLine;
      const phase = i * 1.7;
      if (f.kind === 'school' && f.species) {
        // Small fish milling about under the surface (R20.2): as many as the school has in the pool (D156).
        const r = far ? 12 : 18;
        for (let n = 0; n < f.uses; n++) {
          shadows.push({ key: `${key}-${n}`, species: f.species, look: 'small', box: { x0: cx - r, y0: cy - r * 0.5, x1: cx + r, y1: cy + r * 0.5 } });
        }
      } else if (f.kind === 'school') {
        // Fish backs milling about; fewer as it is fished out.
        const count = 2 + f.uses * 2;
        for (let n = 0; n < count; n++) {
          const a = phase + n * 2.4 + now / (1400 + n * 90);
          const r = (far ? 4 : 6) + ((n * 3) % (far ? 5 : 8));
          const x = Math.round(cx + Math.cos(a) * r);
          const y = Math.round(cy + Math.sin(a) * r * 0.4);
          featureLayer.rect(x, y, far ? 2 : 3, 1).fill({ color: PALETTE.shadow, alpha: 0.7 });
        }
      } else if (f.kind === 'champion') {
        // A class fish (D114): the fish below the surface in a glowing ring of
        // its class's colour.
        const x = Math.round(cx + Math.sin(now / 2600 + phase) * 3);
        const w = far ? 13 : 18;
        const rx = far ? 9 : 13;
        const pulse = 0.45 + 0.35 * Math.sin(now / 500 + phase);
        for (let a = 0; a < 24; a++) {
          const t = (a / 24) * Math.PI * 2 + now / 3000;
          const px = Math.round(cx + Math.cos(t) * rx);
          const py = Math.round(cy + Math.sin(t) * rx * 0.4);
          featureLayer.rect(px, py, 1, 1).fill({ color: f.aura ?? PALETTE.foam, alpha: a % 3 === 0 ? pulse + 0.2 : pulse });
        }
        if (f.species) {
          // The fish itself below the surface, seen from the bank (D131), in its ring.
          shadows.push({ key, species: f.species, look: far ? 'small' : 'shadow', box: { x0: cx - 5, y0: cy - 1, x1: cx + 5, y1: cy + 1 } });
        } else {
          // From a whole pixel: \`w\` is odd far out (R7.3).
          const left = x - Math.floor(w / 2);
          featureLayer.rect(left, cy, w, 2).fill({ color: PALETTE.shadow, alpha: 0.8 });
          featureLayer.rect(left + 2, cy - 1, w - 5, 1).fill({ color: PALETTE.shadow, alpha: 0.65 });
          featureLayer.rect(left + w, cy - 1, 2, 4).fill({ color: PALETTE.shadow, alpha: 0.65 });
        }
      } else if (f.kind === 'big-fish' && f.species) {
        // One big fish's shadow, sliding to and fro just under the surface (R20.2).
        shadows.push({ key, species: f.species, look: far ? 'small' : 'shadow', box: { x0: cx - 6, y0: cy - 2, x1: cx + 6, y1: cy + 2 } });
      } else if (f.kind === 'big-fish') {
        // One long shadow, sliding to and fro just under the surface.
        const x = Math.round(cx + Math.sin(now / 2200 + phase) * 4);
        const w = far ? 11 : 16;
        // From a whole pixel: \`w\` is odd far out (R7.3).
        const left = x - Math.floor(w / 2);
        featureLayer.rect(left, cy, w, 2).fill({ color: PALETTE.shadow, alpha: 0.75 });
        featureLayer.rect(left + 2, cy - 1, w - 5, 1).fill({ color: PALETTE.shadow, alpha: 0.6 });
        featureLayer.rect(left + w, cy - 1, 2, 4).fill({ color: PALETTE.shadow, alpha: 0.6 });
      } else if (f.kind === 'curious') {
        // A glint that comes and goes.
        const on = Math.floor(now / 300 + phase) % 4;
        if (on < 2) {
          featureLayer.rect(cx, cy - 1, 1, 3).fill({ color: PALETTE.foam });
          featureLayer.rect(cx - 1, cy, 3, 1).fill({ color: PALETTE.foam });
        } else if (on === 2) featureLayer.rect(cx, cy, 1, 1).fill({ color: PALETTE.foam });
      } else {
        // A disturbance: rings that pulse out of step with the water.
        const r = 3 + (Math.floor(now / 180 + phase) % 6);
        for (let a = 0; a < 16; a++) {
          const t = (a / 16) * Math.PI * 2;
          featureLayer.rect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r * 0.4), 1, 1).fill({ color: PALETTE.eerie, alpha: 0.8 });
        }
      }
    });
    for (const key of shownAt.keys()) if (!live.has(key)) shownAt.delete(key);
    // A fish taken under the surface (D157): foam thrown up for a moment where it was.
    swirls = swirls.filter((s) => now - s.born < 480);
    for (const s of swirls) {
      const step = Math.floor((now - s.born) / 120);
      for (let a = 0; a < 5; a++) {
        const t = a * 1.26 + step;
        const r = 1 + step * 2;
        featureLayer.rect(Math.round(s.x + Math.cos(t) * r), Math.round(s.y - 1 - (step < 2 ? step : 3 - step) + Math.sin(t) * r * 0.4), 1, 1).fill({ color: PALETTE.foam, alpha: 0.9 });
      }
    }
    for (const f of poolFish) shadows.push({ key: f.key, species: f.species, look: 'small', box: f.box });
    surfaceFish.set(shadows, { x0: 0, y0: 0, x1: SIZE, y1: SIZE });
    surfaceFish.update(now);
  }

  /** @param {number} x @param {number} y @param {number} now @param {number} maxRx */
  function addRipple(x, y, now, maxRx) {
    rippleList.push({ x, y, born: now, life: 900 + maxRx * 40, maxRx });
  }

  /**
   * Draws one frame for the cast as it stands at `now`.
   * @param {Cast} cast
   * @param {number} now  Same clock as the cast's times (performance.now()).
   */
  function update(cast, now) {
    const far = target.y < farLine;
    const phaseChanged = cast.phase !== lastPhase;
    lastPhase = cast.phase;

    const dt = lastFrame ? now - lastFrame : 16;
    sky.update(now, dt, typeof spotLook?.facing === 'number' ? spotLook.facing : null);
    lastFrame = now;
    dice.update(now);
    views.update(now);

    // Waves shimmer by flipping frames now and then, faster in the wind; reeds
    // sway together, faster in the wind too.
    const windy = 1 + sky.wind() * 0.5;
    for (const w of waves) {
      if (now >= w.next) {
        w.frame = 1 - w.frame;
        w.sprite.texture = w.frames[w.frame];
        w.next = now + (700 + rand() * 1800) / windy;
      }
    }
    const sway = Math.floor((now * windy) / 900) % 2;
    reedsLeft.texture = reedFrames.left[sway];
    reedsRight.texture = reedFrames.right[sway];
    const skyShown = skyPainted.back.visible;
    // The clouds dim the glints, and a cloud over the sun the light (D170); a painting with no sky keeps all its glints.
    sky.setShade(skyShown ? skyPainted.shade() : 0);
    if (painting && paintingBack.visible) painting.update(now, sky.wind(), PAINTING_LEFT - offset, raining, skyShown ? skyPainted.glints() : 1, sky.flow());
    if (skyShown) {
      skyPainted.update(now, dt);
      // For tools/verify.mjs, which can't read a WebGL canvas back.
      const said = JSON.stringify(skyPainted.describe());
      if (canvas.dataset.sky !== said) canvas.dataset.sky = said;
    } else if (canvas.dataset.sky) delete canvas.dataset.sky;

    drawFeatures(now);

    // ---------- The bobber ----------
    let bx = target.x;
    let by = target.y;
    let dipped = false;
    let shown = cast.phase !== 'idle';

    if (cast.phase === 'waiting' || cast.phase === 'bite' || cast.phase === 'done') {
      const flight = cast.recast ? 1 : Math.min((now - cast.castAt) / FLIGHT_MS, 1);
      if (flight < 1) {
        // A thrown arc from the rod to the target.
        bx = ROD_TIP.x + (target.x - ROD_TIP.x) * flight;
        by = ROD_TIP.y + (target.y - ROD_TIP.y) * flight - Math.sin(flight * Math.PI) * 60;
      } else if (cast.phase === 'waiting') {
        if (landedCastAt !== cast.castAt) {
          // Just landed: a plop (not for a recast, which never left the water).
          landedCastAt = cast.castAt;
          if (!cast.recast) addRipple(target.x, target.y, now, far ? 6 : 9);
          nextAmbientRipple = now + 1800;
        }
        by += Math.floor(now / 650) % 2; // a slow one-pixel bob
        if (now >= nextAmbientRipple) {
          addRipple(target.x, target.y, now, far ? 4 : 6);
          nextAmbientRipple = now + 2200 + rand() * 1500;
        }
      }
    }

    if (cast.phase === 'bite') {
      if (phaseChanged) {
        splashAt = now;
        for (let i = 0; i < 3; i++) addRipple(target.x, target.y, now + i * 160, far ? 10 : 15);
      }
      dipped = true;
      by += Math.floor(now / 70) % 2; // tugged about
    }

    if (cast.phase === 'done') {
      if (phaseChanged) doneAt = now;
      const t = Math.min((now - doneAt) / 350, 1);
      const result = cast.outcome.result;
      // Only a missed splash leaves the bobber out: the line goes out again
      // where it lies (D64). Everything else reels in, a fish that got away too.
      if (result !== 'missed' || cast.reeledIn) {
        // Reeled in towards the rod.
        bx = target.x + (ROD_TIP.x - target.x) * t;
        by = target.y + (ROD_TIP.y - target.y) * t;
        shown = t < 1;
      } else {
        // Missed: the bobber pops back up and settles.
        by += Math.floor(now / 650) % 2;
      }
    }

    bobber.visible = shown;
    if (shown) {
      bobber.texture = dipped
        ? far
          ? bobberTextures.farDipped
          : bobberTextures.nearDipped
        : far
          ? bobberTextures.far
          : bobberTextures.near;
      // Anchored at the float's waterline (a dipped bobber's whole sprite is
      // above it), snapped to whole pixels (R7.3).
      const waterline = Math.min(far ? WATERLINE.far : WATERLINE.near, bobber.texture.height);
      bobber.position.set(Math.round(bx - bobber.texture.width / 2), Math.round(by - waterline));
    }

    // ---------- The line, rod tip to bobber ----------
    line.clear();
    if (shown) {
      line
        .moveTo(ROD_TIP.x, ROD_TIP.y)
        .lineTo(Math.round(bx), Math.round(by - (far ? 3 : 4)))
        .stroke({ width: 1, color: PALETTE.line, alpha: 0.55 });
    }

    // ---------- Splash ----------
    const splashFrame = Math.floor((now - splashAt) / 90);
    splash.visible = splashFrame >= 0 && splashFrame < splashFrames.length;
    if (splash.visible) {
      splash.texture = splashFrames[splashFrame];
      splash.position.set(Math.round(target.x - splash.texture.width / 2), Math.round(target.y - 15));
    }

    // ---------- Ripples: rings that spread and fade, flatter further out ----------
    rippleList = rippleList.filter((r) => now - r.born < r.life);
    const squash = far ? 0.3 : 0.42;
    /** @type {{ x: number, y: number, rx: number, ry: number, alpha: number }[]} */
    const spread = [];
    for (const r of rippleList) {
      const age = (now - r.born) / r.life;
      if (age < 0) continue;
      const rx = Math.max(2, Math.round(r.maxRx * age));
      const ry = Math.max(1, Math.round(rx * squash));
      spread.push({ x: Math.round(r.x - rx), y: Math.round(r.y - ry + 1), rx, ry, alpha: age < 0.6 ? 1 : 0.5 });
    }
    ripples.show(spread);
  }

  return {
    app,
    aimAt,
    update,
    setFeatures,
    setPoolFish,
    /**
     * A fish taken under the surface (D157): a swirl of rings and a splash of foam where it was.
     * @param {number} x @param {number} y  In the play area's pixels.
     */
    swirl(x, y) {
      const now = performance.now();
      const far = y < farLine;
      for (let i = 0; i < 3; i++) addRipple(x, y, now + i * 140, far ? 7 : 11);
      swirls.push({ x, y, born: now });
    },
    /** @param {import('./sky.js').World} world */
    setWorld(world) {
      // Under a roof (8.20), the sky's weather and light stay outside.
      const roofed = PAINTINGS[paintingOf(spotLook) ?? '']?.roofed;
      sky.setWorld(roofed ? underRoof(world) : world);
      raining = !roofed && world.weather.precipitation >= 2 && world.weather.temperature > 2;
      paintingSeason = world.season;
      lastWorld = world;
      showPainting();
    },
    /**
     * A fishing spot's own hotspots (8.20), in their placeholder shapes, over
     * its painting; none elsewhere (the town's views draw their own).
     * @param {import('./views.js').ViewHotspot[]} list
     */
    setHotspots(list) {
      const key = JSON.stringify(list);
      if (key === hotspotKey) return;
      hotspotKey = key;
      hotspotLayer.clear();
      drawHotspots(hotspotLayer, list, 0, false);
    },
    /**
     * The spot's placeholder look (4.2), repainted only when it changes.
     * @param {SpotLook | null} look
     */
    setSpot(look) {
      const key = JSON.stringify(look);
      if (key === spotKey) return;
      spotKey = key;
      spotLook = look;
      paintSpot();
      showPainting();
    },
    /**
     * Rolls dice across the scene (D99), to rest in the play area's lower
     * middle on the numbers given; the fish's (6.8) in its upper middle.
     * @param {{ value: number, kept: boolean, crit?: boolean, fish?: boolean }[]} values
     * @param {number} now
     * @returns {{ settled: number, gone: number, points: { x: number, y: number }[] }}  Times, and where each die stops in the play area's pixels.
     */
    rollDice(values, now) {
      const out = dice.roll(values, { x: offset + SIZE / 2, y: 196 }, now, { x: offset + SIZE / 2, y: 64 });
      return { ...out, points: out.points.map((p) => ({ x: p.x - offset, y: p.y })) };
    },
    /**
     * Rolls dice as `rollDice` does, to rest where they're told: the dive's
     * (D128, D202), the player's under the fish struck at and the fish's over it.
     * @param {{ value: number, kept: boolean, crit?: boolean, fish?: boolean }[]} values
     * @param {number} now
     * @param {{ x: number, y: number }} at  Where the player's gather, in the play area's pixels.
     * @param {{ x: number, y: number }} fishAt  Where the fish's gather.
     * @returns {{ settled: number, gone: number, points: { x: number, y: number }[] }}
     */
    rollDiceAt(values, now, at, fishAt) {
      const out = dice.roll(values, { x: offset + at.x, y: at.y }, now, { x: offset + fishAt.x, y: fishAt.y });
      return { ...out, points: out.points.map((p) => ({ x: p.x - offset, y: p.y })) };
    },
    /** Takes any dice away at once. */
    clearDice: dice.clear,
    /**
     * What shows in the water's place: the town, the room, the dive; null for the water.
     * @param {import('./views.js').View | null} view
     */
    setView: views.set,
    /**
     * Which minigame shows over everything but the dice (14.1), or none.
     * @param {{ game: string, species: string | null } | null} game
     */
    setMinigame(game) {
      minigames.set(game);
      // No shake left over from fish-bombs.
      if (!game) app.stage.position.set(0, 0);
    },
    /** Draws a run of fish-swim where it is now (14.1). */
    drawSwim: minigames.drawSwim,
    /**
     * Draws a run of fish-bombs where it is now (14.3), shaking the whole
     * scene by whole pixels when a fish explodes on the ground.
     * @param {import('../engine/minigames.js').BombRun} run
     */
    drawBombs(run) {
      const shake = minigames.drawBombs(run);
      app.stage.position.set(shake.x, shake.y);
    },
    /** Draws a run of the fish race where it is now (14.4), its own view. */
    drawRace: minigames.drawRace,
    /**
     * The spot's horizon row (D169): its painting's, or, with none showing
     * (the sewers' has no horizon), the far band's line.
     */
    horizon() {
      return paintingBack.visible && painting?.horizon !== undefined ? painting.horizon : FAR_LINE;
    },
    /** The visible scene's edges in the play area's pixels (D93): the strips either side included. */
    edges() {
      return { left: -offset, right: width - offset };
    },
    /** What's at a point in the play area in the view: a building, a fish, or Jump In's target (D218). */
    viewHit: views.hit,
    /** Jump In's target has locked on the fish that got away (D218). */
    viewTargetLocked: views.targetLocked,
    /** Where a fish swimming in the view is now, in the play area's pixels. */
    viewFishAt: views.fishAt,
    /** A strike at a fish in the view: the rest of its shoal scatter (D151). */
    viewScatter: views.scatter,
    /**
     * How the bobber looks: the equipped bobber item's colours, or the
     * sketch's red feather (D83). Repainted only when it changes.
     * @param {import('./sprites.js').BobberLook | null} look
     */
    setBobber(look) {
      const key = JSON.stringify(look);
      if (key === bobberLook) return;
      bobberLook = key;
      // For tools/verify.mjs, which can't read a WebGL canvas back.
      canvas.dataset.bobber = key;
      const old = bobberTextures;
      bobberTextures = paintBobber(look);
      bobber.texture = bobberTextures.near;
      for (const t of Object.values(old)) t.destroy(true);
    },
    /**
     * Turns a pointer position on the page into scene pixels.
     * @param {number} clientX @param {number} clientY
     */
    toScene(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * width - offset,
        y: ((clientY - rect.top) / rect.height) * SIZE,
      };
    },
    /**
     * Turns scene pixels into a position on the page.
     * @param {{ x: number, y: number }} point
     */
    toClient(point) {
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + ((point.x + offset) / width) * rect.width, y: rect.top + (point.y / SIZE) * rect.height };
    },
    /** CSS pixels per scene pixel, for drawing page elements at the scene's scale (D71). */
    pixelScale() {
      return canvas.getBoundingClientRect().height / SIZE;
    },
    /** The scene's width in pixels before scaling, strips included. */
    width: () => width,
    /**
     * Sizes the scene to the space given (R7.2, D10, D93): the largest whole
     * number of *device* pixels per scene pixel at which the 256-pixel play
     * area fits, then as wide as the space allows at that scale, up to
     * `widest`. A whole multiple in CSS pixels isn't enough: at a
     * devicePixelRatio of 2.625 it still smears.
     * @param {number} maxCssWidth
     * @param {number} maxCssHeight
     * @param {number} [widest]  Up to MAX_WIDTH; the art sheet picks its own.
     * @returns {number} The scale, in device pixels per scene pixel.
     */
    fit(maxCssWidth, maxCssHeight, widest = MAX_WIDTH) {
      const dpr = window.devicePixelRatio || 1;
      const scale = Math.max(1, Math.floor((Math.min(maxCssWidth, maxCssHeight) * dpr) / SIZE));
      setWidth(Math.min(widest, Math.floor((maxCssWidth * dpr) / scale)));
      canvas.style.width = `${(width * scale) / dpr}px`;
      canvas.style.height = `${(SIZE * scale) / dpr}px`;
      return scale;
    },
  };
}
