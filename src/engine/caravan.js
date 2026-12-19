// @ts-check
// The dwarves' caravan, a sim of its own (8.44, D272; docs/ideas.md, "The dwarven caravan"). Twice a year it sets out
// from Ferrstad (spring on day d4; autumn after Ferrstad's harvest, later after a wet summer), and its arrival falls
// out of the road: four legs (`legs` in content/rules/caravan.json: Ferrstad to the town, on to the City, back to the
// town, home), two nights at the inn on the way out, two days in the City, one night at the inn on the way back. The
// town's weather stands in for the road's, day by day (`dayClass`): each heavy day on a leg costs half a day, rounded
// up at its end. Running late, the City stay shrinks first, then the town's first stay loses a night; the return
// night is always kept. Everything rolled for a journey is rolled as it is planned (`planJourney`): when it leaves,
// how big it is, Ferrstad's harvest or the spring goods, whether an accident befalls it and on which leg; what the
// weather does is read as it happens. Its mood, 1 to 5, is worked out at each arrival in town, with its reasons
// (`moodAt`), and what it puts in the stew is rolled then (`bringsAt`, content/rules/pantry.json's `caravan`).
// What it does is read elsewhere: who lodges at the inn (inn.js's `tendCaravan`, by `Journey.out` and `.back`), the
// grain trader waiting for it (`traderWaits`), what goes into the pot and the innkeeper's wife's larder after it has
// bought (stew.js's `stepStew`, by `caravanBrings` and `larderShort`).
//
// Trap: Draw only from the `caravan` stream here, and only in `stepCaravan`, `startCaravan` and what they call (D4,
//   D53): it came with save version 50, so an older save derives it in its migration. Which hands come and who keeps
//   watch is the inn's (the `inn` stream and no dice), not this.
// Trap: Days here are the clock's day index (`Math.floor(minutes / DAY)`, from midnight), not the inn's sunrise; the
//   caravan moves at a day's first step, before the inn's sunrise, so the inn sees an arrival the morning it happens.

import { content } from '../generated/content.js';
import { advanceTime, clock, TIME } from './time.js';
import { average, gradeOf, RINGS, startHarvest, stepHarvest, townNudge } from './harvest.js';
import { cityMood, startCity, stepMoods } from './city.js';
import { changeSeason, stepWeather, weatherAt } from './weather.js';
import { createRng, deriveSeed } from '../rng.js';
import { diceFor } from '../dice.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {import('./harvest.js').Grade} Grade */
/**
 * @typedef {'ferrstad' | 'road' | 'town' | 'city' | 'home'} Where
 * @typedef {Object} Accident  What befalls a journey (D272), rolled as it is planned.
 * @property {number} leg  1 to 4.
 * @property {'bandits' | 'ram' | 'dwarf'} kind
 * @property {number} halves  Half-days it costs; 0 for bandits beaten off clean.
 * @property {boolean} clean  Bandits beaten off with no delay.
 * @typedef {Object} Stop  A stay at the inn (D272): the way out or the way back.
 * @property {number} arrive  The day it came, at the day's first step.
 * @property {number} nights
 * @property {number} late  Days later than planned (0 on time).
 * @property {number} mood  1 to 5.
 * @property {string[]} reasons  What moved the mood, worst first, for the event words (Tier 2).
 * @property {string[]} brings  What it puts in the pot at supper on the day it came (`bringsAt`).
 * @property {boolean} [grim]  The way back: they know they won't be home before winter.
 * @typedef {Object} Journey  One season's journey (D272).
 * @property {number} year
 * @property {string} season  `spring` or `autumn`.
 * @property {number} leave  The day it sets out from Ferrstad.
 * @property {{ town: number, city: number, back: number, home: number }} plan  The days it would arrive in town, in
 *   the City, back in town and home with no delay.
 * @property {number} size  The whole caravan, the master and his child among them.
 * @property {Grade} grade  Ferrstad's harvest (autumn) or the spring goods.
 * @property {import('./city.js').CityMood} ferrstad  Ferrstad's mood as it set out (as planned).
 * @property {Accident | null} accident
 * @property {Where} at
 * @property {number} leg  The leg it is on or last finished, 0 before it sets out.
 * @property {number} since  The day it set out on this leg, or arrived where it is.
 * @property {number} [until]  The day it leaves a stay.
 * @property {Stop} [out]
 * @property {{ arrive: number, days: number }} [city]
 * @property {Stop} [back]
 * @property {number} [home]  The day it got home.
 * @property {number} [bought]  The day it left town on the way home, having bought at the inn.
 * @typedef {Object} Caravan  The caravan's sim, kept in the save (`state.caravan`).
 * @property {number} day  The last day stepped.
 * @property {Record<string, [number, number]>} days  The town's weather by day: rainy and heavy half-hour steps.
 * @property {{ year: number, warmth: number, snow: number, steps: number }} [winter]  The town's last winter, tallied.
 * @property {Journey | null} journey  This season's or the last.
 */

