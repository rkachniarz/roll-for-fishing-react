// @ts-check
// The player record (8.40, D262; docs/ideas.md, "The player, not the character"): what belongs to the person at the
// screen rather than to a character, kept beside the three save slots (src/save.js) and shared by them all. For now
// the old cat's arc (8.9): its trust, whether it has been met, named and taken in at the inn, and its name; the
// achievements' storage, empty until the achievements come; and the guest book's lines for characters gone.
//
// Which flags and counters, and which typed names, are the player's is a list (`content/rules/player.json`); the
// events keep reading and writing `state.flags` and `state.names` as before. The page lays the record over the
// state when a game is opened or started, and when another tab writes it (`withPlayer`); every save writes back what
// this game changed since (`keptPlayer`), and the slot's own save never holds them (`withoutPlayer`).
//
// Trap: The player's flags and names live in the player record, not the slot. A state read from a slot (or a file)
//   has none of them until `withPlayer` lays the record over it; a save writes them back only through `keptPlayer`,
//   which takes just what this game changed since it last saw the record, so two tabs never write back each
//   other's old values.
// Trap: Timers stay in the slot: the cat's daily feeding (`cat-fed`) and petting (`cat-petted`) are once a day per
//   slot (the owner). tools/content.mjs refuses a timer in the list.

import { content } from '../generated/content.js';
import { levelFor } from './state.js';

/** @typedef {import('./state.js').GameState} GameState */

/**
 * @typedef {Object} BookLine  A character gone, in the inn's guest book (8.40, D262).
 * @property {string} name
 * @property {string} people  The character's people (`look.people`).
 * @property {string} classId
 * @property {'m' | 'f'} gender  For the class's name (`className`).
 * @property {number} level
 * @property {string} ending  How they went: `gone` ("Never heard from again.") for a save deleted or overwritten; the
 *   endings, when they come, add theirs. Read as `book.ending.<id>` in src/strings.js.
 */

/**
 * @typedef {Object} PlayerRecord  The player's, kept beside the slots (src/save.js).
 * @property {number} version
 * @property {Record<string, boolean | number | string>} flags  The player's flags and counters (`content/rules/player.json`).
 * @property {Record<string, string>} names  The player's typed names.
 * @property {Record<string, unknown>} achievements  Empty: the achievements are a task of their own.
 * @property {BookLine[]} book  The guest book's lines, oldest first.
 */

/** The record's shape; a newer one would need a migration, as a save does. */
export const RECORD_VERSION = 1;

/** @returns {PlayerRecord} */
export const emptyRecord = () => ({ version: RECORD_VERSION, flags: {}, names: {}, achievements: {}, book: [] });

/** The flags and counters that are the player's. @returns {string[]} */
export const playerFlags = () => content.rules.player.flags;

/** The typed names that are the player's. @returns {string[]} */
export const playerNames = () => content.rules.player.names;

/**
 * A record from storage, made whole: missing parts empty, anything else left out.
 * @param {any} raw
 * @returns {PlayerRecord}
 */
export function wholeRecord(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const obj = (/** @type {any} */ x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  return {
    version: RECORD_VERSION,
    flags: { ...obj(r.flags) },
    names: { ...obj(r.names) },
    achievements: { ...obj(r.achievements) },
    book: Array.isArray(r.book) ? [...r.book] : [],
  };
}

/**
 * The player's part of a state: their flags and names as the game has them now.
 * @param {Pick<GameState, 'flags'> & { names?: Record<string, string> }} state
 * @returns {{ flags: PlayerRecord['flags'], names: PlayerRecord['names'] }}
 */
export function playerPart(state) {
  /** @type {PlayerRecord['flags']} */
  const flags = {};
  for (const name of playerFlags()) if (state.flags?.[name] !== undefined) flags[name] = state.flags[name];
  /** @type {PlayerRecord['names']} */
  const names = {};
  for (const id of playerNames()) if (state.names?.[id] !== undefined) names[id] = state.names[id];
  return { flags, names };
}

/**
 * The state with the record laid over it: the player's flags and names as the record has them, gone where it has none.
 * @template {Pick<GameState, 'flags'> & { names?: Record<string, string> }} S
 * @param {S} state
 * @param {{ flags: PlayerRecord['flags'], names: PlayerRecord['names'] }} record
 * @returns {S}
 */
export function withPlayer(state, record) {
  const flags = { ...state.flags };
  for (const name of playerFlags()) {
    if (record.flags[name] === undefined) delete flags[name];
    else flags[name] = record.flags[name];
  }
  const names = { ...(state.names ?? {}) };
  for (const id of playerNames()) {
    if (record.names[id] === undefined) delete names[id];
    else names[id] = record.names[id];
  }
  return { ...state, flags, names };
}

/**
 * The state without the player's flags and names: what a slot's save and an exported save hold.
 * @template {Pick<GameState, 'flags'> & { names?: Record<string, string> }} S
 * @param {S} state
 * @returns {S}
 */
export function withoutPlayer(state) {
  return withPlayer(state, { flags: {}, names: {} });
}

/**
 * The record with what this game changed since it last saw it (`seen`, the player's part as it was then): a value the
 * game changed is written, one it didn't is left as the record has it, so another tab's change made meanwhile stays.
 * @param {PlayerRecord} record  As in storage now.
 * @param {Pick<GameState, 'flags'> & { names?: Record<string, string> }} state
 * @param {{ flags: PlayerRecord['flags'], names: PlayerRecord['names'] }} seen
 * @returns {PlayerRecord}
 */
export function keptPlayer(record, state, seen) {
  const now = playerPart(state);
  const flags = { ...record.flags };
  for (const name of playerFlags()) {
    if (now.flags[name] === seen.flags[name]) continue;
    if (now.flags[name] === undefined) delete flags[name];
    else flags[name] = now.flags[name];
  }
  const names = { ...record.names };
  for (const id of playerNames()) {
    if (now.names[id] === seen.names[id]) continue;
    if (now.names[id] === undefined) delete names[id];
    else names[id] = now.names[id];
  }
  return { ...record, flags, names };
}

/**
 * The guest book's line for a character leaving it (8.40, D262), or null for one below level 1, who leaves no line.
 * @param {Pick<GameState, 'character'>} state
 * @param {string} ending  `gone` for a save deleted or overwritten.
 * @returns {BookLine | null}
 */
export function bookLine(state, ending) {
  const level = levelFor(state.character.xp);
  if (level < 1) return null;
  const c = state.character;
  return { name: c.name, people: c.look?.people ?? 'human', classId: c.classId, gender: c.gender, level, ending };
}
