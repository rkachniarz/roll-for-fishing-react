// @ts-check
// The inn's crowd (8.34, D256): the figures follow the list, the regulars and the Drunk's hours, a job for each guest,
// where each sits, and a guest's tap.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { content, strings } from '../src/generated/content.js';
import { CROWD_MOST, GOAL_SEATS, GROUP_TINTS, OVERFLOW, PLACES, TABLE_SHARE, crowdHotspots, guestName, guestTap, jobOf, placeAt, seatDay, wantedSeat, whoIsIn } from '../src/engine/crowd.js';
import { REGULAR_HOURS, STAYS_AWAY, dayParts, inTheInn, memoryKey, rollInnDay, visitor } from '../src/engine/inn.js';
import { hotspotAt, hotspotsHere, tapHotspot, tappable } from '../src/engine/hotspots.js';
import { choicesNow, pickLine, seeSpeakers, sayNow, speakersHere, tickChatter } from '../src/engine/chatter.js';
import { jobList, rollNpc } from '../src/engine/people.js';
import { deserialize, newGame, serialize } from '../src/engine/state.js';
import { stepTime } from '../src/engine/passage.js';
import { diceFrom } from '../src/engine/state.js';
import { clock } from '../src/engine/time.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { innToday, whileIn } from './inn-today.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/inn.js').Visit} Visit */

const DAY = 24 * 60;

/** A new game at the inn, the town open. @param {number} [seed] @returns {GameState} */
const game = (seed = 1) => {
  const g = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0, look: /** @type {any} */ ({ people: 'human' }) } });
  return { ...g, location: 'town', spot: 'inn', places: { town: 'open' }, flags: { 'town-open': true, 'met-innkeeper': true }, eventsSeen: { welcome: 1, 'innkeeper-first': 1, 'innkeeper-herb': 1 } };
};

/** The game `days` sunrises on, its inn tended day by day as the steps would. @param {GameState} s @param {number} days */
const later = (s, days) => {
  let next = s;
  for (let d = 0; d < days; d++) next = innToday({ ...next, time: dayParts(next.time)[0].from + DAY + 60 });
  return next;
};

/** Every ten minutes of the inn's day the state is in. @param {GameState} s */
const minutesOf = (s) => {
  const parts = dayParts(s.time);
  const out = [];
  for (let m = parts[0].from; m < parts[parts.length - 1].to; m += 10) out.push(m);
  return out;
};

/** The named figures in the inn's main room that are guests: the regulars and those their events bring. */
const NAMED = ['drunk', 'onion-grandma', 'scholar', 'gourmet'];

test('the regulars stand in the room only while the list has them in, and the list shows whoever stands (8.34)', () => {
  let checked = 0;
  for (const seed of [1, 2, 3]) {
    let s = game(seed);
    for (let d = 0; d < 6; d++, s = later(s, 1)) {
      for (const time of minutesOf(s)) {
        const now = { ...s, time };
        const day = /** @type {any} */ (now.inn).day;
        const shown = new Set(hotspotsHere(now).map((h) => h.id));
        const listed = new Set(whoIsIn(now).map((v) => v.id).filter(Boolean));
        for (const id of ['drunk', 'onion-grandma']) {
          const rolled = inTheInn(day, time).some((v) => v.id === id);
          assert.equal(shown.has(id), rolled, `${id} at ${time}: figure ${shown.has(id)}, list ${rolled}`);
          assert.equal(listed.has(id), rolled);
          checked++;
        }
        // Every named figure standing is on the list, and every named person listed without one is in the crowd.
        for (const id of NAMED) if (shown.has(id)) assert.ok(listed.has(id), `${id} stands but isn't listed`);
        for (const id of listed) if (!NAMED.includes(/** @type {string} */ (id))) assert.ok(!shown.has(/** @type {string} */ (id)), `${id} has no figure of their own`);
      }
    }
  }
  assert.ok(checked > 1000);
});

