// @ts-check
// Ferrstad's mood (8.42, D263), the City's sister (D260): the same four moods with dwarven reasons, rolled once a game
// week on its own `ferrstad` stream, Tense kept longer, pushed by nothing but the City's turns for the reasons the two
// share (and pushing the City the same way), heard late at the inn from dwarves only, fewer or more dwarves by it, the
// chatter and the need word by it, the dwarves' dial with the Kingdom, the migration, and a long run (measured in
// history.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, newGame, serialize } from '../src/engine/state.js';
import { ARRIVAL_WEIGHTS, arrivalWeights, carryNews, dayParts, firstFolk, isLocal, stepInn, tendPeople } from '../src/engine/inn.js';
import { choicesNow } from '../src/engine/chatter.js';
import { meets } from '../src/engine/events.js';
import { movesFrom } from '../src/engine/standings.js';
import { parseNeed } from '../tools/event-text.mjs';
import {
  MOODS,
  cityMood,
  ferrstadMood,
  hear,
  heardFerrstad,
  heardMood,
  newsFor,
  nextMood,
  pushesFrom,
  rollWeek,
  sharedPushes,
  startCity,
  stepMoods,
  travelMood,
} from '../src/engine/city.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/city.js').City} City */
/** @typedef {import('../src/engine/city.js').Mood} Mood */

const DAY = 24 * 60;
const WEEK = 7 * DAY;
const rules = content.rules.ferrstad;
const dice = (/** @type {number} */ seed) => diceFor(createRng(seed));
/** Dice that roll the d20s given, in turn, and the lowest of any other range. @param {number[]} d20s */
const fixed = (d20s) => /** @type {any} */ ({ roll20: () => /** @type {number} */ (d20s.shift()), getRandomNumber: (/** @type {number} */ lo) => lo });
const game = (seed = 1) => newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
/** Ferrstad's mood changed at `at`, from the start's. @param {Mood} mood @param {string} reason @param {number} at @returns {City} */
const changedAt = (mood, reason, at) => {
  const f = startCity(0, 0, 'ferrstad');
  return { ...f, history: [...f.history, { mood, reason, from: at }] };
};

test('a new game starts Ferrstad Calm, the forges steady, known to the inn, with its own stream; nothing rolled (D263)', () => {
  const g = game(3);
  assert.deepEqual(g.ferrstad, startCity(g.time, g.firstWeekday, 'ferrstad'));
  assert.deepEqual({ mood: ferrstadMood(g).mood, reason: ferrstadMood(g).reason }, { mood: 'calm', reason: 'steady-forges' });
  assert.deepEqual(heardFerrstad(g), { mood: 'calm', reason: 'steady-forges', left: g.time });
  assert.equal(g.streams.ferrstad, deriveSeed(3, 'ferrstad'));
  // A state without Ferrstad reads as the start's; the City's readers are untouched.
  assert.equal(ferrstadMood({ time: 0 }).reason, 'steady-forges');
  assert.equal(cityMood(g).reason, 'taxes-collected');
  for (const mood of MOODS) assert.equal(MOODS.reduce((n, m) => n + rules.week[mood][m], 0), 20, mood);
});

test("Ferrstad's mood is rolled once a game week from its own stream, a change a `ferrstad` game event (D263)", () => {
  /** @type {{ time: number, firstWeekday: number, city?: City, ferrstad?: City }} */
  const state = { time: 0, firstWeekday: 0 };
  const d = dice(7);
  const city = dice(8);
  let rolls = 0;
  let changes = 0;
  for (let t = 30; t < 52 * WEEK; t += 30) {
    state.time = t;
    const week = state.ferrstad?.week;
    const out = stepMoods(state, [], { city, ferrstad: d }).filter((e) => e.type === 'ferrstad');
    if (week !== undefined && state.ferrstad && state.ferrstad.week !== week) {
      rolls++;
      assert.equal(t % WEEK, 0, 'rolled at the first step of a Monday');
    } else assert.deepEqual(out, [], 'nothing between the rolls');
    for (const e of out) {
      changes++;
      assert.deepEqual({ mood: e.mood, reason: e.reason }, { mood: ferrstadMood(state).mood, reason: ferrstadMood(state).reason });
    }
  }
  assert.equal(rolls, 51);
  assert.ok(changes > 2 && changes < 40, `${changes} changes in a year`);
  // Without Ferrstad's dice it isn't stepped: the City's alone, as before.
  const only = { time: WEEK, firstWeekday: 0 };
  stepMoods(only, [], { city: fixed([2]) });
  assert.equal(/** @type {any} */ (only).ferrstad, undefined);
});

