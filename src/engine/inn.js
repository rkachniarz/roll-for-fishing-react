// @ts-check
// Who is in the inn (D242): the dice mock, the world sim's first deliverable (docs/ideas.md, "The first deliverable:
// who is in the inn") before the real sim exists. A few dice, rolled once for a whole day from sunrise to the next
// sunrise (D241), give a schedule of visits (who comes, when, and when they leave); who is in the inn at any moment
// is read from it.
//
//   How many: a d4 guests from outside, plus the named regulars, each by their own chance (`REGULARS`).
//   When: a d12 on `ARRIVALS` for the part of the day they walk in, then a minute in that part.
//   How long: a d4 parts of the day; whoever stays past the night leaves at dawn, so the inn is empty at sunrise.
//   Who: a guest is one of a pool of `GUEST_POOL` faces from the game's seed (`rollNpc`, people.js), so faces come
//   again and grow familiar (docs/ideas.md, "Named or generated"); never the same one twice in a day.
//
// What changes about a person is remembered (D243): a guest is rebuilt from the seed whenever needed, so a small
// record per person (`Memory`) keeps what the seed can't: how often they came, when last, the mood they were last
// in, and their standing with the player once something moves it. A guest's mood is rolled afresh for each visit;
// a named person keeps their file's. At most `GUEST_POOL` guests and the named people, so it never grows past that.
//
// In the game (D248): `stepInn` rolls the day in `stepTime` (passage.js) as a step crosses sunrise, from the `inn`
// stream, and keeps it and the memories in `state.inn`; a new game (and an old save, migrated) rolls the day it
// starts in, so the inn is never empty for want of a sunrise. The page lists who is in now (`src/ui/panels.js`,
// `guestsPane`), opened from the inn's slate. The art sheet still shows the mock day by day ("The inn, day by day").
//
// Trap: A day here starts at sunrise, not midnight (D241). The hours before dawn belong to the day before, so
//   the schedule for a moment before sunrise is the previous day's (`dayParts` steps back a day for it).
// Trap: Draw only from the `inn` stream here, and only when a day is rolled (D4, D53): the save holds its
//   position, and a roll from any other stream would shift that stream's dice.

import { content } from '../generated/content.js';
import { clock } from './time.js';
import { deriveSeed } from '../rng.js';
import { namedNpc, rollNpc } from './people.js';

/** @typedef {import('./time.js').PartOfDay} PartOfDay */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./people.js').Npc} Npc */
/**
 * @typedef {Object} Visit  One person's stay, in game minutes; `leave` not included.
 * @property {string} [id]  A named person (content/people/).
 * @property {number} [guest]  A guest from outside: their number in the game's pool of faces.
 * @property {string} [mood]  A guest's mood as they walk in, rolled for this visit (D243).
 * @property {number} arrive
 * @property {number} leave
 *
 * @typedef {{ from: number, to: number, visits: Visit[] }} InnDay  From a sunrise to the next.
 * @typedef {{ part: PartOfDay, from: number, to: number }} Stretch
 *
 * @typedef {Object} Memory  What the seed can't give back about a person who has come (D243): plain numbers and
 *   ids, to be kept in the save.
 * @property {number} visits  How many visits, counted when each day is rolled.
 * @property {number} first  When the first visit began, in game minutes.
 * @property {number} last  When the latest visit ends.
 * @property {string} [mood]  The mood they were last in; changes during a visit go here.
 * @property {string} [standing]  Their standing with the player (content/rules/standings.json), once something
 *   moves it; until then the player's starting standing.
 *
 * @typedef {Record<string, Memory>} Memories  By `memoryKey`: a named person's id, or `guest/<n>`.
 *
 * @typedef {{ day: InnDay, memories: Memories }} Inn  What the save keeps of the inn (D248): today's schedule and
 *   what is remembered of everyone who has come.
 */

const DAY = 24 * 60;

/**
 * How many different guests from outside a game has: each guest is one of these, so faces come again. Claude's
 * guess, to tune once the real sim says who is about.
 * @knob
 */
