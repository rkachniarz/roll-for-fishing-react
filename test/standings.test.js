// @ts-check
// Standings in play (8.39, D261): the player's standing with each group as points on the ladder, the green acts and
// the see-saw, the dials between groups moved by the City's mood and the omens and drifting back, the groups met at
// the inn, who sits with whom, the chatter about who else is in, the `act:` effect word, and the migration.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SAVE_VERSION, deserialize, diceFrom, newGame, serialize } from '../src/engine/state.js';
import { letGo } from '../src/engine/barter.js';
import { releaseFish } from '../src/engine/game.js';
import { stepTime } from '../src/engine/passage.js';
import { choicesNow } from '../src/engine/chatter.js';
import { PLACES, seatDay } from '../src/engine/crowd.js';
import { memoryKey } from '../src/engine/inn.js';
import { parseEvent } from '../tools/event-text.mjs';
import { homeGroup, playerPeople } from '../src/engine/peoples.js';
import {
  baseDial,
  dial,
  feel,
  feelings,
  ladder,
  moveStanding,
  movesFrom,
  pointsWith,
  releasedSmall,
  standingAct,
  standingWith,
  standingsOf,
  startStandings,
  stepAt,
  stepStandings,
} from '../src/engine/standings.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */
/** @typedef {import('../src/engine/people.js').Group} Group */

const DAY = 24 * 60;
const rules = content.rules.reputation;
const newOne = (seed = 1) => newGame({ seed, character: { name: 'Testek', gender: 'f', classId: 'fish-fighter', stats: { fishingSkill: 3, fishFind: 5, lootFind: 0 }, luck: 0, xp: 0 } });
/** A new game with every group at Neutral and none met, as before the peoples' own start (D277), so an act's points read plain. */
const game = (seed = 1) => {
  const g = newOne(seed);
  return { ...g, standings: startStandings(g.time) };
};
/** @param {string} species @param {number} band */
const fish = (species, band) => ({ species, subname: -1, band, size: 10, difficulty: 1, xp: 1, rarity: 'common' });
/** @type {Group[]} */
const GROUPS = ['villagers', 'townsfolk', 'dwarves', 'kingdom', 'city', 'settlers', 'wildlands'];

test('the ladder: Neutral starts at 0, each step as wide as its width, the bar how far through it (D261)', () => {
  const all = ladder();
  assert.deepEqual(all.map((s) => s.step), content.rules.standings.standings.map((/** @type {{ id: string }} */ s) => s.id));
  assert.equal(all.find((s) => s.step === content.rules.standings.player)?.from, 0);
  for (let i = 1; i < all.length; i++) assert.equal(all[i].from, all[i - 1].to, 'no gaps');
  for (const s of all) assert.equal(s.to - s.from, rules.widths[s.step]);
  assert.deepEqual(stepAt(0), { step: 'neutral', fill: 0 });
  assert.deepEqual(stepAt(rules.widths.neutral / 2), { step: 'neutral', fill: 0.5 });
  assert.equal(stepAt(rules.widths.neutral).step, 'liked');
  assert.equal(stepAt(-1).step, 'wary');
  assert.deepEqual(stepAt(1e9), { step: 'beloved', fill: 1 }, 'the top is a full bar');
  assert.deepEqual(stepAt(-1e9), { step: 'hated', fill: 0 });
});

test("a new game: every group Neutral but the player's own people's, Liked and met; every dial at its base; its first day keeps the feelings (D261, D277)", () => {
  const g = newOne(2);
  const home = homeGroup(playerPeople(g));
  assert.deepEqual(g.standings, startStandings(g.time, playerPeople(g)));
  assert.deepEqual(g.standings.met, [home]);
  for (const group of GROUPS) assert.equal(standingWith(g, group), group === home ? 'liked' : 'neutral');
  assert.equal(stepAt(pointsWith(g, /** @type {Group} */ (home))).fill, 0, 'at the bottom of Liked');
  assert.equal(dial(g, 'kingdom', 'wildlands'), -50);
  assert.equal(dial(g, 'wildlands', 'kingdom'), -50, 'either way round');
  assert.equal(feel(g, 'kingdom', 'wildlands'), 'cool');
  assert.equal(feel(g, 'villagers', 'townsfolk'), 'warm');
  assert.equal(feel(g, 'villagers', 'wildlands'), 'neutral', 'mild curiosity');
  assert.deepEqual(g.inn.day.feel, feelings(g));
  // A state with none reads as the start's.
  const { standings: _s, ...bare } = g;
  assert.deepEqual(standingsOf(/** @type {any} */ (bare)), startStandings(g.time, playerPeople(g)));
  // Each people with its own (D277).
  assert.deepEqual([homeGroup('dwarf'), homeGroup('human'), homeGroup('orc')], ['dwarves', 'city', 'wildlands']);
});

