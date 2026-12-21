// @ts-check
// The action bar (D96): the character's active abilities, drawn on the
// scene's bottom left (D120), as WoW's. Each button shows how many casts are left on its cooldown,
// glows when it lights up, and is greyed out when it can't be used. A tap or
// a click uses it; keys 1, 2, 3… do too. Hover, or a long press on a touch
// screen, shows what it does.
//
// It isn't the water: nothing here casts or strikes.
//
// Trap: The bar takes statuses that aren't perks (D148): the adjustable line's depth button brings
// its own `label` and `tip`; `useFromBar` sends `line-depth` to its window. A consumable slot (8.48, D280)
// brings an `item` to draw, its `count`, a `drop` target for a dragged bag item and `alt`: a right-click or a
// long press on it calls `onAlt` (its picker) instead of showing the tooltip.

import { content } from '../generated/content.js';
import { t } from '../strings.js';
import { hideTip, showTip } from './tooltip.js';
import { iconName, paintIcon } from '../scene/icons.js';

/** @typedef {ReturnType<typeof import('../engine/abilities.js').abilityStatus> & { label?: string, tip?: any, item?: string | null, count?: number, drop?: string, alt?: boolean }} Status */

/** How long a finger holds a button before its tooltip shows, in ms. @knob */
const LONG_PRESS_MS = 500;

/**
 * The placeholder icon until abilities have art (R15.5): the name's initials.
 * @param {string} name
 */
