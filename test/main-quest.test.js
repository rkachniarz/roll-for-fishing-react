// @ts-check
// The main questline (D229): its first step, the innkeeper's watershield, which points out the still water.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { arrive, choose, meets, startEvent } from '../src/engine/events.js';
import { spotKnown } from '../src/engine/knowledge.js';
import { newGame } from '../src/engine/state.js';
import { parseEvent } from '../tools/event-text.mjs';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const DAY = 24 * 60;
/** A game in the inn, the innkeeper met, `days` whole days after it began. @param {number} days @returns {GameState} */
const inInn = (days) => {
  const g = newGame({ seed: 1, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } });
  return { ...g, location: 'town', spot: 'inn', places: { town: 'open' }, time: /** @type {number} */ (g.startedAt) + days * DAY, eventsSeen: { welcome: 1, 'innkeeper-first': 1 }, flags: { 'met-innkeeper': true } };
};

test('needs: days counts whole days since the new game; a game from before counts as long played (D229)', () => {
  const need = parseEvent('---\nid: x\ntitle: x\nneeds: days 3+\n---\n\n## a\nx\n\n- y -> end\n').event?.needs[0];
  assert.deepEqual(need, { kind: 'days', min: 3, max: null });
  const s = inInn(0);
  assert.equal(s.startedAt, newGame({ seed: 1, character: s.character }).time, 'a new game keeps when it began');
  assert.ok(!meets({ ...s, time: s.startedAt + 3 * DAY - 1 }, need));
  assert.ok(meets({ ...s, time: s.startedAt + 3 * DAY }, need));
  const { startedAt, ...old } = s;
  assert.ok(meets(/** @type {GameState} */ (old), need));
});

test('the still water is only ever told of: never known from the start, never noticed by casting (D229)', () => {
  const spot = content.locations.lake.spots.find((/** @type {{ id: string }} */ s) => s.id === 'still-water');
  assert.equal(spot.toldOnly, true);
  const s = inInn(0);
  assert.ok(!spotKnown({ ...s, castsAt: { lake: 10000 } }, 'lake', 'still-water'));
});

test('from the fourth day, the inn: the innkeeper asks for three watershield and shows the still water; the hand-in (D229)', () => {
  assert.ok(!arrive(inInn(2)).some((e) => e.type === 'event-started' && e.event === 'innkeeper-herb'), 'not before');
  let s = inInn(3);
  arrive(s);
  assert.equal(s.event?.id, 'innkeeper-herb');
  s = choose(s, 0).state;
  assert.ok(s.flags['main-herb-asked']);
  assert.ok(spotKnown(s, 'lake', 'still-water'), 'the still water is known at once');
  assert.ok(content.locations.lake.spots.find((/** @type {{ id: string }} */ x) => x.id === 'still-water').stuff.some((/** @type {{ id: string }} */ e) => e.id === 'watershield'), 'it grows there');

  // Back at the counter with three: handed in for XP and the questline's flag.
  const handIn = content.events['the-inn'].slides.start.choices.findIndex((/** @type {{ to: string }} */ c) => c.to === 'herb');
  s = startEvent({ ...s, event: null, bags: [{ id: 'watershield', count: 4 }] }, 'the-inn');
  const xp = s.character.xp;
  s = choose(s, handIn).state;
  assert.ok(s.flags['main-herb-done']);
  assert.equal(s.character.xp - xp, 50);
  assert.deepEqual(s.bags.filter((b) => b.id === 'watershield'), [{ id: 'watershield', count: 1 }]);
  s = startEvent({ ...s, event: null, bags: [{ id: 'watershield', count: 3 }] }, 'the-inn');
  assert.equal(choose(s, handIn).state, s, 'only once');
});
