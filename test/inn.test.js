// Who is in the inn: the dice mock (D242), the NPC generator it draws on (D240), the day rolled in the game (D248),
// and the people about, who come and go (D254).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARRIVAL_WEIGHTS, AWAY_KEPT, CARAVAN_PEOPLE, CARAVAN_FAMILIAR, CREW_KEPT, GATHERING, GRAIN_TRADER,
  LEAVE_ONE_IN, LOCALS_SIZE, LODGING, REGULARS, TAX_ROUNDS, TRAVELLERS_A_DAY, WALK_IN, arrivalWeights, crewNumbers, changeMemory, dayParts, firstFolk, forget, guestNpc, inTheInn, isLocal,
  localWeights, memoryKey, remember, rollInnDay, standingWithPlayer, tendPeople, visitor, walkIn,
} from '../src/engine/inn.js';
import { GUEST_GROUPS, namedNpc, rollNpc, rollPerson } from '../src/engine/people.js';
import { clock } from '../src/engine/time.js';
import { diceFor } from '../src/dice.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { stepTime } from '../src/engine/passage.js';
import { paneHere } from '../src/engine/hotspots.js';
import { eatsAt } from '../src/engine/stew.js';
import { caravanAbout, runCaravan } from '../src/engine/caravan.js';

const DAY = 24 * 60;
const dice = (/** @type {number} */ seed) => diceFor(createRng(seed));
/** Days through a whole year, at noon. */
const NOONS = Array.from({ length: 112 }, (_, d) => d * DAY + 12 * 60);
/** A first pool of people about, for days rolled on their own. */
const FOLK = firstFolk(1, 12 * 60);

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
  assert.deepEqual(rollInnDay(NOONS[5], dice(9), FOLK), rollInnDay(NOONS[5], dice(9), FOLK));
  for (const [n, noon] of NOONS.entries()) {
    const day = rollInnDay(noon, dice(n), FOLK);
    const guests = day.visits.filter((v) => v.guest);
    assert.equal(new Set(guests.map((v) => v.guest)).size, guests.length, 'a guest twice in one day');
    for (const v of day.visits) {
      assert.ok(day.from <= v.arrive && v.arrive < v.leave && v.leave < day.to, JSON.stringify(v));
      if (v.id) assert.ok(v.id in REGULARS);
      else assert.equal(v.group, FOLK.faces.find((f) => f.n === v.guest)?.group, 'a guest is someone about, of their group');
    }
    // The inn is empty at sunrise, both ends.
    assert.deepEqual(inTheInn(day, day.from - 1), []);
    assert.deepEqual(inTheInn(day, day.to), []);
  }
});

test('the Onion Grandma is there every day (docs/ideas.md, "The named people")', () => {
  for (const [n, noon] of NOONS.entries()) assert.ok(rollInnDay(noon, dice(n), FOLK).visits.some((v) => v.id === 'onion-grandma'));
});

