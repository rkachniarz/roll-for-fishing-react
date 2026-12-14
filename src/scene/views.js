// @ts-check
// Views that take the scene's place (R17.1, R17.5, R20.3): the town, its
// places drawn as squares and triangles (a placeholder until CR-5), with its
// hotspots (D194); a place's inside, the inn's and its big table's (D253), with their own; the
// player's room with the aquarium, as a block-out (src/scene/blockout.js);
// and under the water, for the Fighter's dive and for Jump In, with its target on the fish that got away (D218,
// src/scene/target.js); and the title screen's water, after the art sheet's tank. Each covers
// the whole width, under the dice. Placeholder art (D105), all but the title's
// and the water under a painted spot (D159): a spot with its own picture under
// the water (UNDER) shows it for a look under the water and for the dive.
// Every water here is painted UNDER_DRIFT wider than the screen shows, the
// extra off the right (src/scene/deep.js), for a minigame's background to
// slide into; nothing of it shows until something slides it.

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { createShoal } from './swim.js';
import { UNDER_DRIFT, paintShaft, paintWater, sandTop } from './deep.js';
import { stream } from './swamp-pixels.js';
import { iconName, paintIcon } from './icons.js';
import { createDice } from './dice.js';
import { paintLogo } from './logo.js';
import { textureOf } from './swamp.js';
import { SILT_DRIFT, paintSwampUnder, underFloor } from './swamp-under.js';
import { POND_SILT_DRIFT, paintPondUnder, pondUnderFloor } from './pond-under.js';
import { REEDY_SILT_DRIFT, paintReedyUnder, reedyUnderFloor } from './reedy-under.js';
import { RIVER_SILT_DRIFT, paintRiverUnder, riverUnderFloor } from './river-under.js';
import { createTarget, cross } from './target.js';
import { INN, INN_TABLE, ROOM, TANK, drawBlockout } from './blockout.js';

/**
 * @typedef {{ id: string, x: number, w: number, h: number, colour: string, roof: string }} Building
 * @typedef {{ id: string, x: number, y: number, w: number, h: number, shape: 'rect' | 'ellipse' | 'triangle' | 'figure' | 'fence' | 'stairs' | 'ladder' | 'none',
 *   colour: string, skin?: string, hair?: string, clothes?: string }} ViewHotspot  A hotspot's placeholder look (D194,
 *   src/engine/hotspots.js), in the play area's pixels; a figure in its townsperson's colours.
 * @typedef {{ kind: 'town', buildings: Building[], here: string | null, night?: boolean, hotspots?: ViewHotspot[] }
 *   | { kind: 'inside', place?: string, hotspots: ViewHotspot[], night?: boolean }  `place`, which inside: the inn's and its table's are block-outs.
 *   | { kind: 'room', tank: { key: string, species: string, size?: number }[] | null }
 *   | { kind: 'dive', fish: { key: string, species: string, size?: number }[], under?: string }
 *   | { kind: 'jump', fish: { key: string, species: string, size?: number }[], under?: string }  Jump In (D218): the
 *     first fish is the one that got away, the target locked on it.
 *   | { kind: 'look', fish: { key: string, species: string, size?: number, look: 'own' | 'shadow' }[], plants: string[], under?: string }
 *   | { kind: 'title', fish: { key: string, species: string }[] }} View
 */

/** The scene's height and the play area's width (scene.js). */
const SIZE = 256;
/** The aquarium's tank in the room: on the chest of drawers, beside ROOM in src/scene/blockout.js. */
export { TANK };
/** Where fish swim in the dive. */
export const DEEP = { x0: 20, y0: 40, x1: 236, y1: 210 };
/** The town's ground line. */
const GROUND = 180;
/** The title's lake bottom, going away from the eye: deep enough to plant weed at varied depths. */
const SAND = 44;
/** The title's die in place of ROLL's O, pixels across (src/scene/dice.js draws it). */
const LOGO_DIE = 37;
/** The water's colour that hazes far plants (a band of src/scene/deep.js). */
const HAZE = [0x16, 0x53, 0x5f];
/** Where fish swim on the title screen: under the surface, down among the weed. */
const TITLE_WATER = { x0: 12, y0: 24, x1: 244, y1: 224 };
/**
 * The pictures under the water of the painted spots that have one (D159), by
 * the painting's name (a spot's `look.painting`): the water and what's far off
 * (`back`), light on it that wavers through its frames, if it has any
 * (`light`, the river's caustics), silt that drifts (`silt`, `drift` wider each
 * side), what's close up, over the fish (`front`); where the bottom is at a column of the
 * painting; and the colour of the water that hazes far plants. Each layer is UNDER_DRIFT wider on
 * the right than the painting's 320 columns, off the screen.
 * @type {Record<string, { paint: (rand: () => number) => { back: any, light?: any[], silt: any, front: any }, drift: number,
 *   floor: (x: number) => number, haze: number[] }>}
 */
