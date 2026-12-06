// @ts-check
// The green sun and the blood moon in the game (15.1, 15.2, D211): when the dice bring them, how long they
// last, and what they do to the weather, the catches and the pools.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { diceFrom, newGame } from '../src/engine/state.js';
import { omenBuffs, omenNow, omenThisYear, plantsHere, rollOmens } from '../src/engine/omens.js';
import { stepTime } from '../src/engine/passage.js';
import { clock } from '../src/engine/time.js';
import { castLine, valuesFor } from '../src/engine/game.js';
import { conditionBuffs } from '../src/engine/conditions.js';
import { stepPools, tended } from '../src/engine/pool.js';
import { MOON } from '../src/engine/sky.js';

const DAY = 24 * 60;
const SEASON = 28 * DAY;
const CYCLE = MOON.cycleDays * DAY;
const KEY = 'lake/reedy-shore';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A game whose welcome is behind it, at a game minute, clear unless told otherwise. */
function game({ time = 0, seed = 1, clouds = 0, precipitation = 0, fullMoonAt = 0 } = {}) {
  const s = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, treasureFind: 7 }, luck: 0, xp: 0 } });
  return { ...s, time, fullMoonAt, weather: { ...s.weather, clouds, precipitation }, eventsSeen: { welcome: 1 } };
}

/** Dice that always roll `n` on a d20, and count the rolls. @param {number} n */
function always(n) {
  const d = { rolls: 0, roll20: () => (d.rolls++, n) };
  return /** @type {any} */ (d);
}

/** The game minute of a day's sunrise or sunset. @param {number} dayStart @param {'rise' | 'set'} which */
const sun = (dayStart, which) => dayStart + Math.round(clock(dayStart).sun[which] * 60);

/** Steps a state from `before` to `after` through rollOmens. @param {GameState} s @param {number} before @param {number} after @param {any} dice */
function roll(s, before, after, dice) {
  s.time = after;
  rollOmens(s, before, dice);
  return s;
}

test('the green sun: at a clear summer sunrise, on 17+ with disadvantage, to sunset, once a year (D211)', () => {
  const day = SEASON + 4 * DAY; // the 5th of summer
  const rise = sun(day, 'rise');
  const set = sun(day, 'set');
  const s = game();
  s.time = rise;
  assert.deepEqual(rollOmens(s, rise - 30, always(17)), [{ type: 'omen', omen: 'green' }], 'the log hears of it');
  assert.deepEqual(s.omens.green, { from: rise, to: set });
  assert.equal(omenNow(s, rise), 'green');
  assert.equal(omenNow(s, set - 1), 'green');
  assert.equal(omenNow(s, set), null, 'over at sunset');
  assert.ok(omenThisYear(s, 'green'));
  // Not again that year, however the dice fall.
  const next = sun(day + DAY, 'rise');
  const dice = always(20);
  roll(s, next - 30, next, dice);
  assert.equal(s.omens.green?.from, rise);
  assert.equal(dice.rolls, 0, 'no roll at all');
  // The next year it may come again.
  const later = sun(day + 112 * DAY, 'rise');
  roll(s, later - 30, later, always(20));
  assert.equal(s.omens.green?.from, later);
  // 16 isn't enough, a cloud or a drop of rain stops the roll, and so does any other season.
  assert.equal(roll(game(), rise - 30, rise, always(16)).omens.green, undefined);
  assert.equal(roll(game({ clouds: 1 }), rise - 30, rise, always(20)).omens.green, undefined);
  assert.equal(roll(game({ precipitation: 1 }), rise - 30, rise, always(20)).omens.green, undefined);
  const spring = sun(4 * DAY, 'rise');
  assert.equal(roll(game(), spring - 30, spring, always(20)).omens.green, undefined);
  // A step that doesn't cross sunrise rolls nothing.
  assert.equal(always(20).rolls, 0);
  const noon = always(20);
  roll(game(), day + 12 * 60, day + 12 * 60 + 30, noon);
  assert.equal(noon.rolls, 0);
});

