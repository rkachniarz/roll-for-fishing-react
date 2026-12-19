// The dwarves' caravan as a sim of its own (8.44, D272): its journey on the town's weather, running late, the
// accident, its size and mood, what it brings to the stew, the grain trader who waits for it (D273), and the save.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bringsAt, caravanAbout, caravanBrings, dayClass, gradeFor, larderShort, moodAt, planJourney, runCaravan, startCaravan, stepCaravan, stepClass,
  traderWaits, winterNudge,
} from '../src/engine/caravan.js';
import { startHarvest } from '../src/engine/harvest.js';
import { startCity } from '../src/engine/city.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { passTime } from '../src/engine/passage.js';
import { clock } from '../src/engine/time.js';
import { content } from '../src/generated/content.js';
import { diceFor } from '../src/dice.js';
import { createRng } from '../src/rng.js';

const DAY = 24 * 60;
const rules = content.rules.caravan;
/** Dice that give the numbers asked for in turn, then the lowest (2d6: 7). @param {number[]} values */
const scripted = (values) =>
  /** @type {any} */ ({
    getRandomNumber: (/** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, values.length ? /** @type {number} */ (values.shift()) : lo)),
    roll2d6: () => (values.length ? values.shift() : 7),
  });
const DRY = { precipitation: 0, wind: 1, temperature: 8 };
const HEAVY = { precipitation: 5, wind: 1, temperature: 8 };
/** A world at a minute, its harvest and Ferrstad as a new game's. @param {number} time */
const world = (time) => /** @type {any} */ ({ time, weather: DRY, harvest: startHarvest(time), ferrstad: startCity(time, 0, 'ferrstad') });

/**
 * Steps a world day by day to `until` (a day index), its weather by day from `weather` (dry if left out), and gives the
 * caravan events with the day they came.
 * @param {any} w @param {number} until @param {(day: number) => typeof DRY} [weather]
 */
function walkTo(w, until, weather = () => DRY) {
  const d = diceFor(createRng(5));
  /** @type {{ day: number, what: string }[]} */
  const seen = [];
  while (Math.floor(w.time / DAY) < until) {
    w.time += 30;
    w.weather = weather(Math.floor(w.time / DAY));
    for (const e of stepCaravan(w, d)) seen.push({ day: Math.floor(w.time / DAY), what: /** @type {any} */ (e).what });
  }
  return seen;
}

test('a journey is planned with every die at once: 23 days on the road and in town and the City, with no delay (D272)', () => {
  // Spring's first day: leaves on day 2 (a d4 of 2), a 7 on 2d6 (good goods), d4 of 3 more than 3 (6 all told), no accident (20).
  const w = world(0);
  w.caravan = startCaravan(w, scripted([2, 7, 3, 20]));
  const j = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(j.season, 'spring');
  assert.equal(j.leave, 1);
  assert.deepEqual(j.plan, { town: 6, city: 12, back: 18, home: 24 });
  assert.equal(j.plan.home - j.leave, 23);
  assert.equal(j.grade, 'good');
  assert.equal(j.size, 6);
  assert.equal(j.accident, null);
  // On dry days it keeps to the plan: two nights in town, two days in the City, one night back, home.
  const seen = walkTo(w, 30);
  assert.deepEqual(seen, [
    { day: 1, what: 'leave' },
    { day: 6, what: 'out' },
    { day: 12, what: 'city' },
    { day: 18, what: 'back' },
    { day: 24, what: 'home' },
  ]);
  const done = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(done.out?.nights, rules.nights.out);
  assert.equal(done.city?.days, rules.city.days);
  assert.equal(done.back?.nights, rules.nights.back);
  assert.equal(done.bought, 19, 'it bought at the inn the morning it left for home');
  assert.equal(done.out?.mood, rules.mood.start);
  assert.deepEqual(done.out?.reasons, []);
  assert.equal(done.out?.late, 0);
});