const UNDER = {
  swamp: { paint: paintSwampUnder, drift: SILT_DRIFT, floor: underFloor, haze: [0x29, 0x3b, 0x26] },
  pond: { paint: paintPondUnder, drift: POND_SILT_DRIFT, floor: pondUnderFloor, haze: [0x63, 0x6f, 0x63] },
  reedy: { paint: paintReedyUnder, drift: REEDY_SILT_DRIFT, floor: reedyUnderFloor, haze: [0x6b, 0x71, 0x52] },
  river: { paint: paintRiverUnder, drift: RIVER_SILT_DRIFT, floor: riverUnderFloor, haze: [0x55, 0x94, 0x94] },
};
/** How far a picture under the water (320 wide as shown) reaches left of the play area, as the paintings do. */
const UNDER_LEFT = 32;

/** The plants that can be found in the water (content/items), growing on the title's sand. */
export const PLANTS = ['canadian-waterweed', 'hornwort', 'quillwort', 'water-lobelia', 'marimo', 'floating-water-plantain', 'lace-plant', 'waterwheel-plant'];

/**
 * A plant's two frames, swaying: its icon, and its icon with the top half a
 * pixel over. Scene sprites have no outline, so the icon's (`k`) becomes the
 * deep water's darkest band. `foot`: its lowest row, to plant in the sand.
 * Far ones are hazed towards the water by `haze` (0 to 1): depth by paleness,
 * since sprites are never scaled (R7.3).
 * @param {string} id
 * @param {number} haze
 * @param {number[]} [into]  The water's colour to haze towards: the title's by default.
 */
function plantFrames(id, haze, into = HAZE) {
  const icon = paintIcon(iconName({ kind: 'item', id }));
  const w = icon.width;
  const h = icon.height;
  const data = /** @type {CanvasRenderingContext2D} */ (icon.getContext('2d')).getImageData(0, 0, w, h);
  let foot = 0;
  for (let i = 0; i < data.data.length; i += 4) {
    if (data.data[i + 3] < 128) continue;
    foot = Math.max(foot, Math.floor(i / 4 / w));
    if (data.data[i] === 0x1b && data.data[i + 1] === 0x2b && data.data[i + 2] === 0x34) {
      data.data[i] = 0x11;
      data.data[i + 1] = 0x44;
      data.data[i + 2] = 0x4f;
    }
    for (let c = 0; c < 3; c++) data.data[i + c] = Math.round(data.data[i + c] + (into[c] - data.data[i + c]) * haze);
  }
  const half = Math.floor(h / 2);
  const frames = [0, 1].map((shift) => {
    const c = document.createElement('canvas');
    c.width = w + 1;
    c.height = h;
    const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    ctx.putImageData(data, 0, 0);
    if (shift) {
      const top = ctx.getImageData(0, 0, w, half);
      ctx.clearRect(0, 0, w + 1, half);
      ctx.putImageData(top, 1, 0);
    }
    return Texture.from(c);
  });
  return { frames, foot };
}

