// Who is in the inn: the dice mock (D242), the NPC generator it draws on (D240), and the day rolled in the game (D248).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUEST_POOL, REGULARS, changeMemory, dayParts, inTheInn, memoryKey, remember, rollInnDay, standingWithPlayer, visitor } from '../src/engine/inn.js';
import { GUEST_GROUPS, namedNpc, rollNpc, rollPerson } from '../src/engine/people.js';
import { clock } from '../src/engine/time.js';
import { diceFor } from '../src/dice.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { stepTime } from '../src/engine/passage.js';
import { paneHere } from '../src/engine/hotspots.js';

const DAY = 24 * 60;
const dice = (/** @type {number} */ seed) => diceFor(createRng(seed));
/** Days through a whole year, at noon. */
const NOONS = Array.from({ length: 112 }, (_, d) => d * DAY + 12 * 60);

test('a day at the inn runs from a sunrise to the next, its parts named as the clock names them (D241)', () => {
  for (const noon of NOONS) {
    const parts = dayParts(noon);
    const c = clock(noon);
    assert.equal(parts[0].from, c.dayIndex * DAY + Math.ceil(c.sun.rise * 60));
    assert.equal(parts.at(-1)?.to, clock(noon + DAY).dayIndex * DAY + Math.ceil(clock(noon + DAY).sun.rise * 60));
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i];
      assert.ok(s.from < s.to, `${s.part} on day ${c.dayIndex} is empty`);
      if (i) assert.equal(s.from, parts[i - 1].to);
      assert.equal(clock(s.from).partOfDay, s.part);
      assert.equal(clock(s.to - 1).partOfDay, s.part);
    }
  }
});

test('before sunrise is still the day before (D241)', () => {
  const noon = 10 * DAY + 12 * 60;
  const beforeDawn = 11 * DAY + 2 * 60;
  assert.deepEqual(dayParts(beforeDawn), dayParts(noon));
});

test('the same dice give the same day, and every visit fits inside it', () => {
  assert.deepEqual(rollInnDay(NOONS[5], dice(9)), rollInnDay(NOONS[5], dice(9)));
  for (const [n, noon] of NOONS.entries()) {
    const day = rollInnDay(noon, dice(n));
    const guests = day.visits.filter((v) => v.guest);
    assert.ok(guests.length >= 1 && guests.length <= 4, `${guests.length} guests`);
    assert.equal(new Set(guests.map((v) => v.guest)).size, guests.length, 'a guest twice in one day');
    for (const v of day.visits) {
      assert.ok(day.from <= v.arrive && v.arrive < v.leave && v.leave < day.to, JSON.stringify(v));
      assert.ok(v.id ? v.id in REGULARS : v.guest >= 1 && v.guest <= GUEST_POOL);
    }
    // The inn is empty at sunrise, both ends.
    assert.deepEqual(inTheInn(day, day.from - 1), []);
    assert.deepEqual(inTheInn(day, day.to), []);
  }
});

test('the Onion Grandma is there every day (docs/ideas.md, "The named people")', () => {
  for (const [n, noon] of NOONS.entries()) assert.ok(rollInnDay(noon, dice(n)).visits.some((v) => v.id === 'onion-grandma'));
});

test('who is in follows the visits', () => {
  const day = rollInnDay(NOONS[3], dice(3));
  const v = day.visits[0];
  assert.ok(inTheInn(day, v.arrive).includes(v));
  assert.ok(!inTheInn(day, v.leave).includes(v));
});

test('a guest is the same person all game, and named people come from their files', () => {
  assert.deepEqual(visitor(7, { guest: 12, arrive: 0, leave: 1 }), visitor(7, { guest: 12, arrive: 5, leave: 9 }));
  assert.notDeepEqual(visitor(7, { guest: 12, arrive: 0, leave: 1 }), visitor(8, { guest: 12, arrive: 0, leave: 1 }));
  const grandma = visitor(7, { id: 'onion-grandma', arrive: 0, leave: 1 });
  assert.equal(grandma.mood, 'mellow');
  assert.equal(grandma.named, true);
  assert.equal(grandma.relationships?.[0].as, 'khan');
});

const npcs = Array.from({ length: 400 }, (_, i) => rollNpc(i * 7919 + 1));