test('a grudge does not simply fade: once Tense, Ferrstad keeps it on more faces than the City, and calms on fewer (D263)', () => {
  const faces = (/** @type {'city' | 'ferrstad'} */ place, /** @type {Mood} */ to) =>
    Array.from({ length: 20 }, (_, i) => nextMood('tense', i + 1, place)).filter((m) => m === to).length;
  assert.ok(faces('ferrstad', 'tense') > faces('city', 'tense'), 'Tense holds longer');
  assert.ok(faces('ferrstad', 'calm') < faces('city', 'calm'), 'Calm comes back slower');
  // Otherwise steady: the other rows are the City's.
  for (const mood of /** @type {Mood[]} */ (['calm', 'celebrating', 'grieving'])) assert.deepEqual(rules.week[mood], content.rules.city.week[mood], mood);
});

test("nothing from outside pushes Ferrstad: not the omens, not the harvest (D263)", () => {
  const harvest = { type: 'harvest', grades: { 1: 'bad', 2: 'bad', 3: 'bad', 4: 'bad' } };
  assert.deepEqual(pushesFrom([{ type: 'omen', omen: 'blood' }, { type: 'omen', omen: 'green' }, harvest], 'ferrstad'), []);
  assert.deepEqual(pushesFrom([{ type: 'omen', omen: 'blood' }], 'city'), ['blood-moon'], 'the City still is');
  const state = { time: 3 * DAY, firstWeekday: 0, city: startCity(0), ferrstad: startCity(0, 0, 'ferrstad') };
  stepMoods(state, [{ type: 'omen', omen: 'blood' }, harvest], { city: fixed([]), ferrstad: fixed([]) });
  assert.deepEqual(state.ferrstad.pushes, []);
  assert.deepEqual(state.city.pushes, ['blood-moon', 'bad-harvest']);
});

