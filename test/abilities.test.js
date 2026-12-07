// @ts-check
// Active abilities (R6.3, D96): cooldowns that count only an attempt at a
// catch, "next cast" abilities as buffs, abilities that light up.

import { test } from 'node:test';
import { diveRollWon, diveStrike, endDive, landJump } from '../src/engine/dive.js';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { newGame } from '../src/engine/state.js';
import { castLine, catchFish, chooseFind, poolKey, releaseFish, strikeLine, tick, tickBuffs, travel, useAbility, valuesFor } from '../src/engine/game.js';
import { abilityStatus, activePerks, cooldownFor } from '../src/engine/abilities.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/game.js').GameCast} GameCast */

const XP = content.rules.levels.xp;

/**
 * A character of a class at a level, with these perks.
 * @param {string} classId
 * @param {Record<number, string>} perks
 * @param {number} [seed]
 */
function hero(classId, perks, seed = 1) {
  const level = Math.max(...Object.keys(perks).map(Number));
  return newGame({
    seed,
    character: { name: 'Testek', gender: 'f', classId, stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: XP[level], perks },
  });
}

/**
 * One whole cast: strike `ms` after the splash (or, with 'early' or 'miss',
 * pull out before the bite or never strike).
 * @param {GameState} state
 * @param {number | 'early' | 'miss'} [ms]
 */
function play(state, ms = 100) {
  const out = castLine(state, 0);
  const cast = out.cast;
  if (ms === 'early') return { ...strikeLine(out.state, cast, cast.castAt + 1), line: cast.line };
  if (ms === 'miss') {
    const missed = tick(out.state, cast, cast.biteAt + cast.timing.lateMs);
    // Pull out in the pause, so it's one cast.
    const pulled = strikeLine(missed.state, missed.cast, /** @type {any} */ (missed.cast).endedAt + 1);
    return { ...pulled, events: [...missed.events, ...pulled.events], line: cast.line };
  }
  const bitten = tick(out.state, cast, cast.biteAt);
  const struck = strikeLine(bitten.state, bitten.cast, cast.biteAt + ms);
  // A fish's manoeuvre (D141), answered as quickly.
  const done = struck.cast.phase === 'fight' ? strikeLine(struck.state, struck.cast, struck.cast.fightAt + ms) : struck;
  return { ...done, line: cast.line };
}

/** @param {{ cast: GameCast }} out */
const resultOf = (out) => (out.cast.phase === 'done' ? out.cast.outcome.result : out.cast.phase);

test('the action bar holds the active perks, in level order', () => {
  const s = hero('fish-fighter', { 1: 'jump-in', 2: 'steady-hands', 3: 'battle-focus' });
  assert.deepEqual(activePerks(s), ['jump-in', 'battle-focus']);
});

test('a "next cast" ability: a buff for the next attempt, then a cooldown that counts only attempts', () => {
  let s = hero('fish-fighter', { 1: 'jump-in', 3: 'battle-focus' });
  const used = useAbility(s, 'battle-focus');
  s = used.state;
  assert.deepEqual(used.events[0], { type: 'ability', perk: 'battle-focus' });
  const buff = s.buffs.find((b) => b.source === 'battle-focus');
  assert.deepEqual(buff?.effects, [{ value: 'fishingSkill', add: 3 }], 'skill + level');
  // A fixed 13 casts (D215), counted from the next line out.
  assert.deepEqual(s.cooldowns['battle-focus'], { casts: 13, pending: true });
  assert.equal(abilityStatus(s, 'battle-focus').usable, false);
  assert.equal(useAbility(s, 'battle-focus').state, s, 'not twice');

  // Pulling out before the bite: not an attempt. The buff stays, the cooldown holds.
  let out = play(s, 'early');
  assert.equal(resultOf(out), 'too-early');
  assert.ok(out.state.buffs.some((b) => b.source === 'battle-focus'));
  assert.deepEqual(out.state.cooldowns['battle-focus'], { casts: 13 });

  // A strike in time is an attempt: the buff is used up, the cooldown counts one.
  out = play(out.state);
  assert.ok(['caught', 'escaped', 'landed'].includes(String(resultOf(out))));
  assert.ok(!out.state.buffs.some((b) => b.source === 'battle-focus'));
  assert.deepEqual(out.state.cooldowns['battle-focus'], { casts: 12 });
  if (out.line.kind === 'fish') assert.ok(out.line.player.mods.some((m) => m.label === 'battle-focus' && m.value === 3));

  // A missed splash isn't an attempt.
  for (let i = 0; i < 50; i++) {
    const missed = play(out.state, 'miss');
    if (resultOf(missed) !== 'missed') continue;
    assert.deepEqual(missed.state.cooldowns['battle-focus'], { casts: 12 });
    break;
  }
});

test('a cooldown runs out, and the ability is usable again', () => {
  let s = hero('fish-fighter', { 1: 'jump-in', 3: 'battle-focus' });
  s = useAbility(s, 'battle-focus').state;
  for (let i = 0; i < 13; i++) s = { ...play(s).state, missStreak: 0, event: null, pendingCatch: null };
  assert.equal(s.cooldowns['battle-focus'], undefined);
  assert.equal(abilityStatus(s, 'battle-focus').usable, true);
});

