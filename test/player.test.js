// @ts-check
// The player record (8.40, D262): the old cat's arc kept beside the three slots, shared by every character; a new
// game finding the cat where it was; the guest book's line for a character written over or deleted; an exported
// save carrying only its character.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrive } from '../src/engine/events.js';
import { hotspotsHere } from '../src/engine/hotspots.js';
import { emptyRecord, keptPlayer, playerFlags, playerNames, playerPart, withPlayer, withoutPlayer, wholeRecord } from '../src/engine/player.js';
import { newGame } from '../src/engine/state.js';
import { content } from '../src/generated/content.js';
import {
  PLAYER_KEY,
  deleteGame,
  exportGame,
  importGame,
  joinGame,
  lastSlot,
  loadGame,
  loadPlayer,
  retireGame,
  saveGame,
  savePlaying,
  slotKey,
} from '../src/save.js';
import { t } from '../src/strings.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A stand-in for localStorage, and what's in it. */
function memoryStorage() {
  /** @type {Record<string, string>} */
  const data = {};
  return {
    data,
    getItem: (/** @type {string} */ k) => data[k] ?? null,
    setItem: (/** @type {string} */ k, /** @type {string} */ v) => void (data[k] = v),
    removeItem: (/** @type {string} */ k) => void delete data[k],
  };
}

/** A new game, its welcome behind it, on the town's square with the town open. */
const onSquare = (seed = 1, name = 'Testek', xp = 0) => {
  const g = newGame({ seed, character: { name, gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp, perks: {} } });
  return /** @type {GameState} */ (
    structuredClone({ ...g, eventsSeen: { welcome: 1, 'innkeeper-first': 1, 'innkeeper-herb': 1 }, location: 'town', spot: 'square', places: { town: 'open' }, flags: { 'town-open': true, 'met-innkeeper': true } })
  );
};

/** A fish of a rarity, for the bucket. */
const fishOf = (/** @type {string} */ rarity, size = 20) => ({ fish: { species: 'roach', subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity }, count: 1 });

