// @ts-check
// The old cat (8.9): the words its arc needed (a timer to the next sunrise, D249; a name the player types, D250),
// the whole arc in town played from the first meeting to the cat at the inn's hearth (D251), and its petting
// minigame, ported from the owner's prototype (D252).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvent } from '../tools/event-text.mjs';
import { eventWords, sayEventText } from '../src/ui/event-words.js';
import { NAME_MAX, arrive, choose, cleanName, finishMinigame, meetsAll, nameOf, openSlide, textNow } from '../src/engine/events.js';
import { content } from '../src/generated/content.js';
import { hotspotsHere, tapHotspot } from '../src/engine/hotspots.js';
import { SAVE_VERSION, deserialize, newGame, serialize } from '../src/engine/state.js';
import { clock, nextSunrise } from '../src/engine/time.js';
import { CAT_PETTING, POSES, catLeave, catLighting, catMove, catPetting, catPress, catStart, catStep } from '../src/engine/cat-petting.js';
import { valuesFor } from '../src/engine/game.js';
import { t } from '../src/strings.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;

/** A new game, its welcome behind it, standing on the town's square with the town open. */
const onSquare = (seed = 1) => {
  const g = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } });
  return /** @type {GameState} */ (structuredClone({ ...g, eventsSeen: { welcome: 1, 'innkeeper-first': 1, 'innkeeper-herb': 1 }, location: 'town', spot: 'square', places: { town: 'open' }, flags: { 'town-open': true, 'met-innkeeper': true } }));
};

/** A fish of a rarity, for the bucket. */
const fishOf = (/** @type {string} */ rarity, size = 20) => ({ fish: { species: 'roach', subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity }, count: 1 });

/** The choices on the open slide, in English. */
const choices = (/** @type {GameState} */ s) => (openSlide(s)?.choices ?? []).map((c) => c.text.map((k) => t(k, eventWords(s))).join(''));

/** The open slide's words, filled in. */
const text = (/** @type {GameState} */ s) => sayEventText(textNow(s, openSlide(s)?.text ?? []), eventWords(s), s.flags);

/**
 * Takes the choice that reads so.
 * @param {GameState} s @param {string} words @param {{ typed?: string }} [options]
 */
function pick(s, words, options) {
  const c = openSlide(s)?.choices.find((x) => x.text.map((k) => t(k, eventWords(s))).join('') === words);
  assert.ok(c, `"${words}" among ${JSON.stringify(choices(s))}`);
  return choose(s, c.index, options);
}

/** The cat's hotspot on the square, if it is there. */
const catOnSquare = (/** @type {GameState} */ s) => hotspotsHere(s).find((h) => h.id.startsWith('cat-'));

// ---------- The words ----------

