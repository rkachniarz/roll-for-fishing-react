// The bucket and the bag in the lower right corner, where a catch flies (src/ui/flight.js), as the
// 2D game keeps them (R16.2): a caught fish goes to the bucket, a thing found to the bag (the 2D
// main.js flies to `#bucket` or `#bag` by the event). Each is the game's own icon (`ui/bucket`,
// `ui/bag`, src/scene/icons.js, the 2D action bar's), drawn at a whole number of device pixels per
// icon pixel and placed on whole device pixels so it stays crisp. A count of what landed sits in
// its corner, as WoW's stack count; it gives a little hop, in whole device pixels and no easing,
// when something lands.

import { paintIcon } from '../../src/scene/icons.js';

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
 * One slot: the icon, its count, its hop.
 * @param {string} icon  An icon name (icons.js).
 * @param {string} id    The element's id, as the 2D page's (`bucket`, `bag`).
 * @param {string} label
 */
function createSlot(icon, id, label) {
  const el = document.createElement('div');
  el.id = id;
  el.className = 'slot';
  el.setAttribute('aria-label', label);
  const art = paintIcon(icon);
  art.className = 'icon';
  const count = document.createElement('span');
  count.className = 'count';
  el.append(art, count);
  document.body.append(el);
  let n = 0;
  let hop = 2;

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

  /** Something landed: count it, and hop. */
  function land() {
    n++;
    count.textContent = String(n);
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
    land,
    place,
    get count() {
      return n;
    },
  };
}

/**
 * The bucket above the bag, both on the right, so the log beside them keeps its width (a row of
 * two would take a third of the phone's width from it). `onResize` hears the column's width in CSS
 * px, so the log can stop short of it.
 * @param {(width: number) => void} onResize
 */
export function createSlots(onResize) {
  const bag = createSlot('ui/bag', 'bag', 'Bag');
  const bucket = createSlot('ui/bucket', 'bucket', 'Bucket');
  function resize() {
    const side = bag.place(0);
    bucket.place(side + SLOT_GAP_CSS);
    onResize(SLOT_RIGHT_CSS + side);
  }
  window.addEventListener('resize', resize);
  resize();
  return { bag, bucket };
}
