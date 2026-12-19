// @ts-check
// Who is in the inn (D242): the dice mock, the world sim's first deliverable (docs/ideas.md, "The first deliverable:
// who is in the inn") before the real sim exists. A few dice, rolled once for a whole day from sunrise to the next
// sunrise (D241), give a schedule of visits (who comes, when, and when they leave); who is in the inn at any moment
// is read from it.
//
// The people about (D254), tended at each sunrise as a fish pool is (D157, `tendPeople`): the locals, villagers and
//   townsfolk, about `LOCALS_SIZE` of them, who stay for years and move away for good (`LEAVE_ONE_IN`), each replaced
//   by a new local; and the travellers lodging at the inn, who arrive about one a day (`TRAVELLERS_A_DAY`, more on the
//   Kingdom's tax rounds, `TAX_ROUNDS`), their group by weights (`ARRIVAL_WEIGHTS`), lodge a rolled number of nights
//   (`LODGING`) and go home, where they may be remembered and come back (`RETURN_ONE_IN`). A new face gets the next
//   number, never one used before (`guest/61`…).
// The dwarves' caravan (D254, D272, `folk.caravan`, `folk.crew`): its journey is a sim of its own (caravan.js, the
//   save's `caravan`); here, the morning it arrives in town, the caravan master and his child (named people,
//   `CARAVAN_PEOPLE`, content/people/) and its hands lodge its nights, a third of the hands at the carts each night in
//   shifts (`Face.watch`), a hurt dwarf from the first leg staying until it comes back (`tendCaravan`). Most hands come
//   again (`CARAVAN_FAMILIAR`); they are kept in `folk.crew`, never in `away`. In autumn the grain trader (D273,
//   `GRAIN_TRADER`) lodges from its planned return night until it leaves for home.
// Who walks in on a day: every traveller lodging, each local by their kind's chance (`WALK_IN`), plus the named
//   regulars, each by their own chance (`REGULARS`); the Drunk at his own hours, late in the day (`REGULAR_HOURS`, 8.34).
// When: a local or a regular: a d12 on `ARRIVALS` for the part of the day they walk in, then a minute in that part;
//   a d4 parts of the day, out by the next dawn at the latest. A traveller lodging: back in from the day on a d6 of
//   `LODGERS_BACK`, before the evening, and in through supper and the night, out in the dawn's first hour (D254), so
//   the stew's supper sees them (D255). Either way the inn is empty at sunrise.
// Who: a guest is rebuilt from the game's seed and their number (`rollNpc`, people.js), with the group the pool
//   keeps for them (a face's group is chosen as they arrive, so it is stored, not rolled).
// The City's mood (8.38, D260, city.js): a traveller arriving carries the City's mood as it was when they left home
//   (`carryNews`, kept on their face as `news`), and the inn hears the newest of it (`hear`, in `stepInn`); the mood
//   as City travellers would have set out decides who travels (`arrivalWeights`) and how many (`tendPeople`), and a
//   City guest's news pulls the mood they walk in with (`rollInnDay`). None of it draws more from the `inn` stream.
//   Ferrstad's mood (8.42, D263) the same way, with only the dwarves carrying it (`Face.ferrstadNews`) and moving
//   only how many dwarves travel alone (`arrivalWeights`).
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
// Trap: The caravan's dwarves are kept in `folk.crew` and never go into `away` (D254): `forget` keeps their memories
//   through `crewNumbers`, and an off-season dwarf drawn from `away` is never one of them. The master and his child
//   are named people, so they are not faces: they lodge through `folk.caravan.named`, and their memories are kept by
//   their ids as any named person's.

import { content } from '../generated/content.js';
import { clock } from './time.js';
import { deriveSeed } from '../rng.js';
import { namedNpc, rolledGroup, rollNpc } from './people.js';
import { PLACES, fewerTravellers, hear, moodPull, newsField, newsFor, travelMood, travelWeight } from './city.js';
import { caravanAbout, traderWaits } from './caravan.js';

