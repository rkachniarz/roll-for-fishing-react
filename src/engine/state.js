// @ts-check
// The game state: one serialisable object, saved whole after every resolved
// cast (docs/spec.md, R1; D13). It holds only the player's own state and ids,
// never a copy of content, so new and changed content shows up in old saves
// (D44). It also holds where every random stream has got to, so a reload
// carries on with the same dice (D53).
//
// Modifiers are never stored: they are worked out from the state each time
// (values.js). That rule is what the prototype's worst bugs taught (D1).

import { createRng, deriveSeed } from '../rng.js';
import { diceFor } from '../dice.js';
import { content } from '../generated/content.js';
import { weatherAt } from './weather.js';
import { clock, firstWeekdayRoll, seasonOfMonth, startTime } from './time.js';
import { emptyEquipment } from './equipment.js';
import { knownKey, locationList } from './knowledge.js';
import { fishWeight } from './fish.js';
import { firstFullMoon } from './sky.js';
import { WATER } from './features.js';
import { windStart } from './wind.js';
import { PLAYER_FIXED, playerLook } from './people.js';
import { rollStats } from './character.js';
import { carryNews, dayParts, firstFolk, startInn } from './inn.js';
import { emptyStew, fishPortions } from './stew.js';
import { rollJobsDay } from './inn-jobs.js';
import { startHarvest } from './harvest.js';
import { startCity } from './city.js';
import { startCaravan } from './caravan.js';
import { clampPoints, feelings, homePoints, startStandings } from './standings.js';

/** Bump with a migration below whenever the shape changes. */
export const SAVE_VERSION = 52;

/**
 * One stream per consumer (D4): drawing more from one never shifts another.
 * cast-timing: bite delays · fishing: the player's d20 · line: what is on the
 * line · effects: dice on effects · weather · scatter: where the bobber lands ·
 * bait: saving or losing bait · features: surface features appearing and drifting ·
 * events: the event meter and which event it picks · abilities: dice an
 * ability rolls when used (D96) · champions: class fish appearing and acting (D114) ·
 * taste: a raw fish sitting badly, and which fish a bowl of stew tastes of (D138) ·
 * pool: the fish a spot's pool is stocked with (D139) · fight: a fish's manoeuvre on the line (D141) ·
 * condition: how fat or thin each fish is, for its weight (D146) · tank: who eats whom in the aquarium (D152) ·
 * wind: which way the wind blows (D176) · gear: goblin gear's dice, rolled as the line goes out (D193) ·
 * minigames: what a minigame rolls when an event starts it (14.1) ·
 * omens: the green sun and the blood moon (D211) · inn: who is in the inn, rolled at sunrise (D248) ·
 * stew: what the inn's guests and the innkeeper's wife bring to the shared pot (D255) ·
 * jobs: the inn jobs, which is offered today and what one finds or brings (D258) ·
 * harvest: the farms' harvest graded late in summer, a die per ring (D259) ·
 * city: the City's mood, rolled once a game week (D260) · ferrstad: Ferrstad's mood, the same (D263) ·
 * caravan: the dwarves' caravan, each journey rolled as it is planned and what it brings as it arrives (D272) ·
 * tinker: the Tinker's stock as it changes, and what a mystery contraption does when used (D279).
 */
export const STREAMS = ['cast-timing', 'fishing', 'line', 'effects', 'weather', 'scatter', 'bait', 'features', 'events', 'abilities', 'champions', 'taste', 'pool', 'fight', 'condition', 'tank', 'wind', 'gear', 'minigames', 'omens', 'inn', 'stew', 'jobs', 'harvest', 'city', 'ferrstad', 'caravan', 'tinker'];

