// @ts-check
// Events (R10; D45, D84): the text format, requirements, choices and their
// effects, and what starts an event.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, cp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACEHOLDERS, parseEvent, parseText } from '../tools/event-text.mjs';
import { eventWords, sayEventText } from '../src/ui/event-words.js';
import { buildContent, eventText } from '../tools/content.mjs';
import { content } from '../src/generated/content.js';
import { METER_FIRES, afterCast, arrive, canStart, choose, meets, openSlide, startEvent, textNow, uselessJunk } from '../src/engine/events.js';
import { castLine, tick, travel } from '../src/engine/game.js';
import { SAVE_VERSION, deserialize, newGame } from '../src/engine/state.js';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { t } from '../src/strings.js';
import { hotspotsHere, tapHotspot } from '../src/engine/hotspots.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** @param {string} classId */
/** A new game whose welcome is behind it (R17.3), so arriving at the Lake starts nothing. */
const game = (classId = 'fish-fighter', seed = 1) => ({
  ...newGame({ seed, character: { name: 'Testek', gender: 'f', classId, stats: { fishingSkill: 3, fishFind: 5, treasureFind: 7 }, luck: 0, xp: 0 } }),
  eventsSeen: { welcome: 1 },
});

/** The choice texts on the open slide, in English. */
const choices = (/** @type {GameState} */ s) => openSlide(s)?.choices.map((c) => c.text.map((k) => t(k)).join(''));

/**
 * A made-up event, put into the content for one test.
 * @param {any} event
 * @param {() => void} body
 */
function withEvent(event, body) {
  content.events[event.id] = event;
  try {
    body();
  } finally {
    delete content.events[event.id];
  }
}

// ---------- The text format ----------

test('the frog reads as three slides, with a class requirement and Luck', async () => {
  const { event, errors } = parseEvent(await readFile(join(root, 'content/events/frog.md'), 'utf8'));
  assert.deepEqual(errors, []);
  assert.ok(event);
  assert.equal(event.id, 'frog');
  assert.equal(event.first, 'start');
  assert.equal(event.once, true);
  assert.equal(event.trigger, 'meter');
  assert.deepEqual(Object.keys(event.slides), ['start', 'observe', 'lunge']);
  const [observe, ignore, lunge] = event.slides.start.choices;
  assert.deepEqual(observe, { text: ['Observe it closely'], to: 'observe', needs: [], effects: [] });
  assert.equal(ignore.to, 'end');
  assert.deepEqual(lunge.needs, [{ kind: 'class', id: 'rogue-fisher' }]);
  assert.deepEqual(event.slides.observe.choices[0].effects, [{ kind: 'luck', add: 2 }]);
  assert.deepEqual(event.slides.lunge.choices[0].effects, [{ kind: 'luck', add: -1 }]);
  assert.deepEqual(event.slides.lunge.choices[0].text, ['Well, shit.']);
});

test('every word in the vocabulary reads', () => {
  const { event, errors } = parseEvent(`---
id: test
title: Test
trigger: needs
needs: caught roach 3
needs: no-flag met
---

## a
First paragraph,
still the first.

Second paragraph.

- Go -> b
  needs: level 2
  needs: luck 1
  needs: item bent-fork 2
  needs: flag x
  needs: season summer
  needs: time dawn
  gain: 50 xp
  gain: bent-fork
  lose: 3 bread-crumbs
  set: met
  clear: x

## b
The end.

- Bye -> end
`);
  assert.deepEqual(errors, []);
  assert.ok(event);
  assert.deepEqual(event.slides.a.text, ['First paragraph, still the first.\n\nSecond paragraph.']);
  assert.deepEqual(event.needs, [{ kind: 'caught', fish: 'roach', count: 3 }, { kind: 'no-flag', name: 'met' }]);
  const go = event.slides.a.choices[0];
  assert.deepEqual(go.needs, [
    { kind: 'level', at: 2 },
    { kind: 'luck', at: 1 },
    { kind: 'item', id: 'bent-fork', count: 2 },
    { kind: 'flag', name: 'x' },
    { kind: 'season', id: 'summer' },
    { kind: 'time', part: 'dawn' },
  ]);
  assert.deepEqual(go.effects, [
    { kind: 'xp', add: 50 },
    { kind: 'item', id: 'bent-fork', add: 1 },
    { kind: 'item', id: 'bread-crumbs', add: -3 },
    { kind: 'flag', name: 'met', set: true },
    { kind: 'flag', name: 'x', set: false },
  ]);
});

test('mistakes in an event are reported with their line', () => {
  const bad = parseEvent(`---
id: Bad Id
title: Bad
---
Loose text.
## a
Text.
- No arrow here
- Somewhere -> nowhere
  needs: wizardry 9
  gain: 2 sandwiches please
More text after the choices.
`);
  assert.equal(bad.event, null);
  const has = (/** @type {string} */ text) => bad.errors.some((e) => e.includes(text));
  assert.ok(has('needs an id'), 'id');
  assert.ok(has('line 5: text before the first slide'), 'loose text');
  assert.ok(has('line 8: a choice is'), 'no arrow');
  assert.ok(has('line 9: no slide "nowhere"'), 'unknown slide');
  assert.ok(has('line 10: no requirement "wizardry"'), 'unknown word');
  assert.ok(has('line 11: "gain" takes'), 'bad effect');
  assert.ok(has("line 12: a slide's text goes before its choices"), 'text after choices');
  assert.deepEqual(parseEvent('## a\nText').errors, ['the file must start with front matter between --- lines']);
});