/** @typedef {import('./time.js').PartOfDay} PartOfDay */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {import('./people.js').Npc} Npc */
/** @typedef {import('./people.js').Group} Group */
/** @typedef {import('./city.js').Mood} CityMood */
/** @typedef {import('./city.js').News} News */
/**
 * @typedef {Object} Visit  One person's stay, in game minutes; `leave` not included.
 * @property {string} [id]  A named person (content/people/).
 * @property {number} [guest]  A guest from outside: their number among the game's faces (D254).
 * @property {Group} [group]  A guest's group, as the pool keeps it (D254); a day rolled before the pool has none, and
 *   those guests (1 to 60) roll it from their seed, as they always did.
 * @property {boolean} [lodging]  A traveller lodging: in through supper and the night (D254).
 * @property {boolean} [first]  A lodger's first day of their stay: the day they bring something for the stew (D255).
 * @property {boolean} [caravan]  One of the dwarves' caravan, the master and his child too (D272): they bring nothing
 *   to the stew themselves; the caravan brings for them (caravan.js's `bringsAt`).
 * @property {string} [mood]  A guest's mood as they walk in, rolled for this visit (D243).
 * @property {boolean} [listed]  A named person whose own events bring them, on the list while their figure stands
 *   (8.34, `whoIsIn` in crowd.js); never in a rolled day.
 * @property {number} arrive
 * @property {number} leave
 *
 * @typedef {{ from: number, to: number, visits: Visit[], feel?: Record<string, 'warm' | 'cool'> }} InnDay  From a
 *   sunrise to the next. `feel`: the pairs of groups warm or cool as the day was rolled (D261, standings.js's
 *   `feelings`), which its seating reads; a day without it seats as if every pair were neutral.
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
 * @property {number} [fed]  Hearty bowls with the player's fish eaten since their standing last moved (8.37, D258).
 *
 * @typedef {Record<string, Memory>} Memories  By `memoryKey`: a named person's id, or `guest/<n>`.
 *
 * @typedef {Object} Face  Someone from outside who is about (D254), by their number.
 * @property {number} n
 * @property {Group} group
 * @property {number} since  When they came, in game minutes: the sunrise they joined the pool at.
 * @property {number} [nights]  A traveller's: how many nights they lodge; they go home at the sunrise that many days
 *   after `since`. A local has none.
 * @property {boolean} [caravan]  One of the dwarves' caravan (D254): kept in `crew`, not sent to `away` as they go.
 * @property {number[]} [watch]  A caravan hand's nights at the carts (D272), by day index: no visit to the inn then.
 * @property {News} [news]  A traveller's news of the City (8.38, D260): its mood as it was when they left home, set
 *   at the sunrise they arrive (`carryNews`); none from beyond the news's reach, nor for a local.
 * @property {News} [ferrstadNews]  A dwarf's news of Ferrstad (8.42, D263), the same way; only Ferrstad's own carry it.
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
 * @property {Caravan} [caravan]  The dwarves' caravan this season, once rolled.
 * @property {Crew} [crew]  The caravan's faces, once it has first come.
 *
 * @typedef {Object} Caravan  This season's caravan at the inn (D254, D272); its journey is the save's `caravan`
 *   (caravan.js).
 * @property {number} year
 * @property {string} season
 * @property {number[]} members  The hands who came on the way out, by number (the master and his child always come).
 * @property {('out' | 'back')[]} lodged  The stays it has begun.
 * @property {boolean} [homeward]  On its way home from the City: its hands carry no news of home (`carryNews`).
 * @property {number} [hurt]  A hand hurt on the first leg, healing at the inn until it comes back.
 * @property {{ since: number, nights: number }} [named]  The master and his child, while they lodge.
 * @property {number} [trader]  The sunrise the grain trader came, while they wait for it (D273).
 *
 * @typedef {Object} Crew  The caravan's hands, who come again from caravan to caravan (D254).
 * @property {number[]} hands  The dwarves who have travelled with it, the latest `CREW_KEPT`.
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
 * How many travellers arrive at a sunrise, on a d6, by season (D254): most days none or one, now and then two, about
 * 0.83 a day; winter quieter, half a day, with the roads bad. With their nights (`LODGING`, about 3.3 on average) and
 * the locals' drop-ins about four guests are in at supper on a normal evening and about six come a day over the year
 * (the owner, 2026-12-16; measured, docs/history.md). The tax rounds (`TAX_ROUNDS`) and the caravan (caravan.js)
 * come on top. Claude's guess.
 * @type {Record<string, number[]>}
 * @knob
 */
