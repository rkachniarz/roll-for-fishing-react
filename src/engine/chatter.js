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
// The inn's crowd (8.34, D256): a guest speaks only when tapped (`tapOnly`, `sayNow`), a line from their group's
// file for their mood (a line's `moods`), with their name and job over it (`tag`); a farm guest's lines about the
// harvest only for their own ring's grade (a line's `harvests` and `rings`, 8.35, D259); a traveller's lines about the
// City only for the news they carry (a line's `city` and `reasons`, 8.38, D260), a dwarf's about Ferrstad likewise (a
// line's `ferrstad` and `ferrstadReasons`, 8.42, D263); lines about who else is in (8.39,
// D261) only while they are: a line's `with` (a group or a named person in the room), `feel` (how the speaker's group
// feels about that group now, warm or cool, standings.js) and `as` (someone in whose tie to the speaker's group has
// that `as`, D240: the Onion Grandma, the Wild Folk's khan).
//
// Calls (8.25, D201): a line marked `"call": true` is a person calling the
// player over. While a speaker has a call whose needs are met and it isn't
// quieted, a call is the line that speaker says, on the same clock; tapping the
// speaker's hotspot quiets its calls (tapHotspot, hotspots.js) until the
// request changes, and its other lines carry on meanwhile. The request is a key
// made from the speaker's calls (requestOf): which ones are met, where the
// player stands set aside, and the flags, counters and timers they read. The
// quiet is kept in the save (`state.quiet`, chatter id -> that key), an
// optional field: no save version.
//
// The peoples (8.15, D277): no one calls someone of their own people by their people. A line with a bare `{race}` is
// drawn only when the speaker's people differs from the player's (a speaker with none, a bird or a fish, always
// differs), and `npm run content` allows `{race}` only in calls and greetings; `{race|word}` says the word to one's
// own people. The words are filled where the line is drawn (src/ui/chatter.js, `raceWords`), from the clock's `race`.
// Greetings (`greetingFor`): a person tapped greets the player first, a line from content/chatter/greetings.json
// picked by the player's standing with the speaker's group (a line's `standings`) and whether their peoples are the
// same (a line's `peoples`).
//
// Trap: A call's key leaves out its `location` and `spot` words on purpose: walking away and back is
//   not a new request, so a call quieted in town stays quiet after a trip to the lake. What makes a
//   new request must be a flag, a counter or a timer the call's needs name (the Guild's man's calls
//   need `timer guild-wait`, which each visit sets anew).
//
// Trap: The clocks are kept by the speakers' keys, which carry where the player is: a speaker in a
//   new view is a new speaker, so arriving starts its clock afresh. Keep the location and spot in
//   the key, or a speaker met again elsewhere would carry its old clock along.

import { content } from '../generated/content.js';
import { meetsAll } from './events.js';
import { championClass, championsHere } from './champions.js';
import { feel, standingWith } from './standings.js';
import { playerPeople, raceDrawable } from './peoples.js';
import { t } from '../strings.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./hotspots.js').Hotspot} Hotspot */

/** Once a minute each (the owner, 2026-11-29). @knob */
export const EVERY = 60_000;
/** How long a line stays: the owner guessed 5 to 6 seconds. @knob */
export const SHOWS = 6_000;
/** The first line after arriving: soon enough to be seen at all, not on the very first frame. A guess. @knob */
export const FIRST = 2_500;

/**
 * @typedef {Object} Speaker  One who can speak in the view the player sees now.
 * @property {string} key      Unique in the game and in the view: where, what kind, which.
 * @property {string} chatter  Its file in content/chatter/.
 * @property {number} x        The bottom middle of where its line goes, in the play area's pixels.
 * @property {number} y
 * @property {string} [mood]   A guest's mood at the inn (8.34): only their lines for it, or for any mood.
 * @property {boolean} [tapOnly]  One of the inn's crowd (8.34, D256): speaks only when tapped (`sayNow`), never on
 *   the clock, so a full room isn't a wall of lines.
 * @property {string} [people]  The speaker's people, if they have one (a townsperson's, D277), for `{race}`.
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
 * @property {string} [mood]    The speaker's mood, if a guest's (8.34).
 * @property {string | null} [tag]  Who is speaking, shown over the line (8.34: a guest's name and job), until it goes.
 * @property {string} [people]  The speaker's people, if they have one (D277).
 * @property {Race} [race]  Whose people the line's `{race}` words are filled for (D277), set as the line is said.
 * @property {boolean} [greeted]  A person tapped has greeted the player (8.15, D277): their next taps are chatter.
 */

