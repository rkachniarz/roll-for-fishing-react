// The event text format (docs/decisions.md, D45, D84): one file per event in
// content/events/, read by `npm run content`.
//
//   ---
//   id: frog
//   title: A froggy encounter
//   ---
//
//   ## start
//   You see a frog in the shallow water, just outside your reach.
//
//   - Observe it closely -> observe
//   - Attempt to catch the frog -> lunge
//     needs: class rogue-fisher
//
//   ## lunge
//   You lunge forward and get wet, and it's like it was never there.
//
//   - Well, shit. -> end
//     lose: 1 luck
//
// The first slide is where the event starts. A choice's arrow points at a
// slide, or at `end`. Counters (7.7), fish from the bucket (7.8), visitors who
// come back (`again:`, 7.10), moving and holding the player (7.6) and trading
// junk (7.9), and rolls, timers and loot tables (8.17) are words like the rest. Text may hold placeholders, `{name}`, and conditional
// text, `[wind 3+: The wind howls. | All is still.]` (D88).
// The indented lines under a choice are its requirements
// (`needs:`) and effects (`gain:`, `lose:`, `set:`, `clear:`), one per line;
// the words after them are the vocabulary below, and a new word is code work
// (D42). `play:` and `catch:` (14.1) fork a choice as `roll:` does. This file only reads the text; tools/content.mjs checks that the
// classes, items and fish it names exist.
//
// Trap: This file owns the event vocabulary and `docs/events.md` is the author's guide: a new word
// goes in both. A new placeholder goes in `PLACEHOLDERS` here and in `src/ui/event-words.js` (a
// test checks the two agree).
//  Events are `.md`, not JSON (D45, D84); their text is a list of parts, each its own string key
//   (D88). The engine imports only typedefs from here.

import { MINIGAMES } from '../src/engine/minigames.js';

/** Requirement words, as `needs: <word> …` (D84). */
export const NEEDS = {
  class: 'class <class id>: the player is of that class',
  gender: 'gender m | f: the player is male (m) or female (f)',
  people: 'people human | dwarf | orc [...]: the player is of one of these peoples (8.15, D277)',
  location: 'location <location id>: the player is there',
  spot: 'spot <spot id>: the player is at that spot',
  level: 'level <n>: the player is at least level n',
  luck: 'luck <n>: Luck is at least n (R6.7)',
  item: 'item <item id> [n]: n of the item (default 1) in the bags',
  flag: 'flag <name>: the flag is set',
  'no-flag': 'no-flag <name>: the flag is not set',
  season: 'season <season id>',
  time: 'time <part of day>: night, dawn, morning, noon, afternoon, sunset or evening',
  caught: 'caught <fish id | rarity> <n>: at least n of that fish, or of fish of exactly that rarity, caught, ever (R4.2, 8.22)',
  count: 'count <name> <amount>: a counter (add:) is at that amount; 5 exactly, 5+ at least, 5- at most, 3..8 between, or another counter: bird-order, bird-order+, bird-order- (7.7, 8.22)',
  fish: 'fish [fish id | rarity] [n]: n fish (default 1) in the bucket, of that species, or of exactly that rarity, if given (7.8, 8.17, 8.19)',
  set: 'set <set id> <n> | all: n different pieces of the set (or all of them) in the bags (8.7)',
  temperature: 'temperature <amount>: the temperature now; 5 exactly, 5+ at least, 5- at most, 3..8 between',
  wind: 'wind <amount>: the wind now, 0 (none) to 5 (extreme), as temperature',
  clouds: 'clouds <amount>: the clouds now, 0 (clear) to 5 (black), as temperature',
  precipitation: 'precipitation <amount>: rain or snow now, 0 (none) to 5 (extreme), as temperature',
  vendor: 'vendor <vendor id> open | asleep | away | closed: whether the vendor is in now, and if not, why (R17.6)',
  perk: 'perk <perk id>: the player has taken the perk',
  weekday: 'weekday mon | tue | wed | thu | fri | sat | sun: the day of the week (R17.6)',
  days: 'days <amount>: whole days gone by since the new game began; 3+ from the fourth day on (D229)',
  timer: 'timer <name>: the timer (timer:) is running (8.17)',
  'timer-done': 'timer-done <name>: the timer was set and has run out (8.17)',
  'no-timer': 'no-timer <name>: the timer is not running: never set, cleared, or run out (8.12)',
  junk: 'junk: at least one useless junk item (grey, the kind trade: junk takes) is in the bags (13.22)',
  'no-junk': 'no-junk: no useless junk item is in the bags (13.22)',
  harvest: "harvest <ring 1-4 | any> bad | good | exceptional: that ring of farms' harvest (or any ring's) was graded so; good before a game's first (8.35, D259)",
  news: "news [ferrstad] <mood | reason>: the City's mood (calm, tense, celebrating, grieving) or its reason, as the inn has heard it from travellers (8.38, D260); with ferrstad, Ferrstad's, as heard from dwarves (8.42, D263)",
};

/** Fish rarities, lowest first, as src/engine/fish.js has them (a test checks the two agree). */
export const RARITY_WORDS = ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary'];

/**
 * The dice a choice's `roll:` or a timer's length can name (8.17, D192). Each is one of the named
 * dice in src/dice.js (D5); src/engine/events.js maps the word to its function, and a test checks
 * the two lists agree. A new die here is a new function there first.
 */
export const DIE_WORDS = ['d4', 'd6', 'd12', 'd14', 'd20', 'd100', '2d6', '4d10'];

/** What `needs: vendor` can say of a vendor (src/engine/schedule.js). */
export const VENDOR_STATES = ['open', 'asleep', 'away', 'closed'];
/** The days of the week, as src/engine/time.js has them. */
export const WEEKDAY_WORDS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** The weather's levels a requirement can check (src/engine/weather.js). */
export const WEATHER_LEVELS = ['temperature', 'wind', 'clouds', 'precipitation'];

/**
 * Placeholders in event text (D88), filled in by src/ui/event-words.js. The
 * capitalised ones are for the start of a sentence.
 */
