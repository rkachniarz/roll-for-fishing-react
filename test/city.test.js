// @ts-check
// The City's mood (8.38, D260): rolled once a game week on the `city` stream's d20 by tabletop ranges, pushed by the
// omens and the harvest, carried to the inn late by travellers (their home's days), what the inn has heard, who
// travels by it (D254's arrival weights), a City guest's mood as they walk in, the chatter by it, the `news` need
// word, the migration, and a long run (measured in history.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, newGame, serialize } from '../src/engine/state.js';
import { ARRIVAL_WEIGHTS, TRAVELLERS_A_DAY, arrivalWeights, dayParts, firstFolk, isLocal, memoryKey, rollInnDay, stepInn, tendPeople } from '../src/engine/inn.js';
import { guestName } from '../src/engine/crowd.js';
import { choicesNow } from '../src/engine/chatter.js';
import { meets } from '../src/engine/events.js';
import { parseNeed } from '../tools/event-text.mjs';
import {
  MOODS,
  cityMood,
  fewerTravellers,
  grainFace,
  hear,
  heardMood,
  homeDays,
  moodAt,
  moodPull,
  newsFor,
  nextMood,
  pushesFrom,
  reasonWeight,
  rolledReasons,
  rollWeek,
  startCity,
  stepCity,
  travelMood,
  weekOf,
} from '../src/engine/city.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/city.js').City} City */
/** @typedef {import('../src/engine/city.js').Mood} Mood */

const DAY = 24 * 60;
const WEEK = 7 * DAY;
const rules = content.rules.city;
const dice = (/** @type {number} */ seed) => diceFor(createRng(seed));
/** Dice that roll the d20s given, in turn, and the lowest of any other range. @param {number[]} d20s */
const fixed = (d20s) => /** @type {any} */ ({ roll20: () => /** @type {number} */ (d20s.shift()), getRandomNumber: (/** @type {number} */ lo) => lo });
const game = (seed = 1) => newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
/** A City whose mood changed at `at`, from the start's. @param {Mood} mood @param {string} reason @param {number} at @returns {City} */
const changedAt = (mood, reason, at) => {
  const city = startCity(0);
  return { ...city, history: [...city.history, { mood, reason, from: at }] };
};

test('a new game starts Calm, the taxes collected, known to the inn, with its own stream; nothing rolled (D260)', () => {
  const g = game(3);
  assert.deepEqual(g.city, startCity(g.time, g.firstWeekday));
  assert.equal(cityMood(g).mood, rules.start.mood);
  assert.equal(cityMood(g).reason, rules.start.reason);
  assert.deepEqual(heardMood(g), { mood: 'calm', reason: 'taxes-collected', left: g.time });
  assert.equal(g.streams.city, deriveSeed(3, 'city'));
  // A state with no City reads as the start's.
  assert.equal(cityMood({ time: 0 }).mood, 'calm');
  assert.equal(heardMood({ time: 0 }).mood, 'calm');
});

test("the week's table: each row twenty faces, read as ranges in the order calm, tense, celebrating, grieving (D260)", () => {
  for (const mood of MOODS) assert.equal(MOODS.reduce((n, m) => n + rules.week[mood][m], 0), 20, mood);
  const from = (/** @type {Mood} */ mood) => Array.from({ length: 20 }, (_, i) => nextMood(mood, i + 1));
  assert.deepEqual(from('calm'), [...Array(15).fill('calm'), 'tense', 'tense', 'celebrating', 'celebrating', 'grieving']);
  for (const mood of MOODS) assert.ok(from(mood).filter((m) => m === mood).length >= 12, `${mood} mostly holds`);
  // Weeks start on a Monday, by the game's first weekday.
  assert.equal(weekOf(6 * DAY + 23 * 60), 0);
  assert.equal(weekOf(7 * DAY), 1);
  assert.equal(weekOf(5 * DAY, 2), 1, 'a game begun on a Wednesday: its fifth day is the next Monday');
});