test('an ability used while the line is out waits for the next cast', () => {
  let s = hero('fish-fighter', { 1: 'jump-in', 3: 'battle-focus' });
  const out = castLine(s, 0);
  const used = useAbility(out.state, 'battle-focus').state;
  const bitten = tick(used, out.cast, out.cast.biteAt);
  const struck = strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100);
  assert.ok(struck.state.buffs.some((b) => b.source === 'battle-focus'), 'still there after the cast it was used in');
  // Its cooldown waits with it: the cast it was used in doesn't count (Review 2).
  assert.deepEqual(struck.state.cooldowns['battle-focus'], { casts: 13, pending: true });
  const next = castLine(struck.state, 0);
  if (next.cast.line.kind === 'fish') assert.ok(next.cast.line.player.mods.some((m) => m.label === 'battle-focus'));
  assert.ok(!next.state.buffs.some((b) => b.pending), 'counts from this cast');
  assert.deepEqual(next.state.cooldowns['battle-focus'], { casts: 13 }, 'the cooldown too');
  // So it comes back as many attempts after its buff as one used between casts.
  const bit = tick(next.state, next.cast, next.cast.biteAt);
  assert.deepEqual(strikeLine(bit.state, bit.cast, next.cast.biteAt + 100).state.cooldowns['battle-focus'], { casts: 12 });
});

test('Summon Fish makes a fish certain; Sleight of Hook rules one out', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const mage = useAbility(hero('fishing-wizard', { 1: 'summon-fish' }, seed), 'summon-fish').state;
    assert.equal(castLine(mage, 0).cast.line.kind, 'fish', `seed ${seed}`);
    const rogue = useAbility(hero('rogue-fisher', { 1: 'gut', 3: 'sleight-of-hook' }, seed), 'sleight-of-hook').state;
    assert.notEqual(castLine(rogue, 0).cast.line.kind, 'fish', `seed ${seed}`);
  }
});

test('Recall brings back a fish that got away', () => {
  let s = hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall' });
  const lost = { species: 'northern-pike', subname: 0, band: 3, size: 60, difficulty: 9, xp: 9, rarity: 'common', tries: 1 };
  s = { ...s, escaped: { [poolKey(s)]: [lost] } };
  s = useAbility(useAbility(s, 'summon-fish').state, 'recall').state;
  const { cast } = castLine(s, 0);
  assert.equal(cast.line.kind === 'fish' && cast.line.fish.species, 'northern-pike');
});

test('Jump In lights up when a fish gets away; with Deep Dive it dives after it among others, and goes dark with the next cast', () => {
  let s = hero('fish-fighter', { 1: 'jump-in', 5: 'deep-dive' });
  // Strike late and badly until a fish gets away.
  for (let i = 0; i < 300; i++) {
    const out = play(s, 2500);
    s = { ...out.state, missStreak: 0, event: null, pendingCatch: null };
    if (resultOf(out) !== 'escaped') continue;
    assert.ok(out.events.some((e) => e.type === 'lit' && e.perk === 'jump-in'));
    const fish = s.lit['jump-in'].fish;
    const pool = s.escaped[poolKey(s)].length;
    const bucket = s.bucket.reduce((n, b) => n + b.count, 0);
    const used = useAbility(s, 'jump-in');
    // The dive (R20.3): the fish that got away and three others, the pool's own (D139).
    assert.ok(used.events.some((e) => e.type === 'dive-started'));
    const dive = /** @type {any} */ (used.state.dive);
    assert.equal(dive.fish.length, 4);
    assert.equal(dive.fish[0].fish.species, fish?.species);
    const pooled = dive.fish.filter((/** @type {any} */ f) => f.pooled);
    assert.equal(pooled.length, 3, 'the others are from the pool');
    assert.equal(used.state.escaped[poolKey(s)].length, pool - 4, 'out of the pool while the dive lasts');
    let after = used.state;
    for (let n = 0; n < dive.fish.length; n++) {
      const struck = diveStrike(after, n);
      // The event carries the fish itself, its d20 apart (13.7: the d20 had taken its place).
      const told = /** @type {any} */ (struck.events.find((e) => e.type === 'dive-caught' || e.type === 'dive-escaped'));
      assert.equal(told.fish.species, dive.fish[n].fish.species);
      assert.equal(told.fishRoll, dive.fish[n].fishRoll);
      after = struck.state;
    }
    assert.equal(diveStrike(after, 0).state, after, 'struck once only');
    const caught = dive.fish.filter((/** @type {any} */ f) => f.caught).length;
    assert.equal(after.bucket.reduce((n, b) => n + b.count, 0), bucket + caught);
    const ended = endDive(after).state;
    assert.equal(ended.dive, null);
    assert.equal(ended.escaped[poolKey(s)].length, pool - caught, 'those not caught are back in the pool');
    assert.deepEqual(used.state.cooldowns['jump-in'], { casts: 10, pending: true });
    assert.equal(used.state.lit['jump-in'], undefined);
    // Unused, it goes dark when the next line goes out.
    assert.deepEqual(castLine(s, 0).state.lit, {});
    return;
  }
  assert.fail('no fish ever got away');
});

test("the dive's roll: whose die won, so the losing one greys (D208)", () => {
  assert.equal(diveRollWon({ playerRoll: 12, playerTotal: 15, fishRoll: 9, required: 15 }), true, 'a tie goes to the player');
  assert.equal(diveRollWon({ playerRoll: 12, playerTotal: 14, fishRoll: 9, required: 15 }), false);
  assert.equal(diveRollWon({ playerRoll: 20, playerTotal: 21, fishRoll: 19, required: 30 }), true, 'a natural 20 lands it');
  assert.equal(diveRollWon({ playerRoll: 20, playerTotal: 25, fishRoll: 20, required: 24 }), true, 'two 20s: the totals decide');
  assert.equal(diveRollWon({ playerRoll: 20, playerTotal: 21, fishRoll: 20, required: 26 }), false);
});

