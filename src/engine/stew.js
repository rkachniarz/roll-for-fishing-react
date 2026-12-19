// @ts-check
// The stew's shared pot (8.32, D255): the first part of the stew as the world sim's end result (docs/ideas.md, "The
// stew as the world sim's end result"). Every ingredient is tracked on its own, a player's fish too: it is in prep off
// the pot, then in the pot building up (not yet ready: no bowl takes from it), then potent (ladled, counted for the
// bowl's buff, and the only stage the player sees), then tapering as it melts into the base (ladled, not counted), then
// gone. Its times are
// the real cooking times (content/rules/pantry.json, docs/sources.md "The stew's cooking times") ×`timeScale` on the
// game clock. It lasts a number of portions too: a fish's from its weight, anything else's from its delivery size;
// every bowl ladled takes one portion of everything potent or tapering (`ladle`), so a fish always reaches the pot.
//
// The pot steps with `stepTime` every half hour (passage.js), as the pools do (D157): each guest who walks into the
// inn in the step (the day's schedule, D248, D254; and the scholar and the gourmet, in from sunrise while their figures
// stand, 8.41, D257: everyone the Who list shows, by one rule) brings an item from their home's list for the
// season as they come, nudged by a few traits (`traits` in rules/stew.json), and eats a bowl at supper if lodging or
// still in then, else as they come (`eatsAt`); a lodger brings only on the first day of their stay; a guest with
// nothing gets the Onion Grandma's onion while she is in, else brings nothing; on a slow day
// (few kinds of food in) the innkeeper's wife adds something from her larder. The base (onions, potatoes, water) is always there
// and isn't tracked. The player gives to take: they may eat once they've put a fish in since the last sunrise
// (`canEat`; their actions are in barter.js).
//
// The second part (8.37, D258): a guest who eats a Hearty bowl turns glad or content, and one who ate a Hearty bowl
// with the player's fish in it warms to the player over a few such bowls (`goodPot`, `eatenBy`). The inn jobs
// (inn-jobs.js) touch the pot through fields kept here: a filleted fish skips part of its prep (`PotItem.skip`), a
// hot fire brings things to potency sooner (`Stew.hot`, `PotItem.quick`), and the swineherd's pork comes when
// due (`Stew.pork`). What the pot looks like is worked out from the list as well (`potPicture`).
//
// The harvest (8.35, D259, harvest.js): a farm guest brings by their ring's grade, until the next harvest: after a bad
// one often nothing but the Onion Grandma's onion, after an exceptional one sometimes more and the rarer things more
// often (`delivery`'s `grade`).
//
// Trap: Draw only from the `stew` stream here, and only in `stepStew` (D4, D53): a new stream came with save version
//   43, so an older save derives it in its migration.
// Trap: A bowl reads the pot at a moment (`bowlOf(pot, now)`): what is potent changes with the clock, not only with
//   what goes in, so never cache a bowl across a step.
// Trap: A player's fish gives its own stew buff (`stewEffects`), not its kind's effect; a guest's protein gives the
//   protein kind's. Both count fully for the bowl's length and for Hearty (the owner, 2026-12-16).

import { content } from '../generated/content.js';
import { RARITIES, fishWeight } from './fish.js';
import { clock } from './time.js';
import { CARAVAN_PEOPLE, changeMemory, dayParts, isLocal, memoryKey, standingWithPlayer, visitor } from './inn.js';
import { caravanBrings, larderShort } from './caravan.js';

const DAY = 24 * 60;
import { listedVisits, reallyIn } from './crowd.js';
import { bringing, homeGrade } from './harvest.js';

