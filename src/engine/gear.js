// @ts-check
// Goblin gear (8.17, D193): equipped pieces whose effects are rolled afresh
// every time the line goes out, written in an item's `rolled` (see
// schemas/item.schema.json):
//
//   "rolled": {
//     "effects": [{ "value": "fishingSkill", "add": "±5" }],   an extra die on the catch roll
//     "d20": [
//       { "on": 1, "do": "snap" },                             backfires on a 1
//       { "on": [19, 20], "do": "stun" },
//       { "on": 10, "do": "item", "table": "common-junk" }
//     ]
//   }
//
// `castLine` (game.js) rolls it with the rest of the line (D63), from the
// `gear` stream, piece by piece in slot order: each rolled effect's die, then
// the piece's own d20 (every cast, whether or not a face does anything), then a
// table's pick for each `item` that came up. The dice land as flat effects for
// this cast only, labelled with the piece's id, so the catch roll's breakdown
// names it.
//
// A snap (8.19, D195) leaves the piece rebuilding: the debuff `rebuilding`
// (content/buffs/), one per piece, given when the line comes back, and while
// it lasts that piece's own d20 rests, no die drawn for it, so nothing bangs
// (D196). Its rolled effects (a signed die, a shifting bonus) still roll.
//
// Trap: Only `castLine` rolls gear, and from the `gear` stream alone (D4): drawing for it anywhere else,
// or from another stream, shifts every later cast's goblin rolls (or another system's).
//  A recast after a missed splash is a new cast and rolls again; the rolled sources are never put in
//   the cast's `extra`, which a recast reuses.

import { content } from '../generated/content.js';
import { EFFECT_DICE } from './values.js';
import { listTable, pick } from './tables.js';
import { equippedIds } from './equipment.js';
import { addBuff, buffFrom } from './buffs.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/**
 * What the equipped goblin gear rolled for one cast.
 * @typedef {Object} GearRoll
 * @property {import('./values.js').Source[]} sources  The rolled effects as flat effects, one source per piece.
 * @property {boolean} stun   An explosion stunned a fish: one bites, and any strike in time lands it.
 * @property {boolean} scare  An explosion scared everything off: the hook comes up empty.
 * @property {boolean} snap   The line snaps: whatever is on it is lost, the bait too.
 * @property {string[]} snapped  The pieces that snapped it, to rebuild once the line comes back (8.19).
 * @property {{ from: string, id: string, count: number }[]} items  Hauled up with the line.
 * @property {string[]} buffs  Given when the line comes back.
 * @property {number} meter  How far the event meter jumps when the line comes back.
 * @property {{ type: 'gear', item: string, effects: { value: string, add: number }[], d20?: number, did: string[] }[]} events
 *   One per piece, for the log.
 */

/**
 * Rolls every equipped piece of goblin gear for the cast going out.
 * @param {GameState} state
 * @param {Dice} dice  The `gear` stream.
 * @returns {GearRoll}
 */
export function rollGear(state, dice) {
  /** @type {GearRoll} */
  const out = { sources: [], stun: false, scare: false, snap: false, snapped: [], items: [], buffs: [], meter: 0, events: [] };
  for (const id of equippedIds(state)) {
    const rolled = content.items[id]?.rolled;
    if (!rolled) continue;
    const effects = (rolled.effects ?? []).map((/** @type {{ value: string, add: string }} */ e) => ({
      value: e.value,
      add: /** @type {() => number} */ (dice[EFFECT_DICE[e.add]])(),
    }));
    if (effects.length) out.sources.push({ label: id, effects });
    /** @type {string[]} */
    const did = [];
    /** @type {number | undefined} */
    let face;
    // Rebuilding after a snap (D196): its own d20 rests until the debuff is gone; its dice above still roll.
    if (rolled.d20 && !rebuilding(state, id)) {
      face = dice.roll20();
      for (const e of rolled.d20) {
        if (![e.on].flat().includes(face)) continue;
        did.push(e.do);
        if (e.do === 'stun' || e.do === 'scare' || e.do === 'snap') {
          out[/** @type {'stun' | 'scare' | 'snap'} */ (e.do)] = true;
          if (e.do === 'snap') out.snapped.push(id);
        } else if (e.do === 'item') {
          const got = fromTable(state, e.table, dice);
          if (got) out.items.push({ from: id, ...got });
        } else if (e.do === 'buff') out.buffs.push(e.buff);
        else if (e.do === 'meter') out.meter += e.add;
      }
    }
    if (!effects.length && face === undefined) continue;
    out.events.push({ type: 'gear', item: id, effects, ...(face !== undefined ? { d20: face } : {}), did });
  }
  return out;
}

/** The debuff a snapped piece mends under (8.19), in content/buffs/. */
export const REBUILDING = 'rebuilding';

/**
 * Is this piece rebuilding after a snap (8.19)?
 * @param {GameState} state
 * @param {string} id  The item's.
 */
export function rebuilding(state, id) {
  return state.buffs.some((b) => b.source === REBUILDING && b.item === id);
}

/**
 * The rebuilding debuff for a piece that snapped the line (8.19): one per
 * piece, so two pieces mend apart, each named in its description. Changes
 * `state` in place.
 * @param {GameState} state
 * @param {string} id  The item's.
 * @returns {import('./game.js').GameEvent[]}
 */
export function startRebuilding(state, id) {
  const def = content.buffs?.[REBUILDING];
  if (!def) return [];
  const buff = buffFrom(state, def, { source: REBUILDING, label: [def.name] });
  addBuff(state, { ...buff, id: `${REBUILDING}-${id}`, item: id, ...(def.text ? { text: def.text } : {}) });
  return [{ type: 'gear-rebuilding', item: id }];
}

/**
 * One thing from a table, by weight: an items table's entries, or a loot
 * table's rewards (8.17). A unique thing already found is left out (R8.10).
 * @param {GameState} state
 * @param {string} tableId
 * @param {Dice} dice
 * @returns {{ id: string, count: number } | null}
 */
function fromTable(state, tableId, dice) {
  const table = content.tables[tableId];
  if (table?.kind === 'loot') {
    /** @type {{ id: string, weight: number, count?: number }[]} */
    const rewards = (table.rewards ?? []).filter((/** @type {{ id: string }} */ r) => !(content.items[r.id]?.unique && state.found[r.id]));
    const reward = pick(rewards, dice);
    return reward ? { id: reward.id, count: reward.count ?? 1 } : null;
  }
  const entry = pick(listTable([{ table: tableId }], 'items', { found: state.found }), dice);
  return entry ? { id: /** @type {string} */ (entry.id), count: 1 } : null;
}
