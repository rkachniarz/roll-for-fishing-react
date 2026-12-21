// @ts-check
// Standings in play (8.39, D261; docs/ideas.md, "Standing, a see-saw"): the player's standing with each group (D240's
// seven), the acts that move it, the see-saw that spreads each change to the group's friends and rivals, and the
// dials between groups that the world moves.
//
// The player's standing with a group is a number of points (`Standings.points`), 0 at the bottom of the step they
// start on (Neutral, content/rules/standings.json), each step `widths` points wide (content/rules/reputation.json):
// the reputation pane in the journal (src/ui/panels.js, `reputationPane`) shows the step and a bar of how far
// through it they are, never the number, as WoW's Reputation tab. Only the groups the player has met are listed
// (`Standings.met`): one whose people were in the inn while the player was (`meetAtInn`, each step), or whose
// standing an act moved.
// What moves it (`standingAct`, `releasedSmall`): the green acts raise the Wildlands and lower the Kingdom and the
//   City (`acts`): a small fish let go (both release paths, barter.js's `letGo` and game.js's `releaseFish`), the
//   escaped prisoner hidden or given up, amber brought, an honest answer or a lie to the Wild Folk; events give any
//   act with the effect word `act:` (docs/events.md). A step crossed is a game event, `standing`, which the log tells.
// The see-saw (`moveStanding`): each change to one group moves every other group the act doesn't name by `seesaw`
//   of it times the dial between them over 100, so friends follow a little and rivals fall a little.
// The dials (`dial`): each pair of groups from -100 to 100, from its base (`dials`), moved by the City's mood and the
//   omens (`moves`, read from the step's game events in `stepStandings`) and drifting back each midnight (`drift`).
//   Warm and cool pairs (`feel`) change the inn: chatter between them (a chatter line's `with` and `feel`, chatter.js)
//   and who sits with whom (crowd.js's `seatDay`, from the feelings kept on the day as it is rolled, `InnDay.feel`).
//
// Trap: Read standings through these functions (`standingsOf`, `pointsWith`, `standingWith`, `dial`), never
//   `state.standings` straight: a state from a test or an old save may have none, and then it is the start's.
// Trap: Nothing here draws a die (D4): standings move only by acts and game events, the dials by game events and the
//   day. A die added here would need a stream of its own, a save version and a migration (D53).
// Trap: The seating reads the feelings kept on the inn's day (`InnDay.feel`, set by `stepStandings`'s caller as the
//   day is rolled), never the dials now: a dial moved mid-day would re-seat the whole room (D256).

import { content } from '../generated/content.js';
import { homeGroup, homeStanding, playerPeople } from './peoples.js';

/** @typedef {import('./people.js').Group} Group */
/** @typedef {import('./game.js').GameEvent} GameEvent */
/** @typedef {'warm' | 'cool' | 'neutral'} Feel */
/**
 * @typedef {Object} Standings  The player's standings and the dials between groups (D261), kept in the save.
 * @property {Partial<Record<Group, number>>} points  The player's standing with each group, in points; 0 (or none) is
 *   the bottom of the starting step.
 * @property {Group[]} met  The groups the player has met, in the order met: the reputation pane lists these.
 * @property {Record<string, number>} dials  The dials moved off their base, by `pairKey`; a dial back at its base is
 *   dropped, so the save stays small.
 * @property {number} day  The game day (midnight to midnight) the dials last drifted.
 */

const DAY = 24 * 60;

const rules = () => content.rules.reputation;

/** The groups, in the reputation pane's order. @returns {Group[]} */
export const groups = () => rules().groups.map((/** @type {{ id: Group }} */ g) => g.id);

/** A group's name, a string key (D46). @param {Group} group @returns {string} */
export const groupName = (group) => rules().groups.find((/** @type {{ id: string }} */ g) => g.id === group)?.name ?? group;

/** The steps of the ladder, worst first (content/rules/standings.json). @returns {string[]} */
const steps = () => content.rules.standings.standings.map((/** @type {{ id: string }} */ s) => s.id);

/** A step's name, a string key. @param {string} step */
export const stepName = (step) => content.rules.standings.standings.find((/** @type {{ id: string }} */ s) => s.id === step)?.name ?? step;

/**
 * Where each step starts, in points, and the ends of the ladder (D261): 0 at the bottom of the player's starting step.
 * @returns {{ step: string, from: number, to: number }[]}
 */
export function ladder() {
  const order = steps();
  const widths = rules().widths;
  const start = order.indexOf(content.rules.standings.player);
  let from = -order.slice(0, start).reduce((n, s) => n + widths[s], 0);
  return order.map((step) => {
    const out = { step, from, to: from + widths[step] };
    from = out.to;
    return out;
  });
}