export const TRAVELLERS_A_DAY = { spring: [0, 0, 1, 1, 1, 2], summer: [0, 0, 1, 1, 1, 2], autumn: [0, 0, 1, 1, 1, 2], winter: [0, 0, 0, 1, 1, 1] };

/**
 * The Kingdom's tax rounds (D254; the owner, 2026-12-16): in spring and autumn, so many more travellers from the
 * Kingdom at each sunrise, on top of `TRAVELLERS_A_DAY`, the fewest and the most: none or one, half a day on average.
 * Claude's guess.
 * @type {Record<string, [number, number]>}
 * @knob
 */
export const TAX_ROUNDS = { spring: [0, 1], autumn: [0, 1] };

/**
 * How many nights a traveller lodges, the fewest and the most, rolled as they arrive (D254); they are in the inn
 * every evening and night of it. Kept (the owner, 2026-12-16). The caravan's own nights are its sim's (caravan.js).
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
  // A dwarf travelling alone, off the caravan's time, on business of their own.
  dwarves: [1, 3],
};

/**
 * Where a traveller lodging is back in from the day, on a d6 (D254): always before the evening, so they are in for
 * supper (rules/stew.json, D255) and the night. Claude's guess: most back in the afternoon or at sunset.
 * @type {PartOfDay[]}
 * @knob
 */
export const LODGERS_BACK = ['morning', 'noon', 'afternoon', 'afternoon', 'sunset', 'sunset'];

/**
 * In how many of four places among the caravan's rolled dwarves is a hand who has travelled with it before (D254),
 * while any is left, so most of a second caravan is familiar. Claude's guess.
 * @knob
 */
export const CARAVAN_FAMILIAR = 3;

/**
 * How many of the caravan's hands are remembered, the latest (D254): two caravans' worth and more. Keeps the save
 * bounded. Claude's guess.
 * @knob
 */
export const CREW_KEPT = 24;

/** The caravan master and his child (D254): named people (content/people/), lodging with every caravan. */
export const CARAVAN_PEOPLE = ['caravan-master', 'caravan-child'];

/** The grain trader from the Breadbasket (D273): a named regular (content/people/), waiting for the autumn caravan. */
export const GRAIN_TRADER = 'grain-trader';

/**
 * Who a traveller arriving is, by group, weighted (D254). Claude's guess.
 * @type {Record<'settlers' | 'city' | 'kingdom' | 'wildlands' | 'dwarves', number>}
 * @knob
 */
export const ARRIVAL_WEIGHTS = {
  settlers: 14,
  city: 28,
  kingdom: 24,
  wildlands: 27,
  // A rare dwarf travelling alone; none while the caravan is on its way (caravan.js's `caravanAbout`), who come with it.
  dwarves: 4,
};

/**
 * The season's multipliers on the locals' newcomer weights (D254): more villagers settle at the autumn gathering
 * (the owner, 2026-12-16). Claude's guess at how much. The Kingdom's tax rounds are `TAX_ROUNDS`.
 * @type {Partial<Record<Group, Record<string, number>>>}
 * @knob
 */
export const ARRIVAL_SEASONS = { villagers: { autumn: 3 } };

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
 * (docs/ideas.md, "The named people"); the Drunk most days, as `STAYS_AWAY` keeps him away now and then (8.41). Their figures in the room follow the list (8.34, D256: `needs: in-inn drunk`).
 * The innkeeper is left out (the innkeeper is the inn), and so are the people whose own events bring them (the gourmet,
 * the scholar): their figures follow their events, and the list shows them while their figures stand (`listed`,
 * src/engine/crowd.js). Claude's guess. A regular in `STAYS_AWAY` (the Drunk) is ruled by that instead: their number
 * here only says they come most days and changing it does nothing.
 * @type {Record<string, number>}
 * @knob
 */
export const REGULARS = { 'onion-grandma': 1, drunk: 1, alchemist: 6, 'scrap-dealer': 6 };

