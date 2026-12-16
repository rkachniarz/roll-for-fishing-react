// @ts-check
// One tooltip at a time, WoW style (D29): the name in its rarity colour, then
// plain lines. With a mouse it shows while the pointer is over the thing
// (D119); on a touch screen a tap shows it, and a tap anywhere else, or a
// second tap on the same thing, closes it. It belongs to the layer over the
// scene (D71), so it never casts.
//
// Trap: Bind tooltips with `bindTip` (D119): hover with a mouse, a tap on touch. A bare `showTip`
// toggles and has no hover.

import { paintIcon } from '../scene/icons.js';

/**
 * @typedef {Object} Tip
 * @property {string} title
 * @property {string} [colour]  The title's colour; plain text if missing.
 * @property {string} [icon]  An icon to show beside the words, twice its size in a slot (D119).
 * @property {{ text: string, tone?: 'flavor' | 'good' | 'bad' | 'hint' }[]} lines
 */

/** @type {HTMLElement | null} */
let box = null;
/** @type {HTMLElement | null} */
let anchor = null;
/** What the last press was made with: a click doesn't say in every browser. */
let lastPointer = '';

/**
 * Whether the player last used a touch screen rather than a mouse: a hint says
 * "Long press" or "Right-click" by it (D163).
 */
export const usingTouch = () => lastPointer !== '' && lastPointer !== 'mouse';

/**
 * @param {HTMLElement} at  What it belongs to: it opens above it, or below if there's no room.
 * @param {Tip} tip
 */
export function showTip(at, tip) {
  if (anchor === at) {
    hideTip();
    return;
  }
  openTip(at, tip);
}

/**
 * A tip in the bottom right corner of a frame, as WoW's mouseover tooltip sits by default (8.41, D257: a guest at
 * the inn hovered in the scene), so it never covers what is said over someone's head. It stays until `hideTip` or a press
 * outside `at`. With a mouse only: nothing needs hover (D10), so a tap does what it always did.
 * @param {HTMLElement} at  What it belongs to (the scene's canvas).
 * @param {HTMLElement} frame  Whose corner it sits in (the scene's frame).
 * @param {Tip} tip
 */
export function showTipInCorner(at, frame, tip) {
  openTip(at, tip);
  if (!box) return;
  const f = frame.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  box.style.left = `${Math.round(Math.max(8, Math.min(f.right, window.innerWidth) - b.width - 8))}px`;
  box.style.top = `${Math.round(Math.max(8, Math.min(f.bottom, window.innerHeight) - b.height - 8))}px`;
}

/** Whether the tip open now belongs to an element. @param {HTMLElement} at */
export const tipOn = (at) => anchor === at;

/**
 * Shows the tip, replacing any other; unlike `showTip`, never closes it.
 * @param {HTMLElement} at
 * @param {Tip} tip
 */
function openTip(at, tip) {
  hideTip();
  box = document.createElement('div');
  box.className = 'tip';
  box.setAttribute('role', 'tooltip');
  const title = document.createElement('p');
  title.className = 'tip-title';
  title.textContent = tip.title;
  if (tip.colour) title.style.color = tip.colour;
  const words = [
    title,
    ...tip.lines.map((line) => {
      const p = document.createElement('p');
      p.textContent = line.text;
      if (line.tone) p.className = `tip-${line.tone}`;
      return p;
    }),
  ];
  if (tip.icon) {
    const art = paintIcon(tip.icon);
    art.className = 'tip-icon';
    const text = document.createElement('div');
    text.className = 'tip-words';
    text.append(...words);
    box.classList.add('with-icon');
    box.append(art, text);
  } else {
    box.append(...words);
  }
  document.body.append(box);
  const r = at.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const left = Math.min(Math.max(8, r.left), window.innerWidth - b.width - 8);
  const top = r.top - b.height - 6 >= 8 ? r.top - b.height - 6 : r.bottom + 6;
  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
  anchor = at;
}

export function hideTip() {
  box?.remove();
  box = null;
  anchor = null;
}

/**
 * Gives an element its tooltip: on hover with a mouse, on a tap otherwise
 * (D119). A mouse click leaves it open, so a click on a slot doesn't hide
 * what the hover just showed.
 * @param {HTMLElement} el
 * @param {Tip | (() => Tip | null)} tip  A function is asked each time, for a tip that changes.
 */
export function bindTip(el, tip) {
  const get = typeof tip === 'function' ? tip : () => tip;
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || document.body.classList.contains('is-dragging')) return;
    lastPointer = 'mouse';
    const t = get();
    if (t) openTip(el, t);
  });
  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && anchor === el) hideTip();
  });
  el.addEventListener('click', (e) => {
    if (e.detail > 0 && lastPointer === 'mouse') {
      // Opened by the hover already, unless the pointer never moved onto it.
      if (anchor !== el) {
        const t = get();
        if (t) openTip(el, t);
      }
      return;
    }
    const t = get();
    if (t) showTip(el, t);
  });
}

document.addEventListener(
  'pointerdown',
  (e) => {
    lastPointer = e.pointerType;
    const target = /** @type {Node} */ (e.target);
    if (box && !box.contains(target) && !anchor?.contains(target)) hideTip();
  },
  true,
);
// A pane redrawn under the pointer takes the hovered slot with it, and no
// pointerleave comes: the tip would be left behind.
document.addEventListener('pointermove', () => {
  if (anchor && !anchor.isConnected) hideTip();
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && hideTip());
