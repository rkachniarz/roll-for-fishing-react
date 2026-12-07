// @ts-check
// Game values and the effect vocabulary (docs/spec.md, R6.6; D56).
//
// Every number a modifier can change has a name here. Items, rods, bait, buffs
// and events all change them the same way, with effects written in content:
//
//   { "value": "fishingSkill", "add": 2 }      a flat change
//   { "value": "fishingSkill", "add": "d6" }   rolled each time it applies (D48)
//   { "value": "fishingSkill", "add": "±3" }   a signed die, -3 to +3 with no 0 (D193)
//
// A value's total is its base plus every effect on it, always worked out from
// the state (D13): never added and subtracted as items come and go.
//
// `better` says which direction helps the player. The content check uses it to
// find items with an upside and no downside (R8.5), and tooltips will use it to
// colour an effect green or red (R8.6). Adding a value here is code work; using
// one in content isn't (D42).
//
// Trap: Loot Find is a stat that feeds two others (D213): `deriveValues` adds it to Stuff Find and
// Treasure Find by `LOOT_FIND`, so the loot rolls read those two, never `lootFind`.
//  Only its flat total is carried over: a die on Loot Find would count for nothing.

/** @typedef {'higher' | 'lower' | 'neither'} Better */
/** @typedef {'ms' | '%'} Unit  How a tooltip shows an amount (R8.6): ms as seconds, % as a percentage. */
/** @typedef {{ value: string, add: number | string }} Effect */

/**
 * `base` is the starting value; the character's stats have none here, since
 * they come from the character (R6.1). `unit` is for tooltips.
 * @type {Record<string, { better: Better, base?: number, unit?: Unit }>}
 */
