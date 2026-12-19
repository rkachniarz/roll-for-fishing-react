// A stand-in for the two pieces of pixi.js that the 2D game's dice (src/scene/dice.js) touch, so
// that file runs here unchanged without loading Pixi (index.html maps `pixi.js` to this file).
// dice.js draws every die pixel by pixel into a canvas of its own and only hands that canvas to
// a Pixi sprite; here the page shows the canvas itself (dice-layer.js), so the sprite only has
// to remember whether it is shown, and the texture has nothing to upload.

export class Sprite {
  /** @param {any} texture */
  constructor(texture) {
    this.texture = texture;
    this.visible = true;
  }
  destroy() {}
}

export const Texture = {
  /** @param {HTMLCanvasElement} canvas */
  from(canvas) {
    return { canvas, source: { update() {} }, destroy() {} };
  },
};