export const GUEST_POOL = 60;

/**
 * The named people who come to the inn by the mock, and one day in how many each comes: the Onion Grandma every day
 * (docs/ideas.md, "The named people"). The innkeeper is left out (the innkeeper is the inn), and so are the people whose own
 * events bring them (the gourmet, the scholar, the junk collector) until those events read the inn list. Claude's
 * guess.
 * @type {Record<string, number>}
 * @knob
 */
export const REGULARS = { 'onion-grandma': 1, drunk: 1, alchemist: 6, 'scrap-dealer': 6 };

/**
 * When someone walks in, on a d12: the evening busiest, a few at night (the owner's example: in at Night, out at
 * Dawn), hardly anyone at dawn. Claude's guess.
 * @type {PartOfDay[]}
 * @knob
 */
export const ARRIVALS = ['dawn', 'morning', 'morning', 'noon', 'afternoon', 'afternoon', 'sunset', 'evening', 'evening', 'evening', 'night', 'night'];

/**
 * The parts of the day from the sunrise `minutes` falls after to the next, as stretches of game minutes, with the
 * same edges as `partOfDay` (time.js): dawn's second hour, morning, noon, afternoon, sunset, evening, night, and the
 * next dawn's first hour. Each stretch starts on the first whole minute that `clock` calls by its name.
 * @param {number} minutes
 * @returns {Stretch[]}
 */
export function dayParts(minutes) {
  let c = clock(minutes);
  let start = c.dayIndex * DAY;
  if (minutes < start + Math.ceil(c.sun.rise * 60)) {
    start -= DAY;
    c = clock(start);
  }
  const next = clock(start + DAY);
  const at = (/** @type {number} */ base, /** @type {number} */ h) => base + Math.ceil(h * 60);
  const edges = [
    at(start, c.sun.rise),
    at(start, c.sun.rise + 1),
    at(start, 11),
    at(start, 13),
    at(start, c.sun.set - 1),
    at(start, c.sun.set + 1),
    Math.min(at(start, c.sun.set + 3), start + DAY),
    at(start + DAY, next.sun.rise - 1),
    at(start + DAY, next.sun.rise),
  ];
  /** @type {PartOfDay[]} */
  const names = ['dawn', 'morning', 'noon', 'afternoon', 'sunset', 'evening', 'night', 'dawn'];
  return names.map((part, i) => ({ part, from: edges[i], to: edges[i + 1] }));
}

/**
 * A minute in a stretch.
 * @param {Stretch} s @param {Dice} dice
 */
const minuteIn = (s, dice) => dice.getRandomNumber(s.from, s.to - 1);

/**
 * One visit: in at a part of the day off the d12, out a d4 parts later, at dawn at the latest.
 * @param {Stretch[]} parts @param {Dice} dice
 */
function rollStay(parts, dice) {
  const part = ARRIVALS[dice.roll12() - 1];
  // The first stretch with that name: arrivals at dawn come at this sunrise, not the next.
  const i = parts.findIndex((s) => s.part === part);
  const out = Math.min(i + dice.roll4(), parts.length - 1);
  return { arrive: minuteIn(parts[i], dice), leave: minuteIn(parts[out], dice) };
}

/**
 * The day's schedule at the inn, rolled at the sunrise that `minutes` falls after (D241).
 * @param {number} minutes  Any moment of the day; the day starts at its sunrise.
 * @param {Dice} dice
 * @returns {InnDay}
 */
export function rollInnDay(minutes, dice) {
  const parts = dayParts(minutes);
  /** @type {Visit[]} */
  const visits = [];
  for (const [id, oneIn] of Object.entries(REGULARS)) {
    if (dice.getRandomNumber(1, oneIn) === 1) visits.push({ id, ...rollStay(parts, dice) });
  }
  const count = dice.roll4();
  const seen = new Set();
  while (seen.size < count) {
    const guest = dice.getRandomNumber(1, GUEST_POOL);
    if (seen.has(guest)) continue;
    seen.add(guest);
    const { moods } = content.rules.personality;
    visits.push({ guest, ...rollStay(parts, dice), mood: moods[dice.getRandomNumber(0, moods.length - 1)] });
  }
  visits.sort((a, b) => a.arrive - b.arrive);
  return { from: parts[0].from, to: parts[parts.length - 1].to, visits };
}

