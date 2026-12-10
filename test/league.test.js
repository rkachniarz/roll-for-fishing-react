// @ts-check
// The racing league (14.5): the begging roach, five races at four spots in order, each on its own fixed course
// (`seed`), the last one up the river (`upstream`) against the Crimson Dorado, and the race-starter, which a
// rival hands over when the player gives up and which calls the race back when tossed in the water there.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvent } from '../tools/event-text.mjs';
import { canStart, choose, finishMinigame, startEvent, useEventItem } from '../src/engine/events.js';
import { newGame } from '../src/engine/state.js';
import { content } from '../src/generated/content.js';
import { raceCourse, raceStart } from '../src/engine/fish-race.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A new game at the reedy shore, its welcome behind it. @returns {GameState} */
const game = () => ({
  ...newGame({ seed: 1, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } }),
  eventsSeen: { welcome: 1 },
});
/** @param {GameState} s @param {string} location @param {string} spot @returns {GameState} */
const there = (s, location, spot) => ({ ...s, location, spot });
/** @param {GameState} s @param {...string} names @returns {GameState} */
const flagged = (s, ...names) => ({ ...s, flags: { ...s.flags, ...Object.fromEntries(names.map((n) => [n, true])) } });
/** @param {GameState} s */
const starters = (s) => s.bags.find((b) => b.id === 'race-starter')?.count ?? 0;

/** Each race: where it is, what it needs won before it, its fixed course, and the roach's speed, faster each time. */
const RACES = [
  { id: 'league-race-1', location: 'lake', spot: 'reedy-shore', before: 'league-roach', seed: 10, rival: 'common-carp', level: 'easy', speed: 3 },
  { id: 'league-race-2', location: 'lake', spot: 'still-water', before: 'league-1-won', seed: 1, rival: 'zander', level: 'medium', speed: 4 },
  { id: 'league-race-3', location: 'lake', spot: 'swamp', before: 'league-2-won', seed: 12, rival: 'ferrstad-carp', level: 'hard', speed: 4 },
  { id: 'league-race-4', location: 'river', spot: 'river-mouth', before: 'league-3-won', seed: 3, rival: 'lake-brown-trout', level: 'hard', speed: 5 },
  { id: 'league-race-5', location: 'river', spot: 'river-mouth', before: 'league-4-won', seed: 3, rival: 'red-dorado', level: 'very hard', speed: 6 },
];

test('play: fish-race takes speed, upstream, and seed for a fixed course, not with again (14.5)', () => {
  const effect = (/** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  const read = effect('play: fish-race roach run upstream seed 42 else end');
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.event?.slides.a.choices[0].effects[0], { kind: 'play', game: 'fish-race', species: 'roach', setup: { kind: 'run', upstream: true }, again: false, seed: 42, else: 'end' });
  assert.match(effect('play: fish-race roach seed 42 again else end').errors.join(' '), /"seed" or "again"/);
  assert.match(effect('play: fish-race roach seed else end').errors.join(' '), /takes a fish/);
  assert.deepEqual(effect('play: fish-race roach speed 5 else end').event?.slides.a.choices[0].effects[0].setup, { speed: 5 });
  assert.match(effect('play: fish-race roach speed 7 else end').errors.join(' '), /takes a fish/, 'no faster than a legend');
});

test('the league: the begging roach is the way in, in place of the retired dare', () => {
  assert.equal(content.events['roach-race'].retired, true);
  const s = game();
  assert.ok(canStart(s, 'league-roach'));
  assert.ok(!canStart(s, 'league-race-1'), 'no race before the roach is let go');
  const deal = choose(startEvent(s, 'league-roach'), 0).state;
  assert.equal(deal.flags['league-roach'], true);
  assert.ok(!canStart(deal, 'league-roach'), 'it does not beg twice');
  assert.ok(canStart(deal, 'league-race-1'));
});

test('the league: each race comes at its own spot once the one before is won, on its own course', () => {
  for (const race of RACES) {
    const ready = there(flagged(game(), race.before), race.location, race.spot);
    assert.ok(canStart(ready, race.id), race.id);
    assert.ok(!canStart(there(game(), race.location, race.spot), race.id), `${race.id}: not before`);
    for (const other of ['reedy-shore', 'still-water', 'swamp']) {
      if (other !== race.spot) assert.ok(!canStart(there(flagged(game(), race.before), 'lake', other), race.id), `${race.id}: not at ${other}`);
    }
    // Its spot's events list holds it, so the meter can draw it.
    const spot = content.locations[race.location].spots.find((/** @type {{ id: string }} */ p) => p.id === race.spot);
    assert.ok(spot.events.some((/** @type {{ id: string }} */ e) => e.id === race.id), `${race.id} in ${race.spot}'s list`);

    const s = startEvent(ready, race.id);
    const played = choose(s, 0).state;
    assert.equal(played.minigame?.seed, race.seed, `${race.id}: its fixed course`);
    assert.equal(played.minigame?.species, 'roach', 'the player races as the roach');
    assert.equal(played.minigame?.setup?.rivalFish, race.rival);
    assert.equal(played.minigame?.setup?.level, race.level);
    assert.equal(played.minigame?.setup?.speed, race.speed, 'the roach faster each race');
    assert.deepEqual(played.streams.minigames, s.streams.minigames, 'nothing rolled for a fixed course');
    const again = choose(finishMinigame(played, false).state, 0).state;
    assert.equal(again.minigame?.seed, race.seed, 'lost, the same course again');
    const won = choose(finishMinigame(again, true).state, 0).state;
    assert.equal(won.flags[`league-${RACES.indexOf(race) + 1}-won`], true);
    assert.ok(!canStart(won, race.id), 'won, it does not come again');
  }
});

