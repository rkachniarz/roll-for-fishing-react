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
//   walks in to a full room is in the list only until a place frees, and takes the next that does, from that moment,
//   quietly (8.41, D257): nobody seated moves. Who sits with whom (8.39, D261): someone whose group is cool with the
//   group of anyone at the big table keeps away from it, and someone warm with another group sitting there joins
//   them, by how the groups felt as the day was rolled (`InnDay.feel`, standings.js).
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
import { greetingFor, pickLine } from './chatter.js';
import { playerPeople } from './peoples.js';
import { meetsAll } from './events.js';
import { dayParts, inTheInn, memoryKey, visitor } from './inn.js';
import { jobName } from './people.js';
import { gradeOf } from './harvest.js';
import { pairKey } from './standings.js';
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
 * in to a full room is in the list only until a place frees (8.41). The people their events bring (the gourmet, the scholar) stand over it, as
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

/**
 * Where someone kept from the big table goes when their errand names no place (D261): their group is cool with
 * someone's sitting there, so they take the bar. Claude's.
 * @type {Seat}
 * @knob
 */
export const COOL_SEAT = 'bar';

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
 * drunk-gone`), and the people their events bring (`listedVisits`) only while their figures stand (8.41); anyone else
 * always. The same rule `whoIsIn` reads, for the stew's eaters and deliverers too.
 * @param {{ time: number, flags?: Record<string, unknown>, bags?: unknown[] }} state
 * @param {Visit} visit
 * @param {number} time
 */
export function reallyIn(state, visit, time) {
  if (!visit.id) return true;
  const h = guestFigures().find((f) => f.person === visit.id);
  const other = (h?.needs ?? []).filter((n) => n.kind !== 'in-inn');
  return !other.length || meetsAll(/** @type {GameState} */ (/** @type {unknown} */ ({ flags: {}, bags: [], timers: {}, ...state, time })), other);
}

/**
 * The people whose own events bring them (`listed`: the scholar, the dwarf gourmet) as a day's visits (8.34, 8.41):
 * in from the day's sunrise to the next while their figures stand, which `reallyIn` asks at each moment. So the list,
 * the room and the stew (8.41) see them by one rule with everyone else in: they bring as the day starts if in then,
 * and eat at supper if in then.
 * @param {{ from: number, to: number }} day
 * @returns {Visit[]}
 */
export function listedVisits(day) {
  return guestFigures().filter((h) => h.listed).map((h) => ({ id: /** @type {string} */ (h.person), listed: true, arrive: day.from, leave: day.to }));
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
  for (const v of listedVisits({ from: parts[0].from, to: parts[parts.length - 1].to })) {
    if (reallyIn(state, v, state.time) && !now.some((x) => x.id === v.id)) now.push(v);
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

/**
 * One day's places: by `memoryKey`, the place id and the moment it was taken (their arrival, or later for someone
 * who waited in the list only until a place freed, 8.41), or null for the list only all their visit.
 * @typedef {Map<string, { place: string, from: number } | null>} Seating
 */

/**
 * The place someone holds at a moment, if any: their place once they have taken it.
 * @param {Seating} seating
 * @param {string} key  `memoryKey`.
 * @param {number} time
 * @returns {string | null}
 */
export function placeAt(seating, key, time) {
  const s = seating.get(key);
  return s && s.from <= time ? s.place : null;
}

/** The last day seated, kept for the frames and pointer moves that ask again (pure, so safe to keep). */
/** @type {{ refs: unknown[], seating: Seating } | null} */
let lastSeating = null;

/**
 * The day's places (8.34, 8.41): the crowd's visits played through in the order they walk in (then by who they are),
 * each taking a free place, the one they want (`wantedSeat`) or the next (`OVERFLOW`), while fewer than `CROWD_MOST`
 * figures stand, the regulars the day's list has in at that moment counted; and leaving it as they go. Whoever walks
 * in to a full room waits in the list only, and takes the next place that frees from the moment it frees, in the
 * order they came (8.41): the seat just left if one was, else the one they want; quietly, and nobody seated moves.
 * Stable: the same day gives the same places, whatever flags, timers or bags change during it (D256).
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
  const standing = (/** @type {number} */ t) => regulars.filter((r) => r.arrive <= t && t < r.leave).length;
  /** @type {Map<string, { place: string, leave: number, group: Group }>} */
  const taken = new Map();
  // How the groups felt as the day began (D261): kept on the day, so a dial moved mid-day re-seats nobody.
  const feelBetween = (/** @type {Group} */ a, /** @type {Group} */ b) => (a === b ? 'warm' : day.feel?.[pairKey(a, b)] ?? 'neutral');
  const atTable = () => [...taken.values()].filter((s) => PLACES.find((p) => p.id === s.place)?.at === 'table').map((s) => s.group);
  /** @type {Visit[]} The list only, waiting for a place, in the order they came. */
  const waiting = [];
  // The moments a place can free: anyone leaving, the crowd or a regular.
  const moments = [...new Set([...crowd, ...regulars].map((v) => v.leave))].sort((a, b) => a - b);
  let next = 0;
  /** A free place for someone, the one just left first, else the one they want, else on in turn. @param {Visit} v @param {string[]} left */
  const placeFor = (v, left) => {
    const npc = visitor(state.seed, v, state.inn?.memories);
    // Who sits with whom (D261): someone whose group is cool with anyone's at the big table keeps away from it, and
    // goes where their errand takes them; someone not wanting it joins a warm group of another kind sitting there.
    const table = atTable();
    const cool = table.some((g) => feelBetween(npc.group, g) === 'cool');
    const warm = table.some((g) => g !== npc.group && feelBetween(npc.group, g) === 'warm');
    const allowed = (/** @type {string} */ id) => !cool || PLACES.find((p) => p.id === id)?.at !== 'table';
    const free = left.find((id) => !taken.has(id) && allowed(id));
    if (free) return { place: free, group: npc.group };
    let want = wantedSeat(state.seed, memoryKey(v), npc.goals.visit);
    if (cool && want === 'table') want = GOAL_SEATS[npc.goals.visit] ?? COOL_SEAT;
    else if (!cool && warm) want = 'table';
    for (const at of [want, ...OVERFLOW.filter((s) => s !== want && (!cool || s !== 'table'))]) {
      const place = PLACES.find((p) => p.at === at && !taken.has(p.id))?.id;
      if (place) return { place, group: npc.group };
    }
    return null;
  };
  /** Seat `v` at `t` if the room has room. @param {Visit} v @param {number} t @param {string[]} left */
  const seat = (v, t, left) => {
    if (taken.size + standing(t) >= CROWD_MOST) return false;
    const found = placeFor(v, left);
    if (!found) return false;
    const { place } = found;
    taken.set(place, { place, leave: v.leave, group: found.group });
    seating.set(memoryKey(v), { place, from: t });
    return true;
  };
  /** Play the day on to `until`: at each moment someone leaves, their place frees and the first waiting take it. @param {number} until */
  const freeTo = (until) => {
    for (; next < moments.length && moments[next] <= until; next++) {
      const m = moments[next];
      /** @type {string[]} */
      const left = [];
      for (const [place, s] of taken) if (s.leave <= m) { taken.delete(place); left.push(place); }
      for (let i = 0; i < waiting.length;) {
        if (waiting[i].leave <= m) waiting.splice(i, 1);
        else if (seat(waiting[i], m, left)) waiting.splice(i, 1);
        else break;
      }
    }
  };
  for (const v of crowd) {
    freeTo(v.arrive);
    seating.set(memoryKey(v), null);
    if (waiting.length || !seat(v, v.arrive, [])) waiting.push(v);
  }
  freeTo(Infinity);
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
    const box = PLACES.find((p) => p.id === placeAt(seating, key, state.time))?.[view];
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
 * stream, D4); null if they aren't in. The first tap is a greeting (8.15, D277, `greetingFor`), by the player's
 * standing with their group and whether their peoples are the same; their chatter if no greeting suits. `race` is
 * whose peoples the line's `{race}` words are for.
 * @param {GameState} state
 * @param {string} key  `memoryKey`.
 * @param {() => number} rand
 * @param {boolean} [greet]  The first tap since they came into view: they greet the player.
 * @returns {{ name: string, job: string, who: string, line: string | null, race: import('./chatter.js').Race } | null}
 */
export function guestTap(state, key, rand, greet = false) {
  const who = guestName(state, key);
  if (!who) return null;
  const { name, job, group, mood, harvest, news, company, ferrstad, people } = who;
  const greeting = greet ? greetingFor(state, { group, people }, rand) : null;
  const line = greeting ?? pickLine(state, crowdChatter(group), rand, null, mood, harvest, news, company, ferrstad, { people });
  return { name, job, who: t('crowd.who', { name, job }), line, race: { player: playerPeople(state), speaker: people } };
}

/**
 * Who a guest in now is, as a tap and a hover show them (8.34, 8.41): their name and job, with their group and mood;
 * null if they aren't in. Draws nothing, so the pointer passing over them changes nothing.
 * @param {GameState} state
 * @param {string} key  `memoryKey`.
 * @returns {{ name: string, job: string, group: Group, people: string, mood: string, harvest?: import('./chatter.js').HomeHarvest, news?: import('./city.js').News,
 *   ferrstad?: import('./city.js').News, company: import('./chatter.js').Company } | null}
 *   `harvest`: a farm guest's ring and its harvest, for their lines about it (8.35, D259). `news`: a traveller's
 *   news of the City, as their face in the people pool carries it, for their lines about it (8.38, D260). `company`:
 *   who else is in, for their lines about them (8.39, D261). `ferrstad`: a dwarf's news of Ferrstad (8.42, D263).
 */
export function guestName(state, key) {
  const visit = whoIsIn(state).find((v) => memoryKey(v) === key);
  if (!visit) return null;
  const npc = visitor(state.seed, visit, state.inn?.memories);
  const name = t('person.fullName', { name: t(npc.name), surname: npc.surname ? t(npc.surname) : '' }).trim();
  const harvest = npc.home === 'farms' && npc.ring ? { harvest: { ring: npc.ring, grade: gradeOf(state, npc.ring) } } : {};
  const face = visit.guest !== undefined ? state.inn?.folk?.faces.find((f) => f.n === visit.guest) : undefined;
  const news = face?.news;
  const ferrstad = face?.ferrstadNews;
  return { name, job: jobOf(npc), group: npc.group, people: npc.people, mood: npc.mood, ...harvest, ...(news ? { news } : {}), ...(ferrstad ? { ferrstad } : {}), company: companyOf(state, key, npc.group) };
}

/**
 * Who else is in the inn with someone (8.39, D261), for their lines about them: the others' groups, the named people
 * among them, and what those are to the speaker's group (a tie's `as`, D240: the Onion Grandma is the Wild Folk's khan).
 * @param {GameState} state
 * @param {string} key  The speaker's `memoryKey`.
 * @param {Group} group  The speaker's.
 * @returns {import('./chatter.js').Company}
 */
export function companyOf(state, key, group) {
  const others = whoIsIn(state).filter((v) => memoryKey(v) !== key).map((v) => ({ v, npc: visitor(state.seed, v, state.inn?.memories) }));
  /** @type {Record<string, Group>} */
  const groupOf = {};
  for (const { v, npc } of others) if (v.id) groupOf[v.id] = npc.group;
  return {
    group,
    groups: [...new Set(others.map(({ npc }) => npc.group))],
    people: Object.keys(groupOf),
    groupOf,
    as: others.flatMap(({ npc }) => (npc.relationships ?? []).filter((r) => r.group === group && r.as).map((r) => /** @type {string} */ (r.as))),
  };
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
