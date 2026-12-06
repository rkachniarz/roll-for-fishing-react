// @ts-check
// Goblin gear (8.17, D193): an item's `rolled` effects, rolled from the gear
// stream every time the line goes out, with a fixture item in place of the
// goblin pieces 8.18 will write.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, deserialize, newGame } from '../src/engine/state.js';
import { castLine, strikeLine, tick } from '../src/engine/game.js';
import { effectSign } from '../src/engine/values.js';
import { effectLine } from '../src/ui/effects.js';
import { describeBuff } from '../src/ui/buffbar.js';
import { rolledSigns } from '../tools/content.mjs';
import { tended } from '../src/engine/pool.js';
import { content } from '../src/generated/content.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/game.js').GameCast} GameCast */

const ROD = 'test-goblin-rod';
const TRINKET = 'test-goblin-trinket';
const EVERY_FACE = Array.from({ length: 20 }, (_, i) => i + 1);

/**
 * A new game with a fixture piece of goblin gear equipped, rolling `rolled`.
 * @param {any} rolled
 * @param {{ seed?: number, slot?: 'rod' | 'trinket' }} [options]
 */
function geared(rolled, { seed = 1, slot = 'rod' } = {}) {
  const id = slot === 'rod' ? ROD : TRINKET;
  content.items[id] = { id, category: 'treasure', name: 'Test goblin gear', rarity: 'rare', value: 0, slot, devOnly: true, rolled };
  const state = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, treasureFind: 7 }, luck: 0, xp: 0 } });
  if (slot === 'rod') state.equipped.rod = { id, count: 1 };
  else state.equipped.trinket1 = { id, count: 1 };
  return state;
}

test.afterEach(() => {
  delete content.items[ROD];
  delete content.items[TRINKET];
});

/**
 * Casts until the line is as wanted.
 * @param {GameState} state
 * @param {(cast: GameCast) => boolean} wanted
 */
function castUntil(state, wanted) {
  for (let i = 0; i < 500; i++) {
    const out = castLine(state, 0);
    if (wanted(out.cast)) return out;
    state = { ...out.state, missStreak: 0 };
  }
  throw new Error('never came up');
}

/** Strikes `ms` after the splash, answering a manoeuvre as quickly. */
function strikeAfter(/** @type {GameState} */ state, /** @type {GameCast} */ cast, ms) {
  const bitten = tick(state, cast, cast.biteAt);
  const out = strikeLine(bitten.state, bitten.cast, cast.biteAt + ms);
  return out.cast.phase === 'fight' ? strikeLine(out.state, out.cast, out.cast.fightAt + ms) : out;
}

/** @param {{ type: string }[]} events */
const gearEvent = (events) => /** @type {any} */ (events.find((e) => e.type === 'gear'));

