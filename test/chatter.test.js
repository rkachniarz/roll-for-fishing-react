// @ts-check
// Chatter (8.23, D199): who speaks in a view, which lines their needs allow,
// and each speaker's once-a-minute clock.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, strings } from '../src/generated/content.js';
import { newGame } from '../src/engine/state.js';
import { championRules, poolKey } from '../src/engine/champions.js';
import { rollFish, sizeBands } from '../src/engine/fish.js';
import { EVERY, FIRST, SHOWS, callsNow, choicesNow, linesNow, pickLine, quietCalls, quieted, requestOf, seeSpeakers, speakersHere, tickChatter } from '../src/engine/chatter.js';
import { hotspotsHere as hotspotsHere, tapHotspot } from '../src/engine/hotspots.js';
import { serialize, deserialize } from '../src/engine/state.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { whileIn } from './inn-today.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;

/** A game past its welcome, at an hour of the first day. */
function game(hour = 10) {
  const s = newGame({ seed: 1, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
  return { ...s, time: hour * 60, eventsSeen: { welcome: 1 } };
}

/** @param {GameState} s @param {string} location @param {string} spot @param {Record<string, any>} [flags] */
const at = (s, location, spot, flags = {}) => ({ ...s, location, spot, flags: { ...s.flags, ...flags } });

/** The text of each line key. @param {string[]} keys */
const texts = (keys) => keys.map((k) => strings.en[k]);

test("chatter: the owner's lines, each only while its needs are met (8.23)", () => {
  const s = game();
  // The bird: its call only while an order is open, not while it holds the bag.
  assert.ok(texts(linesNow(at(s, 'town', 'square', { 'bird-on-fence': true }), 'bird')).includes('CUSTOMER! APPROACH ME!'));
  assert.ok(!texts(linesNow(at(s, 'town', 'square', { 'bird-on-fence': true, 'bird-back': true }), 'bird')).includes('CUSTOMER! APPROACH ME!'));
  // The Guild's man, while he waits (8.25): a moment of your time before the first trip, the rats on his returns.
  const waiting = { ...s, timers: { 'guild-wait': { time: 10 * DAY } } };
  const first = texts(linesNow(at(waiting, 'town', 'square', { 'guild-trust': true }), 'guild-man'));
  assert.deepEqual(first, ['A moment of your time.']);
  const back = texts(linesNow(at(waiting, 'town', 'square', { 'guild-trust': true, 'guild-trips': 1 }), 'guild-man'));
  assert.deepEqual(back, ['The rat problem has returned.']);
  // Down in the sewers he says neither.
  const below = texts(linesNow(at(s, 'sewers', content.locations.sewers.spots[0].id, { 'guild-order': true, 'guild-trips': 1 }), 'guild-man'));
  assert.ok(below.length > 0 && !below.includes('A moment of your time.') && !below.includes('The rat problem has returned.'));
  // The innkeeper, always.
  assert.ok(texts(linesNow(at(s, 'town', 'inn'), 'innkeeper')).includes('I wish I had some dwarven mead.'));
  // A speaker with no file says nothing.
  assert.deepEqual(linesNow(s, 'no-such-speaker'), []);
});

test('chatter: the placeholder lines are marked, and each speaker has some (CR-13)', () => {
  for (const chatter of Object.values(content.chatter)) {
    const marked = chatter.placeholder === true || chatter.lines.some((/** @type {any} */ l) => l.placeholder);
    assert.ok(marked, `${chatter.id} has placeholder lines`);
  }
  // A class fish says its class's lines.
  for (const c of championRules().classes) assert.ok(content.chatter[c.chatter], `${c.id} speaks`);
});

test('chatter: a line is picked from the stream given, never the one said last while there is another', () => {
  const s = at(game(2), 'town', 'inn', { 'knows-alchemist': true });
  const rand = createRng(3);
  const lines = linesNow(s, 'innkeeper');
  assert.ok(lines.length >= 3, 'at night, knowing the Alchemist');
  let last = null;
  for (let n = 0; n < 50; n++) {
    const line = pickLine(s, 'innkeeper', () => rand.next(), last);
    assert.ok(line && lines.includes(line));
    assert.notEqual(line, last);
    last = line;
  }
  // The same draws give the same lines (D4).
  const a = createRng(9);
  const b = createRng(9);
  assert.equal(pickLine(s, 'innkeeper', () => a.next()), pickLine(s, 'innkeeper', () => b.next()));
  // With only one line, it may be said again.
  const one = at({ ...game(), timers: { 'guild-wait': { time: 10 * DAY } } }, 'town', 'square', { 'guild-trust': true });
  assert.equal(strings.en[/** @type {string} */ (pickLine(one, 'guild-man', () => 0.5, 'chatter.guild-man.lines.a-moment.text'))], 'A moment of your time.');
});

test('chatter: the speakers in a view: hotspots with chatter over their heads, class fish over their aura', () => {
  // While the Onion Grandma is in by the inn's list (8.34).
  const inn = whileIn(at(game(), 'town', 'inn'), 'onion-grandma');
  const all = speakersHere(inn, hotspotsHere(inn));
  // The crowd at the inn speak only when tapped (8.34, D256), each their group's file.
  assert.ok(all.filter((p) => p.chatter.startsWith('guest-')).every((p) => p.tapOnly && p.mood));
  const speakers = all.filter((p) => !p.tapOnly);
  assert.deepEqual(speakers.map((p) => p.chatter), ['innkeeper', 'onion-grandma', 'gourmet'], 'the Onion Grandma by the hearth (8.30) and the dwarf at the corner table too (D228)');
  const keeper = /** @type {any} */ (hotspotsHere(inn).find((h) => h.id === 'innkeeper'));
  assert.equal(speakers[0].x, keeper.x + keeper.w / 2);
  assert.ok(speakers[0].y < keeper.y);
  // On the street at night with the Guild's man waiting, and the bird on the fence: both speak.
  const night = at({ ...game(23), timers: { 'guild-wait': { time: 10 * DAY } } }, 'town', 'square', { 'guild-trust': true, 'bird-on-fence': true });
  assert.deepEqual(speakersHere(night, hotspotsHere(night)).map((p) => p.chatter).sort(), ['bird', 'guild-man']);
  // A class fish at the water.
  const lake = game();
  const minBand = sizeBands().findIndex((/** @type {{ id: string }} */ b) => b.id === championRules().minBand);
  const fish = rollFish('northern-pike', { fishSizeBand: 0, fishDifficulty: 0, fishXp: 0 }, diceFor(createRng(7)), { minBand });
  const withWitch = { ...lake, champions: { [poolKey(lake)]: [{ class: 'witch', fish: { ...fish, champion: 'witch' }, x: 120, y: 100, born: -1 }] } };
  const fishSpeak = speakersHere(withWitch, []);
  assert.deepEqual(fishSpeak.map((p) => [p.chatter, p.x]), [['champion-witch', 120]]);
  assert.ok(fishSpeak[0].y < 100);
  // Not while diving.
  assert.deepEqual(speakersHere({ ...withWitch, dive: /** @type {any} */ ({ fish: [] }) }, []), []);
});

test('chatter: each speaker its own clock, once a minute, staggered on arrival, a line for six seconds', () => {
  const s = at({ ...game(23), timers: { 'guild-wait': { time: 10 * DAY } } }, 'town', 'square', { 'guild-trust': true, 'bird-on-fence': true });
  const speakers = speakersHere(s, hotspotsHere(s));
  /** @type {Map<string, import('../src/engine/chatter.js').Clock>} */
  const clocks = new Map();
  const rand = createRng(1);
  const draw = () => rand.next();
  seeSpeakers(clocks, speakers, 0);
  const starts = [...clocks.values()].map((c) => c.next).sort((a, b) => a - b);
  // The first a moment after arriving, the other half a minute on: they never overlap.
  assert.deepEqual(starts, [FIRST, FIRST + EVERY / 2]);
  assert.equal(tickChatter(clocks, s, FIRST - 1, draw), false);
  assert.equal(tickChatter(clocks, s, FIRST, draw), true);
  const showing = () => [...clocks.values()].filter((c) => c.line).length;
  assert.equal(showing(), 1);
  // Gone after six seconds.
  assert.equal(tickChatter(clocks, s, FIRST + SHOWS, draw), true);
  assert.equal(showing(), 0);
  // The second speaker half a minute later, the first again a minute after its first.
  tickChatter(clocks, s, FIRST + EVERY / 2, draw);
  assert.equal(showing(), 1);
  tickChatter(clocks, s, FIRST + EVERY / 2 + SHOWS, draw);
  tickChatter(clocks, s, FIRST + EVERY, draw);
  assert.equal(showing(), 1);
  // Seen again, a speaker keeps its clock; one gone takes its line with it.
  const before = [...clocks.values()].map((c) => c.next);
  assert.equal(seeSpeakers(clocks, speakers, FIRST + EVERY + 10), false);
  assert.deepEqual([...clocks.values()].map((c) => c.next), before);
  assert.equal(seeSpeakers(clocks, [], FIRST + EVERY + 20), true);
  assert.equal(clocks.size, 0);
  // A clock left far behind (a tab in the background) starts again from now, not a line a frame to catch up.
  seeSpeakers(clocks, speakers.slice(0, 1), 0);
  tickChatter(clocks, s, 10 * EVERY, draw);
  assert.equal([...clocks.values()][0].next, 11 * EVERY);
});

test('chatter: a speaker with no line whose needs are met stays quiet that minute', () => {
  // Every line of the Guild's man needs the town or the sewers: at the lake he has none.
  const lake = game();
  /** @type {Map<string, import('../src/engine/chatter.js').Clock>} */
  const clocks = new Map();
  seeSpeakers(clocks, [{ key: 'k', chatter: 'guild-man', x: 0, y: 0 }], 0);
  assert.equal(tickChatter(clocks, lake, FIRST, () => 0), false);
  const [clock] = clocks.values();
  assert.equal(clock.line, null);
  assert.equal(clock.next, FIRST + EVERY);
});

// Calls (8.25, D201): a speaker calling the player over, said first, quieted by a tap until the request changes.

/** The bird on the fence with an order open: the first order unless `orders` says otherwise. @param {Record<string, any>} [flags] */
const birdUp = (flags = {}) => at(game(), 'town', 'square', { 'bird-on-fence': true, 'bird-order': 3, ...flags });

test("chatter: the calls are exactly the owner's five lines (8.25), the scholar's (13.12, D203), the dwarf gourmet's (D228) and the Onion Grandma's (8.30)", () => {
  const calls = Object.values(content.chatter).flatMap((c) => c.lines.filter((/** @type {any} */ l) => l.call).map((/** @type {any} */ l) => strings.en[l.text]));
  assert.deepEqual(calls.sort(), ['A moment of your time.', 'CUSTOMER! APPROACH ME!', 'DELIVERY! COLLECT YOUR MERCHANDISE!', 'The rat problem has returned.', 'VALUED CUSTOMER! MATERIALS REQUIRED!', 'Those pages... may I?', 'All three? Bring them here!', 'Fish! Who has fish for me?', 'Is that a full bucket I smell?', 'Come here, dearie, let me look at you!'].sort());
});

test('chatter: while a call is active and not quieted, it is the line said; life only once it is quiet', () => {
  // An order under way: the call and ORDER IN PROGRESS are both met, and the call is always picked.
  const s = birdUp({ 'bird-epic': 1 });
  assert.deepEqual(texts(callsNow(s, 'bird')), ['CUSTOMER! APPROACH ME!']);
  assert.ok(texts(linesNow(s, 'bird')).includes('ORDER IN PROGRESS. TICK. TICK.'));
  const rand = createRng(5);
  for (let n = 0; n < 20; n++) assert.equal(strings.en[/** @type {string} */ (pickLine(s, 'bird', () => rand.next(), 'chatter.bird.lines.customer.text'))], 'CUSTOMER! APPROACH ME!');
  // Quieted: only the life line is left; the call is never said.
  const quiet = quietCalls(s, 'bird');
  assert.ok(quieted(quiet, 'bird'));
  assert.deepEqual(texts(choicesNow(quiet, 'bird')), ['ORDER IN PROGRESS. TICK. TICK.']);
  // With no life line met, a quieted speaker says nothing.
  assert.deepEqual(choicesNow(quietCalls(birdUp(), 'bird'), 'bird'), []);
  // Nothing to quiet, nothing changes.
  const inn = at(game(), 'town', 'inn');
  assert.equal(quietCalls(inn, 'innkeeper'), inn);
});

test('chatter: tapping the bird quiets its call, kept in the save, and a showing call goes at once', () => {
  const s = birdUp({ 'bird-epic': 1 });
  const out = tapHotspot(s, 'bird');
  assert.equal(out.state.event?.id, 'the-bird');
  assert.ok(quieted(out.state, 'bird'));
  // Through a save and a load: still quiet (an optional field, no save version).
  assert.ok(quieted(deserialize(serialize(out.state)), 'bird'));
  // A call showing when the bird was tapped goes on the next frame; the clock carries on.
  /** @type {Map<string, import('../src/engine/chatter.js').Clock>} */
  const clocks = new Map();
  seeSpeakers(clocks, speakersHere(s, hotspotsHere(s)), 0);
  tickChatter(clocks, s, FIRST, () => 0);
  const [clock] = clocks.values();
  assert.equal(strings.en[/** @type {string} */ (clock.line)], 'CUSTOMER! APPROACH ME!');
  assert.equal(tickChatter(clocks, out.state, FIRST + 100, () => 0), true);
  assert.equal(clock.line, null);
  // A minute on, life goes on.
  tickChatter(clocks, out.state, FIRST + EVERY, () => 0);
  assert.equal(strings.en[/** @type {string} */ (clock.line)], 'ORDER IN PROGRESS. TICK. TICK.');
});

test("chatter: a quieted call comes back when the request changes: the bird's bag, its next orders", () => {
  // The first order, quieted; a trip to the lake and back changes nothing.
  let s = quietCalls(birdUp(), 'bird');
  assert.equal(requestOf(at(s, 'lake', 'reedy-shore'), 'bird'), s.quiet?.bird);
  assert.ok(quieted(at(s, 'town', 'square'), 'bird'));
  // Handed in and away: still the same request (nothing to call for), quiet.
  s = at(s, 'town', 'square', { 'bird-on-fence': false, 'bird-orders': 1 });
  // Back with the bag: DELIVERY calls.
  s = at(s, 'town', 'square', { 'bird-on-fence': true, 'bird-back': true });
  assert.ok(!quieted(s, 'bird'));
  assert.deepEqual(texts(choicesNow(s, 'bird')), ['DELIVERY! COLLECT YOUR MERCHANDISE!']);
  s = quietCalls(s, 'bird');
  assert.deepEqual(choicesNow(s, 'bird'), []);
  // The bag taken, a year on, the next order: the call is back.
  s = at(s, 'town', 'square', { 'bird-back': false, 'bird-on-fence': true, 'bird-order': 5 });
  assert.ok(!quieted(s, 'bird'));
  assert.deepEqual(texts(choicesNow(s, 'bird')).sort(), ['CUSTOMER! APPROACH ME!', 'VALUED CUSTOMER! MATERIALS REQUIRED!']);
  // Quieted on the second order, it comes back for the third, though the same lines call.
  s = quietCalls(s, 'bird');
  const third = at(s, 'town', 'square', { 'bird-orders': 2, 'bird-order': 8 });
  assert.ok(!quieted(third, 'bird'));
});

test("chatter: the Guild's man's call comes back on his next visit, not when the player walks off and back", () => {
  const wait = (/** @type {number} */ until) => ({ 'guild-wait': { time: until } });
  const visit = (/** @type {number} */ until, /** @type {Record<string, any>} */ flags = {}) =>
    at({ ...game(23), timers: wait(until) }, 'town', 'square', { 'guild-trust': true, ...flags });
  // The first visit, his call heard and turned down.
  let s = quietCalls(visit(10 * DAY), 'guild-man');
  assert.ok(quieted(s, 'guild-man'));
  // Off to the lake and back the same night: still quiet.
  assert.ok(quieted(at(at(s, 'lake', 'reedy-shore'), 'town', 'square'), 'guild-man'));
  // His next visit, a new wait: the call is back.
  const next = { ...s, timers: wait(20 * DAY) };
  assert.ok(!quieted(next, 'guild-man'));
  assert.deepEqual(texts(choicesNow(next, 'guild-man')), ['A moment of your time.']);
  // Taken up on it, then back another half-year on: "The rat problem has returned."
  const back = quietCalls(visit(200 * DAY, { 'guild-trips': 1 }), 'guild-man');
  const again = { ...back, timers: wait(380 * DAY), flags: { ...back.flags, 'guild-trips': 2 } };
  assert.ok(!quieted(again, 'guild-man'));
  assert.deepEqual(texts(choicesNow(again, 'guild-man')), ['The rat problem has returned.']);
});