/**
 * @typedef {import('./fish.js').FishInstance & { tries?: number, wild?: boolean, looks?: number, since?: number,
 *   stays?: number, x?: number, y?: number, of?: number, n?: number, plain?: { difficulty: number, xp: number },
 *   event?: string }} PoolFish  A fish
 *   in a spot's pool (pool.js, D139, D156): one that got away or was released, with how many times it was met
 *   and `since` when (a game minute) and how many days it `stays` from then (1d4), or one the pool was stocked with, `wild` until the
 *   player meets it. `looks`: how many times the wizard has looked at it under the water. `x`, `y`: where it
 *   keeps on the water, for its shadow and a cast aimed at it. `of`: the school or big fish it belongs to, that
 *   feature's `born`; it has no place of its own. `n`: its number in its pool, to tell it apart. `plain`: only
 *   while on the line, what it goes back as (D157).
 *
 * @typedef {Object} Buff  A temporary modifier (R12). Lasts `casts` casts, `attempts` attempts at a
 *   catch (an ability's "next cast", D96) or `ms` real milliseconds.
 * @property {string} id
 * @property {string} source
 * @property {import('./values.js').Effect[]} effects
 * @property {boolean} [debuff]
 * @property {number} [casts]
 * @property {number} [attempts]
 * @property {boolean} [pending]  Added while a line was out: that cast doesn't use it up.
 * @property {number} [ms]
 * @property {number} [until]  Lasts until this game minute (R19.5): the stew, a potion, a night's rest.
 * @property {boolean} [holds]  With `until`: its time stands still while the player is in town or asleep (D172), the
 *   stew's.
 * @property {string[]} [label]  String keys naming it on the bar, when its id isn't a perk's.
 * @property {string} [item]  The item it is about: a piece of goblin gear rebuilding after a snap (8.19).
 * @property {string} [text]  A string key for a line about it on the bar, `{item}` filled with the item's name (8.19).
 *
 * @typedef {Object} GameState
 * @property {number} version
 * @property {number} seed
 * @property {Record<string, number>} streams  Each stream's state (D53).
 * @property {{ name: string, gender: 'm' | 'f', classId: string,
 *   stats: { fishingSkill: number, fishFind: number, lootFind: number },
 *   luck: number, xp: number, perks: Record<number, string>, look: import('./looks.js').Look }} character  `perks`:
 *   level -> the perk taken for it (perks.js, D96). `look`: how they look, picked in the creator (8.13, D187); their
 *   people is the look's (D188).
 * @property {string} location
 * @property {string | null} spot
 * @property {{ location: string, spot: string | null } | null} cameFrom  Where the player was before they came
 *   here (travel, an event's `go:`): where a place that hides sends them back to (D196). Null at a new game.
 * @property {number} time  Game minutes (time.js).
 * @property {number} [firstWeekday]  The first day's weekday, 0 for Monday to 6 (D202), rolled at a new game; left
 *   out, a Monday, as every game was before, so no save version. Read the weekday through `clockOf(state)`.
 * @property {number} [startedAt]  When the new game began, in game minutes (D229), for `needs: days`; left out in a
 *   game from before, which counts as having played long enough, so no save version.
 * @property {import('./weather.js').Weather} weather
 * @property {number} wind  The wind's cell on its hexflower (wind.js, D176): which way it blows. How strong is the weather's.
 * @property {Record<string, { id: string, count: number } | null>} equipped  Slot -> what is in it
 *   (equipment.js, D83). Equipped items aren't in the bags.
 * @property {{ id: string, count: number }[]} bags
 * @property {import('./fish.js').BucketStack[]} bucket  Each slot also counts the fish in it let go once already
 *   (`released`, D203); left out, none, so no save version.
 * @property {Record<string, number>} found  Item id -> how many ever found.
 * @property {Record<string, PoolFish[]>} escaped  Each spot's pool of fish, per location or
 *   location/spot (R3.6, D59, D139).
 * @property {Record<string, { season: string, size: number, at: number, room?: number, next?: number,
 *   chum?: import('./chum.js').Chum[] }>} pools  Each pool that has been
 *   stocked (pool.js, D139): the season it was rolled in, the number rolled, and the game minute its days
 *   are counted from. `chum`: the chum thrown in it still working (8.48, D280); left out, none, so no save version.
 * @property {(string | null)[]} [consumables]  The two consumable slots on the action bar (8.48, D280), each an
 *   item id in the bags or null (consumables.js); left out, both empty, so no save version.
 * @property {Buff[]} buffs
 * @property {import('./features.js').Feature[]} features  On the water now (R14).
 * @property {Record<string, import('./champions.js').Champion[]>} champions  Class fish, per location or
 *   location/spot (D114): they stay where they are until caught.
 * @property {import('./fish.js').FishInstance | null} [pendingCatch]  A fish landed with
 *   the bucket full, waiting for the player to choose one to let go (D59). No
 *   cast goes out until then.
 * @property {[string, string] | null} pendingFind  Two treasures or two white items that came up at once
 *   (Fence, D106, D214), waiting for the player to keep one. No cast goes out until then.
 * @property {{ casts: number, catches: number, fish: Record<string, BookEntry>, champions?: Record<string, number>, rarities?: Record<string, number> }} book  The
 *   accomplishments book (R4.2); `champions`: class -> how many caught (D114); `rarities`: rarity -> how many
 *   caught (8.22, `needs: caught epic 1`).
 * @property {Record<string, boolean | number | string>} flags  For events (R10).
 * @property {Record<string, string>} [quiet]  Chatter's calls quieted by a tap (8.25, D201): speaker -> the request
 *   it was making then (chatter.js, requestOf). Cosmetic; left out, none, so no save version.
 * @property {number} eventMeter  Fills with each cast; an event may start above 100 (events.js).
 * @property {{ id: string, slide: string, fish?: import('./fish.js').FishInstance } | null} event  The open event and its
 *   slide (D84); a `trigger: catch` event's fish, the one caught (14.2).
 *   No cast goes out until it ends.
 * @property {Record<string, number>} eventsSeen  Event id -> how many times it has started.
 * @property {Record<string, { cast: number, time: number }>} eventsLast  Event id -> the cast count and
 *   game time it last started, for a visitor who comes back (7.10).
 * @property {Record<string, import('./events.js').Timer>} timers  Timers events set (8.17), by name: when each runs
 *   out, and the place it is bound to ("while here").
 * @property {string | null} locked  A location an event holds the player at until another lets them
 *   go (R10.8, 7.6).
 * @property {Record<string, 'found' | 'heard'>} known  What the player knows of each location
 *   (knowledge.js): "lake:fish:roach", "lake:item:bent-fork", "lake:spot:swamp".
 * @property {Record<string, number>} castsAt  Casts gone out per location, for noticing spots (R11.8).
 * @property {Record<string, 'open' | 'closed'>} places  Locations opened (a hidden one, by its map fragments
 *   or an event) or closed (a quest's place, done), 8.2.
 * @property {number} missStreak  Splashes missed in a row (D64).
 * @property {Record<string, { casts?: number, ms?: number, pending?: boolean }>} cooldowns  Ability ->
 *   what's left of its cooldown (abilities.js, D96); `pending` until the next line goes out.
 * @property {Record<string, { fish?: import('./fish.js').FishInstance }>} lit  Abilities lit up by what
 *   just happened, and what they would act on, until the next cast goes out (D96).
 * @property {string | null} shop  The vendor whose barter window is open (R18.2), or the stew's.
 * @property {import('./stew.js').Stew} stew  The inn's shared pot (D255): every ingredient in it, the player's fish
 *   too, each with when it was brought and the portions left; and when the player last put a fish in (give to take).
 * @property {import('./fish.js').FishInstance[]} aquarium  Fish in the room's aquarium (R17.5).
 * @property {import('./dive.js').Dive | null} dive  The Fighter's dive under way (R20.3), with Deep Dive (D218).
 * @property {import('./dive.js').Jump | null} jump  Jump In under way without it (D218, D225): the fish that got
 *   away, out of the pool, waiting for the click that lands it.
 * @property {import('./minigames.js').Minigame | null} minigame  A minigame an event started (14.1), under way: the
 *   event waits on its slide until it's over.
 * @property {{ game: string, seed: number } | null} lastMinigame  The last seeded minigame played, for
 *   `play: … again` (D234): the same course raced again.
 * @property {{ day: number, fedUntil: number }} tank  The aquarium (D152): the game day its predators were last
 *   checked on, and the game minute a feeding lasts until.
 * @property {number} water  The water's temperature on the weather's scale (D149), following the air's.
 * @property {number} waterSlow  The water's own slow average: warmer than it, the water is warming (D153).
 * @property {'surface' | 'upper' | 'lower' | 'bottom' | null} lineDepth  The depth an adjustable line is set to
 *   (D148); it counts only while such a line is equipped.
 * @property {number} fullMoonAt  The game minute of the first full moon (D167), rolled once at a new game from
 *   its own stream, `moon`, which isn't kept; the moon's phase and place are worked out from it and the clock (sky.js).
 * @property {import('./omens.js').Omens} omens  The green sun and the blood moon that came, last of each (D211).
 * @property {import('./harvest.js').Harvest} harvest  The farms' harvest (D259): the year's spring and summer weather
 *   tallied so far, each ring's grade from the last grading late in summer, and when that was.
 * @property {import('./city.js').City} city  The City's mood (D260): its latest moods with their reasons, rolled once a
 *   game week from the `city` stream, the pushes waiting for the next roll, and what the inn has heard of it.
 * @property {import('./city.js').City} ferrstad  Ferrstad's mood (D263), the same, from the `ferrstad` stream, heard of
 *   from dwarf travellers.
 * @property {import('./caravan.js').Caravan} caravan  The dwarves' caravan (D272): the town's weather by day for its
 *   road, the last winter's tally, and this season's journey or the last, from the `caravan` stream.
 * @property {import('./tinker.js').Tinker} [tinker]  The Tinker's record of the player (D279): scrap credit, standing
 *   with him and his stock, from the `tinker` stream; none until the first visit (read it through `tinkerOf`).
 * @property {import('./standings.js').Standings} standings  The player's standing with each group and the groups met,
 *   and the dials between groups that the world has moved (D261); no stream: nothing in it is rolled.
 * @property {import('./inn.js').Inn} inn  Who is in the inn today, rolled at sunrise from the `inn` stream, what
 *   is remembered of everyone who has come, and the people about, who come and go (D242, D243, D248, D254).
 * @property {Record<string, string>} names  What the player has named, by the word an event's `name:` gives it
 *   (D250): `{ cat: 'Smudge' }`, read in event text as `{cat}`.
 * @property {Record<string, true>} tasted  Species the player has eaten, raw or in a bowl, and so
 *   knows the taste of (D138).
 */