test('every dial is a see-saw: an act moves the groups it names, and the rest by the dials between them (D261)', () => {
  const g = /** @type {any} */ (structuredClone(game()));
  standingAct(g, 'hid-runaway');
  const act = rules.acts['hid-runaway'];
  for (const group of GROUPS) {
    const ripple = Object.entries(act).reduce((n, [from, by]) => n + (from === group ? 0 : (by * rules.seesaw * dial(g, /** @type {Group} */ (from), group)) / 100), 0);
    const want = act[group] ?? ripple;
    assert.ok(Math.abs(pointsWith(g, group) - want) < 0.01, `${group}: ${pointsWith(g, group)} against ${want}`);
  }
  assert.ok(pointsWith(g, 'wildlands') > 0 && pointsWith(g, 'kingdom') < 0 && pointsWith(g, 'city') < 0, 'green: the Wildlands up, the Kingdom and the City down');
  assert.ok(pointsWith(g, 'settlers') < 0, "the Wildlands' rivals fall a little");
  assert.deepEqual([...g.standings.met].sort(), Object.keys(act).sort(), 'the groups an act names are met, not those it ripples to');
});

test('a step crossed is a game event the log tells; points stop at the ends of the ladder (D261)', () => {
  const g = /** @type {any} */ (structuredClone(game()));
  const events = moveStanding(g, { wildlands: rules.widths.neutral });
  assert.deepEqual(events.find((e) => e.group === 'wildlands'), { type: 'standing', group: 'wildlands', step: 'liked', was: 'neutral' });
  assert.deepEqual(moveStanding(g, { wildlands: 1 }).filter((e) => e.group === 'wildlands'), [], 'no step crossed, no event');
  moveStanding(g, { wildlands: 1e6 });
  assert.equal(pointsWith(g, 'wildlands'), ladder()[ladder().length - 1].to);
});

test('a small fish let go is a green act, once a fish; a bigger one or one let go before is not (D261)', () => {
  const base = /** @type {GameState} */ ({ ...game(), bucket: [{ fish: fish('roach', 0), count: 2 }, { fish: fish('roach', 2), count: 1 }] });
  const small = letGo(base, 0).state;
  assert.equal(pointsWith(small, 'wildlands'), rules.acts['small-fish'].wildlands);
  assert.equal(pointsWith(letGo(base, 1).state, 'wildlands'), 0, 'a medium fish');
  assert.deepEqual(releasedSmall(/** @type {any} */ (structuredClone(base)), { ...fish('roach', 1), released: true }), [], 'let go before');
  // The other way to let a fish go: the bucket full, the one just caught let go.
  const waiting = /** @type {GameState} */ ({ ...base, pendingCatch: /** @type {any} */ (fish('roach', 1)) });
  assert.equal(pointsWith(releaseFish(waiting, 'new').state, 'wildlands'), rules.acts['small-fish'].wildlands);
});

test('the escaped prisoner: hiding him is a green act, giving him up the other way, through `act:` (D261)', () => {
  const guard = content.events['prisoner-guard'];
  const acts = guard.slides.start.choices.map((/** @type {any} */ c) => c.effects.find((/** @type {any} */ e) => e.kind === 'act')?.id);
  assert.deepEqual(acts, ['turned-in-runaway', 'hid-runaway']);
  const event = (/** @type {string} */ words) => parseEvent(`---\nid: t\ntitle: T\n---\n\n## start\nText.\n\n- Go -> end\n  ${words}\n`);
  assert.deepEqual(event('act: amber').event?.slides.start.choices[0].effects, [{ kind: 'act', id: 'amber' }]);
  assert.ok(event('act:').errors.length, 'an act needs its id');
});

