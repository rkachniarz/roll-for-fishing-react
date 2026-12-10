// @ts-check
// Minigames (14.1): the `play:` and `catch:` words, the event waiting on a
// minigame and going on after it, fish-swim's physics, and the save's stream;
// fish-bombs' rules (14.3), the water devil's event and `lose:`'s rolled count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvent } from '../tools/event-text.mjs';
import { afterCast, canStart, choose, finishMinigame, openSlide, startEvent } from '../src/engine/events.js';
import { castLine, catchFish, travel, useAbility } from '../src/engine/game.js';
import { abilityStatus } from '../src/engine/abilities.js';
import { letGo } from '../src/engine/barter.js';
import { hookFish } from '../src/engine/equipment.js';
import { poolKey } from '../src/engine/champions.js';
import { content } from '../src/generated/content.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { FISH_BOMBS, bombAir, bombFish, bombNeed, bombRadius, bombRedChance, bombStart, bombStep, bombTap } from '../src/engine/fish-bombs.js';
import { FISH_SWIM, obstacleX, swimKick, swimStart, swimStep } from '../src/engine/fish-swim.js';
import { SAVE_VERSION, deserialize, newGame } from '../src/engine/state.js';
import { deriveSeed } from '../src/rng.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A new game at the reedy shore, its welcome behind it (R17.3). */
const game = (seed = 1) => ({
  ...newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } }),
  eventsSeen: { welcome: 1 },
});