export const GAME_VALUES = {
  // ---- The rolls (fed mostly by the character, D35) ----
  /** Added to the fishing d20 (R6.1). */
  fishingSkill: { better: 'higher' },
  /** Raises the chance that a fish bites rather than anything else (R3.1): added to the bite's d20, 5% a point (D213). */
  fishFind: { better: 'higher' },
  /** The third stat (R6.1, D213): each point adds to Stuff Find and Treasure Find, by `LOOT_FIND`. */
  lootFind: { better: 'higher' },
  /** Raises the chance of treasure over junk (R3.4), 1% a point; fed by Loot Find and by items and perks. */
  treasureFind: { better: 'higher', base: 0 },
  /** Raises the chance of stuff, the white things used for something, over junk (R19.1, D125). */
  stuffFind: { better: 'higher', base: 0 },
  /** Fish Find for bottom fish only (a fish's `swims`, D137): the bite roll checked again for them. */
  bottomFishFind: { better: 'higher', base: 0 },
  /** Fish Find for every fish that doesn't keep to the bottom (D137). */
  otherFishFind: { better: 'higher', base: 0 },
  /** Keeps the cold off: each point takes one off the cold (R19.2, D126). */
  warmth: { better: 'higher', base: 0 },
  /** The chance, in percent, that a fish caught comes with an identical twin (a stew buff, R19.4). */
  twinChance: { better: 'higher', base: 0, unit: '%' },
  /** The chance, in percent, that a cast takes no time at all (a strange fish's stew buff, R19.4). */
  timeSlip: { better: 'higher', base: 0, unit: '%' },
  /** Above 0: the fishing d20 is rolled with advantage; below 0, disadvantage. */
  playerVantage: { better: 'higher', base: 0 },
  /** Above 0: every source of advantage adds a die, the best one kept, rather than all of them counting as one (D96). */
  vantageStacks: { better: 'higher', base: 0 },
  /** The lowest natural d20 that lands the fish whatever the total, unless the fish's own d20 is a 20 too (D96). */
  naturalCatch: { better: 'lower', base: 20 },
  /** Above 0: a fish bites for certain; below 0: never a fish (abilities, D96). */
  biteCertain: { better: 'neither', base: 0 },
  /** Above 0: a fish that bites is one that got away here before, if there is one (D96). */
  fromPool: { better: 'neither', base: 0 },
  /** The chance, in percent, that a fish comes from the spot's rift table instead (Rift Fishing, D104). */
  riftChance: { better: 'higher', base: 0, unit: '%' },
  /** Above 0: the rift chance is doubled (Bend Reality with Rift Fishing, D106). */
  riftDoubled: { better: 'higher', base: 0 },
  /** Above 0: fish don't fight their own way, no style and no manoeuvre (a calming draught, the paralysing rod, D141). */
  calmFish: { better: 'higher', base: 0 },
  /** Added to the roll on a fish that makes its manoeuvre (the Rogue's showmanship, D141). */
  manoeuvreBonus: { better: 'higher', base: 0 },
  /** Fish Find for surface, upper and lower water fish (D148), as bottomFishFind is for bottom fish. */
  surfaceFishFind: { better: 'higher', base: 0 },
  upperFishFind: { better: 'higher', base: 0 },
  lowerFishFind: { better: 'higher', base: 0 },
  /** The chance, in percent, that a bite brings up something that isn't a fish instead (an adjustable line set to the bottom, D148). */
  nonFishChance: { better: 'neither', base: 0, unit: '%' },
  /** The chance, in percent, that a fish is Greedy: something caught on it, junk or treasure (Greedy Fish, D106). */
  greedyChance: { better: 'higher', base: 0, unit: '%' },
  /** Above 0: a treasure or a white item comes up two of a kind at a time, and the player keeps one (Fence, D106, D214). */
  findChoice: { better: 'higher', base: 0 },
  /** Above 0: junk that comes up is a white item from the spot's list instead (Polish, D106, D214). */
  junkToWhite: { better: 'higher', base: 0 },
  /** Above 0: the fish's own roll shows, so the log can say the number it needed (R5.2, D107). */
  revealResistance: { better: 'higher', base: 0 },
  /** Above 0: the bite roll shows (R5.2, D107). */
  revealBite: { better: 'higher', base: 0 },
  /** Above 0: the treasure roll shows (R5.2, D107). */
  revealTreasure: { better: 'higher', base: 0 },
  /** Above 0: each location's completion shows (R5.3, 8.5). */
  revealCompletion: { better: 'higher', base: 0 },
  /** The same for the fish's own d20 (R3.5). */
  fishVantage: { better: 'lower', base: 0 },
  /** The chance, in percent, that the fish's own d20 has advantage as well (a Knight champion, D114). */
  fishAdvantageChance: { better: 'lower', base: 0, unit: '%' },
  /** Added to every fish's roll, whatever fish it is, one from the pool included (a Cleric champion, D114). */
  fishResistance: { better: 'lower', base: 0 },
  /** The chance, in percent, that a find other than junk is stolen as it comes up (a Rogue champion, D114). */
  stealChance: { better: 'lower', base: 0, unit: '%' },
  /** Added to every fish's difficulty. */
  fishDifficulty: { better: 'lower', base: 0 },
  /** Shifts the size band a fish is rolled in (R3.3). */
  fishSizeBand: { better: 'higher', base: 0 },
  /** Added to the XP a fish gives. */
  fishXp: { better: 'higher', base: 0 },
  /** XP for each white item found, in percent of the character's level, rounded up (the Rogue's, D214, D222). */
  whiteItemXp: { better: 'higher', base: 0, unit: '%' },

  // ---- The cast (fed mostly by the rod, D35) ----
  /** How far from the aimed point the bobber may land, in scene pixels (D34). */
  castScatter: { better: 'lower', base: 20 },
  /** The chance, in percent, that a cast flies off somewhere else entirely, wherever it was aimed (D85, D114). */
  wildCast: { better: 'lower', base: 1, unit: '%' },
  /** Ability cooldowns started now are this many times as long (Slow, D114). */
  cooldownFactor: { better: 'lower', base: 1 },
  /** The shortest and longest wait from the cast to the bite, in ms (R2.2). */
  biteDelayMin: { better: 'lower', base: 2500, unit: 'ms' },
  biteDelayMax: { better: 'lower', base: 8000, unit: 'ms' },
  /** A strike faster than this is 'fast' (+1 to the roll), in ms (R2.3). */
  reactionFast: { better: 'higher', base: 450, unit: 'ms' },
  /** Faster than this (and not fast) is 'ok' (+0); slower is 'bad' (-1). */
  reactionOk: { better: 'higher', base: 900, unit: 'ms' },
  /** At or past this after the splash, whatever bit is gone (R2.4). */
  strikeLimit: { better: 'higher', base: 3000, unit: 'ms' },
  /** After a missed splash, how long nothing happens before the line counts as cast again (D64). */
  missPause: { better: 'lower', base: 5000, unit: 'ms' },

  // ---- Surface features (R14) ----
  /** Added to the location's chance, in percent, that a new surface feature appears after a cast. */
  featureChance: { better: 'higher', base: 0, unit: '%' },

  // ---- The dive (R20.3) ----
  /** How long the Fighter can stay under the water, in seconds. */
  diveSeconds: { better: 'higher', base: 10 },
  /** How many fish swim by in a dive. */
  diveFish: { better: 'higher', base: 4 },

  // ---- The bucket (D57) ----
  /** How many fish the bucket holds; a full one sends the player to town. */
  bucketSize: { better: 'higher', base: 16 },

  // ---- Events (D84) ----
  /** How fast the event meter fills, in percent of the usual. */
  eventMeterFill: { better: 'neither', base: 100, unit: '%' },

  // ---- Bait (D39, D61) ----
  /** The chance, in percent, that bait is saved when a fish is caught. */
  baitRecovery: { better: 'higher', base: 10, unit: '%' },
  /** The chance, in percent, that a fish that gets away takes the bait. */
  baitEscapeLoss: { better: 'lower', base: 5, unit: '%' },
};

