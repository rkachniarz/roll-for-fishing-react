// @ts-check
// What the panes over the scene show (docs/spec.md, R16.4): the character,
// the journal and its reputation tab (D261), the map, the bucket, the bag, the menu, and who is in the inn (D248). Each is drawn afresh
// from the state; none changes it except through the callbacks it is given.
//
// Trap: The bag pane sits over the log, not over the scene (D83), so it can be open with the
// character pane on a phone.

import { content } from '../generated/content.js';
import { t } from '../strings.js';
import { levelFor } from '../engine/state.js';
import { className } from '../engine/character.js';
import { iconName, paintIcon } from '../scene/icons.js';
import { paintFace } from '../scene/faces.js';
import { bagSlot, bagTab, effectsText, hoursText, link, pickSlot, rarityColour, slot, tasteLines, weightText } from './links.js';
import { bowlOf, canTrade, costStatus, offersFor } from '../engine/barter.js';
import { canEat, potPicture } from '../engine/stew.js';
import { potWords } from '../engine/harvest.js';
import { PEOPLES_JOBS, jobsHere } from '../engine/inn-jobs.js';
import { deriveSeed } from '../rng.js';
import { drawPot, potCssSize } from './pot-picture.js';
import { vendorStatus } from '../engine/schedule.js';
import { bindTip, usingTouch } from './tooltip.js';
import { EQUIPMENT_SLOTS, fits } from '../engine/equipment.js';
import { offers, owedLevels } from '../engine/perks.js';
import { completion, knownKey, locationList } from '../engine/knowledge.js';
import { setPieces } from '../engine/events.js';
import { visitor } from '../engine/inn.js';
import { jobOf, whoIsIn } from '../engine/crowd.js';
import { groupName, groups, pointsWith, standingsOf, stepAt, stepName } from '../engine/standings.js';
import { whenWords } from './event-words.js';
import { canBuy, creditFor, priceOf, standingWord, tinkerOf } from '../engine/tinker.js';

