// @ts-check
// The inn's crowd (8.34, D256): who is in now, and where each of them is in the room, as the Who list (D248) and the
// figures in the inn and at its big table (D253) both read it, so the list and the room agree.
//
// Who is in (`whoIsIn`): the day's visits in now (inn.js), as the list always showed them, with the room's own
//   figures as the last word on the named people who have one: a regular stands in the room only while the list has
//   them in (`needs: in-inn drunk`, town.json), and one whose other needs fail (the Drunk once the bog has him,
//   `no-flag drunk-gone`) is off the list too; someone whose own events bring them (the scholar, the dwarf gourmet,
//   `"listed": true`) is on the list while their figure stands. The junk collector comes only to the water, never to
//   the inn, so she is never on it.
// The crowd: everyone in without a figure of their own (the guests from outside, and the named people the list rolls
//   who have none yet: the Alchemist, the scrap dealer, the caravan master and his child). Each is given a place
//   (`PLACES`) as they walk in, kept until they leave: the whole day is played through from its visits in the order
//   they come (`seatDay`), so the same guests in are always in the same places, with no jitter between frames or
//   reloads, and someone leaving never moves anyone else. Most sit at the big table (`TABLE_SHARE`); the rest go
//   where what they came for takes them (`GOAL_SEATS`), else on round the room (`OVERFLOW`). At most `CROWD_MOST`
//   figures stand in the room besides the innkeeper, the regulars' own figures counted by the day's list; anyone who
//   walks in to a full room is in the list only, for their whole visit.
// Trap: The seating reads the day's visits only, never flags, timers or bags: a regular counts against the cap while
//   the day's list has them in, whatever else their figure needs (the Drunk still counts once the bog has him), and
//   the people their events bring (`listed`) never count. Reading today's flags at a past arrival would re-seat the
//   whole day when one changes (D256).
// What they look like: the block-out's placeholder figure (D194), their skin and hair from their face, their clothes
//   tinted by their group (`GROUP_TINTS`), until CR-5 and 8.14. A tap shows their name and job over their head and a
//   line from their group's chatter (`guest-<group>`, content/chatter/) for their mood (`guestTap`); their own
//   events come later. They are hotspots like any other (`crowdHotspots`, joined in by hotspots.js), so the page
//   draws and taps them as it does the rest.
//
// Trap: Placement is looks only, and stable: the table or not is drawn from the game's seed and the person, never
//   from Math.random nor any stream (D4), and the places from the day's visits; nothing is saved.
// Trap: A place has a box in each view it shows in (`inn`, the main room; `table`, the big table's own spot): the
//   main room sees only the near end of the table's far side, a painter's cheat as the table itself is, so only
//   `table-1` shows in both. Move the block-out (src/scene/blockout.js) and move these with it.

import { content } from '../generated/content.js';
import { createRng, deriveSeed } from '../rng.js';
import { pickLine } from './chatter.js';
import { meetsAll } from './events.js';
import { dayParts, inTheInn, memoryKey, visitor } from './inn.js';
import { jobName } from './people.js';
import { t } from '../strings.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./inn.js').Visit} Visit */
/** @typedef {import('./people.js').Group} Group */
/** @typedef {import('./hotspots.js').Hotspot} Hotspot */
/** @typedef {'table' | 'bar' | 'dice' | 'fire'} Seat */
/** @typedef {[number, number, number, number]} Box  x, y, w, h in the play area's pixels. */
/**
 * @typedef {Object} Place  Where one of the crowd stands or sits.
 * @property {string} id
 * @property {Seat} at
 * @property {Box} [inn]  Its figure in the inn's main room.
 * @property {Box} [table]  Its figure at the big table, from the player's seat (D253).
 */

/** The views the crowd is drawn in, by spot: the inn's main room and its big table. */
const VIEWS = /** @type {const} */ ({ inn: 'inn', 'inn-table': 'table' });

