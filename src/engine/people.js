// @ts-check
// People (D187, D188): who someone is, from a seed. A person is a look
// (looks.js) with a name: their people, the list their first name comes from
// (male or female), a first name and a surname from the owner's lists
// (content/names/, imported by `npm run names`), and a role for the named
// townsfolk ("the Alchemist").
//
// Named townsfolk (content/people/) roll from their content id, so they look
// the same in every game; anything their file writes out wins over the roll,
// so a person can be handcrafted a part at a time. Strangers roll from the
// game's seed and a label of their own. The player's look is rolled the same
// way from the game's seed, then picked over in the creator, and saved with
// the character.
//
// Beyond the face and name, what a person holds inside (D240): the named people's files write it out
// (`namedNpc`), and `rollNpc` rolls it for anyone else, the NPC generator the inn's dice mock draws its guests
// from (D242, src/engine/inn.js).
//
// Trap: The seed never comes from the name (D187).
//  Renaming someone would change their face. Townsfolk use their content id, which is permanent (D44).

import { content } from '../generated/content.js';
import { diceFor } from '../dice.js';
import { createRng, deriveSeed } from '../rng.js';
import { t } from '../strings.js';
import { PEOPLES, rollLook } from './looks.js';

/** @typedef {import('./looks.js').Look} Look */
/** @typedef {import('./looks.js').People} People */
/** @typedef {import('./looks.js').Sex} Sex */
/**
 * @typedef {Look & { name: string, surname: string, role?: string }} Person  `name`, `surname` and `role` are string
 *   keys (D46), read with t().
 */

/**
 * Who a stranger in town is likely to be (D188: the town lies in the human kingdom, so mostly human). Claude's
 * guess at the shares, until the world's numbers (docs/ideas.md) say otherwise.
 * @type {[People, number][]}
 * @knob
 */
export const TOWN_PEOPLES = [['human', 8], ['dwarf', 1], ['orc', 1]];

/** @param {[string, number][]} list @param {{ next: () => number }} rng */
function weighted(list, rng) {
  let n = rng.next() * list.reduce((sum, [, w]) => sum + w, 0);
  for (const [id, w] of list) if ((n -= w) < 0) return id;
  return list[list.length - 1][0];
}

/** A seed's own stream for one label. @param {number} seed @param {string} label */
const draw = (seed, label) => createRng(deriveSeed(seed, label));

/**
 * A whole person from a seed: their people (by the town's shares unless given), the list their name comes from,
 * their name and surname, and their look, each on a label of its own (`people`, `sex`, `name`, `surname`,
 * `face.<part>`), so new face parts never reshuffle names (D187).
 * @param {number} seed
 * @param {{ people?: People, sex?: Sex }} [given]
 * @returns {Person}
 */
export function rollPerson(seed, given = {}) {
  const people = given.people ?? /** @type {People} */ (weighted(TOWN_PEOPLES, draw(seed, 'people')));
  const sex = given.sex ?? (draw(seed, 'sex').int(2) ? 'f' : 'm');
  const names = content.names[people];
  const first = sex === 'f' ? names.female : names.male;
  return {
    ...rollLook(seed, people, sex),
    name: first[draw(seed, 'name').int(first.length)],
    surname: names.surnames[draw(seed, 'surname').int(names.surnames.length)],
  };
}

/**
 * @typedef {'villagers' | 'townsfolk' | 'dwarves' | 'kingdom' | 'city' | 'settlers' | 'wildlands'} Group
 *
 * @typedef {Object} Inside  What a person holds beyond their look and name (D240), as schemas/person.schema.json
 *   describes it for the named people.
 * @property {Group} group
 * @property {string} home  A place in content/rules/homes.json.
 * @property {number} [ring]  For a home in `farms`: 1 to 4.
 * @property {boolean} land
 * @property {number} born  A year on the game's calendar: 1 is the first year of a game.
 * @property {number} yearsByLake
 * @property {'alive' | 'hurt' | 'missing' | 'moved-away' | 'dead'} status
 * @property {boolean} named
 * @property {string[]} traits
 * @property {string} mood
 * @property {{ visit: string, life: string }} goals
 * @property {string} [job]  A generated guest's job (8.34, D256): an id in content/rules/jobs.json, rolled from their
 *   group and home. A named person has their `role` instead.
 * @property {{ group?: Group, person?: string, role?: string, standing: string, relation?: string, as?: string }[]} [relationships]
 *
 * @typedef {Person & Inside} Npc
 */