/** @typedef {import('../engine/state.js').GameState} GameState */

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {Record<string, any>} [props] @param {(Node | string)[]} [kids] */
function el(tag, props = {}, kids = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

/** @param {number} count  Empty slots to draw. */
const empties = (count) => Array.from({ length: Math.max(0, count) }, () => el('span', { className: 'slot empty' }));

/**
 * An equipment slot (D83): the item in it, or its name when empty. Both take
 * drops; a full one can be dragged off.
 * @param {GameState} state
 * @param {string} key
 */
function equipSlot(state, key) {
  const stack = state.equipped[key];
  /** @type {HTMLElement} */
  let node;
  if (stack) {
    node = slot({ kind: 'item', id: stack.id }, stack.count);
    node.dataset.drag = `equip:${key}`;
  } else {
    node = el('span', { className: 'slot empty equip-empty' }, [el('span', { className: 'slot-name', textContent: t(`slot.${key}`) })]);
    node.setAttribute('aria-label', `${t(`slot.${key}`)}: ${t('slot.none')}`);
  }
  node.dataset.drop = `equip:${key}`;
  node.dataset.slot = key;
  return node;
}

/**
 * The list a slot on the paper doll opens (T.3, D164), as WoW's flyout: every
 * item in the bags that fits it. A mouse sees an item's tooltip on hover and
 * equips with a click; a finger sees it on the first tap and equips with a
 * second tap on the same item. A key press equips at once.
 * @param {GameState} state
 * @param {string} key  The slot.
 * @param {(index: number) => void} onPick  Called with the item's index into the bags.
 */
export function slotFlyout(state, key, onPick) {
  const fitting = state.bags.map((b, i) => ({ ...b, i })).filter((b) => fits(b.id, key));
  const box = el('div', { className: 'flyout' });
  box.dataset.flyout = key;
  if (!fitting.length) {
    box.append(el('p', { className: 'flyout-none', textContent: t('slot.nothingFits') }));
    return box;
  }
  /** The item a finger has tapped once: the next tap on it equips. */
  let armed = -1;
  for (const b of fitting) {
    const node = pickSlot(b.id, b.count);
    node.addEventListener('click', (e) => {
      if (e.detail === 0 || !usingTouch() || armed === b.i) onPick(b.i);
      else armed = b.i;
    });
    box.append(node);
  }
  return box;
}

/**
 * The character: portrait, level and XP, and the paper doll as WoW's (D29,
 * D83): the hat and trinkets down the left, the rod, line, bobber and bait
 * down the right, the stats between them.
 * @param {GameState} state
 * @param {Record<string, number>} values  The game values' totals (valuesFor().flat).
 * @param {(id: string) => void} [onTakePerk]  The player learns a perk on offer (D96).
 */
export function playerPane(state, values, onTakePerk = () => {}) {
  const c = state.character;
  const level = levelFor(c.xp);
  const curve = content.rules.levels.xp;
  const next = curve[level + 1];
  // The player's face, larger than on its button, in the round frame of an event's portrait (8.13, D188).
  const portrait = el('div', { className: 'event-art', id: 'playerFace' }, [paintFace(c.look)]);
  const fill = el('div', { className: 'xp-fill' });
  fill.style.width = next === undefined ? '100%' : `${(100 * (c.xp - curve[level])) / (next - curve[level])}%`;
  const statKeys = ['fishingSkill', 'fishFind', 'lootFind'];
  const column = (/** @type {string[]} */ keys) => el('div', { className: 'doll-column' }, keys.map((k) => equipSlot(state, k)));
  const left = ['hat', ...EQUIPMENT_SLOTS.filter((s) => s.kind === 'trinket').map((s) => s.key)];
  const right = EQUIPMENT_SLOTS.map((s) => s.key).filter((k) => !left.includes(k));
  const { choice, taken } = perksSection(state, onTakePerk);
  return [
    // A perk to choose is why the pane was opened: it comes first (D96).
    ...(choice ? [choice] : []),
    el('div', { className: 'who' }, [
      portrait,
      el('div', {}, [
        el('p', { className: 'name', textContent: c.name }),
        el('p', { textContent: t('player.level', { level, className: t(className(c.classId, c.gender)) }) }),
      ]),
    ]),
    el('div', { className: 'xp-bar' }, [fill]),
    el('p', { className: 'muted', textContent: next === undefined ? t('player.maxLevel', { xp: c.xp }) : t('player.xp', { xp: c.xp, next }) }),
    el('div', { className: 'doll', id: 'doll' }, [
      column(left),
      el('div', { className: 'doll-middle' }, [
        el('h3', { textContent: t('player.stats') }),
        el('dl', { className: 'stats' }, statKeys.flatMap((k) => [el('dt', { textContent: t(`value.${k}`) }), el('dd', { textContent: String(values[k]) })])),
      ]),
      column(right),
    ]),
    ...taken,
  ];
}

/**
 * A perk as a card: its name, passive or active (with the cooldown), and what
 * it does.
 * @param {string} id
 * @param {keyof HTMLElementTagNameMap} [tag]
 */
function perkCard(id, tag = 'div') {
  const p = content.perks[id];
  const cooldown = p.cooldown?.casts ? t('perk.cooldown', { casts: p.cooldown.casts }) : '';
  return el(tag, { className: `perk perk-${p.kind}` }, [
    el('span', { className: 'perk-name', textContent: t(p.name) }),
    el('span', { className: 'perk-kind', textContent: [t(`perk.${p.kind}`), cooldown].filter(Boolean).join(' · ') }),
    el('span', { className: 'perk-text', textContent: t(p.description) }),
  ]);
}

/**
 * The perk card picked but not yet learnt, kept while the pane is redrawn;
 * `for` is whose choice it was, so another game doesn't find it picked.
 */
let picked = '';
let pickedFor = '';

/**
 * The perks (D96): the choice for the lowest owed level, if there is one, as
 * cards to pick from and a button to learn the picked one; then every perk
 * taken, by level.
 * @param {GameState} state
 * @param {(id: string) => void} onTakePerk
 */
function perksSection(state, onTakePerk) {
  /** @type {HTMLElement | null} */
  let choiceBox = null;
  const [owed] = owedLevels(state);
  if (owed !== undefined) {
    const choice = offers(state, owed);
    const whose = `${state.seed}/${state.character.name}/${owed}`;
    if (pickedFor !== whose || !choice.includes(picked)) picked = '';
    pickedFor = whose;
    const learn = el('button', { type: 'button', id: 'learnPerk', className: 'learn', textContent: t('perk.learn'), disabled: !picked });
    learn.addEventListener('click', () => {
      const id = picked;
      picked = '';
      if (id) onTakePerk(id);
    });
    const cards = choice.map((id) => {
      const card = perkCard(id, 'button');
      Object.assign(card, { type: 'button' });
      card.dataset.perk = id;
      card.setAttribute('aria-pressed', String(id === picked));
      card.addEventListener('click', () => {
        picked = id;
        for (const c of cards) c.setAttribute('aria-pressed', String(c === card));
        learn.disabled = false;
      });
      return card;
    });
    choiceBox = el('section', { className: 'perk-choice', id: 'perkChoice' }, [el('h3', { textContent: t('perk.choose', { level: owed }) }), ...cards, learn]);
  }
  const taken = Object.entries(state.character.perks)
    .map(([level, id]) => ({ level: Number(level), id }))
    .filter(({ id }) => content.perks[id])
    .sort((a, b) => a.level - b.level);
  return {
    choice: choiceBox,
    taken: [
      el('h3', { textContent: t('perk.taken') }),
      taken.length
      ? el('ul', { className: 'perks', id: 'perksTaken' }, taken.map(({ id }) => el('li', {}, [perkCard(id)])))
      : el('p', { className: 'muted', textContent: t('perk.none') }),
    ],
  };
}

/**
 * The accomplishments book (R4.2): lifetime counts and every species caught.
 * Achievements join it later.
 * @param {GameState} state
 */
export function journalPane(state, showCompletion = false) {
  /** @type {HTMLElement[]} */
  const places = [];
  for (const loc of Object.values(content.locations)) {
    if (loc.retired) continue;
    // What the player knows of here, found first (R4.4, R4.5): the location's
    // list, and anything else found here (a rift fish).
    const list = locationList(loc.id);
    const fish = [...new Set([...list.fish, ...Object.keys(state.book.fish)])].filter((id) => state.known[knownKey(loc.id, 'fish', id)]);
    const items = [...new Set([...list.items, ...Object.keys(state.found)])].filter((id) => state.known[knownKey(loc.id, 'item', id)]);
    if (!fish.length && !items.length) continue;
    const found = (/** @type {'fish' | 'item'} */ kind, /** @type {string} */ id) => state.known[knownKey(loc.id, kind, id)] === 'found';
    const byName = (/** @type {'fish' | 'item'} */ kind) => (/** @type {string} */ a, /** @type {string} */ b) =>
      Number(found(kind, b)) - Number(found(kind, a)) || t((kind === 'fish' ? content.fish : content.items)[a].name).localeCompare(t((kind === 'fish' ? content.fish : content.items)[b].name));
    places.push(
      el('h3', { textContent: placeName(state, loc.id, showCompletion) }),
      el('div', { className: 'grid collection' }, [
        ...fish.sort(byName('fish')).map((id) => speciesSlot(state, id, found('fish', id))),
        ...items.sort(byName('item')).map((id) => (found('item', id) ? slot({ kind: 'item', id }, state.found[id] ?? 1) : unknownItemSlot(id))),
      ]),
    );
  }
  // Sets with a piece found (8.7): how many of their pieces.
  const sets = Object.values(content.sets ?? {})
    .filter((s) => !s.retired)
    .map((s) => ({ s, pieces: setPieces(s.id) }))
    .filter(({ pieces }) => pieces.some((id) => state.found[id]))
    .map(({ s, pieces }) =>
      el('p', { textContent: t('journal.set', { set: t(s.name), found: pieces.filter((id) => state.found[id]).length, total: pieces.length }) }),
    );
  // Class fish caught (D114), by class.
  const champions = Object.entries(state.book.champions ?? {})
    .map(([id, n]) => {
      const name = content.rules.champions.classes.find((/** @type {{ id: string }} */ c) => c.id === id)?.name;
      return name ? `${t(name)}${n > 1 ? ` ×${n}` : ''}` : '';
    })
    .filter(Boolean);
  return [
    el('dl', { className: 'stats' }, [
      el('dt', { textContent: t('journal.casts') }),
      el('dd', { textContent: String(state.book.casts) }),
      el('dt', { textContent: t('journal.catches') }),
      el('dd', { textContent: String(state.book.catches) }),
      ...(champions.length ? [el('dt', { textContent: t('journal.champions') }), el('dd', { textContent: champions.join(', ') })] : []),
    ]),
    ...(places.length ? places : [el('p', { className: 'muted', textContent: t('journal.none') })]),
    ...(sets.length ? [el('h3', { textContent: t('journal.sets') }), ...sets] : []),
  ];
}

/** @typedef {'catches' | 'reputation'} JournalTab */
export const JOURNAL_TABS = /** @type {JournalTab[]} */ (['catches', 'reputation']);

/**
 * The journal's tabs (8.39, D261): what the player has caught and found, and their reputation, as WoW's Character
 * frame has its Reputation tab (D29); the reputation is here, not in the character pane (the owner, 2026-12-16).
 * @param {JournalTab} tab
 * @param {(tab: JournalTab) => void} onTab
 */
export function journalTabs(tab, onTab) {
  return el(
    'div',
    { className: 'tabs', role: 'tablist' },
    JOURNAL_TABS.map((name) => {
      const b = el('button', { type: 'button', id: `journal-tab-${name}`, className: 'tab', textContent: t(`journal.tab.${name}`), onclick: () => onTab(name) });
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(name === tab));
      return b;
    }),
  );
}