/**
 * One day in how many a regular who comes every day (`REGULARS`: 1) stays away (8.41, D257; the owner, 2026-12-16:
 * the Drunk "skips the odd day": most days he comes, now and then the list is without him). Drawn from the same one
 * roll of the `inn` stream that `REGULARS` takes for him at sunrise, a d7 that keeps him away on a 1, so no stream is
 * added and the draws before it don't move. Claude's guess: about once a week.
 * @type {Record<string, number>}
 * @knob
 */
export const STAYS_AWAY = { drunk: 7 };

/**
 * The regulars who keep hours of their own (8.34, D256), rather than the d12 of `ARRIVALS`: the part of the day they
 * walk in, on a d6, and in until the next dawn's first hour, as a lodger is. The Drunk comes in late in the
 * afternoon (sunset's first hour) or in the evening and drinks on into the night, so the list and his figure agree
 * and his tale (D231) still comes at night. Claude's guess.
 * @type {Record<string, PartOfDay[]>}
 * @knob
 */
export const REGULAR_HOURS = { drunk: ['sunset', 'sunset', 'sunset', 'evening', 'evening', 'evening'] };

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
 * A traveller lodging's day (D254): back in from the day at a part off the d6 (`LODGERS_BACK`), always before the
 * evening, and in through supper and the night, out in the next dawn's first hour. A regular who keeps their own
 * hours (`REGULAR_HOURS`, 8.34) walks in the same way, off their own d6.
 * @param {Stretch[]} parts @param {Dice} dice @param {PartOfDay[]} [hours]  Six parts of the day, one a face of the d6.
 */
function rollLodging(parts, dice, hours = LODGERS_BACK) {
  const part = hours[dice.roll6() - 1];
  const i = parts.findIndex((s) => s.part === part);
  return { arrive: minuteIn(parts[i], dice), leave: minuteIn(parts[parts.length - 1], dice) };
}

/**
 * The day's schedule at the inn, rolled at the sunrise that `minutes` falls after (D241): the regulars by their
 * chances, then the people about in the order they came (D254): a traveller lodging every day, a local by their
 * kind's chance. A City guest's mood is pulled by the news they carry (`moodPull`, 8.38, D260).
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
    // One roll each: a 1 brings someone who comes one day in `oneIn`; for one who stays away one day in a few
    // (`STAYS_AWAY`, 8.41), a 1 keeps them away.
    const comes = STAYS_AWAY[id] ? dice.getRandomNumber(1, STAYS_AWAY[id]) !== 1 : dice.getRandomNumber(1, oneIn) === 1;
    if (comes) visits.push({ id, ...(REGULAR_HOURS[id] ? rollLodging(parts, dice, REGULAR_HOURS[id]) : rollStay(parts, dice)) });
  }
  const { moods } = content.rules.personality;
  const named = folk.caravan?.named;
  if (named) for (const id of CARAVAN_PEOPLE) visits.push({ id, lodging: true, caravan: true, ...(named.since === parts[0].from ? { first: true } : {}), ...rollLodging(parts, dice) });
  const trader = folk.caravan?.trader;
  if (trader !== undefined) visits.push({ id: GRAIN_TRADER, lodging: true, ...(trader === parts[0].from ? { first: true } : {}), ...rollLodging(parts, dice) });
  const today = dayOf(parts[0].from);
  for (const { n, group, since, news, caravan, watch } of folk.faces) {
    // A caravan hand at the carts tonight (D272) is not at the inn.
    if (watch?.includes(today)) continue;
    if (isLocal(group)) {
      if (dice.getRandomNumber(1, 100) > walkIn(group, c.season)) continue;
      visits.push({ guest: n, group, ...rollStay(parts, dice), mood: moods[dice.getRandomNumber(0, moods.length - 1)] });
    } else {
      const stay = rollLodging(parts, dice);
      // A City guest's news pulls their mood (8.38, D260): more chances of one mood on the same one die.
      const pull = moodPull(news);
      const list = pull?.weight ? [...moods, ...Array(pull.weight).fill(pull.mood)] : moods;
      visits.push({ guest: n, group, lodging: true, ...(caravan ? { caravan } : {}), ...(since === parts[0].from ? { first: true } : {}), ...stay, mood: list[dice.getRandomNumber(0, list.length - 1)] });
    }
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

/** A weight times the season's multiplier (D254). @param {Group} group @param {number} w @param {{ season: string }} c */
const seasoned = (group, w, c) => w * (ARRIVAL_SEASONS[group]?.[c.season] ?? 1);