test('the league: the last race is the Crimson Dorado, up the river, and defeating it ends its story', () => {
  const ready = there(flagged(game(), 'league-roach', 'league-1-won', 'league-2-won', 'league-3-won', 'league-4-won'), 'river', 'river-mouth');
  const played = choose(startEvent(ready, 'league-race-5'), 0).state;
  assert.equal(played.minigame?.setup?.upstream, true);
  assert.equal(content.fish['red-dorado'].rarity, 'legendary');
  assert.deepEqual(content.fish['red-dorado'].speed, { burst: 6, cruise: 6 }, 'faster than any fish in the lake');
  const won = choose(finishMinigame(played, true).state, 0).state;
  assert.equal(won.flags['red-dorado-defeated'], true);
  assert.equal(won.bucket.length, 0, 'defeated, not caught');
});

test('the league: give up, or refuse, and the rival hands over the race-starter; tossed in there, the race comes back', () => {
  const ready = there(flagged(game(), 'league-roach'), 'lake', 'reedy-shore');
  const s = startEvent(ready, 'league-race-1');
  // Lost, then given up.
  const lost = finishMinigame(choose(s, 0).state, false).state;
  assert.deepEqual(lost.event, { id: 'league-race-1', slide: 'lost' });
  const gaveUp = choose(choose(lost, 1).state, 0).state;
  assert.equal(starters(gaveUp), 1);
  assert.equal(gaveUp.event, null);
  assert.ok(!canStart(gaveUp, 'league-race-1'), 'the meter does not bring it again');
  // Refused at the start: the same.
  assert.equal(starters(choose(choose(s, 1).state, 0).state), 1);

  // Tossed in elsewhere: nothing comes, and it is kept.
  const elsewhere = there(gaveUp, 'lake', 'swamp');
  const nothing = useEventItem(elsewhere, 'race-starter');
  assert.equal(nothing.state, elsewhere);
  assert.deepEqual(nothing.events, [{ type: 'use-nothing', item: 'race-starter' }]);
  // Tossed in at the reedy shore: the race again, and the race-starter is gone.
  const called = useEventItem(gaveUp, 'race-starter');
  assert.deepEqual(called.state.event, { id: 'league-race-1', slide: 'start' });
  assert.equal(starters(called.state), 0);
  assert.deepEqual(called.events.map((e) => e.type), ['used', 'event-started']);
  // Not while an event is open.
  assert.equal(useEventItem(called.state, 'race-starter').state, called.state);
});

test('the race-starter calls up only league races that exist', () => {
  const ids = content.items['race-starter'].use?.events ?? [];
  assert.deepEqual(ids, RACES.map((r) => r.id));
});

test('fish-race upstream: the currents run against the fish, on a course of its own', () => {
  const view = { horizon: 100, left: -50, right: 306 };
  const setup = { spot: 'river-mouth', kind: 'run', length: 'extra long', weather: { wind: 0, windFrom: null, windKind: 'variable', water: 8 } };
  const down = raceCourse(raceStart(3, view, setup));
  const up = raceCourse(raceStart(3, view, { ...setup, upstream: true }));
  assert.ok(down.cur.some((/** @type {number} */ c) => c > 0) && down.cur.every((/** @type {number} */ c) => c >= 0), 'downstream: with the fish');
  assert.ok(up.cur.some((/** @type {number} */ c) => c < 0) && up.cur.every((/** @type {number} */ c) => c <= 0), 'upstream: against it');
  assert.ok(up.cur.filter(Boolean).length > down.cur.filter(Boolean).length, 'and more of them');
});