/**
 * The reputation pane (8.39, D261), as WoW's Reputation tab (D29): each group the player has met, in the rules'
 * order, its name, and a bar of how far through its step they are with the step's name on it, coloured by the step
 * (Hated red to Beloved teal); no numbers (the owner, 2026-12-16).
 * @param {GameState} state
 */
export function reputationPane(state) {
  const met = standingsOf(state).met;
  const shown = groups().filter((g) => met.includes(g));
  if (!shown.length) return [el('p', { className: 'muted', id: 'reputationNone', textContent: t('reputation.none') })];
  return [
    el(
      'div',
      { className: 'reputation', id: 'reputation' },
      shown.map((g) => {
        const { step, fill } = stepAt(pointsWith(state, g));
        const bar = el('div', { className: 'rep-fill' });
        bar.style.width = `${Math.round(fill * 100)}%`;
        const row = el('div', { className: 'rep-row' }, [
          el('span', { className: 'rep-name', textContent: t(groupName(g)) }),
          el('div', { className: 'rep-bar' }, [bar, el('span', { className: 'rep-step', textContent: t(stepName(step)) })]),
        ]);
        row.dataset.group = g;
        row.dataset.step = step;
        row.setAttribute('aria-label', `${t(groupName(g))}: ${t(stepName(step))}`);
        return row;
      }),
    ),
  ];
}