/**
 * A generated person's group when none is given (the dice mock, D242): mostly the lake's own villagers, then the
 * kingdom's soldiers and the City's traders. Since the people pool (D254) it gives the first sixty faces their groups
 * (`firstFolk`, inn.js); later arrivals come by the inn's `ARRIVAL_WEIGHTS`. Changing it changes who an old save's
 * first faces become as it migrates, never after (the pool keeps each face's group). Claude's guess.
 * @type {[Group, number][]}
 * @knob
 */
export const GUEST_GROUPS = [['villagers', 4], ['kingdom', 2], ['city', 2], ['townsfolk', 1], ['dwarves', 1], ['settlers', 1], ['wildlands', 1]];

/**
 * What a generated person wants at the inn when they come (D240's visit goal), by group, weighted. Claude's guess.
 * @type {Record<Group, [string, number][]>}
 * @knob
 */
export const VISIT_GOALS = {
  villagers: [['trade', 2], ['eat', 1], ['company', 1], ['news', 1]],
  townsfolk: [['drink', 2], ['eat', 1], ['company', 2]],
  dwarves: [['trade', 2], ['drink', 2]],
  kingdom: [['drink', 2], ['rest', 2], ['news', 1]],
  city: [['trade', 3], ['news', 1]],
  settlers: [['work', 2], ['rest', 1], ['news', 1]],
  wildlands: [['trade', 1], ['news', 2], ['work', 1]],
};

/**
 * A life goal that follows from a trait (D240: the life goal comes from the personality); the first trait found here
 * decides it, and a person with none of these rolls one from the list. Claude's guess.
 * @type {Record<string, string>}
 * @knob
 */
export const LIFE_FROM_TRAIT = {
  greedy: 'wealth',
  curious: 'knowledge',
  proud: 'fame',
  bold: 'adventure',
  brave: 'adventure',
  calm: 'peace',
  hardworking: 'mastery',
  lazy: 'comfort',
  warm: 'family',
};

/** Where a group comes from: a place in content/rules/homes.json, or a few, weighted. @type {Record<Group, [string, number][]>} */
const HOMES = {
  villagers: [['farms', 1]],
  townsfolk: [['town', 1]],
  dwarves: [['ferrstad', 1]],
  kingdom: [['forts', 2], ['city', 1]],
  city: [['city', 1]],
  settlers: [['breadbasket', 1]],
  wildlands: [['wildlands', 1]],
};

/** A group's peoples (D188): the dwarves are dwarves, the Wildlands half orcs, the townsfolk the town's mix. @type {Partial<Record<Group, [People, number][]>>} */
const GROUP_PEOPLES = { dwarves: [['dwarf', 1]], wildlands: [['orc', 1], ['human', 1]], townsfolk: TOWN_PEOPLES };

/**
 * Age when a game starts, by people: Claude's guess, dwarves living longest.
 * @param {People} people @param {ReturnType<typeof diceFor>} dice
 */
function rollAge(people, dice) {
  if (people === 'dwarf') return 30 + 2 * dice.roll4d10();
  if (people === 'orc') return 14 + 3 * dice.roll2d6();
  return 15 + dice.roll4d10();
}

/** One in so many own land, by group (D240: land is what the king taxes). Claude's guess. @type {Partial<Record<Group, number>>} */
const LAND_ONE_IN = { villagers: 2, townsfolk: 4, city: 4, kingdom: 6 };