/** @typedef {import('./fish.js').FishInstance} FishInstance */
/** @typedef {import('./values.js').Effect} Effect */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {import('./inn.js').InnDay} InnDay */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/**
 * @typedef {Object} PotItem  One ingredient in the pot.
 * @property {string} id  An ingredient's id (content/rules/pantry.json), or `fish` for a player's fish.
 * @property {FishInstance} [fish]  The player's fish.
 * @property {string} by  Who put it in: `player`, a guest's memory key (`guest/12`, a named person's id), `wife`.
 * @property {number} added  The game minute it was brought; its prep starts then.
 * @property {number} portions  Bowls left in it.
 * @property {number} [skip]  Game minutes of its prep skipped: a fish of the player's filleted (an inn job, D258).
 * @property {number} [quick]  Game minutes sooner it reaches potency: a hot fire (an inn job, D258).
 *
 * @typedef {Object} Stew  The shared pot.
 * @property {PotItem[]} pot
 * @property {number | null} gave  When the player last put a fish in.
 * @property {number} [hot]  Until when the fire burns hot, in game minutes (the dwarf's wood, D258).
 * @property {number[]} [pork]  When the swineherd's pork is due, in game minutes (the dishes' slop, D258).
 * @property {number} [lastPork]  When the last pork the dishes brought was due, so the pigs can grow between (D258).
 * @property {import('./inn-jobs.js').JobsDay} [jobs]  Today's inn jobs: which are offered, which done (D258).
 * @typedef {'prep' | 'building' | 'potent' | 'tapering' | 'gone'} Stage
 * @typedef {{ prep: number, potency: number, fallsApart: number, grams: number, kind: string, protein: boolean }} Times
 *   In real minutes; `kind` is a pantry kind, or `fish`.
 */

/** A fresh pot: the base only. @returns {Stew} */
export const emptyStew = () => ({ pot: [], gave: null });

/** An ingredient from the pantry. @param {string} id */
export const ingredient = (id) => content.rules.pantry.ingredients.find((/** @type {{ id: string }} */ i) => i.id === id);

/**
 * How a fish goes into the pot (docs/sources.md): to the stock if it is small, else as firm or fatty chunks if its
 * kind is named there, else as fish balls.
 * @param {{ species: string, size: number, condition?: number }} fish
 * @returns {'balls' | 'firm' | 'fatty' | 'stock'}
 */
export function fishStyle(fish) {
  const styles = content.rules.pantry.fish;
  const grams = fishWeight(fish);
  if (grams !== null && grams < styles.stock.under) return 'stock';
  if (styles.firm.species.includes(fish.species)) return 'firm';
  if (styles.fatty.species.includes(fish.species)) return 'fatty';
  return 'balls';
}

/**
 * A fish's portions: `bowlsPerKg` a kilogram of its weight, at least one (a fish with no weight formula feeds one).
 * @param {{ species: string, size: number, condition?: number }} fish
 */
export function fishPortions(fish) {
  const grams = fishWeight(fish);
  return grams === null ? 1 : Math.max(1, Math.round((content.rules.stew.bowlsPerKg * grams) / 1000));
}

/** An item's cooking times and kind. @param {PotItem} item @returns {Times} */
export function timesOf(item) {
  if (item.fish) return { ...content.rules.pantry.fish[fishStyle(item.fish)], kind: 'fish', protein: true };
  const i = ingredient(item.id);
  return { ...i, protein: Boolean(content.rules.stew.kinds[i.kind]?.protein) };
}

/**
 * When an item goes in, is full, stops counting and is gone, in game minutes: its real times ×`timeScale`, its prep at
 * most `prepMost`; it counts
 * for the first `potent` in a hundred of the stretch from full to gone, then tapers.
 * @param {PotItem} item
 */
export function lifeOf(item) {
  const { prep, potency, fallsApart } = timesOf(item);
  const { timeScale, potent, prepMost } = content.rules.stew;
  // The long soaks capped at about a game day (`prepMost`, the owner, 2026-12-16).
  // Filleting skips part of the prep, a hot fire part of the building up (8.37, D258); neither past the moment it was done.
  const into = item.added + Math.min(prep * timeScale, prepMost) - (item.skip ?? 0);
  const full = into + potency * timeScale - (item.quick ?? 0);
  const gone = Math.max(full + 1, into + fallsApart * timeScale);
  return { into, full, fades: full + Math.ceil(((gone - full) * potent) / 100), gone };
}

/**
 * Where an item is in its life at a moment.
 * @param {PotItem} item
 * @param {number} now
 * @returns {Stage}
 */
export function stageOf(item, now) {
  if (item.portions <= 0) return 'gone';
  const life = lifeOf(item);
  if (now < life.into) return 'prep';
  if (now < life.full) return 'building';
  if (now < life.fades) return 'potent';
  if (now < life.gone) return 'tapering';
  return 'gone';
}

/** In the pot: building up, potent or tapering. @param {PotItem} item @param {number} now */
export const edible = (item, now) => ['building', 'potent', 'tapering'].includes(stageOf(item, now));

/** Ready, so a bowl takes from it: potent or tapering; what is still building up is left alone. @param {PotItem} item @param {number} now */
export const ladled = (item, now) => ['potent', 'tapering'].includes(stageOf(item, now));

