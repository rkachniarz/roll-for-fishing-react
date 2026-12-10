// @ts-check
// The fish race (14.4, D234): `play: fish-race`'s words and its seed, `again` for the same course, and
// the rules ported from the owner's prototype: nothing moves before the first press, a seed plays the
// same race, a fish never held loses, the rival's own braking wins against an easy rival, a predator
// puts the fish back, and the fish's speeds and a spot's predators come from content.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvent } from '../tools/event-text.mjs';
import { choose, finishMinigame, startEvent } from '../src/engine/events.js';
import { newGame, deserialize, SAVE_VERSION } from '../src/engine/state.js';
import { content } from '../src/generated/content.js';
import {
  FISH_RACE,
  RACE_SETUP,
  at,
  learn,
  planKey,
  racePredators,
  raceCourse,
  raceRelease,
  raceStart,
  raceStep,
  raceTap,
} from '../src/engine/fish-race.js';

/** A new game at the reedy shore, its welcome behind it. */
const game = (seed = 1) => ({
  ...newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } }),
  eventsSeen: { welcome: 1 },
});

/** The race's setup for the roach's dare: a short run, the rival at its easiest, no wind. */
const DARE = { spot: 'reedy-shore', fish: 'roach', kind: 'run', level: 'easy', weather: { wind: 0, windFrom: null, windKind: 'variable', water: 8 } };

/**
 * Plays a race to its end as the page does, in 1/120 s steps: `hold(run)` says whether the press is down.
 * @param {any} run  Started (the countdown's first press given).
 * @param {(run: any) => boolean} hold
 * @param {number} [most]  Seconds at the most.
 */
function race(run, hold, most = 300) {
  while (!run.over && run.clock < most) {
    const want = run.racing && hold(run);
    if (want && !run.held) run = raceTap(run, null);
    else if (!want && run.held) run = raceRelease(run);
    run = raceStep(run, 1 / 120);
  }
  return run;
}

/**
 * The player as the rival brakes, without its waits for predators: held while slower than its own best line
 * allows for everything ahead, as the coloured bubbles show green.
 * @param {any} run
 */
function braking(run) {
  const C = raceCourse(run);
  const f = run.me;
  const plan = C.plans?.[planKey(f.mul, f.mulC)] ?? learn(C, f.mul, f.mulC);
  const look = Math.ceil((f.v * f.v) / (2 * FISH_RACE.brake) / C.pt) + FISH_RACE.shape.brakeLook;
  let most = Infinity;
  for (let k = 0; k <= look; k++) {
    const may = plan[at(C, f.idx + k)];
    most = Math.min(most, Math.sqrt(may * may + 2 * FISH_RACE.brake * FISH_RACE.shape.brakeShare * k * C.pt));
  }
  return f.v < most - FISH_RACE.shape.holdGap;
}

