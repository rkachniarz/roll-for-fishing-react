// The bucket and the bag in the lower right corner, where a catch flies (src/ui/flight.js), as the
// 2D game keeps them (R16.2): a caught fish goes to the bucket, a thing found to the bag (the 2D
// main.js flies to `#bucket` or `#bag` by the event). Each is the prototype's own 32-pixel icon
// (icons.js), drawn at a whole number of device pixels per icon pixel and placed on whole device
// pixels so it stays crisp. A count of what it holds sits in its corner, as WoW's stack count; it
// gives a little hop, in whole device pixels and no easing, when something lands.
//
// A tap (or a click, or B for both) opens it as WoW opens a bag: a small framed window beside the
// column, a slot per stack (the 2D game's own slots, src/ui/links.js `slot`, edged in the rarity
// colour), empty slots for the room left. A tap on a slot shows the game's own tooltip
// (src/ui/tooltip.js, D119: a tap on touch, hover with a mouse); a tap elsewhere closes it. The
// windows stack upward from the bottom, the bag lowest, as WoW stacks its bags; Escape closes them
// before it gives the line up (aim.js), and they stay open while fishing, as WoW's do.
//
// Trap: the corner slots are `.bag-slot`, never `.slot`: `.slot` is the 2D game's slot button
// (links.js), which the windows are filled with.

import { hideTip } from '../../src/ui/tooltip.js';
import { slot as thingSlot } from '../../src/ui/links.js';
import { paintIcon } from '../../src/scene/icons.js';
import { valuesFor } from '../../src/engine/game.js';
import { t } from '../../src/strings.js';
import { BAG_ICON, BUCKET_ICON } from './icons.js';

/**
 * About how big an icon is on the page, in CSS px: the active Fishing icon in the owner's WoW
 * phone screenshot, about the bobber's height there (the owner agreed to the guess, 2026-12-19).
 * Device pixels per icon pixel are the whole number nearest to it (a tie goes up): 4 on the phone
 * (48.8 CSS px at devicePixelRatio 2.625), 2 on a desktop at 1 (64; 1 would be 32), 2 at 1.5 (42.7).
 * @knob
 */
export const SLOT_ICON_CSS = 48;
/** How far the slots sit from the right and the bottom, in CSS px (above the `#tag` line), and apart. @knob */
const SLOT_RIGHT_CSS = 8;
const SLOT_BOTTOM_CSS = 24;
const SLOT_GAP_CSS = 6;
/** The slot's edge and the room round the icon, in icon pixels (so they keep to the icon's grid). */
const EDGE_PX = 1;
const PAD_PX = 1;
/**
 * An icon in an open window, in CSS px: the whole number of device pixels per icon pixel nearest
 * it, as the 2D game's bag (src/main.js `--slot-icon`): 3 on the phone (36.6 CSS px), 1 on a
 * desktop at 1 (32). A tooltip's picture is twice that (D119). @knob
 */
const WINDOW_ICON_CSS = 32;
/** A window's slots across, as the 2D game's bag and bucket grids. */
const COLUMNS = 4;

/** @typedef {import('../../src/engine/state.js').GameState} GameState */

/**
 * One corner slot and its window: the icon, its count, its hop, what it holds.
 * @param {object} o
 * @param {string} o.icon  An icon name (icons.js).
 * @param {string} o.id    The element's id, as the 2D page's (`bucket`, `bag`).
 * @param {string} o.label
 * @param {() => number} o.held  How many it holds now, for the corner's count.
 * @param {() => { note: string, slots: HTMLElement[] }} o.contents  The window's line and slots, from the state.
 * @param {() => void} o.onToggle  The windows are laid out again (opened, closed, grown).
 */
