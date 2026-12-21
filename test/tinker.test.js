// @ts-check
// The Tinker's trade (8.47, D279): scrap credit for scrap and unwanted gear, his stock and its prices, standing with
// him, the mystery contraption, the `tinker` stream and the save.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame } from '../src/engine/state.js';
import { arrive, choose } from '../src/engine/events.js';
import { vendorStatus } from '../src/engine/schedule.js';
import { buy, canBuy, creditFor, discountNow, handIn, priceOf, raiseStanding, restock, tinkerOf, useMystery } from '../src/engine/tinker.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;
const WEEK = 7 * DAY;
const rules = content.rules.tinker;

/** A game at a given day (0 is a Monday) and hour, its welcome behind it. */
function game({ day = 0, hour = 10, seed = 1 } = {}) {
  const s = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
  return { ...s, time: day * DAY + hour * 60, eventsSeen: { welcome: 1 }, firstWeekday: 0 };
}

/** At the Tinker's workshop on a day he is in, with some bags. @param {{ id: string, count: number }[]} [bags] */
function atTinker(bags = []) {
  for (let day = 0; day < 60; day++) {
    const s = { ...game({ day, hour: 12 }), location: 'town', spot: 'tinker', bags };
    if (vendorStatus(s, 'tinker') === 'open') return s;
  }
  throw new Error('never in');
}

/** His stock set out, as the trade window opening does. @param {GameState} s */
function stocked(s) {
  const next = structuredClone(s);
  const { dice, commit } = diceFrom(next);
  restock(next, dice.tinker);
  next.streams = commit();
  return next;
}

test('scrap is a flag on junk, and he takes scrap and gear but not plain junk or bait (D279)', () => {
  const scrap = Object.values(content.items).filter((i) => (i.flags ?? []).includes('scrap'));
  assert.ok(scrap.length >= 5, `${scrap.length} scrap items`);
  for (const item of scrap) {
    assert.equal(item.category, 'junk', item.id);
    assert.equal(creditFor(item.id), rules.credit.poor, item.id);
  }
  assert.equal(creditFor('candle-stump'), 0, 'junk that is not scrap stays the junk collector\'s');
  assert.equal(creditFor('worms'), 0, 'bait is not gear');
  assert.equal(creditFor('ash-rod'), rules.credit.uncommon, 'unwanted gear by its rarity');
  assert.equal(creditFor('dwarven-steel-rod'), rules.credit.rare);
  assert.equal(creditFor('shiny-pebble'), 0, 'stuff is not his');
});

test('a hand-in gives credit, standing and a trade counted, only while he is in (D279)', () => {
  const s = atTinker([{ id: 'bent-fork', count: 2 }, { id: 'ash-rod', count: 1 }]);
  const one = handIn(s, 0);
  assert.equal(tinkerOf(one.state).credit, rules.credit.poor);
  assert.equal(one.state.bags[0].count, 1);
  assert.equal(tinkerOf(one.state).standing, rules.standing.handIn);
  assert.equal(one.state.flags['trades-tinker'], 1);
  assert.deepEqual(one.events, [{ type: 'scrap-in', item: 'bent-fork', credit: rules.credit.poor }]);
  const two = handIn(one.state, 1);
  assert.equal(tinkerOf(two.state).credit, rules.credit.poor + rules.credit.uncommon);
  assert.ok(!two.state.bags.some((b) => b.id === 'ash-rod'));
  assert.equal(tinkerOf(s).credit, 0, 'the old state untouched');
  // Not on a Sunday, and not for plain junk.
  const sunday = { ...s, time: 6 * DAY + 12 * 60 };
  assert.equal(vendorStatus(sunday, 'tinker'), 'closed');
  assert.equal(handIn(sunday, 0).state, sunday);
  const junk = { ...s, bags: [{ id: 'candle-stump', count: 1 }] };
  assert.equal(handIn(junk, 0).state, junk);
  assert.equal(handIn({ ...s, location: 'lake', spot: 'reedy-shore' }, 0).events.length, 0, 'not from the lake');
});

test('his stock: stockSize things from his list and the mystery contraption, for 1d3+1 weeks (D279)', () => {
  const s = stocked(atTinker());
  const t = tinkerOf(s);
  assert.equal(t.stock.length, rules.stockSize + 1);
  assert.equal(new Set(t.stock.map((x) => x.id)).size, t.stock.length, 'no repeats');
  for (const x of t.stock.slice(0, -1)) assert.ok(rules.stock.includes(x.id), x.id);
  assert.deepEqual(t.stock[t.stock.length - 1], { id: rules.mystery.item, left: rules.mystery.count });
  const weeks = (t.until - s.time) / WEEK;
  assert.ok(weeks >= 1 + rules.restock.add && weeks <= rules.restock.die + rules.restock.add, `${weeks} weeks`);
  assert.notEqual(s.streams.tinker, atTinker().streams.tinker, 'drawn from the tinker stream');
  // Before it runs out, the same stock; after, a new one, and the weeks counted on from the last end.
  const again = structuredClone(s);
  assert.equal(restock(again, diceFrom(again).dice.tinker), false);
  const later = { ...structuredClone(s), time: t.until + DAY };
  assert.equal(restock(later, diceFrom(later).dice.tinker), true);
  assert.ok(tinkerOf(later).until > later.time);
  assert.equal((tinkerOf(later).until - t.until) % WEEK, 0, 'whole weeks from the last end');
  // Every restock length comes up over many draws.
  const lengths = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const g = stocked({ ...game({ seed }), location: 'town', spot: 'tinker' });
    lengths.add((tinkerOf(g).until - g.time) / WEEK);
  }
  assert.equal(lengths.size, rules.restock.die);
});

