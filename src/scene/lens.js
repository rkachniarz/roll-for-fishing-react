// @ts-check
// The close-up at the water (17.2, D270): a spot's painting is the overview, where
// nothing is fished; a tap on its water goes closer, to a view where the water
// fills most of the screen, and the line goes out only there. It is the same spot
// seen closer, not a spot of its own: the engine, its water (`waterAt`) and the
// save know nothing of it. The page keeps which view shows (`src/ui/page.js`,
// `close`), and this lens turns the engine's water into the close-up's and back:
// what floats (the bobber, the features, the pool's shadows) is placed through
// `see`, and a tap goes to the engine through `unsee`. Positions only: sprites
// are never scaled (R7.3), and each position is a whole pixel.
//
// Trap: Every position the engine gives the scene while the close-up shows goes through `see` (render.js's
// features and pool fish, main.js's landing for the bobber and the floating words), and every tap the
// engine reads goes through `unsee`; one that doesn't lands on the overview's water rows instead.
//
// Until each spot has its close-up painted (CR-1), the close-up is the scene's own unpainted water,
// tinted with the spot's colour: water from the top of the view down to the sand (a placeholder).

/** @typedef {{ x0: number, y0: number, x1: number, y1: number }} Bounds */
/** @typedef {{ x: number, y: number }} Point */

/**
 * The close-up's open water, in the play area's 256×256 pixels: the engine's water
 * of every spot is stretched onto it. Above the sand (`shoreY`, about row 220). @knob
 */
export const CLOSE_WATER = { x0: 24, y0: 20, x1: 232, y1: 196 };

/**
 * The bank behind the player, along the close-up's bottom edge: a tap there goes back
 * to the overview, and with the line out gives the line up first (D270), as the
 * big table's strip leads back to the inn's room (D253). The sand shows it. @knob
 */
export const BACK = { x: 0, y: 224, w: 256, h: 32 };

/**
 * How near the bobber a tap must be to strike, in scene pixels from where it floats
 * (D270): about a fingertip on the owner's phone (427 CSS px wide, so about 1.7 CSS
 * pixels to a scene pixel). @knob
 */
export const BOBBER_REACH = 14;

/** How far above its waterline the bobber's middle is, in scene pixels: the close bobber stands up out of the water. */
export const BOBBER_LIFT = 8;

/**
 * The lens from a spot's water to the close-up's.
 * @param {Bounds} water  The engine's water at the spot (`waterAt`).
 * @param {Bounds} [close]
 */
export function lensFor(water, close = CLOSE_WATER) {
  const sx = (close.x1 - close.x0) / Math.max(1, water.x1 - water.x0);
  const sy = (close.y1 - close.y0) / Math.max(1, water.y1 - water.y0);
  return {
    /** The engine's point as the close-up shows it, a whole pixel. @param {Point} p @returns {Point} */
    see: (p) => ({ x: Math.round(close.x0 + (p.x - water.x0) * sx), y: Math.round(close.y0 + (p.y - water.y0) * sy) }),
    /** A point in the close-up as the engine reads it. @param {Point} p @returns {Point} */
    unsee: (p) => ({ x: water.x0 + (p.x - close.x0) / sx, y: water.y0 + (p.y - close.y0) / sy }),
    /** How much bigger the close-up shows the water, across. */
    scale: sx,
  };
}

/**
 * A point inside a box of the play area.
 * @param {Point} p
 * @param {{ x: number, y: number, w: number, h: number }} box
 */
export function inBox(p, box) {
  return p.x >= box.x && p.x < box.x + box.w && p.y >= box.y && p.y < box.y + box.h;
}

/**
 * A point on a spot's water.
 * @param {Point} p
 * @param {Bounds} water
 */
export function onWater(p, water) {
  return p.x >= water.x0 && p.x <= water.x1 && p.y >= water.y0 && p.y <= water.y1;
}

/**
 * A tap close enough to the bobber to strike (D270).
 * @param {Point} tap  In the close-up.
 * @param {Point} bobber  Where it floats (its waterline), in the close-up.
 */
export function onBobber(tap, bobber) {
  const dx = tap.x - bobber.x;
  const dy = tap.y - (bobber.y - BOBBER_LIFT);
  return dx * dx + dy * dy <= BOBBER_REACH * BOBBER_REACH;
}