test('a dive that stocks the pool keeps the pool stream where the stocking left it (D53, D139)', () => {
  const s = hero('fish-fighter', { 1: 'jump-in', 5: 'deep-dive' });
  const escapee = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' };
  // A spot whose pool nobody has looked at yet.
  const fresh = { ...structuredClone(s), escaped: {}, pools: {}, lit: { 'jump-in': { fish: escapee } } };
  fresh.escaped[poolKey(fresh)] = [{ ...escapee, tries: 1 }];
  const used = useAbility(fresh, 'jump-in');
  assert.ok(used.events.some((e) => e.type === 'dive-started'));
  assert.ok(used.state.pools[poolKey(fresh)], 'the dive stocked the pool');
  assert.notEqual(used.state.streams.pool, fresh.streams.pool, 'and its stream moved on');
});

test('Gut lights up after a catch, and empties the fish into the bags', () => {
  let s = hero('rogue-fisher', { 1: 'gut' });
  for (let i = 0; i < 300; i++) {
    const out = play(s, 100);
    s = { ...out.state, missStreak: 0, event: null };
    if (resultOf(out) !== 'caught' || !s.lit.gut) continue;
    const fish = s.bucket.reduce((n, b) => n + b.count, 0);
    const bags = s.bags.reduce((n, b) => n + b.count, 0);
    const used = useAbility(s, 'gut');
    const gutted = used.events.find((e) => e.type === 'gutted');
    assert.ok(gutted);
    assert.equal(used.state.bucket.reduce((n, b) => n + b.count, 0), fish - 1);
    assert.equal(used.state.bags.reduce((n, b) => n + b.count, 0), bags + (gutted.item ? 1 : 0));
    assert.notEqual(used.state.streams.abilities, s.streams.abilities, 'its own stream');
    assert.equal(used.state.streams.line, s.streams.line, "the line's stream untouched");
    assert.equal(used.state.streams.effects, s.streams.effects, "nor the effects' (D4)");
    return;
  }
  assert.fail('never caught a fish');
});

test("an ability on cooldown doesn't light up", () => {
  let s = hero('fish-fighter', { 1: 'jump-in' });
  s = { ...s, cooldowns: { 'jump-in': { casts: 3 } } };
  for (let i = 0; i < 300; i++) {
    const out = play(s, 2500);
    s = { ...out.state, missStreak: 0, event: null, pendingCatch: null, cooldowns: { 'jump-in': { casts: 3 } } };
    if (resultOf(out) !== 'escaped') continue;
    assert.ok(!out.events.some((e) => e.type === 'lit'));
    assert.equal(out.state.lit['jump-in'], undefined);
    return;
  }
  assert.fail('no fish ever got away');
});

test('a cooldown can count real time, while the game is open', () => {
  let s = hero('fish-fighter', { 1: 'jump-in' });
  s = { ...s, cooldowns: { 'jump-in': { ms: 1000 } } };
  s = tickBuffs(s, 400).state;
  assert.deepEqual(s.cooldowns['jump-in'], { ms: 600 });
  s = tickBuffs(s, 600).state;
  assert.equal(s.cooldowns['jump-in'], undefined);
});

test('Battle Focus and Full Force keep their cooldowns at any level (D215)', () => {
  const s = hero('fish-fighter', { 1: 'jump-in', 3: 'battle-focus', 5: 'full-force' });
  const high = { ...s, character: { ...s.character, xp: XP[XP.length - 1] } };
  for (const state of [s, high]) {
    assert.equal(cooldownFor(state, 'battle-focus').casts, 13);
    assert.equal(cooldownFor(state, 'full-force').casts, 10);
  }
  assert.equal(valuesFor(s).flat.naturalCatch, 20);
});

test('Magpie Eye is a point of Loot Find: +5 Stuff Find and +1 Treasure Find (D215)', () => {
  const s = hero('rogue-fisher', { 1: 'gut' });
  const magpie = hero('rogue-fisher', { 1: 'gut', 2: 'magpie-eye' });
  const [before, after] = [valuesFor(s).flat, valuesFor(magpie).flat];
  assert.equal(after.lootFind - before.lootFind, 1);
  assert.equal(after.stuffFind - before.stuffFind, 5);
  assert.equal(after.treasureFind - before.treasureFind, 1);
});

// ---------- The rest of the level 3 and 5 perks (D106) ----------

const TREASURES = new Set(content.tables['common-treasure'].entries.map((/** @type {{ id: string }} */ e) => e.id));
/** @param {string} id */
const isWhite = (id) => content.items[id]?.category === 'stuff';
/**
 * @param {string} value
 * @param {number} add
 */
const boost = (value, add) => ({ label: 'test', effects: [{ value, add }] });
const FISH = boost('biteCertain', 1);
const NO_FISH = boost('biteCertain', -1);

