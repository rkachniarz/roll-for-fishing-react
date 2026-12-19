// Balance simulation (DEV_PLAN 9.1): seeded games played headless on the real
// engine, a class at a time, and what came of them.
//
//   npm run sim                    every class, 20 games of 500 casts
//   npm run sim -- casts=2000 games=50 class=rogue-fisher strike=250..900
//   npm run sim -- class=fish-fighter stats=max   every rolled point on the class's own stat (min: spread over
//                                                  the other two); stats=4,3,2 sets Skill, Fish Find, Loot Find
//   npm run sim -- class=fish-fighter prefer=overwhelm   these perks whenever offered, before perks= picks
//   npm run sim caravan [years=200 seeds=5]   the dwarves' caravan over many years (8.44, D272): how often it runs
//                                              late, its accidents, its mood's spread, what it brings
//
// The simulated player strikes `strike` ms after each splash (a range, drawn
// from its own stream), takes the first perk on offer (or the one named with
// perks=passive|active, or one named in prefer=), uses every ability as soon as it can, takes the
// last choice an event offers (staying out, never a trip to town), keeps every catch, its bucket emptied
// whenever it fills as a trip to town or the stew would (D219), and the first of two finds. Nothing here
// changes the game; it reads what the engine does, so the numbers move when content or rules do.

import { pathToFileURL } from 'node:url';
import { content } from '../src/generated/content.js';
import { newGame, levelFor } from '../src/engine/state.js';
import { castLine, chooseFind, strikeLine, tick, useAbility } from '../src/engine/game.js';
import { stackFish } from '../src/engine/fish.js';
import { activePerks, abilityStatus } from '../src/engine/abilities.js';
import { offers, owedLevels, takePerk } from '../src/engine/perks.js';
import { choose, openSlide } from '../src/engine/events.js';
import { diveStrike, endDive, landJump } from '../src/engine/dive.js';
import { STATS, rollStats } from '../src/engine/character.js';
import { createRng, deriveSeed } from '../src/rng.js';
import { diceFor } from '../src/dice.js';
import { runCaravan } from '../src/engine/caravan.js';
import { breadbasketGrade, GRADES } from '../src/engine/harvest.js';
import { cityMood } from '../src/engine/city.js';

/** @typedef {import('../src/engine/state.js').GameState} GameState */

/**
 * @typedef {Object} Options
 * @property {number} casts  Per game.
 * @property {number} games  Per class, each from its own seed.
 * @property {string[]} classes
 * @property {[number, number]} strike  The player's reaction, in ms after the splash.
 * @property {'first' | 'passive' | 'active'} perks
 * @property {string[]} prefer  Perk ids taken whenever offered, before `perks` picks: the Fighter's Overwhelm sits
 *   at level 7 beside Ambidextrous Angling, which sorts first and does nothing yet, so `first` never takes it.
 * @property {'rolled' | 'min' | 'max' | number[]} stats  Rolled as a new game does, the class's total at one end (`pinned`),
 *   or [skill, fishFind, lootFind].
 * @property {(state: GameState, events: any[]) => GameState} [onEvents]  For scripts trying a rule before it is
 *   built: sees what each cast and ability brought, and may change the state that follows.
 * @property {(state: GameState) => import('../src/engine/values.js').Source[]} [extraFor]  For the same: sources
 *   added to each cast as it goes out, as the ?dev bench's are.
 */

/**
 * What one class's games added up to.
 * @typedef {Object} Tally
 * @property {number} casts
 * @property {Record<string, number>} results  caught, escaped, missed, landed, too-early…
 * @property {Record<string, number>} found  fish, junk, treasure, empty, consumable
 * @property {Record<string, number>} rarity  Of the fish caught.
 * @property {number} rift  Rift fish caught.
 * @property {number} xp  From everything: casts, abilities, events.
 * @property {number} whiteXp  Of that, the Rogue's XP for white items found (D214).
 * @property {{ fights: number, skill: number }} known  Fights against a fish Look Underwater has shown, and the
 *   Skill it gave on them, summed (D217).
 * @property {number[]} levelAt  Casts to reach each level, summed over the games that got there.
 * @property {number[]} levelGames  How many games reached each level.
 * @property {number} abilities  Abilities used.
 * @property {number} events  Events started.
 * @property {number} meter  Times the event meter emptied (R10.2, D202), whether or not an event was left to start.
 * @property {Record<string, number>} perks  How many games ended holding each perk.
 */