test('a week that keeps the mood keeps its reason; a change rolls a reason from the new mood, never a push-only one (D260)', () => {
  const now = { mood: /** @type {Mood} */ ('calm'), reason: 'quiet-roads', from: 0 };
  assert.deepEqual(rollWeek(now, [], fixed([3])), { mood: 'calm', reason: 'quiet-roads' });
  assert.deepEqual(rollWeek(now, [], fixed([16])), { mood: 'tense', reason: rolledReasons('tense')[0] });
  assert.ok(!rolledReasons('tense').includes('blood-moon') && !rolledReasons('calm').includes('good-harvest'));
  for (let seed = 0; seed < 200; seed++) {
    const next = rollWeek({ mood: 'grieving', reason: 'capital-plague', from: 0 }, [], dice(seed));
    if (next.mood !== 'grieving') assert.ok(rolledReasons(next.mood).includes(next.reason), JSON.stringify(next));
  }
});

test('the mood is rolled once a game week, at its first step, from the city stream; a change is a game event (D260)', () => {
  /** @type {{ time: number, firstWeekday: number, city?: City }} */
  const state = { time: 0, firstWeekday: 0 };
  const d = dice(7);
  let events = 0;
  let rolls = 0;
  for (let t = 30; t < 52 * WEEK; t += 30) {
    state.time = t;
    const week = state.city?.week;
    const out = stepCity(state, [], d);
    if (state.city && week !== undefined && state.city.week !== week) {
      rolls++;
      assert.equal(t % WEEK, 0, 'rolled at the first step of a Monday');
    } else assert.deepEqual(out, [], 'nothing between the rolls');
    for (const e of out) {
      events++;
      assert.equal(e.type, 'city');
      assert.deepEqual({ mood: e.mood, reason: e.reason }, { mood: cityMood(state).mood, reason: cityMood(state).reason });
    }
  }
  assert.equal(rolls, 51);
  assert.ok(events > 3 && events < 40, `${events} changes in a year`);
  assert.ok(/** @type {City} */ (state.city).history.length <= rules.kept);
});

test('the pushes: a blood moon, the green sun, a bad and a good harvest; one bad ring pushes nothing (D260)', () => {
  assert.deepEqual(pushesFrom([{ type: 'omen', omen: 'blood' }, { type: 'omen', omen: 'green' }, { type: 'weather' }]), ['blood-moon', 'green-sun']);
  const harvest = (/** @type {string[]} */ g) => ({ type: 'harvest', grades: Object.fromEntries(g.map((x, i) => [String(i + 1), x])) });
  assert.deepEqual(pushesFrom([harvest(['bad', 'bad', 'good', 'good'])]), ['bad-harvest']);
  assert.deepEqual(pushesFrom([harvest(['good', 'exceptional', 'good', 'good'])]), ['good-harvest']);
  assert.deepEqual(pushesFrom([harvest(['bad', 'good', 'exceptional', 'good'])]), []);
});

test("a push waits for the week's roll, may win it on its chance, and is spent either way (D260)", () => {
  const state = { time: 3 * DAY, firstWeekday: 0, city: startCity(0) };
  // Midweek: the blood moon waits.
  assert.deepEqual(stepCity(state, [{ type: 'omen', omen: 'blood' }], fixed([])), []);
  assert.deepEqual(state.city.pushes, ['blood-moon']);
  assert.equal(cityMood(state).mood, 'calm');
  // Monday: a 1 wins it.
  state.time = WEEK;
  assert.deepEqual(stepCity(state, [], fixed([1])), [{ type: 'city', mood: 'tense', reason: 'blood-moon', was: 'calm' }]);
  assert.deepEqual(state.city.pushes, []);
  // A push that misses gives way to the table, and is spent too.
  const other = { time: 3 * DAY, firstWeekday: 0, city: startCity(0) };
  stepCity(other, [{ type: 'omen', omen: 'green' }], fixed([]));
  other.time = WEEK;
  assert.deepEqual(stepCity(other, [], fixed([20, 2])), [], 'missed (20), then the table keeps Calm (2)');
  assert.deepEqual(other.city.pushes, []);
  // In the rules' order: the blood moon is tried before a good harvest.
  assert.deepEqual(rollWeek({ mood: 'calm', reason: 'quiet-roads', from: 0 }, ['good-harvest', 'blood-moon'], fixed([1])), { mood: 'tense', reason: 'blood-moon' });
  assert.deepEqual(rollWeek({ mood: 'calm', reason: 'quiet-roads', from: 0 }, ['good-harvest', 'blood-moon'], fixed([20, 1])), { mood: 'calm', reason: 'good-harvest' });
  // A push on the Monday itself counts that week.
  const monday = { time: WEEK, firstWeekday: 0, city: startCity(0) };
  stepCity(monday, [{ type: 'omen', omen: 'green' }], fixed([1]));
  assert.equal(cityMood(monday).mood, 'celebrating');
});