const DAY = 24 * 60;
const rules = () => content.rules.caravan;

/** The day index a moment falls in. @param {number} minutes */
export const dayIndex = (minutes) => Math.floor(minutes / DAY);

/** The first day of a day's season. @param {number} day */
const seasonStart = (day) => day - ((day % TIME.seasonDays) + TIME.seasonDays) % TIME.seasonDays;

/**
 * A half-hour step's weather on the road (D272): `heavy` (heavy rain, a storm or snow), `rain` or neither.
 * @param {{ precipitation: number, wind: number, temperature: number }} w
 * @returns {{ rain: boolean, heavy: boolean, snow: boolean }}
 */
export function stepClass(w) {
  const { rain, heavy } = rules().road;
  const wet = w.precipitation >= rain.precipitation;
  const snow = w.precipitation >= heavy.flakes && w.temperature <= heavy.snow;
  return { rain: wet, heavy: w.precipitation >= heavy.precipitation || (wet && w.wind >= heavy.storm) || snow, snow };
}

/**
 * A day's weather on the road, from its tally: `heavy`, `rain` or `dry`. A day not tallied (before the game began)
 * is dry.
 * @param {Caravan} caravan @param {number} day
 * @returns {'heavy' | 'rain' | 'dry'}
 */
export function dayClass(caravan, day) {
  const [rainy, heavy] = caravan.days[String(day)] ?? [0, 0];
  const { road } = rules();
  return heavy >= road.heavy.steps ? 'heavy' : rainy >= road.rain.steps ? 'rain' : 'dry';
}

/** Heavy and rainy (heavy counted too) days from `from` to `to`, both included. @param {Caravan} caravan @param {number} from @param {number} to */
function countDays(caravan, from, to) {
  let heavy = 0;
  let wet = 0;
  for (let d = from; d <= to; d++) {
    const k = dayClass(caravan, d);
    if (k === 'heavy') heavy++;
    if (k !== 'dry') wet++;
  }
  return { heavy, wet };
}

/**
 * The caravan's sim as a game starts, or an old save's (D272): nothing tallied, no journey; if it is spring or autumn,
 * this season's journey planned at once, and walked up to today on dry days (a game that starts with it on the road).
 * @param {CaravanWorld} state
 * @param {Dice} dice  The `caravan` stream.
 * @returns {Caravan}
 */
export function startCaravan(state, dice) {
  const day = dayIndex(state.time);
  /** @type {Caravan} */
  const caravan = { day: day - 1, days: {}, journey: null };
  return advance(caravan, state, day, dice).caravan;
}

/**
 * @typedef {{ time: number, weather: { precipitation: number, wind: number, temperature: number }, harvest?: import('./harvest.js').Harvest, ferrstad?: import('./city.js').City, caravan?: Caravan }} CaravanWorld
 */

/**
 * The days up to `today` walked, one by one: a new spring or autumn plans its journey, each day moves it on.
 * @param {Caravan} caravan @param {CaravanWorld} state @param {number} today @param {Dice} dice
 * @returns {{ caravan: Caravan, events: GameEvent[] }}
 */
