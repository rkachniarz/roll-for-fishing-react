// @ts-check
// The panes over the scene (R16.4): the character, the journal (and its reputation tab, D261), the bucket, the barter
// window (the Tinker's too, D279), who is in the inn (D248), the menu, the settings and the dev bench, one at a time, and the bag beside them
// over the log (D83); the map over the whole screen (12.1). What each pane holds is drawn by panels.js; this opens and closes
// them, goes where the map says, and moves items: drag and drop and right-click (R8.1, R8.7, D83, D163),
// and a paper-doll slot's list, WoW's flyout (T.3, D164).
//
// Trap: A tap or left click on a paper-doll slot opens its list (D164), WoW's flyout, and relies on
// the click after a long press or right-click being swallowed (`src/ui/drag.js`): one that fired a
// click would open the list too.
//  The slot is kept in `flyoutKey` and the list redrawn with the pane, so it never shows stale
//   bags.

import { createBench } from '../dev.js';
import { addToStew, eatStew, feedTank, fromAquarium, helpOut, trade } from '../engine/barter.js';
import { buy, handIn } from '../engine/tinker.js';
import { CONSUMABLE_SLOTS, setConsumable, slottable, useConsumable } from '../engine/consumables.js';
import { equip, EQUIPMENT_SLOTS, fits, hookFish, moveEquipped, moveInBags, quickEquip, unequip } from '../engine/equipment.js';
import { travel, valuesFor } from '../engine/game.js';
import { paneHere } from '../engine/hotspots.js';
import { completionShown } from '../engine/knowledge.js';
import { settlePerks } from '../engine/perks.js';
import { content } from '../generated/content.js';
import { applySettings, saveSettings, showDice } from '../settings.js';
import { t, tParts } from '../strings.js';
import { createBook } from './book.js';
import { finishDice, shown } from './desk-dice.js';
import { promptPlayer } from './dialogs.js';
import { setupDrag } from './drag.js';
import { showError } from './errors.js';
import { toTankWarned } from './fish-menu.js';
import { bagTab, rarityColour } from './links.js';
import { fishLink, logEvents } from './log-lines.js';
import { createMap } from './map.js';
import { $, audio, bagOpen, castInProgress, DEV, devOverrides, extraSources, isWide, lineOut, log, pane, reducedMotion, save, setBagOpen, setPane, setSettings, setState, settings, state, storage } from './page.js';
import { bagPane, bucketPane, guestsPane, journalPane, journalTabs, menuPane, playerPane, reputationPane, settingsPane, shopPane, slotFlyout } from './panels.js';
import { changeState, learnPerk, render } from './render.js';
import { exportSave, toTitle } from './title.js';
import { hideTip } from './tooltip.js';

/** @typedef {import('./page.js').Pane} Pane */

/** @typedef {import('../engine/state.js').GameState} GameState */

/** The paper doll's slot whose list is open (D164): kept across redraws, so it shows what the bags hold now. */
let flyoutKey = /** @type {string | null} */ (null);

/** @type {import('./panels.js').BagTab} */
let bagTabShown = 'equipment';

/** The journal's tab shown (8.39, D261): kept while the page is open, as the bag's is. @type {import('./panels.js').JournalTab} */
let journalTabShown = 'catches';

/** The game menu, or the settings opened from it, is over the scene. */
export function menuOpen() {
  return pane === 'menu' || pane === 'settings';
}

/** @param {Pane} name */
export function togglePane(name) {
  setPane(pane === name ? null : name);
  leftShop();
  hideTip();
  renderPane();
}

/** The barter window closed: the state forgets it (R18.2). */
function leftShop() {
  if (pane === 'shop' || !state?.shop) return;
  setState({ ...state, shop: null });
  if (!castInProgress()) save(state);
}

export function toggleBag() {
  setBagOpen(!bagOpen);
  hideTip();
  renderPane();
}

