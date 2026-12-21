// Checks everything in content/ and builds what the game loads (D43).
//
//   npm run content
//
// Reads content/<kind>/*.json, checks each file against its schema in schemas/
// and every reference between them, reads the events in content/events/*.md
// (tools/event-text.mjs), then writes:
//
//   src/generated/content.js        the game's content, with text replaced by
//                                   string keys, and the English string table
//   schemas/game-values.schema.json the effect vocabulary, for VS Code
//   dist/content-overview.html      sortable tables of everything (untracked)
//
// The first two are committed, so the game runs straight from a checkout; a
// test fails if they are out of date (test/content.test.js). Nothing is
// written while there are errors.

import Ajv from 'ajv';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { GAME_VALUES, EFFECT_DICE, effectSign } from '../src/engine/values.js';
import { DIRECTIONS, HEX_NEIGHBOURS, OPPOSITE } from '../src/engine/hexmap.js';
import { PLACEHOLDERS, parseEvent, parseNeed } from './event-text.mjs';
import { PEOPLES, fits } from '../src/engine/looks.js';
import { questNames, checkQuests, questsMarkdown } from './quests.mjs';

// The engine's own reads and writes of flags, counters and timers live with the check (8.31).
export { ENGINE_WRITES, ENGINE_READS } from './quests.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Each folder in content/, the schema its files follow, and its string key prefix. */
const KINDS = {
  fish: { schema: 'fish', prefix: 'fish' },
  items: { schema: 'item', prefix: 'item' },
  locations: { schema: 'location', prefix: 'location' },
  tables: { schema: 'table', prefix: 'table' },
  weather: { schema: 'season', prefix: 'weather' },
  classes: { schema: 'class', prefix: 'class' },
  features: { schema: 'feature', prefix: 'feature' },
  perks: { schema: 'perk', prefix: 'perk' },
  sets: { schema: 'set', prefix: 'set' },
  buffs: { schema: 'buff', prefix: 'buff' },
  vendors: { schema: 'vendor', prefix: 'vendor' },
  // The owner's name lists, one file per people, written by `npm run names` (D188).
  names: { schema: 'name-list', prefix: 'names' },
  // Named townsfolk (D187): a recipe for how they look, rolled where it says nothing.
  people: { schema: 'person', prefix: 'person' },
  // Chatter (8.23, D199): one speaker's short lines, named by a hotspot or a class fish.
  chatter: { schema: 'chatter', prefix: 'chatter' },
  // One file per rule set; each has its own schema, named after its id.
  rules: { schema: null, prefix: 'rules' },
};

/**
 * Where the player-facing text is, per kind (D46). `#` is an array index, `@`
 * an array of objects keyed by their id: ['spots', '@', 'name'] gives
 * location.lake.spots.crossroads.name.
 */
const TEXT = {
  fish: [['name'], ['subnames', '#'], ['tasteLine']],
  items: [['name'], ['flavor'], ['page']],
  locations: [['name'], ['spots', '@', 'name']],
  tables: [],
  weather: [['name'], ['weathers', '#', 'name'], ['weathers', '#', 'descriptions', '#']],
  classes: [['name', 'm'], ['name', 'f'], ['description']],
  features: [['name']],
  perks: [['name'], ['description']],
  sets: [['name']],
  buffs: [['name'], ['text']],
  vendors: [['name']],
  names: [['male', '#'], ['female', '#'], ['surnames', '#']],
  people: [['name'], ['surname'], ['role'], ['story']],
  chatter: [['lines', '@', 'text']],
  rules: [
    ['bands', '@', 'name'],
    ['temperature', '#', 'word'],
    ['wind', '#'],
    ['clouds', '#'],
    ['precipitation', '#'],
    ['baits', '@', 'name'],
    ['weatherWords', '@', 'name'],
    ['moonWords', '@', 'name'],
    ['periods', '@', 'name'],
    ['classes', '@', 'name'],
    ['classes', '@', 'note'],
    ['classes', '@', 'spells', '@', 'name'],
    ['coldLevels', '@', 'name'],
    ['night', 'name'],
    ['greenSun', 'name'],
    ['bloodMoon', 'name'],
    ['styles', '@', 'name'],
    ['styles', '@', 'journal'],
    ['styles', '@', 'manoeuvre'],
    ['standings', '@', 'name'],
    ['name'],
    ['hearty', 'name'],
    ['ingredients', '@', 'name'],
    ['jobs', '@', 'name'],
    ['groups', '@', 'name'],
  ],
};

const GENERATED = 'src/generated/content.js';

/**
 * Who the inn's list can ever have in by name (8.34, D256): the regulars and the caravan's two (src/engine/inn.js), so
 * `in-inn <person>` for anyone else, who never comes, is refused. Read from the engine, which reads the content
 * generated last time; null, and the check skipped, if that can't be loaded (no content generated yet).
 */
const ON_THE_LIST = await import('../src/engine/inn.js').then(
  ({ REGULARS, CARAVAN_PEOPLE, GRAIN_TRADER }) => new Set([...Object.keys(REGULARS), ...CARAVAN_PEOPLE, GRAIN_TRADER]),
  (error) => {
    console.warn(`in-inn not checked: src/engine/inn.js didn't load (${error.message})`);
    return null;
  },
);
const VALUES_SCHEMA = 'schemas/game-values.schema.json';
const PLACEHOLDERS_DOC = 'docs/placeholders.md';
const QUESTS_DOC = 'docs/quests.md';

/** The effect vocabulary as a schema, so VS Code completes value and die names. */
export function gameValuesSchema() {
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'Game values and dice an effect may use. Generated from src/engine/values.js by npm run content.',
    definitions: {
      value: { enum: Object.keys(GAME_VALUES) },
      die: { enum: Object.keys(EFFECT_DICE) },
    },
  };
}

/**
 * Which way each of goblin gear's rolled parts goes (D193), for R8.5: a die
 * that only adds is an upside or a downside as a fixed effect is, a signed one
 * neither; a stunned fish or an extra item helps, a scare or a snapped line
 * hurts, a buff goes by whether it is a debuff, and the event meter neither.
 * @param {any} item
 * @param {any} all
 * @returns {(1 | -1 | 0)[]}
 */
export function rolledSigns(item, all) {
  const rolled = item.rolled;
  if (!rolled) return [];
  /** @type {Record<string, 1 | -1 | 0>} */
  const ways = { stun: 1, item: 1, scare: -1, snap: -1, meter: 0 };
  return [
    ...(rolled.effects ?? []).map(effectSign),
    ...(rolled.d20 ?? []).map((/** @type {any} */ e) => (e.do === 'buff' ? (all.buffs?.[e.buff]?.debuff ? -1 : 1) : ways[e.do] ?? 0)),
  ];
}

/**
 * Goblin gear's rolled effects (8.17, D193): only on something worn, with
 * what each kind needs, and backfiring only on a 1.
 * @param {any} item
 * @param {any} all
 * @param {string[]} errors
 * @param {string[]} warnings
 */
function checkRolled(item, all, errors, warnings) {
  const rolled = item.rolled;
  if (!rolled) return;
  const where = `content/items/${item.id}.json`;
  if (!item.slot || item.slot === 'bait') errors.push(`${where}: rolled effects need an equipment slot that isn't bait`);
  for (const e of rolled.d20 ?? []) {
    const at = `${where} (d20 on ${[e.on].flat().join(', ')})`;
    if (e.do === 'item') {
      const table = all.tables?.[e.table];
      if (!e.table) errors.push(`${at}: item needs a table`);
      else if (!table) errors.push(`${at}: no table "${e.table}"`);
      else if (table.kind !== 'items' && table.kind !== 'loot') errors.push(`${at}: table "${e.table}" is ${table.kind}, not items or loot`);
    } else if (e.table) errors.push(`${at}: only item takes a table`);
    if (e.do === 'buff') {
      if (!e.buff) errors.push(`${at}: buff needs a buff`);
      else if (!all.buffs?.[e.buff]) errors.push(`${at}: no buff "${e.buff}"`);
    } else if (e.buff) errors.push(`${at}: only buff takes a buff`);
    if (e.do === 'meter' && !e.add) errors.push(`${at}: meter needs a non-zero add`);
    if (e.do !== 'meter' && e.add !== undefined) errors.push(`${at}: only meter takes an add`);
    // It backfires rarely: a 1 on its own d20 (docs/ideas.md, the goblin gear).
    const bad = e.do === 'scare' || e.do === 'snap' || (e.do === 'buff' && all.buffs?.[e.buff]?.debuff);
    if (bad && [e.on].flat().some((/** @type {number} */ f) => f !== 1)) warnings.push(`${at}: goblin gear backfires only on a 1`);
  }
}

/**
 * Reads and checks all content.
 * @param {string} [root]
 */
