// @ts-check
// The peoples in play (8.15, D277): what each brings to the stats and Luck, the start with one's own group, the
// `people` requirement, `{race}` and `{race|word}`, greetings, perks limited to a people, and the content checks.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { content } from '../src/generated/content.js';
import { newGame } from '../src/engine/state.js';
import { valuesFor } from '../src/engine/game.js';
import { luckOf, meets } from '../src/engine/events.js';
import { offers } from '../src/engine/perks.js';
import { choicesNow, greetingFor } from '../src/engine/chatter.js';
import { moveStanding, standingWith } from '../src/engine/standings.js';
import { BARE_RACE, eyeHeight, homeGroup, peopleSource, playerPeople, raceDrawable, raceWords } from '../src/engine/peoples.js';
import { eventWords, sayEventText } from '../src/ui/event-words.js';
import { parseEvent } from '../tools/event-text.mjs';
import { buildContent } from '../tools/content.mjs';
import { t } from '../src/strings.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PEOPLES = /** @type {const} */ (['human', 'dwarf', 'orc']);

/** A new game of a people. @param {string} people @param {number} [seed] @returns {GameState} */
function as(people, seed = 1) {
  const g = newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 2, lootFind: 2 }, luck: 0, xp: 0 } });
  return newGame({ seed, character: { ...g.character, look: { ...g.character.look, people: /** @type {any} */ (people) } } });
}

test('each people brings its own: a dwarf +1 Loot Find, an orc +1 Fish Find, a human +1 Luck, worked out and never stored (D277)', () => {
  const values = Object.fromEntries(PEOPLES.map((p) => [p, valuesFor(as(p)).flat]));
  assert.equal(values.dwarf.lootFind, values.human.lootFind + 1);
  assert.equal(values.orc.fishFind, values.human.fishFind + 1);
  assert.equal(values.dwarf.fishFind, values.human.fishFind);
  assert.equal(values.orc.lootFind, values.human.lootFind);
  assert.equal(values.dwarf.treasureFind, values.human.treasureFind + 1, 'Loot Find feeds Treasure Find (D213)');
  assert.deepEqual(valuesFor(as('dwarf')).parts.lootFind.find((p) => p.label === 'people.dwarf'), { label: 'people.dwarf', value: 1 });
  assert.equal(t('people.dwarf'), 'Dwarf', 'the label names the people in a roll');
  assert.equal(peopleSource('human'), null);
  assert.equal(luckOf(as('human')), luckOf(as('dwarf')) + 1);
  assert.equal(luckOf(as('orc')), luckOf(as('dwarf')));
  for (const p of PEOPLES) {
    assert.equal(as(p).character.luck, 0, 'never stored');
    assert.deepEqual(as(p).character.stats, as('human').character.stats, 'the stats as rolled');
  }
  assert.equal(playerPeople(/** @type {any} */ ({ character: {} })), 'human', 'a state with no look is human, as {race} has it');
});

test("each people starts at the bottom of Liked with its own, met, and the see-saw doesn't spread the start (D277)", () => {
  for (const p of PEOPLES) {
    const g = as(p);
    const home = /** @type {import('../src/engine/people.js').Group} */ (homeGroup(p));
    assert.equal(standingWith(g, home), 'liked', p);
    assert.deepEqual(g.standings.met, [home]);
    for (const other of content.rules.reputation.groups.map((/** @type {{ id: string }} */ x) => x.id)) if (other !== home) assert.equal(standingWith(g, other), 'neutral', `${p}: ${other}`);
    const s = structuredClone(g);
    moveStanding(s, { [home]: -1 });
    assert.equal(standingWith(s, home), 'neutral', 'one step down from the bottom of Liked');
  }
});

test('needs: people, one or more, for a choice closed to some peoples or a reward by people (D277)', () => {
  const { event, errors } = parseEvent('---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- Stone -> end\n  needs: people dwarf\n- Not stone -> end\n  needs: people human orc\n');
  assert.deepEqual(errors, []);
  const [dwarf, others] = /** @type {any} */ (event).slides.a.choices.map((/** @type {any} */ c) => c.needs[0]);
  assert.deepEqual(dwarf, { kind: 'people', peoples: ['dwarf'] });
  assert.ok(meets(as('dwarf'), dwarf) && !meets(as('human'), dwarf));
  assert.ok(meets(as('orc'), others) && meets(as('human'), others) && !meets(as('dwarf'), others));
  assert.match(parseEvent('---\nid: x\ntitle: x\n---\n\n## a\nx\n\n- x -> end\n  needs: people elf\n').errors.join(' '), /"people" takes one or more of human, dwarf, orc/);
});