test('play: and catch: read, fork a choice as roll: does, and one fork per choice (14.1)', () => {
  const { event, errors } = parseEvent(`---
id: x
title: x
---

## a
x

- Help -> b
  play: fish-swim pumpkinseed else c
- Swim -> b
  play: fish-swim else c
- Catch -> b
  catch: perch else c

## b
y

- z -> end

## c
y

- z -> end
`);
  assert.deepEqual(errors, []);
  assert.ok(event);
  assert.deepEqual(event.slides.a.choices.map((c) => c.effects), [
    [{ kind: 'play', game: 'fish-swim', species: 'pumpkinseed', setup: null, again: false, else: 'c' }],
    [{ kind: 'play', game: 'fish-swim', species: null, setup: null, again: false, else: 'c' }],
    [{ kind: 'catch', species: 'perch', else: 'c' }],
  ]);
  const bad = (/** @type {string} */ lines) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${lines}\n`).errors.join(' ');
  assert.match(bad('play: tetris else end'), /"play" takes a minigame/);
  assert.match(bad('play: fish-swim'), /"play" takes a minigame/, 'a loss needs its slide');
  assert.match(bad('catch: perch'), /"catch" takes a fish/);
  assert.match(bad('catch: perch else nowhere'), /no slide "nowhere"/);
  assert.match(bad('catch: perch else end\n  roll: d20 10+ else end'), /one of "roll", "play", "catch" per choice/);
});

test('helping the fish: the event hides while the game is played, and goes on by the result (14.1)', () => {
  const s = startEvent(game(), 'fish-cant-swim');
  // The first choice is Help the fish, the second Try to catch it.
  const played = choose(s, 0);
  assert.ok(played.state.minigame, 'a minigame is under way');
  assert.equal(played.state.minigame.game, 'fish-swim');
  assert.equal(played.state.minigame.species, 'pumpkinseed');
  assert.equal(played.state.minigame.gaps.length, FISH_SWIM.count);
  assert.equal(openSlide(played.state), null, 'no slide shows while it is played');
  assert.deepEqual(played.state.event, { id: 'fish-cant-swim', slide: 'start' }, 'the event waits, still open');
  assert.deepEqual(played.events, [{ type: 'minigame-started', game: 'fish-swim' }]);
  assert.deepEqual(choose(s, 0).state.minigame, played.state.minigame, 'the same save, the same gaps (D53)');
  assert.notDeepEqual(played.state.streams.minigames, s.streams.minigames, 'drawn from its own stream');
  assert.deepEqual(played.state.streams.events, s.streams.events, 'and no other');
  assert.equal(castLine(played.state, 0).state, played.state, 'no line goes out meanwhile');

  const won = finishMinigame(played.state, true);
  assert.equal(won.state.minigame, null);
  assert.deepEqual(won.state.event, { id: 'fish-cant-swim', slide: 'made-it' });
  assert.deepEqual(won.events, [{ type: 'minigame-ended', game: 'fish-swim', won: true }]);
  const lost = finishMinigame(played.state, false);
  assert.deepEqual(lost.state.event, { id: 'fish-cant-swim', slide: 'sank' });
  // The win's reward, then the end.
  const after = choose(won.state, 0);
  assert.equal(after.state.event, null);
  assert.equal(after.state.flags['helped-swimmer'], true);
  const none = game();
  assert.equal(finishMinigame(none, true).state, none, 'with none under way, nothing changes');
});

test("nothing else while an event's minigame is played: no ability, no travel, no fish out of the bucket (D210)", () => {
  const s = startEvent(game(), 'fish-cant-swim');
  const played = choose(s, 0).state;
  const tiny = { species: 'pumpkinseed', subname: 0, band: 0, size: 1, difficulty: 0, xp: 1, rarity: 'common' };
  const busy = { ...played, lit: { 'jump-in': { location: played.location, spot: played.spot, fish: tiny } }, bucket: [{ fish: tiny, count: 1 }] };
  assert.equal(abilityStatus(busy, 'jump-in').usable, false, 'Jump In greyed while it is played');
  assert.equal(useAbility(busy, 'jump-in').state, busy);
  assert.equal(travel(busy, 'lake', 'open-water').error, 'choiceWaiting');
  assert.equal(letGo(busy, 0).state, busy, 'no letting fish go to dodge a lose:');
  assert.equal(hookFish(busy, 0).state, busy);
  // Played out, all of it comes back.
  const after = finishMinigame(busy, true).state;
  assert.equal(choose(after, 0).state.event, null);
  assert.notEqual(letGo(choose(after, 0).state, 0).state.bucket.length, 1);
});

test("trying to catch the fish: a catch roll at once, in the bucket or away (14.1)", () => {
  /** @type {Set<string>} */
  const slides = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = startEvent(game(seed), 'fish-cant-swim');
    const out = choose(s, 1);
    const roll = out.events.find((e) => e.type === 'event-catch');
    assert.ok(roll, 'the roll is told');
    assert.equal(roll.fish.species, 'pumpkinseed');
    assert.ok(roll.total > roll.player, 'Fishing Skill is added to the d20');
    const slide = out.state.event?.slide;
    slides.add(/** @type {string} */ (slide));
    assert.equal(slide, roll.caught ? 'landed' : 'got-away');
    const bucket = out.state.bucket.reduce((n, b) => n + b.count, 0) - s.bucket.reduce((n, b) => n + b.count, 0);
    assert.equal(bucket, roll.caught ? 1 : 0, 'caught, it is in the bucket');
    assert.deepEqual(choose(s, 1).state, out.state, 'the same save rolls the same');
  }
  assert.deepEqual([...slides].sort(), ['got-away', 'landed'], 'both happen over forty games');
});

test('fish-swim: sinking with no kicks loses on the bottom; kicking under each gap wins (14.1)', () => {
  // Within what rollMinigame draws: the top's 24 + half the gap + 8 to the bottom's 232 - half the gap - 8.
  const gaps = [128, 90, 170, 128, 70, 185, 128, 100];
  assert.deepEqual(swimStep(swimStart(), gaps, 1), swimStart(), 'nothing moves before the first kick');

  let run = swimKick(swimStart());
  for (let i = 0; i < 1000 && !run.over; i++) run = swimStep(run, gaps, 1 / 60);
  assert.equal(run.over, 'lost');
  assert.equal(run.y, FISH_SWIM.bottom - FISH_SWIM.halfH, 'on the bottom');

  // A player who kicks whenever the fish is below the middle of the next gap.
  run = swimKick(swimStart());
  for (let i = 0; i < 60 * 60 && !run.over; i++) {
    const next = gaps.findIndex((_, k) => obstacleX(k, run.t) + FISH_SWIM.width >= FISH_SWIM.x - FISH_SWIM.halfW);
    const aim = gaps[next === -1 ? gaps.length - 1 : next] + 10;
    if (run.y > aim && run.vy >= 0) run = swimKick(run);
    run = swimStep(run, gaps, 1 / 120);
  }
  assert.equal(run.over, 'won');
  assert.ok(run.t > (FISH_SWIM.spacing * (gaps.length - 1)) / FISH_SWIM.speed, 'once the last is behind it');

  // Straight into the first root: kicking every frame keeps it at the surface, over the gap.
  run = swimKick(swimStart());
  for (let i = 0; i < 60 * 30 && !run.over; i++) run = swimStep(swimKick(run), gaps, 1 / 60);
  assert.equal(run.over, 'lost', 'touching an obstacle loses');
  assert.equal(run.y, FISH_SWIM.top + FISH_SWIM.halfH, 'held under the surface, never out of the water');
});

test('a save from before minigames gets their stream, and none under way (save version 33)', () => {
  const s = game(7);
  const { minigame, ...old } = s;
  const { minigames, ...streams } = old.streams;
  void minigame;
  void minigames;
  const migrated = deserialize(JSON.stringify({ ...old, streams, version: 32 }));
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(migrated.minigame, null);
  assert.equal(migrated.streams.minigames, deriveSeed(7, 'minigames'));
});

/** The helped fish's day: the minigame won and the reward taken. */
const helped = (seed = 1) => {
  const s = startEvent(game(seed), 'fish-cant-swim');
  return choose(finishMinigame(choose(s, 0).state, true).state, 0).state;
};

test('helped, the fish eats its fill and joins the pool here at the biggest it grows (14.2)', () => {
  const s = helped();
  const pool = s.escaped[poolKey(s)] ?? [];
  const it = pool.find((f) => f.event === 'swimmer-caught');
  assert.ok(it, 'in the pool, naming the event its catch starts');
  assert.equal(it.species, 'pumpkinseed');
  assert.equal(it.size, content.fish.pumpkinseed.size.max, "the species' maximum");
  assert.ok(!it.wild, 'met, so it stays its days like any fish let go');
  assert.equal(pool.filter((f) => f.event).length, 1, 'one fish');
  // As the pool's own, none of the player's values: a buff to fish difficulty leaves it as it is (D153, D210).
  const buffed = startEvent({ ...game(), buffs: [{ id: 'hard', source: 'test', effects: [{ value: 'fishDifficulty', add: 5 }], attempts: 1 }] }, 'fish-cant-swim');
  const b = choose(finishMinigame(choose(buffed, 0).state, true).state, 0).state;
  const same = (b.escaped[poolKey(b)] ?? []).find((f) => f.event === 'swimmer-caught');
  assert.equal(same?.difficulty, it.difficulty);
});

test('caught, the helped fish asks to be let go: let go it is gone for good, kept it costs a point of Luck (14.2)', () => {
  const s = helped();
  const fish = /** @type {any} */ ((s.escaped[poolKey(s)] ?? []).find((f) => f.event));
  // As a cast that lands it does: out of the pool, into the bucket, then what starts an event.
  const caught = structuredClone(s);
  caught.escaped[poolKey(caught)] = caught.escaped[poolKey(caught)].filter((f) => !f.event);
  catchFish(caught, fish, 10);
  assert.ok(caught.bucket.every((b) => !('event' in b.fish)), 'the bucket keeps a plain fish');
  const events = afterCast(caught, diceFor(createRng(1)), { caught: fish });
  assert.deepEqual(events, [{ type: 'event-started', event: 'swimmer-caught' }]);
  assert.equal(caught.event?.fish?.size, content.fish.pumpkinseed.size.max, 'the event knows which fish');

  const freed = choose(caught, 0);
  assert.equal(freed.state.event, null);
  assert.equal(freed.state.bucket.reduce((n, b) => n + b.count, 0), 0, 'out of the bucket');
  assert.ok(!(freed.state.escaped[poolKey(freed.state)] ?? []).some((f) => f.species === 'pumpkinseed' && f.size === fish.size), 'and not back in the pool');
  assert.equal(freed.events[0].type, 'event-released');

  const kept = choose(caught, 1).state;
  assert.equal(kept.bucket.reduce((n, b) => n + b.count, 0), 1, 'kept, it stays in the bucket');
  assert.equal(kept.character.luck, caught.character.luck - 1);

  // Any other pumpkinseed starts nothing.
  const other = structuredClone(s);
  assert.deepEqual(afterCast(other, diceFor(createRng(1)), { caught: { ...fish, event: undefined } }), []);
});

test('pool: and release: read; swimmer-caught is a catch event (14.2; the content check in test/events.test.js)', () => {
  const read = (/** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  assert.deepEqual(read('pool: pumpkinseed biggest event swimmer-caught').event?.slides.a.choices[0].effects, [
    { kind: 'pool', species: 'pumpkinseed', biggest: true, event: 'swimmer-caught' },
  ]);
  assert.deepEqual(read('pool: roach').event?.slides.a.choices[0].effects, [{ kind: 'pool', species: 'roach', biggest: false, event: null }]);
  assert.deepEqual(read('release: fish').event?.slides.a.choices[0].effects, [{ kind: 'release' }]);
  assert.match(read('release: roach').errors.join(' '), /"release" takes "fish"/);
  assert.equal(content.events['swimmer-caught'].trigger, 'catch');
});

// ---------- fish-bombs, the water devil (14.3) ----------

/** The open water's walls on a phone: the play area's own edges. */
const WALLS = { left: 0, right: 256 };
/** The reedy shore's and the open water's horizon (D169). */
const HORIZON = 110;

/** A run started by its first tap, nothing thrown yet. @param {number} [seed] */
const begun = (seed = 5) => bombTap(bombStart(seed, HORIZON), { x: 0, y: 0 });

/**
 * A run with one fish of our own where we want it, held still (no pull, no speed) so a tap finds it there.
 * @param {number} y @param {number} [red] @param {number} [seed]
 */
function withFish(y, red = 0, seed = 5) {
  const run = begun(seed);
  // Nothing more thrown while we look.
  run.nextThrow = 1e9;
  const fish = bombFish(run, { x0: 128, y0: y, vx: 0, vy: 0, g: 0, t0: run.clock }, red);
  run.fish.push(fish);
  return run;
}

/** Steps a run on, a 120th of a second at a time. @param {import('../src/engine/fish-bombs.js').BombRun} run @param {number} seconds */
function play(run, seconds) {
  for (let i = 0; i < Math.round(seconds * 120) && !run.over; i++) run = bombStep(run, 1 / 120, WALLS);
  return run;
}

test('fish-bombs: play: reads it, and the choice rolls one seed from the minigames stream (14.3)', () => {
  const { errors } = parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  play: fish-bombs else end\n`);
  assert.deepEqual(errors, []);
  const s = startEvent(game(), 'water-devil');
  const played = choose(s, 0);
  assert.equal(played.state.minigame?.game, 'fish-bombs');
  assert.equal(typeof played.state.minigame?.seed, 'number');
  assert.deepEqual(choose(s, 0).state.minigame, played.state.minigame, 'the same save, the same seed (D53)');
  assert.deepEqual(played.state.streams.events, s.streams.events, 'drawn from the minigames stream only');
  assert.equal(played.state.version, SAVE_VERSION, 'no new stream, so no new save version');
});

