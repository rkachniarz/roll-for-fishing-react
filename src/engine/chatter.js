// @ts-check
// Chatter (8.23, D199): short lines floating over the people in a view and the
// class fish on the water, now and then: "CUSTOMER! APPROACH ME!" Each speaker's
// lines are in content/chatter/, named by a hotspot's or a class fish's
// `chatter`; a line is said only while its `needs` are met, in the event words
// (docs/events.md). Never written to the log.
//
// Each speaker has a clock of its own: it speaks once a minute, the first time
// a few seconds after the player arrives, the speakers in a view spread over
// the minute so their lines rarely overlap (when they do, both show), and each
// line stays SHOWS long. Which line is said is cosmetic: the page draws it from
// the `scenery` stream (D4), never from `events`, and the clocks are the page's
// alone, never saved. Like the rest of the engine, nothing here reads a clock
// (D7): `now` comes in. src/ui/chatter.js draws the lines.
//
// Trap: The clocks are kept by the speakers' keys, which carry where the player is: a speaker in a
//   new view is a new speaker, so arriving starts its clock afresh. Keep the location and spot in
//   the key, or a speaker met again elsewhere would carry its old clock along.

import { content } from '../generated/content.js';
import { meetsAll } from './events.js';
import { championClass, championsHere } from './champions.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./hotspots.js').Hotspot} Hotspot */

/** Once a minute each (the owner, 2026-11-29). */
export const EVERY = 60_000;
/** How long a line stays: the owner guessed 5 to 6 seconds. */
export const SHOWS = 6_000;
/** The first line after arriving: soon enough to be seen at all, not on the very first frame. A guess. */
export const FIRST = 2_500;

/**
 * @typedef {Object} Speaker  One who can speak in the view the player sees now.
 * @property {string} key      Unique in the game and in the view: where, what kind, which.
 * @property {string} chatter  Its file in content/chatter/.
 * @property {number} x        The bottom middle of where its line goes, in the play area's pixels.
 * @property {number} y
 */

/**
 * @typedef {Object} Clock  A speaker's clock, the page's alone (never saved).
 * @property {string} chatter
 * @property {number} x
 * @property {number} y
 * @property {number} next      When it next speaks.
 * @property {string | null} line  The string key of the line showing, or null.
 * @property {string | null} last  The line it said last, not said twice running while it has another.
 * @property {number} until     When the line showing goes.
 */

/**
 * The speakers in the view: the hotspots shown in it that have chatter (the
 * page passes those it draws, as only it knows which view is up), over their
 * heads; and the class fish at this spot, over their aura (D114).
 * @param {GameState} state
 * @param {Hotspot[]} hotspots
 * @returns {Speaker[]}
 */
export function speakersHere(state, hotspots) {
  const where = `${state.location}/${state.spot}`;
  /** @type {Speaker[]} */
  const out = [];
  for (const h of hotspots) {
    if (h.chatter && content.chatter[h.chatter]) out.push({ key: `${where}/hotspot/${h.id}`, chatter: h.chatter, x: h.x + h.w / 2, y: h.y - 2 });
  }
  if (!content.locations[state.location]?.town && !state.dive) {
    for (const c of championsHere(state)) {
      const id = championClass(c.class)?.chatter;
      // Above the aura's ring, which is 13 pixels across on either side and 5 up and down.
      if (id && content.chatter[id]) out.push({ key: `${where}/champion/${c.class}`, chatter: id, x: c.x, y: c.y - 8 });
    }
  }
  return out;
}

/**
 * The string keys of a speaker's lines that can be said now.
 * @param {GameState} state
 * @param {string} id  A file in content/chatter/.
 * @returns {string[]}
 */
export function linesNow(state, id) {
  const chatter = content.chatter[id];
  if (!chatter || chatter.retired) return [];
  return chatter.lines.filter((/** @type {any} */ l) => !l.retired && (!l.needs?.length || meetsAll(state, l.needs))).map((/** @type {any} */ l) => l.text);
}

/**
 * A line to say now, not the one said last if there is another; null for none.
 * @param {GameState} state
 * @param {string} id
 * @param {() => number} rand  The `scenery` stream (D4).
 * @param {string | null} [last]
 */
export function pickLine(state, id, rand, last = null) {
  const lines = linesNow(state, id);
  const fresh = lines.length > 1 && last ? lines.filter((l) => l !== last) : lines;
  if (!fresh.length) return null;
  return fresh[Math.floor(rand() * fresh.length)];
}

/**
 * The speakers in view now: a new one starts its clock, staggered across the
 * minute by its place among them; one gone takes its clock (and its line) with
 * it; one still there keeps its clock and follows where it is now (a rogue
 * fish slips away after every cast).
 * @param {Map<string, Clock>} clocks  Changed in place.
 * @param {Speaker[]} speakers
 * @param {number} now
 * @returns {boolean} Whether a line that was showing went with its speaker.
 */
export function seeSpeakers(clocks, speakers, now) {
  let gone = false;
  for (const [key, c] of clocks) {
    if (!speakers.some((s) => s.key === key)) {
      if (c.line) gone = true;
      clocks.delete(key);
    }
  }
  speakers.forEach((s, i) => {
    const c = clocks.get(s.key);
    if (c) {
      c.x = s.x;
      c.y = s.y;
      c.chatter = s.chatter;
    } else {
      clocks.set(s.key, { chatter: s.chatter, x: s.x, y: s.y, next: now + FIRST + Math.round((i * EVERY) / speakers.length), line: null, last: null, until: 0 });
    }
  });
  return gone;
}

/**
 * Each frame: lines whose time is up go, and speakers whose turn has come say
 * a line, if they have one whose needs are met (or stay quiet this minute). A
 * clock behind (a tab in the background stops the frames) starts again from
 * now, rather than catching up.
 * @param {Map<string, Clock>} clocks  Changed in place.
 * @param {GameState} state
 * @param {number} now
 * @param {() => number} rand  The `scenery` stream (D4).
 * @returns {boolean} Whether anything shown changed.
 */
export function tickChatter(clocks, state, now, rand) {
  let changed = false;
  for (const c of clocks.values()) {
    if (c.line && now >= c.until) {
      c.line = null;
      changed = true;
    }
    if (now < c.next) continue;
    c.next = now - c.next < EVERY ? c.next + EVERY : now + EVERY;
    const line = pickLine(state, c.chatter, rand, c.last);
    if (!line) continue;
    c.line = line;
    c.last = line;
    c.until = now + SHOWS;
    changed = true;
  }
  return changed;
}
