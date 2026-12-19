// @ts-check
// The moods of the places travellers come from: the City's (8.38, D260), the first simple form of news (docs/ideas.md,
// "News from the City"), and Ferrstad's, its sister (8.42, D263). Each is Calm, Tense, Celebrating or Grieving, with a
// reason (a royal wedding, war rumours with Ferrstad, a mine collapse…), from its own rules file
// (content/rules/<place>.json) and kept in the save under its own name (`state.city`, `state.ferrstad`). Rolled once a
// game week at the first step of a Monday (`weekOf`) on tabletop ranges (`week`): most faces keep the mood, so one
// lasts a few weeks; a mood that changes rolls a reason from its list, one that holds keeps its reason. Ferrstad's
// table keeps Tense longer (a dwarven grudge does not simply fade); the rest is the City's.
//
// What pushes a mood (`pushesFrom`, `sharedPushes`): the City's, the omens and the farms (a blood moon and a bad harvest
// towards Tense, a good harvest towards Calm, the green sun towards Celebrating); both, the other's turning for a
// reason they share (`shared`: the war and the tariffs), so either side turning Tense over one gives the other a chance
// of the same the next week. Nothing else pushes Ferrstad. A push waits for the next week's roll, where it may win
// (`chance`); a shared one is queued after both have rolled (`stepMoods`), so it waits a full week.
//
// The grain trade (8.45, D273): the Breadbasket's harvest (harvest.js's `breadbasketGrade`) moves the chance of tariff
// trouble at both places' weekly rolls (`grain`): a poor year turns some Calm faces Tense over the tariffs and weighs
// the tariffs up among the Tense reasons, an exceptional one weighs them down. Still a roll, never a push.
//
// The inn hears a mood late (`newsFor`): a traveller carries it as it was when they left home, so many days before
// they arrive (content/rules/homes.json's days: the City 4, Ferrstad 5, the forts 12). The City's news comes with
// anyone from within `reach`; Ferrstad's only with its own (`carriers`: the dwarves). The save keeps the last few moods
// (`City.history`) to look that up, and what the inn has heard (`City.heard`): the newest news any traveller has
// brought. What it changes is read elsewhere: who travels and how many (`travelMood`, `travelWeight`,
// `fewerTravellers`, read by inn.js's `tendPeople`), a City guest's mood as they walk in (`moodPull`, read by inn.js's
// `rollInnDay`), travellers' chatter by the news they carry (a chatter line's `city` and `reasons`, `ferrstad` and
// `ferrstadReasons`, crowd.js) and anyone's by what the inn has heard (`needs: news [ferrstad]`, docs/events.md).
//
// Trap: Draw only from the place's own stream here (`city`, `ferrstad`), and only in `stepCity` (D4, D53): `city` came
//   with save version 47 and `ferrstad` with 49, so an older save derives them in its migrations. What a mood does at
//   the inn draws nothing more from the `inn` stream: its weights and the one mood die it already rolls change, never
//   how many draws are made.
// Trap: Read a mood through `cityMood(state[, place])` (the true one) or `heardMood(state[, place])` (the inn's), never
//   `state.city` or `state.ferrstad` straight: a state from a test or an old save may have none yet, and then it is the
//   start's.

import { content } from '../generated/content.js';
import { breadbasketGrade } from './harvest.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {import('./harvest.js').Grade} Grade */
/**
 * @typedef {'calm' | 'tense' | 'celebrating' | 'grieving'} Mood
 * @typedef {'city' | 'ferrstad'} Place  A place with a mood: its rules file, its key in the save, its stream and its
 *   game event's type are all this name.
 * @typedef {{ mood: Mood, reason: string, from: number }} Spell  One of a place's moods and its reason, from a game
 *   minute until the next.
 * @typedef {{ mood: Mood, reason: string, left: number }} Heard  News as the inn has it: the place's mood when its
 *   bringer left home (`left`, a game minute).
 * @typedef {Heard & { from: string }} News  What a traveller carries (D260): a place's mood as it was when they left
 *   home, and which home (content/rules/homes.json), kept on their face in the people pool (inn.js's `Face.news` for
 *   the City, `Face.ferrstadNews` for Ferrstad).
 * @typedef {Object} City  A place's mood (D260, D263); the City's gave it its name.
 * @property {number} week  The game week last rolled for (`weekOf`).
 * @property {Spell[]} history  The latest moods, oldest first, at most `kept`; the last is the mood now. The first
 *   counts as having held since before the game began.
 * @property {string[]} pushes  Pushes waiting for the next week's roll, by id (the rules' `pushes`).
 * @property {Heard} heard  What the inn has heard: the newest news a traveller has brought.
 * @typedef {{ time: number, city?: City, ferrstad?: City }} Placed  A state, as far as the moods go.
 */