/**
 * The travellers' arrival weights on a day (D254): `ARRIVAL_WEIGHTS`, with no dwarves travelling alone while the
 * caravan is on its way (`about`, caravan.js's `caravanAbout`), each times the City's mood's multiplier (8.38, D260: Tense, fewer City folk and more soldiers)
 * and Ferrstad's (8.42, D263: Tense and Grieving, fewer dwarves; Celebrating, more).
 * @param {{ season: string, day: number }} c  The day's clock.
 * @param {CityMood} [mood]  The City's mood as its travellers set out (`travelMood`); Calm changes nothing.
 * @param {CityMood} [ferrstad]  Ferrstad's as its dwarves set out; Calm changes nothing.
 * @param {boolean} [about]  The caravan on its way.
 * @returns {[Group, number][]}
 */
export function arrivalWeights(c, mood = 'calm', ferrstad = 'calm', about = false) {
  return /** @type {[Group, number][]} */ (Object.entries(ARRIVAL_WEIGHTS)).map(([group, w]) => [
    group,
    group === 'dwarves' && about ? 0 : travelWeight(group, travelWeight(group, seasoned(group, w, c), mood), ferrstad, 'ferrstad'),
  ]);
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
 * bring the locals back up to `LOCALS_SIZE` (`localWeights`); then a few travellers arrive (`TRAVELLERS_A_DAY` for
 * the season, each a group by the day's weights, `arrivalWeights`, and on the tax rounds a few from the Kingdom on
 * top, `TAX_ROUNDS`), one time in `RETURN_ONE_IN` a face of that group gone home (not this morning) if there is one,
 * else a new face with the next number, and each rolls their nights; last the caravan (`tendCaravan`). Returns new
 * folk; the old are left as they were. The City's mood (8.38, D260) moves the weights and, Grieving, takes so much off
 * the travellers' d6 (`fewerTravellers`), drawing no more dice; Ferrstad's (8.42, D263) moves the dwarves' weight.
 * Without the caravan's sim (`journey`, D272) no caravan comes.
 * @param {Folk} folk
 * @param {number} minutes
 * @param {Dice} dice  The `inn` stream.
 * @param {CityMood} [mood]  The City's mood as its travellers set out (`travelMood`); Calm changes nothing.
 * @param {CityMood} [ferrstad]  Ferrstad's as its dwarves set out; Calm changes nothing.
 * @param {import('./caravan.js').Caravan} [journey]  The caravan's sim, stepped to this day (the save's `caravan`).
 * @returns {Folk}
 */
export function tendPeople(folk, minutes, dice, mood = 'calm', ferrstad = 'calm', journey = undefined) {
  const now = dayParts(minutes)[0].from;
  const c = clock(now);
  /** @type {Face[]} */
  const faces = [];
  const away = [...folk.away];
  for (const face of folk.faces) {
    if (isLocal(face.group)) {
      if (dice.getRandomNumber(1, LEAVE_ONE_IN[/** @type {'villagers' | 'townsfolk'} */ (face.group)]) !== 1) faces.push(face);
    } else if (!lodged(face, now)) faces.push(face);
    else if (!face.caravan) away.push({ n: face.n, group: face.group, left: now });
  }
  let next = folk.next;
  const locals = localWeights(c);
  for (let have = faces.filter((f) => isLocal(f.group)).length; have < LOCALS_SIZE; have++) {
    faces.push({ n: next++, group: pickWeighted(locals, dice), since: now });
  }
  const weights = arrivalWeights(c, mood, ferrstad, caravanAbout(journey, dayOf(now)));
  const table = TRAVELLERS_A_DAY[c.season] ?? [0];
  const tax = TAX_ROUNDS[c.season];
  const count = table[Math.max(0, dice.roll6() - 1 - fewerTravellers(mood))] ?? 0;
  const taxmen = tax ? dice.getRandomNumber(tax[0], tax[1]) : 0;
  for (let i = 0; i < count + taxmen; i++) {
    const group = i < count ? pickWeighted(weights, dice) : 'kingdom';
    const home = away.filter((a) => a.group === group && a.left < now);
    const oneIn = RETURN_ONE_IN[group];
    let n;
    if (home.length && oneIn && dice.getRandomNumber(1, oneIn) === 1) {
      const back = home[dice.getRandomNumber(0, home.length - 1)];
      away.splice(away.indexOf(back), 1);
      n = back.n;
    } else n = next++;
    const nights = LODGING[/** @type {keyof typeof LODGING} */ (group)];
    faces.push({ n, group, since: now, nights: dice.getRandomNumber(nights[0], nights[1]) });
  }
  const moved = tendCaravan({ ...folk, faces, next }, now, dice, journey);
  return { ...moved, away: away.slice(Math.max(0, away.length - AWAY_KEPT)) };
}