test('who is in follows the visits', () => {
  const day = rollInnDay(NOONS[3], dice(3), FOLK);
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

/**
 * A run of days, the people about tended and each day remembered one after another, as the game does (D254).
 * @param {number} days
 * @param {{ seed?: number, each?: (d: number, folk: import('../src/engine/inn.js').Folk, day: import('../src/engine/inn.js').InnDay) => void, sims?: import('../src/engine/caravan.js').Caravan[] }} [how]
 *   `sims`: the caravan's sim by day (`caravanDays`); without it no caravan comes.
 */
function run(days, { seed = 1, each, sims } = {}) {
  let folk = firstFolk(seed, 12 * 60);
  /** @type {import('../src/engine/inn.js').Memories} */
  let memories = {};
  const rolled = [];
  const d6 = dice(seed * 1000 + 7);
  for (let d = 0; d < days; d++) {
    const noon = d * DAY + 12 * 60;
    if (d) folk = tendPeople(folk, noon, d6, 'calm', 'calm', sims?.[d]);
    const day = rollInnDay(noon, d6, folk);
    memories = remember(forget(memories, folk), day);
    rolled.push(day);
    each?.(d, folk, day);
  }
  return { memories, rolled, folk };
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
  // Bounded: the pool, those gone home and the regulars, never more.
  assert.ok(Object.keys(memories).length <= mostAbout(1) + AWAY_KEPT + Object.keys(REGULARS).length);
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

// ---------- The people about (D254): the locals and the travellers lodging, tended at each sunrise ----------

const TRAVELLERS = Object.keys(LODGING);
/** A day's clock as the weights read it. @param {string} season @param {number} day */
const on = (season, day) => ({ season, day });
const MOST_NIGHTS = Math.max(...Object.values(LODGING).map(([, most]) => most));
/** The most people about there can be: the locals (the first sixty may hold more than LOCALS_SIZE) and a full inn. @param {number} seed */
const mostAbout = (seed) =>
  Math.max(LOCALS_SIZE, firstFolk(seed, 12 * 60).faces.length) +
  (Math.max(...Object.values(TRAVELLERS_A_DAY).flat()) + 1) * MOST_NIGHTS +
  content.rules.caravan.size.autumn.die + content.rules.caravan.size.autumn.add + content.rules.caravan.size.mood;

/**
 * The caravan's sim (D272) day by day, on its own world from the start of spring: what `stepTime` would hand the inn
 * at each day's sunrise.
 * @param {number} seed @param {number} days
 * @returns {import('../src/engine/caravan.js').Caravan[]}
 */
function caravanDays(seed, days) {
  /** @type {import('../src/engine/caravan.js').Caravan[]} */
  const sims = [];
  runCaravan(seed, days, { day: (w) => sims.push(structuredClone(w.caravan)) });
  return sims;
}
const locals = (/** @type {import('../src/engine/inn.js').Folk} */ folk) => folk.faces.filter((f) => isLocal(f.group));
const lodgers = (/** @type {import('../src/engine/inn.js').Folk} */ folk) => folk.faces.filter((f) => !isLocal(f.group));

test('the first people about are the sixty faces the inn always drew from: the locals about, the travellers at home (D254)', () => {
  const folk = firstFolk(7, 12 * 60, 60);
  const all = [...folk.faces, ...folk.away].map((f) => f.n).sort((a, b) => a - b);
  assert.deepEqual(all, Array.from({ length: 60 }, (_, i) => i + 1));
  for (const f of [...folk.faces, ...folk.away]) assert.equal(f.group, rollNpc(deriveSeed(7, `guest/${f.n}`)).group);
  assert.ok(folk.faces.every((f) => isLocal(f.group) && f.nights === undefined));
  assert.ok(folk.away.every((a) => !isLocal(a.group)));
  assert.equal(folk.next, 61);
});

test("a guest is rebuilt with the pool's group, and the first faces' group changes nothing about them (D254)", () => {
  for (const n of [1, 17, 60]) assert.deepEqual(guestNpc(5, n, rollNpc(deriveSeed(5, `guest/${n}`)).group), guestNpc(5, n));
  const dwarf = visitor(5, { guest: 99, group: 'dwarves', arrive: 0, leave: 1 });
  assert.equal(dwarf.group, 'dwarves');
  assert.equal(dwarf.people, 'dwarf');
  assert.deepEqual(visitor(5, { guest: 99, group: 'dwarves', arrive: 0, leave: 1 }), guestNpc(5, 99, 'dwarves'));
});

test('tending: the same dice tend the same, the locals are kept up, a few travellers arrive to lodge (D254)', () => {
  const folk = firstFolk(3, 12 * 60);
  const before = JSON.stringify(folk);
  const a = tendPeople(folk, DAY + 12 * 60, dice(4));
  assert.deepEqual(a, tendPeople(folk, DAY + 12 * 60, dice(4)));
  assert.equal(JSON.stringify(folk), before, 'the old folk are left as they were');
  assert.ok(locals(a).length >= LOCALS_SIZE);
  assert.ok(lodgers(a).filter((f) => !f.caravan).length <= Math.max(...TRAVELLERS_A_DAY.spring) + (TAX_ROUNDS.spring?.[1] ?? 0));
  assert.equal(new Set(a.faces.map((f) => f.n)).size, a.faces.length, 'nobody twice');
  const sunrise = dayParts(DAY + 12 * 60)[0].from;
  for (const f of lodgers(a).filter((x) => !x.caravan)) {
    const [fewest, most] = LODGING[/** @type {keyof typeof LODGING} */ (f.group)];
    assert.equal(f.since, sunrise);
    assert.ok(/** @type {number} */ (f.nights) >= fewest && /** @type {number} */ (f.nights) <= most, `${f.group} for ${f.nights}`);
  }
});

test('tending over three years: travellers lodge their nights and go home, some come back, numbers never used twice (D254)', () => {
  let folk = firstFolk(11, 12 * 60);
  const d6 = dice(77);
  const ever = new Set([...folk.faces, ...folk.away].map((f) => f.n));
  /** @type {Map<number, string>} */
  const groupOf = new Map([...folk.faces, ...folk.away].map((f) => [f.n, f.group]));
  let returned = 0;
  let fresh = 0;
  for (let d = 1; d <= 3 * 112; d++) {
    const before = folk;
    folk = tendPeople(folk, d * DAY + 12 * 60, d6);
    const sunrise = dayParts(d * DAY + 12 * 60)[0].from;
    const was = new Set(before.faces.map((f) => f.n));
    const wasAway = new Set(before.away.map((a) => a.n));
    assert.ok(folk.away.length <= AWAY_KEPT);
    assert.ok(folk.faces.length <= mostAbout(11));
    for (const a of folk.away) assert.ok(TRAVELLERS.includes(a.group), `${a.group} went home: locals move away for good`);
    const crew = new Set(crewNumbers(folk));
    for (const a of folk.away) assert.ok(!crew.has(a.n), "the caravan's dwarves are kept with it, never sent home alone");
    // A traveller still about has nights left; one whose nights are up has gone.
    for (const f of lodgers(folk)) assert.ok(Math.floor(sunrise / DAY) - Math.floor(f.since / DAY) < /** @type {number} */ (f.nights));
    for (const f of lodgers(before)) {
      const done = Math.floor(sunrise / DAY) - Math.floor(f.since / DAY) >= /** @type {number} */ (f.nights);
      assert.equal(folk.faces.some((x) => x.n === f.n), !done, `guest/${f.n} lodging ${f.nights} nights`);
    }
    for (const f of folk.faces) {
      if (was.has(f.n)) continue;
      if (ever.has(f.n)) {
        if (f.caravan) continue;
        returned++;
        assert.ok(wasAway.has(f.n), 'only someone gone home comes back');
        assert.ok(/** @type {number} */ (before.away.find((a) => a.n === f.n)?.left) < sunrise, 'not the same morning they left');
        assert.equal(f.group, groupOf.get(f.n), 'a face keeps their group');
      } else {
        fresh++;
        assert.ok(f.n >= before.next && f.n < folk.next, 'a new face gets a new number');
        ever.add(f.n);
        groupOf.set(f.n, f.group);
      }
    }
  }
  assert.ok(fresh > 200, `${fresh} new faces in three years`);
  assert.ok(returned > 50, `${returned} came back`);
});

test('the locals stay for years, a newcomer for one who moves away (D254)', () => {
  const start = firstFolk(13, 12 * 60);
  let folk = start;
  const d6 = dice(5);
  for (let d = 1; d <= 112; d++) folk = tendPeople(folk, d * DAY + 12 * 60, d6);
  const still = new Set(folk.faces.map((f) => f.n));
  const stayed = start.faces.filter((f) => still.has(f.n)).length;
  assert.ok(stayed >= start.faces.length * 0.7, `${stayed} of ${start.faces.length} locals after a year`);
  assert.ok(locals(folk).length >= LOCALS_SIZE);
  assert.ok(LEAVE_ONE_IN.villagers > 112 * 5);
});

test('the season shifts who arrives: the tax rounds, a quieter winter, no dwarf alone with the caravan about, the gathering (D254, D272)', () => {
  const w = (/** @type {{ season: string, day: number }} */ c, about = false) => Object.fromEntries(arrivalWeights(c, 'calm', 'calm', about));
  assert.equal(w(on('spring', 3), true).dwarves, 0);
  assert.equal(w(on('spring', 3)).dwarves, ARRIVAL_WEIGHTS.dwarves);
  assert.equal(w(on('summer', 3)).dwarves, ARRIVAL_WEIGHTS.dwarves);
  const lw = (/** @type {{ season: string, day: number }} */ c) => Object.fromEntries(localWeights(c));
  assert.ok(lw(on('autumn', 5)).villagers > lw(on('summer', 5)).villagers);
  // Travellers arriving a day, the caravan left out, by season, over three years and six seeds (four sat on the edge of the winter margin).
  /** @type {Record<string, { came: number, days: number, kingdom: number }>} */
  const by = {};
  let loneDwarvesWithCaravan = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    /** @type {Set<number>} */
    let before = new Set();
    const sims = caravanDays(seed, 3 * 112);
    run(3 * 112, {
      seed,
      sims,
      each: (d, folk) => {
        const c = clock(d * DAY + 12 * 60);
        const fresh = lodgers(folk).filter((f) => !f.caravan && !before.has(f.n));
        const b = (by[c.season] ??= { came: 0, days: 0, kingdom: 0 });
        if (d) {
          b.came += fresh.length;
          b.kingdom += fresh.filter((f) => f.group === 'kingdom').length;
          b.days++;
        }
        if (caravanAbout(sims[d], d)) loneDwarvesWithCaravan += fresh.filter((f) => f.group === 'dwarves').length;
        before = new Set(folk.faces.map((f) => f.n));
      },
    });
  }
  const rate = (/** @type {string} */ season) => by[season].came / by[season].days;
  const kingdom = (/** @type {string} */ season) => by[season].kingdom / by[season].days;
  assert.ok(rate('spring') > rate('summer') + 0.25 && rate('autumn') > rate('summer') + 0.25, `${JSON.stringify(by)}`);
  assert.ok(rate('winter') < rate('summer') - 0.25, `${JSON.stringify(by)}`);
  assert.ok(kingdom('spring') > 1.5 * kingdom('summer') && kingdom('autumn') > 1.5 * kingdom('summer'), `the tax rounds: ${JSON.stringify(by)}`);
  assert.equal(loneDwarvesWithCaravan, 0, 'no dwarf travelling alone while the caravan is about');
});

test('the caravan comes as its sim has it: its master, his child and its hands, a third at the carts each night (D254, D272)', () => {
  const sims = caravanDays(6, 3 * 112);
  /** @type {{ d: number, way: 'out' | 'back', journey: import('../src/engine/caravan.js').Journey, hands: import('../src/engine/inn.js').Face[], named?: { since: number, nights: number } }[]} */
  const comings = [];
  /** @type {Set<number>} */
  let before = new Set();
  const { watch } = content.rules.caravan;
  const { folk } = run(3 * 112, {
    seed: 6,
    sims,
    each: (d, f, day) => {
      const j = sims[d]?.journey;
      const hands = f.faces.filter((x) => x.caravan && !before.has(x.n));
      for (const way of /** @type {const} */ (['out', 'back'])) if (d && j?.[way]?.arrive === d) comings.push({ d, way, journey: j, hands, named: f.caravan?.named });
      before = new Set(f.faces.map((x) => x.n));
      // Every hand lodging is in the inn that day unless at the carts; about a third watch each night, never all.
      const lodging = f.faces.filter((y) => y.caravan);
      const watching = lodging.filter((y) => y.watch?.includes(d));
      for (const x of lodging) assert.equal(day.visits.some((v) => v.guest === x.n && v.lodging && v.caravan), !watching.includes(x), `guest/${x.n} on day ${d}`);
      if (lodging.length >= watch) assert.ok(watching.length >= 1 && watching.length <= Math.ceil(lodging.length / watch), `${watching.length} of ${lodging.length} watching`);
      for (const id of CARAVAN_PEOPLE) assert.equal(day.visits.some((v) => v.id === id && v.lodging && v.caravan), Boolean(f.caravan?.named), `${id} on day ${d}`);
    },
  });
  // Two comings a journey (out and back), two journeys a year, three years (the first spring's comes on day 6 or later).
  assert.equal(comings.length, 2 * 2 * 3, comings.map((x) => `${x.way} ${x.d}`).join());
  /** @type {number[][]} */
  const hands = [];
  for (let k = 0; k < comings.length; k += 2) {
    const out = comings[k];
    const back = comings[k + 1];
    assert.equal(out.way, 'out');
    assert.equal(back.way, 'back');
    const j = back.journey;
    assert.equal(out.named?.nights, j.out?.nights, 'the master and his child lodge its nights');
    assert.equal(back.named?.nights, j.back?.nights);
    const hurt = j.accident?.leg === 1 && j.accident.kind === 'dwarf';
    assert.equal(out.hands.length, j.size - CARAVAN_PEOPLE.length, 'the whole caravan, less the master and his child');
    assert.ok(out.hands.every((f) => f.group === 'dwarves' && (f.nights === j.out?.nights || hurt)));
    assert.ok(back.hands.every((f) => f.nights === j.back?.nights));
    if (!hurt) assert.deepEqual(back.hands.map((f) => f.n), out.hands.map((f) => f.n), 'the same faces on the way back');
    hands.push(out.hands.map((f) => f.n));
  }
  // Most of a later caravan has come before.
  const met = new Set(hands[0]);
  let familiar = 0;
  let all = 0;
  for (const h of hands.slice(1)) {
    familiar += h.filter((n) => met.has(n)).length;
    all += h.length;
    for (const n of h) met.add(n);
  }
  assert.ok(familiar / all > 0.5, `${familiar} of ${all} hands met before`);
  assert.ok(/** @type {import('../src/engine/inn.js').Crew} */ (folk.crew).hands.length <= CREW_KEPT && CARAVAN_FAMILIAR <= 4);
  // The master and his child are named people, shown with their roles, the same in every game.
  for (const id of CARAVAN_PEOPLE) {
    const p = visitor(6, { id, arrive: 0, leave: 1 });
    assert.equal(p.named, true);
    assert.equal(p.group, 'dwarves');
    assert.equal(p.people, 'dwarf');
    assert.ok(p.role, id);
    assert.deepEqual(visitor(99, { id, arrive: 0, leave: 1 }), p);
  }
});

test('a dwarf hurt on the first leg heals at the inn until the caravan comes back (D272)', () => {
  // The sim's own journey, with a hurt dwarf put on its first leg.
  const sims = caravanDays(6, 112).map((c) => (c.journey ? { ...c, journey: { ...c.journey, accident: { leg: 1, kind: /** @type {const} */ ('dwarf'), halves: 1, clean: false } } } : c));
  /** @type {number | undefined} */
  let hurt;
  let days = 0;
  run(56, {
    seed: 6,
    sims,
    each: (d, f, day) => {
      hurt ??= f.caravan?.hurt;
      const j = /** @type {import('../src/engine/caravan.js').Journey} */ (sims[d]?.journey);
      if (hurt === undefined || !j?.out || d < j.out.arrive) return;
      const there = f.faces.some((x) => x.n === hurt);
      // From the way out to the morning it leaves for home, never at the carts.
      assert.equal(there, d < /** @type {import('../src/engine/caravan.js').Stop} */ (j.back ?? { arrive: 99, nights: 1 }).arrive + 1, `day ${d}`);
      if (there) {
        days++;
        assert.ok(day.visits.some((v) => v.guest === hurt), `in on day ${d}`);
      }
    },
  });
  assert.ok(hurt !== undefined && days > 10, `${days} days`);
});

test('the master and his child are remembered by name, visit after visit (D243, D254)', () => {
  const { memories } = run(2 * 112, { seed: 6, sims: caravanDays(6, 2 * 112) });
  for (const id of CARAVAN_PEOPLE) assert.ok((memories[id]?.visits ?? 0) >= 2 * 2 * 2, `${id}: ${memories[id]?.visits}`);
});

test('the grain trader waits at the inn for the autumn caravan, from its planned return night until it leaves (D273)', () => {
  const sims = caravanDays(3, 2 * 112);
  let seen = 0;
  run(2 * 112, {
    seed: 3,
    sims,
    each: (d, f, day) => {
      const j = sims[d]?.journey;
      const waits = !!j && j.season === 'autumn' && d >= j.plan.back && (!j.back || d < j.back.arrive + j.back.nights);
      assert.equal(day.visits.some((v) => v.id === GRAIN_TRADER && v.lodging), waits, `day ${d}`);
      if (waits) seen++;
    },
  });
  assert.ok(seen >= 2, `${seen} days`);
  const p = visitor(3, { id: GRAIN_TRADER, arrive: 0, leave: 1 });
  assert.equal(p.home, 'breadbasket');
  assert.equal(p.named, true);
});

test("an earlier build's numbered master and child become the named people, their memories by the new keys (save 44, D254)", () => {
  const g = newGame({ seed: 41, character });
  const folk = {
    ...g.inn.folk,
    faces: [...g.inn.folk.faces, { n: 500, group: 'dwarves', since: g.inn.day.from, nights: 2, caravan: true, role: 'guests.role.caravanMaster' }, { n: 501, group: 'dwarves', since: g.inn.day.from, nights: 2, caravan: true, role: 'guests.role.caravanChild' }, { n: 502, group: 'dwarves', since: g.inn.day.from, nights: 2, caravan: true }],
    crew: { master: 500, child: 501, hands: [502] },
    caravan: { year: 1, season: 'spring', out: 0, back: 10, stage: 'city', members: [500, 501, 502] },
    next: 503,
  };
  const visits = [...g.inn.day.visits, { guest: 500, group: 'dwarves', role: 'guests.role.caravanMaster', lodging: true, arrive: g.inn.day.from + 300, leave: g.inn.day.to - 10, mood: 'glad' }];
  const memories = { ...g.inn.memories, 'guest/500': { visits: 3, first: 1, last: 2, standing: 'liked' }, 'guest/501': { visits: 3, first: 1, last: 2 } };
  const old = { ...g, version: 43, inn: { ...g.inn, folk, day: { ...g.inn.day, visits }, memories } };
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.version, SAVE_VERSION);
  assert.deepEqual(s.inn.memories['caravan-master'], memories['guest/500']);
  assert.deepEqual(s.inn.memories['caravan-child'], memories['guest/501']);
  assert.ok(!s.inn.memories['guest/500'] && !s.inn.memories['guest/501']);
  assert.deepEqual(s.inn.folk.crew, { hands: [502] });
  assert.deepEqual(s.inn.folk.caravan?.members, [502]);
  assert.deepEqual(s.inn.folk.caravan?.named, { since: g.inn.day.from, nights: 2 });
  assert.ok(!s.inn.folk.faces.some((f) => f.n === 500 || f.n === 501));
  assert.ok(s.inn.day.visits.some((v) => v.id === 'caravan-master' && v.lodging && !v.guest));
  assert.equal(visitor(41, /** @type {any} */ (s.inn.day.visits.find((v) => v.id === 'caravan-master')), s.inn.memories).memory?.standing, 'liked');
});

test('a game that starts with the caravan on the road takes it as it is, and lodges no one until it arrives (D272)', () => {
  // Spring day 10: the spring caravan set out on day 1 to 4, and has already been to the inn or is on its way.
  const world = runCaravan(3, 0, {}, 9 * DAY + 12 * 60);
  const j = /** @type {import('../src/engine/caravan.js').Journey} */ (world.caravan.journey);
  assert.equal(j.season, 'spring');
  assert.notEqual(j.at, 'ferrstad');
  const folk = tendPeople(firstFolk(3, 9 * DAY + 12 * 60), 9 * DAY + 12 * 60, dice(2), 'calm', 'calm', world.caravan);
  assert.equal(folk.faces.some((f) => f.caravan), j.out?.arrive === 9);
});

test('lodgers are in every evening and night, through supper, out in the dawn (D254, D255)', () => {
  run(112, {
    seed: 8,
    each: (d, folk, day) => {
      const parts = dayParts(d * DAY + 12 * 60);
      const supper = /** @type {import('../src/engine/inn.js').Stretch} */ (parts.find((p) => p.part === content.rules.stew.supper));
      const night = /** @type {import('../src/engine/inn.js').Stretch} */ (parts.find((p) => p.part === 'night'));
      for (const f of lodgers(folk)) {
        const v = day.visits.find((x) => x.guest === f.n);
        assert.ok(v?.lodging, `guest/${f.n} lodging is in`);
        assert.ok(v.arrive < supper.from && v.leave > night.to - 1 && v.leave < day.to, JSON.stringify(v));
        assert.equal(eatsAt(v), supper.from, 'eats at supper');
      }
    },
  });
});

test('who walks in: every traveller lodging, townsfolk often, villagers now and then, more at the gathering (D254)', () => {
  const groups = /** @type {import('../src/engine/people.js').Group[]} */ ([...Object.keys(WALK_IN), ...TRAVELLERS]);
  const folk = {
    faces: groups.flatMap((group, g) => Array.from({ length: 50 }, (_, i) => ({ n: g * 50 + i + 1, group, since: 0, ...(isLocal(group) ? {} : { nights: 9999 }) }))),
    away: [],
    next: 1000,
  };
  for (const [season, noons] of /** @type {[string, number[]][]} */ ([['spring', NOONS.slice(0, 28)], ['autumn', NOONS.slice(56, 84)]])) {
    /** @type {Record<string, number>} */
    const came = {};
    for (const [i, noon] of noons.entries()) for (const v of rollInnDay(noon, dice(500 + i), folk).visits) if (v.group) came[v.group] = (came[v.group] ?? 0) + 1;
    for (const g of groups) {
      const expected = walkIn(g, season) / 100;
      const share = (came[g] ?? 0) / (50 * noons.length);
      if (isLocal(g)) assert.ok(Math.abs(share - expected) < 0.06, `${g} in ${season}: ${share.toFixed(2)}, expected ${expected}`);
      else assert.equal(share, 1, `${g} lodging, in every day`);
    }
  }
  assert.equal(walkIn('villagers', 'autumn'), WALK_IN.villagers * GATHERING);
  assert.ok(WALK_IN.townsfolk > WALK_IN.villagers);
});

test('memories are kept for those about, those gone home, the caravan, the named and anyone whose standing moved; the rest forgotten (D254)', () => {
  const folk = { faces: [{ n: 1, group: /** @type {const} */ ('villagers'), since: 0 }], away: [{ n: 2, group: /** @type {const} */ ('city'), left: 0 }], next: 5 };
  const m = { visits: 1, first: 0, last: 1 };
  const kept = forget({ 'guest/1': m, 'guest/2': m, 'guest/3': m, 'guest/4': { ...m, standing: 'liked' }, drunk: m }, folk);
  assert.deepEqual(Object.keys(kept).sort(), ['drunk', 'guest/1', 'guest/2', 'guest/4']);
  // The caravan's faces are kept between its visits.
  const withCrew = { ...folk, crew: { hands: [9] } };
  const crewKept = forget({ 'guest/9': m, 'guest/10': m, 'caravan-master': m }, withCrew);
  assert.deepEqual(Object.keys(crewKept).sort(), ['caravan-master', 'guest/9']);
});

test('the long run: three years of sunrises, about six guests a day, new faces still coming, the memories bounded (D254)', () => {
  /** @type {number[]} */
  const nextBySeason = [];
  /** @type {number[]} */
  const villagers = [];
  let guests = 0;
  /** @type {Record<string, number[]>} */
  const bySeason = {};
  /** @type {number[]} */
  const atSupper = [];
  const { memories, folk } = run(3 * 112, {
    seed: 4,
    each: (d, f, day) => {
      (bySeason[clock(d * DAY + 12 * 60).season] ??= []).push(day.visits.filter((v) => v.guest).length);
      // In at supper on an evening without the caravan (the owner, 2026-12-16: about four).
      const supper = /** @type {number} */ (dayParts(d * DAY + 12 * 60).find((p) => p.part === content.rules.stew.supper)?.from);
      if (!f.caravan?.named && !f.faces.some((x) => x.caravan)) atSupper.push(inTheInn(day, supper).filter((v) => v.guest).length);
      assert.ok(locals(f).length >= LOCALS_SIZE && f.faces.length <= mostAbout(4));
      if (d % 28 === 0) nextBySeason.push(f.next);
      villagers.push(f.faces.filter((x) => x.group === 'villagers').length);
      guests += day.visits.filter((v) => v.guest).length;
    },
  });
  for (let i = 1; i < nextBySeason.length; i++) assert.ok(nextBySeason[i] > nextBySeason[i - 1] + 4, `new faces in season ${i}: ${nextBySeason}`);
  assert.ok(Math.min(...villagers) >= 10 && Math.max(...villagers) <= 30, `villagers from ${Math.min(...villagers)} to ${Math.max(...villagers)}`);
  const perDay = guests / (3 * 112);
  assert.ok(perDay >= 5 && perDay <= 8, `${perDay.toFixed(1)} guests a day`);
  const mean = (/** @type {number[]} */ xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(mean(atSupper) >= 3 && mean(atSupper) <= 5, `${mean(atSupper).toFixed(1)} in at supper on a normal evening`);
  assert.ok(mean(bySeason.winter) < mean(bySeason.summer) && mean(bySeason.summer) < mean(bySeason.autumn), JSON.stringify(Object.fromEntries(Object.entries(bySeason).map(([k, v]) => [k, mean(v).toFixed(1)]))));
  assert.ok(Object.keys(memories).length <= mostAbout(4) + AWAY_KEPT + CREW_KEPT + 2 + Object.keys(REGULARS).length, `${Object.keys(memories).length} memories`);
  for (const key of Object.keys(memories)) {
    if (!key.startsWith('guest/')) continue;
    const n = Number(key.slice(6));
    assert.ok(folk.faces.some((f) => f.n === n) || folk.away.some((a) => a.n === n) || crewNumbers(folk).includes(n), `${key} is neither about nor gone home`);
  }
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

test('an old save keeps its sixty faces as the first people about, every memory and today as rolled (D254)', () => {
  const g = newGame({ seed: 23, character });
  // A save from before the pool (its guests one of the sixty): today's guests have no group, and some memories hold a moved standing.
  const { folk: _f, ...inn } = g.inn;
  const day = { ...inn.day, visits: inn.day.visits.filter((v) => !v.guest || v.guest <= 60).map(({ group: _g, ...v }) => v) };
  const memories = { ...inn.memories, 'guest/7': { visits: 2, first: 10, last: 20, standing: 'liked' } };
  const old = { ...g, version: 41, inn: { day, memories } };
  const migrated = deserialize(JSON.stringify(old));
  assert.equal(migrated.version, SAVE_VERSION);
  assert.deepEqual(migrated.inn.day, day, 'today plays on as rolled');
  assert.deepEqual(migrated.inn.memories, memories, 'every memory kept');
  assert.deepEqual(migrated.inn.folk, firstFolk(23, day.from, 60));
  assert.deepEqual(migrated.streams, g.streams, 'no dice drawn');
  // Today's guests read as they did: the group their seed gives is the pool's.
  for (const v of day.visits.filter((x) => x.guest)) {
    const face = [...migrated.inn.folk.faces, ...migrated.inn.folk.away].find((f) => f.n === v.guest);
    assert.equal(visitor(23, v).group, face?.group);
  }
  // The travellers among the sixty are at home, and may come back.
  for (const a of migrated.inn.folk.away) {
    assert.ok(!isLocal(a.group));
    assert.ok(a.left < migrated.inn.day.to);
  }
  // From the next sunrise they come and go like anyone.
  toNextDay(migrated);
  assert.ok(migrated.inn.folk.faces.filter((f) => isLocal(f.group)).length >= LOCALS_SIZE);
  assert.ok(migrated.inn.memories['guest/7'], 'a moved standing is never forgotten');
});

test('a new game has guests from outside on its first day: locals dropping in, travellers lodging (D254)', () => {
  const counts = Array.from({ length: 20 }, (_, i) => newGame({ seed: 100 + i, character }).inn.day.visits.filter((v) => v.guest).length);
  assert.ok(counts.filter((n) => n > 0).length >= 18, `guests on day one: ${counts}`);
  assert.ok(counts.reduce((a, b) => a + b, 0) / counts.length >= 3, `guests on day one: ${counts}`);
});

test('in the game, a sunrise tends the people about from the inn stream, and the next day rolls the same after a reload (D53, D254)', () => {
  const s = newGame({ seed: 31, character });
  assert.ok(s.inn.folk.next >= 61, 'the sixty first faces, and any new face after them');
  const first = s.inn.folk.next;
  for (let d = 0; d < 20; d++) toNextDay(s);
  assert.ok(s.inn.folk.next > first, 'new faces came within twenty days');
  for (const v of s.inn.day.visits.filter((x) => x.guest)) assert.ok(s.inn.folk.faces.some((f) => f.n === v.guest && f.group === v.group));
  const loaded = deserialize(serialize(s));
  toNextDay(s);
  toNextDay(loaded);
  assert.deepEqual(loaded.inn, s.inn);
});

test("the list of who is in belongs to the inn's big table, not its main room (D248, D253)", () => {
  const s = { ...newGame({ seed: 2, character }), location: 'town' };
  assert.equal(paneHere({ ...s, spot: 'inn-table' }), 'guests');
  assert.equal(paneHere({ ...s, spot: 'inn' }), null);
});