test('Rift Fishing brings fish from the rift table now and then; Bend Reality doubles the chance', () => {
  let alone = 0;
  let doubled = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const rift = castLine(hero('fishing-wizard', { 1: 'summon-fish', 3: 'rift-fishing' }, seed), 0, { extra: [FISH] }).cast.line;
    const both = castLine(hero('fishing-wizard', { 1: 'summon-fish', 3: 'rift-fishing', 5: 'bend-reality' }, seed), 0, { extra: [FISH] }).cast.line;
    const plain = castLine(hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall' }, seed), 0, { extra: [FISH] }).cast.line;
    for (const line of [rift, both, plain]) {
      assert.equal(line.kind, 'fish');
      if (line.kind === 'fish') assert.equal(Boolean(line.rift), Boolean(content.fish[line.fish.species].rift), 'a rift fish only from the rift');
    }
    if (rift.kind === 'fish' && rift.rift) alone++;
    if (both.kind === 'fish' && both.rift) doubled++;
    assert.ok(plain.kind === 'fish' && !plain.rift, 'never without the perk');
  }
  assert.ok(alone > 20 && alone < 70, `about one in ten: ${alone} of 400`);
  assert.ok(doubled > alone * 1.5, `about twice as often: ${doubled} against ${alone}`);
});

test("a rift fish's line comes straight after the catch's (D202)", () => {
  let seen = 0;
  for (let seed = 1; seed <= 200 && seen < 5; seed++) {
    const s = hero('fishing-wizard', { 1: 'summon-fish', 3: 'rift-fishing' }, seed);
    const out = castLine(s, 0, { extra: [FISH, boost('riftChance', 100)] });
    if (out.cast.line.kind !== 'fish' || !out.cast.line.rift) continue;
    const bitten = tick(out.state, out.cast, out.cast.biteAt);
    const done = strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100);
    const struck = done.cast.phase === 'fight' ? strikeLine(done.state, done.cast, done.cast.fightAt + 100) : done;
    if (resultOf(struck) !== 'caught') continue;
    const types = struck.events.map((e) => e.type);
    assert.equal(types[types.indexOf('caught') + 1], 'rift', `seed ${seed}: ${types.join(', ')}`);
    seen++;
  }
  assert.ok(seen >= 3, `enough rift catches to tell: ${seen}`);
});

test('a Greedy fish brings what was caught on it into the bags', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = hero('rogue-fisher', { 1: 'gut', 3: 'greedy-fish' }, seed);
    const out = castLine(s, 0, { extra: [FISH, boost('greedyChance', 100)] });
    const line = out.cast.line;
    assert.equal(line.kind, 'fish');
    // Its catch can be the empty hook: then it isn't Greedy after all.
    if (line.kind !== 'fish' || !line.carried) continue;
    const bitten = tick(out.state, out.cast, out.cast.biteAt);
    const done = strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100);
    if (resultOf(done) !== 'caught') continue;
    const item = line.kind === 'fish' ? line.carried?.id : undefined;
    const caught = done.events.find((e) => e.type === 'caught');
    assert.equal(caught?.fish.greedy, true, 'named Greedy in the log');
    assert.ok(!done.state.bucket.some((b) => b.fish.greedy), 'but not in the bucket');
    assert.ok(done.events.some((e) => e.type === 'greedy' && e.item === item));
    assert.ok(done.state.bags.some((b) => b.id === item));
    return;
  }
  assert.fail('never caught a Greedy fish');
});