test('a generated person holds every field D240 gives the named people, each from its list', () => {
  const { pairs, moods, visitGoals, lifeGoals } = content.rules.personality;
  const places = content.rules.homes.places;
  for (const p of npcs) {
    assert.ok(GUEST_GROUPS.some(([g]) => g === p.group));
    assert.ok(p.home in places);
    assert.equal(p.ring !== undefined, p.home === 'farms');
    assert.ok(p.born <= 1 - 15);
    assert.ok(p.yearsByLake >= 0 && p.yearsByLake <= 1 - p.born);
    assert.equal(p.status, 'alive');
    assert.equal(p.named, false);
    assert.ok(p.traits.length === 2 || p.traits.length === 3);
    const sides = p.traits.map((t) => pairs.findIndex((pair) => pair.includes(t)));
    assert.ok(sides.every((i) => i >= 0), p.traits.join());
    assert.equal(new Set(sides).size, sides.length, `both sides of a pair: ${p.traits}`);
    assert.ok(moods.includes(p.mood));
    assert.ok(visitGoals.includes(p.goals.visit) && p.goals.visit !== 'leave');
    assert.ok(lifeGoals.includes(p.goals.life));
  }
});

test('the peoples follow the groups: dwarves from Ferrstad, orcs only from the Wildlands or the town (D188)', () => {
  for (const p of npcs) {
    if (p.group === 'dwarves') assert.equal(p.people, 'dwarf');
    if (p.people === 'orc') assert.ok(p.group === 'wildlands' || p.group === 'townsfolk', p.group);
  }
});

test('about one in twenty stands below Liked with their own group (D240)', () => {
  const odd = npcs.filter((p) => p.relationships?.some((r) => r.group === p.group));
  assert.ok(odd.length > 5 && odd.length < 45, `${odd.length} of ${npcs.length}`);
});

test('the generator keeps the face and name a seed gives (D187)', () => {
  for (const seed of [3, 17, 99]) {
    const p = rollNpc(seed, { group: 'villagers' });
    const { name, surname, head, skin, eyes } = rollPerson(seed, { people: 'human' });
    assert.deepEqual({ name: p.name, surname: p.surname, head: p.head, skin: p.skin, eyes: p.eyes }, { name, surname, head, skin, eyes });
  }
});

test('every named person reads whole', () => {
  for (const id of Object.keys(content.people)) {
    const p = namedNpc(id);
    assert.ok(p.group && p.home && p.traits.length >= 2, id);
  }
});

/** A run of days, remembered one after another, as the game will. */
function run(days) {
  let memories = {};
  const rolled = [];
  for (let d = 0; d < days; d++) {
    const day = rollInnDay(NOONS[d % NOONS.length] + Math.floor(d / NOONS.length) * 112 * DAY, dice(1000 + d));
    memories = remember(memories, day);
    rolled.push(day);
  }
  return { memories, rolled };
}

test('who has come is remembered: visits counted, first and last seen (D243)', () => {
  const { memories, rolled } = run(40);
  const all = rolled.flatMap((d) => d.visits);
  for (const [key, m] of Object.entries(memories)) {
    const mine = all.filter((v) => memoryKey(v) === key);
    assert.equal(m.visits, mine.length, key);
    assert.equal(m.first, mine[0].arrive);
    assert.equal(m.last, mine.at(-1)?.leave);
  }
  assert.equal(memories['onion-grandma'].visits, 40);
  // Bounded: the pool and the regulars, never more.
  assert.ok(Object.keys(memories).length <= GUEST_POOL + Object.keys(REGULARS).length);
  // Faces come again.
  assert.ok(Object.values(memories).some((m) => m.visits > 1 && m !== memories['onion-grandma']));
});

test('a guest\'s mood is rolled for each visit, a named person keeps their file\'s (D243)', () => {
  const { memories, rolled } = run(60);
  const { moods } = content.rules.personality;
  const guests = rolled.flatMap((d) => d.visits).filter((v) => v.guest);
  assert.ok(guests.every((v) => moods.includes(v.mood)));
  // The same guest in different moods on different days.
  const byGuest = Map.groupBy(guests, (v) => v.guest);
  assert.ok([...byGuest.values()].some((vs) => new Set(vs.map((v) => v.mood)).size > 1));
  assert.equal(visitor(1, { id: 'drunk', arrive: 0, leave: 1 }, memories).mood, 'drunk');
  // A guest shows the mood they were last in.
  const last = guests.at(-1);
  assert.equal(visitor(1, last, memories).mood, memories[memoryKey(last)].mood);
});