test('the dials: moved by a Tense City and a blood moon, drifting back by the day (D261)', () => {
  const g = /** @type {any} */ (structuredClone(game()));
  assert.deepEqual(movesFrom([{ type: 'city', mood: 'tense', reason: 'ferrstad-war', was: 'calm' }]), [{ between: ['kingdom', 'wildlands'], by: -20 }]);
  assert.deepEqual(movesFrom([{ type: 'city', mood: 'calm', reason: 'quiet-roads', was: 'tense' }]), []);
  stepStandings(g, [{ type: 'omen', omen: 'blood' }]);
  const blood = rules.moves.find((/** @type {{ id: string }} */ m) => m.id === 'blood-moon');
  assert.equal(dial(g, 'villagers', 'wildlands'), baseDial('villagers', 'wildlands') + blood.by);
  assert.equal(feel(g, 'villagers', 'wildlands'), 'cool', 'the villagers wary of the Wildlands');
  g.time += DAY;
  stepStandings(g, []);
  assert.equal(dial(g, 'villagers', 'wildlands'), baseDial('villagers', 'wildlands') + blood.by + rules.drift, 'a day drifts it back');
  g.time += 30 * DAY;
  stepStandings(g, []);
  assert.equal(dial(g, 'villagers', 'wildlands'), baseDial('villagers', 'wildlands'));
  assert.deepEqual(g.standings.dials, {}, 'a dial back at its base is dropped');
});

test('stepTime: the groups in the inn are met while the player is there, and each day keeps its feelings (D261)', () => {
  let s = /** @type {GameState} */ ({ ...game(4), location: 'town', spot: 'inn' });
  for (let i = 0; i < 48 * 3 && !s.standings.met.length; i++) {
    const { dice, commit } = diceFrom(s);
    const next = structuredClone(s);
    stepTime(next, dice);
    next.streams = commit();
    s = next;
  }
  assert.ok(s.standings.met.length > 0, 'someone met in three days at the inn');
  assert.deepEqual(s.inn.day.feel, feelings(s));
  // At the lake, nobody is met.
  let lake = /** @type {GameState} */ (game(4));
  for (let i = 0; i < 48 * 3; i++) {
    const { dice, commit } = diceFrom(lake);
    const next = structuredClone(lake);
    stepTime(next, dice);
    next.streams = commit();
    lake = next;
  }
  assert.deepEqual(lake.standings.met, []);
});

test('who sits with whom: a group cool with one at the big table keeps away from it; a day without feelings mixes them (D261)', () => {
  const g = game(7);
  const T = g.inn.day.from;
  // Eight guests from outside, the Kingdom and the Wildlands in turn, walking in ten minutes apart and in all day.
  const visits = Array.from({ length: 8 }, (_, i) => ({ guest: 500 + i, group: /** @type {Group} */ (i % 2 ? 'wildlands' : 'kingdom'), arrive: T + 10 * i, leave: T + 1000 }));
  /** Pairs of different groups at the table at once, over twenty games' seeds. @param {Record<string, 'warm' | 'cool'> | undefined} feelNow */
  const mixed = (feelNow) => {
    let n = 0;
    for (let seed = 1; seed <= 20; seed++) n += mixedIn(seed, feelNow);
    return n;
  };
  /** @param {number} seed @param {Record<string, 'warm' | 'cool'> | undefined} feelNow */
  const mixedIn = (seed, feelNow) => {
    const { feel: _f, ...bare } = g.inn.day;
    const state = /** @type {any} */ ({ ...g, seed, inn: { ...g.inn, memories: {}, day: { ...bare, visits, ...(feelNow ? { feel: feelNow } : {}) } } });
    const seated = [...seatDay(state).entries()].filter(([, at]) => at && PLACES.find((p) => p.id === at.place)?.at === 'table');
    let n = 0;
    for (const [a, sa] of seated) {
      for (const [b, sb] of seated) {
        if (a >= b || !sa || !sb) continue;
        const va = visits.find((v) => memoryKey(v) === a);
        const vb = visits.find((v) => memoryKey(v) === b);
        if (va && vb && va.group !== vb.group && Math.max(sa.from, sb.from) < Math.min(va.leave, vb.leave)) n++;
      }
    }
    return n;
  };
  assert.equal(mixed({ 'kingdom/wildlands': 'cool' }), 0, 'never the Kingdom and the Wildlands at the table together');
  assert.ok(mixed(undefined) > 0, 'without the feelings, they mix');
});