/**
 * The crowd's places (8.34), in the order each kind fills: the big table first, its far bench's seats facing the
 * player from the room's end (`table-1`, which the main room also sees at the table's end) along to the front wall;
 * then the bar, the dice table in the corner and the fire. Boxes placed by eye on the block-outs (INN, INN_TABLE),
 * placeholders until CR-5. Claude's.
 * @type {Place[]}
 * @knob
 */
export const PLACES = [
  { id: 'table-1', at: 'table', inn: [36, 98, 22, 74], table: [195, 82, 30, 40] },
  { id: 'table-2', at: 'table', table: [156, 82, 30, 40] },
  { id: 'table-3', at: 'table', table: [117, 82, 30, 40] },
  { id: 'table-4', at: 'table', table: [78, 82, 30, 40] },
  { id: 'table-5', at: 'table', table: [39, 82, 30, 40] },
  { id: 'bar-1', at: 'bar', inn: [138, 84, 26, 102] },
  { id: 'bar-2', at: 'bar', inn: [162, 118, 24, 66] },
  { id: 'dice-1', at: 'dice', inn: [184, 128, 26, 92] },
  { id: 'fire-1', at: 'fire', inn: [88, 106, 20, 64] },
];

/**
 * How many figures stand in the room at most besides the innkeeper (the owner, 2026-12-16: "about 6"), the regulars'
 * own figures (the Drunk, the Onion Grandma) counted among them while the day's list has them in: someone who walks
 * in to a full room is in the list only. The people their events bring (the gourmet, the scholar) stand over it, as
 * their visits hang on flags and timers that would re-seat the day if counted (D256); so up to two more at most.
 * @knob
 */
export const CROWD_MOST = 6;

/**
 * One in how many of the crowd sit at the big table whatever they came for (the owner, 2026-12-16: "mostly at the
 * big table"), as 2 in 3: the rest go where `GOAL_SEATS` sends them. Claude's guess.
 * @knob
 */
export const TABLE_SHARE = 2 / 3;

/**
 * Where what someone came for (their visit goal, D240) takes them when not to the table (the owner, 2026-12-16):
 * a drink to the bar, trade or news to the dice table, rest to the fire; anything else to the table.
 * @type {Record<string, Seat>}
 * @knob
 */
export const GOAL_SEATS = { drink: 'bar', trade: 'dice', news: 'dice', rest: 'fire' };

/** Where someone goes on to when the place they wanted is full, in turn (8.34): the next free place. @knob */
export const OVERFLOW = /** @type {Seat[]} */ (['table', 'bar', 'fire', 'dice']);

/**
 * A guest's clothes by their group, until CR-5 and 8.14 give them their own (8.34): the villagers in field greens and
 * browns, the townsfolk plain, the dwarves rust, the Kingdom its blue, the City purple, the settlers wheat, the
 * Wildlands steppe green. Placeholders, Claude's.
 * @type {Record<Group, string>}
 * @knob
 */
export const GROUP_TINTS = {
  villagers: '#6a7a3a',
  townsfolk: '#7a6a5a',
  dwarves: '#8a4a2a',
  kingdom: '#3a4a7a',
  city: '#6a3a6a',
  settlers: '#9a8a4a',
  wildlands: '#4a6a4a',
};

/** The inn's main room, as town.json writes it: its figures are who has a place of their own. */
const innSpot = () => content.locations.town?.spots?.find((/** @type {{ id: string }} */ s) => s.id === 'inn');

/**
 * The named people with a figure of their own in the inn who are guests, not the inn (the innkeeper): the regulars
 * the list rolls (`needs: in-inn`) and the people their events bring (`listed`).
 * @returns {Hotspot[]}
 */
function guestFigures() {
  return (innSpot()?.hotspots ?? []).filter((/** @type {Hotspot} */ h) => h.person && (h.listed || h.needs?.some((n) => n.kind === 'in-inn')));
}