function advance(caravan, state, today, dice) {
  /** @type {GameEvent[]} */
  const events = [];
  let { journey } = caravan;
  for (let d = caravan.day + 1; d <= today; d++) {
    const c = clock(d * DAY);
    if ((c.season === 'spring' || c.season === 'autumn') && (journey?.year !== c.year || journey.season !== c.season)) {
      journey = planJourney(caravan, state, d, dice);
      // A journey planned after it set out (a game begun then) walks the days it missed, dry.
      for (let x = journey.leave; x < d; x++) journey = walk(journey, { ...caravan, journey }, x, dice, []);
    }
    if (journey) journey = walk(journey, { ...caravan, journey }, d, dice, events);
  }
  return { caravan: { ...caravan, day: Math.max(caravan.day, today), journey }, events };
}

/**
 * The nudge on Ferrstad's harvest from the town's year (D272, the same sky): +1 with more of the town's rings
 * exceptional than bad, -1 with more bad.
 * @param {CaravanWorld} state
 */
export function harvestNudge(state) {
  return townNudge(Object.fromEntries(RINGS.map((r) => [String(r), gradeOf(state, r)])));
}

/**
 * The nudge on the spring goods from the town's winter (D272: a harsh winter keeps the dwarves at the forges): cold
 * +1, mild -1, snowy +1 more; none for a winter not seen.
 * @param {Caravan} caravan @param {number} year  The year whose spring it is; its winter was the year before's.
 */
export function winterNudge(caravan, year) {
  const w = caravan.winter;
  if (!w || w.year !== year - 1 || !w.steps) return 0;
  const { winter } = rules();
  const warmth = w.warmth / w.steps;
  return (warmth <= winter.cold ? 1 : warmth >= winter.mild ? -1 : 0) + (w.snow / w.steps >= winter.snowy ? 1 : 0);
}

/** A die's total as a grade (D259's way). @param {number} total @returns {Grade} */
export function gradeFor(total) {
  const { grade } = rules();
  return total <= grade.bad ? 'bad' : total >= grade.exceptional ? 'exceptional' : 'good';
}

/**
 * A season's journey, planned on its season's first day (or the first a game sees), every die for it rolled now
 * (D272), in order: the day it leaves (autumn: and the wet summer's delay), its grade (2d6), its size and Ferrstad's
 * nudge on it, the accident's d20 and, if one befalls it, its leg, kind, cost and whether bandits were beaten off.
 * @param {Caravan} caravan @param {CaravanWorld} state @param {number} day @param {Dice} dice
 * @returns {Journey}
 */
export function planJourney(caravan, state, day, dice) {
  const r = rules();
  const c = clock(day * DAY);
  const season = /** @type {'spring' | 'autumn'} */ (c.season);
  const start = seasonStart(day);
  let leave = start + dice.getRandomNumber(1, r.leave[season]) - 1;
  if (season === 'autumn') {
    const rain = state.harvest && state.harvest.year === c.year ? average(state.harvest, 'summer', 'rain') : null;
    if (rain !== null && rain >= r.leave.wetSummer) leave += dice.getRandomNumber(0, r.leave.wetDelay);
  }
  const nudge = season === 'autumn' ? harvestNudge(state) : winterNudge(caravan, c.year);
  const grade = gradeFor(dice.roll2d6() + nudge);
  const ferrstad = cityMood(state, 'ferrstad').mood;
  const s = r.size[season];
  let size = s.add + dice.getRandomNumber(1, s.die);
  if (ferrstad === 'tense' || ferrstad === 'grieving') size -= dice.getRandomNumber(1, r.size.mood);
  else if (ferrstad === 'celebrating') size += dice.getRandomNumber(1, r.size.mood);
  size = Math.max(r.size.least, size);
  /** @type {Accident | null} */
  let accident = null;
  const a = r.accident;
  if (dice.getRandomNumber(1, a.die) <= a.chance) {
    const leg = dice.getRandomNumber(1, 4);
    const kind = a.kinds[dice.getRandomNumber(0, a.kinds.length - 1)];
    const halves = dice.getRandomNumber(1, a.halves);
    const clean = kind === 'bandits' && dice.getRandomNumber(1, a.clean) === 1;
    accident = { leg, kind, halves: clean ? 0 : halves, clean };
  }
  const [l1, l2, l3, l4] = r.legs;
  const town = leave + l1;
  const city = town + r.nights.out + l2;
  const back = city + r.city.days + l3;
  const plan = { town, city, back, home: back + r.nights.back + l4 };
  return { year: c.year, season, leave, plan, size, grade, ferrstad, accident, at: 'ferrstad', leg: 0, since: start };
}

