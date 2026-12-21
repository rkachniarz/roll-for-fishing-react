// @ts-check
// The two bars on the scene: the buff bar (R12.3-R12.7), the buffs with a click to cancel one, and the
// action bar (D96), the abilities, an adjustable line's depth (D148) and the two consumable slots (8.48, D280),
// each on its key 1, 2, 3… as in WoW. What they draw is `shown()`, the state from before the strike while the dice roll (D202). The
// bars themselves are buffbar.js and actionbar.js; this is what their buttons do.

import { abilityStatus, activePerks } from '../engine/abilities.js';
import { championDebuffs, poolKey } from '../engine/champions.js';
import { chumBuffs } from '../engine/chum.js';
import { CONSUMABLE_SLOTS, consumableSlots, inBags, setConsumable, slottable, useConsumable } from '../engine/consumables.js';
import { content } from '../generated/content.js';
import { cancelBuff, DEPTHS, lineAdjustable, setLineDepth, useAbility } from '../engine/game.js';
import { lookStage } from '../engine/pool.js';
import { t } from '../strings.js';
import { iconName, paintIcon } from '../scene/icons.js';
import { rarityColour } from './links.js';
import { createActionBar } from './actionbar.js';
import { createBuffBar } from './buffbar.js';
import { finishDice, shown } from './desk-dice.js';
import { promptPlayer } from './dialogs.js';
import { showError } from './errors.js';
import { logEvents } from './log-lines.js';
import { $, castInProgress, extraSources, lineOut, save, setLooking, setState, state } from './page.js';
import { startDiveClock } from './places.js';
import { changeState, render } from './render.js';
import { hideTip } from './tooltip.js';

/** @typedef {import('../engine/state.js').GameState} GameState */

// ---------- The buff bar (R12.3-R12.7) ----------

export const buffBar = createBuffBar($('buffBar'), (id) => {
  // A minigame holds the bars (D210).
  if (!state || state.minigame) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  setState(cancelBuff(state, id));
  // Mid-cast, the resolved cast will save it (D74).
  if (!castInProgress()) save(state);
  render();
});

// ---------- The action bar (D96) ----------

export const actionBar = createActionBar($('actions'), useFromBar, altFromBar);

/** A consumable slot's id on the bar (8.48, D280). @param {number} i */
const slotId = (i) => `consumable-${i}`;
/** The slot an id on the bar is, or -1. @param {string} id */
const slotOf = (id) => (/^consumable-\d$/.test(id) ? Number(id.slice('consumable-'.length)) : -1);

/**
 * A right-click or a long press on the bar (8.48): on a consumable slot, its picker, to change or empty it.
 * @param {string} id
 */
function altFromBar(id) {
  if (!state || state.minigame || slotOf(id) < 0) return;
  hideTip();
  openConsumablePicker(slotOf(id));
}

/**
 * The player uses an ability, from the bar or its key.
 * @param {string} id
 */
export function useFromBar(id) {
  // Nothing from the bar while a minigame is played, as while an event's dialog is open (D210).
  if (!state || state.minigame) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  // Its tooltip would cover what it does: the look, the depth window.
  hideTip();
  // Not an ability: the adjustable line's depth (D148).
  if (id === 'line-depth') {
    openDepthPicker();
    return;
  }
  // A consumable slot (8.48, D280): empty, its picker; filled, the item used, as a right-click in the bags does.
  const slot = slotOf(id);
  if (slot >= 0) {
    useSlot(slot);
    return;
  }
  // A look under the water, or a dive, takes the scene: not while a line is out on it (D139), nor in the pause
  // after a missed splash, when the line goes out again by itself (D64).
  if ((id === 'look-underwater' || id === 'jump-in') && lineOut()) {
    showError($('errors'), t('error.ability.lineOut'));
    return;
  }
  const status = abilityStatus(state, id);
  if (!status.usable) {
    const why = !status.working ? 'notYet' : status.waiting ? 'waiting' : status.cooldown ? 'notReady' : status.armed ? 'armed' : 'notLit';
    showError($('errors'), t(`error.ability.${why}`));
    return;
  }
  const out = useAbility(state, id, extraSources());
  if (out.state === state) return;
  setState(out.state);
  const dive = out.events.find((e) => e.type === 'dive-started');
  if (dive) startDiveClock(dive.seconds);
  // Look Underwater (D139): the pool's fish, each as well as it's known by now, until a tap.
  const looked = out.events.find((e) => e.type === 'looked');
  if (looked) {
    setLooking({
      where: poolKey(state),
      fish: looked.fish.map((/** @type {{ species: string, size: number, looks: number }} */ f, /** @type {number} */ i) => ({
        key: `look-${i}-${f.species}-${f.size}`,
        species: f.species,
        size: f.size,
        look: lookStage(f.looks) === 'shadow' ? /** @type {const} */ ('shadow') : /** @type {const} */ ('own'),
      })),
    });
  }
  // Mid-cast the checkpoint stays the save (D74); the cast saves it when it ends.
  if (!castInProgress()) save(state);
  logEvents(out.events);
  render();
  promptPlayer();
}

