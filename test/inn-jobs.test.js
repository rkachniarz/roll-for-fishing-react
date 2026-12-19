// The stew's second part (8.37, D258): a good pot puts the guests in a good mood and warms them to the player; the
// inn jobs, each half an hour, each touching one part of the pot; the pot's picture, worked out from the list.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { atJobs, helpOut } from '../src/engine/barter.js';
import { passTime } from '../src/engine/passage.js';
import { remember, standingWithPlayer, stepInn } from '../src/engine/inn.js';
import { clock } from '../src/engine/time.js';
import { bowlOf, eatenBy, emptyStew, ingredient, isHearty, lastSunrise, lifeOf, potPicture, putFish, quicken, stageOf, stepStew } from '../src/engine/stew.js';
import { stepCaravan } from '../src/engine/caravan.js';
import { JOB_EFFECTS, doJob, jobsHere, peopleJob, rollJobsDay, stepJobs, toFillet } from '../src/engine/inn-jobs.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/stew.js').PotItem} PotItem */

const DAY = 24 * 60;
const rules = content.rules.stew;
const jobs = rules.jobs;

/** A new game at the inn, at an hour of its first day, of a people. */
function game({ seed = 1, hour = 10, people = 'human' } = {}) {
  const s = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0, look: /** @type {any} */ ({ people }) } });
  const time = Math.floor(s.time / DAY) * DAY + hour * 60;
  return /** @type {GameState} */ ({ ...s, time, location: 'town', spot: 'inn', eventsSeen: { welcome: 1 } });
}

/** @param {string} species @param {number} size */
const fish = (species, size) => ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity: 'common' });

/** An item just potent at `now`. @param {{ id?: string, fish?: any, by?: string, portions?: number }} what @param {number} now */
function potent(what, now) {
  /** @type {PotItem} */
  const i = { id: what.fish ? 'fish' : /** @type {string} */ (what.id), by: what.by ?? (what.fish ? 'player' : 'guest/1'), added: 0, portions: what.portions ?? 10, ...(what.fish ? { fish: what.fish } : {}) };
  return { ...i, added: now - lifeOf(i).full };
}

/** Dice on a stream of their own. @param {number} seed */
const diceOf = (seed) => diceFor(createRng(seed));

/** A bowl's length now. @param {PotItem[]} pot @param {number} now */
const bowlMinutes = (pot, now) => bowlOf(pot, now).minutes;

/** Today's jobs with the people's job offered or not. @param {GameState} s @param {boolean} offered */
const offer = (s, offered) => ({ ...s, stew: { ...s.stew, jobs: { day: lastSunrise(s.time), offered: offered ? peopleJob(s.character.look?.people ?? 'human') : null, done: [] } } });

// ---------- A good pot, a good mood ----------

test('a guest who eats a Hearty bowl turns content, glad if the player\'s fish was in it; a thin bowl changes nothing (8.37, D258)', () => {
  const now = game().time;
  const veg = ['white-cabbage', 'carrots', 'pearl-barley'].map((id) => potent({ id }, now));
  const withFish = [...veg, potent({ fish: fish('perch', 30) }, now)];
  const withHerring = [...veg, potent({ id: 'salted-herring' }, now)];
  assert.ok(isHearty(withFish, now) && isHearty(withHerring, now) && !isHearty(veg, now));
  const visit = { guest: 70, arrive: now - 60, leave: now + 60 };
  const memories = { 'guest/70': { visits: 1, first: now - 60, last: now + 60, mood: 'sad' } };
  assert.equal(eatenBy(memories, visit, veg, now), memories, 'not Hearty: nothing changes');
  assert.equal(eatenBy(memories, visit, withHerring, now)['guest/70'].mood, rules.goodPot.without);
  assert.equal(eatenBy(memories, visit, withHerring, now)['guest/70'].fed, undefined, "a guest's protein doesn't warm them to the player");
  const glad = eatenBy(memories, visit, withFish, now)['guest/70'];
  assert.equal(glad.mood, rules.goodPot.withFish);
  assert.equal(glad.fed, 1);
  assert.equal(eatenBy({}, visit, withFish, now)['guest/70'], undefined, 'someone never remembered is left alone');
  // A named person keeps their file's mood (never rolled again), but warms to the player all the same.
  const drunk = eatenBy({ drunk: { visits: 3, first: 0, last: now + 60 } }, { id: 'drunk', arrive: now - 60, leave: now + 60 }, withFish, now).drunk;
  assert.equal(drunk.mood, undefined);
  assert.equal(drunk.fed, 1);
});

