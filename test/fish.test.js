// @ts-check
// Game values, weighted tables and fish generation (R6.6, R3.2-R3.3, R4.7).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { applyValue, deriveValues } from '../src/engine/values.js';
import { locationTable, pick, preferenceFactor, preferencesMet, weatherWords } from '../src/engine/tables.js';
import { bendFish, fishNameKeys, fishRarity, rollFish, sameFish, sizeBands, unstackFish } from '../src/engine/fish.js';
import { weatherAt } from '../src/engine/weather.js';
import { content } from '../src/generated/content.js';
import { withAllSpots } from './all-spots.js';
import { t } from '../src/strings.js';

const dice = (seed = 1, label = 'line') => diceFor(createRng(deriveSeed(seed, label)));
const plain = { fishSizeBand: 0, fishDifficulty: 0, fishXp: 0 };

// ---------- Values ----------

test('a value is its base plus every effect on it, worked out fresh', () => {
  const laser = content.items['fishing-pole-laser-sight'];
  const v = deriveValues({ fishingSkill: 3, fishFind: 5, lootFind: 2 }, [{ label: laser.id, effects: laser.effects }]);
  assert.equal(v.flat.fishingSkill, 5);
  assert.equal(v.flat.treasureFind, 0);
  assert.equal(v.flat.strikeLimit, 3000, 'untouched values keep their base');
  assert.deepEqual(v.parts.fishingSkill, [{ label: 'stat', value: 3 }, { label: 'fishing-pole-laser-sight', value: 2 }]);
});

test('a die on a value is rolled each time it applies, and shows in the breakdown', () => {
  const v = deriveValues({ fishingSkill: 2, fishFind: 0, lootFind: 0 }, [{ label: 'charm', effects: [{ value: 'fishingSkill', add: 'd6' }] }]);
  const d = dice(7, 'effects');
  const totals = new Set();
  for (let i = 0; i < 200; i++) {
    const { total, mods } = applyValue(v, 'fishingSkill', d);
    assert.equal(mods[1].label, 'charm (d6)');
    totals.add(total);
  }
  assert.deepEqual([...totals].sort((a, b) => a - b), [3, 4, 5, 6, 7, 8]);
});

// ---------- Tables ----------

test('pick follows the weights', () => {
  const d = dice();
  const counts = { a: 0, b: 0 };
  for (let i = 0; i < 4000; i++) counts[/** @type {'a' | 'b'} */ (pick([{ id: 'a', weight: 1 }, { id: 'b', weight: 3 }], d)?.id)]++;
  assert.ok(counts.b / counts.a > 2.6 && counts.b / counts.a < 3.4, JSON.stringify(counts));
  assert.equal(pick([], d), null);
});

test("the Lake's junk table: its 38 items and the empty hook; the white things have their own (R19.1)", () =>
  withAllSpots(() => {
    const junk = locationTable({ location: 'lake', spot: null }, 'junk');
    assert.equal(junk.length, 38 + 1);
    assert.deepEqual(junk.at(-1), { id: null, weight: 45 });
    const stuff = locationTable({ location: 'lake', spot: null }, 'stuff');
    // The bottle (7.4), two map fragments (8.2), and what every spot has.
    assert.ok(['message-in-a-bottle', 'mage-tower-map-1', 'mage-tower-map-2', 'shiny-pebble'].every((id) => stuff.some((e) => e.id === id)));
    assert.ok(stuff.every((e) => content.items[e.id].category === 'stuff'));
  }));

test('unique treasure, once found, stops coming up', () => {
  const all = locationTable({ location: 'lake', spot: null }, 'treasure');
  const after = locationTable({ location: 'lake', spot: null }, 'treasure', { found: { 'heavy-bait': 1 } });
  assert.equal(all.length, 26);
  assert.equal(after.length, 25);
  assert.ok(!after.some((e) => e.id === 'heavy-bait'));
});

// ---------- What fish prefer (D101) ----------

