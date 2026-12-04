// @ts-check
// Minigames (14.1): small games an event switches to, the player not knowing
// one is coming. A choice's `play:` (tools/event-text.mjs) starts one: what is
// rolled for it is rolled then, from the `minigames` stream, and kept in
// `state.minigame` (D4, D53); the page plays it in real time and hands the
// result to `finishMinigame` (src/engine/events.js), which goes on to the
// choice's arrow on a win and its `else` slide on a loss. The dive (D128) is
// the model: its own view, everything rolled when it starts, and a reload
// mid-game ends it, here as a loss.
//
// The game itself is pure skill: the dice set where the gaps fall, the player's
// hands do the rest. Its physics are plain functions of the time gone by, never
// a clock (D7), so the tests play a whole run in a few lines.
//
// fish-swim: a fish that can't swim, side on under the water. It sinks; a tap,
// a click or Space kicks it up. Obstacles come from the right, each with a gap:
// touch one, or the bottom, and it's lost; through all of them, it's won.
//
// Trap: Nothing that decides a win may draw from Math.random or the scenery stream: the gaps are
//   rolled in `startMinigame`, from the `minigames` stream, when the choice is taken.

/** @typedef {ReturnType<import('../dice.js').diceFor>} Dice */

/** The games there are, by the name a `play:` gives. */
export const MINIGAMES = ['fish-swim'];

/**
 * The fish that can't swim (14.1), in the play area's pixels and seconds. A
 * placeholder feel, for the owner to tune by hand. @knob
 */
export const FISH_SWIM = {
  /** Where the fish stays across, from the left. */
  x: 64,
  /** The water's top: the fish can't leave it. */
  top: 24,
  /** The bottom: touching it loses. */
  bottom: 232,
  /** Pulling down, pixels a second each second. */
  gravity: 300,
  /** A kick's speed upwards, pixels a second. */
  kick: 120,
  /** The fastest it sinks, pixels a second. */
  sink: 170,
  /** How many obstacles to get through. */
  count: 8,
  /** How wide each obstacle is. */
  width: 14,
  /** How far apart they are, left edge to left edge. */
  spacing: 92,
  /** How fast they come, pixels a second. */
  speed: 52,
  /** The gap in each to swim through, pixels high. */
  gap: 70,
  /** How far the first is from the right edge when it starts. */
  lead: 40,
  /** Half the fish's box across: smaller than its picture, to forgive a pixel's touch. */
  halfW: 6,
  /** Half the fish's box down, as halfW. */
  halfH: 3,
};

/**
 * @typedef {{ game: string, species: string | null, gaps: number[], win: string, lose: string,
 *   moved: boolean }} Minigame  One under way (14.1): what was rolled for it, and where the event goes after.
 * @typedef {{ t: number, y: number, vy: number, started: boolean, over: 'won' | 'lost' | null }} SwimRun  A run of
 *   fish-swim on the page: the time since the first kick, the fish's height and speed.
 */

/**
 * What a game rolls when it starts, from the `minigames` stream.
 * @param {string} game
 * @param {Dice} dice  The `minigames` stream.
 * @returns {{ gaps: number[] }}
 */
export function rollMinigame(game, dice) {
  if (game !== 'fish-swim') return { gaps: [] };
  const s = FISH_SWIM;
  // The middle of each gap, with room above and below it.
  const lo = s.top + s.gap / 2 + 8;
  const hi = s.bottom - s.gap / 2 - 8;
  return { gaps: Array.from({ length: s.count }, () => dice.getRandomNumber(lo, hi)) };
}

/** A new run of fish-swim: the fish in the middle, waiting for the first kick. @returns {SwimRun} */
export function swimStart() {
  return { t: 0, y: Math.round((FISH_SWIM.top + FISH_SWIM.bottom) / 2), vy: 0, started: false, over: null };
}

/**
 * A kick upwards; the first one starts the run.
 * @param {SwimRun} run
 * @returns {SwimRun}
 */
export function swimKick(run) {
  if (run.over) return run;
  return { ...run, started: true, vy: -FISH_SWIM.kick };
}

/**
 * Where obstacle `i` is across, its left edge, at time `t`.
 * @param {number} i @param {number} t
 */
export function obstacleX(i, t) {
  const s = FISH_SWIM;
  return 256 + s.lead + i * s.spacing - s.speed * t;
}

/**
 * The run moves on by `dt` seconds: the fish sinks or rises, the obstacles
 * come on, and it is lost on touching one or the bottom, won once the last is
 * behind it. Nothing moves before the first kick.
 * @param {SwimRun} run
 * @param {number[]} gaps  The middle of each obstacle's gap (`rollMinigame`).
 * @param {number} dt  Seconds.
 * @returns {SwimRun}
 */
export function swimStep(run, gaps, dt) {
  if (run.over || !run.started) return run;
  const s = FISH_SWIM;
  const t = run.t + dt;
  const vy = Math.min(s.sink, run.vy + s.gravity * dt);
  let y = run.y + vy * dt;
  // The surface holds it under; the bottom loses it.
  if (y - s.halfH < s.top) y = s.top + s.halfH;
  if (y + s.halfH >= s.bottom) return { t, y: s.bottom - s.halfH, vy: 0, started: true, over: 'lost' };
  for (let i = 0; i < gaps.length; i++) {
    const x0 = obstacleX(i, t);
    if (x0 > s.x + s.halfW || x0 + s.width < s.x - s.halfW) continue;
    if (y - s.halfH < gaps[i] - s.gap / 2 || y + s.halfH > gaps[i] + s.gap / 2) return { t, y, vy, started: true, over: 'lost' };
  }
  const last = obstacleX(gaps.length - 1, t);
  return { t, y, vy, started: true, over: last + s.width < s.x - s.halfW ? 'won' : null };
}