/**
 * The dwarves' caravan at a sunrise (D254, D272), as its sim (caravan.js) has it: the master and his child leave when
 * their nights are up; the morning it arrives on the way out, the master, his child and its hands (the whole caravan
 * less those two, most of them hands met before, `CARAVAN_FAMILIAR`) lodge its nights, a hurt dwarf from the first leg
 * (the last hand) until it comes back; the morning it arrives on the way back, the same, its one night. Each night one
 * hand in `watch` (rules/caravan.json) is at the carts, in shifts (`Face.watch`, drawn from nothing). In autumn the
 * grain trader (D273) is in from the planned return night until the caravan leaves for home (`traderWaits`). A day
 * missed (the dev bench) is caught up only if it is the day of an arrival.
 * @param {Folk} folk  Its faces already tended this sunrise.
 * @param {number} now  The sunrise. @param {Dice} dice
 * @param {import('./caravan.js').Caravan} [sim]
 * @returns {Folk}
 */
function tendCaravan(folk, now, dice, sim) {
  let { caravan, crew, next } = folk;
  const today = dayOf(now);
  if (caravan?.named && today - dayOf(caravan.named.since) >= caravan.named.nights) {
    const { named: _, ...rest } = caravan;
    caravan = rest;
  }
  const j = sim?.journey;
  if (j && (caravan?.year !== j.year || caravan.season !== j.season)) {
    caravan = { year: j.year, season: j.season, members: [], lodged: [], ...(caravan?.named ? { named: caravan.named } : {}) };
  }
  if (caravan) {
    const waits = traderWaits(sim, today);
    if (waits && caravan.trader === undefined) caravan = { ...caravan, trader: now };
    else if (!waits && caravan.trader !== undefined) {
      const { trader: _, ...rest } = caravan;
      caravan = rest;
    }
  }
  const { caravan: _old, ...rest } = folk;
  if (!j || !caravan) return { ...rest, ...kept(caravan) };
  let faces = [...folk.faces];
  const { watch } = content.rules.caravan;
  /** @param {number[]} hands @param {number} nights @param {number} [hurt] */
  const lodge = (hands, nights, hurt) => {
    hands.forEach((n, i) => {
      if (n === hurt) return;
      const on = Array.from({ length: nights }, (_, k) => today + k).filter((_, k) => (i + k) % watch === watch - 1);
      faces.push({ n, group: 'dwarves', since: now, nights, caravan: true, ...(on.length ? { watch: on } : {}) });
    });
    return { since: now, nights };
  };
  const stay = (/** @type {'out' | 'back'} */ way) => !caravan?.lodged.includes(way) && j[way]?.arrive === today;
  // The journey's hands, picked at its first stay: some familiar from the crew, the rest new (D254).
  const pickHands = () => {
    const known = [...(crew?.hands ?? [])];
    const count = Math.max(0, j.size - CARAVAN_PEOPLE.length);
    /** @type {number[]} */
    const hands = [];
    for (let i = 0; i < count; i++) {
      if (known.length && dice.getRandomNumber(1, 4) <= CARAVAN_FAMILIAR) hands.push(known.splice(dice.getRandomNumber(0, known.length - 1), 1)[0]);
      else hands.push(next++);
    }
    const kept = [...(crew?.hands ?? []).filter((h) => !hands.includes(h)), ...hands];
    crew = { hands: kept.slice(Math.max(0, kept.length - CREW_KEPT)) };
    return hands;
  };
  if (stay('out')) {
    const out = /** @type {import('./caravan.js').Stop} */ (j.out);
    const hands = pickHands();
    // A dwarf hurt on the first leg heals at the inn until the caravan comes back (D272): the last hand, lodging until
    // the planned return, put right then.
    const hurt = j.accident?.leg === 1 && j.accident.kind === 'dwarf' && hands.length ? hands[hands.length - 1] : undefined;
    if (hurt !== undefined) faces.push({ n: hurt, group: 'dwarves', since: now, nights: j.plan.home - today, caravan: true });
    caravan = { ...caravan, members: hands, lodged: [...caravan.lodged, 'out'], named: lodge(hands, out.nights, hurt), ...(hurt !== undefined ? { hurt } : {}) };
  } else if (stay('back')) {
    const back = /** @type {import('./caravan.js').Stop} */ (j.back);
    // The hurt dwarf rejoins: they leave with the rest.
    faces = faces.filter((f) => f.n !== caravan?.hurt);
    // No stay on the way out (a save from before 50 whose caravan had passed through by the new sim's days, D272):
    // the hands are picked now.
    const members = caravan.lodged.includes('out') ? caravan.members : pickHands();
    caravan = { ...caravan, members, lodged: [...caravan.lodged, 'back'], homeward: true, named: lodge(members, back.nights) };
  }
  return { ...rest, faces, next, ...kept(caravan), ...(crew ? { crew } : {}) };
}