/** The moods, in the order the week's table reads its ranges. @type {Mood[]} */
export const MOODS = ['calm', 'tense', 'celebrating', 'grieving'];

/** The places with a mood (D263), in the order they are stepped. @type {Place[]} */
export const PLACES = ['city', 'ferrstad'];

const DAY = 24 * 60;

/** A place's rules (content/rules/<place>.json). @param {Place} [place] */
const rules = (place = 'city') => content.rules[place];

/** The field of a traveller's face that keeps their news of a place (inn.js's `Face`). @param {Place} [place] */
export const newsField = (place = 'city') => (place === 'city' ? 'news' : `${place}News`);

/**
 * The game week a moment falls in (D260): weeks start on Monday at midnight, by the game's rolled first weekday (D202).
 * @param {number} minutes @param {number} [firstWeekday]
 */
export const weekOf = (minutes, firstWeekday = 0) => Math.floor((Math.floor(minutes / DAY) + firstWeekday) / 7);

/**
 * A new game's mood of a place, or an old save's (D260, D263): the start's mood and reason (`start`), known to the
 * inn too, no die rolled; the first roll comes with the next week.
 * @param {number} time @param {number} [firstWeekday] @param {Place} [place]
 * @returns {City}
 */
export function startCity(time, firstWeekday = 0, place = 'city') {
  const { mood, reason } = rules(place).start;
  return { week: weekOf(time, firstWeekday), history: [{ mood, reason, from: time }], pushes: [], heard: { mood, reason, left: time } };
}

/** A state's mood of a place, or the start's if it has none. @param {Placed} state @param {Place} place */
const cityOf = (state, place) => state[place] ?? startCity(state.time, 0, place);

/**
 * A place's mood now, the true one (D260): what the inn may not have heard yet.
 * @param {Placed} state @param {Place} [place]
 * @returns {Spell}
 */
export function cityMood(state, place = 'city') {
  const { history } = cityOf(state, place);
  return history[history.length - 1];
}

/**
 * A place's mood as the inn has heard it (D260): the newest news a traveller has brought, the start's before any.
 * @param {Placed} state @param {Place} [place]
 * @returns {Heard}
 */
export function heardMood(state, place = 'city') {
  return cityOf(state, place).heard;
}

/**
 * A place's mood at a moment (D260): the latest spell begun by then; before the oldest kept, the oldest.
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
 * Whether travellers from a home carry a place's news (D260, D263): only its `carriers` if it names them (Ferrstad's,
 * the dwarves'), else anyone from within its `reach`.
 * @param {string} home @param {number} [ring] @param {Place} [place]
 */
export function carries(home, ring, place = 'city') {
  const r = rules(place);
  return r.carriers ? r.carriers.includes(home) : homeDays(home, ring) <= r.reach;
}

/**
 * What a traveller arriving carries (D260): a place's mood as it was when they left home, their home's days before
 * `arrive`; null from a home that carries none (`carries`).
 * @param {City} city @param {string} home @param {number} arrive @param {number} [ring] @param {Place} [place]
 * @returns {News | null}
 */
