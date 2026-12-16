// @ts-check
// Three ways to the swamp, one per game (8.30, D231): the Onion Grandma's gossip, the drunk's tale and the
// body in the bog, Blackscale's ride. The first to show it sets `swamp-way` and closes the other two; landing
// Blackscale doesn't count. And the engine words they needed: {race}, {stranger}, `gain: fish`, `lose: all fish`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { afterCast, arrive, canStart, choose, openSlide, startEvent } from '../src/engine/events.js';
import { hotspotsHere, tapHotspot } from '../src/engine/hotspots.js';
import { spotKnown } from '../src/engine/knowledge.js';
import { stranger, personName } from '../src/engine/people.js';
import { newGame } from '../src/engine/state.js';
import { clock } from '../src/engine/time.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { t } from '../src/strings.js';
import { eventWords, sayEventText } from '../src/ui/event-words.js';
import { parseEvent } from '../tools/event-text.mjs';
import { innToday, whileIn } from './inn-today.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;

/** A new game with the town open. @param {number} [seed] @returns {GameState} */
const game = (seed = 1) => {
  const g = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0, look: /** @type {any} */ ({ people: 'dwarf' }) } });
  return { ...g, places: { town: 'open' }, flags: { 'town-open': true }, eventsSeen: { welcome: 1, 'innkeeper-first': 1, 'innkeeper-herb': 1 } };
};

/** The first minute of the game's day `day` that is this part of the day. @param {GameState} s @param {string} part */
const at = (s, part, day = 1) => {
  const start = (Math.floor(s.time / DAY) + day) * DAY;
  for (let m = start; m < start + DAY; m += 10) if (clock(m).partOfDay === part) return m;
  throw new Error(part);
};

/** At a place, the inn's day caught up to the time (8.34: the regulars' figures follow its list). @param {GameState} s @param {string} location @param {string} spot @returns {GameState} */
const there = (s, location, spot) => innToday({ ...s, location, spot });

/** The choices showing, by their words. @param {GameState} s */
const choices = (s) => (openSlide(s)?.choices ?? []).map((c) => c.text.map((k) => t(k, eventWords(s))).join(''));
/** @param {GameState} s @param {string} words */
const pick = (s, words) => {
  const index = openSlide(s)?.choices.find((c) => c.text.map((k) => t(k, eventWords(s))).join('') === words)?.index;
  assert.notEqual(index, undefined, `no choice "${words}" in ${choices(s).join(' | ')}`);
  return choose(s, /** @type {number} */ (index)).state;
};
/** @param {GameState} s */
const text = (s) => sayEventText(openSlide(s)?.text ?? [], eventWords(s), s.flags);

test('the swamp is told of only: never noticed by casting, and not known in a new game (8.30)', () => {
  const swamp = content.locations.lake.spots.find((/** @type {{ id: string }} */ s) => s.id === 'swamp');
  assert.equal(swamp.toldOnly, true);
  assert.equal(swamp.learnAfter, undefined);
  const s = game();
  assert.ok(!spotKnown({ ...s, castsAt: { lake: 10000 } }, 'lake', 'swamp'));
  // A save that noticed it by casting before keeps it (D231).
  assert.ok(spotKnown({ ...s, known: { 'lake:spot:swamp': 'heard' } }, 'lake', 'swamp'));
});