test('shared reasons push both ways, a week later; reasons of their own stay at home (D263)', () => {
  // Which events push which place.
  assert.deepEqual(sharedPushes([{ type: 'city', mood: 'tense', reason: 'ferrstad-war' }], 'ferrstad'), ['ferrstad-war']);
  assert.deepEqual(sharedPushes([{ type: 'ferrstad', mood: 'tense', reason: 'ferrstad-tariffs' }], 'city'), ['ferrstad-tariffs']);
  assert.deepEqual(sharedPushes([{ type: 'city', mood: 'tense', reason: 'ferrstad-war' }], 'city'), [], 'not its own');
  for (const own of ['capital-plague', 'blood-moon', 'road-list-cut', 'royal-wedding']) assert.deepEqual(sharedPushes([{ type: 'city', mood: 'x', reason: own }], 'ferrstad'), [], own);
  for (const own of ['old-grudge', 'mine-collapse', 'lower-halls-sickness', 'deep-vein']) assert.deepEqual(sharedPushes([{ type: 'ferrstad', mood: 'x', reason: own }], 'city'), [], own);

  // The City turns Tense over war rumours on a Monday: Ferrstad's roll that Monday doesn't see it…
  const state = { time: WEEK, firstWeekday: 0, city: startCity(0), ferrstad: startCity(0, 0, 'ferrstad') };
  // City: 16 is Tense on its table, then a reason (the lowest, ferrstad-war); Ferrstad: 2 keeps Calm.
  const out = stepMoods(state, [], { city: fixed([16]), ferrstad: fixed([2]) });
  assert.deepEqual(out, [{ type: 'city', mood: 'tense', reason: 'ferrstad-war', was: 'calm' }]);
  assert.equal(ferrstadMood(state).mood, 'calm', 'not the same week');
  assert.deepEqual(state.ferrstad.pushes, ['ferrstad-war'], 'queued for the next');
  assert.deepEqual(state.city.pushes, []);
  // …but the next Monday it may win (a 1 on its chance), and the City's push back changes nothing new.
  state.time = 2 * WEEK;
  const next = stepMoods(state, [], { city: fixed([10]), ferrstad: fixed([1]) });
  assert.deepEqual(next, [{ type: 'ferrstad', mood: 'tense', reason: 'ferrstad-war', was: 'calm' }]);
  assert.deepEqual(state.city.pushes, ['ferrstad-war'], 'and Ferrstad pushes the City back');
  state.time = 3 * WEEK;
  assert.deepEqual(stepMoods(state, [], { city: fixed([1]), ferrstad: fixed([3]) }), [], 'already so: no change, no event');
  assert.deepEqual(state.city.pushes, []);

  // Ferrstad turning Tense over the tariffs pushes the City; a push that misses is spent.
  const other = { time: WEEK, firstWeekday: 0, city: startCity(0), ferrstad: startCity(0, 0, 'ferrstad') };
  // The tariffs waiting as a push (the table's reason would be the first, the war, with these dice).
  other.ferrstad = { ...other.ferrstad, pushes: ['ferrstad-tariffs'] };
  stepMoods(other, [], { city: fixed([2]), ferrstad: fixed([1]) });
  assert.equal(ferrstadMood(other).reason, 'ferrstad-tariffs');
  assert.deepEqual(other.city.pushes, ['ferrstad-tariffs']);
  other.time = 2 * WEEK;
  stepMoods(other, [], { city: fixed([20, 2]), ferrstad: fixed([5]) });
  assert.equal(cityMood(other).mood, 'calm', 'missed (20), the table kept Calm (2)');
  assert.deepEqual(other.city.pushes, []);

  // Its own reason pushes nothing: Ferrstad turning Grieving over a mine collapse.
  const own = { time: WEEK, firstWeekday: 0, city: startCity(0), ferrstad: startCity(0, 0, 'ferrstad') };
  stepMoods(own, [], { city: fixed([2]), ferrstad: fixed([20]) });
  assert.equal(ferrstadMood(own).reason, 'mine-collapse');
  assert.deepEqual(own.city.pushes, []);
});

test("only dwarves carry Ferrstad's news, as it was when they left home five days before (D263)", () => {
  const T = 30 * DAY;
  const f = changedAt('grieving', 'mine-collapse', T);
  assert.equal(newsFor(f, 'ferrstad', T + 4 * DAY, undefined, 'ferrstad')?.mood, 'calm', 'left before the news');
  assert.deepEqual(newsFor(f, 'ferrstad', T + 5 * DAY, undefined, 'ferrstad'), { mood: 'grieving', reason: 'mine-collapse', left: T, from: 'ferrstad' });
  for (const home of ['city', 'town', 'forts', 'breadbasket', 'farms']) assert.equal(newsFor(f, home, T + 10 * DAY, 1, 'ferrstad'), null, home);
  // The City's news still comes with anyone within reach, the dwarves included.
  assert.equal(newsFor(startCity(0), 'ferrstad', T)?.from, 'ferrstad');

  // On faces: a dwarf arriving gets `ferrstadNews`, anyone else none; a caravan hand on the way home carries none.
  const now = T + 6 * DAY;
  const folk = {
    faces: [
      { n: 900, group: /** @type {const} */ ('dwarves'), since: now, nights: 2 },
      { n: 901, group: /** @type {const} */ ('city'), since: now, nights: 2 },
      { n: 902, group: /** @type {const} */ ('dwarves'), since: now - DAY, nights: 2 },
    ],
    away: [],
    next: 903,
  };
  const carried = carryNews(folk, 1, f, now, 'ferrstad');
  assert.deepEqual(carried.faces[0].ferrstadNews, { mood: 'grieving', reason: 'mine-collapse', left: now - 5 * DAY, from: 'ferrstad' });
  assert.equal(carried.faces[1].ferrstadNews, undefined, 'a City trader knows nothing of it');
  assert.equal(carried.faces[2].ferrstadNews, undefined, 'one come before carries none');
  assert.equal(carried.faces[0].news, undefined, "the City's news is a field of its own");
  const homeward = { ...folk, faces: [{ ...folk.faces[0], caravan: true }], caravan: /** @type {any} */ ({ homeward: true }) };
  assert.equal(carryNews(homeward, 1, f, now, 'ferrstad').faces[0].ferrstadNews, undefined, 'a caravan hand on the way home');
  const outward = { ...homeward, caravan: /** @type {any} */ ({ lodged: ['out'] }) };
  assert.equal(carryNews(outward, 1, f, now, 'ferrstad').faces[0].ferrstadNews?.mood, 'grieving', 'a caravan hand on the way out');
  // The inn hears the newest, as of the City.
  assert.equal(hear(f, [carried.faces[0].ferrstadNews]).heard.mood, 'grieving');
});