/**
 * Plays one game.
 * @param {string} classId
 * @param {number} seed
 * @param {Options} options
 * @param {Tally} tally  Added to.
 */
function playGame(classId, seed, options, tally) {
  const start = diceFor(createRng(deriveSeed(seed, 'sim-start')));
  const reaction = diceFor(createRng(deriveSeed(seed, 'sim-reaction')));
  /** @type {GameState} */
  const { own, points, rolled } = content.classes[classId].stats;
  /**
   * The class's fixed total (D213) at one end: max, every rolled point on its own stat; min, its own stat only its
   * points, the rolled ones shared out over the other two (an odd one to the first).
   * @param {'min' | 'max'} end
   */
  const pinned = (end) => {
    const stats = { fishingSkill: 0, fishFind: 0, lootFind: 0 };
    stats[own] = points + (end === 'max' ? rolled : 0);
    if (end === 'min') {
      const others = STATS.filter((k) => k !== own);
      for (let n = 0; n < rolled; n++) stats[others[n % 2]]++;
    }
    return stats;
  };
  const given = options.stats;
  const stats = Array.isArray(given)
    ? { fishingSkill: given[0], fishFind: given[1], lootFind: given[2] }
    : given === 'rolled' ? rollStats(classId, start) : pinned(given);
  let state = newGame({ seed, character: { name: 'Sim', gender: 'f', classId, stats, luck: 0, xp: 0 } });
  let now = 0;
  let level = 0;
  // Levels from anything: casts, abilities, events.
  const noteLevels = (/** @type {number} */ casts) => {
    const reached = levelFor(state.character.xp);
    for (let l = level + 1; l <= reached; l++) {
      tally.levelAt[l] = (tally.levelAt[l] ?? 0) + casts;
      tally.levelGames[l] = (tally.levelGames[l] ?? 0) + 1;
    }
    level = Math.max(level, reached);
  };
  for (let n = 0; n < options.casts; n++) {
    state = settle(state, options, tally);
    noteLevels(n);
    const out = castLine(state, now, { extra: options.extraFor ? options.extraFor(state) : [] });
    if (out.cast.phase === 'idle') {
      if (process.env.SIM_DEBUG) console.error(classId, seed, n, JSON.stringify(out.events), state.event, Boolean(state.pendingCatch), state.equipped.rod);
      break;
    }
    const cast = out.cast;
    const bite = tick(out.state, cast, cast.biteAt);
    const ms = reaction.getRandomNumber(options.strike[0], options.strike[1]);
    let done = strikeLine(bite.state, bite.cast, cast.biteAt + ms);
    // A fish's manoeuvre (D141): answered as quickly as the strike was.
    if (done.cast.phase === 'fight') done = strikeLine(done.state, done.cast, done.cast.fightAt + ms);
    if (done.cast.phase !== 'done') done = tick(bite.state, bite.cast, cast.biteAt + 60000);
    // A missed splash: pull out in the pause, so every cast is one cast.
    const missed = done.cast.phase === 'done' && done.cast.outcome.result === 'missed';
    if (missed) done = { ...strikeLine(done.state, done.cast, /** @type {any} */ (done.cast).endedAt + 1), events: done.events };
    tallyCast(done, tally);
    // The meter empties when it fires; a cast that adds to it otherwise leaves it above 0.
    if (state.eventMeter > 0 && done.state.eventMeter === 0) tally.meter++;
    state = options.onEvents ? options.onEvents(done.state, done.events) : done.state;
    noteLevels(n + 1);
    tally.casts++;
    now += 20000;
  }
  tally.xp += state.character.xp;
  for (const id of Object.values(state.character.perks)) tally.perks[id] = (tally.perks[id] ?? 0) + 1;
}

