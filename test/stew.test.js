// @ts-check
// The stew's shared pot (8.32, D255): each ingredient's life on the game clock, portions, the guests who eat and
// bring, the traits that nudge them, the Onion Grandma's onion, give to take, the bowl, Hearty, what the player sees,
// the `stew` stream, the migration from the old pot, and a long run over two seasons.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { addToStew, eatStew } from '../src/engine/barter.js';
import { passTime } from '../src/engine/passage.js';
import { dayParts, guestNpc, stepInn } from '../src/engine/inn.js';
import { whoIsIn } from '../src/engine/crowd.js';
import { fishWeight } from '../src/engine/fish.js';
import { clock } from '../src/engine/time.js';
import {
  bowlOf,
  canEat,
  delivery,
  eatsAt,
  edible,
  emptyStew,
  fishPortions,
  fishStyle,
  isHearty,
  ladle,
  lastSunrise,
  lifeOf,
  listFor,
  potentList,
  potentNow,
  putFish,
  stageOf,
  stepStew,
  thickness,
  timesOf,
  weightOf,
} from '../src/engine/stew.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/stew.js').PotItem} PotItem */

const DAY = 24 * 60;
const rules = content.rules.stew;

/** A new game at the inn, at a given hour of its first day. */
function game({ seed = 1, hour = 10 } = {}) {
  const s = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
  const time = Math.floor(s.time / DAY) * DAY + hour * 60;
  return /** @type {GameState} */ ({ ...s, time, location: 'town', spot: 'inn', eventsSeen: { welcome: 1 } });
}

/**
 * The dwarf gourmet off on his walk for days, so a test counts only the bowls of the guests it puts in: he is in
 * otherwise, and eats and brings like anyone the Who list shows (8.41).
 * @param {GameState} s
 */
const away = (s) => ({ ...s.timers, 'gourmet-walk': { time: s.time + 10 * DAY } });

/** @param {string} species @param {number} size @param {string} [rarity] */
const fish = (species, size, rarity = 'common') => ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity });

/**
 * An item that has just turned potent at `now`, or is at another point of its life: `at` minutes after it went in.
 * @param {{ id?: string, fish?: any, by?: string, portions?: number }} what @param {number} now @param {number} [after]
 */
function item(what, now, after) {
  /** @type {PotItem} */
  const i = { id: what.fish ? 'fish' : /** @type {string} */ (what.id), by: what.by ?? (what.fish ? 'player' : 'guest/1'), added: 0, portions: what.portions ?? 10, ...(what.fish ? { fish: what.fish } : {}) };
  const life = lifeOf(i);
  return { ...i, added: now - (after === undefined ? life.full : life.into + after) };
}

/** Dice on a stream of their own. @param {number} seed */
const diceOf = (seed) => diceFor(createRng(seed));

test("an ingredient's life: prep, building up, potent, tapering, gone, on the real times ×6 (D255)", () => {
  assert.equal(rules.timeScale, 6, 'the owner, 2026-12-16');
  // Fish balls (the owner's example): in prep 3 hours, potent 1.5 hours after reaching the pot, gone 6 hours after
  // reaching it, so 9 hours after it was handed over (the owner, 2026-12-16: kept as built).
  const balls = { id: 'fish', fish: fish('perch', 30), by: 'player', added: 0, portions: 3 };
  assert.equal(fishStyle(balls.fish), 'balls');
  const life = lifeOf(balls);
  assert.deepEqual([life.into, life.full, life.gone], [180, 270, 540]);
  assert.equal(life.fades, 270 + Math.ceil((270 * rules.potent) / 100), 'counts for the first share of the stretch, then tapers');
  assert.equal(stageOf(balls, 0), 'prep');
  assert.equal(stageOf(balls, 179), 'prep');
  assert.equal(stageOf(balls, 180), 'building');
  assert.equal(stageOf(balls, 270), 'potent');
  assert.equal(stageOf(balls, life.fades), 'tapering');
  assert.equal(stageOf(balls, 540), 'gone');
  assert.ok(!edible(balls, 100) && edible(balls, 200) && edible(balls, 300) && edible(balls, 500) && !edible(balls, 540));
  // Each at its own speed: dill potent at once and gone within the hour, sauerkraut and spices a day or two.
  const at = (/** @type {string} */ id) => lifeOf({ id, by: 'x', added: 0, portions: 1 });
  assert.equal(at('dill').full, at('dill').into, 'dill is stirred in');
  assert.equal(at('dill').gone - at('dill').into, 60);
  assert.ok(at('white-cabbage').gone >= 9 * 60, 'cabbage lasts most of a day');
  assert.ok(at('sauerkraut').gone >= DAY && at('bay-leaf').gone >= 2 * DAY, 'sauerkraut and spices a day or two');
  // Every ingredient's times are the pantry's ×6, its prep at most about a game day (`prepMost`, the owner, 2026-12-16).
  assert.ok(rules.prepMost >= 20 * 60 && rules.prepMost <= 28 * 60);
  for (const i of content.rules.pantry.ingredients) {
    const l = at(i.id);
    assert.equal(l.into, Math.min(i.prep * 6, rules.prepMost), i.id);
    assert.equal(l.full - l.into, i.potency * 6, i.id);
    assert.ok(l.gone > l.full, `${i.id} has a potent stretch`);
  }
  // Run out of portions, an item is gone whatever the clock says.
  assert.equal(stageOf({ ...balls, portions: 0 }, 300), 'gone');
});