export const PLACEHOLDERS = {
  name: "the player's name",
  class: "the player's class, as it reads for their gender: Rogue Fisherwoman",
  level: "the player's level",
  location: 'where the player is: the Lake',
  Location: 'the same, capitalised: The Lake',
  season: 'the season: spring',
  Season: 'the same, capitalised: Spring',
  time: 'the time of day: dawn',
  Time: 'the same, capitalised: Dawn',
  weather: "the weather's name: clear and nippy",
  Weather: 'the same, capitalised: Clear and nippy',
  race: "the player's people, as the creator has them: human, dwarf or orc (8.30, D231)",
  Race: 'the same, capitalised: Human',
  stranger: "the full name of the event's stranger, the person its front matter's `stranger:` names (8.30, D231)",
};

/** The peoples `stranger:` can name, as src/engine/looks.js has them (D188). */
export const PEOPLE_WORDS = ['human', 'dwarf', 'orc'];

/** Effect words (D84). `gain` and `lose` take an amount and what of. */
export const EFFECTS = {
  gain: 'gain: [n] luck | xp | <item id> | table <table id> | fish <fish id>   (n defaults to 1; a table: one reward from a loot table, by weight, 8.17; a fish: one of the species straight into the bucket, no catch roll, 8.30)',
  lose: 'lose: [n] luck | <item id> | [n | die] fish [fish id | rarity] | rarest fish | half fish | all fish | set <set id>   (fish from the bucket: the least valuable first, 7.8, as many as a die rolls, 14.3; half the bucket at random, 8.17; the whole bucket, 8.30; every piece of a set, 8.7); an item or fish with "tally <counter> to <n | counter>" after it: only as many as the counter still lacks, counted into it (8.22)',
  set: 'set: <flag name>',
  clear: 'clear: <flag name>   (a counter or a timer too)',
  roll: 'roll: <die> [+ luck] [+ n] <target>+ else <slide id>: the choice goes to its arrow if the total reaches the target, else to that slide (8.17, D192)',
  timer: 'timer: <name> <n | die [+ n]> casts | days [while here]: runs out after that many casts or game days; "while here" ends it when the player leaves the spot (8.17); or timer: <name> next half-year: runs out on a day of the next half of the year, drawn at random (8.20); or timer: <name> till sunrise: runs out at the next sunrise, once a day (D249)',
  add: 'add: <counter name> <n>: the counter goes up by n, or down with -n (7.7)',
  go: 'go: <location id> [spot id]: the player is moved there (7.6)',
  lock: "lock: the player can't leave the location they are at (R10.8, 7.6)",
  unlock: 'unlock: they can leave again',
  trade: 'trade: junk <table id>: every useless junk item in the bags for a reward from the table, by their value (7.9)',
  learn: 'learn: spot | fish | item <location id> <id>: the player learns that it is there (R4.5, 8.5)',
  open: 'open: <location id>: a hidden location shows on the map (8.2)',
  close: "close: <location id>: a quest's location is gone from the map; a player there goes back to the start (R11.2)",
  buff: 'buff: <buff id>: the player gets a buff from content/buffs/ (R12)',
  act: "act: <act id>: an act that moves the player's standing with the groups, from content/rules/reputation.json's acts: hid-runaway (8.39, D261)",
  wait: 'wait: <n> hours | morning: time passes, as in waiting at the inn (R17.2)',
  sleep: 'sleep: the player sleeps until the next morning, and wakes rested (R17.4)',
  shop: "shop: <vendor id>: the vendor's barter window opens when the event ends (R18.2)",
  pick: 'pick: <name> <n>: one of 1 to n not picked before, at random: sets the flag <name>-<k> and the counter <name> to k; with all n picked, the counter goes to 0 (13.22)',
  pool: 'pool: <fish id> [biggest] [event <event id>]: a fish of the species joins the pool here, met, as one let go; "biggest" at the most the species grows; with an event (trigger: catch), catching it starts that event (14.2)',
  release: 'release: fish: the fish a "trigger: catch" event is about goes from the bucket, back to the water for good (14.2)',
  play: 'play: <minigame> [fish id] [race words] else <slide id>: the event switches to the minigame; a win goes to the arrow, a loss to that slide (14.1). fish-race (D234) also takes: loop | run, easy | medium | hard | very-hard, <n> laps, extra-long, ghost, rival <fish id>, speed <0-6> (the fish raced as, this fast for this race: the league roach getting faster, 14.5), upstream, seed <n> (always the same course, 14.5), and again (the last course again)',
  name: 'name: <word>: the player types a name for it as they take the choice, kept in the save; the text word {<word>} reads it from then on (D250)',
  catch: "catch: <fish id> else <slide id>: a catch roll at once, d20 + Fishing Skill against the fish's d20 + difficulty; caught, it goes in the bucket and the choice to its arrow, else to that slide (14.1)",
};

/** The words that send a choice one of two ways (D192, 14.1): one per choice. */
const FORKS = ['roll', 'play', 'catch'];

/** Front matter `again:`: a visitor who comes back after so many casts or days (7.10). */
const AGAIN = /^(\d+)\s+(casts?|days?)$/;

export const TIMES = ['night', 'dawn', 'morning', 'noon', 'afternoon', 'sunset', 'evening'];
export const TRIGGERS = ['meter', 'needs', 'item', 'arrive', 'tap', 'catch'];

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const INT = /^-?\d+$/;