export async function buildContent(root = ROOT) {
  /** @type {string[]} */ const errors = [];
  /** @type {string[]} */ const warnings = [];

  const ajv = new Ajv({ allErrors: true });
  ajv.addSchema(gameValuesSchema(), 'game-values.schema.json');
  for (const name of await readdir(join(root, 'schemas'))) {
    if (name === 'game-values.schema.json' || !name.endsWith('.schema.json')) continue;
    ajv.addSchema(JSON.parse(await readFile(join(root, 'schemas', name), 'utf8')), name);
  }

  // ---------- Read and check each file on its own ----------

  /** @type {Record<string, Record<string, any>>} */
  const all = {};
  for (const kind of Object.keys(KINDS)) {
    all[kind] = {};
    const dir = join(root, 'content', kind);
    if (!existsSync(dir)) continue;
    for (const file of (await readdir(dir)).filter((f) => f.endsWith('.json')).sort()) {
      const where = `content/${kind}/${file}`;
      let data;
      try {
        data = JSON.parse(await readFile(join(dir, file), 'utf8'));
      } catch (e) {
        errors.push(`${where}: not valid JSON (${e.message})`);
        continue;
      }
      const schemaName = `${KINDS[kind].schema ?? data.id}.schema.json`;
      const validate = ajv.getSchema(schemaName);
      if (!validate) {
        errors.push(`${where}: no schema ${schemaName}`);
        continue;
      }
      if (!validate(data)) {
        for (const e of validate.errors ?? []) errors.push(`${where}: ${e.instancePath || '(top)'} ${e.message}`);
        continue;
      }
      if (`${data.id}.json` !== file) errors.push(`${where}: id "${data.id}" doesn't match the file name`);
      delete data.$schema;
      all[kind][data.id] = data;
    }
  }

  // ---------- Events, written as text (D45, D84) ----------

  all.events = {};
  const eventsDir = join(root, 'content', 'events');
  if (existsSync(eventsDir)) {
    for (const file of (await readdir(eventsDir)).filter((f) => f.endsWith('.md')).sort()) {
      const where = `content/events/${file}`;
      const { event, errors: problems } = parseEvent(await readFile(join(eventsDir, file), 'utf8'));
      for (const p of problems) errors.push(`${where}: ${p}`);
      if (!event) continue;
      if (`${event.id}.md` !== file) errors.push(`${where}: id "${event.id}" doesn't match the file name`);
      all.events[event.id] = event;
    }
  }

  // ---------- References between files ----------

  /** id -> the locations (and spots) that list it, for the overview and the unused check. */
  /** @type {Map<string, string[]>} */
  const foundAt = new Map();
  const note = (id, place) => foundAt.set(id, [...(foundAt.get(id) ?? []), place]);

  /**
   * @param {string} where
   * @param {any[] | undefined} entries
   * @param {'fish' | 'treasure' | 'junk'} list
   * @param {string} place
   */
  function checkEntries(where, entries, list, place) {
    for (const entry of entries ?? []) {
      if (entry.table) {
        const table = all.tables[entry.table];
        if (!table) errors.push(`${where}: no table "${entry.table}"`);
        else if ((list === 'fish') !== (table.kind === 'fish')) errors.push(`${where}: table "${entry.table}" holds ${table.kind}`);
        else for (const e of table.entries) note(e.id, place);
        continue;
      }
      if (list === 'fish') {
        if (!all.fish[entry.id]) errors.push(`${where}: no fish "${entry.id}"`);
      } else {
        const item = all.items[entry.id];
        // White things have their own list (R19.1, D125); junk's holds junk and consumables.
        const fits = list === 'treasure' ? ['treasure'] : list === 'stuff' ? ['stuff'] : ['junk', 'consumable'];
        if (!item) errors.push(`${where}: no item "${entry.id}"`);
        else if (!fits.includes(item.category)) errors.push(`${where}: "${entry.id}" is ${item.category}, not ${list}`);
      }
      note(entry.id, place);
    }
  }

  for (const table of Object.values(all.tables)) {
    const where = `content/tables/${table.id}.json`;
    // A trade's rewards (7.9): items, and nothing else in it.
    // A loot table's (gain: table, 8.17) the same, with no tiers.
    if (table.kind === 'rewards' || table.kind === 'loot') {
      if (!table.rewards?.length || table.entries) errors.push(`${where}: a ${table.kind} table has "rewards" and no "entries"`);
      for (const r of table.rewards ?? []) {
        if (!all.items[r.id]) errors.push(`${where}: no item "${r.id}"`);
        if (table.kind === 'rewards' && r.min === undefined) errors.push(`${where}: "${r.id}" has no "min", the total value its tier needs`);
        if (table.kind === 'loot' && r.min !== undefined) errors.push(`${where}: "${r.id}" has a "min", but a loot table has no tiers`);
        // A loot table's items are found through the events that gain from it (8.18, the goblin gear).
        if (table.kind === 'loot') note(r.id, `table ${table.id}`);
      }
      continue;
    }
    if (!table.entries || table.rewards) errors.push(`${where}: a ${table.kind} table has "entries" and no "rewards"`);
    for (const e of table.entries ?? []) {
      if (e.table) errors.push(`${where}: a table can't include another table`);
      else if (table.kind === 'fish' ? !all.fish[e.id] : !all.items[e.id]) errors.push(`${where}: no ${table.kind} "${e.id}"`);
    }
  }

  for (const loc of Object.values(all.locations)) {
    const where = `content/locations/${loc.id}.json`;
    for (const list of /** @type {const} */ (['fish', 'treasure', 'stuff', 'junk'])) checkEntries(where, loc[list], list, loc.id);
    // Map fragments (8.2): enough of them to open it.
    // (Sets are checked with the items.)
    const pieces = Object.values(all.items).filter((i) => i.fragmentOf === loc.id && !i.retired).length;
    if (loc.fragments && pieces < loc.fragments) errors.push(`${where}: needs ${loc.fragments} map fragments, but ${pieces} items are fragments of it`);
    if (loc.fragments && !loc.hidden) warnings.push(`${where}: has map fragments but isn't hidden`);
    for (const f of loc.features ?? []) {
      if (!all.features[f.id]) errors.push(`${where}: no surface feature "${f.id}"`);
      else note(f.id, loc.id);
    }
    const spotIds = new Set();
    for (const spot of loc.spots ?? []) {
      if (spotIds.has(spot.id)) errors.push(`${where}: two spots called "${spot.id}"`);
      spotIds.add(spot.id);
      // The water is a box in the 256×256 play area, corners in order (4.2).
      const w = spot.water;
      if (w && !(0 <= w.x0 && w.x0 < w.x1 && w.x1 <= 256 && 0 <= w.y0 && w.y0 < w.y1 && w.y1 <= 256)) {
        errors.push(`${where} (${spot.id}): the water box needs 0 <= x0 < x1 <= 256 and 0 <= y0 < y1 <= 256`);
      }
      for (const list of /** @type {const} */ (['fish', 'treasure', 'stuff', 'junk'])) {
        checkEntries(`${where} (${spot.id})`, spot[list], list, `${loc.id}/${spot.id}`);
      }
      // Rift fish only in rift tables, and only rift fish there (D104).
      checkEntries(`${where} (${spot.id}) rift`, spot.rift, 'fish', `${loc.id}/${spot.id} (rift)`);
      for (const e of spot.rift ?? []) {
        if (e.id && all.fish[e.id] && !all.fish[e.id].rift) errors.push(`${where} (${spot.id}): "${e.id}" in the rift table isn't a rift fish`);
      }
      for (const e of [...(loc.fish ?? []), ...(spot.fish ?? [])]) {
        if (e.id && all.fish[e.id]?.rift) errors.push(`${where} (${spot.id}): rift fish "${e.id}" only belongs in the rift table`);
      }
      // A spot's schools and big fish hold fish that live there (D102).
      const lives = new Set([...(loc.fish ?? []), ...(spot.fish ?? [])].map((/** @type {{ id: string }} */ e) => e.id));
      for (const f of spot.features ?? []) {
        const feature = all.features[f.id];
        if (!feature) errors.push(`${where} (${spot.id}): no surface feature "${f.id}"`);
        else {
          note(f.id, `${loc.id}/${spot.id}`);
          for (const e of feature.fish ?? []) {
            if (e.id && !lives.has(e.id)) errors.push(`${where} (${spot.id}): "${f.id}" holds ${e.id}, which doesn't live here`);
          }
        }
      }
    }
  }

  for (const feature of Object.values(all.features)) {
    const where = `content/features/${feature.id}.json`;
    checkEntries(where, feature.fish, 'fish', `${feature.id} (feature)`);
    checkEntries(where, feature.junk, 'junk', `${feature.id} (feature)`);
    if (feature.minBand && !all.rules['size-bands']?.bands.some((/** @type {{ id: string }} */ b) => b.id === feature.minBand)) {
      errors.push(`${where}: no size band "${feature.minBand}"`);
    }
    if (!foundAt.has(feature.id) && !feature.retired) warnings.push(`${where}: no location lists it`);
  }

  const start = all.rules['new-game'];
  if (start) {
    const where = 'content/rules/new-game.json';
    if (!all.locations[start.location]) errors.push(`${where}: no location "${start.location}"`);
    if (!all.weather[start.weather.season]) errors.push(`${where}: no season "${start.weather.season}"`);
    if (!all.locations[start.location]?.spots?.some((/** @type {{ id: string }} */ s) => s.id === start.spot)) {
      errors.push(`${where}: "${start.location}" has no spot "${start.spot}"`);
    }
    for (const [slot, id] of Object.entries(start.equipped)) {
      // trinket1 and trinket2 both take trinkets.
      if (all.items[id]?.slot !== slot.replace(/\d+$/, '')) errors.push(`${where}: "${id}" isn't an item for the ${slot} slot`);
      else note(id, 'a new game');
    }
  } else errors.push('content/rules/new-game.json: missing');

  checkPantry(all, errors);
  checkJobs(all, errors);
  checkMoods(all, errors);
  checkReputation(all, errors);

  // The demo's spots switched off (D228): each one real, and never where a new game starts.
  const demo = all.rules.demo;
  if (demo) {
    const where = 'content/rules/demo.json';
    for (const [location, spots] of Object.entries(demo.disabled)) {
      if (!all.locations[location]) errors.push(`${where}: no location "${location}"`);
      for (const spot of /** @type {string[]} */ (spots)) {
        if (!all.locations[location]?.spots?.some((/** @type {{ id: string }} */ s) => s.id === spot)) errors.push(`${where}: "${location}" has no spot "${spot}"`);
        if (start && start.location === location && start.spot === spot) errors.push(`${where}: "${spot}" is where a new game starts`);
      }
    }
  }

  // What fish prefer (D101): the vocabulary in rules/fish-preferences.json.
  const preferences = all.rules['fish-preferences'];
  if (!preferences) errors.push('content/rules/fish-preferences.json: missing');
  const baits = new Set((preferences?.baits ?? []).map((/** @type {{ id: string }} */ b) => b.id));
  const weatherWords = new Set((preferences?.weatherWords ?? []).map((/** @type {{ id: string }} */ w) => w.id));
  const moonWords = new Set((preferences?.moonWords ?? []).map((/** @type {{ id: string }} */ w) => w.id));

  // The clouds (12.5, D170): a season per weather map, and every described sky a real description.
  const sky = all.rules.sky;
  if (sky) {
    for (const id of Object.keys(all.weather)) if (!sky.seasons[id]) errors.push(`content/rules/sky.json: no season "${id}"`);
    for (const id of Object.keys(sky.seasons)) if (!all.weather[id]) errors.push(`content/rules/sky.json: "${id}" is no season`);
    for (const key of Object.keys(sky.descriptions)) {
      const [, season, , cell, , n] = key.split('.');
      if (all.weather[season]?.weathers[Number(cell)]?.descriptions[Number(n)] === undefined) errors.push(`content/rules/sky.json: no weather description "${key}"`);
    }
  }

  // A fish an event puts in the bucket (8.30, D231, `gain: fish`) is found there: Blackscale, in no spot's pool.
  for (const event of Object.values(all.events)) {
    for (const slide of Object.values(event.slides ?? {})) {
      for (const choice of /** @type {any} */ (slide).choices ?? []) {
        for (const effect of choice.effects) if (effect.kind === 'land') note(effect.species, `event ${event.id}`);
      }
    }
  }

  // A fish a race names (`play: fish-race`, D234) must exist; one only raced against, never caught (14.5: the
  // league's Crimson Dorado), needs no location.
  const raced = new Set();
  for (const event of Object.values(all.events)) {
    for (const slide of Object.values(event.slides ?? {})) {
      for (const choice of /** @type {any} */ (slide).choices ?? []) {
        for (const effect of choice.effects) {
          if (effect.kind !== 'play') continue;
          for (const fish of [effect.species, effect.setup?.rivalFish]) {
            if (!fish) continue;
            if (!all.fish[fish]) errors.push(`content/events/${event.id}.md: no fish "${fish}"`);
            raced.add(fish);
          }
        }
      }
    }
  }

  for (const fish of Object.values(all.fish)) {
    const where = `content/fish/${fish.id}.json`;
    if (fish.size.min >= fish.size.max) errors.push(`${where}: size.min must be below size.max`);
    if (!foundAt.has(fish.id) && !raced.has(fish.id) && !fish.retired) warnings.push(`${where}: no location lists it`);
    if ((fish.speed.burst > 5 || fish.speed.cruise > 5) && fish.rarity !== 'legendary') errors.push(`${where}: a speed of 6 is a legendary fish's only (14.5)`);
    for (const id of fish.prefers?.weather ?? []) if (!weatherWords.has(id)) errors.push(`${where}: no weather word "${id}"`);
    for (const id of fish.prefers?.season ?? []) if (!all.weather[id]) errors.push(`${where}: no season "${id}"`);
    for (const id of fish.prefers?.bait ?? []) if (!baits.has(id)) errors.push(`${where}: no bait "${id}"`);
    for (const id of fish.prefers?.moon ?? []) if (!moonWords.has(id)) errors.push(`${where}: no moon word "${id}"`);
  }

  // What a vendor trades away is found there (R18).
  for (const vendor of Object.values(all.vendors ?? {})) {
    for (const offer of vendor.offers ?? []) if (offer.gives?.item) note(offer.gives.item, `${vendor.location}/${vendor.spot} (${vendor.id})`);
  }

  // The Tinker's stock and his mystery contraption (8.47, D279) are found at his workshop.
  const tinker = all.rules.tinker;
  if (tinker) {
    const where = 'content/rules/tinker.json';
    const shop = Object.values(all.vendors ?? {}).find((v) => v.kind === 'tinker');
    const place = shop ? `${shop.location}/${shop.spot} (${shop.id})` : 'the Tinker';
    for (const id of [...tinker.stock, tinker.mystery.item]) {
      if (!all.items[id]) errors.push(`${where}: no item "${id}"`);
      else note(id, place);
    }
    if (all.items[tinker.mystery.item] && !all.items[tinker.mystery.item].use?.mystery) errors.push(`${where}: the mystery item "${tinker.mystery.item}" needs "use": { "mystery": true }`);
    for (const o of tinker.mystery.outcomes) {
      if (o.buff && !all.buffs?.[o.buff]) errors.push(`${where}: a mystery outcome's buff "${o.buff}" isn't in content/buffs/`);
      if (o.item && !all.items[o.item]) errors.push(`${where}: a mystery outcome's item "${o.item}" isn't in content/items/`);
    }
    if (!shop) errors.push(`${where}: no vendor of kind "tinker" in content/vendors/`);
  }
  for (const item of Object.values(all.items)) {
    if (item.use?.mystery && item.id !== tinker?.mystery.item) errors.push(`content/items/${item.id}.json: only the Tinker's mystery item (content/rules/tinker.json) is used as a mystery`);
    if (item.flags?.includes('scrap') && item.category !== 'junk') errors.push(`content/items/${item.id}.json: only junk is flagged scrap; gear goes to the Tinker as unwanted gear (D279)`);
  }

  // An item an event gives is found there (8.18, the Guild's pouch).
  for (const event of Object.values(all.events)) {
    for (const slide of Object.values(event.slides ?? {})) {
      for (const choice of /** @type {any} */ (slide).choices ?? []) {
        for (const effect of choice.effects) if (effect.kind === 'item' && effect.add > 0) note(effect.id, `event ${event.id}`);
      }
    }
  }

  for (const item of Object.values(all.items)) {
    const where = `content/items/${item.id}.json`;
    const signs = [...(item.effects ?? []).map(effectSign), ...rolledSigns(item, all)];
    // R8.5: every upside has a downside, goblin gear's rolled ones too (D193). Bait's is being used up (D39, 5.3).
    if (signs.includes(1) && !signs.includes(-1) && item.slot !== 'bait') errors.push(`${where}: an upside with no downside (R8.5)`);
    if (!foundAt.has(item.id) && !item.retired && !item.devOnly) warnings.push(`${where}: no location lists it`);
    if (item.bobber && item.slot !== 'bobber') errors.push(`${where}: only a bobber has a bobber's looks`);
    if (item.bait && item.slot !== 'bait') errors.push(`${where}: only bait has a bait kind`);
    if (item.cast && item.slot !== 'rod') errors.push(`${where}: only a rod has a casting mechanic (D269)`);
    if (item.set && !all.sets?.[item.set]) errors.push(`${where}: no set "${item.set}"`);
    // A piece of a map to nowhere would never open anything (8.2).
    if (item.fragmentOf && !all.locations[item.fragmentOf]) errors.push(`${where}: a map fragment of "${item.fragmentOf}", which isn't a location`);
    // Complete junk is gray; anything used for something is stuff, in white (D112).
    if (item.category === 'junk' && item.rarity !== 'poor') errors.push(`${where}: junk is gray (poor); something used for something is "stuff"`);
    if (item.category === 'junk' && (item.event || item.set || item.fragmentOf || item.page || item.slot || item.effects)) {
      errors.push(`${where}: junk is good for nothing; an item with a use is "stuff"`);
    }
    if (item.category === 'stuff' && item.rarity !== 'common') warnings.push(`${where}: stuff is white (common), as WoW's quest items are`);
    if (item.set && !item.unique) warnings.push(`${where}: a set's piece should be unique, found once (8.7)`);
    if (item.bait && !baits.has(item.bait)) errors.push(`${where}: no bait "${item.bait}"`);
    checkRolled(item, all, errors, warnings);
  }

  // The peoples' names (D188) and the named townsfolk's recipes (D187).
  for (const people of PEOPLES) if (!all.names[people]) errors.push(`content/names/${people}.json: missing (npm run names writes it from docs/names/)`);
  for (const person of Object.values(all.people)) {
    const where = `content/people/${person.id}.json`;
    for (const [part, id] of Object.entries(person.look ?? {})) {
      if (!fits(part, person.people, /** @type {string} */ (id))) errors.push(`${where}: a ${person.people} has no ${part} "${id}" (PARTS in src/engine/looks.js)`);
    }
    checkPerson(person, where, all, errors);
  }

  checkPerks(all, errors, warnings);
  checkPeoples(all, errors);
  checkSeasons(all.weather, errors);
  if (all.rules.wind) checkWind(all.rules.wind, all.weather, errors);
  checkEvents(all, errors, warnings, root);
  // Every flag, counter and timer set and read (8.31, D238), once events, chatter, spots and vendors are parsed.
  const names = questNames(all);
  checkQuests(names, errors, warnings);
  checkPlayer(all, names, errors);
  const quests = questsMarkdown(names, all);

  // Champions (D114): their size band and the weathers the shaman calls up.
  const champions = all.rules.champions;
  if (!champions) errors.push('content/rules/champions.json: missing');
  else {
    const where = 'content/rules/champions.json';
    if (!all.rules['size-bands']?.bands.some((/** @type {{ id: string }} */ b) => b.id === champions.minBand)) {
      errors.push(`${where}: no size band "${champions.minBand}"`);
    }
    for (const c of champions.classes) {
      for (const w of c.weathers ?? []) {
        if (!all.weather[w.season]?.weathers?.[w.cell]) errors.push(`${where}: ${c.id}: no weather ${w.season} ${w.cell}`);
      }
      if (c.spells && !c.spellCasts) errors.push(`${where}: ${c.id}: spells need spellCasts`);
      if (c.weathers && !c.weatherCasts) errors.push(`${where}: ${c.id}: weathers need weatherCasts`);
    }
  }

  const bands = all.rules['size-bands']?.bands;
  if (!bands) errors.push('content/rules/size-bands.json: missing');
  else if (new Set(bands.map((b) => b.id)).size !== bands.length) errors.push('content/rules/size-bands.json: two bands share an id');

  // ---------- Text into the string table (D46) ----------

  /** @type {Record<string, string>} */
  const strings = {};
  /** @type {Record<string, Record<string, any>>} */
  const bundle = {};
  for (const [kind, entities] of Object.entries(all)) {
    bundle[kind] = {};
    for (const [id, entity] of Object.entries(entities)) {
      const copy = structuredClone(entity);
      if (kind === 'events') eventText(copy, strings);
      else for (const path of TEXT[kind]) moveText(copy, path, `${KINDS[kind].prefix}.${id}`, strings);
      bundle[kind][id] = copy;
    }
  }

  const placeholders = placeholderList(all, strings);

  const missingArt = Object.fromEntries(
    ['fish', 'items', 'locations'].map((kind) => [kind, Object.values(all[kind]).filter((e) => !e.icon).length]),
  );

  return { errors, warnings, all, bundle, strings, foundAt, missingArt, placeholders, quests };
}