test("a fish's portions come from its weight, about 3 bowls a kilogram, at least one; its style from its kind (D255)", () => {
  const pike = fish('northern-pike', 90);
  const kg = /** @type {number} */ (fishWeight(pike)) / 1000;
  assert.ok(kg > 3, `a 90 cm pike is ${kg.toFixed(1)} kg`);
  assert.equal(fishPortions(pike), Math.round(3 * kg));
  assert.equal(fishStyle(pike), 'firm');
  assert.equal(fishStyle(fish('brown-trout', 40)), 'fatty');
  assert.equal(fishStyle(fish('bleak', 10)), 'stock', 'a small fish goes to the stock');
  assert.equal(fishPortions(fish('bleak', 10)), 1, 'but still feeds one bowl');
  assert.ok(fishPortions(fish('wels-catfish', 200)) > 30, 'a big catfish feeds many');
  // Every other item's portions are its delivery's size.
  const cabbage = { id: 'white-cabbage', by: 'guest/1', added: 0, portions: 0 };
  assert.equal(timesOf(cabbage).protein, false);
  assert.equal(content.rules.pantry.ingredients.find((/** @type {any} */ i) => i.id === 'white-cabbage').portions, 25);
});

test('guests who walk in during a step each eat a bowl and bring something, from the stew stream (D255)', () => {
  const s = game({ hour: 18 });
  const before = s.time;
  const cabbage = item({ id: 'white-cabbage', portions: 25 }, before);
  const visits = [
    { guest: 70, group: /** @type {const} */ ('villagers'), arrive: before + 10, leave: before + 200, mood: 'glad' },
    { guest: 71, group: /** @type {const} */ ('city'), arrive: before + 20, leave: before + 200, mood: 'glad' },
    { guest: 72, group: /** @type {const} */ ('city'), arrive: before + 40, leave: before + 200, mood: 'glad' },
  ];
  const state = { seed: s.seed, time: before + 30, stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day: { from: before - 600, to: before + 900, visits } } };
  stepStew(state, before, [state.inn.day], diceOf(5));
  const pot = /** @type {PotItem[]} */ (state.stew.pot);
  assert.equal(pot.find((i) => i.id === 'white-cabbage')?.portions, 23, 'two guests in, two bowls; the third comes after the step');
  const brought = pot.filter((i) => i.by !== 'guest/1');
  assert.ok(brought.length >= 2, 'each brings something');
  assert.deepEqual([...new Set(brought.map((i) => i.by))].sort(), ['guest/70', 'guest/71']);
  for (const i of brought) {
    assert.equal(i.added, visits.find((v) => `guest/${v.guest}` === i.by)?.arrive, 'brought as they walk in');
    assert.equal(i.portions, content.rules.pantry.ingredients.find((/** @type {any} */ x) => x.id === i.id).portions, 'a whole delivery');
  }
  const again = { ...state, time: before + 30, stew: { pot: [cabbage], gave: null } };
  stepStew(again, before, [state.inn.day], diceOf(5));
  assert.deepEqual(again.stew, state.stew, 'the same dice, the same pot');
});