test("the people whose events bring them are on the list while their figures stand: the gourmet, the scholar; the junk collector never (8.34, D242)", () => {
  const s = game();
  assert.ok(whoIsIn(s).some((v) => v.id === 'gourmet' && v.listed), 'the dwarf gourmet, at his corner table');
  assert.ok(!whoIsIn(s).some((v) => v.id === 'scholar'), 'no page, no scholar');
  const withPage = /** @type {GameState} */ ({ ...s, bags: [{ id: 'lorebook-page-1', count: 1 }] });
  assert.ok(hotspotsHere(withPage).some((h) => h.id === 'scholar'));
  assert.ok(whoIsIn(withPage).some((v) => v.id === 'scholar'), 'on the list while he stands');
  const away = /** @type {GameState} */ ({ ...s, timers: { 'gourmet-walk': { time: s.time + 600 } } });
  assert.ok(!hotspotsHere(away).some((h) => h.id === 'gourmet'));
  assert.ok(!whoIsIn(away).some((v) => v.id === 'gourmet'), 'off it while he walks the dwarves\' path');
  // The junk collector comes only to the water.
  let t = s;
  for (let d = 0; d < 30; d++, t = later(t, 1)) for (const time of minutesOf(t)) assert.ok(!whoIsIn({ ...t, time }).some((v) => v.id === 'junk-collector'));
});

test('the Drunk walks in late in the day and drinks into the night, skipping the odd day; once the bog has him he is off the list too (8.34, 8.41, D231)', () => {
  assert.equal(REGULAR_HOURS.drunk.length, 6, 'a d6');
  const folk = /** @type {any} */ (game().inn).folk;
  let came = 0;
  for (let d = 0; d < 112; d++) {
    const noon = d * DAY + 12 * 60;
    const day = rollInnDay(noon, diceFor(createRng(d + 1)), folk);
    const drunk = day.visits.find((v) => v.id === 'drunk');
    if (!drunk) continue;
    came++;
    assert.ok(['sunset', 'evening'].includes(clock(drunk.arrive).partOfDay), clock(drunk.arrive).partOfDay);
    // In through the evening's end and the night, out in the dawn's first hour.
    const parts = dayParts(noon);
    const night = /** @type {any} */ (parts.find((p) => p.part === 'night'));
    assert.ok(drunk.arrive < night.from && drunk.leave >= parts[parts.length - 1].from, JSON.stringify(drunk));
    assert.ok(!inTheInn(day, noon).some((v) => v.id === 'drunk'), 'never by day');
  }
  // Most days, skipping the odd one (8.41): one day in STAYS_AWAY away.
  const expected = 112 * (1 - 1 / STAYS_AWAY.drunk);
  assert.ok(came < 112 && Math.abs(came - expected) < 12, `${came} days of 112, about ${expected.toFixed(0)} expected`);
  const s = whileIn(game(), 'drunk');
  assert.ok(whoIsIn(s).some((v) => v.id === 'drunk'));
  const gone = /** @type {GameState} */ ({ ...s, flags: { ...s.flags, 'drunk-gone': true } });
  assert.ok(!hotspotsHere(gone).some((h) => h.id === 'drunk'));
  assert.ok(!whoIsIn(gone).some((v) => v.id === 'drunk'), 'list and room agree');
});

test('the Alchemist and the scrap dealer, on the list now and then, stand among the crowd in their own colours (8.34)', () => {
  let seen = 0;
  let s = game(4);
  for (let d = 0; d < 40 && seen < 3; d++, s = later(s, 1)) {
    for (const time of minutesOf(s)) {
      const now = { ...s, time };
      for (const v of whoIsIn(now).filter((x) => x.id === 'alchemist' || x.id === 'scrap-dealer')) {
        const figure = crowdHotspots(now).find((h) => h.guest === v.id);
        if (!figure) continue;
        assert.equal(figure.person, v.id, 'drawn in their townsperson\'s colours');
        assert.equal(figure.id, `crowd-${v.id}`);
        seen++;
        break;
      }
    }
  }
  assert.ok(seen >= 3, `seen ${seen}`);
});