/**
 * Every placeholder in the content (D124): where it is, what of it, and the
 * string keys of its text, which ?ph marks in the game.
 * @param {Record<string, Record<string, any>>} all
 * @param {Record<string, string>} strings
 * @returns {{ rows: { kind: string, id: string, what: string }[], keys: string[] }}
 */
export function placeholderList(all, strings) {
  /** @type {{ kind: string, id: string, what: string }[]} */
  const rows = [];
  /** @type {Set<string>} */
  const keys = new Set();
  const keysUnder = (/** @type {string} */ prefix) => {
    for (const k of Object.keys(strings)) if (k === prefix || k.startsWith(`${prefix}.`)) keys.add(k);
  };
  for (const [kind, entities] of Object.entries(all)) {
    const prefix = kind === 'events' ? 'event' : KINDS[kind]?.prefix;
    for (const [id, entity] of Object.entries(entities)) {
      const mark = entity.placeholder;
      if (mark === true) {
        rows.push({ kind, id, what: 'all of it' });
        keysUnder(`${prefix}.${id}`);
      } else if (Array.isArray(mark)) {
        rows.push({ kind, id, what: mark.join(', ') });
        for (const field of mark) keysUnder(`${prefix}.${id}.${field}`);
      }
      for (const spot of entity.spots ?? []) {
        const m = spot.placeholder;
        if (m) {
          rows.push({ kind, id: `${id} / ${spot.id}`, what: m === true ? 'all of it' : m.join(', ') });
          if (m === true || m.includes('name')) keysUnder(`${prefix}.${id}.spots.${spot.id}`);
        }
        // An inside's hotspots, and below the street's (8.19, D194): placeholder shapes until CR-5.
        for (const h of spot.hotspots ?? []) if (h.placeholder) rows.push({ kind, id: `${id} / ${spot.id} / hotspot ${h.id}`, what: h.placeholder === true ? 'all of it' : h.placeholder.join(', ') });
      }
      // A speaker's placeholder lines (8.23): listed under CR-13.
      if (kind === 'chatter' && mark !== true) {
        for (const line of entity.lines) {
          if (!line.placeholder) continue;
          rows.push({ kind, id: `${id} / ${line.id}`, what: 'the line' });
          keysUnder(`${prefix}.${id}.lines.${line.id}`);
        }
      }
      for (const h of entity.hotspots ?? []) if (h.placeholder) rows.push({ kind, id: `${id} / hotspot ${h.id}`, what: h.placeholder === true ? 'all of it' : h.placeholder.join(', ') });
    }
  }
  return { rows, keys: [...keys].sort() };
}