test("Hearty bowls with the player's fish warm a guest to them: one step every few, as far as Liked (8.37, D258)", () => {
  const now = game().time;
  const pot = [...['white-cabbage', 'carrots', 'pearl-barley'].map((id) => potent({ id }, now)), potent({ fish: fish('perch', 30) }, now)];
  const visit = { guest: 70, arrive: now - 60, leave: now + 60 };
  let memories = { 'guest/70': { visits: 1, first: now - 60, last: now + 60 } };
  const standings = [];
  for (let bowl = 1; bowl <= rules.goodPot.bowls * 4; bowl++) {
    memories = eatenBy(memories, visit, pot, now);
    standings.push(standingWithPlayer(memories['guest/70']));
  }
  assert.equal(rules.goodPot.most, 'liked');
  assert.equal(standings.indexOf('liked'), rules.goodPot.bowls - 1, 'Liked after so many bowls, from Neutral');
  assert.ok(standings.every((s, i) => (i < rules.goodPot.bowls - 1 ? s === 'neutral' : s === 'liked')), 'and no further by the stew alone');
  // What is counted survives the next day's roll (D243).
  const day = { from: now, to: now + DAY, visits: [{ ...visit, mood: 'tired' }] };
  const fed = { 'guest/70': { visits: 1, first: now - 60, last: now + 60, fed: 2 } };
  assert.equal(remember(fed, day)['guest/70'].fed, 2);
});

test('guests eating at the stew turn glad in the pot step, and their remembered mood is what they chatter by (8.37, D258)', () => {
  const s = game({ hour: 18 });
  const before = s.time;
  const pot = [...['white-cabbage', 'carrots', 'pearl-barley'].map((id) => potent({ id, portions: 30 }, before)), potent({ fish: fish('common-bream', 45), portions: 5 }, before)];
  const visits = [{ guest: 70, group: /** @type {const} */ ('villagers'), arrive: before + 10, leave: before + 25, mood: 'sad' }];
  const day = { from: before - 600, to: before + 900, visits };
  const state = { seed: s.seed, time: before + 30, stew: { pot, gave: null }, inn: { ...s.inn, day, memories: remember({}, day) } };
  stepStew(state, before, [day], diceOf(5));
  assert.equal(state.inn.memories['guest/70'].mood, 'glad');
  assert.equal(state.inn.memories['guest/70'].fed, 1);
});

// ---------- The inn jobs ----------

test("each people has its job, offered one day in a few, rolled at sunrise from the jobs stream (8.37, D258)", () => {
  assert.equal(peopleJob('dwarf'), 'wood');
  assert.equal(peopleJob('orc'), 'forage');
  assert.equal(peopleJob('human'), 'larder');
  for (const people of ['human', 'dwarf', 'orc']) {
    let offered = 0;
    const dice = diceOf(deriveSeed(7, people));
    for (let d = 0; d < 400; d++) if (rollJobsDay({ time: d * DAY + 600, character: { look: { people } } }, dice).offered) offered++;
    const share = offered / 400;
    const want = 1 / jobs[/** @type {'wood'} */ (peopleJob(people))].oneIn;
    assert.ok(Math.abs(share - want) < 0.08, `${people}: offered on ${share} of days`);
  }
  const s = game();
  assert.equal(s.stew.jobs?.day, lastSunrise(s.time), "a new game rolls today's at once");
  // A step past sunrise rolls the next day's; a step within the day doesn't.
  const g = structuredClone(s);
  const { dice } = diceFrom(g);
  const day = g.stew.jobs;
  stepJobs(g, dice.jobs);
  assert.equal(g.stew.jobs, day, 'the same day: left alone');
  g.time += DAY;
  stepJobs(g, dice.jobs);
  assert.equal(g.stew.jobs?.day, lastSunrise(g.time));
});