test("a guest's job is rolled from their group and home, the same for a face all game, and moves no other roll (8.34)", () => {
  // Before jobs were rolled (the build of 2026-12-16), these seeds gave these people: they still do.
  const before = { 11: 'bf3d59a3b3b7', 12: '67495e08bf1e', 13: '093e8819a21b', 14: 'dc5938151ecf', 15: '8fa1961e372a', 16: '90bbedb4a5ef' };
  /** @type {[number, any][]} */
  const given = [[11, undefined], [12, 'villagers'], [13, 'dwarves'], [14, 'wildlands'], [15, 'kingdom'], [16, 'city']];
  for (const [seed, group] of given) {
    const { job, ...rest } = rollNpc(seed, group ? { group } : {});
    assert.equal(createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 12), before[/** @type {keyof typeof before} */ (seed)], `seed ${seed}`);
    assert.ok(job);
  }
  assert.equal(rollNpc(12, { group: 'villagers' }).job, 'goatherd', 'a ring-3 villager: a goatherd');
  for (let seed = 1; seed <= 400; seed++) {
    const npc = rollNpc(seed);
    assert.deepEqual(rollNpc(seed), npc, 'the same seed, the same person and job');
    const list = jobList(npc.group, npc.home, npc.ring).map(([id]) => id);
    assert.ok(list.includes(/** @type {string} */ (npc.job)), `${npc.job} for ${npc.group} of ${npc.home} ${npc.ring ?? ''}`);
    const lists = content.rules.jobs.lists;
    if (npc.ring) assert.deepEqual(list, lists[`villagers-farms-${npc.ring}`].map((/** @type {[string, number]} */ [id]) => id), 'the farms by ring');
    if (npc.group === 'kingdom') assert.deepEqual(list, lists[`kingdom-${npc.home}`].map((/** @type {[string, number]} */ [id]) => id), 'the forts or the City');
    assert.notEqual(jobOf(npc), '', 'a name to show');
    assert.ok(!jobOf(npc).startsWith('rules.'), jobOf(npc));
  }
  // The examples the owner gave can come up.
  const jobs = new Set(Array.from({ length: 2000 }, (_, i) => rollNpc(i + 1).job));
  for (const j of ['shepherd', 'fishmongers-buyer', 'courier', 'carter', 'horse-trader']) assert.ok(jobs.has(j), j);
  // A guest in the inn shows their job in the list's role, a named person their role.
  const s = game();
  for (const v of whoIsIn(s)) {
    const p = visitor(s.seed, v, s.inn?.memories);
    assert.equal(jobOf(p), v.id ? strings.en[/** @type {string} */ (p.role)] ?? jobOf(p) : strings.en[content.rules.jobs.jobs.find((/** @type {any} */ j) => j.id === p.job).name]);
  }
});