test("what a guest brings: their home's list for the season, the farms by ring; protein is rare (D255)", () => {
  assert.deepEqual(listFor('farms-1', 'winter'), ['sauerkraut', 'beetroot', 'carrots', 'prunes'], 'prunes in ring 1\'s winter (bigos)');
  assert.deepEqual(listFor('town', 'spring'), ['dill', 'leek', 'garlic', 'parsley-root', 'chives', 'sorrel']);
  assert.ok(listFor('ferrstad', 'autumn').includes('fresh-mushrooms') && !listFor('ferrstad', 'summer').includes('fresh-mushrooms'));
  assert.ok(weightOf('lamb') < weightOf('turnip'), 'protein weighs less in a list');
  const dice = diceOf(9);
  /** @type {Record<string, number>} */
  const got = {};
  let total = 0;
  for (let n = 0; n < 2000; n++) {
    const { items } = delivery({ home: 'farms', ring: 3, traits: [] }, 'summer', dice);
    assert.ok(items.length >= rules.items[0] && items.length <= rules.items[1], 'one or two, without a trait');
    total += items.length;
    for (const id of items) got[id] = (got[id] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(got).sort(), ['goat', 'lamb', 'sorrel']);
  const protein = (got.lamb + got.goat) / total;
  const w = rules.kinds.protein.weight;
  const want = (2 * w) / (2 * w + rules.kinds.green.weight);
  assert.ok(Math.abs(protein - want) < 0.04, `ring 3's summer protein ${protein}: weight ${w} each against sorrel's ${rules.kinds.green.weight}`);
});

test('traits nudge a delivery: generous brings two, greedy or thrifty sometimes nothing, wasteful sometimes from another list (D255)', () => {
  const dice = diceOf(11);
  const runs = 3000;
  const count = (/** @type {string[]} */ traits, /** @type {(d: { items: string[], onion: boolean }) => boolean} */ is) => {
    let n = 0;
    for (let i = 0; i < runs; i++) if (is(delivery({ home: 'breadbasket', traits }, 'autumn', dice))) n++;
    return n / runs;
  };
  const own = new Set(listFor('breadbasket', 'autumn'));
  const [fewest, most] = rules.items;
  assert.equal(count(['generous'], (d) => d.items.length >= fewest + 1 && d.items.length <= most + 1), 1, 'generous: one more');
  assert.ok(count(['generous'], (d) => d.items.length === most + 1) > 0.4, 'often three');
  assert.equal(count(['calm'], (d) => d.items.length >= fewest && d.items.length <= most && d.items.every((i) => own.has(i))), 1, 'a trait with no nudge: one or two from their own list');
  const two = count(['calm'], (d) => d.items.length === 2);
  assert.ok(two > 0.45 && two < 0.55, `as often two as one: ${two}`);
  for (const trait of ['greedy', 'thrifty']) {
    const nothing = count([trait], (d) => d.onion);
    const want = rules.traits[trait].nothing / 100;
    assert.ok(Math.abs(nothing - want) < 0.04, `${trait}: nothing ${nothing}, about ${want}`);
  }
  const other = count(['wasteful'], (d) => !own.has(d.items[0]));
  assert.ok(other > 0.2 && other < rules.traits.wasteful.other / 100 + 0.03, `wasteful: another list ${other}`);
});

test("a guest with nothing gets the Onion Grandma's onion; she brings her own (D255)", () => {
  const dice = diceOf(13);
  let onions = 0;
  for (let i = 0; i < 500; i++) {
    const d = delivery({ home: 'city', traits: ['greedy'] }, 'winter', dice);
    if (d.onion) {
      onions++;
      assert.deepEqual(d.items, [content.rules.pantry.nothing]);
    }
  }
  assert.ok(onions > 100, 'a greedy guest often has nothing');
  const grandma = delivery({ id: 'onion-grandma', home: 'town', traits: ['generous'] }, 'summer', dice);
  assert.deepEqual(grandma, { items: ['onion'], onion: false });
  assert.equal(content.rules.pantry.nothing, 'onion');
});

test('give to take: the player eats once they have put a fish in since the last sunrise, as often as they like (D255)', () => {
  const s = /** @type {GameState} */ ({ ...game({ hour: 12 }), bucket: [{ fish: fish('perch', 30), count: 1 }] });
  assert.equal(canEat(s), false);
  const refused = eatStew(s);
  assert.equal(refused.state, s, 'nothing changes');
  assert.deepEqual(refused.events, [{ type: 'stew-refused' }], 'the innkeeper waves them off');
  const gave = addToStew(s, 0);
  assert.deepEqual(gave.events.map((e) => e.type), ['stewed']);
  assert.equal(gave.state.bucket.length, 0);
  assert.equal(gave.state.stew.gave, s.time);
  assert.equal(gave.state.stew.pot[0].fish?.species, 'perch');
  assert.ok(canEat(gave.state));
  const once = eatStew(gave.state);
  assert.equal(once.events[0].type, 'ate-stew');
  const twice = eatStew(once.state);
  assert.equal(twice.events[0].type, 'ate-stew', 'one fish feeds them more than once');
  const tomorrow = { ...gave.state, time: gave.state.time + DAY };
  assert.ok(lastSunrise(tomorrow.time) > s.time);
  assert.equal(canEat(tomorrow), false, 'a new sunrise, a new give');
  assert.equal(addToStew({ ...s, spot: 'square' }, 0).state.stew.pot.length, 0, 'only at the inn');
  assert.deepEqual(eatStew({ ...gave.state, spot: 'square' }).events, [], 'and eaten only there');
});

test("the bowl: the base's warmth, each potent kind's effect up to its cap, the player's fish as flavours, its length from potent protein (D255)", () => {
  const now = game().time;
  assert.deepEqual(bowlOf([], now), { minutes: rules.length.least, effects: rules.effects, flavours: [], hearty: false, potent: [] }, 'broth: warmth, the least time');
  const greens = ['white-cabbage', 'leek', 'dill'].map((id) => item({ id }, now));
  const bowl = bowlOf(greens, now);
  const fishFind = bowl.effects.filter((e) => e.value === 'fishFind');
  assert.deepEqual(fishFind, [{ value: 'fishFind', add: rules.kinds.green.effect.add * rules.kindCap }], 'three greens count twice');
  // A guest's lamb counts fully, like the player's fish (the owner, 2026-12-16).
  const lamb = item({ id: 'lamb', portions: 12 }, now);
  const withLamb = bowlOf([lamb], now);
  assert.equal(withLamb.minutes, 12 * rules.length.perPortion);
  assert.ok(withLamb.effects.some((e) => e.value === rules.kinds.protein.effect.value), "the protein kind's effect");
  const pike = item({ fish: fish('northern-pike', 60, 'rare'), portions: 4 }, now);
  const roach = item({ fish: fish('roach', 20, 'common'), portions: 4 }, now);
  const both = bowlOf([lamb, pike, roach], now);
  assert.equal(both.minutes, Math.round((12 + 4 + 4 * content.rules.stew.taste.poor) * rules.length.perPortion), 'every potent protein; a fish by its taste');
  assert.deepEqual(both.flavours, ['northern-pike', 'roach'], 'the rarest first');
  for (const e of content.fish['northern-pike'].stew) assert.ok(both.effects.includes(e), "the fish's own stew buff");
  assert.equal(bowlOf([item({ id: 'lamb', portions: 500 }, now)], now).minutes, rules.length.most, 'at most');
  // Only what is potent counts: the same lamb still building gives nothing.
  assert.equal(bowlOf([item({ id: 'lamb', portions: 12 }, now, 0)], now).minutes, rules.length.least);
});

test('Hearty: potent solids outweigh the broth, with protein and three other kinds of food in; thickness from the list (D255)', () => {
  const now = game().time;
  // Green, root and grain: three kinds of food.
  const veg = ['white-cabbage', 'carrots', 'pearl-barley'].map((id) => item({ id }, now));
  const herring = item({ id: 'salted-herring' }, now);
  const perch = item({ fish: fish('perch', 30) }, now);
  assert.equal(thickness(veg, now), 60 + 40 + 30);
  assert.equal(thickness([...veg, perch], now), 130 + content.rules.pantry.fish.balls.grams);
  assert.ok(isHearty([...veg, perch], now), "with the player's fish");
  assert.ok(isHearty([...veg, herring], now), "with a guest's protein just as well");
  assert.ok(!isHearty(veg, now), 'no protein');
  assert.ok(!isHearty([...veg.slice(0, 2), perch], now), 'two other kinds only');
  const twoKinds = ['white-cabbage', 'leek', 'carrots', 'beetroot'].map((id) => item({ id }, now));
  assert.ok(!isHearty([...twoKinds, perch], now), 'four ingredients, but two kinds of food (the owner, 2026-12-16)');
  const thin = ['dill', 'chives', 'bay-leaf'].map((id) => item({ id }, now));
  assert.ok(!isHearty([...thin, item({ id: 'smoked-goose-breast' }, now)], now), 'varied but thin');
  const bowl = bowlOf([...veg, perch], now);
  assert.ok(bowl.hearty);
  for (const e of rules.hearty.effects) assert.ok(bowl.effects.includes(e), "Hearty's bonus");
  const s = /** @type {GameState} */ ({ ...game(), stew: { pot: [...veg, perch], gave: now } });
  s.time = now;
  const ate = eatStew(s);
  assert.equal(ate.events[0].hearty, true);
  assert.deepEqual(ate.state.buffs.find((b) => b.id === 'perpetual-stew')?.label, [rules.name, rules.hearty.name]);
});

test('the player sees only what is potent now, each kind once; the moment their fish reaches the pot is told (D255)', () => {
  const now = game().time;
  const pot = [
    item({ id: 'white-cabbage' }, now),
    item({ id: 'white-cabbage' }, now),
    item({ id: 'carrots' }, now, 0), // building up
    { id: 'beetroot', by: 'guest/2', added: now, portions: 15 }, // in prep
    item({ id: 'leek' }, now, 260), // tapering
    item({ fish: fish('perch', 30) }, now),
  ];
  assert.equal(stageOf(pot[4], now), 'tapering');
  assert.deepEqual(potentList(pot, now), ['rules.pantry.ingredients.white-cabbage.name', 'fish.perch.name']);
  assert.equal(potentNow(pot, now).length, 3);
  // A fish turning potent within a step is told, once.
  const perch = { id: 'fish', fish: fish('perch', 30), by: 'player', added: 0, portions: 3 };
  const { full } = lifeOf(perch);
  const state = { seed: 1, time: full + 10, stew: { pot: [perch], gave: 0 } };
  assert.deepEqual(stepStew(state, full - 20, [], diceOf(1)), [{ type: 'stew-ready', fish: perch.fish }]);
  assert.deepEqual(stepStew({ ...state, time: full + 40 }, full + 10, [], diceOf(1)), []);
  // Eating takes a portion of what is potent or tapering; nothing in prep or still building up (the owner, 2026-12-16).
  const after = ladle(pot, now);
  assert.equal(after.find((i) => i.id === 'beetroot')?.portions, 15);
  assert.equal(after.find((i) => i.id === 'carrots')?.portions, 10);
  assert.equal(after.find((i) => i.id === 'leek')?.portions, 9);
  assert.equal(after.find((i) => i.id === 'white-cabbage')?.portions, 9);
});

test('guests bring on arrival but eat at supper: lodgers and those still in then; day guests as they come (D255)', () => {
  const s = game({ hour: 8 });
  const parts = dayParts(s.time);
  const supper = /** @type {number} */ (parts.find((p) => p.part === rules.supper)?.from);
  const at = (/** @type {string} */ part) => /** @type {number} */ (parts.find((p) => p.part === part)?.from) + 5;
  const lodger = { guest: 80, group: /** @type {const} */ ('city'), arrive: at('morning'), leave: at('noon') };
  const dayGuest = { guest: 81, group: /** @type {const} */ ('villagers'), arrive: at('morning'), leave: at('noon') };
  const stays = { guest: 82, group: /** @type {const} */ ('villagers'), arrive: at('afternoon'), leave: supper + 60 };
  const late = { guest: 83, group: /** @type {const} */ ('townsfolk'), arrive: at('night'), leave: at('night') + 90 };
  assert.equal(eatsAt(lodger), supper, 'lodging: supper');
  assert.equal(eatsAt(dayGuest), dayGuest.arrive, 'gone before supper: as they come');
  assert.equal(eatsAt(stays), supper, 'still in at supper');
  assert.equal(eatsAt(late), late.arrive, 'after supper: as they come');
  assert.equal(eatsAt({ id: 'drunk', arrive: at('afternoon'), leave: supper + 30 }), supper, 'a regular in at supper too');
  // In the pot: the lodger's delivery comes in the morning, the bowl at supper.
  const cabbage = item({ id: 'white-cabbage', portions: 25 }, supper);
  const day = { from: parts[0].from, to: parts[parts.length - 1].to, visits: [lodger] };
  const state = { seed: s.seed, time: at('morning'), timers: away(s), stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day } };
  stepStew(state, at('morning') - 10, [day], diceOf(3));
  assert.ok(state.stew.pot.some((i) => i.by === 'guest/80'), 'brought as they walk in');
  assert.equal(state.stew.pot.find((i) => i.id === 'white-cabbage')?.portions, 25, 'not eaten yet');
  state.time = supper;
  stepStew(state, supper - 30, [day], diceOf(3));
  assert.equal(state.stew.pot.find((i) => i.id === 'white-cabbage')?.portions, 24, 'eaten at supper');
});