/**
 * An item known to be somewhere but not found yet (R4.5): its silhouette.
 * @param {string} id
 */
function unknownItemSlot(id) {
  const art = paintIcon(iconName({ kind: 'item', id }));
  art.className = 'icon';
  const b = el('button', { type: 'button', className: 'slot unknown' }, [art]);
  const tip = { title: t('journal.unknownItem'), lines: [{ text: t('journal.heard') }] };
  b.setAttribute('aria-label', tip.title);
  bindTip(b, tip);
  return b;
}

/**
 * Where a record was set: the spot's name, or the location's.
 * @param {{ location: string, spot: string | null }} record
 */
function recordPlace(record) {
  const loc = content.locations[record.location];
  const spot = loc?.spots?.find((/** @type {{ id: string }} */ s) => s.id === record.spot);
  return t(spot?.name ?? loc?.name ?? record.location);
}

/**
 * How a species fights, for its journal entry (D141): its style's line.
 * @param {string} id
 * @returns {import('./tooltip.js').Tip['lines']}
 */
function fightLines(id) {
  const style = content.rules['fight-styles']?.styles.find((/** @type {{ id: string }} */ s) => s.id === content.fish[id]?.fights);
  return style ? [{ text: `"${t(style.journal)}"`, tone: 'flavor' }] : [];
}

/**
 * A species in the collection (R4.3): its icon and its records on a tap, or,
 * if it has only been seen or heard of here, its silhouette and no name.
 * @param {GameState} state
 * @param {string} id
 * @param {boolean} foundHere
 */
function speciesSlot(state, id, foundHere) {
  const fish = content.fish[id];
  const e = foundHere ? state.book.fish[id] : undefined;
  const art = paintIcon(iconName({ kind: 'fish', id }));
  art.className = 'icon';
  const b = el('button', { type: 'button', className: e ? 'slot' : 'slot unknown' }, [art]);
  /** @type {import('./tooltip.js').Tip} */
  const tip = e
    ? {
        title: t(fish.name),
        colour: rarityColour(fish.rarity),
        icon: iconName({ kind: 'fish', id }),
        lines: [
          { text: t('journal.entry', { caught: e.caught, smallest: e.smallest.size, largest: e.largest.size, average: Math.round(e.totalSize / e.caught) }) },
          // The heaviest by weight, where and when (D146).
          ...(e.heaviest?.weight !== undefined
            ? [{ text: t('journal.heaviest', { weight: weightText(e.heaviest.weight), size: e.heaviest.size, place: recordPlace(e.heaviest) }) }]
            : []),
          // How it fights, once caught (D141), and its water plants (D150).
          ...fightLines(id),
          ...(fish.plants?.length ? [{ text: t(`journal.plants.${fish.plants.join('-')}`), tone: /** @type {const} */ ('flavor') }] : []),
          // How it eats, once the player has eaten one (D138).
          ...(state.tasted?.[id] ? tasteLines(id) : []),
        ],
      }
    : { title: t('journal.unknown'), lines: [{ text: t(state.book.fish[id] ? 'journal.heard' : 'journal.gotAway') }] };
  b.style.borderColor = tip.colour ?? '';
  b.setAttribute('aria-label', tip.title);
  bindTip(b, tip);
  return b;
}

/**
 * A location's name, with how much of it has been found once that shows
 * (R5.3).
 * @param {GameState} state
 * @param {string} location
 * @param {boolean} showCompletion
 */
function placeName(state, location, showCompletion) {
  const place = t(content.locations[location].name);
  if (!showCompletion) return t('journal.place', { place });
  const { found, total } = completion(state, location);
  return t('journal.placeShown', { place, percent: total ? Math.floor((100 * found) / total) : 0 });
}