test("{race|word}: the word to one of the player's own people, the people to anyone else; {race} the people always (D277)", () => {
  const name = (/** @type {string} */ p) => t(`people.${p}`);
  assert.equal(raceWords('Well met, {race|cousin}. {Race|Cousin}!', 'dwarf', 'dwarf', name), 'Well met, cousin. Cousin!');
  assert.equal(raceWords('Well met, {race|cousin}. {Race|Cousin}!', 'dwarf', 'human', name), 'Well met, dwarf. Dwarf!');
  assert.equal(raceWords('Name me, {race|friend}.', 'orc', undefined, name), 'Name me, orc.', 'no speaker of a people: the people');
  assert.equal(raceWords('A {race}.', 'orc', 'orc', name), 'A orc.', "a bare {race} is never filled otherwise; the check and the draw keep it from one's own");
  assert.ok(raceDrawable('A {race}.', 'orc', 'human') && !raceDrawable('A {race}.', 'orc', 'orc') && raceDrawable('A {race}.', 'orc', undefined));
  assert.ok(raceDrawable('A {race|friend}.', 'orc', 'orc'), 'the word makes it fit for anyone');
  // In an event: the speaker is the person whose face it shows.
  const face = Object.values(content.events).find((e) => e.face && content.people[e.face]?.people);
  assert.ok(face, 'an event with a face');
  const speaker = content.people[face.face].people;
  const other = PEOPLES.find((p) => p !== speaker) ?? 'human';
  const open = (/** @type {string} */ p) => ({ ...as(p), event: { id: face.id, slide: face.first } });
  assert.equal(sayEventText(['Hello, {race|neighbour}.'], eventWords(/** @type {any} */ (open(speaker)))), 'Hello, neighbour.');
  assert.equal(sayEventText(['Hello, {race|neighbour}.'], eventWords(/** @type {any} */ (open(other)))), `Hello, ${t(`people.${other}`).toLowerCase()}.`);
});

test('chatter: a line with {race} only when the peoples differ; a greeting by standing and by people (D277)', () => {
  const human = as('human');
  const lines = content.chatter.greetings.lines;
  const keyOf = (/** @type {string} */ id) => lines.find((/** @type {{ id: string }} */ l) => l.id === id).text;
  assert.ok(BARE_RACE.test(t(keyOf('neutral-race'))));
  const neutral = (/** @type {string} */ people) => choicesNow(human, 'greetings', undefined, undefined, undefined, undefined, undefined, { people, standing: 'neutral' });
  assert.ok(neutral('dwarf').includes(keyOf('neutral-race')) && !neutral('human').includes(keyOf('neutral-race')), '{race} only to another people');
  assert.ok(neutral('human').includes(keyOf('neutral-same')) && !neutral('dwarf').includes(keyOf('neutral-same')), '"peoples": "same"');
  assert.ok(!neutral('dwarf').includes(keyOf('liked')), 'by standing');
  // The player's standing with the speaker's group picks the greeting: a human starts Liked with the City.
  const said = new Set(Array.from({ length: 40 }, (_, i) => greetingFor(human, { group: 'city', people: 'human' }, () => i / 40)));
  assert.deepEqual([...said].sort(), lines.filter((/** @type {any} */ l) => l.standings?.includes('liked') && !BARE_RACE.test(t(l.text))).map((/** @type {any} */ l) => l.text).sort());
  for (const p of PEOPLES) for (const group of ['villagers', 'city', 'dwarves']) assert.ok(greetingFor(as(p), { group: /** @type {any} */ (group), people: 'orc' }, () => 0), `${p} greeted by an orc of the ${group}`);
});

test('a perk limited to a people is offered only to that people; one placeholder perk for each (D277)', () => {
  const own = Object.values(content.perks).filter((p) => p.people);
  assert.deepEqual(own.map((p) => p.people).sort(), ['dwarf', 'human', 'orc']);
  for (const p of own) assert.ok(p.placeholder, `${p.id} is a placeholder`);
  const universal = content.rules.levels.universal;
  for (const people of PEOPLES) {
    const g = as(people);
    const offered = new Set(universal.flatMap((/** @type {number} */ level) => Array.from({ length: 30 }, (_, seed) => offers({ ...g, seed: seed + 1 }, level)).flat()));
    for (const p of own) assert.equal(offered.has(p.id), p.people === people, `${people}: ${p.id}`);
  }
});

test('eye heights: dwarves the shortest, orcs the tallest, in the 3D brief (D277)', async () => {
  assert.ok(eyeHeight('dwarf') < eyeHeight('human') && eyeHeight('human') < eyeHeight('orc'));
  const brief = await readFile(join(root, 'docs/3d/README.md'), 'utf8');
  assert.ok(brief.includes('content/rules/peoples.json') && brief.includes('eyeHeight'), 'the brief points at the knob');
});

test('npm run content refuses a bare {race} where a person speaks, and {race} in chatter that is no call or greeting (D277)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rff-peoples-'));
  try {
    await cp(join(root, 'schemas'), join(dir, 'schemas'), { recursive: true });
    await cp(join(root, 'content'), join(dir, 'content'), { recursive: true });
    await writeFile(join(dir, 'content/events/race-face.md'), '---\nid: race-face\ntitle: x\nface: innkeeper\nonce: false\n---\n## a\nHello, {race}. And {race|friend}, and {mood|x}.\n- Bye -> end\n');
    const drunk = JSON.parse(await readFile(join(dir, 'content/chatter/drunk.json'), 'utf8'));
    drunk.lines.push({ id: 'race-plain', text: 'Oi, {race}!' }, { id: 'race-call', text: 'Oi, {race}! Over here!', call: true }, { id: 'name', text: 'Hi {name}' });
    await writeFile(join(dir, 'content/chatter/drunk.json'), JSON.stringify(drunk));
    const built = await buildContent(dir);
    const has = (/** @type {string} */ text) => built.errors.some((e) => e.includes(text));
    assert.ok(has('race-face.md (a): a bare {race} where innkeeper speaks'), built.errors.join('\n'));
    assert.ok(has('race-face.md (a): {mood|…}'));
    assert.ok(!built.errors.some((e) => e.includes('{race|friend}')), 'the word makes it fine');
    assert.ok(has('drunk.json (race-plain): {race} is said only in a call or a greeting'));
    assert.ok(!has('drunk.json (race-call)'), 'a call may');
    assert.ok(has('drunk.json (name): {name}: chatter fills only'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