/**
 * A journey moved on to day `d`, at its first step (D272): setting out, arriving at the end of a leg (its days and
 * half a day for each heavy day and for the accident on it, rounded up), leaving a stay. Returns a new journey; what
 * happened goes into `events` (`caravan`, logging nothing).
 * @param {Journey} j @param {Caravan} caravan  The weather's tally (and the journey as it was). @param {number} d
 * @param {Dice} dice  For what it brings to the stew as it arrives in town. @param {GameEvent[]} events
 * @returns {Journey}
 */
function walk(j, caravan, d, dice, events) {
  const r = rules();
  if (j.at === 'ferrstad' && d >= j.leave) {
    j = { ...j, at: 'road', leg: 1, since: j.leave };
    events.push({ type: 'caravan', what: 'leave' });
  }
  if ((j.at === 'town' || j.at === 'city') && j.until !== undefined && d >= j.until) {
    j = { ...j, at: 'road', leg: j.leg + 1, since: d, ...(j.at === 'town' && j.leg === 3 ? { bought: d } : {}) };
    delete j.until;
  }
  if (j.at !== 'road') return j;
  const accident = j.accident?.leg === j.leg ? j.accident.halves : 0;
  const { heavy } = countDays(caravan, j.since, d - 1);
  if (d - j.since < r.legs[j.leg - 1] + Math.ceil((heavy + accident) / 2)) return j;
  // Arrived.
  if (j.leg === 1) {
    const late = d - j.plan.town;
    const room = r.city.days - r.city.least;
    const nights = late > room ? Math.max(1, r.nights.out - 1) : r.nights.out;
    const stop = arrival(j, caravan, d, late, nights, dice);
    events.push({ type: 'caravan', what: 'out' });
    return { ...j, at: 'town', since: d, until: d + nights, out: stop };
  }
  if (j.leg === 2) {
    const late = d - j.plan.city;
    const days = Math.max(r.city.least, Math.min(r.city.days, r.city.days - late));
    events.push({ type: 'caravan', what: 'city' });
    return { ...j, at: 'city', since: d, until: d + days, city: { arrive: d, days } };
  }
  if (j.leg === 3) {
    const late = d - j.plan.back;
    const stop = arrival(j, caravan, d, late, r.nights.back, dice);
    events.push({ type: 'caravan', what: 'back' });
    return { ...j, at: 'town', since: d, until: d + r.nights.back, back: stop };
  }
  events.push({ type: 'caravan', what: 'home' });
  return { ...j, at: 'home', since: d, home: d };
}

/**
 * An arrival in town (D272): its mood and reasons, and what it puts in the pot.
 * @param {Journey} j @param {Caravan} caravan @param {number} d @param {number} late @param {number} nights @param {Dice} dice
 * @returns {Stop}
 */
function arrival(j, caravan, d, late, nights, dice) {
  const r = rules();
  const way = j.leg === 1 ? 'out' : 'back';
  // Home before winter? Only autumn has a deadline: the last day of the autumn it left in (from the day it left, as a
  // late return may itself fall in winter).
  const grim = way === 'back' && j.season === 'autumn' && d + nights + r.legs[3] > seasonStart(j.leave) + TIME.seasonDays;
  const before = j.leg === 1 ? r.road.before : j.city?.days ?? r.road.before;
  const { wet } = countDays(caravan, j.since - before, d - 1);
  const { mood, reasons } = moodAt(j, { late: late > 0, grim, wet: wet >= r.road.wet });
  return { arrive: d, nights, late: Math.max(0, late), mood, reasons, brings: bringsAt(j, way, mood, late > 0, dice), ...(grim ? { grim } : {}) };
}

/**
 * The caravan's mood at an arrival (D272, `mood` in content/rules/caravan.json): from `start`, its terms, clamped to
 * 1 to 5; the reasons, the strongest first.
 * @param {Journey} j  An accident counts once the caravan has been on its leg.
 * @param {{ late: boolean, grim: boolean, wet: boolean }} how
 * @returns {{ mood: number, reasons: string[] }}
 */
