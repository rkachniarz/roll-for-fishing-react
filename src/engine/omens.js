// @ts-check
// The green sun and the blood moon in the game (D211, 15.1, 15.2): the skies drawn in D174 and D175, now
// brought by the dice. Rules in content/rules/omens.json.
//
//   The green sun: at sunrise on a summer day with clouds and rain at 0, a d20 (with disadvantage): 17 or
//   more brings it, at most once a game year. It lasts to sunset; the weather holds while it lasts, so the
//   day stays clear (passage.js). At a spot with water plants (D150) a buff (fish find −2), and everything
//   caught that isn't a fish is one of the spot's own plants (game.js); a spot without plants is as ever.
//   Each says so in the log as it comes.
//   The blood moon: once per full moon whose full phase overlaps autumn at all, at the first sunset in that
//   phase, a d20: 20 brings it. It lasts that night, to sunrise; every pool's predators eat whenever there
//   is prey (pool.js).
//
// What came is kept in `state.omens` (`green`, `blood`: from and to, in game minutes), so events can later
// ask whether one came this year; `fullRolled` is the full moon last rolled for, so it is rolled once.
//
// Trap: The rolls happen in `stepTime` (passage.js) as a step crosses sunrise or sunset, from the `omens`
//   stream; a step that starts the game or a reload never rolls. The scene learns of them only through
//   `omenNow`, which src/ui/render.js sets as the weather's `sky`: the art sheet sets `sky` by hand.

import { content } from '../generated/content.js';
import { clock } from './time.js';
import { MOON, moonPhase, moonPhaseName } from './sky.js';
import { hasPlants } from './tables.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */
/** @typedef {{ from: number, to: number }} Span  Game minutes, `to` not included. */
/** @typedef {{ green?: Span, blood?: Span, fullRolled?: number }} Omens */

const DAY = 24 * 60;

/**
 * Which sky is on now, if any.
 * @param {{ omens?: Omens, time: number }} state
 * @param {number} [minutes]
 * @returns {'green' | 'blood' | null}
 */
export function omenNow(state, minutes = state.time) {
  const o = state.omens;
  if (!o) return null;
  if (o.green && o.green.from <= minutes && minutes < o.green.to) return 'green';
  if (o.blood && o.blood.from <= minutes && minutes < o.blood.to) return 'blood';
  return null;
}

/**
 * Has a green sun come in the game year of `minutes`? For events to come ("since the green sun…").
 * @param {{ omens?: Omens, time: number }} state
 * @param {'green' | 'blood'} which
 */
export function omenThisYear(state, which) {
  const span = state.omens?.[which];
  return Boolean(span) && clock(/** @type {Span} */ (span).from).year === clock(state.time).year;
}

/**
 * The sunrise and sunset of the game day `minutes` falls in, as game minutes.
 * @param {number} minutes
 */
function sunTimes(minutes) {
  const c = clock(minutes);
  const start = c.dayIndex * DAY;
  return { rise: start + Math.round(c.sun.rise * 60), set: start + Math.round(c.sun.set * 60) };
}

/**
 * One d20 against an omen's rule.
 * @param {{ atLeast: number, disadvantage: boolean }} rule
 * @param {Dice} dice
 */
function brings(rule, dice) {
  return dice.roll20(rule.disadvantage ? -1 : 0) >= rule.atLeast;
}

/**
 * The water plants that grow where the player is (D150): the plant items in the spot's lists and its location's,
 * at their weights. Empty where none grow.
 * @param {{ location: string, spot: string | null }} state
 * @returns {{ id: string, weight: number }[]}
 */
export function plantsHere(state) {
  const loc = content.locations[state.location];
  const spot = loc?.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot);
  if (!hasPlants(loc, spot)) return [];
  const plants = new Set(content.rules.plants?.plants ?? []);
  return [loc, spot].flatMap((o) => ['stuff', 'junk', 'treasure'].flatMap((k) => o?.[k] ?? [])).filter((/** @type {{ id?: string }} */ e) => e.id && plants.has(e.id));
}

/**
 * Is the green sun overgrowing the bottom where the player is: on now, at a spot with water plants?
 * @param {GameState} state
 */
export function overgrown(state) {
  return omenNow(state) === 'green' && plantsHere(state).length > 0;
}

/**
 * The rolls for a half-hour step from `before` to `state.time` (passage.js), made after the weather moved.
 * Changes `state` in place.
 * @param {GameState} state
 * @param {number} before
 * @param {Dice} dice  The `omens` stream.
 * @returns {import('./game.js').GameEvent[]}  `omen` for one that came, for the log.
 */
export function rollOmens(state, before, dice) {
  const rules = content.rules.omens;
  /** @type {import('./game.js').GameEvent[]} */
  const events = [];
  if (!rules) return events;
  const now = state.time;
  const { rise, set } = sunTimes(now);
  /** @type {Omens} */
  const omens = { ...(state.omens ?? {}) };
  // The green sun, at sunrise.
  const green = rules.greenSun;
  if (before < rise && rise <= now && clock(now).season === green.season && !omenThisYear(state, 'green')) {
    if (state.weather.clouds === 0 && state.weather.precipitation === 0 && brings(green, dice)) {
      omens.green = { from: rise, to: set };
      events.push({ type: 'omen', omen: 'green' });
    }
  }
  // The blood moon, at the first sunset of a full moon's full phase.
  if (before < set && set <= now && typeof state.fullMoonAt === 'number' && moonPhaseName(moonPhase(set, state.fullMoonAt)) === 'full') {
    const cycle = MOON.cycleDays * DAY;
    const peak = state.fullMoonAt + Math.round((set - state.fullMoonAt) / cycle) * cycle;
    if (omens.fullRolled !== peak) {
      omens.fullRolled = peak;
      // The full phase is an eighth of the cycle, centred on the peak; it counts if any of it is in the season.
      const blood = rules.bloodMoon;
      const overlaps = clock(peak - cycle / 16).season === blood.season || clock(peak + cycle / 16).season === blood.season;
      if (overlaps && brings(blood, dice)) {
        omens.blood = { from: set, to: sunTimes(set + DAY).rise };
        events.push({ type: 'omen', omen: 'blood' });
      }
    }
  }
  state.omens = omens;
  return events;
}

/**
 * An omen as a buff on the bar while it lasts, outdoors (conditions.js), with its rule's effects: the green sun
 * only where it overgrows the bottom.
 * @param {GameState} state
 * @returns {(import('./state.js').Buff & { label: string[] })[]}
 */
export function omenBuffs(state) {
  const which = omenNow(state);
  const rules = content.rules.omens;
  if (!which || !rules || (which === 'green' && !overgrown(state))) return [];
  const rule = which === 'green' ? rules.greenSun : rules.bloodMoon;
  return [{ id: which === 'green' ? 'green-sun' : 'blood-moon', source: 'omen', effects: rule.effects, label: [rule.name] }];
}