test('Ever-Summoning: nothing by itself; Summon Fish lasts 3 casts, its cooldown counting after the third (D216)', () => {
  // Never a fish for certain without Summon Fish, on any cast.
  let fishless = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall', 5: 'ever-summoning' }, seed);
    for (const casts of [1, 2, 3]) if (castLine({ ...s, book: { ...s.book, casts } }, 0).cast.line.kind !== 'fish') fishless++;
  }
  assert.ok(fishless > 0, 'some casts bring up no fish');

  const plain = useAbility(hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall' }), 'summon-fish').state;
  assert.equal(plain.buffs.find((b) => b.source === 'summon-fish')?.attempts, 1);
  assert.deepEqual(plain.cooldowns['summon-fish'], { casts: 10, pending: true });

  let s = useAbility(hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall', 5: 'ever-summoning' }), 'summon-fish').state;
  assert.equal(s.buffs.find((b) => b.source === 'summon-fish')?.attempts, 3);
  // 3 summoned casts, then 10.
  assert.deepEqual(s.cooldowns['summon-fish'], { casts: 13, pending: true });
  for (let i = 1; i <= 13; i++) {
    let out = play(s);
    // A fish every time, while it lasts; an attempt each, so struck in time.
    if (i <= 3) assert.equal(out.line.kind, 'fish', `summoned cast ${i}`);
    s = { ...out.state, missStreak: 0, event: null, pendingCatch: null, pendingFind: null };
    assert.equal(s.buffs.some((b) => b.source === 'summon-fish'), i < 3, `the buff after cast ${i}`);
    assert.equal(s.cooldowns['summon-fish']?.casts, i < 13 ? 13 - i : undefined, `the cooldown after cast ${i}`);
  }
  assert.equal(abilityStatus(s, 'summon-fish').usable, true);
});

test('a catch into a full bucket lights Gut once it is kept, not if it is let go (D215)', () => {
  const roach = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' };
  for (let seed = 1; seed <= 60; seed++) {
    const s = hero('rogue-fisher', { 1: 'gut' }, seed);
    // A bucket full of roach.
    const size = valuesFor(s).flat.bucketSize;
    const full = { ...s, bucket: [{ fish: roach, count: size }] };
    const out = play(full);
    if (resultOf(out) !== 'caught' || !out.state.pendingCatch) continue;
    assert.ok(!out.events.some((e) => e.type === 'lit'), 'not lit while the choice waits');
    assert.equal(abilityStatus(out.state, 'gut').usable, false);
    const waiting = { ...out.state, event: null };
    const caught = /** @type {import('../src/engine/fish.js').FishInstance} */ (waiting.pendingCatch);

    const kept = releaseFish(waiting, 0);
    assert.ok(kept.events.some((e) => e.type === 'lit' && e.perk === 'gut'), 'lit once kept');
    assert.equal(abilityStatus(kept.state, 'gut').usable, true);
    const gutted = useAbility(kept.state, 'gut');
    assert.deepEqual(gutted.events.find((e) => e.type === 'gutted')?.fish, kept.state.lit.gut.fish);
    assert.equal(gutted.state.bucket.reduce((n, b) => n + b.count, 0), size - 1, 'the kept fish gutted');
    assert.equal(kept.state.lit.gut.fish?.species, caught.species);

    const letGo = releaseFish(waiting, 'new');
    assert.ok(!letGo.events.some((e) => e.type === 'lit'));
    assert.equal(letGo.state.lit.gut, undefined, 'dark once let go');
    return;
  }
  assert.fail('never caught a fish into a full bucket');
});

test('Bend Reality lights up after a catch and makes the fish bigger and rarer', () => {
  let s = hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall', 5: 'bend-reality' });
  const RARITIES = ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
  for (let i = 0; i < 300; i++) {
    const out = play(s, 100);
    s = { ...out.state, missStreak: 0, event: null };
    if (resultOf(out) !== 'caught' || !s.lit['bend-reality']) continue;
    const fish = /** @type {import('../src/engine/fish.js').FishInstance} */ (s.lit['bend-reality'].fish);
    const used = useAbility(s, 'bend-reality');
    const bent = used.events.find((e) => e.type === 'bent')?.fish;
    assert.ok(bent);
    assert.equal(bent.bent, undefined, 'unmarked (D202)');
    assert.equal(bent.band, Math.min(fish.band + 1, content.rules['size-bands'].bands.length - 1));
    assert.ok(bent.size >= fish.size);
    assert.equal(RARITIES.indexOf(bent.rarity), Math.min(RARITIES.indexOf(fish.rarity) + 1, 4));
    assert.ok(used.state.bucket.some((b) => b.fish.band === bent.band && b.fish.size === bent.size), 'in the bucket, bigger');
    assert.equal(used.state.character.xp - s.character.xp, bent.xp - fish.xp);
    assert.deepEqual(used.state.cooldowns['bend-reality'], { casts: 10, pending: true });
    // The book holds the bent fish: a record is the whole catch, here and now.
    const entry = used.state.book.fish[bent.species];
    assert.ok(entry.largest.size >= bent.size);
    if (entry.largest.size === bent.size) assert.equal(entry.largest.location, s.location);
    if (entry.caught === 1) assert.deepEqual(entry.smallest, entry.largest);
    return;
  }
  assert.fail('never caught a fish');
});

test('Fence: two treasures to choose from, no cast until one is kept; Gut ready after 3 casts', () => {
  let s = hero('rogue-fisher', { 1: 'gut', 3: 'greedy-fish', 5: 'fence' });
  assert.deepEqual(cooldownFor(s, 'gut'), { casts: 3 });
  assert.deepEqual(cooldownFor(hero('rogue-fisher', { 1: 'gut' }), 'gut'), { casts: 10 });
  const out = castLine(s, 0, { extra: [NO_FISH, boost('treasureFind', 1000)] });
  const line = out.cast.line;
  if (line.kind !== 'item' || !line.alt) return assert.fail('two treasures');
  assert.notEqual(line.alt, line.id);
  assert.ok(TREASURES.has(line.id) && TREASURES.has(line.alt));
  const bitten = tick(out.state, out.cast, out.cast.biteAt);
  const done = strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100);
  assert.equal(resultOf(done), 'landed');
  s = { ...done.state, event: null };
  assert.deepEqual(s.pendingFind, [line.id, line.alt]);
  assert.deepEqual(castLine(s, 0).events, [{ type: 'find-choice' }]);
  const kept = chooseFind(s, line.alt);
  assert.equal(kept.state.pendingFind, null);
  assert.ok(kept.state.bags.some((b) => b.id === line.alt));
  assert.ok(!kept.state.bags.some((b) => b.id === line.id), 'the other goes back');
  assert.equal(chooseFind(kept.state, 'anything').state, kept.state);
});

test('Fence: a white find offers two white items, never a treasure beside a white one (D214)', () => {
  // No treasure, every find a white one.
  const whiteOnly = [NO_FISH, boost('treasureFind', -1000), boost('stuffFind', 1000)];
  let pairs = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const line = castLine(hero('rogue-fisher', { 1: 'gut', 3: 'greedy-fish', 5: 'fence' }, seed), 0, { extra: whiteOnly }).cast.line;
    if (line.kind !== 'item') continue;
    assert.ok(isWhite(line.id), `${line.id} is white`);
    if (!line.alt) continue;
    assert.notEqual(line.alt, line.id);
    assert.ok(isWhite(line.alt), `${line.alt} is white beside it`);
    pairs++;
  }
  assert.ok(pairs > 0, 'a pair of white items came up');
});