/**
 * Everything the player is asked between casts: perks, a full bucket, two
 * treasures, an open event; then any ability that can be used.
 * @param {GameState} state
 * @param {Options} options
 * @param {Tally} tally  Abilities used.
 */
function settle(state, options, tally) {
  for (let guard = 0; guard < 50; guard++) {
    if (owedLevels(state).length) {
      const offer = offers(state, owedLevels(state)[0]);
      const want = offer.find((id) => options.prefer.includes(id))
        ?? (options.perks === 'first' ? offer[0] : offer.find((id) => content.perks[id].kind === options.perks) ?? offer[0]);
      state = takePerk(state, want);
    } else if (state.pendingCatch) {
      // Every catch kept (D219): the bucket emptied, as a trip to town or the stew would, nothing back in the
      // pool, and the fish waiting goes in, still lighting Gut or Bend Reality (D215).
      const kept = structuredClone(state);
      kept.bucket = [];
      stackFish(kept.bucket, /** @type {import('../src/engine/fish.js').FishInstance} */ (kept.pendingCatch));
      kept.pendingCatch = null;
      state = kept;
    }
    else if (state.jump) {
      // Jump In without Deep Dive (D218): the target clicked at once.
      state = landJump(state).state;
    }
    else if (state.dive) {
      // The dive (R20.3): every fish struck at, as a quick player would.
      const struck = state.dive.fish.findIndex((f) => !f.struck);
      state = struck >= 0 && !state.pendingCatch ? diveStrike(state, struck).state : endDive(state).state;
    }
    else if (state.pendingFind) {
      const kept = chooseFind(state, state.pendingFind[0]);
      tallyWhiteXp(kept.events, tally);
      state = kept.state;
    }
    else if (state.event) {
      const slide = openSlide(state);
      state = slide?.choices.length ? choose(state, /** @type {any} */ (slide.choices.at(-1)).index).state : { ...state, event: null };
    } else {
      // An ability, then round again: Jump In can fill the bucket.
      const id = activePerks(state).find((a) => abilityStatus(state, a).usable);
      const used = id ? useAbility(state, id) : null;
      if (!used || used.state === state) break;
      tally.abilities++;
      tallyWhiteXp(used.events, tally);
      state = options.onEvents ? options.onEvents(used.state, used.events) : used.state;
    }
  }
  return state;
}

/**
 * @param {{ state: GameState, cast: any, events: any[] }} done
 * @param {Tally} tally
 */
function tallyCast(done, tally) {
  const result = done.cast.phase === 'done' ? done.cast.outcome.result : 'unfinished';
  tally.results[result] = (tally.results[result] ?? 0) + 1;
  for (const e of done.events) {
    if (e.type === 'caught') {
      tally.found.fish = (tally.found.fish ?? 0) + 1;
      tally.rarity[e.fish.rarity] = (tally.rarity[e.fish.rarity] ?? 0) + 1;
      if (content.fish[e.fish.species]?.rift) tally.rift++;
    }
    if (e.type === 'found') {
      const kind = content.items[e.item].category;
      tally.found[kind] = (tally.found[kind] ?? 0) + 1;
    }
    if (e.type === 'empty') tally.found.empty = (tally.found.empty ?? 0) + 1;
    if (e.type === 'event-started') tally.events++;
  }
  tallyWhiteXp(done.events, tally);
  // Look Underwater's Skill on the roll (D217), on a fish the roll was made against.
  const line = done.cast.line;
  const known = line?.kind === 'fish' && (result === 'caught' || result === 'escaped') ? line.player.mods.find((/** @type {{ label: string }} */ m) => m.label === 'look-underwater') : null;
  if (known) {
    tally.known.fights++;
    tally.known.skill += known.value;
  }
}