test('stepTime moves the City: the harvest graded with two rings bad pushes Tense at the next roll (D260)', async () => {
  const { stepTime } = await import('../src/engine/passage.js');
  const { diceFrom } = await import('../src/engine/state.js');
  const g = game(11);
  // The pushes kept in the save reach the next week's roll through stepTime, on the city stream.
  let state = { ...g, city: { ...g.city, pushes: ['bad-harvest'] } };
  const before = state.city.week;
  while (state.city.week === before) {
    const { dice: d, commit } = diceFrom(state);
    const next = structuredClone(state);
    stepTime(next, d);
    next.streams = commit();
    state = next;
  }
  assert.deepEqual(state.city.pushes, [], 'spent at the roll');
  assert.notEqual(state.streams.city, g.streams.city, 'drawn from the city stream');
});

test("a traveller carries the City's mood as it was when they left home: the City 4 days, the forts 12, none from the Wildlands (D260)", () => {
  const T = 30 * DAY;
  const city = changedAt('grieving', 'capital-plague', T);
  assert.equal(homeDays('city'), 4);
  assert.equal(homeDays('forts'), 12);
  assert.equal(newsFor(city, 'city', T + 3 * DAY)?.mood, 'calm', 'left before the news');
  assert.deepEqual(newsFor(city, 'city', T + 4 * DAY), { mood: 'grieving', reason: 'capital-plague', left: T, from: 'city' });
  assert.equal(newsFor(city, 'forts', T + 11 * DAY)?.mood, 'calm', 'a soldier from the forts may not know at all');
  assert.equal(newsFor(city, 'forts', T + 12 * DAY)?.mood, 'grieving');
  assert.equal(newsFor(city, 'wildlands', T + 40 * DAY), null);
  assert.equal(moodAt(city, -5).mood, 'calm', 'the start held from before the game');
  // The inn hears the newest; older news changes nothing.
  const heard = hear(city, [newsFor(city, 'forts', T + 12 * DAY), newsFor(city, 'city', T + 5 * DAY)]);
  assert.equal(heard.heard.mood, 'grieving');
  assert.equal(heard.heard.left, T + DAY);
  assert.equal(hear(heard, [newsFor(city, 'forts', T + 13 * DAY)]), heard, 'news that left earlier than what is heard');
});

test('the inn hears it late: travellers arriving carry it, and the inn has heard only once one who left after it arrives (D260)', () => {
  const g = game(4);
  const T = dayParts(g.time)[0].from + DAY;
  /** @type {any} */
  let state = { ...structuredClone(g), city: changedAt('celebrating', 'royal-wedding', T) };
  const d = dice(40);
  let heardOn = null;
  for (let day = 1; day <= 40; day++) {
    const sunrise = dayParts(g.time + day * DAY)[0].from;
    state.time = sunrise + 60;
    stepInn(state, d);
    for (const f of state.inn.folk.faces.filter((/** @type {any} */ f) => f.since === sunrise)) {
      if (isLocal(f.group)) assert.equal(f.news, undefined, 'a local carries no news');
      else if (f.news) assert.equal(f.news.mood, moodAt(state.city, f.news.left).mood);
    }
    if (heardOn === null && state.city.heard.mood === 'celebrating') heardOn = sunrise;
    if (sunrise < T + 4 * DAY) assert.equal(state.city.heard.mood, 'calm', 'no one could have brought it yet');
  }
  assert.ok(heardOn !== null && heardOn >= T + 4 * DAY, 'heard at last, four days at the soonest');
  assert.equal(cityMood(state).mood, 'celebrating');
});