/**
 * A colour at half its brightness, for the town at night.
 * @param {string} hex
 */
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const half = (/** @type {number} */ v) => Math.round(v * 0.45);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => half(v).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * A colour a third of the way to white, for a lit edge (the stairs' treads).
 * @param {string} hex
 */
function lighter(hex) {
  const n = parseInt(hex.slice(1), 16);
  const up = (/** @type {number} */ v) => Math.round(v + (255 - v) / 3);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => up(v).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Hotspots in their placeholder shapes (D194), in order, a later one over an
 * earlier one; darker at night, as the town is. Squares, triangles, figures
 * and a ladder until CR-5. The town's views draw them here, and the scene
 * draws a fishing spot's own over its painting (the sewers' ladder, 8.20).
 * @param {Graphics} g
 * @param {ViewHotspot[]} list
 * @param {number} offset  Where the play area starts in `g`.
 * @param {boolean} night
 */
export function drawHotspots(g, list, offset, night) {
  const c = (/** @type {string} */ hex) => (night ? shade(hex) : hex);
  for (const h of list) {
    const x = offset + h.x;
    // Only a place to tap: the block-out under it draws the thing.
    if (h.shape === 'none') continue;
    if (h.shape === 'ellipse') g.ellipse(x + h.w / 2, h.y + h.h / 2, h.w / 2, h.h / 2).fill(c(h.colour));
    else if (h.shape === 'triangle') g.poly([x, h.y + h.h, x + h.w, h.y + h.h, x + Math.round(h.w / 2), h.y]).fill(c(h.colour));
    else if (h.shape === 'fence') {
      // Posts every eight pixels, and two rails.
      for (let px = 0; px <= h.w - 2; px += 8) g.rect(x + px, h.y, 2, h.h).fill(c(h.colour));
      g.rect(x, h.y + Math.round(h.h * 0.25), h.w, 2).fill(c(h.colour));
      g.rect(x, h.y + Math.round(h.h * 0.65), h.w, 2).fill(c(h.colour));
    } else if (h.shape === 'stairs') {
      // Steps rising to the right, each a column a step taller (8.21).
      const steps = Math.max(2, Math.round(h.h / 9));
      for (let i = 0; i < steps; i++) {
        const left = Math.round((i * h.w) / steps), right = Math.round(((i + 1) * h.w) / steps);
        const top = h.y + h.h - Math.round(((i + 1) * h.h) / steps);
        g.rect(x + left, top, right - left, h.y + h.h - top).fill(c(h.colour));
        g.rect(x + left, top, right - left, 1).fill(c(lighter(h.colour)));
      }
    } else if (h.shape === 'ladder') {
      // Two rails and a rung every seven pixels, each lit along its top (8.20).
      g.rect(x, h.y, 2, h.h).fill(c(h.colour));
      g.rect(x + h.w - 2, h.y, 2, h.h).fill(c(h.colour));
      for (let y = h.y + 4; y < h.y + h.h - 1; y += 7) {
        g.rect(x + 2, y, h.w - 4, 2).fill(c(h.colour));
        g.rect(x + 2, y, h.w - 4, 1).fill(c(lighter(h.colour)));
      }
    } else if (h.shape === 'figure') {
      // A person: shoulders and body in their clothes, a round head in their skin, a cap of hair.
      const head = Math.max(3, Math.round(h.w * 0.3));
      const cx = x + Math.round(h.w / 2);
      const neck = h.y + head * 2;
      g.poly([cx - Math.round(h.w * 0.3), neck, cx + Math.round(h.w * 0.3), neck, x + h.w, h.y + h.h, x, h.y + h.h]).fill(c(h.clothes ?? h.colour));
      g.circle(cx, h.y + head, head).fill(c(h.skin ?? '#d9a87a'));
      g.rect(cx - head, h.y, head * 2, Math.max(2, Math.round(head * 0.6))).fill(c(h.hair ?? '#4a3020'));
    } else g.rect(x, h.y, h.w, h.h).fill(c(h.colour));
  }
}

/**
 * @param {Container} parent
 * @param {() => number} rand  Cosmetic only.
 */
export function createViews(parent, rand) {
  const root = new Container();
  root.visible = false;
  parent.addChild(root);
  const back = new Graphics();
  root.addChild(back);
  // The title's water, its shafts of light and its weed, behind the fish.
  const title = new Container();
  root.addChild(title);
  /** @type {{ sprite: Sprite, frames: Texture[], next: number, x: number, phase: number, drift: number, rand?: () => number }[]} */
  let shafts = [];
  /** @type {{ sprite: Sprite, frames: Texture[], next: number }[]} */
  let weed = [];
  /** The silt drifting in the water under a painted spot, and how far it may go. */
  /** @type {{ sprite: Sprite, drift: number } | null} */
  let silt = null;
  /** The light wavering on the bottom under a painted spot, if it has any: its frames. */
  /** @type {{ sprite: Sprite, frames: Texture[] } | null} */
  let light = null;
  // The game's name over the water, and the d20 that rolls into its O,
  // behind the fish (D134).
  const logo = new Container();
  root.addChild(logo);
  const logoDie = createDice((s) => root.addChild(s), rand);
  /** The die has rolled since the title opened: a resize puts it straight back. */
  let logoRolled = false;
  /** Which painting a logo still on its way (it waits for the font) belongs to. */
  let logoFor = 0;
  const play = new Container();
  root.addChild(play);
  // The title's nearest weed, in front of the fish.
  const titleFront = new Container();
  root.addChild(titleFront);
  const shoal = createShoal(play, rand);
  const front = new Graphics();
  play.addChild(front);
  // Jump In's target, over the fish and what's in front of them.
  const target = createTarget(play, rand);
  // The inside of the eye around a look under the water (D139), over everything.
  const eye = new Graphics();
  root.addChild(eye);
  /** @type {View | null} */
  let view = null;
  let key = '';
  let width = SIZE;
  let offset = 0;
  /** @type {{ x: number, y: number, speed: number }[]} */
  let bubbles = [];
  /** When the bubbles last moved. */
  let bubbledAt = 0;
  const bubbleLayer = new Graphics();
  play.addChild(bubbleLayer);
  /**
   * Every texture the view painted, each frame of every shaft and plant, not
   * only the frame its sprite shows: all freed when it's painted again.
   * @type {Texture[]}
   */
  let made = [];
  /** @param {Texture} t */
  const own = (t) => {
    made.push(t);
    return t;
  };

  function paint() {
    back.clear();
    front.clear();
    eye.clear();
    for (const layer of [title, titleFront, logo]) {
      for (const child of layer.removeChildren()) child.destroy();
    }
    for (const t of made) t.destroy(true);
    made = [];
    shafts = [];
    weed = [];
    silt = null;
    light = null;
    play.x = offset;
    logoFor++;
    if (view?.kind !== 'title') {
      logoDie.clear();
      logoRolled = false;
    }
    if (!view) return;
    if (view.kind === 'title') {
      paintTitle(PLANTS, true);
      return;
    }
    // Under a painted spot's water, its own picture (D159), for a look and the dive alike.
    const under = (view.kind === 'look' || view.kind === 'dive' || view.kind === 'jump') && view.under ? UNDER[view.under] : undefined;
    if (under && (view.kind === 'look' || view.kind === 'dive' || view.kind === 'jump')) {
      paintUnder(under, view.kind === 'look' ? view.plants : []);
      if (view.kind === 'look') paintEye();
      return;
    }
    // A look under the water (D139): the title's water, with only the plants
    // that grow at this spot, and the eye around it.
    if (view.kind === 'look') {
      paintTitle(view.plants, false);
      paintEye();
      return;
    }
    if (view.kind === 'town') {
      // Sky, hills, the street; darker at night, with the windows lit.
      const night = Boolean(view.night);
      back.rect(0, 0, width, SIZE).fill(night ? '#1d2a44' : '#9cc7d9');
      if (night) for (let i = 0; i < 30; i++) back.rect(Math.floor(rand() * width), Math.floor(rand() * 110), 1, 1).fill('#e8ecf4');
      back.rect(0, 120, width, 60).fill(night ? '#2c3b30' : '#6f8f5a');
      back.rect(0, GROUND, width, SIZE - GROUND).fill(night ? '#4a3f33' : '#a08560');
      back.rect(0, GROUND + 18, width, 6).fill(night ? '#3e352b' : '#8a7050');
      for (const b of view.buildings) {
        const x = offset + b.x;
        const top = GROUND - b.h;
        back.rect(x, top, b.w, b.h).fill(night ? shade(b.colour) : b.colour);
        back.poly([x - 6, top, x + b.w + 6, top, x + b.w / 2, top - Math.round(b.w * 0.45)]).fill(night ? shade(b.roof) : b.roof);
        // A door and two windows.
        back.rect(x + Math.round(b.w / 2) - 5, GROUND - 18, 10, 18).fill('#4a3020');
        back.rect(x + 6, top + 10, 8, 8).fill(night ? '#ffd76a' : '#f4dc8a');
        back.rect(x + b.w - 14, top + 10, 8, 8).fill(night ? '#ffd76a' : '#f4dc8a');
        // Where the player is: a lantern lit by the door.
        if (view.here === b.id) back.rect(x + Math.round(b.w / 2) + 7, GROUND - 22, 3, 5).fill('#ffcf4a');
      }
      paintHotspots(view.hotspots ?? [], night);
    } else if (view.kind === 'inside') {
      // A place's inside (D194): a wall of planks, a floor, a beam; dimmer at night, lit by the fire. A
      // placeholder until CR-5, with its hotspots drawn over it.
      const night = Boolean(view.night);
      const blockout = view.place === 'inn' ? INN : view.place === 'inn-table' ? INN_TABLE : null;
      if (blockout) {
        // The inn's block-out (src/scene/blockout.js): hearth, bar, stairs, the tables' ends, in 3D boxes; or its big
        // table from the player's seat (D253); a shade over it at night. Their hotspots are tap areas on the boxes
        // (shape none), the people and the cat drawn over them.
        back.rect(0, 0, width, SIZE).fill(blockout.room.left);
        drawBlockout(back, blockout, offset);
        if (night) back.rect(0, 0, width, SIZE).fill({ color: '#0a0610', alpha: 0.35 });
        paintHotspots(view.hotspots, night);
        return;
      }
      const wall = night ? '#4e3626' : '#7a563a';
      back.rect(0, 0, width, 150).fill(wall);
      for (let x = 0; x < width; x += 20) back.rect(x, 0, 1, 150).fill(night ? '#3e2a1d' : '#694a31');
      back.rect(0, 30, width, 8).fill(night ? '#2e2016' : '#4e3424');
      back.rect(0, 150, width, SIZE - 150).fill(night ? '#3a2a1e' : '#5e4330');
      for (let y = 162; y < SIZE; y += 14) back.rect(0, y, width, 1).fill(night ? '#2e2016' : '#4e3424');
      paintHotspots(view.hotspots, night);
    } else if (view.kind === 'room') {
      // The tank's own bubbles, made in update: none carried in from the title or a dive.
      bubbles = [];
      // The room's block-out (src/scene/blockout.js): window, bed, chest of drawers, in 3D boxes.
      back.rect(0, 0, width, SIZE).fill(ROOM.room.left);
      drawBlockout(back, ROOM, offset);
      if (view.tank) {
        // The tank on the chest of drawers: the water, the glass's edge, weed and gravel.
        back.rect(offset + TANK.x0 - 4, TANK.y0 - 6, TANK.x1 - TANK.x0 + 8, TANK.y1 - TANK.y0 + 12).fill('#c9d6d6');
        back.rect(offset + TANK.x0 - 2, TANK.y0 - 4, TANK.x1 - TANK.x0 + 4, TANK.y1 - TANK.y0 + 8).fill('#2f7d8c');
        back.rect(offset + TANK.x0 - 2, TANK.y1, TANK.x1 - TANK.x0 + 4, 4).fill('#b8a070');
        for (let x = TANK.x0 + 6; x < TANK.x1; x += 22) front.rect(x, TANK.y1 - 18, 2, 18).fill('#3f8f3f');
      }
    } else {
      // Under the water: deep teal fading to dark, light from above, weed.
      const bands = ['#2f8f9f', '#28808f', '#22717f', '#1c626f', '#16535f', '#11444f', '#0c3640'];
      // Each band from a whole row to a whole row (R7.3): 256 doesn't divide by 7.
      const row = (/** @type {number} */ i) => Math.round((i * SIZE) / bands.length);
      // UNDER_DRIFT wider, off the right, its shafts going on there too.
      const wide = width + UNDER_DRIFT;
      bands.forEach((c, i) => back.rect(0, row(i), wide, row(i + 1) - row(i)).fill(c));
      for (let i = 0; offset + 20 + i * 52 < wide; i++) {
        const x = offset + 20 + i * 52;
        // Past the five, only those wholly off the screen: what shows is as it was.
        if (i >= 5 && x < width) continue;
        back.poly([x, 0, x + 14, 0, x + 34, 200, x + 24, 200]).fill({ color: '#bfeff0', alpha: 0.07 });
      }
      back.rect(0, 228, wide, SIZE - 228).fill('#3a3a2a');
      for (let x = 8; x < 250; x += 17) front.rect(x, 200 + ((x * 7) % 20), 2, 40).fill('#2f6f3a');
      bubbles = Array.from({ length: 10 }, () => ({ x: 10 + rand() * 236, y: 40 + rand() * 200, speed: 10 + rand() * 20 }));
    }
  }

  /**
   * Hotspots in their placeholder shapes (D194), over the view's back.
   * @param {ViewHotspot[]} list @param {boolean} night
   */
  function paintHotspots(list, night) {
    drawHotspots(back, list, offset, night);
  }

  /**
   * A painted spot's picture under the water (D159), across the whole width:
   * its water and what's far off behind the fish, its silt drifting, its near
   * things in front of them; and, for a look, the plants that grow there,
   * planted on its bottom at varied depths, the far ones hazed into its water.
   * @param {(typeof UNDER)[string]} under @param {string[]} plants
   */
  function paintUnder(under, plants) {
    const layers = under.paint(rand);
    const x = offset - UNDER_LEFT;
    const back = new Sprite(own(textureOf(layers.back)));
    back.position.set(x, 0);
    title.addChild(back);
    if (layers.light) {
      const frames = layers.light.map((/** @type {any} */ b) => own(textureOf(b)));
      const sprite = new Sprite(frames[0]);
      sprite.position.set(x, 0);
      title.addChild(sprite);
      light = { sprite, frames };
    }
    const drifting = new Sprite(own(textureOf(layers.silt)));
    drifting.position.set(x - under.drift, 0);
    title.addChild(drifting);
    silt = { sprite: drifting, drift: under.drift };
    /** @type {{ x: number, depth: number, id: string }[]} */
    const planted = [];
    for (let px = Math.floor(rand() * 10) - 8; plants.length > 0 && px < width - 8; px += 14 + Math.floor(rand() * 18)) {
      planted.push({ x: px, depth: rand(), id: plants[Math.floor(rand() * plants.length)] });
    }
    planted.sort((a, b) => a.depth - b.depth);
    for (const p of planted) {
      const { frames, foot } = plantFrames(p.id, p.depth < 1 / 3 ? 0.6 : p.depth < 2 / 3 ? 0.35 : 0.15, under.haze);
      frames.forEach(own);
      const sprite = new Sprite(frames[0]);
      const ground = under.floor(p.x + 16 - offset + UNDER_LEFT) + 3 + Math.round(p.depth * (SIZE - 214));
      sprite.position.set(p.x, ground - foot);
      title.addChild(sprite);
      weed.push({ sprite, frames, next: rand() * 1400 });
    }
    const front = new Sprite(own(textureOf(layers.front)));
    front.position.set(x, 0);
    titleFront.addChild(front);
    bubbles = Array.from({ length: 6 }, () => ({ x: 10 + rand() * 236, y: rand() * SIZE, speed: 4 + rand() * 6 }));
  }

  /**
   * The wizard's Look Underwater (D139): the inside of an eye around the
   * scene, green, darker towards the corners. Each ring is everything outside
   * an ellipse wider than the scene, so the open middle is an eye's almond.
   * A placeholder (CR-8).
   */
  function paintEye() {
    const cx = width / 2;
    const cy = SIZE / 2;
    for (const [rx, ry, colour, alpha] of /** @type {[number, number, string, number][]} */ ([
      [0.6, 0.56, '#4fd67a', 0.22],
      [0.56, 0.5, '#2f9f55', 0.35],
      [0.53, 0.45, '#145f30', 0.55],
      [0.51, 0.41, '#06280f', 0.8],
    ])) {
      for (let y = 0; y < SIZE; y += 2) {
        const dy = (y + 1 - cy) / (SIZE * ry);
        const half = Math.abs(dy) >= 1 ? 0 : Math.round(width * rx * Math.sqrt(1 - dy * dy));
        const left = Math.max(0, Math.round(cx - half));
        if (left <= 0) continue;
        eye.rect(0, y, left, 2).fill({ color: colour, alpha });
        eye.rect(width - left, y, left, 2).fill({ color: colour, alpha });
      }
    }
  }

  /**
   * The title's water across the whole width: the bands and sand; a shaft of
   * light every fifty pixels or so, with three frames of its dither to flicker
   * between; and plants that can be found, planted at varied depths on the
   * lake bottom, the far ones hazed, the near ones in front of the fish. The
   * water is UNDER_DRIFT wider, off the right, with a shaft of its own there.
   * @param {string[]} plants  Which plants grow here: all of them on the title, a spot's own for a look (D139).
   * @param {boolean} withLogo  The game's name and its die: the title's.
   */
  function paintTitle(plants, withLogo) {
    title.addChild(new Sprite(own(Texture.from(paintWater(width, SIZE, SAND, rand, true, UNDER_DRIFT)))));
    const len = SIZE - SAND - 2;
    const count = Math.max(3, Math.round(width / 50));
    for (let i = 0; i < count; i++) {
      const wide = 6 + Math.floor(rand() * 5);
      const strength = 0.7 + rand() * 0.3;
      const frames = /** @type {const} */ ([0, 1, 0]).map((parity) => own(Texture.from(paintShaft(len, wide, rand, parity, strength))));
      const sprite = new Sprite(frames[0]);
      const x = Math.round((i * width) / count - 24 + rand() * 24);
      sprite.position.set(x, 0);
      title.addChild(sprite);
      shafts.push({ sprite, frames, next: 0, x, phase: rand() * 6, drift: 4000 + rand() * 4000 });
    }
    // The extra columns' shafts from a stream of their own, flickering by it too, so the rest draw as
    // they always did; each wholly off the screen, leaning on to the right.
    const extra = stream(0x5eed + width);
    for (let i = 0; i < Math.round(UNDER_DRIFT / 50); i++) {
      const wide = 6 + Math.floor(extra() * 5);
      const strength = 0.7 + extra() * 0.3;
      const frames = /** @type {const} */ ([0, 1, 0]).map((parity) =>
        own(Texture.from(paintShaft(len, wide, extra, parity, strength))),
      );
      const sprite = new Sprite(frames[0]);
      const x = width + 2 + Math.floor(extra() * (UNDER_DRIFT / 2));
      sprite.position.set(x, 0);
      title.addChild(sprite);
      shafts.push({ sprite, frames, next: 0, x, phase: extra() * 6, drift: 4000 + extra() * 4000, rand: extra });
    }
    // A plant every twenty pixels or so across, each at its own depth: its
    // foot further up the bottom the further away, drawn far to near. The
    // nearest third stand in front of the fish.
    const top = SIZE - SAND;
    /** @type {{ x: number, depth: number, id: string }[]} */
    const planted = [];
    for (let x = Math.floor(rand() * 10) - 8; plants.length > 0 && x < width - 8; x += 12 + Math.floor(rand() * 16)) {
      planted.push({ x, depth: rand(), id: plants[Math.floor(rand() * plants.length)] });
    }
    planted.sort((a, b) => a.depth - b.depth);
    for (const p of planted) {
      const { frames, foot } = plantFrames(p.id, p.depth < 1 / 3 ? 0.45 : p.depth < 2 / 3 ? 0.2 : 0);
      frames.forEach(own);
      const sprite = new Sprite(frames[0]);
      const ground = Math.max(sandTop(p.x + 16, SIZE, SAND) + 2, top + 3 + Math.round(p.depth * (SAND - 8)));
      sprite.position.set(p.x, ground - foot);
      (p.depth < 2 / 3 ? title : titleFront).addChild(sprite);
      weed.push({ sprite, frames, next: rand() * 1400 });
    }
    bubbles = Array.from({ length: 8 }, () => ({ x: 10 + rand() * 236, y: rand() * SIZE, speed: 6 + rand() * 10 }));
    if (!withLogo) return;
    // The name, in the middle of the water once its font is in; the die
    // rolls in from below and lands on 20 in the O.
    const mine = logoFor;
    paintLogo(LOGO_DIE).then(({ canvas, dieAt }) => {
      if (mine !== logoFor) return;
      const x = Math.round((width - canvas.width) / 2);
      const y = Math.round((SIZE - SAND - canvas.height) / 2);
      const sprite = new Sprite(own(Texture.from(canvas)));
      sprite.position.set(x, y);
      logo.addChild(sprite);
      const now = performance.now();
      logoDie.roll([{ value: 20, kept: true, gold: true }], { x: x + dieAt.x, y: y + dieAt.y }, logoRolled ? now - 1e5 : now, undefined, { stay: true });
      logoRolled = true;
    });
  }

  return {
    /**
     * What the scene shows instead of the water, or null for the water.
     * @param {View | null} next
     */
    set(next) {
      const k = JSON.stringify(next && { ...next, ...(next.kind !== 'town' ? { fish: undefined, tank: Boolean(/** @type {any} */ (next).tank) } : {}) });
      view = next;
      root.visible = Boolean(view);
      if (k !== key) {
        key = k;
        paint();
        // A new Jump In: the pieces fly in from the edges, as they do only once.
        if (view?.kind === 'jump') target.start(performance.now());
        else target.stop();
      }
      if (view?.kind === 'room' && view.tank) shoal.set(view.tank, TANK);
      else if (view?.kind === 'dive' || view?.kind === 'jump') shoal.set(view.fish, DEEP);
      else if (view?.kind === 'title' || view?.kind === 'look') shoal.set(view.fish, TITLE_WATER);
      else shoal.set([], DEEP);
    },
    /** @param {number} w @param {number} o */
    setSize(w, o) {
      width = w;
      offset = o;
      logoDie.setSize(w, SIZE);
      paint();
    },
    /** @param {number} now */
    update(now) {
      if (!view) return;
      shoal.update(now);
      bubbleLayer.clear();
      // The silt under a painted spot drifts slowly to and fro.
      if (silt) silt.sprite.x = offset - UNDER_LEFT - silt.drift + Math.round(Math.sin(now / 11000) * silt.drift * 0.7);
      // The light on the bottom wavers as the surface moves, a frame at a time, round and round.
      if (light) light.sprite.texture = light.frames[Math.floor(now / 350) % light.frames.length];
      if (view.kind === 'title' || view.kind === 'look' || silt) {
        logoDie.update(now);
        // The light flickers as the surface moves over it and drifts a pixel
        // or two; the weed sways a pixel now and then, each to its own time.
        for (const s of shafts) {
          if (now >= s.next) {
            const r = s.rand ?? rand;
            s.sprite.texture = s.frames[Math.floor(r() * s.frames.length)];
            s.next = now + 250 + r() * 650;
          }
          s.sprite.x = s.x + Math.round(Math.sin(now / s.drift + s.phase) * 2);
        }
        for (const w of weed) {
          if (now >= w.next) {
            w.sprite.texture = w.sprite.texture === w.frames[0] ? w.frames[1] : w.frames[0];
            w.next = now + 600 + rand() * 900;
          }
        }
      }
      if (view.kind === 'jump') target.update(now, shoal.at(0), { left: -offset, right: width - offset, top: 0, bottom: SIZE });
      if (view.kind === 'dive' || view.kind === 'jump' || view.kind === 'look' || view.kind === 'title' || (view.kind === 'room' && view.tank)) {
        if (!bubbles.length) bubbles = Array.from({ length: 6 }, () => ({ x: TANK.x0 + rand() * (TANK.x1 - TANK.x0), y: TANK.y1, speed: 8 + rand() * 8 }));
        const top = view.kind === 'room' ? TANK.y0 : 0;
        // By the time gone, not by the frame: the same on a fast screen.
        const dt = Math.min(0.1, bubbledAt ? (now - bubbledAt) / 1000 : 0);
        bubbledAt = now;
        for (const b of bubbles) {
          b.y -= b.speed * dt;
          if (b.y < top) b.y = view.kind === 'dive' || view.kind === 'jump' ? 230 : view.kind === 'title' || view.kind === 'look' ? SIZE - SAND : TANK.y1;
          bubbleLayer.rect(Math.round(b.x), Math.round(b.y), 1, 1).fill({ color: '#e8fbff', alpha: 0.7 });
        }
      }
    },
    /**
     * What's at a point in the play area: a building, a fish in the dive, or Jump In's target once it has locked on
     * (D218): inside the cross, the fish or not; the other fish can't be clicked.
     * @param {{ x: number, y: number }} p
     * @returns {{ kind: 'building', id: string } | { kind: 'fish', index: number } | { kind: 'target' } | null}
     */
    hit(p) {
      if (!view) return null;
      if (view.kind === 'town') {
        for (const b of view.buildings) {
          if (p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= GROUND - b.h - b.w * 0.45 && p.y <= GROUND) return { kind: 'building', id: b.id };
        }
        return null;
      }
      if (view.kind === 'jump') {
        const at = shoal.at(0);
        if (!at || !target.locked()) return null;
        const b = cross(at);
        return p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1 ? { kind: 'target' } : null;
      }
      if (view.kind === 'dive') {
        const i = shoal.hit(p);
        return i >= 0 ? { kind: 'fish', index: i } : null;
      }
      return null;
    },
    /** @param {number} i  Where a swimming fish is now. */
    fishAt: (/** @type {number} */ i) => shoal.at(i),
    /** @param {number} i  A strike at a fish in the view: its shoal scatters (D151). */
    scatter: (/** @type {number} */ i) => shoal.scatter(i, performance.now()),
    /** Jump In's target has locked on (D218). */
    targetLocked: () => view?.kind === 'jump' && target.locked(),
    active: () => Boolean(view),
  };
}