/**
 * @typedef {{ size: number, weight?: number, location: string, spot: string | null, time: number,
 *   weather: { season: string, cell: number } }} BookRecord  A record, with where, when and in what weather;
 *   `weight` in grams (D146).
 *
 * @typedef {Object} BookEntry  One species in the book.
 * @property {number} caught
 * @property {number} totalSize  For the average.
 * @property {BookRecord} smallest
 * @property {BookRecord} largest
 * @property {BookRecord} [heaviest]  By weight (D146): the fattest fish can beat the longest.
 * @property {number} mostTries  The most times one fish got away before it was caught (R3.6).
 */

/**
 * @param {Object} options
 * @param {number} options.seed
 * @param {Omit<GameState['character'], 'look'> & { look?: GameState['character']['look'] }} options.character  Without a
 *   look, one rolled from the seed (people.js).
 * @param {number} [options.month]  This month outside (0 for January), from
 *   the page: the start leans towards its season (D85). The engine never reads
 *   a clock (D7); without it, the season in new-game.json.
 * @returns {GameState}
 */
export function newGame({ seed, character, month }) {
  const start = content.rules['new-game'];
  /** @type {Record<string, number>} */
  const streams = {};
  for (const label of STREAMS) streams[label] = deriveSeed(seed, label);
  // Once, at the start: its own stream, never stored (D4).
  const time = startTime(month === undefined ? start.weather.season : seasonOfMonth(month), diceFor(createRng(deriveSeed(seed, 'start'))));
  // The first full moon, once, at the start: its own stream, not kept either (D167).
  const fullMoonAt = firstFullMoon(time, diceFor(createRng(deriveSeed(seed, 'moon'))));
  // The first day's weekday, once, at the start: its own stream, not kept (D202).
  const firstWeekday = firstWeekdayRoll(diceFor(createRng(deriveSeed(seed, 'weekday'))));
  const weatherRng = createRng(streams.weather);
  const weather = weatherAt(clock(time).season, start.weather.cell, diceFor(weatherRng));
  streams.weather = weatherRng.state;
  // The inn's first people about (D254) and first day, rolled at once (D248): the first sunrise may be a day away.
  // The City's mood (D260) and Ferrstad's (D263), the start's, no die rolled: the inn's first travellers carry them.
  const city = startCity(time, firstWeekday);
  const ferrstad = startCity(time, firstWeekday, 'ferrstad');
  // The dwarves' caravan (D272), before the inn: a game may start with it arriving or lodging.
  const harvest = startHarvest(time);
  const caravanRng = createRng(streams.caravan);
  const caravan = startCaravan({ time, weather, harvest, ferrstad }, diceFor(caravanRng));
  streams.caravan = caravanRng.state;
  const innRng = createRng(streams.inn);
  const rolledInn = startInn(seed, time, diceFor(innRng), city, ferrstad, caravan);
  streams.inn = innRng.state;
  const look = character.look ?? playerLook(seed, character.gender);
  // Standings (D261): every group at the start, the player's own people's one step up and met (D277); the first day
  // keeps how the groups feel, for its seating.
  const standings = startStandings(time, look.people);
  const inn = { ...rolledInn, day: { ...rolledInn.day, feel: feelings({ standings, time }) } };
  // Today's inn jobs (D258), rolled at once as the inn's day is.
  const jobsRng = createRng(streams.jobs);
  const jobs = rollJobsDay({ time, character: { look } }, diceFor(jobsRng));
  streams.jobs = jobsRng.state;
  return {
    version: SAVE_VERSION,
    seed,
    streams,
    character: {
      ...character,
      luck: character.luck ?? 0,
      xp: character.xp ?? 0,
      perks: character.perks ?? {},
      look,
    },
    location: start.location,
    spot: start.spot,
    cameFrom: null,
    time,
    weather,
    wind: windStart(),
    equipped: {
      ...emptyEquipment(),
      ...Object.fromEntries(Object.entries(start.equipped).map(([slot, id]) => [slot, { id, count: 1 }])),
    },
    bags: [],
    bucket: [],
    found: {},
    escaped: {},
    pools: {},
    buffs: [],
    features: [],
    champions: {},
    pendingCatch: null,
    pendingFind: null,
    book: { casts: 0, catches: 0, fish: {}, champions: {}, rarities: {} },
    flags: {},
    eventMeter: 0,
    event: null,
    eventsSeen: {},
    eventsLast: {},
    timers: {},
    locked: null,
    known: {},
    castsAt: {},
    places: {},
    missStreak: 0,
    cooldowns: {},
    lit: {},
    shop: null,
    stew: { ...emptyStew(), jobs },
    aquarium: [],
    dive: null,
    jump: null,
    minigame: null,
    lastMinigame: null,
    tasted: {},
    names: {},
    lineDepth: null,
    water: weather.temperature,
    waterSlow: weather.temperature,
    tank: { day: 0, fedUntil: 0 },
    fullMoonAt,
    firstWeekday,
    startedAt: time,
    omens: {},
    inn,
    harvest,
    city,
    ferrstad,
    caravan,
    standings,
  };
}

