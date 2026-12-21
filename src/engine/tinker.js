// @ts-check
// The Tinker's trade (8.47, D279; content/rules/tinker.json): the dwarf's workshop in town (D180's scrap dealer,
// content/people/scrap-dealer.json). He takes scrap (junk flagged `scrap`) and unwanted gear for **scrap credit**, by
// the item's rarity, and sells his stock for it, about twice the credit an item of the same rarity hands in for.
// Standing with him rises with each trade and takes up to `discount` credit off each price at its top.
// The credit is one number kept between visits, no cap, shown only in his trade window (`tinkerPane`, panels.js).
//
// His stock is a few of the things he makes (`stock`), drawn from the `tinker` stream as the trade window opens
// after the last stock ran out (`restock`, called by the event word `shop: tinker`), and lasts 1d3+1 weeks; the
// mystery contraption is always in it, and does one of its outcomes, drawn from the same stream, when used.
//
// Not yet (DEV_PLAN.md, "From our talks"): crafting recipes, big projects, material orders; standing from finished
// quests and events and filled orders (`raiseStanding` is the hook).
//
// Trap: Read the Tinker's record through `tinkerOf`, never `state.tinker` straight: a new game and an old save have
//   none until the first visit, and then it is the start's.
// Trap: Every die here comes from the `tinker` stream (D4, D53): take dice with `diceFrom(state)` and store
//   `commit()` in the next state, as `useMystery` does.

import { content } from '../generated/content.js';
import { giveBuff } from './buffs.js';
import { vendorStatus } from './schedule.js';
import { diceFrom } from './state.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/**
 * @typedef {Object} Tinker  The Tinker's record of the player (D279), kept in the save.
 * @property {number} credit  The player's scrap credit with him: no cap.
 * @property {number} standing  The player's standing with him, 0 to the rules' `standing.top`.
 * @property {{ id: string, left: number }[]} stock  What he has for sale now, and how many of each are left.
 * @property {number} until  The game minute his stock runs out and is changed at the next visit; 0 before the first.
 */

const WEEK = 7 * 24 * 60;

/** The vendor id of his trade window (content/vendors/tinker.json). */
export const TINKER = 'tinker';

const rules = () => content.rules.tinker;

/** A state's Tinker, or the start's: no credit, no standing, no stock yet. @param {{ tinker?: Tinker }} state @returns {Tinker} */
export const tinkerOf = (state) => state.tinker ?? { credit: 0, standing: 0, stock: [], until: 0 };

/**
 * The credit he gives for an item, or 0 if he won't take it (D279): junk flagged `scrap`, or gear (an item with a
 * slot that isn't bait). Junk that isn't scrap stays the junk collector's (D200).
 * @param {string} id
 */
export function creditFor(id) {
  const item = content.items[id];
  if (!item) return 0;
  const scrap = item.category === 'junk' && (item.flags ?? []).includes('scrap');
  const gear = Boolean(item.slot) && item.slot !== 'bait';
  return scrap || gear ? rules().credit[item.rarity] ?? 0 : 0;
}

/**
 * The credit standing takes off each price now (D279): whole credits, the whole `discount` only at the top.
 * @param {{ tinker?: Tinker }} state
 */
export function discountNow(state) {
  const { top } = rules().standing;
  return Math.floor((rules().discount * Math.min(tinkerOf(state).standing, top)) / top);
}

/**
 * What an item in his stock costs now (D279): its rarity's credit times the markup, rounded, less the standing's
 * discount, never under 1; the mystery contraption has its own price, which standing doesn't touch.
 * @param {{ tinker?: Tinker }} state
 * @param {string} id
 */
export function priceOf(state, id) {
  if (id === rules().mystery.item) return rules().mystery.price;
  const base = Math.round((rules().credit[content.items[id].rarity] ?? 1) * rules().markup);
  return Math.max(1, base - discountNow(state));
}

/**
 * His stock rolled afresh if it has run out (D279): `stockSize` different things from `stock`, one of each, and the
 * mystery contraption, lasting 1d3+1 weeks from the last change (each week counted from the last stock's end, so
 * a long absence rolls the weeks through). Draws from `dice` (the `tinker` stream); changes `state` in place.
 * @param {GameState} state
 * @param {Dice} dice  The `tinker` stream's.
 * @returns {boolean}  Whether the stock changed.
 */
export function restock(state, dice) {
  const now = tinkerOf(state);
  if (now.until > state.time) return false;
  const r = rules();
  let until = now.until || state.time;
  while (until <= state.time) until += (dice.getRandomNumber(1, r.restock.die) + r.restock.add) * WEEK;
  const pool = r.stock.filter((/** @type {string} */ id) => !content.items[id]?.retired);
  /** @type {{ id: string, left: number }[]} */
  const stock = [];
  while (stock.length < r.stockSize && pool.length) {
    const [id] = pool.splice(dice.getRandomNumber(0, pool.length - 1), 1);
    stock.push({ id, left: 1 });
  }
  stock.push({ id: r.mystery.item, left: r.mystery.count });
  state.tinker = { ...now, stock, until };
  return true;
}

