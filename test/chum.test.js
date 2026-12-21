// @ts-check
// Chum and the two consumable slots (8.48, D280).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/engine/state.js';
import { castLine, poolKey, valuesFor } from '../src/engine/game.js';
import { chumBuffs, chumHere, throwChum } from '../src/engine/chum.js';
import { CONSUMABLE_SLOTS, consumableSlots, setConsumable, useConsumable } from '../src/engine/consumables.js';
import { stepTime } from '../src/engine/passage.js';
import { tended } from '../src/engine/pool.js';
import { nextSunrise } from '../src/engine/time.js';
import { sizeBands } from '../src/engine/fish.js';
import { diceFrom } from '../src/engine/state.js';
import { content } from '../src/generated/content.js';

const character = {
  name: 'Testek',
  gender: /** @type {const} */ ('f'),
  classId: 'rogue',
  stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 },
  luck: 0,
  xp: 0,
};
/** @param {{ id: string, count: number }[]} bags @param {number} [seed] */
const withBags = (bags, seed = 1) => ({ ...newGame({ seed, character }), bags });

test('the chum is consumables the Alchemist trades, each with a use as chum (8.48)', () => {
  const offers = new Set(content.vendors.alchemist.offers.map((/** @type {{ gives: { item?: string } }} */ o) => o.gives.item));
  for (const id of ['greedy-chum', 'fattening-chum', 'drowsy-chum', 'steady-hand-draught', 'true-aim-tonic']) {
    assert.equal(content.items[id].category, 'consumable', id);
    assert.ok(offers.has(id), `${id}: the Alchemist trades it`);
  }
  for (const id of ['greedy-chum', 'fattening-chum', 'drowsy-chum']) assert.ok(content.items[id].use.chum, id);
});

test('greedy chum makes every fish at that spot greedy until sunrise, and only there (D280)', () => {
  const start = withBags([{ id: 'greedy-chum', count: 2 }]);
  const before = valuesFor(start).flat.greedyChance;
  const { state, events } = throwChum(start, 'greedy-chum');
  assert.notEqual(state, start);
  assert.deepEqual(events, [{ type: 'chum-thrown', item: 'greedy-chum' }]);
  assert.deepEqual(state.bags, [{ id: 'greedy-chum', count: 1 }], 'one is used up');
  const chum = state.pools[poolKey(state)].chum;
  assert.deepEqual(chum, [{ id: 'greedy-chum', until: nextSunrise(start.time) }], 'kept in the pool, to the next sunrise');
  assert.equal(valuesFor(state).flat.greedyChance, before + 100, 'every fish greedy here');
  assert.equal(chumBuffs(state).length, 1, 'shown on the buff bar while here');
  assert.equal(state.buffs.length, start.buffs.length, 'not a buff on the player');

  // At another spot it stays behind.
  const other = content.locations[state.location].spots.find((/** @type {{ id: string }} */ s) => s.id !== state.spot);
  const away = { ...state, spot: other.id };
  assert.equal(valuesFor(away).flat.greedyChance, before, 'not at another spot');
  assert.equal(chumHere(away).length, 0);

  // At sunrise it has run out.
  const spent = { ...state, time: chum[0].until };
  assert.equal(valuesFor(spent).flat.greedyChance, before, 'gone at sunrise');

  // Thrown again, it starts over rather than stacking.
  const again = throwChum({ ...state, time: state.time + 30 }, 'greedy-chum').state;
  assert.equal(again.pools[poolKey(again)].chum.length, 1);
  assert.equal(valuesFor(again).flat.greedyChance, before + 100);
});

test('greedy chum: a fish that bites there comes up with something on it (D106)', () => {
  let found = 0;
  for (let seed = 1; seed <= 40 && !found; seed++) {
    const s = throwChum(withBags([{ id: 'greedy-chum', count: 1 }], seed), 'greedy-chum').state;
    const out = castLine(s, 0);
    if (out.cast.line.kind === 'fish' && out.cast.line.carried) found++;
  }
  assert.ok(found > 0, 'a greedy fish came up');
});

test('drowsy chum takes 2 off the fish\'s roll, named for the chum (D280)', () => {
  const s = throwChum(withBags([{ id: 'drowsy-chum', count: 1 }]), 'drowsy-chum').state;
  assert.equal(valuesFor(s).flat.fishResistance, -2);
  let seen = false;
  for (let now = 0; now < 40 && !seen; now++) {
    const out = castLine({ ...s, streams: { ...s.streams, line: s.streams.line + now } }, 0);
    const roll = out.cast.rolls.find((r) => r.kind === 'resistance');
    if (roll) {
      seen = true;
      assert.ok(roll.mods.some((m) => m.label === 'drowsy-chum' && m.value === -2), JSON.stringify(roll.mods));
      assert.equal(roll.total, roll.result + roll.mods.reduce((sum, m) => sum + m.value, 0));
    }
  }
  assert.ok(seen, 'a fish bit');
});

