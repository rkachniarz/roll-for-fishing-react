// @ts-check
// A fish's options (R21.1), as WoW's right-click menu: let it go, hook it as bait, eat it, put it in the
// stew or the aquarium (with a warning if it would eat a tankmate, D152, or be eaten). Opened by a
// right-click on a fish in the bucket, or a long press on a phone.

import { addToStew, atAquarium, atStew, eatFish, letGo, tankDanger, toAquarium } from '../engine/barter.js';
import { indoors } from '../engine/conditions.js';
import { isTiny } from '../engine/equipment.js';
import { hasPerk } from '../engine/perks.js';
import { t } from '../strings.js';
import { fishName, rarityColour } from './links.js';
import { showMenu } from './menu.js';
import { $, state } from './page.js';
import { hookFromBucket } from './panes.js';
import { changeState } from './render.js';
import { hideTip } from './tooltip.js';

/** @typedef {import('../engine/state.js').GameState} GameState */

/**
 * A fish into the aquarium (R17.5), but first a warning if it would share the
 * tank with one that would eat it, or that it would eat (D152), as WoW asks
 * "are you sure".
 * @param {number} index  Into the bucket.
 * @param {{ x: number, y: number }} [at]  Where to ask; the middle of the pane if not given.
 */
export function toTankWarned(index, at) {
  if (!state) return;
  const fish = state.bucket[index]?.fish;
  const danger = fish ? tankDanger(state, fish) : null;
  if (!danger) {
    changeState(toAquarium(state, index));
    return;
  }
  const box = $('pane').getBoundingClientRect();
  const where = at ?? { x: box.left + box.width / 2, y: box.top + box.height / 3 };
  const title = t('aquarium.warn', { eater: fishName(danger.eater), eaten: fishName(danger.eaten) });
  showMenu(where, title, 'var(--bad)', [
    { label: t('aquarium.anyway'), onClick: () => changeState(toAquarium(/** @type {GameState} */ (state), index)) },
    { label: t('aquarium.keepOut'), onClick: () => {} },
  ]);
}

/**
 * A fish's options (R21.1), at the pointer: Release, except in town; Hook as bait for
 * a Tiny fish; Eat with Sushi enjoyer; into the stew at the inn; into the
 * aquarium in the room.
 * @param {number} index  Into the bucket.
 * @param {{ x: number, y: number }} at
 */
function fishMenu(index, at) {
  if (!state) return;
  const stack = state.bucket[index];
  if (!stack) return;
  const s = state;
  /** @type {import('./menu.js').MenuOption[]} */
  const options = [];
  if (!indoors(s)) options.push({ label: t('fishMenu.release'), onClick: () => changeState(letGo(/** @type {GameState} */ (state), index)) });
  if (isTiny(stack.fish)) options.push({ label: t('fishMenu.hook'), onClick: () => hookFromBucket(index) });
  if (hasPerk(s, 'sushi-enjoyer')) options.push({ label: t('fishMenu.eat'), onClick: () => changeState(eatFish(/** @type {GameState} */ (state), index)) });
  if (atStew(s)) options.push({ label: t('fishMenu.stew'), onClick: () => changeState(addToStew(/** @type {GameState} */ (state), index)) });
  if (atAquarium(s)) options.push({ label: t('fishMenu.aquarium'), onClick: () => toTankWarned(index, at) });
  options.push({ label: t('fishMenu.cancel'), onClick: () => {} });
  hideTip();
  showMenu(at, fishName(stack.fish), rarityColour(stack.fish.rarity), options);
}

// A fish in the bucket: right-click, or a long press on a phone. Android fires
// contextmenu for the long press, iOS may not, so a timer does too: whichever
// comes first opens the menu, once per press. A finger that moves further than
// drag.js's slop is a scroll; the tap that ends a long press isn't a tap on the
// fish (its tooltip would open over the menu).
export function setupFishMenu() {
  /** @type {{ node: HTMLElement, id: number, x: number, y: number, timer: number } | null} */
  let press = null;
  /** The menu opened from this press: its closing click is swallowed. */
  let held = false;
  /** @param {PointerEvent | MouseEvent} e */
  const fishAt = (e) => /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest?.('[data-fish]'));
  const endPress = () => {
    if (press) window.clearTimeout(press.timer);
    press = null;
  };
  /** @param {HTMLElement} node @param {{ x: number, y: number }} at */
  const open = (node, at) => {
    const touch = press !== null;
    endPress();
    held = touch;
    fishMenu(Number(node.dataset.fish), at);
  };
  document.addEventListener(
    'contextmenu',
    (e) => {
      const node = fishAt(e);
      if (!node) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (press) open(press.node, { x: press.x, y: press.y });
      else if (!held) open(node, { x: e.clientX, y: e.clientY });
    },
    true,
  );
  document.addEventListener('pointerdown', (e) => {
    held = false;
    endPress();
    const node = fishAt(e);
    if (!node || e.pointerType === 'mouse') return;
    const at = { x: e.clientX, y: e.clientY };
    press = { node, id: e.pointerId, ...at, timer: window.setTimeout(() => press && open(node, at), 600) };
  });
  document.addEventListener('pointermove', (e) => {
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) endPress();
  });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, endPress);
  document.addEventListener(
    'click',
    (e) => {
      if (!held || !fishAt(e)) return;
      held = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
}
