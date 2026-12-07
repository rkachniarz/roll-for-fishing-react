// Phase 16's rules stood in on the engine as it was before them (D213-D219), without changing the game: the numbers
// D219 records came from here. For 16.6, to tell a bug in the build from a rough stand-in; delete it once Phase 16
// is built and measured. It stands in on the engine before 16.1 (commit 81c3211): from 16.1 on, the content's Fish
// Find is already on the d20 and the third stat is Loot Find, so run it from a checkout of that commit
// (`git worktree add ../rff-before 81c3211`) to reproduce D219.
//
//   node tools/sim-stand-in.mjs                  every class at every split it can roll, weighted by the odds
//   node tools/sim-stand-in.mjs run <class> S F L [first|active]   one split, as a JSON line
//   SKIP=bucket,overwhelm,jumpin node tools/sim-stand-in.mjs …    leave those pieces out
//
// What is stood in, and how:
//   16.1 Fish Find at 5% a point: the stat x5 on the d100; the content's Fish Find bonuses rounded to steps of 5.
//   16.2 Loot Find: +5 Stuff Find and +1 Treasure Find a point; the Rogue's flat +10 Stuff Find gone.
//   16.3 Each class 2 in its own stat and 2 rolled: every split, weighted (1/9 both on one stat, 2/9 split).
//   16.4 Fish one point easier, their XP kept.
//   16.5 The Rogue: XP of half its level, rounded up, for each white item found.
//   16.8 Magpie Eye +1 Loot Find; Battle Focus a fixed 13-cast cooldown, Full Force 10.
//   16.9 The player keeps every catch (D219): the bucket is never full (trimmed at 12), so Gut and Bend Reality light.
//   16.10 Ever-Summoning: Summon Fish lasts 3 casts, its cooldown after the third.
//   16.11 Look Underwater the Wizard's level 3 (with Recall; the sim takes it, sorting first); +1/+2/+3 Skill by
//         looks, APPROXIMATED: before each cast a pool fish is drawn as the engine would (fromPool x fullness) and
//         its bonus added, whichever fish then bites. Rift Fishing taken at the Wizard's level 4.
//   16.12 Jump In: the escaped fish's XP, no roll, 10-cast cooldown; the dive only with the level-5 passive;
//         Overwhelm at level 7 (Ambidextrous Angling left out: it does nothing).
// Not stood in: 16.7 (the sim takes Fence, which changes no counts), 16.13 (nothing is let go when all is kept).

import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url).href;
const OWN_STAT = { 'fish-fighter': 0, 'fishing-wizard': 1, 'rogue-fisher': 2 };

if (process.argv[2] === 'run') await runOne(process.argv.slice(3));
else await runAll();

/**
 * One class at one split: the stand-ins applied to this process's content, then the sim.
 * @param {string[]} args  class, skill, find, loot, [perks]
 */
