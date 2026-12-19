// @ts-check
// The ?dev bench (docs/spec.md, R9.5; DEV_PLAN 3.4): every game value, the
// world, the character and the inventory, for tuning by hand (D27). Game value
// changes are overrides added on top of everything else and never saved;
// changes to the world, character and inventory are made to the saved game.
//
// Development only: none of this is reachable without ?dev.

import { content } from './generated/content.js';
import { t } from './strings.js';
import { GAME_VALUES } from './engine/values.js';
import { travel, valuesFor } from './engine/game.js';
import { weatherWords } from './engine/tables.js';
import { diceFrom, levelFor } from './engine/state.js';
import { weatherAt } from './engine/weather.js';
import { cityMood, heardMood, reasonName } from './engine/city.js';
import { breadbasketGrade } from './engine/harvest.js';
import { windFrom, windKind } from './engine/wind.js';
import { clockOf, TIME } from './engine/time.js';
import { EQUIPMENT_SLOTS, quickEquip } from './engine/equipment.js';
import { METER_FIRES, startEvent } from './engine/events.js';
import { owedLevels } from './engine/perks.js';
import { championRules, maybeChampion, poolKey } from './engine/champions.js';
import { bringFeature, partFish, waterAt } from './engine/features.js';
import { passTime } from './engine/passage.js';
import { hasWater, partKey, shadowsOf, shoalsIn, tendPool } from './engine/pool.js';
import { spawningNow, waterNow } from './engine/spawning.js';
import { rollFish, sizeBands } from './engine/fish.js';

/** @typedef {import('./engine/state.js').GameState} GameState */

/**
 * @param {HTMLElement} root
 * @param {Object} api
 * @param {() => GameState | null} api.getState
 * @param {(state: GameState) => void} api.setState  Ignored while a cast is in progress.
 * @param {Record<string, number>} api.overrides  Game value -> amount added; read by the page for every cast.
 * @param {() => import('./engine/values.js').Source[]} api.extraSources
 * @param {() => void} api.onChange
 */