/**
 * @typedef {{ kind: 'class', id: string } | { kind: 'level' | 'luck', at: number }
 *   | { kind: 'item', id: string, count: number } | { kind: 'flag' | 'no-flag', name: string }
 *   | { kind: 'season', id: string } | { kind: 'time', part: string }
 *   | { kind: 'caught', fish: string | null, rarity?: string, count: number }
 *   | { kind: 'weather', level: string, min: number | null, max: number | null }
 *   | { kind: 'gender', gender: 'm' | 'f' }
 *   | { kind: 'people', peoples: string[] }
 *   | { kind: 'location' | 'spot', id: string }
 *   | { kind: 'count', name: string, min: number | null, max: number | null, than?: string }
 *   | { kind: 'fish', species: string | null, rarity?: string, count: number }
 *   | { kind: 'set', set: string, count: number | 'all' } | { kind: 'timer' | 'timer-done' | 'no-timer', name: string }
 *   | { kind: 'vendor', id: string, status: string } | { kind: 'perk', id: string } | { kind: 'weekday', day: number }
 *   | { kind: 'days', min: number | null, max: number | null } | { kind: 'junk' | 'no-junk' } | { kind: 'in-inn', id: string }
 *   | { kind: 'harvest', ring: number | null, grade: 'bad' | 'good' | 'exceptional' } | { kind: 'news', word: string, place?: 'city' | 'ferrstad' }} Need
 * @typedef {{ name: string, to: number | string }} Tally  A hand-in counted up to a number or another counter (8.22).
 * @typedef {{ kind: 'luck' | 'xp', add: number } | { kind: 'item', id: string, add: number, tally?: Tally }
 *   | { kind: 'flag', name: string, set: boolean } | { kind: 'count', name: string, add: number }
 *   | { kind: 'fish', which: 'any' | 'species' | 'rarest' | 'rarity' | 'half' | 'all', species: string | null, rarity?: string, count: number, tally?: Tally, die?: string }
 *   | { kind: 'land', species: string }
 *   | { kind: 'go', location: string, spot: string | null } | { kind: 'lock', set: boolean }
 *   | { kind: 'trade', what: 'junk', table: string }
 *   | { kind: 'learn', what: 'spot' | 'fish' | 'item', location: string, id: string }
 *   | { kind: 'place', location: string, open: boolean } | { kind: 'set', set: string }
 *   | { kind: 'buff', id: string } | { kind: 'wait', hours: number | 'morning' } | { kind: 'sleep' }
 *   | { kind: 'shop', id: string } | { kind: 'act', id: string } | { kind: 'table', table: string }
 *   | { kind: 'roll', die: string, luck: boolean, add: number, target: number, else: string }
 *   | { kind: 'timer', name: string, die: string | null, add: number, unit: 'casts' | 'days' | 'half-year' | 'sunrise', here: boolean }
 *   | { kind: 'pick', name: string, of: number } | { kind: 'name', id: string }
 *   | { kind: 'pool', species: string, biggest: boolean, event: string | null } | { kind: 'release' }
 *   | { kind: 'play', game: string, species: string | null, setup: Record<string, any> | null, again: boolean, seed?: number, else: string } | { kind: 'catch', species: string, else: string }} Effect
 * @typedef {string | { needs: Need[], text: string, otherwise?: string }} Part  Plain text, or text
 *   shown only when its needs are met, with what to show otherwise (D88).
 * @typedef {Part[]} Text
 * @typedef {{ text: Text, to: string, needs: Need[], effects: Effect[] }} Choice
 * @typedef {{ text: Text, choices: Choice[] }} Slide
 * @typedef {{ id: string, title: Text, once: boolean, trigger: string, needs: Need[],
 *   art?: string, face?: string, again?: { casts?: number, days?: number }, first: string, slides: Record<string, Slide>,
 *   stranger?: Stranger, kept?: string[], placeholder?: boolean, retired?: boolean }} GameEventData
 * @typedef {{ label: string, people?: string, sex?: 'm' | 'f' }} Stranger  Someone the event names with `{stranger}`
 *   (8.30, D231): rolled from the game's seed and the label, so every event with the same label means the same person.
 */

/**
 * @param {string} words  What follows `needs:`.
 * @returns {Need | string}  The requirement, or what is wrong with it.
 */
