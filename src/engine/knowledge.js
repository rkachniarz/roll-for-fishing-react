// @ts-check
// What the player knows of each location (docs/spec.md, R4.4, R4.5, R5.3,
// R11.8; D23, D58; DEV_PLAN 8.1, 8.5): its spots, and what can be found there.
//
// A location's list is finite: every fish its spots hold and every item its
// treasure and junk lists hold (rift fish and bench-only items aside), so its
// completion is a percentage. Nothing on the list shows until the player knows
// of it: by finding it there, by a fish getting away there, or by an event
// telling them (`learn:`). Spots are known from the start unless the location
// says otherwise: a spot with `learnAfter` is noticed after that many casts at
// its location, and an event can point one out; one marked `toldOnly` only an event
// can (D229). A spot with `needs` (event
// words, read by `npm run content`) is there only while they are met (8.17):
// hidden, it isn't on the map or in town, and can't be gone to. A spot out of
// the demo (`content/rules/demo.json`, D228) shows greyed on the map once
// known, can't be gone to, and its fish and items don't count to completion.
//
// The state keeps `known`: "lake:fish:roach" -> 'found' or 'heard', and
// "lake:spot:swamp" -> 'heard'; and `castsAt`, casts gone out per location.

import { content } from '../generated/content.js';
import { levelFor } from './state.js';
// events.js imports this file too: only functions cross, called long after both have loaded.
import { meetsAll } from './events.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {'fish' | 'item' | 'spot'} KnownKind */

/** @param {string} location @param {KnownKind} kind @param {string} id */
export const knownKey = (location, kind, id) => `${location}:${kind}:${id}`;

/**
 * Everything that can be found at a location (R4.4): fish from every spot,
 * items from its treasure and junk lists and its spots'. Retired content and
 * rift fish (a perk's, D104) don't count, nor do bench-only items.
 * @param {string} location
 * @param {{ demo?: boolean }} [options]  `demo: false` counts the spots out of the demo too (D228).
 * @returns {{ fish: string[], items: string[] }}
 */
export function locationList(location, { demo = true } = {}) {
  const loc = content.locations[location];
  /** @type {Set<string>} */
  const fish = new Set();
  /** @type {Set<string>} */
  const items = new Set();
  /** @param {{ id?: string, table?: string }[] | undefined} list @param {Set<string>} into */
  const add = (list, into) => {
    for (const e of list ?? []) {
      const ids = e.table ? content.tables[e.table].entries.map((/** @type {{ id: string }} */ x) => x.id) : [e.id];
      for (const id of ids) into.add(id);
    }
  };
  // A spot out of the demo is out of play, and so is what only it holds (D228).
  const spots = (loc.spots ?? []).filter((/** @type {{ id: string }} */ s) => !demo || spotInDemo(location, s.id));
  for (const part of [loc, ...spots]) {
    add(part.fish, fish);
    add(part.treasure, items);
    add(part.junk, items);
  }
  return {
    fish: [...fish].filter((id) => !content.fish[id].retired && !content.fish[id].rift),
    items: [...items].filter((id) => !content.items[id].retired && !content.items[id].devOnly && (!demo || itemInDemo(id))),
  };
}

/**
 * Is this location on the map (R11.2, 8.2)? Open unless it's hidden until
 * opened, or a quest closed it.
 * @param {GameState} state
 * @param {string} location
 */
export function placeOpen(state, location) {
  const data = content.locations[location];
  if (!data || data.retired) return false;
  const now = state.places?.[location];
  return now === 'open' || (!data.hidden && now !== 'closed');
}

/**
 * Hidden locations whose map fragments have all been found open (8.2).
 * Changes `state` in place.
 * @param {GameState} state
 * @returns {import('./game.js').GameEvent[]}
 */
export function openByFragments(state) {
  /** @type {import('./game.js').GameEvent[]} */
  const events = [];
  for (const loc of Object.values(content.locations)) {
    if (!loc.fragments || placeOpen(state, loc.id) || state.places?.[loc.id] === 'closed') continue;
    const pieces = Object.values(content.items).filter((i) => i.fragmentOf === loc.id && state.found[i.id]).length;
    if (pieces < loc.fragments) continue;
    state.places = { ...state.places, [loc.id]: 'open' };
    events.push({ type: 'place-opened', location: loc.id, by: 'fragments' });
  }
  return events;
}

/**
 * Is this spot in the demo (D228)? `content/rules/demo.json` switches spots
 * off for now: known of or not, nobody goes there, and what only they hold is
 * out of play.
 * @param {string} location
 * @param {string | null | undefined} spot
 */
export function spotInDemo(location, spot) {
  return !(spot && content.rules.demo?.disabled?.[location]?.includes(spot));
}

/**
 * Has this location a spot in the demo (D228)? A location without spots (none
 * yet) counts as in.
 * @param {string} location
 */
export function placeInDemo(location) {
  const spots = content.locations[location]?.spots ?? [];
  return !spots.length || spots.some((/** @type {{ id: string }} */ s) => spotInDemo(location, s.id));
}

/**
 * Is this event in the demo (D228)? Not if it needs to be at a spot or
 * location out of it, or tells the player of a spot out of it: a quest that
 * leads there would never end. A `go:` there doesn't count: it lands at the
 * new game's start instead.
 * @param {string} id
 */