test('placement: mostly at the big table, else by what they came for, on to the next free place; the cap; stable (8.34)', () => {
  assert.ok(PLACES.filter((p) => p.at === 'table').length >= 4 && PLACES.every((p) => p.inn || p.table));
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  // The table drawn from the seed and the person, the rest by their goal.
  let table = 0;
  for (let n = 0; n < 3000; n++) if (wantedSeat(7, `guest/${n}`, 'drink') === 'table') table++;
  assert.ok(Math.abs(table / 3000 - TABLE_SHARE) < 0.03, `${table} of 3000 at the table`);
  assert.equal(wantedSeat(7, 'guest/5', 'drink'), wantedSeat(7, 'guest/5', 'drink'));
  const off = Array.from({ length: 50 }, (_, n) => `guest/${n}`).find((k) => wantedSeat(7, k, 'drink') !== 'table');
  for (const [goal, seat] of Object.entries(GOAL_SEATS)) assert.equal(wantedSeat(7, /** @type {string} */ (off), goal), seat);
  assert.equal(wantedSeat(7, /** @type {string} */ (off), 'eat'), 'table');
  assert.deepEqual([...OVERFLOW].sort(), ['bar', 'dice', 'fire', 'table']);

  let seated = 0, atTable = 0, listOnly = 0, waited = 0, overflowed = 0, most = 0;
  for (const seed of [1, 2, 3, 5, 8]) {
    let s = game(seed);
    for (let d = 0; d < 20; d++, s = later(s, 1)) {
      const seating = seatDay(s);
      /** @type {Map<string, string>} */
      const placeOf = new Map();
      for (const time of minutesOf(s)) {
        const now = { ...s, time };
        const main = hotspotsHere(now);
        const crowd = main.filter((h) => h.guest);
        const named = main.filter((h) => NAMED.includes(h.id));
        const tableView = crowdHotspots({ ...now, spot: 'inn-table' });
        const placed = whoIsIn(now).filter((v) => placeAt(seating, memoryKey(v), time));
        most = Math.max(most, placed.length + named.length);
        // In now: each place held by one, and a guest's place never moves while they're in.
        assert.equal(new Set(placed.map((v) => placeAt(seating, memoryKey(v), time))).size, placed.length);
        for (const v of placed) {
          const key = memoryKey(v);
          const place = /** @type {string} */ (placeAt(seating, key, time));
          if (placeOf.has(key)) assert.equal(placeOf.get(key), place, `${key} moved`);
          placeOf.set(key, place);
        }
        // Drawn in the view their place shows in, never in both but table-1.
        for (const h of crowd) assert.ok(PLACES.find((p) => p.id === placeAt(seating, /** @type {string} */ (h.guest), time))?.inn);
        for (const h of tableView) assert.ok(PLACES.find((p) => p.id === placeAt(seating, /** @type {string} */ (h.guest), time))?.at === 'table');
        // Tinted by group, a guest's clothes.
        for (const h of crowd.filter((x) => !x.person)) assert.ok(Object.values(GROUP_TINTS).includes(h.colour));
      }
      for (const v of /** @type {any} */ (s.inn).day.visits) {
        const entry = seating.get(memoryKey(v));
        // The cap: each of the crowd took their place in a room with fewer than CROWD_MOST figures, the regulars
        // counted (the people their events bring stand over it, D256), as they walked in or when a place freed (8.41).
        if (entry) {
          const at = { ...s, time: entry.from };
          const named = hotspotsHere(at).filter((h) => h.id === 'drunk' || h.id === 'onion-grandma').length;
          const crowd = whoIsIn(at).filter((x) => placeAt(seating, memoryKey(x), entry.from)).length;
          assert.ok(crowd + named <= CROWD_MOST, `${crowd} of the crowd and ${named} named as ${memoryKey(v)} sat down`);
          assert.ok(entry.from >= v.arrive && entry.from < v.leave, 'seated while in');
        }
        if (entry === undefined) continue;
        const place = entry?.place;
        if (!place) listOnly++;
        else {
          seated++;
          if (/** @type {any} */ (entry).from > v.arrive) waited++;
          const at = PLACES.find((p) => p.id === place)?.at;
          if (at === 'table') atTable++;
          const want = wantedSeat(s.seed, memoryKey(v), visitor(s.seed, v, s.inn?.memories).goals.visit);
          if (at !== want) overflowed++;
        }
      }
    }
  }
  assert.ok(atTable / seated > 0.6, `mostly at the table: ${atTable} of ${seated}`);
  assert.ok(listOnly + waited > 0, 'some in the list only on a busy evening');
  assert.ok(waited > 0, 'some wait in the list until a place frees (8.41)');
  assert.ok(overflowed > 0, 'some on to the next free place');
  // Over the cap for a while: a regular walking in after the crowd is seated (the Drunk at sunset), and the people
  // their events bring, who never count (D256). Never more than those four over it.
  assert.ok(most >= CROWD_MOST - 1 && most <= CROWD_MOST + 4, `at most ${most} figures in the room`);
});

