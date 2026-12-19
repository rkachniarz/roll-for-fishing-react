// @ts-check
// The farms' harvest (8.35, D259), the first chain of the world sim from end to end (docs/ideas.md, "The harvest,
// answered" and "Claude's guesses for building it" 4): the weather, the harvest, what the villagers bring, the pot, the
// innkeeper's line. The save keeps a running tally of the year's spring and summer weather (`Harvest.tally`: rain,
// warmth and sun summed over every half-hour step, `tallyStep`); late in summer (`day` in content/rules/harvest.json)
// each ring of farms is graded bad, good or exceptional from its rule (`rings`: terms the year's averages meet, each
// worth points) plus 2d6 for luck (`gradeRings`), and the grade holds until the next year's. What it does is read
// elsewhere: what the ring's guests bring to the stew (`bringing`, read by stew.js's `delivery`), the innkeeper's line
// over the stew (`potWords`), the villagers' chatter by their own ring's grade (a chatter line's `harvests`,
// chatter.js) and anyone's by any ring's (`needs: harvest`, docs/events.md). No numbers are ever shown.
//
// The Breadbasket's harvest (8.45, D273) is graded with the rings, after them: 2d6 of its own, nudged by the town's
// year (`townNudge`: the same sky a day later, another place), kept beside the rings' (`Harvest.breadbasket`) and read
// through `breadbasketGrade`. What it does is read in city.js: tariff trouble likelier at the City's and Ferrstad's
// weekly rolls after a poor one, rarer after an exceptional one (their rules' `grain`).
//
// Trap: Draw only from the `harvest` stream here, and only in `stepHarvest` (D4, D53): it came with save version 46,
//   so an older save derives it in its migration. The Breadbasket's 2d6 come after the rings', so adding it moved no
//   ring's die. What a grade does at the stew draws from the `stew` stream instead.
// Trap: A grade is read through `gradeOf(state, ring)`, never `state.harvest.grades` straight: a state from a test or
//   an old save may have no harvest yet, and every ring is `first` (good) until the first grading.