function parseNeed(words) {
  const [word, ...args] = words.trim().split(/\s+/);
  const n = (/** @type {string | undefined} */ s, fallback = NaN) => (s === undefined ? fallback : INT.test(s) ? Number(s) : NaN);
  switch (word) {
    case 'gender':
      if (args.length !== 1 || (args[0] !== 'm' && args[0] !== 'f')) return '"gender" takes m or f';
      return { kind: 'gender', gender: args[0] };
    case 'people':
      // The player's people (8.15, D277): one or more of them.
      if (!args.length || args.some((a) => !PEOPLE_WORDS.includes(a))) return `"people" takes one or more of ${PEOPLE_WORDS.join(', ')}`;
      return { kind: 'people', peoples: args };
    case 'class':
    case 'season':
    case 'location':
    case 'spot':
    case 'perk':
    case 'in-inn':
      if (args.length !== 1) return `"${word}" takes one id`;
      return { kind: word, id: args[0] };
    case 'harvest': {
      // A ring's harvest (8.35, D259): `harvest 2 bad`, or `harvest any exceptional` for any ring.
      const grades = ['bad', 'good', 'exceptional'];
      const ring = args[0] === 'any' ? null : n(args[0]);
      if (args.length !== 2 || (ring !== null && !(ring >= 1 && ring <= 4)) || !grades.includes(args[1])) return '"harvest" takes a ring (1 to 4, or any) and bad, good or exceptional';
      return { kind: 'harvest', ring, grade: /** @type {'bad' | 'good' | 'exceptional'} */ (args[1]) };
    }
    case 'news':
      // The City's mood or its reason as the inn has heard it (8.38, D260): `news tense`, `news royal-wedding`; or
      // Ferrstad's (8.42, D263): `news ferrstad tense`, `news ferrstad mine-collapse`.
      if (args.length === 2 && (args[0] === 'city' || args[0] === 'ferrstad')) return { kind: 'news', word: args[1], place: args[0] };
      if (args.length !== 1) return '"news" takes a mood (calm, tense, celebrating, grieving) or a reason from content/rules/city.json, or ferrstad and one of Ferrstad\'s (content/rules/ferrstad.json)';
      return { kind: 'news', word: args[0] };
    case 'vendor':
      if (args.length !== 2 || !VENDOR_STATES.includes(args[1])) return `"vendor" takes a vendor id and one of ${VENDOR_STATES.join(', ')}`;
      return { kind: 'vendor', id: args[0], status: args[1] };
    case 'weekday':
      if (args.length !== 1 || !WEEKDAY_WORDS.includes(args[0])) return `"weekday" takes one of ${WEEKDAY_WORDS.join(', ')}`;
      return { kind: 'weekday', day: WEEKDAY_WORDS.indexOf(args[0]) };
    case 'days': {
      // Whole days since the new game (D229), as a weather amount: 3+, 3-, 3, 2..4.
      const range = args.length === 1 ? parseAmount(args[0]) : null;
      if (!range) return '"days" takes an amount: days 3+';
      return { kind: 'days', ...range };
    }
    case 'level':
    case 'luck': {
      const at = n(args[0]);
      if (args.length !== 1 || Number.isNaN(at)) return `"${word}" takes a number`;
      return { kind: word, at };
    }
    case 'item': {
      const count = n(args[1], 1);
      if (args.length < 1 || args.length > 2 || Number.isNaN(count) || count < 1) return '"item" takes an item id and a count';
      return { kind: 'item', id: args[0], count };
    }
    case 'flag':
    case 'no-flag':
      if (args.length !== 1) return `"${word}" takes one flag name`;
      return { kind: word, name: args[0] };
    case 'timer':
    case 'timer-done':
    case 'no-timer':
      if (args.length !== 1 || !ID.test(args[0])) return `"${word}" takes one timer name`;
      return { kind: word, name: args[0] };
    case 'junk':
    case 'no-junk':
      // Useless junk in the bags (13.22): what `trade: junk` would take.
      if (args.length) return `"${word}" takes nothing after it`;
      return { kind: word };
    case 'time':
      if (args.length !== 1 || !TIMES.includes(args[0])) return `"time" takes one of ${TIMES.join(', ')}`;
      return { kind: 'time', part: args[0] };
    case 'caught': {
      const count = n(args[1]);
      if (args.length !== 2 || Number.isNaN(count) || count < 1) return '"caught" takes a fish id or a rarity, and a count: caught northern-pike 10, caught epic 1';
      // Of exactly that rarity (8.22, as `fish epic`, D195), counted in the book's rarities.
      if (RARITY_WORDS.includes(args[0])) return { kind: 'caught', fish: null, rarity: args[0], count };
      return { kind: 'caught', fish: args[0], count };
    }
    case 'count': {
      const range = args.length === 2 ? parseAmount(args[1]) : null;
      // Against another counter (8.22): its name, with + for at least or - for at most; min and max
      // are then what the one counter may be above the other.
      const than = args.length === 2 && !range ? /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)([+-]?)$/.exec(args[1]) : null;
      if ((!range && !than) || !ID.test(args[0])) return '"count" takes a counter name and an amount, or another counter: count cat-trust 5+, count bird-epic bird-order+';
      if (than) return { kind: 'count', name: args[0], min: than[2] === '-' ? null : 0, max: than[2] === '+' ? null : 0, than: than[1] };
      return { kind: 'count', name: args[0], ...range };
    }
    case 'set': {
      const count = args[1] === 'all' ? 'all' : n(args[1]);
      if (args.length !== 2 || (count !== 'all' && (Number.isNaN(count) || count < 1))) return '"set" takes a set id and a number, or "all": set old-lorebook 2';
      return { kind: 'set', set: args[0], count };
    }
    case 'fish': {
      // fish | fish 3 | fish roach | fish roach 3 | fish epic 3 (exactly that rarity, 8.19)
      let species = null;
      let count = 1;
      if (args.length === 1 && INT.test(args[0])) count = Number(args[0]);
      else if (args.length >= 1) {
        species = args[0];
        if (args.length === 2) count = n(args[1]);
      }
      if (args.length > 2 || Number.isNaN(count) || count < 1) return '"fish" takes a fish id or a rarity, a count, or both: fish roach 3, fish epic 3';
      if (species && RARITY_WORDS.includes(species)) return { kind: 'fish', species: null, rarity: species, count };
      return { kind: 'fish', species, count };
    }
    case 'temperature':
    case 'wind':
    case 'clouds':
    case 'precipitation': {
      const range = args.length === 1 ? parseAmount(args[0]) : null;
      if (!range) return `"${word}" takes an amount: 3 exactly, 3+ at least, 3- at most, or 2..4 between`;
      return { kind: 'weather', level: word, ...range };
    }
    default:
      return `no requirement "${word}" (known: ${Object.keys(NEEDS).join(', ')})`;
  }
}

/**
 * Text with conditional parts (D88): `[needs: shown | otherwise]`, where the
 * needs are requirement words separated by commas, all of which must be met,
 * and `| otherwise` may be left out. `\[`, `\]` and `\|` are the characters
 * themselves. Conditions can't nest.
 * @param {string} text
 * @returns {Text | string}  The parts, or what is wrong.
 */
export function parseText(text) {
  /** @type {Text} */
  const parts = [];
  let plain = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\' && '[]|'.includes(text[i + 1] ?? '')) {
      plain += text[++i];
      continue;
    }
    if (c === ']') return 'a "]" with no "[" before it (write \\] for the character)';
    if (c !== '[') {
      plain += c;
      continue;
    }
    // A condition: up to the next "]" that isn't escaped.
    /** @type {string[]} */
    const pieces = [''];
    let colon = -1;
    let j = i + 1;
    for (; j < text.length && text[j] !== ']'; j++) {
      if (text[j] === '\\' && '[]|'.includes(text[j + 1] ?? '')) {
        pieces[pieces.length - 1] += text[++j];
        continue;
      }
      if (text[j] === '[') return 'a "[" inside another: conditional text can\'t nest';
      if (text[j] === ':' && colon < 0) {
        colon = pieces[0].length;
        pieces[0] += ':';
        continue;
      }
      if (text[j] === '|' && colon >= 0) {
        pieces.push('');
        continue;
      }
      pieces[pieces.length - 1] += text[j];
    }
    if (j >= text.length) return 'a "[" with no "]"';
    if (colon < 0) return `"[${pieces[0]}]" needs requirements, a colon and the text: [wind 3+: The wind howls.]`;
    if (pieces.length > 2) return 'one "|" at most in a condition';
    /** @type {Need[]} */
    const needs = [];
    for (const words of pieces[0].slice(0, colon).split(',')) {
      const need = parseNeed(words);
      if (typeof need === 'string') return need;
      needs.push(need);
    }
    if (plain) parts.push(plain);
    plain = '';
    const shown = pieces[0].slice(colon + 1).trim();
    parts.push(pieces.length === 2 ? { needs, text: shown, otherwise: pieces[1].trim() } : { needs, text: shown });
    i = j;
  }
  if (plain) parts.push(plain);
  return parts;
}

/**
 * An amount for a weather requirement: `3`, `3+`, `3-` or `2..4`.
 * @param {string} text
 * @returns {{ min: number | null, max: number | null } | null}
 */
function parseAmount(text) {
  const num = '(-?\\d+)';
  let m;
  if ((m = new RegExp(`^${num}$`).exec(text))) return { min: Number(m[1]), max: Number(m[1]) };
  if ((m = new RegExp(`^${num}\\+$`).exec(text))) return { min: Number(m[1]), max: null };
  if ((m = new RegExp(`^${num}-$`).exec(text))) return { min: null, max: Number(m[1]) };
  if ((m = new RegExp(`^${num}\\.\\.${num}$`).exec(text)) && Number(m[1]) <= Number(m[2])) return { min: Number(m[1]), max: Number(m[2]) };
  return null;
}

