// @ts-check
// Who is in the inn (D242): the dice mock, the world sim's first deliverable (docs/ideas.md, "The first deliverable:
// who is in the inn") before the real sim exists. A few dice, rolled once for a whole day from sunrise to the next
// sunrise (D241), give a schedule of visits (who comes, when, and when they leave); who is in the inn at any moment
// is read from it.
//
// The people about (D254), tended at each sunrise as a fish pool is (D157, `tendPeople`): the locals, villagers and
//   townsfolk, about `LOCALS_SIZE` of them, who stay for years and move away for good (`LEAVE_ONE_IN`), each replaced
//   by a new local; and the travellers lodging at the inn, who arrive a few a day (`TRAVELLERS_A_DAY`), their group
//   by weights that follow the season (`ARRIVAL_WEIGHTS`, `ARRIVAL_SEASONS`, `CARAVAN`), lodge a rolled number of
//   nights (`LODGING`) and go home, where they may be remembered and come back (`RETURN_ONE_IN`). A new face gets the
//   next number, never one used before (`guest/61`…).
// Who walks in on a day: every traveller lodging, each local by their kind's chance (`WALK_IN`), plus the named
//   regulars, each by their own chance (`REGULARS`).
// When: a d12 on `ARRIVALS` for the part of the day they walk in, then a minute in that part.
// How long: a d4 parts of the day; whoever stays past the night leaves at dawn, so the inn is empty at sunrise.
// Who: a guest is rebuilt from the game's seed and their number (`rollNpc`, people.js), with the group the pool
//   keeps for them (a face's group is chosen as they arrive, so it is stored, not rolled).
//
// What changes about a person is remembered (D243): a guest is rebuilt from the seed whenever needed, so a small
// record per person (`Memory`) keeps what the seed can't: how often they came, when last, the mood they were last
// in, and their standing with the player once something moves it. A guest's mood is rolled afresh for each visit;
// a named person keeps their file's. Memories are kept for the faces in the pool, those gone home, the named people,
// and anyone whose standing moved; the rest are forgotten at sunrise (`forget`), so the save stays bounded.
//
// In the game (D248): `stepInn` tends the pool and rolls the day in `stepTime` (passage.js) as a step crosses
// sunrise, from the `inn` stream, and keeps them and the memories in `state.inn`; a new game (and an old save,
// migrated) rolls the day it starts in, so the inn is never empty for want of a sunrise. The page lists who is in
// now (`src/ui/panels.js`, `guestsPane`) at the inn's big table (D253). The art sheet still shows the mock day by
// day ("The inn, day by day").
//
// Trap: A day here starts at sunrise, not midnight (D241). The hours before dawn belong to the day before, so
//   the schedule for a moment before sunrise is the previous day's (`dayParts` steps back a day for it).
// Trap: Draw only from the `inn` stream here, and only when a day is rolled (D4, D53): the save holds its
//   position, and a roll from any other stream would shift that stream's dice.
// Trap: A guest's group comes from the pool (`Face.group`, `Visit.group`), not from their seed (D254): a face that
//   arrived as a dwarf would roll as anyone without it. Pass it to `rollNpc` (`guestNpc` does).

import { content } from '../generated/content.js';
import { clock } from './time.js';
import { deriveSeed } from '../rng.js';
import { namedNpc, rolledGroup, rollNpc } from './people.js';

/** @typedef {import('./time.js').PartOfDay} PartOfDay */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./people.js').Npc} Npc */
/** @typedef {import('./people.js').Group} Group */
/**
 * @typedef {Object} Visit  One person's stay, in game minutes; `leave` not included.
 * @property {string} [id]  A named person (content/people/).
 * @property {number} [guest]  A guest from outside: their number among the game's faces (D254).
 * @property {Group} [group]  A guest's group, as the pool keeps it (D254); a day rolled before the pool has none, and
 *   those guests (1 to 60) roll it from their seed, as they always did.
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
 * @typedef {Object} Face  Someone from outside who is about (D254), by their number.
 * @property {number} n
 * @property {Group} group
 * @property {number} since  When they came, in game minutes: the sunrise they joined the pool at.
 * @property {number} [nights]  A traveller's: how many nights they lodge; they go home at the sunrise that many days
 *   after `since`. A local has none.
 *
 * @typedef {Object} Away  A traveller gone home, who may come back (D254).
 * @property {number} n
 * @property {Group} group
 * @property {number} left  The sunrise they left at.
 *
 * @typedef {Object} Folk  The people about (D254): the locals and the travellers lodging, who has gone home and may
 *   return, and the number the next new face gets.
 * @property {Face[]} faces  In the order they came, locals and lodgers together.
 * @property {Away[]} away  In the order they left; at most `AWAY_KEPT`, the oldest forgotten.
 * @property {number} next
 *
 * @typedef {{ day: InnDay, memories: Memories, folk: Folk }} Inn  What the save keeps of the inn (D248, D254):
 *   today's schedule, what is remembered of everyone who has come, and the people about.
 */