test('fish-bombs: the devil stands halfway between the horizon and the bottom, and nothing moves before the first tap (14.3)', () => {
  const run = bombStart(5, HORIZON);
  assert.equal(run.devil.y, Math.round((HORIZON + 256) / 2));
  assert.ok(run.devil.x >= FISH_BOMBS.devilMargin && run.devil.x <= 256 - FISH_BOMBS.devilMargin);
  assert.equal(bombStep(run, 5, WALLS), run, 'waiting for the first tap');
  assert.deepEqual(bombStart(5, HORIZON), run, 'the same seed, the same devil');
  const started = bombTap(run, { x: 0, y: 0 });
  assert.ok(started.started);
  assert.equal(started.fx.length, 0, 'the first tap only starts it');
  const thrown = play(started, FISH_BOMBS.firstThrow + 0.05);
  assert.equal(thrown.fish.length, 1, 'then he throws');
});

test('fish-bombs: the toss-back bands by height: none above his line, then 20, 19+, 18+, 17+ (14.3)', () => {
  const run = begun();
  const line = run.devil.y;
  const band = (FISH_BOMBS.ground - line) / 4;
  assert.equal(bombNeed(run, line - 1), 0, "above the devil's line it can't be thrown back");
  assert.equal(bombNeed(run, line + 1), 20);
  assert.equal(bombNeed(run, line + band + 1), 19);
  assert.equal(bombNeed(run, line + band * 2 + 1), 18);
  assert.equal(bombNeed(run, line + band * 3 + 1), 17);
  assert.equal(bombNeed(run, FISH_BOMBS.ground), 17, 'and on the ground, fizzling');
  // The chance on a d20 is what the band says: 5%, 10%, 15%, 20%.
  for (const [y, chance] of [[line + 1, 0.05], [line + band + 1, 0.1], [line + band * 2 + 1, 0.15], [line + band * 3 + 1, 0.2]]) {
    let hits = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      const out = bombTap(withFish(y, 0, seed), { x: 128, y });
      const toss = out.fx.find((e) => e.kind === 'toss');
      assert.ok(toss, 'a toss-back roll');
      assert.equal(toss.hit, /** @type {number} */ (toss.value) >= /** @type {number} */ (toss.need));
      if (toss.hit) hits++;
    }
    assert.ok(Math.abs(hits / 2000 - chance) < 0.025, `about ${chance} at ${y}: ${hits / 2000}`);
  }
  // Above the line a tap does nothing but a faint ring.
  const high = bombTap(withFish(line - 10), { x: 128, y: line - 10 });
  assert.ok(!high.fx.some((e) => e.kind === 'toss') && !high.fish[0].back);
  // The five sizes go with the bands, never scaled (R7.3).
  assert.deepEqual([line - 1, line + 1, line + band + 1, line + band * 2 + 1, FISH_BOMBS.ground].map((y) => bombRadius(run, { y })), FISH_BOMBS.radius);
});

