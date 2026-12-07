// @ts-check
// The dice. Each one is its own named function, rolled the way a tabletop
// player would: roll20 for the fishing roll, roll2d6 for the weather's
// direction, roll100 for percentages. They are deliberately NOT folded into a
// generic roll('2d6') (docs/decisions.md, D5) - add a new die as a new function
// in the same style.
//
// The only thing that changed since the prototype: the dice draw from a seeded
// stream (src/rng.js) instead of Math.random, so a seed replays every roll.
//
//   const { roll20, roll2d6 } = diceFor(createRng(deriveSeed(seed, 'fishing')));

/** @typedef {import('./rng.js').Rng} Rng */

/**
 * The dice, bound to one random stream.
 * @param {Rng} rng
 */
export function diceFor(rng) {
  /**
   * A whole number from min to max, both included.
   * @param {number} min
   * @param {number} max
   */
  function getRandomNumber(min, max) {
    return Math.floor(rng.next() * (max - min + 1)) + min;
  }

  /**
   * A d20. Positive vantage rolls two and keeps the higher (advantage),
   * negative keeps the lower (disadvantage). Its size doesn't matter: two
   * sources of advantage are still one advantage, as in D&D.
   * @param {number} [vantage]
   */
  function roll20(vantage = 0) {
    return roll20Kept(vantage).result;
  }

  /**
   * The same d20, also saying which dice didn't count, for the log to show
   * struck through, in the order rolled: `dropped` is undefined on a straight
   * roll. With `stacks`, every point of vantage adds a die (D96): advantage 2
   * rolls three and keeps the best.
   * @param {number} [vantage]
   * @param {boolean} [stacks]
   * @returns {{ result: number, dropped?: number[] }}
   */
  function roll20Kept(vantage = 0, stacks = false) {
    const firstroll = getRandomNumber(1, 20);
    if (vantage === 0) return { result: firstroll };
    const rolls = [firstroll];
    const count = stacks ? Math.abs(vantage) + 1 : 2;
    while (rolls.length < count) rolls.push(getRandomNumber(1, 20));
    // The first of the best, so equal dice keep the earlier one.
    let kept = 0;
    rolls.forEach((r, i) => {
      if (vantage < 0 ? r < rolls[kept] : r > rolls[kept]) kept = i;
    });
    return { result: rolls[kept], dropped: rolls.filter((_, i) => i !== kept) };
  }

  function roll100() {
    return getRandomNumber(1, 100);
  }

  /** A d14, for the day of the first full moon (D167). */
  function roll14() {
    return getRandomNumber(1, 14);
  }

  /** A d3, for which stat a starting character's rolled point goes to (D221): 1 Skill, 2 Fish Find, 3 Loot Find. */
  function roll3() {
    return getRandomNumber(1, 3);
  }

  function roll12() {
    return getRandomNumber(1, 12);
  }

  /** A d2, 1 or 2: goblin gear's rolled Fish Find, a d6 before Fish Find went onto the d20 (D213). */
  function roll2() {
    return getRandomNumber(1, 2);
  }

  function roll6() {
    return getRandomNumber(1, 6);
  }

  function roll4() {
    return getRandomNumber(1, 4);
  }

  /**
   * A d8 rerolled on an 8, as a DM picks a day of the week (D202): 1 to 7, even
   * odds. The first day's weekday, 1 for Monday.
   */
  function roll8Reroll8() {
    let face = getRandomNumber(1, 8);
    while (face === 8) face = getRandomNumber(1, 8);
    return face;
  }

  function roll2d6() {
    return getRandomNumber(1, 6) + getRandomNumber(1, 6);
  }

  /** Four d10s added up, for how long the junk collector stays away (8.12, D200: 4d10 + 10 days). */
  function roll4d10() {
    return getRandomNumber(1, 10) + getRandomNumber(1, 10) + getRandomNumber(1, 10) + getRandomNumber(1, 10);
  }

  /**
   * A signed d6 for goblin gear (8.17): faces -3, -2, -1, +1, +2, +3, no 0,
   * so it averages to nothing and is pure swing.
   */
  function rollSigned6() {
    const face = getRandomNumber(1, 6);
    return face <= 3 ? face - 4 : face - 3;
  }

  /** A signed d10 for goblin gear (8.17): -5 to +5, no 0. */
  function rollSigned10() {
    const face = getRandomNumber(1, 10);
    return face <= 5 ? face - 6 : face - 5;
  }

  /** A coin for goblin gear (8.17): heads +5, tails -5. */
  function flipCoin5() {
    return getRandomNumber(1, 2) === 1 ? 5 : -5;
  }

  return { getRandomNumber, roll20, roll20Kept, roll100, roll14, roll12, roll6, roll4, roll3, roll2, roll8Reroll8, roll2d6, roll4d10, rollSigned6, rollSigned10, flipCoin5 };
}