/** The events of an item found (`takeItem` in src/engine/game.js). */
const FINDS = new Set(['found', 'greedy', 'gutted', 'kept', 'gear-item', 'champion-recovered']);

/**
 * The XP white items gave (D214): each event of an item found carries it as `xp`.
 * @param {any[]} events
 * @param {Tally} tally
 */
function tallyWhiteXp(events, tally) {
  for (const e of events) if (FINDS.has(e.type)) tally.whiteXp += e.xp ?? 0;
}

/**
 * Plays every game for every class.
 * @param {Partial<Options>} [given]
 * @returns {Record<string, Tally>}
 */
export function simulate(given = {}) {
  /** @type {Options} */
  const options = { casts: 500, games: 20, classes: Object.keys(content.classes), strike: [250, 900], perks: 'first', prefer: [], stats: 'rolled', ...given };
  /** @type {Record<string, Tally>} */
  const out = {};
  for (const classId of options.classes) {
    /** @type {Tally} */
    const tally = { casts: 0, results: {}, found: {}, rarity: {}, rift: 0, xp: 0, whiteXp: 0, known: { fights: 0, skill: 0 }, levelAt: [], levelGames: [], abilities: 0, events: 0, meter: 0, perks: {} };
    for (let g = 0; g < options.games; g++) playGame(classId, 1000 + g, options, tally);
    out[classId] = tally;
  }
  return out;
}

/** @param {number} n @param {number} of */
const pct = (n, of) => (of ? `${((100 * n) / of).toFixed(1)}%` : '-');

/**
 * The report, as text.
 * @param {Record<string, Tally>} results
 * @param {Options} options
 */
export function report(results, options) {
  const lines = [`${options.games} games of ${options.casts} casts per class; strike ${options.strike[0]}-${options.strike[1]} ms after the splash; perks: ${options.perks}${options.prefer?.length ? ` (preferring ${options.prefer.join(', ')})` : ''}; stats: ${options.stats}.`, ''];
  for (const [classId, t] of Object.entries(results)) {
    const casts = t.casts || 1;
    lines.push(`## ${classId}`);
    lines.push(`  outcomes   ${Object.entries(t.results).sort(([, a], [, b]) => b - a).map(([k, v]) => `${k} ${pct(v, casts)}`).join(', ')}`);
    lines.push(`  brought up ${Object.entries(t.found).sort(([, a], [, b]) => b - a).map(([k, v]) => `${k} ${pct(v, casts)}`).join(', ')}`);
    lines.push(`  fish       ${['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary'].filter((r) => t.rarity[r]).map((r) => `${r} ${pct(t.rarity[r], t.found.fish ?? 0)}`).join(', ')}${t.rift ? `; rift ${pct(t.rift, t.found.fish ?? 0)}` : ''}`);
    const fought = (t.results.caught ?? 0) + (t.results.escaped ?? 0);
    const known = t.known.fights ? `; ${pct(t.known.fights, fought)} against a fish looked at, +${(t.known.skill / t.known.fights).toFixed(1)} Skill on those` : '';
    lines.push(`  fights     ${fought} rolled against a fish; lost ${pct(t.results.escaped ?? 0, fought)}${known}`);
    lines.push(`  XP         ${(t.xp / casts).toFixed(2)} per cast${t.whiteXp ? `, of it ${(t.whiteXp / casts).toFixed(2)} from white items` : ''}`);
    const levels = t.levelGames.map((g, l) => (g ? `L${l} ${Math.round(t.levelAt[l] / g)} (${g}/${options.games})` : '')).filter(Boolean);
    lines.push(`  levels     ${levels.join(', ') || 'none reached'}   (mean casts to reach; games that did)`);
    lines.push(`  abilities  ${(t.abilities / (options.games || 1)).toFixed(1)} used per game; events ${(t.events / (options.games || 1)).toFixed(1)} per game (${(t.events / casts).toFixed(3)} per cast); the meter fired ${(t.meter / (options.games || 1)).toFixed(1)} times per game`);
    lines.push(`  perks held ${Object.entries(t.perks).sort(([, a], [, b]) => b - a).map(([id, n]) => `${id} ${n}/${options.games}`).join(', ')}`);
    lines.push('');
  }
  return lines.join('\n');
}

