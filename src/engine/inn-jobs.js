// @ts-check
// The inn jobs (8.37, D258; docs/ideas.md, "The inn jobs, settled"): "Help out" at the inn, each job half an hour of
// game time, one step as a cast is, and each touching one part of the shared pot (stew.js, D255).
//
// For everyone: filleting (`fillet`: the player's fish still in prep skip part of it and feed a bowl more) and washing
//   the dishes (`dishes`: the slop feeds the swineherd's pigs, and a few days later a little pork comes to the pot).
// One per people, for that people only, and not every day (`oneIn`, rolled at sunrise): the dwarf chops wood (`wood`:
//   the fire burns hotter for a while, so what goes in or is cooking reaches potency sooner); the orc forages at the
//   forest's edge (`forage`: a wild ingredient by season); the human tidies the larder (`larder`: forgotten leftovers,
//   vegetables and spices). Every number is in content/rules/stew.json (`jobs`), the finds in pantry.json.
// Each job but filleting is done once a day; filleting whenever a fish of the player's waits in prep, unfilleted.
//
// What a job does (`JOB_EFFECTS`) is kept apart from how it is played: today a plain choice in the inn's jobs window
// (`helpOut` in barter.js: the effect, then the half hour); a minigame later (the larder as inventory tetris) would
// call the same effect.
//
// Trap: Draw only from the `jobs` stream here (D4, D53): it came with save version 45, so an older save derives it in
//   its migration, and rolls the day's offer from it at once.

import { content } from '../generated/content.js';
import { clock, nextSunrise } from './time.js';
import { brought, emptyStew, lastSunrise, lifeOf, quicken, stageOf, weightOf } from './stew.js';

/** @typedef {import('./stew.js').Stew} Stew */
/** @typedef {import('./stew.js').PotItem} PotItem */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {'fillet' | 'dishes' | 'wood' | 'forage' | 'larder'} Job */
/**
 * @typedef {Object} JobsDay  Today's inn jobs (D258), rolled at sunrise.
 * @property {number} day  The sunrise the day began at.
 * @property {Job | null} offered  The player's people's job, if offered today.
 * @property {Job[]} done  The jobs done today (filleting never counts: it is limited by the fish).
 */

/** The jobs for everyone, in the order the window lists them. */
export const EVERYONE = /** @type {Job[]} */ (['fillet', 'dishes']);

/** The jobs of a people (rules/stew.json's `people`), in the order the window lists them. */
export const PEOPLES_JOBS = /** @type {Job[]} */ (['wood', 'forage', 'larder']);

/** The player's people, as the creator picked it. @param {{ character: { look?: { people?: string } } }} state */
const peopleOf = (state) => state.character.look?.people ?? 'human';

/** The job of a people, if they have one. @param {string} people @returns {Job | null} */
export const peopleJob = (people) => PEOPLES_JOBS.find((id) => content.rules.stew.jobs[id].people === people) ?? null;

/**
 * Today's jobs (D258), rolled at the sunrise the moment falls after: the player's people's job offered one day in
 * its `oneIn`, on one roll of the `jobs` stream; a people with none draws nothing.
 * @param {{ time: number, character: { look?: { people?: string } } }} state
 * @param {Dice} dice  The `jobs` stream.
 * @returns {JobsDay}
 */
export function rollJobsDay(state, dice) {
  const job = peopleJob(peopleOf(state));
  const offered = job && dice.getRandomNumber(1, content.rules.stew.jobs[job].oneIn) === 1 ? job : null;
  return { day: lastSunrise(state.time), offered, done: [] };
}

/**
 * A half-hour step's part (passage.js): past a sunrise, today's jobs are rolled. Changes `state` in place.
 * @param {{ time: number, character: { look?: { people?: string } }, stew?: Stew }} state
 * @param {Dice} dice  The `jobs` stream.
 */
export function stepJobs(state, dice) {
  if (state.stew?.jobs?.day === lastSunrise(state.time)) return;
  state.stew = { ...(state.stew ?? emptyStew()), jobs: rollJobsDay(state, dice) };
}

/** The player's fish still in prep and not yet filleted: what filleting works on. @param {PotItem[]} pot @param {number} now */
export const toFillet = (pot, now) => pot.filter((i) => i.fish && i.by === 'player' && i.skip === undefined && stageOf(i, now) === 'prep');

/**
 * The jobs the inn offers the player now (D258), in the window's order, each open or not: filleting while a fish of
 * theirs waits in prep, unfilleted (`why: 'nothing'` else); the dishes once a day; their people's job only on a day it
 * is offered, once (`why: 'done'` once done today).
 * @param {{ time: number, character: { look?: { people?: string } }, stew?: Stew }} state
 * @returns {{ id: Job, open: boolean, why?: 'nothing' | 'done' }[]}
 */
export function jobsHere(state) {
  const stew = state.stew ?? emptyStew();
  const today = stew.jobs?.day === lastSunrise(state.time) ? stew.jobs : null;
  const done = (/** @type {Job} */ id) => Boolean(today?.done.includes(id));
  /** @type {{ id: Job, open: boolean, why?: 'nothing' | 'done' }[]} */
  const out = [];
  const fish = toFillet(stew.pot, state.time).length > 0;
  out.push(fish ? { id: 'fillet', open: true } : { id: 'fillet', open: false, why: 'nothing' });
  out.push(done('dishes') ? { id: 'dishes', open: false, why: 'done' } : { id: 'dishes', open: true });
  const own = peopleJob(peopleOf(state));
  if (own && today?.offered === own) out.push(done(own) ? { id: own, open: false, why: 'done' } : { id: own, open: true });
  return out;
}