test('the jobs the inn offers: filleting with a fish in prep, the dishes once a day, the people\'s job only on its days (8.37, D258)', () => {
  const s = offer(game({ people: 'dwarf' }), false);
  assert.deepEqual(jobsHere(s), [{ id: 'fillet', open: false, why: 'nothing' }, { id: 'dishes', open: true }], 'no fish in prep; no wood today');
  const fed = offer({ ...s, stew: putFish(s.stew, fish('common-bream', 45), s.time) }, true);
  assert.deepEqual(jobsHere(fed).map((j) => [j.id, j.open]), [['fillet', true], ['dishes', true], ['wood', true]]);
  const { dice } = diceFrom(fed);
  const after = structuredClone(fed);
  for (const id of /** @type {const} */ (['fillet', 'dishes', 'wood'])) doJob(after, id, dice.jobs);
  assert.deepEqual(jobsHere(after), [{ id: 'fillet', open: false, why: 'nothing' }, { id: 'dishes', open: false, why: 'done' }, { id: 'wood', open: false, why: 'done' }]);
  assert.deepEqual(after.stew.jobs?.done, ['dishes', 'wood'], 'filleting is limited by the fish, not the day');
  // A new day, the dishes again.
  const tomorrow = { ...after, time: after.time + DAY };
  assert.equal(jobsHere(tomorrow).find((j) => j.id === 'dishes')?.open, true);
  assert.equal(jobsHere(tomorrow).some((j) => j.id === 'wood'), false, "yesterday's offer is no offer");
  // Another people never sees the dwarf's job.
  const human = offer(game({ people: 'human' }), true);
  assert.deepEqual(jobsHere(human).map((j) => j.id), ['fillet', 'dishes', 'larder']);
});

test("filleting: the player's fish in prep skip part of it and feed a bowl more; still told when they reach the pot (8.37, D258)", () => {
  const s = game({ hour: 15 });
  const bream = fish('common-bream', 45);
  const stew = putFish(emptyStew(), bream, s.time - 30);
  const before = stew.pot[0];
  const { stew: after, told } = JOB_EFFECTS.fillet(stew, s.time, diceOf(1));
  const f = after.pot[0];
  const prep = lifeOf(before).into - before.added;
  assert.equal(f.skip, Math.round((prep * jobs.fillet.prep) / 100));
  assert.equal(lifeOf(f).into, lifeOf(before).into - /** @type {number} */ (f.skip), 'into the pot so much sooner');
  assert.equal(f.portions, before.portions + jobs.fillet.portions);
  assert.equal(told.job, 'fillet');
  assert.deepEqual(toFillet(after.pot, s.time), [], 'filleted once');
  // Never past now: a fish all but out of prep goes in at once, not before.
  const late = putFish(emptyStew(), bream, s.time - prep + 10);
  const lateFish = JOB_EFFECTS.fillet(late, s.time, diceOf(1)).stew.pot[0];
  assert.equal(lifeOf(lateFish).into, s.time);
  // A guest's and a fish already in the pot are left alone.
  const cabbage = { id: 'white-cabbage', by: 'guest/1', added: s.time, portions: 25 };
  const inPot = potent({ fish: bream }, s.time);
  const mixed = JOB_EFFECTS.fillet({ ...emptyStew(), pot: [cabbage, inPot] }, s.time, diceOf(1)).stew.pot;
  assert.deepEqual(mixed, [cabbage, inPot]);
  // The fish's moment of reaching the pot is still told, after the step.
  const g = /** @type {GameState} */ ({ ...s, stew: after });
  const { dice, commit } = diceFrom(g);
  const events = passTime(g, 6 * 60, dice);
  g.streams = commit();
  assert.equal(events.filter((e) => e.type === 'stew-ready').length, 1);
});