/** An item's kind of food (the pantry's kinds): a player's fish is protein. @param {PotItem} item */
export const foodKind = (item) => (item.fish ? 'protein' : ingredient(item.id).kind);

/** What is potent now: what counts, and all the player sees. @param {PotItem[]} pot @param {number} now */
export const potentNow = (pot, now) => pot.filter((i) => stageOf(i, now) === 'potent');

/** A kind's key, for telling kinds apart: a fish's species, else the ingredient's id. @param {PotItem} item */
const kindKey = (item) => (item.fish ? `fish/${item.fish.species}` : item.id);

/**
 * What the player sees in the pot (D255): only what is potent now, each kind once, as a plain list of names: a fish's
 * name, an ingredient's name (string keys).
 * @param {PotItem[]} pot
 * @param {number} now
 * @returns {string[]}
 */
export function potentList(pot, now) {
  const seen = new Map();
  for (const item of potentNow(pot, now)) {
    if (!seen.has(kindKey(item))) seen.set(kindKey(item), item.fish ? content.fish[item.fish.species].name : ingredient(item.id).name);
  }
  return [...seen.values()];
}

/** Without what is gone. @param {PotItem[]} pot @param {number} now */
export const tidy = (pot, now) => pot.filter((i) => stageOf(i, now) !== 'gone');

/**
 * A bowl ladled out: one portion of everything ready (potent or tapering; what is still building up is left alone), and what has run out or melted away taken out. Returns a new
 * pot.
 * @param {PotItem[]} pot
 * @param {number} now
 * @returns {PotItem[]}
 */
export function ladle(pot, now) {
  return tidy(
    pot.map((i) => (ladled(i, now) ? { ...i, portions: i.portions - 1 } : i)),
    now,
  );
}

/**
 * The buff a fish gives on its own: its stew effects (R19.4), from content.
 * @param {string} species
 * @returns {Effect[]}
 */
export function stewEffects(species) {
  return content.fish[species]?.stew ?? [];
}

/**
 * What a fish's taste does (D138): its portions count this many times over for a bowl's length, and the casts its
 * buff lasts eaten raw are multiplied by it.
 * @param {string} species
 * @returns {number}
 */
export function tasteFactor(species) {
  return content.rules.stew.taste[content.fish[species]?.taste ?? 'plain'] ?? 1;
}

/**
 * The pot's thickness at a moment (D255): the grams of potent solids in a bowl, the base left out. Worked out from the
 * list, never kept.
 * @param {PotItem[]} pot
 * @param {number} now
 */
export function thickness(pot, now) {
  return potentNow(pot, now).reduce((sum, i) => sum + timesOf(i).grams, 0);
}

/**
 * Hearty (D255): potent solids heavier than `hearty.solids`, protein potent (a player's fish or a guest's), and at
 * least `hearty.kinds` other kinds of food potent (the pantry's kinds: green, root, grain…; the owner, 2026-12-16).
 * @param {PotItem[]} pot
 * @param {number} now
 */
export function isHearty(pot, now) {
  const { hearty } = content.rules.stew;
  const potent = potentNow(pot, now);
  // Kinds of food (the owner, 2026-12-16), not ingredients: cabbage and leek are both green.
  const others = new Set(potent.map(foodKind).filter((k) => !content.rules.stew.kinds[k]?.protein));
  return thickness(pot, now) > hearty.solids && potent.some((i) => timesOf(i).protein) && others.size >= hearty.kinds;
}

/**
 * The bowl the pot gives at a moment (R19.4, D255): the base's warmth; each potent ingredient's kind's effect, each
 * kind at most `kindCap` times; the stew buffs of the player's potent fish, the rarest kinds first, up to `flavours`
 * (rarity counts only through them); Hearty's effects for a thick, varied pot. It lasts `perPortion` minutes for each
 * portion left of each potent protein, a player's fish times its taste (D138), between `least` and `most`.
 * @param {PotItem[]} pot
 * @param {number} now
 * @returns {{ minutes: number, effects: Effect[], flavours: string[], hearty: boolean, potent: string[] }}
 */