test('fish-bombs: a fish on the ground costs exactly one heart, clears the air and the devil moves away (14.3)', () => {
  const run = withFish(FISH_BOMBS.ground - 1);
  run.fish[0].arc.vy = 30;
  // Another in the air, which bursts with it.
  run.fish.push(bombFish(run, { x0: 60, y0: 100, vx: 0, vy: 0, g: 0, t0: run.clock }));
  const was = run.devil.x;
  let next = play(run, 0.05);
  assert.ok(next.fish[0].landed !== null, 'landed: it fizzles');
  assert.equal(next.hearts.player, FISH_BOMBS.hearts, 'not yet');
  const tapped = bombTap(next, { x: 128, y: FISH_BOMBS.ground });
  assert.equal(tapped.fx.find((e) => e.kind === 'toss')?.need, 17, 'while it fizzles it can still be thrown back at 17+');
  next = play(next, FISH_BOMBS.fizzle + 0.02);
  assert.deepEqual(next.hearts, { devil: FISH_BOMBS.hearts, player: FISH_BOMBS.hearts - 1 }, 'one heart, the player\'s');
  assert.equal(next.fish.length, 0, 'every fish in the air bursts');
  assert.ok(next.fx.some((e) => e.kind === 'boom' && e.ground), 'an explosion on the ground: the scene shakes');
  assert.ok(next.pause > 0, 'a pause');
  assert.ok(Math.abs(next.devil.x - was) >= FISH_BOMBS.moveLeast, `he moves at least ${FISH_BOMBS.moveLeast}: ${was} to ${next.devil.x}`);
  // Over many seeds and places.
  for (let seed = 1; seed <= 200; seed++) {
    const r = withFish(FISH_BOMBS.ground, 0, seed);
    r.fish[0].landed = r.clock;
    const from = r.devil.x;
    const out = play(r, FISH_BOMBS.fizzle + 0.02);
    assert.equal(out.hearts.player, FISH_BOMBS.hearts - 1);
    assert.ok(Math.abs(out.devil.x - from) >= FISH_BOMBS.moveLeast);
    assert.ok(out.devil.x >= FISH_BOMBS.devilMargin && out.devil.x <= 256 - FISH_BOMBS.devilMargin);
  }
});