/** @param {string[]} argv */
function parseArgs(argv) {
  /** @type {Partial<Options>} */
  const o = {};
  for (const arg of argv) {
    const [k, v] = arg.split('=');
    if (k === 'casts' || k === 'games') o[k] = Number(v);
    else if (k === 'class') o.classes = v.split(',');
    else if (k === 'strike') {
      const [a, b] = v.split('..').map(Number);
      o.strike = [a, b ?? a];
    } else if (k === 'perks' && (v === 'first' || v === 'passive' || v === 'active')) o.perks = v;
    else if (k === 'prefer' && v.split(',').every((id) => content.perks[id])) o.prefer = v.split(',');
    else if (k === 'stats' && (v === 'rolled' || v === 'min' || v === 'max')) o.stats = v;
    else if (k === 'stats' && /^-?\d+,-?\d+,-?\d+$/.test(v)) o.stats = v.split(',').map(Number);
    else throw new Error(`unknown option "${arg}" (casts=, games=, class=, strike=a..b, perks=first|passive|active, prefer=perk,perk, stats=rolled|min|max|S,F,L)`);
  }
  return o;
}

/**
 * The dwarves' caravan over many years (8.44, D272), on its own world (`runCaravan`: the weather, the harvest, the
 * moods), each seed from the start of spring: per season, how often it arrives late and by how much, the shrunk stays,
 * the grim return nights, the accidents, the grades, the mood's spread at each arrival and its reasons, the size, and
 * the day it reaches the town; and the grain trade (8.45, D273): the Breadbasket's grades, and how often the City and
 * Ferrstad are Tense over the tariffs under each.
 * @param {{ years: number, seeds: number }} o
 */
