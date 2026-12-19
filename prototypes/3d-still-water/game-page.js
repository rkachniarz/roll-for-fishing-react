// A stand-in for the 2D game's page (src/ui/page.js) and its render (src/ui/render.js), so the
// game's own log lines (src/ui/log-lines.js) and dice on the desk (src/ui/desk-dice.js) run here
// unchanged. index.html's import map sends both files' URLs here; this is all of them those two
// files read: the cast and the state now, the log, the scene's dice and its pixel conversions,
// the sound (none here) and a render (nothing to redraw: the prototype draws every frame).
//
// main.js keeps `cast` and `state` current (setCast, setState) and plugs in the log and the
// scene (bindLog, bindScene). The 2D page's other exports are never read by those two files.

/** @type {any} */
export let cast = { phase: 'idle' };
/** @param {any} value */
export const setCast = (value) => {
  cast = value;
};

/** @type {any} */
export let state = null;
/** @param {any} value */
export const setState = (value) => {
  state = value;
};

/** The log: `add(parts, tone)` as src/ui/log.js's. */
export const log = {
  /** @type {(parts: (string | Node)[], tone?: string) => void} */
  add: () => {},
};
/** @param {(parts: (string | Node)[], tone?: string) => void} add */
export const bindLog = (add) => {
  log.add = add;
};

/**
 * The scene, as far as the log and the dice use it: dice thrown and cleared, scene pixels to the
 * page's, CSS pixels per scene pixel, and a predator's swirl (not shown here).
 * @type {any}
 */
export const scene = {
  rollDice: () => ({ settled: 0, gone: 0, points: [] }),
  clearDice: () => {},
  toClient: (/** @type {{ x: number, y: number }} */ p) => p,
  pixelScale: () => 1,
  swirl: () => {},
};
/** @param {Record<string, Function>} impl */
export const bindScene = (impl) => Object.assign(scene, impl);

/** An engine water point on the scene, in its pixels (floatStrike's): main.js plugs it in. */
export let onScreen = (/** @type {{ x: number, y: number }} */ p) => p;
/** @param {(p: { x: number, y: number }) => { x: number, y: number }} fn */
export const bindOnScreen = (fn) => {
  onScreen = fn;
};

/** No sound in the prototype. */
export const audio = { play: () => {} };

/** src/ui/render.js's `render`: the prototype redraws every frame, so nothing to do. */
export const render = () => {};
