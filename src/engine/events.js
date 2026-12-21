// @ts-check
// Events (docs/spec.md, R10; D45, D84): pop-ups with slides and choices,
// written as text in content/events/ and read by `npm run content`
// (tools/event-text.mjs has the format and its words).
//
// What starts one:
//   meter   the event meter, a d4 per cast (+1 when the hook comes up empty),
//           fires above 100 and picks from the location's events (R10.2), about one
//           event every 40 casts (D202)
//   item    fishing up an item that names the event
//   needs   its requirements being met, checked after every cast: hidden
//           objectives on flags and counters (R10.7, D51)
//   arrive  the player arriving somewhere, a new game included (D89)
//   tap     a hotspot in a view that names it being tapped (8.19, D194;
//           src/engine/hotspots.js)
//   catch   catching a fish that names the event: one an event's `pool:` put in
//           the pool (14.2, D207); the open event keeps the fish, for `release: fish`
//
// The Guild's man leaves the shade unseen (D204, D208): no event, the engine
// clears his wait itself once it runs out (`guildManLeaves`), checked on
// arriving anywhere and after every cast, and sets his next coming as from when
// the wait ran out rather than from whenever the player next comes by.
//
// The open event and its slide are in the state, so a reload comes back to
// the same slide. A choice draws from the `events` stream when it rolls a die
// (`roll:`, D192), sets a timer with a rolled length, loses half the bucket at
// random, picks a reward from a table (a trade's, 7.9, or a loot table's,
// 8.17), or picks one of so many not picked before (`pick:`, 13.22); the draws happen when the choice is taken, so a reload on the slide
// before it rolls the same (D53).
//
// Timers (8.17) are in `state.timers`: the cast count or game minute each runs
// out at. One set "while here" is bound to the location and spot it was set
// at, and goes when the player is anywhere else (`tendTimers`, on arriving and
// after every cast). One set for the `next half-year` (8.20) runs out on a
// random day of the half of the year after the one it was set in. One set `till sunrise` (D249) runs out at the
// next sunrise, the start of the world's day (D241): once a day, as the old cat's feeding.
//
// A choice that hands things in by tally (`lose: fish epic tally bird-epic to
// bird-order`, 8.22) takes only what the counter still lacks and counts it in;
// it is shown only while one of its tallies would take something (`choiceOpen`).
//
// Trap: Unit tests, the sim and `tools/verify.mjs` take an event's *last* choice, since a first
// choice may be a trip to town; a new game opens with the welcome, which the checks pass with
// `passWelcome`.
//  The town is a location with `town: true` (R17.1, D123), `hidden` until the nightfall event opens
//   it (D130): no casting (`castLine` refuses), no cold, no Release, and the scene shows
//   `src/scene/views.js` in the water's place. Its places are spots; arriving at one opens its
//   event, WoW's gossip window, and a tap on the place the player is at opens it again; a place drawn
//   inside (the inn, D194) opens its dialogue from a hotspot instead (`trigger: tap`). An event's
//   `go:` arrives once the event closes, and a `go:` into the room runs the aquarium's meals, as
//   `travel` does (D152).
//  A choice's `roll:` changes where it goes (D192): the slide after `else` is reached only through
//   it, so code that follows a choice's arrow alone (`choice.to`) misses it; `choose` and the
//   content check's `reached` look at both. `catch:` and `play:` (14.1, D206) fork the same way.
//  A choice's `play:` (14.1, D206) leaves the event open on its slide with `state.minigame` set: no
//   slide shows (`openSlide` is null) until `finishMinigame` goes on, and no cast goes out.

import { content } from '../generated/content.js';
import { pick } from './tables.js';
import { diceFrom, levelFor } from './state.js';
import { clock, clockOf, nextSunrise } from './time.js';
import { RARITIES, rollFish, sameFish, sizeBands, unstackFish } from './fish.js';
import { eventInDemo, learn, placeOpen, spotInDemo, spotKnown } from './knowledge.js';
import { hasPerk, levelUp } from './perks.js';
import { vendorStatus } from './schedule.js';
import { giveBuff } from './buffs.js';
import { passTime } from './passage.js';
import { TIME, minutesToMorning } from './time.js';
import { seasons } from './weather.js';
import { tankMeals } from './barter.js';
import { partFish } from './features.js';
import { applyValue } from './values.js';
import { catchFish, fishInBucket, valuesFor } from './game.js';
import { rollMinigame } from './minigames.js';
import { joinPool } from './pool.js';
import { inTheInn } from './inn.js';
import { RINGS, gradeOf } from './harvest.js';
import { heardIs } from './city.js';
import { standingAct } from './standings.js';
import { peopleLuck, playerPeople } from './peoples.js';
import { TINKER, restock } from './tinker.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {import('../../tools/event-text.mjs').Need} Need */
/** @typedef {import('../../tools/event-text.mjs').Effect} Effect */
/** @typedef {import('../../tools/event-text.mjs').Choice} Choice */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/**
 * @typedef {{ casts?: number, time?: number, location?: string, spot?: string | null }} Timer  When a timer runs
 *   out, at a cast count or a game minute, and where it holds if it was set "while here" (8.17).
 */

/**
 * The dice a choice's `roll:` and a timer's length can name, each one of the
 * named dice (D5); the words are tools/event-text.mjs's DIE_WORDS, and a test
 * checks the two agree. A new die is a new function in src/dice.js first.
 * @type {Record<string, (dice: Dice) => number>}
 */
export const EVENT_DICE = {
  d4: (d) => d.roll4(),
  d6: (d) => d.roll6(),
  d12: (d) => d.roll12(),
  d14: (d) => d.roll14(),
  d20: (d) => d.roll20(),
  d100: (d) => d.roll100(),
  '2d6': (d) => d.roll2d6(),
  '4d10': (d) => d.roll4d10(),
};

/** The meter fires above this (the prototype's number, R10.2). @knob */
export const METER_FIRES = 100;
/** Added to the meter when the hook comes up empty (D202). @knob */
export const METER_EMPTY_BONUS = 1;

/**
 * @param {GameState} state
 * @param {Need} need
 */