/**
 * The inn's caravan record as it goes into the folk: only once something of it happened (a stay begun, the master and
 * his child lodging, the trader waiting), so a game or an old save with nothing of it yet carries none.
 * @param {Caravan | undefined} caravan
 * @returns {{ caravan?: Caravan }}
 */
const kept = (caravan) => (caravan && (caravan.lodged.length || caravan.named || caravan.trader !== undefined || caravan.members.length) ? { caravan } : {});

/** The caravan's hands, by number (D254). @param {Folk} folk */
export const crewNumbers = (folk) => folk.crew?.hands ?? [];

/**
 * The memories worth keeping (D254): the named people's, the faces about's, those gone home's (they may come
 * back), the caravan's (`crewNumbers`), and anyone's whose standing with the player has moved. Returns new memories.
 * @param {Memories} memories
 * @param {Folk} folk
 * @returns {Memories}
 */
export function forget(memories, folk) {
  const known = new Set([...folk.faces, ...folk.away].map((f) => f.n).concat(crewNumbers(folk)).map((n) => `guest/${n}`));
  return Object.fromEntries(Object.entries(memories).filter(([key, m]) => !key.startsWith('guest/') || known.has(key) || m.standing));
}

/**
 * The travellers who arrived at a sunrise carry a place's news (8.38, D260; Ferrstad's, 8.42, D263): each face come at
 * `now` from outside, without that news yet, gets the place's mood as it was when they left home (`newsFor`, by their
 * home's days), kept in the face's field for it (`newsField`: `news`, `ferrstadNews`); none from a home that doesn't
 * carry it. A caravan hand on the way back (`homeward`) has come from the City, not from home, so carries no
 * news of home. Draws nothing. Returns new folk.
 * @param {Folk} folk
 * @param {number} seed  The game's.
 * @param {import('./city.js').City} city  The place's mood.
 * @param {number} now  The sunrise.
 * @param {import('./city.js').Place} [place]
 * @returns {Folk}
 */
export function carryNews(folk, seed, city, now, place = 'city') {
  const field = /** @type {'news' | 'ferrstadNews'} */ (newsField(place));
  const homeward = !!folk.caravan?.homeward;
  const faces = folk.faces.map((face) => {
    if (face.since !== now || face[field] || isLocal(face.group)) return face;
    const npc = guestNpc(seed, face.n, face.group);
    if (face.caravan && homeward && npc.home === place) return face;
    const news = newsFor(city, npc.home, now, npc.ring, place);
    return news ? { ...face, [field]: news } : face;
  });
  return { ...folk, faces };
}