/**
 * @param {string} verb  gain, lose, set or clear.
 * @param {string} words
 * @returns {Effect | string}
 */
function parseEffect(verb, words) {
  const args = words.trim().split(/\s+/);
  if (verb === 'lock' || verb === 'unlock') return words.trim() ? `"${verb}" takes nothing after it` : { kind: 'lock', set: verb === 'lock' };
  if (verb === 'add') {
    if (args.length !== 2 || !ID.test(args[0]) || !INT.test(args[1]) || Number(args[1]) === 0) return '"add" takes a counter name and a number: add: cat-trust 1 (or -1)';
    return { kind: 'count', name: args[0], add: Number(args[1]) };
  }
  if (verb === 'go') {
    if (args.length < 1 || args.length > 2 || !args[0]) return '"go" takes a location id and, if you like, a spot id';
    return { kind: 'go', location: args[0], spot: args[1] ?? null };
  }
  if (verb === 'open' || verb === 'close') {
    if (args.length !== 1 || !args[0]) return `"${verb}" takes a location id`;
    return { kind: 'place', location: args[0], open: verb === 'open' };
  }
  if (verb === 'learn') {
    if (args.length !== 3 || !['spot', 'fish', 'item'].includes(args[0])) return '"learn" takes spot, fish or item, a location id and an id: learn: spot river lower-river';
    return { kind: 'learn', what: /** @type {'spot' | 'fish' | 'item'} */ (args[0]), location: args[1], id: args[2] };
  }
  if (verb === 'buff' || verb === 'shop' || verb === 'act') {
    if (args.length !== 1 || !ID.test(args[0])) return `"${verb}" takes one id`;
    return { kind: verb, id: args[0] };
  }
  if (verb === 'sleep') return words.trim() ? '"sleep" takes nothing after it' : { kind: 'sleep' };
  if (verb === 'name') {
    // name: cat (D250): the player types a name for it, kept in the save, read in text as {cat}.
    // One word with no dashes: a text word is \w+ (strings.js, t).
    if (args.length !== 1 || !/^[a-z][a-z0-9]*$/.test(args[0])) return '"name" takes what is named, one word with no dashes: name: cat';
    if (args[0] in PLACEHOLDERS) return `"name: ${args[0]}" would hide the text word {${args[0]}}: pick another`;
    return { kind: 'name', id: args[0] };
  }
  if (verb === 'wait') {
    if (args.length === 1 && args[0] === 'morning') return { kind: 'wait', hours: 'morning' };
    if (args.length === 2 && INT.test(args[0]) && Number(args[0]) > 0 && /^hours?$/.test(args[1])) return { kind: 'wait', hours: Number(args[0]) };
    return '"wait" takes a number of hours or "morning": wait: 2 hours, wait: morning';
  }
  if (verb === 'roll') {
    // roll: d20 + luck 14+ else run (D192)
    const m = /^(\S+)((?:\s*[+-]\s*(?:luck|\d+))*)\s+(\d+)\+\s+else\s+(\S+)$/.exec(words.trim());
    const mods = m ? parseMods(m[2]) : null;
    if (!m || !DIE_WORDS.includes(m[1]) || !mods || !ID.test(m[4])) {
      return `"roll" takes a die (${DIE_WORDS.join(', ')}), what is added, a target and the slide for a miss: roll: d20 + luck 14+ else run`;
    }
    return { kind: 'roll', die: m[1], luck: mods.luck, add: mods.add, target: Number(m[3]), else: m[4] };
  }
  if (verb === 'pool') {
    // pool: pumpkinseed biggest event swimmer-caught (14.2)
    const m = /^([a-z0-9-]+)(\s+biggest)?(?:\s+event\s+([a-z0-9-]+))?$/.exec(words.trim());
    if (!m) return '"pool" takes a fish, maybe "biggest", maybe "event" and an event: pool: pumpkinseed biggest event swimmer-caught';
    return { kind: 'pool', species: m[1], biggest: Boolean(m[2]), event: m[3] ?? null };
  }
  if (verb === 'release') return words.trim() === 'fish' ? { kind: 'release' } : '"release" takes "fish": release: fish';
  if (verb === 'play') {
    // play: fish-swim perch else sank (14.1); play: fish-race roach run easy again else lost (D234)
    const m = /^([a-z0-9-]+)((?:\s+[a-z0-9-]+)*?)\s+else\s+(\S+)$/.exec(words.trim());
    const usage = `"play" takes a minigame (${MINIGAMES.join(', ')}), maybe a fish, and the slide for a loss: play: fish-swim perch else sank`;
    if (!m || !MINIGAMES.includes(m[1]) || !ID.test(m[3])) return usage;
    const raceUsage = '"play: fish-race" takes a fish, then any of: loop or run, easy, medium, hard or very-hard, <n> laps, extra-long, ghost, rival <fish id>, speed <0-6>, upstream, seed <n>, again: play: fish-race roach run easy else lost';
    const tokens = m[2].trim() ? m[2].trim().split(/\s+/) : [];
    /** @type {Record<string, any>} */
    const setup = {};
    let species = null;
    let again = false;
    /** @type {number | null} */
    let seed = null;
    for (let i = 0; i < tokens.length; i++) {
      const w = tokens[i];
      const race = m[1] === 'fish-race';
      if (race && (w === 'loop' || w === 'run')) setup.kind = w;
      else if (race && ['easy', 'medium', 'hard', 'very-hard'].includes(w)) setup.level = w.replace('-', ' ');
      else if (race && /^\d+$/.test(w) && (tokens[i + 1] === 'laps' || tokens[i + 1] === 'lap')) setup.laps = Number(tokens[i++]);
      else if (race && w === 'extra-long') setup.length = 'extra long';
      else if (race && w === 'ghost') setup.ghost = true;
      else if (race && w === 'rival' && tokens[i + 1] && ID.test(tokens[i + 1])) setup.rivalFish = tokens[++i];
      else if (race && w === 'upstream') setup.upstream = true;
      else if (race && w === 'speed' && /^[0-6]$/.test(tokens[i + 1] ?? '')) setup.speed = Number(tokens[++i]);
      else if (race && w === 'seed' && /^\d+$/.test(tokens[i + 1] ?? '') && Number(tokens[i + 1]) > 0 && Number(tokens[i + 1]) <= 0xffffffff) seed = Number(tokens[++i]);
      else if (race && w === 'again') again = true;
      else if (species === null && i === 0 && ID.test(w)) species = w;
      else return race ? raceUsage : usage;
    }
    if (again && seed !== null) return '"play: fish-race" takes "seed" or "again", not both: a fixed seed is always the same course';
    return { kind: 'play', game: m[1], species, setup: Object.keys(setup).length ? setup : null, again, ...(seed !== null ? { seed } : {}), else: m[3] };
  }
  if (verb === 'catch') {
    // catch: perch else got-away (14.1)
    const m = /^([a-z0-9-]+)\s+else\s+(\S+)$/.exec(words.trim());
    if (!m || !ID.test(m[2])) return '"catch" takes a fish and the slide for a miss: catch: perch else got-away';
    return { kind: 'catch', species: m[1], else: m[2] };
  }
  if (verb === 'timer') {
    // timer: guard d6+3 casts while here | timer: bird-away d6 days | timer: nap 5 casts (8.17)
    // timer: guild-call next half-year: a day of the next half of the year, at random (8.20)
    const half = /^(\S+)\s+next\s+half-year$/.exec(words.trim());
    if (half && ID.test(half[1])) return { kind: 'timer', name: half[1], die: null, add: 0, unit: 'half-year', here: false };
    // timer: cat-fed till sunrise: runs out at the next sunrise, the day's start (D241, D249): once a day.
    const dawn = /^(\S+)\s+till\s+sunrise$/.exec(words.trim());
    if (dawn && ID.test(dawn[1])) return { kind: 'timer', name: dawn[1], die: null, add: 0, unit: 'sunrise', here: false };
    const m = /^(\S+)\s+(\d+|\S+?(?:\s*[+-]\s*\d+)*)\s+(casts?|days?)(\s+while\s+here)?$/.exec(words.trim());
    const fixed = Boolean(m && INT.test(m[2]));
    const dm = m && !fixed ? /^(\S+?)((?:\s*[+-]\s*\d+)*)$/.exec(m[2]) : null;
    const mods = dm ? parseMods(dm[2]) : null;
    const length = fixed ? Number(m?.[2]) : null;
    if (!m || !ID.test(m[1]) || (fixed ? Number(length) < 1 : !dm || !DIE_WORDS.includes(dm[1]) || !mods)) {
      return `"timer" takes a name, a length (a number, or a die: ${DIE_WORDS.join(', ')}, with + n if you like), casts or days, and "while here" if you like: timer: guard d6+3 casts while here; or "next half-year": timer: guild-call next half-year; or "till sunrise": timer: cat-fed till sunrise`;
    }
    return {
      kind: 'timer',
      name: m[1],
      die: dm ? dm[1] : null,
      add: length ?? mods?.add ?? 0,
      unit: m[3].startsWith('cast') ? 'casts' : 'days',
      here: Boolean(m[4]),
    };
  }
  if (verb === 'pick') {
    // pick: junk-tale 10 (13.22): one of 1..10 not picked before, at random.
    if (args.length !== 2 || !ID.test(args[0]) || !/^\d+$/.test(args[1]) || Number(args[1]) < 1) return '"pick" takes a name and how many there are: pick: junk-tale 10';
    return { kind: 'pick', name: args[0], of: Number(args[1]) };
  }
  if (verb === 'trade') {
    if (args.length !== 2 || args[0] !== 'junk') return '"trade" takes "junk" and a table id: trade: junk junk-collector';
    return { kind: 'trade', what: 'junk', table: args[1] };
  }
  if (!words.trim()) return verb === 'set' || verb === 'clear' ? `"${verb}" needs a flag name` : `"${verb}" needs something to ${verb}: an item id, luck or xp`;
  // A hand-in counted up to an order (8.22): lose: fish epic tally bird-epic to bird-order.
  const at = args.indexOf('tally');
  if (verb === 'lose' && at >= 0) {
    const [name, to, target, ...rest] = args.slice(at + 1);
    const wrong = '"tally" takes a counter, "to" and a number or another counter, after an item or fish and no amount: lose: fish epic tally bird-epic to bird-order';
    if (!name || !ID.test(name) || to !== 'to' || !target || rest.length || INT.test(args[0])) return wrong;
    if (!INT.test(target) && !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(target)) return wrong;
    // An order of none is always full, so its choice would never show (the code review).
    if (INT.test(target) && Number(target) < 1) return '"tally" counts up to at least 1: lose: fish epic tally bird-epic to 3';
    const what = parseEffect(verb, args.slice(0, at).join(' '));
    if (typeof what === 'string') return what;
    if (!(what.kind === 'item' || (what.kind === 'fish' && what.which !== 'rarest' && what.which !== 'half' && what.which !== 'all' && !what.die))) return wrong;
    return { ...what, tally: { name, to: INT.test(target) ? Number(target) : target } };
  }
  if (verb === 'set' || verb === 'clear') {
    if (args.length !== 1 || !args[0]) return `"${verb}" takes one flag name`;
    return { kind: 'flag', name: args[0], set: verb === 'set' };
  }
  // One reward from a loot table, by weight (8.17).
  if (args[0] === 'table') {
    if (verb !== 'gain' || args.length !== 2 || !ID.test(args[1])) return '"table" takes a table id, and can only be gained: gain: table goblin-gear';
    return { kind: 'table', table: args[1] };
  }
  // The whole bucket (8.30, D231): every fish in it, and one waiting for room.
  if (args[0] === 'all' && args[1] === 'fish') {
    if (verb === 'gain' || args.length !== 2) return '"all fish" can only be lost, with nothing after it: lose: all fish';
    return { kind: 'fish', which: 'all', species: null, count: 0 };
  }
  // A fish straight into the bucket, no catch roll (8.30, D231): gain: fish blackscale.
  if (verb === 'gain' && args[0] === 'fish') {
    if (args.length !== 2 || !ID.test(args[1]) || RARITY_WORDS.includes(args[1])) return '"gain: fish" takes one fish id, and puts one of it in the bucket: gain: fish blackscale';
    return { kind: 'land', species: args[1] };
  }
  // Half the bucket, rounded up, picked at random (8.17).
  if (args[0] === 'half' && args[1] === 'fish') {
    if (verb === 'gain' || args.length !== 2) return '"half fish" can only be lost, with nothing after it: lose: half fish';
    return { kind: 'fish', which: 'half', species: null, count: 0 };
  }
  // A rolled count of fish (14.3): lose: 1d6 fish, the die from the choice's `events` stream.
  const rolled = verb === 'lose' && args.length >= 2 && args[1] === 'fish' ? dieWord(args[0]) : null;
  if (rolled) {
    args.shift();
    const what = parseEffect(verb, args.join(' '));
    if (typeof what === 'string' || what.kind !== 'fish') return what;
    return { ...what, die: rolled };
  }
  const amount = args.length >= 2 && INT.test(args[0]) ? Number(args.shift()) : 1;
  if (amount < 1) return `"${verb}" takes an amount above 0`;
  // Every piece of a set, handed in (8.7).
  if (args[0] === 'set') {
    if (verb === 'gain' || args.length !== 2) return '"set" can only be lost, as "lose: set <set id>"';
    return { kind: 'set', set: args[1] };
  }
  // Fish from the bucket (7.8): the least valuable, of a species, or the rarest.
  if (args[0] === 'fish' || (args[0] === 'rarest' && args[1] === 'fish')) {
    if (verb === 'gain') return 'fish can only be lost from the bucket, not gained';
    if (args[0] === 'rarest') return args.length === 2 ? { kind: 'fish', which: 'rarest', species: null, count: amount } : '"rarest fish" takes nothing after it';
    if (args.length === 1) return { kind: 'fish', which: 'any', species: null, count: amount };
    if (args.length === 2 && RARITY_WORDS.includes(args[1])) return { kind: 'fish', which: 'rarity', species: null, rarity: args[1], count: amount };
    if (args.length === 2) return { kind: 'fish', which: 'species', species: args[1], count: amount };
    return '"fish" takes at most a fish id or a rarity after it: lose: 3 fish roach, lose: 3 fish epic';
  }
  if (args.length !== 1) return `"${verb}" takes an amount above 0 and one thing`;
  const what = args[0];
  const add = verb === 'gain' ? amount : -amount;
  if (what === 'luck') return { kind: 'luck', add };
  if (what === 'xp') return verb === 'gain' ? { kind: 'xp', add } : "XP can't be lost";
  return { kind: 'item', id: what, add };
}

