// @ts-check
// The City's mood (8.38, D260), the first simple form of news (docs/ideas.md, "News from the City"): Calm, Tense,
// Celebrating or Grieving, each with a reason (a royal wedding, war rumours with Ferrstad…). Rolled once a game week
// at the first step of a Monday (`weekOf`) on tabletop ranges (`week` in content/rules/city.json): most faces keep the
// mood, so one lasts a few weeks; a mood that changes rolls a reason from its list, one that holds keeps its reason.
// Pushed by the omens and the farms (`pushesFrom`): a blood moon and a bad harvest towards Tense, a good harvest
// towards Calm, the green sun towards Celebrating; a push waits for the next week's roll, where it may win (`chance`).
//
// The inn hears it late (`newsFor`): a traveller carries the City's mood as it was when they left home, so many days
// before they arrive (content/rules/homes.json's days: the City 4, the forts 12); from beyond `reach` they carry
// none. The save keeps the last few moods (`City.history`) to look that up, and what the inn has heard
// (`City.heard`): the newest news any traveller has brought. What it changes is read elsewhere: who travels and how
// many (`travelMood`, `travelWeights`, `fewerTravellers`, read by inn.js's `tendPeople`), a City guest's mood as they
// walk in (`moodPull`, read by inn.js's `rollInnDay`), travellers' chatter by the news they carry (a chatter line's
// `city` and `reasons`, crowd.js) and anyone's by what the inn has heard (`needs: news`, docs/events.md).
//
// Trap: Draw only from the `city` stream here, and only in `stepCity` (D4, D53): it came with save version 47, so an
//   older save derives it in its migration. What the mood does at the inn draws nothing more from the `inn` stream:
//   its weights and the one mood die it already rolls change, never how many draws are made.
// Trap: Read the mood through `cityMood(state)` (the true one) or `heardMood(state)` (the inn's), never
//   `state.city` straight: a state from a test or an old save may have no City yet, and then it is the start's.