/**
 * @typedef {{ player: string, speaker?: string }} Race  The player's people and the speaker's, for a line's `{race}`
 *   words (8.15, D277, `raceWords`).
 * @typedef {{ people?: string, standing?: string }} Who  The speaker as a line about the peoples sees them (D277): their
 *   people, and the player's standing with their group (for a greeting's `standings`).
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
    if (!h.chatter || !content.chatter[h.chatter]) continue;
    const people = h.person ? content.people[h.person]?.people : undefined;
    out.push({
      key: `${where}/hotspot/${h.id}`,
      chatter: h.chatter,
      x: h.x + h.w / 2,
      y: h.y - 2,
      ...(h.guest ? { tapOnly: true, ...(h.mood ? { mood: h.mood } : {}) } : {}),
      ...(people ? { people } : {}),
    });
  }
  if (!content.locations[state.location]?.town && !state.dive && !state.jump) {
    for (const c of championsHere(state)) {
      const id = championClass(c.class)?.chatter;
      // Above the aura's ring, which is 13 pixels across on either side and 5 up and down.
      if (id && content.chatter[id]) out.push({ key: `${where}/champion/${c.class}`, chatter: id, x: c.x, y: c.y - 8 });
    }
  }
  return out;
}

/**
 * A speaker's lines still in use.
 * @param {string} id  A file in content/chatter/.
 * @returns {any[]}
 */
function linesOf(id) {
  const chatter = content.chatter[id];
  if (!chatter || chatter.retired) return [];
  return chatter.lines.filter((/** @type {any} */ l) => !l.retired);
}

/**
 * @typedef {{ ring: number, grade: import('./harvest.js').Grade }} HomeHarvest  A farm guest's own ring and its
 *   harvest (8.35, D259), for the lines with `harvests` and `rings`.
 * @typedef {import('./city.js').News} News  A traveller's news of the City (8.38, D260), for the lines with `city`
 *   and `reasons`.
 * @typedef {Object} Company  Who else is in the inn with a guest (8.39, D261), for the lines with `with`, `feel` and
 *   `as`.
 * @property {import('./people.js').Group} group  The speaker's own.
 * @property {import('./people.js').Group[]} groups  The groups of the others in.
 * @property {string[]} people  The named people among them, by id.
 * @property {Record<string, import('./people.js').Group>} groupOf  Each named person's group, by id.
 * @property {string[]} as  What the others are to the speaker's group (a tie's `as`, D240): `khan`.
 */

/**
 * Whether a line about who else is in can be said (8.39, D261): someone it names (`with`, a group or a named person)
 * is in, and, with `feel`, the speaker's group feels so about theirs now; `feel` alone, any other group in felt so;
 * `as`, someone in is that to the speaker's group.
 * @param {GameState} state @param {any} line @param {Company} [company]
 */
function companyMet(state, line, company) {
  if (!line.with && !line.feel && !line.as) return true;
  if (!company) return false;
  if (line.as && !company.as.includes(line.as)) return false;
  const named = line.with
    ? line.with.flatMap((/** @type {string} */ w) => (company.people.includes(w) ? [company.groupOf[w]] : company.groups.includes(w) ? [w] : []))
    : company.groups.filter((g) => g !== company.group);
  if (line.with && !named.length) return false;
  return !line.feel || named.some((g) => g !== company.group && feel(state, company.group, g) === line.feel);
}

/**
 * Whether a line about the peoples can be said to the player by this speaker (8.15, D277): a bare `{race}` only when
 * their peoples differ, `peoples` (`same` or `differ`) as it says, `standings` only at one of those steps with the
 * speaker's group.
 * @param {GameState} state @param {any} line @param {Who} [who]
 */
function peoplesMet(state, line, who) {
  const player = playerPeople(state);
  if (!raceDrawable(t(line.text), player, who?.people)) return false;
  if (line.peoples && (line.peoples === 'same') !== (who?.people === player)) return false;
  return !line.standings || (who?.standing !== undefined && line.standings.includes(who.standing));
}

/**
 * Whether a line can be said now: its needs met, and for a guest at the inn, in a mood it is for (8.34) and, for a
 * line about the harvest, from a ring whose harvest it is for (8.35, D259) and, for a line about the City, by a
 * traveller carrying news of a mood (`city`) and a reason (`reasons`) it is for (8.38, D260); and with the company it
 * is about in (8.39, D261, `companyMet`); for a line about Ferrstad, by a dwarf carrying news of it (`ferrstad`,
 * `ferrstadReasons`, 8.42, D263); a line about the peoples only to whom it suits (`peoplesMet`, D277).
 * @param {GameState} state @param {any} line @param {string} [mood] @param {HomeHarvest} [harvest] @param {News} [news]
 * @param {Company} [company] @param {News} [ferrstad] @param {Who} [who]
 */