test("who travels by the City's mood: Tense, fewer City folk and more soldiers; Celebrating, more City folk; Grieving, fewer in all (D260)", () => {
  const summer = { season: 'summer', day: 10 };
  const w = (/** @type {Mood} */ mood) => Object.fromEntries(arrivalWeights(summer, mood));
  assert.deepEqual(w('calm'), Object.fromEntries(arrivalWeights(summer)));
  assert.equal(w('tense').city, Math.round(ARRIVAL_WEIGHTS.city * 0.5));
  assert.equal(w('tense').kingdom, Math.round(ARRIVAL_WEIGHTS.kingdom * 1.5));
  assert.equal(w('celebrating').city, Math.round(ARRIVAL_WEIGHTS.city * 1.5));
  assert.equal(w('tense').wildlands, ARRIVAL_WEIGHTS.wildlands);
  assert.equal(fewerTravellers('grieving'), 1);
  // Over a summer of sunrises, four seeds: the arrivals by group, and how many a day.
  /** @param {Mood} mood */
  const run = (mood) => {
    /** @type {Record<string, number>} */
    const by = {};
    let days = 0;
    for (const seed of [1, 2, 3, 4]) {
      let folk = firstFolk(seed, 27 * DAY + 12 * 60);
      const d = dice(seed);
      for (let day = 28; day < 56; day++) {
        const now = dayParts(day * DAY + 12 * 60)[0].from;
        folk = tendPeople(folk, day * DAY + 12 * 60, d, mood);
        days++;
        for (const f of folk.faces) if (f.since === now && f.nights !== undefined && !f.caravan) by[f.group] = (by[f.group] ?? 0) + 1;
      }
    }
    const all = Object.values(by).reduce((a, b) => a + b, 0);
    return { by, all, perDay: all / days };
  };
  const calm = run('calm');
  const tense = run('tense');
  const glad = run('celebrating');
  const grief = run('grieving');
  assert.ok(tense.by.city / tense.all < calm.by.city / calm.all, 'fewer City folk when Tense');
  assert.ok(tense.by.kingdom / tense.all > calm.by.kingdom / calm.all, 'more soldiers when Tense');
  assert.ok(glad.by.city / glad.all > calm.by.city / calm.all, 'more City folk when Celebrating');
  assert.ok(grief.perDay < calm.perDay * 0.8, `fewer in all when Grieving: ${grief.perDay} against ${calm.perDay}`);
  assert.ok(Math.abs(calm.perDay - TRAVELLERS_A_DAY.summer.reduce((a, b) => a + b, 0) / 6) < 0.25);
});

test("who travels reads the City's mood as City travellers set out, its days before the sunrise (D260)", () => {
  const T = 30 * DAY;
  const state = { city: changedAt('tense', 'ferrstad-war', T) };
  assert.equal(travelMood(state, T + 3 * DAY), 'calm');
  assert.equal(travelMood(state, T + 4 * DAY), 'tense');
  assert.equal(travelMood({}, T), 'calm');
});

test("a City guest walks in glad when the City celebrates, worried when Tense, on the inn's one mood die; Calm news changes nothing (D260)", () => {
  /** @param {import('../src/engine/city.js').News | undefined} news @param {string} [home] */
  const folk = (news, home = 'city') => ({
    faces: Array.from({ length: 12 }, (_, i) => ({ n: 500 + i, group: /** @type {const} */ ('city'), since: 0, nights: 5, ...(news ? { news: { ...news, from: home } } : {}) })),
    away: [],
    next: 600,
  });
  const news = (/** @type {Mood} */ mood) => ({ mood, reason: 'x', left: 0, from: 'city' });
  const noon = 3 * DAY + 12 * 60;
  for (let seed = 0; seed < 10; seed++) {
    assert.deepEqual(rollInnDay(noon, dice(seed), folk(news('calm'))).visits.map((v) => v.mood), rollInnDay(noon, dice(seed), folk(undefined)).visits.map((v) => v.mood), 'Calm: the same draws, the same moods');
  }
  /** @param {any} f @param {string} mood */
  const share = (f, mood) => {
    let n = 0;
    let all = 0;
    for (let seed = 0; seed < 200; seed++) for (const v of rollInnDay(noon, dice(seed), f).visits) if (v.guest) { all++; if (v.mood === mood) n++; }
    return n / all;
  };
  const glad = share(folk(news('celebrating')), 'glad');
  assert.ok(glad > 0.35 && glad < 0.52, `glad ${glad}, about 7 in 16`);
  assert.ok(share(folk(news('tense')), 'worried') > 0.35);
  assert.ok(share(folk(undefined), 'glad') < 0.15);
  assert.ok(share(folk(news('celebrating'), 'forts'), 'glad') < 0.15, 'only a guest whose home is the City');
  assert.equal(moodPull(undefined), null);
});