test('heavy days on the road cost half a day each, rounded up at the leg end; late, the City stay shrinks first (D272)', () => {
  const w = world(0);
  w.caravan = startCaravan(w, scripted([2, 7, 3, 20]));
  // Two heavy days on the first leg: a day late into town, still two nights there, a day off the City.
  const seen = walkTo(w, 30, (d) => (d === 2 || d === 3 ? HEAVY : DRY));
  assert.deepEqual(seen.map((e) => e.day), [1, 7, 13, 18, 24]);
  const j = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(j.out?.late, 1);
  assert.equal(j.out?.nights, 2);
  assert.equal(j.city?.days, 1);
  assert.equal(j.back?.late, 0, 'the City stay made it up');
  assert.ok(j.out?.reasons.includes('late') && j.out.reasons.includes('wet-road'));
  assert.equal(j.out?.mood, rules.mood.start + rules.mood.late + rules.mood.wet);
  assert.equal(j.back?.mood, rules.mood.start, 'the way back dry and on time');
  // One heavy day is half a day, rounded up: a whole day.
  const one = world(0);
  one.caravan = startCaravan(one, scripted([2, 7, 3, 20]));
  assert.equal(walkTo(one, 10, (d) => (d === 2 ? HEAVY : DRY))[1].day, 7);
  // Later still, the town's first stay gives a night: four heavy days, two days late.
  const later = world(0);
  later.caravan = startCaravan(later, scripted([2, 7, 3, 20]));
  walkTo(later, 30, (d) => (d >= 2 && d <= 5 ? HEAVY : DRY));
  const lj = /** @type {import('../src/engine/caravan.js').Journey} */ (later.caravan.journey);
  assert.equal(lj.out?.late, 2);
  assert.equal(lj.out?.nights, rules.nights.out - 1);
  assert.equal(lj.back?.nights, rules.nights.back, 'the return night is always kept');
});

test('an accident costs its half-days on its leg, and bandits beaten off cost nothing and cheer them (D272)', () => {
  const w = world(0);
  w.caravan = startCaravan(w, scripted([2, 7, 3, 20]));
  w.caravan.journey = { ...w.caravan.journey, accident: { leg: 1, kind: 'ram', halves: 3, clean: false } };
  const seen = walkTo(w, 12);
  assert.equal(seen[1].day, 8, 'a day and a half, rounded up: two days late');
  const j = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(j.out?.reasons[0], 'accident-ram', 'the strongest reason first');
  // The dice: 1-2 on a d20, then the leg, the kind, the half-days and, for bandits, a d2 for beaten off clean.
  const clean = planJourney({ day: -1, days: {}, journey: null }, world(0), 0, scripted([2, 7, 3, 1, 2, 0, 2, 1]));
  assert.deepEqual(clean.accident, { leg: 2, kind: 'bandits', halves: 0, clean: true });
  assert.deepEqual(moodAt({ ...clean, leg: 3 }, { late: false, grim: false, wet: false }).reasons, ['bandits-beaten']);
  assert.equal(moodAt({ ...clean, leg: 1 }, { late: false, grim: false, wet: false }).reasons.length, 0, 'not before its leg');
});

test('the mood: from 3, each cause in its rule, clamped to 1 to 5, the strongest reason first (D272)', () => {
  const j = /** @type {any} */ ({ season: 'autumn', grade: 'bad', ferrstad: 'tense', accident: { leg: 1, kind: 'dwarf', halves: 2, clean: false }, leg: 3 });
  const m = moodAt(j, { late: true, grim: true, wet: true });
  assert.equal(m.mood, 1);
  assert.deepEqual(m.reasons.slice(0, 2).sort(), ['accident-dwarf', 'grim']);
  assert.ok(m.reasons.includes('harvest-bad') && m.reasons.includes('ferrstad-tense'));
  const happy = moodAt(/** @type {any} */ ({ season: 'spring', grade: 'exceptional', ferrstad: 'celebrating', accident: null, leg: 1 }), { late: false, grim: false, wet: false });
  assert.equal(happy.mood, 5);
  assert.deepEqual(happy.reasons.sort(), ['ferrstad-celebrating', 'goods-exceptional']);
  assert.equal(gradeFor(rules.grade.bad), 'bad');
  assert.equal(gradeFor(rules.grade.exceptional), 'exceptional');
});