export function meets(state, need) {
  switch (need.kind) {
    case 'class':
      return state.character.classId === need.id;
    case 'location':
      return state.location === need.id;
    case 'spot':
      return state.spot === need.id;
    case 'gender':
      return state.character.gender === need.gender;
    case 'people':
      // The player's people (8.15, D277): any of those named.
      return need.peoples.includes(playerPeople(state));
    case 'level':
      return levelFor(state.character.xp) >= need.at;
    case 'luck':
      return luckOf(state) >= need.at;
    case 'item':
      return countInBags(state, need.id) >= need.count;
    case 'flag':
      return Boolean(state.flags[need.name]);
    case 'no-flag':
      return !state.flags[need.name];
    case 'season':
      return state.weather.season === need.id;
    case 'time':
      return clock(state.time).partOfDay === need.part;
    case 'caught':
      // Of a rarity (8.22, D197): the book's count of fish of exactly that rarity.
      if (need.rarity) return (state.book.rarities?.[need.rarity] ?? 0) >= need.count;
      return (state.book.fish[/** @type {string} */ (need.fish)]?.caught ?? 0) >= need.count;
    case 'weather': {
      const now = state.weather[/** @type {'temperature' | 'wind' | 'clouds' | 'precipitation'} */ (need.level)];
      return (need.min === null || now >= need.min) && (need.max === null || now <= need.max);
    }
    case 'count': {
      // Against another counter (8.22, D197): how far the one is above the other.
      const now = counter(state, need.name) - (need.than ? counter(state, need.than) : 0);
      return (need.min === null || now >= need.min) && (need.max === null || now <= need.max);
    }
    case 'set': {
      const have = setPieces(need.set).filter((id) => countInBags(state, id) > 0).length;
      return need.count === 'all' ? have === setPieces(need.set).length : have >= need.count;
    }
    case 'fish':
      return state.bucket.filter((b) => (!need.species || b.fish.species === need.species) && ofRarity(b.fish, need.rarity)).reduce((n, b) => n + b.count, 0) >= need.count;
    case 'timer':
    case 'timer-done': {
      const timer = timerHere(state, need.name);
      return Boolean(timer) && timerDone(state, /** @type {Timer} */ (timer)) === (need.kind === 'timer-done');
    }
    case 'no-timer': {
      // Not running (8.12, D200): never set, cleared, or run out. A visitor away for a rolled time.
      const timer = timerHere(state, need.name);
      return !timer || timerDone(state, timer);
    }
    case 'vendor':
      return vendorStatus(state, need.id) === need.status;
    case 'perk':
      return hasPerk(state, need.id);
    case 'weekday':
      return clockOf(state).weekday === need.day;
    case 'days': {
      // Whole days since the new game (D229). A game from before `startedAt` has played a long while: met.
      if (state.startedAt === undefined) return need.min !== null && need.max === null;
      const days = Math.floor((state.time - state.startedAt) / DAY);
      return (need.min === null || days >= need.min) && (need.max === null || days <= need.max);
    }
    case 'in-inn':
      // On the inn's list now (8.34, D256): the regulars' figures stand in the room only while the list has them in.
      return Boolean(state.inn) && inTheInn(/** @type {import('./inn.js').Inn} */ (state.inn).day, state.time).some((v) => v.id === need.id);
    case 'harvest':
      // A ring's harvest now (8.35, D259), or any ring's: good until a game's first is graded.
      return (need.ring === null ? RINGS : [need.ring]).some((ring) => gradeOf(state, ring) === need.grade);
    case 'news':
      // The City's mood or its reason as the inn has heard it from travellers (8.38, D260), not the true one; or
      // Ferrstad's, as heard from dwarves (8.42, D263).
      return heardIs(state, need.word, need.place);
    case 'junk':
    case 'no-junk':
      // What `trade: junk` would take (13.22): the junk collector with nothing to trade only asks for some.
      return state.bags.some((b) => b.count > 0 && uselessJunk(b.id)) === (need.kind === 'junk');
    default:
      return false;
  }
}

/**
 * @param {GameState} state
 * @param {Need[]} needs
 */
export function meetsAll(state, needs) {
  return needs.every((n) => meets(state, n));
}

/**
 * A counter an event keeps (7.7): a number among the flags, 0 if never set.
 * @param {GameState} state
 * @param {string} name
 */
export function counter(state, name) {
  return Number(state.flags[name]) || 0;
}

/** Game minutes in a day (time.js: 48 casts of 30 minutes). */
const DAY = 24 * 60;

/**
 * Is a fish of exactly this rarity (D195: `fish epic` means epic, not "or
 * rarer"; legendary fish are another thing, docs/ideas.md)? Any fish if no
 * rarity is asked for. Offers' costs still count "or rarer" (barter.js).
 * @param {import('./fish.js').FishInstance} fish
 * @param {string | undefined} rarity
 */
function ofRarity(fish, rarity) {
  return !rarity || fish.rarity === rarity;
}

/**
 * A timer, if it is set and holds where the player is: one set "while here"
 * holds only at the place it was set (8.17).
 * @param {GameState} state
 * @param {string} name
 * @returns {Timer | null}
 */
function timerHere(state, name) {
  const timer = state.timers?.[name];
  if (!timer) return null;
  if (timer.location !== undefined && (timer.location !== state.location || timer.spot !== state.spot)) return null;
  return timer;
}

/**
 * Has a timer run out?
 * @param {GameState} state
 * @param {Timer} timer
 */
function timerDone(state, timer) {
  return timer.casts !== undefined ? state.book.casts >= timer.casts : state.time >= (timer.time ?? 0);
}

/**
 * Timers set "while here" go once the player is somewhere else (8.17): on
 * arriving, and after every cast. Changes `state` in place.
 * @param {GameState} state
 */
export function tendTimers(state) {
  for (const name of Object.keys(state.timers ?? {})) if (!timerHere(state, name)) delete state.timers[name];
}

/**
 * Can this event start now? Its own needs are met, an event that happens
 * once hasn't happened yet, and a visitor who comes back (`again`, 7.10)
 * has been away long enough.
 * @param {GameState} state
 * @param {string} id
 * @param {{ summoned?: boolean }} [options]  Called up by an item: only its needs count (14.5).
 */
export function canStart(state, id, { summoned = false } = {}) {
  const event = content.events[id];
  if (!event || event.retired) return false;
  // One that points at a spot out of the demo is out of play (D228).
  if (!eventInDemo(id)) return false;
  // Called up by an item (`useEventItem`, 14.5), an event comes whether or not it has been seen; its needs still count.
  if (summoned) return meetsAll(state, event.needs);
  if (event.once && state.eventsSeen[id]) return false;
  const last = state.eventsLast?.[id];
  if (event.again && last) {
    if (event.again.casts && state.book.casts - last.cast < event.again.casts) return false;
    if (event.again.days && state.time - last.time < event.again.days * DAY) return false;
  }
  return meetsAll(state, event.needs);
}

/**
 * Which of a text's parts show now (D88): the string keys to put together, in
 * order. A conditional part shows its text when its needs are met, else its
 * otherwise, if it has one.
 * @param {GameState} state
 * @param {import('../../tools/event-text.mjs').Text} parts
 * @returns {string[]}
 */