test('placement is the same whatever flags and timers change during the day: nobody moves, nobody comes or goes (8.34, D256)', () => {
  let compared = 0;
  for (const seed of [1, 2, 3, 5, 8]) {
    let s = game(seed);
    for (let d = 0; d < 12; d++, s = later(s, 1)) {
      const before = new Map(seatDay(structuredClone(s)));
      const parts = dayParts(s.time);
      const evening = /** @type {any} */ (parts.find((p) => p.part === 'evening')).from;
      // Mid-day, the scholar's page bought and given, the gourmet off on his walk, the bog taking the Drunk: each
      // changes who of the named stands, and none may re-seat the crowd.
      const changed = [
        { ...s, time: evening, bags: [...s.bags, { id: 'lorebook-page-1', count: 1 }] },
        { ...s, time: evening, bags: [...s.bags, { id: 'lorebook-page-1', count: 1 }], flags: { ...s.flags, 'lorebook-given': true } },
        { ...s, time: evening, timers: { ...s.timers, 'gourmet-walk': { time: evening + DAY } } },
        { ...s, time: evening, flags: { ...s.flags, 'drunk-gone': true } },
      ];
      for (const after of changed) {
        const seating = seatDay(structuredClone(after));
        assert.deepEqual([...seating], [...before], `seed ${seed}, day ${d}`);
        const boxes = (/** @type {GameState} */ g) => new Map(crowdHotspots(g).filter((h) => !h.person).map((h) => [h.guest, [h.x, h.y]]));
        assert.deepEqual(boxes(after), boxes({ ...s, time: evening }), 'the guests drawn where they were');
        compared++;
      }
    }
  }
  assert.equal(compared, 5 * 12 * 4);
});

test('placement walks the day: arrivals take free places, a full room leaves the next in the list only till a place frees (8.34, 8.41)', () => {
  const s = game();
  const from = dayParts(s.time)[0].from;
  /** @param {number} n @param {number} arrive @param {number} leave */
  const v = (n, arrive, leave) => ({ guest: 900 + n, group: /** @type {const} */ ('townsfolk'), arrive: from + arrive, leave: from + leave, mood: 'content' });
  const visits = [v(1, 10, 500), v(2, 20, 500), v(3, 30, 500), v(4, 40, 500), v(5, 50, 500), v(6, 60, 500), v(7, 70, 100), v(8, 200, 500)];
  const state = /** @type {GameState} */ ({ ...s, inn: { .../** @type {any} */ (s.inn), day: { ...(/** @type {any} */ (s.inn).day), visits } } });
  const seating = seatDay(state);
  // The gourmet's figure stands all day, over the cap (D256): six of the crowd fill the room.
  const placed = visits.filter((x) => seating.get(memoryKey(x)));
  assert.deepEqual(placed.map((x) => x.guest), [901, 902, 903, 904, 905, 906], 'first come, first seated');
  assert.equal(seating.get('guest/907'), null, 'a full room: the list only');
  assert.equal(seating.get('guest/908'), null, 'still full at 200: 907 never got a place to leave');
  // The same day seated again is the same, and a reload changes nothing.
  assert.deepEqual([...seatDay({ ...state, flags: { ...state.flags } })], [...seating]);
  const reloaded = /** @type {GameState} */ (deserialize(serialize(state)));
  assert.deepEqual([...seatDay(reloaded)], [...seating]);
  // Someone leaving early frees a place for who comes after, and nobody else moves.
  const early = [v(1, 10, 100), v(2, 20, 500), v(3, 30, 500), v(4, 40, 500), v(5, 50, 500), v(8, 200, 500)];
  const freed = seatDay(/** @type {GameState} */ ({ ...s, inn: { .../** @type {any} */ (s.inn), day: { ...(/** @type {any} */ (s.inn).day), visits: early } } }));
  assert.ok(freed.get('guest/908'), '908 has a place');
  const placeOf = (/** @type {import('../src/engine/crowd.js').Seating} */ m, /** @type {number} */ n) => m.get(`guest/${n}`)?.place;
  assert.ok(![902, 903, 904, 905].some((n) => placeOf(freed, n) === placeOf(freed, 908)), 'not one still held');
  for (const n of [901, 902, 903, 904, 905]) assert.equal(placeOf(freed, n), placeOf(seating, n), 'nobody else moves');

  // Someone in the list only takes the next place that frees, from the moment it frees, quietly (8.41): 907 waits
  // from 70, takes 901's seat as 901 leaves at 150, and 908, coming at 200 to a full room again, waits on.
  const waits = [v(1, 10, 150), v(2, 20, 500), v(3, 30, 500), v(4, 40, 500), v(5, 50, 500), v(6, 60, 500), v(7, 70, 400), v(8, 200, 500)];
  const later = seatDay(/** @type {GameState} */ ({ ...s, inn: { .../** @type {any} */ (s.inn), day: { ...(/** @type {any} */ (s.inn).day), visits: waits } } }));
  assert.deepEqual(later.get('guest/907'), { place: placeOf(later, 901), from: from + 150 }, "901's seat, as 901 leaves");
  assert.equal(placeAt(later, 'guest/907', from + 149), null, 'the list only till then');
  assert.equal(placeAt(later, 'guest/907', from + 150), placeOf(later, 901));
  for (const n of [901, 902, 903, 904, 905, 906]) assert.equal(placeOf(later, n), placeOf(seating, n), 'nobody seated moves');
  // 907 leaving at 400 frees the seat for 908, who has waited since 200.
  assert.deepEqual(later.get('guest/908'), { place: placeOf(later, 901), from: from + 400 });

  /** @param {Visit[]} list */
  const seatWith = (list) => seatDay(/** @type {GameState} */ ({ ...s, inn: { .../** @type {any} */ (s.inn), day: { ...(/** @type {any} */ (s.inn).day), visits: list } } }));
  // Someone waiting and someone walking in at the moment a seat frees: the one who waited takes it.
  const both = seatWith([v(1, 10, 150), v(2, 20, 500), v(3, 30, 500), v(4, 40, 500), v(5, 50, 500), v(6, 60, 500), v(7, 70, 400), v(8, 150, 500)]);
  assert.deepEqual(both.get('guest/907'), { place: placeOf(both, 901), from: from + 150 }, 'the one who waited first');
  assert.deepEqual(both.get('guest/908'), { place: placeOf(both, 901), from: from + 400 }, 'the newcomer waits on');

  // A regular leaving (no seat left behind) lowers the count, and the first waiting is seated from that moment.
  const drunk = /** @type {Visit} */ (/** @type {unknown} */ ({ id: 'drunk', arrive: from + 5, leave: from + 150 }));
  const regular = seatWith([drunk, v(1, 10, 500), v(2, 20, 500), v(3, 30, 500), v(4, 40, 500), v(5, 50, 500), v(7, 70, 400)]);
  assert.equal(regular.get('guest/907')?.from, from + 150, 'seated as the Drunk leaves');
  assert.ok(regular.get('guest/907')?.place);
  assert.equal(placeAt(regular, 'guest/907', from + 149), null);
});

