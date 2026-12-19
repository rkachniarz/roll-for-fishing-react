// @ts-check
// Minigames (14.1, D206): small games an event switches to, the player not knowing one is coming. A
// choice's `play:` (tools/event-text.mjs) starts one: what is rolled for it is rolled then, from the
// `minigames` stream, and kept in `state.minigame` (D4, D53); the page plays it in real time and hands
// the result to `finishMinigame` (src/engine/events.js), which goes on to the choice's arrow on a win
// and its `else` slide on a loss. The dive (D128) is the model: its own view, everything rolled when it
// starts, and a reload mid-game ends it, here as a loss.
//
// This file holds what every game shares: their names, their roll, and the shape of a game (D235).
// Each game is one rules file here and one drawing file in src/scene/, with the same parts:
//
//   fish-swim    src/engine/fish-swim.js   src/scene/fish-swim.js   (14.1, D206)
//   fish-bombs   src/engine/fish-bombs.js  src/scene/fish-bombs.js  (14.3, D209)
//   fish-race    src/engine/fish-race.js   src/scene/fish-race.js   (14.4, D234)
//   cat-petting  src/engine/cat-petting.js src/scene/cat-petting.js (8.9, D252)
//
// The rules (`MinigameRules`) start, tap, release and step a run, say how it stands, and set it up from
// the game; the drawing (`MinigameDrawing`, src/scene/minigames.js) draws a run and says its moments in
// words. src/ui/minigame-page.js plays any of them through those parts alone, and
// src/scene/minigames.js draws any of them, with no branch for a game in either. A new game: its name
// in MINIGAMES, its roll in `rollMinigame`, and the two files registered in `RULES`
// (src/ui/minigame-page.js) and `DRAWINGS` (src/scene/minigames.js).
//
// Trap: This file imports no game's rules: tools/event-text.mjs imports it for MINIGAMES, and
//   fish-race's rules read content, which that tool must not.
// Trap: Nothing that decides a win may draw from Math.random or the scenery stream: the gaps and
//   the games' seeds are rolled in `rollMinigame`, from the `minigames` stream, when the choice is
//   taken; a game draws the rest from its seed, carried in the run.

import { FISH_SWIM } from './fish-swim.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./state.js').GameState} GameState */

/** The games there are, by the name a `play:` gives. */
export const MINIGAMES = ['fish-swim', 'fish-bombs', 'fish-race', 'cat-petting'];

/**
 * @typedef {{ game: string, species: string | null, gaps: number[], seed?: number, setup?: Record<string, any> | null,
 *   win: string, lose: string, moved: boolean, ended?: 'won' | 'lost' }} Minigame  One under way (14.1): what was
 *   rolled for it (fish-swim's gaps, fish-bombs' and fish-race's seed), what the event set for it (fish-race's course
 *   and rival, D234), and where the event goes after; `ended` once the run is over and the page holds its end on
 *   screen, so a game left then keeps the result.
 * @typedef {{ horizon: number, left: number, right: number }} PlayView  What the scene tells a run: the spot's
 *   horizon row (D169) and the visible scene's edges, the strips either side included (D93), in the play area's
 *   pixels.
 * @typedef {'waiting' | 'countdown' | 'playing' | 'won' | 'lost'} PlayStatus  How a run stands: waiting for the
 *   first press, counting down to the start, under way, or over.
 * @typedef {{ id: number }} PlayFx  A moment a run shows once (`run.fx`, each with a new id), in words by its
 *   drawing's `say`.
 */

/**
 * One game's rules, the same parts in each (D235). A run is plain data, whatever the game needs; a new one
 * is returned for each change. Nothing here reads a clock (D7).
 * @typedef {object} MinigameRules
 * @property {(game: Minigame, view: PlayView, setup: Record<string, any>) => any} start  A new run, waiting for
 *   the first press: from what was rolled (`game`), the scene and the game's `setup`.
 * @property {(run: any, point: { x: number, y: number } | null) => any} tap  A press: a tap or a click, where it
 *   landed in the play area's pixels, or Space or Enter (null). The first one starts the run.
 * @property {(run: any) => any} release  The press let go (fish-race's held input); the same run if nothing changes.
 * @property {(run: any, dt: number, view: PlayView) => any} step  The run moved on by `dt` seconds, never more
 *   than the page's step at once.
 * @property {(run: any) => PlayStatus} status  How it stands: the hint shows while it waits, the page ends the
 *   event once it's won or lost, and tools/verify.mjs reads it.
 * @property {(run: any, point: { x: number, y: number } | null, down: boolean) => any} [move]  The pointer moved over
 *   the scene (cat-petting's drag, D252): down while pressed; null, it left the scene. Only a game that is dragged.
 * @property {(run: any) => any} [leave]  The Leave button or Escape (cat-petting, D252): a game that never ends by
 *   itself ends here. With it, the page shows the button.
 * @property {(state: GameState, game: Minigame, options: { guided: boolean }) => Record<string, any>} [setup]
 *   What the game sets for a run beyond its roll: the event's words, the spot, the weather, the player's
 *   options. Read once, when the run starts.
 */

/**
 * What a game rolls when it starts, from the `minigames` stream.
 * @param {string} game
 * @param {Dice} dice  The `minigames` stream.
 * @returns {{ gaps: number[], seed?: number }}
 */
export function rollMinigame(game, dice) {
  // fish-bombs (14.3): one seed, everything else drawn from it as the run goes.
  // fish-race (14.4) the same: the course is built from the seed.
  // cat-petting (8.9) the same: the pose and the chatter are drawn from the seed.
  if (game === 'fish-bombs' || game === 'fish-race' || game === 'cat-petting') return { gaps: [], seed: dice.getRandomNumber(1, 0xffffffff) };
  if (game !== 'fish-swim') return { gaps: [] };
  const s = FISH_SWIM;
  // The middle of each gap, with room above and below it.
  const lo = s.top + s.gap / 2 + 8;
  const hi = s.bottom - s.gap / 2 - 8;
  return { gaps: Array.from({ length: s.count }, () => dice.getRandomNumber(lo, hi)) };
}
