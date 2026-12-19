// @ts-check
// The farms' harvest (8.35, D259): the year's spring and summer weather tallied in the save, each ring graded late in
// summer from its rule and 2d6 on the `harvest` stream, what a grade does to what the ring's guests bring to the stew,
// the innkeeper's words and the villagers' chatter by it, the `harvest` need word, the migration, and a long run over
// many years (measured in history.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { passTime } from '../src/engine/passage.js';
import { advanceTime, clock, TIME } from '../src/engine/time.js';
import { changeSeason, stepWeather, weatherAt } from '../src/engine/weather.js';
import { delivery, timesOf } from '../src/engine/stew.js';
import { choicesNow } from '../src/engine/chatter.js';
import { guestName, whoIsIn } from '../src/engine/crowd.js';
import { memoryKey, visitor } from '../src/engine/inn.js';
import { meets } from '../src/engine/events.js';
import { t } from '../src/strings.js';
import {
  average,
  breadbasketGrade,
  bringing,
  gradeFor,
  gradeOf,
  gradeRings,
  homeGrade,
  periodsAt,
  potWords,
  ringPoints,
  startHarvest,
  stepHarvest,
  tallyStep,
  townNudge,
} from '../src/engine/harvest.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/harvest.js').Harvest} Harvest */
/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;
const SEASON = TIME.seasonDays * DAY;
const rules = content.rules.harvest;
/** The first minute of a day of a season in a year (the year starts in spring). @param {number} year @param {string} season @param {number} day */
const at = (year, season, day) => ((year - 1) * 4 + ['spring', 'summer', 'autumn', 'winter'].indexOf(season)) * SEASON + (day - 1) * DAY;

/** A tally with the given averages, a period with no steps left out. @param {Record<string, { rain?: number, warmth?: number, sun?: number }>} periods @returns {Harvest} */
function tallied(periods) {
  /** @type {Harvest['tally']} */
  const tally = {};
  for (const [p, m] of Object.entries(periods)) tally[/** @type {'spring'} */ (p)] = { rain: (m.rain ?? 1) * 100, warmth: (m.warmth ?? 6.3) * 100, sun: (m.sun ?? 3.5) * 100, steps: 100 };
  return { ...startHarvest(0), tally };
}

/** A middling year: nothing met. */
const MIDDLING = { spring: { rain: 1.2, warmth: 6.3, sun: 3.1 }, summer: { rain: 0.8, warmth: 13.4, sun: 3.5 }, late: { rain: 0.8, warmth: 13.4, sun: 3.5 } };

/** A new game. @param {number} [seed] */
const game = (seed = 1) => newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });

test('the weather is tallied by period: the whole spring, summer up to the grading day, late summer from `late` (D259)', () => {
  assert.deepEqual(periodsAt(at(1, 'spring', 1)), ['spring']);
  assert.deepEqual(periodsAt(at(1, 'summer', 1)), ['summer']);
  assert.deepEqual(periodsAt(at(1, 'summer', rules.late)), ['summer', 'late']);
  assert.deepEqual(periodsAt(at(1, 'summer', rules.day)), [], 'from the grading day on, nothing');
  assert.deepEqual(periodsAt(at(1, 'autumn', 3)), []);
  assert.deepEqual(periodsAt(at(1, 'winter', 3)), []);
  const wet = { precipitation: 3, temperature: 7, clouds: 4 };
  let h = startHarvest(0);
  h = tallyStep(h, wet, at(1, 'spring', 2));
  h = tallyStep(h, { precipitation: 1, temperature: 5, clouds: 2 }, at(1, 'spring', 3));
  assert.deepEqual(h.tally.spring, { rain: 4, warmth: 12, sun: 4, steps: 2 }, 'sun is 5 less the clouds');
  assert.equal(average(h, 'spring', 'rain'), 2);
  assert.equal(average(h, 'summer', 'rain'), null, 'a period not reached has no average');
  assert.equal(tallyStep(h, wet, at(1, 'autumn', 1)), h, 'autumn tallies nothing');
  const next = tallyStep(h, wet, at(2, 'spring', 1));
  assert.equal(next.year, 2);
  assert.deepEqual(next.tally, { spring: { rain: 3, warmth: 7, sun: 1, steps: 1 } }, 'a new year starts its tally afresh');
});