/**
 * The dice for some of the state's streams. Draw from them, then call
 * `commit()` for the streams' new positions, to store in the next state.
 * @param {GameState} state
 */
export function diceFrom(state) {
  /** @type {Record<string, import('../rng.js').Rng>} */
  const rngs = {};
  /** @type {Record<string, ReturnType<typeof diceFor>>} */
  const dice = {};
  for (const label of STREAMS) {
    rngs[label] = createRng(state.streams[label]);
    dice[label] = diceFor(rngs[label]);
  }
  return {
    dice,
    commit: () => Object.fromEntries(STREAMS.map((label) => [label, rngs[label].state])),
  };
}

/**
 * The level for an amount of XP (§C.1).
 * @param {number} xp
 */
export function levelFor(xp) {
  const curve = content.rules.levels.xp;
  let level = 0;
  while (level + 1 < curve.length && xp >= curve[level + 1]) level++;
  return level;
}

// ---------- Saving ----------

/** A Fish Find from the d100 onto the d20 (D213): a fifth, rounded, a small one to at least ±1. @param {number} n */
const fifth = (n) => (n === 0 ? 0 : Math.sign(n) * Math.max(1, Math.round(Math.abs(n) / 5)));

/** The game values that were Fish Find on the d100 (D137, D148). */
const FISH_FIND = new Set(['fishFind', 'bottomFishFind', 'otherFishFind', 'surfaceFishFind', 'upperFishFind', 'lowerFishFind']);

/** A saved buff's effect, its Fish Find a fifth (a die on it a d2, as goblin gear's d6 became). @param {any} e */
const fifthEffect = (e) => (!FISH_FIND.has(e.value) ? e : { ...e, add: typeof e.add === 'number' ? fifth(e.add) : 'd2' });

/** A saved character's stats (16.1, 16.2): Fish Find a fifth, Treasure Find renamed Loot Find. @param {any} stats */
function fifthStats({ treasureFind, ...stats }) {
  return { ...stats, fishFind: fifth(stats.fishFind ?? 0), lootFind: stats.lootFind ?? treasureFind ?? 0 };
}

/** A saved fish yet to be fought, one point easier and worth as much XP (16.4). @param {any} fish */
const easier = (fish) => (typeof fish?.difficulty === 'number' ? { ...fish, difficulty: fish.difficulty - 1 } : fish);

/**
 * Migrations from each older version to the next. A save from version n goes
 * through MIGRATIONS[n], MIGRATIONS[n + 1]… up to SAVE_VERSION.
 * @type {Record<number, (save: any) => any>}
 */