const DAY = 24 * 60;

/**
 * How many locals (villagers and townsfolk) are about (D254): one who moves away is replaced by a newcomer at the
 * next sunrise. The first sixty faces held about this many locals (`GUEST_GROUPS`: 5 in 12). Claude's guess.
 * @knob
 */
export const LOCALS_SIZE = 25;

/**
 * At each sunrise, one in how many locals moves away, for good (D254): they live here, so about one in nine a year
 * (a year is 112 days), "a few a year" from twenty-five. As built and kept (the owner, 2026-12-16).
 * @type {Record<'villagers' | 'townsfolk', number>}
 * @knob
 */
export const LEAVE_ONE_IN = { villagers: 1000, townsfolk: 1000 };

/**
 * Who a newcomer among the locals is, weighted (D254), before the season's multipliers (`ARRIVAL_SEASONS`): about
 * three villagers to one townsperson, as the pool settled when built. Claude's guess.
 * @type {Record<'villagers' | 'townsfolk', number>}
 * @knob
 */
export const LOCAL_WEIGHTS = { villagers: 3, townsfolk: 1 };

/**
 * How many travellers arrive at a sunrise (D254): a d4 less one, so 0 to 3, 1.5 on average. With their nights
 * (`LODGING`, about 3.3 on average) about five lodge at once, and with the locals' drop-ins the inn sees about six to
 * ten guests a day (the owner, 2026-12-16; measured, docs/history.md). Claude's guess.
 * @knob
 */
export const TRAVELLERS_A_DAY = [0, 3];

/**
 * How many nights a traveller lodges, the fewest and the most, rolled as they arrive (D254); they are in the inn
 * every day of it. Claude's guesses from the coordinator's suggestion of 2026-12-16.
 * @type {Record<'settlers' | 'city' | 'kingdom' | 'wildlands' | 'dwarves', [number, number]>}
 * @knob
 */
export const LODGING = {
  // On their way to the new fields or back, resting a few days.
  settlers: [2, 6],
  // Traders: a market day or two and the haggling around it.
  city: [2, 5],
  // A patrol or a tax round passing through.
  kingdom: [1, 3],
  // The long road (twenty days): a good rest before going on.
  wildlands: [2, 6],
  // The caravan's notes: two nights on the way out, one on the way back.
  dwarves: [1, 3],
};

/**
 * When the dwarves' caravan is about (D254): the days of a season, early spring as the roads dry and late autumn
 * before the snow (the owner, 2026-12-16). Claude's guess at the days.
 * @type {Record<string, [number, number]>}
 * @knob
 */
export const CARAVAN = { spring: [1, 14], autumn: [15, 28] };

/**
 * Who a traveller arriving is, by group, weighted (D254), before the season's multipliers. Claude's guess.
 * @type {Record<'settlers' | 'city' | 'kingdom' | 'wildlands' | 'dwarves', number>}
 * @knob
 */
export const ARRIVAL_WEIGHTS = {
  settlers: 14,
  city: 28,
  kingdom: 24,
  wildlands: 27,
  // Rare out of the caravan's time, one now and then; `CARAVAN_DRAW` times as many in it.
  dwarves: 4,
};

/**
 * The season's multipliers on the arrival weights (D254): the Kingdom's tax collectors come in spring and autumn, and
 * more villagers settle at the autumn gathering (the owner, 2026-12-16). Claude's guess at how much.
 * @type {Partial<Record<Group, Record<string, number>>>}
 * @knob
 */