export function textNow(state, parts) {
  /** @type {string[]} */
  const keys = [];
  for (const part of parts) {
    if (typeof part === 'string') keys.push(part);
    else if (meetsAll(state, part.needs)) keys.push(part.text);
    else if (part.otherwise !== undefined) keys.push(part.otherwise);
  }
  return keys;
}

/**
 * The open event's slide, and the choices the player can take, each text as
 * the string keys of the parts that show now (textNow). A choice whose
 * requirements aren't met is hidden (the prototype's rule).
 * @param {GameState} state
 * @returns {{ id: string, title: string[], art?: string, face?: string, text: string[],
 *   choices: { index: number, text: string[], asks?: string }[] } | null}  `asks`: the choice wants a name typed
 *   for that (`name:`, D250).
 */
export function openSlide(state) {
  // Hidden while a minigame it started is played (14.1, D206).
  if (!state.event || state.minigame) return null;
  const event = content.events[state.event.id];
  const slide = event?.slides[state.event.slide];
  if (!slide) return null;
  return {
    id: event.id,
    title: textNow(state, event.title),
    ...(event.art ? { art: event.art } : {}),
    // Someone's face in the portrait (D187): a townsperson's id.
    ...(event.face ? { face: event.face } : {}),
    text: textNow(state, slide.text),
    choices: slide.choices
      .map((/** @type {Choice} */ c, /** @type {number} */ index) => ({ index, text: textNow(state, c.text), ok: choiceOpen(state, c), asks: asksName(c) }))
      .filter((/** @type {{ ok: boolean }} */ c) => c.ok)
      .map(({ index, text, asks }) => ({ index, text, ...(asks ? { asks } : {}) })),
  };
}

/**
 * What a choice asks the player to name (`name: cat`, D250), if anything.
 * @param {Choice} choice
 */
function asksName(choice) {
  const naming = choice.effects.find((e) => e.kind === 'name');
  return naming?.kind === 'name' ? naming.id : null;
}

/**
 * The longest name the player can type (D250), in characters: room on one line of a pop-up and in chatter.
 * @knob
 */
export const NAME_MAX = 20;

/**
 * A typed name made safe to keep (D250): control characters out, runs of spaces as one, trimmed, at most
 * `NAME_MAX` characters (whole characters, so an emoji is never cut in half). Empty if nothing is left.
 * @param {unknown} typed
 */
export function cleanName(typed) {
  if (typeof typed !== 'string') return '';
  const flat = typed.normalize('NFC').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  return [...flat].slice(0, NAME_MAX).join('').trim();
}

/**
 * What the player named something (D250), or before then the word itself, capitalised: `Cat`.
 * @param {{ names?: Record<string, string> }} state
 * @param {string} id
 */