test('no ability while a full bucket or two finds wait for a choice (D59, D106)', () => {
  const fish = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' };
  const base = hero('rogue-fisher', { 1: 'gut', 3: 'greedy-fish', 5: 'fence' });
  const lit = { ...base, bucket: [{ fish, count: 1 }], lit: { gut: { fish } } };
  assert.equal(abilityStatus(lit, 'gut').usable, true);
  for (const waiting of [{ pendingFind: /** @type {[string, string]} */ (['iron-key', 'bent-fork']) }, { pendingCatch: fish }]) {
    const s = { ...lit, ...waiting };
    assert.equal(abilityStatus(s, 'gut').usable, false);
    assert.equal(abilityStatus(s, 'gut').waiting, true);
    assert.equal(useAbility(s, 'gut').state, s, 'the choice waiting is kept');
    assert.equal(travel(s, s.location, 'somewhere').error, 'choiceWaiting');
  }
});

test('travelling puts out a lit ability (D96)', () => {
  const fish = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' };
  const s = { ...hero('rogue-fisher', { 1: 'gut' }), lit: { gut: { fish } } };
  const other = content.locations[s.location].spots.find((p) => p.id !== s.spot);
  if (!other) return assert.fail('a second spot');
  const moved = travel(s, s.location, other.id, { force: true });
  assert.equal(moved.error, undefined);
  assert.deepEqual(moved.state.lit, {});
});

test("the Rogue's XP for white items: half its level, rounded up, however found; none for other classes or items (D214)", () => {
  const whiteOnly = [NO_FISH, boost('treasureFind', -1000), boost('stuffFind', 1000)];
  /** @param {GameState} s @param {any[]} extra */
  const land = (s, extra) => {
    const out = castLine(s, 0, { extra });
    const bitten = tick(out.state, out.cast, out.cast.biteAt);
    return { ...strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100), line: out.cast.line };
  };
  for (const [perks, xp] of /** @type {[Record<number, string>, number][]} */ ([[{ 1: 'gut' }, 1], [{ 1: 'gut', 3: 'greedy-fish' }, 2], [{ 1: 'gut', 3: 'greedy-fish', 4: 'magpie-eye' }, 2]])) {
    const s = hero('rogue-fisher', perks);
    const done = land(s, whiteOnly);
    if (done.line.kind !== 'item') return assert.fail('a white item');
    assert.ok(isWhite(done.line.id));
    assert.equal(done.state.character.xp - s.character.xp, xp, `level ${Object.keys(perks).length}`);
    assert.equal(done.events.find((e) => e.type === 'found')?.xp, xp, 'the log says so');
  }
  // A new Rogue, level 0, counts as level 1.
  const fresh = hero('rogue-fisher', { 1: 'gut' });
  const level0 = { ...fresh, character: { ...fresh.character, xp: 0 } };
  assert.equal(land(level0, whiteOnly).state.character.xp, 1);
  // Another class finds the same and gains nothing.
  const fighter = hero('fish-fighter', { 1: 'jump-in' });
  const plain = land(fighter, whiteOnly);
  assert.equal(plain.line.kind, 'item');
  assert.equal(plain.state.character.xp, fighter.character.xp);
  assert.equal(plain.events.find((e) => e.type === 'found')?.xp, undefined);
  // Treasure gives the Rogue no XP.
  const rogue = hero('rogue-fisher', { 1: 'gut' });
  const treasure = land(rogue, [NO_FISH, boost('treasureFind', 1000)]);
  if (treasure.line.kind !== 'item') return assert.fail('a treasure');
  assert.ok(TREASURES.has(treasure.line.id));
  assert.equal(treasure.state.character.xp, rogue.character.xp);
  // With Fence, the XP comes with the one kept.
  for (let seed = 1; seed <= 20; seed++) {
    const s = hero('rogue-fisher', { 1: 'gut', 3: 'greedy-fish', 5: 'fence' }, seed);
    const done = land(s, whiteOnly);
    if (done.line.kind !== 'item' || !done.line.alt) continue;
    assert.equal(done.state.character.xp, s.character.xp, 'nothing until one is kept');
    const kept = chooseFind({ ...done.state, event: null }, done.line.alt);
    assert.equal(kept.state.character.xp - s.character.xp, 3, 'level 5: 3 XP');
    assert.equal(kept.events.find((e) => e.type === 'kept')?.xp, 3);
    return;
  }
  assert.fail('never two white items');
});

test('Polish: the next junk is a white item from the spot, however many casts away (D214)', () => {
  let s = useAbility(hero('rogue-fisher', { 1: 'gut', 3: 'sleight-of-hook', 5: 'polish' }), 'polish').state;
  assert.ok(s.buffs.some((b) => b.source === 'polish'));
  assert.deepEqual(s.cooldowns.polish, { casts: 10, pending: true });
  const junkOnly = [NO_FISH, boost('treasureFind', -1000)];
  // Pulled out early: nothing found, Polish waits.
  let out = castLine(s, 0, { extra: junkOnly });
  const early = strikeLine(out.state, out.cast, out.cast.castAt + 1);
  assert.ok(early.state.buffs.some((b) => b.source === 'polish'));
  for (let i = 0; i < 50; i++) {
    out = castLine(s, 0, { extra: junkOnly });
    const line = out.cast.line;
    const bitten = tick(out.state, out.cast, out.cast.biteAt);
    const done = strikeLine(bitten.state, bitten.cast, out.cast.biteAt + 100);
    s = { ...done.state, event: null };
    if (line.kind !== 'item') {
      assert.ok(s.buffs.some((b) => b.source === 'polish'), 'an empty hook is no junk');
      continue;
    }
    assert.ok(line.polished && isWhite(line.id), `${line.id} is white`);
    assert.ok(done.events.some((e) => e.type === 'polished'));
    assert.ok(!s.buffs.some((b) => b.source === 'polish'), 'used up');
    return;
  }
  assert.fail('never found junk');
});

