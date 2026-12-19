// The 2D game's dice over the 3D scene: src/scene/dice.js runs unchanged (index.html maps
// `pixi.js` to pixi-shim.js), drawing each die pixel by pixel into a canvas the size of the
// prototype's render, which this file shows over the scene at the render's own scale, so a die's
// pixel is one of the scene's art pixels (about 1.6 CSS px on the phone, as in the 2D game:
// 256 across the phone's 427). The strike's roll and its timing are src/ui/desk-dice.js's,
// through game-page.js's `scene.rollDice`.

import { createDice, RADIUS } from '../../src/scene/dice.js';

/**
 * Where the player's dice come to rest, as a share of the render's width: to the left, over the
 * near water, clear of the bobber (mostly mid-screen) and the caught fish's lift (up to the
 * rod's tip, on the right). The fish's die, when its roll shows (6.8), rests at DICE_FISH_X.
 * @knob
 */
const DICE_X = 0.28;
/** Where the fish's die rests, as a share of the render's width, when its roll shows. @knob */
const DICE_FISH_X = 0.72;
/** How far above the log's top the dice's middles rest, in CSS px (a die is about 55 across on the phone). @knob */
const DICE_ABOVE_LOG_CSS = 40;

/**
 * @param {() => number} rand  Cosmetic only (D4): the scenery stream.
 * @param {() => number} logTop  The top of the log's room, in CSS px from the page's top.
 */
export function createDiceLayer(rand, logTop) {
  /** @type {{ visible: boolean } | null} */
  let sprite = null;
  const dice = createDice((s) => (sprite = /** @type {any} */ (s)), rand);
  let el = place(dice.canvas());
  let size = { w: 256, h: 256, cssW: 256, cssH: 256 };

  /** @param {HTMLCanvasElement} c */
  function place(c) {
    c.id = 'dice';
    c.style.visibility = 'hidden';
    document.body.append(c);
    return c;
  }

  /** @param {{ w: number, h: number, cssW: number, cssH: number }} s  The render's size (pixels.js). */
  function resize(s) {
    size = s;
    dice.setSize(s.w, s.h);
    const c = dice.canvas();
    if (c !== el) {
      el.remove();
      el = place(c);
    }
    el.style.width = `${s.cssW}px`;
    el.style.height = `${s.cssH}px`;
  }

  /** Render pixels per CSS pixel. */
  const perCss = () => size.w / size.cssW;

  /**
   * Throws dice to rest on the given numbers (src/scene/scene.js rollDice's contract).
   * @param {any[]} values @param {number} now
   */
  function rollDice(values, now) {
    const y = Math.round((logTop() - DICE_ABOVE_LOG_CSS) * perCss());
    const top = RADIUS + 4;
    const at = { x: Math.round(size.w * DICE_X), y: Math.max(top, y) };
    const fishAt = { x: Math.round(size.w * DICE_FISH_X), y: at.y };
    return dice.roll(values, at, now, fishAt);
  }

  /** @param {number} now */
  function update(now) {
    dice.update(now);
    el.style.visibility = sprite?.visible ? 'visible' : 'hidden';
  }

  return {
    resize,
    update,
    rollDice,
    clear: dice.clear,
    /** A point on the render in CSS px on the page. */
    toClient: (/** @type {{ x: number, y: number }} */ p) => ({ x: (p.x + 0.5) / perCss(), y: (p.y + 0.5) / perCss() }),
    /** CSS px per render pixel. */
    pixelScale: () => 1 / perCss(),
  };
}