async function runOne([classId, ...rest]) {
  const [skill, find, loot] = rest.slice(0, 3).map(Number);
  const perks = /** @type {'first' | 'active'} */ (rest[3] ?? 'first');
  const { content } = await import(ROOT + 'src/generated/content.js');
  const { simulate } = await import(ROOT + 'tools/sim.mjs');
  const { levelFor } = await import(ROOT + 'src/engine/state.js');
  const { poolKey } = await import(ROOT + 'src/engine/game.js');
  const { createRng, deriveSeed } = await import(ROOT + 'src/rng.js');
  const P = /** @type {Record<string, any>} */ (content.perks);
  const skip = new Set((process.env.SKIP ?? '').split(',').filter(Boolean));

  // 16.1
  const seen = new Set();
  (function walk(/** @type {any} */ o) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (typeof o.value === 'string' && /fishFind$/i.test(o.value) && typeof o.add === 'number' && Math.abs(o.add) < 100 && o.add !== 0) {
      o.add = Math.sign(o.add) * Math.max(1, Math.round(Math.abs(o.add) / 5)) * 5;
    }
    for (const v of Object.values(o)) walk(v);
  })(content);
  // 16.2, 16.4
  const cls = /** @type {any} */ (content.classes[classId]);
  cls.effects = (cls.effects ?? []).filter((/** @type {any} */ e) => e.value !== 'stuffFind');
  if (loot) cls.effects.push({ value: 'stuffFind', add: 5 * loot });
  cls.effects.push({ value: 'fishDifficulty', add: -1 }, { value: 'fishXp', add: 1 });
  // 16.8
  P['magpie-eye'].effects = [{ value: 'stuffFind', add: 5 }, { value: 'treasureFind', add: 1 }];
  P['battle-focus'].cooldown = { casts: 13 };
  P['full-force'].cooldown = { casts: 10 };
  // 16.10
  P['ever-summoning'].retired = true;
  P['ever-summoning-3'] = { id: 'ever-summoning-3', class: 'fishing-wizard', level: 5, kind: 'passive', name: 'x', description: 'x' };
  // 16.11
  P['look-underwater'].level = 3;
  if (classId === 'fishing-wizard') {
    P['rift-fishing'].level = 4;
    content.rules.levels.universal = content.rules.levels.universal.filter((/** @type {number} */ l) => l !== 4);
  }
  // 16.12
  if (!skip.has('overwhelm')) P['overwhelm'].level = 7;
  if (!skip.has('jumpin')) P['deep-dive'] = { id: 'deep-dive', class: 'fish-fighter', level: 5, kind: 'passive', name: 'x', description: 'x' };

  const has = (/** @type {any} */ state, /** @type {string} */ id) => Object.values(state.character.perks).includes(id);
  const count = { whiteXp: 0, jumpIns: 0, dives: 0, lookBonus: 0, lookCasts: 0, summons: 0 };
  const inBucket = (/** @type {any} */ s) => s.bucket.reduce((/** @type {number} */ n, /** @type {any} */ b) => n + b.count, 0);

  /** @param {any} state @param {any[]} events */
  const onEvents = (state, events) => {
    let next = state;
    const copy = () => {
      if (next === state) next = structuredClone(state);
      return next;
    };
    // 16.5
    if (classId === 'rogue-fisher') {
      let add = 0;
      for (const e of events) {
        if (['found', 'greedy', 'gutted'].includes(e.type) && e.item && content.items[e.item]?.category === 'stuff') add += Math.ceil(Math.max(levelFor(state.character.xp), 1) / 2);
      }
      if (add) {
        copy().character.xp += add;
        count.whiteXp += add;
      }
    }
    // 16.12: Jump In without the dive perk: the escaped fish, its XP, no roll.
    if (!skip.has('jumpin') && events.some((e) => e.type === 'lit' && e.perk === 'jump-in') && !has(state, 'deep-dive')) {
      const s = copy();
      s.character.xp += s.lit['jump-in'].fish.xp;
      delete s.lit['jump-in'];
      s.cooldowns['jump-in'] = { casts: 10, pending: true };
      count.jumpIns++;
    }
    if (events.some((e) => e.type === 'dive-started')) count.dives++;
    // 16.10
    if (has(state, 'ever-summoning-3') && state.buffs.some((/** @type {any} */ x) => x.source === 'summon-fish' && x.pending && !x.three)) {
      const s = copy();
      Object.assign(s.buffs.find((/** @type {any} */ x) => x.source === 'summon-fish' && x.pending && !x.three), { attempts: 3, three: true });
      if (s.cooldowns['summon-fish']) s.cooldowns['summon-fish'].casts += 2;
      count.summons++;
    }
    // 16.9: every catch kept, the bucket never full.
    if (!skip.has('bucket') && inBucket(next) >= 12) {
      const s = copy();
      while (inBucket(s) >= 12) s.bucket.shift();
    }
    return next;
  };

  // 16.11, approximated, from its own stream so it moves no other draws.
  const rngs = new Map();
  /** @param {any} state */
  const extraFor = (state) => {
    if (!has(state, 'look-underwater')) return [];
    if (!rngs.has(state.seed)) rngs.set(state.seed, createRng(deriveSeed(state.seed, 'stand-in-look')));
    const rng = rngs.get(state.seed);
    const pool = state.escaped[poolKey(state)] ?? [];
    const size = state.pools?.[poolKey(state)]?.size ?? pool.length;
    const share = (content.rules.pool.fromPool / 100) * Math.min(1, size > 0 ? pool.length / size : 0);
    if (!pool.length || rng.next() >= share) return [];
    const bonus = Math.min(pool[Math.floor(rng.next() * pool.length)].looks ?? 0, 3);
    count.lookCasts++;
    count.lookBonus += bonus;
    return bonus ? [{ label: 'known', effects: [{ value: 'fishingSkill', add: bonus }] }] : [];
  };

  const games = 50;
  const r = simulate({ casts: 1000, games, classes: [classId], stats: [skill, 5 * find, loot], perks, onEvents, extraFor })[classId];
  const fought = (r.results.caught ?? 0) + (r.results.escaped ?? 0);
  const level = (/** @type {number} */ l) => (r.levelGames[l] ? { casts: r.levelAt[l] / r.levelGames[l], games: r.levelGames[l] } : null);
  console.log(JSON.stringify({
    classId, split: [skill, find, loot], perks, casts: r.casts,
    bites: fought / r.casts, lost: (r.results.escaped ?? 0) / fought,
    fish: (r.found.fish ?? 0) / r.casts, stuff: (r.found.stuff ?? 0) / r.casts, treasure: (r.found.treasure ?? 0) / r.casts,
    xp: r.xp / r.casts, abilities: r.abilities / games,
    per: { whiteXp: count.whiteXp / r.casts, jumpIns: count.jumpIns / games, dives: count.dives / games, summons: count.summons / games, lookBonus: count.lookCasts ? count.lookBonus / count.lookCasts : 0 },
    levels: Object.fromEntries([3, 5, 7, 8].map((l) => [l, level(l)])), games,
  }));
}