test('a lodger brings on the first day of their stay only, and eats every day of it (the owner, 2026-12-16)', () => {
  const s = game({ hour: 8 });
  const parts = dayParts(s.time);
  const supper = /** @type {number} */ (parts.find((p) => p.part === rules.supper)?.from);
  const noon = /** @type {number} */ (parts.find((p) => p.part === 'noon')?.from) + 5;
  const first = { guest: 90, group: /** @type {const} */ ('city'), lodging: true, first: true, arrive: noon, leave: parts.at(-1).from + 5 };
  const later = { guest: 91, group: /** @type {const} */ ('settlers'), lodging: true, arrive: noon + 1, leave: parts.at(-1).from + 5 };
  const day = { from: parts[0].from, to: /** @type {number} */ (parts.at(-1)?.to), visits: [first, later] };
  const cabbage = item({ id: 'white-cabbage', portions: 25 }, supper);
  const state = { seed: s.seed, time: noon + 10, timers: away(s), stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day } };
  stepStew(state, noon - 10, [day], diceOf(4));
  assert.ok(state.stew.pot.some((i) => i.by === 'guest/90'), 'the first day: brought');
  assert.ok(!state.stew.pot.some((i) => i.by === 'guest/91'), 'a later day of the stay: nothing brought');
  state.time = supper;
  stepStew(state, supper - 30, [day], diceOf(4));
  assert.equal(state.stew.pot.find((i) => i.id === 'white-cabbage')?.portions, 23, 'both eat at supper');
  // In the game, a lodger's visits carry the first day once a stay.
  const g = game();
  for (let d = 0; d < 10; d++) {
    const { dice, commit } = diceFrom(g);
    passTime(g, DAY, dice);
    g.streams = commit();
    for (const v of g.inn.day.visits.filter((x) => x.lodging && x.guest)) {
      const face = g.inn.folk.faces.find((f) => f.n === v.guest);
      assert.equal(Boolean(v.first), face?.since === g.inn.day.from, `guest/${v.guest}`);
    }
  }
});