/** docs/placeholders.md: every placeholder, by kind (D124). */
export function placeholdersMarkdown(/** @type {{ rows: { kind: string, id: string, what: string }[] }} */ { rows }) {
  const out = [
    '# Placeholders',
    '',
    'Generated by `npm run content` (D124): everything in `content/` marked `"placeholder"`, and events with',
    '`placeholder: true`. Add `?ph` to the address to see placeholder text marked with a `°` in the game. Replace a',
    "placeholder, then take its mark away (or the field's name from the list). The game's own placeholder text, outside",
    '`content/`, is listed in `PLACEHOLDER_UI` in `src/strings.js`.',
    '',
    "**Not here:** anything written by hand; this file is rebuilt from `content/`. The art's placeholders are listed under",
    "their `CR-n` task in `DEV_PLAN.md`.",
    '',
  ];
  const kinds = [...new Set(rows.map((r) => r.kind))].sort();
  for (const kind of kinds) {
    const these = rows.filter((r) => r.kind === kind);
    out.push(`## ${kind} (${these.length})`, '', '| id | what is a placeholder |', '|---|---|');
    for (const r of these) out.push(`| ${r.id} | ${r.what} |`);
    out.push('');
  }
  return `${out.join('\n')}\n`;
}

/**
 * A person's data (D240), against the words it is written in: a home with its
 * days in rules/homes.json (and a ring for the farms), traits from
 * rules/personality.json's pairs with never both sides of one, a mood and goals
 * from its lists, relationships to people who exist or to a group, at a standing
 * from rules/standings.json, and events that show
 * this person's face.
 * @param {Record<string, any>} person
 * @param {string} where
 * @param {Record<string, Record<string, any>>} all
 * @param {string[]} errors
 */
function checkPerson(person, where, all, errors) {
  const homes = all.rules.homes;
  const words = all.rules.personality;
  if (!homes) errors.push('content/rules/homes.json: missing');
  else if (person.home && !homes.places[person.home]) errors.push(`${where}: no home "${person.home}" in content/rules/homes.json`);
  if (person.home === 'farms' && person.ring === undefined) errors.push(`${where}: a home in the farms needs its ring (1-4)`);
  if (person.home !== 'farms' && person.ring !== undefined) errors.push(`${where}: a ring is for a home in the farms only`);
  if (!words) errors.push('content/rules/personality.json: missing');
  else {
    /** @type {Map<string, number>} */
    const pairOf = new Map();
    words.pairs.forEach((/** @type {string[]} */ pair, /** @type {number} */ i) => pair.forEach((trait) => pairOf.set(trait, i)));
    const seen = new Set();
    for (const trait of person.traits ?? []) {
      if (!pairOf.has(trait)) errors.push(`${where}: no trait "${trait}" in content/rules/personality.json`);
      else if (seen.has(pairOf.get(trait))) errors.push(`${where}: "${trait}" and its opposite on one person`);
      seen.add(pairOf.get(trait));
    }
    if (person.mood && !words.moods.includes(person.mood)) errors.push(`${where}: no mood "${person.mood}" in content/rules/personality.json`);
    if (person.goals && !words.visitGoals.includes(person.goals.visit)) errors.push(`${where}: no visit goal "${person.goals.visit}" in content/rules/personality.json`);
    if (person.goals && !words.lifeGoals.includes(person.goals.life)) errors.push(`${where}: no life goal "${person.goals.life}" in content/rules/personality.json`);
  }
  const standings = all.rules.standings && new Set(all.rules.standings.standings.map((/** @type {{ id: string }} */ s) => s.id));
  if (!standings) errors.push('content/rules/standings.json: missing');
  else for (const key of ['member', 'player']) if (!standings.has(all.rules.standings[key])) errors.push(`content/rules/standings.json: ${key} "${all.rules.standings[key]}" is no standing`);
  for (const r of person.relationships ?? []) {
    const who = r.person ?? r.group;
    if ((r.person === undefined) === (r.group === undefined)) errors.push(`${where}: a relationship names a person or a group, one of the two`);
    if (r.person !== undefined && !all.people[r.person]) errors.push(`${where}: a relationship with "${r.person}", who isn't in content/people/`);
    if (r.person === person.id) errors.push(`${where}: a relationship with themselves`);
    if (r.group !== undefined && r.relation !== undefined) errors.push(`${where}: "${who}": a whole group can't be kin`);
    if (standings && !standings.has(r.standing)) errors.push(`${where}: "${who}": no standing "${r.standing}" in content/rules/standings.json`);
    if (r.role !== undefined && r.group === undefined) errors.push(`${where}: "${who}": a role narrows a group, not a person`);
  }
  for (const id of person.events ?? []) {
    if (!all.events[id]) errors.push(`${where}: no event "${id}"`);
    else if (all.events[id].face !== person.id) errors.push(`${where}: event "${id}" doesn't show their face (face: ${person.id})`);
  }
}

/**
 * Perks (D96): a class perk has a level and a real class; a universal one has
 * neither. Each class has one perk at level 1 and a passive and an active at
 * each later class level, for the player to choose between.
 * @param {Record<string, Record<string, any>>} all
 * @param {string[]} errors
 * @param {string[]} warnings
 */
function checkPerks(all, errors, warnings) {
  /** @type {Record<string, Record<number, any[]>>} */
  const byClass = {};
  for (const perk of Object.values(all.perks)) {
    const where = `content/perks/${perk.id}.json`;
    if (perk.class === 'any') {
      if (perk.level !== undefined) errors.push(`${where}: a universal perk comes on the levels in rules/levels.json, not its own`);
    } else {
      if (!all.classes[perk.class]) errors.push(`${where}: no class "${perk.class}"`);
      // A class perk with no level is offered to its class on the universal levels (D139).
      if (perk.repeatable) errors.push(`${where}: only a universal perk can be repeatable`);
      if (!perk.retired && perk.level !== undefined) ((byClass[perk.class] ??= {})[perk.level] ??= []).push(perk);
    }
    if (perk.kind === 'active' && !perk.cooldown) errors.push(`${where}: an active perk needs a cooldown`);
    // A cooldown counts casts, or time, or both; one with neither never runs (D96).
    if (perk.cooldown && !perk.cooldown.casts && !perk.cooldown.ms) errors.push(`${where}: a cooldown needs "casts" or "ms"`);
    for (const [id, cd] of Object.entries(perk.cooldowns ?? {})) {
      if (all.perks[id]?.kind !== 'active') errors.push(`${where}: "cooldowns" names "${id}", which isn't an active perk`);
      if (!cd.casts && !cd.ms) errors.push(`${where}: the cooldown for "${id}" needs "casts" or "ms"`);
    }
    if (perk.kind === 'passive' && perk.cooldown) errors.push(`${where}: a passive perk has no cooldown`);
    // An active perk's `effects` hold while it is taken, used or not (Bend Reality's doubled rift chance, D106);
    // what using it does is its ability's, in game.js.
  }
  const universal = new Set(all.rules.levels?.universal ?? []);
  for (const [classId, levels] of Object.entries(byClass)) {
    for (const [level, perks] of Object.entries(levels)) {
      const where = `content/perks (${classId}, level ${level})`;
      if (universal.has(Number(level))) errors.push(`${where}: level ${level} is a universal perk level`);
      const want = Number(level) === 1 ? 1 : 2;
      if (perks.length !== want) warnings.push(`${where}: ${perks.length} perks, expected ${want}`);
    }
  }
}

/**
 * The weather maps (D26, R11.3). Every season has the same 19
 * cells; each move either goes to the hex map's neighbour (wrapping round the
 * edge) or, across an edge line, stays put; and every move can be made back.
 * @param {Record<string, any>} seasons
 * @param {string[]} errors
 */
function checkSeasons(seasons, errors) {
  const list = Object.values(seasons).sort((a, b) => a.order - b.order);
  if (list.length === 0) return;
  list.forEach((season, i) => {
    if (season.order !== i) errors.push(`content/weather/${season.id}.json: order should be ${i}`);
  });
  for (const season of list) {
    const where = `content/weather/${season.id}.json`;
    season.weathers.forEach((w, cell) => {
      w.changeSet.forEach((to, dir) => {
        if (to !== cell && to !== HEX_NEIGHBOURS[cell][dir]) {
          errors.push(`${where}: cell ${cell} "${w.name}" direction ${dir} goes to ${to}, not its neighbour ${HEX_NEIGHBOURS[cell][dir]} or itself`);
        } else if (to !== cell && season.weathers[to].changeSet[OPPOSITE[dir]] !== cell) {
          errors.push(`${where}: cell ${cell} "${w.name}" goes to ${to}, but ${to} doesn't come back`);
        }
      });
      for (const level of ['temperature', 'wind', 'clouds', 'precipitation']) {
        const v = w[level];
        if (typeof v === 'object' && v.min > v.max) errors.push(`${where}: cell ${cell} ${level} min is above max`);
      }
    });
  }
}

/**
 * The stew's pantry (8.32, D255): every ingredient of a kind in rules/stew.json, every list's home a place in
 * rules/homes.json (the farms by ring, farms-1 to farms-4) holding real ingredients, every home with a list for each
 * season, the fish named for a style real fish, and the traits nudging a guest real traits.
 * @param {Record<string, any>} all
 * @param {string[]} errors
 */
function checkPantry(all, errors) {
  const pantry = all.rules.pantry;
  const stew = all.rules.stew;
  if (!pantry || !stew) return;
  const where = 'content/rules/pantry.json';
  const ids = new Set(pantry.ingredients.map((/** @type {{ id: string }} */ i) => i.id));
  if (ids.size !== pantry.ingredients.length) errors.push(`${where}: two ingredients share an id`);
  for (const i of pantry.ingredients) if (!stew.kinds[i.kind]) errors.push(`${where}: "${i.id}": no kind "${i.kind}" in content/rules/stew.json`);
  const homes = all.rules.homes?.places ?? {};
  const want = Object.keys(homes).flatMap((h) => (h === 'farms' ? [1, 2, 3, 4].map((r) => `farms-${r}`) : [h]));
  for (const key of want) if (!pantry.lists[key]) errors.push(`${where}: no list for "${key}"`);
  for (const [key, list] of Object.entries(pantry.lists)) {
    if (!want.includes(key)) errors.push(`${where}: "${key}" is no home (content/rules/homes.json)`);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      if (![...(list.all ?? []), ...(list[season] ?? [])].length) errors.push(`${where}: "${key}" brings nothing in ${season}`);
    }
    for (const id of Object.values(list).flat()) if (!ids.has(id)) errors.push(`${where}: "${key}": no ingredient "${id}"`);
  }
  // The inn jobs' finds (8.37, D258): the orc's foraging by season, the human's leftovers, the swineherd's pork.
  // The caravan's lists (8.44, D272).
  const caravan = Object.values(pantry.caravan?.lists ?? {}).flat().concat(pantry.caravan?.fresh ?? []);
  const finds = [...caravan, ...pantry.larder, pantry.nothing, ...Object.values(pantry.forage ?? {}).flat(), ...(pantry.leftovers ?? []), stew.jobs?.dishes?.brings].filter(Boolean);
  for (const id of finds) if (!ids.has(id)) errors.push(`${where}: no ingredient "${id}"`);
  // A good pot's moods and standing (8.37, D258) are real ones.
  const moods = all.rules.personality?.moods ?? [];
  for (const mood of [stew.goodPot?.withFish, stew.goodPot?.without]) if (mood && !moods.includes(mood)) errors.push(`content/rules/stew.json: goodPot: no mood "${mood}" in content/rules/personality.json`);
  const most = stew.goodPot?.most;
  if (most && !(all.rules.standings?.standings ?? []).some((/** @type {{ id: string }} */ s) => s.id === most)) errors.push(`content/rules/stew.json: goodPot: no standing "${most}" in content/rules/standings.json`);
  for (const [style, s] of Object.entries(pantry.fish)) {
    for (const id of s.species ?? []) if (!all.fish[id]) errors.push(`${where}: fish.${style}: no fish "${id}"`);
  }
  const traits = new Set((all.rules.personality?.pairs ?? []).flat());
  for (const trait of Object.keys(stew.traits)) if (!traits.has(trait)) errors.push(`content/rules/stew.json: no trait "${trait}" in content/rules/personality.json`);
}