/**
 * The bucket as a grid: a slot per stack, then an empty slot for each fish
 * there is still room for (D57). Identical twins share a slot (D50). Under
 * it, a button for each Tiny fish to put it on the hook (R13.4, D41).
 * @param {GameState} state
 * @param {number} size  The bucket's size (the bucketSize value).
 * @param {(index: number) => void} [onHook]
 */
export function bucketPane(state, size) {
  const fish = state.bucket.reduce((n, b) => n + b.count, 0);
  return [
    el('p', { className: 'muted', textContent: t('bucket.count', { count: fish, size }) }),
    el('div', { className: 'grid' }, [...state.bucket.map((b, i) => fishSlot(b.fish, b.count, i)), ...empties(size - fish)]),
  ];
}

/**
 * A fish in the bucket, with its options on right-click or long-press (R21.1):
 * `data-fish` is its place in the bucket.
 * @param {import('../engine/fish.js').FishInstance} fish
 * @param {number} count
 * @param {number} index
 */
function fishSlot(fish, count, index) {
  const b = slot({ kind: 'fish', fish }, count, t('tip.options'));
  b.dataset.fish = String(index);
  return b;
}

/**
 * A vendor's barter window (R18.2), the stew's pot (R18.7), the aquarium
 * (R17.5) or the inn's jobs (8.37, D258), by the kind of vendor.
 * @param {GameState} state
 * @param {string} id  The vendor.
 * @param {{ trade: (offer: string) => void, stew: (index: number) => void, eat: () => void,
 *   toTank: (index: number) => void, fromTank: (index: number) => void, feed?: () => void,
 *   help?: (job: import('../engine/inn-jobs.js').Job) => void, handIn?: (index: number) => void, buy?: (item: string) => void }} on
 */
export function shopPane(state, id, on) {
  const vendor = content.vendors[id];
  if (vendor.kind === 'tinker') return tinkerPane(state, id, on);
  if (vendor.kind === 'stew') return stewPane(state, on);
  if (vendor.kind === 'jobs') return jobsPane(state, on);
  if (vendor.kind === 'aquarium') return aquariumPane(state, on);
  if (vendorStatus(state, id) !== 'open') return [el('p', { className: 'muted', textContent: t('shop.closed') })];
  const list = offersFor(state, id);
  if (!list.length) return [el('p', { className: 'muted', textContent: t('shop.none') })];
  return list.map((offer) => {
    const gives = offer.gives.item
      ? slot({ kind: 'item', id: offer.gives.item }, offer.gives.count ?? 1)
      : el('span', { className: 'slot buff-slot', textContent: '▲' });
    const name = offer.gives.item
      ? link({ kind: 'item', id: offer.gives.item })
      : el('span', { className: 'muted', textContent: t(content.buffs[/** @type {string} */ (offer.gives.buff)].name) });
    const costs = offer.costs.map((c) => {
      const { have, need, met } = costStatus(state, c);
      const what = c.item
        ? link({ kind: 'item', id: c.item })
        : el('span', {
            textContent: c.fish && c.fish !== 'any' ? t(content.fish[c.fish].name) : c.rarity ? t('shop.fishAtLeast', { rarity: t(`rarity.${c.rarity}`) }) : t('shop.anyFish'),
          });
      return el('li', { className: met ? 'cost met' : 'cost short' }, [what, ' ', el('span', { className: 'cost-count', textContent: t('shop.have', { have, need }) })]);
    });
    const ok = canTrade(state, id, offer.id);
    const button = el('button', { type: 'button', className: 'trade-button', textContent: t('shop.trade'), disabled: !ok });
    button.addEventListener('click', () => on.trade(offer.id));
    return el('div', { className: 'offer' }, [el('div', { className: 'offer-head' }, [gives, name]), el('ul', { className: 'costs' }, costs), button]);
  });
}

/**
 * The Tinker's trade window (8.47, D279), as WoW's merchant window (D29): his words by the player's standing with him,
 * his stock, each a line with its price in scrap credit and a Buy button, greyed when the credit is short or it is
 * sold; then what of the bags he would take, a tap handing one in (WoW sells from the bags while a merchant is open);
 * the player's scrap credit at the bottom, where WoW shows the money, and only here.
 * @param {GameState} state
 * @param {string} id
 * @param {{ handIn?: (index: number) => void, buy?: (item: string) => void }} on
 */
