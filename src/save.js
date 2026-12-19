// @ts-check
// The save slots in the browser's storage (docs/spec.md, R1; D13, D44, D53,
// D80). Three slots, each written whole: after every resolved cast, and at the
// line going out (the checkpoint from castLine, so a reload mid-cast voids the
// cast but keeps the spent charges, D22).
//
// Storage is passed in, so tests can use a plain object instead of
// localStorage.
//
// Beside the slots, the player record (8.40, D262; src/engine/player.js): what belongs to the person at the screen,
// shared by every slot (the old cat's arc, the achievements' storage, the guest book). A slot's save and an exported
// save never hold it.
//
// Trap: A slot written over or deleted leaves its character in the guest book (`retireGame`) when they reached level
//   1: call it before a new game or an imported one takes the slot, never after, or the old character is gone unread.

import { bookLine, emptyRecord, keptPlayer, playerPart, wholeRecord, withPlayer, withoutPlayer } from './engine/player.js';
import { deserialize, serialize } from './engine/state.js';

/** The slots, numbered from 1 as the title screen shows them. */
export const SLOTS = [1, 2, 3];

/** Where the one save lived before there were slots: it becomes slot 1. */
const OLD_KEY = 'roll-for-fishing:save';
/**
 * Where a slot lives in storage; the page watches it for another tab's writes.
 * @param {number} slot
 */
export const slotKey = (slot) => `roll-for-fishing:save:${slot}`;
const key = slotKey;
/** The slot saved to last, for Continue on the title screen. */
const LAST_KEY = 'roll-for-fishing:last-slot';
/** Where the player record lives (D262); the page watches it for another tab's writes. */
export const PLAYER_KEY = 'roll-for-fishing:player';

/**
 * @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void,
 *   removeItem(key: string): void }} Storage
 *
 * @typedef {{ state: import('./engine/state.js').GameState | null, error?: string }} Loaded
 */

/**
 * The browser's storage, made safe to use: reading `localStorage` throws when
 * the site's data is blocked, and a write throws when the quota is full. Every
 * read and write goes through here, so neither stops the game. A write that
 * fails is kept in memory, so this visit still plays and loads the same, and
 * `onWriteFail` is told (the page says the game isn't being saved).
 * @param {() => Storage} get  Asked once; may throw.
 * @param {(error: unknown) => void} [onWriteFail]
 * @returns {Storage}
 */
export function guardedStorage(get, onWriteFail = () => {}) {
  /** @type {Storage | null} */
  let real = null;
  try {
    real = get();
  } catch {
    real = null;
  }
  /** @type {Map<string, string>} */
  const memory = new Map();
  return {
    getItem(k) {
      const kept = memory.get(k);
      if (kept !== undefined) return kept;
      try {
        return real?.getItem(k) ?? null;
      } catch {
        return null;
      }
    },
    setItem(k, value) {
      try {
        if (!real) throw new Error('No browser storage');
        real.setItem(k, value);
        memory.delete(k);
      } catch (e) {
        memory.set(k, value);
        onWriteFail(e);
      }
    },
    removeItem(k) {
      memory.delete(k);
      try {
        real?.removeItem(k);
      } catch {
        // Nothing to remove from storage that can't be reached.
      }
    },
  };
}

/**
 * Moves a save from before the slots into slot 1, if slot 1 is free.
 * @param {Storage} storage
 */
function moveOldSave(storage) {
  const old = storage.getItem(OLD_KEY);
  if (old === null || storage.getItem(key(1)) !== null) return;
  storage.setItem(key(1), old);
  storage.removeItem(OLD_KEY);
}

/**
 * @param {Storage} storage
 * @param {number} slot
 * @param {import('./engine/state.js').GameState} state
 */
export function saveGame(storage, slot, state) {
  // The player's flags and names are the record's, not the slot's (D262).
  storage.setItem(key(slot), serialize(withoutPlayer(state)));
  storage.setItem(LAST_KEY, String(slot));
}

/**
 * The slot played last, or null.
 * @param {Storage} storage
 */
export function lastSlot(storage) {
  const slot = Number(storage.getItem(LAST_KEY));
  return SLOTS.includes(slot) ? slot : null;
}

/**
 * The game in a slot, migrated to the current version, or null if the slot is
 * empty. A save that can't be read is left where it is and reported, never
 * overwritten silently.
 * @param {Storage} storage
 * @param {number} slot
 * @returns {Loaded}
 */