export function createBench(root, { getState, setState, overrides, extraSources, onChange }) {
  /** @param {(s: GameState) => GameState} change */
  const edit = (change) => {
    const s = getState();
    if (s) setState(change(structuredClone(s)));
  };

  /** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {Record<string, any>} [props] @param {(Node | string)[]} [kids] */
  function el(tag, props = {}, kids = []) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  }
  /** @param {string} text @param {() => void} onclick */
  const button = (text, onclick) => el('button', { type: 'button', textContent: text, onclick });
  /** @param {string} title @param {(Node | string)[]} kids */
  const section = (title, kids) => el('section', { className: 'bench-section' }, [el('h3', { textContent: title }), ...kids]);

  // ---------- Seed ----------
  const seedLine = el('p', { className: 'dev-seed' });

  // ---------- Game values ----------
  /** @type {Record<string, HTMLInputElement>} */
  const valueInputs = {};
  const presets = el('div', { className: 'dev-presets' }, [
    button('Tight strikes', () => setOverride({ reactionFast: 350, reactionOk: 700 })),
    button('Default', () => setOverride({ reactionFast: 450, reactionOk: 900 })),
    button('Lenient strikes', () => setOverride({ reactionFast: 600, reactionOk: 1200 })),
    button('Clear overrides', () => {
      for (const k of Object.keys(overrides)) delete overrides[k];
      onChange();
    }),
  ]);
  const valueGrid = el('div', { className: 'dev-fields' });
  for (const name of Object.keys(GAME_VALUES)) {
    const input = el('input', { type: 'number', id: `dev-${name}` });
    input.addEventListener('change', () => setOverride({ [name]: Number(input.value) }));
    valueInputs[name] = input;
    valueGrid.append(el('label', { htmlFor: input.id, textContent: `${t(`value.${name}`)} (${name})` }), input);
  }

  /**
   * Sets values to these totals, by changing their overrides.
   * @param {Record<string, number>} totals
   */
  function setOverride(totals) {
    const s = getState();
    if (!s) return;
    const now = valuesFor(s, extraSources()).flat;
    for (const [name, total] of Object.entries(totals)) overrides[name] = (overrides[name] ?? 0) + total - now[name];
    onChange();
  }

  // ---------- World ----------
  const locationSelect = el('select', { id: 'dev-location' });
  for (const loc of Object.values(content.locations)) locationSelect.append(el('option', { value: loc.id, textContent: t(loc.name) }));
  const spotSelect = el('select', { id: 'dev-spot' });
  // Moving counts as arriving, for `trigger: arrive` events (D89); a new
  // location starts at its first spot (D101).
  locationSelect.addEventListener('change', () =>
    edit((s) => travel(s, locationSelect.value, content.locations[locationSelect.value].spots[0].id, { force: true }).state),
  );
  spotSelect.addEventListener('change', () => edit((s) => travel(s, s.location, spotSelect.value, { force: true }).state));

  const seasonSelect = el('select');
  for (const season of Object.values(content.weather).sort((a, b) => a.order - b.order)) {
    seasonSelect.append(el('option', { value: season.id, textContent: t(season.name) }));
  }
  const cellSelect = el('select');
  seasonSelect.addEventListener('change', fillCells);
  function fillCells() {
    const season = content.weather[seasonSelect.value];
    cellSelect.replaceChildren(
      ...season.weathers.map((/** @type {{ name: string }} */ w, i) => el('option', { value: String(i), textContent: `${i}: ${t(w.name)}` })),
    );
  }
  const setWeather = button('Set weather', () =>
    edit((s) => {
      const { dice, commit } = diceFrom(s);
      return { ...s, weather: weatherAt(seasonSelect.value, Number(cellSelect.value), dice.weather), streams: commit() };
    }),
  );
  /**
   * Time passes as it does in the game, half an hour at a step: the weather and the water move, buffs run out,
   * and every pool takes its turns (D157).
   * @param {number} minutes
   */
  const later = (minutes) =>
    edit((s) => {
      const { dice, commit } = diceFrom(s);
      passTime(s, minutes, dice);
      s.streams = commit();
      return s;
    });
  /** On to the next part of the day: one turn for every pool. */
  const nextPart = () =>
    edit((s) => {
      const { dice, commit } = diceFrom(s);
      const part = partKey(s);
      for (let i = 0; i < 48 && partKey(s) === part; i++) passTime(s, TIME.castMinutes, dice);
      s.streams = commit();
      return s;
    });

  // ---------- The pool here (D139, D156, D157) ----------
  const poolLine = el('p');
  const poolFishSelect = el('select', { id: 'dev-pool-fish' });
  for (const f of Object.values(content.fish).sort((a, b) => t(a.name).localeCompare(t(b.name)))) {
    poolFishSelect.append(el('option', { value: f.id, textContent: `${t(f.name)}${f.predator ? ' (predator)' : ''}${f.shoals ? ' (shoals)' : ''}` }));
  }
  const poolBandSelect = el('select', { id: 'dev-pool-band' });
  poolBandSelect.append(el('option', { value: '', textContent: 'any size' }));
  sizeBands().forEach((/** @type {{ id: string }} */ b, /** @type {number} */ i) => poolBandSelect.append(el('option', { value: String(i), textContent: b.id })));
  /**
   * Wild fish of the chosen kind into the pool here, as the pool's own are rolled; the pool finds them a place.
   * @param {number} count
   */
  const addToPool = (count) =>
    edit((s) => {
      if (!hasWater(s)) return s;
      tendPool(s);
      const { dice, commit } = diceFrom(s);
      const key = poolKey(s);
      const band = poolBandSelect.value === '' ? null : Number(poolBandSelect.value);
      const fish = [];
      for (let i = 0; i < count; i++) {
        let one = rollFish(poolFishSelect.value, { fishSizeBand: 0, fishDifficulty: 0, fishXp: 0 }, dice.pool, { condition: dice.condition });
        // A chosen size: rolled until it comes up, a hundred tries at most.
        for (let n = 0; band !== null && one.band !== band && n < 100; n++) one = rollFish(poolFishSelect.value, { fishSizeBand: 0, fishDifficulty: 0, fishXp: 0 }, dice.pool, { condition: dice.condition });
        fish.push({ ...one, wild: true });
      }
      s.escaped = { ...s.escaped, [key]: [...(s.escaped[key] ?? []), ...fish] };
      s.streams = commit();
      tendPool(s);
      return s;
    });
  /** The pool here as if never looked at: stocked anew on the next redraw. */
  const restock = () =>
    edit((s) => {
      const key = poolKey(s);
      const { [key]: gone, ...pools } = s.pools;
      s.pools = pools;
      s.escaped = { ...s.escaped, [key]: (s.escaped[key] ?? []).filter((f) => f.of !== undefined) };
      return s;
    });
  const emptyPool = () =>
    edit((s) => {
      const key = poolKey(s);
      s.escaped = { ...s.escaped, [key]: (s.escaped[key] ?? []).filter((f) => f.of !== undefined) };
      return s;
    });
  const clockLine = el('p');

  const featureSelect = el('select', { id: 'dev-feature' });
  // Retired features are left out: the old schools among them (D203); schools now form in the pool (D157).
  for (const f of Object.values(content.features)) if (!f.retired) featureSelect.append(el('option', { value: f.id, textContent: `${f.kind}: ${t(f.name)}` }));
  const spawnFeature = button('Spawn in the middle', () =>
    edit((s) => {
      const def = content.features[featureSelect.value];
      // The middle of this spot's water: a painted spot's is lower down (D115, D117).
      const water = waterAt(s.location, s.spot);
      const x = Math.round((water.x0 + water.x1) / 2);
      const y = Math.round((water.y0 + water.y1) / 2);
      // Its fish come into the pool with it (D156); told apart from another spawned on the same cast.
      const { dice, commit } = diceFrom(s);
      const feature = bringFeature(s, def.id, { x, y }, dice.features, dice.condition);
      while (s.features.some((f) => f !== feature && f.born === feature.born)) feature.born += 0.01;
      s.streams = commit();
      return s;
    }),
  );
  const featuresLine = el('p');

  // Class fish (D114): one of a class, for certain, wherever on the water.
  const championSelect = el('select', { id: 'dev-champion' });
  for (const c of championRules().classes) championSelect.append(el('option', { value: c.id, textContent: t(c.name) }));
  const spawnChampion = Object.assign(button('Spawn', () =>
    edit((s) => {
      const { dice, commit } = diceFrom(s);
      maybeChampion(s, dice.champions, waterAt(s.location, s.spot), { only: championSelect.value });
      return { ...s, streams: commit() };
    }),
  ), { id: 'dev-champion-spawn' });
  const clearChampions = button('Clear', () =>
    edit((s) => {
      const champions = { ...s.champions };
      delete champions[poolKey(s)];
      return { ...s, champions };
    }),
  );

  // ---------- Character ----------
  const xpInput = el('input', { type: 'number', min: '0', id: 'dev-xp' });
  xpInput.addEventListener('change', () => edit((s) => ({ ...s, character: { ...s.character, xp: Math.max(0, Number(xpInput.value)) } })));
  const luckInput = el('input', { type: 'number', id: 'dev-luck' });
  luckInput.addEventListener('change', () => edit((s) => ({ ...s, character: { ...s.character, luck: Number(luckInput.value) } })));
  const statsLine = el('p');

  // Any perk, whatever the class or level: a class perk at its own level, a
  // universal one at the first universal level without a perk (or above the
  // last, if they're all taken), replacing whatever was there (D96).
  const perkSelect = el('select', { id: 'dev-perk' });
  for (const p of Object.values(content.perks).sort((a, b) => a.class.localeCompare(b.class) || (a.level ?? 0) - (b.level ?? 0))) {
    perkSelect.append(el('option', { value: p.id, textContent: `${p.class}${p.level ? ` L${p.level}` : ''} ${p.kind}: ${t(p.name)}` }));
  }
  const grantPerk = button('Grant perk', () =>
    edit((s) => {
      const p = content.perks[perkSelect.value];
      let level = p.level;
      if (level === undefined) {
        const universal = content.rules.levels.universal;
        level = universal.find((/** @type {number} */ l) => !s.character.perks[l]) ?? 100 + Object.keys(s.character.perks).length;
      }
      s.character.perks = { ...s.character.perks, [level]: p.id };
      return s;
    }),
  );
  const clearPerks = button('Clear perks', () => edit((s) => ((s.character.perks = {}), s)));
  const resetCooldowns = button('Reset cooldowns', () => edit((s) => ({ ...s, cooldowns: {} })));

  // ---------- Inventory ----------
  const itemSelect = el('select');
  for (const item of Object.values(content.items).sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id))) {
    itemSelect.append(el('option', { value: item.id, textContent: `${item.category}: ${t(item.name)}${item.slot ? ` [${item.slot}]` : ''}` }));
  }
  /** @param {GameState} s @param {string} id @param {number} [count] */
  const toBags = (s, id, count = 1) => {
    const stack = s.bags.find((b) => b.id === id);
    if (stack) stack.count += count;
    else s.bags.push({ id, count });
  };
  const addItem = button('Add to bags', () => edit((s) => (toBags(s, itemSelect.value), s)));
  const addTen = button('Add 10', () => edit((s) => (toBags(s, itemSelect.value, 10), s)));
  // Into the bags, then into its slot, as a right-click would (D83).
  const equipItem = button('Equip', () =>
    edit((s) => {
      if (!content.items[itemSelect.value].slot) return s;
      toBags(s, itemSelect.value);
      return quickEquip(s, s.bags.findIndex((b) => b.id === itemSelect.value)).state;
    }),
  );
  // Every item that goes in a slot, one of each, for trying the slots out.
  const addEquippable = button('Add every equippable item', () =>
    edit((s) => {
      for (const item of Object.values(content.items)) if (item.slot && !item.retired) toBags(s, item.id, item.slot === 'bait' ? 10 : 1);
      return s;
    }),
  );
  const inventoryLine = el('p');

  // ---------- Events ----------
  const eventSelect = el('select', { id: 'dev-event' });
  for (const event of Object.values(content.events)) {
    eventSelect.append(el('option', { value: event.id, textContent: `${event.id} (${event.trigger})` }));
  }
  const eventsLine = el('p');
  const classSelect = el('select', { id: 'dev-class' });
  for (const c of Object.values(content.classes)) classSelect.append(el('option', { value: c.id, textContent: t(c.name.m) }));
  classSelect.addEventListener('change', () => edit((s) => ((s.character.classId = classSelect.value), s)));

  // ---------- Buffs ----------
  const buffsLine = el('p');
  let buffCount = 0;
  const addBuff = (/** @type {'casts' | 'ms' | 'debuff'} */ kind) =>
    edit((s) => {
      buffCount++;
      const buff = { id: `test-buff-${buffCount}`, source: 'dev', effects: [{ value: 'fishFind', add: 4 }] };
      if (kind === 'casts') s.buffs.push({ ...buff, casts: 3 });
      else if (kind === 'ms') s.buffs.push({ ...buff, ms: 120_000 });
      else s.buffs.push({ ...buff, id: `test-debuff-${buffCount}`, effects: [{ value: 'fishFind', add: -2 }], ms: 90_000, debuff: true });
      return s;
    });

  root.append(
    section('Seed', [seedLine]),
    section('Game values (overrides, not saved)', [presets, valueGrid]),
    section('World', [
      el('div', { className: 'dev-row' }, ['Location ', locationSelect, ' spot ', spotSelect]),
      el('div', { className: 'dev-row' }, [seasonSelect, cellSelect, setWeather]),
      el('div', { className: 'dev-row' }, [
        button('Next part of the day', nextPart),
        button('+1 hour', () => later(60)),
        button('+6 hours', () => later(360)),
        button('+1 day', () => later(24 * 60)),
        button('+1 season', () => later(TIME.seasonDays * 24 * 60)),
      ]),
      clockLine,
      el('div', { className: 'dev-row' }, ['Surface feature ', featureSelect, spawnFeature, button('Clear', () =>
        edit((s) => {
          partFish(s);
          return { ...s, features: [] };
        }),
      )]),
      featuresLine,
      el('div', { className: 'dev-row' }, ['Class fish ', championSelect, spawnChampion, clearChampions]),
    ]),
    section('The pool here', [
      poolLine,
      el('div', { className: 'dev-row' }, [poolFishSelect, poolBandSelect, button('Add 1', () => addToPool(1)), button('Add 3', () => addToPool(3))]),
      el('div', { className: 'dev-row' }, [button('Stock anew', restock), button('Empty', emptyPool)]),
    ]),
    section('Character', [el('div', { className: 'dev-fields' }, [el('label', { htmlFor: 'dev-xp', textContent: 'XP' }), xpInput, el('label', { htmlFor: 'dev-luck', textContent: 'Luck' }), luckInput, el('label', { htmlFor: 'dev-class', textContent: 'Class' }), classSelect]), statsLine, el('div', { className: 'dev-row' }, [perkSelect, grantPerk, clearPerks, resetCooldowns])]),
    section('Inventory', [
      el('div', { className: 'dev-row' }, [itemSelect, addItem, addTen, equipItem]),
      el('div', { className: 'dev-row' }, [addEquippable]),
      inventoryLine,
      el('div', { className: 'dev-row' }, [
        button('Empty bucket', () => edit((s) => ({ ...s, bucket: [] }))),
        button('Fill bucket', () =>
          edit((s) => {
            const room = valuesFor(s, extraSources()).flat.bucketSize - s.bucket.reduce((n, b) => n + b.count, 0);
            for (let i = 0; i < room; i++) s.bucket.push({ fish: { species: 'roach', subname: -1, band: 2, size: 15 + (i % 10), difficulty: 1, xp: 1, rarity: 'common' }, count: 1 });
            return s;
          }),
        ),
        // Something to put on the hook (R13.4, D41).
        button('Tiny fish', () =>
          edit((s) => {
            s.bucket.push({ fish: { species: 'roach', subname: -1, band: 0, size: 6, difficulty: 1, xp: 1, rarity: 'poor' }, count: 1 });
            return s;
          }),
        ),
      ]),
    ]),
    section('Events', [
      el('div', { className: 'dev-row' }, [eventSelect, button('Start', () => edit((s) => startEvent(s, eventSelect.value)))]),
      el('div', { className: 'dev-row' }, [
        button('Fill the meter', () => edit((s) => ({ ...s, eventMeter: METER_FIRES }))),
        button('Forget seen events', () => edit((s) => ({ ...s, eventsSeen: {} }))),
        button('Clear flags and timers', () => edit((s) => ({ ...s, flags: {}, timers: {} }))),
      ]),
      // The old cat's arc (8.9, D251): its trust, the stages on the square, and the cat at the inn's hearth.
      el('div', { className: 'dev-row' }, [
        'Old cat ',
        ...[0, 3, 6, 10, 14].map((n) => button(`trust ${n}`, () => edit((s) => ({ ...s, flags: { ...s.flags, 'cat-met': true, 'cat-trust': n } })))),
        button('at the inn', () => edit((s) => ({ ...s, flags: { ...s.flags, 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, names: { ...s.names, cat: s.names?.cat ?? 'Cat' } }))),
        button('a new day for it', () =>
          edit((s) => {
            const { 'cat-fed': _fed, 'cat-petted': _petted, ...timers } = s.timers ?? {};
            return { ...s, timers };
          }),
        ),
      ]),
      eventsLine,
    ]),
    section('Buffs', [el('div', { className: 'dev-row' }, [button('+ Fish Find buff, 3 casts', () => addBuff('casts')), button('+ Fish Find buff, 2 min', () => addBuff('ms')), button('+ debuff, 90 s', () => addBuff('debuff'))]), buffsLine]),
  );

  return {
    /** Shows the state as it is now. */
    refresh() {
      const s = getState();
      if (!s) return;
      seedLine.textContent = `Seed ${s.seed}. A new game from it: ?dev&seed=${s.seed} with no save (New game first).`;

      const values = valuesFor(s, extraSources());
      for (const [name, input] of Object.entries(valueInputs)) {
        if (document.activeElement !== input) input.value = String(values.flat[name]);
        input.classList.toggle('overridden', Boolean(overrides[name]));
      }

      locationSelect.value = s.location;
      const spots = content.locations[s.location].spots ?? [];
      spotSelect.replaceChildren(
        ...spots.map((/** @type {{ id: string, name: string }} */ sp) => el('option', { value: sp.id, textContent: t(sp.name) })),
      );
      spotSelect.value = s.spot ?? '';
      if (!seasonSelect.value || cellSelect.options.length === 0) {
        seasonSelect.value = s.weather.season;
        fillCells();
      }
      // The weekday the HUD hides (D202).
      const c = clockOf(s);
      clockLine.textContent =
        `Year ${c.year}, ${c.season} day ${c.day} (${t(`weekday.${c.weekday}`)}), ${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')} (${c.partOfDay}). ` +
        `Weather: ${s.weather.season} #${s.weather.cell}, temperature ${s.weather.temperature}, wind ${s.weather.wind} ${windFrom(s.wind) === null ? 'variable' : `from ${windFrom(s.wind)}°, ${windKind(s.wind)}`} (cell ${s.wind}), ` +
        `clouds ${s.weather.clouds}, precipitation ${s.weather.precipitation} (${weatherWords(s.weather).join(', ') || 'no weather words'}). ` +
        // The City's mood (D260): the true one and what the inn has heard, which may lag weeks behind.
        `City: ${cityMood(s).mood} (${t(reasonName(cityMood(s).reason))}); the inn has heard: ${heardMood(s).mood} (${t(reasonName(heardMood(s).reason))}). ` +
        // Ferrstad's (D263), heard only from dwarves.
        `Ferrstad: ${cityMood(s, 'ferrstad').mood} (${t(reasonName(cityMood(s, 'ferrstad').reason, 'ferrstad'))}); the inn has heard: ${heardMood(s, 'ferrstad').mood} (${t(reasonName(heardMood(s, 'ferrstad').reason, 'ferrstad'))}). ` +
        // The Breadbasket's harvest (8.45, D273), which moves the chance of tariff trouble at both.
        `The Breadbasket's harvest: ${breadbasketGrade(s)}.`;

      const pool = s.escaped[poolKey(s)] ?? [];
      const meta = s.pools?.[poolKey(s)];
      if (!hasWater(s)) poolLine.textContent = 'No water here.';
      else {
        /** @type {Record<string, number>} */
        const kinds = {};
        for (const f of pool) kinds[f.species] = (kinds[f.species] ?? 0) + 1;
        const own = pool.filter((f) => f.of === undefined);
        const shoals = [...shoalsIn(pool)];
        const spawning = [...spawningNow(s)].filter((id) => kinds[id]);
        const w = waterNow(s);
        poolLine.textContent =
          `${own.length} fish of its own (number ${meta?.size ?? '-'}, room ${meta?.room ?? '-'}), ${own.filter((f) => !f.wild).length} of them met, ${pool.length - own.length} a big fish's; ` +
          `${shadowsOf(s).length} show as shadows. ` +
          `${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${n} ${t(content.fish[id].name)}`).join(', ') || 'Nobody home'}. ` +
          `Schools: ${shoals.map((id) => t(content.fish[id].name)).join(', ') || 'none'}. Spawning here: ${spawning.map((id) => t(content.fish[id].name)).join(', ') || 'nobody'}. ` +
          `Water ${w.water.toFixed(1)}, ${w.warming ? 'warming' : 'cooling'}: a predator's chance each part of the day is ${(w.water * content.rules.pool.eat).toFixed(1)}%.`;
      }

      featuresLine.textContent = s.features.length
        ? s.features.map((f) => `${f.id} at ${f.x},${f.y}: ${f.uses} uses, ${f.castsLeft} casts left`).join('; ')
        : 'No surface features.';

      if (document.activeElement !== xpInput) xpInput.value = String(s.character.xp);
      if (document.activeElement !== luckInput) luckInput.value = String(s.character.luck);
      statsLine.textContent = `Level ${levelFor(s.character.xp)}. Stats: skill ${s.character.stats.fishingSkill}, fish find ${s.character.stats.fishFind}, loot find ${s.character.stats.lootFind}. Casts ${s.book.casts}, catches ${s.book.catches}. ` +
        `Perks: ${Object.entries(s.character.perks).map(([l, id]) => `L${l} ${id}`).join(', ') || '-'}; owed levels: ${owedLevels(s).join(', ') || '-'}.`;

      const fish = s.bucket.reduce((n, b) => n + b.count, 0);
      const items = s.bags.map((b) => `${t(content.items[b.id].name)}${b.count > 1 ? ` ×${b.count}` : ''}`).join(', ');
      const pools = Object.entries(s.escaped).map(([k, v]) => `${k}: ${v.length}`).join(', ');
      inventoryLine.textContent =
        `Equipped: ${EQUIPMENT_SLOTS.map(({ key }) => `${key} ${s.equipped[key] ? `${s.equipped[key]?.id}${(s.equipped[key]?.count ?? 1) > 1 ? ` ×${s.equipped[key]?.count}` : ''}` : '-'}`).join(', ')}. Bucket: ${fish} fish in ${s.bucket.length} stacks. ` +
        `Bags: ${items || '(empty)'}. Escaped pools: ${pools || '(none)'}.`;

      if (document.activeElement !== classSelect) classSelect.value = s.character.classId;
      const seen = Object.entries(s.eventsSeen).map(([id, n]) => `${id} ×${n}`).join(', ');
      const flags = Object.entries(s.flags).map(([k, v]) => (v === true ? k : `${k}=${v}`)).join(', ');
      // Timers (8.17): when each runs out, and where it holds if set while here.
      const timers = Object.entries(s.timers ?? {}).map(([k, v]) => `${k} until ${v.casts !== undefined ? `cast ${v.casts}` : `minute ${v.time}`}${v.location ? ` at ${v.location}/${v.spot}` : ''}`).join(', ');
      eventsLine.textContent =
        `Meter ${s.eventMeter} (fires above ${METER_FIRES}). Open: ${s.event ? `${s.event.id}, slide ${s.event.slide}` : '-'}. ` +
        `Seen: ${seen || '-'}. Flags: ${flags || '-'}. Timers: ${timers || '-'}.`;

      buffsLine.textContent = s.buffs.length
        ? s.buffs.map((b) => `${b.id}: ${b.casts !== undefined ? `${b.casts} casts` : `${Math.ceil((b.ms ?? 0) / 1000)} s`}`).join(', ')
        : 'No buffs.';
    },
  };
}