test('the inn hears Ferrstad late, from dwarves: never before five days, and the true mood meanwhile (D263)', () => {
  const g = game(4);
  const T = dayParts(g.time)[0].from + DAY;
  /** @type {any} */
  const state = { ...structuredClone(g), ferrstad: changedAt('celebrating', 'deep-vein', T) };
  const d = dice(40);
  let heardOn = null;
  let dwarves = 0;
  for (let day = 1; day <= 200; day++) {
    const sunrise = dayParts(g.time + day * DAY)[0].from;
    state.time = sunrise + 60;
    stepInn(state, d);
    for (const f of state.inn.folk.faces.filter((/** @type {any} */ f) => f.since === sunrise)) {
      if (f.group === 'dwarves') dwarves++;
      if (f.group !== 'dwarves' || isLocal(f.group)) assert.equal(f.ferrstadNews, undefined, `${f.group} carries no news of Ferrstad`);
    }
    if (heardOn === null && heardFerrstad(state).mood === 'celebrating') heardOn = sunrise;
    if (sunrise < T + 5 * DAY) assert.equal(heardFerrstad(state).mood, 'calm', 'no dwarf could have brought it yet');
  }
  assert.ok(dwarves > 0, 'some dwarves came');
  assert.ok(heardOn !== null && heardOn >= T + 5 * DAY, `heard at last, five days at the soonest (${heardOn === null ? 'never' : (heardOn - T) / DAY} days)`);
  assert.equal(ferrstadMood(state).mood, 'celebrating');
  assert.equal(heardMood(state).mood, 'calm', "the City's heard mood is its own");
});