export const ARRIVAL_SEASONS = { kingdom: { spring: 2, autumn: 2 }, villagers: { autumn: 3 } };

/**
 * How many times the dwarves' arrival weight is while the caravan is about (`CARAVAN`, D254). Claude's guess: about
 * half of the travellers then.
 * @knob
 */
export const CARAVAN_DRAW = 24;

/**
 * One in how many travellers arriving of a group is a face already met, when someone of the group has gone home
 * (D254): the caravan's faces become familiar fastest. Locals who move away are gone for good. Claude's guess.
 * @type {Partial<Record<Group, number>>}
 * @knob
 */
export const RETURN_ONE_IN = { dwarves: 2, settlers: 3, city: 3, kingdom: 3, wildlands: 3 };

/**
 * How many travellers gone home are remembered, the latest (D254): an older one is gone for good, and so is what is
 * remembered of them unless their standing with the player moved. Keeps the save bounded. Claude's guess: about
 * one and a half go home a sunrise, so this is about the last season's.
 * @knob
 */
export const AWAY_KEPT = 60;

/**
 * In how many days of a hundred a local walks into the inn (D254): townsfolk often; villagers now and then, a day's
 * walk away. Travellers lodging are in every day. Claude's guess, kept (the owner, 2026-12-16).
 * @type {Record<'villagers' | 'townsfolk', number>}
 * @knob
 */
export const WALK_IN = { villagers: 8, townsfolk: 30 };

/**
 * How many times as often villagers walk in during autumn, the gathering (D254): the arrivals' multiplier alone
 * hardly moves who is in, since villagers stay for years. Claude's guess, kept (the owner, 2026-12-16).
 * @knob
 */
export const GATHERING = 2;

/** The groups who live by the lake: they leave by moving away, for good (D254). */
const LOCALS = new Set(['villagers', 'townsfolk']);

/** Whether a group lives by the lake (D254). @param {Group} group */
export const isLocal = (group) => LOCALS.has(group);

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
 * The day's schedule at the inn, rolled at the sunrise that `minutes` falls after (D241): the regulars by their
 * chances, then the people about in the order they came (D254): a traveller lodging every day, a local by their
 * kind's chance.
 * @param {number} minutes  Any moment of the day; the day starts at its sunrise.
 * @param {Dice} dice
 * @param {Folk} folk  The people about, tended for this day.
 * @returns {InnDay}
 */
export function rollInnDay(minutes, dice, folk) {
  const parts = dayParts(minutes);
  const c = clock(parts[0].from);
  /** @type {Visit[]} */
  const visits = [];
  for (const [id, oneIn] of Object.entries(REGULARS)) {
    if (dice.getRandomNumber(1, oneIn) === 1) visits.push({ id, ...rollStay(parts, dice) });
  }
  const { moods } = content.rules.personality;
  for (const { n, group } of folk.faces) {
    if (isLocal(group) && dice.getRandomNumber(1, 100) > walkIn(group, c.season)) continue;
    visits.push({ guest: n, group, ...rollStay(parts, dice), mood: moods[dice.getRandomNumber(0, moods.length - 1)] });
  }
  visits.sort((a, b) => a.arrive - b.arrive);
  return { from: parts[0].from, to: parts[parts.length - 1].to, visits };
}

/**
 * In how many days of a hundred someone of a group walks in, in a season (D254): a local by `WALK_IN`, a traveller
 * lodging always.
 * @param {Group} group @param {string} season
 */
export const walkIn = (group, season) =>
  isLocal(group) ? WALK_IN[/** @type {'villagers' | 'townsfolk'} */ (group)] * (group === 'villagers' && season === 'autumn' ? GATHERING : 1) : 100;

/** Whether the dwarves' caravan is about on a day (D254). @param {{ season: string, day: number }} c */
export const caravanAbout = (c) => {
  const days = CARAVAN[c.season];
  return !!days && c.day >= days[0] && c.day <= days[1];
};

/** A weight times the season's multiplier and the caravan's (D254). @param {Group} group @param {number} w @param {{ season: string, day: number }} c */
const seasoned = (group, w, c) => w * (ARRIVAL_SEASONS[group]?.[c.season] ?? 1) * (group === 'dwarves' && caravanAbout(c) ? CARAVAN_DRAW : 1);