test('the new words: gain: fish, lose: all fish, stranger:, {race} and {stranger} (8.30)', () => {
  const read = (/** @type {string} */ front, /** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n${front}---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  assert.deepEqual(read('', 'gain: fish blackscale').event?.slides.a.choices[0].effects, [{ kind: 'land', species: 'blackscale' }]);
  assert.deepEqual(read('', 'lose: all fish').event?.slides.a.choices[0].effects, [{ kind: 'fish', which: 'all', species: null, count: 0 }]);
  assert.match(read('', 'gain: fish epic').errors.join(), /takes one fish id/);
  assert.match(read('', 'lose: all fish roach').errors.join(), /only be lost, with nothing after it/);
  assert.deepEqual(read('stranger: carpet-man human m\n', 'set: a').event?.stranger, { label: 'carpet-man', people: 'human', sex: 'm' });
  assert.deepEqual(read('stranger: someone\n', 'set: a').event?.stranger, { label: 'someone' });
  assert.match(read('stranger: carpet-man elf\n', 'set: a').errors.join(), /"stranger" takes a label/);

  // {race}: the player's people, as the creator has them.
  const s = game();
  assert.equal(eventWords(s).race, 'dwarf');
  assert.equal(eventWords(s).Race, 'Dwarf');
  // {stranger}: the open event's, the same person for every event with the label, all game; another game, another.
  const drunk = startEvent(s, 'the-drunk');
  const bog = startEvent(s, 'body-in-the-bog');
  const name = eventWords(drunk).stranger;
  assert.ok(String(name).length > 3, String(name));
  assert.equal(eventWords(bog).stranger, name, 'the drunk names the man in the carpet');
  assert.equal(name, personName(stranger(s.seed, 'carpet-man', { people: 'human', sex: 'm' })));
  assert.equal(stranger(s.seed, 'carpet-man', { people: 'human' }).people, 'human');
  const names = new Set([1, 2, 3, 4, 5, 6].map((seed) => eventWords(startEvent(game(seed), 'the-drunk')).stranger));
  assert.ok(names.size > 1, 'rolled from the game');
  assert.equal(eventWords(s).stranger, '', 'no event open, no stranger');
});

test('gain: fish puts one in the bucket with no catch roll; lose: all fish empties the bucket (8.30)', () => {
  const s = game();
  const fish = (/** @type {string} */ species, size = 20) => ({ species, subname: -1, band: 2, size, difficulty: 0, xp: 1, rarity: 'common' });
  /** @type {GameState} */
  const full = { ...s, bucket: [{ fish: fish('roach'), count: 3 }, { fish: fish('perch', 30), count: 2 }] };
  const dark = { ...startEvent(full, 'blackscale'), event: { id: 'blackscale', slide: 'dark' } };
  const out = choose(dark, 0);
  assert.equal(out.state.bucket.length, 0, 'the whole bucket');
  assert.deepEqual(out.events.filter((e) => e.type === 'event-lost-fish').map((e) => e.count), [3, 2]);

  const landed = { ...startEvent(s, 'blackscale'), event: { id: 'blackscale', slide: 'landed' } };
  const got = choose(landed, 0);
  assert.deepEqual(got.state.bucket.map((b) => b.fish.species), ['blackscale']);
  assert.equal(got.state.bucket[0].fish.rarity, 'legendary');
  assert.equal(got.state.book.fish.blackscale.caught, 1, 'in the book');
  assert.ok(got.state.character.xp > s.character.xp, 'its XP');
  assert.deepEqual(got.events.map((e) => e.type).filter((e) => e === 'event-landed'), ['event-landed']);
  assert.ok(!got.events.some((e) => e.type === 'event-roll' || e.type === 'event-catch'), 'no roll');
});

test("the Onion Grandma: met, then after a rolled wait she tells of the madman in the swamp, and that closes the others (8.30)", () => {
  let s = whileIn(there(game(), 'town', 'inn'), 'onion-grandma');
  assert.ok(hotspotsHere(s).some((h) => h.id === 'onion-grandma'), 'by the hearth every day, while the list has her in (8.34)');
  s = tapHotspot(s, 'onion-grandma').state;
  assert.equal(s.event?.id, 'onion-grandma');
  s = pick(s, 'Thank you, Grandma');
  assert.ok(s.flags['grandma-met']);
  const wait = /** @type {number} */ (s.timers['grandma-gossip'].time) - s.time;
  assert.ok(wait >= 3 * DAY && wait <= 14 * DAY, `2d6 + 2 days: ${wait / DAY}`);
  // Talking to her again doesn't start the wait over.
  const again = pick(tapHotspot(s, 'onion-grandma').state, 'Goodbye, Grandma');
  assert.equal(again.timers['grandma-gossip'].time, s.timers['grandma-gossip'].time);

  assert.ok(!arrive(structuredClone(s)).some((e) => e.event === 'grandma-madman'), 'not before the wait is over');
  // The wait is over, but she tells it only while the list has her in (8.34): the inn's day caught up, a moment she
  // is out waits, and the tale comes once she is in.
  s = innToday({ ...s, time: /** @type {number} */ (s.timers['grandma-gossip'].time) });
  const herVisit = (/** @type {GameState} */ g) => g.inn?.day.visits.find((v) => v.id === 'onion-grandma');
  let visit = herVisit(s);
  const out = !visit ? s.time : s.time < visit.arrive ? s.time : visit.leave;
  assert.ok(!arrive(structuredClone({ ...s, time: out })).some((e) => e.event === 'grandma-madman'), 'waits while she is out');
  for (let day = 1; !visit || visit.leave <= s.time; day++) {
    assert.ok(day < 30, 'she comes within a month');
    s = innToday({ ...s, time: s.time + DAY });
    visit = herVisit(s);
  }
  s = { ...s, time: Math.max(s.time, visit.arrive) };
  arrive(s);
  assert.equal(s.event?.id, 'grandma-madman');
  assert.match(text(s), /previous madman who fished/);
  s = choose(s, 0).state;
  assert.ok(spotKnown(s, 'lake', 'swamp') && s.flags['swamp-way']);

  // The drunk's tale is closed now: he only snores, and the bog never comes.
  const evening = whileIn(there({ ...s, time: at(s, 'evening') }, 'town', 'inn'), 'drunk');
  const drunk = tapHotspot(evening, 'drunk').state;
  assert.equal(drunk.event?.id, 'the-drunk');
  assert.match(text(drunk), /snoring/);
  assert.deepEqual(choices(drunk), ['Leave him be']);
  assert.ok(!canStart(there(s, 'lake', 'swamp'), 'body-in-the-bog'));
  // Blackscale still can come: the exception.
  assert.ok(canStart(there({ ...s, time: at(s, 'night') }, 'lake', 'still-water'), 'blackscale'));
});