/** The places with a mood (8.38, D260; 8.42, D263), as src/engine/city.js's `PLACES`. */
const MOOD_PLACES = ['city', 'ferrstad'];
const MOOD_WORDS = ['calm', 'tense', 'celebrating', 'grieving'];

/** A place's reasons' ids (content/rules/<place>.json). @param {Record<string, any>} all @param {string} place */
const placeReasons = (all, place) => new Set(MOOD_WORDS.flatMap((m) => (all.rules[place]?.reasons?.[m] ?? []).map((/** @type {{ id: string }} */ r) => r.id)));

/**
 * The places' moods (8.38, D260; 8.42, D263): each checked by `checkCity`, and both there.
 * @param {Record<string, any>} all
 * @param {string[]} errors
 */
function checkMoods(all, errors) {
  for (const place of MOOD_PLACES) {
    if (!all.rules[place]) errors.push(`content/rules/${place}.json: missing`);
    else checkCity(all, errors, place);
  }
}

/**
 * A place's mood (8.38, D260; 8.42, D263): each week's row adds up to the d20's twenty faces, each mood has a reason
 * the week's roll can bring, reasons' ids are unique, the start and each push name a reason of their mood, each push
 * is one the game gives (an omen's or the harvest's, the City's only, or a shared reason), each shared reason is a
 * reason of every place that shares it and has a push, the pulled moods are real ones, the carriers real homes.
 * @param {Record<string, any>} all
 * @param {string[]} errors
 * @param {string} place
 */
function checkCity(all, errors, place) {
  const city = all.rules[place];
  const where = `content/rules/${place}.json`;
  const MOODS = MOOD_WORDS;
  /** @param {string} mood @param {string} reason */
  const has = (mood, reason) => (city.reasons[mood] ?? []).some((/** @type {{ id: string }} */ r) => r.id === reason);
  for (const mood of MOODS) {
    const sum = MOODS.reduce((n, m) => n + city.week[mood][m], 0);
    if (sum !== 20) errors.push(`${where}: week.${mood}: the faces add up to ${sum}, not 20`);
    if (!(city.reasons[mood] ?? []).some((/** @type {{ push?: boolean }} */ r) => !r.push)) errors.push(`${where}: reasons.${mood}: none the week's roll can bring (all are push)`);
  }
  const ids = MOODS.flatMap((m) => city.reasons[m].map((/** @type {{ id: string }} */ r) => r.id));
  if (new Set(ids).size !== ids.length) errors.push(`${where}: two reasons share an id`);
  if (!has(city.start.mood, city.start.reason)) errors.push(`${where}: start: no reason "${city.start.reason}" for ${city.start.mood}`);
  for (const p of city.pushes) if (!has(p.mood, p.reason)) errors.push(`${where}: pushes (${p.id}): no reason "${p.reason}" for ${p.mood}`);
  const shared = city.shared ?? [];
  const WORLD = place === 'city' ? ['blood-moon', 'green-sun', 'bad-harvest', 'good-harvest'] : [];
  for (const p of city.pushes) if (!WORLD.includes(p.id) && !shared.includes(p.id)) errors.push(`${where}: pushes (${p.id}): nothing gives this push (${[...WORLD, 'a reason in shared'].join(', ')})`);
  for (const reason of shared) {
    if (!city.pushes.some((/** @type {{ id: string }} */ p) => p.id === reason)) errors.push(`${where}: shared: "${reason}" has no push`);
    for (const other of MOOD_PLACES) {
      if (other === place || !all.rules[other]) continue;
      if (!placeReasons(all, other).has(reason)) errors.push(`${where}: shared: "${reason}" is no reason of content/rules/${other}.json`);
      if (!(all.rules[other].shared ?? []).includes(reason)) errors.push(`${where}: shared: "${reason}" is not shared back by content/rules/${other}.json`);
    }
  }
  const moods = all.rules.personality?.moods ?? [];
  for (const [m, p] of Object.entries(city.pull ?? {})) if (!moods.includes(p.mood)) errors.push(`${where}: pull.${m}: no mood "${p.mood}" in content/rules/personality.json`);
  for (const home of city.carriers ?? []) if (!all.rules.homes?.places?.[home]) errors.push(`${where}: carriers: no home "${home}" in content/rules/homes.json`);
}

/** The groups the player has standing with (D240). */
const GROUPS = ['villagers', 'townsfolk', 'dwarves', 'kingdom', 'city', 'settlers', 'wildlands'];

/**
 * Standings in play (8.39, D261): every step of the ladder has a width and every width a step, each group is listed
 * once, a pair has one dial and never a group with itself, the small bands are real, a move names a real reason.
 * @param {Record<string, any>} all
 * @param {string[]} errors
 */
function checkReputation(all, errors) {
  const rep = all.rules.reputation;
  if (!rep) return errors.push('content/rules/reputation.json: missing');
  const where = 'content/rules/reputation.json';
  const steps = (all.rules.standings?.standings ?? []).map((/** @type {{ id: string }} */ s) => s.id);
  for (const s of steps) if (!(s in rep.widths)) errors.push(`${where}: widths: none for "${s}"`);
  for (const s of Object.keys(rep.widths)) if (!steps.includes(s)) errors.push(`${where}: widths: "${s}" is no standing in content/rules/standings.json`);
  const listed = rep.groups.map((/** @type {{ id: string }} */ g) => g.id);
  for (const g of GROUPS) if (listed.filter((/** @type {string} */ x) => x === g).length !== 1) errors.push(`${where}: groups: "${g}" must be listed once`);
  const pairs = new Set();
  for (const d of rep.dials) {
    const [a, b] = d.between;
    if (a === b) errors.push(`${where}: dials: "${a}" with itself`);
    const key = [a, b].sort().join('/');
    if (pairs.has(key)) errors.push(`${where}: dials: two for ${key}`);
    pairs.add(key);
  }
  const bands = (all.rules['size-bands']?.bands ?? []).map((/** @type {{ id: string }} */ b) => b.id);
  for (const b of rep.smallBands) if (!bands.includes(b)) errors.push(`${where}: smallBands: no band "${b}" in content/rules/size-bands.json`);
  const reasons = placeReasons(all, 'city');
  for (const m of rep.moves) {
    if (Number(Boolean(m.city)) + Number(Boolean(m.ferrstad)) + Number(Boolean(m.reason)) + Number(Boolean(m.omen)) !== 1) errors.push(`${where}: moves (${m.id}): give one of city, ferrstad, reason or omen`);
    if (m.reason && !reasons.has(m.reason)) errors.push(`${where}: moves (${m.id}): no reason "${m.reason}" in content/rules/city.json`);
  }
  if (rep.warm <= rep.cool) errors.push(`${where}: warm must be above cool`);
  for (const act of ['small-fish', 'hid-runaway', 'turned-in-runaway']) if (!rep.acts[act]) errors.push(`${where}: acts: the game needs "${act}"`);
}

/**
 * The peoples in play (8.15, D277): one entry per people, each starting with a group there is, on a standing there is.
 * @param {Record<string, any>} all
 * @param {string[]} errors
 */
function checkPeoples(all, errors) {
  const rules = all.rules.peoples;
  const where = 'content/rules/peoples.json';
  if (!rules) return errors.push(`${where}: missing`);
  for (const people of PEOPLES) if (!rules.peoples[people]) errors.push(`${where}: no "${people}"`);
  for (const [people, p] of Object.entries(rules.peoples)) if (!GROUPS.includes(/** @type {any} */ (p).home)) errors.push(`${where}: ${people}: home "${/** @type {any} */ (p).home}" is no group`);
  const steps = (all.rules.standings?.standings ?? []).map((/** @type {{ id: string }} */ s) => s.id);
  if (!steps.includes(rules.homeStanding)) errors.push(`${where}: homeStanding "${rules.homeStanding}" is no standing in content/rules/standings.json`);
}

/**
 * The player record's list (8.40, D262): each flag a flag or counter the content sets or reads, never a timer (the
 * cat's daily feeding is once a day per slot), and each name one an event's `name:` gives.
 * @param {Record<string, any>} all
 * @param {Map<string, import('./quests.mjs').Name>} names
 * @param {string[]} errors
 */
function checkPlayer(all, names, errors) {
  const player = all.rules.player;
  const where = 'content/rules/player.json';
  if (!player) return void errors.push(`${where}: missing`);
  for (const flag of player.flags) {
    const n = names.get(flag);
    if (!n) errors.push(`${where}: no event sets or reads "${flag}"`);
    else if (n.kinds.has('timer')) errors.push(`${where}: "${flag}" is a timer; timers stay in the slot`);
  }
  const typed = new Set(
    Object.values(all.events).flatMap((/** @type {any} */ ev) =>
      Object.values(ev.slides ?? {}).flatMap((/** @type {any} */ slide) =>
        (slide.choices ?? []).flatMap((/** @type {any} */ c) => (c.effects ?? []).filter((/** @type {any} */ e) => e.kind === 'name').map((/** @type {any} */ e) => e.id)),
      ),
    ),
  );
  for (const id of player.names) if (!typed.has(id)) errors.push(`${where}: no event's \`name:\` gives "${id}"`);
}

/**
 * A guest's jobs (8.34, D256): every list names jobs there are, every group has a list of its own to fall back on,
 * and a more particular list is for a group and a home there are (and a ring of the farms).
 * @param {Record<string, any>} all
 * @param {string[]} errors
 */
function checkJobs(all, errors) {
  const jobs = all.rules.jobs;
  if (!jobs) return errors.push('content/rules/jobs.json: missing');
  const where = 'content/rules/jobs.json';
  const ids = new Set(jobs.jobs.map((/** @type {{ id: string }} */ j) => j.id));
  if (ids.size !== jobs.jobs.length) errors.push(`${where}: two jobs share an id`);
  const groups = ['villagers', 'townsfolk', 'dwarves', 'kingdom', 'city', 'settlers', 'wildlands'];
  const homes = Object.keys(all.rules.homes?.places ?? {});
  for (const g of groups) if (!jobs.lists[g]) errors.push(`${where}: no list for "${g}"`);
  for (const [key, list] of Object.entries(jobs.lists)) {
    const [group, home, ring, ...rest] = key.split('-');
    const fits = groups.includes(group) && (home === undefined || homes.includes(home)) && (ring === undefined || (home === 'farms' && ['1', '2', '3', '4'].includes(ring))) && !rest.length;
    if (!fits) errors.push(`${where}: "${key}" is no group, group-home or group-farms-ring`);
    for (const [id] of /** @type {[string, number][]} */ (list)) if (!ids.has(id)) errors.push(`${where}: "${key}": no job "${id}"`);
  }
}