function createSlot({ icon, id, label, held, contents, onToggle }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.id = id;
  el.className = 'bag-slot';
  el.setAttribute('aria-label', label);
  el.setAttribute('aria-expanded', 'false');
  const art = paintIcon(icon);
  art.className = 'icon';
  const count = document.createElement('span');
  count.className = 'count';
  el.append(art, count);
  document.body.append(el);
  let hop = 2;
  /** How many icons have landed here (the checks read it, main.js `window.proto`). */
  let landed = 0;

  // The window: a head with the icon, the name and the close button; a line; the grid.
  const win = document.createElement('section');
  win.className = 'bag-window';
  win.id = `${id}-window`;
  win.hidden = true;
  win.setAttribute('aria-label', label);
  const head = document.createElement('div');
  head.className = 'bag-head';
  const small = paintIcon(icon);
  small.className = 'bag-head-icon';
  const title = document.createElement('h2');
  title.textContent = label;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'bag-close';
  close.textContent = '×';
  close.setAttribute('aria-label', `Close the ${label.toLowerCase()}`);
  close.addEventListener('click', () => setOpen(false));
  head.append(small, title, close);
  const note = document.createElement('p');
  note.className = 'bag-note';
  const grid = document.createElement('div');
  grid.className = 'bag-grid';
  win.append(head, note, grid);
  document.body.append(win);

  el.addEventListener('click', () => setOpen(win.hidden));

  /** Draws the window afresh from the state, if it is open, and the corner's count. */
  function refresh() {
    const n = held();
    count.textContent = n > 0 ? String(n) : '';
    if (win.hidden) return;
    const c = contents();
    note.textContent = c.note;
    grid.replaceChildren(...c.slots);
  }

  /** @param {boolean} open */
  function setOpen(open) {
    if (open === !win.hidden) return;
    win.hidden = !open;
    el.classList.toggle('open', open);
    el.setAttribute('aria-expanded', String(open));
    hideTip();
    refresh();
    onToggle();
  }

  /** Sizes and places the slot `above` CSS px over the lowest one's place; returns its side, CSS px. */
  function place(above) {
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round((SLOT_ICON_CSS * dpr) / art.width));
    const dev = (v) => Math.round(v * dpr) / dpr;
    art.style.width = art.style.height = `${(art.width * k) / dpr}px`;
    el.style.borderWidth = `${(EDGE_PX * k) / dpr}px`;
    el.style.padding = `${(PAD_PX * k) / dpr}px`;
    el.style.right = `${dev(SLOT_RIGHT_CSS)}px`;
    el.style.bottom = `${dev(SLOT_BOTTOM_CSS + above)}px`;
    hop = (2 * k) / dpr;
    return ((art.width + 2 * (EDGE_PX + PAD_PX)) * k) / dpr;
  }

  /** Something landed: count what it holds now, redraw an open window, and hop. */
  function land() {
    landed++;
    refresh();
    onToggle();
    el.animate(
      [
        { transform: 'translate(0, 0)', easing: 'steps(1, end)' },
        { transform: `translate(0, ${-2 * hop}px)`, easing: 'steps(1, end)', offset: 0.25 },
        { transform: `translate(0, ${-hop}px)`, easing: 'steps(1, end)', offset: 0.6 },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 260 },
    );
  }

  return {
    el,
    win,
    land,
    place,
    refresh,
    setOpen,
    get open() {
      return !win.hidden;
    },
    /** How many icons have landed here. */
    get count() {
      return landed;
    },
  };
}

/** @param {number} n  Empty slots to draw. */
const empties = (n) =>
  Array.from({ length: Math.max(0, n) }, () => {
    const s = document.createElement('span');
    s.className = 'slot empty';
    return s;
  });

/**
 * The bucket above the bag, both on the right, so the log beside them keeps its width (a row of
 * two would take a third of the phone's width from it). `onResize` hears the column's width in CSS
 * px, so the log can stop short of it.
 * @param {(width: number) => void} onResize
 * @param {() => GameState} getState  The game now.
 */