import { content } from '../generated/content.js';
import { clock } from './time.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/**
 * @typedef {'bad' | 'good' | 'exceptional'} Grade
 * @typedef {'spring' | 'summer' | 'late'} Period
 * @typedef {{ rain: number, warmth: number, sun: number, steps: number }} Tally  Sums over a period's half-hour steps.
 * @typedef {Object} Harvest  The farms' harvest (D259).
 * @property {number} year  The game year the tally is of (clock's `year`, from 1).
 * @property {Partial<Record<Period, Tally>>} tally  The year's weather so far, by period; a period not yet reached is
 *   missing.
 * @property {Record<string, Grade>} grades  Each ring's grade, by ring (`'1'` to `'4'`), from the last grading.
 * @property {number | null} graded  The game minute of the last grading, null before a game's first.
 * @property {Grade} [breadbasket]  The Breadbasket's grade from the last grading (8.45, D273); none in a save from
 *   before it, read as `first`.
 */

/** The grades, worst first. @type {Grade[]} */
export const GRADES = ['bad', 'good', 'exceptional'];

/** The farms' rings, nearest first. */
export const RINGS = [1, 2, 3, 4];

const rules = () => content.rules.harvest;

/**
 * A new game's harvest, or an old save's (D259): this year's tally empty from now, every ring `first` (good), never
 * graded.
 * @param {number} time
 * @returns {Harvest}
 */
export function startHarvest(time) {
  return { year: clock(time).year, tally: {}, grades: Object.fromEntries(RINGS.map((r) => [String(r), rules().first])), graded: null, breadbasket: rules().first };
}

/**
 * The periods a moment's weather is tallied in: the whole spring; summer from its first day up to the grading day; and
 * late summer from `late` up to it. None after the grading, in autumn or in winter.
 * @param {number} now
 * @returns {Period[]}
 */
export function periodsAt(now) {
  const c = clock(now);
  if (c.season === 'spring') return ['spring'];
  if (c.season !== 'summer' || c.day >= rules().day) return [];
  return c.day >= rules().late ? ['summer', 'late'] : ['summer'];
}

/**
 * One step's weather into the tally (D259), the year's tally begun afresh in a new year. Returns a new harvest.
 * @param {Harvest} harvest
 * @param {{ precipitation: number, temperature: number, clouds: number }} weather
 * @param {number} now
 * @returns {Harvest}
 */
export function tallyStep(harvest, weather, now) {
  const periods = periodsAt(now);
  if (!periods.length) return harvest;
  const year = clock(now).year;
  const tally = harvest.year === year ? { ...harvest.tally } : {};
  for (const p of periods) {
    const t = tally[p] ?? { rain: 0, warmth: 0, sun: 0, steps: 0 };
    tally[p] = { rain: t.rain + weather.precipitation, warmth: t.warmth + weather.temperature, sun: t.sun + (5 - weather.clouds), steps: t.steps + 1 };
  }
  return { ...harvest, year, tally };
}

/**
 * A period's average of a measure, or null if the period had no step this year (a game begun after it).
 * @param {Harvest} harvest @param {Period} period @param {'rain' | 'warmth' | 'sun'} measure
 */
export function average(harvest, period, measure) {
  const t = harvest.tally[period];
  return t && t.steps ? t[measure] / t.steps : null;
}

/**
 * A ring's rule against the year's weather (D259): the terms it met and the points they add to the die. A term on a
 * period with no step this year is not met.
 * @param {Harvest} harvest
 * @param {number} ring
 * @returns {{ points: number, met: string[] }}
 */
export function ringPoints(harvest, ring) {
  const rule = rules().rings.find((/** @type {{ ring: number }} */ r) => r.ring === ring);
  let points = 0;
  /** @type {string[]} */
  const met = [];
  for (const term of rule?.terms ?? []) {
    const avg = average(harvest, term.period, term.measure);
    if (avg === null) continue;
    if ((term.atLeast !== undefined && avg >= term.atLeast) || (term.atMost !== undefined && avg <= term.atMost)) {
      points += term.points;
      met.push(term.id);
    }
  }
  return { points, met };
}

/** A die's total and the points as a grade: at most `die.bad` bad, at least `die.exceptional` exceptional. @param {number} total @returns {Grade} */
export function gradeFor(total) {
  const { die } = rules();
  return total <= die.bad ? 'bad' : total >= die.exceptional ? 'exceptional' : 'good';
}

/**
 * Every ring graded (D259): 2d6 each, nearest ring first, plus its points. Returns the grades by ring.
 * @param {Harvest} harvest
 * @param {Dice} dice  The `harvest` stream.
 * @returns {Record<string, Grade>}
 */
export function gradeRings(harvest, dice) {
  return Object.fromEntries(RINGS.map((ring) => [String(ring), gradeFor(dice.roll2d6() + ringPoints(harvest, ring).points)]));
}

/**
 * The nudge of the town's year on a harvest elsewhere under the same sky (D272 for Ferrstad's, D273 for the
 * Breadbasket's): +1 with more of the town's rings exceptional than bad, -1 with more bad, else 0.
 * @param {Record<string, Grade>} grades  The rings' grades, by ring.
 */
export function townNudge(grades) {
  const all = RINGS.map((r) => grades[String(r)] ?? rules().first);
  return Math.sign(all.filter((g) => g === 'exceptional').length - all.filter((g) => g === 'bad').length);
}

/**
 * A half-hour step of the harvest (D259), after the weather moved: the step's weather into the tally, and on the
 * grading day's first step, once a year, every ring graded and then the Breadbasket (8.45, D273: 2d6 plus the town's
 * nudge, `townNudge`), a game event (`harvest`) that logs nothing: the player hears of it at the inn. Changes `state`
 * in place.
 * @param {{ time: number, weather: { precipitation: number, temperature: number, clouds: number }, harvest?: Harvest }} state
 * @param {Dice} dice  The `harvest` stream.
 * @returns {GameEvent[]}
 */
export function stepHarvest(state, dice) {
  let harvest = tallyStep(state.harvest ?? startHarvest(state.time), state.weather, state.time);
  const c = clock(state.time);
  /** @type {GameEvent[]} */
  const events = [];
  const gradedThisYear = harvest.graded !== null && clock(harvest.graded).year === c.year;
  // On the grading day only (time moves in half-hour steps, so no day is skipped): a game begun after it, in late
  // summer, autumn or winter, waits for next year's.
  if (c.season === 'summer' && c.day === rules().day && !gradedThisYear) {
    // The tally is this year's only if this year was tallied (a game begun on the grading day itself has none).
    const tallied = harvest.year === c.year ? harvest : { ...harvest, tally: {} };
    const grades = gradeRings(tallied, dice);
    const breadbasket = gradeFor(dice.roll2d6() + townNudge(grades));
    harvest = { ...harvest, grades, graded: state.time, breadbasket };
    events.push({ type: 'harvest', grades, breadbasket });
  }
  state.harvest = harvest;
  return events;
}

/**
 * A ring's grade now (D259): from the last grading, `first` (good) before any.
 * @param {{ harvest?: Harvest }} state
 * @param {number | undefined} ring
 * @returns {Grade}
 */
export function gradeOf(state, ring) {
  return (ring !== undefined && state.harvest?.grades?.[String(ring)]) || rules().first;
}

/**
 * The Breadbasket's grade now (8.45, D273): from the last grading, `first` (good) before any or in an older save.
 * @param {{ harvest?: Harvest }} state
 * @returns {Grade}
 */
export function breadbasketGrade(state) {
  return state.harvest?.breadbasket ?? rules().first;
}

/**
 * The grade that touches what someone brings to the stew: their ring's if they live on the farms, else good.
 * @param {{ harvest?: Harvest }} state
 * @param {{ home: string, ring?: number }} npc
 * @returns {Grade}
 */
export function homeGrade(state, npc) {
  return npc.home === 'farms' ? gradeOf(state, npc.ring) : 'good';
}

/**
 * What a grade does at the stew (D259, `bring` in content/rules/harvest.json): a chance in a hundred of bringing
 * nothing (bad), of bringing one more, and how much every item's weight is raised (exceptional). A good grade, none.
 * @param {Grade} grade
 * @returns {{ nothing: number, more: number, rarer: number }}
 */
export function bringing(grade) {
  const { bring } = rules();
  if (grade === 'bad') return { nothing: bring.bad.nothing, more: 0, rarer: 0 };
  if (grade === 'exceptional') return { nothing: 0, more: bring.exceptional.more, rarer: bring.exceptional.rarer };
  return { nothing: 0, more: 0, rarer: 0 };
}

/**
 * The innkeeper's words about the pot (D259), as string keys: before a game's first harvest, `before`; else each ring's
 * line for a bad year, then each for an exceptional one, nearest ring first, at most `said`; with every ring good,
 * `says`. No numbers.
 * @param {{ harvest?: Harvest }} state
 * @returns {string[]}
 */
export function potWords(state) {
  const r = rules();
  if (!state.harvest || state.harvest.graded === null) return [r.before];
  const lines = ['bad', 'exceptional'].flatMap((grade) =>
    r.rings.filter((/** @type {{ ring: number }} */ ring) => gradeOf(state, ring.ring) === grade).map((/** @type {{ says: Record<string, string> }} */ ring) => ring.says[grade]),
  );
  return lines.length ? lines.slice(0, r.said) : [r.says];
}
