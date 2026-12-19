// What is drawn over the 3D render, at the same low resolution and scale: the bobber (the 2D
// game's own sprites, src/scene/sprites.js, never scaled: R7.3), the line, the splash, and the
// casting aids of each rod (the tap-and-release ring and meter, the drag-and-throw arc). A
// sprite drawn flat over the scene keeps WoW's rule from D270: the bobber barely shrinks
// however far out it lands.

import {
  BOBBER,
  BOBBER_CLOSE,
  BOBBER_CLOSE_DIPPED,
  BOBBER_DIPPED,
  BOBBER_FAR,
  BOBBER_FAR_DIPPED,
  SPLASH,
  WATERLINE,
  paintGrid,
} from '../../src/scene/sprites.js';

/** The bobber's sprite per band: the close-up's is WoW's size (D270, about 32×48 CSS px on the phone). */
const SPRITES = {
  close: { up: paintGrid(BOBBER_CLOSE), dipped: paintGrid(BOBBER_CLOSE_DIPPED), waterline: WATERLINE.close },
  near: { up: paintGrid(BOBBER), dipped: paintGrid(BOBBER_DIPPED), waterline: WATERLINE.near },
  far: { up: paintGrid(BOBBER_FAR), dipped: paintGrid(BOBBER_FAR_DIPPED), waterline: WATERLINE.far },
};
const SPLASHES = SPLASH.map((rows) => paintGrid(rows));

/** How far round the bobber's sprite a tap still strikes, in art pixels (a fingertip, about 13 CSS px). */
export const BOBBER_MARGIN = 8;

/**
 * @param {HTMLCanvasElement} canvas
 */
export function createHud(canvas) {
  const g = canvas.getContext('2d');
  let w = 1;
  let h = 1;
  /** Where the bobber was last drawn, for the strike's hit test. */
  let bobberBox = null;

  function resize(size) {
    w = size.w;
    h = size.h;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${size.cssW}px`;
    canvas.style.height = `${size.cssH}px`;
    g.imageSmoothingEnabled = false;
  }

  function px(x, y, col) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  }

  /** A one-pixel line, Bresenham, whole pixels; endpoints may be off screen. */
  function line(x0, y0, x1, y1, col, dash = 0) {
    x0 = Math.round(Math.max(-4 * w, Math.min(5 * w, x0)));
    y0 = Math.round(Math.max(-4 * h, Math.min(5 * h, y0)));
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let i = 0;
    for (;;) {
      if (!dash || Math.floor(i / dash) % 2 === 0) px(x0, y0, col);
      i++;
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** An ellipse one pixel thick, as the 2D game's rings. */
  function ellipse(cx, cy, rx, ry, col, dash = 0) {
    const n = Math.max(12, Math.ceil((rx + ry) * 3));
    for (let i = 0; i < n; i++) {
      if (dash && Math.floor(i / dash) % 2) continue;
      const a = (i / n) * Math.PI * 2;
      px(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), col);
    }
  }

  /**
   * @param {{
   *   bobber: null | { x: number, y: number, band: 'close'|'near'|'far', dipped: boolean, bob: number, splash: number | null },
   *   tip: null | { x: number, y: number }, hand: null | { x: number, y: number },
   *   ring: null | { x: number, y: number, rx: number, ry: number, good: boolean } | { points: { x: number, y: number }[], good: boolean },
   *   meter: null | { phase: number },
   *   arc: null | { points: { x: number, y: number }[], over: boolean },
   *   box: null | { x: number, y: number }[],
   * }} f
   */
  function draw(f) {
    g.clearRect(0, 0, w, h);
    bobberBox = null;
    if (f.box) for (let i = 1; i < f.box.length; i++) line(f.box[i - 1].x, f.box[i - 1].y, f.box[i].x, f.box[i].y, '#ffd84a', 2);
    // The rod, from the hand to the tip, where the view shows the player.
    if (f.hand && f.tip) {
      line(f.hand.x, f.hand.y, f.tip.x, f.tip.y, '#3d2b1c');
      line(f.hand.x + 1, f.hand.y, f.tip.x + 1, f.tip.y, '#6b4a2c');
    }
    if (f.arc) {
      f.arc.points.forEach((p, i) => {
        if (i % 3 === 0) px(Math.round(p.x), Math.round(p.y), f.arc.over ? '#c8502e' : '#d0cfd4');
      });
    }
    if (f.ring?.points) {
      const col = f.ring.good ? '#c4d68a' : '#d0cfd4';
      f.ring.points.forEach((p, i) => {
        const q = f.ring.points[(i + 1) % f.ring.points.length];
        if (f.ring.good || i % 2 === 0) line(p.x, p.y, q.x, q.y, col);
      });
    } else if (f.ring) ellipse(f.ring.x, f.ring.y, Math.max(2, f.ring.rx), Math.max(1, f.ring.ry), f.ring.good ? '#c4d68a' : '#d0cfd4', f.ring.good ? 0 : 2);
    if (f.bobber) {
      const s = SPRITES[f.bobber.band];
      const img = f.bobber.dipped ? s.dipped : s.up;
      const x = Math.round(f.bobber.x - Math.floor(s.up.width / 2));
      const y = Math.round(f.bobber.y - s.waterline + f.bobber.bob + (f.bobber.dipped ? s.waterline - img.height + 3 : 0));
      // The line, from the rod's tip to the feather's.
      if (f.tip) line(f.tip.x, f.tip.y, x + Math.floor(s.up.width / 2), y, '#e8e6e0');
      g.drawImage(img, x, y);
      bobberBox = { x, y: Math.round(f.bobber.y - s.waterline), w: s.up.width, h: s.up.height };
      if (f.bobber.splash !== null) {
        const frame = SPLASHES[Math.min(SPLASHES.length - 1, f.bobber.splash)];
        const sx = Math.round(f.bobber.x - Math.floor(frame.width / 2));
        g.drawImage(frame, sx, Math.round(f.bobber.y - frame.height - 1));
        if (f.bobber.band === 'close') g.drawImage(frame, sx - 6, Math.round(f.bobber.y - frame.height + 2));
      }
    }
    if (f.meter) {
      // The swing: a bar along the bottom, the sweet spot in its middle.
      const bw = Math.min(120, w - 20);
      const bx = Math.round((w - bw) / 2);
      const by = h - 26;
      g.fillStyle = '#2b2a27';
      g.fillRect(bx - 1, by - 1, bw + 2, 7);
      g.fillStyle = '#4d4c51';
      g.fillRect(bx, by, bw, 5);
      g.fillStyle = '#7d8c42';
      g.fillRect(bx + Math.round(bw * 0.42), by, Math.round(bw * 0.16), 5);
      const mx = bx + Math.round(f.meter.phase * bw);
      g.fillStyle = '#ecd9a0';
      g.fillRect(Math.max(bx, Math.min(bx + bw - 2, mx - 1)), by - 2, 2, 9);
    }
  }

  /** Is a low-res point on (or near) the bobber as last drawn? */
  function onBobber(x, y) {
    if (!bobberBox) return false;
    const m = BOBBER_MARGIN;
    return x >= bobberBox.x - m && x <= bobberBox.x + bobberBox.w + m && y >= bobberBox.y - m && y <= bobberBox.y + bobberBox.h + m;
  }

  return {
    resize,
    draw,
    onBobber,
    get bobberBox() {
      return bobberBox;
    },
  };
}