function initials(name) {
  return name
    .split(/[\s-]+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * What's left of a cooldown, for the button: casts as a number, time as
 * minutes or seconds, as the buff bar shows it (D31).
 * @param {{ casts?: number, ms?: number }} cd
 */
function left(cd) {
  if (cd.casts) return String(cd.casts);
  const ms = cd.ms ?? 0;
  return ms >= 60_000 ? `${Math.round(ms / 60_000)}m` : `${Math.ceil(ms / 1000)}s`;
}

/**
 * The tooltip: name, cooldown, what it does, and why it can't be used now.
 * @param {Status} s
 */
export function abilityTip(s) {
  const p = content.perks[s.id];
  const cd = p.cooldown?.casts ? t('perk.cooldown', { casts: p.cooldown.casts }) : '';
  /** @type {{ text: string, tone?: 'flavor' | 'good' | 'bad' }[]} */
  const lines = [{ text: [t('perk.active'), cd].filter(Boolean).join(' · '), tone: 'flavor' }, { text: t(p.description) }];
  if (!s.working) lines.push({ text: t('ability.notYet'), tone: 'bad' });
  else if (s.cooldown) lines.push({ text: t('ability.cooling', { left: left(s.cooldown) }), tone: 'bad' });
  else if (s.armed) lines.push({ text: t('ability.armed'), tone: 'good' });
  else if (s.lit && !s.waiting) lines.push({ text: t('ability.lit'), tone: 'good' });
  return { title: t(p.name), lines };
}

/**
 * @param {HTMLElement} root
 * @param {(id: string) => void} onUse
 * @param {(id: string) => void} [onAlt]  A right-click or a long press on a button whose status has `alt`.
 */
export function createActionBar(root, onUse, onAlt) {
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  /** @type {Status[]} */
  let shown = [];

  /** @param {string} id @param {number} i */
  function button(id, i) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'action';
    el.dataset.ability = id;
    const icon = document.createElement('span');
    icon.className = 'action-icon';
    // A perk's initials, or a gear button's own short label (the line's depth, D148).
    icon.textContent = content.perks[id] ? initials(t(content.perks[id].name)) : '';
    const key = document.createElement('span');
    key.className = 'action-key';
    key.textContent = String(i + 1);
    const cd = document.createElement('span');
    cd.className = 'action-cd';
    el.append(icon, key, cd);

    const tip = () => {
      const s = shown.find((x) => x.id === id);
      if (s) showTip(el, s.tip ?? abilityTip(s));
    };
    /** A consumable slot's picker (8.48) on a right-click or a long press, where the status asks for it. */
    const alt = () => Boolean(onAlt && shown.find((x) => x.id === id)?.alt);
    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && tip());
    el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && hideTip());
    el.addEventListener('contextmenu', (e) => {
      if (!alt() || longPressed) return;
      e.preventDefault();
      onAlt?.(id);
    });
    let timer = 0;
    let longPressed = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      longPressed = false;
      timer = window.setTimeout(() => {
        longPressed = true;
        if (alt()) onAlt?.(id);
        else tip();
      }, LONG_PRESS_MS);
    });
    const endPress = () => window.clearTimeout(timer);
    el.addEventListener('pointerup', endPress);
    el.addEventListener('pointercancel', endPress);
    el.addEventListener('click', (e) => {
      // A click shouldn't leave the keyboard on the button: Space casts (R16.3).
      if (e.detail > 0) el.blur();
      if (longPressed) {
        longPressed = false;
        return;
      }
      onUse(id);
    });
    return el;
  }

  /**
   * A consumable slot's face (8.48): the item's icon and how many the bags hold, as WoW's bar shows a potion;
   * empty, a plain tile. Redrawn only when the item changes.
   * @param {HTMLElement} el
   * @param {string | null} item
   * @param {number} count
   */
  function drawItem(el, item, count) {
    el.classList.add('action-slot');
    el.classList.toggle('empty', !item);
    const icon = /** @type {HTMLElement} */ (el.querySelector('.action-icon'));
    if ((el.dataset.item ?? '') !== (item ?? '')) {
      if (item) {
        const art = paintIcon(iconName({ kind: 'item', id: item }));
        art.className = 'icon';
        icon.replaceChildren(art);
        el.dataset.item = item;
      } else {
        icon.replaceChildren();
        delete el.dataset.item;
      }
    }
    let n = /** @type {HTMLElement | null} */ (el.querySelector('.action-count'));
    if (!n) {
      n = document.createElement('span');
      n.className = 'action-count';
      el.append(n);
    }
    const text = item ? String(count) : '';
    if (n.textContent !== text) n.textContent = text;
  }

  return {
    /**
     * @param {Status[]} statuses
     * @returns {boolean}  Whether the bar is shown.
     */
    update(statuses) {
      if (statuses.map((s) => s.id).join() !== shown.map((s) => s.id).join()) {
        root.replaceChildren(...statuses.map((s, i) => button(s.id, i)));
      }
      shown = statuses;
      for (const s of statuses) {
        const el = /** @type {HTMLElement} */ (root.querySelector(`[data-ability="${CSS.escape(s.id)}"]`));
        el.classList.toggle('lit', s.lit && s.usable);
        el.classList.toggle('armed', s.armed);
        el.classList.toggle('unusable', !s.usable && !s.armed);
        el.classList.toggle('cooling', Boolean(s.cooldown));
        const cd = /** @type {HTMLElement} */ (el.querySelector('.action-cd'));
        const text = s.cooldown ? left(s.cooldown) : '';
        if (cd.textContent !== text) cd.textContent = text;
        // A gear button (D148) brings its own label and tooltip; a consumable slot its item's icon (8.48).
        if (s.item !== undefined) drawItem(el, s.item ?? null, s.count ?? 0);
        else if (s.label !== undefined) {
          const icon = /** @type {HTMLElement} */ (el.querySelector('.action-icon'));
          if (icon.textContent !== s.label) icon.textContent = s.label;
        }
        if (s.drop) el.dataset.drop = s.drop;
        el.setAttribute('aria-label', `${s.tip?.title ?? t(content.perks[s.id].name)}${s.item ? ` ×${s.count ?? 0}` : ''}${text ? `, ${t('ability.cooling', { left: text })}` : ''}`);
      }
      root.hidden = statuses.length === 0;
      return !root.hidden;
    },
  };
}