/**
 * The bar's buttons in order, as keys 1, 2, 3… reach them: the abilities, then
 * an adjustable line's depth button (D148).
 * @param {GameState} s
 */
export function barIds(s) {
  return [...activePerks(s), ...(lineAdjustable(s) ? ['line-depth'] : []), ...(slotsShown(s) ? Array.from({ length: CONSUMABLE_SLOTS }, (_, i) => slotId(i)) : [])];
}

/**
 * Are the consumable slots on the bar (8.48)? Once there is something to put in them, or something is in them.
 * @param {GameState} s
 */
function slotsShown(s) {
  return consumableSlots(s).some(Boolean) || s.bags.some((b) => slottable(b.id));
}

/**
 * Uses what is in a consumable slot, or opens its picker when it is empty.
 * @param {number} slot
 */
function useSlot(slot) {
  if (!state) return;
  const id = consumableSlots(state)[slot];
  if (!id) {
    openConsumablePicker(slot);
    return;
  }
  if (lineOut()) {
    showError($('errors'), t('error.consumable.lineOut'));
    return;
  }
  if (!inBags(state, id)) {
    showError($('errors'), t('error.consumable.none'));
    return;
  }
  changeState(useConsumable(state, id));
}

/**
 * A consumable slot as the bar draws it: the item's icon and how many the bags hold, greyed with none left or
 * the line out; an empty slot shows nothing and opens its picker.
 * @param {GameState} s
 * @param {number} i
 */
function slotStatus(s, i) {
  const id = consumableSlots(s)[i];
  const count = id ? inBags(s, id) : 0;
  const item = id ? content.items[id] : null;
  return {
    id: slotId(i),
    usable: !id || (count > 0 && !lineOut()),
    cooldown: null,
    lit: false,
    armed: false,
    working: true,
    waiting: false,
    needsLight: false,
    item: id,
    count,
    drop: `slot:${i}`,
    alt: true,
    label: '',
    tip: item
      ? {
          title: t(item.name),
          lines: [
            { text: t('consumable.count', { count }), tone: count ? undefined : 'bad' },
            { text: t(item.use?.chum ? 'consumable.hintChum' : 'consumable.hint'), tone: 'flavor' },
            { text: t('consumable.change'), tone: 'flavor' },
          ],
        }
      : { title: t('consumable.empty'), lines: [{ text: t('consumable.emptyHint'), tone: 'flavor' }] },
  };
}

/** The bar, from the state. */
export function renderActions() {
  const s = shown();
  if (!s) return;
  /** @type {any[]} */
  const statuses = barIds(s).filter((id) => id !== 'line-depth' && slotOf(id) < 0).map((id) => abilityStatus(s, id));
  // An adjustable line equipped: its depth button, after the abilities (D148).
  if (lineAdjustable(s)) {
    const depth = s.lineDepth;
    statuses.push({
      id: 'line-depth',
      usable: !lineOut(),
      cooldown: null,
      lit: false,
      armed: false,
      working: true,
      waiting: false,
      needsLight: false,
      label: depth ? t(`depth.${depth}.short`) : '–',
      tip: {
        title: t('depth.title'),
        lines: [
          { text: depth ? t('depth.setTo', { depth: t(`depth.${depth}`) }) : t('depth.unset') },
          { text: t('depth.hint'), tone: 'flavor' },
        ],
      },
    });
  }
  // The consumable slots, last (8.48, D280).
  for (const id of barIds(s)) if (slotOf(id) >= 0) statuses.push(slotStatus(s, slotOf(id)));
  actionBar.update(statuses);
}

/**
 * A consumable slot's picker (8.48, D280): a small window over the scene, as the depth picker is, listing what
 * in the bags can go in the slot, each a button with its icon and count; "Empty slot" when it holds something.
 * A mouse can drag an item from the bags onto the slot instead, as in WoW.
 * @param {number} slot
 */