export function loadGame(storage, slot) {
  moveOldSave(storage);
  const text = storage.getItem(key(slot));
  if (text === null) return { state: null };
  try {
    return { state: deserialize(text) };
  } catch (e) {
    return { state: null, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Every slot, for the title screen.
 * @param {Storage} storage
 * @returns {(Loaded & { slot: number })[]}
 */
export function listSlots(storage) {
  return SLOTS.map((slot) => ({ slot, ...loadGame(storage, slot) }));
}

/**
 * A game as a file to keep (9.3): its name from the character and the day,
 * and the save's own text, the same as in a slot.
 * @param {import('./engine/state.js').GameState} state
 * @param {Date} today  From the page (the engine never reads a clock, D7).
 */
export function exportGame(state, today) {
  const who = state.character.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';
  const day = today.toISOString().slice(0, 10);
  // Only the character goes in the file, not the player record (D262): the cat stays on this device.
  return { name: `roll-for-fishing-${who}-${day}.json`, text: serialize(withoutPlayer(state)) };
}

/**
 * A game from a file (9.3), migrated to the current version, or why it can't
 * be read.
 * @param {string} text
 * @returns {Loaded}
 */
export function importGame(text) {
  try {
    const state = deserialize(text);
    if (!state?.character?.name || !state.streams) return { state: null, error: 'Not a saved game' };
    return { state };
  } catch (e) {
    return { state: null, error: e instanceof Error ? e.message : String(e) };
  }
}

// ---------- The player record (8.40, D262) ----------

/**
 * The player record, or an empty one: none written yet, or one that can't be read (left in storage, never
 * overwritten until the next write).
 * @param {Storage} storage
 * @returns {import('./engine/player.js').PlayerRecord}
 */
export function loadPlayer(storage) {
  const text = storage.getItem(PLAYER_KEY);
  if (text === null) return emptyRecord();
  try {
    return wholeRecord(JSON.parse(text));
  } catch {
    return emptyRecord();
  }
}

/**
 * @param {Storage} storage
 * @param {import('./engine/player.js').PlayerRecord} record
 */
export function savePlayer(storage, record) {
  storage.setItem(PLAYER_KEY, JSON.stringify(record));
}

/**
 * @typedef {ReturnType<typeof playerPart>} Seen  The player's part of a game as it last saw the player record.
 */

/**
 * A game opened or started (D262): the player record laid over it, and the player's part as it now sees it, for
 * `savePlaying` to write back only what the game changes since.
 * @param {Storage} storage
 * @param {import('./engine/state.js').GameState} state
 * @returns {{ state: import('./engine/state.js').GameState, seen: Seen }}
 */
export function joinGame(storage, state) {
  const joined = withPlayer(state, loadPlayer(storage));
  return { state: joined, seen: playerPart(joined) };
}

/**
 * A game being played, saved (D262): its slot without the player's part, and the player record with what the game
 * changed of it since `seen`, so another tab's change made meanwhile stays.
 * @param {Storage} storage
 * @param {number} slot
 * @param {import('./engine/state.js').GameState} state
 * @param {Seen} seen
 * @returns {Seen}  What the game has now seen, for the next save.
 */
export function savePlaying(storage, slot, state, seen) {
  saveGame(storage, slot, state);
  const record = loadPlayer(storage);
  const next = keptPlayer(record, state, seen);
  if (JSON.stringify(next) !== JSON.stringify(record)) savePlayer(storage, next);
  return playerPart(state);
}

/**
 * A slot's character leaving it, before a new game or an imported one takes the slot or the slot is deleted: one of
 * level 1 or more goes into the guest book, "Never heard from again." (`gone`). An empty slot, a save that can't be
 * read and a character still at level 0 leave no line, and so does one coming back in an import of themselves (the
 * same seed and name: a backup restored, D274).
 * @param {Storage} storage
 * @param {number} slot
 * @param {import('./engine/state.js').GameState} [incoming]  The game about to take the slot, if one is.
 * @returns {import('./engine/player.js').BookLine | null}  The line written, if any.
 */
export function retireGame(storage, slot, incoming) {
  const { state } = loadGame(storage, slot);
  if (state && incoming && incoming.seed === state.seed && incoming.character.name === state.character.name) return null;
  const line = state && bookLine(state, 'gone');
  if (!line) return null;
  const record = loadPlayer(storage);
  savePlayer(storage, { ...record, book: [...record.book, line] });
  return line;
}

/**
 * A slot emptied, its character into the guest book first (`retireGame`); the title screen's Delete (8.43).
 * @param {Storage} storage
 * @param {number} slot
 * @returns {import('./engine/player.js').BookLine | null}  The guest book's line written, if any.
 */
export function deleteGame(storage, slot) {
  const line = retireGame(storage, slot);
  storage.removeItem(key(slot));
  if (lastSlot(storage) === slot) storage.removeItem(LAST_KEY);
  return line;
}