/**
 * The travellers' arrival weights on a day (D254): `ARRIVAL_WEIGHTS` times the season's multipliers and the caravan's.
 * @param {{ season: string, day: number }} c  The day's clock.
 * @returns {[Group, number][]}
 */
export function arrivalWeights(c) {
  return /** @type {[Group, number][]} */ (Object.entries(ARRIVAL_WEIGHTS)).map(([group, w]) => [group, seasoned(group, w, c)]);
}

/**
 * The locals' newcomer weights on a day (D254): `LOCAL_WEIGHTS` times the season's multipliers (the gathering).
 * @param {{ season: string, day: number }} c
 * @returns {[Group, number][]}
 */
export function localWeights(c) {
  return /** @type {[Group, number][]} */ (Object.entries(LOCAL_WEIGHTS)).map(([group, w]) => [group, seasoned(group, w, c)]);
}

/** One of a weighted list, on whole-number weights. @param {[Group, number][]} list @param {Dice} dice */
function pickWeighted(list, dice) {
  let n = dice.getRandomNumber(1, list.reduce((sum, [, w]) => sum + w, 0));
  for (const [group, w] of list) if ((n -= w) <= 0) return group;
  return list[list.length - 1][0];
}

/** The game day a moment falls in, counted from midnight as the clock counts. @param {number} minutes */
const dayOf = (minutes) => Math.floor(minutes / DAY);

/** Whether a traveller's nights are over by the sunrise `now` (D254). @param {Face} face @param {number} now */
const lodged = (face, now) => face.nights !== undefined && dayOf(now) - dayOf(face.since) >= face.nights;

/**
 * The first people about (D254): faces 1 to `count`, each of the group their seed rolls (`rolledGroup`, the shares
 * of `GUEST_GROUPS`), as the fixed pool of sixty had them, so an old save's faces stay who they were. The locals among
 * them are the first locals; the travellers among them count as gone home before the game began, so they may come
 * back as anyone gone home. No dice drawn.
 * @param {number} seed  The game's.
 * @param {number} minutes  When the game (or the pool) starts; the locals count as come at that day's sunrise.
 * @param {number} [count]
 * @returns {Folk}
 */
export function firstFolk(seed, minutes, count = 60) {
  const since = dayParts(minutes)[0].from;
  /** @type {Face[]} */
  const faces = [];
  /** @type {Away[]} */
  const away = [];
  for (let n = 1; n <= count; n++) {
    const group = rolledGroup(guestSeed(seed, n));
    if (isLocal(group)) faces.push({ n, group, since });
    else away.push({ n, group, left: since - 1 });
  }
  return { faces, away: away.slice(Math.max(0, away.length - AWAY_KEPT)), next: count + 1 };
}

/**
 * The people about, tended at the sunrise `minutes` falls after (D254), as a fish pool is (D157). In turn: each local
 * may move away for good (`LEAVE_ONE_IN`); each traveller whose nights are over goes home (`LODGING`); newcomers
 * bring the locals back up to `LOCALS_SIZE` (`localWeights`); then 0 to 3 travellers arrive (`TRAVELLERS_A_DAY`),
 * each a group by the day's weights (`arrivalWeights`), one time in `RETURN_ONE_IN` a face of that group gone home
 * (not this morning) if there is one, else a new face with the next number, and each rolls their nights. Returns new
 * folk; the old are left as they were.
 * @param {Folk} folk
 * @param {number} minutes
 * @param {Dice} dice  The `inn` stream.
 * @returns {Folk}
 */