const metNow = (state, line, mood, harvest, news, company, ferrstad, who) =>
  peoplesMet(state, line, who) &&
  companyMet(state, line, company) &&
  (!line.moods || (mood !== undefined && line.moods.includes(mood))) &&
  (!line.harvests || (harvest !== undefined && line.harvests.includes(harvest.grade) && (!line.rings || line.rings.includes(harvest.ring)))) &&
  (!(line.city || line.reasons) || (news !== undefined && (!line.city || line.city.includes(news.mood)) && (!line.reasons || line.reasons.includes(news.reason)))) &&
  (!(line.ferrstad || line.ferrstadReasons) ||
    (ferrstad !== undefined && (!line.ferrstad || line.ferrstad.includes(ferrstad.mood)) && (!line.ferrstadReasons || line.ferrstadReasons.includes(ferrstad.reason)))) &&
  (!line.needs?.length || meetsAll(state, line.needs));

/**
 * The string keys of a speaker's lines that can be said now, calls and the rest.
 * @param {GameState} state
 * @param {string} id  A file in content/chatter/.
 * @param {Who} [who]  The speaker (D277).
 * @returns {string[]}
 */
export function linesNow(state, id, who) {
  return linesOf(id).filter((l) => metNow(state, l, undefined, undefined, undefined, undefined, undefined, who)).map((l) => l.text);
}

/**
 * The string keys of a speaker's calls that are active now (8.25): marked
 * `"call": true`, their needs met.
 * @param {GameState} state
 * @param {string} id
 * @param {Who} [who]  The speaker (D277).
 * @returns {string[]}
 */
export function callsNow(state, id, who) {
  return linesOf(id).filter((l) => l.call && metNow(state, l, undefined, undefined, undefined, undefined, undefined, who)).map((l) => l.text);
}

/**
 * Whether a line, by its string key, is one of a speaker's calls.
 * @param {string} id
 * @param {string} line
 */
export function isCall(id, line) {
  return linesOf(id).some((l) => l.call && l.text === line);
}

/** What a call's need reads, to tell one request from the next: the flag or counter, the timer. @param {GameState} state @param {any} need */
function readOf(state, need) {
  switch (need.kind) {
    case 'flag':
    case 'no-flag':
      return state.flags[need.name] || 0;
    case 'count':
      return [state.flags[need.name] || 0, need.than ? state.flags[need.than] || 0 : 0];
    case 'timer':
    case 'timer-done':
    case 'no-timer':
      return state.timers?.[need.name] ?? 0;
    default:
      return 0;
  }
}

/**
 * What a speaker is asking for now (8.25): a key made from its calls whose
 * needs are met, where the player stands set aside, with what those needs
 * read (flags, counters, timers). '' when it asks for nothing. A different key
 * is a new request, and a quieted call comes back.
 * @param {GameState} state
 * @param {string} id
 * @returns {string}
 */
export function requestOf(state, id) {
  const parts = [];
  for (const l of linesOf(id)) {
    if (!l.call) continue;
    const needs = (l.needs ?? []).filter((/** @type {any} */ n) => n.kind !== 'location' && n.kind !== 'spot');
    if (!meetsAll(state, needs)) continue;
    parts.push([l.id, needs.map((/** @type {any} */ n) => readOf(state, n))]);
  }
  return parts.length ? JSON.stringify(parts) : '';
}

/**
 * Whether a speaker's calls are quieted: tapped while asking for what it asks now.
 * @param {GameState} state
 * @param {string} id
 */
export function quieted(state, id) {
  const now = requestOf(state, id);
  return now !== '' && state.quiet?.[id] === now;
}

/**
 * The speaker tapped (8.25): its calls quiet until it asks for something new.
 * The same state when it has no call to quiet.
 * @param {GameState} state
 * @param {string} id
 * @returns {GameState}
 */
export function quietCalls(state, id) {
  const now = requestOf(state, id);
  if (!now || state.quiet?.[id] === now) return state;
  return { ...state, quiet: { ...state.quiet, [id]: now } };
}

/**
 * The lines a speaker would pick from now: its active calls while they aren't
 * quieted, else the rest (life goes on, 8.25); a guest's, those for their mood (8.34), their ring's harvest (8.35) and
 * the City's news they carry (8.38) and Ferrstad's (8.42).
 * @param {GameState} state
 * @param {string} id
 * @param {string} [mood]
 * @param {HomeHarvest} [harvest]
 * @param {News} [news]
 * @param {Company} [company]  Who else is in with a guest (8.39).
 * @param {News} [ferrstad]  A dwarf's news of Ferrstad (8.42, D263).
 * @param {Who} [who]  The speaker, for the lines about the peoples (D277).
 * @returns {string[]}
 */
