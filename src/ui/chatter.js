// @ts-check
// Chatter's lines on the page (8.23, D199): floating text over a speaker, no
// box, one pale colour for every speaker with a dark outline so it reads over
// water, sky and walls alike (styles.css, `.chatter`). Page elements over the
// scene, as the floating words and the dive's dice are (D71), at the scene's
// pixel scale and on whole CSS pixels; the clocks and which line is said are
// src/engine/chatter.js. Never written to the log.
//
// Cheap on purpose: nothing is made or measured in a frame unless a line comes
// or goes, the speakers change, or the page is resized.

import { t } from '../strings.js';
import { raceWords } from '../engine/peoples.js';

/**
 * @param {HTMLElement} wrap  The scene's frame (#sceneWrap), the lines' positioning parent.
 * @param {{ toClient: (p: { x: number, y: number }) => { x: number, y: number }, pixelScale: () => number }} scene
 */
export function createChatterLayer(wrap, scene) {
  /** @type {Map<string, HTMLElement>} */
  const shown = new Map();

  /**
   * The lines showing now, each over its speaker; the rest taken away.
   * @param {Map<string, import('../engine/chatter.js').Clock>} clocks
   */
  function draw(clocks) {
    for (const [key, el] of shown) {
      const c = clocks.get(key);
      if (!c?.line && !c?.tag) {
        el.remove();
        shown.delete(key);
      }
    }
    const scale = scene.pixelScale();
    const box = wrap.getBoundingClientRect();
    for (const [key, c] of clocks) {
      if (!c.line && !c.tag) continue;
      let el = shown.get(key);
      if (!el) {
        el = document.createElement('span');
        el.className = 'chatter';
        el.dataset.speaker = key;
        wrap.append(el);
        shown.set(key, el);
      }
      // A guest tapped at the inn (8.34): their name and job over the line, as WoW's nameplate.
      // `{race}` words for whose peoples the line was said (8.15, D277).
      const said = c.line ? t(c.line) : '';
      const text = c.race ? raceWords(said, c.race.player, c.race.speaker, (p) => t(`people.${p}`)) : said;
      const who = c.tag ?? '';
      if (el.dataset.text !== text || el.dataset.who !== who) {
        el.dataset.text = text;
        el.dataset.who = who;
        el.replaceChildren(...(who ? [Object.assign(document.createElement('span'), { className: 'chatter-who', textContent: who })] : []), text);
      }
      // Six scene pixels tall, never too small to read on a phone; whole pixels (R7.3).
      el.style.fontSize = `${Math.max(10, Math.round(6 * scale))}px`;
      const at = scene.toClient({ x: c.x, y: c.y });
      const width = el.offsetWidth;
      // Centred over the speaker, kept inside the frame so a long line at the edge isn't cut off.
      // The frame's border is outside where an absolute element's 0 is.
      const inner = wrap.clientWidth;
      const left = Math.min(Math.max(0, at.x - box.left - wrap.clientLeft - width / 2), Math.max(0, inner - width));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(Math.max(0, at.y - box.top - wrap.clientTop - el.offsetHeight))}px`;
    }
  }

  /** Every line gone, as on the title screen. */
  function clear() {
    for (const el of shown.values()) el.remove();
    shown.clear();
  }

  return { draw, clear };
}