/** One of a list by weight (stew.js's `weightOf`), from the `jobs` stream. @param {string[]} list @param {Dice} dice */
function pick(list, dice) {
  let n = dice.getRandomNumber(1, list.reduce((sum, id) => sum + weightOf(id), 0));
  for (const id of list) if ((n -= weightOf(id)) <= 0) return id;
  return list[list.length - 1];
}

/** So many finds from a list, by weight. @param {string[]} list @param {number[]} range @param {Dice} dice */
const finds = (list, range, dice) => Array.from({ length: dice.getRandomNumber(range[0], range[1]) }, () => pick(list, dice));

/**
 * What each job does to the pot (D258), apart from how it is played: each takes the stew and the moment and returns
 * the new stew and what to tell (the job's event, with what it found). Draw from `dice` (the `jobs` stream) only.
 * @type {Record<Job, (stew: Stew, now: number, dice: Dice) => { stew: Stew, told: GameEvent }>}
 */
export const JOB_EFFECTS = {
  // The player's fish in prep skip `prep` in a hundred of their prep, never past now, and feed `portions` more bowls.
  fillet: (stew, now) => {
    const { prep, portions } = content.rules.stew.jobs.fillet;
    const which = new Set(toFillet(stew.pot, now));
    const pot = stew.pot.map((i) => {
      if (!which.has(i)) return i;
      const life = lifeOf(i);
      const whole = life.into - i.added;
      return { ...i, skip: Math.min(Math.round((whole * prep) / 100), life.into - now), portions: i.portions + portions };
    });
    return { stew: { ...stew, pot }, told: { type: 'helped', job: 'fillet', fish: [...which].map((i) => i.fish) } };
  },
  // The slop to the swineherd's pigs: the pork comes `days` later, at that day's sunrise, as he drops it off on his
  // way out with the pigs, so it is potent by supper (pork in the evening would be ready only after midnight). The
  // pigs take time to grow (the owner, 2026-12-16: "this isn't a factory"): a wash brings pork only while none is on
  // its way and the last came `every` days or more before; otherwise the slop just feeds them.
  dishes: (stew, now, dice) => {
    const { days: [fewest, most], every } = content.rules.stew.jobs.dishes;
    // Counted in sunrises from today's, so washing before dawn or as the sunrise drifts later neither brings it early
    // nor sets it at a sunrise already past (which would lose it). Rolled even when no pork comes, so a wash always
    // draws the same.
    let due = lastSunrise(now);
    for (let d = dice.getRandomNumber(fewest, most); d > 0; d--) due = nextSunrise(due);
    const grown = !stew.pork?.length && (stew.lastPork === undefined || due - stew.lastPork >= every * 24 * 60);
    if (!grown) return { stew, told: { type: 'helped', job: 'dishes' } };
    return { stew: { ...stew, pork: [...(stew.pork ?? []), due], lastPork: due }, told: { type: 'helped', job: 'dishes' } };
  },
  // The fire hot for `hours`: what is cooking now, and whatever goes in meanwhile, reaches potency sooner.
  wood: (stew, now) => {
    const hot = now + Math.round(content.rules.stew.jobs.wood.hours * 60);
    return { stew: { ...stew, hot: Math.max(hot, stew.hot ?? 0), pot: stew.pot.map((i) => quicken(i, now)) }, told: { type: 'helped', job: 'wood' } };
  },
  // Something wild by season, into the pot.
  forage: (stew, now, dice) => {
    const found = finds(content.rules.pantry.forage[clock(now).season], content.rules.stew.jobs.forage.items, dice);
    return { stew: { ...stew, pot: [...stew.pot, ...found.map((id) => brought(id, 'player', now, stew))] }, told: { type: 'helped', job: 'forage', found } };
  },
  // Forgotten leftovers, into the pot.
  larder: (stew, now, dice) => {
    const found = finds(content.rules.pantry.leftovers, content.rules.stew.jobs.larder.items, dice);
    return { stew: { ...stew, pot: [...stew.pot, ...found.map((id) => brought(id, 'player', now, stew))] }, told: { type: 'helped', job: 'larder', found } };
  },
};

/**
 * A job done (D258): its effect on the pot, and counted as done today (filleting aside). Changes `state` in place.
 * @param {{ time: number, stew?: Stew }} state
 * @param {Job} id
 * @param {Dice} dice  The `jobs` stream.
 * @returns {GameEvent}
 */
export function doJob(state, id, dice) {
  const stew = state.stew ?? emptyStew();
  const { stew: next, told } = JOB_EFFECTS[id](stew, state.time, dice);
  const jobs = next.jobs ?? { day: lastSunrise(state.time), offered: null, done: [] };
  state.stew = id === 'fillet' ? next : { ...next, jobs: { ...jobs, done: [...jobs.done, id] } };
  return told;
}