test('an extra signed die on every catch roll, named for the piece, from the gear stream alone', () => {
  const state = geared({ effects: [{ value: 'fishingSkill', add: '±5' }] });
  const seen = new Set();
  let s = state;
  for (let i = 0; i < 300; i++) {
    const out = castLine(s, 0);
    const rolled = gearEvent(out.events).effects[0].add;
    seen.add(rolled);
    if (out.cast.line.kind === 'fish') assert.ok(out.cast.line.player.mods.some((m) => m.label === ROD && m.value === rolled), 'in the catch roll');
    s = { ...out.state, missStreak: 0 };
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  // The same cast without the piece's die: the same line, and only the gear stream has moved differently (D4).
  const out = castLine(state, 0);
  const plain = structuredClone(state);
  delete content.items[ROD].rolled;
  const without = castLine(plain, 0);
  // The kind as well as the fish, so two lines that aren't fish can't pass as the same by both being false.
  const what = (/** @type {GameCast} */ c) => ({ kind: c.line.kind, fish: c.line.kind === 'fish' ? c.line.fish : null });
  assert.deepEqual(what(without.cast), what(out.cast));
  for (const [label, at] of Object.entries(out.state.streams)) {
    if (label === 'gear') assert.notEqual(at, without.state.streams.gear);
    else assert.equal(at, without.state.streams[label], label);
  }
});

test('the coin is +5 or -5, and a signed d6 is -3 to +3 without 0', () => {
  const state = geared({ effects: [{ value: 'fishingSkill', add: '+5/-5' }, { value: 'fishFind', add: '±3' }] });
  const coin = new Set();
  const d6 = new Set();
  let s = state;
  for (let i = 0; i < 200; i++) {
    const out = castLine(s, 0);
    const [a, b] = gearEvent(out.events).effects;
    coin.add(a.add);
    d6.add(b.add);
    s = { ...out.state, missStreak: 0 };
  }
  assert.deepEqual([...coin].sort((a, b) => a - b), [-5, 5]);
  assert.deepEqual([...d6].sort((a, b) => a - b), [-3, -2, -1, 1, 2, 3]);
});

test('a shifting bonus counts in this cast only: the bite roll shows it', () => {
  const state = geared({ effects: [{ value: 'fishFind', add: 'd6' }] });
  const out = castLine(state, 0);
  const rolled = gearEvent(out.events).effects[0].add;
  const bite = out.cast.rolls.find((r) => r.kind === 'bite');
  assert.ok(bite?.mods.some((m) => m.label === ROD && m.value === rolled));
  // Nothing of it is kept: the next cast rolls again, and the recast after a missed splash doesn't inherit it.
  assert.deepEqual(out.cast.extra, []);
});

test('its own d20 every cast; something happens only on its faces (backfiring on a 1)', () => {
  const state = geared({ d20: [{ on: 1, do: 'snap' }] });
  let s = state;
  let ones = 0;
  for (let i = 0; i < 200; i++) {
    const out = castLine(s, 0);
    const e = gearEvent(out.events);
    assert.ok(e.d20 >= 1 && e.d20 <= 20, 'rolled every cast');
    assert.deepEqual(e.did, e.d20 === 1 ? ['snap'] : []);
    if (e.d20 === 1) ones++;
    s = { ...out.state, missStreak: 0 };
  }
  assert.ok(ones > 0 && ones < 30, `about one cast in twenty: ${ones}`);
});

test('a stunned fish: one bites, it doesn\'t fight, and any strike in time lands it', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'stun' }] });
  const { state: s, cast } = castLine(state, 0);
  assert.equal(cast.line.kind, 'fish', 'a fish bites for certain');
  if (cast.line.kind !== 'fish') return;
  assert.equal(cast.line.stunned, true);
  assert.equal(cast.line.fight, undefined);
  // However hard it would be, and however slow the strike.
  cast.line.required = 99;
  const out = strikeAfter(s, cast, 2000);
  assert.equal(out.cast.phase === 'done' && out.cast.outcome.result, 'caught');
});

test('everything scared off: the hook comes up empty, and the pool is untouched', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'scare' }] });
  const { state: s, cast } = castLine(state, 0);
  assert.deepEqual(cast.line, { kind: 'empty', reason: 'scared' });
  assert.deepEqual(s.escaped, tended(state).escaped);
  const out = strikeAfter(s, cast, 300);
  assert.ok(out.events.some((e) => e.type === 'empty' && e.reason === 'scared'));
});

test('a scare touches nothing on the water: a glint it lands on is not used up, nor hit (D193, D210)', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'scare' }] });
  state.features = [{ id: 'glint', x: 120, y: 120, uses: 1, born: 0 }];
  const out = castLine(state, 0, { landing: { x: 120, y: 120 } });
  assert.deepEqual(out.cast.line, { kind: 'empty', reason: 'scared' });
  assert.equal(out.state.features[0]?.uses, 1, 'still there, unused');
  assert.ok(!out.events.some((e) => e.type === 'feature-hit' || e.type === 'champion-hit' || e.type === 'shadow-hit'));
});

test('a snap on a splash missed: nothing snapped, so the piece does not rebuild and the bait stays (D195, D210)', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'snap' }] });
  state.equipped.bait = { id: 'bread-crumbs', count: 3 };
  const fish = castUntil(state, (c) => c.line.kind === 'fish');
  const bitten = tick(fish.state, fish.cast, fish.cast.biteAt);
  const missed = tick(bitten.state, bitten.cast, fish.cast.biteAt + 10_000);
  assert.equal(missed.cast.phase === 'done' && missed.cast.outcome.result, 'missed');
  assert.ok(!missed.state.buffs.some((b) => b.source === 'rebuilding'), 'no rebuilding');
  assert.equal(missed.state.equipped.bait?.count, 3, 'the bait kept');
});

test('a snapped line: a fish gets away whatever the roll, with the bait; anything else is gone', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'snap' }] });
  state.equipped.bait = { id: 'bread-crumbs', count: 3 };
  const fish = castUntil(state, (c) => c.line.kind === 'fish');
  assert.ok(fish.cast.line.kind === 'fish' && fish.cast.line.snapped);
  if (fish.cast.line.kind === 'fish') fish.cast.line.required = -99;
  const out = strikeAfter(fish.state, fish.cast, 300);
  assert.equal(out.cast.phase === 'done' && out.cast.outcome.result, 'escaped');
  assert.ok(out.events.some((e) => e.type === 'escaped' && e.snapped));
  assert.ok(out.events.some((e) => e.type === 'bait-lost'), 'the bait goes with it');
  assert.equal(out.state.equipped.bait?.count, 2);
  // Not a fish: an empty hook.
  const other = castUntil(state, (c) => c.line.kind !== 'fish');
  assert.deepEqual(other.cast.line, { kind: 'empty', reason: 'snapped' });
});