test("the Onion Grandma's onion goes to a guest with nothing only while she is in (the owner, 2026-12-16)", () => {
  const s = game({ hour: 8 });
  const parts = dayParts(s.time);
  const noon = /** @type {number} */ (parts.find((p) => p.part === 'noon')?.from) + 5;
  // A greedy or thrifty villager: sometimes they bring nothing of their own.
  let n = 1;
  while (!guestNpc(s.seed, n, 'villagers').traits.some((t) => rules.traits[t]?.nothing)) n++;
  const guest = { guest: n, group: /** @type {const} */ ('villagers'), arrive: noon, leave: noon + 60 };
  const grandma = { id: 'onion-grandma', arrive: noon - 60, leave: noon + 30 };
  const onionsFor = (/** @type {any[]} */ visits) => {
    let onions = 0;
    let nothing = 0;
    for (let k = 0; k < 200; k++) {
      const day = { from: parts[0].from, to: /** @type {number} */ (parts.at(-1)?.to), visits };
      const state = { seed: s.seed, time: noon + 10, stew: { pot: [], gave: null }, inn: { ...s.inn, day } };
      stepStew(state, noon - 1, [day], diceOf(100 + k));
      const mine = state.stew.pot.filter((i) => i.by === `guest/${n}`);
      onions += mine.filter((i) => i.id === 'onion').length;
      if (!mine.length) nothing++;
    }
    return { onions, nothing };
  };
  const withHer = onionsFor([guest, grandma]);
  const without = onionsFor([guest]);
  assert.ok(withHer.onions > 20, `with her in, the onion: ${withHer.onions}`);
  assert.equal(withHer.nothing, 0);
  assert.ok(without.nothing > 20, `with her away, nothing: ${without.nothing}`);
  assert.ok(without.onions <= withHer.onions - without.nothing + 5, 'no onion of hers while she is away');
});