export function tendPeople(folk, minutes, dice) {
  const now = dayParts(minutes)[0].from;
  const c = clock(now);
  /** @type {Face[]} */
  const faces = [];
  const away = [...folk.away];
  for (const face of folk.faces) {
    if (isLocal(face.group)) {
      if (dice.getRandomNumber(1, LEAVE_ONE_IN[/** @type {'villagers' | 'townsfolk'} */ (face.group)]) !== 1) faces.push(face);
    } else if (lodged(face, now)) away.push({ n: face.n, group: face.group, left: now });
    else faces.push(face);
  }
  let next = folk.next;
  const locals = localWeights(c);
  for (let have = faces.filter((f) => isLocal(f.group)).length; have < LOCALS_SIZE; have++) {
    faces.push({ n: next++, group: pickWeighted(locals, dice), since: now });
  }
  const weights = arrivalWeights(c);
  const count = dice.getRandomNumber(TRAVELLERS_A_DAY[0], TRAVELLERS_A_DAY[1]);
  for (let i = 0; i < count; i++) {
    const group = pickWeighted(weights, dice);
    const home = away.filter((a) => a.group === group && a.left < now);
    const oneIn = RETURN_ONE_IN[group];
    let n;
    if (home.length && oneIn && dice.getRandomNumber(1, oneIn) === 1) {
      const back = home[dice.getRandomNumber(0, home.length - 1)];
      away.splice(away.indexOf(back), 1);
      n = back.n;
    } else n = next++;
    const [fewest, most] = LODGING[/** @type {keyof typeof LODGING} */ (group)];
    faces.push({ n, group, since: now, nights: dice.getRandomNumber(fewest, most) });
  }
  return { faces, away: away.slice(Math.max(0, away.length - AWAY_KEPT)), next };
}

/**
 * The memories worth keeping (D254): the named people's, the faces about's, those gone home's (they may come
 * back), and anyone's whose standing with the player has moved. Returns new memories.
 * @param {Memories} memories
 * @param {Folk} folk
 * @returns {Memories}
 */
export function forget(memories, folk) {
  const known = new Set([...folk.faces, ...folk.away].map((f) => `guest/${f.n}`));
  return Object.fromEntries(Object.entries(memories).filter(([key, m]) => !key.startsWith('guest/') || known.has(key) || m.standing));
}

/**
 * The inn as a game starts (D248): the first people about (D254), tended once so travellers may be lodging, and the
 * day the moment falls in, rolled at once, so the first day has guests too.
 * @param {number} seed  The game's.
 * @param {number} minutes
 * @param {Dice} dice  The `inn` stream.
 * @returns {Inn}
 */
export function startInn(seed, minutes, dice) {
  const folk = tendPeople(firstFolk(seed, minutes), minutes, dice);
  const day = rollInnDay(minutes, dice, folk);
  return { day, memories: remember({}, day), folk };
}

/**
 * A half-hour step's part (passage.js, D241): past a sunrise, the people about are tended and the day ahead is rolled
 * and remembered (D254), the memories no longer worth keeping forgotten. A step never crosses two sunrises, but a
 * state whose day is not today's (one from the dev bench) is caught up the same way, with one tending and one roll
 * for today (a traveller whose nights ran out meanwhile goes home then). Changes `state` in place.
 * @param {{ time: number, seed: number, inn?: Inn }} state
 * @param {Dice} dice  The `inn` stream.
 * @returns {boolean}  Whether a day was rolled.
 */
export function stepInn(state, dice) {
  if (state.inn && state.inn.day.from === dayParts(state.time)[0].from) return false;
  const folk = tendPeople(state.inn?.folk ?? firstFolk(state.seed, state.time), state.time, dice);
  const day = rollInnDay(state.time, dice, folk);
  state.inn = { day, memories: remember(forget(state.inn?.memories ?? {}, folk), day), folk };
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
  const npc = visit.id ? namedNpc(visit.id) : guestNpc(seed, /** @type {number} */ (visit.guest), visit.group);
  const memory = memories[memoryKey(visit)];
  const mood = memory?.mood ?? visit.mood;
  return { ...npc, ...(mood ? { mood } : {}), ...(memory ? { memory } : {}) };
}

/** A guest's seed: the game's and their number (D242). @param {number} seed @param {number} n */
const guestSeed = (seed, n) => deriveSeed(seed, `guest/${n}`);

/**
 * A guest from outside, whole (D242, D254): rebuilt from the game's seed and their number, of the group the pool
 * keeps for them. Without a group, the one their seed rolls (the first sixty faces' own).
 * @param {number} seed  The game's.
 * @param {number} n
 * @param {Group} [group]
 * @returns {Npc}
 */
export function guestNpc(seed, n, group) {
  return rollNpc(guestSeed(seed, n), group ? { group } : {});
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