test('fattening chum grows every fish in the pool a size band at once, from the pool stream (D280)', () => {
  const start = tended(withBags([{ id: 'fattening-chum', count: 1 }]));
  const key = poolKey(start);
  const pool = start.escaped[key];
  assert.ok(pool.length > 0, 'a stocked pool');
  const { state, events } = throwChum(start, 'fattening-chum');
  const top = sizeBands().length - 1;
  const after = state.escaped[key];
  assert.equal(after.length, pool.length);
  for (let i = 0; i < pool.length; i++) {
    assert.equal(after[i].band, Math.min(pool[i].band + 1, top), `fish ${i}`);
    if (pool[i].band < top) assert.ok(after[i].difficulty >= pool[i].difficulty, 'no easier for its size');
  }
  assert.equal(events[0].grown, pool.filter((f) => f.band < top).length);
  // Only the pool stream drew.
  for (const label of Object.keys(start.streams)) {
    if (label === 'pool') assert.notEqual(state.streams.pool, start.streams.pool);
    else assert.equal(state.streams[label], start.streams[label], label);
  }
  // A one-off: nothing stays in the water.
  assert.equal(state.pools[key].chum, undefined);
  assert.equal(chumBuffs(state).length, 0);
  // The same throw on the same state grows them the same way (D4).
  assert.deepEqual(throwChum(start, 'fattening-chum').state.escaped[key], after);
});

test('chum stocks an unstocked pool first, then grows it (D53)', () => {
  const start = withBags([{ id: 'fattening-chum', count: 1 }]);
  assert.equal(start.pools[poolKey(start)], undefined);
  const { state } = throwChum(start, 'fattening-chum');
  const stocked = tended(start);
  const key = poolKey(start);
  // The same fish the pool would have been stocked with, each grown.
  assert.deepEqual(state.escaped[key].map((f) => f.species), stocked.escaped[key].map((f) => f.species));
  assert.deepEqual(state.escaped[key], throwChum(stocked, 'fattening-chum').state.escaped[key]);
});

test('chum needs water: not in town, nothing used up', () => {
  const s = { ...withBags([{ id: 'greedy-chum', count: 1 }]), location: 'town', spot: null };
  const out = throwChum(s, 'greedy-chum');
  assert.equal(out.state, s);
  assert.equal(out.events[0].type, 'chum-no-water');
});

test('spent chum is gone from the pool at its turn', () => {
  const s = throwChum(withBags([{ id: 'greedy-chum', count: 1 }]), 'greedy-chum').state;
  const key = poolKey(s);
  const until = s.pools[key].chum[0].until;
  const late = structuredClone(s);
  const { dice, commit } = diceFrom(late);
  while (late.time < until + 6 * 60) stepTime(late, dice);
  late.streams = commit();
  assert.equal(late.pools[key].chum, undefined);
});

test('two consumable slots: set, moved, emptied; an old state has both empty (D280)', () => {
  const s = withBags([{ id: 'greedy-chum', count: 1 }, { id: 'calming-draught', count: 2 }]);
  assert.equal(CONSUMABLE_SLOTS, 2);
  assert.deepEqual(consumableSlots(s), [null, null]);
  const one = setConsumable(s, 0, 'greedy-chum');
  assert.deepEqual(consumableSlots(one), ['greedy-chum', null]);
  const two = setConsumable(one, 1, 'calming-draught');
  assert.deepEqual(consumableSlots(two), ['greedy-chum', 'calming-draught']);
  // The same item in the other slot moves, as WoW's bar keeps it once.
  assert.deepEqual(consumableSlots(setConsumable(two, 1, 'greedy-chum')), [null, 'greedy-chum']);
  assert.deepEqual(consumableSlots(setConsumable(two, 0, null)), [null, 'calming-draught']);
  // Only what can be used from the bags.
  assert.equal(setConsumable(s, 0, 'bent-fork'), s);
  assert.equal(setConsumable(s, 2, 'greedy-chum'), s);
});

test('using from a slot is using from the bags: chum thrown, a potion drunk', () => {
  const s = withBags([{ id: 'greedy-chum', count: 1 }, { id: 'steady-hand-draught', count: 1 }, { id: 'true-aim-tonic', count: 1 }]);
  const thrown = useConsumable(s, 'greedy-chum');
  assert.equal(thrown.events[0].type, 'chum-thrown');
  const drunk = useConsumable(thrown.state, 'steady-hand-draught');
  assert.ok(drunk.events.some((e) => e.type === 'buff-gained' && e.buff === 'steady-hand-draught'));
  assert.equal(valuesFor(drunk.state).flat.fishingSkill, valuesFor(s).flat.fishingSkill + 5, '+5 skill');
  assert.equal(drunk.state.buffs.find((b) => b.id === 'steady-hand-draught')?.casts, 12, 'for 12 casts');
  const aimed = useConsumable(drunk.state, 'true-aim-tonic').state;
  assert.equal(Math.max(0, valuesFor(aimed).flat.castScatter), 0, 'no scatter');
  assert.equal(aimed.buffs.find((b) => b.id === 'true-aim-tonic')?.until, aimed.time + 12 * 60, 'for 12 hours');
  // None left: nothing happens.
  assert.equal(useConsumable(aimed, 'greedy-chum').state, aimed);
});
