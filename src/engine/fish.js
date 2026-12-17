// @ts-check
// One fish, as it is rolled when the line goes out (docs/spec.md, R3.2-R3.3).
// The prototype's algorithm, with its defects fixed:
//
//   species (weighted, weather-adjusted) -> subname -> size band (shifted by
//   fishSizeBand, clamped) -> size in whole cm within the band's slice of the
//   species' range -> difficulty -> XP (one more than the difficulty, D221) and rarity.
//
// Fixed on port: difficulty uses the band after the shift, so a bigger fish is
// harder; Medium has a name; plain relative weights replace the rescaling
// (which crammed weights under 99 around a filler entry).
//
// Trap: A fish's weight is worked out, never stored (D146): `fishWeight` from its species'
// `lengthWeight` and its own `condition`, rolled from the `condition` stream wherever a fish is
// rolled. Two fish of a different condition still stack (D203): the slot keeps the first one's.
//
// Trap: A fish goes into the bucket with `stackFish` and comes out with `unstackFish`, never by
// `count++` or `count--` on a stack: a stack counts its fish let go once already (`released`,
// D203), and a slot that loses track counts a fish for the Conservationist twice, or never.
// Letting a fish go passes `{ unmarked: true }` (D208); every other removal takes a marked one first.
//
// Trap: The fish schema requires only id, name, size, difficulty and rarity, and the code falls
// back quietly when `swim`, `fights`, `taste` or `lengthWeight` is missing: a new fish wants them
// all.
//  It also needs `swims` (D136) and a shape in `src/scene/fish-shapes.js` (D131); tests check those
//   two.

import { content } from '../generated/content.js';
import { pick } from './tables.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/** WoW's tiers, lowest first (D49). */
export const RARITIES = ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
const EPIC = RARITIES.indexOf('epic');

/**
 * What a fish is worth in XP over its difficulty (16.4, D221): every fish was made one point easier and kept its
 * XP, so a fish's XP is its difficulty, this, and the game values on it (`fishXp`). A value that makes a fish
 * easier (`fishDifficulty`) still makes it worth less, as before.
 * @knob
 */
export const XP_OVER_DIFFICULTY = 1;

/**
 * @typedef {Object} FishInstance
 * @property {string} species   A fish id.
 * @property {number} subname   Index into the species' subnames.
 * @property {number} band      Index into the size bands.
 * @property {number} size      In whole centimetres.
 * @property {number} difficulty
 * @property {number} xp
 * @property {string} rarity
 * @property {boolean} [bent]  Only on fish from an older save: Bend Reality marked them (D106). No longer set,
 *   named or compared (D202).
 * @property {boolean} [greedy]  Only on the fish in a log line: it had something caught on it (D106).
 * @property {string} [champion]  A class fish's class (D114), on it until it is caught: it goes into the bucket
 *   without it (D203). An older save's bucket may still hold one.
 * @property {number} [condition]  How fat or thin it is against its species' length-weight formula, 0.9 to 1.1
 *   (D146): its weight is that formula times this. Left out, 1.
 * @property {boolean} [released]  Let go once already (D203): letting it go again counts nothing for the
 *   Conservationist (D140). Kept on the fish in the pool, on the line, in the stew pot and the aquarium; in the
 *   bucket its stack counts such fish instead (`stackFish`).
 */

/** The size bands, smallest first. */
export function sizeBands() {
  return content.rules['size-bands'].bands;
}

/**
 * Rolls a fish of a species.
 * @param {string} species
 * @param {{ fishSizeBand: number, fishDifficulty: number, fishXp: number }} values
 *   The game values as they apply to this fish (already totalled).
 * @param {Dice} dice  The `line` stream.
 * @param {{ minBand?: number, condition?: Dice }} [options]  A size band it is at least (a big
 *   fish under the surface, R14); the `condition` stream, for how fat or thin it is (D146). Without it, the
 *   fish is as the formula says.
 * @returns {FishInstance}
 */
export function rollFish(species, values, dice, { minBand = 0, condition } = {}) {
  const s = content.fish[species];
  const bands = sizeBands();
  const subname = s.subnames?.length ? dice.getRandomNumber(0, s.subnames.length - 1) : -1;

  const rolled = bands.indexOf(pick(bands, dice));
  const band = Math.min(Math.max(rolled + values.fishSizeBand, minBand, 0), bands.length - 1);

  const size = sizeIn(species, band, dice);

  const difficulty = s.difficulty + bands[band].difficulty + values.fishDifficulty;
  return {
    species,
    subname,
    band,
    size,
    difficulty,
    xp: Math.max(difficulty + XP_OVER_DIFFICULTY + values.fishXp, 1),
    rarity: fishRarity(s.rarity, bands[band].rarity),
    ...(condition ? { condition: rollCondition(condition) } : {}),
  };
}

/**
 * How fat or thin a fish is (D146): within the spread in rules/weight.json either side of the formula, in
 * hundredths.
 * @param {Dice} dice  The `condition` stream.
 */
export function rollCondition(dice) {
  const spread = content.rules.weight?.spread ?? 10;
  return dice.getRandomNumber(100 - spread, 100 + spread) / 100;
}

/**
 * A fish's weight in grams (D146): its species' published length-weight formula, W = a × L^b (FishBase; grams
 * and centimetres), times its condition. Null for a species with no formula.
 * @param {{ species: string, size: number, condition?: number }} fish
 * @returns {number | null}
 */
export function fishWeight(fish) {
  const lw = content.fish[fish.species]?.lengthWeight;
  if (!lw) return null;
  return lw.a * fish.size ** lw.b * (fish.condition ?? 1);
}