test("a guest tapped: their name and job, and a line from their group's chatter for their mood, said at once over their head (8.34)", () => {
  let s = game(2);
  let h;
  for (let d = 0; d < 10 && !h; d++) {
    for (const time of minutesOf(s)) {
      h = hotspotsHere({ ...s, time }).find((x) => x.guest?.startsWith('guest/'));
      if (h) {
        s = { ...s, time };
        break;
      }
    }
    if (!h) s = later(s, 1);
  }
  assert.ok(h, 'a guest in the room');
  const guest = /** @type {import('../src/engine/hotspots.js').Hotspot} */ (h);
  assert.ok(tappable(guest));
  assert.equal(hotspotAt(s, { x: guest.x + Math.floor(guest.w / 2), y: guest.y + guest.h - 2 })?.id, guest.id);
  const out = tapHotspot(s, guest.id);
  assert.deepEqual(out, { state: s, events: [], guest: guest.guest }, 'nothing changes; the page is told whom');
  const visit = /** @type {any} */ (whoIsIn(s).find((v) => memoryKey(v) === guest.guest));
  const npc = visitor(s.seed, visit, s.inn?.memories);
  const a = createRng(5), b = createRng(5);
  const said = guestTap(s, /** @type {string} */ (guest.guest), () => a.next());
  assert.ok(said);
  assert.equal(said?.job, jobOf(npc));
  assert.equal(said?.who, `${said?.name} <${said?.job}>`);
  assert.ok(said?.name.includes(strings.en[npc.name]));
  assert.equal(guest.chatter, `guest-${npc.group}`);
  // What they carry (a farm's harvest, the City's or Ferrstad's news, who else is in) as the tap reads it.
  const w = /** @type {NonNullable<ReturnType<typeof guestName>>} */ (guestName(s, /** @type {string} */ (guest.guest)));
  assert.ok(choicesNow(s, `guest-${npc.group}`, npc.mood, w.harvest, w.news, w.company, w.ferrstad).includes(/** @type {string} */ (said?.line)), 'a line of their group, for their mood');
  assert.equal(said?.line, pickLine(s, `guest-${npc.group}`, () => b.next(), null, npc.mood, w.harvest, w.news, w.company, w.ferrstad), 'drawn from the stream given (D4)');
  assert.equal(guestTap(s, 'guest/999999', () => 0.5), null, 'only someone in');
  // The first tap greets (8.15, D277): a line of the greetings for the player's standing with their group.
  const greeted = guestTap(s, /** @type {string} */ (guest.guest), () => 0.5, true);
  const greetings = content.chatter.greetings.lines.map((/** @type {{ text: string }} */ l) => l.text);
  assert.ok(greetings.includes(/** @type {string} */ (greeted?.line)), 'a greeting');
  assert.deepEqual(greeted?.race, { player: s.character.look.people, speaker: npc.people });
  // Hovered (8.41): the same name and job, drawing nothing.
  const hover = guestName(s, /** @type {string} */ (guest.guest));
  assert.deepEqual([hover?.name, hover?.job], [said?.name, said?.job]);
  assert.equal(guestName(s, 'guest/999999'), null);
  assert.equal(guestName(s, 'innkeeper'), null, 'the innkeeper is the inn, not on the list');
  // Every group's file has a line for every mood.
  for (const group of Object.keys(GROUP_TINTS)) {
    for (const mood of content.rules.personality.moods) assert.ok(choicesNow(s, `guest-${group}`, mood).length >= 2, `${group} ${mood}`);
  }
  // On the page's clocks: never on its own, at once when tapped, gone after SHOWS.
  const clocks = new Map();
  const speakers = speakersHere(s, hotspotsHere(s));
  const me = /** @type {any} */ (speakers.find((p) => p.key.endsWith(`/hotspot/${guest.id}`)));
  assert.ok(me.tapOnly && me.mood === npc.mood);
  seeSpeakers(clocks, speakers, 0);
  tickChatter(clocks, s, 10 * 60_000, () => 0.5);
  assert.equal(clocks.get(me.key).line, null, 'quiet on the clock');
  assert.ok(sayNow(clocks, me.key, /** @type {string} */ (said?.line), said?.who ?? null, 1000));
  assert.equal(clocks.get(me.key).tag, said?.who);
  tickChatter(clocks, s, 1000 + 7000, () => 0.5);
  assert.equal(clocks.get(me.key).line, null);
  assert.equal(clocks.get(me.key).tag, null);
  assert.equal(sayNow(clocks, 'nobody', 'x', null, 0), false);
  // A guest with no line for their mood shows their name alone, and it goes as a line would, not staying forever.
  assert.ok(sayNow(clocks, me.key, null, 'Someone <a job>', 20_000));
  assert.equal(clocks.get(me.key).tag, 'Someone <a job>');
  assert.equal(tickChatter(clocks, s, 20_000 + 7000, () => 0.5), true);
  assert.equal(clocks.get(me.key).tag, null, 'the name alone goes too');
});

test("the crowd is in the inn and at its table only, and the first day already has its guests (8.34, D248)", () => {
  const s = game();
  assert.deepEqual(crowdHotspots({ ...s, spot: 'square' }), []);
  assert.deepEqual(crowdHotspots({ ...s, location: 'lake', spot: 'reedy-shore' }), []);
  // The first day is rolled at once (D248): the list isn't empty for want of a sunrise, through the evening.
  const parts = dayParts(s.time);
  const evening = /** @type {any} */ (parts.find((p) => p.part === 'evening')).from;
  assert.ok(whoIsIn({ ...s, time: evening }).some((v) => v.guest), 'guests from outside on the first evening');
  // A step across sunrise: the next day's crowd, from the new day.
  const step = structuredClone({ ...s, time: parts[parts.length - 1].to - 30 });
  const { dice, commit } = diceFrom(step);
  stepTime(step, dice);
  step.streams = commit();
  assert.notEqual(/** @type {any} */ (step.inn).day.from, /** @type {any} */ (s.inn).day.from);
  assert.deepEqual(whoIsIn(step).filter((v) => !v.listed), inTheInn(/** @type {any} */ (step.inn).day, step.time));
});