test('what changes sticks: a mood or a standing moved stays, and the rest is rebuilt from the seed (D243)', () => {
  const { memories, rolled } = run(5);
  const v = rolled[4].visits.find((x) => x.guest);
  const key = memoryKey(v);
  assert.equal(standingWithPlayer(memories[key]), 'neutral');
  const changed = changeMemory(memories, key, { mood: 'angry', standing: 'liked' });
  assert.notEqual(changed, memories);
  assert.equal(memories[key].standing, undefined, 'the old memories are left as they were');
  const p = visitor(1, v, changed);
  assert.equal(p.mood, 'angry');
  assert.equal(standingWithPlayer(p.memory), 'liked');
  const { mood, memory, ...rest } = p;
  const { mood: _m, memory: _r, ...plain } = visitor(1, v);
  assert.deepEqual(rest, plain);
  // The standing outlives the next visit; the mood is the new visit's.
  const next = remember(changed, { from: 0, to: 0, visits: [{ ...v, mood: 'glad' }] });
  assert.equal(next[key].standing, 'liked');
  assert.equal(next[key].mood, 'glad');
  assert.equal(next[key].visits, memories[key].visits + 1);
  // Someone never seen is left alone.
  assert.equal(changeMemory(memories, 'guest/999', { mood: 'sad' }), memories);
});

test('memories are plain data, ready for the save (D243)', () => {
  const { memories } = run(10);
  assert.deepEqual(JSON.parse(JSON.stringify(memories)), memories);
});

// ---------- In the game (D248): rolled at sunrise from the `inn` stream, kept in the save ----------

const character = { name: 'Testek', gender: /** @type {'f'} */ ('f'), classId: 'rogue', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 };

/** Half-hour steps until the inn's day changes, at most two days' worth. @param {import('../src/engine/state.js').GameState} s */
function toNextDay(s) {
  const { dice, commit } = diceFrom(s);
  const from = s.inn.day.from;
  let steps = 0;
  while (s.inn.day.from === from && steps < 96) {
    stepTime(s, dice);
    steps++;
  }
  s.streams = commit();
  return steps;
}

test('a new game has the day it starts in rolled already, from the inn stream (D248)', () => {
  const s = newGame({ seed: 3, character });
  assert.ok(s.inn.day.visits.length > 0, 'the Onion Grandma comes every day, if no one else');
  assert.equal(s.inn.day.from, dayParts(s.time)[0].from);
  assert.notEqual(s.streams.inn, deriveSeed(3, 'inn'), 'the inn stream drew');
  for (const v of s.inn.day.visits) assert.ok(s.inn.memories[memoryKey(v)], 'everyone today is remembered');
});

test('a step that crosses sunrise rolls the day ahead, and only then (D241, D248)', () => {
  const s = newGame({ seed: 4, character });
  const first = s.inn.day;
  const steps = toNextDay(s);
  assert.ok(steps < 96, 'a new day came within two days');
  const c = clock(s.time);
  const rise = c.dayIndex * DAY + Math.ceil(c.sun.rise * 60);
  assert.ok(s.time >= rise && s.time - 30 < rise, 'the step that changed it crossed sunrise');
  assert.equal(s.inn.day.from, first.to, 'the new day starts where the last ended');
  // Another step the same morning rolls nothing.
  const before = s.streams.inn;
  const { dice, commit } = diceFrom(s);
  const day = s.inn.day;
  stepTime(s, dice);
  assert.equal(s.inn.day, day);
  assert.equal(commit().inn, before, 'no draw from the inn stream between sunrises');
});

test('the same seed gives the same days at the inn (D4, D248)', () => {
  const a = newGame({ seed: 9, character });
  const b = newGame({ seed: 9, character });
  assert.deepEqual(a.inn, b.inn);
  toNextDay(a);
  toNextDay(b);
  assert.deepEqual(a.inn, b.inn);
  assert.equal(a.streams.inn, b.streams.inn);
});

test("the inn's day and memories round-trip through the save, and the next day rolls the same after a reload (D53, D248)", () => {
  const s = newGame({ seed: 12, character });
  toNextDay(s);
  const loaded = deserialize(serialize(s));
  assert.deepEqual(loaded.inn, s.inn);
  toNextDay(s);
  toNextDay(loaded);
  assert.deepEqual(loaded.inn, s.inn);
  const counted = Object.values(s.inn.memories).reduce((n, m) => n + m.visits, 0);
  assert.ok(counted >= 3, 'three days of visits are remembered');
});

test('an old save gets the inn with its own stream, the day it is in rolled at once (D248)', () => {
  const g = newGame({ seed: 21, character });
  const { inn: _i, ...old } = g;
  const { inn: _s, ...streams } = g.streams;
  const migrated = deserialize(JSON.stringify({ ...old, version: 39, streams }));
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(migrated.inn.day.from, dayParts(g.time)[0].from);
  assert.deepEqual(migrated.inn, g.inn, 'rolled from the stream a new game rolls it from');
  assert.equal(migrated.streams.inn, g.streams.inn);
});

test("the list of who is in belongs to the inn's big table, not its main room (D248, D253)", () => {
  const s = { ...newGame({ seed: 2, character }), location: 'town' };
  assert.equal(paneHere({ ...s, spot: 'inn-table' }), 'guests');
  assert.equal(paneHere({ ...s, spot: 'inn' }), null);
});