test("fewer dwarves travel when Ferrstad is Tense or Grieving, more when it celebrates; nobody else changes (D263)", () => {
  const summer = { season: 'summer', day: 40 };
  const w = (/** @type {Mood} */ f) => Object.fromEntries(arrivalWeights(summer, 'calm', f));
  assert.deepEqual(w('calm'), Object.fromEntries(arrivalWeights(summer)));
  assert.equal(w('tense').dwarves, Math.round(ARRIVAL_WEIGHTS.dwarves * 0.5));
  assert.equal(w('grieving').dwarves, Math.round(ARRIVAL_WEIGHTS.dwarves * 0.5));
  assert.equal(w('celebrating').dwarves, Math.round(ARRIVAL_WEIGHTS.dwarves * 1.5));
  for (const g of ['settlers', 'city', 'kingdom', 'wildlands']) assert.equal(w('tense')[g], w('calm')[g], g);
  // Both moods at once: the City's Tense halves its traders, Ferrstad's its dwarves.
  const both = Object.fromEntries(arrivalWeights(summer, 'tense', 'tense'));
  assert.equal(both.city, Math.round(ARRIVAL_WEIGHTS.city * 0.5));
  assert.equal(both.dwarves, Math.round(ARRIVAL_WEIGHTS.dwarves * 0.5));
  // Over many sunrises, the dwarves arriving alone (not the caravan).
  /** @param {Mood} f */
  const run = (f) => {
    let n = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      let folk = firstFolk(seed, 27 * DAY + 12 * 60);
      const d = dice(seed);
      for (let day = 28; day < 88; day++) {
        const now = dayParts(day * DAY + 12 * 60)[0].from;
        folk = tendPeople(folk, day * DAY + 12 * 60, d, 'calm', f);
        n += folk.faces.filter((x) => x.since === now && x.group === 'dwarves' && !x.caravan).length;
      }
    }
    return n;
  };
  const calm = run('calm');
  const tense = run('tense');
  const glad = run('celebrating');
  assert.ok(tense < calm && calm < glad, `dwarves alone: Tense ${tense}, Calm ${calm}, Celebrating ${glad}`);
  // Who sets out reads Ferrstad's mood as a dwarf would have left, five days before.
  const T = 30 * DAY;
  const state = { ferrstad: changedAt('tense', 'old-grudge', T) };
  assert.equal(travelMood(state, T + 4 * DAY, 'ferrstad'), 'calm');
  assert.equal(travelMood(state, T + 5 * DAY, 'ferrstad'), 'tense');
  assert.equal(travelMood({}, T, 'ferrstad'), 'calm');
});

test("the dwarves' chatter leans on the news they carry; the innkeeper repeats what the inn has heard (D263)", () => {
  const g = game(2);
  const key = (/** @type {string} */ file, /** @type {string} */ id) => `chatter.${file}.lines.${id}.text`;
  const news = { mood: /** @type {Mood} */ ('tense'), reason: 'ferrstad-war', left: 0, from: 'ferrstad' };
  const lines = choicesNow(g, 'guest-dwarves', 'content', undefined, undefined, undefined, news);
  assert.ok(lines.includes(key('guest-dwarves', 'home-tense')) && lines.includes(key('guest-dwarves', 'home-war')));
  assert.ok(!lines.includes(key('guest-dwarves', 'home-calm')) && !lines.includes(key('guest-dwarves', 'home-grudge')));
  assert.ok(!lines.includes(key('guest-dwarves', 'news-ferrstad-war')), "news of Ferrstad is not news of the City");
  assert.ok(!choicesNow(g, 'guest-dwarves', 'content').some((l) => l.includes('.home-')), 'no news, no line about home');
  // The innkeeper: what the inn has heard of Ferrstad, not the true mood, nor the City's.
  const keeper = (/** @type {any} */ s) => choicesNow(s, 'innkeeper');
  const truly = { ...g, ferrstad: { ...g.ferrstad, history: [...g.ferrstad.history, { mood: 'tense', reason: 'old-grudge', from: g.time }] } };
  assert.ok(!keeper(truly).includes(key('innkeeper', 'ferrstad-tense')), 'not heard yet');
  const heard = { ...truly, ferrstad: { ...truly.ferrstad, heard: { mood: 'tense', reason: 'old-grudge', left: g.time } } };
  assert.ok(keeper(heard).includes(key('innkeeper', 'ferrstad-tense')));
  assert.ok(keeper(heard).includes(key('innkeeper', 'news-calm')), "the City's news is still calm");
  // The need word, with the place.
  const need = /** @type {any} */ (parseNeed('news ferrstad old-grudge'));
  assert.deepEqual(need, { kind: 'news', word: 'old-grudge', place: 'ferrstad' });
  assert.ok(meets(/** @type {any} */ (heard), need) && meets(/** @type {any} */ (heard), parseNeed('news ferrstad tense')));
  assert.ok(!meets(/** @type {any} */ (truly), need));
  assert.ok(!meets(/** @type {any} */ (heard), parseNeed('news tense')), "the City's need reads the City");
  assert.deepEqual(parseNeed('news tense'), { kind: 'news', word: 'tense' });
});