test('only who is really in eats and brings: the Drunk not once the bog has him, as the Who list agrees (D255, D256)', () => {
  const s = game({ hour: 8 });
  const parts = dayParts(s.time);
  const supper = /** @type {number} */ (parts.find((p) => p.part === rules.supper)?.from);
  const drunk = { id: 'drunk', arrive: supper - 45, leave: supper + 120 };
  const day = { from: parts[0].from, to: parts[parts.length - 1].to, visits: [drunk] };
  /** @param {Record<string, boolean>} flags */
  const evening = (flags) => {
    const cabbage = item({ id: 'white-cabbage', portions: 25 }, supper);
    const state = /** @type {GameState} */ ({ ...s, flags, timers: away(s), time: supper - 30, stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day } });
    stepStew(state, supper - 60, [day], diceOf(7));
    const listed = whoIsIn(state).some((v) => v.id === 'drunk');
    state.time = supper;
    stepStew(state, supper - 30, [day], diceOf(7));
    return { listed, brought: state.stew.pot.some((i) => i.by === 'drunk'), cabbage: state.stew.pot.find((i) => i.id === 'white-cabbage')?.portions };
  };
  assert.deepEqual(evening({}), { listed: true, brought: true, cabbage: 24 }, 'in: he brings, and eats at supper');
  assert.deepEqual(evening({ 'drunk-gone': true }), { listed: false, brought: false, cabbage: 25 }, 'the bog has him: off the list, neither eats nor brings');
});