test('the weather has words: read off its levels, and its tags for fog and snow', () => {
  const words = (/** @type {string} */ season, /** @type {number} */ cell) => weatherWords(weatherAt(season, cell, dice()));
  assert.deepEqual(words('summer', 4), ['sunny'], 'Hot and dry');
  assert.deepEqual(words('summer', 1), ['cloudy'], 'Cloudy and humid');
  assert.deepEqual(words('summer', 9), ['overcast', 'rain', 'storm', 'windy'], 'Warm storm');
  assert.deepEqual(words('autumn', 3), ['overcast', 'fog'], 'Thick fog soup');
  assert.deepEqual(words('winter', 16), ['overcast', 'storm', 'windy', 'snow'], 'Blizzard: snow, not rain');
});

/**
 * A moment to check preferences against.
 * @param {string} season @param {number} cell @param {any} partOfDay @param {string | null} [bait]
 */
const moment = (season, cell, partOfDay, bait = null) => ({ weather: weatherAt(season, cell, dice()), partOfDay, bait });

test('each preference met doubles the weight; "Any" never counts', () => {
  const zander = content.fish.zander; // sunset or night, overcast or fog, autumn, small fish
  const fog = moment('autumn', 3, 'night', 'small-fish');
  assert.deepEqual(preferencesMet(zander, fog), ['time', 'weather', 'season', 'bait']);
  assert.equal(preferenceFactor(zander, fog), 16);
  assert.equal(preferenceFactor(zander, moment('summer', 4, 'noon')), 1);
  assert.deepEqual(preferencesMet(zander, moment('autumn', 3, 'noon')), ['weather', 'season'], 'no bait, wrong time');
  // The roach has no season: Any.
  assert.deepEqual(preferencesMet(content.fish.roach, moment('summer', 1, 'morning', 'maggot')), ['time', 'weather', 'bait']);
});

test("a spot's table follows the moment", () => {
  const where = { location: 'lake', spot: 'reedy-shore' };
  const weight = (/** @type {ReturnType<typeof moment>} */ m, /** @type {string} */ id) => locationTable(where, 'fish', { moment: m }).find((e) => e.id === id)?.weight;
  const plainTable = locationTable(where, 'fish');
  assert.equal(plainTable.find((e) => e.id === 'muskellunge')?.weight, 2, 'rank 14 of 14');
  // Muskellunge: sunset, overcast, autumn, lure; and it lives among water plants, which grow at the reedy shore (D150).
  const plants = content.fish.muskellunge.plants?.includes('lives') ? content.rules.plants.factor : 1;
  assert.equal(weight(moment('autumn', 15, 'sunset', 'lure'), 'muskellunge'), 2 * 16 * plants);
  assert.equal(weight(moment('summer', 4, 'noon'), 'muskellunge'), 2 * plants);
});

// ---------- Fish ----------

test('sizes are whole centimetres within the band, and bigger bands are harder', () => {
  const d = dice(3);
  const bands = sizeBands();
  for (let i = 0; i < 500; i++) {
    const f = rollFish('northern-pike', plain, d); // 40-130 cm, difficulty 0
    assert.ok(Number.isInteger(f.size));
    const w = (130 - 40) / bands.length;
    assert.ok(f.size >= Math.round(40 + f.band * w) && f.size <= Math.round(40 + (f.band + 1) * w), `${f.size} in band ${f.band}`);
    assert.equal(f.difficulty, bands[f.band].difficulty);
    assert.equal(f.xp, Math.max(f.difficulty + 1, 1), 'worth one more than its difficulty (16.4)');
  }
});

test('fishSizeBand shifts the band, and the difficulty follows the shifted band', () => {
  const d = dice(4);
  for (let i = 0; i < 300; i++) {
    const f = rollFish('zander', { ...plain, fishSizeBand: 2 }, d); // difficulty 0
    assert.ok(f.band >= 2, 'Tiny shifted twice is Medium at least');
    assert.equal(f.difficulty, sizeBands()[f.band].difficulty);
  }
});

