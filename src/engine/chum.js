// @ts-check
// Chum (8.48, D280): the Alchemist's, thrown in the water at a spot. It works
// on that spot's pool, never on the player: walk to another spot and it stays
// behind, working there until it runs out. An item's `use.chum` says what it
// does: `effects` are game values for every cast at that pool until the next
// sunrise, the rest of the day (D241); `grow` makes every fish in the pool
// there grow that many size bands at once, as a predator's meal does (D212).
//
// The chum in a pool is kept in its record (`state.pools[key].chum`): each
// item's id and the game minute it ends. Thrown again before then it starts
// over, as a buff does; what it does is read from the item each time (D44:
// ids are permanent).
//
// Trap: Chum is the pool's, so `chumSources` reads only the pool where the player is (`poolKey`), and
// `castLine` takes it in with every other source through `valuesFor` as the line goes out (D63). Its
// growth draws from the `pool` stream, after `tendPool` (D53): tending commits its own draws first.

import { content } from '../generated/content.js';
import { poolKey } from './champions.js';
import { growFish } from './fish.js';
import { diceFrom } from './state.js';
import { nextSunrise } from './time.js';
import { hasWater, tendPool } from './pool.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {{ id: string, until: number }} Chum  Chum in a pool: the item thrown, and the game minute it ends. */

/**
 * What an item does as chum, if it is chum.
 * @param {string} id
 * @returns {{ effects?: import('./values.js').Effect[], grow?: number } | null}
 */
export function chumOf(id) {
  return content.items[id]?.use?.chum ?? null;
}

/**
 * The chum still working in the pool where the player is.
 * @param {GameState} state
 * @returns {Chum[]}
 */
export function chumHere(state) {
  if (!hasWater(state)) return [];
  return (state.pools?.[poolKey(state)]?.chum ?? []).filter((c) => state.time < c.until);
}

/**
 * The chum here as sources of game values, for `valuesFor` (src/engine/game.js).
 * @param {GameState} state
 * @returns {import('./values.js').Source[]}
 */
export function chumSources(state) {
  return chumHere(state).flatMap((c) => {
    const effects = chumOf(c.id)?.effects;
    return effects?.length ? [{ label: c.id, effects }] : [];
  });
}

/**
 * The chum here as the buff bar shows it (R12.3): green, its game time left, and never cancelled, since it is
 * in the water and not on the player.
 * @param {GameState} state
 * @returns {(import('./state.js').Buff & { gameLeft: number, keep: true })[]}
 */
export function chumBuffs(state) {
  return chumHere(state).map((c) => ({
    id: `chum-${c.id}`,
    source: c.id,
    effects: chumOf(c.id)?.effects ?? [],
    until: c.until,
    gameLeft: c.until - state.time,
    label: [content.items[c.id]?.name ?? c.id, 'chum.inWater'],
    keep: true,
  }));
}

/**
 * The chum that has run out, gone from a pool's record. The record itself if there was none to drop.
 * @template {{ chum?: Chum[] }} M
 * @param {M} meta
 * @param {number} time
 * @returns {M}
 */
export function dropSpentChum(meta, time) {
  if (!meta.chum) return meta;
  const left = meta.chum.filter((c) => time < c.until);
  if (left.length === meta.chum.length) return meta;
  const { chum: _, ...rest } = meta;
  return /** @type {M} */ (left.length ? { ...rest, chum: left } : rest);
}

/**
 * Throws chum from the bags into the water here (8.48, D280): one is used up, the pool's fish grow if it makes
 * them, and its effects stay in the pool until the next sunrise. Not while a line is out (the page checks), and
 * not where there is no water, nor a pool to throw it in.
 * @param {GameState} state
 * @param {string} id
 * @returns {{ state: GameState, events: import('./game.js').GameEvent[] }}  The same state if it can't be thrown.
 */
export function throwChum(state, id) {
  const chum = chumOf(id);
  if (!chum || !state.bags.some((b) => b.id === id)) return { state, events: [] };
  if (!hasWater(state)) return { state, events: [{ type: 'chum-no-water', item: id }] };
  const next = structuredClone(state);
  // The pool first: stocked the first time it is looked at, its draws committed before ours (D53).
  tendPool(next);
  const key = poolKey(next);
  const meta = next.pools?.[key];
  if (!meta) return { state, events: [{ type: 'chum-no-water', item: id }] };
  const stack = /** @type {{ id: string, count: number }} */ (next.bags.find((b) => b.id === id));
  stack.count--;
  next.bags = next.bags.filter((b) => b.count > 0);
  let grown = 0;
  if (chum.grow) {
    const { dice, commit } = diceFrom(next);
    // The pool's own fish, the met ones too; a big fish or a school's belong to their feature (D156).
    next.escaped = {
      ...next.escaped,
      [key]: (next.escaped[key] ?? []).map((f) => {
        if (f.of !== undefined) return f;
        let fish = f;
        for (let i = 0; i < /** @type {number} */ (chum.grow); i++) fish = growFish(fish, dice.pool);
        if (fish.band !== f.band) grown++;
        return fish;
      }),
    };
    next.streams = commit();
  }
  /** @type {Record<string, any>} */
  let kept = dropSpentChum(meta, next.time);
  if (chum.effects?.length) {
    // Thrown again, it starts over rather than stacking, as a buff does.
    kept = { ...kept, chum: [...(kept.chum ?? []).filter((/** @type {Chum} */ c) => c.id !== id), { id, until: nextSunrise(next.time) }] };
  }
  next.pools = { ...next.pools, [key]: /** @type {any} */ (kept) };
  return { state: next, events: [{ type: 'chum-thrown', item: id, ...(chum.grow ? { grown } : {}) }] };
}