test('the scholar and the gourmet eat and bring like anyone the Who list shows: in at sunrise, they bring; in at supper, they eat (8.41)', () => {
  const s = game({ hour: 8 });
  const parts = dayParts(s.time);
  const supper = /** @type {number} */ (parts.find((p) => p.part === rules.supper)?.from);
  const day = { from: parts[0].from, to: /** @type {number} */ (parts.at(-1)?.to), visits: [] };
  /** @param {Partial<GameState>} more */
  const dayOf = (more) => {
    const cabbage = item({ id: 'white-cabbage', portions: 25 }, supper);
    const state = /** @type {GameState} */ ({ ...s, ...more, time: day.from + 30, stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day } });
    stepStew(state, day.from - 1, [day], diceOf(11));
    const listed = whoIsIn(state).map((v) => v.id).filter((id) => id === 'scholar' || id === 'gourmet').sort();
    state.time = supper;
    stepStew(state, supper - 30, [day], diceOf(11));
    const by = new Set(state.stew.pot.map((i) => i.by));
    return { listed, brought: ['gourmet', 'scholar'].filter((id) => by.has(id)), cabbage: state.stew.pot.find((i) => i.id === 'white-cabbage')?.portions };
  };
  // The gourmet at his corner table every day but while he walks the dwarves' path: from Ferrstad's list.
  assert.deepEqual(dayOf({}), { listed: ['gourmet'], brought: ['gourmet'], cabbage: 24 });
  assert.deepEqual(dayOf({ timers: away(s) }), { listed: [], brought: [], cabbage: 25 }, 'off on his walk: neither');
  // The scholar while the player holds his page: from the Wildlands' list.
  const page = { bags: [...s.bags, { id: 'lorebook-page-1', count: 1 }] };
  assert.deepEqual(dayOf(page), { listed: ['gourmet', 'scholar'], brought: ['gourmet', 'scholar'], cabbage: 23 });
  const wild = new Set(Object.values(content.rules.pantry.lists.wildlands).flat());
  const cabbage = item({ id: 'white-cabbage', portions: 25 }, supper);
  const state = /** @type {GameState} */ ({ ...s, ...page, timers: away(s), time: day.from + 30, stew: { pot: [cabbage], gave: null }, inn: { ...s.inn, day } });
  stepStew(state, day.from - 1, [day], diceOf(12));
  const his = state.stew.pot.filter((i) => i.by === 'scholar');
  assert.ok(his.length && his.every((i) => wild.has(i.id) || i.id === content.rules.pantry.nothing), his.map((i) => i.id).join());
});

test("a player's fish always reaches the pot: bowls never take from what is still building up (D255)", () => {
  for (const f of [fish('perch', 25), fish('bleak', 10)]) {
    const s = game({ hour: 6 });
    const state = { seed: s.seed, time: s.time, stew: putFish(emptyStew(), f, s.time), inn: s.inn };
    const portions = state.stew.pot[0].portions;
    // A day guest walking in, and eating, every half hour.
    const visits = Array.from({ length: 30 }, (_, n) => ({ guest: 100 + n, group: /** @type {const} */ ('villagers'), arrive: s.time + 30 * n + 15, leave: s.time + 30 * n + 20 }));
    const day = { from: s.time - 60, to: s.time + DAY, visits };
    const dice = diceOf(21);
    /** @type {any[]} */
    const told = [];
    for (let step = 0; step < 30; step++) {
      const before = state.time;
      state.time += 30;
      if (state.stew.pot.some((i) => i.fish && stageOf(i, state.time) === 'potent')) {
        assert.equal(state.stew.pot.find((i) => i.fish)?.portions, portions, `${f.species}: whole when it turns potent`);
      }
      told.push(...stepStew(state, before, [day], dice));
    }
    assert.deepEqual(told, [{ type: 'stew-ready', fish: f }], `${f.species} (${fishStyle(f)}) is told once`);
  }
});

test("the innkeeper's wife counts kinds of food for a slow day, not ingredients (D255)", () => {
  const now = game().time;
  const tries = (/** @type {PotItem[]} */ pot) => {
    let added = 0;
    const dice = diceOf(31);
    for (let n = 0; n < 2000; n++) {
      const state = { seed: 1, time: now, stew: { pot, gave: null } };
      stepStew(state, now - 30, [], dice);
      if (state.stew.pot.some((i) => i.by === 'wife')) added++;
    }
    return added / 2000;
  };
  const greens = ['white-cabbage', 'leek', 'dill', 'garlic', 'sorrel'].map((id) => item({ id }, now));
  const four = ['white-cabbage', 'carrots', 'pearl-barley', 'bay-leaf'].map((id) => item({ id }, now));
  assert.ok(Math.abs(tries(greens) - rules.wife.chance / 100) < 0.02, 'five greens are one kind: a slow day');
  assert.equal(tries(four), 0, 'four kinds of food: not slow');
});

test('the pot steps with time from its own stream, and only that stream moves for it (D4, D53, D255)', () => {
  const s = game({ hour: 15 });
  const run = (/** @type {GameState} */ from) => {
    const g = structuredClone(from);
    const { dice, commit } = diceFrom(g);
    passTime(g, 8 * 60, dice);
    g.streams = commit();
    return g;
  };
  const a = run(s);
  assert.deepEqual(run(s).stew, a.stew, 'the same game, the same pot');
  assert.ok(a.stew.pot.length > 0, 'guests have brought things');
  assert.notEqual(a.streams.stew, s.streams.stew, 'drawn from the stew stream');
  const other = run({ ...s, streams: { ...s.streams, stew: deriveSeed(99, 'stew') } });
  assert.deepEqual({ ...other.streams, stew: 0 }, { ...a.streams, stew: 0 }, 'another stew stream shifts no other stream');
  assert.deepEqual(other.inn, a.inn, 'nor who comes to the inn');
});