/**
 * The wind's hexflower (D176): each move goes to the hex map's neighbour or stays put, every move can be made
 * back, only the centre has no direction, every season has its shares, and the 2d6 table is even-handed (each
 * direction as likely as its opposite, or the shares wouldn't come out as written).
 * @param {any} wind
 * @param {Record<string, any>} seasons
 * @param {string[]} errors
 */
function checkWind(wind, seasons, errors) {
  const where = 'content/rules/wind.json';
  for (const id of Object.keys(seasons)) if (!wind.seasons[id]) errors.push(`${where}: no shares for "${id}"`);
  for (const id of Object.keys(wind.seasons)) if (!seasons[id]) errors.push(`${where}: "${id}" is no season`);
  /** @type {Record<string, number>} */
  const odds = {};
  wind.steps.forEach((/** @type {string} */ way, /** @type {number} */ i) => (odds[way] = (odds[way] ?? 0) + Math.min(i + 1, 11 - i)));
  for (const [dir, back] of DIRECTIONS.map((d, i) => [d, DIRECTIONS[OPPOSITE[i]]])) {
    if ((odds[dir] ?? 0) !== (odds[back] ?? 0)) errors.push(`${where}: steps go ${dir} as ${odds[dir] ?? 0}/36 but ${back} as ${odds[back] ?? 0}/36`);
  }
  wind.cells.forEach((/** @type {{ from: number | null, changeSet: number[] }} */ w, /** @type {number} */ cell) => {
    if ((w.from === null) !== (cell === 0)) errors.push(`${where}: cell ${cell} ${cell === 0 ? 'is the centre, with no direction' : 'needs a direction'}`);
    w.changeSet.forEach((to, dir) => {
      if (to !== cell && to !== HEX_NEIGHBOURS[cell][dir]) {
        errors.push(`${where}: cell ${cell} direction ${dir} goes to ${to}, not its neighbour ${HEX_NEIGHBOURS[cell][dir]} or itself`);
      } else if (to !== cell && wind.cells[to].changeSet[OPPOSITE[dir]] !== cell) {
        errors.push(`${where}: cell ${cell} goes to ${to}, but ${to} doesn't come back`);
      }
    });
  });
}

/**
 * An event's references: classes, items, fish, seasons, slides that nothing
 * leads to, and what starts it (D84).
 * @param {Record<string, Record<string, any>>} all
 * @param {string[]} errors
 * @param {string[]} warnings
 * @param {string} root  The repo, for the slides' pictures.
 */