/**
 * On a phone, a tap on the scene closes the panes the button row opened, the
 * bag too, and does nothing else (D162); a second tap acts. On a wide screen
 * there is room for both, so the tap acts with a pane open. The map covers
 * the scene; with the barter window open, the bag beside it stays too.
 * @returns {boolean} Whether the tap was spent closing.
 */
export function closedByTap() {
  if (isWide() || pane === 'map' || pane === 'shop') return false;
  const closing = pane !== null;
  if (!closing && !bagOpen) return false;
  if (closing) setPane(null);
  setBagOpen(false);
  hideTip();
  renderPane();
  return true;
}

/** Escape closes a slot's list first (D164), then the pane over the scene, then the bag. */
export function closePane() {
  if (flyoutKey) closeFlyout();
  else if (pane) setPane(null);
  else if (bagOpen) setBagOpen(false);
  else return;
  leftShop();
  hideTip();
  renderPane();
}

/** The map, over the whole screen (12.1): the pane called map, shown on its own. */
const mapView = createMap($('mapPopup'), {
  onTravel: (location, spot) => {
    setPane(null);
    renderPane();
    travelTo(location, spot);
  },
  onClose: () => {
    setPane(null);
    renderPane();
  },
});

export function renderPane() {
  if (pane !== 'player') flyoutKey = null;
  renderBag();
  const box = $('pane');
  box.hidden = !pane || !state || pane === 'map';
  if (pane === 'map' && state) mapView.show(state);
  else mapView.hide();
  box.classList.toggle('pane-center', menuOpen());
  for (const b of document.querySelectorAll('[data-pane]')) {
    const name = b.getAttribute('data-pane');
    b.setAttribute('aria-pressed', String(name === 'bag' ? bagOpen && Boolean(state) : name === pane));
  }
  if (!pane || !state || pane === 'map') return;
  // From before the strike while the dice roll (D202): the bucket's count changes as they land.
  const s = /** @type {GameState} */ (shown());
  const body = $('paneBody');
  // Another pane starts at its top, not where the last one was scrolled to.
  const fresh = body.dataset.shown !== pane;
  if (fresh) {
    body.dataset.shown = pane;
    queueMicrotask(() => (body.scrollTop = 0));
  }
  // The barter window stays with its vendor (R18.2), the list of who is in with the big table (D248, D253).
  if ((pane === 'shop' && !s.shop) || (pane === 'guests' && paneHere(s) !== 'guests')) {
    setPane(null);
    box.hidden = true;
    return;
  }
  $('paneTitle').textContent =
    pane === 'player' ? s.character.name : pane === 'shop' ? t(content.vendors[/** @type {string} */ (s.shop)].name) : pane === 'dev' || pane === 'settings' ? t(`menu.${pane}`) : t(`hud.${pane}`);
  switch (pane) {
    case 'player':
      body.replaceChildren(...playerPane(s, valuesFor(s, extraSources()).flat, learnPerk));
      if (flyoutKey) showFlyout(s);
      break;
    case 'journal':
      // Two tabs (8.39, D261): what was caught and found, and the reputation pane.
      body.replaceChildren(
        journalTabs(journalTabShown, (tab) => {
          journalTabShown = tab;
          renderPane();
        }),
        ...(journalTabShown === 'reputation' ? reputationPane(s) : journalPane(s, completionShown(s, valuesFor(s, extraSources())))),
      );
      break;
    case 'bucket':
      body.replaceChildren(...bucketPane(s, valuesFor(s, extraSources()).flat.bucketSize));
      break;
    case 'shop':
      body.replaceChildren(
        ...shopPane(s, /** @type {string} */ (s.shop), {
          trade: (offer) => changeState(trade(/** @type {GameState} */ (state), /** @type {string} */ (s.shop), offer)),
          stew: (i) => changeState(addToStew(/** @type {GameState} */ (state), i)),
          eat: () => changeState(eatStew(/** @type {GameState} */ (state))),
          toTank: (i) => toTankWarned(i),
          fromTank: (i) => changeState(fromAquarium(/** @type {GameState} */ (state), i)),
          feed: () => changeState(feedTank(/** @type {GameState} */ (state))),
          help: (job) => changeState(helpOut(/** @type {GameState} */ (state), job)),
          handIn: (i) => changeState(handIn(/** @type {GameState} */ (state), i)),
          buy: (item) => changeState(buy(/** @type {GameState} */ (state), item)),
        }),
      );
      break;
    case 'guests':
      body.replaceChildren(...guestsPane(s));
      break;
    case 'menu':
      body.replaceChildren(
        ...menuPane({ onMainMenu: toTitle, onSettings: () => togglePane('settings'), onDev: bench ? () => togglePane('dev') : null, onExport: exportSave }),
      );
      break;
    case 'settings':
      // Built once when opened; a cast ending mustn't replace a slider being dragged.
      if (!fresh && body.hasChildNodes()) break;
      body.replaceChildren(
        ...settingsPane(settings, (change) => {
          setSettings({ ...settings, ...change });
          saveSettings(storage, settings);
          applySettings(settings);
          audio.setVolume(settings.sound);
          // The inputs already show the change: rebuilding them would take
          // the keyboard off the slider after one step.
        }, showDice(settings, reducedMotion.matches)),
      );
      break;
    case 'dev':
      // Put back only if it isn't there, so a field being typed in keeps focus.
      if (body.firstChild !== benchRoot) body.replaceChildren(benchRoot);
      bench?.refresh();
      break;
  }
}