test('an extra item comes up with the line, but not for a line pulled out too early', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'item', table: 'common-junk' }] });
  const { state: s, cast } = castLine(state, 0);
  assert.equal(cast.gear?.items.length, 1);
  const found = /** @type {NonNullable<GameCast['gear']>} */ (cast.gear).items[0].id;
  const before = s.bags.find((b) => b.id === found)?.count ?? 0;
  const out = strikeAfter(s, cast, 300);
  assert.equal(out.state.bags.find((b) => b.id === found)?.count, before + 1 + (out.events.some((e) => e.type === 'found' && e.item === found) ? 1 : 0));
  assert.ok(out.events.some((e) => e.type === 'gear-item' && e.found === found && e.item === ROD));
  // Struck before the bite: nothing.
  const early = strikeLine(s, cast, 1);
  assert.equal(early.cast.phase === 'done' && early.cast.outcome.result, 'too-early');
  assert.ok(!early.events.some((e) => e.type === 'gear-item'));
  assert.deepEqual(early.state.bags, s.bags);
});

test('a loot table gives its count', () => {
  content.tables['test-goblin-loot'] = { id: 'test-goblin-loot', kind: 'loot', rewards: [{ id: 'vendor-trash', weight: 1, count: 2 }] };
  try {
    const state = geared({ d20: [{ on: EVERY_FACE, do: 'item', table: 'test-goblin-loot' }] });
    const { state: s, cast } = castLine(state, 0);
    assert.deepEqual(cast.gear?.items, [{ from: ROD, id: 'vendor-trash', count: 2 }]);
    const out = strikeAfter(s, cast, 300);
    assert.ok(out.events.some((e) => e.type === 'gear-item' && e.count === 2));
  } finally {
    delete content.tables['test-goblin-loot'];
  }
});

test('a singed hat: a buff given when the line comes back', () => {
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'buff', buff: 'queasy' }] }, { slot: 'trinket' });
  const { state: s, cast } = castLine(state, 0);
  assert.ok(!s.buffs.some((b) => b.id === 'queasy'), 'not yet');
  const out = strikeAfter(s, cast, 300);
  assert.ok(out.state.buffs.some((b) => b.id === 'queasy'));
  assert.ok(out.events.some((e) => e.type === 'buff-gained' && e.buff === 'queasy'));
});

test('the event meter jumps when the line comes back', () => {
  const run = (/** @type {number} */ add) => {
    const state = geared({ d20: [{ on: EVERY_FACE, do: 'meter', add }] });
    const { state: s, cast } = castLine(state, 0);
    return strikeAfter(s, cast, 300).state.eventMeter;
  };
  assert.equal(run(40) - run(1), 39);
});

test('pieces add up, in slot order; a scare beats a snap, and a snap beats a stun', () => {
  content.items[TRINKET] = { id: TRINKET, category: 'treasure', name: 'T', rarity: 'rare', value: 0, slot: 'trinket', rolled: { d20: [{ on: EVERY_FACE, do: 'stun' }] } };
  const state = geared({ d20: [{ on: EVERY_FACE, do: 'snap' }] });
  state.equipped.trinket1 = { id: TRINKET, count: 1 };
  const { cast, events } = castLine(state, 0);
  assert.deepEqual(events.filter((e) => e.type === 'gear').map((e) => e.item), [ROD, TRINKET]);
  if (cast.line.kind === 'fish') {
    assert.equal(cast.line.snapped, true);
    assert.equal(cast.line.stunned, undefined);
  }
  content.items[ROD].rolled = { d20: [{ on: EVERY_FACE, do: 'scare' }] };
  assert.deepEqual(castLine(state, 0).cast.line, { kind: 'empty', reason: 'scared' });
});