export function bowlOf(pot, now) {
  const rules = content.rules.stew;
  const potent = potentNow(pot, now);
  /** @type {Map<string, number>} */
  const counted = new Map();
  /** @type {Effect[]} */
  const kindEffects = [];
  for (const item of potent) {
    if (item.fish) continue;
    const kind = ingredient(item.id).kind;
    const n = counted.get(kind) ?? 0;
    if (n >= rules.kindCap) continue;
    counted.set(kind, n + 1);
    kindEffects.push(rules.kinds[kind].effect);
  }
  /** @type {Map<string, number>} */
  const best = new Map();
  for (const { fish } of potent) if (fish) best.set(fish.species, Math.max(best.get(fish.species) ?? -1, RARITIES.indexOf(fish.rarity)));
  const flavours = [...best.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, rules.flavours)
    .map(([species]) => species);
  const portions = potent
    .filter((i) => timesOf(i).protein)
    .reduce((sum, i) => sum + i.portions * (i.fish ? tasteFactor(i.fish.species) : 1), 0);
  const minutes = Math.min(rules.length.most, Math.max(rules.length.least, Math.round(portions * rules.length.perPortion)));
  const hearty = isHearty(pot, now);
  return {
    minutes,
    effects: [...rules.effects, ...mergeEffects(kindEffects), ...flavours.flatMap(stewEffects), ...(hearty ? rules.hearty.effects : [])],
    flavours,
    hearty,
    potent: potentList(pot, now),
  };
}

/** Effects on the same value added together, in the order they first come. @param {Effect[]} effects @returns {Effect[]} */
function mergeEffects(effects) {
  /** @type {Map<string, number>} */
  const sums = new Map();
  for (const e of effects) sums.set(e.value, (sums.get(e.value) ?? 0) + Number(e.add));
  return [...sums].map(([value, add]) => /** @type {Effect} */ ({ value, add }));
}

/** The sunrise the moment's day began at (D241). @param {number} now */
export const lastSunrise = (now) => dayParts(now)[0].from;

/**
 * Give to take (D255): the player may eat once they have put a fish in since the last sunrise.
 * @param {{ time: number, stew?: Stew }} state
 */
export function canEat(state) {
  const gave = state.stew?.gave;
  return gave !== null && gave !== undefined && gave >= lastSunrise(state.time);
}

/**
 * The player's fish into the pot (D255): its portions from its weight, in prep from now. Returns a new stew.
 * @param {Stew} stew
 * @param {FishInstance} fish
 * @param {number} now
 * @returns {Stew}
 */
export function putFish(stew, fish, now) {
  return { ...stew, pot: [...stew.pot, heated(stew, { id: 'fish', fish, by: 'player', added: now, portions: fishPortions(fish) }, now)], gave: now };
}

/**
 * An ingredient brought into the pot, sooner to potency if the fire is hot then (D258).
 * @param {string} id @param {string} by @param {number} now @param {Stew} [stew] @returns {PotItem}
 */
export const brought = (id, by, now, stew) => heated(stew, { id, by, added: now, portions: ingredient(id).portions }, now);

/**
 * How much sooner a hot fire brings an item to potency (8.37, D258): `faster` in a hundred of its building up, but
 * never to before `now` + 1, so a fish's moment of reaching the pot is still told in the step after.
 * Something in prep or building up only, and only once.
 * @param {PotItem} item
 * @param {number} now
 * @returns {PotItem}
 */
export function quicken(item, now) {
  if (item.quick !== undefined || !['prep', 'building'].includes(stageOf(item, now))) return item;
  const cut = Math.round((timesOf(item).potency * content.rules.stew.timeScale * content.rules.stew.jobs.wood.faster) / 100);
  return { ...item, quick: Math.max(0, Math.min(cut, lifeOf(item).full - now - 1)) };
}

/** An item going in, quickened if the fire is hot at `now` (D258). @param {Stew | undefined} stew @param {PotItem} item @param {number} now */
const heated = (stew, item, now) => (stew?.hot !== undefined && stew.hot > now ? quicken(item, now) : item);

/** A list's key for a home: the farms by ring. @param {string} home @param {number} [ring] */
export const listKey = (home, ring) => (home === 'farms' ? `farms-${ring ?? 1}` : home);

/**
 * What a home brings in a season: the year-round items and the season's.
 * @param {string} key  `listKey`.
 * @param {string} season
 * @returns {string[]}
 */
export function listFor(key, season) {
  const list = content.rules.pantry.lists[key];
  return list ? [...(list.all ?? []), ...(list[season] ?? [])] : [];
}

