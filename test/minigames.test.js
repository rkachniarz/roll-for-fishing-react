// @ts-check
// Minigames (14.1): the `play:` and `catch:` words, the event waiting on a
// minigame and going on after it, fish-swim's physics, and the save's stream.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvent } from '../tools/event-text.mjs';
import { afterCast, choose, finishMinigame, openSlide, startEvent } from '../src/engine/events.js';
import { castLine, catchFish } from '../src/engine/game.js';
import { poolKey } from '../src/engine/champions.js';
import { content } from '../src/generated/content.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { FISH_SWIM, obstacleX, swimKick, swimStart, swimStep } from '../src/engine/minigames.js';
import { SAVE_VERSION, deserialize, newGame } from '../src/engine/state.js';
import { deriveSeed } from '../src/rng.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A new game at the reedy shore, its welcome behind it (R17.3). */
const game = (seed = 1) => ({
  ...newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, treasureFind: 7 }, luck: 0, xp: 0 } }),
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
    [{ kind: 'play', game: 'fish-swim', species: 'pumpkinseed', else: 'c' }],
    [{ kind: 'play', game: 'fish-swim', species: null, else: 'c' }],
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

test('pool: and release: read, and the content check ties a pooled fish to a catch event (14.2)', () => {
  const read = (/** @type {string} */ line) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${line}\n`);
  assert.deepEqual(read('pool: pumpkinseed biggest event swimmer-caught').event?.slides.a.choices[0].effects, [
    { kind: 'pool', species: 'pumpkinseed', biggest: true, event: 'swimmer-caught' },
  ]);
  assert.deepEqual(read('pool: roach').event?.slides.a.choices[0].effects, [{ kind: 'pool', species: 'roach', biggest: false, event: null }]);
  assert.deepEqual(read('release: fish').event?.slides.a.choices[0].effects, [{ kind: 'release' }]);
  assert.match(read('release: roach').errors.join(' '), /"release" takes "fish"/);
  assert.equal(content.events['swimmer-caught'].trigger, 'catch');
});
