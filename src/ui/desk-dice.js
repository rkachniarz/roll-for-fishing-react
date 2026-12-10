// @ts-check
// The dice on the desk (D99): the strike's d20s thrown over the scene, each to rest on what the engine
// rolled, and what waits for them: the log's lines and the score when they land, the catch's flight and
// any dialog when they go. While they roll, the HUD and the panes draw the state from before the strike
// (`shown()`, D202).
//
// Trap: The roll's log lines, the catch's flight and any dialog wait for the dice (D99), and so does
// everything else the strike changed (D202): the HUD, the action bar, the buffs and the panes
// draw `shown()`, the state from before the strike, until they land; the next `apply` ends the
// show at once (`finishDice`).
//  `body[data-dice]` is set while they're out, "landed" once they land; `tools/verify.mjs` waits
//   for it to go before reading the log.

import { floatText } from './floater.js';
import { audio, cast, scene, state } from './page.js';
import { render } from './render.js';

/** @typedef {import('../engine/state.js').GameState} GameState */

/**
 * The dice being shown: what happens when they land (the log, the score) and
 * when they go (the catch's flight, any dialog).
 * @type {{ settled: number, gone: number, landed: (() => void) | null, after: (() => void) | null } | null}
 */
let diceShow = null;
/** The dice are out: whatever waits for the player asks again when they go. */
export const diceOut = () => diceShow !== null;
/** While the dice roll, what the HUD and panes draw (D202): the state from before the strike. */
export let heldState = /** @type {GameState | null} */ (null);
/** @param {GameState | null} value */
export const setHeldState = (value) => {
  heldState = value;
};

/** What the HUD, the action bar, the buffs and the panes show: the state, or while the dice roll, the one before (D202). */
export function shown() {
  return heldState ?? state;
}

/**
 * Rolls the fight's d20 over the scene, every die of it, each to rest on
 * what the engine rolled; and the fish's, once its roll shows (6.8, D107).
 * @param {import('../engine/cast.js').Roll} roll
 * @param {() => void} landed
 * @param {() => void} after
 */
export function rollDice(roll, landed, after) {
  const now = performance.now();
  const crit = roll.result === 20;
  const values = [...(roll.dropped ?? []).map((value) => ({ value, kept: false })), { value: roll.result, kept: true, crit }];
  // A roll still hidden throws no fish dice.
  const theirs = cast.line.kind === 'fish' ? cast.rolls.find((r) => r.kind === 'resistance' && r.visible) : undefined;
  const fishValues = theirs
    ? [...(theirs.dropped ?? []).map((value) => ({ value, kept: false, fish: true })), { value: theirs.result, kept: true, crit: theirs.result === 20, fish: true }]
    : [];
  const out = scene.rollDice([...values, ...fishValues], now);
  showThrow(out, values.length, { total: roll.total, crit: crit || Boolean(roll.crit) }, theirs ? theirs.total : null, landed, after);
}

/**
 * Dice thrown (D99): when they land, what was held back and the totals floating over the kept dice;
 * when they go, `after`.
 * @param {{ settled: number, gone: number, points: { x: number, y: number }[] }} out  As the scene threw them.
 * @param {number} mine  How many of them are the player's, first.
 * @param {{ total: number, crit: boolean }} total  The player's total.
 * @param {number | null} fishTotal  The fish's, if its dice were thrown.
 * @param {() => void} landed
 * @param {() => void} after
 */
export function showThrow(out, mine, total, fishTotal, landed, after) {
  audio.play('dice');
  const kept = out.points[mine - 1];
  const fishKept = out.points[out.points.length - 1];
  diceShow = {
    settled: out.settled,
    gone: out.gone,
    landed: () => {
      // The held state goes first, so what `landed` draws is the new one (D202).
      heldState = null;
      landed();
      render();
      if (diceShow) document.body.dataset.dice = 'landed';
      floatText({ text: String(total.total), tone: total.crit ? 'crit' : 'roll', at: scene.toClient(kept), scale: scene.pixelScale() });
      if (fishTotal !== null) floatText({ text: String(fishTotal), tone: 'fish', at: scene.toClient(fishKept), scale: scene.pixelScale() });
    },
    after,
  };
  document.body.dataset.dice = '';
}

/** @param {number} now */
export function updateDice(now) {
  if (!diceShow) return;
  if (diceShow.landed && now >= diceShow.settled) {
    const landed = diceShow.landed;
    diceShow.landed = null;
    landed();
  }
  if (now >= diceShow.gone) finishDice();
}

/** Ends the show now, doing whatever it still held back. */
export function finishDice() {
  if (!diceShow) return;
  const { landed, after } = diceShow;
  diceShow = null;
  delete document.body.dataset.dice;
  scene.clearDice();
  landed?.();
  after?.();
}

/** Ends the show now without what it held back: the game it belonged to is gone. */
export function dropDice() {
  if (!diceShow) return;
  diceShow = null;
  heldState = null;
  delete document.body.dataset.dice;
  scene.clearDice();
}