test('npm run content checks what an event names', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rff-events-'));
  try {
    await cp(join(root, 'schemas'), join(dir, 'schemas'), { recursive: true });
    await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
    await writeFile(
      join(dir, 'content/events/broken.md'),
      '---\nid: broken\ntitle: Broken\n---\n## a\nText.\n- Hi -> end\n  needs: class bard\n  gain: golden-carp\n## b\nNobody comes here.\n- Bye -> end\n',
    );
    const built = await buildContent(dir);
    const has = (/** @type {string[]} */ list, /** @type {string} */ text) => list.some((e) => e.includes(text));
    assert.ok(has(built.errors, 'broken.md (a): no class "bard"'));
    assert.ok(has(built.errors, 'broken.md (a): no item "golden-carp"'));
    assert.ok(has(built.warnings, 'broken.md: nothing leads to slide "b"'));
    assert.ok(has(built.warnings, 'broken.md: nothing starts it'));
    assert.ok(has(built.warnings, 'broken.md (a): every choice has a requirement'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the frog's text is in the string table", () => {
  assert.deepEqual(content.events.frog.title, ['event.frog.title']);
  assert.equal(t(content.events.frog.title[0]), 'A froggy encounter');
  assert.equal(t(content.events.frog.slides.start.text[0]), 'You see a frog in the shallow water, just outside your reach.');
});

test('conditional text: needs, an otherwise, escapes, and mistakes (D88)', () => {
  assert.deepEqual(parseText('You stand on the shore. [precipitation 3+: Your clothes are getting wet.]'), [
    'You stand on the shore. ',
    { needs: [{ kind: 'weather', level: 'precipitation', min: 3, max: null }], text: 'Your clothes are getting wet.' },
  ]);
  assert.deepEqual(parseText('The water is [temperature 0-, season winter: frozen solid | cold and dark].'), [
    'The water is ',
    {
      needs: [{ kind: 'weather', level: 'temperature', min: null, max: 0 }, { kind: 'season', id: 'winter' }],
      text: 'frozen solid',
      otherwise: 'cold and dark',
    },
    '.',
  ]);
  assert.deepEqual(parseText('A \\[bracket\\] and [gender f: a lass: yes | a lad]'), [
    'A [bracket] and ',
    { needs: [{ kind: 'gender', gender: 'f' }], text: 'a lass: yes', otherwise: 'a lad' },
  ]);
  assert.match(String(parseText('[wind 3+ no colon]')), /needs requirements, a colon/);
  assert.match(String(parseText('[wind 3+: a [b: c]]')), /can't nest/);
  assert.match(String(parseText('[wind 3+: a')), /no "]"/);
  assert.match(String(parseText('a ] b')), /no "\[" before it/);
  assert.match(String(parseText('[wind 3+: a | b | c]')), /one "\|" at most/);
  assert.match(String(parseText('[weather rainy: a]')), /no requirement "weather"/);
});

test('npm run content gives each part its key and checks placeholders and conditions', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rff-text-'));
  try {
    await cp(join(root, 'schemas'), join(dir, 'schemas'), { recursive: true });
    await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
    await writeFile(
      join(dir, 'content/events/shore.md'),
      "---\nid: shore\ntitle: The shore, {Season}\n---\n## a\nHello, {name}. [gender f: Ma'am. | Sir.] {nmae}\n- Hi [class wizzard: mage] -> end\n",
    );
    const built = await buildContent(dir);
    const has = (/** @type {string} */ text) => built.errors.some((e) => e.includes(text));
    assert.ok(has('shore.md (a): no placeholder {nmae}'), built.errors.join('\n'));
    assert.ok(has('shore.md (a): no class "wizzard"'));
    const parsed = parseEvent("---\nid: shore\ntitle: The shore, {Season}\n---\n## a\nHello, {name}. [gender f: Ma'am. | Sir.] Bye.\n- Hi -> end\n");
    assert.ok(parsed.event);
    const strings = /** @type {Record<string, string>} */ ({});
    const copy = structuredClone(parsed.event);
    eventText(copy, strings);
    assert.deepEqual(copy.slides.a.text, [
      'event.shore.a.text.0',
      { needs: [{ kind: 'gender', gender: 'f' }], text: 'event.shore.a.text.1', otherwise: 'event.shore.a.text.1.else' },
      'event.shore.a.text.2',
    ]);
    assert.equal(strings['event.shore.a.text.1.else'], 'Sir.');
    assert.deepEqual(copy.title, ['event.shore.title']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('event text put together: placeholders filled, conditions chosen, spaces tidied (D88)', () => {
  const base = game('rogue-fisher');
  const s = { ...base, character: { ...base.character, name: 'Wanda', gender: /** @type {const} */ ('f') } };
  const words = eventWords(s);
  for (const name of Object.keys(PLACEHOLDERS)) assert.ok(name in words, `{${name}} is filled`);
  assert.equal(words.class, 'Rogue Fisherwoman');
  assert.equal(words.location, 'the Lake');
  assert.equal(words.Location, 'The Lake');
  assert.match(String(words.season), /^[a-z]/);
  assert.match(String(words.Season), /^[A-Z]/);
  // Plain text in place of string keys: t() hands back a key it doesn't know as it is.
  const parts = /** @type {any} */ (parseText("Hello, {name} the {class}. [gender m: Sir! | Ma'am!] [wind 9+: It howls.] It is {season}."));
  assert.equal(sayEventText(textNow(s, parts), words), `Hello, Wanda the Rogue Fisherwoman. Ma'am! It is ${words.season}.`);
  assert.equal(sayEventText(['The water is ', '', '.'], {}), 'The water is.');
  assert.equal(sayEventText(['One.\n\n', '', '\n\nTwo.'], {}), 'One.\n\nTwo.');
});

// ---------- Playing an event ----------

test('an event happens once unless it says "once: false"; a key given twice is a mistake (D87)', () => {
  const head = (/** @type {string} */ extra) => `---\nid: x\ntitle: X\n${extra}---\n## a\nText.\n- Bye -> end\n`;
  assert.equal(parseEvent(head('')).event?.once, true);
  assert.equal(parseEvent(head('once: false\n')).event?.once, false);
  assert.ok(parseEvent(head('trigger: item\ntrigger: needs\n')).errors.some((e) => e.includes('"trigger" twice')));
});

test('weather requirements: exactly, at least, at most, between', () => {
  const { event, errors } = parseEvent(
    '---\nid: x\ntitle: X\nneeds: wind 3+\nneeds: temperature 0-\nneeds: precipitation 2..4\nneeds: clouds 5\n---\n## a\nText.\n- Bye -> end\n',
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(event?.needs, [
    { kind: 'weather', level: 'wind', min: 3, max: null },
    { kind: 'weather', level: 'temperature', min: null, max: 0 },
    { kind: 'weather', level: 'precipitation', min: 2, max: 4 },
    { kind: 'weather', level: 'clouds', min: 5, max: 5 },
  ]);
  assert.ok(parseEvent('---\nid: x\ntitle: X\nneeds: wind strong\n---\n## a\nText.\n- Bye -> end\n').errors.some((e) => e.includes('"wind" takes an amount')));
  const s = { ...game(), weather: { ...game().weather, wind: 4, temperature: -2, precipitation: 3, clouds: 5 } };
  for (const need of /** @type {any[]} */ (event?.needs)) assert.ok(meets(s, need), JSON.stringify(need));
  assert.ok(!meets({ ...s, weather: { ...s.weather, wind: 2 } }, /** @type {any} */ (event?.needs[0])));
  assert.ok(!meets({ ...s, weather: { ...s.weather, precipitation: 5 } }, /** @type {any} */ (event?.needs[2])));
});

test('the frog: a rogue may lunge, others only observe or ignore it (§C.6)', () => {
  const fighter = startEvent(game('fish-fighter'), 'frog');
  assert.deepEqual(choices(fighter), ['Observe it closely', 'Ignore it']);
  const rogue = startEvent(game('rogue-fisher'), 'frog');
  assert.deepEqual(choices(rogue), ['Observe it closely', 'Ignore it', 'Attempt to catch the frog']);

  // Observe: +2 Luck, hidden, so nothing for the log.
  let s = choose(fighter, 0).state;
  assert.deepEqual(openSlide(s)?.text, ['event.frog.observe.text']);
  assert.equal(s.character.luck, 0);
  const end = choose(s, 0);
  assert.equal(end.state.character.luck, 2);
  assert.equal(end.state.event, null);
  assert.deepEqual(end.events.map((e) => e.type), ['event-ended']);

  // The lunge: −1 Luck.
  s = choose(rogue, 2).state;
  s = choose(s, 0).state;
  assert.equal(s.character.luck, -1);

  // A fighter can't take the rogue's choice by its index either.
  assert.equal(choose(fighter, 2).state, fighter);
  // Ignore it: nothing changes but the event ending.
  assert.equal(choose(fighter, 1).state.character.luck, 0);
});

test('the frog happens once', () => {
  const s = choose(startEvent(game(), 'frog'), 1).state;
  assert.equal(s.eventsSeen.frog, 1);
  assert.equal(canStart(s, 'frog'), false);
  assert.equal(canStart(game(), 'frog'), true);
});

test('effects: items in and out of the bags, XP with a level-up, flags', () => {
  withEvent(
    {
      id: 'test-gifts',
      title: 'x',
      once: false,
      trigger: 'meter',
      needs: [],
      first: 'a',
      slides: {
        a: {
          text: 'x',
          choices: [
            {
              text: 'x',
              to: 'end',
              needs: [{ kind: 'item', id: 'bent-fork', count: 1 }],
              effects: [
                { kind: 'item', id: 'bent-fork', add: -5 },
                { kind: 'item', id: 'iron-key', add: 2 },
                { kind: 'xp', add: 500 },
                { kind: 'flag', name: 'gifted', set: true },
                { kind: 'flag', name: 'old', set: false },
              ],
            },
          ],
        },
      },
    },
    () => {
      const before = { ...startEvent(game(), 'test-gifts'), flags: { old: true } };
      assert.deepEqual(openSlide(before)?.choices, [], 'no bent fork, no choice');
      const s = { ...before, bags: [{ id: 'bent-fork', count: 2 }] };
      const out = choose(s, 0);
      assert.deepEqual(out.state.bags, [{ id: 'iron-key', count: 2 }], 'only the two forks there were are taken');
      assert.equal(out.state.found['iron-key'], 2);
      assert.equal(out.state.character.xp, 500);
      assert.deepEqual(out.state.flags, { gifted: true });
      assert.deepEqual(
        out.events.map((e) => e.type),
        ['event-lost', 'event-gained', 'event-xp', 'level-up', 'perk', 'perk-owed', 'event-ended'],
      );
      assert.equal(out.events[0].count, 2);
      // A level-up from an event is a level-up like any other (D96): the
      // class's level-1 ability given, the choices after it owed.
      assert.ok(out.state.character.perks[1], 'the level-1 ability');
    },
  );
});

// ---------- What starts an event ----------

test('an event can start on arriving: a new game arrives at its location (D89)', () => {
  // The welcome (R17.3): its background, then off to fish.
  const s = { ...game(), eventsSeen: {} };
  assert.deepEqual(arrive(s), [{ type: 'event-started', event: 'welcome' }]);
  assert.deepEqual(s.event, { id: 'welcome', slide: 'start' }, 'open from the start');
  const after = choose(choose(s, 0).state, 0).state;
  assert.equal(after.flags['background-coast'], true);
  const again = structuredClone(after);
  assert.deepEqual(arrive(again), [], 'once: the first arrival only');
  const elsewhere = structuredClone({ ...game(), event: null, eventsSeen: {}, location: 'river' });
  assert.deepEqual(arrive(elsewhere), [], 'not at another location');
});

test('location and spot requirements, and an empty gain line', () => {
  const s = { ...game(), spot: 'reeds' };
  assert.ok(meets(s, { kind: 'location', id: 'lake' }));
  assert.ok(!meets(s, { kind: 'location', id: 'river' }));
  assert.ok(meets(s, { kind: 'spot', id: 'reeds' }));
  assert.ok(parseEvent('---\nid: x\ntitle: X\n---\n## a\nT.\n- Hi -> end\n  gain:\n').errors.some((e) => e.includes('"gain" needs something to gain')));
});

test('the event meter: a d20 per cast, +5 for an empty hook, fires above 100 at the Lake', () => {
  const dice = diceFor(createRng(5));
  // The reedy shore's own draw (the escaped prisoner, 8.18) seen, to leave the Lake's frog.
  const s = structuredClone({ ...game(), eventsSeen: { welcome: 1, 'escaped-prisoner': 1 } });
  afterCast(s, dice, {});
  assert.ok(s.eventMeter >= 1 && s.eventMeter <= 20);
  const before = s.eventMeter;
  afterCast(s, dice, { empty: true });
  assert.ok(s.eventMeter >= before + 6 && s.eventMeter <= before + 25);

  s.eventMeter = METER_FIRES;
  const events = afterCast(s, dice, {});
  assert.deepEqual(events, [{ type: 'event-started', event: 'frog' }]);
  assert.equal(s.eventMeter, 0);
  assert.deepEqual(s.event, { id: 'frog', slide: 'start' });

  // Once the frog has been seen, a full meter finds nothing at the Lake.
  const after = structuredClone(choose(s, 1).state);
  after.eventMeter = METER_FIRES;
  assert.deepEqual(afterCast(after, dice, {}), []);
  assert.equal(after.eventMeter, 0);
});

test('an event can start from an item fished up, or once its needs are met', () => {
  const event = (/** @type {string} */ id, /** @type {string} */ trigger, /** @type {any[]} */ needs) => ({
    id, title: 'x', once: true, trigger, needs, first: 'a', slides: { a: { text: 'x', choices: [{ text: 'x', to: 'end', needs: [], effects: [] }] } },
  });
  const dice = diceFor(createRng(6));
  withEvent(event('test-key', 'item', []), () => {
    content.items['iron-key'].event = 'test-key';
    try {
      const s = structuredClone(game());
      assert.deepEqual(afterCast(s, dice, { found: 'iron-key' }), [{ type: 'event-started', event: 'test-key' }]);
    } finally {
      delete content.items['iron-key'].event;
    }
  });
  withEvent(event('test-roach', 'needs', [{ kind: 'caught', fish: 'roach', count: 3 }]), () => {
    const s = structuredClone(game());
    assert.deepEqual(afterCast(s, dice, {}), []);
    s.book.fish.roach = { caught: 3, totalSize: 30, smallest: /** @type {any} */ (null), largest: /** @type {any} */ (null), mostTries: 0 };
    assert.deepEqual(afterCast(s, dice, {}), [{ type: 'event-started', event: 'test-roach' }]);
  });
});

test('no cast goes out while an event is open; the meter fills through a whole cast', () => {
  const s = startEvent(game(), 'frog');
  const out = castLine(s, 0);
  assert.equal(out.state, s);
  assert.equal(out.cast.phase, 'idle');

  const fresh = game();
  const cast = castLine(fresh, 0);
  const done = tick(cast.state, cast.cast, cast.cast.biteAt + cast.cast.timing.lateMs + 1);
  assert.ok(done.state.eventMeter > 0);
});

test('a version 3 save gets an event meter, no open event, and an events stream', () => {
  const { eventMeter, event, eventsSeen, ...v3 } = game();
  const { events, ...streams } = v3.streams;
  const migrated = deserialize(JSON.stringify({ ...v3, version: 3, streams }));
  assert.equal(migrated.eventMeter, 0);
  assert.equal(migrated.event, null);
  assert.deepEqual(migrated.eventsSeen, { welcome: 1 }, 'none seen, and the welcome behind it (v12)');
  assert.equal(typeof migrated.streams.events, 'number');
});

// ---------- Counters, fish, visitors, holding the player, trading junk (7.6-7.10) ----------

/**
 * An event from its text, for one test.
 * @param {string} text
 */
function eventFrom(text) {
  const { event, errors } = parseEvent(text);
  assert.deepEqual(errors, []);
  return /** @type {any} */ (event);
}

test('the new words read, and mistakes in them are reported', () => {
  const event = eventFrom(`---
id: test-words
title: x
again: 3 days
needs: count cat-trust 5+
needs: fish roach 3
---

## a
x {#cat-trust}

- x -> end
  add: cat-trust -2
  lose: 3 fish roach
  lose: rarest fish
  lose: fish
  go: river upper-river
  lock:
  unlock:
  trade: junk junk-collector
`);
  assert.deepEqual(event.again, { days: 3 });
  assert.equal(event.once, false, '"again" brings it back');
  assert.deepEqual(event.needs, [
    { kind: 'count', name: 'cat-trust', min: 5, max: null },
    { kind: 'fish', species: 'roach', count: 3 },
  ]);
  assert.deepEqual(event.slides.a.choices[0].effects, [
    { kind: 'count', name: 'cat-trust', add: -2 },
    { kind: 'fish', which: 'species', species: 'roach', count: 3 },
    { kind: 'fish', which: 'rarest', species: null, count: 1 },
    { kind: 'fish', which: 'any', species: null, count: 1 },
    { kind: 'go', location: 'river', spot: 'upper-river' },
    { kind: 'lock', set: true },
    { kind: 'lock', set: false },
    { kind: 'trade', what: 'junk', table: 'junk-collector' },
  ]);
  const bad = (/** @type {string} */ front, /** @type {string} */ line) =>
    parseEvent(`---\nid: x\ntitle: x\n${front}---\n\n## a\nx\n\n- x -> end\n  ${line}\n`).errors.join(' ');
  assert.match(bad('again: soon\n', 'set: a'), /"again" is a number of casts or days/);
  assert.match(bad('again: 3 casts\nonce: true\n', 'set: a'), /can't be "once: true"/);
  assert.match(bad('', 'add: cat-trust'), /"add" takes a counter name and a number/);
  assert.match(bad('', 'gain: fish'), /only be lost/);
  assert.match(bad('', 'lock: here'), /takes nothing/);
  assert.match(bad('', 'trade: fish x'), /"trade" takes "junk"/);
  assert.match(bad('', 'needs: count cat-trust'), /"count" takes a counter name and an amount/);
});

test('counters go up and down, are checked, and show in text (7.7)', () => {
  withEvent(eventFrom(`---\nid: test-cat\ntitle: x\nonce: false\n---\n\n## a\nTrust: {#cat-trust} of 5.\n\n- Feed -> end\n  add: cat-trust 2\n- Shoo -> end\n  add: cat-trust -1\n- Pet -> end\n  needs: count cat-trust 3+\n`), () => {
    let s = startEvent(game(), 'test-cat');
    assert.equal(openSlide(s)?.choices.length, 2, 'Pet needs trust 3');
    assert.equal(sayEventText(openSlide(s)?.text ?? [], eventWords(s), s.flags), 'Trust: 0 of 5.');
    s = startEvent(choose(s, 0).state, 'test-cat');
    s = startEvent(choose(s, 0).state, 'test-cat');
    assert.equal(s.flags['cat-trust'], 4);
    assert.equal(openSlide(s)?.choices.length, 3);
    assert.equal(sayEventText(openSlide(s)?.text ?? [], eventWords(s), s.flags), 'Trust: 4 of 5.');
    s = choose(s, 1).state;
    assert.equal(s.flags['cat-trust'], 3);
  });
});

test('events take fish from the bucket: the least valuable, a species, the rarest (7.8)', () => {
  const fish = (/** @type {string} */ species, /** @type {number} */ size, /** @type {string} */ rarity) => ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity });
  const roach = fish('roach', 20, 'common');
  const smallRoach = fish('roach', 12, 'common');
  const pike = fish('northern-pike', 80, 'rare');
  const perch = fish('perch', 15, 'poor');
  withEvent(eventFrom(`---\nid: test-take\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- any -> end\n  lose: fish\n- roach -> end\n  needs: fish roach 3\n  lose: 3 fish roach\n- rarest -> end\n  lose: rarest fish\n`), () => {
    const base = { ...startEvent(game(), 'test-take'), bucket: [{ fish: roach, count: 2 }, { fish: smallRoach, count: 1 }, { fish: pike, count: 1 }, { fish: perch, count: 1 }] };
    const any = choose(base, 0);
    assert.deepEqual(any.events[0], { type: 'event-lost-fish', fish: perch, count: 1 }, 'the poor one');
    const species = choose(base, 1);
    assert.deepEqual(species.events.filter((e) => e.type === 'event-lost-fish'), [
      { type: 'event-lost-fish', fish: smallRoach, count: 1 },
      { type: 'event-lost-fish', fish: roach, count: 2 },
    ]);
    assert.deepEqual(species.state.bucket.map((b) => b.fish.species), ['northern-pike', 'perch']);
    assert.deepEqual(choose(base, 2).events[0], { type: 'event-lost-fish', fish: pike, count: 1 });
    const fewer = { ...base, bucket: [{ fish: roach, count: 2 }] };
    assert.equal(openSlide(fewer)?.choices.length, 2, 'not 3 roach: the hand-in is hidden');
  });
});

test('a visitor comes back only after so many casts or days (7.10)', () => {
  for (const again of ['again: 5 casts', 'again: 2 days']) {
    withEvent(eventFrom(`---\nid: test-visitor\ntitle: x\n${again}\n---\n\n## a\nx\n\n- Bye -> end\n`), () => {
      let s = game();
      assert.ok(canStart(s, 'test-visitor'));
      s = choose(startEvent(s, 'test-visitor'), 0).state;
      assert.ok(!canStart(s, 'test-visitor'), 'not straight away');
      const later = again.includes('casts') ? { ...s, book: { ...s.book, casts: s.book.casts + 5 } } : { ...s, time: s.time + 2 * 24 * 60 };
      assert.ok(canStart(later, 'test-visitor'), `${again}: back`);
    });
  }
});

test('an event can move the player and hold them there until another lets them go (7.6, R10.8)', () => {
  withEvent(eventFrom(`---\nid: test-portal\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- In -> end\n  go: river lower-river\n  lock:\n- Out -> end\n  unlock:\n`), () => {
    // The river is hidden until it is on the map (12.1): opened here.
    const s = { ...game(), places: { river: 'open' } };
    const moved = choose(startEvent(s, 'test-portal'), 0);
    assert.equal(moved.state.location, 'river');
    assert.equal(moved.state.spot, 'lower-river');
    assert.equal(moved.state.locked, 'river');
    assert.deepEqual(moved.events[0], { type: 'moved', location: 'river', spot: 'lower-river' });
    const stuck = travel(moved.state, 'lake', 'reedy-shore');
    assert.equal(stuck.error, 'locked');
    assert.equal(stuck.state, moved.state);
    assert.equal(travel(moved.state, 'river', 'upper-river').state.spot, 'upper-river', 'spots there are fine');
    assert.equal(travel(moved.state, 'lake', 'reedy-shore', { force: true }).state.location, 'lake', 'the bench may');
    const freed = choose(startEvent(moved.state, 'test-portal'), 1).state;
    assert.equal(freed.locked, null);
    assert.equal(travel(freed, 'lake', 'reedy-shore').state.location, 'lake');
  });
});

test('trading junk: every useless piece goes, the reward by their total value (7.9)', () => {
  withEvent(eventFrom(`---\nid: test-collector\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- Trade -> end\n  trade: junk junk-collector\n`), () => {
    const s = { ...startEvent(game(), 'test-collector'), bags: [{ id: 'bent-fork', count: 2 }, { id: 'dwarven-stein', count: 3 }, { id: 'willow-rod', count: 1 }, { id: 'worms', count: 1 }, { id: 'mage-tower-map-1', count: 1 }] };
    assert.ok(uselessJunk('bent-fork') && !uselessJunk('willow-rod') && !uselessJunk('worms'));
    assert.ok(!uselessJunk('mage-tower-map-1'), 'stuff, used for something, stays (D112)');
    const out = choose(s, 0);
    // 2 × 1 + 3 × 5 = 17: the 15 tier, a straw hat or a horsehair line.
    const gained = out.events.find((e) => e.type === 'event-gained');
    assert.ok(['straw-hat', 'horsehair-line'].includes(gained?.item), gained?.item);
    assert.ok(!out.state.bags.some((b) => b.id === 'bent-fork' || b.id === 'dwarven-stein'));
    assert.ok(['willow-rod', 'worms', 'mage-tower-map-1'].every((id) => out.state.bags.some((b) => b.id === id)), 'the rest stays');
    assert.notEqual(out.state.streams.events, s.streams.events, 'the reward from the events stream');
    const nothing = choose({ ...s, bags: [{ id: 'worms', count: 1 }] }, 0);
    assert.deepEqual(nothing.events.filter((e) => e.type !== 'event-ended'), [], 'no junk, no trade');
  });
});

test('a version 7 save gets visitors and no hold', () => {
  const { eventsLast, locked, ...v7 } = game();
  const migrated = deserialize(JSON.stringify({ ...v7, version: 7 }));
  assert.deepEqual(migrated.eventsLast, {});
  assert.equal(migrated.locked, null);
});

test('the placeholder quest chain: a bottle, a hand-in at the river, a package (7.4)', () => {
  const roach = { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' };
  const dice = diceFor(createRng(1));
  // The river is hidden until it is on the map (12.1): opened here.
  let s = { ...game(), places: { river: 'open' } };
  // Fishing up the bottle starts the first event.
  s = { ...s, bags: [{ id: 'message-in-a-bottle', count: 1 }] };
  assert.deepEqual(afterCast(s, dice, { found: 'message-in-a-bottle' }), [{ type: 'event-started', event: 'quest-bottle' }]);
  s = choose(s, 0).state;
  assert.equal(s.flags['bottle-quest'], true);
  // At the lower river, the stranger; without three roach only "Not yet".
  let there = travel(s, 'river', 'lower-river');
  assert.equal(there.state.event?.id, 'quest-bottle-river');
  assert.equal(openSlide(there.state)?.choices.length, 1);
  s = choose(there.state, 1).state;
  s = { ...travel(s, 'lake', 'reedy-shore').state, bucket: [{ fish: roach, count: 4 }] };
  there = travel(s, 'river', 'lower-river');
  s = choose(there.state, 0).state;
  assert.equal(s.bucket[0].count, 1, 'three roach handed in');
  s = choose(s, 0).state;
  assert.equal(s.event, null);
  // The next cast's end brings the package.
  assert.deepEqual(afterCast(s, dice, {}), [{ type: 'event-started', event: 'quest-bottle-reward' }]);
  s = choose(s, 0).state;
  assert.ok(s.bags.some((b) => b.id === 'horsehair-line'));
  assert.equal(s.flags['bottle-done'], true);
  assert.equal(travel(travel(s, 'lake', 'reedy-shore').state, 'river', 'lower-river').state.event, null, 'the stranger is gone');
});

test('sets: pieces in the bags are counted, all of them handed in at once (8.7)', async () => {
  const { setPieces } = await import('../src/engine/events.js');
  const pieces = setPieces('old-lorebook');
  assert.deepEqual(pieces, ['lorebook-page-1', 'lorebook-page-2', 'lorebook-page-3']);
  let s = { ...game(), bags: [{ id: 'lorebook-page-1', count: 1 }, { id: 'bent-fork', count: 1 }] };
  assert.ok(meets(s, { kind: 'set', set: 'old-lorebook', count: 1 }));
  assert.ok(!meets(s, { kind: 'set', set: 'old-lorebook', count: 'all' }));
  assert.ok(canStart(s, 'the-scholar'), 'the scholar turns up once a page is held');
  s = startEvent(s, 'the-scholar');
  assert.equal(openSlide(s)?.choices.length, 1, 'only "Not yet" without every page');
  s = choose(s, 0).state;
  assert.ok(!canStart(s, 'the-scholar'), 'and comes back only after a while');
  s = { ...s, bags: [...s.bags, { id: 'lorebook-page-2', count: 1 }, { id: 'lorebook-page-3', count: 1 }] };
  s = startEvent(s, 'the-scholar');
  const out = choose(s, 0);
  assert.deepEqual(out.events.filter((e) => e.type === 'event-lost').map((e) => e.item), pieces);
  assert.deepEqual(out.state.bags.map((b) => b.id).sort(), ['bent-fork', 'worms']);
  assert.equal(out.state.flags['lorebook-given'], true);
});

// ---------- Rolls, timers, losing a share or by kind, loot tables, places that come and go (8.17) ----------

test('the 8.17 words read, and mistakes in them are reported', async () => {
  const { DIE_WORDS, RARITY_WORDS } = await import('../tools/event-text.mjs');
  const { EVENT_DICE } = await import('../src/engine/events.js');
  const { RARITIES } = await import('../src/engine/fish.js');
  assert.deepEqual(DIE_WORDS, Object.keys(EVENT_DICE), 'the parser and the engine know the same dice');
  assert.deepEqual(RARITY_WORDS, RARITIES, 'and the same rarities');
  const event = eventFrom(`---
id: test-words-2
title: x
needs: fish epic 3
needs: timer-done guard
needs: timer bird-away
---

## a
x

- x -> b
  roll: d20 + luck 14+ else end
  timer: guard d6+3 casts while here
  timer: bird-away d6 days
  timer: nap 5 casts
  lose: half fish
  lose: 3 fish epic
  gain: table goblin-gear
  clear: guard
- y -> end
  roll: 2d6 - 1 7+ else b

## b
y

- z -> end
`);
  assert.deepEqual(event.needs, [
    { kind: 'fish', species: null, rarity: 'epic', count: 3 },
    { kind: 'timer-done', name: 'guard' },
    { kind: 'timer', name: 'bird-away' },
  ]);
  assert.deepEqual(event.slides.a.choices[0].effects, [
    { kind: 'roll', die: 'd20', luck: true, add: 0, target: 14, else: 'end' },
    { kind: 'timer', name: 'guard', die: 'd6', add: 3, unit: 'casts', here: true },
    { kind: 'timer', name: 'bird-away', die: 'd6', add: 0, unit: 'days', here: false },
    { kind: 'timer', name: 'nap', die: null, add: 5, unit: 'casts', here: false },
    { kind: 'fish', which: 'half', species: null, count: 0 },
    { kind: 'fish', which: 'rarity', species: null, rarity: 'epic', count: 3 },
    { kind: 'table', table: 'goblin-gear' },
    { kind: 'flag', name: 'guard', set: false },
  ]);
  assert.deepEqual(event.slides.a.choices[1].effects, [{ kind: 'roll', die: '2d6', luck: false, add: -1, target: 7, else: 'b' }]);
  const bad = (/** @type {string} */ lines) => parseEvent(`---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  ${lines}\n`).errors.join(' ');
  assert.match(bad('roll: d7 14+ else end'), /"roll" takes a die/);
  assert.match(bad('roll: d20 14 else end'), /"roll" takes a die/, 'the target says "or more"');
  assert.match(bad('roll: d20 - luck 14+ else end'), /"roll" takes a die/);
  assert.match(bad('roll: d20 14+ else nowhere'), /no slide "nowhere"/);
  assert.match(bad('roll: d20 14+ else end\n  roll: d6 3+ else end'), /one "roll" per choice/);
  assert.match(bad('timer: guard soon'), /"timer" takes a name/);
  assert.match(bad('timer: guard 0 casts'), /"timer" takes a name/);
  assert.match(bad('timer: guard d6 weeks'), /"timer" takes a name/);
  assert.match(bad('gain: half fish'), /can only be lost/);
  assert.match(bad('lose: table goblin-gear'), /can only be gained/);
  assert.match(bad('needs: timer'), /"timer" takes one timer name/);
});

test('npm run content checks a loot table, a gain from it, and a spot that comes and goes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rff-events-'));
  try {
    await cp(join(root, 'schemas'), join(dir, 'schemas'), { recursive: true });
    await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
    await writeFile(join(dir, 'content/tables/test-loot.json'), JSON.stringify({ id: 'test-loot', kind: 'loot', rewards: [{ id: 'worms', weight: 1, min: 3 }, { id: 'no-such-thing', weight: 1 }] }));
    await writeFile(join(dir, 'content/events/broken.md'), '---\nid: broken\ntitle: Broken\ntrigger: needs\nneeds: flag x\n---\n## a\nText.\n- Hi -> end\n  gain: table junk-collector\n  roll: d20 14+ else b\n## b\nAfter a miss.\n- Bye -> end\n');
    const town = JSON.parse(await readFile(join(dir, 'content/locations/town.json'), 'utf8'));
    town.spots.push({ id: 'fence', name: 'the fence', needs: ['flag bird-waiting', 'colour blue'] });
    await writeFile(join(dir, 'content/locations/town.json'), JSON.stringify(town));
    const built = await buildContent(dir);
    const has = (/** @type {string[]} */ list, /** @type {string} */ text) => list.some((e) => e.includes(text));
    assert.ok(has(built.errors, 'test-loot.json: "worms" has a "min"'), built.errors.join('\n'));
    assert.ok(has(built.errors, 'test-loot.json: no item "no-such-thing"'));
    assert.ok(has(built.errors, 'broken.md (a): no loot table "junk-collector"'));
    assert.ok(!has(built.warnings, 'nothing leads to slide "b"'), 'a miss leads there');
    assert.ok(has(built.errors, 'town.json (fence): no requirement "colour"'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a choice rolls a die with Luck, and goes one way on a hit and another on a miss (D192)', () => {
  withEvent(eventFrom(`---\nid: test-roll\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- Stand -> win\n  add: tries 1\n  roll: d20 + luck 14+ else lose\n\n## win\nx\n\n- ok -> end\n\n## lose\nx\n\n- ok -> end\n`), () => {
    const at = (/** @type {number} */ luck) => {
      const s = startEvent(game(), 'test-roll');
      return { ...s, character: { ...s.character, luck } };
    };
    const hit = choose(at(20), 0);
    assert.equal(hit.state.event?.slide, 'win', 'Luck 20: a d20 + 20 always reaches 14');
    assert.equal(hit.state.flags.tries, 1, 'the other effects happen too');
    const roll = hit.events.find((e) => e.type === 'event-roll');
    assert.ok(roll && roll.die === 'd20' && roll.result >= 1 && roll.result <= 20 && roll.total === roll.result + 20 && roll.made, JSON.stringify(roll));
    assert.notEqual(hit.state.streams.events, at(20).streams.events, 'from the events stream');
    const miss = choose(at(-20), 0);
    assert.equal(miss.state.event?.slide, 'lose');
    assert.equal(miss.events.find((e) => e.type === 'event-roll')?.made, false);
    // The marimo's Luck counts (D150).
    const marimo = { ...at(12 - (content.rules.plants?.luck ?? 0)), bags: [{ id: 'marimo', count: 1 }] };
    const withMarimo = choose(marimo, 0).events.find((e) => e.type === 'event-roll');
    assert.equal(withMarimo?.total, withMarimo?.result + 12);
    // A reload on the slide rolls the same (D53).
    const s = at(0);
    const again = deserialize(JSON.stringify(s));
    assert.deepEqual(choose(again, 0).events, choose(s, 0).events);
    // Over many seeds, both ways come up with no Luck.
    const slides = new Set(Array.from({ length: 40 }, (_, i) => choose(startEvent(game('fish-fighter', i + 1), 'test-roll'), 0).state.event?.slide));
    assert.deepEqual([...slides].sort(), ['lose', 'win']);
  });
});

test('timers: rolled or fixed, in casts or days, checked by needs, cleared, and held to a spot (8.17)', () => {
  withEvent(
    eventFrom(`---\nid: test-timer\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- casts -> end\n  timer: nap 3 casts\n- days -> end\n  timer: bird-away d6 days\n- here -> end\n  timer: guard d6+3 casts while here\n- stop -> end\n  clear: bird-away\n`),
    () => {
      const s = startEvent(game(), 'test-timer');
      const nap = choose(s, 0).state;
      assert.deepEqual(nap.timers.nap, { casts: s.book.casts + 3 });
      assert.equal(nap.streams.events, s.streams.events, 'a fixed length draws nothing');
      const need = (/** @type {GameState} */ st, /** @type {'timer' | 'timer-done'} */ kind, /** @type {string} */ name) => meets(st, { kind, name });
      assert.ok(need(nap, 'timer', 'nap') && !need(nap, 'timer-done', 'nap'));
      const later = { ...nap, book: { ...nap.book, casts: nap.book.casts + 3 } };
      assert.ok(!need(later, 'timer', 'nap') && need(later, 'timer-done', 'nap'));
      assert.ok(!need(s, 'timer', 'nap') && !need(s, 'timer-done', 'nap'), 'never set: neither');

      const bird = choose(s, 1).state;
      const time = /** @type {number} */ (bird.timers['bird-away'].time);
      const days = (time - s.time) / (24 * 60);
      assert.ok(Number.isInteger(days) && days >= 1 && days <= 6, String(days));
      assert.notEqual(bird.streams.events, s.streams.events, 'a d6 from the events stream');
      assert.ok(need({ ...bird, time }, 'timer-done', 'bird-away'));
      const stopped = choose({ ...bird, event: s.event }, 3).state;
      assert.equal(stopped.timers['bird-away'], undefined, 'clear: stops it');

      const guard = choose(s, 2).state;
      const length = /** @type {number} */ (guard.timers.guard.casts) - s.book.casts;
      assert.ok(length >= 4 && length <= 9, String(length));
      assert.equal(guard.timers.guard.location, 'lake');
      assert.equal(guard.timers.guard.spot, 'reedy-shore');
      const elsewhere = travel(guard, 'lake', 'swamp', { force: true }).state;
      assert.equal(elsewhere.timers.guard, undefined, 'leaving the spot ends it');
      assert.equal(travel(elsewhere, 'lake', 'reedy-shore', { force: true }).state.timers.guard, undefined, 'and coming back does not bring it back');
    },
  );
});

test('a guard who only comes while the player stays: a timer while here and trigger: needs (8.17)', () => {
  const prisoner = eventFrom(`---\nid: test-prisoner\ntitle: x\n---\n\n## a\nx\n\n- Fish on -> end\n  timer: guard 2 casts while here\n`);
  const guard = eventFrom(`---\nid: test-guard\ntitle: x\ntrigger: needs\nneeds: spot reedy-shore\nneeds: timer-done guard\n---\n\n## a\nx\n\n- Say nothing -> end\n  clear: guard\n`);
  withEvent(prisoner, () =>
    withEvent(guard, () => {
      const dice = diceFor(createRng(5));
      const cast = (/** @type {GameState} */ s) => {
        const next = structuredClone({ ...s, book: { ...s.book, casts: s.book.casts + 1 } });
        return { state: next, events: afterCast(next, dice, {}) };
      };
      // The real guard (8.18) seen, so only the test's comes on the timer named guard.
      const seen = { ...game(), eventsSeen: { welcome: 1, 'prisoner-guard': 1 } };
      let s = choose(startEvent(seen, 'test-prisoner'), 0).state;
      let out = cast(s);
      assert.deepEqual(out.events, [], 'one cast: not yet');
      out = cast(out.state);
      assert.deepEqual(out.events, [{ type: 'event-started', event: 'test-guard' }], 'two casts: the guard comes');
      s = choose(out.state, 0).state;
      assert.equal(s.timers.guard, undefined);
      // Leaving before he comes: he never does.
      s = choose(startEvent(seen, 'test-prisoner'), 0).state;
      s = travel(s, 'lake', 'swamp', { force: true }).state;
      s = travel(s, 'lake', 'reedy-shore', { force: true }).state;
      out = cast(cast(cast(s).state).state);
      assert.deepEqual(out.events, []);
    }),
  );
});

test('losing half the bucket at random, and fish of exactly a rarity, least valuable first (8.17, 8.19)', () => {
  const fish = (/** @type {string} */ species, /** @type {number} */ size, /** @type {string} */ rarity) => ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity });
  const roach = fish('roach', 20, 'common');
  const pike = fish('northern-pike', 80, 'epic');
  const bigPike = fish('northern-pike', 95, 'epic');
  const carp = fish('golden-carp', 60, 'legendary');
  withEvent(eventFrom(`---\nid: test-share\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- half -> end\n  lose: half fish\n- epic -> end\n  needs: fish epic 2\n  lose: 3 fish epic\n`), () => {
    const base = { ...startEvent(game(), 'test-share'), bucket: [{ fish: roach, count: 2 }, { fish: pike, count: 1 }, { fish: bigPike, count: 1 }, { fish: carp, count: 1 }] };
    const half = choose(base, 0);
    const lost = half.events.filter((e) => e.type === 'event-lost-fish').reduce((n, e) => n + e.count, 0);
    assert.equal(lost, 3, 'five fish: three go');
    assert.equal(half.state.bucket.reduce((n, b) => n + b.count, 0), 2);
    assert.notEqual(half.state.streams.events, base.streams.events, 'picked from the events stream');
    // Different seeds pick different fish.
    const picks = new Set(
      Array.from({ length: 12 }, (_, i) => JSON.stringify(choose({ ...base, streams: { ...base.streams, events: i * 7919 + 1 } }, 0).state.bucket)),
    );
    assert.ok(picks.size > 1);
    assert.deepEqual(choose({ ...base, bucket: [{ fish: roach, count: 1 }] }, 0).state.bucket, [], 'one fish: rounded up, it goes');

    // `fish epic` means exactly epic (8.19): the legendary carp doesn't count, nor go.
    assert.ok(meets(base, { kind: 'fish', species: null, rarity: 'epic', count: 2 }), 'two epic');
    assert.ok(!meets(base, { kind: 'fish', species: null, rarity: 'epic', count: 3 }), 'a legendary fish is not an epic one');
    assert.ok(!meets(base, { kind: 'fish', species: null, rarity: 'rare', count: 1 }), 'nor is an epic one rare');
    const epic = choose(base, 1);
    assert.deepEqual(epic.events.filter((e) => e.type === 'event-lost-fish'), [
      { type: 'event-lost-fish', fish: pike, count: 1 },
      { type: 'event-lost-fish', fish: bigPike, count: 1 },
    ]);
    assert.deepEqual(epic.state.bucket, [{ fish: roach, count: 2 }, { fish: carp, count: 1 }], 'the common ones and the legendary stay');
    assert.equal(openSlide({ ...base, bucket: [{ fish: pike, count: 1 }, { fish: carp, count: 3 }] })?.choices.length, 1, 'one epic: the hand-in is hidden');
  });
});

test('a reward from a loot table, picked by weight (8.17)', () => {
  content.tables['test-loot'] = { id: 'test-loot', kind: 'loot', rewards: [{ id: 'worms', weight: 1, count: 3 }, { id: 'willow-rod', weight: 1 }] };
  try {
    withEvent(eventFrom(`---\nid: test-loot\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- Open the bag -> end\n  gain: table test-loot\n`), () => {
      const s = startEvent(game(), 'test-loot');
      const out = choose(s, 0);
      const gained = out.events.find((e) => e.type === 'event-gained');
      assert.ok(gained && ((gained.item === 'worms' && gained.count === 3) || (gained.item === 'willow-rod' && gained.count === 1)), JSON.stringify(gained));
      assert.ok(out.state.bags.some((b) => b.id === gained?.item));
      assert.equal(out.state.found[gained?.item], gained?.count);
      assert.notEqual(out.state.streams.events, s.streams.events);
      const both = new Set(Array.from({ length: 20 }, (_, i) => choose({ ...s, streams: { ...s.streams, events: i * 104729 + 3 } }, 0).events[0]?.item));
      assert.deepEqual([...both].sort(), ['willow-rod', 'worms']);
    });
  } finally {
    delete content.tables['test-loot'];
  }
});

test('npm run content checks hotspots: what a tap does, where they are drawn, their needs (8.19, D194)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rff-hotspots-'));
  try {
    await cp(join(root, 'schemas'), join(dir, 'schemas'), { recursive: true });
    await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
    await writeFile(join(dir, 'content/events/test-untapped.md'), `---
id: test-untapped
title: x
trigger: tap
once: false
---
## a
x
- Bye -> end
`);
    const town = JSON.parse(await readFile(join(dir, 'content/locations/town.json'), 'utf8'));
    const box = { x: 10, y: 10, w: 10, h: 10, colour: '#000000' };
    town.hotspots.push(
      { id: 'meter-event', ...box, event: 'frog' },
      { id: 'nowhere', ...box, go: 'no-such-spot' },
      { id: 'both', ...box, event: 'fence', go: 'square' },
      { id: 'too-wide', ...box, x: 250 },
      { id: 'odd-need', ...box, needs: ['colour blue'] },
      { id: 'meter-event', ...box },
    );
    town.spots.find((/** @type {{ id: string }} */ s) => s.id === 'square').hotspots = [{ id: 'outside', ...box }];
    await writeFile(join(dir, 'content/locations/town.json'), JSON.stringify(town));
    const built = await buildContent(dir);
    const has = (/** @type {string[]} */ list, /** @type {string} */ text) => list.some((e) => e.includes(text));
    assert.ok(has(built.errors, '(meter-event): event "frog" needs "trigger: tap"'), built.errors.join(' | '));
    assert.ok(has(built.errors, '(nowhere): town has no spot "no-such-spot"'));
    assert.ok(has(built.errors, '(both): "event" or "go"'));
    assert.ok(has(built.errors, '(too-wide): the box goes past'));
    assert.ok(has(built.errors, '(odd-need): no requirement "colour"'));
    assert.ok(has(built.errors, 'two hotspots called "meter-event"'));
    assert.ok(has(built.errors, '(square): hotspots on a spot need "inside": true'));
    assert.ok(has(built.warnings, 'test-untapped.md: nothing starts it'));
    assert.ok(!has(built.warnings, 'the-inn.md: nothing starts it'), 'the innkeeper starts it');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a place that comes and goes: a spot with needs is there only while they are met (8.17)', async () => {
  const { spotKnown, mapMarks } = await import('../src/engine/knowledge.js');
  const lake = content.locations.lake;
  lake.spots.push({ id: 'test-fence', name: 'spot.lake.reedy-shore', map: { x: 10, y: 10 }, needs: [{ kind: 'flag', name: 'bird-waiting' }] });
  try {
    const s = game();
    assert.ok(!spotKnown(s, 'lake', 'test-fence'));
    assert.ok(!mapMarks(s).some((m) => m.spot === 'test-fence'));
    assert.equal(travel(s, 'lake', 'test-fence').error, 'unknownSpot');
    const waiting = { ...s, flags: { 'bird-waiting': true } };
    assert.ok(spotKnown(waiting, 'lake', 'test-fence'));
    assert.ok(mapMarks(waiting).some((m) => m.spot === 'test-fence'));
    assert.equal(travel(waiting, 'lake', 'test-fence').state.spot, 'test-fence');
  } finally {
    lake.spots.pop();
  }
});

test('a place that hides sends the player back where they came from, or else to town (8.19, D196)', () => {
  const lake = content.locations.lake;
  lake.spots.push({ id: 'test-fence', name: 'spot.lake.reedy-shore', map: { x: 10, y: 10 }, needs: [{ kind: 'flag', name: 'bird-waiting' }] });
  try {
    withEvent(eventFrom(`---
id: test-hide
title: x
once: false
---

## a
x

- The bird flies -> end
  clear: bird-waiting
- It stays -> end
`), () => {
      // Walked there from the swamp: travel keeps where they came from.
      const s = { ...game(), location: 'lake', spot: 'swamp', known: { 'lake:spot:swamp': 'found' }, flags: { 'bird-waiting': true } };
      const walked = travel(s, 'lake', 'test-fence').state;
      assert.deepEqual(walked.cameFrom, { location: 'lake', spot: 'swamp' });
      const there = startEvent(walked, 'test-hide');
      const stays = choose(there, 1);
      assert.equal(stays.state.spot, 'test-fence', 'still there while its needs are met');
      const gone = choose(there, 0);
      assert.deepEqual([gone.state.location, gone.state.spot], ['lake', 'swamp'], 'back where they came from');
      assert.deepEqual(gone.events.find((e) => e.type === 'place-hid'), { type: 'place-hid', location: 'lake', spot: 'test-fence', to: { location: 'lake', spot: 'swamp' } });
      assert.deepEqual(gone.state.cameFrom, { location: 'lake', spot: 'test-fence' });
      // Nowhere known to go back to: the town's first spot, once the town is open; before, where a new game starts.
      const nowhere = { ...there, cameFrom: null };
      const toTown = choose({ ...nowhere, places: { town: 'open' } }, 0);
      assert.deepEqual([toTown.state.location, toTown.state.spot], ['town', content.locations.town.spots[0].id], "the town's first spot");
      const start = content.rules['new-game'];
      assert.deepEqual([choose(nowhere, 0).state.location, choose(nowhere, 0).state.spot], [start.location, start.spot], 'the town not open yet');
      // Where they came from, gone too (a spot they no longer know of): to town.
      const stale = choose({ ...there, known: {}, places: { town: 'open' } }, 0);
      assert.equal(stale.state.location, 'town');
      // Elsewhere, nothing moves.
      const elsewhere = choose({ ...there, spot: lake.spots[0].id }, 0);
      assert.ok(!elsewhere.events.some((e) => e.type === 'place-hid'));
    });
    // A timer running out while fishing there: after the cast.
    const s = { ...game(), location: 'lake', spot: 'test-fence', timers: { 'bird-away': { casts: 0 } } };
    lake.spots[lake.spots.length - 1].needs = [{ kind: 'timer', name: 'bird-away' }];
    const after = structuredClone(s);
    const events = afterCast(after, diceFor(createRng(1)), {});
    assert.equal(after.spot, content.rules['new-game'].spot);
    assert.ok(events.some((e) => e.type === 'place-hid'));
  } finally {
    lake.spots.pop();
  }
});

test('a version 29 save has come from nowhere (D196)', () => {
  const s = game();
  const { cameFrom: _, ...old } = s;
  const migrated = deserialize(JSON.stringify({ ...old, version: 29 }));
  assert.equal(migrated.cameFrom, null);
  assert.equal(migrated.version, SAVE_VERSION);
});

test('a version 27 save gets no timers', () => {
  const { timers, ...v27 } = game();
  const migrated = deserialize(JSON.stringify({ ...v27, version: 27 }));
  assert.deepEqual(migrated.timers, {});
});

// ---------- 8.18: the bird, the prisoner, the bog ----------

/** A fish of a rarity, for the bucket. */
const fishOf = (/** @type {string} */ rarity, size = 50) => ({ species: 'northern-pike', subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity });

/** The words on the open slide, filled in. */
const slideText = (/** @type {GameState} */ s) => {
  const slide = openSlide(s);
  return slide ? sayEventText(textNow(s, slide.text), eventWords(s), s.flags) : '';
};

/** A cast at the water that doesn't fill the meter: the casts count, and needs-events start. */
const castOnce = (/** @type {GameState} */ s) => {
  const next = structuredClone({ ...s, book: { ...s.book, casts: s.book.casts + 1 } });
  return { state: next, events: afterCast(next, diceFor(createRng(next.book.casts)), { fill: 0 }) };
};

test('the mechanical bird: it comes at level 4, takes its order bit by bit, flies off, and brings goblin gear (8.18)', () => {
  const square = (/** @type {number} */ xp) => {
    const g = game();
    return /** @type {GameState} */ ({ ...g, location: 'town', spot: 'square', character: { ...g.character, xp }, flags: { 'town-open': true, 'met-innkeeper': true } });
  };
  const early = structuredClone(square(50));
  assert.deepEqual(arrive(early), [], 'level 3: not yet');
  let s = structuredClone(square(100));
  assert.deepEqual(arrive(s), [{ type: 'event-started', event: 'mechanical-bird' }]);
  assert.deepEqual(hotspotsHere(s).map((h) => h.id), ['fence'], 'not on the fence until the pop-up closes');
  s = choose(s, 0).state;
  assert.deepEqual(hotspotsHere(s).map((h) => h.id), ['fence', 'bird'], 'on the fence, after it, so it takes the tap');
  assert.equal(s.flags['bird-epic-left'], 3);
  assert.equal(s.flags['bird-cogs-left'], 3);

  // Tapped with nothing to give: only walking on.
  let tap = tapHotspot(s, 'bird').state;
  assert.equal(tap.event?.id, 'the-bird');
  assert.deepEqual(choices(tap), ['Walk on']);
  assert.match(slideText(tap), /prospective customer/);
  assert.match(slideText(tap), /Still wanted: 3 epic fish and 3 elven cogwheels/);

  // Bit by bit: two epic fish and a cogwheel now (a legendary fish is no epic one)...
  s = { ...choose(tap, 6).state, bucket: [{ fish: fishOf('epic'), count: 2 }, { fish: fishOf('legendary'), count: 1 }], bags: [...tap.bags, { id: 'elven-cogwheel', count: 1 }] };
  tap = tapHotspot(s, 'bird').state;
  tap = choose(tap, 0).state;
  tap = choose(tap, 0).state;
  assert.deepEqual(choices(tap), ['Hand over an elven cogwheel', 'Walk on'], 'no epic fish left to give');
  tap = choose(tap, 1).state;
  assert.match(slideText(tap), /Still wanted: 1 epic fish and 2 elven cogwheels/);
  assert.deepEqual(tap.bucket, [{ fish: fishOf('legendary'), count: 1 }]);
  // ...and the rest later.
  s = { ...choose(tap, 6).state, bucket: [{ fish: fishOf('epic'), count: 1 }], bags: [...tap.bags, { id: 'elven-cogwheel', count: 2 }] };
  tap = tapHotspot(s, 'bird').state;
  tap = choose(choose(choose(tap, 0).state, 1).state, 1).state;
  assert.deepEqual(choices(tap), ['That should be everything', 'Walk on']);
  const away = choose(tap, 2).state;
  assert.equal(away.event?.slide, 'away');
  assert.equal(away.flags['bird-orders'], 1);
  assert.deepEqual(hotspotsHere(away).map((h) => h.id), ['fence'], 'flown off');
  const back = /** @type {number} */ (away.timers['bird-away'].time);
  const days = (back - away.time) / (24 * 60);
  assert.ok(Number.isInteger(days) && days >= 1 && days <= 6, String(days));

  // Back a d6 of days later, with the bag.
  s = choose(away, 0).state;
  const soon = structuredClone({ ...s, time: back - 1 });
  assert.deepEqual(arrive(soon), [], 'not back yet');
  s = structuredClone({ ...s, time: back });
  assert.deepEqual(arrive(s), [{ type: 'event-started', event: 'bird-returns' }]);
  s = choose(s, 0).state;
  tap = tapHotspot(s, 'bird').state;
  assert.deepEqual(choices(tap), ['Take the bag', 'Walk on']);
  const bag = choose(tap, 3);
  const gained = /** @type {any} */ (bag.events.find((e) => e.type === 'event-gained'));
  assert.ok(gained && content.tables['goblin-gear'].rewards.some((/** @type {{ id: string }} */ r) => r.id === gained.item), JSON.stringify(gained));
  assert.ok(content.items[gained.item].rolled, 'goblin gear rolls');
  s = choose(bag.state, 0).state;
  assert.deepEqual(hotspotsHere(s).map((h) => h.id), ['fence']);

  // A year on, a bigger order, and better gear for it; the one after is bigger still.
  const year = /** @type {number} */ (s.timers['bird-year'].time);
  assert.equal(year - s.time, 365 * 24 * 60);
  s = structuredClone({ ...s, time: year });
  assert.deepEqual(arrive(s), [{ type: 'event-started', event: 'mechanical-bird-again' }]);
  s = choose(s, 0).state;
  assert.equal(s.flags['bird-epic-left'], 4);
  tap = tapHotspot(s, 'bird').state;
  assert.match(slideText(tap), /Valued customer/);
  s = { ...tap, flags: { ...tap.flags, 'bird-epic-left': 0, 'bird-cogs-left': 0 } };
  s = choose(choose(s, 2).state, 0).state;
  s = structuredClone({ ...s, time: /** @type {number} */ (s.timers['bird-away'].time) });
  arrive(s);
  s = choose(s, 0).state;
  const second = choose(tapHotspot(s, 'bird').state, 4);
  const better = /** @type {any} */ (second.events.find((e) => e.type === 'event-gained'));
  assert.ok(better && content.tables['goblin-gear-2'].rewards.some((/** @type {{ id: string }} */ r) => r.id === better.item));
  s = structuredClone({ ...choose(second.state, 0).state, time: /** @type {number} */ (second.state.timers['bird-year'].time) });
  arrive(s);
  assert.equal(choose(s, 0).state.flags['bird-epic-left'], 5, 'the third order: five of each');
});

test('goblin gear: every piece rolls on a rod or a trinket, and no two roll alike (8.18)', () => {
  const pieces = ['goblin-gear', 'goblin-gear-2', 'goblin-gear-3'].flatMap((id) => content.tables[id].rewards.map((/** @type {{ id: string }} */ r) => r.id));
  const ids = [...new Set(pieces)];
  assert.ok(ids.length >= 6);
  const looks = new Set();
  for (const id of ids) {
    const item = content.items[id];
    assert.ok(item.placeholder && item.rolled && ['rod', 'trinket'].includes(item.slot), id);
    looks.add(JSON.stringify(item.rolled));
  }
  assert.equal(looks.size, ids.length);
});

test('the escaped prisoner: the guard comes while the player stays; giving him up or keeping quiet (8.18)', () => {
  const g = game();
  assert.equal(g.spot, 'reedy-shore');
  assert.ok(canStart(g, 'escaped-prisoner'));
  const shore = content.locations.lake.spots.find((/** @type {{ id: string }} */ sp) => sp.id === 'reedy-shore');
  assert.ok(shore.events.some((/** @type {{ id: string }} */ e) => e.id === 'escaped-prisoner'), 'in the reedy shore draw');
  const fished = choose(startEvent(g, 'escaped-prisoner'), 0).state;
  assert.ok(!canStart(fished, 'escaped-prisoner'), 'once per game');

  /** Casts at the shore until an event starts. */
  const until = (/** @type {GameState} */ s) => {
    for (let i = 1; i <= 12; i++) {
      const out = castOnce(s);
      if (out.events.length) return { ...out, casts: i };
      s = out.state;
    }
    throw new Error('nothing came');
  };
  const guard = until(fished);
  assert.deepEqual(guard.events, [{ type: 'event-started', event: 'prisoner-guard' }]);
  assert.ok(guard.casts >= 4 && guard.casts <= 9, String(guard.casts));

  const told = choose(choose(guard.state, 0).state, 0).state;
  assert.equal(told.flags['guard-rep'], 1);
  assert.equal(told.flags['bounty-board'], true);
  assert.equal(told.timers.guard, undefined);

  const quiet = choose(choose(guard.state, 1).state, 0).state;
  assert.equal(quiet.flags['guild-path'], true);
  assert.ok(!quiet.flags['bounty-board']);
  const stone = until(quiet);
  assert.deepEqual(stone.events, [{ type: 'event-started', event: 'the-marked-stone' }]);
  assert.ok(stone.casts >= 3 && stone.casts <= 8, String(stone.casts));
  const pouch = choose(stone.state, 0).state;
  assert.ok(pouch.bags.some((b) => b.id === 'guild-pouch'));
  assert.equal(pouch.flags['guild-trust'], true);
  assert.equal(pouch.timers['guild-stone'], undefined);

  // Leaving the shore before the guard comes: he never does.
  let left = travel(fished, 'lake', 'swamp', { force: true }).state;
  left = travel(left, 'lake', 'reedy-shore', { force: true }).state;
  for (let i = 0; i < 12; i++) {
    const out = castOnce(left);
    assert.deepEqual(out.events, []);
    left = out.state;
  }
});

test('the body in the bog: the Rogue hides, the Wizard teleports, the Fighter stands or runs (8.18)', () => {
  const bog = (/** @type {string} */ classId, luck = 0) => {
    const g = game(classId);
    return /** @type {GameState} */ ({ ...g, spot: 'swamp', flags: { 'town-open': true }, character: { ...g.character, luck } });
  };
  assert.ok(!canStart({ ...bog('fish-fighter'), flags: {} }, 'body-in-the-bog'), 'not before the town is open');
  assert.ok(canStart(bog('fish-fighter'), 'body-in-the-bog'));
  const swamp = content.locations.lake.spots.find((/** @type {{ id: string }} */ sp) => sp.id === 'swamp');
  assert.ok(swamp.events.some((/** @type {{ id: string }} */ e) => e.id === 'body-in-the-bog'), 'in the swamp draw');

  let s = startEvent(bog('rogue-fisher'), 'body-in-the-bog');
  assert.deepEqual(choices(s), ['Slip behind a tree', 'Stand your ground']);
  s = choose(s, 0).state;
  assert.equal(s.event?.slide, 'hidden');
  s = choose(s, 0).state;
  assert.equal(s.location, 'town');

  s = startEvent(bog('fishing-wizard'), 'body-in-the-bog');
  assert.deepEqual(choices(s), ['Speak the word, and be elsewhere', 'Stand your ground']);
  s = choose(choose(s, 1).state, 0).state;
  assert.equal(s.location, 'town');

  const win = choose(startEvent(bog('fish-fighter', 20), 'body-in-the-bog'), 2).state;
  assert.equal(win.event?.slide, 'they-run');
  const stayed = choose(win, 0).state;
  assert.equal(stayed.location, 'lake');
  assert.equal(stayed.spot, 'swamp');

  const bucket = [{ fish: fishOf('common', 20), count: 3 }, { fish: fishOf('rare', 60), count: 2 }];
  const lose = choose({ ...startEvent(bog('fish-fighter', -20), 'body-in-the-bog'), bucket }, 2).state;
  assert.equal(lose.event?.slide, 'you-run');
  const ran = choose(lose, 0).state;
  assert.equal(ran.bucket.reduce((n, b) => n + b.count, 0), 2, 'five fish: three dropped');
  assert.equal(ran.location, 'town');
});

test('the elven cogwheel: white stuff, fished up at the reedy shore (8.18)', () => {
  const cog = content.items['elven-cogwheel'];
  assert.equal(cog.category, 'stuff');
  assert.equal(cog.rarity, 'common');
  const shore = content.locations.lake.spots.find((/** @type {{ id: string }} */ sp) => sp.id === 'reedy-shore');
  assert.ok(shore.stuff.some((/** @type {{ id: string }} */ e) => e.id === 'elven-cogwheel'));
});