test('autumn leaves after their harvest, later after a wet summer, and a late return night is the grim one (D272)', () => {
  const autumn = 56 * DAY;
  const w = world(autumn);
  w.harvest = { ...w.harvest, year: 1, tally: { summer: { rain: 100, warmth: 0, sun: 0, steps: 100 } } };
  // A d4 of 4 and 3 days for the wet summer: it sets out on autumn's day 7, so it can't be home before winter.
  w.caravan = startCaravan(w, scripted([4, 3, 7, 4, 20]));
  const j = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(j.leave - 56, 6);
  assert.ok(j.plan.home > 56 + 28);
  walkTo(w, 56 + 40);
  const done = /** @type {import('../src/engine/caravan.js').Journey} */ (w.caravan.journey);
  assert.equal(done.back?.grim, true);
  assert.ok(done.back?.reasons.includes('grim'));
  assert.ok(!done.out?.reasons.includes('grim'), 'only the return night');
  // A dry summer: no delay drawn.
  const dry = world(autumn);
  dry.caravan = startCaravan(dry, scripted([1, 7, 4, 20]));
  assert.equal(/** @type {any} */ (dry.caravan.journey).leave - 56, 0);
});

test('the size: the notes dice, fewer when Ferrstad is Tense, more when it celebrates, never too few (D272)', () => {
  const w = world(0);
  const plan = (/** @type {string} */ mood, /** @type {number[]} */ dice) => {
    const ferrstad = { ...startCity(0, 0, 'ferrstad'), history: [{ mood, reason: 'x', from: 0 }] };
    return planJourney({ day: -1, days: {}, journey: null }, { ...w, ferrstad }, 0, scripted(dice)).size;
  };
  assert.equal(plan('calm', [1, 7, 4, 20]), rules.size.spring.add + 4);
  assert.equal(plan('tense', [1, 7, 1, 4, 20]), rules.size.least);
  assert.equal(plan('celebrating', [1, 7, 4, 4, 20]), rules.size.spring.add + 8);
});

test('the road reads the town weather: rain, heavy rain, a storm and snow, by the day (D272)', () => {
  assert.deepEqual(stepClass(DRY), { rain: false, heavy: false, snow: false });
  assert.equal(stepClass({ precipitation: 3, wind: 1, temperature: 8 }).heavy, false);
  assert.equal(stepClass({ precipitation: 3, wind: 1, temperature: 8 }).rain, true);
  assert.equal(stepClass(HEAVY).heavy, true);
  assert.equal(stepClass({ precipitation: 3, wind: rules.road.heavy.storm, temperature: 8 }).heavy, true, 'a storm');
  assert.equal(stepClass({ precipitation: rules.road.heavy.flakes, wind: 0, temperature: -2 }).snow, true, 'snow');
  const c = { day: 0, days: { 3: /** @type {[number, number]} */ ([30, 30]), 4: /** @type {[number, number]} */ ([30, 0]), 5: /** @type {[number, number]} */ ([2, 0]) }, journey: null };
  assert.deepEqual([3, 4, 5, 6].map((d) => dayClass(c, d)), ['heavy', 'rain', 'dry', 'dry']);
  // A harsh winter nudges the spring goods up, a mild one down, one the game didn't see not at all.
  const winter = (/** @type {number} */ warmth, /** @type {number} */ snow) => ({ day: 0, days: {}, journey: null, winter: { year: 1, warmth: warmth * 100, snow: snow * 100, steps: 100 } });
  assert.equal(winterNudge(winter(rules.winter.cold, 0), 2), 1);
  assert.equal(winterNudge(winter(rules.winter.cold, 1), 2), 2);
  assert.equal(winterNudge(winter(rules.winter.mild, 0), 2), -1);
  assert.equal(winterNudge(winter(rules.winter.cold, 1), 3), 0, 'a winter the game did not see');
});