const MIGRATIONS = {
  // 50 -> 51 (8.15, D277): each people starts one step up with its own group, at the bottom of Liked. An old save's
  // standing with that group moves up by as much, so what the player did since still counts on top, and the group is
  // met. The see-saw has no part in it: it is where they start, not an act. The stats and Luck a people brings are
  // worked out, not stored, so nothing else changes.
  50: (save) => {
    if (!save.standings || !save.character) return save;
    const people = save.character.look?.people ?? 'human';
    const home = homePoints(people);
    const points = { ...save.standings.points };
    for (const [group, by] of Object.entries(home)) points[group] = clampPoints((points[group] ?? 0) + /** @type {number} */ (by));
    const met = [...new Set([...Object.keys(home), ...(save.standings.met ?? [])])];
    return { ...save, standings: { ...save.standings, points, met } };
  },
  // 51 -> 52 (D279): the Tinker's trade, with a stream of its own, derived. His record (credit, standing, stock) is
  // left out until the first visit, as a new game's is.
  51: (save) => (typeof save.seed !== 'number' ? save : { ...save, streams: { ...save.streams, tinker: deriveSeed(save.seed, 'tinker') } }),
  // 49 -> 50 (D272): the dwarves' caravan as a sim of its own, with its own stream, derived, started as a new game's
  // (this season's journey planned at once). A caravan the old rolled day (D254) already brought this season counts as
  // done: the new journey is marked home, so it doesn't come twice; one still to come is the new sim's. The inn's
  // caravan takes the new shape; the master and his child lodge on as they were.
  49: (save) => {
    if (typeof save.seed !== 'number') return save;
    const rng = createRng(deriveSeed(save.seed, 'caravan'));
    const time = save.time ?? 0;
    const world = { time, weather: save.weather ?? { precipitation: 0, wind: 0, temperature: 5 }, harvest: save.harvest, ferrstad: save.ferrstad };
    let caravan = startCaravan(world, diceFor(rng));
    const old = save.inn?.folk?.caravan;
    const c = clock(time);
    const came = old && old.year === c.year && old.season === c.season && old.stage !== 'coming';
    if (came && caravan.journey) {
      const { out: _o, city: _c, back: _b, until: _u, ...journey } = caravan.journey;
      caravan = { ...caravan, journey: { ...journey, at: 'home', leave: -1, home: -1 } };
    }
    const streams = { ...save.streams, caravan: rng.state };
    if (!old) return { ...save, caravan, streams };
    /** @type {any} */
    const inn = { year: old.year, season: old.season, members: old.members ?? [], lodged: came ? ['out', 'back'] : [], ...(old.stage === 'done' ? { homeward: true } : {}), ...(old.named ? { named: old.named } : {}) };
    const folk = { ...save.inn.folk, caravan: inn };
    return { ...save, caravan, inn: { ...save.inn, folk }, streams };
  },
  // 48 -> 49 (D263): Ferrstad's mood, with its own stream, derived; the start's mood, known to the inn, as in a new
  // game, and the dwarves who arrived this morning carry it, as a new game's do; those come before carry none.
  48: (save) => {
    if (typeof save.seed !== 'number') return save;
    const ferrstad = startCity(save.time ?? 0, save.firstWeekday ?? 0, 'ferrstad');
    const streams = { ...save.streams, ferrstad: deriveSeed(save.seed, 'ferrstad') };
    if (!save.inn?.folk) return { ...save, ferrstad, streams };
    const folk = carryNews(save.inn.folk, save.seed, ferrstad, dayParts(save.time ?? 0)[0].from, 'ferrstad');
    return { ...save, ferrstad, inn: { ...save.inn, folk }, streams };
  },
  // 47 -> 48 (D261): standings in play, every group at the start and none met, every dial at its base, as in a new
  // game; today's inn day keeps the dials' feelings for its seating. No stream: nothing in it is rolled.
  47: (save) => {
    const standings = startStandings(save.time ?? 0);
    const day = save.inn?.day ? { ...save.inn.day, feel: feelings({ standings, time: save.time ?? 0 }) } : undefined;
    return { ...save, standings, ...(day ? { inn: { ...save.inn, day } } : {}) };
  },
  // 46 -> 47 (D260): the City's mood, with its own stream, derived; the start's mood, known to the inn, as in a new
  // game, and the travellers who arrived this morning carry it, as a new game's do; those come before carry none.
  46: (save) => {
    if (typeof save.seed !== 'number') return save;
    const city = startCity(save.time ?? 0, save.firstWeekday ?? 0);
    const streams = { ...save.streams, city: deriveSeed(save.seed, 'city') };
    if (!save.inn?.folk) return { ...save, city, streams };
    const folk = carryNews(save.inn.folk, save.seed, city, dayParts(save.time ?? 0)[0].from);
    return { ...save, city, inn: { ...save.inn, folk }, streams };
  },
  // 45 -> 46 (D259): the farms' harvest, with its own stream, derived; the tally starts from now and every ring is
  // good until the first grading, as in a new game.
  45: (save) => {
    if (typeof save.seed !== 'number') return save;
    return { ...save, harvest: startHarvest(save.time ?? 0), streams: { ...save.streams, harvest: deriveSeed(save.seed, 'harvest') } };
  },
  // 44 -> 45 (D258): the inn jobs, with their own stream, derived; today's offer rolled from it at once, as a new
  // game's is. The pot's items and fields stay as they were.
  44: (save) => {
    if (typeof save.seed !== 'number') return save;
    const rng = createRng(deriveSeed(save.seed, 'jobs'));
    if (!save.stew) return { ...save, streams: { ...save.streams, jobs: rng.state } };
    const jobs = rollJobsDay({ time: save.time ?? 0, character: save.character ?? {} }, diceFor(rng));
    return { ...save, stew: { ...save.stew, jobs }, streams: { ...save.streams, jobs: rng.state } };
  },
  // 43 -> 44 (D254, 8.36): the caravan master and his child became named people (content/people/). A save from the
  // build that had them as numbered faces (`crew.master`, `crew.child`) gets them by their ids: their memories move
  // to the new keys, their faces and today's visits become the named people's, lodging as they were.
  43: (save) => {
    const folk = save.inn?.folk;
    const crew = folk?.crew;
    if (!crew || typeof crew.master !== 'number') return save;
    /** @type {Record<number, string>} */
    const ids = { [crew.master]: 'caravan-master', [crew.child]: 'caravan-child' };
    const memories = Object.fromEntries(
      Object.entries(save.inn.memories ?? {}).map(([key, m]) => {
        const n = key.startsWith('guest/') ? Number(key.slice(6)) : NaN;
        return [ids[n] ?? key, m];
      }),
    );
    const master = folk.faces.find((/** @type {any} */ f) => f.n === crew.master);
    const faces = folk.faces.filter((/** @type {any} */ f) => !(f.n in ids)).map(({ role: _r, ...f }) => f);
    const visits = save.inn.day.visits.map((/** @type {any} */ v) => {
      if (!(v.guest in ids)) return v;
      const { guest: _g, group: _gr, role: _r, mood: _m, ...rest } = v;
      return { id: ids[v.guest], ...rest };
    });
    const caravan = folk.caravan
      ? {
          ...folk.caravan,
          members: folk.caravan.members.filter((/** @type {number} */ n) => !(n in ids)),
          ...(master ? { named: { since: master.since, nights: master.nights } } : {}),
        }
      : undefined;
    return {
      ...save,
      inn: {
        ...save.inn,
        day: { ...save.inn.day, visits },
        memories,
        folk: { ...folk, faces, crew: { hands: crew.hands }, ...(caravan ? { caravan } : {}) },
      },
    };
  },
  // 42 -> 43 (D255): the stew's shared pot, with its own stream. The fish in the old pot go into the new one as if
  // just put in, each with its portions from its weight, and count as the player's give for today.
  42: (save) => {
    if (typeof save.seed !== 'number') return save;
    const { stewPot = [], ...rest } = save;
    const time = save.time ?? 0;
    const pot = stewPot
      .filter((/** @type {any} */ f) => f && typeof f.species === 'string' && content.fish[f.species] && Number.isFinite(f.size))
      .map((/** @type {any} */ fish) => ({ id: 'fish', fish, by: 'player', added: time, portions: fishPortions(fish) }));
    return { ...rest, stew: { pot, gave: pot.length ? time : null }, streams: { ...save.streams, stew: deriveSeed(save.seed, 'stew') } };
  },
  // 41 -> 42 (D254): the people about. Of the sixty faces the inn drew from, each of the group their seed gave them,
  // the locals become the locals about and the travellers count as gone home, so they may come back; every memory
  // kept, and today's schedule stays as it was rolled, so the day plays on as before. No dice drawn, so no stream
  // moves. A save migrated from before 40 has its people already (startInn).
  41: (save) => {
    if (typeof save.seed !== 'number' || !save.inn || save.inn.folk) return save;
    return { ...save, inn: { ...save.inn, folk: firstFolk(save.seed, save.inn.day.from, 60) } };
  },
  // 40 -> 41 (D250): names the player types for things (the old cat's); none yet.
  40: (save) => ({ ...save, names: {} }),
  // 39 -> 40 (D248): who is in the inn, with its own stream; the day the save is in rolled at once, as a new game's.
  39: (save) => {
    // Not a game at all (no seed): left for the loader to refuse.
    if (typeof save.seed !== 'number') return save;
    const rng = createRng(deriveSeed(save.seed, 'inn'));
    const inn = startInn(save.seed, save.time ?? 0, diceFor(rng));
    return { ...save, inn, streams: { ...save.streams, inn: rng.state } };
  },
  // 38 -> 39 (14.4, D234): the last seeded minigame, for a race on the same course again; none yet.
  38: (save) => ({ ...save, lastMinigame: null }),
  // 37 -> 38 (16.12, D218, D225): Jump In lands the fish that got away with a click under the water; none under way.
  37: (save) => ({ ...save, jump: null }),
  // 36 -> 37 (16.7, D214, D222): Fence and Polish work on white items. The two finds waiting for a choice keep
  // their place under a new name, and a Polish waiting for junk keeps its buff under the value's new name.
  36: (save) => {
    const { pendingTreasure, ...rest } = save;
    const renamed = /** @type {Record<string, string>} */ ({ junkToTreasure: 'junkToWhite', treasureChoice: 'findChoice' });
    return {
      ...rest,
      pendingFind: pendingTreasure ?? null,
      buffs: (save.buffs ?? []).map((/** @type {any} */ b) =>
        b.effects ? { ...b, effects: b.effects.map((/** @type {any} */ e) => (renamed[e.value] ? { ...e, value: renamed[e.value] } : e)) } : b,
      ),
    };
  },
  // 35 -> 36 (16.3, 16.4, D221): the class's fixed total, rolled again from a stream of its own, used once and not
  // kept (as the first full moon's is), so an old Wizard's Fish Find of 2 doesn't stay above what a new one can roll.
  // And every fish one point easier, its XP kept: the fish already rolled and waiting (in the pools, the schools and
  // big fish, the class fish) lose the point their species lost; those already caught keep what they were.
  35: (save) => ({
    ...save,
    ...(save.character?.stats && content.classes[save.character.classId]
      ? { character: { ...save.character, stats: rollStats(save.character.classId, diceFor(createRng(deriveSeed(save.seed, 'restat')))) } }
      : {}),
    escaped: Object.fromEntries(Object.entries(save.escaped ?? {}).map(([key, pool]) => [key, /** @type {any[]} */ (pool).map(easier)])),
    champions: Object.fromEntries(
      Object.entries(save.champions ?? {}).map(([key, list]) => [key, /** @type {any[]} */ (list).map((c) => (c.fish ? { ...c, fish: easier(c.fish) } : c))]),
    ),
  }),
  // 34 -> 35 (16.1, 16.2, D213): Fish Find on the d20, a fifth of what it was, so the stat and every Fish Find a
  // buff holds are divided by 5, rounded, a small one to at least ±1 (as the content was); Loot Find takes Treasure
  // Find's place as the third stat, its number kept, so treasure comes as often as before.
  34: (save) => ({
    ...save,
    ...(save.character?.stats ? { character: { ...save.character, stats: fifthStats(save.character.stats) } } : {}),
    buffs: (save.buffs ?? []).map((/** @type {any} */ b) => ({ ...b, effects: (b.effects ?? []).map(fifthEffect) })),
  }),
  // 33 -> 34 (D211): the green sun and the blood moon, with their own stream; none has come.
  33: (save) => ({ ...save, omens: {}, streams: { ...save.streams, omens: deriveSeed(save.seed, 'omens') } }),
  // 32 -> 33 (14.1): minigames an event starts, with their own stream; none under way.
  32: (save) => ({ ...save, minigame: null, streams: { ...save.streams, minigames: deriveSeed(save.seed, 'minigames') } }),
  // 31 -> 32 (13.22, D204): the junk collector's tales come at random, each told one a flag, junk-tale-1 to
  // junk-tale-10; before, they came in order, counted by junk-tales, so a save that has heard n has heard the first n.
  31: (save) => ({ ...save, flags: junkTales(save.flags ?? {}) }),
  // 30 -> 31 (8.22): fish caught by rarity, counted from now (the book never kept it before); and the mechanical
  // bird's order counts up, with its size in bird-order (3, then 5, then 8), where it counted down in
  // bird-epic-left and bird-cogs-left (3, then 4, then 5).
  30: (save) => ({ ...save, book: { ...save.book, rarities: {} }, flags: birdTally(save.flags ?? {}, save.timers ?? {}) }),
  // 29 -> 30: where the player came from (D196), not known for a save made before.
  29: (save) => ({ ...save, cameFrom: null }),
  // 28 -> 29: goblin gear's own stream (8.17, D193).
  28: (save) => ({ ...save, streams: { ...save.streams, gear: deriveSeed(save.seed, 'gear') } }),
  // 27 -> 28: timers events set (8.17), none yet.
  27: (save) => ({ ...save, timers: {} }),
  // 26 -> 27: the player is bareheaded (D189); a hat will be one they wear, not one they were made with.
  26: (save) => (save.character?.look ? { ...save, character: { ...save.character, look: { ...save.character.look, ...PLAYER_FIXED } } } : save),
  // 25 -> 26: the player's look (8.13, D187), rolled from the seed as a new game's is before the player picks; there
  // is no way to change it later (D188).
  25: (save) => (save.character ? { ...save, character: { ...save.character, look: playerLook(save.seed, save.character.gender) } } : save),
  // 24 -> 25: the wind's direction (D176), from its start cell, with its own stream.
  24: (save) => ({ ...save, wind: windStart(), streams: { ...save.streams, wind: deriveSeed(save.seed, 'wind') } }),
  // 1 -> 2: surface features (R14), with their own stream.
  1: (save) => ({ ...save, features: [], streams: { ...save.streams, features: deriveSeed(save.seed, 'features') } }),
  // 2 -> 3: seven equipment slots holding stacks (D83). Equipped bait used to
  // stay in the bags; its stack moves into the slot.
  2: (save) => {
    const bait = save.equipped.bait ? save.bags.find((/** @type {{ id: string }} */ b) => b.id === save.equipped.bait) : null;
    return {
      ...save,
      equipped: {
        ...emptyEquipment(),
        rod: save.equipped.rod ? { id: save.equipped.rod, count: 1 } : null,
        bait: bait ? { ...bait } : null,
      },
      bags: bait ? save.bags.filter((/** @type {{ id: string }} */ b) => b !== bait) : save.bags,
    };
  },
  // 3 -> 4: events (D84), with their own stream.
  3: (save) => ({
    ...save,
    eventMeter: 0,
    event: null,
    eventsSeen: {},
    streams: { ...save.streams, events: deriveSeed(save.seed, 'events') },
  }),
  // 4 -> 5: perks and abilities (D96), with their own stream. None taken yet;
  // the page offers what the level owes.
  4: (save) => ({
    ...save,
    character: { ...save.character, perks: {} },
    cooldowns: {},
    lit: {},
    streams: { ...save.streams, abilities: deriveSeed(save.seed, 'abilities') },
  }),
  // 5 -> 6: the fish and spots from the owner's spawn table (D101). The old
  // seven fish and the lake's old spots were deleted, not retired: their fish
  // leave the bucket, the escaped pools and the book, and a player at an old
  // spot (or none) goes to the new game's spot.
  5: (save) => {
    const start = content.rules['new-game'];
    const exists = (/** @type {{ species: string }} */ f) => Boolean(content.fish[f.species]);
    const loc = content.locations[save.location];
    const spotOk = loc?.spots?.some((/** @type {{ id: string }} */ s) => s.id === save.spot);
    return {
      ...save,
      ...(spotOk ? {} : { location: start.location, spot: start.spot }),
      bucket: save.bucket.filter((/** @type {{ fish: { species: string } }} */ b) => exists(b.fish)),
      escaped: Object.fromEntries(Object.entries(save.escaped).map(([k, pool]) => [k, /** @type {any[]} */ (pool).filter(exists)])),
      pendingCatch: save.pendingCatch && exists(save.pendingCatch) ? save.pendingCatch : null,
      book: { ...save.book, fish: Object.fromEntries(Object.entries(save.book.fish).filter(([id]) => content.fish[id])) },
      features: spotOk ? save.features : [],
    };
  },
  // 6 -> 7: two treasures to choose from (Fence, D106).
  6: (save) => ({ ...save, pendingTreasure: null }),
  // 7 -> 8: visitors who come back (7.10) and locations that hold the player (7.6).
  7: (save) => ({ ...save, eventsLast: {}, locked: null }),
  // 8 -> 9: what the player knows of each location (8.1, 8.5). An old game
  // keeps every spot it could already go to; its fish are found where the book
  // set their records, and its items wherever they can be found.
  8: (save) => {
    /** @type {Record<string, 'found' | 'heard'>} */
    const known = {};
    for (const [loc, data] of Object.entries(content.locations)) {
      for (const s of data.spots ?? []) known[knownKey(loc, 'spot', s.id)] = 'heard';
      const items = locationList(loc, { demo: false }).items;
      for (const id of Object.keys(save.found ?? {})) if (items.includes(id)) known[knownKey(loc, 'item', id)] = 'found';
    }
    for (const [id, e] of Object.entries(save.book?.fish ?? {})) {
      for (const r of [/** @type {any} */ (e).smallest, /** @type {any} */ (e).largest]) if (r?.location) known[knownKey(r.location, 'fish', id)] = 'found';
    }
    return { ...save, known, castsAt: { [save.location]: save.book?.casts ?? 0 } };
  },
  // 9 -> 10: locations opened and closed (8.2).
  9: (save) => ({ ...save, places: {} }),
  // 10 -> 11: champions, class fish (D114), with their own stream.
  10: (save) => ({
    ...save,
    champions: {},
    book: { ...save.book, champions: {} },
    streams: { ...save.streams, champions: deriveSeed(save.seed, 'champions') },
  }),
  // 11 -> 12: the town (D123): a barter window, the stew's pot, the aquarium, the dive.
  // A game already under way has had its welcome (R17.3).
  11: (save) => ({ ...save, shop: null, stewPot: [], aquarium: [], dive: null, eventsSeen: { ...save.eventsSeen, welcome: 1 } }),
  // 12 -> 13: taste (D138): what the player has eaten, with its own stream; and the pools
  // stocked with fish (D139), none yet, with theirs.
  12: (save) => ({
    ...save,
    tasted: {},
    pools: {},
    streams: { ...save.streams, taste: deriveSeed(save.seed, 'taste'), pool: deriveSeed(save.seed, 'pool') },
  }),
  // 13 -> 14: fish fight their own way (D141), with a stream for their manoeuvres.
  13: (save) => ({ ...save, streams: { ...save.streams, fight: deriveSeed(save.seed, 'fight') } }),
  // 15 -> 16: the line's depth (D148), unset.
  15: (save) => ({ ...save, lineDepth: null }),
  // 20 -> 21: was the stew's cooking (D165), taken back (D172); nothing to do.
  20: (save) => save,
  // 21 -> 22: the moon (D167): the first full moon rolled from today, from the stream a new game rolls it from.
  21: (save) => ({ ...save, fullMoonAt: firstFullMoon(save.time ?? 0, diceFor(createRng(deriveSeed(save.seed, 'moon')))) }),
  // 22 -> 23: the open water is seen from eye level (D171), so a spot without its own water has it from row 118
  // to 190, not 30 to 185. What lies on it there (pool fish, features, class fish) moves down in proportion.
  22: (save) => {
    const OLD = { y0: 30, y1: 185 };
    /** Whether the pool at a key (`location/spot`) uses the default water. @param {string} key */
    const onDefault = (key) => {
      const [location, spot] = key.split('/');
      const spots = content.locations[location]?.spots;
      return !content.locations[location]?.town && !spots?.find((/** @type {{ id: string }} */ s) => s.id === spot)?.water;
    };
    /** @param {any} f */
    const move = (f) =>
      typeof f?.y === 'number' ? { ...f, y: Math.round(WATER.y0 + ((Math.min(Math.max(f.y, OLD.y0), OLD.y1) - OLD.y0) * (WATER.y1 - WATER.y0)) / (OLD.y1 - OLD.y0)) } : f;
    /** @param {Record<string, any[]> | undefined} byKey */
    const moveAll = (byKey) => byKey && Object.fromEntries(Object.entries(byKey).map(([k, list]) => [k, onDefault(k) ? list.map(move) : list]));
    const here = save.spot ? `${save.location}/${save.spot}` : String(save.location);
    return {
      ...save,
      escaped: moveAll(save.escaped) ?? {},
      ...(save.champions ? { champions: moveAll(save.champions) } : {}),
      features: onDefault(here) ? (save.features ?? []).map(move) : save.features,
    };
  },
  // 23 -> 24: the stew no longer cooks (D172, taking back D165): the fish in the pot lose their time, and the
  // morning greeting at the inn is gone, its flag and an open page of it with it.
  23: (save) => {
    const { 'inn-morning': _, ...flags } = save.flags ?? {};
    return {
      ...save,
      flags,
      stewPot: (save.stewPot ?? []).map((/** @type {any} */ f) => {
        const { stewedAt: _t, ...fish } = f;
        return fish;
      }),
      ...(save.event?.id === 'inn-morning' ? { event: null } : {}),
    };
  },
  // 19 -> 20: the pool turns over (D156). Fish the player has met count their days from now; schools and big
  // fish are in the pool, so the ones on the water, which have none there, go; the pools take up their turning
  // over from now.
  19: (save) => ({
    ...save,
    features: [],
    escaped: Object.fromEntries(Object.entries(save.escaped ?? {}).map(([key, pool]) => [key, /** @type {any[]} */ (pool).map((f) => (f.wild ? f : { ...f, since: save.time ?? 0 }))])),
    pools: Object.fromEntries(Object.entries(save.pools ?? {}).map(([key, meta]) => [key, { .../** @type {any} */ (meta), part: '' }])),
  }),
  // 18 -> 19: the water's slow average (D153), starting where the water is.
  18: (save) => ({ ...save, waterSlow: save.water }),
  // 17 -> 18: who eats whom in the aquarium (D152), counted from today, with its own stream.
  17: (save) => ({
    ...save,
    tank: { day: Math.floor((save.time ?? 0) / (24 * 60)), fedUntil: 0 },
    streams: { ...save.streams, tank: deriveSeed(save.seed, 'tank') },
  }),
  // 16 -> 17: the water's temperature (D149), as warm as the air is now.
  16: (save) => ({ ...save, water: save.weather?.temperature ?? content.rules.spawning.minWater }),
  // 14 -> 15: fish have a weight (D146), with a stream for their condition; each species' heaviest record is
  // its longest, as the formula weighs it.
  14: (save) => ({
    ...save,
    streams: { ...save.streams, condition: deriveSeed(save.seed, 'condition') },
    book: {
      ...save.book,
      fish: Object.fromEntries(
        Object.entries(save.book?.fish ?? {}).map(([species, e]) => {
          const weight = fishWeight({ species, size: e.largest.size });
          return [species, { ...e, heaviest: { ...e.largest, ...(weight !== null ? { weight } : {}) } }];
        }),
      ),
    },
  }),
};

