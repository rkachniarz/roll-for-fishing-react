// @ts-check
// The log's lines (R16.5): what each of the engine's events says, with links to its fish and items
// (`describeEvent`), the roll with the die that didn't count struck through (`describeRoll`), and how a
// strike went, floating up from the bobber (D82). The log itself is log.js.

import { championClass } from '../engine/champions.js';
import { fishWeight } from '../engine/fish.js';
import { lookStage } from '../engine/pool.js';
import { ingredient } from '../engine/stew.js';
import { groupName, stepName } from '../engine/standings.js';
import { content } from '../generated/content.js';
import { t, tParts } from '../strings.js';
import { floatText } from './floater.js';
import { hoursText, link, logFishName, weightText } from './links.js';
import { cast, log, onScreen, scene } from './page.js';

/** @typedef {import('../engine/game.js').GameEvent} GameEvent */

/**
 * A fish in a log line: a class fish's size left out of the name (D202), its tooltip whole.
 * @param {import('../engine/fish.js').FishInstance} fish
 */
export const fishLink = (fish) => link({ kind: 'fish', fish }, logFishName(fish));
/** @param {string} id */
const itemLink = (id) => link({ kind: 'item', id });

/**
 * A log line with the XP a white item gave the Rogue after it (D214), if any.
 * @param {(string | Node)[]} parts
 * @param {number | undefined} xp
 */
const withXp = (parts, xp) => (xp ? [...parts, ' ' + t('log.item-xp', { xp })] : parts);

/**
 * The log line for an event, or null for none.
 * @param {GameEvent} e
 * @returns {(string | Node)[] | null}
 */