test('the drunk: evenings only; his tale shows the swamp, then the bog holds the man he named, and he is gone (8.30)', () => {
  const s = game();
  const noon = there({ ...s, time: at(s, 'noon') }, 'town', 'inn');
  assert.ok(!hotspotsHere(noon).some((h) => h.id === 'drunk'), 'not by day');
  // In late in the day by the list, and his figure with him (8.34); still in at night.
  let e = whileIn(there({ ...s, time: at(s, 'evening') }, 'town', 'inn'), 'drunk');
  assert.ok(['sunset', 'evening'].includes(clock(e.time).partOfDay), clock(e.time).partOfDay);
  assert.ok(hotspotsHere(e).some((h) => h.id === 'drunk'));
  assert.ok(hotspotsHere(there({ ...e, time: at(e, 'night', 2) }, 'town', 'inn')).some((h) => h.id === 'drunk'), 'at night');
  e = tapHotspot(e, 'drunk').state;
  const name = String(eventWords(e).stranger);
  assert.ok(text(e).includes(name));
  e = pick(e, `Who is ${name}?`);
  assert.match(text(e), /horse farm/);
  e = choose(e, 0).state;
  assert.ok(spotKnown(e, 'lake', 'swamp'));
  assert.ok(e.flags['swamp-way'] && e.flags['drunk-told']);
  // The Grandma's gossip is closed now.
  const gran = there({ ...e, flags: { ...e.flags, 'grandma-met': true }, timers: { 'grandma-gossip': { time: 0 } } }, 'town', 'inn');
  assert.ok(!canStart(gran, 'grandma-madman'));

  // At the swamp, the bog is in the draw now, and only now.
  const swamp = content.locations.lake.spots.find((/** @type {{ id: string }} */ x) => x.id === 'swamp');
  assert.ok(swamp.events.some((/** @type {{ id: string }} */ x) => x.id === 'body-in-the-bog'));
  assert.ok(!canStart(there(s, 'lake', 'swamp'), 'body-in-the-bog'), 'not in the ordinary draw');
  const fishing = /** @type {GameState} */ ({ ...there(e, 'lake', 'swamp'), eventsSeen: { ...e.eventsSeen, 'junk-collector': 1, frog: 1 }, eventMeter: 1000 });
  const drawn = structuredClone(fishing);
  afterCast(drawn, diceFor(createRng(3)), {});
  assert.equal(drawn.event?.id, 'body-in-the-bog');
  assert.ok(text(drawn).includes(name), 'the carpet holds the same man');
  const ran = choose(choose(drawn, 2).state, 0).state;
  assert.ok(ran.flags['drunk-gone']);
  const later = whileIn(there({ ...ran, event: null, time: at(ran, 'evening') }, 'town', 'inn'), 'drunk');
  assert.ok(!hotspotsHere(later).some((h) => h.id === 'drunk'), 'gone from the inn');
});