test("each ring's rule: the terms the year's weather met, and their points (D259)", () => {
  assert.deepEqual([1, 2, 3, 4].map((r) => ringPoints(tallied(MIDDLING), r).points), [0, 0, 0, 0], 'a middling year meets nothing');
  const drought = tallied({ ...MIDDLING, summer: { rain: 0.5 } });
  assert.deepEqual([1, 2, 3, 4].map((r) => ringPoints(drought, r)), [
    { points: -2, met: ['drought'] },
    { points: -1, met: ['drought'] },
    { points: -2, met: ['drought'] },
    { points: -1, met: ['drought'] },
  ], 'a dry summer hurts every ring, the gardens and the pastures most');
  const soaked = tallied({ ...MIDDLING, summer: { rain: 1.2 } });
  assert.deepEqual([1, 2, 3, 4].map((r) => ringPoints(soaked, r).points), [1, -2, 1, 0], 'a very wet summer: the vegetables and the pasture glad of it, the potatoes blighted');
  assert.deepEqual(ringPoints(tallied({ ...MIDDLING, late: { rain: 1.3, sun: 3 } }), 4), { points: -2, met: ['wet-harvest'] }, 'rain on the rye at harvest');
  assert.deepEqual(ringPoints(tallied({ ...MIDDLING, late: { rain: 0.5, sun: 4.1 } }), 4), { points: 1, met: ['dry-harvest'] });
  assert.deepEqual(ringPoints(tallied({ ...MIDDLING, spring: { warmth: 5.5 } }), 1), { points: -1, met: ['cold-spring'] }, 'a cold spring nips the orchards');
  assert.deepEqual(ringPoints(tallied({ ...MIDDLING, spring: { rain: 1.5 } }), 3), { points: 1, met: ['wet-spring'] });
  assert.deepEqual(ringPoints(tallied({}), 1), { points: 0, met: [] }, 'no tally, no term met');
});

test('a grade: 2d6 and the points, at most 4 bad, at least 11 exceptional (D259)', () => {
  assert.equal(gradeFor(2), 'bad');
  assert.equal(gradeFor(rules.die.bad), 'bad');
  assert.equal(gradeFor(rules.die.bad + 1), 'good');
  assert.equal(gradeFor(rules.die.exceptional - 1), 'good');
  assert.equal(gradeFor(rules.die.exceptional), 'exceptional');
  // A fixed die: every ring rolls the same, so only the points tell them apart.
  const four = /** @type {any} */ ({ roll2d6: () => 4 });
  assert.deepEqual(gradeRings(tallied({ ...MIDDLING, summer: { rain: 1.2 } }), four), { 1: 'good', 2: 'bad', 3: 'good', 4: 'bad' });
});

test("the harvest is graded once a year, on the grading day's first step, from the harvest stream only (D4, D53, D259)", () => {
  const g = game(3);
  const s = /** @type {GameState} */ ({ ...g, time: at(1, 'summer', rules.day) - 60, harvest: tallied(MIDDLING) });
  s.harvest = { ...s.harvest, year: 1 };
  const { dice, commit } = diceFrom(s);
  const before = s.streams;
  const events = passTime(s, 120, dice);
  const graded = events.filter((e) => e.type === 'harvest');
  assert.equal(graded.length, 1, 'graded once');
  assert.deepEqual(Object.keys(graded[0].grades), ['1', '2', '3', '4']);
  assert.equal(clock(/** @type {number} */ (s.harvest.graded)).day, rules.day);
  assert.deepEqual(s.harvest.grades, graded[0].grades);
  const after = commit();
  assert.notEqual(after.harvest, before.harvest, 'drawn from the harvest stream');
  // Another harvest stream shifts no other stream, nor anything but the grades.
  const eve = () => /** @type {GameState} */ ({ ...structuredClone(g), time: at(1, 'summer', rules.day) - 60, harvest: { ...tallied(MIDDLING), year: 1 } });
  const same = eve();
  const other = eve();
  other.streams = { ...other.streams, harvest: deriveSeed(99, 'harvest') };
  const runOf = (/** @type {GameState} */ x) => {
    const d = diceFrom(x);
    passTime(x, 120, d.dice);
    return d.commit();
  };
  const a = runOf(same);
  const b = runOf(other);
  assert.deepEqual({ ...a, harvest: 0 }, { ...b, harvest: 0 });
  assert.deepEqual(other.stew, same.stew, 'nor the pot, but through the grades in time');
  // The rest of the summer and all autumn: no second grading.
  const later = passTime(s, 6 * DAY, dice);
  assert.equal(later.filter((e) => e.type === 'harvest').length, 0, 'not again this year');
});