/**
 * The mechanical bird's order, from counting down to counting up (save version 31, 8.22).
 * @param {Record<string, any>} flags
 * @param {Record<string, any>} timers
 */
function birdTally(flags, timers) {
  const { 'bird-epic-left': epicLeft, 'bird-cogs-left': cogsLeft, ...rest } = flags;
  const orders = Number(rest['bird-orders']) || 0;
  const size = (/** @type {number} */ n) => [3, 5, 8][Math.min(n, 2)];
  const oldSize = [3, 4, 5][Math.min(orders, 2)];
  if (rest['bird-on-fence'] && !rest['bird-back']) {
    // An order under way: what was handed in stays handed in.
    rest['bird-order'] = size(orders);
    rest['bird-epic'] = Math.max(0, oldSize - (Number(epicLeft) || 0));
    rest['bird-cogs'] = Math.max(0, oldSize - (Number(cogsLeft) || 0));
  } else if (orders > 0) {
    // Between orders: the bag still to come grows the order (the-bird.md), or has.
    rest['bird-order'] = rest['bird-back'] || timers['bird-away'] ? size(orders - 1) : size(orders);
  }
  return rest;
}

/**
 * The junk collector's tales, from in order to at random (save version 32, 13.22): the first n told, each a flag.
 * @param {Record<string, any>} flags
 */
function junkTales(flags) {
  const { 'junk-tales': told, ...rest } = flags;
  const n = Number(told) || 0;
  for (let k = 1; k <= Math.min(10, n); k++) rest[`junk-tale-${k}`] = true;
  // The last told, as `pick:` leaves it (0 once all are), for a save made on her tale's slide.
  if (n > 0) rest['junk-tale'] = n > 10 ? 0 : n;
  return rest;
}

/** @param {GameState} state */
export function serialize(state) {
  return JSON.stringify(state);
}

/**
 * A saved game, migrated to the current version.
 * @param {string} text
 * @returns {GameState}
 */
export function deserialize(text) {
  let save = JSON.parse(text);
  if (typeof save.version !== 'number') throw new Error('Not a saved game');
  if (save.version > SAVE_VERSION) throw new Error(`Saved by a newer version of the game (${save.version})`);
  while (save.version < SAVE_VERSION) save = { ...MIGRATIONS[save.version](save), version: save.version + 1 };
  return save;
}
