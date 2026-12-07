// @ts-check
// Perks (R6.3, D96): what each level offers, choosing, the level-1 perk given
// without a choice, passive perks in the game values, and old saves.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, newGame } from '../src/engine/state.js';
import { valuesFor } from '../src/engine/game.js';
import { offers, owedLevels, perkSources, settlePerks, takePerk } from '../src/engine/perks.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const XP = content.rules.levels.xp;

/**
 * @param {string} classId
 * @param {number} level
 * @param {number} [seed]
 */
function character(classId, level, seed = 1) {
  return newGame({
    seed,
    character: { name: 'Testek', gender: 'f', classId, stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: XP[level], perks: {} },
  });
}

test('every class has one perk at level 1 and a passive and an active at 3 and 5; the Wizard two actives at 3; the Fighter two passives at 7', () => {
  for (const c of Object.values(content.classes)) {
    const s = character(c.id, 8);
    assert.equal(offers(s, 1).length, 1, c.id);
    for (const level of [3, 5]) {
      const kinds = offers(s, level).map((id) => content.perks[id].kind);
      // Recall or Look Underwater (D217).
      const want = c.id === 'fishing-wizard' && level === 3 ? ['active', 'active'] : ['passive', 'active'];
      assert.deepEqual(kinds, want, `${c.id} level ${level}`);
    }
    // Level 7 gives something only to the Fighter, two passives (D218).
    assert.deepEqual(offers(s, 7), c.id === 'fish-fighter' ? ['ambidextrous-angling', 'overwhelm'] : [], `${c.id} level 7`);
  }
  assert.deepEqual(offers(character('fishing-wizard', 8), 3), ['look-underwater', 'recall']);
  assert.deepEqual(offers(character('fish-fighter', 8), 5), ['deep-dive', 'full-force']);
});

test('a saved Fighter that took Overwhelm at level 5 keeps it, and level 7 gives Ambidextrous Angling alone (D218)', () => {
  const old = character('fish-fighter', 7);
  const kept = { ...old, character: { ...old.character, perks: { 1: 'jump-in', 2: 'steady-hands', 3: 'heavy-hand', 4: 'magpie-eye', 5: 'overwhelm', 6: 'fish-sense' } } };
  assert.deepEqual(offers(kept, 7), ['ambidextrous-angling'], 'Overwhelm held already');
  const settled = settlePerks(kept);
  assert.deepEqual(settled.taken, ['ambidextrous-angling'], 'given without a choice');
  assert.equal(settled.state.character.perks[5], 'overwhelm');
  assert.equal(valuesFor(settled.state).flat.playerVantage, 1, 'and Overwhelm still works');
});

test("a Wizard's level 4 always offers Rift Fishing, beside one drawn as usual; not taken, it may come again (D217)", () => {
  let again = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = character('fishing-wizard', 8, seed);
    const choice = offers(s, 4);
    assert.equal(choice.length, 2);
    assert.equal(choice[0], 'rift-fishing', `seed ${seed}`);
    assert.notEqual(choice[1], 'rift-fishing');
    // Taken, it is never offered again; passed over, it can be drawn at 6 and 8.
    const took = { ...s, character: { ...s.character, perks: { 4: 'rift-fishing' } } };
    for (const level of [6, 8]) assert.ok(!offers(took, level).includes('rift-fishing'));
    const passed = { ...s, character: { ...s.character, perks: { 4: choice[1] } } };
    if ([6, 8].some((level) => offers(passed, level).includes('rift-fishing'))) again++;
  }
  assert.ok(again > 0, 'drawn again at 6 or 8 now and then');
  // Only the wizard's.
  for (const classId of ['fish-fighter', 'rogue-fisher']) assert.ok(!offers(character(classId, 8), 4).includes('rift-fishing'));
});