function tinkerPane(state, id, on) {
  if (vendorStatus(state, id) !== 'open') return [el('p', { className: 'muted', textContent: t('shop.closed') })];
  const tinker = tinkerOf(state);
  const stock = tinker.stock.map((s) => {
    const price = priceOf(state, s.id);
    const button = el('button', { type: 'button', className: 'trade-button', textContent: t(s.left > 0 ? 'tinker.buy' : 'tinker.sold'), disabled: !canBuy(state, s.id) });
    button.dataset.buy = s.id;
    button.addEventListener('click', () => on.buy?.(s.id));
    return el('div', { className: 'offer' }, [
      el('div', { className: 'offer-head' }, [slot({ kind: 'item', id: s.id }), link({ kind: 'item', id: s.id })]),
      el('p', { className: tinker.credit >= price ? 'cost met' : 'cost short' }, [el('span', { className: 'cost-count', textContent: t('tinker.price', { price }) })]),
      button,
    ]);
  });
  const takes = state.bags.map((b, i) => ({ ...b, i })).filter((b) => creditFor(b.id) > 0);
  const credit = el('p', { className: 'tinker-credit', id: 'tinkerCredit', textContent: t('tinker.credit', { credit: tinker.credit }) });
  return [
    el('p', { textContent: t(`tinker.standing.${standingWord(state)}`) }),
    ...(stock.length ? stock : [el('p', { className: 'muted', textContent: t('shop.none') })]),
    el('p', { className: 'muted', textContent: t(takes.length ? 'tinker.handIn' : 'tinker.nothing') }),
    el('div', { className: 'grid', id: 'tinkerTakes' }, takes.map((b) => {
      const node = clickSlot(slot({ kind: 'item', id: b.id }, b.count, t('tinker.worth', { credit: creditFor(b.id) })), () => on.handIn?.(b.i));
      node.dataset.handIn = b.id;
      return node;
    })),
    credit,
  ];
}

/**
 * The perpetual stew (R18.7, R19.4, D255): the innkeeper's words about the pot by the farms' harvest (D259); the bucket, to give a fish to the shared pot; what is potent in the pot now,
 * as its picture (8.37, D258) over a plain list (nothing in prep or building up, nothing tapering); what a bowl would
 * give now; whether the player has given today; and the button to eat, which the innkeeper refuses with a line without
 * a fish given since sunrise.
 * @param {GameState} state
 * @param {{ stew: (index: number) => void, eat: () => void }} on
 */
function stewPane(state, on) {
  const pot = state.stew?.pot ?? [];
  const bowl = bowlOf(pot, state.time);
  const eat = el('button', { type: 'button', className: 'trade-button', id: 'eatStew', textContent: t('stew.eat') });
  eat.addEventListener('click', on.eat);
  return [
    // The innkeeper's words about the pot, by the farms' harvest (8.35, D259): no numbers. A div, so the paragraphs
    // below keep their places.
    el('div', { className: 'pot-words', id: 'potWords' }, potWords(state).map((line) => el('p', { textContent: t(line) }))),
    el('p', { className: 'muted', textContent: t('stew.bucket') }),
    el('div', { className: 'grid' }, state.bucket.map((b, i) => clickSlot(slot({ kind: 'fish', fish: b.fish }, b.count), () => on.stew(i)))),
    el('p', { className: 'muted', textContent: t('stew.pot') }),
    potCanvas(state),
    bowl.potent.length
      ? el('ul', { className: 'stew-list' }, bowl.potent.map((name) => el('li', { textContent: t(name) })))
      : el('p', { className: 'muted', textContent: t('stew.empty') }),
    el('p', { className: 'tip-good', textContent: t('stew.bowl', { hours: hoursText(bowl.minutes), effects: effectsText(bowl.effects) }) }),
    ...(bowl.hearty ? [el('p', { className: 'tip-good', textContent: t('stew.hearty') })] : []),
    el('p', { className: 'muted', textContent: t(canEat(state) ? 'stew.given' : 'stew.give') }),
    eat,
  ];
}

/**
 * The pot's picture (8.37, D258): what is potent now, drawn from above; where things fall from the game's seed.
 * @param {GameState} state
 */
function potCanvas(state) {
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { className: 'pot-picture', id: 'potPicture' }));
  drawPot(canvas, potPicture(state.stew?.pot ?? [], state.time), deriveSeed(state.seed, 'pot-picture'));
  canvas.style.width = canvas.style.height = `${potCssSize()}px`;
  return canvas;
}

/**
 * Helping out at the inn (8.37, D258), as WoW's gossip window (the owner, 2026-12-16; D29): the innkeeper's words on
 * top, a people's job's ask among them, then each job a line in gold to click, what it does under it; one not open
 * greyed, saying why (no fish to fillet, done today). Each takes half an hour. Played as a plain choice for now; each
 * job's effect is the engine's (inn-jobs.js), apart from this.
 * @param {GameState} state
 * @param {{ help?: (job: import('../engine/inn-jobs.js').Job) => void }} on
 */
function jobsPane(state, on) {
  const jobs = jobsHere(state);
  const asks = jobs.filter((job) => PEOPLES_JOBS.includes(job.id)).map((job) => el('p', { className: 'job-ask', textContent: t(`jobs.${job.id}.ask`) }));
  return [
    el('p', { textContent: t('jobs.intro') }),
    ...asks,
    el('div', { className: 'gossip-options' }, jobs.map((job) => {
      const button = el('button', { type: 'button', disabled: !job.open }, [
        el('span', { textContent: t(`jobs.${job.id}.name`) }),
        el('small', { textContent: t(job.open ? `jobs.${job.id}.what` : `jobs.why.${job.why}`) }),
      ]);
      button.dataset.job = job.id;
      button.addEventListener('click', () => on.help?.(job.id));
      return button;
    })),
  ];
}