/** Every class at every split, each in its own process (the stand-ins change that process's content). */
async function runAll() {
  /** @type {[string, number, number, number, number][]} */
  const jobs = [];
  for (const [classId, own] of Object.entries(OWN_STAT)) {
    for (let a = 0; a < 3; a++) {
      for (let b = a; b < 3; b++) {
        const split = [0, 0, 0];
        split[own] += 2;
        split[a]++;
        split[b]++;
        jobs.push([classId, ...split, a === b ? 1 / 9 : 2 / 9]);
      }
    }
  }
  const self = fileURLToPath(import.meta.url);
  /** @type {any[]} */
  const rows = [];
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const [classId, s, f, l, weight] = jobs[next++];
      const out = await new Promise((resolve, reject) => {
        let text = '';
        const child = spawn(process.execPath, [self, 'run', classId, String(s), String(f), String(l)], { stdio: ['ignore', 'pipe', 'inherit'] });
        child.stdout.on('data', (d) => (text += d));
        child.on('close', (code) => (code === 0 ? resolve(text) : reject(new Error(`${classId} ${s}/${f}/${l} failed`))));
      });
      rows.push({ ...JSON.parse(/** @type {string} */ (out)), weight });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, worker));

  const pct = (/** @type {number} */ x) => `${(100 * x).toFixed(0)}%`;
  for (const classId of Object.keys(OWN_STAT)) {
    const rs = rows.filter((r) => r.classId === classId).sort((a, b) => b.xp - a.xp);
    console.log(`\n## ${classId}\nsplit\tbites\tlost\tfish\twhite\ttreas\tXP/cast\tL5\tL7`);
    const avg = { w: 0, xp: 0, bites: 0, lost: 0, stuff: 0, l5: 0, l7: 0, l7g: 0 };
    for (const r of rs) {
      avg.w += r.weight;
      avg.xp += r.weight * r.xp;
      avg.bites += r.weight * r.bites;
      avg.lost += r.weight * r.lost;
      avg.stuff += r.weight * r.stuff;
      avg.l5 += r.weight * (r.levels[5]?.casts ?? 1000);
      if (r.levels[7]) {
        avg.l7 += r.weight * r.levels[7].casts * r.levels[7].games;
        avg.l7g += r.weight * r.levels[7].games;
      }
      const l7 = r.levels[7] ? `${Math.round(r.levels[7].casts)} (${r.levels[7].games}/${r.games})` : '-';
      console.log([r.split.join('/'), pct(r.bites), pct(r.lost), pct(r.fish), pct(r.stuff), `${(100 * r.treasure).toFixed(1)}%`, r.xp.toFixed(2), Math.round(r.levels[5]?.casts ?? 0), l7].join('\t'));
    }
    console.log(`rolled: XP/cast ${(avg.xp / avg.w).toFixed(2)}, bites ${pct(avg.bites / avg.w)}, lost ${pct(avg.lost / avg.w)}, white ${pct(avg.stuff / avg.w)}, level 5 in ${Math.round(avg.l5 / avg.w)} casts, level 7 in ${avg.l7g ? Math.round(avg.l7 / avg.l7g) : '-'} (${pct(avg.l7g / 50 / avg.w)} of games)`);
  }
}
