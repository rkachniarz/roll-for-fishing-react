// @ts-check
// Chatter (8.23, D199): who speaks in a view, which lines their needs allow,
// and each speaker's once-a-minute clock.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, strings } from '../src/generated/content.js';
import { newGame } from '../src/engine/state.js';
import { hotspotsHere } from '../src/engine/hotspots.js';
import { championRules, poolKey } from '../src/engine/champions.js';
import { rollFish, sizeBands } from '../src/engine/fish.js';
import { EVERY, FIRST, SHOWS, linesNow, pickLine, seeSpeakers, speakersHere, tickChatter } from '../src/engine/chatter.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;

/** A game past its welcome, at an hour of the first day. */
function game(hour = 10) {
  const s = newGame({ seed: 1, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, treasureFind: 0 }, luck: 0, xp: 0 } });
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
  // The Guild's man: a moment of your time before the first trip, the rats on his returns.
  const first = texts(linesNow(at(s, 'town', 'square', { 'guild-trust': true }), 'guild-man'));
  assert.deepEqual(first, ['A moment of your time.']);
  const back = texts(linesNow(at(s, 'town', 'square', { 'guild-trust': true, 'guild-trips': 1 }), 'guild-man'));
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
  const one = at(game(), 'town', 'square', { 'guild-trust': true });
  assert.equal(strings.en[/** @type {string} */ (pickLine(one, 'guild-man', () => 0.5, 'chatter.guild-man.lines.a-moment.text'))], 'A moment of your time.');
});

test('chatter: the speakers in a view: hotspots with chatter over their heads, class fish over their aura', () => {
  const inn = at(game(), 'town', 'inn');
  const speakers = speakersHere(inn, hotspotsHere(inn));
  assert.deepEqual(speakers.map((p) => p.chatter), ['innkeeper']);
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