test('a saved Wizard keeps its perks; a class perk it holds is not offered again (D217)', () => {
  // Took Look Underwater at level 2, when it had no level, and Rift Fishing at 3.
  const old = character('fishing-wizard', 4);
  const kept = { ...old, character: { ...old.character, perks: { 1: 'summon-fish', 2: 'look-underwater', 3: 'rift-fishing' } } };
  assert.deepEqual(owedLevels(kept), [4]);
  assert.ok(!offers(kept, 4).includes('rift-fishing'), 'held already');
  assert.equal(offers(kept, 4).length, 2);
  // Not yet at level 3: Recall alone, given without a choice.
  const before = { ...old, character: { ...old.character, xp: XP[3], perks: { 1: 'summon-fish', 2: 'look-underwater' } } };
  assert.deepEqual(offers(before, 3), ['recall']);
  assert.deepEqual(settlePerks(before).taken, ['recall']);
});

test('universal levels offer two universal perks, the same two after a reload', () => {
  const s = character('fish-fighter', 8);
  for (const level of content.rules.levels.universal) {
    const choice = offers(s, level);
    assert.equal(choice.length, 2);
    assert.notEqual(choice[0], choice[1]);
    for (const id of choice) assert.equal(content.perks[id].class, 'any');
    assert.deepEqual(offers(/** @type {GameState} */ (structuredClone(s)), level), choice);
  }
});

test('a non-repeatable universal perk taken is never offered again', () => {
  // Over many seeds, Bigger Bucket comes up at level 2 sometimes; take it there.
  for (let seed = 1; seed < 60; seed++) {
    let s = settlePerks(character('fish-fighter', 6, seed)).state;
    if (!offers(s, 2).includes('bigger-bucket')) continue;
    s = takePerk(s, 'bigger-bucket');
    assert.equal(s.character.perks[2], 'bigger-bucket');
    s = takePerk(s, offers(s, 3)[0]);
    assert.ok(!offers(s, 4).includes('bigger-bucket'));
    return;
  }
  assert.fail('Bigger Bucket never came up');
});

test('the level-1 perk is given without a choice; later levels wait, lowest first', () => {
  const { state, taken } = settlePerks(character('fish-fighter', 4));
  assert.deepEqual(taken, ['jump-in']);
  assert.deepEqual(owedLevels(state), [2, 3, 4]);
  // Only the lowest owed level can be chosen.
  const level3 = offers(state, 3)[0];
  assert.equal(takePerk(state, level3), state);
  const s2 = takePerk(state, offers(state, 2)[1]);
  assert.deepEqual(owedLevels(s2), [3, 4]);
  // Something not on offer changes nothing.
  assert.equal(takePerk(s2, 'gut'), s2);
});

test("a level-0 character is owed nothing", () => {
  const s = character('rogue-fisher', 0);
  assert.deepEqual(owedLevels(s), []);
  assert.deepEqual(settlePerks(s).taken, []);
});

test('passive perks change the game values; actives add nothing', () => {
  let s = character('fish-fighter', 7);
  s = { ...s, character: { ...s.character, perks: { 1: 'jump-in', 3: 'heavy-hand', 7: 'overwhelm' } } };
  const v = valuesFor(s).flat;
  assert.equal(v.naturalCatch, 19);
  assert.equal(v.playerVantage, 1);
  assert.equal(v.vantageStacks, 1);
  assert.deepEqual(perkSources(s).map((p) => p.label), ['heavy-hand', 'overwhelm']);
});

test('a repeatable perk taken twice counts twice', () => {
  let s = character('fish-fighter', 4);
  const none = valuesFor({ ...s, character: { ...s.character, perks: {} } }).flat.fishingSkill;
  s = { ...s, character: { ...s.character, perks: { 2: 'steady-hands', 4: 'steady-hands' } } };
  // Against the same moment without them: the cold may take some off (R19.2).
  assert.equal(valuesFor(s).flat.fishingSkill - none, 2);
});

test('a save from before perks loads with none taken', () => {
  const s = character('rogue-fisher', 4);
  const old = { ...structuredClone(s), version: 4, character: { ...s.character } };
  delete (/** @type {any} */ (old.character).perks);
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.version, SAVE_VERSION);
  assert.deepEqual(loaded.character.perks, {});
  assert.deepEqual(settlePerks(loaded).taken, ['gut']);
});