/** Points kept to two decimals, within the ladder's ends. @param {number} points */
export function clampPoints(points) {
  const all = ladder();
  return Math.round(Math.min(Math.max(points, all[0].from), all[all.length - 1].to) * 100) / 100;
}

/**
 * The step a number of points is on, and how far through it (0 to 1): the bar (D261). The top of the ladder is a
 * full bar on its last step.
 * @param {number} points
 * @returns {{ step: string, fill: number }}
 */
export function stepAt(points) {
  const all = ladder();
  const p = clampPoints(points);
  const at = all.find((s) => p < s.to) ?? all[all.length - 1];
  return { step: at.step, fill: Math.min(1, (p - at.from) / (at.to - at.from)) };
}

/**
 * Where the player starts with their own people's group (8.15, D277): the bottom of `homeStanding` (Liked), in points.
 * Not an act, so the see-saw never spreads it.
 * @param {string} [people]
 * @returns {Partial<Record<Group, number>>}
 */
export function homePoints(people) {
  const home = people ? homeGroup(people) : undefined;
  const from = ladder().find((s) => s.step === homeStanding())?.from;
  return home && from !== undefined ? { [home]: from } : {};
}

/**
 * A new game's standings, or an old save's (D261): every group at the start, every dial at its base; with the
 * player's people, their own group one step up and met (D277), else none met.
 * @param {number} time
 * @param {string} [people]  The player's.
 * @returns {Standings}
 */
export function startStandings(time, people) {
  const points = homePoints(people);
  return { points, met: /** @type {Group[]} */ (Object.keys(points)), dials: {}, day: Math.floor(time / DAY) };
}

/**
 * A state's standings, or the start's (with the player's people's own group, D277, when the state has a character).
 * @param {{ standings?: Standings, time: number, character?: { look?: { people?: string } } }} state
 * @returns {Standings}
 */
export const standingsOf = (state) => state.standings ?? startStandings(state.time, state.character ? playerPeople(/** @type {any} */ (state)) : undefined);

/** The player's points with a group. @param {{ standings?: Standings, time: number }} state @param {Group} group */
export const pointsWith = (state, group) => standingsOf(state).points[group] ?? 0;

/** The player's step with a group (content/rules/standings.json). @param {{ standings?: Standings, time: number }} state @param {Group} group */
export const standingWith = (state, group) => stepAt(pointsWith(state, group)).step;

/** A pair's key in `Standings.dials`: the two groups in alphabetical order. @param {Group} a @param {Group} b */
export const pairKey = (a, b) => (a < b ? `${a}/${b}` : `${b}/${a}`);

/** A pair's dial with nothing moving it (`dials`), 0 if not listed. @param {Group} a @param {Group} b @returns {number} */
export function baseDial(a, b) {
  const key = pairKey(a, b);
  return rules().dials.find((/** @type {{ between: Group[] }} */ d) => pairKey(d.between[0], d.between[1]) === key)?.base ?? 0;
}

/**
 * How a pair of groups feels about each other now (D261), -100 to 100: its base, or where the world has moved it.
 * @param {{ standings?: Standings, time: number }} state @param {Group} a @param {Group} b
 */
export function dial(state, a, b) {
  return standingsOf(state).dials[pairKey(a, b)] ?? baseDial(a, b);
}

/** A dial as a feeling (D261): warm at `warm` or more, cool at `cool` or less. @param {number} value @returns {Feel} */
export const feelOf = (value) => (value >= rules().warm ? 'warm' : value <= rules().cool ? 'cool' : 'neutral');

/**
 * How a pair of groups feels about each other now (D261): a group is warm with itself.
 * @param {{ standings?: Standings, time: number }} state @param {Group} a @param {Group} b
 * @returns {Feel}
 */
export function feel(state, a, b) {
  return a === b ? 'warm' : feelOf(dial(state, a, b));
}

/**
 * Every pair that is warm or cool now (D261), by `pairKey`: kept on the inn's day as it is rolled (`InnDay.feel`), so
 * the day's seating stays as it began.
 * @param {{ standings?: Standings, time: number }} state
 * @returns {Record<string, 'warm' | 'cool'>}
 */
export function feelings(state) {
  /** @type {Record<string, 'warm' | 'cool'>} */
  const out = {};
  const all = groups();
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const f = feel(state, all[i], all[j]);
      if (f !== 'neutral') out[pairKey(all[i], all[j])] = f;
    }
  }
  return out;
}

/**
 * Marks groups met (D261): the reputation pane lists them from then on. Changes `state` in place.
 * @param {{ standings?: Standings, time: number }} state @param {Group[]} met
 */
export function meet(state, met) {
  const now = standingsOf(state);
  const fresh = [...new Set(met)].filter((g) => !now.met.includes(g) && groups().includes(g));
  if (fresh.length) state.standings = { ...now, met: [...now.met, ...fresh] };
}