export function eventInDemo(id) {
  const event = content.events[id];
  if (!event) return true;
  /** @param {string} spot */
  const where = (spot) => Object.values(content.locations).find((l) => l.spots?.some((/** @type {{ id: string }} */ s) => s.id === spot))?.id;
  for (const need of event.needs ?? []) {
    if (need.kind === 'location' && !placeInDemo(need.id)) return false;
    if (need.kind === 'spot' && !spotInDemo(/** @type {string} */ (where(need.id)), need.id)) return false;
  }
  for (const slide of Object.values(event.slides ?? {})) {
    for (const choice of /** @type {any} */ (slide).choices ?? []) {
      for (const effect of choice.effects ?? []) {
        if (effect.kind === 'learn' && effect.what === 'spot' && !spotInDemo(effect.location, effect.id)) return false;
      }
    }
  }
  return true;
}

/**
 * Is this item in the demo (D228)? Not a map fragment of a location with no
 * spot in it, nor an item whose event is out of it: neither is found.
 * @param {string} id
 */
export function itemInDemo(id) {
  const item = content.items[id];
  if (!item) return true;
  if (item.fragmentOf && !placeInDemo(item.fragmentOf)) return false;
  return !item.event || eventInDemo(item.event);
}

/**
 * Is this spot one the player knows of (R11.8, D58)?
 * @param {GameState} state
 * @param {string} location
 * @param {string} spot
 */
export function spotKnown(state, location, spot) {
  const data = content.locations[location]?.spots?.find((/** @type {{ id: string }} */ s) => s.id === spot);
  if (!data) return false;
  // A place that comes and goes (8.17): there only while its needs are met (a caravan's camp, soldiers' post).
  if (data.needs?.length && !meetsAll(state, data.needs)) return false;
  // Told of only by an event (D229), noticed after so many casts, or known from the start.
  const told = Boolean(state.known[knownKey(location, 'spot', spot)]);
  return data.toldOnly ? told : data.learnAfter === undefined || told;
}

/**
 * @typedef {object} MapMark
 * @property {string} location
 * @property {string} spot  Where going there arrives: a town's first known place.
 * @property {number} x  In the map picture's pixels (src/generated/map-paper.js).
 * @property {number} y
 * @property {boolean} here  The player is there (in a town: at any of its places).
 * @property {boolean} town  The whole town, one mark.
 * @property {boolean} [off]  Out of the demo (D228): drawn greyed, and can't be gone to.
 */

/**
 * The marks on the map (12.1): every known spot with a place on it (`map`),
 * at every location on the map; a town is one mark, at the town's `map`. A
 * spot with no `map` can't be gone to from the map. A spot out of the demo
 * is marked `off` (D228); a town's mark goes to its first spot in it.
 * @param {GameState} state
 * @returns {MapMark[]}
 */
export function mapMarks(state) {
  /** @type {MapMark[]} */
  const marks = [];
  for (const loc of Object.values(content.locations)) {
    if (!placeOpen(state, loc.id)) continue;
    const known = (loc.spots ?? []).filter((/** @type {{ id: string }} */ s) => spotKnown(state, loc.id, s.id));
    if (loc.town) {
      const first = known.find((/** @type {{ id: string }} */ s) => spotInDemo(loc.id, s.id)) ?? known[0];
      if (loc.map && first) {
        const off = !spotInDemo(loc.id, first.id);
        marks.push({ location: loc.id, spot: first.id, x: loc.map.x, y: loc.map.y, here: state.location === loc.id, town: true, ...(off ? { off } : {}) });
      }
      continue;
    }
    for (const spot of known) {
      if (!spot.map) continue;
      const off = !spotInDemo(loc.id, spot.id);
      marks.push({ location: loc.id, spot: spot.id, x: spot.map.x, y: spot.map.y, here: state.location === loc.id && state.spot === spot.id, town: false, ...(off ? { off } : {}) });
    }
  }
  return marks;
}

/**
 * The player learns of something at a location. Found outranks heard of.
 * Changes `state` in place.
 * @param {GameState} state
 * @param {string} location
 * @param {KnownKind} kind
 * @param {string} id
 * @param {'found' | 'heard'} how
 * @returns {boolean}  Whether it was news.
 */
export function learn(state, location, kind, id, how) {
  const key = knownKey(location, kind, id);
  const was = state.known[key];
  if (was === 'found' || was === how) return false;
  state.known[key] = how;
  return was === undefined || how === 'found';
}

/**
 * A cast gone out at the player's location: counted, and any spot it's now
 * time to notice is learned (R11.8). Changes `state` in place.
 * @param {GameState} state
 * @returns {import('./game.js').GameEvent[]}
 */
export function noticeSpots(state) {
  const loc = content.locations[state.location];
  const casts = (state.castsAt[state.location] ?? 0) + 1;
  state.castsAt[state.location] = casts;
  /** @type {import('./game.js').GameEvent[]} */
  const events = [];
  for (const spot of loc.spots ?? []) {
    if (spot.learnAfter === undefined || casts < spot.learnAfter) continue;
    if (learn(state, state.location, 'spot', spot.id, 'heard')) events.push({ type: 'spot-learned', location: state.location, spot: spot.id });
  }
  return events;
}

/**
 * How much of a location's list has been found (R4.4); retired content left out
 * (R4.6).
 * @param {GameState} state
 * @param {string} location
 */
export function completion(state, location) {
  const list = locationList(location);
  const ids = [...list.fish.map((id) => knownKey(location, 'fish', id)), ...list.items.map((id) => knownKey(location, 'item', id))];
  const found = ids.filter((k) => state.known[k] === 'found').length;
  return { found, total: ids.length };
}

/**
 * Does the player see a location's completion (R5.3)? From a level in
 * rules/levels.json (`reveal.completion`), or a perk or item with
 * `revealCompletion` (D107).
 * @param {GameState} state
 * @param {import('./values.js').Values} values
 */
export function completionShown(state, values) {
  const from = content.rules.levels.reveal?.completion;
  return (from !== undefined && levelFor(state.character.xp) >= from) || (values.flat.revealCompletion ?? 0) > 0;
}