test('fish-bombs: no taps during the pause or once it is over; and the pause ends (14.3)', () => {
  const r = withFish(FISH_BOMBS.ground);
  r.fish[0].landed = r.clock;
  const paused = play(r, FISH_BOMBS.fizzle + 0.02);
  assert.ok(paused.pause);
  paused.fish.push(bombFish(paused, { x0: 128, y0: 230, vx: 0, vy: 0, g: 0, t0: paused.clock }));
  assert.equal(bombTap(paused, { x: 128, y: 230 }), paused, 'ignored through the pause');
  const t = paused.t;
  const after = play({ ...paused, fish: [] }, FISH_BOMBS.pause + 0.05);
  assert.equal(after.pause, 0, 'over');
  assert.ok(after.t - t < 0.1, 'the time played stands still through it');
  const over = { ...begun(), over: /** @type {'lost'} */ ('lost') };
  assert.equal(bombTap(over, { x: 128, y: 230 }), over, 'ignored once over');
  assert.equal(bombStep(over, 1, WALLS), over);
});

test('fish-bombs: a hit costs the devil a heart and he flashes; a miss bursts beside him (14.3)', () => {
  const line = begun().devil.y;
  const y = FISH_BOMBS.ground - 2;
  /** @type {boolean[]} */
  const seen = [];
  for (let seed = 1; seed <= 60 && seen.length < 2; seed++) {
    const tapped = bombTap(withFish(y, 0, seed), { x: 128, y });
    const toss = tapped.fx.find((e) => e.kind === 'toss');
    assert.ok(toss && tapped.fish[0].back, 'thrown back');
    if (seen.includes(Boolean(toss.hit))) continue;
    seen.push(Boolean(toss.hit));
    assert.equal(bombTap(tapped, { x: 128, y }).fx.length, tapped.fx.length + 1, 'on its way back it can\'t be tapped: only a faint ring');
    const time = /** @type {{ until: number }} */ (tapped.fish[0].back).until - tapped.clock;
    assert.ok(time >= FISH_BOMBS.backLeast && time <= FISH_BOMBS.backMost);
    const out = play(tapped, time + 0.02);
    assert.equal(out.fish.length, 0);
    assert.equal(out.hearts.player, FISH_BOMBS.hearts, 'never costs the player a heart');
    if (toss.hit) {
      assert.equal(out.hearts.devil, FISH_BOMBS.hearts - 1, 'a hit costs the devil a heart');
      assert.ok(out.devil.flash > out.clock - 0.05, 'and he flashes white');
      const boom = out.fx.find((e) => e.kind === 'boom');
      assert.ok(boom && Math.abs(boom.y - (line - FISH_BOMBS.hands)) < 2, 'on him');
    } else {
      assert.equal(out.hearts.devil, FISH_BOMBS.hearts, 'a miss costs nothing');
      const burst = out.fx.find((e) => e.kind === 'burst');
      assert.ok(burst && burst.y < line - FISH_BOMBS.hands && Math.abs(burst.x - tapped.devil.x) >= FISH_BOMBS.missSideLeast - 1, 'in the air beside him and above');
    }
  }
  assert.deepEqual(seen.sort(), [false, true], 'both seen');
});