export function caravanReport(o) {
  /** @type {import('../src/engine/caravan.js').Journey[]} */
  const all = [];
  // The grain trade (8.45, D273): each day, the Breadbasket's grade and whether each place is Tense over the tariffs.
  /** @type {Record<string, { days: number, city: number, ferrstad: number, cityTense: number, ferrstadTense: number }>} */
  const grain = {};
  /** @type {Record<string, number>} */
  const grades = {};
  const tariffs = content.rules.city.grain.reason;
  const day = (/** @type {any} */ w) => {
    const g = breadbasketGrade(w);
    const b = (grain[g] ??= { days: 0, city: 0, ferrstad: 0, cityTense: 0, ferrstadTense: 0 });
    b.days++;
    for (const place of /** @type {const} */ (['city', 'ferrstad'])) {
      const m = cityMood(w, place);
      if (m.mood === 'tense') b[`${place}Tense`]++;
      if (m.mood === 'tense' && m.reason === tariffs) b[place]++;
    }
  };
  for (let seed = 1; seed <= o.seeds; seed++)
    runCaravan(seed, 112 * o.years, {
      home: (j) => all.push(j),
      day,
      graded: (g) => {
        grades[g] = (grades[g] ?? 0) + 1;
      },
    });
  const pct = (/** @type {number} */ n, /** @type {number} */ of) => `${((100 * n) / Math.max(1, of)).toFixed(0)}%`;
  /** @param {import('../src/engine/caravan.js').Journey[]} list @param {(j: import('../src/engine/caravan.js').Journey) => unknown} f */
  const spread = (list, f) => {
    /** @type {Map<string, number>} */
    const m = new Map();
    for (const j of list) m.set(String(f(j)), (m.get(String(f(j))) ?? 0) + 1);
    return [...m].sort(([a], [b]) => (Number(a) - Number(b)) || a.localeCompare(b)).map(([k, n]) => `${k} ${pct(n, list.length)}`).join(', ');
  };
  const lines = [`The dwarves' caravan: ${all.length} journeys, ${o.years} years on each of ${o.seeds} seeds (D272)`];
  for (const season of ['spring', 'autumn']) {
    const list = all.filter((j) => j.season === season);
    /** @type {Record<string, number>} */
    const reasons = {};
    for (const j of list) for (const r of [...(j.out?.reasons ?? []), ...(j.back?.reasons ?? [])]) reasons[r] = (reasons[r] ?? 0) + 1;
    lines.push(
      '',
      `${season} (${list.length})`,
      `  reaches the town on day   ${spread(list, (j) => ((j.out?.arrive ?? 0) % 28) + 1)}`,
      `  days late, way out        ${spread(list, (j) => j.out?.late)}`,
      `  days late, way back       ${spread(list, (j) => j.back?.late)}`,
      `  nights in town, way out   ${spread(list, (j) => j.out?.nights)}`,
      `  days in the City          ${spread(list, (j) => j.city?.days)}`,
      `  grim return night         ${pct(list.filter((j) => j.back?.grim).length, list.length)}`,
      `  home after its season     ${pct(list.filter((j) => Math.floor((j.home ?? 0) / 28) !== Math.floor(j.leave / 28)).length, list.length)}`,
      `  accidents                 ${pct(list.filter((j) => j.accident).length, list.length)} (${spread(list.filter((j) => j.accident), (j) => j.accident?.clean ? 'bandits beaten off' : j.accident?.kind)})`,
      `  ${season === 'autumn' ? "Ferrstad's harvest" : 'the goods'}${season === 'autumn' ? '        ' : '                 '}${spread(list, (j) => j.grade)}`,
      `  mood, way out             ${spread(list, (j) => j.out?.mood)}`,
      `  mood, way back            ${spread(list, (j) => j.back?.mood)}`,
      `  reasons (both arrivals)   ${Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${pct(n, 2 * list.length)}`).join(', ')}`,
      `  size                      ${spread(list, (j) => j.size)}`,
      `  brought to the pot        ${(list.reduce((n, j) => n + (j.out?.brings.length ?? 0) + (j.back?.brings.length ?? 0), 0) / Math.max(1, list.length)).toFixed(1)} items a journey`,
    );
  }
  const graded = Object.values(grades).reduce((a, b) => a + b, 0);
  lines.push(
    '',
    `The grain trade (8.45, D273): the Breadbasket's harvest over ${graded} years`,
    `  graded                    ${GRADES.map((g) => `${g} ${pct(grades[g] ?? 0, graded)}`).join(', ')}`,
    '  days Tense over the tariffs (and Tense at all), by the grade then holding:',
    ...GRADES.filter((g) => grain[g]).map((g) => {
      const b = grain[g];
      return `  ${g.padEnd(12)} the City ${pct(b.city, b.days)} (${pct(b.cityTense, b.days)}), Ferrstad ${pct(b.ferrstad, b.days)} (${pct(b.ferrstadTense, b.days)}), over ${b.days} days`;
    }),
  );
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === 'caravan') {
  /** @type {{ years: number, seeds: number }} */
  const o = { years: 200, seeds: 5 };
  for (const arg of process.argv.slice(3)) {
    const [k, v] = arg.split('=');
    if ((k === 'years' || k === 'seeds') && Number(v) > 0) o[k] = Number(v);
    else throw new Error(`unknown option "${arg}" (caravan years=, seeds=)`);
  }
  console.log(caravanReport(o));
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const given = parseArgs(process.argv.slice(2));
  const options = /** @type {Options} */ ({ casts: 500, games: 20, classes: Object.keys(content.classes), strike: [250, 900], perks: 'first', prefer: [], stats: 'rolled', ...given });
  console.log(report(simulate(options), options));
}