test("the dishes: the slop feeds the swineherd's pigs, and a few days later, at sunrise, a little pork comes to the pot (8.37, D258)", () => {
  const s = game({ hour: 15 });
  const dues = new Set();
  for (let seed = 1; seed < 40; seed++) {
    const { stew } = JOB_EFFECTS.dishes(emptyStew(), s.time, diceOf(seed));
    const [due] = /** @type {number[]} */ (stew.pork);
    assert.equal(due, lastSunrise(due), 'at a sunrise');
    dues.add(Math.round((due - lastSunrise(s.time)) / DAY));
  }
  assert.deepEqual([...dues].sort(), [jobs.dishes.days[0], (jobs.dishes.days[0] + jobs.dishes.days[1]) / 2, jobs.dishes.days[1]].map(Math.round).filter((d, i, a) => a.indexOf(d) === i).sort());
  // The pork arrives when due, by the swineherd, and is told; the due goes.
  const due = s.time + 2 * DAY;
  const state = { seed: s.seed, time: due, stew: { ...emptyStew(), pork: [due, due + DAY] }, inn: s.inn };
  const events = stepStew(state, due - 30, [state.inn.day], diceOf(3));
  const pork = state.stew.pot.find((i) => i.id === jobs.dishes.brings);
  assert.equal(pork?.by, 'swineherd');
  assert.equal(pork?.added, due);
  assert.equal(pork?.portions, ingredient('pork').portions);
  assert.ok(events.some((e) => e.type === 'stew-pork'));
  assert.deepEqual(state.stew.pork, [due + DAY], 'the next still to come');

  // Counted in sunrises from today's: washing before dawn doesn't bring it a day early, and the soonest is always a
  // sunrise still to come (never one already past, which the pot would skip).
  const dawn = game({ hour: 3 });
  for (let seed = 1; seed < 40; seed++) {
    const [early] = /** @type {number[]} */ (JOB_EFFECTS.dishes(emptyStew(), dawn.time, diceOf(seed)).stew.pork);
    assert.ok(early > dawn.time, 'still to come');
    const days = Math.round((early - lastSunrise(dawn.time)) / DAY);
    assert.ok(days >= jobs.dishes.days[0] && days <= jobs.dishes.days[1], `${days} sunrises on`);
  }

  // The pigs take time to grow: no more pork while one is on its way, nor within `every` days of the last.
  const first = JOB_EFFECTS.dishes(emptyStew(), s.time, diceOf(1)).stew;
  const [coming] = /** @type {number[]} */ (first.pork);
  assert.equal(first.lastPork, coming);
  assert.deepEqual(JOB_EFFECTS.dishes(first, s.time + DAY, diceOf(2)).stew.pork, [coming], 'one on its way: just slop');
  const after = { ...first, pork: [] };
  assert.deepEqual(JOB_EFFECTS.dishes(after, coming + DAY, diceOf(2)).stew.pork, [], 'too soon after the last');
  const grown = JOB_EFFECTS.dishes(after, coming + jobs.dishes.every * DAY, diceOf(2)).stew;
  assert.equal(grown.pork?.length, 1, 'grown again');
});

test('chopping wood: the fire hot for a while, so what is cooking and what goes in meanwhile reaches potency sooner (8.37, D258)', () => {
  const s = game({ hour: 12, people: 'dwarf' });
  const now = s.time;
  const lamb = { id: 'lamb', by: 'guest/1', added: now - 120, portions: 12 };
  assert.equal(stageOf(lamb, now), 'building');
  const ready = potent({ id: 'white-cabbage' }, now);
  const { stew } = JOB_EFFECTS.wood({ ...emptyStew(), pot: [lamb, ready] }, now, diceOf(1));
  assert.equal(stew.hot, now + jobs.wood.hours * 60);
  const cut = Math.round((120 * rules.timeScale * jobs.wood.faster) / 100);
  assert.equal(lifeOf(stew.pot[0]).full, lifeOf(lamb).full - cut, 'the lamb sooner');
  assert.deepEqual(stew.pot[1], ready, 'what is already potent is left alone');
  // Not before the next step: something nearly done is never made potent in the past.
  const nearly = { ...lamb, added: lamb.added - (lifeOf(lamb).full - now) + 10 };
  assert.equal(stageOf(nearly, now), 'building');
  assert.equal(lifeOf(quicken(nearly, now)).full, now + 1);
  // Brought while hot: sooner too; after the fire dies down, as ever.
  const bream = fish('common-bream', 45);
  const hotFish = putFish(stew, bream, now + 60).pot.at(-1);
  const coldFish = putFish(stew, bream, now + jobs.wood.hours * 60 + 30).pot.at(-1);
  assert.ok(hotFish?.quick && hotFish.quick > 0);
  assert.equal(coldFish?.quick, undefined);
});

test("foraging brings something wild by season, tidying the larder forgotten vegetables and spices (8.37, D258)", () => {
  const seasons = new Map();
  const base = game().time;
  for (let d = 0; d < 112; d += 7) {
    const now = base + d * DAY;
    const season = clock(now).season;
    for (let seed = 1; seed < 6; seed++) {
      const { stew, told } = JOB_EFFECTS.forage(emptyStew(), now, diceOf(seed + d));
      const list = content.rules.pantry.forage[season];
      assert.ok(told.found.length >= jobs.forage.items[0] && told.found.length <= jobs.forage.items[1]);
      for (const i of stew.pot) {
        assert.ok(list.includes(i.id), `${i.id} in ${season}`);
        assert.equal(i.by, 'player');
      }
      seasons.set(season, (seasons.get(season) ?? 0) + 1);
      const larder = JOB_EFFECTS.larder(emptyStew(), now, diceOf(seed + d));
      assert.ok(larder.stew.pot.length >= jobs.larder.items[0] && larder.stew.pot.length <= jobs.larder.items[1]);
      for (const i of larder.stew.pot) assert.ok(content.rules.pantry.leftovers.includes(i.id));
      for (const i of larder.stew.pot) assert.ok(['root', 'green', 'grain', 'mushroom', 'spice'].includes(ingredient(i.id).kind), 'vegetables and spices');
    }
  }
  assert.equal(seasons.size, 4);
});