/**
 * The aquarium (R17.5): the bucket, and the fish in the tank.
 * @param {GameState} state
 * @param {{ toTank: (index: number) => void, fromTank: (index: number) => void, feed?: () => void }} on
 */
function aquariumPane(state, on) {
  const tank = state.aquarium ?? [];
  return [
    el('p', { className: 'muted', textContent: t('aquarium.bucket') }),
    el('div', { className: 'grid' }, state.bucket.map((b, i) => clickSlot(slot({ kind: 'fish', fish: b.fish }, b.count), () => on.toTank(i)))),
    el('p', { className: 'muted', textContent: t('aquarium.tank', { count: tank.length, size: content.rules.stew.aquarium }) }),
    el('div', { className: 'grid' }, tank.map((f, i) => clickSlot(slot({ kind: 'fish', fish: f }), () => on.fromTank(i)))),
    ...feedRow(state, on),
  ];
}

/**
 * Feeding the tank (D152, D203): a button that feeds a live bait or a small bucket fish; how long the last
 * feeding lasts. Always pressable: with nothing to feed, the engine refuses with a line saying what it needs.
 * @param {GameState} state
 * @param {{ feed?: () => void }} on
 */
function feedRow(state, on) {
  const fed = (state.tank?.fedUntil ?? 0) > state.time;
  const button = el('button', { type: 'button', className: 'trade-button', id: 'feedTank', textContent: t('aquarium.feed') });
  button.addEventListener('click', () => on.feed?.());
  return [
    el('p', { className: 'muted', textContent: fed ? t('aquarium.fed', { hours: hoursText((state.tank?.fedUntil ?? 0) - state.time) }) : t('aquarium.hungry') }),
    button,
  ];
}

/**
 * A slot that does something on a click, its tooltip still on hover.
 * @param {HTMLButtonElement} b
 * @param {() => void} onClick
 */
function clickSlot(b, onClick) {
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return b;
}

/** @typedef {'equipment' | 'consumables' | 'stuff' | 'junk'} BagTab */
export const BAG_TABS = /** @type {BagTab[]} */ (['equipment', 'consumables', 'stuff', 'junk']);

/**
 * The bag, in tabs (R8.1): a grid of slots. Each stack can be dragged by its
 * place in state.bags; an empty slot takes a drop at the end (D83).
 * @param {GameState} state
 * @param {BagTab} tab
 * @param {(tab: BagTab) => void} onTab
 */
export function bagPane(state, tab, onTab) {
  const items = state.bags.map((b, i) => ({ ...b, i })).filter((b) => bagTab(b.id) === tab);
  // Whole rows of four, and at least one row.
  const shown = Math.max(4, Math.ceil(items.length / 4) * 4);
  return [
    el(
      'div',
      { className: 'tabs', role: 'tablist' },
      BAG_TABS.map((name) => {
        const b = el('button', { type: 'button', id: `tab-${name}`, className: 'tab', textContent: t(`bag.${name}`), onclick: () => onTab(name) });
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(name === tab));
        return b;
      }),
    ),
    el('div', { className: 'grid' }, [
      ...items.map((b) => {
        const node = bagSlot(b.id, b.count);
        node.dataset.drag = `bag:${b.i}`;
        node.dataset.drop = `bag:${b.i}`;
        return node;
      }),
      ...empties(shown - items.length).map((node) => {
        node.dataset.drop = 'bag:end';
        return node;
      }),
    ]),
  ];
}

/**
 * Who is in the inn now (D248), open at its big table (D253): a plain list of names and roles, as WoW's Who list
 * (D29), with the part of the day each came in, named as the time and weather panel names it (D244). A guest from
 * outside shows their job in place of a role (8.34, D256). The same people the room draws (`whoIsIn`, crowd.js).
 * @param {GameState} state
 */
export function guestsPane(state) {
  const now = whenWords(state.time);
  const here = whoIsIn(state);
  const head = el('p', { className: 'muted', textContent: t('guests.now', { day: now.day, time: now.time }) });
  if (!here.length) return [head, el('p', { className: 'muted', id: 'guestsNone', textContent: t('guests.none') })];
  const rows = here.map((v) => {
    const p = visitor(state.seed, v, state.inn.memories);
    const name = t('person.fullName', { name: t(p.name), surname: p.surname ? t(p.surname) : '' }).trim();
    const role = jobOf(p);
    return el('tr', {}, [el('td', { className: 'guest-name', textContent: name }), el('td', { textContent: role }), el('td', { className: 'muted', textContent: whenWords(v.arrive).time })]);
  });
  return [
    head,
    el('table', { className: 'guests', id: 'guestList' }, [
      el('thead', {}, [el('tr', {}, [el('th', { textContent: t('guests.name') }), el('th', { textContent: t('guests.role') }), el('th', { textContent: t('guests.since') })])]),
      el('tbody', {}, rows),
    ]),
  ];
}