export function newsFor(city, home, arrive, ring, place = 'city') {
  if (!carries(home, ring, place)) return null;
  const left = arrive - Math.round(homeDays(home, ring) * DAY);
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
 * The mood that decides who sets out for the lake (D260, D263): a place's as it was when a traveller from it would
 * have left (homes.json's days for the place before `minutes`), the start's for a state without it.
 * @param {{ city?: City, ferrstad?: City }} state @param {number} minutes @param {Place} [place]
 * @returns {Mood}
 */
export function travelMood(state, minutes, place = 'city') {
  const city = state[place];
  return city ? moodAt(city, minutes - Math.round(homeDays(place) * DAY)).mood : rules(place).start.mood;
}

/**
 * A group's arrival weight by a place's mood (D260, D263, `travel`): times its multiplier, rounded to a whole number.
 * @param {string} group @param {number} weight @param {Mood} mood @param {Place} [place]
 */
export function travelWeight(group, weight, mood, place = 'city') {
  const m = rules(place).travel[mood]?.[group];
  return m === undefined ? weight : Math.round(weight * m);
}

/** How much off the d6 for travellers arriving, by the City's mood (D260, `fewer`). @param {Mood} mood @returns {number} */
export const fewerTravellers = (mood) => rules().fewer[mood] ?? 0;

/**
 * The extra mood a City guest may walk in with, by the news of the City they carry (D260, `pull`): the mood and how
 * many more chances of it on the inn's one mood die; null for none (a Calm City, a guest from elsewhere, no news).
 * @param {News | undefined} news
 * @returns {{ mood: string, weight: number } | null}
 */
export function moodPull(news) {
  if (!news || news.from !== 'city') return null;
  return rules().pull[news.mood] ?? null;
}

/**
 * The pushes from the world in a step's game events (D260): a blood moon or the green sun (`omen`, D211), and the
 * farms' grading (`harvest`, D259): at least the City's `harvest.bad` rings bad pushes `bad-harvest`, none bad
 * `good-harvest`. Only those a place has in its `pushes` (Ferrstad has none of them, D263).
 * @param {GameEvent[]} events @param {Place} [place]
 * @returns {string[]}
 */
export function pushesFrom(events, place = 'city') {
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
  const has = new Set(rules(place).pushes.map((/** @type {{ id: string }} */ p) => p.id));
  return pushes.filter((p) => has.has(p));
}

/**
 * The pushes a place gets from the other places' changes (D263): the other turning to a reason the two share
 * (`shared`, the war and the tariffs) pushes this one towards the same, the push's id being the reason's. Its own
 * reasons stay at home.
 * @param {GameEvent[]} events @param {Place} place
 * @returns {string[]}
 */
export function sharedPushes(events, place) {
  const shared = rules(place).shared ?? [];
  return events.filter((e) => e.type !== place && PLACES.includes(e.type) && shared.includes(e.reason)).map((e) => e.reason);
}

/**
 * A mood's reasons that the week's table may roll (D260): those not brought only by a push.
 * @param {Mood} mood @param {Place} [place]
 * @returns {string[]}
 */
export const rolledReasons = (mood, place = 'city') =>
  rules(place).reasons[mood].filter((/** @type {{ push?: boolean }} */ r) => !r.push).map((/** @type {{ id: string }} */ r) => r.id);

/**
 * A Tense reason's weight in the week's reason roll (8.45, D273, `grain.weight`): the tariffs' by the Breadbasket's
 * grade, every other's `others`.
 * @param {string} reason @param {Grade} grain @param {Place} [place]
 */
export function reasonWeight(reason, grain, place = 'city') {
  const g = rules(place).grain;
  return reason === g.reason ? g.weight[grain] : g.weight.others;
}

/**
 * Whether a d20 face on the Calm row turns Tense over the tariffs (8.45, D273, `grain.faces`): the row's highest Calm
 * faces, as many as the Breadbasket's grade gives.
 * @param {Mood} mood @param {number} face @param {Grade} grain @param {Place} [place]
 */
export function grainFace(mood, face, grain, place = 'city') {
  if (mood !== 'calm') return false;
  const calm = rules(place).week.calm.calm;
  return face <= calm && face > calm - rules(place).grain.faces[grain];
}

/**
 * The week's table (D260): a d20 face and the mood now as the mood next, on the ranges in the order of `MOODS`.
 * @param {Mood} mood @param {number} face  1 to 20. @param {Place} [place]
 * @returns {Mood}
 */
export function nextMood(mood, face, place = 'city') {
  const row = rules(place).week[mood];
  let n = face;
  for (const m of MOODS) if ((n -= row[m]) <= 0) return m;
  return mood;
}

/**
 * One week's roll (D260): the pushes waiting first, in the rules' order, a d20 each, the first on its `chance` or less
 * bringing its mood and reason; else a d20 on the week's table, a changed mood rolling a reason from its list, a kept
 * one keeping its reason. The Breadbasket's grade (8.45, D273) may turn a Calm face Tense over the tariffs
 * (`grainFace`), and weighs the tariffs among the Tense reasons (`reasonWeight`); other moods' reasons are even.
 * @param {Spell} now @param {string[]} pushes @param {Dice} dice  The place's stream. @param {Place} [place]
 * @param {Grade} [grain]  The Breadbasket's grade, good if not given.
 * @returns {{ mood: Mood, reason: string }}
 */
export function rollWeek(now, pushes, dice, place = 'city', grain = 'good') {
  for (const push of rules(place).pushes) {
    if (!pushes.includes(push.id)) continue;
    if (dice.roll20() <= push.chance) return { mood: push.mood, reason: push.reason };
  }
  const face = dice.roll20();
  if (grainFace(now.mood, face, grain, place)) return { mood: 'tense', reason: rules(place).grain.reason };
  const mood = nextMood(now.mood, face, place);
  if (mood === now.mood) return { mood, reason: now.reason };
  const reasons = rolledReasons(mood, place);
  const weights = reasons.map((r) => (mood === 'tense' ? reasonWeight(r, grain, place) : 1));
  let n = dice.getRandomNumber(1, weights.reduce((a, b) => a + b, 0));
  return { mood, reason: reasons.find((_, i) => (n -= weights[i]) <= 0) ?? reasons[0] };
}

/**
 * Pushes queued for a place's next roll, each once. Returns a new City, or the same if nothing is new.
 * @param {City} city @param {string[]} pushes
 * @returns {City}
 */
const queue = (city, pushes) => {
  const fresh = pushes.filter((p, i) => !city.pushes.includes(p) && pushes.indexOf(p) === i);
  return fresh.length ? { ...city, pushes: [...city.pushes, ...fresh] } : city;
};

/**
 * A half-hour step of one place's mood (D260), after the omens and the harvest: the pushes in the step's events wait,
 * and at the first step of a new week the mood is rolled (`rollWeek`); a change is a game event of the place's name
 * (`city`, `ferrstad`) that logs nothing. Changes `state` in place.
 * @param {{ time: number, firstWeekday?: number, city?: City, ferrstad?: City, harvest?: import('./harvest.js').Harvest }} state
 * @param {GameEvent[]} events  The step's game events so far.
 * @param {Dice} dice  The place's stream.
 * @param {Place} [place]
 * @returns {GameEvent[]}
 */
export function stepCity(state, events, dice, place = 'city') {
  let city = queue(state[place] ?? startCity(state.time, state.firstWeekday, place), pushesFrom(events, place));
  const week = weekOf(state.time, state.firstWeekday);
  /** @type {GameEvent[]} */
  const out = [];
  if (week !== city.week) {
    const now = city.history[city.history.length - 1];
    const next = rollWeek(now, city.pushes, dice, place, breadbasketGrade(state));
    let { history } = city;
    if (next.mood !== now.mood || next.reason !== now.reason) {
      history = [...history, { ...next, from: state.time }].slice(-rules(place).kept);
      out.push({ type: place, mood: next.mood, reason: next.reason, was: now.mood });
    }
    city = { ...city, week, history, pushes: [] };
  }
  state[place] = city;
  return out;
}

/**
 * A half-hour step of every place's mood (D263): each stepped in turn on its own stream (`stepCity`), then each
 * place's change for a reason they share queued as a push for the others' next week (`sharedPushes`), after the
 * rolls, so it never counts in the week it came. Changes `state` in place.
 * @param {{ time: number, firstWeekday?: number, city?: City, ferrstad?: City, harvest?: import('./harvest.js').Harvest }} state
 * @param {GameEvent[]} events  The step's game events so far.
 * @param {Partial<Record<Place, Dice>>} dice  Each place's stream; a place without one is not stepped.
 * @returns {GameEvent[]}
 */
export function stepMoods(state, events, dice) {
  /** @type {GameEvent[]} */
  const out = [];
  for (const place of PLACES) {
    const d = dice[place];
    if (d) out.push(...stepCity(state, events, d, place));
  }
  for (const place of PLACES) {
    const city = state[place];
    if (city) state[place] = queue(city, sharedPushes(out, place));
  }
  return out;
}

/**
 * Whether the inn has heard a place is in a mood, or for a reason (D260, `needs: news [ferrstad]`).
 * @param {Placed} state @param {string} word  A mood or a reason's id. @param {Place} [place]
 */
export function heardIs(state, word, place = 'city') {
  const heard = heardMood(state, place);
  return heard.mood === word || heard.reason === word;
}

/** Every reason's id of a place, for the content check. @param {Place} [place] @returns {string[]} */
export const allReasons = (place = 'city') => MOODS.flatMap((m) => rules(place).reasons[m].map((/** @type {{ id: string }} */ r) => r.id));

/** A reason's name, a string key (D46), for the dev bench. @param {string} id @param {Place} [place] */
export function reasonName(id, place = 'city') {
  for (const m of MOODS) {
    const r = rules(place).reasons[m].find((/** @type {{ id: string }} */ x) => x.id === id);
    if (r) return r.name;
  }
  return id;
}

/** Ferrstad's mood now, the true one (D263). @param {Placed} state */
export const ferrstadMood = (state) => cityMood(state, 'ferrstad');

/** Ferrstad's mood as the inn has heard it from dwarf travellers (D263). @param {Placed} state */
export const heardFerrstad = (state) => heardMood(state, 'ferrstad');