/** The cat's whole arc done, as old-cat-trusts leaves it (test/old-cat.test.js plays it through). @param {GameState} s */
const catAtInn = (s) => ({ ...s, flags: { ...s.flags, 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, names: { ...s.names, cat: 'Smudge' } });

test('the player record lists the old cat: its counter and flags, its name, never a timer (D262)', () => {
  assert.deepEqual([...playerFlags()].sort(), ['cat-at-inn', 'cat-met', 'cat-named', 'cat-trust']);
  assert.deepEqual(playerNames(), ['cat']);
  assert.ok(!playerFlags().includes('cat-fed') && !playerFlags().includes('cat-petted'), 'the daily feeding and petting stay in the slot');
  assert.equal(content.rules.player.id, 'player');
});

test('a record from storage is made whole; one that cannot be read is an empty one, left where it is', () => {
  assert.deepEqual(wholeRecord(null), emptyRecord());
  assert.deepEqual(wholeRecord({ flags: { 'cat-trust': 3 }, book: 'x', extra: 1 }), { ...emptyRecord(), flags: { 'cat-trust': 3 } });
  const storage = memoryStorage();
  assert.deepEqual(loadPlayer(storage), emptyRecord(), 'none yet: empty, so the record starts empty (no old games to merge)');
  storage.setItem(PLAYER_KEY, '{not json');
  assert.deepEqual(loadPlayer(storage), emptyRecord());
  assert.equal(storage.data[PLAYER_KEY], '{not json', 'not overwritten by reading');
});

test("the player's flags and names go to the record, never the slot; a new game in another slot finds the cat by the fire", () => {
  const storage = memoryStorage();
  // Slot 1: the cat's arc played to the end.
  let a = joinGame(storage, onSquare(1, 'Borek'));
  assert.equal(a.state.flags['cat-trust'], undefined);
  const done = { ...catAtInn(a.state), timers: { ...a.state.timers, 'cat-fed': { time: a.state.time + 600 } } };
  savePlaying(storage, 1, done, a.seen);

  const slot1 = JSON.parse(storage.data[slotKey(1)]);
  for (const name of playerFlags()) assert.equal(slot1.flags[name], undefined, `${name} not in the slot`);
  assert.equal(slot1.names.cat, undefined, "the cat's name not in the slot");
  assert.ok(slot1.timers['cat-fed'], 'the daily feeding stays in the slot');
  assert.equal(slot1.flags['town-open'], true, "the character's own flags stay");
  assert.deepEqual(loadPlayer(storage).flags, { 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true });
  assert.deepEqual(loadPlayer(storage).names, { cat: 'Smudge' });

  // Slot 1 loaded again: the slot alone has no cat; joined with the record, it is all there.
  const loaded = /** @type {GameState} */ (loadGame(storage, 1).state);
  assert.equal(loaded.flags['cat-at-inn'], undefined);
  assert.equal(joinGame(storage, loaded).state.flags['cat-at-inn'], true);

  // Slot 2, a new character: the cat already met, named and by the fire; no first meeting to play again.
  const b = joinGame(storage, onSquare(2, 'Zofia'));
  assert.equal(b.state.flags['cat-trust'], 14);
  assert.equal(b.state.names.cat, 'Smudge');
  assert.equal(b.state.timers['cat-fed'], undefined, 'fed today in slot 1, not in slot 2: once a day per slot');
  const withFish = { ...b.state, bucket: [fishOf('common')] };
  assert.deepEqual(arrive(structuredClone(withFish)), [], 'old-cat-meets does not start again');
  assert.equal(hotspotsHere(b.state).find((h) => h.id.startsWith('cat-')), undefined, 'not on the square');
  assert.ok(hotspotsHere({ ...b.state, spot: 'inn' }).some((h) => h.id === 'cat-asleep'), 'asleep by the hearth on day one');

  // And with an empty record, a new game meets the cat as before.
  const fresh = joinGame(memoryStorage(), { ...onSquare(3), bucket: [fishOf('common')] }).state;
  assert.deepEqual(arrive(fresh), [{ type: 'event-started', event: 'old-cat-meets' }]);
});

test('two slots open at once: each writes back only what it changed, so neither undoes the other (D262)', () => {
  const storage = memoryStorage();
  savePlaying(storage, 1, catAtInn(joinGame(storage, onSquare(1)).state), { flags: {}, names: {} });
  // Two tabs open, both having seen the cat at 14.
  const a = joinGame(storage, onSquare(1));
  const b = joinGame(storage, onSquare(2));
  // Tab A feeds it more.
  savePlaying(storage, 1, { ...a.state, flags: { ...a.state.flags, 'cat-trust': 16 } }, a.seen);
  assert.equal(loadPlayer(storage).flags['cat-trust'], 16);
  // Tab B saves a cast with its older view of the cat: the record keeps A's 16.
  const seenB = savePlaying(storage, 2, { ...b.state, xp: 1 }, b.seen);
  assert.equal(loadPlayer(storage).flags['cat-trust'], 16);
  // Tab B taken up the record (the page's storage event), then changes something of its own: written.
  const bNow = withPlayer(b.state, loadPlayer(storage));
  assert.equal(bNow.flags['cat-trust'], 16);
  savePlaying(storage, 2, { ...bNow, names: { ...bNow.names, cat: 'Old Tom' } }, seenB);
  assert.deepEqual(loadPlayer(storage).names, { cat: 'Old Tom' });
  assert.equal(loadPlayer(storage).flags['cat-trust'], 16);

  // keptPlayer on its own: a flag cleared in the game is cleared in the record.
  const rec = { ...emptyRecord(), flags: { 'cat-met': true } };
  const seen = playerPart(withPlayer(onSquare(), rec));
  assert.deepEqual(keptPlayer(rec, withoutPlayer(onSquare()), seen).flags, {});
});

test('a character of level 1 or more written over or deleted goes into the guest book: "Never heard from again."', () => {
  const storage = memoryStorage();
  const level0 = onSquare(1, 'Nobody', 0);
  const level1 = onSquare(2, 'Borek', content.rules.levels.xp[1]);
  level1.character.look = { ...level1.character.look, people: 'dwarf' };
  saveGame(storage, 1, level0);
  saveGame(storage, 2, level1);

  assert.equal(retireGame(storage, 3), null, 'an empty slot: no line');
  assert.equal(retireGame(storage, 1), null, 'still level 0: no line');
  const line = retireGame(storage, 2);
  assert.deepEqual(line, { name: 'Borek', people: 'dwarf', classId: 'fish-fighter', gender: 'f', level: 1, ending: 'gone' });
  assert.deepEqual(loadPlayer(storage).book, [line]);
  assert.equal(t(`book.ending.${line?.ending}`), 'Never heard from again.');
  // A backup of the same character imported over its slot: no line (D274).
  assert.equal(retireGame(storage, 2, level1), null, 'the same character back: no line');
  assert.equal(loadPlayer(storage).book.length, 1);

  // Deleted: the line, then the slot empty, and Continue no longer points at it.
  saveGame(storage, 2, level1);
  assert.equal(lastSlot(storage), 2);
  assert.equal(deleteGame(storage, 2)?.name, 'Borek', 'the line written, for the title screen to say');
  assert.equal(storage.data[slotKey(2)], undefined);
  assert.equal(lastSlot(storage), null);
  assert.equal(loadPlayer(storage).book.length, 2);
  assert.equal(deleteGame(storage, 1), null, 'level 0 deleted: no line');
  assert.equal(loadPlayer(storage).book.length, 2);

  // A save that can't be read leaves no line, and can still be deleted.
  storage.setItem(slotKey(3), '{broken');
  deleteGame(storage, 3);
  assert.equal(storage.data[slotKey(3)], undefined);
  assert.equal(loadPlayer(storage).book.length, 2);
});

test('an exported save carries only its character, not the player record; imported, the cat is the device\'s', () => {
  const here = memoryStorage();
  const playing = catAtInn(joinGame(here, onSquare(1, 'Borek')).state);
  const file = exportGame(playing, new Date('2026-12-17T12:00:00Z'));
  const saved = JSON.parse(file.text);
  for (const name of playerFlags()) assert.equal(saved.flags[name], undefined, `${name} not in the file`);
  assert.equal(saved.names.cat, undefined);
  assert.equal(saved.character.name, 'Borek');

  // Another device, with no cat: the imported character meets it anew.
  const there = memoryStorage();
  const imported = /** @type {GameState} */ (importGame(file.text).state);
  assert.equal(joinGame(there, imported).state.flags['cat-at-inn'], undefined);
  // This device, with the cat by the fire: the imported character finds it there.
  savePlaying(here, 1, playing, { flags: {}, names: {} });
  assert.equal(joinGame(here, imported).state.flags['cat-at-inn'], true);
});