/** A game at the still water by night, Blackscale on the line, with this seed's dice. @param {number} seed */
const hooked = (seed) => {
  const g = game(seed);
  return startEvent(there({ ...g, time: at(g, 'night') }, 'lake', 'still-water'), 'blackscale');
};

test('Blackscale: a rare night draw at the still water; a natural 20 lands him and shows nothing (8.30)', () => {
  const still = content.locations.lake.spots.find((/** @type {{ id: string }} */ x) => x.id === 'still-water');
  assert.ok(still.events.some((/** @type {{ id: string }} */ x) => x.id === 'blackscale'));
  assert.ok(!Object.values(content.locations).some((l) => (l.spots ?? []).some((/** @type {any} */ sp) => (sp.fish ?? []).some((/** @type {{ id: string }} */ f) => f.id === 'blackscale'))), "in no spot's pool: the event's only");
  const g = game();
  assert.ok(!canStart(there({ ...g, time: at(g, 'noon') }, 'lake', 'still-water'), 'blackscale'), 'only at night');
  assert.ok(canStart(there({ ...g, time: at(g, 'night') }, 'lake', 'still-water'), 'blackscale'));

  // Luck is no help: only a 20 on the die.
  let seed = 1;
  /** @type {any} */
  let out;
  for (; seed < 400; seed++) {
    const s = hooked(seed);
    s.character = { ...s.character, luck: 30 };
    out = choose(s, 0);
    const roll = out.events.find((/** @type {any} */ e) => e.type === 'event-roll');
    assert.equal(out.state.event?.slide === 'landed', roll.result === 20, `seed ${seed}: ${roll.result}`);
    if (roll.result === 20) break;
  }
  assert.ok(seed < 400, 'a 20 came up');
  assert.match(text(out.state), /YOU'LL BE SORRY!/);
  const landed = choose(out.state, 0).state;
  assert.ok(landed.bucket.some((b) => b.fish.species === 'blackscale'));
  assert.ok(!landed.flags['swamp-way'] && !spotKnown(landed, 'lake', 'swamp'), "doesn't count as the way to the swamp");
  assert.equal(landed.location, 'lake');
  assert.ok(!canStart(there({ ...landed, time: at(landed, 'night', 2) }, 'lake', 'still-water'), 'blackscale'), 'once per game');
});

test("Blackscale: missed or let go, he takes the bucket and the player wakes underwater at the swamp next morning (8.30)", () => {
  const fish = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 0, xp: 1, rarity: 'common' };
  let s = { ...hooked(1), bucket: [{ fish, count: 4 }] };
  s = pick(s, 'Let go of the pole');
  assert.equal(s.event?.slide, 'taken');
  assert.match(text(s), /I'll take you for a ride, dwarf\./);
  s = choose(s, 0).state;
  assert.equal(s.event?.slide, 'dark');
  const night = s.time;
  s = choose(s, 0).state;
  assert.equal(s.bucket.length, 0, 'the bucket is lost');
  assert.deepEqual([s.location, s.spot], ['lake', 'swamp']);
  assert.equal(clock(s.time).partOfDay === 'dawn' || clock(s.time).partOfDay === 'morning', true, clock(s.time).partOfDay);
  assert.ok(s.time > night);
  assert.ok(!s.buffs.some((b) => b.id === 'rested'), 'not rested');
  assert.ok(spotKnown(s, 'lake', 'swamp') && s.flags['swamp-way'] && s.flags['blackscale-rematch']);
  // Arrived: the wake-up comes before the swamp's ghost.
  assert.equal(s.event?.id, 'blackscale-wakes');
  assert.match(text(s), /You weren't there for a while\./);
  assert.deepEqual(choices(s), ['Get out of the water']);
  s = choose(s, 0).state;
  // The other two are closed.
  assert.ok(!canStart(there({ ...s, flags: { ...s.flags, 'grandma-met': true }, timers: { 'grandma-gossip': { time: 0 } } }, 'town', 'inn'), 'grandma-madman'));
  const evening = tapHotspot(whileIn(there({ ...s, event: null, time: at(s, 'evening') }, 'town', 'inn'), 'drunk'), 'drunk').state;
  assert.deepEqual(choices(evening), ['Leave him be']);

  // A missed roll goes the same way.
  for (let seed = 1; seed < 50; seed++) {
    const out = choose(hooked(seed), 0);
    if (out.state.event?.slide === 'taken') return;
  }
  assert.fail('no missed roll');
});