test('helping out: only at the inn, a job open now, half an hour passing as a step does; only the jobs stream and the step\'s move (8.37, D258)', () => {
  const s = offer(game({ hour: 14, people: 'human' }), true);
  assert.ok(atJobs(s));
  const { state, events } = helpOut(s, 'larder');
  assert.equal(state.time, s.time + 30, 'half an hour');
  assert.equal(events[0].type, 'helped');
  assert.equal(events[0].job, 'larder');
  assert.ok(state.stew.pot.filter((i) => i.by === 'player').length >= jobs.larder.items[0]);
  assert.notEqual(state.streams.jobs, s.streams.jobs, 'drawn from the jobs stream');
  assert.deepEqual(helpOut(state, 'larder'), { state, events: [] }, 'once a day');
  assert.deepEqual(helpOut(s, 'wood').events, [], 'not their people\'s job');
  assert.deepEqual(helpOut(s, 'fillet').events, [], 'no fish to fillet');
  assert.deepEqual(helpOut({ ...s, spot: 'room' }, 'dishes').events, [], 'only at the inn');
  assert.deepEqual(helpOut({ ...s, event: { id: 'the-inn', slide: 'start' } }, 'dishes').events, [], 'not while an event is open');
  // The same as half an hour waited, but for the jobs stream and the pot.
  const waited = structuredClone(s);
  const { dice, commit } = diceFrom(waited);
  passTime(waited, 30, dice);
  waited.streams = commit();
  const dishes = helpOut(s, 'dishes').state;
  assert.deepEqual({ ...dishes.streams, jobs: 0 }, { ...waited.streams, jobs: 0 }, 'no other stream shifts');
  assert.deepEqual(dishes.inn, waited.inn, 'the inn the same');
});

test("an old save gets the jobs stream, derived, and today's offer rolled from it (save 45, D258)", () => {
  const { stew, ...rest } = game({ people: 'dwarf' });
  const streams = { ...rest.streams };
  delete streams.jobs;
  const { jobs: _, ...oldStew } = stew;
  const v44 = { ...rest, version: 44, streams, stew: { ...oldStew, pot: [{ id: 'onion', by: 'guest/3', added: rest.time, portions: 5 }] } };
  const s = deserialize(serialize(/** @type {any} */ (v44)));
  assert.equal(s.version, SAVE_VERSION);
  const rng = createRng(deriveSeed(s.seed, 'jobs'));
  const day = rollJobsDay(s, diceFor(rng));
  assert.deepEqual(s.stew.jobs, day);
  assert.equal(s.streams.jobs, rng.state);
  assert.equal(s.stew.pot.length, 1, 'the pot as it was');
});

// ---------- The pot's picture ----------

test("the pot's picture: the broth's level from thickness, a fleck colour for each potent ingredient, balls for the player's fish (8.37, D258)", () => {
  const now = game().time;
  assert.deepEqual(potPicture([], now), { broth: 1, flecks: [], balls: 0 }, 'only the broth');
  const carrots = potent({ id: 'carrots' }, now);
  const beet = potent({ id: 'beetroot' }, now);
  const bay = potent({ id: 'bay-leaf' }, now);
  const pic = potPicture([carrots, beet, bay], now);
  assert.equal(pic.broth, 1 - 90 / rules.picture.covers);
  assert.deepEqual(pic.flecks.map((f) => f.colour), [ingredient('carrots').colour, ingredient('beetroot').colour, rules.kinds.spice.colour], "an ingredient's own colour, else its kind's");
  assert.deepEqual(pic.flecks.map((f) => f.share), [40 / 90, 50 / 90, 0], 'by grams; what dissolves is specks');
  const bream = potent({ fish: fish('common-bream', 45), portions: 3 }, now);
  const pike = potent({ fish: fish('northern-pike', 90), portions: 9 }, now);
  assert.equal(potPicture([bream, pike], now).balls, 3 + 4, 'a ball a bowl left, four a fish at most');
  const thick = ['white-cabbage', 'carrots', 'potatoes', 'pearl-barley'].map((id) => potent({ id }, now));
  assert.equal(potPicture(thick, now).broth, 0, 'so thick no broth shows');
  const building = { id: 'carrots', by: 'guest/1', added: now, portions: 20 };
  assert.deepEqual(potPicture([building], now).flecks, [], 'what is not potent is not seen');
});