import { content } from '../generated/content.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/**
 * @typedef {'calm' | 'tense' | 'celebrating' | 'grieving'} Mood
 * @typedef {{ mood: Mood, reason: string, from: number }} Spell  One of the City's moods and its reason, from a game
 *   minute until the next.
 * @typedef {{ mood: Mood, reason: string, left: number }} Heard  News as the inn has it: the City's mood when its
 *   bringer left home (`left`, a game minute).
 * @typedef {Heard & { from: string }} News  What a traveller carries (D260): the City's mood as it was when they left
 *   home, and which home (content/rules/homes.json), kept on their face in the people pool (inn.js's `Face.news`).
 * @typedef {Object} City  The City's mood (D260).
 * @property {number} week  The game week last rolled for (`weekOf`).
 * @property {Spell[]} history  The latest moods, oldest first, at most `kept`; the last is the mood now. The first
 *   counts as having held since before the game began.
 * @property {string[]} pushes  Pushes waiting for the next week's roll, by id (`pushes` in content/rules/city.json).
 * @property {Heard} heard  What the inn has heard: the newest news a traveller has brought.
 */

/** The moods, in the order the week's table reads its ranges. @type {Mood[]} */
export const MOODS = ['calm', 'tense', 'celebrating', 'grieving'];

const DAY = 24 * 60;

const rules = () => content.rules.city;

/**
 * The game week a moment falls in (D260): weeks start on Monday at midnight, by the game's rolled first weekday (D202).
 * @param {number} minutes @param {number} [firstWeekday]
 */
export const weekOf = (minutes, firstWeekday = 0) => Math.floor((Math.floor(minutes / DAY) + firstWeekday) / 7);

/**
 * A new game's City, or an old save's (D260): the start's mood and reason (`start`), known to the inn too, no die
 * rolled; the first roll comes with the next week.
 * @param {number} time @param {number} [firstWeekday]
 * @returns {City}
 */
export function startCity(time, firstWeekday = 0) {
  const { mood, reason } = rules().start;
  return { week: weekOf(time, firstWeekday), history: [{ mood, reason, from: time }], pushes: [], heard: { mood, reason, left: time } };
}

/** A state's City, or the start's if it has none. @param {{ city?: City, time: number }} state */
const cityOf = (state) => state.city ?? startCity(state.time);

/**
 * The City's mood now, the true one (D260): what the inn may not have heard yet.
 * @param {{ city?: City, time: number }} state
 * @returns {Spell}
 */
export function cityMood(state) {
  const { history } = cityOf(state);
  return history[history.length - 1];
}

/**
 * The City's mood as the inn has heard it (D260): the newest news a traveller has brought, the start's before any.
 * @param {{ city?: City, time: number }} state
 * @returns {Heard}
 */
export function heardMood(state) {
  return cityOf(state).heard;
}

/**
 * The City's mood at a moment (D260): the latest spell begun by then; before the oldest kept, the oldest.
 * @param {City} city @param {number} minutes
 * @returns {Spell}
 */
export function moodAt(city, minutes) {
  let spell = city.history[0];
  for (const s of city.history) if (s.from <= minutes) spell = s;
  return spell;
}

/**
 * Days of travel from a home to the lake (content/rules/homes.json): a farm ring's own, else the place's, 0 unknown.
 * @param {string} home @param {number} [ring]
 */
export function homeDays(home, ring) {
  const homes = content.rules.homes;
  if (home === 'farms') return homes.rings[(ring ?? 1) - 1] ?? 0;
  return homes.places[home]?.days ?? 0;
}

/**
 * What a traveller arriving carries (D260): the City's mood as it was when they left home, their home's days before
 * `arrive`; null from beyond `reach`.
 * @param {City} city @param {string} home @param {number} arrive @param {number} [ring]
 * @returns {News | null}
 */
export function newsFor(city, home, arrive, ring) {
  const days = homeDays(home, ring);
  if (days > rules().reach) return null;
  const left = arrive - Math.round(days * DAY);
  const { mood, reason } = moodAt(city, left);
  return { mood, reason, left, from: home };
}

/**
 * What the inn has heard after some news arrives (D260): the newest by when its bringer left home wins; older news
 * changes nothing. Returns a new City.
 * @param {City} city @param {(News | null | undefined)[]} news
 * @returns {City}
 */
export function hear(city, news) {
  let heard = city.heard;
  for (const n of news) if (n && n.left > heard.left) heard = { mood: n.mood, reason: n.reason, left: n.left };
  return heard === city.heard ? city : { ...city, heard };
}

/**
 * The mood that decides who sets out for the lake (D260): the City's as it was when a traveller from the City would
 * have left (homes.json's `city` days before `minutes`), the start's for a state with no City.
 * @param {{ city?: City }} state @param {number} minutes
 * @returns {Mood}
 */
export function travelMood(state, minutes) {
  return state.city ? moodAt(state.city, minutes - Math.round(homeDays('city') * DAY)).mood : rules().start.mood;
}

/**
 * A group's arrival weight by the City's mood (D260, `travel`): times its multiplier, rounded to a whole number.
 * @param {string} group @param {number} weight @param {Mood} mood
 */
export function travelWeight(group, weight, mood) {
  const m = rules().travel[mood]?.[group];
  return m === undefined ? weight : Math.round(weight * m);
}

/** How much off the d6 for travellers arriving, by the City's mood (D260, `fewer`). @param {Mood} mood @returns {number} */
export const fewerTravellers = (mood) => rules().fewer[mood] ?? 0;

/**
 * The extra mood a City guest may walk in with, by the news they carry (D260, `pull`): the mood and how many more
 * chances of it on the inn's one mood die; null for none (a Calm City, a guest from elsewhere, no news).
 * @param {News | undefined} news
 * @returns {{ mood: string, weight: number } | null}
 */
export function moodPull(news) {
  if (!news || news.from !== 'city') return null;
  return rules().pull[news.mood] ?? null;
}

/**
 * The pushes in a step's game events (D260): a blood moon or the green sun (`omen`, D211), and the farms' grading
 * (`harvest`, D259): at least `harvest.bad` rings bad pushes `bad-harvest`, none bad `good-harvest`.
 * @param {GameEvent[]} events
 * @returns {string[]}
 */
export function pushesFrom(events) {
  /** @type {string[]} */
  const pushes = [];
  for (const e of events) {
    if (e.type === 'omen') pushes.push(e.omen === 'blood' ? 'blood-moon' : 'green-sun');
    if (e.type === 'harvest') {
      const bad = Object.values(e.grades ?? {}).filter((g) => g === 'bad').length;
      if (bad >= rules().harvest.bad) pushes.push('bad-harvest');
      else if (bad === 0) pushes.push('good-harvest');
    }
  }
  return pushes;
}

/**
 * A mood's reasons that the week's table may roll (D260): those not brought only by a push.
 * @param {Mood} mood
 * @returns {string[]}
 */
export const rolledReasons = (mood) => rules().reasons[mood].filter((/** @type {{ push?: boolean }} */ r) => !r.push).map((/** @type {{ id: string }} */ r) => r.id);

/**
 * The week's table (D260): a d20 face and the mood now as the mood next, on the ranges in the order of `MOODS`.
 * @param {Mood} mood @param {number} face  1 to 20.
 * @returns {Mood}
 */
export function nextMood(mood, face) {
  const row = rules().week[mood];
  let n = face;
  for (const m of MOODS) if ((n -= row[m]) <= 0) return m;
  return mood;
}

/**
 * One week's roll (D260): the pushes waiting first, in the rules' order, a d20 each, the first on its `chance` or less
 * bringing its mood and reason; else a d20 on the week's table, a changed mood rolling a reason from its list (a
 * d of the list's length), a kept one keeping its reason.
 * @param {Spell} now @param {string[]} pushes @param {Dice} dice  The `city` stream.
 * @returns {{ mood: Mood, reason: string }}
 */
export function rollWeek(now, pushes, dice) {
  for (const push of rules().pushes) {
    if (!pushes.includes(push.id)) continue;
    if (dice.roll20() <= push.chance) return { mood: push.mood, reason: push.reason };
  }
  const mood = nextMood(now.mood, dice.roll20());
  if (mood === now.mood) return { mood, reason: now.reason };
  const reasons = rolledReasons(mood);
  return { mood, reason: reasons[dice.getRandomNumber(0, reasons.length - 1)] };
}

/**
 * A half-hour step of the City (D260), after the omens and the harvest: the pushes in the step's events wait, and at
 * the first step of a new week the mood is rolled (`rollWeek`); a change is a game event, `city`, that logs nothing.
 * Changes `state` in place.
 * @param {{ time: number, firstWeekday?: number, city?: City }} state
 * @param {GameEvent[]} events  The step's game events so far.
 * @param {Dice} dice  The `city` stream.
 * @returns {GameEvent[]}
 */
export function stepCity(state, events, dice) {
  let city = state.city ?? startCity(state.time, state.firstWeekday);
  const pushed = pushesFrom(events).filter((p) => !city.pushes.includes(p));
  if (pushed.length) city = { ...city, pushes: [...city.pushes, ...pushed] };
  const week = weekOf(state.time, state.firstWeekday);
  /** @type {GameEvent[]} */
  const out = [];
  if (week !== city.week) {
    const now = city.history[city.history.length - 1];
    const next = rollWeek(now, city.pushes, dice);
    let { history } = city;
    if (next.mood !== now.mood || next.reason !== now.reason) {
      history = [...history, { ...next, from: state.time }].slice(-rules().kept);
      out.push({ type: 'city', mood: next.mood, reason: next.reason, was: now.mood });
    }
    city = { ...city, week, history, pushes: [] };
  }
  state.city = city;
  return out;
}

/**
 * Whether the inn has heard the City is in a mood, or for a reason (D260, `needs: news`).
 * @param {{ city?: City, time: number }} state @param {string} word  A mood or a reason's id.
 */
export function heardIs(state, word) {
  const heard = heardMood(state);
  return heard.mood === word || heard.reason === word;
}

/** Every reason's id, for the content check. @returns {string[]} */
export const allReasons = () => MOODS.flatMap((m) => rules().reasons[m].map((/** @type {{ id: string }} */ r) => r.id));

/** A reason's name, a string key (D46), for the dev bench. @param {string} id */
export function reasonName(id) {
  for (const m of MOODS) {
    const r = rules().reasons[m].find((/** @type {{ id: string }} */ x) => x.id === id);
    if (r) return r.name;
  }
  return id;
}