function describeEvent(e) {
  switch (e.type) {
    case 'caught': {
      // With its weight, if its species has a formula (D146).
      const weight = fishWeight(e.fish);
      // A fish let go before gives no XP caught again (D219, D226): its line leaves the XP out, and says nothing of why.
      const again = e.fish.released ? '-again' : '';
      const caught =
        weight === null
          ? tParts(`log.caught${again}`, { fish: fishLink(e.fish), size: e.fish.size, xp: e.fish.xp })
          : tParts(`log.caughtWeight${again}`, { fish: fishLink(e.fish), size: e.fish.size, weight: weightText(weight), xp: e.fish.xp });
      return e.seenBefore ? [...caught, ' ' + t('log.seenBefore')] : caught;
    }
    case 'escaped':
      return tParts(e.snapped ? 'log.snapped' : e.thrown ? 'log.thrown' : 'log.escaped', { fish: fishLink(e.fish) });
    case 'gear': {
      // Goblin gear as the line goes out (D193): a line only when its own d20 sets something off (8.19); the
      // plain swing of its dice shows in the roll's breakdown.
      if (!e.did.length) return null;
      return [
        ...tParts('log.gear', { item: itemLink(e.item) }),
        ...e.did.flatMap((/** @type {string} */ what) => [' ', t(`log.gear-${what}`, { roll: e.d20 })]),
      ];
    }
    case 'gear-rebuilding':
      // A snapped piece mends, its own d20 resting for a while (8.19, D196).
      return tParts('log.gear-rebuilding', { item: itemLink(e.item) });
    case 'place-hid':
      // A place that hid with the player in it sends them back where they came from (D196), silently (D204).
      return null;
    case 'gear-item': {
      const parts = tParts('log.gear-found', { item: itemLink(e.found) });
      return withXp(e.count > 1 ? [...parts, ` ×${e.count}`] : parts, e.xp);
    }
    case 'missed':
      return e.fish ? tParts('log.missed', { fish: fishLink(e.fish) }) : [t('log.missedSomething')];
    case 'found':
      // A white item's XP for the Rogue (D214), as a fish's is shown.
      if (e.alt) return tParts('log.found-choice', { item: itemLink(e.item), alt: itemLink(e.alt) });
      return e.xp ? tParts('log.found-xp', { item: itemLink(e.item), xp: e.xp }) : tParts('log.found', { item: itemLink(e.item) });
    case 'greedy':
      return withXp(e.alt ? tParts('log.greedy-choice', { item: itemLink(e.item), alt: itemLink(e.alt) }) : tParts('log.greedy', { item: itemLink(e.item) }), e.xp);
    case 'kept':
      return withXp(tParts('log.kept', { item: itemLink(e.item) }), e.xp);
    case 'bent':
      // The fish as it is now, its new band in its name (D208).
      if (e.again) return tParts('log.bent-again', { fish: fishLink(e.fish), size: e.fish.size });
      return tParts('log.bent', { fish: fishLink(e.fish), size: e.fish.size, xp: e.xp });
    case 'bait-saved':
      return tParts('log.bait-saved', { bait: itemLink(e.bait) });
    case 'bait-eaten':
    case 'bait-lost':
      return tParts(`log.${e.type}`, { bait: itemLink(e.bait), fish: fishLink(e.fish) });
    case 'level-up':
      return [t('log.level-up', { level: e.level })];
    case 'perk':
      return [t('log.perk', { perk: t(content.perks[e.perk].name) })];
    case 'perk-owed':
      return [t('log.perk-owed')];
    case 'ability':
      return [t('log.ability', { ability: t(content.perks[e.perk].name) })];
    case 'lit':
      return [t('log.lit', { ability: t(content.perks[e.perk].name) })];
    case 'gutted':
      if (e.alt) return tParts('log.gutted-choice', { fish: fishLink(e.fish), item: itemLink(e.item), alt: itemLink(e.alt) });
      return e.item ? withXp(tParts('log.gutted', { fish: fishLink(e.fish), item: itemLink(e.item) }), e.xp) : tParts('log.gutted-empty', { fish: fishLink(e.fish) });
    case 'weather':
      return [t('log.weather', { description: t(e.weather.description) })];
    case 'omen':
      return [t(e.omen === 'green' ? 'log.green-sun' : 'log.blood-moon')];
    case 'season':
      return [t('log.season', { season: t(content.weather[e.season].name), description: t(e.weather.description) })];
    case 'buff-ended':
      return [t('log.buff-ended', { buff: buffName(e.buff) })];
    case 'buff-gained':
      return [t('log.buff-gained', { buff: buffName(e.buff) })];
    case 'waited':
      return [t('log.waited', { hours: hoursText(e.minutes) })];
    case 'looked': {
      // What the wizard saw (D139), and the fish known by name by now.
      const named = [...new Set(e.fish.filter((/** @type {{ looks: number }} */ f) => lookStage(f.looks) === 'named').map((/** @type {{ species: string }} */ f) => t(content.fish[f.species].name)))];
      return [t('log.looked', { count: e.fish.length }), ...(named.length ? [' ', t('log.looked-named', { names: named.join(', ') })] : [])];
    }
    case 'ate-stew':
      return [
        t('log.ate-stew', { hours: hoursText(e.minutes) }),
        // A thick, varied pot (D255).
        ...(e.hearty ? [' ', t('log.ate-stew-hearty')] : []),
        // One of the fish in it, and how it eats (D138).
        ...(content.fish[e.taste]?.tasteLine ? [' ', t('log.stew-taste', { fish: t(content.fish[e.taste].name), taste: t(content.fish[e.taste].tasteLine) })] : []),
      ];
    case 'used':
      return tParts('log.used', { item: itemLink(e.item) });
    // The Tinker's trade (D279): no numbers, the credit is shown only in his window.
    case 'scrap-in':
    case 'scrap-bought':
    case 'mystery':
    case 'mystery-credit':
      return tParts(`log.${e.type}`, { item: itemLink(e.item) });
    // Chum thrown in the water here (8.48, D280); one that makes the fish grow says how many did.
    case 'chum-thrown':
      return e.grown === undefined ? tParts('log.chum-thrown', { item: itemLink(e.item) }) : tParts('log.chum-grown', { item: itemLink(e.item), count: e.grown });
    case 'chum-no-water':
      return tParts('log.chum-no-water', { item: itemLink(e.item) });
    // An item that calls up an event (14.5) used where none comes.
    case 'use-nothing':
      return tParts('log.use-nothing', { item: itemLink(e.item) });
    case 'traded-away': {
      const parts = tParts('log.traded-away', { item: itemLink(e.item) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'traded-fish': {
      const parts = tParts('log.traded-fish', { fish: fishLink(e.fish) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'ate-fish': {
      // How it eats (D138), and whether it sat badly.
      const line = content.fish[e.fish.species]?.tasteLine;
      return [...tParts('log.ate-fish', { fish: fishLink(e.fish) }), ...(line ? [' ', t(line)] : []), ...(e.queasy ? [' ', t('log.queasy')] : [])];
    }
    // Give to take (D255): no fish given since sunrise.
    case 'stew-refused':
      return [t('log.stew-refused')];
    // The inn jobs (8.37, D258): what was done, and what foraging or the larder found.
    case 'helped':
      return [t(`log.helped-${e.job}`, { items: (e.found ?? []).map((/** @type {string} */ id) => t(ingredient(id).name)).join(', ') })];
    case 'stew-pork':
      return [t('log.stew-pork')];
    case 'stewed':
    case 'stew-ready':
    case 'to-aquarium':
    case 'twin':
    case 'twin-escaped':
      return tParts(`log.${e.type}`, { fish: fishLink(e.fish) });
    case 'dive-started':
      return [t('log.dive-started', { seconds: e.seconds })];
    case 'jump-caught':
      return tParts('log.jump-caught', { fish: fishLink(e.fish) });
    case 'event-released':
      return tParts('log.event-released', { fish: fishLink(e.fish) });
    case 'event-catch':
      return tParts(e.caught ? 'log.event-caught' : 'log.event-got-away', { fish: fishLink(e.fish), player: e.player, total: e.total, required: e.required });
    case 'event-landed':
      // Into the bucket with no catch roll (8.30, D231, `gain: fish`).
      return tParts('log.event-landed', { fish: fishLink(e.fish) });
    case 'dive-caught':
    case 'dive-escaped':
      return tParts(`log.${e.type}`, { fish: fishLink(e.fish), player: e.player, total: e.total, required: e.required });
    case 'slept':
    case 'time-slip':
    case 'dive-ended':
    case 'jump-started':
    case 'jump-ended':
      return [t(`log.${e.type}`)];
    case 'feature-appeared':
    case 'feature-hit':
    case 'feature-moved':
    case 'feature-gone': {
      const name = t(content.features[e.feature].name);
      return [t(`log.${e.type}`, { feature: name, Feature: name.charAt(0).toUpperCase() + name.slice(1) })];
    }
    case 'released':
      return tParts('log.released', { fish: fishLink(e.fish) });
    case 'tank-eaten':
      return tParts('log.tank-eaten', { eater: fishLink(e.eater), fish: fishLink(e.fish) });
    case 'tank-fed':
      // A live bait, or a small fish from the bucket (D203).
      return e.fish ? tParts('log.tank-fed-fish', { fish: fishLink(e.fish) }) : tParts('log.tank-fed', { item: itemLink(e.item) });
    case 'tank-hungry':
      return [t('log.tank-hungry')];
    case 'depth-set':
      return [e.depth ? t('log.depth-set', { depth: t(`depth.${e.depth}`) }) : t('log.depth-cleared')];
    case 'standing':
      // A step crossed with a group (8.39, D261), as WoW's "You are now Friendly with…".
      return [t('log.standing', { group: t(groupName(e.group)), step: t(stepName(e.step)) })];
    case 'conserved':
      // An endangered fish let go (D140): XP, or Luck, which is never shown (R5.2).
      return [e.xp ? t('log.conserved-xp', { xp: e.xp }) : t('log.conserved-luck')];
    case 'champion-appeared':
    case 'champion-hit':
    case 'champion-caught':
    case 'champion-knight':
      return tParts(`log.${e.type}`, { fish: fishLink(e.fish) });
    case 'champion-spell': {
      const spell = championClass(e.fish.champion).spells.find((/** @type {{ id: string }} */ s) => s.id === e.spell);
      return tParts('log.champion-spell', { fish: fishLink(e.fish), spell: t(spell.name) });
    }
    case 'champion-weather':
      return tParts('log.champion-weather', { fish: fishLink(e.fish), description: t(e.weather.description) });
    case 'champion-stole':
      return tParts('log.champion-stole', { fish: fishLink(e.fish), item: itemLink(e.item) });
    case 'champion-recovered':
      return withXp(tParts('log.champion-recovered', { item: itemLink(e.item) }), e.xp);
    case 'event-gained':
    case 'event-lost': {
      const parts = tParts(`log.${e.type}`, { item: itemLink(e.item) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'event-xp':
      return [t('log.event-xp', { xp: e.xp })];
    case 'event-named':
      return [t('log.event-named', { name: e.name })];
    case 'event-roll':
      return [t(e.made ? 'log.event-roll-made' : 'log.event-roll-missed', { die: e.die, result: e.result })];
    case 'event-lost-fish': {
      const parts = tParts('log.event-lost-fish', { fish: fishLink(e.fish) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'place-opened':
    case 'place-closed':
      return [t(`log.${e.type}${e.by ? '-' + e.by : ''}`, { place: t(content.locations[e.location].name) })];
    case 'spot-learned': {
      const where = content.locations[e.location].spots.find((/** @type {{ id: string }} */ s) => s.id === e.spot);
      return [t('log.spot-learned', { spot: t(where.name) })];
    }
    case 'moved': {
      const where = content.locations[e.location].spots.find((/** @type {{ id: string }} */ s) => s.id === e.spot);
      return [t('log.travel', { spot: t(where?.name ?? content.locations[e.location].name) })];
    }
    case 'empty':
      // Goblin gear scared everything off, or snapped the line (D193).
      return [t(e.reason === 'scared' || e.reason === 'snapped' ? `log.empty-${e.reason}` : 'log.empty')];
    case 'rift':
    case 'polished':
    case 'bucket-full':
    case 'too-early':
    case 'reeled-in':
    case 'recast':
      return [t(`log.${e.type}`)];
    default:
      return null;
  }
}

/**
 * A buff's name for the log: a content buff's, a perk's, a fish's eaten raw
 * (sushi-…), the stew's.
 * @param {string} id
 */
function buffName(id) {
  if (content.buffs?.[id]) return t(content.buffs[id].name);
  if (content.perks[id]) return t(content.perks[id].name);
  if (id.startsWith('sushi-') && content.fish[id.slice(6)]) return t(content.fish[id.slice(6)].name);
  if (id === 'perpetual-stew') return t(content.rules.stew.name);
  return id;
}

/** @param {GameEvent[]} events  In the order they happened. */
export function logEvents(events) {
  for (const e of events) {
    // A predator takes a fish (D157): seen on the water, never told.
    if (e.type === 'pool-strike') scene.swirl(e.at.x, e.at.y);
    const line = describeEvent(e);
    // The green sun's line in green, the blood moon's in red (D211).
    if (line) log.add(line, e.type === 'omen' ? (e.omen === 'green' ? 'green-sun' : 'blood-moon') : undefined);
  }
}

/** The visible roll (R2.6, R5), for the log; null if there was none. */
export function describeRoll() {
  if (cast.phase !== 'done') return null;
  const roll = cast.outcome.rolls[0];
  if (!roll) return null;
  // The roll goes in as a mark, so the die that didn't count can be put
  // before it, struck through.
  const MARK = '\u0001';
  const text = t('log.roll', {
    roll: MARK,
    mods: roll.mods.map((m) => ` ${m.value < 0 ? '−' : '+'} ${Math.abs(m.value)} ${modName(m.label)}`).join(''),
    total: roll.total,
    // The fish's own roll stays hidden until something reveals it (R5.2, D107).
    needed: cast.line.kind === 'fish' && cast.rolls.some((r) => r.kind === 'resistance' && r.visible) ? cast.line.required : '?',
  });
  const [before, after] = text.split(MARK);
  /** @type {(string | Node)[]} */
  const dice = [String(roll.result)];
  for (const d of [...(roll.dropped ?? [])].reverse()) dice.unshift(Object.assign(document.createElement('s'), { textContent: String(d) }), ' ');
  const crit = roll.result === 20 ? t('log.natural20') : roll.crit ? t('log.critical') : '';
  return [before, ...dice, after + crit];
}

/**
 * A roll modifier's name for the log: an item's or a perk's name for its id,
 * anything else as it is ('skill', 'fast reaction').
 * @param {string} label
 */
function modName(label) {
  const named = content.items[label] ?? content.perks[label];
  // What the player's people brings (D277) is labelled by its name's string key, `people.dwarf`.
  return named ? t(named.name) : label.startsWith('people.') ? t(label) : label;
}

/** How the strike went, floating up from the bobber (D82): only when the player struck. */
export function floatStrike() {
  if (cast.phase !== 'done' || !cast.landing) return;
  const { result, grade } = cast.outcome;
  const tone = result === 'too-early' ? 'early' : grade === 'fast' || grade === 'ok' || grade === 'bad' ? grade : null;
  if (!tone) return;
  floatText({ text: t(`float.${tone}`), tone, at: scene.toClient(onScreen(cast.landing)), scale: scene.pixelScale() });
}
