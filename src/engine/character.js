// @ts-check
// Character creation (docs/spec.md, R6.1; DEV_PLAN 3.3): a generated name, a
// gender, a class, and stats rolled from the class's fixed total (D213, D221),
// with as many rerolls as the player likes (D63): they change the character's
// shape, not its power. The rolls come from the new game's seed
// (stream `character`), so ?seed=N replays creation too.

import { content } from '../generated/content.js';

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/** The classes in the order character creation lists them. */
export function classes() {
  return Object.values(content.classes)
    .filter((c) => !c.retired)
    .sort((a, b) => a.order - b.order);
}

/**
 * A name from the prototype's generator: a prefix and a suffix.
 * @param {Dice} dice
 */
export function generateName(dice) {
  const { prefixes, suffixes } = content.rules.names;
  return prefixes[dice.getRandomNumber(0, prefixes.length - 1)] + suffixes[dice.getRandomNumber(0, suffixes.length - 1)];
}

/** The three stats, in the order a d3 names them (D221): 1 Skill, 2 Fish Find, 3 Loot Find. */
export const STATS = /** @type {const} */ (['fishingSkill', 'fishFind', 'lootFind']);

/**
 * The class's starting stats (D213): its points in its own stat, and each rolled point to one of the three by a
 * d3 (`roll3`, D221).
 * @param {string} classId
 * @param {Dice} dice
 * @returns {{ fishingSkill: number, fishFind: number, lootFind: number }}
 */
export function rollStats(classId, dice) {
  const { own, points, rolled } = content.classes[classId].stats;
  const stats = { fishingSkill: 0, fishFind: 0, lootFind: 0 };
  stats[own] += points;
  for (let n = 0; n < rolled; n++) stats[STATS[dice.roll3() - 1]]++;
  return stats;
}

/**
 * The class's name for the character's gender, as a string key (D19).
 * @param {string} classId
 * @param {'m' | 'f'} gender
 */
export function className(classId, gender) {
  return content.classes[classId].name[gender];
}