/**
 * The news of a place the travellers arriving at a sunrise brought (8.38, D260).
 * @param {Folk} folk @param {number} now @param {import('./city.js').Place} [place]
 */
const arrivingNews = (folk, now, place = 'city') => {
  const field = /** @type {'news' | 'ferrstadNews'} */ (newsField(place));
  return folk.faces.filter((f) => f.since === now).map((f) => f[field]);
};

/**
 * The inn as a game starts (D248): the first people about (D254), tended once so travellers may be lodging, and the
 * day the moment falls in, rolled at once, so the first day has guests too. Given the City (8.38, D260) and Ferrstad
 * (8.42, D263), the travellers arriving carry their news.
 * @param {number} seed  The game's.
 * @param {number} minutes
 * @param {Dice} dice  The `inn` stream.
 * @param {import('./city.js').City} [city]
 * @param {import('./city.js').City} [ferrstad]
 * @param {import('./caravan.js').Caravan} [caravan]  The caravan's sim (D272), started first.
 * @returns {Inn}
 */
export function startInn(seed, minutes, dice, city, ferrstad, caravan) {
  const now = dayParts(minutes)[0].from;
  const moods = { ...(city ? { city } : {}), ...(ferrstad ? { ferrstad } : {}) };
  const tended = tendPeople(firstFolk(seed, minutes), minutes, dice, city ? travelMood(moods, now) : undefined, ferrstad ? travelMood(moods, now, 'ferrstad') : undefined, caravan);
  const withCity = city ? carryNews(tended, seed, city, now) : tended;
  const folk = ferrstad ? carryNews(withCity, seed, ferrstad, now, 'ferrstad') : withCity;
  const day = rollInnDay(minutes, dice, folk);
  return { day, memories: remember({}, day), folk };
}

/**
 * A half-hour step's part (passage.js, D241): past a sunrise, the people about are tended and the day ahead is rolled
 * and remembered (D254), the memories no longer worth keeping forgotten. A step never crosses two sunrises, but a
 * state whose day is not today's (one from the dev bench) is caught up the same way, with one tending and one roll
 * for today (a traveller whose nights ran out meanwhile goes home then). The City's mood (8.38, D260): who travels
 * by it as City travellers set out (`travelMood`), the travellers arriving carry its news (`carryNews`), and the inn
 * hears the newest (`hear`, into `state.city.heard`). Ferrstad's (8.42, D263) the same, into `state.ferrstad.heard`.
 * Changes `state` in place.
 * @param {{ time: number, seed: number, inn?: Inn, city?: import('./city.js').City, ferrstad?: import('./city.js').City, caravan?: import('./caravan.js').Caravan }} state
 * @param {Dice} dice  The `inn` stream.
 * @returns {boolean}  Whether a day was rolled.
 */
export function stepInn(state, dice) {
  const now = dayParts(state.time)[0].from;
  if (state.inn && state.inn.day.from === now) return false;
  let folk = tendPeople(state.inn?.folk ?? firstFolk(state.seed, state.time), state.time, dice, travelMood(state, now), travelMood(state, now, 'ferrstad'), state.caravan);
  for (const place of PLACES) {
    const city = state[place];
    if (city) folk = carryNews(folk, state.seed, city, now, place);
  }
  const day = rollInnDay(state.time, dice, folk);
  state.inn = { day, memories: remember(forget(state.inn?.memories ?? {}, folk), day), folk };
  for (const place of PLACES) {
    const city = state[place];
    if (city) state[place] = hear(city, arrivingNews(folk, now, place));
  }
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
      ...(m?.fed ? { fed: m.fed } : {}),
    };
  }
  return next;
}

/**
 * A change to someone who has come (D243), such as a mood moved by an event, or their standing with the player.
 * Returns new memories; someone never seen is left alone.
 * @param {Memories} memories
 * @param {string} key  `memoryKey`.
 * @param {{ mood?: string, standing?: string, fed?: number }} change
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