test('fish-bombs: a red "2" needs two taps 0.12 s apart, then a third throws it; a fast double tap counts once (14.3)', () => {
  const y = FISH_BOMBS.ground - 40;
  let run = withFish(y, 2);
  // Held still, so the taps find it where it is.
  const hold = (/** @type {typeof run} */ r) => {
    const f = r.fish[0];
    f.arc = { x0: f.x, y0: f.y, vx: 0, vy: 0, g: 0, t0: r.clock };
    return r;
  };
  run = hold(bombTap(run, { x: 128, y }));
  assert.equal(run.fish[0].red, 1, 'one off');
  const fast = bombTap(play(run, 0.05), { x: run.fish[0].x, y: run.fish[0].y });
  assert.equal(fast.fish[0].red, 1, 'a second tap within 0.12 s counts for nothing');
  run = hold(play(run, FISH_BOMBS.bumpGuard + 0.01));
  run = hold(bombTap(run, { x: run.fish[0].x, y: run.fish[0].y }));
  assert.equal(run.fish[0].red, 0, 'two off: armed');
  assert.ok(run.fx.some((e) => e.kind === 'armed'), 'Armed!');
  assert.ok(!run.fx.some((e) => e.kind === 'toss'), 'not thrown yet');
  run = hold(play(run, FISH_BOMBS.bumpGuard + 0.01));
  run = bombTap(run, { x: run.fish[0].x, y: run.fish[0].y });
  assert.ok(run.fish[0].back, 'the third throws it');
  // A bump sends it up.
  const bumped = bombTap(withFish(y, 1), { x: 128, y });
  assert.ok(bumped.fish[0].arc.vy < 0 && bumped.fish[0].arc.vx !== 0, 'up and sideways');
});