export function createSlots(onResize, getState) {
  let column = 0;
  /** The windows stack upward from the bottom, the bag lowest, each beside the column. */
  function layout() {
    const dpr = window.devicePixelRatio || 1;
    const dev = (v) => Math.round(v * dpr) / dpr;
    let bottom = SLOT_BOTTOM_CSS;
    for (const s of [bag, bucket]) {
      if (!s.open) continue;
      s.win.style.right = `${dev(column + SLOT_GAP_CSS)}px`;
      s.win.style.bottom = `${dev(bottom)}px`;
      bottom += s.win.offsetHeight + SLOT_GAP_CSS;
    }
  }

  const bucketSize = () => valuesFor(getState()).flat.bucketSize;
  const bucket = createSlot({
    icon: BUCKET_ICON,
    id: 'bucket',
    label: t('hud.bucket'),
    held: () => getState().bucket.reduce((n, b) => n + b.count, 0),
    contents: () => {
      const state = getState();
      const size = bucketSize();
      const fish = state.bucket.reduce((n, b) => n + b.count, 0);
      // A slot per stack, identical twins sharing one (D50), then the room left (D57), as the 2D bucketPane.
      return {
        note: t('bucket.count', { count: fish, size }),
        slots: [...state.bucket.map((b) => thingSlot({ kind: 'fish', fish: b.fish }, b.count)), ...empties(size - fish)],
      };
    },
    onToggle: () => layout(),
  });
  const bag = createSlot({
    icon: BAG_ICON,
    id: 'bag',
    label: t('hud.bag'),
    held: () => getState().bags.reduce((n, b) => n + b.count, 0),
    contents: () => {
      const items = getState().bags;
      // Whole rows, and at least one, as the 2D bagPane; one grid, no tabs: the prototype's finds are few.
      const shown = Math.max(COLUMNS, Math.ceil(items.length / COLUMNS) * COLUMNS);
      const n = items.reduce((sum, b) => sum + b.count, 0);
      return {
        note: n ? `${n} ${n === 1 ? 'thing' : 'things'} found` : 'Nothing found yet',
        slots: [...items.map((b) => thingSlot({ kind: 'item', id: b.id }, b.count)), ...empties(shown - items.length)],
      };
    },
    onToggle: () => layout(),
  });

  function resize() {
    const side = bag.place(0);
    bucket.place(side + SLOT_GAP_CSS);
    column = SLOT_RIGHT_CSS + side;
    // The windows' slots and the tooltip's picture at whole device pixels per icon pixel (src/main.js's --slot-icon).
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round((WINDOW_ICON_CSS * dpr) / 32));
    const root = document.documentElement.style;
    root.setProperty('--slot-icon', `${(32 * k) / dpr}px`);
    root.setProperty('--tip-icon', `${(64 * k) / dpr}px`);
    root.setProperty('--slot', `${Math.ceil((32 * k) / dpr) + 12}px`);
    onResize(column);
    layout();
  }
  window.addEventListener('resize', resize);
  resize();
  bag.refresh();
  bucket.refresh();

  // B opens and closes both, as WoW's "Open All Bags"; Escape closes them first, before aim.js
  // gives the line up (a capture listener on window runs before aim.js's own).
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'KeyB' && !e.repeat) {
        const open = !(bag.open || bucket.open);
        bag.setOpen(open);
        bucket.setOpen(open);
      } else if (e.code === 'Escape' && (bag.open || bucket.open)) {
        e.stopImmediatePropagation();
        hideTip();
        bag.setOpen(false);
        bucket.setOpen(false);
      }
    },
    true,
  );
  // A button keeps the focus after a click, and Space would press it again: Space is the strike's.
  document.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest?.('button');
    if (b) b.blur();
  });

  /** The state changed outside a landing (an event's gift): the counts and any open window. */
  function refresh() {
    bag.refresh();
    bucket.refresh();
    layout();
  }
  return { bag, bucket, refresh };
}
