// @ts-check
// The demo (D228): spots switched off in content/rules/demo.json are greyed on
// the map, never gone to, and what only they hold is out of play. These tests
// read the real list; the engine's other tests switch every spot back on
// (test/all-spots.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { canStart, choose, counter, leaveDemo, openSlide, startEvent } from '../src/engine/events.js';
import { tapHotspot } from '../src/engine/hotspots.js';
import { t } from '../src/strings.js';
import { eventInDemo, itemInDemo, locationList, mapMarks, placeInDemo, placeOpen, spotInDemo } from '../src/engine/knowledge.js';
import { locationTable } from '../src/engine/tables.js';
import { travel } from '../src/engine/game.js';
import { newGame } from '../src/engine/state.js';
import { parseEvent } from '../tools/event-text.mjs';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/** A new game whose welcome is behind it, so arriving starts nothing. */
const game = () => ({
  ...newGame({ seed: 1, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 7 }, luck: 0, xp: 0 } }),
  eventsSeen: { welcome: 1 },
});
const off = /** @type {Record<string, string[]>} */ (content.rules.demo.disabled);
const start = content.rules['new-game'];

test('demo.json switches off real spots, and never where a new game starts (D228)', () => {
  for (const [location, spots] of Object.entries(off)) {
    for (const spot of spots) {
      assert.ok(content.locations[location].spots.some((/** @type {{ id: string }} */ s) => s.id === spot), `${location} ${spot}`);
      assert.ok(!spotInDemo(location, spot));
    }
  }
  assert.ok(spotInDemo(start.location, start.spot));
});

test('a location is in the demo while one of its spots is (D228)', () => {
  for (const loc of Object.values(content.locations)) {
    const some = (loc.spots ?? []).some((/** @type {{ id: string }} */ s) => !off[loc.id]?.includes(s.id));
    assert.equal(placeInDemo(loc.id), some || !loc.spots?.length, loc.id);
  }
});

/** A spot out of the demo, at a location still in it, and the player told of it: the river's, opened. */
function riverOpen() {
  const location = Object.keys(off).find((id) => placeInDemo(id) && content.locations[id].hidden);
  if (!location) return null;
  const spot = off[location][0];
  const known = { ...game().known, [`${location}:spot:${spot}`]: /** @type {'heard'} */ ('heard') };
  return { state: /** @type {GameState} */ ({ ...game(), places: { [location]: 'open' }, known }), location, spot };
}

test('a known spot out of the demo is greyed on the map and can\'t be gone to, but the bench may (D228)', (t) => {
  const there = riverOpen();
  if (!there) return t.skip('no hidden location has a spot switched off');
  const { state, location, spot } = there;
  const mark = mapMarks(state).find((m) => m.location === location && m.spot === spot);
  assert.ok(mark, 'still on the map');
  assert.equal(mark.off, true);
  assert.ok(mapMarks(state).filter((m) => !m.off).every((m) => spotInDemo(m.location, m.spot)));
  assert.equal(travel(state, location, spot).error, 'notInDemo');
  assert.equal(travel(state, location, spot, { force: true }).state.spot, spot, 'the bench goes anywhere');
});

test("an event's go: to a spot out of the demo lands where a new game starts (D228)", () => {
  const [location, [spot]] = Object.entries(off)[0];
  const { event } = parseEvent(`---\nid: test-demo-go\ntitle: x\nonce: false\n---\n\n## a\nx\n\n- Go -> end\n  go: ${location} ${spot}\n`);
  content.events['test-demo-go'] = event;
  try {
    const s = /** @type {GameState} */ ({ ...game(), location: 'town', spot: 'square' });
    const out = choose(startEvent(s, 'test-demo-go'), 0);
    assert.equal(out.state.location, start.location);
    assert.equal(out.state.spot, start.spot);
    assert.ok(out.events.some((e) => e.type === 'moved' && e.location === start.location && e.spot === start.spot));
  } finally {
    delete content.events['test-demo-go'];
  }
});

test('a save at a spot out of the demo moves to where a new game starts; one in it stays (D228)', () => {
  const [location, [spot]] = Object.entries(off)[0];
  const moved = leaveDemo(/** @type {GameState} */ ({ ...game(), location, spot, locked: location }));
  assert.equal(moved.location, start.location);
  assert.equal(moved.spot, start.spot);
  assert.equal(moved.locked, null, 'nothing holds them where they can no longer be');
  const here = game();
  assert.equal(leaveDemo(here), here);
});

test('what leads only to spots out of the demo is out of play: the bottle quest, the mage tower maps (D228)', (t) => {
  if (!off.river?.includes('lower-river') || placeInDemo('mage-tower')) return t.skip('the demo changed: these spots are back');
  assert.ok(!eventInDemo('quest-bottle'), 'it tells of the lower river');
  assert.ok(!eventInDemo('quest-bottle-river'), 'it happens at the lower river');
  assert.ok(!canStart({ ...game(), location: 'river', spot: 'lower-river', flags: { 'bottle-quest': true } }, 'quest-bottle-river'));
  for (const id of ['message-in-a-bottle', 'mage-tower-map-1', 'mage-tower-map-2', 'mage-tower-map-3']) assert.ok(!itemInDemo(id), id);
  const treasure = locationTable({ location: 'lake', spot: 'reedy-shore' }, 'treasure').map((e) => e.id);
  assert.ok(!treasure.includes('message-in-a-bottle') && !treasure.includes('mage-tower-map-1'), 'not found at the lake');
  assert.ok(!locationTable({ location: 'river', spot: 'river-mouth' }, 'treasure').some((e) => e.id === 'mage-tower-map-3'), 'nor at the river');
  assert.ok(eventInDemo('swamp-ghost') && itemInDemo('shiny-pebble'), 'the rest stays');
});