test("chatter by the news: a traveller's lines by the mood and reason they carry, the innkeeper's by what the inn has heard (D260)", () => {
  const g = game(2);
  const key = (/** @type {string} */ file, /** @type {string} */ id) => `chatter.${file}.lines.${id}.text`;
  const news = { mood: /** @type {Mood} */ ('tense'), reason: 'ferrstad-war', left: 0, from: 'city' };
  const lines = choicesNow(g, 'guest-city', 'content', undefined, news);
  assert.ok(lines.includes(key('guest-city', 'news-tense')) && lines.includes(key('guest-city', 'news-ferrstad-war')));
  assert.ok(!lines.includes(key('guest-city', 'news-calm')) && !lines.includes(key('guest-city', 'news-tariffs')));
  assert.ok(!choicesNow(g, 'guest-city', 'content').some((l) => l.includes('.news-')), 'no news, no line about it');
  // The innkeeper: what the inn has heard, not the true mood.
  const keeper = (/** @type {any} */ s) => choicesNow(s, 'innkeeper');
  assert.ok(keeper(g).includes(key('innkeeper', 'news-calm')));
  const truly = { ...g, city: { ...g.city, history: [...g.city.history, { mood: 'tense', reason: 'ferrstad-war', from: g.time }] } };
  assert.ok(!keeper(truly).includes(key('innkeeper', 'news-tense')), 'not heard yet');
  const heard = { ...truly, city: { ...truly.city, heard: { mood: 'tense', reason: 'ferrstad-war', left: g.time } } };
  assert.ok(keeper(heard).includes(key('innkeeper', 'news-tense')) && keeper(heard).includes(key('innkeeper', 'news-ferrstad-war')));
  assert.ok(!keeper(heard).includes(key('innkeeper', 'news-calm')));
  // The need word.
  const need = /** @type {any} */ (parseNeed('news ferrstad-war'));
  assert.deepEqual(need, { kind: 'news', word: 'ferrstad-war' });
  assert.ok(meets(/** @type {any} */ (heard), need) && meets(/** @type {any} */ (heard), parseNeed('news tense')));
  assert.ok(!meets(/** @type {any} */ (truly), need));
  assert.equal(typeof parseNeed('news'), 'string');
});

test('a traveller tapped at the inn carries their news to their lines (D260)', () => {
  const g = game(6);
  const T = dayParts(g.time)[0].from;
  /** @type {any} */
  const state = { ...structuredClone(g), city: changedAt('grieving', 'capital-plague', T - 20 * DAY) };
  const d = dice(9);
  for (let day = 1; day <= 30; day++) {
    const sunrise = dayParts(g.time + day * DAY)[0].from;
    state.time = sunrise + 60;
    stepInn(state, d);
    // One who arrived this morning (the game's first travellers carry the start's Calm).
    const v = state.inn.day.visits.find((/** @type {any} */ x) => x.guest && state.inn.folk.faces.find((/** @type {any} */ f) => f.n === x.guest && f.since === sunrise)?.news);
    if (!v) continue;
    state.time = v.arrive;
    const who = guestName(state, memoryKey(v));
    assert.equal(who?.news?.mood, 'grieving');
    return;
  }
  assert.fail('no traveller with news in a month');
});

test('an old save gets the City with its own stream, the start mood, and today\'s travellers carrying it (save 47, D260)', () => {
  const g = game(5);
  const { city: _c, ...rest } = g;
  const streams = { ...rest.streams };
  delete streams.city;
  const faces = g.inn.folk.faces.map(({ news: _n, ...f }) => f);
  const v46 = { ...rest, version: 46, streams, inn: { ...g.inn, folk: { ...g.inn.folk, faces } } };
  const s = deserialize(serialize(/** @type {any} */ (v46)));
  assert.equal(s.version, SAVE_VERSION);
  assert.ok(SAVE_VERSION >= 47);
  assert.deepEqual(s.city, startCity(g.time, g.firstWeekday));
  assert.equal(s.streams.city, deriveSeed(5, 'city'));
  assert.deepEqual(s.inn.folk, g.inn.folk, "today's travellers carry the start's news, as a new game's do");
});