/** An ingredient's weight in a list: its own, else its kind's (protein rare). @param {string} id */
export const weightOf = (id) => ingredient(id).weight ?? content.rules.stew.kinds[ingredient(id).kind].weight;

/**
 * One of a list by weight, each weight raised by `rarer` (an exceptional harvest, D259: the rarer things more often).
 * @param {string[]} list @param {Dice} dice @param {number} [rarer]
 */
function pick(list, dice, rarer = 0) {
  let n = dice.getRandomNumber(1, list.reduce((sum, id) => sum + weightOf(id) + rarer, 0));
  for (const id of list) if ((n -= weightOf(id) + rarer) <= 0) return id;
  return list[list.length - 1];
}

/**
 * What a guest brings (D255): from their home's list for the season (the farms by ring), `items` (1 to 2: a cabbage and
 * a leek, the owner, 2026-12-16), each by weight. Traits
 * nudge it (`traits`, rules/stew.json): a generous guest brings `more`; a greedy or thrifty one, a `nothing` chance in
 * a hundred of bringing nothing, and gets the Onion Grandma's onion; a wasteful one, an `other` chance of bringing from
 * another home's list. A guest whose list is empty brings the onion too. The Onion Grandma brings her own onion.
 * The harvest (8.35, D259) nudges a farm guest by their ring's grade (`bringing`, harvest.js): after a bad one, a
 * `nothing` chance of bringing nothing and the onion; after an exceptional one, a `more` chance of one item more, and
 * the rarer things on the list more often (`rarer`).
 * Draws, in order: the `nothing` roll if a trait has one, the harvest's `nothing` roll if bad, the `other` roll if a
 * trait has one (and which list), how many, the harvest's `more` roll if exceptional, then each item. A good harvest
 * draws nothing more, so the draws are as before it was built.
 * @param {{ id?: string, home: string, ring?: number, traits: string[] }} npc
 * @param {string} season
 * @param {Dice} dice  The `stew` stream.
 * @param {import('./harvest.js').Grade} [grade]  Their ring's harvest (`homeGrade`); good if left out.
 * @returns {{ items: string[], onion: boolean }}
 */
export function delivery(npc, season, dice, grade = 'good') {
  const { traits } = content.rules.stew;
  const { nothing: onion } = content.rules.pantry;
  if (npc.id === 'onion-grandma') return { items: [onion], onion: false };
  const nudges = npc.traits.map((t) => traits[t]).filter(Boolean);
  const nothing = Math.max(0, ...nudges.map((n) => n.nothing ?? 0));
  if (nothing && dice.roll100() <= nothing) return { items: [onion], onion: true };
  // A bad harvest: often nothing to spare, and the Onion Grandma's onion (an oniony pot; the owner, 2026-12-16).
  const year = bringing(grade);
  if (year.nothing && dice.roll100() <= year.nothing) return { items: [onion], onion: true };
  let key = listKey(npc.home, npc.ring);
  const other = Math.max(0, ...nudges.map((n) => n.other ?? 0));
  if (other && dice.roll100() <= other) {
    const keys = Object.keys(content.rules.pantry.lists).filter((k) => k !== key);
    key = keys[dice.getRandomNumber(0, keys.length - 1)];
  }
  const list = listFor(key, season);
  if (!list.length) return { items: [onion], onion: true };
  const [fewest, most] = content.rules.stew.items;
  let count = dice.getRandomNumber(fewest, most) + nudges.reduce((sum, n) => sum + (n.more ?? 0), 0);
  // An exceptional harvest: sometimes one more, and the rarer things on the list more often (D259).
  if (year.more && dice.roll100() <= year.more) count++;
  return { items: Array.from({ length: count }, () => pick(list, dice, year.rarer)), onion: false };
}

/**
 * When a guest eats their bowl (D255; the owner, 2026-12-16): at supper, the start of the `supper` part of the day
 * (rules/stew.json), if they came before it and are still in then, or are lodging (a traveller); else as they come.
 * So the pot is busiest at supper. The night's guests, after supper, eat as they come.
 * @param {import('./inn.js').Visit} visit
 */
export function eatsAt(visit) {
  const supper = dayParts(visit.arrive).find((p) => p.part === content.rules.stew.supper)?.from;
  if (supper === undefined || visit.arrive >= supper) return visit.arrive;
  const lodging = visit.lodging || (visit.group !== undefined && !isLocal(visit.group));
  return lodging || visit.leave > supper ? supper : visit.arrive;
}