export function nameOf(state, id) {
  return state.names?.[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/**
 * Can the player take this choice now? Its needs met, and, if it hands
 * things in by tally (8.22, D197), at least one of its tallies would take
 * something: a hand-in with nothing to hand in isn't offered.
 * @param {GameState} state
 * @param {Choice} choice
 */
export function choiceOpen(state, choice) {
  if (!meetsAll(state, choice.needs)) return false;
  const tallies = choice.effects.filter((e) => (e.kind === 'item' || e.kind === 'fish') && e.tally);
  return !tallies.length || tallies.some((e) => tallyTakes(state, /** @type {any} */ (e)) > 0);
}

/**
 * How many a tally would hand in now (8.22, D197): as many as the counter still
 * lacks of its target, and as many as there are.
 * @param {GameState} state
 * @param {{ kind: 'item', id: string, tally: import('../../tools/event-text.mjs').Tally }
 *   | { kind: 'fish', which: string, species: string | null, rarity?: string, tally: import('../../tools/event-text.mjs').Tally }} effect
 */
function tallyTakes(state, effect) {
  const target = typeof effect.tally.to === 'number' ? effect.tally.to : counter(state, effect.tally.to);
  const room = Math.max(0, target - counter(state, effect.tally.name));
  const have =
    effect.kind === 'item'
      ? countInBags(state, effect.id)
      : state.bucket.filter((b) => (effect.which !== 'species' || b.fish.species === effect.species) && (effect.which !== 'rarity' || ofRarity(b.fish, effect.rarity))).reduce((n, b) => n + b.count, 0);
  return Math.min(room, have);
}

/**
 * Opens an event at its first slide. Changes `state` in place (a copy the
 * caller owns).
 * @param {GameState} state
 * @param {string} id
 * @returns {GameEvent}
 */
function open(state, id) {
  state.event = { id, slide: content.events[id].first };
  state.eventsSeen[id] = (state.eventsSeen[id] ?? 0) + 1;
  // When, for a visitor who comes back (7.10).
  state.eventsLast = { ...(state.eventsLast ?? {}), [id]: { cast: state.book.casts, time: state.time } };
  return { type: 'event-started', event: id };
}

/**
 * Starts an event straight away, as the ?dev bench does; ignores its needs.
 * @param {GameState} state
 * @param {string} id
 * @returns {GameState}
 */
export function startEvent(state, id) {
  if (!content.events[id]) return state;
  const next = structuredClone(state);
  open(next, id);
  return next;
}

/**
 * A hotspot naming this event was tapped (8.19, D194): it starts if it is a
 * `trigger: tap` event that can start now. Which hotspots show and what a tap
 * on one does is src/engine/hotspots.js's.
 * @param {GameState} state
 * @param {string} id
 * @returns {{ state: GameState, events: GameEvent[] }}  The same state if it can't start.
 */
export function tapEvent(state, id) {
  if (state.event || content.events[id]?.trigger !== 'tap' || !canStart(state, id)) return { state, events: [] };
  const next = structuredClone(state);
  return { state: next, events: [open(next, id)] };
}

/**
 * An item used from the bags that calls up an event (14.5, D237: the racing league's race-starter, tossed in the water):
 * the first of its `use.events` whose needs are met here and now starts, seen before or not, and one of the item is
 * used up. If none can, nothing is used, and the log says nothing answered. Not while a line is out (the page
 * checks) or an event is open.
 * @param {GameState} state
 * @param {string} id  The item's.
 * @returns {{ state: GameState, events: GameEvent[] }}  The same state if nothing starts.
 */
export function useEventItem(state, id) {
  const ids = content.items[id]?.use?.events;
  if (!ids || state.event || state.minigame || !state.bags.some((b) => b.id === id)) return { state, events: [] };
  const called = ids.find((e) => canStart(state, e, { summoned: true }));
  if (!called) return { state, events: [{ type: 'use-nothing', item: id }] };
  const next = structuredClone(state);
  const stack = /** @type {{ id: string, count: number }} */ (next.bags.find((b) => b.id === id));
  stack.count--;
  next.bags = next.bags.filter((b) => b.count > 0);
  return { state: next, events: [{ type: 'used', item: id }, open(next, called)] };
}

/**
 * A place that comes and goes (8.17) hid with the player standing in it
 * (D196, refining D195): they go back where they came from (`cameFrom`), if
 * they can still go there; or else to the town's first spot, as a new game's
 * start if the town isn't open yet. Held at a location (R10.8), they stay in
 * it, at its first spot still there. Moved as an event's `go:` moves them.
 * The event it returns writes no log line (D204).
 * Changes `state` in place.
 * @param {GameState} state
 * @returns {GameEvent[]}
 */
export function leaveHidden(state) {
  const loc = content.locations[state.location];
  const here = loc?.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot);
  if (!here?.needs?.length || meetsAll(state, here.needs)) return [];
  const to = wayBack(state, here.id);
  if (!to) return [];
  // As with `go`: the surface features stay behind, and a lit ability goes dark.
  partFish(state);
  state.cameFrom = { location: state.location, spot: state.spot };
  state.location = to.location;
  state.spot = to.spot;
  state.features = [];
  state.lit = {};
  return [{ type: 'place-hid', location: loc.id, spot: here.id, to }];
}

/**
 * A player standing at a spot out of the demo (D228), from a save made before
 * it was switched off, goes to where a new game starts. Returns the state
 * moved, or the same state if they're somewhere in the demo.
 * @param {GameState} state
 * @returns {GameState}
 */
export function leaveDemo(state) {
  if (spotInDemo(state.location, state.spot)) return state;
  const start = content.rules['new-game'];
  const next = structuredClone(state);
  partFish(next);
  if (next.locked) next.locked = null;
  Object.assign(next, { location: start.location, spot: start.spot, features: [], lit: {}, cameFrom: null });
  return next;
}

/**
 * Where a player goes from a place that hid (D196); null if nowhere will do.
 * @param {GameState} state
 * @param {string} hidden  The spot that hid, at the player's location.
 * @returns {{ location: string, spot: string | null } | null}
 */
function wayBack(state, hidden) {
  /** @param {{ location: string, spot: string | null } | null | undefined} where */
  const fits = (where) =>
    Boolean(where && content.locations[where.location]) &&
    !(where?.location === state.location && where?.spot === hidden) &&
    (!state.locked || where?.location === state.locked) &&
    (where?.location === state.location || placeOpen(state, /** @type {string} */ (where?.location))) &&
    (where?.spot == null
      ? !content.locations[/** @type {string} */ (where?.location)].spots?.length
      : spotKnown(state, /** @type {string} */ (where?.location), where.spot) && spotInDemo(/** @type {string} */ (where?.location), where.spot));
  if (fits(state.cameFrom)) return state.cameFrom;
  /** @param {string} id */
  const firstSpot = (id) => {
    const spot = content.locations[id]?.spots?.find((/** @type {{ id: string }} */ s) => !(id === state.location && s.id === hidden) && spotKnown(state, id, s.id) && spotInDemo(id, s.id));
    return spot ? { location: id, spot: spot.id } : null;
  };
  // Held here (R10.8): somewhere else in the same place.
  if (state.locked) return state.locked === state.location ? firstSpot(state.location) : null;
  const town = Object.values(content.locations).find((l) => l.town && !l.retired);
  const inTown = town ? firstSpot(town.id) : null;
  if (inTown && fits(inTown)) return inTown;
  const start = content.rules['new-game'];
  return fits({ location: start.location, spot: start.spot }) ? { location: start.location, spot: start.spot } : firstSpot(state.location);
}

/**
 * The player has arrived where `state` says: at the start of a new game, or
 * on moving to another location or spot. The first `trigger: arrive` event
 * that can start, starts (D89). Changes `state` in place (a copy the caller
 * owns).
 * @param {GameState} state
 * @returns {GameEvent[]}
 */
export function arrive(state) {
  tendTimers(state);
  // The Guild's man gone meanwhile (D208), his next coming from the `events` stream as a choice draws.
  const { dice, commit } = diceFrom(state);
  if (guildManLeaves(state, dice)) state.streams = commit();
  if (state.event) return [];
  for (const event of Object.values(content.events)) {
    if (event.trigger === 'arrive' && canStart(state, event.id)) return [open(state, event.id)];
  }
  return [];
}

/** The Guild's man's names (8.20, D198): his wait in the shade, his next coming, the trips down so far. */
export const GUILD = { wait: 'guild-wait', call: 'guild-call', trips: 'guild-trips' };
/**
 * Ignored before the first trip down, the Guild's man is back this die of days
 * after his wait ran out (D198, D208); after it, on a day of the next half of the year. @knob
 */
export const GUILD_BACK_DIE = 'd6';

/**
 * The Guild's man leaves the shade unseen once his wait runs out (D204, D208):
 * the engine clears `guild-wait` and sets `guild-call`, his next coming, with
 * the clock set back to when the wait ran out, so it counts from then and not
 * from whenever this runs. Before the first trip down he is back a d6 of days
 * later; after it, on a day of the next half of the year. Nothing is shown and
 * nothing written to the log. Was two `silent` events (D204), retired now.
 * Changes `state` in place.
 * @param {GameState} state
 * @param {Record<string, Dice>} dice  At least the `events` stream, as a choice's.
 * @returns {boolean}  Whether he left, so the caller knows to commit the dice.
 */
function guildManLeaves(state, dice) {
  const wait = state.timers?.[GUILD.wait];
  if (!wait || !timerDone(state, wait)) return false;
  const now = state.time;
  if (wait.time !== undefined) state.time = Math.min(wait.time, now);
  const first = counter(state, GUILD.trips) === 0;
  /** @type {Effect[]} */
  const effects = [
    { kind: 'flag', name: GUILD.wait, set: false },
    first
      ? { kind: 'timer', name: GUILD.call, die: GUILD_BACK_DIE, add: 0, unit: 'days', here: false }
      : { kind: 'timer', name: GUILD.call, die: null, add: 0, unit: 'half-year', here: false },
  ];
  for (const effect of effects) applyEffect(state, effect, dice);
  state.time = now;
  return true;
}

/**
 * After a cast: whatever starts an event, in order: an item fished up, an
 * event whose needs are now met, the event meter. One event at a time; the
 * meter still fills while one is open. Changes `state` in place (a copy the
 * caller owns).
 * @param {GameState} state
 * @param {Dice} dice  The `events` stream.
 * @param {{ found?: string, caught?: import('./state.js').PoolFish, empty?: boolean, fill?: number }} cast  What
 *   the cast brought up, an item or a fish caught, and how fast the meter fills, in percent (the eventMeterFill
 *   game value).
 * @returns {GameEvent[]}
 */
export function afterCast(state, dice, { found, caught, empty = false, fill = 100 }) {
  state.eventMeter += Math.round(((dice.roll4() + (empty ? METER_EMPTY_BONUS : 0)) * fill) / 100);
  const meterFull = state.eventMeter > METER_FIRES;
  if (meterFull) state.eventMeter = 0;
  tendTimers(state);
  guildManLeaves(state, /** @type {Record<string, Dice>} */ ({ events: dice }));
  // A place that hid with the player in it (8.19).
  const hid = leaveHidden(state);
  if (state.event) return hid;

  const itemEvent = found ? content.items[found]?.event : null;
  if (itemEvent && canStart(state, itemEvent)) return [...hid, open(state, itemEvent)];
  // A fish that names an event (14.2, D207): the event keeps it, for `release: fish`.
  const fishEvent = caught?.event;
  if (fishEvent && content.events[fishEvent]?.trigger === 'catch' && canStart(state, fishEvent)) {
    const started = open(state, fishEvent);
    const { event, tries, wild, looks, since, stays, x, y, of, n, plain, champion, ...fish } = /** @type {any} */ (caught);
    /** @type {NonNullable<GameState['event']>} */ (state.event).fish = fish;
    return [...hid, started];
  }

  for (const event of Object.values(content.events)) {
    if (event.trigger === 'needs' && canStart(state, event.id)) return [...hid, open(state, event.id)];
  }

  if (meterFull) {
    const loc = content.locations[state.location];
    const spot = state.spot ? loc.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot) : null;
    const table = [...(loc.events ?? []), ...(spot?.events ?? [])].filter((e) => canStart(state, e.id));
    const chosen = pick(table, dice);
    if (chosen) return [...hid, open(state, chosen.id)];
  }
  return hid;
}

