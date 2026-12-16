// @ts-check
// The inn's day caught up, for the tests that move the time by hand (8.34, D256). The figures of the regulars follow
// the inn's list (`needs: in-inn`), and a state whose time was set straight to another day still holds the day it
// was rolled on, so these catch it up as the next step would (stepInn, D248), from the state's own inn stream.

import { diceFrom } from '../src/engine/state.js';
import { stepInn } from '../src/engine/inn.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/**
 * The state with today's day at the inn rolled, if it wasn't.
 * @param {GameState} s
 * @returns {GameState}
 */
export function innToday(s) {
  const next = structuredClone(s);
  const { dice, commit } = diceFrom(next);
  if (stepInn(next, dice.inn)) next.streams = commit();
  return next;
}

/**
 * The state at the first minute today that a named person is in the inn, by the list; throws if they don't come.
 * @param {GameState} s
 * @param {string} id
 * @returns {GameState}
 */
export function whileIn(s, id) {
  const today = innToday(s);
  const visit = today.inn?.day.visits.find((v) => v.id === id);
  if (!visit) throw new Error(`${id} isn't in the inn today`);
  return { ...today, time: visit.arrive };
}