test("a location's completion leaves out what only its spots out of the demo hold (D228)", () => {
  const [location, spots] = Object.entries(off)[0];
  const all = locationList(location, { demo: false }).fish;
  const shown = locationList(location).fish;
  const gone = all.filter((f) => !shown.includes(f));
  assert.ok(gone.length > 0, 'some fish live only there');
  /** @param {string} fish @param {(id: string) => boolean} which */
  const listedAt = (fish, which) =>
    content.locations[location].spots.some((/** @type {{ id: string, fish?: { id?: string }[] }} */ s) => which(s.id) && (s.fish ?? []).some((e) => e.id === fish));
  for (const fish of gone) assert.ok(listedAt(fish, (id) => spots.includes(id)) && !listedAt(fish, (id) => !spots.includes(id)), fish);
});

// ---------- The dwarf at the inn: the way to the river mouth (D228) ----------

/** Every species the reedy shore, the swamp and the still water list: what the dwarf wants one of. */
const shores = [
  ...new Set(
    content.locations.lake.spots
      .filter((/** @type {{ id: string }} */ s) => ['reedy-shore', 'swamp', 'still-water'].includes(s.id))
      .flatMap((/** @type {{ fish?: { id?: string }[] }} */ s) => (s.fish ?? []).map((e) => e.id).filter(Boolean)),
  ),
];
/** @param {string} species */
const fishOf = (species) => ({ species, subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' });
/** The open slide's text, in English. @param {GameState} s */
const words = (s) => (openSlide(s)?.text ?? []).map((k) => t(k)).join('');

test('the dwarf wants one of every fish of the three shores, and his order lists them all (D228)', () => {
  const event = content.events['dwarf-gourmet'];
  const hand = event.slides.start.choices[1].effects.filter((/** @type {{ kind: string }} */ e) => e.kind === 'fish').map((/** @type {{ species: string }} */ e) => e.species);
  assert.deepEqual([...hand].sort(), [...shores].sort(), 'a tally for each species, no more, no fewer');
  assert.ok(['reedy-shore', 'swamp', 'still-water'].every((spot) => spotInDemo('lake', spot)), 'the three shores are in the demo');
});

test("the dwarf's order: taken, handed in bit by bit, and done, the river mouth opens (D228)", () => {
  /** @type {GameState} */
  let s = { ...game(), location: 'town', spot: 'inn', places: { town: 'open' } };
  assert.ok(!placeOpen(s, 'river'), 'the river is closed until he shows the way');
  s = tapHotspot(s, 'gourmet').state;
  assert.equal(s.event?.id, 'dwarf-gourmet');
  assert.match(words(s), /Ferrstad/);
  s = choose(s, 0).state;
  assert.ok(s.flags['gourmet-order'] && !s.event, 'the order taken');

  // Two fish he wants and one he doesn't: the two go, ticked off.
  s = { ...s, bucket: [{ fish: fishOf('roach'), count: 2 }, { fish: fishOf('tench'), count: 1 }, { fish: fishOf('chub'), count: 1 }] };
  s = tapHotspot(s, 'gourmet').state;
  assert.match(words(s), /· roach/);
  s = choose(s, 1).state;
  assert.equal(counter(s, 'gourmet-roach'), 1);
  assert.equal(counter(s, 'gourmet-tench'), 1);
  assert.deepEqual(s.bucket.map((b) => `${b.fish.species}×${b.count}`), ['roach×1', 'chub×1'], 'one roach is enough');
  assert.doesNotMatch(words(s), /· roach/, 'no longer on his list');
  assert.ok(!choose(s, 2).state.flags['gourmet-done'], 'not done with fish still wanted');

  // The rest handed in: done.
  s = { ...s, flags: { ...s.flags, ...Object.fromEntries(shores.map((id) => [`gourmet-${id}`, 1])) } };
  const xp = s.character.xp;
  s = choose(choose(s, 2).state, 0).state;
  assert.ok(s.flags['gourmet-done']);
  assert.equal(s.character.xp - xp, 250);
  assert.ok(placeOpen(s, 'river'));
  const marks = mapMarks(s).filter((m) => m.location === 'river');
  assert.ok(marks.some((m) => m.spot === 'river-mouth' && !m.off), 'the river mouth on the map, to go to');
  assert.ok(marks.filter((m) => m.spot !== 'river-mouth').every((m) => m.off), 'the rest of the river greyed');
  const there = travel({ ...s, location: 'lake', spot: 'reedy-shore' }, 'river', 'river-mouth');
  assert.equal(there.error, undefined);
  assert.equal(there.state.spot, 'river-mouth');
});

test('nightfall no longer opens the river: the dwarf shows the way (D228)', () => {
  const opens = JSON.stringify(content.events.nightfall).includes('"location":"river"');
  assert.ok(!opens);
});

test('docs/locations.md lists every spot, in the half demo.json puts it in (D228)', async () => {
  const { readFile } = await import('node:fs/promises');
  const doc = await readFile(new URL('../docs/locations.md', import.meta.url), 'utf8');
  const out = doc.indexOf('## Out of the demo');
  assert.ok(out > 0);
  for (const loc of Object.values(content.locations)) {
    for (const spot of loc.spots ?? []) {
      const at = doc.indexOf(`(\`${spot.id}\`) |`);
      assert.ok(at > 0, `${spot.id} has a row`);
      assert.equal(at > out, !spotInDemo(loc.id, spot.id), `${spot.id} is in the ${spotInDemo(loc.id, spot.id) ? 'first' : 'second'} half`);
    }
  }
});