function checkEvents(all, errors, warnings, root) {
  /** Event id -> what can start it. */
  /** @type {Map<string, string[]>} */
  const startedBy = new Map();
  const started = (/** @type {string} */ id, /** @type {string} */ by) => startedBy.set(id, [...(startedBy.get(id) ?? []), by]);

  for (const loc of Object.values(all.locations)) {
    const where = `content/locations/${loc.id}.json`;
    for (const list of [loc.events ?? [], ...(loc.spots ?? []).map((/** @type {any} */ s) => s.events ?? [])]) {
      for (const e of list) {
        const event = all.events[e.id];
        if (!event) errors.push(`${where}: no event "${e.id}"`);
        else if (event.trigger !== 'meter') errors.push(`${where}: event "${e.id}" has "trigger: ${event.trigger}", so the event meter never starts it`);
        else started(e.id, loc.id);
      }
    }
  }
  // A fish an event puts in the pool, naming the event its catch starts (14.2).
  for (const ev of Object.values(all.events)) {
    for (const slide of Object.values(/** @type {any} */ (ev).slides ?? {})) {
      for (const choice of /** @type {any} */ (slide).choices) {
        for (const effect of choice.effects) {
          if (effect.kind !== 'pool' || !effect.event) continue;
          const where = `content/events/${/** @type {any} */ (ev).id}.md`;
          const event = all.events[effect.event];
          if (!event) errors.push(`${where}: no event "${effect.event}"`);
          else if (event.trigger !== 'catch') errors.push(`${where}: event "${effect.event}" needs "trigger: catch" to be started by catching a fish`);
          else started(effect.event, /** @type {any} */ (ev).id);
        }
      }
    }
  }
  // Flags, counters and timers, read and never set or set and never read: tools/quests.mjs, once all is parsed (8.31).
  for (const item of Object.values(all.items)) {
    if (!item.event) continue;
    const event = all.events[item.event];
    const where = `content/items/${item.id}.json`;
    if (!event) errors.push(`${where}: no event "${item.event}"`);
    else if (event.trigger !== 'item') errors.push(`${where}: event "${item.event}" needs "trigger: item" to be started by an item`);
    else started(item.event, item.id);
  }

  // The City's moods and reasons (8.38, D260), what `needs: news` and a chatter line's `city` and `reasons` name.
  const cityReasons = placeReasons(all, 'city');
  // Ferrstad's (8.42, D263), what `needs: news ferrstad` and a chatter line's `ferrstadReasons` name.
  const ferrstadReasons = placeReasons(all, 'ferrstad');
  /** @type {Record<string, Set<string>>} */
  const newsWords = { city: new Set([...MOOD_WORDS, ...cityReasons]), ferrstad: new Set([...MOOD_WORDS, ...ferrstadReasons]) };
  /** @param {string} where @param {any} need */
  const checkNeed = (where, need) => {
    if (need.kind === 'class' && !all.classes[need.id]) errors.push(`${where}: no class "${need.id}"`);
    if (need.kind === 'season' && !all.weather[need.id]) errors.push(`${where}: no season "${need.id}"`);
    if (need.kind === 'location' && !all.locations[need.id]) errors.push(`${where}: no location "${need.id}"`);
    if (need.kind === 'spot' && !Object.values(all.locations).some((l) => (l.spots ?? []).some((/** @type {{ id: string }} */ s) => s.id === need.id))) {
      errors.push(`${where}: no location has a spot "${need.id}"`);
    }
    if (need.kind === 'item' && !all.items[need.id]) errors.push(`${where}: no item "${need.id}"`);
    if (need.kind === 'caught' && need.fish && !all.fish[need.fish]) errors.push(`${where}: no fish "${need.fish}"`);
    if (need.kind === 'set' && !all.sets?.[need.set]) errors.push(`${where}: no set "${need.set}"`);
    if (need.kind === 'fish' && need.species && !all.fish[need.species]) errors.push(`${where}: no fish "${need.species}"`);
    if (need.kind === 'weather' && need.level !== 'temperature') {
      for (const v of [need.min, need.max]) if (v !== null && (v < 0 || v > 5)) errors.push(`${where}: ${need.level} goes from 0 to 5, not ${v}`);
    }
    if (need.kind === 'vendor' && !all.vendors?.[need.id]) errors.push(`${where}: no vendor "${need.id}"`);
    if (need.kind === 'perk' && !all.perks[need.id]) errors.push(`${where}: no perk "${need.id}"`);
    if (need.kind === 'news' && !newsWords[need.place ?? 'city'].has(need.word)) errors.push(`${where}: "${need.word}" is no mood or reason of ${need.place ?? 'city'} (content/rules/${need.place ?? 'city'}.json)`);
    if (need.kind === 'in-inn' && !all.people[need.id]) errors.push(`${where}: no person "${need.id}" in content/people/`);
    else if (need.kind === 'in-inn' && ON_THE_LIST && !ON_THE_LIST.has(need.id)) {
      errors.push(`${where}: "${need.id}" is never on the inn's list (REGULARS, CARAVAN_PEOPLE, GRAIN_TRADER in src/engine/inn.js), so in-inn never holds`);
    }
  };

  // Vendors (R18): their offers' needs are event words, read here once.
  for (const vendor of Object.values(all.vendors ?? {})) {
    const where = `content/vendors/${vendor.id}.json`;
    const loc = all.locations[vendor.location];
    if (!loc) errors.push(`${where}: no location "${vendor.location}"`);
    else if (!(loc.spots ?? []).some((/** @type {{ id: string }} */ s) => s.id === vendor.spot)) errors.push(`${where}: ${vendor.location} has no spot "${vendor.spot}"`);
    for (const offer of vendor.offers ?? []) {
      const at = `${where} (${offer.id})`;
      if (offer.gives.item && !all.items[offer.gives.item]) errors.push(`${at}: no item "${offer.gives.item}"`);
      if (offer.gives.buff && !all.buffs?.[offer.gives.buff]) errors.push(`${at}: no buff "${offer.gives.buff}"`);
      if (!offer.gives.item && !offer.gives.buff) errors.push(`${at}: gives nothing`);
      for (const cost of offer.costs) {
        if (cost.item && !all.items[cost.item]) errors.push(`${at}: no item "${cost.item}"`);
        if (!cost.item && !cost.fish) errors.push(`${at}: a cost is an item or a fish`);
        if (cost.fish && cost.fish !== 'any' && !all.fish[cost.fish]) errors.push(`${at}: no fish "${cost.fish}"`);
      }
      offer.needs = (offer.needs ?? []).map((/** @type {string} */ words) => {
        const need = parseNeed(words);
        if (typeof need === 'string') errors.push(`${at}: ${need}`);
        else checkNeed(at, need);
        return need;
      });
    }
  }
  // Places that come and go (8.17): a spot's needs are event words, read here once too.
  for (const loc of Object.values(all.locations)) {
    for (const spot of loc.spots ?? []) {
      if (!spot.needs) continue;
      const at = `content/locations/${loc.id}.json (${spot.id})`;
      spot.needs = spot.needs.map((/** @type {string} */ words) => {
        const need = parseNeed(words);
        if (typeof need === 'string') errors.push(`${at}: ${need}`);
        else checkNeed(at, need);
        return need;
      });
    }
  }
  // Hotspots (8.19, D194): their needs are event words too, read here once; what a tap does must exist.
  for (const loc of Object.values(all.locations)) {
    const views = [{ at: `content/locations/${loc.id}.json (hotspots)`, list: loc.hotspots }];
    for (const spot of loc.spots ?? []) {
      const at = `content/locations/${loc.id}.json (${spot.id})`;
      if (spot.hotspots && !spot.inside && loc.town) errors.push(`${at}: hotspots on a town's place need "inside": true, a view of its own`);
      // A fishing spot's own are drawn over its scene (8.20): what a tap there does goes elsewhere, never a walk.
      if (!loc.town) for (const h of spot.hotspots ?? []) if (h.go) errors.push(`${at} (${h.id}): "go" walks within a town; at the water, a tap's event says go:`);
      if (spot.inside && !loc.town) errors.push(`${at}: only a town's place is drawn inside`);
      views.push({ at: `${at} hotspots`, list: spot.hotspots });
    }
    if (loc.hotspots && !loc.town) errors.push(`content/locations/${loc.id}.json: hotspots are drawn only in a town's views`);
    for (const { at, list } of views) {
      const ids = new Set();
      for (const h of list ?? []) {
        const where = `${at} (${h.id})`;
        if (ids.has(h.id)) errors.push(`${where}: two hotspots called "${h.id}" in one view`);
        ids.add(h.id);
        if (h.x + h.w > 256 || h.y + h.h > 256) errors.push(`${where}: the box goes past the play area's 256×256`);
        if (h.event && h.go) errors.push(`${where}: "event" or "go": a tap does one thing`);
        if (h.event) {
          const event = all.events[h.event];
          if (!event) errors.push(`${where}: no event "${h.event}"`);
          else if (event.trigger !== 'tap') errors.push(`${where}: event "${h.event}" needs "trigger: tap" to be started by a hotspot`);
          else started(h.event, `${loc.id}/${h.id}`);
        }
        if (h.otherwise && !h.go) errors.push(`${where}: "otherwise" goes with "go": what a tap does while that spot isn't known`);
        if (h.otherwise) {
          const event = all.events[h.otherwise];
          if (!event) errors.push(`${where}: no event "${h.otherwise}"`);
          else if (event.trigger !== 'tap') errors.push(`${where}: event "${h.otherwise}" needs "trigger: tap" to be started by a hotspot`);
          else started(h.otherwise, `${loc.id}/${h.id}`);
        }
        if (h.go && !(loc.spots ?? []).some((/** @type {{ id: string }} */ s) => s.id === h.go)) errors.push(`${where}: ${loc.id} has no spot "${h.go}"`);
        if (h.person && !all.people[h.person]) errors.push(`${where}: no content/people/${h.person}.json`);
        if (h.person && h.shape !== 'figure') warnings.push(`${where}: "person" colours only a figure`);
        h.needs = (h.needs ?? []).map((/** @type {string} */ words) => {
          const need = parseNeed(words);
          if (typeof need === 'string') errors.push(`${where}: ${need}`);
          else checkNeed(where, need);
          return need;
        });
      }
    }
  }
  // Chatter (8.23, D199): each line's needs are event words, read here once; who says them must exist.
  /** @type {Set<string>} */
  const spoken = new Set();
  // A call (8.25, D201) is quieted by tapping who says it: a hotspot with an event or a way to go.
  /** @type {Set<string>} */
  const tapped = new Set();
  const speaks = (/** @type {string} */ where, /** @type {string | undefined} */ id, /** @type {boolean} */ canTap) => {
    if (!id) return;
    if (!all.chatter[id]) errors.push(`${where}: no content/chatter/${id}.json`);
    spoken.add(id);
    if (canTap) tapped.add(id);
  };
  for (const loc of Object.values(all.locations)) {
    for (const h of loc.hotspots ?? []) speaks(`content/locations/${loc.id}.json (${h.id})`, h.chatter, Boolean(h.event || h.go));
    for (const spot of loc.spots ?? []) for (const h of spot.hotspots ?? []) speaks(`content/locations/${loc.id}.json (${spot.id}, ${h.id})`, h.chatter, Boolean(h.event || h.go));
  }
  // The guests at the inn (8.34, D256): each says their group's file, named in code (crowdChatter, src/engine/crowd.js).
  for (const group of ['villagers', 'townsfolk', 'dwarves', 'kingdom', 'city', 'settlers', 'wildlands']) speaks('src/engine/crowd.js (crowdChatter)', `guest-${group}`, true);
  // A person tapped greets the player first (8.15, D277): greetingFor, src/engine/chatter.js.
  speaks('src/engine/chatter.js (GREETINGS)', 'greetings', true);
  for (const c of all.rules.champions?.classes ?? []) {
    speaks(`content/rules/champions.json (${c.id})`, c.chatter, false);
    if (all.chatter[c.chatter]?.lines.some((/** @type {any} */ l) => l.call)) errors.push(`content/rules/champions.json (${c.id}): "${c.chatter}" has calls, but a class fish can't be tapped to quiet them`);
  }
  for (const chatter of Object.values(all.chatter)) {
    const where = `content/chatter/${chatter.id}.json`;
    if (!spoken.has(chatter.id) && !chatter.retired) warnings.push(`${where}: no hotspot or class fish says it`);
    if (spoken.has(chatter.id) && !tapped.has(chatter.id) && chatter.lines.some((/** @type {any} */ l) => l.call && !l.retired)) warnings.push(`${where}: has calls, but no hotspot that says it can be tapped to quiet them`);
    const ids = new Set();
    for (const line of chatter.lines) {
      const at = `${where} (${line.id})`;
      if (ids.has(line.id)) errors.push(`${at}: two lines called "${line.id}"`);
      ids.add(line.id);
      for (const mood of line.moods ?? []) if (!all.rules.personality?.moods.includes(mood)) errors.push(`${at}: no mood "${mood}" in content/rules/personality.json`);
      // The peoples (8.15, D277): {race} only in a call or a greeting, said to another people; chatter fills no other
      // word. A greeting's standings only in the greetings.
      for (const m of String(line.text).matchAll(/\{([^{}]*)\}/g)) {
        if (!/^[Rr]ace(\|.+)?$/.test(m[1])) errors.push(`${at}: {${m[1]}}: chatter fills only {race}, {Race}, {race|word} and {Race|Word} (D277)`);
        else if (!line.call && chatter.id !== 'greetings') errors.push(`${at}: {${m[1]}} is said only in a call or a greeting, never in other chatter (D277)`);
      }
      if (line.standings && chatter.id !== 'greetings') errors.push(`${at}: "standings" is for greetings (content/chatter/greetings.json)`);
      if (line.peoples === 'same' && /\{[Rr]ace\}/.test(String(line.text))) errors.push(`${at}: a bare {race} is never said to one's own people, so "peoples": "same" never says it`);
      for (const reason of line.reasons ?? []) if (!cityReasons.has(reason)) errors.push(`${at}: no reason "${reason}" in content/rules/city.json`);
      for (const reason of line.ferrstadReasons ?? []) if (!ferrstadReasons.has(reason)) errors.push(`${at}: no reason "${reason}" in content/rules/ferrstad.json`);
      // Lines about who else is in (8.39, D261): `with` a group or a named person, `as` a tie's word someone has.
      for (const w of line.with ?? []) if (!GROUPS.includes(w) && !all.people?.[w]) errors.push(`${at}: with: "${w}" is no group nor person in content/people/`);
      if (line.as && !Object.values(all.people ?? {}).some((p) => (p.relationships ?? []).some((/** @type {{ as?: string }} */ r) => r.as === line.as))) {
        errors.push(`${at}: as: no one in content/people/ is "${line.as}" to a group`);
      }
      line.needs = (line.needs ?? []).map((/** @type {string} */ words) => {
        const need = parseNeed(words);
        if (typeof need === 'string') errors.push(`${at}: ${need}`);
        else checkNeed(at, need);
        return need;
      });
    }
  }
  for (const item of Object.values(all.items)) {
    if (item.use?.buff && !all.buffs?.[item.use.buff]) errors.push(`content/items/${item.id}.json: no buff "${item.use.buff}"`);
    // An item that calls up events (14.5): each one there, and not retired.
    for (const id of item.use?.events ?? []) {
      if (!all.events[id]) errors.push(`content/items/${item.id}.json: no event "${id}"`);
      else if (all.events[id].retired) errors.push(`content/items/${item.id}.json: event "${id}" is retired`);
    }
  }

  // What the player names (D250): `name: cat` anywhere makes {cat} a text word in every event.
  const named = new Set();
  for (const e of /** @type {any[]} */ (Object.values(all.events))) {
    for (const sl of /** @type {any[]} */ (Object.values(e.slides))) for (const c of sl.choices) for (const f of c.effects) if (f.kind === 'name') named.add(f.id);
  }
  for (const event of Object.values(all.events)) {
    const where = `content/events/${event.id}.md`;
    for (const need of event.needs) checkNeed(where, need);
    if (event.face && !all.people[event.face]) errors.push(`${where}: "face: ${event.face}", but there is no content/people/${event.face}.json`);
    if (event.trigger === 'needs' && event.needs.length === 0) errors.push(`${where}: "trigger: needs" with no needs would start at once`);
    if (event.trigger === 'needs' && !event.once && !event.again && !event.retired) warnings.push(`${where}: "trigger: needs" with "once: false" starts again after every cast while its needs are met`);
    if ((event.trigger === 'meter' || event.trigger === 'item' || event.trigger === 'tap' || event.trigger === 'catch') && !event.retired && !startedBy.has(event.id)) warnings.push(`${where}: nothing starts it`);
    if (event.trigger === 'arrive' && !event.needs.some((/** @type {any} */ n) => n.kind === 'location' || n.kind === 'spot')) {
      warnings.push(`${where}: "trigger: arrive" with no "needs: location" or "needs: spot" starts on arriving anywhere`);
    }
    /** Placeholders and the needs of conditional text. @param {string} at @param {any[]} parts */
    const checkText = (at, parts) => {
      for (const part of parts) {
        const strings = typeof part === 'string' ? [part] : [part.text, part.otherwise ?? ''];
        if (typeof part !== 'string') for (const need of part.needs) checkNeed(at, need);
        for (const s of strings) {
          for (const m of s.matchAll(/\{(\w+)\}/g)) {
            if (!(m[1] in PLACEHOLDERS) && !named.has(m[1])) errors.push(`${at}: no placeholder {${m[1]}} (known: ${[...Object.keys(PLACEHOLDERS), ...named].join(', ')}; a name the player types is "name: ${m[1]}" in a choice)`);
            // Whose name {stranger} is, the front matter says (8.30, D231).
            if (m[1] === 'stranger' && !event.stranger) errors.push(`${at}: {stranger} with no "stranger:" in the front matter to say who`);
            // No one calls someone of their own people by their people (8.15, D277): a person speaking (`face:`)
            // says {race|word}, the word for when the player is of their people.
            if ((m[1] === 'race' || m[1] === 'Race') && event.face) errors.push(`${at}: a bare {${m[1]}} where ${event.face} speaks; write {${m[1]}|word}, the word said when the player is of their people (D277)`);
          }
          for (const m of s.matchAll(/\{(\w+)\|([^{}]*)\}/g)) {
            if (m[1] !== 'race' && m[1] !== 'Race') errors.push(`${at}: {${m[1]}|…}: only {race|word} and {Race|Word} take a word (D277)`);
            else if (!m[2].trim()) errors.push(`${at}: {${m[1]}|} with no word`);
          }
        }
      }
    };
    checkText(`${where} (title)`, event.title);
    const reached = new Set([event.first]);
    for (const [id, slide] of Object.entries(event.slides)) {
      const s = /** @type {any} */ (slide);
      checkText(`${where} (${id})`, s.text);
      // `art` names an icon, event/<art>, in src/scene/icons.js (D142); test/hud.test.js checks it's there.
      for (const choice of s.choices) {
        checkText(`${where} (${id})`, choice.text);
        reached.add(choice.to);
        for (const need of choice.needs) checkNeed(`${where} (${id})`, need);
        for (const effect of choice.effects) {
          // A miss or a loss has its own slide (D192, 14.1).
          if (effect.kind === 'roll' || effect.kind === 'play' || effect.kind === 'catch') reached.add(effect.else);
          if (effect.kind === 'pool' && !all.fish[effect.species]) errors.push(`${where} (${id}): no fish "${effect.species}"`);
          if (effect.kind === 'release' && event.trigger !== 'catch') errors.push(`${where} (${id}): "release: fish" lets go the fish a "trigger: catch" event is about; this one has none`);
          if ((effect.kind === 'play' || effect.kind === 'catch') && effect.species && !all.fish[effect.species]) errors.push(`${where} (${id}): no fish "${effect.species}"`);
          if (effect.kind === 'play' && effect.setup?.rivalFish && !all.fish[effect.setup.rivalFish]) errors.push(`${where} (${id}): no fish "${effect.setup.rivalFish}"`);
          if (effect.kind === 'table' && all.tables[effect.table]?.kind !== 'loot') errors.push(`${where} (${id}): no loot table "${effect.table}"`);
          if (effect.kind === 'item' && !all.items[effect.id]) errors.push(`${where} (${id}): no item "${effect.id}"`);
          if (effect.kind === 'fish' && effect.species && !all.fish[effect.species]) errors.push(`${where} (${id}): no fish "${effect.species}"`);
          if (effect.kind === 'land' && !all.fish[effect.species]) errors.push(`${where} (${id}): no fish "${effect.species}"`);
          if (effect.kind === 'go') {
            const loc = all.locations[effect.location];
            if (!loc) errors.push(`${where} (${id}): no location "${effect.location}"`);
            else if (effect.spot && !(loc.spots ?? []).some((/** @type {{ id: string }} */ s) => s.id === effect.spot)) {
              errors.push(`${where} (${id}): ${effect.location} has no spot "${effect.spot}"`);
            }
          }
          if (effect.kind === 'trade' && all.tables[effect.table]?.kind !== 'rewards') errors.push(`${where} (${id}): no rewards table "${effect.table}"`);
          if (effect.kind === 'place' && !all.locations[effect.location]) errors.push(`${where} (${id}): no location "${effect.location}"`);
          if (effect.kind === 'set' && !all.sets?.[effect.set]) errors.push(`${where} (${id}): no set "${effect.set}"`);
          if (effect.kind === 'buff' && !all.buffs?.[effect.id]) errors.push(`${where} (${id}): no buff "${effect.id}"`);
          if (effect.kind === 'act' && !all.rules.reputation?.acts?.[effect.id]) errors.push(`${where} (${id}): no act "${effect.id}" in content/rules/reputation.json`);
          if (effect.kind === 'shop' && !all.vendors?.[effect.id]) errors.push(`${where} (${id}): no vendor "${effect.id}"`);
          if (effect.kind === 'sleep' && !all.buffs?.rested) errors.push(`${where} (${id}): sleeping gives the buff "rested", and there is none`);
          if (effect.kind === 'learn') {
            const loc = all.locations[effect.location];
            const there = !loc
              ? false
              : effect.what === 'spot'
                ? (loc.spots ?? []).some((/** @type {{ id: string }} */ s) => s.id === effect.id)
                : effect.what === 'fish'
                  ? Boolean(all.fish[effect.id])
                  : Boolean(all.items[effect.id]);
            if (!there) errors.push(`${where} (${id}): nothing to learn: ${effect.what} "${effect.id}" at "${effect.location}"`);
          }
        }
      }
      if (!s.choices.some((/** @type {any} */ c) => c.needs.length === 0)) {
        warnings.push(`${where} (${id}): every choice has a requirement, so a player could be stuck`);
      }
    }
    for (const id of Object.keys(event.slides)) if (!reached.has(id)) warnings.push(`${where}: nothing leads to slide "${id}"`);
  }
}