test('a timer till sunrise runs out at the next sunrise, whenever in the day it is set (D249)', () => {
  const { event, errors } = parseEvent('---\nid: test-dawn\ntitle: x\n---\n\n## a\nx\n\n- Fed -> end\n  timer: cat-fed till sunrise\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(event?.slides.a.choices[0].effects, [{ kind: 'timer', name: 'cat-fed', die: null, add: 0, unit: 'sunrise', here: false }]);
  assert.ok(parseEvent('---\nid: test-bad\ntitle: x\n---\n\n## a\nx\n\n- Fed -> end\n  timer: cat-fed till noon\n').errors.some((e) => e.includes('till sunrise')));

  for (const day of [0, 30, 70, 100]) {
    const rise = day * DAY + Math.ceil(clock(day * DAY).sun.rise * 60);
    const nextRise = (day + 1) * DAY + Math.ceil(clock((day + 1) * DAY).sun.rise * 60);
    assert.equal(nextSunrise(day * DAY + 60), rise, 'before dawn: this morning');
    assert.equal(nextSunrise(rise - 1), rise);
    assert.equal(nextSunrise(rise), nextRise, 'at sunrise: the next');
    assert.equal(nextSunrise(day * DAY + 12 * 60), nextRise, 'at noon: tomorrow');
    assert.equal(nextSunrise(day * DAY + 23 * 60 + 59), nextRise, 'just before midnight: tomorrow, not 24 hours on');
  }
});

test('a name the player types: cleaned, kept in the save, read as a text word, refused empty (D250)', () => {
  const { event, errors } = parseEvent('---\nid: test-name\ntitle: x\n---\n\n## a\nx\n\n- Name it -> end\n  name: cat\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(event?.slides.a.choices[0].effects, [{ kind: 'name', id: 'cat' }]);
  for (const bad of ['name: old-cat', 'name: name', 'name: cat dog']) {
    assert.ok(parseEvent(`---\nid: test-bad\ntitle: x\n---\n\n## a\nx\n\n- Name it -> end\n  ${bad}\n`).errors.length, bad);
  }
  assert.equal(cleanName('  Smudge  '), 'Smudge');
  assert.equal(cleanName('Old\u0007  Tom\n'), 'Old Tom');
  assert.equal(cleanName('   '), '');
  assert.equal(cleanName(undefined), '');
  assert.equal([...cleanName('x'.repeat(50))].length, NAME_MAX);
  assert.equal(cleanName('🐈'.repeat(30)), '🐈'.repeat(NAME_MAX), 'whole characters, never half an emoji');

  const s = onSquare();
  assert.deepEqual(s.names, {}, 'a new game has named nothing');
  assert.equal(nameOf(s, 'cat'), 'Cat', 'before it is named: the word itself');
  assert.equal(eventWords(s).cat, 'Cat');
  assert.equal(eventWords({ ...s, names: { cat: 'Smudge' } }).cat, 'Smudge');

  // An old save (version 40) has named nothing.
  const old = JSON.parse(serialize(s));
  delete old.names;
  old.version = 40;
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.version, SAVE_VERSION);
  assert.deepEqual(loaded.names, {});
});

// ---------- The arc (D251) ----------

test('the old cat, the whole arc: met with fish, fed once a day to 14, named, the rat, and asleep by the hearth', () => {
  // Arriving with no fish: nothing.
  let s = onSquare();
  assert.deepEqual(arrive(structuredClone(s)), []);
  assert.equal(catOnSquare(s), undefined, 'not on the square before it is met');

  // 1. First meeting: arriving on the square with fish. An epic fish is never asked for.
  s.bucket = [fishOf('epic', 60), fishOf('common', 20)];
  assert.deepEqual(arrive(s), [{ type: 'event-started', event: 'old-cat-meets' }]);
  assert.deepEqual(choices(s), ['Toss it a fish', 'Leave it be']);
  s = pick(s, 'Toss it a fish').state;
  assert.equal(s.flags['cat-trust'], 1);
  assert.deepEqual(s.bucket.map((b) => b.fish.rarity), ['epic'], 'the common fish went, the epic one stays');
  s = pick(s, 'Off you go, then').state;
  assert.equal(s.event, null);

  // 2. On the square, at the far side while a stranger; fed already today, it only watches.
  assert.equal(catOnSquare(s)?.id, 'cat-stranger');
  s = tapHotspot(s, 'cat-stranger').state;
  assert.equal(s.event?.id, 'old-cat');
  assert.match(text(s), /far side of the square/);
  assert.match(text(s), /It has eaten today/);
  assert.deepEqual(choices(s), ['Leave it be'], 'one fish a day: nothing to give, and only an epic fish in the bucket anyway');
  s = pick(s, 'Leave it be').state;

  // 3. Fed one fish a day, the day from sunrise; rarer fish count for more. Each stage sits nearer the inn's door.
  /** @type {[string, number, string][]} */
  const days = [['poor', 1, 'cat-stranger'], ['uncommon', 2, 'cat-wary'], ['common', 1, 'cat-wary'], ['rare', 3, 'cat-curious'], ['rare', 3, 'cat-friend'], ['uncommon', 2, 'cat-friend'], ['common', 1, 'cat-trusted']];
  let trust = 1;
  for (const [rarity, add, where] of days) {
    // Not before sunrise: the same day, even a whole 23 hours after... the timer is not 24 hours.
    s = { ...s, time: nextSunrise(s.time) - 1 };
    const tapped = tapHotspot(s, /** @type {string} */ (catOnSquare(s)?.id)).state;
    assert.deepEqual(choices(tapped), ['Leave it be'], 'still the same day');
    s = { ...s, time: nextSunrise(s.time) + 30, bucket: [fishOf('epic', 60), fishOf('legendary', 80), fishOf(rarity)] };
    s = tapHotspot(s, /** @type {string} */ (catOnSquare(s)?.id)).state;
    if (trust >= 6 && trust <= 9) assert.match(text(s), /meows once/, 'curious: it meows while not fed today');
    const words = { poor: 'Toss it a scrawny fish', common: 'Toss it a fish', uncommon: 'Give it a good fish', rare: 'Give it a rare fish' }[rarity];
    assert.deepEqual(choices(s), [words, 'Leave it be'], 'never an epic or a legendary fish');
    s = pick(s, words).state;
    trust += add;
    assert.equal(s.flags['cat-trust'], trust);
    assert.deepEqual(s.bucket.map((b) => b.fish.rarity), ['epic', 'legendary']);
    s = pick(s, 'See you tomorrow').state;
    assert.equal(catOnSquare(s)?.id, where, `at ${trust}`);
  }
  assert.equal(trust, 14);
  const door = hotspotsHere(s).find((h) => h.id === 'cat-trusted');
  assert.ok(door && door.x < 100, 'by the inn door');

  // 5. The larder rat, in the innkeeper's chatter from the start, until the cat is in.
  const rat = content.chatter.innkeeper.lines.find((/** @type {{ id: string }} */ l) => l.id === 'larder-rat');
  assert.ok(rat && meetsAll(onSquare(), rat.needs) && !meetsAll({ ...onSquare(), flags: { 'cat-at-inn': true } }, rat.needs));

  // 6. The naming, in the owner's words; no name, no choice.
  s = tapHotspot(s, 'cat-trusted').state;
  assert.equal(s.event?.id, 'old-cat-trusts');
  assert.equal(text(s), 'The cat looks in your eyes and blinks slowly. You can feel what it asks of you. >>Name me, human<<');
  assert.deepEqual(choices(s), ['Name it', 'Not yet']);
  assert.equal(openSlide(s)?.choices[0].asks, 'cat');
  const nameIndex = /** @type {number} */ (openSlide(s)?.choices[0].index);
  assert.equal(choose(s, nameIndex, { typed: '   ' }).state, s, 'nothing typed: refused');
  const named = choose(s, nameIndex, { typed: '  Smudge ' });
  assert.deepEqual(named.events, [{ type: 'event-named', id: 'cat', name: 'Smudge' }]);
  s = named.state;
  assert.equal(s.names.cat, 'Smudge');
  assert.match(text(s), /^"Smudge\." The cat blinks again/);

  // 7. Into the inn: the rat caught, the innkeeper gives in, the cat by the fire for good.
  s = pick(s, 'Open the door for Smudge').state;
  assert.match(text(s), /larder rat/);
  s = pick(s, 'Look at the innkeeper').state;
  assert.match(text(s), /"Fine\. It can have the hearth\. Not the stew\."/);
  const ended = pick(s, 'Thank you');
  s = ended.state;
  assert.equal(s.event, null);
  assert.equal(s.flags['cat-at-inn'], true);
  assert.equal(s.spot, 'inn');
  assert.ok(hotspotsHere(s).some((h) => h.id === 'cat-asleep'), 'asleep by the hearth');
  assert.equal(catOnSquare({ ...s, spot: 'square' }), undefined, 'gone from the square');
});

test('petting the old cat by the fire: only the first good petting of a day, from sunrise, gives Warm and Calm (D252)', () => {
  let s = onSquare();
  s = { ...s, spot: 'inn', flags: { ...s.flags, 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, names: { cat: 'Smudge' } };
  const okBefore = valuesFor(s).flat.reactionOk;

  s = tapHotspot(s, 'cat-asleep').state;
  assert.equal(s.event?.id, 'old-cat-hearth');
  assert.match(text(s), /^Smudge is asleep on the rug/);
  let out = pick(s, 'Pet Smudge');
  assert.equal(out.state.minigame?.game, 'cat-petting');
  assert.ok(typeof out.state.minigame?.seed === 'number', 'one seed rolled');
  out = finishMinigame(out.state, true);
  assert.match(text(out.state), /Warm and Calm/);
  s = pick(out.state, 'Get up quietly').state;
  const buff = s.buffs.find((b) => b.id === 'warm-and-calm');
  assert.equal(buff?.until, nextSunrise(s.time), 'for the rest of the day');
  assert.equal(valuesFor(s).flat.reactionOk, okBefore + 150, 'a wider strike window');
  assert.equal(s.timers['cat-petted'].time, nextSunrise(s.time));

  // Again the same day: for comfort only.
  const before = structuredClone(s.buffs);
  s = tapHotspot(s, 'cat-asleep').state;
  assert.match(text(s), /had its fuss today/);
  s = finishMinigame(pick(s, 'Pet Smudge').state, true).state;
  assert.doesNotMatch(text(s), /Warm and Calm/);
  s = pick(s, 'Get up quietly').state;
  assert.deepEqual(s.buffs, before, 'no second buff');

  // A visit that didn't fill the meter gives nothing; the next day, a good one gives it again.
  s = { ...s, time: nextSunrise(s.time) + 60, buffs: [] };
  s = finishMinigame(pick(tapHotspot(s, 'cat-asleep').state, 'Pet Smudge').state, false).state;
  assert.equal(text(s), 'You leave Smudge to its dreams.');
  s = pick(s, 'Get up quietly').state;
  assert.deepEqual(s.buffs, []);
  s = finishMinigame(pick(tapHotspot(s, 'cat-asleep').state, 'Pet Smudge').state, true).state;
  s = pick(s, 'Get up quietly').state;
  assert.ok(s.buffs.some((b) => b.id === 'warm-and-calm'));
});

// ---------- The petting minigame (D252) ----------

/**
 * Scritches on the pose's first scritch spot for so many seconds, as the prototype's page would play them: a step
 * of 1/120 s at a time, the finger going back and forth 3 pixels every 0.05 s.
 * @param {import('../src/engine/cat-petting.js').CatRun} run @param {number} seconds
 */
function scritch(run, seconds) {
  const spot = POSES[run.pose].spots.find((x) => x.kind === 'scritch');
  assert.ok(spot && spot.kind === 'scritch');
  const [cx, cy] = spot.e;
  run = catPress(run, { x: cx, y: cy });
  for (let i = 0; i < seconds * 120; i++) {
    run = catStep(run, 1 / 120);
    if (i % 6 === 5) run = catMove(run, { x: cx + (Math.floor(i / 6) % 2 ? 3 : -3), y: cy }, true);
  }
  return run;
}

test('cat-petting: a seed picks the pose, nothing moves before a touch, the same touches play the same run', () => {
  const poses = new Set();
  for (let seed = 1; seed <= 200; seed++) poses.add(catStart(seed).pose);
  assert.deepEqual([...poses].sort(), [0, 1, 2, 3], 'all four poses come up');
  const run = catStart(7);
  assert.equal(catPetting.status(run), 'waiting');
  assert.deepEqual(catStep(run, 1), run, 'nothing moves before the first touch');
  const a = scritch(catStart(7), 5);
  const b = scritch(catStart(7), 5);
  assert.deepEqual(a, b);
  assert.equal(catPetting.status(a), 'playing');
});

test('cat-petting: it never ends by itself; leaving after about 20 s of good petting wins, before it loses', () => {
  let run = scritch(catStart(3), 10);
  assert.equal(run.buffed, false);
  assert.equal(catPetting.status(run), 'playing');
  assert.equal(catPetting.status(catLeave(run)), 'lost', 'left before the meter filled: no buff');
  run = scritch(run, CAT_PETTING.fill - 10 + 2);
  assert.equal(run.buffed, true, `meter ${run.meter}`);
  assert.equal(catPetting.status(run), 'playing', 'petting carries on after the buff');
  assert.equal(catPetting.status(catLeave(run)), 'won');

  // Touching nothing fills nothing; left alone, Z z z.
  let idle = catPress(catStart(3), { x: 1, y: 1 });
  for (let i = 0; i < 120 * 30; i++) idle = catStep(idle, 1 / 120);
  assert.equal(idle.meter, 0);
  idle = catPetting.release(idle);
  let zzz = false;
  for (let i = 0; i < 120 * 6; i++) {
    idle = catStep(idle, 1 / 120);
    zzz ||= idle.fx.some((f) => f.kind === 'zzz');
  }
  assert.ok(zzz, 'Z z z');
});

test('cat-petting: the hearth is lit for night at night and in the evening, for day the rest, dawn too', () => {
  for (let h = 0; h < 24; h++) {
    const minutes = 40 * DAY + h * 60;
    const part = clock(minutes).partOfDay;
    assert.equal(catLighting({ time: minutes }), part === 'night' || part === 'evening' ? 'night' : 'day', part);
  }
});