export function moodAt(j, how) {
  const m = rules().mood;
  /** @type {[string, number][]} */
  const terms = [];
  if (j.accident && j.accident.leg <= j.leg) terms.push(j.accident.clean ? ['bandits-beaten', m.clean] : [`accident-${j.accident.kind}`, m.accident]);
  if (j.grade !== 'good') terms.push([`${j.season === 'autumn' ? 'harvest' : 'goods'}-${j.grade}`, m[j.grade]]);
  if (m.ferrstad[j.ferrstad]) terms.push([`ferrstad-${j.ferrstad}`, m.ferrstad[j.ferrstad]]);
  if (how.late) terms.push(['late', m.late]);
  if (how.grim) terms.push(['grim', m.grim]);
  if (how.wet) terms.push(['wet-road', m.wet]);
  const mood = Math.max(1, Math.min(5, terms.reduce((sum, [, v]) => sum + v, m.start)));
  return { mood, reasons: terms.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id]) => id) };
}

/**
 * What the caravan puts in the stew as it arrives in town (D272, `caravan` in content/rules/pantry.json): on the way
 * out, `items` for the season from its list, one more for an exceptional harvest or fine goods and one fewer for a bad
 * one, no fresh things (`fresh`) when late; on the way back, nothing of its own (sold in the City). A good mood
 * (`gift` or more) adds one, either way. Drawn evenly from the list, from the `caravan` stream.
 * @param {Journey} j @param {'out' | 'back'} way @param {number} mood @param {boolean} late @param {Dice} dice
 * @returns {string[]}
 */
export function bringsAt(j, way, mood, late, dice) {
  const p = content.rules.pantry.caravan;
  const list = /** @type {string[]} */ (p.lists[j.season] ?? []).filter((id) => !(late && p.fresh.includes(id)));
  if (!list.length) return [];
  const [fewest, most] = p.items[j.season] ?? [0, 0];
  let count = way === 'out' ? dice.getRandomNumber(fewest, most) + (j.grade === 'exceptional' ? 1 : j.grade === 'bad' ? -1 : 0) : 0;
  if (mood >= p.gift) count++;
  return Array.from({ length: Math.max(0, count) }, () => list[dice.getRandomNumber(0, list.length - 1)]);
}

/**
 * A half-hour step of the caravan (D272), after the weather and the moods moved, before the inn's sunrise: the step's
 * weather into the day's tally (and in winter the winter's), then, at a new day, the journey moved on (`caravan`
 * game events, logging nothing). Old days' tallies are dropped. Changes `state` in place.
 * @param {CaravanWorld} state
 * @param {Dice} dice  The `caravan` stream.
 * @returns {GameEvent[]}
 */
export function stepCaravan(state, dice) {
  const today = dayIndex(state.time);
  let caravan = state.caravan ?? { day: today - 1, days: {}, journey: null };
  const moved = today > caravan.day ? advance(caravan, state, today, dice) : { caravan, events: [] };
  caravan = moved.caravan;
  const k = stepClass(state.weather);
  const key = String(today);
  const [rainy, heavy] = caravan.days[key] ?? [0, 0];
  /** @type {Record<string, [number, number]>} */
  const days = {};
  for (const [d, v] of Object.entries(caravan.days)) if (Number(d) > today - KEPT_DAYS) days[d] = v;
  days[key] = [rainy + (k.rain ? 1 : 0), heavy + (k.heavy ? 1 : 0)];
  const c = clock(state.time);
  let { winter } = caravan;
  if (c.season === 'winter') {
    const w = winter?.year === c.year ? winter : { year: c.year, warmth: 0, snow: 0, steps: 0 };
    winter = { ...w, warmth: w.warmth + state.weather.temperature, snow: w.snow + (k.snow ? 1 : 0), steps: w.steps + 1 };
  }
  state.caravan = { ...caravan, days, ...(winter ? { winter } : {}) };
  return moved.events;
}

/** How many days of the town's weather are kept: a whole journey and the days before it. */
const KEPT_DAYS = 40;

/**
 * Whether the caravan is on its way on a day (D272): from the day it sets out to the day it is home. No dwarf
 * travels alone then (inn.js's arrival weights).
 * @param {Caravan | undefined} caravan @param {number} day
 */