/**
 * What a point of Loot Find adds to each value it feeds (D213): +5 Stuff Find (5% more white items) and +1 Treasure
 * Find (1% more treasure), each a d100 roll. Added after every source, so an item or perk adding Loot Find counts too.
 * @knob
 */
export const LOOT_FIND = { stuffFind: 5, treasureFind: 1 };

/**
 * The dice an effect may name, each mapped onto its named function in
 * src/dice.js (D5). A new die here needs that function first. The signed
 * ones are goblin gear's (8.17, D193): half their faces plus and half minus,
 * no 0, so they average to nothing: ±3 a signed d6, ±5 a signed d10, +5/-5 a
 * coin.
 * @type {Record<string, 'roll2' | 'roll6' | 'roll2d6' | 'roll20' | 'roll100' | 'rollSigned6' | 'rollSigned10' | 'flipCoin5'>}
 */
export const EFFECT_DICE = {
  d2: 'roll2',
  d6: 'roll6',
  '2d6': 'roll2d6',
  d20: 'roll20',
  d100: 'roll100',
  '±3': 'rollSigned6',
  '±5': 'rollSigned10',
  '+5/-5': 'flipCoin5',
};

/** The dice that swing both ways (D193): neither an upside nor a downside on their own. */
export const SIGNED_DICE = new Set(['±3', '±5', '+5/-5']);

/**
 * Does this change help the player, hurt them, or neither?
 * @param {Effect} effect
 * @returns {1 | -1 | 0}
 */
export function effectSign(effect) {
  const meta = GAME_VALUES[effect.value];
  if (!meta || meta.better === 'neither') return 0;
  // A die always adds something positive, but a signed one swings both ways (D193).
  if (typeof effect.add === 'string' && SIGNED_DICE.has(effect.add)) return 0;
  const amount = typeof effect.add === 'string' ? 1 : Math.sign(effect.add);
  if (amount === 0) return 0;
  return /** @type {1 | -1} */ (meta.better === 'higher' ? amount : -amount);
}

/**
 * @typedef {Object} Source
 * @property {string} label       Where the effects come from, for the roll's breakdown: an item or buff id.
 * @property {Effect[]} effects
 *
 * @typedef {Object} Values
 * @property {Record<string, number>} flat  Base plus every flat effect.
 * @property {Record<string, { label: string, die: string }[]>} dice  Dice still to roll, per value.
 * @property {Record<string, { label: string, value: number }[]>} parts  What makes up each flat total.
 */

/**
 * Every game value's total, from the bases, the character's stats and every
 * source of effects (equipped items, buffs, …).
 * @param {Record<string, number>} stats  The character's stats (R6.1).
 * @param {Source[]} sources
 * @returns {Values}
 */
export function deriveValues(stats, sources) {
  /** @type {Values} */
  const out = { flat: {}, dice: {}, parts: {} };
  for (const [name, meta] of Object.entries(GAME_VALUES)) {
    const base = stats[name] ?? meta.base ?? 0;
    out.flat[name] = base;
    out.dice[name] = [];
    out.parts[name] = [{ label: name in stats ? 'stat' : 'base', value: base }];
  }
  for (const source of sources) {
    for (const effect of source.effects) {
      if (!(effect.value in out.flat)) continue;
      if (typeof effect.add === 'string') out.dice[effect.value].push({ label: source.label, die: effect.add });
      else {
        out.flat[effect.value] += effect.add;
        out.parts[effect.value].push({ label: source.label, value: effect.add });
      }
    }
  }
  // Loot Find feeds Stuff Find and Treasure Find (D213), its flat total only.
  const loot = out.flat.lootFind;
  if (loot) {
    for (const [name, per] of Object.entries(LOOT_FIND)) {
      out.flat[name] += loot * per;
      out.parts[name].push({ label: 'lootFind', value: loot * per });
    }
  }
  return out;
}

/**
 * A value as it applies right now: its flat total, plus any dice on it rolled
 * fresh (D48). The breakdown goes into the roll record (R5.1).
 * @param {Values} values
 * @param {string} name
 * @param {ReturnType<import('../dice.js').diceFor>} dice  The `effects` stream.
 * @returns {{ total: number, mods: { label: string, value: number }[] }}
 */
export function applyValue(values, name, dice) {
  const mods = values.parts[name].filter((p) => p.value !== 0);
  for (const { label, die } of values.dice[name]) mods.push({ label: `${label} (${die})`, value: dice[EFFECT_DICE[die]]() });
  return { total: mods.reduce((sum, m) => sum + m.value, 0), mods };
}
