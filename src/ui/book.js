// @ts-check
// The reading window, WoW's book frame (13.8, D202, D29): an item with `page`
// text (D111) opens here on a right-click, or a long press on a touch screen
// (D163), instead of reading in its tooltip. A parchment page under the item's
// name, a close button, and page turns once the text is longer than a page.
// The look is a placeholder of flat colours (CR-20, docs/ui.md).
//
// Trap: The text is cut into pages by measuring it in the open window (`paginate`), so the page
// must be shown before it is cut, and is cut again when the screen changes size. Nothing about a
// page's length is written down: a longer text, a bigger font or a narrower phone just gives
// more pages.

import { t } from '../strings.js';

/**
 * @param {HTMLDialogElement} dialog  `#book` in index.html.
 */
export function createBook(dialog) {
  const title = /** @type {HTMLElement} */ (dialog.querySelector('#bookTitle'));
  const sheet = /** @type {HTMLElement} */ (dialog.querySelector('#bookPage'));
  const foot = /** @type {HTMLElement} */ (dialog.querySelector('#bookFoot'));
  const number = /** @type {HTMLElement} */ (dialog.querySelector('#bookNumber'));
  const prev = /** @type {HTMLButtonElement} */ (dialog.querySelector('#bookPrev'));
  const next = /** @type {HTMLButtonElement} */ (dialog.querySelector('#bookNext'));
  const close = /** @type {HTMLButtonElement} */ (dialog.querySelector('#bookClose'));
  prev.textContent = t('book.prev');
  next.textContent = t('book.next');
  close.setAttribute('aria-label', t('book.close'));

  let text = '';
  /** @type {string[][]} Each page's paragraphs. */
  let pages = [];
  let at = 0;

  function show() {
    sheet.replaceChildren(
      ...(pages[at] ?? []).map((words) => {
        const p = document.createElement('p');
        p.textContent = words;
        return p;
      }),
    );
    foot.hidden = pages.length < 2;
    number.textContent = t('book.page', { n: at + 1 });
    prev.disabled = at === 0;
    next.disabled = at >= pages.length - 1;
  }

  function cut() {
    pages = paginate(text, sheet);
    at = Math.min(at, pages.length - 1);
    show();
  }

  prev.addEventListener('click', () => {
    if (at > 0) at--;
    show();
  });
  next.addEventListener('click', () => {
    if (at < pages.length - 1) at++;
    show();
  });
  close.addEventListener('click', () => dialog.close());
  // A click on the dimmed page around it closes it too, as a click away from WoW's frame would.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dialog.close();
    }
  });
  window.addEventListener('resize', () => dialog.open && cut());

  return {
    /**
     * Opens the window on a text.
     * @param {string} name  The item's name, the window's title.
     * @param {string} colour  The title's colour: the item's rarity.
     * @param {string} words  The text; a blank line starts a paragraph.
     */
    open(name, colour, words) {
      title.textContent = name;
      title.style.color = colour;
      text = words;
      at = 0;
      if (!dialog.open) dialog.showModal();
      // Cut once it is shown, so the page has its size.
      cut();
      // Nothing behind it keeps the focus: Space mustn't cast or turn a page by accident.
      close.focus();
    },
    /** Whether it is open. */
    get isOpen() {
      return dialog.open;
    },
  };
}

/**
 * Cuts a text into pages that fit `sheet`, as it is sized now: paragraphs on
 * blank lines, then word by word. Leaves `sheet` empty.
 * @param {string} text
 * @param {HTMLElement} sheet
 * @returns {string[][]}  Each page's paragraphs.
 */
export function paginate(text, sheet) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim().split(/\s+/).filter(Boolean))
    .filter((p) => p.length);
  /** @type {string[][]} */
  const pages = [];
  /** @type {string[]} */
  let page = [];
  sheet.replaceChildren();
  const overflows = () => sheet.scrollHeight > sheet.clientHeight + 1;
  for (const words of paragraphs) {
    let p = document.createElement('p');
    sheet.append(p);
    /** @type {string[]} */
    let line = [];
    for (const word of words) {
      p.textContent = [...line, word].join(' ');
      // Over the foot of the page: the word starts the next one, unless the page is empty.
      if (overflows() && (page.length || line.length)) {
        if (line.length) page.push(line.join(' '));
        else p.remove();
        pages.push(page);
        page = [];
        sheet.replaceChildren();
        p = document.createElement('p');
        sheet.append(p);
        line = [];
        p.textContent = word;
      }
      line.push(word);
    }
    page.push(line.join(' '));
  }
  if (page.length || !pages.length) pages.push(page);
  sheet.replaceChildren();
  return pages;
}