/**
 * The jobs a guest of a group and home rolls from (8.34, D256): the most particular list in content/rules/jobs.json,
 * `<group>-<home>-<ring>`, then `<group>-<home>`, then the group's own; retired jobs left out. A job is drawn from
 * this list each time a guest is rolled, never saved, so changing a list (a job added, reweighted or retired) changes
 * the jobs of guests already met; nothing else of theirs shifts (D256).
 * @param {Group} group @param {string} home @param {number} [ring]
 * @returns {[string, number][]}
 */
export function jobList(group, home, ring) {
  const { lists, jobs } = content.rules.jobs;
  const list = (ring ? lists[`${group}-${home}-${ring}`] : undefined) ?? lists[`${group}-${home}`] ?? lists[group];
  const retired = new Set(jobs.filter((/** @type {any} */ j) => j.retired).map((/** @type {any} */ j) => j.id));
  return list.filter((/** @type {[string, number]} */ [id]) => !retired.has(id));
}

/**
 * A job's name, a string key for t() (8.34). Unknown ids (a job taken out of the list) give none.
 * @param {string} id
 * @returns {string | undefined}
 */
export function jobName(id) {
  return content.rules.jobs.jobs.find((/** @type {{ id: string }} */ j) => j.id === id)?.name;
}

/** The dice on a seed's own stream for one label. @param {number} seed @param {string} label */
const diceOn = (seed, label) => diceFor(draw(seed, label));

/**
 * The group a person's seed rolls when none is given (`GUEST_GROUPS`), on the label `rollNpc` rolls it on.
 * @param {number} seed
 * @returns {Group}
 */
export const rolledGroup = (seed) => /** @type {Group} */ (weighted(GUEST_GROUPS, draw(seed, 'group')));

/**
 * A whole generated person (D240, the dice mock D242): a rolled person (`rollPerson`) and everything inside them,
 * each on a label of its own (`group`, `home`, `ring`, `land`, `age`, `years`, `traits`, `mood`, `visit`, `life`,
 * `own-group`, `job`), so a field added later never reshuffles the others (D187's rule), and a group given (the people
 * pool's, D254) leaves the rest as the seed rolls them. Their people follow their group.
 * One in 20 stands below Liked with their own group (`docs/ideas.md`, "What a person holds": a story seed).
 * @param {number} seed
 * @param {{ group?: Group }} [given]
 * @returns {Npc}
 */
export function rollNpc(seed, given = {}) {
  const group = given.group ?? rolledGroup(seed);
  const peoples = GROUP_PEOPLES[group];
  const person = rollPerson(seed, peoples ? { people: /** @type {People} */ (weighted(peoples, draw(seed, 'people'))) } : { people: 'human' });
  const home = weighted(HOMES[group], draw(seed, 'home'));
  const ring = home === 'farms' ? diceOn(seed, 'ring').roll4() : undefined;
  const age = rollAge(person.people, diceOn(seed, 'age'));
  const localish = group === 'villagers' || group === 'townsfolk';
  const { pairs, moods, lifeGoals } = content.rules.personality;
  const roll = diceOn(seed, 'traits');
  const picked = new Set();
  /** @type {string[]} */
  const traits = [];
  const count = roll.roll2() + 1;
  while (traits.length < count) {
    const pair = roll.getRandomNumber(0, pairs.length - 1);
    if (picked.has(pair)) continue;
    picked.add(pair);
    traits.push(pairs[pair][roll.roll2() - 1]);
  }
  const fromTrait = traits.map((x) => LIFE_FROM_TRAIT[x]).find(Boolean);
  const landOneIn = LAND_ONE_IN[group];
  /** @type {Npc} */
  const npc = {
    ...person,
    group,
    home,
    ...(ring ? { ring } : {}),
    land: landOneIn ? diceOn(seed, 'land').getRandomNumber(1, landOneIn) === 1 : false,
    born: 1 - age,
    yearsByLake: localish ? diceOn(seed, 'years').getRandomNumber(0, age) : 0,
    status: 'alive',
    named: false,
    traits,
    mood: moods[diceOn(seed, 'mood').getRandomNumber(0, moods.length - 1)],
    goals: {
      visit: weighted(VISIT_GOALS[group], draw(seed, 'visit')),
      life: fromTrait ?? lifeGoals[diceOn(seed, 'life').getRandomNumber(0, lifeGoals.length - 1)],
    },
    // What they do for a living (8.34, D256), from their group and home, on a label of its own. Not saved: adding,
    // reweighting or retiring a job in content/rules/jobs.json changes the jobs of guests already met (accepted, D256).
    job: weighted(jobList(group, home, ring), draw(seed, 'job')),
  };
  if (diceOn(seed, 'own-group').roll20() === 1) npc.relationships = [{ group, standing: 'wary' }];
  return npc;
}

