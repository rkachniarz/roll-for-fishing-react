// The bag in the lower right corner, where a catch flies (src/ui/flight.js, as the 2D game's
// catch flies to its bucket and bags buttons, R16.2): the game's own bag icon (`ui/bag`,
// src/scene/icons.js, the 2D action bar's), drawn at a whole number of device pixels per icon
// pixel and placed on whole device pixels so it stays crisp. A count of what landed sits in its
// corner, as WoW's stack count; it gives a little hop, in whole device pixels and no easing,
// when something lands.

import { paintIcon } from '../../src/scene/icons.js';

/** About how big the bag is on the page, in CSS px: a WoW bag slot on the phone. @knob */
const BAG_CSS = 38;
/** How far the bag sits from the right and the bottom, in CSS px: above the `#tag` line. @knob */
const BAG_RIGHT_CSS = 8;
const BAG_BOTTOM_CSS = 24;

export function createBag() {
  const el = document.createElement('div');
  el.id = 'bag';
  el.setAttribute('aria-label', 'Bag');
  const art = paintIcon('ui/bag');
  art.className = 'icon';
  const count = document.createElement('span');
  count.className = 'count';
  el.append(art, count);
  document.body.append(el);
  let n = 0;
  let hop = 2;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    // Device pixels per icon pixel, whole: 3 on the phone (36.6 CSS px), 1 on a desktop (32).
    const k = Math.max(1, Math.round((BAG_CSS * dpr) / art.width));
    const side = (art.width * k) / dpr;
    art.style.width = art.style.height = `${side}px`;
    el.style.right = `${Math.round(BAG_RIGHT_CSS * dpr) / dpr}px`;
    el.style.bottom = `${Math.round(BAG_BOTTOM_CSS * dpr) / dpr}px`;
    // The slot's edge and room round the icon, whole device pixels too, so the icon stays on the grid.
    el.style.borderWidth = `${k / dpr}px`;
    el.style.padding = `${(2 * k) / dpr}px`;
    hop = (2 * k) / dpr;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Something landed in the bag: count it, and hop. */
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
    get count() {
      return n;
    },
  };
}