test('fish-bombs: forgiving taps, the closest fish, and walls bounce (14.3)', () => {
  const y = FISH_BOMBS.ground - 20;
  // Where it was a moment ago counts too.
  let run = begun();
  run.nextThrow = 1e9;
  run.fish.push(bombFish(run, { x0: 60, y0: y, vx: 150, vy: 0, g: 0, t0: run.clock }));
  run = play(run, 0.08);
  assert.ok(run.fish[0].x > 60 + 10, 'it has moved on');
  assert.ok(bombTap(run, { x: 61, y }).fish[0].back, 'a tap where it was 80 ms ago still finds it');
  assert.ok(!bombTap(play(run, 0.2), { x: 61, y }).fish[0].back, 'but not long after');
  // Of two, the closer.
  const two = withFish(y);
  two.fish.push(bombFish(two, { x0: 136, y0: y, vx: 0, vy: 0, g: 0, t0: two.clock }));
  const took = bombTap(two, { x: 134, y });
  assert.ok(took.fish[1].back && !took.fish[0].back);
  // A fish coming in bounces off a wall, at 0.8 of its sideways speed.
  const wall = { left: -32, right: 288 };
  let w = begun();
  w.nextThrow = 1e9;
  w.fish.push(bombFish(w, { x0: -20, y0: 100, vx: -100, vy: 0, g: 0, t0: w.clock }));
  for (let i = 0; i < 30; i++) w = bombStep(w, 1 / 120, wall);
  assert.ok(Math.abs(w.fish[0].arc.vx - 100 * FISH_BOMBS.bounce) < 1e-9, 'reversed, slower');
  assert.ok(w.fish[0].x >= wall.left, 'inside the wall');
  assert.ok(w.fx.some((e) => e.kind === 'splash'));
});

test('fish-bombs: three hearts lost ends it, lost; three of his, won (14.3)', () => {
  // Nobody taps: every fish lands.
  let run = begun(9);
  for (let i = 0; i < 120 * 60 && !run.over; i++) run = bombStep(run, 1 / 120, WALLS);
  assert.equal(run.over, 'lost');
  assert.deepEqual(run.hearts, { devil: FISH_BOMBS.hearts, player: 0 });
  // A player who throws back every fish once it is low enough, and rolls well enough in the end.
  /** @type {Set<string>} */
  const ends = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    let r = begun(seed);
    for (let i = 0; i < 120 * 300 && !r.over; i++) {
      r = bombStep(r, 1 / 120, WALLS);
      const low = r.fish.find((f) => !f.back && f.y > FISH_BOMBS.ground - 10);
      if (low) r = bombTap(r, { x: low.x, y: low.y });
    }
    assert.ok(r.over, 'it ends');
    assert.ok(r.hearts.devil === 0 || r.hearts.player === 0);
    ends.add(/** @type {string} */ (r.over));
  }
  assert.ok(ends.has('won'), 'the devil can be beaten');
});