test("the fish's roll shows from level 1, or with something that reveals it (R5.2, D107)", () => {
  /** @param {GameState} s @param {any[]} [extra] */
  const shown = (s, extra = []) => castLine(s, 0, { extra: [FISH, ...extra] }).cast.rolls.find((r) => r.kind === 'resistance')?.visible;
  const fresh = hero('fish-fighter', { 1: 'jump-in' });
  const level0 = { ...fresh, character: { ...fresh.character, xp: 0 } };
  assert.equal(shown(level0), false, 'hidden at level 0');
  assert.equal(shown(fresh), true, 'shown at level 1');
  assert.equal(shown(level0, [boost('revealResistance', 1)]), true, 'or revealed by an item');
  const bite = castLine(level0, 0, { extra: [FISH] }).cast.rolls.find((r) => r.kind === 'bite');
  assert.equal(bite?.visible, false, 'the bite roll stays hidden');
});

/**
 * A Fighter whose fish just got away, Jump In lit on it, the fish in the pool.
 * @param {Record<number, string>} perks
 */
function gotAway(perks) {
  const s = hero('fish-fighter', perks);
  const escapee = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 3, rarity: 'common' };
  const fresh = { ...structuredClone(s), lit: { 'jump-in': { fish: escapee } } };
  fresh.escaped[poolKey(fresh)] = [...(fresh.escaped[poolKey(fresh)] ?? []), { ...escapee, tries: 2 }];
  return { state: fresh, escapee };
}

test('Jump In without Deep Dive: the fish that got away waits under the water, then is landed with no roll (D218)', () => {
  const { state: s, escapee } = gotAway({ 1: 'jump-in' });
  const pool = s.escaped[poolKey(s)].length;
  const used = useAbility(s, 'jump-in');
  assert.ok(used.events.some((e) => e.type === 'jump-started'));
  assert.equal(used.state.dive, null, 'no dive');
  assert.equal(used.state.jump?.fish.species, escapee.species);
  assert.equal(used.state.escaped[poolKey(s)].length, pool - 1, 'out of the pool');
  assert.deepEqual(used.state.streams, s.streams, 'no dice');
  assert.deepEqual(used.state.cooldowns['jump-in'], { casts: 10, pending: true });
  assert.equal(used.state.lit['jump-in'], undefined);
  // No line goes out while it waits.
  const cast = castLine(used.state, 0);
  assert.equal(cast.state, used.state);
  assert.equal(cast.cast.phase, 'idle');
  const landed = landJump(used.state);
  assert.equal(landed.state.jump, null, 'back on the shore');
  assert.ok(landed.events.some((e) => e.type === 'jump-caught' && e.fish.species === escapee.species));
  assert.equal(fishCount(landed.state), fishCount(s) + 1);
  assert.equal(landed.state.character.xp, s.character.xp + escapee.xp);
  assert.equal(landed.state.book.catches, s.book.catches + 1);
  assert.equal(landed.state.book.fish.roach.mostTries, 2, 'its tries count for the book');
  assert.equal(landed.state.escaped[poolKey(s)].length, pool - 1);
  assert.equal(landJump(landed.state).state, landed.state, 'nothing to land twice');
});

test('Jump In with a full bucket: the fish landed waits for the keep-or-release choice (D59, D218)', () => {
  const { state: s, escapee } = gotAway({ 1: 'jump-in' });
  const size = valuesFor(s).flat.bucketSize;
  const other = { species: 'perch', subname: -1, band: 2, size: 18, difficulty: 1, xp: 2, rarity: 'common' };
  s.bucket = [{ fish: other, count: size }];
  const landed = landJump(useAbility(s, 'jump-in').state);
  assert.ok(landed.events.some((e) => e.type === 'bucket-full'));
  assert.equal(landed.state.pendingCatch?.species, escapee.species);
  assert.equal(/** @type {any} */ (landed.state.pendingCatch).tries, undefined, 'as it goes in the bucket');
  assert.equal(fishCount(landed.state), size, 'the bucket as it was');
  assert.equal(abilityStatus(landed.state, 'battle-focus').waiting, true, 'the choice comes first');
  // Let go: back in the pool, marked as let go (D203).
  const pool = landed.state.escaped[poolKey(s)].length;
  const let_go = releaseFish(landed.state, 'new').state;
  assert.equal(let_go.pendingCatch, null);
  assert.equal(let_go.escaped[poolKey(s)].length, pool + 1);
  assert.ok(let_go.escaped[poolKey(s)].some((f) => f.species === escapee.species && f.released));
  // Kept: one from the bucket goes instead.
  const kept = releaseFish(landed.state, 0).state;
  assert.equal(kept.pendingCatch, null);
  assert.ok(kept.bucket.some((b) => b.fish.species === escapee.species));
  assert.equal(fishCount(kept), size);
});

/** @param {GameState} s */
const fishCount = (s) => s.bucket.reduce((n, b) => n + b.count, 0);

// ---------- XP only the first time a fish is caught (16.13, D219, D226) ----------