test('fish-race: play: reads its words, and the choice rolls one seed from the minigames stream (14.4)', () => {
  const effect = (/** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  const read = effect('play: fish-race perch loop hard 3 laps extra-long ghost rival brown-trout again else end');
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.event?.slides.a.choices[0].effects, [
    { kind: 'play', game: 'fish-race', species: 'perch', setup: { kind: 'loop', level: 'hard', laps: 3, length: 'extra long', ghost: true, rivalFish: 'brown-trout' }, again: true, else: 'end' },
  ]);
  assert.deepEqual(effect('play: fish-race roach very-hard else end').event?.slides.a.choices[0].effects[0].setup, { level: 'very hard' });
  assert.match(effect('play: fish-race roach sideways else end').errors.join(' '), /"play: fish-race" takes a fish/);
  assert.match(effect('play: fish-swim perch hard else end').errors.join(' '), /"play" takes a minigame/, 'only the race takes the race words');

  const s = startEvent(game(), 'roach-race');
  const played = choose(s, 0);
  assert.equal(played.state.minigame?.game, 'fish-race');
  assert.equal(played.state.minigame?.species, 'roach');
  assert.deepEqual(played.state.minigame?.setup, { kind: 'run', level: 'easy' });
  assert.equal(typeof played.state.minigame?.seed, 'number');
  assert.deepEqual(played.state.streams.events, s.streams.events, 'drawn from the minigames stream only');
});

test("fish-race: lost, the same course again as often as the player likes; won, 25 xp and the dare is over (14.4)", () => {
  const s = startEvent(game(), 'roach-race');
  const first = choose(s, 0).state;
  const seed = first.minigame?.seed;
  const lost = finishMinigame(first, false).state;
  assert.deepEqual(lost.event, { id: 'roach-race', slide: 'lost' });
  assert.deepEqual(lost.lastMinigame, { game: 'fish-race', seed }, 'kept for again');
  const again = choose(lost, 0).state;
  assert.equal(again.minigame?.seed, seed, 'the same course');
  assert.deepEqual(again.streams.minigames, lost.streams.minigames, 'nothing rolled');
  const twice = choose(finishMinigame(again, false).state, 0).state;
  assert.equal(twice.minigame?.seed, seed, 'and again');
  const won = finishMinigame(twice, true).state;
  assert.deepEqual(won.event, { id: 'roach-race', slide: 'won' });
  const after = choose(won, 0).state;
  assert.equal(after.character.xp, 25);
  assert.equal(after.flags['roach-race-won'], true, 'the league questline\'s hook');
  assert.equal(after.event, null);
  // A new dare is a new course: `again` only reuses the last seed of its own game.
  const fresh = choose(startEvent({ ...after, flags: {} }, 'roach-race'), 0).state;
  assert.notEqual(fresh.minigame?.seed, seed);
});

test('fish-race: a save from before the race loads with no last minigame (save version 39)', () => {
  const s = game();
  const { lastMinigame, ...old } = s;
  const loaded = deserialize(JSON.stringify({ ...old, version: 38 }));
  assert.equal(loaded.version, SAVE_VERSION);
  assert.equal(loaded.lastMinigame, null);
});

test('fish-race: nothing moves before the first press; it starts the countdown, then the race (14.4)', () => {
  const run = raceStart(7, null, DARE);
  assert.equal(raceStep(run, 1, null), run, 'waiting for the first press');
  const started = raceTap(run, null);
  assert.ok(started.started && !started.racing && !started.held, 'the first press only starts the countdown');
  let r = raceStep(started, 0.01);
  assert.deepEqual(r.fx.map((e) => e.kind), ['count']);
  r = race(r, () => false, FISH_RACE.countdown - 0.05);
  assert.ok(!r.racing);
  assert.equal(r.me.x, run.me.x, 'the fish waits through the countdown');
  r = race(r, () => false, FISH_RACE.countdown + 0.05);
  assert.ok(r.racing);
  assert.ok(r.fx.some((e) => e.kind === 'go'));
});

test('fish-race: the same seed and the same presses play the same race (14.4)', () => {
  const pattern = (/** @type {any} */ run) => Math.floor(run.t * 2) % 3 !== 0;
  const a = race(raceTap(raceStart(11, null, DARE), null), pattern, 30);
  const b = race(raceTap(raceStart(11, null, DARE), null), pattern, 30);
  assert.deepEqual(a, b);
  const c = race(raceTap(raceStart(12, null, DARE), null), pattern, 30);
  assert.notDeepEqual(raceCourse(c).cx, raceCourse(a).cx, 'another seed, another course');
});

test('fish-race: a fish never held drifts and loses; braking as the rival does beats an easy rival (14.4)', () => {
  let wins = 0;
  for (const seed of [1, 2, 3, 4]) {
    const idle = race(raceTap(raceStart(seed, null, DARE), null), () => false);
    assert.equal(idle.over, 'lost', `seed ${seed}: the rival gets there first`);
    const good = race(raceTap(raceStart(seed, null, DARE), null), braking);
    if (good.over === 'won') wins++;
  }
  assert.ok(wins >= 3, `won ${wins} of 4`);
});