test('what it brings: its list by season, more after a good year, no fresh things when late, a gift in a good mood (D272)', () => {
  const p = content.rules.pantry.caravan;
  const j = /** @type {any} */ ({ season: 'autumn', grade: 'good' });
  const most = p.items.autumn[1];
  assert.equal(bringsAt(j, 'out', 3, false, scripted([most])).length, most);
  assert.equal(bringsAt({ ...j, grade: 'exceptional' }, 'out', 3, false, scripted([most])).length, most + 1);
  assert.equal(bringsAt({ ...j, grade: 'bad' }, 'out', 3, false, scripted([most])).length, most - 1);
  assert.equal(bringsAt(j, 'out', p.gift, false, scripted([most])).length, most + 1, 'a gift');
  assert.equal(bringsAt(j, 'back', 3, false, scripted([])).length, 0, 'nothing of its own on the way back');
  assert.equal(bringsAt(j, 'back', p.gift, false, scripted([])).length, 1);
  for (let i = 0; i < p.lists.autumn.length; i++) {
    for (const id of bringsAt(j, 'out', 3, true, scripted([most, i, i, i, i, i]))) assert.ok(!p.fresh.includes(id), id);
  }
  for (const id of [...p.lists.autumn, ...p.lists.spring]) assert.ok(content.rules.pantry.ingredients.some((/** @type {{ id: string }} */ x) => x.id === id), id);
});

test('the trader waits from the planned return night until it leaves; the larder is short a few days after it bought (D272, D273)', () => {
  const j = /** @type {any} */ ({ season: 'autumn', leave: 60, plan: { town: 65, city: 71, back: 77, home: 83 }, at: 'road' });
  const c = (/** @type {any} */ journey) => ({ day: 0, days: {}, journey });
  assert.equal(traderWaits(c(j), 76), false);
  assert.equal(traderWaits(c(j), 77), true);
  assert.equal(traderWaits(c(j), 80), true, 'however late it is');
  const back = { ...j, at: 'town', back: { arrive: 80, nights: 1 } };
  assert.equal(traderWaits(c(back), 80), true);
  assert.equal(traderWaits(c(back), 81), false);
  assert.equal(traderWaits(c({ ...j, season: 'spring' }), 77), false, 'autumn only');
  const short = content.rules.stew.wife.short;
  const bought = c({ ...back, bought: 81 });
  assert.equal(larderShort(bought, 80), false);
  assert.equal(larderShort(bought, 81), true);
  assert.equal(larderShort(bought, 81 + short), false);
  assert.deepEqual(caravanBrings(c({ out: { arrive: 65, brings: ['butter'] }, back: { arrive: 80, brings: [] } })), [{ day: 65, items: ['butter'] }]);
  assert.equal(caravanAbout(c(j), 59), false);
  assert.equal(caravanAbout(c(j), 70), true);
  assert.equal(caravanAbout(c({ ...j, home: 84 }), 85), false);
});