/**
 * A size in whole centimetres within a band: the species' range in equal
 * slices, one per band, neighbouring slices not sharing their edge.
 * @param {string} species
 * @param {number} band
 * @param {Dice} dice
 */
function sizeIn(species, band, dice) {
  const s = content.fish[species];
  const bands = sizeBands();
  const width = (s.size.max - s.size.min) / bands.length;
  const lo = Math.round(s.size.min + band * width);
  const top = band === bands.length - 1 ? s.size.max : Math.round(s.size.min + (band + 1) * width) - 1;
  return dice.getRandomNumber(lo, Math.max(lo, top));
}

/**
 * Bend Reality (D106): the fish one size band up, a new size in it, harder and
 * worth more for the band, and one rarity up (Epic at most, D49). A fish in
 * the top band keeps its size. Unmarked: a bent fish is like all others (D202).
 * @param {FishInstance} fish
 * @param {Dice} dice  The `abilities` stream.
 * @returns {FishInstance}
 */
export function bendFish(fish, dice) {
  const grown = growFish(fish, dice);
  const i = RARITIES.indexOf(fish.rarity);
  return { ...grown, rarity: RARITIES[Math.max(i, Math.min(i + 1, EPIC))] };
}

/**
 * A fish one size band up, with a new size rolled in it, harder and worth more for the band, its rarity kept: a
 * pool's predator after a meal (D212). A fish in the top band keeps its size.
 * @template {FishInstance} F
 * @param {F} fish
 * @param {Dice} dice
 * @returns {F}
 */
export function growFish(fish, dice) {
  const bands = sizeBands();
  const band = Math.min(fish.band + 1, bands.length - 1);
  const size = band === fish.band ? fish.size : sizeIn(fish.species, band, dice);
  const harder = bands[band].difficulty - bands[fish.band].difficulty;
  return { ...fish, band, size, difficulty: fish.difficulty + harder, xp: Math.max(fish.xp + harder, 1) };
}

/**
 * The species' rarity shifted by the band: never below Poor, never above Epic,
 * since Legendary is for named fish (D49, D63). A Legendary species stays so.
 * @param {string} species  The species' rarity.
 * @param {number} shift
 */
export function fishRarity(species, shift) {
  const i = RARITIES.indexOf(species);
  if (RARITIES[i] === 'legendary') return 'legendary';
  return RARITIES[Math.min(Math.max(i + shift, 0), Math.max(EPIC, i))];
}

/**
 * The string keys that make up the fish's name: band, subname, species
 * ("Gigantic" "Northern pike"). A plain band, Medium, has no word (D85). A
 * subname the species no longer has is left out: a roach from an old save
 * (D101). In the log a class fish's size is left out, its class says enough
 * ("Witch Northern pike", D202); the tooltip, bucket and journal keep it.
 * @param {FishInstance} fish
 * @param {{ log?: boolean }} [options]  For a log line.
 */
export function fishNameKeys(fish, { log = false } = {}) {
  const s = content.fish[fish.species];
  const band = sizeBands()[fish.band];
  const subname = s.subnames?.[fish.subname];
  return [
    ...(fish.greedy ? ['fish.greedy'] : []),
    ...(fish.champion ? [content.rules.champions.classes.find((/** @type {{ id: string }} */ c) => c.id === fish.champion)?.name ?? 'fish.champion'] : []),
    ...(band.plain || (log && fish.champion) ? [] : [band.name]),
    ...(subname ? [subname] : []),
    s.name,
  ];
}

/**
 * Two fish stack in the bucket only if they are identical twins (D50): species, subname, length and band.
 * Not their condition (D203: the slot keeps the first fish's; records are taken at the catch) nor Bend
 * Reality's old mark (D202). The class still counts, for an older save's class fish in the bucket.
 * @param {FishInstance} a
 * @param {FishInstance} b
 */
export function sameFish(a, b) {
  return (
    a.species === b.species &&
    a.subname === b.subname &&
    a.size === b.size &&
    a.band === b.band &&
    a.champion === b.champion
  );
}

/**
 * @typedef {{ fish: FishInstance, count: number, released?: number }} BucketStack  A slot in the bucket: its
 *   first fish, how many, and how many of them were let go once already (D203). Left out, none.
 */

/**
 * A fish into the bucket, stacked with an identical twin (D50). A fish let go once already (D203) leaves its
 * mark with the stack, which counts such fish, so twins with and without it still share a slot. Changes
 * `bucket` in place.
 * @param {BucketStack[]} bucket
 * @param {FishInstance} fish
 */
export function stackFish(bucket, fish) {
  const { released, ...plain } = fish;
  let stack = bucket.find((b) => sameFish(b.fish, plain));
  if (stack) stack.count++;
  else bucket.push((stack = { fish: plain, count: 1 }));
  if (released) stack.released = (stack.released ?? 0) + 1;
}

/**
 * One fish out of a bucket stack, the ones let go before first (D203), so the stack never counts more of
 * them than it holds; but letting a fish go (`unmarked`) takes one never let go first (D208), so it counts
 * for the Conservationist while the slot still has one. Every way a fish leaves the bucket goes through
 * here. Leaves an empty stack for the caller to drop. Changes `stack` in place.
 * @param {BucketStack} stack
 * @param {{ unmarked?: boolean }} [options]  `unmarked`: an unmarked fish first (letting go, D208).
 * @returns {FishInstance}  The fish, marked `released` if it was let go before.
 */
export function unstackFish(stack, { unmarked = false } = {}) {
  stack.count--;
  // After the count is down, as many left as are marked means an unmarked one was there to take.
  if (!stack.released || (unmarked && stack.count >= stack.released)) return stack.fish;
  if (--stack.released === 0) delete stack.released;
  return { ...stack.fish, released: true };
}