/**
 * The player picks a choice on the open slide: its effects, then the next
 * slide or the end.
 * @param {GameState} state
 * @param {number} index  The choice's place on the slide (openSlide's `index`).
 * @param {{ typed?: string }} [options]  The name the player typed, for a choice that asks one (`name:`, D250).
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function choose(state, index, { typed } = {}) {
  if (!state.event) return { state, events: [] };
  const event = content.events[state.event.id];
  /** @type {Choice | undefined} */
  const choice = event?.slides[state.event.slide]?.choices[index];
  if (!choice || !choiceOpen(state, choice)) return { state, events: [] };
  // A choice that names something (D250) is taken only with a name typed.
  const naming = choice.effects.find((e) => e.kind === 'name');
  const name = cleanName(typed);
  if (naming && !name) return { state, events: [] };

  const next = structuredClone(state);
  const levelBefore = levelFor(next.character.xp);
  /** @type {GameEvent[]} */
  const events = [];
  const { dice, commit } = diceFrom(next);
  let to = choice.to;
  /** @type {import('./minigames.js').Minigame | null} */
  let game = null;
  for (const effect of choice.effects) {
    if (effect.kind === 'roll') {
      // A die for the outcome (D192): the arrow on a hit, its own slide on a miss.
      const roll = rollChoice(next, effect, dice.events);
      events.push(roll);
      if (!roll.made) to = effect.else;
    } else if (effect.kind === 'catch') {
      // A catch roll at once (14.1, D206): the arrow if it's landed, its own slide if it gets away.
      const out = catchRoll(next, effect.species, dice);
      events.push(...out.events);
      if (!out.caught) to = effect.else;
    } else if (effect.kind === 'play') {
      // A minigame (14.1, D206): what it needs rolled now, from its own stream; the event waits on the result.
      // `again` (D234) plays the last one of the game again: its seed, nothing rolled; so does a fixed `seed`
      // (14.5, the racing league: each race always the same course).
      const last = next.lastMinigame;
      const rolled = effect.seed !== undefined ? { gaps: [], seed: effect.seed }
        : effect.again && last?.game === effect.game ? { gaps: [], seed: last.seed } : rollMinigame(effect.game, dice.minigames);
      game = { game: effect.game, species: effect.species, ...rolled, setup: effect.setup ?? null, win: to, lose: effect.else, moved: false };
    } else if (effect.kind === 'name') {
      // The name the player typed (D250), kept in the save from now on.
      next.names = { ...(next.names ?? {}), [effect.id]: name };
      events.push({ type: 'event-named', id: effect.id, name });
    } else events.push(...applyEffect(next, effect, dice));
  }
  next.streams = commit();
  levelUp(next, levelBefore, events);
  const moved = choice.effects.some((e) => e.kind === 'go' || (e.kind === 'place' && !e.open));
  if (game) {
    // The event stays open on this slide, hidden, until the game is over (finishMinigame).
    next.minigame = { ...game, moved };
    events.push({ type: 'minigame-started', game: game.game });
    return { state: next, events };
  }
  return { state: next, events: [...events, ...goOn(next, event.id, to, moved)] };
}

/**
 * After a choice, or a minigame it started: a place it hid with the player in
 * it (8.19), then the next slide, or the end.
 * @param {GameState} state  Changed in place.
 * @param {string} id  The event's.
 * @param {string} to  The next slide, or `end`.
 * @param {boolean} moved  The choice moved the player, or closed the place they're at.
 * @returns {GameEvent[]}
 */
function goOn(state, id, to, moved) {
  const hid = leaveHidden(state);
  /** @type {GameEvent[]} */
  const events = [...hid];
  // The fish a `trigger: catch` event is about stays with it from slide to slide (14.2, D207).
  state.event = to === 'end' ? null : { ...state.event, id, slide: to };
  if (!state.event) {
    events.push({ type: 'event-ended', event: id });
    // Moved by the event: arriving there happens now it's closed (R17.3), so
    // a place's greeting can start.
    if (hid.length || moved) events.push(...arrive(state));
  }
  return events;
}

/**
 * A minigame is over (14.1, D206): the event goes on to the choice's arrow on a
 * win, or the slide after its `else` on a loss. A reload mid-game is a loss
 * (the page calls this with `won` false).
 * @param {GameState} state
 * @param {boolean} won
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function finishMinigame(state, won) {
  if (!state.minigame || !state.event) return { state, events: [] };
  const next = structuredClone(state);
  const game = /** @type {import('./minigames.js').Minigame} */ (next.minigame);
  next.minigame = null;
  // Kept for `play: … again` (D234): the same course raced again.
  if (game.seed !== undefined) next.lastMinigame = { game: game.game, seed: game.seed };
  /** @type {GameEvent[]} */
  const events = [{ type: 'minigame-ended', game: game.game, won }];
  events.push(...goOn(next, /** @type {{ id: string }} */ (next.event).id, won ? game.win : game.lose, game.moved));
  return { state: next, events };
}