test('fish-bombs: the throws ramp with the time played, as the spec (14.3)', () => {
  assert.equal(bombAir(0), 1);
  assert.equal(bombAir(18), 2);
  assert.equal(bombAir(1000), FISH_BOMBS.airMost);
  assert.equal(bombRedChance(5.9), 0, 'no red fish before 6 s');
  assert.ok(Math.abs(bombRedChance(10) - 0.18) < 1e-9);
  assert.equal(bombRedChance(1000), FISH_BOMBS.redMost);
  // The same seed and taps, the same game.
  const a = play(begun(3), 20);
  const b = play(begun(3), 20);
  assert.deepEqual(a, b);
});

test('lose: 1d6 fish takes a rolled count, from the events stream (14.3)', () => {
  const read = (/** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  assert.deepEqual(read('lose: 1d6 fish').event?.slides.a.choices[0].effects, [{ kind: 'fish', which: 'any', species: null, count: 1, die: 'd6' }]);
  assert.deepEqual(read('lose: d6 fish roach').event?.slides.a.choices[0].effects, [{ kind: 'fish', which: 'species', species: 'roach', count: 1, die: 'd6' }]);
  assert.match(read('lose: d6 fish tally x to 3').errors.join(' '), /"tally" takes/);
  // The devil's loss: some fish go, as many as the d6 says.
  const counts = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = structuredClone(game(seed));
    s.bucket = [{ fish: { species: 'roach', size: 20, rarity: 'common', weight: 100, difficulty: 1, xp: 1 }, count: 10 }];
    const lost = finishMinigame(choose(startEvent(s, 'water-devil'), 0).state, false).state;
    assert.deepEqual(lost.event, { id: 'water-devil', slide: 'lost' });
    const out = choose(lost, 0);
    const gone = 10 - out.state.bucket.reduce((n, b) => n + b.count, 0);
    assert.ok(gone >= 1 && gone <= 6, `a d6: ${gone}`);
    counts.add(gone);
    assert.equal(out.state.flags['devil-losses'], 1);
    assert.ok(out.state.timers?.['devil-away'], 'away a rolled while');
    assert.notDeepEqual(out.state.streams.events, lost.streams.events, 'from the events stream');
  }
  assert.ok(counts.size >= 4, 'it varies');
});

test('the water devil: won he never returns; lost three times he is gone; away a while between (14.3)', () => {
  const ev = content.events['water-devil'];
  const s = game();
  const won = choose(finishMinigame(choose(startEvent(s, 'water-devil'), 0).state, true).state, 0).state;
  assert.equal(won.bags.find((b) => b.id === 'arcana-of-fish-explosions')?.count, 1, 'the Arcana');
  assert.equal(won.flags['devil-gone'], true);
  assert.equal(canStart(won, 'water-devil'), false, 'never again');
  // Lost: away, then back while he has lost fewer than three times.
  let lost = s;
  for (let n = 1; n <= 3; n++) {
    lost = choose(finishMinigame(choose(startEvent(lost, 'water-devil'), 0).state, false).state, 0).state;
    assert.equal(canStart(lost, 'water-devil'), false, 'away');
    const later = { ...lost, time: lost.time + 9 * 1440 };
    assert.equal(canStart(later, 'water-devil'), n < 3, n < 3 ? 'back after his wait' : 'gone for good');
    lost = later;
  }
  assert.equal(ev.once, false);
  assert.ok(content.locations.lake.spots.find((/** @type {any} */ p) => p.id === 'open-water').events.some((/** @type {any} */ e) => e.id === 'water-devil'), "in the open water's draw");
  assert.equal(content.items['arcana-of-fish-explosions'].rarity, 'common');
});