test('a game begun after the grading day waits a year; one begun in summer grades from what it saw (D259)', () => {
  const late = { time: at(1, 'summer', 25), weather: { precipitation: 1, temperature: 13, clouds: 2 }, harvest: startHarvest(at(1, 'summer', 25)) };
  const dice = diceFor(createRng(1));
  /** @type {any[]} */
  const events = [];
  for (; late.time < at(2, 'summer', rules.day + 1); late.time += 30) events.push(...stepHarvest(late, dice));
  assert.equal(events.length, 1, 'graded once, next summer');
  assert.equal(clock(/** @type {number} */ (late.harvest.graded)).year, 2);
  const mid = { time: at(2, 'summer', 10), weather: { precipitation: 0, temperature: 14, clouds: 0 }, harvest: startHarvest(at(2, 'summer', 10)) };
  for (let m = mid.time; m < at(2, 'summer', rules.day); m += 30) {
    mid.time = m;
    stepHarvest(mid, dice);
  }
  assert.ok(/** @type {any} */ (mid.harvest.tally.summer).steps > 0 && average(mid.harvest, 'spring', 'rain') === null, 'only summer was tallied');
  assert.equal(ringPoints(mid.harvest, 1).points, -2, 'a bone-dry summer still counts');
});

test("a grade is read as good until the first harvest, and only a farm guest's ring counts (D259)", () => {
  assert.equal(gradeOf({}, 2), 'good', 'no harvest yet');
  assert.equal(gradeOf({ harvest: startHarvest(0) }, 2), rules.first);
  const state = { harvest: { ...startHarvest(0), grades: { 1: 'exceptional', 2: 'bad', 3: 'good', 4: 'good' }, graded: 1 } };
  assert.equal(gradeOf(state, 2), 'bad');
  assert.equal(homeGrade(state, { home: 'farms', ring: 1 }), 'exceptional');
  assert.equal(homeGrade(state, { home: 'city' }), 'good', 'the City brings as listed, whatever the farms');
  assert.ok(meets(/** @type {any} */ (state), { kind: 'harvest', ring: 2, grade: 'bad' }));
  assert.ok(!meets(/** @type {any} */ (state), { kind: 'harvest', ring: 1, grade: 'bad' }));
  assert.ok(meets(/** @type {any} */ (state), { kind: 'harvest', ring: null, grade: 'exceptional' }));
  assert.ok(!meets(/** @type {any} */ ({}), { kind: 'harvest', ring: null, grade: 'bad' }), 'no bad harvest before the first');
});