/** Whether a named person's figure stands at a moment. @param {GameState} state @param {Hotspot} h @param {number} time */
const standsAt = (state, h, time) => !h.needs?.length || meetsAll(time === state.time ? state : { ...state, time }, h.needs);

/**
 * Whether someone on the day's list is really in at a moment (8.34, D256, D255): a named person with a figure of
 * their own only while its needs other than being on the list hold (the Drunk not once the bog has him, `no-flag
 * drunk-gone`); anyone else always. The same rule `whoIsIn` reads, for the stew's eaters and deliverers too.
 * @param {{ time: number, flags?: Record<string, unknown> }} state
 * @param {Visit} visit
 * @param {number} time
 */
export function reallyIn(state, visit, time) {
  if (!visit.id) return true;
  const h = guestFigures().find((f) => f.person === visit.id);
  const other = (h?.needs ?? []).filter((n) => n.kind !== 'in-inn');
  return !other.length || meetsAll(/** @type {GameState} */ (/** @type {unknown} */ ({ flags: {}, ...state, time })), other);
}

/**
 * Who is in the inn now (8.34, D256), as the Who list shows them and the room draws them: the day's visits in now,
 * without a named person whose figure isn't standing, and with those whose events bring them (`listed`) while it is.
 * @param {GameState} state
 * @returns {Visit[]}
 */
export function whoIsIn(state) {
  const figures = guestFigures();
  const own = new Map(figures.map((h) => [/** @type {string} */ (h.person), h]));
  const day = state.inn?.day;
  const now = day ? inTheInn(day, state.time).filter((v) => !v.id || !own.has(v.id) || standsAt(state, /** @type {Hotspot} */ (own.get(v.id)), state.time)) : [];
  const parts = dayParts(state.time);
  const from = parts[0].from;
  const to = parts[parts.length - 1].to;
  for (const h of figures) {
    if (h.listed && standsAt(state, h, state.time) && !now.some((v) => v.id === h.person)) now.push({ id: h.person, listed: true, arrive: from, leave: to });
  }
  return now;
}

/**
 * Where someone of the crowd would sit, if it is free: the big table most of the time (`TABLE_SHARE`), drawn from the
 * game's seed and who they are; otherwise where what they came for takes them (`GOAL_SEATS`).
 * @param {number} seed  The game's.
 * @param {string} key  `memoryKey`.
 * @param {string} goal  Their visit goal.
 * @returns {Seat}
 */
export function wantedSeat(seed, key, goal) {
  if (createRng(deriveSeed(seed, `seat/${key}`)).next() < TABLE_SHARE) return 'table';
  return GOAL_SEATS[goal] ?? 'table';
}

/** One day's places: by `memoryKey`, the place id, or null for the list only. @typedef {Map<string, string | null>} Seating */

/** The last day seated, kept for the frames and pointer moves that ask again (pure, so safe to keep). */
/** @type {{ refs: unknown[], seating: Seating } | null} */
let lastSeating = null;

/**
 * The day's places (8.34): the crowd's visits played through in the order they walk in (then by who they are), each
 * taking a free place, the one they want (`wantedSeat`) or the next (`OVERFLOW`), while fewer than `CROWD_MOST`
 * figures stand, the regulars the day's list has in at that moment counted; and leaving it as they go. Stable: the
 * same day gives the same places, whatever flags, timers or bags change during it (D256).
 * @param {GameState} state
 * @returns {Seating}
 */