test('over many years: every journey gets home, a few run late, accidents are rare, the mood spreads (D272)', () => {
  /** @type {import('../src/engine/caravan.js').Journey[]} */
  const all = [];
  for (const seed of [1, 2, 3]) runCaravan(seed, 112 * 15, { home: (j) => all.push(j) });
  assert.equal(all.length, 3 * 15 * 2);
  const share = (/** @type {(j: import('../src/engine/caravan.js').Journey) => boolean} */ f, list = all) => list.filter(f).length / list.length;
  for (const j of all) {
    assert.ok(/** @type {number} */ (j.home) - j.leave >= rules.legs.reduce((a, b) => a + b, 0) + rules.nights.out + rules.nights.back + rules.city.least);
    assert.ok(j.out && j.back && j.city);
    assert.ok(j.out.mood >= 1 && j.out.mood <= 5);
  }
  const autumn = all.filter((j) => j.season === 'autumn');
  const spring = all.filter((j) => j.season === 'spring');
  assert.ok(share((j) => !!j.accident) < 0.25, `accidents ${share((j) => !!j.accident)}`);
  assert.ok(share((j) => (j.out?.late ?? 0) > 0, autumn) > share((j) => (j.out?.late ?? 0) > 0, spring), 'autumn runs late more often');
  assert.ok(share((j) => (j.out?.late ?? 0) > 0, autumn) < 0.6);
  assert.ok(share((j) => !!j.back?.grim, spring) === 0 && share((j) => !!j.back?.grim, autumn) < 0.2);
  assert.ok(new Set(all.map((j) => j.out?.mood)).size >= 3, 'the mood spreads');
  // It reaches the town about autumn 6 to 12 (D272).
  const days = autumn.map((j) => clock(/** @type {number} */ (j.out?.arrive) * DAY).day);
  assert.ok(share((j) => { const d = clock(/** @type {number} */ (j.out?.arrive) * DAY).day; return d >= 6 && d <= 12; }, autumn) > 0.8, days.join());
});

const character = { name: 'Testek', gender: /** @type {'f'} */ ('f'), classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 };

test('in the game: the caravan steps with time, from its own stream; it fills the pot at supper and its dwarves bring nothing themselves (D272)', () => {
  let s = newGame({ seed: 12, character, month: 2 });
  assert.ok(s.caravan && s.streams.caravan !== undefined);
  const start = Math.floor(s.time / DAY);
  let came = false;
  for (let i = 0; i < 120 && !came; i++) {
    const { dice, commit } = diceFrom(s);
    passTime(s, DAY, dice);
    s = { ...s, streams: commit() };
    const stop = s.caravan.journey?.out;
    if (stop && stop.arrive > start && Math.floor(s.time / DAY) > stop.arrive) {
      came = true;
      const mine = s.stew?.pot.filter((x) => x.by === 'caravan-master') ?? [];
      assert.ok(mine.length >= Math.min(1, stop.brings.length), `${stop.brings.join()} brought, ${mine.length} in the pot`);
      const hands = new Set(s.inn.folk.crew?.hands ?? []);
      assert.ok(!(s.stew?.pot ?? []).some((x) => hands.has(Number(String(x.by).replace('guest/', '')))), 'no hand brought their own');
    }
  }
  assert.ok(came, 'a caravan came within the year');
  const back = deserialize(serialize(s));
  assert.deepEqual(back.caravan, s.caravan);
});

test('an old save gets the caravan with its own stream; one the old rolled day already brought this season does not come twice (save 50, D272)', () => {
  const g = newGame({ seed: 14, character, month: 2 });
  const { caravan: _c, ...rest } = g;
  const { caravan: _s, ...streams } = g.streams;
  const c = clock(g.time);
  const fresh = deserialize(JSON.stringify({ ...rest, streams, version: 49 }));
  assert.equal(fresh.version, SAVE_VERSION);
  assert.ok(fresh.streams.caravan !== undefined && fresh.caravan);
  assert.deepEqual(fresh.caravan, g.caravan, 'as a new game starts it');
  const old = { ...rest, streams, version: 49, inn: { ...g.inn, folk: { ...g.inn.folk, caravan: { year: c.year, season: c.season, out: 0, back: 10, stage: 'city', members: [7] } } } };
  const migrated = deserialize(JSON.stringify(old));
  assert.equal(migrated.caravan.journey?.at, 'home');
  assert.equal(migrated.inn.folk.caravan?.lodged.length, 2);
  assert.deepEqual(migrated.inn.folk.caravan?.members, [7]);
});

test('the road\'s legs agree with how far Ferrstad and the City are (homes.json, D272)', () => {
  const { places } = content.rules.homes;
  assert.deepEqual(rules.legs, [places.ferrstad.days, places.city.days, places.city.days, places.ferrstad.days]);
});