/**
 * An event's catch roll (14.1, D206): a fish of the species, rolled as one on the
 * line would be, and the player's d20 and Fishing Skill against its d20 and
 * difficulty; a natural 20 lands it unless the fish's own d20 is a 20 too
 * (D96), as in the dive. Caught, it goes in the bucket (a full bucket holds
 * it back for the player to choose, D59).
 * @param {GameState} state  Changed in place.
 * @param {string} species
 * @param {Record<string, Dice>} dice  The choice's: the `events` stream for the fish and the d20s.
 * @returns {{ caught: boolean, events: GameEvent[] }}
 */
function catchRoll(state, species, dice) {
  const values = valuesFor(state);
  const fish = rollFish(species, { fishSizeBand: values.flat.fishSizeBand, fishDifficulty: values.flat.fishDifficulty, fishXp: values.flat.fishXp }, dice.events, {
    condition: dice.condition,
  });
  const skill = applyValue(values, 'fishingSkill', dice.effects).total;
  const fishRoll = dice.events.roll20();
  const player = dice.events.roll20();
  const required = fishRoll + fish.difficulty;
  const total = player + skill;
  const roll = { player, total, fishRoll, required };
  const bucketSize = values.flat.bucketSize;
  const full = fishInBucket(state) >= bucketSize;
  const caught = ((player === 20 && fishRoll !== 20) || total >= required) && !(full && state.pendingCatch);
  if (!caught) return { caught, events: [{ type: 'event-catch', fish, caught, ...roll }] };
  catchFish(state, fish, bucketSize);
  return { caught, events: [{ type: 'event-catch', fish, caught, ...roll }, ...(state.pendingCatch ? [{ type: 'bucket-full' }] : [])] };
}

/**
 * A choice's roll (D192): the die, from the `events` stream, with Luck added
 * through luckOf (D150) if it says so, and whatever else it adds. The log
 * shows only the die and whether it was enough, since Luck is hidden (R6.7).
 * @param {GameState} state
 * @param {{ die: string, luck: boolean, add: number, target: number }} roll
 * @param {Dice} dice  The `events` stream.
 * @returns {GameEvent & { made: boolean }}
 */
function rollChoice(state, roll, dice) {
  const result = EVENT_DICE[roll.die](dice);
  const total = result + (roll.luck ? luckOf(state) : 0) + roll.add;
  return { type: 'event-roll', die: roll.die, result, total, target: roll.target, made: total >= roll.target };
}

/**
 * @param {GameState} state  Changed in place.
 * @param {Effect} effect
 * @param {Record<string, Dice>} dice  The `events` stream for a trade's reward (7.9), the
 *   `weather` stream for time passing (R17.2).
 * @returns {GameEvent[]}  For the log. Luck is hidden (R6.7), and flags and counters too.
 */