test("a bad harvest: often nothing but the onion; exceptional: sometimes more, the rarer things more often; good: as before (D259)", () => {
  assert.deepEqual(bringing('good'), { nothing: 0, more: 0, rarer: 0 });
  const npc = { home: 'farms', ring: 2, traits: [] };
  // A good harvest draws exactly as before the harvest was built.
  for (let seed = 1; seed < 40; seed++) assert.deepEqual(delivery(npc, 'autumn', diceFor(createRng(seed)), 'good'), delivery(npc, 'autumn', diceFor(createRng(seed))));
  const tallyOf = (/** @type {import('../src/engine/harvest.js').Grade} */ grade) => {
    const dice = diceFor(createRng(deriveSeed(7, grade)));
    let nothing = 0;
    let items = 0;
    let protein = 0;
    const n = 3000;
    for (let i = 0; i < n; i++) {
      const d = delivery(npc, 'autumn', dice, grade);
      if (d.onion) nothing++;
      else {
        items += d.items.length;
        protein += d.items.filter((id) => timesOf(/** @type {any} */ ({ id })).protein).length;
      }
    }
    return { nothing: nothing / n, items: items / n, protein: protein / items };
  };
  const bad = tallyOf('bad');
  const good = tallyOf('good');
  const fat = tallyOf('exceptional');
  assert.ok(Math.abs(bad.nothing - rules.bring.bad.nothing / 100) < 0.04, `bad: ${(100 * bad.nothing).toFixed(0)}% bring nothing`);
  assert.equal(good.nothing, 0);
  assert.ok(bad.items < good.items / 1.7, `bad ${bad.items.toFixed(2)} items a guest against good ${good.items.toFixed(2)}`);
  assert.ok(fat.items > good.items + 0.2, `exceptional ${fat.items.toFixed(2)} items a guest`);
  assert.ok(fat.protein > good.protein, `the rarer things more often: protein ${(100 * fat.protein).toFixed(0)}% against ${(100 * good.protein).toFixed(0)}%`);
  assert.deepEqual(delivery({ id: 'onion-grandma', home: 'farms', ring: 1, traits: [] }, 'autumn', diceFor(createRng(1)), 'bad').onion, false, 'the Onion Grandma brings her own, whatever the year');
});

test("the grade reaches the pot: after a bad harvest the farms bring less, more of it onion (D259)", () => {
  const g = game(2);
  const time = Math.floor(g.time / DAY) * DAY + 6 * 60;
  /** @param {Record<string, string>} grades */
  const run = (grades) => {
    const s = /** @type {GameState} */ ({ ...structuredClone(g), time, location: 'town', spot: 'inn', harvest: { ...startHarvest(time), grades, graded: time - DAY }, timers: { 'gourmet-walk': { time: time + 30 * DAY } } });
    const { dice } = diceFrom(s);
    let onions = 0;
    let farm = 0;
    for (let day = 0; day < 20; day++) {
      const before = new Set(s.stew.pot.map((i) => `${i.by}@${i.added}`));
      passTime(s, DAY, dice);
      for (const i of s.stew.pot) {
        if (before.has(`${i.by}@${i.added}`) || !i.by.startsWith('guest/')) continue;
        const n = Number(i.by.slice(6));
        const npc = visitor(s.seed, { guest: n, group: s.inn.folk.faces.find((f) => f.n === n)?.group ?? 'villagers', arrive: 0, leave: 0 }, s.inn.memories);
        if (npc.home !== 'farms') continue;
        farm++;
        if (i.id === content.rules.pantry.nothing) onions++;
      }
    }
    return { onions, farm };
  };
  const bad = run({ 1: 'bad', 2: 'bad', 3: 'bad', 4: 'bad' });
  const good = run({ 1: 'good', 2: 'good', 3: 'good', 4: 'good' });
  assert.ok(good.farm > 20, `farm deliveries came: ${good.farm}`);
  // The same guests walk in either way (the inn's own stream); after a bad harvest about half of them have nothing,
  // and only the onion while the Onion Grandma is in, so the farms' share of the pot shrinks and is oniony.
  assert.ok(bad.farm < good.farm * 0.8, `fewer things from the farms: ${bad.farm} against ${good.farm}`);
  assert.ok(bad.onions / bad.farm >= good.onions / good.farm, `more of it onion: ${bad.onions} of ${bad.farm} against ${good.onions} of ${good.farm}`);
});