/**
 * Changes the player's standing (D261): each group named by `changes` moves by its points, and the see-saw moves
 * every other group by `seesaw` of each change times the dial between them over 100. The groups named are met. A
 * step crossed is a game event, `standing`, that the log tells. Changes `state` in place.
 * @param {{ standings?: Standings, time: number }} state
 * @param {Partial<Record<Group, number>>} changes
 * @returns {GameEvent[]}
 */
export function moveStanding(state, changes) {
  const now = standingsOf(state);
  const named = /** @type {Group[]} */ (Object.keys(changes));
  /** @type {Partial<Record<Group, number>>} */
  const by = { ...changes };
  for (const g of named) {
    for (const h of groups()) {
      if (named.includes(h)) continue;
      by[h] = (by[h] ?? 0) + (/** @type {number} */ (changes[g]) * rules().seesaw * dial(state, g, h)) / 100;
    }
  }
  const points = { ...now.points };
  /** @type {GameEvent[]} */
  const events = [];
  for (const g of groups()) {
    if (!by[g]) continue;
    const was = stepAt(points[g] ?? 0).step;
    points[g] = clampPoints((points[g] ?? 0) + /** @type {number} */ (by[g]));
    const step = stepAt(points[g]).step;
    if (step !== was) events.push({ type: 'standing', group: g, step, was });
  }
  state.standings = { ...now, points };
  meet(state, named);
  return events;
}

/**
 * An act that moves the player's standing (D261, `acts`): from an event's `act:`, or the game's own (a small fish let
 * go). Changes `state` in place.
 * @param {{ standings?: Standings, time: number }} state @param {string} act
 * @returns {GameEvent[]}
 */
export function standingAct(state, act) {
  const changes = rules().acts[act];
  return changes ? moveStanding(state, changes) : [];
}

/**
 * A fish let go (D261): one of a small band (`smallBands`) is a green act, `small-fish`, once a fish: not if it was
 * let go before (as the Conservationist counts, D203). Changes `state` in place.
 * @param {{ standings?: Standings, time: number }} state
 * @param {{ band: number, released?: boolean }} fish
 * @returns {GameEvent[]}
 */
export function releasedSmall(state, fish) {
  if (fish.released) return [];
  const band = content.rules['size-bands'].bands[fish.band]?.id;
  return rules().smallBands.includes(band) ? standingAct(state, 'small-fish') : [];
}

/**
 * The dial moves a step's game events bring (D261, `moves`): a change of the City's true mood (`city`, D260) to a
 * mood or for a reason, of Ferrstad's to a mood (`ferrstad`, D263), an omen (D211).
 * @param {GameEvent[]} events
 * @returns {{ between: Group[], by: number }[]}
 */
export function movesFrom(events) {
  /** @type {{ between: Group[], by: number }[]} */
  const out = [];
  for (const e of events) {
    for (const m of rules().moves) {
      const hit =
        (e.type === 'city' && ((m.city && m.city === e.mood) || (m.reason && m.reason === e.reason))) ||
        (e.type === 'ferrstad' && m.ferrstad && m.ferrstad === e.mood) ||
        (e.type === 'omen' && m.omen && m.omen === e.omen);
      if (hit) out.push({ between: m.between, by: m.by });
    }
  }
  return out;
}

/**
 * A half-hour step of the standings (D261), after the City and the inn: the dials moved by the step's game events, a
 * day's drift back towards their bases at each midnight crossed, and the groups in the inn met if the player is there.
 * Draws nothing. Changes `state` in place.
 * @param {{ standings?: Standings, time: number }} state
 * @param {GameEvent[]} events  The step's game events so far.
 * @param {Group[]} [here]  The groups of the people in the inn now, if the player is in it.
 */
export function stepStandings(state, events, here = []) {
  let now = standingsOf(state);
  const dials = { ...now.dials };
  const today = Math.floor(state.time / DAY);
  for (let d = now.day; d < today; d++) {
    for (const [key, value] of Object.entries(dials)) {
      const [a, b] = /** @type {[Group, Group]} */ (key.split('/'));
      const base = baseDial(a, b);
      const next = value > base ? Math.max(base, value - rules().drift) : Math.min(base, value + rules().drift);
      if (next === base) delete dials[key];
      else dials[key] = next;
    }
  }
  for (const m of movesFrom(events)) {
    const [a, b] = /** @type {[Group, Group]} */ (m.between);
    const value = Math.min(100, Math.max(-100, (dials[pairKey(a, b)] ?? baseDial(a, b)) + m.by));
    if (value === baseDial(a, b)) delete dials[pairKey(a, b)];
    else dials[pairKey(a, b)] = value;
  }
  now = { ...now, dials, day: Math.max(now.day, today) };
  state.standings = now;
  if (here.length) meet(state, here);
}

/** Every act's id, for the content check. @returns {string[]} */
export const allActs = () => Object.keys(rules().acts);