function applyEffect(state, effect, dice) {
  switch (effect.kind) {
    case 'luck':
      state.character.luck += effect.add;
      return [];
    case 'xp':
      state.character.xp += effect.add;
      return [{ type: 'event-xp', xp: effect.add }];
    case 'item': {
      if (effect.add > 0) {
        const stack = state.bags.find((b) => b.id === effect.id);
        if (stack) stack.count += effect.add;
        else state.bags.push({ id: effect.id, count: effect.add });
        state.found[effect.id] = (state.found[effect.id] ?? 0) + effect.add;
        return [{ type: 'event-gained', item: effect.id, count: effect.add }];
      }
      // A tally (8.22, D197): only what the counter still lacks, counted into it.
      const lost = takeFromBags(state, effect.id, effect.tally ? tallyTakes(state, /** @type {any} */ (effect)) : -effect.add);
      if (effect.tally) state.flags[effect.tally.name] = counter(state, effect.tally.name) + lost;
      return lost > 0 ? [{ type: 'event-lost', item: effect.id, count: lost }] : [];
    }
    case 'flag':
      if (effect.set) state.flags[effect.name] = true;
      else {
        delete state.flags[effect.name];
        // `clear:` stops a timer of the name too (8.17).
        if (state.timers?.[effect.name]) delete state.timers[effect.name];
      }
      return [];
    case 'timer': {
      // A day of the next half of the year (8.20), from the `events` stream: so at most one a half.
      if (effect.unit === 'half-year') {
        state.timers = { ...state.timers, [effect.name]: { time: nextHalfYear(state.time, dice.events) } };
        return [];
      }
      // Once a day (D241, D249): it runs out at the next sunrise, however near, not 24 hours on.
      if (effect.unit === 'sunrise') {
        state.timers = { ...state.timers, [effect.name]: { time: nextSunrise(state.time) } };
        return [];
      }
      // From now (8.17): a fixed length, or a die from the `events` stream and what it adds; at least 1.
      const length = Math.max(1, (effect.die ? EVENT_DICE[effect.die](dice.events) : 0) + effect.add);
      /** @type {Timer} */
      const timer = effect.unit === 'casts' ? { casts: state.book.casts + length } : { time: state.time + length * DAY };
      if (effect.here) Object.assign(timer, { location: state.location, spot: state.spot });
      state.timers = { ...state.timers, [effect.name]: timer };
      return [];
    }
    case 'table':
      return gainFromTable(state, effect.table, dice.events);
    case 'count':
      state.flags[effect.name] = counter(state, effect.name) + effect.add;
      return [];
    case 'fish': {
      if (effect.tally) {
        // A tally (8.22, D197): only what the counter still lacks, counted into it.
        const taken = takeFish(state, { ...effect, count: tallyTakes(state, /** @type {any} */ (effect)) }, dice.events);
        state.flags[effect.tally.name] = counter(state, effect.tally.name) + taken.reduce((n, t) => n + t.count, 0);
        return taken.map(({ fish, count }) => ({ type: 'event-lost-fish', fish, count }));
      }
      // A rolled count (14.3): the die from the `events` stream, then as many as there are, up to it.
      const count = effect.die ? EVENT_DICE[effect.die](dice.events) : effect.count;
      const lost = takeFish(state, { ...effect, count }, dice.events).map(({ fish, count }) => ({ type: 'event-lost-fish', fish, count }));
      // The whole bucket (8.30, D231): a fish waiting for room in it goes too, and what it lit goes dark (D215).
      if (effect.which === 'all' && state.pendingCatch) {
        const fish = state.pendingCatch;
        state.pendingCatch = null;
        for (const [id, lit] of Object.entries(state.lit)) if (lit.fish && sameFish(lit.fish, fish)) delete state.lit[id];
        lost.push({ type: 'event-lost-fish', fish, count: 1 });
      }
      return lost;
    }
    case 'land': {
      // A fish straight into the bucket, no catch roll (8.30, D231): rolled as an event's catch roll rolls it, from the
      // `events` stream, then caught as any fish is (the book, its XP; a full bucket asks which to let go, D59).
      const values = valuesFor(state);
      const fish = rollFish(effect.species, { fishSizeBand: values.flat.fishSizeBand, fishDifficulty: values.flat.fishDifficulty, fishXp: values.flat.fishXp }, dice.events, {
        condition: dice.condition,
      });
      catchFish(state, fish, values.flat.bucketSize);
      return [{ type: 'event-landed', fish }, ...(state.pendingCatch ? [{ type: 'bucket-full' }] : [])];
    }
    case 'go': {
      // Moved by an event (7.6): the surface features stay behind, as with travel.
      // Somewhere out of the demo: where a new game starts instead (D228).
      const start = content.rules['new-game'];
      const target = spotInDemo(effect.location, effect.spot ?? content.locations[effect.location]?.spots?.[0]?.id) ? effect : start;
      const loc = content.locations[target.location];
      partFish(state);
      // Where they came from, for a place that hides (D196).
      state.cameFrom = { location: state.location, spot: state.spot };
      state.location = target.location;
      state.spot = target.spot ?? loc.spots?.[0]?.id ?? null;
      state.features = [];
      // As with travel: a lit ability goes dark, and coming into the room the aquarium has had its days (D96, D152).
      state.lit = {};
      // The choice's own dice: it commits them once all its effects are done (D53).
      const meals = loc?.town && state.spot === 'room' ? tankMeals(state, dice) : [];
      return [{ type: 'moved', location: state.location, spot: state.spot }, ...meals];
    }
    case 'lock':
      // Held where they are until an event unlocks them (R10.8, D51).
      state.locked = effect.set ? state.location : null;
      return [];
    case 'trade':
      return tradeJunk(state, effect.table, dice.events);
    case 'pick': {
      // One not picked before, at random from the `events` stream (13.22, D204): the junk collector's next tale.
      const left = [];
      for (let k = 1; k <= effect.of; k++) if (!state.flags[`${effect.name}-${k}`]) left.push(k);
      const k = left.length ? left[dice.events.getRandomNumber(0, left.length - 1)] : 0;
      if (k) state.flags[`${effect.name}-${k}`] = true;
      state.flags[effect.name] = k;
      return [];
    }
    case 'pool': {
      // A fish of the species joins the pool here, met, as one let go (14.2, D207): the biggest it grows, if it says
      // so; naming an event its catch starts. From the `events` stream: no draw from the pool's own (D53).
      // As the pool's own fish, none of the player's values (D153, D210): the cast that hooks it adds them.
      const top = sizeBands().length - 1;
      const fish = rollFish(effect.species, { fishSizeBand: 0, fishDifficulty: 0, fishXp: 0 }, dice.events, {
        ...(effect.biggest ? { minBand: top } : {}),
        condition: dice.condition,
      });
      joinPool(state, { ...fish, ...(effect.biggest ? { size: content.fish[effect.species].size.max } : {}), ...(effect.event ? { event: effect.event } : {}) });
      return [];
    }
    case 'release': {
      // The fish this event is about, back to the water for good (14.2, D207): out of the bucket, or the one waiting
      // for room in it; not into the pool.
      const fish = state.event?.fish;
      if (!fish) return [];
      if (state.pendingCatch && sameFish(state.pendingCatch, fish)) {
        state.pendingCatch = null;
        // Not kept, so what it lit while the choice waited goes dark (D215).
        for (const [id, lit] of Object.entries(state.lit)) if (lit.fish && sameFish(lit.fish, fish)) delete state.lit[id];
      } else {
        const stack = state.bucket.find((b) => sameFish(b.fish, fish));
        if (!stack) return [];
        unstackFish(stack);
        state.bucket = state.bucket.filter((b) => b.count > 0);
      }
      return [{ type: 'event-released', fish }];
    }
    case 'buff':
      return giveBuff(state, effect.id);
    case 'act':
      // An act that moves the player's standing with the groups, and the see-saw (8.39, D261).
      return standingAct(state, effect.id);
    case 'shop':
      // The barter window, once the event has closed (R18.2). The Tinker's stock changes as his opens, if it has run
      // out (D279), from the `tinker` stream.
      state.shop = effect.id;
      if (effect.id === TINKER) restock(state, dice.tinker);
      return [];
    case 'wait': {
      const minutes = effect.hours === 'morning' ? minutesToMorning(state.time) : effect.hours * 60;
      return [{ type: 'waited', minutes }, ...passTime(state, minutes, dice)];
    }
    case 'sleep': {
      // Until the next morning, waking rested (R17.4).
      const minutes = minutesToMorning(state.time);
      return [{ type: 'slept', minutes }, ...passTime(state, minutes, dice, { asleep: true }), ...giveBuff(state, 'rested')];
    }
    case 'set':
      // Every piece of the set in the bags, handed in (8.7).
      return setPieces(effect.set).flatMap((id) => {
        const lost = takeFromBags(state, id, countInBags(state, id));
        return lost > 0 ? [{ type: 'event-lost', item: id, count: lost }] : [];
      });
    case 'place': {
      state.places = { ...state.places, [effect.location]: effect.open ? 'open' : 'closed' };
      /** @type {GameEvent[]} */
      const out = [{ type: effect.open ? 'place-opened' : 'place-closed', location: effect.location }];
      // Closed with the player in it: back to where a new game starts.
      if (!effect.open && state.location === effect.location) {
        const start = content.rules['new-game'];
        if (state.locked === effect.location) state.locked = null;
        // As with `go`: the big fish stay behind with their fish, and a lit ability goes dark.
        partFish(state);
        state.cameFrom = { location: state.location, spot: state.spot };
        state.location = start.location;
        state.spot = start.spot;
        state.features = [];
        state.lit = {};
        out.push({ type: 'moved', location: start.location, spot: start.spot });
      }
      return out;
    }
    case 'learn':
      // Told of it, not found (R4.5): a spot shows on the map, a fish or item in the journal.
      return learn(state, effect.location, effect.what, effect.id, 'heard') && effect.what === 'spot'
        ? [{ type: 'spot-learned', location: effect.location, spot: effect.id }]
        : [];
    default:
      return [];
  }
}

/**
 * When a `next half-year` timer runs out (8.20): the start of a day in the
 * half of the year after the one `time` is in, each day as likely as the next.
 * The halves are the calendar's (spring and summer, autumn and winter: 56 days
 * each), so a visitor set again on each visit comes at most once a half.
 * @param {number} time  The game minute now.
 * @param {Dice} dice  The `events` stream.
 */
export function nextHalfYear(time, dice) {
  const half = (seasons().length * TIME.seasonDays) / 2;
  const start = (Math.floor(Math.floor(time / DAY) / half) + 1) * half;
  return (start + dice.getRandomNumber(0, half - 1)) * DAY;
}