/**
 * Raises the player's standing with him (D279), up to the top: trades now; finished quests and events and filled
 * material orders later. Changes `state` in place.
 * @param {{ tinker?: Tinker }} state
 * @param {number} by
 */
export function raiseStanding(state, by) {
  const now = tinkerOf(state);
  state.tinker = { ...now, standing: Math.min(rules().standing.top, now.standing + by) };
}

/** Counts a trade among the flags, as barter does (R18.4): `trades-tinker`. @param {GameState} state */
function countTrade(state) {
  state.flags[`trades-${TINKER}`] = (Number(state.flags[`trades-${TINKER}`]) || 0) + 1;
}

/**
 * Hands one of a bag stack in for scrap credit (D279): only while he is in, only what he takes (`creditFor`).
 * @param {GameState} state
 * @param {number} index  Into the bags.
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function handIn(state, index) {
  const stack = state.bags[index];
  const credit = stack ? creditFor(stack.id) : 0;
  if (!credit || vendorStatus(state, TINKER) !== 'open' || state.location !== content.vendors[TINKER].location) return { state, events: [] };
  const next = structuredClone(state);
  next.bags[index].count--;
  next.bags = next.bags.filter((b) => b.count > 0);
  const now = tinkerOf(next);
  next.tinker = { ...now, credit: now.credit + credit };
  raiseStanding(next, rules().standing.handIn);
  countTrade(next);
  return { state: next, events: [{ type: 'scrap-in', item: stack.id, credit }] };
}

/**
 * Can the player buy this from his stock now: him in, some left, enough credit?
 * @param {GameState} state
 * @param {string} id
 */
export function canBuy(state, id) {
  if (vendorStatus(state, TINKER) !== 'open' || state.location !== content.vendors[TINKER].location) return false;
  const entry = tinkerOf(state).stock.find((s) => s.id === id);
  return Boolean(entry && entry.left > 0 && tinkerOf(state).credit >= priceOf(state, id));
}

/**
 * Buys one thing from his stock for scrap credit (D279).
 * @param {GameState} state
 * @param {string} id
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function buy(state, id) {
  if (!canBuy(state, id)) return { state, events: [] };
  const price = priceOf(state, id);
  const next = structuredClone(state);
  const now = tinkerOf(next);
  next.tinker = { ...now, credit: now.credit - price, stock: now.stock.map((s) => (s.id === id ? { ...s, left: s.left - 1 } : s)) };
  const stack = next.bags.find((b) => b.id === id);
  if (stack) stack.count++;
  else next.bags.push({ id, count: 1 });
  next.found[id] = (next.found[id] ?? 0) + 1;
  raiseStanding(next, rules().standing.buy);
  countTrade(next);
  return { state: next, events: [{ type: 'scrap-bought', item: id, credit: price }] };
}

/**
 * Uses a mystery contraption from the bags (D279): one of the rules' outcomes, drawn from the `tinker` stream, unknown
 * until now: a buff, an item, or credit back with him.
 * @param {GameState} state
 * @param {string} id
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function useMystery(state, id) {
  if (!content.items[id]?.use?.mystery || !state.bags.some((b) => b.id === id)) return { state, events: [] };
  const next = structuredClone(state);
  const { dice, commit } = diceFrom(next);
  const outcomes = rules().mystery.outcomes;
  const outcome = outcomes[dice.tinker.getRandomNumber(0, outcomes.length - 1)];
  const mine = /** @type {{ id: string, count: number }} */ (next.bags.find((b) => b.id === id));
  mine.count--;
  next.bags = next.bags.filter((b) => b.count > 0);
  /** @type {GameEvent[]} */
  const events = [{ type: 'used', item: id }];
  if (outcome.buff) events.push({ type: 'mystery', item: id }, ...giveBuff(next, outcome.buff));
  if (outcome.item) {
    const count = outcome.count ?? 1;
    const stack = next.bags.find((b) => b.id === outcome.item);
    if (stack) stack.count += count;
    else next.bags.push({ id: outcome.item, count });
    next.found[outcome.item] = (next.found[outcome.item] ?? 0) + count;
    events.push({ type: 'mystery', item: id }, { type: 'event-gained', item: outcome.item, count });
  }
  if (outcome.credit) {
    const now = tinkerOf(next);
    next.tinker = { ...now, credit: now.credit + outcome.credit };
    events.push({ type: 'mystery-credit', item: id, credit: outcome.credit });
  }
  next.streams = commit();
  return { state: next, events };
}

/**
 * A word for the player's standing with him (D279), for his trade window: 0 to 2 as it climbs, 3 at the top.
 * @param {{ tinker?: Tinker }} state
 */
export function standingWord(state) {
  const { top } = rules().standing;
  const s = tinkerOf(state).standing;
  return s >= top ? 3 : Math.min(2, Math.floor((3 * s) / top));
}