/**
 * A half-hour step of the pot (D255), from `before` to `state.time`, after the inn's day is rolled: in time order,
 * each guest who walks in during the step brings their delivery (a lodger only on the first day of their stay; a
 * guest with nothing gets the Onion Grandma's onion only while she is in, else brings nothing), and each guest whose
 * meal falls in the step
 * (`eatsAt`) eats a bowl; on a slow day (fewer than `wife.below` kinds of food in the pot) the innkeeper's wife may add
 * from her larder; a player's fish that turns potent in the
 * step is told (`stew-ready`); what is gone is taken out. Changes `state` in place.
 * @param {{ seed: number, time: number, stew?: Stew, inn?: import('./inn.js').Inn, flags?: Record<string, unknown>, bags?: unknown[], harvest?: import('./harvest.js').Harvest, caravan?: import('./caravan.js').Caravan }} state
 * @param {number} before
 * @param {(InnDay | undefined)[]} days  The days whose visits may fall in the step: the one before the step and the
 *   one after (the same at any step but a sunrise's).
 * @param {Dice} dice  The `stew` stream.
 * @returns {GameEvent[]}
 */
export function stepStew(state, before, days, dice) {
  const now = state.time;
  const season = clock(now).season;
  const stew = state.stew ?? emptyStew();
  let { pot } = stew;
  const within = (/** @type {number} */ t) => t > before && t <= now;
  /** @type {{ at: number, eats: boolean, visit: import('./inn.js').Visit }[]} */
  const happenings = [];
  // Everyone the Who list shows, by one rule (8.41): the day's visits, and the people their events bring (the scholar,
  // the dwarf gourmet), in from sunrise while their figures stand, so they bring as the day starts and eat at supper.
  const visits = [...new Set(days.filter(Boolean))].flatMap((d) => [.../** @type {InnDay} */ (d).visits, ...listedVisits(/** @type {InnDay} */ (d))]);
  // The Onion Grandma gives her onion only while she is in (the owner, 2026-12-16).
  const grandmaIn = (/** @type {number} */ t) => visits.some((v) => v.id === 'onion-grandma' && v.arrive <= t && t < v.leave);
  for (const visit of visits) {
    // A lodger brings on the first day of their stay only, and eats every day of it (the owner, 2026-12-16).
    // The caravan's dwarves bring nothing of their own: the caravan brings for them, below (D272).
    if (within(visit.arrive) && !(visit.lodging && !visit.first) && !visit.caravan) happenings.push({ at: visit.arrive, eats: false, visit });
    const meal = eatsAt(visit);
    if (within(meal)) happenings.push({ at: meal, eats: true, visit });
  }
  // In time order; at the same moment the delivery before the bowl, as one walking in.
  happenings.sort((a, b) => a.at - b.at || Number(a.eats) - Number(b.eats));
  for (const { at, eats, visit } of happenings) {
    // Only who is really in (D256), as the Who list has them: the Drunk once the bog has him neither eats nor brings.
    if (!reallyIn(state, visit, at)) continue;
    if (eats) {
      if (state.inn) state.inn.memories = eatenBy(state.inn.memories, visit, pot, at);
      pot = ladle(pot, at);
      continue;
    }
    const npc = visitor(state.seed, visit, state.inn?.memories);
    const by = visit.id ?? `guest/${visit.guest}`;
    // Their ring's harvest, if they live on the farms (8.35, D259).
    const given = delivery({ ...npc, id: visit.id }, season, dice, homeGrade(state, npc));
    if (given.onion && !grandmaIn(at)) continue;
    for (const id of given.items) pot = [...pot, brought(id, by, at, stew)];
  }
  // The swineherd's pork, a few days after the player washed the dishes (D258).
  const due = (stew.pork ?? []).filter(within);
  for (const at of due) pot = [...pot, brought(content.rules.stew.jobs.dishes.brings, 'swineherd', at, stew)];
  // The dwarves' caravan (D272): what it brings goes in at supper on the day it arrives in town.
  for (const { day, items } of caravanBrings(state.caravan)) {
    const at = dayParts(day * DAY + 12 * 60).find((p) => p.part === content.rules.stew.supper)?.from;
    if (at !== undefined && within(at)) for (const id of items) pot = [...pot, brought(id, CARAVAN_PEOPLE[0], at, stew)];
  }
  const { wife } = content.rules.stew;
  const kinds = new Set(pot.filter((i) => edible(i, now)).map(foodKind));
  // For a few days after the caravan bought at the inn on its way home, her larder is short (D272): no draw at all.
  if (!larderShort(state.caravan, Math.floor(now / DAY)) && kinds.size < wife.below && dice.roll100() <= wife.chance) {
    const larder = content.rules.pantry.larder;
    pot = [...pot, brought(larder[dice.getRandomNumber(0, larder.length - 1)], 'wife', now, stew)];
  }
  /** @type {GameEvent[]} */
  const events = due.length ? [{ type: 'stew-pork' }] : [];
  for (const item of pot) {
    if (item.by !== 'player' || !item.fish) continue;
    const { full } = lifeOf(item);
    if (full > before && full <= now && item.portions > 0) events.push({ type: 'stew-ready', fish: item.fish });
  }
  const pork = (stew.pork ?? []).filter((t) => t > now);
  const { pork: _, ...rest } = stew;
  state.stew = { ...rest, pot: tidy(pot, now), ...(pork.length ? { pork } : {}) };
  return events;
}