test('rarity: species shifted by band, never below Poor or above Epic', () => {
  const shift = Object.fromEntries(sizeBands().map((b) => [b.id, b.rarity]));
  assert.equal(fishRarity('common', shift.humongous), 'epic'); // the owner's example: a gargantuan roach
  assert.equal(fishRarity('common', shift.gigantic), 'rare');
  assert.equal(fishRarity('rare', shift.large), 'epic'); // the owner's example: a huge pike
  assert.equal(fishRarity('rare', shift.humongous), 'epic'); // capped
  assert.equal(fishRarity('common', -1), 'poor'); // a Tiny roach
  assert.equal(fishRarity('poor', -1), 'poor');
  assert.equal(fishRarity('legendary', -1), 'legendary');
});

test('XP is the difficulty plus fishXp, never below 1', () => {
  const f = rollFish('roach', { ...plain, fishXp: -50 }, dice());
  assert.equal(f.xp, 1);
});

test('a fish has a name: band, subname, species', () => {
  const f = { species: 'northern-pike', subname: -1, band: 4, size: 120, difficulty: 6, xp: 6, rarity: 'epic' };
  assert.equal(fishNameKeys(f).map(t).join(' '), 'Gigantic Northern pike');
  assert.equal(fishNameKeys({ ...f, band: 2 }).map(t).join(' '), 'Northern pike', 'Medium has no word (D85)');
  assert.equal(fishNameKeys({ ...f, species: 'roach', subname: 2 }).map(t).join(' '), 'Gigantic Roach', "an old save's subname the Roach no longer has (D101)");
  assert.ok(sameFish(f, { ...f }));
  assert.ok(!sameFish(f, { ...f, size: 121 }));
});

test("a class fish's log name leaves out its size; elsewhere it is whole (D202)", () => {
  const f = { species: 'northern-pike', subname: -1, band: 3, size: 100, difficulty: 6, xp: 12, rarity: 'rare' };
  const witch = { ...f, champion: 'witch' };
  assert.equal(fishNameKeys(witch, { log: true }).map(t).join(' '), 'Witch Northern pike');
  assert.equal(fishNameKeys(witch).map(t).join(' '), 'Witch Large Northern pike', 'the tooltip, bucket and journal keep it');
  assert.equal(fishNameKeys(f, { log: true }).map(t).join(' '), 'Large Northern pike', 'a plain fish keeps its size in the log');
});

test('fish of a different condition stack: the slot keeps the first (D203)', () => {
  const f = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 2, xp: 2, rarity: 'common', condition: 0.95 };
  assert.ok(sameFish(f, { ...f, condition: 1.08 }));
  assert.ok(sameFish(f, { ...f, condition: undefined }), 'one from before conditions, at 1');
});

test('a bent fish has no mark, and stacks with an identical plain one (D202)', () => {
  const f = { species: 'northern-pike', subname: -1, band: 2, size: 80, difficulty: 5, xp: 5, rarity: 'uncommon' };
  const bent = bendFish(f, dice(4, 'abilities'));
  assert.equal(bent.band, 3);
  assert.equal(bent.bent, undefined);
  assert.equal(fishNameKeys(bent).map(t).join(' '), 'Large Northern pike', 'no "Bent" in its name');
  const { bent: _, ...plainTwin } = { ...bent };
  assert.ok(sameFish(bent, plainTwin));
  assert.ok(sameFish({ ...plainTwin, bent: true }, plainTwin), "an old save's bent: true is ignored");
});

test('the same seed rolls the same fish', () => {
  const run = () => Array.from({ length: 50 }, ((d) => () => rollFish('brown-trout', plain, d))(dice(9)));
  assert.deepEqual(run(), run());
});

// ---------- The light of the hour (4.3) ----------

test('night is dark, midday is not, dawn and dusk are warm, all by the sun', async () => {
  const { darkness, warmth, NIGHT } = await import('../src/scene/light.js');
  const sun = { rise: 6, set: 19 };
  assert.equal(darkness(12, sun), 0);
  assert.equal(darkness(23, sun), NIGHT);
  assert.equal(darkness(3, sun), NIGHT);
  assert.ok(darkness(6, sun) > 0 && darkness(6, sun) < NIGHT);
  assert.ok(darkness(19.5, sun) > 0 && darkness(19.5, sun) < NIGHT);
  assert.ok(Math.abs(warmth(6, sun) - 0.2) < 1e-9 && Math.abs(warmth(19, sun) - 0.2) < 1e-9);
  assert.equal(warmth(12, sun), 0);
  // Midsummer in Gdynia: still light at 21:00; midwinter: dark by then, and at 07:00.
  const summer = { rise: 4.2, set: 21.37 };
  const winter = { rise: 7.8, set: 15.47 };
  assert.ok(darkness(21, summer) < NIGHT / 2);
  assert.equal(darkness(21, winter), NIGHT);
  assert.ok(darkness(7, winter) > NIGHT / 2);
});