/**
 * Takes fish out of the bucket for an event (7.8): the least valuable first
 * (lowest rarity, then smallest), the smallest of a species, the least
 * valuable of a rarity or rarer (8.17), or the rarest (highest rarity, then
 * largest). As many as there are, up to the count. Half: half the fish in the
 * bucket, rounded up, each picked at random from the `events` stream (8.17). All: every one (8.30, D231).
 * @param {GameState} state  Changed in place.
 * @param {{ which: 'any' | 'species' | 'rarest' | 'rarity' | 'half' | 'all', species: string | null, rarity?: string, count: number }} what
 * @param {Dice} dice  The `events` stream, for half.
 * @returns {{ fish: import('./fish.js').FishInstance, count: number }[]}  What went, a line per kind of fish.
 */
function takeFish(state, what, dice) {
  const rank = (/** @type {import('./fish.js').FishInstance} */ f) => RARITIES.indexOf(f.rarity) * 10000 + f.size;
  const inBucket = () => state.bucket.reduce((n, b) => n + b.count, 0);
  const count = what.which === 'half' ? Math.ceil(inBucket() / 2) : what.which === 'all' ? inBucket() : what.count;
  /** @type {{ fish: import('./fish.js').FishInstance, count: number }[]} */
  const taken = [];
  for (let i = 0; i < count; i++) {
    const stacks = state.bucket.filter((b) => (what.which !== 'species' || b.fish.species === what.species) && (what.which !== 'rarity' || ofRarity(b.fish, what.rarity)));
    if (!stacks.length) break;
    let stack;
    if (what.which === 'half') {
      // One fish of all those in the bucket, each as likely as the next.
      let n = dice.getRandomNumber(1, inBucket());
      stack = stacks.find((b) => (n -= b.count) <= 0) ?? stacks[stacks.length - 1];
    } else stack = stacks.reduce((a, b) => ((what.which === 'rarest' ? rank(b.fish) > rank(a.fish) : rank(b.fish) < rank(a.fish)) ? b : a));
    unstackFish(stack);
    const line = taken.find((t) => t.fish === stack.fish);
    if (line) line.count++;
    else taken.push({ fish: stack.fish, count: 1 });
    state.bucket = state.bucket.filter((b) => b.count > 0);
  }
  return taken;
}

/**
 * Is this complete junk (7.9, D112)? Gray, good for nothing; stuff, used for
 * something, is never traded away.
 * @param {string} id
 */
export function uselessJunk(id) {
  return content.items[id]?.category === 'junk';
}

/**
 * Every useless junk item in the bags goes (equipped items are safe, D83);
 * their values are added up, and the reward is picked from the table's
 * richest tier the total reaches (7.9). A unique reward already found is
 * left out (R8.10).
 * @param {GameState} state  Changed in place.
 * @param {string} tableId
 * @param {Dice} dice
 * @returns {GameEvent[]}
 */
function tradeJunk(state, tableId, dice) {
  const given = state.bags.filter((b) => uselessJunk(b.id));
  if (!given.length) return [];
  const total = given.reduce((sum, b) => sum + (content.items[b.id].value ?? 0) * b.count, 0);
  state.bags = state.bags.filter((b) => !given.includes(b));
  /** @type {GameEvent[]} */
  const events = given.map((b) => ({ type: 'event-lost', item: b.id, count: b.count }));
  /** @type {{ id: string, weight: number, min: number, count?: number }[]} */
  const rewards = (content.tables[tableId]?.rewards ?? []).filter((/** @type {{ id: string }} */ r) => !(content.items[r.id]?.unique && state.found[r.id]));
  const tier = Math.max(-1, ...rewards.filter((r) => r.min <= total).map((r) => r.min));
  const reward = pick(rewards.filter((r) => r.min === tier), dice);
  if (reward) {
    const count = reward.count ?? 1;
    const stack = state.bags.find((b) => b.id === reward.id);
    if (stack) stack.count += count;
    else state.bags.push({ id: reward.id, count });
    state.found[reward.id] = (state.found[reward.id] ?? 0) + count;
    events.push({ type: 'event-gained', item: reward.id, count });
  }
  return events;
}

/**
 * One reward from a loot table (8.17), by weight, from the `events` stream. A
 * unique reward already found is left out (R8.10), as in a trade.
 * @param {GameState} state  Changed in place.
 * @param {string} tableId
 * @param {Dice} dice
 * @returns {GameEvent[]}
 */
function gainFromTable(state, tableId, dice) {
  /** @type {{ id: string, weight: number, count?: number }[]} */
  const rewards = (content.tables[tableId]?.rewards ?? []).filter((/** @type {{ id: string }} */ r) => !(content.items[r.id]?.unique && state.found[r.id]));
  const reward = pick(rewards, dice);
  if (!reward) return [];
  const count = reward.count ?? 1;
  const stack = state.bags.find((b) => b.id === reward.id);
  if (stack) stack.count += count;
  else state.bags.push({ id: reward.id, count });
  state.found[reward.id] = (state.found[reward.id] ?? 0) + count;
  return [{ type: 'event-gained', item: reward.id, count }];
}

/**
 * A set's pieces (8.7): the items that say they belong to it, retired ones
 * aside.
 * @param {string} set
 * @returns {string[]}
 */
export function setPieces(set) {
  return Object.values(content.items)
    .filter((i) => i.set === set && !i.retired)
    .map((i) => i.id)
    .sort();
}

/**
 * @param {GameState} state
 * @param {string} id
 */
function countInBags(state, id) {
  return state.bags.filter((b) => b.id === id).reduce((n, b) => n + b.count, 0);
}

/**
 * Takes up to `count` of an item out of the bags. Equipped items aren't in
 * the bags (D83), so they are safe.
 * @param {GameState} state  Changed in place.
 * @param {string} id
 * @param {number} count
 * @returns {number} How many were taken.
 */
function takeFromBags(state, id, count) {
  let left = count;
  for (const stack of state.bags) {
    if (stack.id !== id || left === 0) continue;
    const n = Math.min(stack.count, left);
    stack.count -= n;
    left -= n;
  }
  state.bags = state.bags.filter((b) => b.count > 0);
  return count - left;
}

/**
 * The character's Luck as events see it: its own, a marimo's while one is
 * in the bags (D150, folklore: the moss balls of Lake Akan bring luck), and its
 * people's (D277: things always come right for humans in the end).
 * @param {GameState} state
 */
export function luckOf(state) {
  const marimo = state.bags.some((b) => b.id === 'marimo') ? content.rules.plants?.luck ?? 0 : 0;
  return state.character.luck + marimo + peopleLuck(playerPeople(state));
}
