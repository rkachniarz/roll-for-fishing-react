// @ts-check
// The peoples in play (8.15, D277; refines D188): what being a dwarf, a human or an orc changes for the player.
//
// Each people brings a little (content/rules/peoples.json): a dwarf +1 Loot Find, an orc +1 Fish Find, both game
// values (`peopleSource`, which game.js's `valuesFor` adds as a source of its own); a human +1 Luck, which is no game
// value, so events read it through `luckOf` (events.js). All of it is worked out from the people each time, never
// stored, so every save has it, an old one too.
//
// Standing: each people starts one step up with its own group (`homeGroup`), at the bottom of Liked
// (`startStandings`, standings.js): a dwarf with the Dwarves of Ferrstad, a human with the City, an orc with the
// Wildlands. It is where the player starts, not an act, so the see-saw never spreads it.
//
// `{race}`: no one calls someone of their own people by their people (D277). `raceWords` fills `{race}` and
// `{race|word}` for a speaker: `{race|friend}` says the word when the speaker's people is the player's, the player's
// people otherwise; and a chatter or greeting line with a bare `{race}` is drawn only when the two differ
// (`raceDrawable`, chatter.js). A speaker with no people (a bird, a fish, the narrator) is never the player's people.
//
// Eye heights (`eyeHeight`): the camera's height for each people, for the 3D game (docs/3d/README.md); this game
// draws nothing with it.
//
// Trap: Read the player's people through `playerPeople`, never `state.character.look.people` straight: a state from a
//   test may have no look, and then the player is human, as `{race}` has always had it.

import { content } from '../generated/content.js';

/** @typedef {import('./looks.js').People} People */
/** @typedef {import('./people.js').Group} Group */

const rules = () => content.rules.peoples;

/** The player's people (D188): the look's, human if there is none. @param {{ character: { look?: { people?: string } } }} state @returns {People} */
export const playerPeople = (state) => /** @type {People} */ (state.character.look?.people ?? 'human');

/**
 * What a people brings to the game values (D277), as a source for `valuesFor`: labelled `people.<id>`, a string key, so
 * the roll's breakdown names it. Null for a people that brings none.
 * @param {string} people
 * @returns {import('./values.js').Source | null}
 */
export function peopleSource(people) {
  const effects = rules()?.peoples[people]?.effects ?? [];
  return effects.length ? { label: `people.${people}`, effects } : null;
}

/** What a people adds to Luck as events see it (D277: a human +1). @param {string} people */
export const peopleLuck = (people) => rules()?.peoples[people]?.luck ?? 0;

/** The group a people starts one step up with (D277). @param {string} people @returns {Group | undefined} */
export const homeGroup = (people) => rules()?.peoples[people]?.home;

/** The step a people starts on with its own group (D277), content/rules/standings.json's id. */
export const homeStanding = () => rules()?.homeStanding ?? 'liked';

/** A people's eye height in metres, for the 3D game's camera (D277), Claude's guess. @param {string} people */
export const eyeHeight = (people) => rules()?.peoples[people]?.eyeHeight ?? 1.6;

/** A bare `{race}` or `{Race}`, as a speaker may not say it to their own people. */
export const BARE_RACE = /\{[Rr]ace\}/;
/** Any of the race words: `{race}`, `{Race}`, `{race|word}`, `{Race|Word}`. */
export const ANY_RACE = /\{[Rr]ace(\|[^{}]*)?\}/;

/**
 * Whether a speaker of this people may say a line with a bare `{race}` to the player (D277): only when their peoples
 * differ. A speaker with no people (undefined) always differs.
 * @param {string} text  The line, in words.
 * @param {string} player  The player's people.
 * @param {string} [speaker]
 */
export const raceDrawable = (text, player, speaker) => !BARE_RACE.test(text) || speaker !== player;

/**
 * Text with the race words filled for a speaker (D277): `{race}` and `{Race}` the player's people, `{race|word}` and
 * `{Race|Word}` the word when the speaker is of the player's people, else the player's people (capitalised by the
 * `R`, the word as written).
 * @param {string} text
 * @param {string} player  The player's people, as an id.
 * @param {string | undefined} speaker  The speaker's people, if they have one.
 * @param {(people: string) => string} name  A people's name in words (`t('people.<id>')`).
 */
export function raceWords(text, player, speaker, name) {
  const word = name(player);
  const lower = word.charAt(0).toLowerCase() + word.slice(1);
  const upper = word.charAt(0).toUpperCase() + word.slice(1);
  return text.replace(/\{([Rr])ace(?:\|([^{}]*))?\}/g, (_, r, same) => {
    if (same !== undefined && speaker === player) return same;
    return r === 'R' ? upper : lower;
  });
}