/**
 * The menu: back to the title screen, settings, and the dev bench with ?dev.
 * @param {{ onMainMenu: () => void, onSettings: () => void, onDev: (() => void) | null }} actions
 */
export function menuPane({ onMainMenu, onSettings, onDev, onExport }) {
  return [
    el('div', { className: 'menu-list' }, [
      el('button', { type: 'button', id: 'mainMenu', textContent: t('menu.mainMenu'), onclick: onMainMenu }),
      el('button', { type: 'button', id: 'openSettings', textContent: t('menu.settings'), onclick: onSettings }),
      el('button', { type: 'button', id: 'exportSave', textContent: t('menu.export'), onclick: onExport }),
      ...(onDev ? [el('button', { type: 'button', id: 'openBench', textContent: t('menu.dev'), onclick: onDev })] : []),
    ]),
  ];
}

/**
 * Settings (D81): the theme, the background (D144), the font (D132), whether the dice are shown (D99), whether
 * minigames are guided (D234), the sound's volume (9.2).
 * @param {import('../settings.js').Settings} settings
 * @param {(change: Partial<import('../settings.js').Settings>) => void} onChange  Only what changed.
 * @param {boolean} diceShown  The box's tick: the setting, or what the device's "reduce motion" chose.
 */
export function settingsPane(settings, onChange, diceShown) {
  return [
    el('h3', { textContent: t('settings.theme') }),
    el(
      'div',
      { className: 'choices' },
      /** @type {const} */ (['dark', 'light']).map((theme) =>
        el('label', {}, [
          el('input', {
            type: 'radio',
            name: 'theme',
            id: `theme-${theme}`,
            value: theme,
            checked: settings.theme === theme,
            onchange: () => onChange({ theme }),
          }),
          el('span', { textContent: t(`settings.${theme}`) }),
        ]),
      ),
    ),
    el('h3', { textContent: t('settings.background') }),
    el(
      'div',
      { className: 'choices' },
      /** @type {const} */ (['plain', 'pattern']).map((background) =>
        el('label', {}, [
          el('input', {
            type: 'radio',
            name: 'background',
            id: `background-${background}`,
            value: background,
            checked: settings.background === background,
            onchange: () => onChange({ background }),
          }),
          el('span', { textContent: t(`settings.${background}`) }),
        ]),
      ),
    ),
    el('h3', { textContent: t('settings.font') }),
    el(
      'div',
      { className: 'choices' },
      /** @type {const} */ (['clear', 'pixel']).map((font) =>
        el('label', {}, [
          el('input', {
            type: 'radio',
            name: 'font',
            id: `font-${font}`,
            value: font,
            checked: settings.font === font,
            onchange: () => onChange({ font }),
          }),
          el('span', { textContent: t(`settings.${font}`) }),
        ]),
      ),
    ),
    el('h3', { textContent: t('settings.dice') }),
    el('div', { className: 'choices' }, [
      el('label', {}, [
        el('input', {
          type: 'checkbox',
          id: 'show-dice',
          checked: diceShown,
          onchange: (/** @type {Event} */ e) => onChange({ dice: /** @type {HTMLInputElement} */ (e.target).checked }),
        }),
        el('span', { textContent: t('settings.showDice') }),
      ]),
    ]),
    // Guided minigames (D234): the fish race's bubbles coloured as a racing line's, off unless turned on.
    el('h3', { textContent: t('settings.minigames') }),
    el('div', { className: 'choices' }, [
      el('label', {}, [
        el('input', {
          type: 'checkbox',
          id: 'guided-minigames',
          checked: Boolean(settings.guided),
          onchange: (/** @type {Event} */ e) => onChange({ guided: /** @type {HTMLInputElement} */ (e.target).checked }),
        }),
        el('span', { textContent: t('settings.guided') }),
      ]),
    ]),
    el('h3', { textContent: t('settings.sound') }),
    el('div', { className: 'choices' }, [
      el('label', {}, [
        el('input', {
          type: 'range',
          id: 'sound-volume',
          min: '0',
          max: '100',
          step: '10',
          value: String(settings.sound),
          onchange: (/** @type {Event} */ e) => onChange({ sound: Number(/** @type {HTMLInputElement} */ (e.target).value) }),
        }),
        el('span', { textContent: t('settings.volume') }),
      ]),
    ]),
  ];
}
