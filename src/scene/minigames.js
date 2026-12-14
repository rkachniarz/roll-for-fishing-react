// @ts-check
// Minigames on the scene (14.1, D206): the one under way drawn over the water and any view while an
// event's `play:` is under way, taking the whole scene (fish-swim, fish-race) or drawn over the spot's
// painting (fish-bombs). Each game's drawing is its own file, in one shape (D235): `create` makes its
// sprites in the two layers here, the back (its water or its own view) and the play area, and gives back
// `draw` and `destroy`; `say` turns a moment of a run into floating words and `report` tells
// tools/verify.mjs how it stands (both read by src/ui/minigame-page.js). Nothing here knows one game
// from another: a new game's drawing goes into DRAWINGS. The rules are src/engine/'s (minigames.js
// lists them).
//
// Trap: A drawing is made again when the scene's width changes (`setSize`): it keeps nothing a run
//   needs, only sprites.

import { Container } from 'pixi.js';
import { fishSwimDrawing } from './fish-swim.js';
import { fishBombsDrawing } from './fish-bombs.js';
import { fishRaceDrawing } from './fish-race.js';
import { catPettingDrawing } from './cat-petting.js';

/**
 * @typedef {{ back: Container, play: Container, width: number, offset: number, species: string | null,
 *   rand: () => number }} DrawLayers  Where a game draws: behind (its water, its own view) and the play area
 *   (`play`, at the play area's x), the visible scene's width and the play area's place in it (D93), the
 *   game's fish, and the scenery stream (cosmetic only, D4).
 * @typedef {{ draw: (run: any, now: number) => ({ x: number, y: number } | void), destroy: () => void }} DrawnGame
 *   A game's sprites, made: `draw` shows a run where it is now and may shake the scene by whole pixels.
 * @typedef {{ at: { x: number, y: number }, text?: string, tone?: string, big?: boolean, sound?: string,
 *   tally?: string, die?: { value: number, kept: boolean, crit: boolean, at: { x: number, y: number } },
 *   then?: { text: string, tone: string } }} MinigameWord  What a moment says, in the play area's pixels: words
 *   floating up (`big` for a countdown), a sound, a count kept for tools/verify.mjs (`tally`), and a die rolled
 *   there (with the show dice setting, D99) before `then` floats up.
 * @typedef {object} MinigameDrawing  One game's drawing, the same parts in each (D235).
 * @property {(layers: DrawLayers) => DrawnGame} create
 * @property {(fx: any) => MinigameWord[]} [say]  A moment of the run (`run.fx`), in words.
 * @property {(run: any, toClient: (p: { x: number, y: number }) => { x: number, y: number }) => Record<string, string>} [report]
 *   How the run stands for tools/verify.mjs, as `document.body.dataset` entries.
 */

/** Every game's drawing, by its name (MINIGAMES, src/engine/minigames.js). @type {Record<string, MinigameDrawing>} */
export const DRAWINGS = {
  'fish-swim': fishSwimDrawing,
  'fish-bombs': fishBombsDrawing,
  'fish-race': fishRaceDrawing,
  'cat-petting': catPettingDrawing,
};

/** The scene's width before the first `setSize`: the play area's. */
const SIZE = 256;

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
  /** @type {{ game: string, species: string | null } | null} */
  let shown = null;
  /** @type {DrawnGame | null} */
  let drawn = null;
  let width = SIZE;
  let offset = 0;

  /** The game's sprites made again, for the game showing at the scene's size now. */
  function make() {
    drawn?.destroy();
    drawn = null;
    play.x = offset;
    const drawing = shown ? DRAWINGS[shown.game] : null;
    if (shown && drawing) drawn = drawing.create({ back, play, width, offset, species: shown.species, rand });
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
      if (!same) make();
    },
    /** @param {number} w @param {number} o */
    setSize(w, o) {
      width = w;
      offset = o;
      make();
    },
    /**
     * Draws the game's run where it is now.
     * @param {any} run
     * @param {number} now  For looks only (a tail's beat).
     * @returns {{ x: number, y: number }}  How far the scene is shaken this frame, whole pixels.
     */
    draw(run, now) {
      return drawn?.draw(run, now) || { x: 0, y: 0 };
    },
    active: () => Boolean(shown),
  };
}