// ---------- Measured (docs/history.md, 8.37) ----------

test("over a season the jobs feed the pot and a good pot warms the guests: more kinds, longer bowls, the pork at supper, someone Liked (8.37, D258; measured in history.md)", () => {
  const s = game({ seed: 4, hour: 6 });
  const bream = fish('common-bream', 45);
  /** @param {('fillet' | 'dishes' | 'larder')[]} doing */
  const season = (doing) => {
    // The caravan's sim as the game steps it (D272), on the start's weather.
    const state = { seed: s.seed, time: s.time, inn: structuredClone(s.inn), stew: structuredClone(s.stew), character: s.character, flags: {}, timers: {}, weather: s.weather, harvest: s.harvest, ferrstad: s.ferrstad, caravan: structuredClone(s.caravan) };
    const cd = diceFor(createRng(s.streams.caravan));
    const dice = diceFor(createRng(deriveSeed(s.seed, 'stew')));
    const inn = diceFor(createRng(s.streams.inn));
    const jd = diceFor(createRng(deriveSeed(s.seed, 'jobs')));
    let kinds = 0;
    let minutes = 0;
    let pork = 0;
    let glad = 0;
    let soonest = Infinity;
    for (let step = 0; step < 90 * 48; step++) {
      const before = state.time;
      const day = state.inn.day;
      state.time += 30;
      stepCaravan(state, cd);
      stepInn(state, inn);
      stepStew(state, before, [day, state.inn.day], dice);
      stepJobs(state, jd);
      const c = clock(state.time);
      if (c.hour === 15 && c.minute === 0) {
        state.stew = putFish(state.stew, bream, state.time);
        for (const job of doing) if (jobsHere(state).find((j) => j.id === job)?.open) doJob(state, job, jd);
        soonest = Math.min(soonest, lifeOf(/** @type {PotItem} */ (state.stew.pot.find((i) => i.fish && i.added === state.time))).full - state.time);
      }
      if (c.hour === 20 && c.minute === 0) {
        const bowl = potPicture(state.stew.pot, state.time);
        kinds += bowl.flecks.length;
        minutes += bowlMinutes(state.stew.pot, state.time);
        if (state.stew.pot.some((i) => i.id === 'pork' && stageOf(i, state.time) === 'potent')) pork++;
        glad += Object.values(state.inn.memories).filter((m) => m.mood === 'glad' && m.last > state.time).length;
      }
    }
    const liked = Object.values(state.inn.memories).filter((m) => m.standing === 'liked').length;
    return { kinds: kinds / 90, minutes: minutes / 90, pork: pork / 90, glad: glad / 90, soonest, liked };
  };
  const plain = season([]);
  const helped = season(['fillet', 'dishes', 'larder']);
  const prep = content.rules.pantry.fish.balls.prep * rules.timeScale;
  assert.equal(plain.soonest - helped.soonest, Math.round((prep * jobs.fillet.prep) / 100), 'filleted, the fish reaches the pot sooner');
  assert.ok(helped.kinds > plain.kinds, `more kinds potent of an evening: ${plain.kinds.toFixed(1)} to ${helped.kinds.toFixed(1)}`);
  // ×1.1: since the caravan's sim (D272) brings its own protein, the plain pot's bowls are longer too (history.md, 8.44).
  assert.ok(helped.minutes > plain.minutes * 1.1, `longer bowls with the pork: ${plain.minutes.toFixed(0)} to ${helped.minutes.toFixed(0)} minutes`);
  assert.ok(helped.pork > 0.05 && helped.pork < 0.2 && plain.pork === 0, `the pork potent at supper on ${(100 * helped.pork).toFixed(0)}% of evenings`);
  assert.ok(plain.glad > 0, 'guests turn glad at a good pot with the player\'s fish');
  assert.ok(plain.liked > 0, `a season of the player's fish: ${plain.liked} guests Liked`);
});