test('over many weeks the mood mostly holds, a few weeks at a time, Calm the most (D260; measured in history.md)', () => {
  const d = dice(12);
  /** @type {import('../src/engine/city.js').Spell} */
  let now = { mood: 'calm', reason: 'taxes-collected', from: 0 };
  /** @type {Record<string, number>} */
  const weeks = { calm: 0, tense: 0, celebrating: 0, grieving: 0 };
  /** @type {Record<string, number[]>} */
  const spells = { calm: [], tense: [], celebrating: [], grieving: [] };
  const mean = (/** @type {number[]} */ xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  let run = 1;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const next = rollWeek(now, [], d);
    weeks[next.mood]++;
    if (next.mood === now.mood) run++;
    else {
      spells[now.mood].push(run);
      run = 1;
    }
    now = { ...next, from: i };
  }
  console.log('# the City over', N, 'weeks:', JSON.stringify(Object.fromEntries(MOODS.map((m) => [m, { share: +(weeks[m] / N).toFixed(3), lasts: +mean(spells[m]).toFixed(2) }]))));
  assert.ok(weeks.calm / N > 0.45 && weeks.calm / N < 0.65, `Calm ${weeks.calm / N}`);
  for (const m of MOODS) assert.ok(weeks[m] / N > 0.08, `${m} ${weeks[m] / N}`);
  assert.ok(mean(spells.calm) > 3 && mean(spells.calm) < 5, `Calm lasts ${mean(spells.calm)}`);
  assert.ok(mean(spells.celebrating) > 1.8 && mean(spells.celebrating) < 3.2, `Celebrating lasts ${mean(spells.celebrating)}`);
});

test("the grain trade: the Breadbasket's harvest moves the chance of tariff trouble, still a roll (8.45, D273)", () => {
  const g = rules.grain;
  const calm = rules.week.calm.calm;
  const now = { mood: /** @type {Mood} */ ('calm'), reason: 'quiet-roads', from: 0 };
  // A bad year turns the Calm row's highest Calm faces Tense over the tariffs, with no reason rolled; good and
  // exceptional years turn none.
  assert.ok(g.faces.bad > 0 && g.faces.good === 0 && g.faces.exceptional === 0);
  assert.equal(grainFace('calm', calm, 'bad'), true);
  assert.equal(grainFace('calm', calm - g.faces.bad, 'bad'), false);
  assert.equal(grainFace('calm', calm, 'good'), false);
  assert.equal(grainFace('tense', calm, 'bad'), false, 'only from Calm');
  assert.deepEqual(rollWeek(now, [], fixed([calm]), 'city', 'bad'), { mood: 'tense', reason: g.reason });
  assert.deepEqual(rollWeek(now, [], fixed([calm]), 'city', 'good'), { mood: 'calm', reason: 'quiet-roads' });
  // A Tense reason is rolled by weight: the tariffs heavier in a bad year, lighter in an exceptional one.
  assert.ok(reasonWeight(g.reason, 'bad') > reasonWeight(g.reason, 'good') && reasonWeight(g.reason, 'exceptional') < reasonWeight(g.reason, 'good'));
  assert.equal(reasonWeight('ferrstad-war', 'bad'), g.weight.others);
  // Tense on a face past Calm, the reason die landing on each weight in turn: the tariffs' share by the grade.
  const reasons = rolledReasons('tense');
  for (const grain of /** @type {const} */ (['bad', 'good', 'exceptional'])) {
    const total = reasons.reduce((n, r) => n + reasonWeight(r, grain), 0);
    let tariffs = 0;
    for (let n = 1; n <= total; n++) {
      const d = /** @type {any} */ ({ roll20: () => calm + 1, getRandomNumber: () => n });
      if (rollWeek(now, [], d, 'city', grain).reason === g.reason) tariffs++;
    }
    assert.equal(tariffs, reasonWeight(g.reason, grain), grain);
  }
  // The week's roll reads the Breadbasket's grade from the state's harvest.
  const state = { time: WEEK, firstWeekday: 0, city: startCity(0), harvest: /** @type {any} */ ({ breadbasket: 'bad' }) };
  const events = stepCity(state, [], fixed([calm]));
  assert.deepEqual(events, [{ type: 'city', mood: 'tense', reason: g.reason, was: 'calm' }]);
  // Ferrstad's rules have the same.
  assert.equal(content.rules.ferrstad.grain.reason, g.reason);
  assert.ok(content.rules.ferrstad.reasons.tense.some((/** @type {{ id: string }} */ r) => r.id === g.reason));
});