test("Ferrstad turning Tense cools the dwarves and the Kingdom (D261's dials, D263)", () => {
  assert.deepEqual(movesFrom([{ type: 'ferrstad', mood: 'tense', reason: 'old-grudge' }]), [{ between: ['dwarves', 'kingdom'], by: -20 }]);
  assert.deepEqual(movesFrom([{ type: 'ferrstad', mood: 'grieving', reason: 'mine-collapse' }]), []);
  assert.ok(!movesFrom([{ type: 'ferrstad', mood: 'tense', reason: 'ferrstad-war' }]).some((m) => m.between.includes('wildlands')), "not the City's Tense move");
});

test("stepTime rolls Ferrstad on its own stream (D263)", async () => {
  const { stepTime } = await import('../src/engine/passage.js');
  const { diceFrom } = await import('../src/engine/state.js');
  const g = game(11);
  let state = g;
  const before = g.ferrstad.week;
  while (state.ferrstad.week === before) {
    const { dice: d, commit } = diceFrom(state);
    const next = structuredClone(state);
    stepTime(next, d);
    next.streams = commit();
    state = next;
  }
  assert.notEqual(state.streams.ferrstad, g.streams.ferrstad, 'drawn from the ferrstad stream');
});

test("an old save gets Ferrstad with its own stream, the start mood, and today's dwarves carrying it (save 49, D263)", () => {
  const g = game(5);
  const { ferrstad: _f, ...rest } = g;
  const streams = { ...rest.streams };
  delete streams.ferrstad;
  const faces = g.inn.folk.faces.map(({ ferrstadNews: _n, ...f }) => f);
  const v48 = { ...rest, version: 48, streams, inn: { ...g.inn, folk: { ...g.inn.folk, faces } } };
  const s = deserialize(serialize(/** @type {any} */ (v48)));
  assert.equal(s.version, SAVE_VERSION);
  assert.ok(SAVE_VERSION >= 49);
  assert.deepEqual(s.ferrstad, startCity(g.time, g.firstWeekday, 'ferrstad'));
  assert.equal(s.streams.ferrstad, deriveSeed(5, 'ferrstad'));
  assert.deepEqual(s.inn.folk, g.inn.folk, "today's dwarves carry the start's news, as a new game's do");
  assert.deepEqual(s.city, g.city, "the City's untouched");
});

test('over many weeks Ferrstad is Calm the most, and Tense lasts longer than the City does (D263; measured in history.md)', () => {
  /** @param {'city' | 'ferrstad'} place */
  const run = (place) => {
    const d = dice(12);
    /** @type {import('../src/engine/city.js').Spell} */
    let now = { mood: 'calm', reason: content.rules[place].start.reason, from: 0 };
    /** @type {Record<string, number>} */
    const weeks = { calm: 0, tense: 0, celebrating: 0, grieving: 0 };
    /** @type {Record<string, number[]>} */
    const spells = { calm: [], tense: [], celebrating: [], grieving: [] };
    let length = 1;
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const next = rollWeek(now, [], d, place);
      weeks[next.mood]++;
      if (next.mood === now.mood) length++;
      else {
        spells[now.mood].push(length);
        length = 1;
      }
      now = { ...next, from: i };
    }
    const mean = (/** @type {number[]} */ xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    return Object.fromEntries(MOODS.map((m) => [m, { share: +(weeks[m] / N).toFixed(3), lasts: +mean(spells[m]).toFixed(2) }]));
  };
  const f = run('ferrstad');
  const c = run('city');
  console.log('# Ferrstad over 20000 weeks:', JSON.stringify(f));
  assert.ok(f.calm.share > 0.4, `Calm ${f.calm.share}`);
  assert.ok(f.tense.lasts > c.tense.lasts + 1.5, `Tense lasts ${f.tense.lasts} against the City's ${c.tense.lasts}`);
  assert.ok(f.tense.share > c.tense.share, `Tense ${f.tense.share} of the weeks against the City's ${c.tense.share}`);
});