test('a blood moon is only ever a full moon, and reddens the night only while it is up (D174)', async () => {
  const { isBloodMoon, bloodLight } = await import('../src/scene/light.js');
  const at = (/** @type {number} */ day, /** @type {number} */ hour) => day * 1440 + Math.round(hour * 60);
  const blood = { sky: 'blood' };
  // Spring, 19:30 on day 6, the moon full and 11 degrees up, the sun 10 under.
  const t = at(6, 19.5);
  assert.equal(isBloodMoon({ time: t, fullMoonAt: t, weather: blood }), true);
  assert.equal(bloodLight({ time: t, fullMoonAt: t, weather: blood }), 1);
  // A day either side of full: no blood moon.
  assert.equal(isBloodMoon({ time: t, fullMoonAt: t - 1440, weather: blood }), false);
  assert.equal(isBloodMoon({ time: t, fullMoonAt: t + 1440, weather: blood }), false);
  // No blood sky, no moon at all: none.
  assert.equal(isBloodMoon({ time: t, fullMoonAt: t, weather: {} }), false);
  assert.equal(isBloodMoon({ time: t, weather: blood }), false);
  // By day the full moon is down and the sun up: no tint.
  const noon = at(6, 12);
  assert.equal(bloodLight({ time: noon, fullMoonAt: noon, weather: blood }), 0);
});

test('a green sun is only ever a cloudless, dry summer sun, and greens the scene only while it is up (D175)', async () => {
  const { isGreenSun, greenLight } = await import('../src/scene/light.js');
  const at = (/** @type {number} */ day, /** @type {number} */ hour) => day * 1440 + Math.round(hour * 60);
  const green = { sky: 'green', clouds: 0, precipitation: 0 };
  // Summer, 06:30 on day 34: the sun 16 degrees up.
  const t = at(34, 6.5);
  assert.equal(isGreenSun({ season: 'summer', weather: green }), true);
  assert.equal(greenLight({ time: t, season: 'summer', weather: green }), 1);
  // A cloud, a drop of rain, another season, no green sky: none.
  assert.equal(isGreenSun({ season: 'summer', weather: { ...green, clouds: 1 } }), false);
  assert.equal(isGreenSun({ season: 'summer', weather: { ...green, precipitation: 1 } }), false);
  assert.equal(isGreenSun({ season: 'spring', weather: green }), false);
  assert.equal(isGreenSun({ season: 'summer', weather: { clouds: 0, precipitation: 0 } }), false);
  // At night the sun is down: no tint.
  assert.equal(greenLight({ time: at(34, 1), season: 'summer', weather: green }), 0);
});

test('a bucket slot gives its marked fish first, but letting go takes an unmarked one first (D203, D208)', () => {
  const roach = { species: 'roach', size: 20, rarity: 'common', difficulty: 1, xp: 1 };
  const slot = () => ({ fish: roach, count: 3, released: 2 });
  // Any removal but letting go: the two marked, then the plain one.
  const taken = slot();
  assert.deepEqual([1, 2, 3].map(() => Boolean(unstackFish(taken).released)), [true, true, false]);
  assert.deepEqual(taken, { fish: roach, count: 0 });
  // Letting go: the plain one, then the marked ones, never counting more marked than the slot holds.
  const going = slot();
  assert.deepEqual([1, 2, 3].map(() => Boolean(unstackFish(going, { unmarked: true }).released)), [false, true, true]);
  assert.deepEqual(going, { fish: roach, count: 0 });
  // A slot with none marked gives plain fish either way.
  assert.equal(unstackFish({ fish: roach, count: 1 }, { unmarked: true }).released, undefined);
});