/**
 * A guest eats a bowl (8.37, D258): if it is Hearty, a guest from outside turns `goodPot.withFish` (glad) if the
 * player's fish is potent in it, else `goodPot.without` (content), remembered as their mood (D243) until their next
 * day is rolled, so their chatter warms (a named person keeps their file's mood, which is never rolled again: the
 * Drunk would be glad for good after one supper); and a
 * Hearty bowl with the player's fish counts towards their standing with the player: every `bowls` of them, one step
 * up, as far as `most` (Liked comes over time). Returns new memories; someone never remembered (the people their
 * events bring, never on a rolled day) is left alone.
 * @param {import('./inn.js').Memories} memories
 * @param {import('./inn.js').Visit} visit
 * @param {PotItem[]} pot  As it is when they eat.
 * @param {number} at
 * @returns {import('./inn.js').Memories}
 */
export function eatenBy(memories, visit, pot, at) {
  const key = memoryKey(visit);
  const memory = memories[key];
  if (!memory || !isHearty(pot, at)) return memories;
  const good = content.rules.stew.goodPot;
  const withFish = potentNow(pot, at).some((i) => i.fish && i.by === 'player');
  const cheered = (/** @type {string} */ mood) => (visit.guest !== undefined ? { mood } : {});
  if (!withFish) return changeMemory(memories, key, cheered(good.without));
  const order = content.rules.standings.standings.map((/** @type {{ id: string }} */ s) => s.id);
  const fed = (memory.fed ?? 0) + 1;
  const now = order.indexOf(standingWithPlayer(memory));
  const up = fed >= good.bowls && now < order.indexOf(good.most);
  return changeMemory(memories, key, { ...cheered(good.withFish), fed: up ? 0 : fed, ...(up ? { standing: order[now + 1] } : {}) });
}

/**
 * The pot as a picture (8.37, D258), from the list as the player sees it: what is potent now. `broth`, how much of
 * the surface is broth (1 a thin pot, 0 a pot so thick its solids cover it, `picture.covers` grams a bowl); `flecks`,
 * each potent ingredient's colour (its own, else its kind's) and its share of the solids, by grams (what dissolves
 * shows as a few specks, `share` 0); `balls`, the player's potent fish as fish balls, one a bowl left, at most
 * four a fish. Drawn by src/ui/pot-picture.js.
 * @param {PotItem[]} pot
 * @param {number} now
 * @returns {{ broth: number, flecks: { id: string, colour: string, share: number }[], balls: number }}
 */
export function potPicture(pot, now) {
  const { picture, kinds } = content.rules.stew;
  const solids = thickness(pot, now);
  /** @type {Map<string, { id: string, colour: string, share: number }>} */
  const flecks = new Map();
  let balls = 0;
  for (const item of potentNow(pot, now)) {
    if (item.fish) {
      balls += Math.min(4, Math.max(1, item.portions));
      continue;
    }
    const i = ingredient(item.id);
    const f = flecks.get(i.id) ?? { id: i.id, colour: i.colour ?? kinds[i.kind].colour, share: 0 };
    f.share += solids ? i.grams / solids : 0;
    flecks.set(i.id, f);
  }
  return { broth: Math.max(0, 1 - solids / picture.covers), flecks: [...flecks.values()], balls };
}