test('a snap leaves the piece rebuilding for 6 casts, its own d20 resting while its dice roll; a scare snaps nothing (8.19, D196)', () => {
  const state = geared({ effects: [{ value: 'fishingSkill', add: '±3' }], d20: [{ on: EVERY_FACE, do: 'snap' }] });
  const { state: s, cast } = castLine(state, 0);
  assert.deepEqual(cast.gear?.mend, [ROD]);
  assert.ok(!s.buffs.some((b) => b.source === 'rebuilding'), 'not until the line comes back');
  const out = strikeAfter(s, cast, 300);
  const buff = out.state.buffs.find((b) => b.source === 'rebuilding');
  assert.deepEqual(buff && { id: buff.id, debuff: buff.debuff, casts: buff.casts, item: buff.item }, { id: `rebuilding-${ROD}`, debuff: true, casts: 6, item: ROD });
  assert.ok(out.events.some((e) => e.type === 'gear-rebuilding' && e.item === ROD));
  assert.equal(describeBuff(/** @type {any} */ (buff)), 'Rebuilding…: The Test goblin gear is rebuilding', 'the piece named on the bar');
  // Six casts with its d20 resting, so no bang and no snap, while its signed die still rolls; the seventh bangs again.
  let g = { ...out.state, missStreak: 0 };
  for (let i = 0; i < 6; i++) {
    const next = castLine(g, 0);
    const rolled = gearEvent(next.events);
    assert.equal(rolled?.d20, undefined, `cast ${i + 1}: no d20`);
    assert.deepEqual(rolled?.did, [], `cast ${i + 1}: nothing bangs`);
    assert.equal(rolled?.effects.length, 1, `cast ${i + 1}: its ±3 still rolls`);
    assert.notEqual(next.state.streams.gear, g.streams.gear, 'its die drawn from the gear stream');
    assert.equal(next.cast.gear, undefined, 'no snap to mend');
    g = { ...next.state, missStreak: 0 };
  }
  assert.ok(!g.buffs.some((b) => b.source === 'rebuilding'), 'mended');
  assert.equal(typeof gearEvent(castLine(g, 0).events)?.d20, 'number', 'its d20 rolling again');
  // A scare beats a snap: the line never snapped, so nothing rebuilds.
  content.items[TRINKET] = { id: TRINKET, category: 'treasure', name: 'T', rarity: 'rare', value: 0, slot: 'trinket', rolled: { d20: [{ on: EVERY_FACE, do: 'scare' }] } };
  const both = { ...state, equipped: { ...state.equipped, trinket1: { id: TRINKET, count: 1 } } };
  assert.equal(castLine(both, 0).cast.gear, undefined);
});

test('a scare gives the event meter no empty hook bonus (8.19)', () => {
  let s = geared({ d20: [{ on: EVERY_FACE, do: 'scare' }] });
  const jumps = [];
  for (let i = 0; i < 80; i++) {
    const before = s.eventMeter;
    const { state: cast, cast: line } = castLine(s, 0);
    const out = strikeAfter(cast, line, 300);
    if (out.state.eventMeter > before) jumps.push(out.state.eventMeter - before);
    s = { ...out.state, missStreak: 0, event: null };
  }
  assert.ok(jumps.length > 20);
  assert.ok(jumps.every((j) => j >= 1 && j <= 20), `a d20 alone: ${jumps.join()}`);
  assert.ok(jumps.some((j) => j <= 5), 'never the +5');
});

test('a reload mid-cast rolls the gear the same (D53, D63)', () => {
  const state = geared({ effects: [{ value: 'fishingSkill', add: '±3' }], d20: [{ on: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], do: 'stun' }] });
  const first = castLine(state, 0);
  assert.equal(first.checkpoint.streams.gear, state.streams.gear, 'the checkpoint keeps the stream where it was');
  const again = castLine(first.checkpoint, 0);
  assert.deepEqual(gearEvent(again.events), gearEvent(first.events));
  assert.deepEqual(again.cast.line, first.cast.line);
});

test('a version 28 save gets the gear stream, derived from its seed', () => {
  const state = newGame({ seed: 7, character: { name: 'T', gender: 'f', classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, treasureFind: 7 }, luck: 0, xp: 0 } });
  const { gear, ...streams } = state.streams;
  const migrated = deserialize(JSON.stringify({ ...state, version: 28, streams }));
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(migrated.streams.gear, gear);
});

test('signed dice are neither upside nor downside; the content check weighs what the d20 sets off (R8.5)', () => {
  assert.equal(effectSign({ value: 'fishingSkill', add: '±5' }), 0);
  assert.equal(effectSign({ value: 'fishingSkill', add: 'd6' }), 1);
  assert.equal(effectLine({ value: 'fishingSkill', add: '±3' }).text.startsWith('±3 '), true);
  assert.equal(effectLine({ value: 'fishingSkill', add: '+5/-5' }).text.startsWith('+5/−5 '), true);
  const all = { buffs: { queasy: { debuff: true }, rested: {} } };
  const item = { rolled: { effects: [{ value: 'fishFind', add: 'd6' }], d20: [{ on: 1, do: 'snap' }, { on: 20, do: 'stun' }, { on: 2, do: 'buff', buff: 'queasy' }, { on: 3, do: 'meter', add: 5 }] } };
  assert.deepEqual(rolledSigns(item, all), [1, -1, 1, -1, 0]);
});