test('the trade window opening sets his stock out through the event (D279)', () => {
  const s = atTinker();
  const opened = structuredClone(s);
  arrive(opened);
  assert.equal(opened.event?.id, 'tinker');
  const i = /** @type {any} */ (content.events.tinker).slides.start.choices.findIndex((/** @type {any} */ c) => c.effects.some((/** @type {any} */ e) => e.kind === 'shop'));
  const out = choose(opened, i);
  assert.equal(out.state.shop, 'tinker');
  assert.equal(tinkerOf(out.state).stock.length, rules.stockSize + 1);
  assert.notEqual(out.state.streams.tinker, s.streams.tinker, 'the stream moved on, kept in the save');
});

test('prices: twice the hand-in of the rarity, standing takes up to one off at its top, never under 1 (D279)', () => {
  const s = stocked(atTinker());
  assert.equal(priceOf(s, 'riveted-rod'), Math.round(rules.credit.uncommon * rules.markup));
  assert.equal(priceOf(s, 'tin-hat'), Math.round(rules.credit.common * rules.markup));
  assert.equal(discountNow(s), 0);
  const half = structuredClone(s);
  raiseStanding(half, rules.standing.top / 2);
  assert.equal(discountNow(half), Math.floor(rules.discount / 2));
  const top = structuredClone(s);
  raiseStanding(top, rules.standing.top * 3);
  assert.equal(tinkerOf(top).standing, rules.standing.top, 'no higher than the top');
  assert.equal(discountNow(top), rules.discount);
  assert.equal(priceOf(top, 'riveted-rod'), Math.round(rules.credit.uncommon * rules.markup) - rules.discount);
  assert.equal(priceOf(top, rules.mystery.item), rules.mystery.price, 'the contraption has its own price');
});

test('buying spends credit, gives the item, sells it out and raises standing (D279)', () => {
  const s = stocked(atTinker());
  const id = tinkerOf(s).stock[0].id;
  assert.equal(canBuy(s, id), false, 'no credit yet');
  const rich = { ...s, tinker: { ...tinkerOf(s), credit: 50 } };
  const out = buy(rich, id);
  assert.equal(tinkerOf(out.state).credit, 50 - priceOf(rich, id));
  assert.ok(out.state.bags.some((b) => b.id === id));
  assert.equal(tinkerOf(out.state).stock[0].left, 0);
  assert.equal(tinkerOf(out.state).standing, rules.standing.buy);
  assert.equal(out.state.flags['trades-tinker'], 1);
  assert.equal(canBuy(out.state, id), false, 'sold out');
  assert.equal(buy(out.state, id).state, out.state);
  assert.equal(canBuy(rich, 'ash-rod'), false, 'only what is in his stock');
});

test('the mystery contraption: one outcome from the tinker stream, unknown until used (D279)', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 80; seed++) {
    const s = { ...game({ seed }), bags: [{ id: rules.mystery.item, count: 1 }] };
    const out = useMystery(s, rules.mystery.item);
    assert.ok(!out.state.bags.some((b) => b.id === rules.mystery.item), 'used up');
    assert.notEqual(out.state.streams.tinker, s.streams.tinker);
    assert.equal(out.state.streams.events, s.streams.events, 'no other stream moved');
    const e = out.events.map((x) => x.type);
    assert.equal(e[0], 'used');
    if (e.includes('mystery-credit')) kinds.add('credit');
    else if (e.includes('event-gained')) kinds.add('item');
    else kinds.add('buff');
    // The same seed, the same outcome.
    assert.deepEqual(useMystery(s, rules.mystery.item).events, out.events);
  }
  assert.equal(kinds.size, 3, [...kinds].join(', '));
  const none = game();
  assert.equal(useMystery(none, rules.mystery.item).state, none, 'nothing to use');
});

test('a save from before the Tinker gets his stream and no record (D279)', () => {
  const g = game();
  const { tinker: _t, ...streams } = g.streams;
  const old = deserialize(JSON.stringify({ ...g, streams, version: 50 }));
  assert.equal(old.version, SAVE_VERSION);
  assert.ok(old.streams.tinker !== undefined);
  assert.equal(old.tinker, undefined);
  assert.deepEqual(tinkerOf(old), { credit: 0, standing: 0, stock: [], until: 0 });
  assert.equal(g.tinker, undefined, 'a new game has none until the first visit');
});