test('a green sun holds the weather clear to sunset: the weather does not move (D211)', () => {
  const day = SEASON + 4 * DAY;
  const rise = sun(day, 'rise');
  let moved = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const s = game({ seed, time: rise });
    s.omens = { green: { from: rise, to: sun(day, 'set') } };
    const start = structuredClone(s.weather);
    const { dice } = diceFrom(s);
    while (s.time < s.omens.green.to - 30) {
      stepTime(s, dice);
      if (JSON.stringify(s.weather) !== JSON.stringify(start)) moved++;
    }
  }
  assert.equal(moved, 0);
});

test("under a green sun, where plants grow: fish find −10, and everything caught that isn't a fish is one of the spot's plants (D211)", () => {
  const s = game({ time: SEASON + 4 * DAY + 12 * 60 });
  const green = { ...s, omens: { green: { from: 0, to: 1e9 } } };
  const plain = valuesFor(/** @type {GameState} */ (s)).flat.fishFind;
  assert.equal(valuesFor(/** @type {GameState} */ (green)).flat.fishFind, plain - 10);
  assert.ok(conditionBuffs(/** @type {GameState} */ (green), 0).some((b) => b.id === 'green-sun'));
  assert.deepEqual(omenBuffs(/** @type {GameState} */ (s)), []);
  // The open water grows no plants: the green sun changes nothing there.
  const open = /** @type {GameState} */ ({ ...green, spot: 'open-water' });
  assert.deepEqual(plantsHere(open), []);
  assert.equal(valuesFor(open).flat.fishFind, valuesFor(/** @type {GameState} */ ({ ...s, spot: 'open-water' })).flat.fishFind);
  assert.deepEqual(omenBuffs(open), []);
  const plants = new Set(plantsHere(/** @type {GameState} */ (green)).map((e) => e.id));
  assert.ok(plants.size > 0 && plants.size < content.rules.plants.plants.length, 'the reedy shore has its own few');
  let state = /** @type {GameState} */ (green);
  let items = 0;
  for (let i = 0; i < 300 && items < 15; i++) {
    const out = castLine(state, 0);
    if (out.cast.line.kind === 'item') {
      items++;
      assert.ok(plants.has(out.cast.line.id), `${out.cast.line.id} grows at the reedy shore`);
    }
    assert.notEqual(out.cast.line.kind, 'empty', 'no empty hook: the bottom is overgrown');
    state = { ...out.state, missStreak: 0, omens: green.omens };
  }
  assert.ok(items >= 5, `${items} things caught`);
});

test('the blood moon: once per autumn full moon, at its first sunset, on a 20, that night only (D211)', () => {
  // A full moon peaking at noon on the 10th of autumn.
  const peak = 2 * SEASON + 9 * DAY + 12 * 60;
  const eve = 2 * SEASON + 9 * DAY - DAY; // the 9th: its sunset is in the full phase (from 21:00 the night before)
  const set = sun(eve, 'set');
  const s = game({ fullMoonAt: peak });
  s.time = set;
  assert.deepEqual(rollOmens(s, set - 30, always(20)), [{ type: 'omen', omen: 'blood' }], 'the log hears of it');
  assert.deepEqual(s.omens.blood, { from: set, to: sun(eve + DAY, 'rise') });
  assert.equal(s.omens.fullRolled, peak);
  assert.equal(omenNow(s, set), 'blood');
  assert.equal(omenNow(s, sun(eve + DAY, 'rise')), null, 'over at sunrise');
  // The next sunset is in the same full phase: no second roll.
  const dice = always(20);
  const next = sun(eve + DAY, 'set');
  roll(s, next - 30, next, dice);
  assert.equal(dice.rolls, 0);
  // 19 isn't enough; nor is a full moon in summer.
  assert.equal(roll(game({ fullMoonAt: peak }), set - 30, set, always(19)).omens.blood, undefined);
  assert.equal(roll(game({ fullMoonAt: peak - SEASON }), set - 30 - SEASON, set - SEASON, always(20)).omens.blood, undefined);
  // A sunset outside the full phase rolls nothing.
  const far = always(20);
  const away = sun(eve - 4 * DAY, 'set');
  roll(game({ fullMoonAt: peak }), away - 30, away, far);
  assert.equal(far.rolls, 0);
});