export function caravanAbout(caravan, day) {
  const j = caravan?.journey;
  // A journey not yet home is on its way at most a week past its planned day home (a sim not stepped, in a test).
  return !!j && day >= j.leave && day <= (j.home ?? j.plan.home + 7);
}

/**
 * Whether the grain trader is at the inn on a day (D273): autumn only, from the caravan's planned return night until
 * the morning it leaves town for home, however late it comes.
 * @param {Caravan | undefined} caravan @param {number} day
 */
export function traderWaits(caravan, day) {
  const j = caravan?.journey;
  if (!j || j.season !== 'autumn' || day < j.plan.back || (j.at === 'home' && !j.back)) return false;
  return !j.back || day < j.back.arrive + j.back.nights;
}

/**
 * What the caravan puts in the pot, with the day it does (at that day's supper, stew.js).
 * @param {Caravan | undefined} caravan
 * @returns {{ day: number, items: string[] }[]}
 */
export function caravanBrings(caravan) {
  const j = caravan?.journey;
  return [j?.out, j?.back].filter((s) => s && s.brings.length).map((s) => ({ day: /** @type {Stop} */ (s).arrive, items: /** @type {Stop} */ (s).brings }));
}

/**
 * Whether the innkeeper's wife's larder is short on a day (D272): for `wife.short` days after the caravan bought at the
 * inn on its way home (rules/stew.json), she adds nothing to the pot.
 * @param {Caravan | undefined} caravan @param {number} day
 */
export function larderShort(caravan, day) {
  const bought = caravan?.journey?.bought;
  return bought !== undefined && day >= bought && day < bought + content.rules.stew.wife.short;
}

/**
 * The caravan's world on its own, for the art sheet, the tests and `npm run sim caravan` (D272): from a game minute,
 * the weather, the farms' harvest, the City's and Ferrstad's moods and the caravan stepped half an hour at a time as
 * `stepTime` steps them (passage.js; no omens, no inn), each from its own stream of `seed`. `home` is called with
 * every journey as it gets home; `day` with the world at the first step of each new day (and at the start); `graded`
 * with the Breadbasket's grade at each year's grading (8.45, D273). Returns the world as it ends.
 * @param {number} seed
 * @param {number} days  How long to run.
 * @param {{ home?: (j: Journey, world: CaravanWorld) => void, day?: (world: CaravanWorld & { caravan: Caravan }) => void, graded?: (grade: Grade, world: CaravanWorld) => void }} [on]
 * @param {number} [from]  The game minute to start at (the start of spring, by default).
 * @returns {CaravanWorld & { caravan: Caravan }}
 */
export function runCaravan(seed, days, on = {}, from = 0) {
  /** @type {Record<string, Dice>} */
  const dice = Object.fromEntries(['weather', 'harvest', 'city', 'ferrstad', 'caravan'].map((l) => [l, diceFor(createRng(deriveSeed(seed, l)))]));
  const season = clock(from).season;
  /** @type {any} */
  const world = {
    time: from,
    firstWeekday: 0,
    weather: weatherAt(season, 9, dice.weather),
    harvest: startHarvest(from),
    city: startCity(from),
    ferrstad: startCity(from, 0, 'ferrstad'),
  };
  world.caravan = startCaravan(world, dice.caravan);
  on.day?.(world);
  const end = from + days * DAY;
  while (world.time < end) {
    const t = advanceTime(world.time);
    const newDay = dayIndex(t.minutes) !== dayIndex(world.time);
    world.time = t.minutes;
    if (t.newSeason) world.weather = changeSeason(world.weather, t.newSeason, dice.weather);
    else world.weather = stepWeather({ ...world.weather, season: clock(world.time).season }, dice.weather).weather;
    const events = stepHarvest(world, dice.harvest);
    for (const e of events) if (e.type === 'harvest') on.graded?.(e.breadbasket, world);
    stepMoods(world, events, { city: dice.city, ferrstad: dice.ferrstad });
    for (const e of stepCaravan(world, dice.caravan)) if (e.what === 'home') on.home?.(world.caravan.journey, world);
    if (newDay) on.day?.(world);
  }
  return world;
}