function renderBag() {
  const box = $('bagPane');
  box.hidden = !bagOpen || !state;
  if (box.hidden || !state) return;
  $('bagTitle').textContent = t('hud.bag');
  $('bagBody').replaceChildren(
    ...bagPane(/** @type {GameState} */ (shown()), bagTabShown, (tab) => {
      bagTabShown = tab;
      hideTip();
      renderBag();
    }),
  );
}

/**
 * Going to another spot from the map pane (D101): only between casts, as
 * with equipment, so a cast keeps its checkpoint (D74).
 * @param {string} location
 * @param {string} spot
 */
export function travelTo(location, spot) {
  if (!state) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  if (lineOut()) {
    showError($('errors'), t('error.busyTravel'));
    return;
  }
  if (state.dive || state.jump) {
    showError($('errors'), t('error.busyDive'));
    return;
  }
  const out = travel(state, location, spot);
  if (out.error) showError($('errors'), t(`error.${out.error}`));
  if (out.state === state) return;
  // A barter window stays with its vendor (R18.2).
  setState(out.state.shop ? { ...out.state, shop: null } : out.state);
  if (pane === 'shop') setPane(null);
  const where = content.locations[location].spots.find((/** @type {{ id: string }} */ s) => s.id === spot);
  log.add(t('log.travel', { spot: t(where.name) }));
  logEvents(out.events);
  save(state);
  // A spot's own pane opens on arriving (D253): the big table's list of who is in the inn.
  const opens = paneHere(state);
  if (opens) setPane(opens);
  render();
  promptPlayer();
}

/**
 * A Tiny fish from the bucket onto the hook (R13.4, D41): only between casts,
 * as with equipment.
 * @param {number} index  Into the bucket.
 */
export function hookFromBucket(index) {
  if (!state) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const out = hookFish(state, index);
  if (out.fish) log.add(tParts('log.hooked', { fish: fishLink(out.fish) }));
  changeItems(out);
}

// ---------- Moving items: drag and drop, right-click (R8.1, R8.7; D83) ----------

/**
 * Takes what an equipment move returned: an error in red, or the new state,
 * saved. Only between casts, so a cast keeps its checkpoint (D74).
 * @param {{ state: GameState, error?: string }} out
 */
function changeItems(out) {
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  if (out.error) showError($('errors'), t(`error.${out.error}`));
  if (out.state === state) return;
  setState(out.state);
  save(state);
  hideTip();
  render();
}

