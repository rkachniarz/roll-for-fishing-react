// @ts-check
// The words an event's text can use (docs/events.md, D88): `{name}`,
// `{class}`, `{season}`… The list of names is PLACEHOLDERS in
// tools/event-text.mjs, which `npm run content` checks event text against; a
// test checks this file fills every one.

import { t } from '../strings.js';
import { content } from '../generated/content.js';
import { levelFor } from '../engine/state.js';
import { clock } from '../engine/time.js';
import { className } from '../engine/character.js';
import { personName, stranger } from '../engine/people.js';
import { nameOf } from '../engine/events.js';
import { playerPeople, raceWords } from '../engine/peoples.js';

/** Every word an event's `name:` names (D250), each a text word as `{cat}`. */
const NAMED = (() => {
  /** @type {Set<string>} */
  const named = new Set();
  for (const e of Object.values(content.events)) {
    for (const sl of Object.values(e.slides)) for (const c of sl.choices) for (const f of c.effects) if (f.kind === 'name') named.add(f.id);
  }
  return [...named];
})();

/**
 * A moment in the words the time and weather panel shows (D244): the season and its day, `Spring 21`, and the part
 * of the day, `Morning`. No year, no clock, no weekday, as the panel has none (R16.4, D202). Anything that names a
 * day or a time to the player or the owner uses this, so it reads as the panel does; the calendar day turns at
 * midnight, as the panel's does, even where a day of the world starts at sunrise (D241).
 * @param {number} minutes  Game minutes.
 * @returns {{ day: string, time: string }}
 */
export function whenWords(minutes) {
  const now = clock(minutes);
  return { day: t('hud.seasonDay', { season: t(content.weather[now.season].name), day: now.day }), time: t(`time.${now.partOfDay}`) };
}

/** @param {string} s */
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
/** @param {string} s */
const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Every placeholder's text for this game, now.
 * @param {import('../engine/state.js').GameState} state
 * @returns {Record<string, string | number>}
 */
export function eventWords(state) {
  const c = state.character;
  const now = clock(state.time);
  const location = t(content.locations[state.location].name);
  const season = t(content.weather[now.season].name);
  const time = t(`time.${now.partOfDay}`);
  const weather = t(content.weather[state.weather.season].weathers[state.weather.cell].name);
  // The player's people (8.30, D231), from the creator's look.
  const people = playerPeople(state);
  const race = t(`people.${people}`);
  // Who speaks in the event (8.15, D277): the person whose face it shows, if any; `{race|word}` says the word to them
  // when they are of the player's people. Not placeholders: sayEventText reads them.
  const face = state.event ? content.events[state.event.id]?.face : undefined;
  const speaker = face ? content.people[face]?.people : undefined;
  // The open event's stranger (8.30, D231): the same person for every event with the same label, all game.
  const who = state.event ? content.events[state.event.id]?.stranger : null;
  return {
    name: c.name,
    class: t(className(c.classId, c.gender)),
    level: levelFor(c.xp),
    location: lowerFirst(location),
    Location: upperFirst(location),
    season: lowerFirst(season),
    Season: upperFirst(season),
    time: lowerFirst(time),
    Time: upperFirst(time),
    weather: lowerFirst(weather),
    Weather: upperFirst(weather),
    race: lowerFirst(race),
    Race: upperFirst(race),
    'race:player': people,
    ...(speaker ? { 'race:speaker': speaker } : {}),
    stranger: who ? personName(stranger(state.seed, who.label, { people: who.people, sex: who.sex })) : '',
    // What the player has named (D250): `{cat}`, the word itself until it is named.
    ...Object.fromEntries(NAMED.map((id) => [id, nameOf(state, id)])),
  };
}

/**
 * Event text from its parts' string keys (events.js, textNow), with the
 * placeholders filled, counters too (`{#cat-trust}`, 7.7). A condition that
 * shows nothing can leave two spaces or a space at an end; those are tidied,
 * and paragraph breaks kept. `{race|word}` says the word when the event's speaker is of the player's people, the
 * player's people otherwise (8.15, D277), by the words' `race:player` and `race:speaker`.
 * @param {string[]} keys
 * @param {Record<string, string | number>} words
 * @param {Record<string, boolean | number | string>} [counters]  The state's flags.
 */
export function sayEventText(keys, words, counters = {}) {
  return keys
    .map((k) => t(k, words).replace(/\{#([a-z0-9-]+)\}/g, (_, name) => String(Number(counters[name]) || 0)))
    .map((s) => (words['race:player'] ? raceWords(s, String(words['race:player']), words['race:speaker'] ? String(words['race:speaker']) : undefined, (p) => t(`people.${p}`)) : s))
    .join('')
    .split('\n\n')
    .map((p) => p.replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim())
    .filter((p) => p)
    .join('\n\n');
}