function openConsumablePicker(slot) {
  if (!state) return;
  document.getElementById('consumablePicker')?.remove();
  document.getElementById('depthPicker')?.remove();
  hideTip();
  const s = state;
  const current = consumableSlots(s)[slot];
  const box = document.createElement('div');
  box.id = 'consumablePicker';
  box.className = 'depth-picker consumable-picker';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('consumable.title'));
  const title = document.createElement('h3');
  title.textContent = t('consumable.title');
  const list = document.createElement('div');
  list.className = 'consumable-list';
  const ids = [...new Set(s.bags.map((b) => b.id).filter(slottable))];
  /** @param {string | null} id */
  const put = (id) => {
    box.remove();
    if (!state) return;
    changeState({ state: setConsumable(state, slot, id), events: [] });
  };
  for (const id of ids) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'consumable-choice';
    b.dataset.item = id;
    if (id === current) b.classList.add('chosen');
    const icon = paintIcon(iconName({ kind: 'item', id }));
    icon.className = 'icon';
    const name = document.createElement('span');
    name.textContent = `${t(content.items[id].name)} ×${inBags(s, id)}`;
    name.style.color = rarityColour(content.items[id].rarity);
    b.append(icon, name);
    b.addEventListener('click', () => put(id));
    list.append(b);
  }
  if (!ids.length) {
    const none = document.createElement('p');
    none.className = 'muted';
    none.textContent = t('consumable.nothing');
    list.append(none);
  }
  box.append(title, list);
  if (current) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'consumable-clear';
    clear.textContent = t('consumable.clear');
    clear.addEventListener('click', () => put(null));
    box.append(clear);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'depth-close';
  close.textContent = t('depth.close');
  close.addEventListener('click', () => box.remove());
  box.append(close);
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('sceneWrap').append(box);
}

/**
 * The adjustable line's depth (D148): a small window over the scene drawing
 * the line from the float down, with its four depths as radio buttons, and
 * below the line a fifth, "Any depth", that clears it (D203).
 */
function openDepthPicker() {
  if (!state || !lineAdjustable(state)) return;
  if (lineOut()) {
    showError($('errors'), t('error.depth.lineOut'));
    return;
  }
  document.getElementById('depthPicker')?.remove();
  document.getElementById('consumablePicker')?.remove();
  // The button's tooltip would cover it.
  hideTip();
  const box = document.createElement('div');
  box.id = 'depthPicker';
  box.className = 'depth-picker';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('depth.title'));
  const title = document.createElement('h3');
  title.textContent = t('depth.title');
  const line = document.createElement('div');
  line.className = 'depth-line';
  /** @param {typeof DEPTHS[number] | null} depth */
  const choice = (depth) => {
    const label = document.createElement('label');
    label.className = depth ? 'depth-spot' : 'depth-spot depth-any';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'line-depth';
    input.id = `depth-${depth ?? 'any'}`;
    input.checked = (state?.lineDepth ?? null) === depth;
    input.addEventListener('change', () => {
      if (lineOut()) return box.remove();
      changeState(setLineDepth(/** @type {GameState} */ (state), depth));
      box.remove();
    });
    const span = document.createElement('span');
    span.textContent = t(`depth.${depth ?? 'any'}`);
    label.append(input, span);
    return label;
  };
  for (const depth of DEPTHS) line.append(choice(depth));
  // The fifth choice, off the line: back to every depth alike (D203).
  const any = choice(null);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'depth-close';
  close.textContent = t('depth.close');
  close.addEventListener('click', () => box.remove());
  box.append(title, line, any, close);
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('sceneWrap').append(box);
}

/** The cold and the night, worked out when the state changes (R19.2, R19.3). */
/** @type {import('../engine/state.js').Buff[]} */
export let conditions = [];
/** @param {import('../engine/state.js').Buff[]} value */
export const setConditions = (value) => {
  conditions = value;
};

/** Every buff for the bar: the state's, with game time left (R19.5), the class fish's, the chum in the water here (8.48), the cold's. */
export function shownBuffs() {
  const s = shown();
  if (!s) return [];
  const time = s.time;
  return [
    ...s.buffs.map((b) => (b.until !== undefined ? { ...b, gameLeft: b.until - time } : b)),
    ...championDebuffs(s),
    ...chumBuffs(s),
    ...conditions,
  ];
}