test('chatter about who else is in: `with`, `feel` and `as` (D261)', () => {
  const g = /** @type {any} */ (game());
  const company = (/** @type {Group} */ group, /** @type {Group[]} */ groups, /** @type {string[]} */ people = [], /** @type {string[]} */ as = []) => ({
    group,
    groups,
    people,
    groupOf: Object.fromEntries(people.map((p) => [p, /** @type {Group} */ ('villagers')])),
    as,
  });
  const say = (/** @type {Group} */ group, /** @type {any} */ c) => choicesNow(g, `guest-${group}`, 'bored', undefined, undefined, c);
  const khan = content.chatter['guest-wildlands'].lines.find((/** @type {{ id: string }} */ l) => l.id === 'khan').text;
  const sideEye = content.chatter['guest-wildlands'].lines.find((/** @type {{ id: string }} */ l) => l.id === 'side-eye-kingdom').text;
  assert.ok(say('wildlands', company('wildlands', ['villagers'], ['onion-grandma'], ['khan'])).includes(khan), 'the khan is here');
  assert.ok(!say('wildlands', company('wildlands', ['villagers'])).includes(khan));
  assert.ok(!say('wildlands', undefined).includes(khan), 'no company, no line about it');
  assert.ok(say('wildlands', company('wildlands', ['kingdom'])).includes(sideEye), 'cool with the Kingdom');
  assert.ok(!say('wildlands', company('wildlands', ['city'])).includes(sideEye), 'only with the Kingdom in');
  // Warm again: no side-eye.
  const warm = /** @type {any} */ ({ ...g, standings: { ...g.standings, dials: { 'kingdom/wildlands': 50 } } });
  assert.ok(!choicesNow(warm, 'guest-wildlands', 'bored', undefined, undefined, company('wildlands', ['kingdom'])).includes(sideEye));
});

test('an old save gets the standings at the start, and today keeps the feelings (save 48, D261)', () => {
  const g = newOne(5);
  const { standings: _s, ...rest } = g;
  const { feel: _f, ...day } = g.inn.day;
  const v47 = { ...rest, version: 47, inn: { ...g.inn, day } };
  const s = deserialize(serialize(/** @type {any} */ (v47)));
  assert.equal(s.version, SAVE_VERSION);
  assert.ok(SAVE_VERSION >= 48);
  // Save 51 then starts the player's own people's group one step up (D277).
  assert.deepEqual(s.standings, startStandings(g.time, playerPeople(g)));
  assert.deepEqual(s.inn.day.feel, feelings(g));
  assert.deepEqual(s.streams, g.streams, 'no new stream: nothing is rolled');
});

test("an old save's own people's group moves up a step, on top of what was done, and is met (save 51, D277)", () => {
  const g = newOne(6);
  const home = /** @type {Group} */ (homeGroup(playerPeople(g)));
  const other = home === 'city' ? 'kingdom' : 'city';
  const v50 = { ...g, version: 50, standings: { ...g.standings, points: { [home]: -30, [other]: 15 }, met: [other] } };
  const s = deserialize(serialize(/** @type {any} */ (v50)));
  assert.equal(pointsWith(s, home), rules.widths.neutral - 30, 'the start moves up; what was done stays on top');
  assert.equal(pointsWith(s, other), 15, 'no see-saw: the start is no act');
  assert.deepEqual([...s.standings.met].sort(), [home, other].sort());
});