test('catchFish: a fish let go before gives no XP, though the book counts it; one that got away gives its XP', () => {
  const s = structuredClone(hero('fish-fighter', { 1: 'jump-in' }));
  const roach = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 3, rarity: 'common' };
  catchFish(s, { ...roach, tries: 0, released: true }, 16);
  assert.equal(s.character.xp, XP[1], 'no XP');
  assert.equal(s.book.catches, 1);
  assert.equal(s.book.fish.roach.caught, 1);
  assert.equal(s.bucket[0].released, 1, 'still marked in the bucket (D203)');
  catchFish(s, { ...roach, tries: 2 }, 16);
  assert.equal(s.character.xp, XP[1] + 3, 'got away, never let go: its XP');
  assert.equal(s.book.catches, 2);
});

test('a fish let go and caught again on a cast gives no XP, and the log knows why; its twin gives its own (D226)', () => {
  for (const twin of [false, true]) {
    let s = hero('fish-fighter', { 1: 'jump-in' });
    const roach = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 3, rarity: 'common', tries: 0, released: true, since: s.time };
    s = structuredClone(s);
    s.escaped[poolKey(s)] = [roach];
    // Certain to bite, from the pool's met fish (only the roach), easy to land.
    s.buffs.push({ id: 'test', source: 'test', effects: [{ value: 'biteCertain', add: 1 }, { value: 'fromPool', add: 1 }, { value: 'fishingSkill', add: 99 }, { value: 'twinChance', add: twin ? 100 : 0 }] });
    let done = null;
    for (let i = 0; i < 20 && !done; i++) {
      const out = play(s, 100);
      if (resultOf(out) === 'caught' && out.line.kind === 'fish' && out.line.fish.released) done = out;
      else s = { ...out.state, missStreak: 0, event: null };
    }
    assert.ok(done, 'caught the roach again');
    const caught = done.events.find((e) => e.type === 'caught');
    assert.equal(caught?.fish.released, true, 'the log line can say why');
    assert.equal(done.state.book.catches, s.book.catches + (twin ? 2 : 1), 'the book counts it');
    const twinEvent = done.events.find((e) => e.type === 'twin');
    assert.equal(Boolean(twinEvent), twin);
    if (twinEvent) assert.equal(twinEvent.fish.released, undefined, 'a fish of its own');
    const levelUps = done.events.filter((e) => e.type === 'level-up').length;
    assert.equal(levelUps, 0);
    assert.equal(done.state.character.xp - s.character.xp, twin ? roach.xp : 0);
  }
});

test('Jump In lands a fish let go before with no XP; Bend Reality on it gives none either (D226)', () => {
  const { state: s, escapee } = gotAway({ 1: 'jump-in' });
  s.escaped[poolKey(s)] = s.escaped[poolKey(s)].map((f) => (f.species === escapee.species && f.size === escapee.size ? { ...f, released: true } : f));
  const landed = landJump(useAbility(s, 'jump-in').state);
  assert.equal(landed.events.find((e) => e.type === 'jump-caught')?.fish.released, true);
  assert.equal(landed.state.character.xp, s.character.xp, 'no XP');
  assert.equal(landed.state.book.catches, s.book.catches + 1);

  const w = structuredClone(hero('fishing-wizard', { 1: 'summon-fish', 3: 'recall', 5: 'bend-reality' }));
  const roach = { species: 'roach', subname: -1, band: 1, size: 12, difficulty: 1, xp: 2, rarity: 'common' };
  w.bucket = [{ fish: roach, count: 1, released: 1 }];
  w.lit = { 'bend-reality': { fish: { ...roach, released: true } } };
  const bent = useAbility(w, 'bend-reality');
  const e = bent.events.find((x) => x.type === 'bent');
  assert.ok(e && e.fish.band > roach.band, 'it still grows');
  assert.equal(e.xp, 0);
  assert.equal(e.again, true, 'the log says why');
  assert.equal(bent.state.character.xp, w.character.xp);
});

test('Jump In in the pause after a missed splash: no line goes out again under the dive', () => {
  let s = hero('fish-fighter', { 1: 'jump-in', 5: 'deep-dive' });
  for (let i = 0; i < 300; i++) {
    const out = castLine(s, 0);
    if (out.cast.line.kind !== 'fish') {
      s = { ...out.state, missStreak: 0, event: null };
      continue;
    }
    // Never struck at: the splash runs out, and the pause before the line goes out again begins (D64).
    const missed = tick(out.state, out.cast, out.cast.biteAt + out.cast.timing.lateMs + 1);
    const done = /** @type {any} */ (missed.cast);
    if (done.outcome?.result !== 'missed' || !missed.state.lit['jump-in']) {
      s = { ...missed.state, missStreak: 0, event: null };
      continue;
    }
    const dived = useAbility(missed.state, 'jump-in').state;
    assert.ok(dived.dive, 'the dive began');
    // The engine refuses a line under the water, the recast at the end of the pause included.
    const cast = castLine(dived, 0);
    assert.equal(cast.state, dived);
    assert.equal(cast.cast.phase, 'idle');
    const after = tick(dived, done, done.endedAt + done.missPause + 1);
    assert.equal(after.cast.phase, 'idle');
    assert.ok(!after.events.some((e) => e.type === 'recast'));
    assert.equal(after.state.book.casts, dived.book.casts, 'no cast counted');
    return;
  }
  assert.fail('no splash ever went unstruck');
});