/**
 * A named person (content/people/) whole: their face and name (`townsperson`) and what their file says is inside
 * them (D240).
 * @param {string} id
 * @returns {Npc}
 */
export function namedNpc(id) {
  const { group, home, ring, land, born, yearsByLake, status, named, traits, mood, goals, relationships } = content.people[id];
  return {
    ...townsperson(id),
    group,
    home,
    ...(ring ? { ring } : {}),
    land: land ?? false,
    born: born ?? 1,
    yearsByLake: yearsByLake ?? 0,
    status: status ?? 'alive',
    named: named ?? true,
    traits: traits ?? [],
    mood: mood ?? 'content',
    goals: goals ?? { visit: 'company', life: 'peace' },
    ...(relationships ? { relationships } : {}),
  };
}

/** A named townsperson's seed: from their content id, the same in every game. @param {string} id */
export const personSeed = (id) => deriveSeed(0, `person/${id}`);

/**
 * A named townsperson (content/people/), rolled from their id, with whatever their file writes out (people, name
 * list, name, surname, any part of the look) winning over the roll (D187).
 * @param {string} id
 * @returns {Person}
 */
export function townsperson(id) {
  const p = content.people[id];
  const rolled = rollPerson(personSeed(id), { people: p.people, sex: p.sex });
  return {
    ...rolled,
    ...(p.look ?? {}),
    ...(p.name ? { name: p.name } : {}),
    ...(p.surname ? { surname: p.surname } : {}),
    ...(p.role ? { role: p.role } : {}),
  };
}

/**
 * A stranger or a patron: rolled from the game's seed and something stable about them (`label`), such as the
 * event that brings them, so they are the same person each time within one game. An event names one with its
 * front matter's `stranger:` and shows their name as `{stranger}` (8.30, D231): no stream is drawn from and nothing is
 * saved, so every event with the same label means the same person all game.
 * @param {number} seed  The game's.
 * @param {string} label
 * @param {{ people?: People, sex?: Sex }} [given]  Their people or sex, if the event says.
 */
export function stranger(seed, label, given = {}) {
  return rollPerson(deriveSeed(seed, `stranger/${label}`), given);
}

/**
 * The player's look for a new game, before they pick over it: their people at even odds (it's their pick, not
 * the town's shares), and the rest rolled from the game's seed. Also what an old save gets (state.js).
 * @param {number} seed  The game's.
 * @param {Sex} sex
 * @param {People} [people]
 * @returns {Look}
 */
export function playerLook(seed, sex, people) {
  const own = deriveSeed(seed, 'player');
  return { ...rollLook(own, people ?? PEOPLES[draw(own, 'people').int(PEOPLES.length)], sex), ...PLAYER_FIXED };
}

/**
 * The parts the player doesn't pick (D189): a fisher starts bareheaded, and a hat on the face will be one they
 * wear (visible equipment), not one they were made with. The creator leaves these out of its rows and its roll.
 */
export const PLAYER_FIXED = /** @type {const} */ ({ hat: 'none' });

/** @param {string} part */
export function playerPicks(part) {
  return !(part in PLAYER_FIXED);
}

/**
 * A person's name on screen (D188): `Name the Role` for someone with a role, otherwise `Name Surname`.
 * @param {{ name: string, surname?: string, role?: string }} person
 */
export function personName(person) {
  if (person.role) return t('person.withRole', { name: t(person.name), role: t(person.role) });
  return t('person.fullName', { name: t(person.name), surname: person.surname ? t(person.surname) : '' }).trim();
}