export function choicesNow(state, id, mood, harvest, news, company, ferrstad, who) {
  const calls = callsNow(state, id, who);
  if (calls.length && !quieted(state, id)) return calls;
  return linesOf(id).filter((l) => !l.call && metNow(state, l, mood, harvest, news, company, ferrstad, who)).map((l) => l.text);
}

/**
 * A line to say now, a call first (8.25), not the one said last if there is
 * another; null for none. A guest's, for their mood (8.34), their ring's harvest (8.35) and their news (8.38).
 * @param {GameState} state
 * @param {string} id
 * @param {() => number} rand  The `scenery` stream (D4).
 * @param {string | null} [last]
 * @param {string} [mood]
 * @param {HomeHarvest} [harvest]
 * @param {News} [news]
 * @param {Company} [company]  Who else is in with a guest (8.39).
 * @param {News} [ferrstad]  A dwarf's news of Ferrstad (8.42, D263).
 * @param {Who} [who]  The speaker, for the lines about the peoples (D277).
 */
export function pickLine(state, id, rand, last = null, mood, harvest, news, company, ferrstad, who) {
  const lines = choicesNow(state, id, mood, harvest, news, company, ferrstad, who);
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
      if (s.mood) c.mood = s.mood;
      if (s.people) c.people = s.people;
    } else {
      const next = s.tapOnly ? Infinity : now + FIRST + Math.round((i * EVERY) / speakers.length);
      clocks.set(s.key, { chatter: s.chatter, x: s.x, y: s.y, next, line: null, last: null, until: 0, ...(s.mood ? { mood: s.mood } : {}), ...(s.people ? { people: s.people } : {}) });
    }
  });
  return gone;
}

/**
 * Each frame: lines whose time is up go, and so does a call just quieted; speakers whose turn has come say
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
    // A tag goes with its line, and alone too (a guest tapped who has no line for their mood), or it would stay.
    if ((c.line || c.tag) && (now >= c.until || (c.line && isCall(c.chatter, c.line) && quieted(state, c.chatter)))) {
      c.line = null;
      c.tag = null;
      changed = true;
    }
    if (now < c.next) continue;
    c.next = now - c.next < EVERY ? c.next + EVERY : now + EVERY;
    const line = pickLine(state, c.chatter, rand, c.last, c.mood, undefined, undefined, undefined, undefined, c.people ? { people: c.people } : undefined);
    if (!line) continue;
    c.line = line;
    c.race = { player: playerPeople(state), ...(c.people ? { speaker: c.people } : {}) };
    c.last = line;
    c.until = now + SHOWS;
    changed = true;
  }
  return changed;
}

/**
 * A speaker says a line at once, with who is speaking over it (8.34: a guest tapped, their name and job): it stays
 * `SHOWS` as any line. False if the speaker isn't in view.
 * @param {Map<string, Clock>} clocks  Changed in place.
 * @param {string} key  The speaker's (`speakersHere`).
 * @param {string | null} line  A string key, or null for the tag alone.
 * @param {string | null} tag  Already in words.
 * @param {number} now
 * @param {Race} [race]  Whose peoples the line's `{race}` words are for (D277).
 */
export function sayNow(clocks, key, line, tag, now, race) {
  const c = clocks.get(key);
  if (!c) return false;
  c.line = line;
  if (race) c.race = race;
  if (line) c.last = line;
  c.tag = tag;
  c.until = now + SHOWS;
  return true;
}

/** The greetings' file in content/chatter/ (8.15, D277): a person tapped greets the player first with one of its lines. */
export const GREETINGS = 'greetings';

/**
 * A greeting (8.15, D277): what a person tapped says first, a line from `GREETINGS` for the player's standing with
 * their group and whether their peoples are the same; null for none. Drawn from `rand`, the page's `scenery` stream
 * (D4), as chatter is.
 * @param {GameState} state
 * @param {{ group?: import('./people.js').Group, people?: string }} speaker
 * @param {() => number} rand
 * @returns {string | null}
 */
export function greetingFor(state, speaker, rand) {
  const who = { ...(speaker.people ? { people: speaker.people } : {}), ...(speaker.group ? { standing: standingWith(state, speaker.group) } : {}) };
  const lines = linesOf(GREETINGS).filter((l) => !l.call && metNow(state, l, undefined, undefined, undefined, undefined, undefined, who)).map((l) => l.text);
  return lines.length ? lines[Math.floor(rand() * lines.length)] : null;
}