/** @param {string} where  "bag:3", "bag:end", "bag:pane", "equip:rod" or a consumable slot, "slot:0". */
const parseSpot = (where) => {
  const [kind, key] = where.split(':');
  return { kind, key, index: kind === 'bag' && /^\d+$/.test(key) ? Number(key) : null };
};

/**
 * @param {string} fromSpot
 * @param {string} toSpot
 */
function moveItem(fromSpot, toSpot) {
  if (!state || fromSpot === toSpot) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const from = parseSpot(fromSpot);
  const to = parseSpot(toSpot);
  // Onto a consumable slot on the action bar (8.48, D280): the slot points at it, the item stays in the bags.
  if (to.kind === 'slot') {
    const id = from.kind === 'bag' && from.index !== null ? state.bags[from.index]?.id : null;
    if (id && slottable(id)) changeItems({ state: setConsumable(state, Number(to.key), id) });
    else showError($('errors'), t('error.consumable.wrong'));
    return;
  }
  if (from.kind === 'bag' && from.index !== null) {
    if (to.kind === 'equip') changeItems(equip(state, from.index, to.key));
    // Onto the bag's background: it stays where it was.
    else if (to.key !== 'pane') changeItems(moveInBags(state, from.index, to.index));
  } else if (from.kind === 'equip') {
    const stack = state.equipped[from.key];
    if (to.kind === 'equip') changeItems(moveEquipped(state, from.key, to.key));
    else {
      // Show the tab it lands in.
      if (stack) bagTabShown = bagTab(stack.id);
      changeItems(unequip(state, from.key, to.index));
    }
  }
}


/** The reading window (13.8, D202): a page from the bags, WoW's book frame. */
const book = createBook(/** @type {HTMLDialogElement} */ ($('book')));

/**
 * A right-click, or a long press on a phone (drag.js, D163): a bag item into
 * its slot, an equipped item back to the bags, a page read, as WoW's.
 * @param {string} from  The slot's data-drag: "bag:3" / "equip:rod".
 */
function quickMove(from) {
  if (!state) return;
  const spotFrom = parseSpot(from);
  const reading = spotFrom.kind === 'bag' && spotFrom.index !== null ? state.bags[spotFrom.index]?.id : null;
  // A page is read (13.8, D202), even with the line out: reading changes nothing.
  if (reading && content.items[reading]?.page) {
    hideTip();
    const item = content.items[reading];
    book.open(t(item.name), rarityColour(item.rarity), t(item.page));
    return;
  }
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const spot = parseSpot(from);
  const id = spot.kind === 'bag' && spot.index !== null ? state.bags[spot.index]?.id : null;
  // A potion is drunk (R18.8), chum thrown in the water here (8.48), the
  // Tinker's mystery contraption drawn as it is used (D279), an item that calls up an event is used for it
  // (14.5); anything else goes into its slot.
  if (id && content.items[id]?.use) changeState(useConsumable(state, id));
  else if (spot.kind === 'bag' && spot.index !== null) changeItems(quickEquip(state, spot.index));
  else if (spot.kind === 'equip') {
    const stack = state.equipped[spot.key];
    if (stack) bagTabShown = bagTab(stack.id);
    changeItems(unequip(state, spot.key));
  }
}

// ---------- A slot's list, as WoW's flyout (T.3, D164) ----------

/**
 * Draws the open slot's list beside its slot on the paper doll, over the
 * stats: to the right of the left column, to the left of the right one.
 * @param {GameState} s
 */
function showFlyout(s) {
  const doll = document.getElementById('doll');
  const at = /** @type {HTMLElement | null} */ (doll?.querySelector(`[data-slot="${flyoutKey}"]`) ?? null);
  if (!doll || !at || !flyoutKey) {
    flyoutKey = null;
    return;
  }
  doll.querySelector('.flyout')?.remove();
  const box = slotFlyout(s, flyoutKey, (index) => pickFor(/** @type {string} */ (flyoutKey), index));
  const gap = 4;
  box.style.top = `${at.offsetTop}px`;
  // Between the two columns, so the other column's slots stay in sight; it scrolls sideways.
  box.style.maxWidth = `${doll.clientWidth - 2 * (at.offsetWidth + gap)}px`;
  if (at.offsetLeft < doll.clientWidth / 2) box.style.left = `${at.offsetLeft + at.offsetWidth + gap}px`;
  else box.style.right = `${doll.clientWidth - at.offsetLeft + gap}px`;
  doll.append(box);
}