/**
 * The inn as a game starts (D248): the day the moment falls in, rolled at once, so the first day has guests too.
 * @param {number} minutes
 * @param {Dice} dice  The `inn` stream.
 * @returns {Inn}
 */
export function startInn(minutes, dice) {
  const day = rollInnDay(minutes, dice);
  return { day, memories: remember({}, day) };
}

/**
 * A half-hour step's part (passage.js, D241): past a sunrise, the day ahead is rolled and remembered. A step never
 * crosses two sunrises, but a state whose day is not today's (one from the dev bench) is caught up the same way, with
 * one roll for today. Changes `state` in place.
 * @param {{ time: number, inn?: Inn }} state
 * @param {Dice} dice  The `inn` stream.
 * @returns {boolean}  Whether a day was rolled.
 */
export function stepInn(state, dice) {
  if (state.inn && state.inn.day.from === dayParts(state.time)[0].from) return false;
  const day = rollInnDay(state.time, dice);
  state.inn = { day, memories: remember(state.inn?.memories ?? {}, day) };
  return true;
}

/**
 * Who is in the inn at a moment of the day.
 * @param {InnDay} day
 * @param {number} minutes
 */
export function inTheInn(day, minutes) {
  return day.visits.filter((v) => v.arrive <= minutes && minutes < v.leave);
}

/** Whose memory a visit is: a named person's id, or `guest/<n>`. @param {Visit} visit */
export const memoryKey = (visit) => visit.id ?? `guest/${visit.guest}`;

/**
 * The person a visit is: a named person from their file, a guest from the game's seed and their number, with what
 * is remembered of them over the roll (D243): the mood they were last in, else the one they walked in with.
 * @param {number} seed  The game's.
 * @param {Visit} visit
 * @param {Memories} [memories]
 * @returns {Npc & { memory?: Memory }}
 */
export function visitor(seed, visit, memories = {}) {
  const npc = visit.id ? namedNpc(visit.id) : rollNpc(deriveSeed(seed, `guest/${visit.guest}`));
  const memory = memories[memoryKey(visit)];
  const mood = memory?.mood ?? visit.mood;
  return { ...npc, ...(mood ? { mood } : {}), ...(memory ? { memory } : {}) };
}

/**
 * The memories after a day is rolled (D243): each visitor's count goes up, and a guest's mood is the one they walk
 * in with. Returns new memories; the old are left as they were.
 * @param {Memories} memories
 * @param {InnDay} day
 * @returns {Memories}
 */
export function remember(memories, day) {
  const next = { ...memories };
  for (const v of day.visits) {
    const key = memoryKey(v);
    const m = next[key];
    const mood = v.mood ?? m?.mood;
    next[key] = {
      visits: (m?.visits ?? 0) + 1,
      first: m?.first ?? v.arrive,
      last: v.leave,
      ...(mood ? { mood } : {}),
      ...(m?.standing ? { standing: m.standing } : {}),
    };
  }
  return next;
}

/**
 * A change to someone who has come (D243), such as a mood moved by an event, or their standing with the player.
 * Returns new memories; someone never seen is left alone.
 * @param {Memories} memories
 * @param {string} key  `memoryKey`.
 * @param {{ mood?: string, standing?: string }} change
 * @returns {Memories}
 */
export function changeMemory(memories, key, change) {
  if (!memories[key]) return memories;
  return { ...memories, [key]: { ...memories[key], ...change } };
}

/**
 * A person's standing with the player: what moved it, else where the player starts with everyone (Neutral, the
 * owner, 2026-12-11). Their group's standing and their own nudge (docs/ideas.md, "Them and the player") come later.
 * @param {Memory} [memory]
 */
export function standingWithPlayer(memory) {
  return memory?.standing ?? content.rules.standings.player;
}