test('fish-race: a spot\'s predators come from content, the bigger ones in its own order; eels only where they live (14.4)', () => {
  assert.deepEqual(racePredators('reedy-shore'), ['northern-pike', 'largemouth-bass', 'chain-pickerel', 'cassalan-pike', 'muskellunge']);
  assert.deepEqual(racePredators('swamp'), ['bowfin', 'northern-snakehead', 'trahira'], 'the Cassalan sleeper too small');
  assert.deepEqual(racePredators('outflow'), []);
  for (const id of racePredators('still-water')) {
    assert.ok(content.fish[id].predator && content.fish[id].size.max >= FISH_RACE.predatorLeast);
  }
  // Over many seeds, a reedy-shore course draws its predators from that list, and never an eel (it has none).
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const C = raceCourse(raceStart(seed, null, { ...DARE, kind: 'loop', laps: 1 }));
    for (const p of C.preds) seen.add(p.kind);
    assert.equal(C.eels.length, 0);
  }
  for (const kind of seen) assert.ok(racePredators('reedy-shore').includes(kind));
  assert.ok(seen.size >= 3, [...seen].join());
});

test('fish-race: eaten, the fish is put back before the predator and waits (14.4)', () => {
  // Hold through everything: on a course with a predator, sooner or later one eats it.
  for (let seed = 1; seed <= 60; seed++) {
    const start = raceStart(seed, null, { ...DARE, kind: 'loop', laps: 1, level: 'very hard' });
    if (!raceCourse(start).preds.length) continue;
    let run = raceTap(start, null);
    while (!run.over && run.clock < 120 && !run.me.deaths) {
      if (run.racing && !run.held) run = raceTap(run, null);
      run = raceStep(run, 1 / 120);
    }
    if (!run.me.deaths) continue;
    const C = raceCourse(run);
    const p = C.preds.find((q) => Math.abs(((q.i - FISH_RACE.respawnBack - run.me.idx + C.N) % C.N)) <= 1);
    assert.ok(p, 'put back respawnBack track points before a predator');
    assert.ok(run.me.pause > 0 && run.me.v === 0, 'still for a moment');
    assert.ok(run.fx.some((e) => e.kind === 'eaten' && racePredators('reedy-shore').includes(e.fish)));
    return;
  }
  assert.fail('no seed had the fish eaten');
});

test("fish-race: each fish's speeds are its own in content, and warm water is faster (D232, 14.4)", () => {
  const trout = raceStart(3, null, { ...DARE, fish: 'brown-trout', rivalFish: 'tench' });
  const s = content.fish['brown-trout'].speed;
  assert.equal(trout.me.mul, Math.round((1 + FISH_RACE.speedPerStep * (s.burst - FISH_RACE.speedUsual)) * 1000) / 1000);
  assert.ok(trout.me.mul > trout.rival.mul, 'a brown trout bursts faster than a tench');
  const warm = raceStart(3, null, { ...DARE, weather: { ...DARE.weather, water: 12 } });
  const cold = raceStart(3, null, { ...DARE, weather: { ...DARE.weather, water: 4 } });
  assert.ok(warm.me.mul > cold.me.mul && warm.me.mulC > cold.me.mulC);
  assert.deepEqual(raceStart(3, null, { ...DARE, speed: 5 }).speed, { burst: 5, cruise: 5 }, "an event's one-off");
  assert.equal(RACE_SETUP.guide, false, 'the coloured bubbles off unless the player turns them on');
});

test('fish-race: the guide learns your own line only when the option is on; the race is the same either way (14.4)', () => {
  const off = raceStart(21, null, { ...DARE, fish: 'perch', rivalFish: 'roach' });
  const C = raceCourse(off);
  assert.equal(C.plans?.[planKey(off.me.mul, off.me.mulC)], undefined, 'not learned for a perch with the option off');
  const on = raceStart(21, null, { ...DARE, fish: 'perch', rivalFish: 'roach', guide: true });
  assert.ok(raceCourse(on).plans?.[planKey(on.me.mul, on.me.mulC)], 'learned with it on');
  const pattern = (/** @type {any} */ run) => Math.floor(run.t * 3) % 4 !== 0;
  const a = race(raceTap(off, null), pattern, 20);
  const b = race(raceTap(on, null), pattern, 20);
  assert.deepEqual({ ...a, guide: true }, b);
});