test("the innkeeper's words over the stew, by the harvest: no numbers (D259)", () => {
  assert.deepEqual(potWords({}), [rules.before], 'before the first harvest');
  assert.deepEqual(potWords({ harvest: startHarvest(0) }), [rules.before]);
  const graded = (/** @type {Record<string, string>} */ grades) => ({ harvest: { ...startHarvest(0), grades: /** @type {any} */ (grades), graded: 10 } });
  assert.deepEqual(potWords(graded({ 1: 'good', 2: 'good', 3: 'good', 4: 'good' })), [rules.says]);
  assert.deepEqual(potWords(graded({ 1: 'exceptional', 2: 'good', 3: 'bad', 4: 'good' })), [rules.rings[2].says.bad, rules.rings[0].says.exceptional], 'the bad years first');
  assert.equal(potWords(graded({ 1: 'bad', 2: 'bad', 3: 'bad', 4: 'exceptional' })).length, rules.said, 'kept short');
  for (const line of [rules.before, rules.says, ...rules.rings.flatMap((/** @type {any} */ r) => [r.says.bad, r.says.exceptional])]) {
    assert.doesNotMatch(t(line), /\d/, `no numbers: ${t(line)}`);
  }
});

test("a villager's lines about the harvest are their own ring's; the innkeeper's read any ring's (D259)", () => {
  const g = game(1);
  const bad = /** @type {GameState} */ ({ ...g, harvest: { ...startHarvest(0), grades: { 1: 'good', 2: 'bad', 3: 'good', 4: 'good' }, graded: 1 } });
  const lines = (/** @type {GameState} */ s, /** @type {any} */ harvest) => choicesNow(s, 'guest-villagers', 'content', harvest);
  const said = lines(bad, { ring: 2, grade: 'bad' });
  assert.ok(said.includes('chatter.guest-villagers.lines.lean-potatoes.text') && said.includes('chatter.guest-villagers.lines.lean-year.text'));
  assert.ok(!said.includes('chatter.guest-villagers.lines.lean-rye.text'), "another ring's crop is not theirs");
  assert.ok(!lines(bad, { ring: 1, grade: 'good' }).some((l) => l.includes('.lean-')), 'a good year, no lean lines');
  assert.ok(!lines(bad, undefined).some((l) => l.includes('.lean-') || l.includes('.fat-')), 'a guest from elsewhere never says them');
  const innkeeper = choicesNow(bad, 'innkeeper');
  assert.ok(innkeeper.includes('chatter.innkeeper.lines.lean-harvest.text') && !innkeeper.includes('chatter.innkeeper.lines.fat-harvest.text'));
  assert.ok(!choicesNow(g, 'innkeeper').includes('chatter.innkeeper.lines.lean-harvest.text'), 'nothing to say before the first harvest');
  // A farm guest tapped carries their ring's grade.
  const s = /** @type {GameState} */ ({ ...bad, location: 'town', spot: 'inn' });
  for (let h = 0; h < 48; h++) {
    const now = /** @type {GameState} */ ({ ...s, time: Math.floor(s.time / DAY) * DAY + h * 30 });
    const farmer = whoIsIn(now).find((v) => v.guest !== undefined && visitor(now.seed, v, now.inn.memories).home === 'farms');
    if (!farmer) continue;
    const npc = visitor(now.seed, farmer, now.inn.memories);
    assert.deepEqual(guestName(now, memoryKey(farmer))?.harvest, { ring: npc.ring, grade: gradeOf(now, npc.ring) });
    return;
  }
  assert.fail('no farm guest in all day');
});

test('a new game starts its tally, every ring good; an old save gets the harvest and its stream (save 46, D259)', () => {
  const g = game(5);
  assert.deepEqual(g.harvest, startHarvest(g.time));
  assert.equal(g.streams.harvest, deriveSeed(5, 'harvest'));
  const { harvest, ...rest } = g;
  const streams = { ...rest.streams };
  delete streams.harvest;
  const v45 = { ...rest, version: 45, streams };
  const s = deserialize(serialize(/** @type {any} */ (v45)));
  assert.equal(s.version, SAVE_VERSION);
  assert.ok(SAVE_VERSION >= 46);
  assert.deepEqual(s.harvest, startHarvest(g.time));
  assert.equal(s.streams.harvest, deriveSeed(5, 'harvest'));
});