/**
 * A die named as an amount (14.3): one of DIE_WORDS, `1d6` read as `d6`; null for anything else.
 * @param {string} word
 */
function dieWord(word) {
  const die = word.replace(/^1d/, 'd');
  return DIE_WORDS.includes(die) ? die : null;
}

/**
 * What is added to a die: `+ luck`, `+ 3`, `- 1`, in any order, Luck at most once and never taken away.
 * @param {string} text
 * @returns {{ luck: boolean, add: number } | null}
 */
function parseMods(text) {
  let luck = false;
  let add = 0;
  for (const m of text.matchAll(/([+-])\s*(luck|\d+)/g)) {
    if (m[2] === 'luck') {
      if (luck || m[1] === '-') return null;
      luck = true;
    } else add += (m[1] === '-' ? -1 : 1) * Number(m[2]);
  }
  return { luck, add };
}

export { parseNeed };

/**
 * Reads one event file.
 * @param {string} text
 * @returns {{ event: GameEventData | null, errors: string[] }}  Errors carry their line number.
 */
export function parseEvent(text) {
  /** @type {string[]} */
  const errors = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const fail = (/** @type {number} */ i, /** @type {string} */ message) => errors.push(`line ${i + 1}: ${message}`);

  // ---- Front matter ----
  let i = 0;
  while (i < lines.length && lines[i].trim() === '') i++;
  if (lines[i]?.trim() !== '---') return { event: null, errors: ['the file must start with front matter between --- lines'] };
  /** @type {Record<string, string>} */
  const front = {};
  /** @type {Need[]} */
  const eventNeeds = [];
  for (i++; i < lines.length && lines[i].trim() !== '---'; i++) {
    const line = lines[i].trim();
    if (line === '' || line.startsWith('#')) continue;
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!m) fail(i, `expected "key: value", got "${line}"`);
    else if (m[1] === 'needs') {
      const need = parseNeed(m[2]);
      if (typeof need === 'string') fail(i, need);
      else eventNeeds.push(need);
    } else if (!['id', 'title', 'once', 'trigger', 'art', 'face', 'again', 'stranger', 'kept', 'placeholder', 'retired'].includes(m[1])) fail(i, `no front matter key "${m[1]}"`);
    else if (m[1] in front) fail(i, `"${m[1]}" twice (an event has one ${m[1]})`);
    else front[m[1]] = m[2];
  }
  if (i >= lines.length) return { event: null, errors: ['the front matter has no closing ---'] };
  i++;

  if (!front.id || !ID.test(front.id)) fail(0, 'the front matter needs an id in lowercase-with-dashes');
  if (!front.title) fail(0, 'the front matter needs a title');
  if (front.once !== undefined && front.once !== 'true' && front.once !== 'false') fail(0, '"once" is true or false');
  if (front.placeholder !== undefined && front.placeholder !== 'true' && front.placeholder !== 'false') fail(0, '"placeholder" is true or false (D124)');
  if (front.retired !== undefined && front.retired !== 'true' && front.retired !== 'false') fail(0, '"retired" is true or false (D44)');
  // A face in the portrait is someone's from content/people/ (D187); a picture is an icon (D142). One or the other.
  if (front.face !== undefined && !ID.test(front.face)) fail(0, '"face" is the id of someone in content/people/');
  if (front.face !== undefined && front.art !== undefined) fail(0, '"art" or "face": the portrait shows one picture');
  const again = front.again !== undefined ? AGAIN.exec(front.again.trim()) : null;
  if (front.again !== undefined && !again) fail(0, '"again" is a number of casts or days: again: 50 casts, again: 3 days');
  if (again && front.once === 'true') fail(0, '"again" brings an event back, so it can\'t be "once: true"');
  // Someone the text names with {stranger} (8.30, D231): a label, then the people and m or f if given.
  const strangerWords = front.stranger?.trim().split(/\s+/) ?? [];
  /** @type {Stranger | null} */
  let stranger = null;
  if (front.stranger !== undefined) {
    const [label, ...rest] = strangerWords;
    const people = rest.find((w) => PEOPLE_WORDS.includes(w));
    const sex = rest.find((w) => w === 'm' || w === 'f');
    if (!label || !ID.test(label) || rest.some((w) => w !== people && w !== sex) || rest.length > 2) {
      fail(0, `"stranger" takes a label and, if you like, a people (${PEOPLE_WORDS.join(', ')}) and m or f: stranger: carpet-man human m`);
    } else stranger = { label, ...(people ? { people } : {}), ...(sex ? { sex: /** @type {'m' | 'f'} */ (sex) } : {}) };
  }
  // Flags, counters and timers this event sets that nothing reads yet, on purpose (8.31, D238): a hook for a quest
  // still to come. tools/quests.mjs warns of any other set and never read.
  const kept = front.kept?.trim().split(/\s+/) ?? [];
  if (front.kept !== undefined && (!kept.length || kept.some((w) => !ID.test(w)))) fail(0, '"kept" takes the names of flags, counters or timers this event sets: kept: guard-rep bounty-board');
  const trigger = front.trigger ?? 'meter';
  if (!TRIGGERS.includes(trigger)) fail(0, `"trigger" is one of ${TRIGGERS.join(', ')}`);

  // ---- Slides ----
  /** @type {Record<string, Slide>} */
  const slides = {};
  /** @type {string | null} */
  let first = null;
  /** @type {Slide | null} */
  let slide = null;
  /** @type {Choice | null} */
  let choice = null;
  /** @type {string[]} */
  let paragraph = [];
  /** @type {string[]} */
  let paragraphs = [];
  /** @type {{ to: string, line: number }[]} */
  const arrows = [];

  const endParagraph = () => {
    if (paragraph.length) paragraphs.push(paragraph.join(' '));
    paragraph = [];
  };
  const endSlide = () => {
    endParagraph();
    if (slide) {
      const id = Object.keys(slides).at(-1);
      const text = parseText(paragraphs.join('\n\n'));
      if (typeof text === 'string') errors.push(`slide "${id}": ${text}`);
      else slide.text = text;
      if (!paragraphs.length) errors.push(`slide "${id}" has no text`);
      if (!slide.choices.length) errors.push(`slide "${Object.keys(slides).at(-1)}" has no choices`);
    }
    paragraphs = [];
  };

  for (; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      endSlide();
      const id = heading[1].trim();
      if (!ID.test(id)) fail(i, `slide id "${id}" must be lowercase-with-dashes`);
      else if (id === 'end') fail(i, '"end" is reserved for ending the event');
      else if (slides[id]) fail(i, `two slides called "${id}"`);
      slide = { text: [], choices: [] };
      slides[id] = slide;
      first ??= id;
      choice = null;
      continue;
    }
    if (line === '') {
      endParagraph();
      continue;
    }
    if (!slide) {
      fail(i, 'text before the first slide (a slide starts with "## id")');
      continue;
    }
    if (/^[-*]\s/.test(line) && !/^\s/.test(raw)) {
      endParagraph();
      const m = /^[-*]\s+(.+?)\s*->\s*([a-z0-9-]+)$/.exec(line);
      if (!m) {
        fail(i, 'a choice is "- what the player says -> slide id" (or "-> end")');
        choice = null;
        continue;
      }
      const text = parseText(m[1]);
      if (typeof text === 'string') fail(i, text);
      choice = { text: typeof text === 'string' ? [] : text, to: m[2], needs: [], effects: [] };
      slide.choices.push(choice);
      arrows.push({ to: m[2], line: i });
      continue;
    }
    if (/^\s/.test(raw) && choice) {
      const m = /^([a-z]+):\s*(.*)$/.exec(line);
      if (!m) fail(i, `expected a word and a colon (needs:, ${Object.keys(EFFECTS).map((w) => `${w}:`).join(', ')}), got "${line}"`);
      else if (m[1] === 'needs') {
        const need = parseNeed(m[2]);
        if (typeof need === 'string') fail(i, need);
        else choice.needs.push(need);
      } else if (m[1] in EFFECTS) {
        const effect = parseEffect(m[1], m[2]);
        if (typeof effect === 'string') fail(i, effect);
        else if (FORKS.includes(effect.kind) && choice.effects.some((e) => FORKS.includes(e.kind))) fail(i, `one of ${FORKS.map((w) => `"${w}"`).join(', ')} per choice`);
        else if (effect.kind === 'name' && choice.effects.some((e) => e.kind === 'name')) fail(i, 'one "name" per choice: the player types one name');
        else {
          choice.effects.push(effect);
          // A miss or a loss goes to its own slide (D192, 14.1).
          if (FORKS.includes(effect.kind)) arrows.push({ to: /** @type {{ else: string }} */ (effect).else, line: i });
        }
      } else fail(i, `no word "${m[1]}" (known: needs, ${Object.keys(EFFECTS).join(', ')})`);
      continue;
    }
    if (slide.choices.length) {
      fail(i, "a slide's text goes before its choices");
      continue;
    }
    paragraph.push(line);
  }
  endSlide();

  if (!first) errors.push('no slides (a slide starts with "## id")');
  for (const a of arrows) if (a.to !== 'end' && !slides[a.to]) fail(a.line, `no slide "${a.to}"`);
  if (errors.length) return { event: null, errors };

  const title = parseText(front.title);
  if (typeof title === 'string') return { event: null, errors: [`the title: ${title}`] };

  /** @type {GameEventData} */
  const event = {
    id: front.id,
    title,
    // Once per game unless it says otherwise (D87), or comes back (7.10).
    once: front.once === undefined ? !again : front.once !== 'false',
    trigger,
    needs: eventNeeds,
    first: /** @type {string} */ (first),
    slides,
  };
  if (front.art) event.art = front.art;
  if (front.face) event.face = front.face;
  if (stranger) event.stranger = stranger;
  if (kept.length) event.kept = kept;
  // Its text and what it does are stand-ins until the owner's (D124).
  if (front.placeholder === 'true') event.placeholder = true;
  // Ids are permanent (D44): an event no longer used stays, and never opens.
  if (front.retired === 'true') event.retired = true;
  if (again) event.again = again[2].startsWith('cast') ? { casts: Number(again[1]) } : { days: Number(again[1]) };
  return { event, errors };
}