export function seatDay(state) {
  const day = state.inn?.day;
  /** @type {Seating} */
  const seating = new Map();
  if (!day) return seating;
  const refs = [state.seed, day, state.inn?.memories];
  if (lastSeating && lastSeating.refs.every((r, i) => r === refs[i])) return lastSeating.seating;
  const own = new Set(guestFigures().map((h) => h.person));
  const crowd = day.visits.filter((v) => !v.id || !own.has(v.id)).sort((a, b) => a.arrive - b.arrive || memoryKey(a).localeCompare(memoryKey(b)));
  const regulars = day.visits.filter((v) => v.id && own.has(v.id));
  /** @type {Map<string, { place: string, leave: number }>} */
  const taken = new Map();
  for (const v of crowd) {
    for (const [place, s] of taken) if (s.leave <= v.arrive) taken.delete(place);
    const standing = regulars.filter((r) => r.arrive <= v.arrive && v.arrive < r.leave).length;
    let place = null;
    if (taken.size + standing < CROWD_MOST) {
      const npc = visitor(state.seed, v, state.inn?.memories);
      const want = wantedSeat(state.seed, memoryKey(v), npc.goals.visit);
      for (const at of [want, ...OVERFLOW.filter((s) => s !== want)]) {
        place = PLACES.find((p) => p.at === at && !taken.has(p.id))?.id ?? null;
        if (place) break;
      }
      if (place) taken.set(place, { place, leave: v.leave });
    }
    seating.set(memoryKey(v), place);
  }
  lastSeating = { refs, seating };
  return seating;
}

/**
 * The crowd in the view the player sees now, as hotspots (8.34): in the inn's main room or at its big table, each
 * in now with a place that shows in this view, a placeholder figure tapped for their name, job and a line. Empty
 * anywhere else.
 * @param {GameState} state
 * @returns {Hotspot[]}
 */
export function crowdHotspots(state) {
  const view = state.location === 'town' ? VIEWS[/** @type {keyof typeof VIEWS} */ (state.spot)] : undefined;
  if (!view || !state.inn) return [];
  const seating = seatDay(state);
  /** @type {Hotspot[]} */
  const out = [];
  for (const v of whoIsIn(state)) {
    const key = memoryKey(v);
    const box = PLACES.find((p) => p.id === seating.get(key))?.[view];
    if (!box) continue;
    const npc = visitor(state.seed, v, state.inn.memories);
    const [x, y, w, h] = box;
    out.push({
      id: `crowd-${key}`,
      x,
      y,
      w,
      h,
      shape: 'figure',
      colour: GROUP_TINTS[npc.group] ?? '#7a6a5a',
      ...(v.id ? { person: v.id } : { look: { skin: npc.skin, hairColour: npc.hairColour, clothes: npc.clothes } }),
      guest: key,
      chatter: crowdChatter(npc.group),
      mood: npc.mood,
      placeholder: true,
    });
  }
  return out;
}

/** The chatter file a guest of a group says (content/chatter/guest-<group>.json). @param {Group} group */
export const crowdChatter = (group) => `guest-${group}`;

/**
 * A guest tapped (8.34): who they are, as the line over their head names them, their name and their job (a named
 * person's role), and a line from their group's chatter for their mood, drawn from `rand` (the page's `scenery`
 * stream, D4); null if they aren't in.
 * @param {GameState} state
 * @param {string} key  `memoryKey`.
 * @param {() => number} rand
 * @returns {{ name: string, job: string, who: string, line: string | null } | null}
 */
export function guestTap(state, key, rand) {
  const visit = whoIsIn(state).find((v) => memoryKey(v) === key);
  if (!visit) return null;
  const npc = visitor(state.seed, visit, state.inn?.memories);
  const name = t('person.fullName', { name: t(npc.name), surname: npc.surname ? t(npc.surname) : '' }).trim();
  const job = jobOf(npc);
  return { name, job, who: t('crowd.who', { name, job }), line: pickLine(state, crowdChatter(npc.group), rand, null, npc.mood) };
}

/**
 * What someone does, as the Who list and a tap show it (8.34): a named person's role, a guest's job, else their
 * group (a guest rolled before jobs were, never seen since).
 * @param {import('./people.js').Npc} npc
 */
export function jobOf(npc) {
  if (npc.role) return t(npc.role);
  const name = npc.job ? jobName(npc.job) : undefined;
  return name ? t(name) : t(`guests.group.${npc.group}`);
}