function closeFlyout() {
  flyoutKey = null;
  document.querySelector('.flyout')?.remove();
}

/**
 * An item picked from a slot's list: equipped as anywhere else, never with
 * the line out (D83).
 * @param {string} key  The slot.
 * @param {number} index  Into the bags.
 */
function pickFor(key, index) {
  if (!state) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  closeFlyout();
  changeItems(equip(state, index, key));
}


// ---------- ?dev: the bench, opened from the menu (DEV_PLAN 3.4) ----------

const benchRoot = document.createElement('div');
benchRoot.className = 'dev';
benchRoot.id = 'devBench';
const bench = DEV
  ? createBench(benchRoot, {
      getState: () => state,
      // Only between casts, so a cast in progress keeps its checkpoint (D74).
      setState: (/** @type {GameState} */ next) => {
        if (castInProgress()) return;
        // A new level from the bench gives its level-1 perk as a cast would (D96).
        const settled = settlePerks(next);
        setState(settled.state);
        logEvents(settled.taken.map((id) => ({ type: 'perk', perk: id })));
        save(state);
        render();
        promptPlayer();
      },
      overrides: devOverrides,
      extraSources,
      onChange: render,
    })
  : null;

// ---------- Wiring, once at the start ----------

/** The panes' and the bag's close buttons, dragging items, and the paper doll's slot lists: once, at the start. */
export function setupPanes() {
  $('paneClose').setAttribute('aria-label', t('hud.close'));
  $('paneClose').addEventListener('click', () => {
    setPane(null);
    leftShop();
    hideTip();
    renderPane();
  });
  $('bagClose').setAttribute('aria-label', t('hud.close'));
  $('bagClose').addEventListener('click', toggleBag);
  // Dropped on the bag button, an equipped item goes back to the bags.
  $('bag').dataset.drop = 'bag:pane';
  setupDrag({
    onDrop: moveItem,
    onUse: quickMove,
    // While dragging, the slots it fits light up.
    targetsFor: (fromSpot) => {
      if (!state) return [];
      const from = parseSpot(fromSpot);
      const id = from.kind === 'bag' ? state.bags[from.index ?? -1]?.id : state.equipped[from.key]?.id;
      if (!id) return [];
      // Something that can be used from the bags lights up the consumable slots too (8.48).
      const slots = from.kind === 'bag' && slottable(id) ? Array.from({ length: CONSUMABLE_SLOTS }, (_, i) => `slot:${i}`) : [];
      return [...EQUIPMENT_SLOTS.filter((s) => fits(id, s.key) && s.key !== from.key).map((s) => `equip:${s.key}`), ...slots];
    },
  });
  // A tap or a left click on a slot on the paper doll opens its list, or closes
  // it again. A long press or a right-click is the quick move (D163): it fires
  // no click. The slot's own tooltip shows as before (bindTip).
  $('paneBody').addEventListener('click', (e) => {
    const at = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest?.('#doll [data-slot]'));
    if (!at || pane !== 'player' || !state) return;
    const key = /** @type {string} */ (at.dataset.slot);
    if (flyoutKey === key) {
      closeFlyout();
      return;
    }
    flyoutKey = key;
    showFlyout(state);
  });

  // A press anywhere but the list and its own slot closes the list.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!flyoutKey) return;
      const target = /** @type {Element} */ (e.target);
      if (target.closest?.('.flyout') || target.closest?.(`#doll [data-slot="${flyoutKey}"]`)) return;
      closeFlyout();
    },
    true,
  );
}