/**
 * An event's text into the string table: event.frog.title,
 * event.frog.start.text, event.frog.start.0 (the first choice). Text in
 * several parts (D88) gets a key per part, `.text.1`, and a conditional
 * part's otherwise `.text.1.else`.
 * @param {any} event  A copy, changed in place.
 * @param {Record<string, string>} strings
 */
export function eventText(event, strings) {
  const key = `event.${event.id}`;
  /** @param {any[]} parts @param {string} base */
  const move = (parts, base) => {
    if (parts.length === 1 && typeof parts[0] === 'string') {
      strings[base] = parts[0];
      return [base];
    }
    return parts.map((part, n) => {
      if (typeof part === 'string') {
        strings[`${base}.${n}`] = part;
        return `${base}.${n}`;
      }
      strings[`${base}.${n}`] = part.text;
      const out = { needs: part.needs, text: `${base}.${n}` };
      if (part.otherwise === undefined) return out;
      strings[`${base}.${n}.else`] = part.otherwise;
      return { ...out, otherwise: `${base}.${n}.else` };
    });
  };
  event.title = move(event.title, `${key}.title`);
  for (const [id, slide] of Object.entries(event.slides)) {
    const s = /** @type {any} */ (slide);
    s.text = move(s.text, `${key}.${id}.text`);
    s.choices.forEach((/** @type {any} */ c, /** @type {number} */ n) => {
      c.text = move(c.text, `${key}.${id}.${n}`);
    });
  }
}

/**
 * Replaces the text at `path` with its string key, and files the text under
 * that key.
 * @param {any} node
 * @param {string[]} path
 * @param {string} key
 * @param {Record<string, string>} strings
 */
function moveText(node, path, key, strings) {
  if (node == null) return;
  const [step, ...rest] = path;
  if (step === '#' || step === '@') {
    if (!Array.isArray(node)) return;
    node.forEach((child, i) => {
      const childKey = `${key}.${step === '#' ? i : child.id}`;
      if (rest.length === 0) {
        strings[childKey] = child;
        node[i] = childKey;
      } else moveText(child, rest, childKey, strings);
    });
    return;
  }
  if (rest.length === 0) {
    if (typeof node[step] !== 'string') return;
    strings[`${key}.${step}`] = node[step];
    node[step] = `${key}.${step}`;
  } else moveText(node[step], rest, `${key}.${step}`, strings);
}

/** The generated files, path -> text. */
export function generatedFiles({ bundle, strings, placeholders, quests }) {
  const content =
    '// Generated by `npm run content` from content/ (docs/decisions.md, D43). Don\'t edit\n' +
    '// this file: edit content/ and run it again. Text is replaced by keys into\n' +
    '// `strings` (D46).\n\n' +
    `export const content = ${JSON.stringify(bundle, null, 2)};\n\n` +
    `/** @type {Record<string, Record<string, string>>} */\n` +
    `export const strings = ${JSON.stringify({ en: strings }, null, 2)};\n\n` +
    '/** String keys whose text is a placeholder (D124); ?ph marks them. */\n' +
    `export const placeholderKeys = ${JSON.stringify(placeholders?.keys ?? [], null, 2)};\n`;
  return {
    [GENERATED]: content,
    [VALUES_SCHEMA]: JSON.stringify(gameValuesSchema(), null, 2) + '\n',
    [PLACEHOLDERS_DOC]: placeholdersMarkdown(placeholders ?? { rows: [] }),
    ...(quests !== undefined ? { [QUESTS_DOC]: quests } : {}),
  };
}

// ---------- The overview page ----------

const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * @param {string} title
 * @param {string[]} head
 * @param {unknown[][]} rows
 */
function table(title, head, rows) {
  return `<h2>${esc(title)} <small>(${rows.length})</small></h2>
<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}</tbody></table>`;
}

export function overviewHtml({ all, foundAt }) {
  const where = (id) => (foundAt.get(id) ?? []).join(', ') || '(nowhere)';
  const effects = (item) =>
    (item.effects ?? []).map((e) => `${e.value} ${typeof e.add === 'number' && e.add > 0 ? '+' : ''}${e.add}`).join('; ');
  const prefers = (f) => Object.values(f.prefers ?? {}).map((words) => words.join('/')).join(', ');
  const fish = Object.values(all.fish).map((f) => [
    f.id, f.name, f.rarity, f.size.min, f.size.max, f.difficulty, prefers(f), where(f.id), f.icon ?? '',
  ]);
  const items = Object.values(all.items).map((i) => [
    i.id, i.category, i.name, i.rarity, i.value, i.unique ? 'yes' : '', i.xp ?? '', effects(i), where(i.id), i.icon ?? '',
  ]);
  const locations = Object.values(all.locations).map((l) => [
    l.id, l.name, l.biteThreshold, l.treasureThreshold, l.fish.length, l.treasure.length, l.junk.length, l.emptyHook,
    (l.spots ?? []).map((s) => s.id).join(', '),
  ]);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content overview</title>
<style>
  body { font: 14px/1.4 system-ui, sans-serif; margin: 16px; background: #14232b; color: #e8f4f0; }
  table { border-collapse: collapse; margin-bottom: 24px; }
  th, td { padding: 3px 8px; border-bottom: 1px solid #2c4f5e; text-align: left; vertical-align: top; }
  th { cursor: pointer; position: sticky; top: 0; background: #1d3540; }
  th:hover { color: #ffd36b; }
  small { color: #9cbcc4; font-weight: normal; }
</style></head><body>
<h1>Content overview</h1>
<p><small>Generated by npm run content. Click a column to sort.</small></p>
${table('Fish', ['id', 'name', 'rarity', 'min cm', 'max cm', 'difficulty', 'prefers', 'found at', 'icon'], fish)}
${table('Items', ['id', 'category', 'name', 'rarity', 'value', 'unique', 'xp', 'effects', 'found at', 'icon'], items)}
${table('Locations', ['id', 'name', 'bite at', 'treasure at', 'fish', 'treasure', 'junk', 'empty hook', 'spots'], locations)}
<script>
for (const th of document.querySelectorAll('th')) {
  th.addEventListener('click', () => {
    const body = th.closest('table').tBodies[0];
    const col = th.cellIndex;
    const asc = th.dataset.dir !== 'asc';
    th.dataset.dir = asc ? 'asc' : 'desc';
    const value = (row) => row.cells[col].textContent;
    const rows = [...body.rows].sort((a, b) => {
      const x = value(a), y = value(b);
      const n = x !== '' && y !== '' && !isNaN(x) && !isNaN(y) ? x - y : x.localeCompare(y);
      return asc ? n : -n;
    });
    body.append(...rows);
  });
}
</script>
</body></html>
`;
}

// ---------- Command line ----------

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await buildContent();
  for (const w of result.warnings) console.log(`warning  ${w}`);
  for (const e of result.errors) console.log(`ERROR    ${e}`);
  if (result.errors.length) {
    console.log(`\n${result.errors.length} error(s); nothing written.`);
    process.exit(1);
  }
  for (const [path, text] of Object.entries(generatedFiles(result))) {
    await mkdir(dirname(join(ROOT, path)), { recursive: true });
    await writeFile(join(ROOT, path), text, 'utf8');
  }
  await mkdir(join(ROOT, 'dist'), { recursive: true });
  await writeFile(join(ROOT, 'dist/content-overview.html'), overviewHtml(result), 'utf8');

  const count = (kind) => Object.keys(result.all[kind]).length;
  console.log(
    `\n${count('fish')} fish, ${count('items')} items, ${count('locations')} location(s), ${count('tables')} table(s), ${count('events')} event(s); ` +
      `${Object.keys(result.strings).length} strings.`,
  );
  const art = Object.entries(result.missingArt).filter(([, n]) => n > 0);
  if (art.length) console.log(`No art yet: ${art.map(([kind, n]) => `${n} ${kind}`).join(', ')} (default icons used).`);
  console.log(`${result.placeholders.rows.length} placeholder(s), listed in ${PLACEHOLDERS_DOC}.`);
  console.log(`Written: ${GENERATED}, ${VALUES_SCHEMA}, ${PLACEHOLDERS_DOC}, ${QUESTS_DOC}, dist/content-overview.html`);
}
