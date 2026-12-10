// @ts-check
// A word that floats up from the bobber when the player strikes, and fades:
// "Fast strike!", "Too early!" (D82), like WoW's combat text; and the roll's
// total over the die once it lands (D99). The log keeps the roll in full.
//
// A page element in the layer over the scene (D71), like the catch's flight.
// The game never waits for it (R7.6).

/** How long a floating text rises and fades, in ms. @knob */
const MS = 1100;
/** How long a big word (the fish race's countdown, D234) pops in, stays and fades, in ms. @knob */
const BIG_MS = 950;
/** A big word's height in scene pixels: the fish race's countdown, much bigger than the usual 9. @knob */
const BIG_SIZE = 48;

/**
 * @param {Object} options
 * @param {string} options.text
 * @param {'fast' | 'ok' | 'bad' | 'early' | 'wild' | 'roll' | 'crit' | 'fish' | 'chatter'} options.tone  Sets its colour.
 * @param {{ x: number, y: number }} options.at  Page coordinates of the bobber (or the die).
 * @param {number} options.scale  CSS pixels per scene pixel.
 * @param {boolean} [options.big]  The fish race's countdown (D234): much bigger, its foot at `at`, popping in where
 *   it stands instead of rising.
 */
export function floatText({ text, tone, at, scale, big = false }) {
  const el = document.createElement('div');
  el.className = `floater ${tone}${big ? ' big' : ''}`;
  el.textContent = text;
  if (big) {
    el.style.fontSize = `${Math.round(BIG_SIZE * scale)}px`;
    document.body.append(el);
    const box = el.getBoundingClientRect();
    el.style.left = `${Math.round(at.x - box.width / 2)}px`;
    el.style.top = `${Math.round(at.y - box.height)}px`;
    const pop = el.animate(
      [
        { opacity: 0, scale: 1.35, offset: 0 },
        { opacity: 1, scale: 1, offset: 0.15 },
        { opacity: 1, scale: 1, offset: 0.7 },
        { opacity: 0, scale: 0.92, offset: 1 },
      ],
      { duration: BIG_MS, easing: 'ease-out' },
    );
    pop.onfinish = () => el.remove();
    pop.oncancel = () => el.remove();
    return;
  }
  // Big enough to read at a glance, in step with the scene's pixels.
  el.style.fontSize = `${Math.round(9 * scale)}px`;
  document.body.append(el);
  const { width, height } = el.getBoundingClientRect();
  el.style.left = `${Math.round(at.x - width / 2)}px`;
  // Above where the catch's icon pops up (flight.js), so the two don't overlap.
  el.style.top = `${Math.round(at.y - height - 24 * scale)}px`;
  const rise = Math.round(14 * scale);
  const animation = el.animate(
    [
      { transform: 'translate(0, 0)', opacity: 1, offset: 0 },
      { transform: `translate(0, ${-rise / 2}px)`, opacity: 1, offset: 0.6 },
      { transform: `translate(0, ${-rise}px)`, opacity: 0, offset: 1 },
    ],
    { duration: MS, easing: 'ease-out' },
  );
  const done = () => el.remove();
  animation.onfinish = done;
  animation.oncancel = done;
}
