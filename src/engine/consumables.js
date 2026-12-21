// @ts-check
// The two consumable slots (8.48, D280): on the action bar beside the
// abilities picked while levelling (D96, D120), as WoW's bar holds a potion. A
// slot holds an item's id, not the item: the item stays in the bags, the slot
// shows how many there are, and using it from the slot uses one from the bags,
// as a right-click there does (R18.8). A slot whose item runs out keeps it,
// greyed, until more come or the player puts something else in.
//
// Trap: A slot is only a pointer into the bags: never move items into `state.consumables`, and use them
// through `useConsumable`, which goes the same way a right-click in the bags does.

import { content } from '../generated/content.js';
import { useItem } from './buffs.js';
import { throwChum } from './chum.js';
import { useEventItem } from './events.js';
import { useMystery } from './tinker.js';

/** @typedef {import('./state.js').GameState} GameState */

/** How many consumable slots the bar has: two, the owner's (D280). */
export const CONSUMABLE_SLOTS = 2;

/**
 * Can this item go in a consumable slot? Anything used up from the bags: a potion, chum, an item that calls up
 * an event.
 * @param {string} id
 */
export function slottable(id) {
  return Boolean(content.items[id]?.use);
}

/**
 * The consumable slots, each an item id or null; an old state's are both empty.
 * @param {GameState} state
 * @returns {(string | null)[]}
 */
export function consumableSlots(state) {
  const slots = state.consumables ?? [];
  return Array.from({ length: CONSUMABLE_SLOTS }, (_, i) => slots[i] ?? null);
}

/**
 * How many of an item the bags hold.
 * @param {GameState} state
 * @param {string} id
 */
export function inBags(state, id) {
  return state.bags.reduce((n, b) => (b.id === id ? n + b.count : n), 0);
}

/**
 * Puts an item into a consumable slot, or empties it (`id` null). The same item in the other slot moves here,
 * as WoW's bar keeps an item once. Changes nothing for an item that can't go there.
 * @param {GameState} state
 * @param {number} slot
 * @param {string | null} id
 * @returns {GameState}
 */
export function setConsumable(state, slot, id) {
  if (slot < 0 || slot >= CONSUMABLE_SLOTS) return state;
  if (id !== null && !slottable(id)) return state;
  const slots = consumableSlots(state).map((s) => (s === id ? null : s));
  slots[slot] = id;
  return { ...state, consumables: slots };
}

/**
 * Uses an item, from the bags or a consumable slot: chum is thrown in the water here, a potion drunk, an item
 * that calls up an event used for it (14.5). Not while a line is out (the page checks).
 * @param {GameState} state
 * @param {string} id
 * @returns {{ state: GameState, events: import('./game.js').GameEvent[] }}  The same state if it can't be used.
 */
export function useConsumable(state, id) {
  const use = content.items[id]?.use;
  if (!use) return { state, events: [] };
  if (use.chum) return throwChum(state, id);
  if (use.events) return useEventItem(state, id);
  if (use.mystery) return useMystery(state, id);
  return useItem(state, id);
}