test('a full moon whose full phase only just reaches into autumn still counts (D211)', () => {
  // Peaking at 18:00 on summer's last day: its full phase runs into autumn's first hours.
  const peak = 2 * SEASON - 6 * 60;
  assert.equal(clock(peak).season, 'summer');
  assert.equal(clock(peak + CYCLE / 16).season, 'autumn');
  const day = Math.floor((peak - CYCLE / 16) / DAY) * DAY;
  let s = game({ fullMoonAt: peak });
  for (const d of [day, day + DAY]) {
    const set = sun(d, 'set');
    s = roll(s, set - 30, set, always(20));
  }
  assert.ok(s.omens.blood, 'it came');
  // One peaking a day earlier never touches autumn.
  let t = game({ fullMoonAt: peak - DAY });
  for (const d of [day - DAY, day, day + DAY]) {
    const set = sun(d, 'set');
    t = roll(t, set - 30, set, always(20));
  }
  assert.equal(t.omens.blood, undefined);
});

test('under a blood moon every predator eats, and goes on until there is no prey it can take (D211)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const base = tended(game({ seed, time: 2 * SEASON + 12 * 60 }));
    // Met fish, let go with their days to come, so none swims off before the predators' turn (D203).
    const fish = (/** @type {string} */ species, /** @type {number} */ size, /** @type {number} */ n) =>
      ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity: 'common', tries: 1, released: true, since: base.time, stays: 4, x: 100 + n, y: 150, n });
    const pool = [fish('northern-pike', 90, 1), fish('roach', 20, 2), fish('roach', 15, 3), fish('roach', 25, 4), fish('roach', 60, 5)];
    const s = structuredClone({ ...base, water: 3, escaped: { [KEY]: pool }, pools: { [KEY]: { ...base.pools[KEY], size: 0 } }, omens: { blood: { from: 0, to: 1e9 } } });
    const { dice } = diceFrom(s);
    stepPools(s, dice);
    const left = s.escaped[KEY].map((f) => f.n);
    for (const n of [2, 3, 4]) assert.ok(!left.includes(n), `seed ${seed}: the small roach ${n} is eaten`);
    const pike = s.escaped[KEY].find((f) => f.n === 1);
    assert.ok(pike && pike.band > 2, 'the pike, grown for its meals (D212)');
    // The big roach goes only once the pike has grown to twice its length.
    assert.equal(left.includes(5), pike.size * content.rules.tank.preyRatio <= 60);
  }
});

test('a predator in a pool grows a size band for every fish it eats, any night (D212)', () => {
  let fed = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const base = tended(game({ seed, time: SEASON + 12 * 60 }));
    const fish = (/** @type {string} */ species, /** @type {number} */ size, /** @type {number} */ n, band = 2) =>
      ({ species, subname: -1, band, size, difficulty: 1, xp: 1, rarity: 'common', tries: 1, released: true, since: base.time, stays: 4, x: 100 + n, y: 150, n });
    const s = structuredClone({ ...base, water: 13, escaped: { [KEY]: [fish('northern-pike', 90, 1), fish('roach', 20, 2)] }, pools: { [KEY]: { ...base.pools[KEY], size: 0 } } });
    const { dice } = diceFrom(s);
    stepPools(s, dice);
    if (s.escaped[KEY].some((f) => f.n === 2)) continue;
    fed++;
    const pike = /** @type {any} */ (s.escaped[KEY].find((f) => f.n === 1));
    assert.equal(pike.band, 3);
    assert.ok(pike.difficulty > 1 && pike.xp > 1, 'harder and worth more');
    assert.equal(pike.rarity, 'common', 'its rarity kept');
  }
  assert.ok(fed > 5, `fed ${fed} times in 200`);
});