test('over many years each ring is mostly good, bad about one year in five, exceptional now and then (D259; measured in history.md)', () => {
  const wd = diceFor(createRng(5));
  const hd = diceFor(createRng(6));
  const state = { time: 0, weather: weatherAt('spring', 9, wd), harvest: startHarvest(0) };
  const years = 200;
  /** @type {Record<string, Record<string, number>>} */
  const counts = { 1: { bad: 0, good: 0, exceptional: 0 }, 2: { bad: 0, good: 0, exceptional: 0 }, 3: { bad: 0, good: 0, exceptional: 0 }, 4: { bad: 0, good: 0, exceptional: 0 } };
  let anyBad = 0;
  for (let step = 0; step < years * 4 * TIME.seasonDays * 48; step++) {
    const next = advanceTime(state.time);
    state.time = next.minutes;
    state.weather = next.newSeason ? changeSeason(state.weather, next.newSeason, wd) : stepWeather(state.weather, wd).weather;
    for (const e of stepHarvest(state, hd)) {
      for (const [ring, grade] of Object.entries(e.grades)) counts[ring][grade]++;
      if (Object.values(e.grades).includes('bad')) anyBad++;
    }
  }
  for (const [ring, c] of Object.entries(counts)) {
    assert.equal(c.bad + c.good + c.exceptional, years, `ring ${ring} graded every year`);
    assert.ok(c.good / years > 0.6, `ring ${ring}: good ${c.good} of ${years}`);
    assert.ok(c.bad / years > 0.1 && c.bad / years < 0.32, `ring ${ring}: bad ${c.bad} of ${years}`);
    assert.ok(c.exceptional / years > 0.02 && c.exceptional / years < 0.16, `ring ${ring}: exceptional ${c.exceptional} of ${years}`);
  }
  assert.ok(anyBad / years > 0.4 && anyBad / years < 0.8, `a lean ring somewhere ${anyBad} years in ${years}`);
});

test("the Breadbasket is graded with the farms, after them: 2d6 of its own nudged by the town's year (8.45, D273)", () => {
  // The nudge: +1 with more rings exceptional than bad, -1 with more bad, else 0.
  assert.equal(townNudge({ 1: 'good', 2: 'good', 3: 'good', 4: 'good' }), 0);
  assert.equal(townNudge({ 1: 'exceptional', 2: 'bad', 3: 'exceptional', 4: 'good' }), 1);
  assert.equal(townNudge({ 1: 'bad', 2: 'bad', 3: 'exceptional', 4: 'good' }), -1);
  // Good before any grading, and in a harvest from before 8.45.
  assert.equal(breadbasketGrade({}), 'good');
  assert.equal(breadbasketGrade({ harvest: { ...startHarvest(0), breadbasket: undefined } }), 'good');
  // Graded on the grading day, in the same event, from the dice after the rings': the rings' grades are what they were.
  const dice = (/** @type {number[]} */ pairs) => /** @type {any} */ ({ roll2d6: () => /** @type {number} */ (pairs.shift()) });
  const eve = () => ({ time: at(1, 'summer', rules.day), weather: { precipitation: 1, temperature: 13, clouds: 2 }, harvest: { ...tallied(MIDDLING), year: 1 } });
  const s = eve();
  const events = stepHarvest(s, dice([12, 12, 12, 2, 4]));
  assert.deepEqual(events[0].grades, { 1: 'exceptional', 2: 'exceptional', 3: 'exceptional', 4: 'bad' });
  assert.equal(events[0].breadbasket, 'good', '4 plus the nudge of +1 is 5: good');
  assert.equal(breadbasketGrade(s), 'good');
  const t = eve();
  stepHarvest(t, dice([2, 2, 7, 7, 5]));
  assert.equal(breadbasketGrade(t), 'bad', '5 less the nudge of -1 is 4: bad');
});