test('an old save: the fish in the old pot go into the new one as if just put in, and the stream is derived (save 43, D255)', () => {
  const { stew, ...rest } = game();
  const streams = { ...rest.streams };
  delete streams.stew;
  const v42 = { ...rest, version: 42, streams, stewPot: [fish('northern-pike', 70, 'rare'), fish('perch', 25)] };
  const s = deserialize(serialize(/** @type {any} */ (v42)));
  assert.equal(s.version, SAVE_VERSION);
  assert.equal(/** @type {any} */ (s).stewPot, undefined);
  assert.equal(s.streams.stew, deriveSeed(s.seed, 'stew'));
  assert.equal(s.stew.pot.length, 2);
  assert.deepEqual(s.stew.pot.map((i) => [i.by, i.added, stageOf(i, s.time)]), [['player', s.time, 'prep'], ['player', s.time, 'prep']]);
  assert.equal(s.stew.pot[0].portions, fishPortions(fish('northern-pike', 70)));
  assert.equal(s.stew.gave, s.time, 'their give counts for today');
  const empty = deserialize(serialize(/** @type {any} */ ({ ...v42, stewPot: [] })));
  assert.deepEqual(empty.stew.pot, [], 'an empty pot');
  const odd = deserialize(serialize(/** @type {any} */ ({ ...v42, stewPot: [{ species: 'no-such-fish', size: 1 }, null, { species: 'perch' }] })));
  assert.deepEqual(odd.stew.pot, [], 'what is no fish, or a fish with no size, is dropped');
  assert.deepEqual(newGame({ seed: 3, character: rest.character }).stew.pot, [], 'a new game: the base only');
});

test('over two seasons the pot stays bounded and varied; Hearty comes mostly with the player\'s fish (D255; measured in history.md)', () => {
  const s = game({ seed: 4, hour: 6 });
  /** @param {boolean} give */
  const season = (give) => {
    const state = { seed: s.seed, time: s.time, inn: structuredClone(s.inn), stew: emptyStew() };
    const dice = diceFor(createRng(deriveSeed(s.seed, 'stew')));
    const inn = diceFor(createRng(s.streams.inn));
    const bream = fish('common-bream', 45);
    let evenings = 0;
    let hearty = 0;
    let longest = 0;
    let potentKinds = 0;
    let brought = 0;
    let protein = 0;
    const seen = new Set();
    for (let step = 0; step < 180 * 48; step++) {
      const before = state.time;
      const day = state.inn.day;
      state.time += 30;
      stepInn(state, inn);
      stepStew(state, before, [day, state.inn.day], dice);
      for (const i of state.stew.pot) {
        seen.add(i.id);
        if (i.added <= before || i.by === 'player') continue;
        brought++;
        if (timesOf(i).protein) protein++;
      }
      longest = Math.max(longest, state.stew.pot.length);
      const c = clock(state.time);
      // The player's loop: a fish in mid-afternoon, a bowl in the evening.
      if (give && c.hour === 15 && c.minute === 0) state.stew = putFish(state.stew, bream, state.time);
      if (c.hour === 20 && c.minute === 0) {
        evenings++;
        const bowl = bowlOf(state.stew.pot, state.time);
        potentKinds += bowl.potent.length;
        if (bowl.hearty) hearty++;
      }
    }
    return { evenings, hearty: hearty / evenings, longest, potentKinds: potentKinds / evenings, seen: seen.size, perDay: brought / 180, protein: protein / brought };
  };
  const without = season(false);
  const withFish = season(true);
  assert.equal(without.evenings, 180);
  assert.ok(without.longest < 40 && withFish.longest < 40, `bounded: at most ${withFish.longest} items`);
  assert.ok(without.seen > 30, `varied: ${without.seen} kinds came in two seasons`);
  assert.ok(without.potentKinds > 1.5 && without.potentKinds < 6, `about ${without.potentKinds.toFixed(1)} kinds potent of an evening`);
  assert.ok(without.perDay > 6 && without.perDay < 16, `${without.perDay.toFixed(1)} deliveries a day`);
  assert.ok(without.protein < 0.12, `protein is rare: ${(100 * without.protein).toFixed(0)}% of deliveries`);
  assert.ok(without.hearty < 0.1, `Hearty without the player's fish: ${without.hearty}`);
  // About 1 in 8 since the Drunk keeps his own hours and is in at every supper (8.34, D256); about 1 in 6 before.
  assert.ok(withFish.hearty > 0.15 && withFish.hearty < 0.6, `Hearty with it: ${withFish.hearty}`);
});
