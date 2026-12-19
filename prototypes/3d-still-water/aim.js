// The rods' input and every aiming aid: how each of the three casting mechanics is played, what
// it shows while you aim, what it says when you let go, and what to do next. main.js owns the
// game (the engine's state, the cast, the camera); this file only reads it through `ctx` and asks
// main.js to cast, strike or give up.
//
// One rule for all three rods: **press, aim, let go.** Nothing goes out on the press; while the
// finger is down the aid shows where the bobber can land (the scatter, drawn on the water in true
// perspective) and what letting go now would do, and the status line under the rods says it in
// words. Letting go where the aid shows a red cross cancels. With the line out, only a tap on the
// bobber strikes (D270), the same in every view, and the bobber is bracketed when it wants one.
//
//   click-scatter  touch the water (or hover a mouse): the ring is the rod's scatter round the aim;
//                  let go to cast. A quick tap lands where it touched; a finger held or slid lifts
//                  the aim above the thumb, as tap & release's. Off the water: cancel.
//   tap-release    hold on the water: a needle sweeps the bar above your thumb, back and forth;
//                  let go in the green for a tight cast. The ring breathes with the needle, it is
//                  the scatter you would get now. Off the water: cancel.
//   drag-throw     press anywhere, pull back toward you and let go, a slingshot: the dotted arc
//                  and ring show the landing, the dotted line round the press is a full pull,
//                  past it the throw wobbles off line. Back to the press point: cancel.
//
// All three scatter in metres on the water, a round patch (an ellipse on screen, as the water is
// foreshortened), from the state's `scatter` stream, and hand the engine the landing (main.js
// `scatterOnWater`). Click & scatter too: the engine's own scatter is a disc in the box's pixels,
// which the 3D water shows as a tall streak in depth (README "What it found"), until the engine
// works in metres (3D.2). The keyboard's cast anywhere (Space) is still the engine's own.
//
// Nothing here uses Math.random (D4): the aids are drawn from the time and the pointer only.

import * as THREE from 'three';
import { PLAYER, boxOutline, toEngine, toWorld } from './world.js';

/** Each rod's words: the button, the one-line instruction, the first-time card. */
export const MODES = {
  'click-scatter': {
    label: 'Click & scatter',
    gesture: 'tap',
    key: '1',
    idle: 'Tap the water to cast.',
    coach: {
      title: 'Click & scatter',
      lines: [
        'Touch the water where you want the bobber. The ring shows where it can land.',
        'Let go to cast. Slide off the water first to cancel.',
      ],
    },
  },
  'tap-release': {
    label: 'Tap & release',
    gesture: 'hold',
    key: '2',
    idle: 'Hold on the water, let go in the green.',
    coach: {
      title: 'Tap & release',
      lines: [
        'Hold your finger on the water: the aim sits just above your thumb, so you can see it. A needle swings along the bar.',
        'Let go while it is in the green: the ring shrinks, the cast lands tight.',
        'Slide off the water to cancel.',
      ],
    },
  },
  'drag-throw': {
    label: 'Drag & throw',
    gesture: 'drag',
    key: '3',
    idle: 'Pull back from anywhere and let go.',
    coach: {
      title: 'Drag & throw',
      lines: [
        'Press anywhere and pull back toward you, like a slingshot. Pull further to throw further.',
        'The arc shows where it lands. Pull past the mark on the band and it wobbles off line.',
        'Slide back to where you pressed to cancel.',
      ],
    },
  },
};

/**
 * The words for a mouse: a page with a fine pointer and no touch reads "click" for "tap".
 * @param {string} text
 */
function say(text) {
  if (!MOUSE) return text;
  return text
    .replace(/\bTouch the water\b/g, 'Click the water')
    .replace(/\bTap\b/g, 'Click')
    .replace(/\btap\b/g, 'click')
    .replace(/Hold your finger on/g, 'Hold the button down on')
    .replace(/\bSlide\b/g, 'Move')
    .replace(/\bthumb\b/g, 'pointer');
}
const MOUSE = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;

/**
 * The swing's needle in a calm: once across the bar, in ms, and back the same (a ping-pong, so it
 * passes the green twice a round).
 * @knob
 */
export const SWING_MS = 1100;
/**
 * How much quicker the needle crosses per level of the engine's wind (`state.weather.wind`, 0 none
 * to 5 extreme, content/rules/weather-scales.json), in ms: the wind tugs at the line, so a swing
 * is harder to time in it (the owner, 2026-12-19: "wind should be considered"). Calm 1100, light
 * 1000, moderate 900, considerable 800, strong 700 (the summer's strongest: "Fierce wind",
 * "Torrential rain"), extreme 600. The green keeps its width.
 * @knob
 */
export const SWING_WIND_MS = 100;
/**
 * The needle's pace for a swing starting now, read once at the press (a swing keeps its pace while
 * held). `?swing=MS` fixes it outright, whatever the wind, for the checks and for trying a speed.
 * @param {number} wind  The engine's wind level.
 */
function swingMs(wind) {
  const fixed = Number(new URLSearchParams(location.search).get('swing'));
  return fixed || SWING_MS - SWING_WIND_MS * Math.max(0, Math.min(5, wind || 0));
}
/** From this wind level up the idle line says the swing is quick (moderate: 900 ms a pass). */
const WINDY = 2;
/** The green band: half its width, as a share of the bar (the needle within it is a clean swing). */
const SWEET = 0.08;
/** The gold band beyond it: half its width (a fair swing). */
const FAIR = 0.22;
/** A swing's scatter, as a share of the rod's `castScatter`: at the middle, and at either end. */
const SWING_TIGHT = 0.3;
const SWING_WIDE = 2;
/** A throw's scatter as a share of the rod's, up to a full pull; past it, wider by this per pull. */
const THROW_SCATTER = 0.5;
const OVER_SCATTER = 3;
/** The furthest overpull that counts (a pull of 1.5 full): beyond, no wider. */
const OVER_MAX = 0.5;
/**
 * How far above the finger a held aim sits on a touch screen (CSS px), so the thumb doesn't hide the
 * aim, the ring and the bar (the owner, trying it on the Pixel 9 Pro). Tap & release from the press;
 * click & scatter once the finger is held or slid (CLICK_LIFT_MS, CLICK_LIFT_SLIDE).
 * @knob
 */
export const AIM_LIFT = 72;
/**
 * Click & scatter on a touch screen: a finger down this long (ms) is aiming, not tapping, and its
 * aim lifts AIM_LIFT above the thumb (the owner, 2026-12-19: "lift when held"). A quick tap lets go
 * sooner and lands where it touched. 250 ms is past a tap's usual 100 to 150 ms down.
 * @knob
 */
export const CLICK_LIFT_MS = 250;
/** Or slid this far from the press (CSS px), before the time is up: a slide is aiming too. @knob */
export const CLICK_LIFT_SLIDE = 10;
/** A full pull, as a share of the window's height (CSS px), and the dead zone round the press (cancel). */
const FULL_PULL = 0.3;
const DEAD_PULL = 0.09;

/**
 * Words on the water (WoW's floating combat text: "Clean cast!", the throw's metres, "Cancelled")
 * are set in the log's font, Alegreya Sans, bold, with the log's dark shadow (the owner,
 * 2026-12-19: "use the log font"), drawn crisp at the device's own pixels on a canvas of their own
 * over the pixel canvas, never into it: a TTF shrunk to the scene's art pixels (1.6 CSS px each)
 * would smear or break up. Sizes in CSS px: the log is 15.
 */
const WORDS_FONT = "'Alegreya Sans', sans-serif";
const WORDS_SIZE = 20;
const WORDS_SIZE_SMALL = 16;
/** How long a floating word lives (ms), when it starts to fade, and how far it rises (CSS px). */
const WORDS_MS = 1300;
const WORDS_FADE_AT = 800;
const WORDS_RISE = 46;

/**
 * WoW's "Fishing" channel bar while the bobber is out waiting: off unless `?channel` (`?channel=0`
 * off again), as the owner asked for it as an option (2026-12-19). It drains from full at the cast
 * to empty at the longest the engine's wait for this line can last (`cast.timing.biteDelayMax`,
 * flight included), never the hidden bite time, so it tells only that something will come by then.
 * @knob
 */
export const CHANNEL_BAR = false;

/** The game's colours over the scene (docs/ui.md: one look in both themes). */
const C = {
  ink: '#1b1a17',
  track: '#3a3936',
  cream: '#fff6d0',
  line: '#e8e6e0',
  good: '#7bdc7f',
  goodDark: '#2e7d32',
  accent: '#ffd36b',
  accentDark: '#8a6a2a',
  bad: '#ff8f8f',
  badDark: '#a3160f',
  muted: '#9c9a94',
};

const STYLE = `
  #aim { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 1; image-rendering: pixelated; image-rendering: crisp-edges; }
  #rods { gap: 6px; }
  #rods button { position: relative; display: flex; flex-direction: column; align-items: flex-start; line-height: 1.05; padding: 4px 9px 5px 9px; }
  #rods button small { font: 400 11px 'Alegreya Sans', sans-serif; color: #d8c894; letter-spacing: 0.2px; }
  #rods button .key { position: absolute; right: 3px; top: 1px; font: 700 10px 'Alegreya Sans', sans-serif; color: #c8b277; }
  #rods button:disabled { filter: grayscale(0.85) brightness(0.65); }
  #hint { top: 58px; left: 8px; right: 8px; text-align: center; font-size: 15px; font-weight: 700; color: #fff6d0; transition: color 0.15s; }
  #hint.alert { color: #ffd36b; font-size: 20px; animation: aim-pulse 0.5s steps(2) infinite; }
  #hint.warn { color: #ff8f8f; }
  #hint.good { color: #7bdc7f; }
  @keyframes aim-pulse { 50% { color: #fff6d0; } }
  #coach { position: fixed; left: 50%; transform: translateX(-50%); bottom: 190px; width: min(360px, calc(100vw - 40px)); box-sizing: border-box;
    padding: 8px 12px 9px; background: rgba(12, 10, 8, 0.86); border: 2px solid #8a6a2a; border-radius: 4px; box-shadow: 0 0 0 1px #000;
    font-size: 15px; line-height: 1.25; color: #f2ecd8; pointer-events: none; z-index: 3; opacity: 0; transition: opacity 0.6s; }
  #coach.show { opacity: 1; }
  #coach b { display: block; color: #ffd36b; font-size: 16px; margin-bottom: 3px; }
  #coach p { margin: 0 0 3px; }
  #words { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 1; image-rendering: auto; }
  #channel { position: fixed; left: 50%; bottom: 176px; transform: translateX(-50%); width: min(220px, 56vw); height: 17px; box-sizing: border-box;
    background: rgba(8, 7, 6, 0.78); border: 1px solid #000; box-shadow: 0 0 0 2px #8a6a2a, 0 0 0 3px #000; pointer-events: none; z-index: 2; display: none; }
  #channel.show { display: block; }
  #channel .fill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: left; background: linear-gradient(#ffe08a, #e0a826 55%, #b07c14); }
  #channel .fill::after { content: ''; position: absolute; right: -1px; top: 0; bottom: 0; width: 2px; background: #fff6d0; }
  #channel span { position: absolute; inset: 0; text-align: center; font: 700 13px/15px 'Alegreya Sans', sans-serif; color: #fff6d0;
    text-shadow: 1px 1px 0 #000, 0 0 3px #000; }
`;

/**
 * @param {{
 *   input: HTMLCanvasElement,               the element that takes the pointer (the HUD canvas)
 *   size: () => { w: number, h: number, cssW: number, cssH: number },
 *   rod: () => string,
 *   view: () => 'close' | 'mid' | 'wide',
 *   cast: () => any,
 *   lineOut: () => boolean,
 *   ready: () => boolean,                   may a cast start (line in, camera settled)?
 *   water: { x0: number, y0: number, x1: number, y1: number },
 *   waterUnder: (ndc: THREE.Vector2) => THREE.Vector3 | null,
 *   onScreen: (v: THREE.Vector3) => { x: number, y: number } | null,
 *   tip: () => THREE.Vector3,
 *   castScatter: () => number,
 *   castAim: (aim: { x: number, y: number } | null) => void,
 *   castLanding: (landing: { x: number, y: number }) => void,
 *   scatterOnWater: (at: THREE.Vector3, radiusM: number) => { x: number, y: number },
 *   strike: () => void,
 *   giveUp: () => void,
 *   bobberBox: () => null | { x: number, y: number, w: number, h: number },
 *   onBobber: (x: number, y: number) => boolean,
 *   setRod: (id: string) => void,
 *   log: (text: string) => void,
 *   lastLog: () => string,
 *   wind: () => number,                     the engine's wind level now (state.weather.wind, 0..5)
 * }} ctx
 */
export function createAim(ctx) {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.append(style);
  const canvas = document.createElement('canvas');
  canvas.id = 'aim';
  ctx.input.after(canvas);
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const statusEl = /** @type {HTMLElement} */ (document.getElementById('hint'));
  const coachEl = document.createElement('div');
  coachEl.id = 'coach';
  document.body.append(coachEl);
  // The words' own canvas, at device pixels, over the pixel canvas.
  const wordsCanvas = document.createElement('canvas');
  wordsCanvas.id = 'words';
  canvas.after(wordsCanvas);
  const wg = /** @type {CanvasRenderingContext2D} */ (wordsCanvas.getContext('2d'));
  let dpr = 1;
  /** Words rising off the water: { text, col, x, y (art pixels), born, size }. */
  const floaters = [];
  // The font must be in before a word is drawn (a canvas falls back to another font silently, and
  // does not redraw): until then the words still age, they just aren't drawn.
  let fontReady = false;
  const fontLoad = document.fonts?.load(`700 ${WORDS_SIZE}px ${WORDS_FONT}`) ?? Promise.resolve();
  fontLoad.then(
    () => (fontReady = true),
    () => (fontReady = true),
  );
  const params = new URLSearchParams(location.search);
  // WoW's "Fishing" channel bar, an option (CHANNEL_BAR, ?channel).
  const channelOn = params.has('channel') ? params.get('channel') !== '0' : CHANNEL_BAR;
  const channelEl = document.createElement('div');
  channelEl.id = 'channel';
  channelEl.innerHTML = '<div class="fill"></div><span>Fishing</span>';
  document.body.append(channelEl);
  const channelFill = /** @type {HTMLElement} */ (channelEl.firstElementChild);
  let channelK = -1;
  const tag = document.getElementById('tag');
  if (tag) tag.textContent = 'prototype · Space: cast, hold to swing, strike · Esc: cancel, reel in · 1 2 3: rods';

  let w = 1;
  let h = 1;
  let cssPerPx = 1;

  /** The press in progress, or null. */
  let hold = /** @type {any} */ (null);
  /** The mouse over the water, for the hover aids (a mouse only). */
  let hover = /** @type {null | { x: number, y: number, at: THREE.Vector3 | null }} */ (null);
  /** A stray tap with the line out: flash the bobber's brackets till then. */
  let showBobberUntil = 0;
  /** The last status shown, to touch the DOM only on a change. */
  let statusKey = '';
  /** Where click & scatter's last cast was aimed (CSS px), and whether lifted: for the checks. */
  let lastAim = /** @type {null | { x: number, y: number, lifted: boolean }} */ (null);

  // ---------- Pixels ----------

  function px(x, y, col) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  }
  function rect(x, y, rw, rh, col) {
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), rw, rh);
  }
  /** A one-pixel line, whole pixels; `dash` counts on from `phase` so a polyline dashes evenly. */
  function line(x0, y0, x1, y1, col, dash = 0, phase = 0) {
    x0 = Math.round(Math.max(-4 * w, Math.min(5 * w, x0)));
    y0 = Math.round(Math.max(-4 * h, Math.min(5 * h, y0)));
    x1 = Math.round(Math.max(-4 * w, Math.min(5 * w, x1)));
    y1 = Math.round(Math.max(-4 * h, Math.min(5 * h, y1)));
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let i = phase;
    for (;;) {
      if (!dash || Math.floor(i / dash) % 2 === 0) px(x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      i++;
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
    return i;
  }
  /** A polyline (closed or not), each segment drawn twice: a dark edge under, the colour over. */
  function poly(pts, col, { closed = false, dash = 0, edge = true } = {}) {
    if (pts.length < 2) return;
    const n = closed ? pts.length : pts.length - 1;
    if (edge) {
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        line(a.x, a.y + 1, b.x, b.y + 1, C.ink, dash);
      }
    }
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      phase = line(a.x, a.y, b.x, b.y, col, dash, phase);
    }
  }
  /** A small cross: the aim's middle, or a red cancel. */
  function cross(x, y, col, r = 2, diagonal = false) {
    x = Math.round(x);
    y = Math.round(y);
    for (let i = -r; i <= r; i++) {
      if (diagonal) {
        px(x + i, y + i + 1, C.ink);
        px(x + i, y - i + 1, C.ink);
        px(x + i, y + i, col);
        px(x + i, y - i, col);
      } else if (i) {
        px(x + i, y + 1, C.ink);
        px(x + i, y, col);
        px(x, y + i, col);
      }
    }
    if (!diagonal) px(x, y, C.ink);
  }

  // ---------- Where it can land ----------

  /** Metres on the water per pixel of the box across, at a box row (the box is a wedge). */
  function metresPerPx(row) {
    const a = toWorld({ x: ctx.water.x0, y: row });
    const b = toWorld({ x: ctx.water.x1, y: row });
    return a.distanceTo(b) / (ctx.water.x1 - ctx.water.x0);
  }
  /** A point of the water clamped into the box, as the engine will see it. */
  const clampToBox = (at) => toWorld(toEngine(at));
  /** A cast's scatter in metres round a world point: the rod's `castScatter` across, times k (1 for click & scatter). */
  const radiusAt = (at, k) => ctx.castScatter() * k * metresPerPx(toEngine(at).y);

  /** A round patch of water on screen (an ellipse in perspective), as points. */
  function patch(at, radiusM) {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const s = ctx.onScreen(new THREE.Vector3(at.x + Math.cos(a) * radiusM, 0, at.z + Math.sin(a) * radiusM));
      if (s) pts.push(s);
    }
    return pts;
  }
  const metres = (m) => (m < 1 ? `${m.toFixed(1)} m` : `${Math.round(m)} m`);

  /** The castable water, dotted: the engine's box on the pond (where the wider views can reach). */
  const boxPts = boxOutline();

  // ---------- The swing ----------

  /**
   * Where the needle is (0 left, 1 right), which way it moves, and how far from the middle (`q`, 0..1),
   * for a swing pressed at `t0` with a pass of `ms`.
   */
  function swingOf(t0, now, ms) {
    const k = ((now - t0) % (2 * ms)) / ms;
    const pos = k < 1 ? k : 2 - k;
    return { pos, rightward: k < 1, q: Math.abs(1 - 2 * pos) };
  }
  const swingK = (q) => SWING_TIGHT + (SWING_WIDE - SWING_TIGHT) * q;
  /** A swing's grade, for the words on release. */
  function swingGrade(s) {
    const off = Math.abs(s.pos - 0.5);
    // Moving right, left of the middle is early; moving left, right of it is early too.
    const early = s.rightward ? s.pos < 0.5 : s.pos > 0.5;
    if (off <= SWEET) return { text: 'Clean cast!', col: C.good, cls: 'good' };
    if (off <= FAIR) return { text: early ? 'A touch early' : 'A touch late', col: C.accent, cls: '' };
    return { text: early ? 'Too early!' : 'Too late!', col: C.bad, cls: 'warn' };
  }

  // ---------- The throw ----------

  const fullPull = () => FULL_PULL * window.innerHeight;
  /** The box's half-angle seen from the player: a throw is aimed within it. */
  function halfYaw() {
    const edge = toWorld({ x: ctx.water.x1, y: ctx.water.y0 });
    return Math.atan2(edge.x - PLAYER.x, PLAYER.z - edge.z) * 0.96;
  }
  /** The throw from a pull (CSS px): null while it would cancel (inside the dead zone, or pulled up). */
  function throwOf(hd) {
    const dx = hd.x - hd.x0;
    const dy = hd.y - hd.y0;
    const pull = Math.hypot(dx, dy) / fullPull();
    if (pull < DEAD_PULL || dy < Math.abs(dx) * -0.2) return null;
    const lim = halfYaw();
    const yaw = Math.max(-lim, Math.min(lim, Math.atan2(-dx, Math.max(1, dy))));
    const near = PLAYER.z - toWorld({ x: (ctx.water.x0 + ctx.water.x1) / 2, y: ctx.water.y1 }).z;
    const far = PLAYER.z - toWorld({ x: (ctx.water.x0 + ctx.water.x1) / 2, y: ctx.water.y0 }).z;
    const power = Math.min(1, (pull - DEAD_PULL) / (1 - DEAD_PULL));
    const dist = near + 0.6 + power * (far - near - 0.6);
    const at = clampToBox(new THREE.Vector3(PLAYER.x + Math.sin(yaw) * dist, 0, PLAYER.z - Math.cos(yaw) * dist));
    const over = Math.min(OVER_MAX, Math.max(0, pull - 1));
    return { at, dist: PLAYER.z - at.z, pull, over, k: THROW_SCATTER + over * OVER_SCATTER };
  }
  /** The bobber's flight, as main.js flies it, for the dotted arc. */
  function arcTo(land) {
    const from = ctx.tip();
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const k = i / 48;
      const p = from.clone().lerp(land, k);
      p.y = from.y * (1 - k) + Math.sin(Math.PI * k) * (2 + from.distanceTo(land) * 0.12);
      const s = ctx.onScreen(p);
      if (s) pts.push(s);
    }
    return pts;
  }

  // ---------- Pointer ----------

  /** A pointer (CSS) in the low-res pixels, and as NDC. */
  function toLow(clientX, clientY) {
    const r = ctx.input.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * w;
    const y = ((clientY - r.top) / r.height) * h;
    return { x, y, ndc: new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2) };
  }
  /**
   * WoW's floating combat text, in the log's font: rises off a point (art pixels) and fades. The
   * grades and metres at full size, the asides ("Cancelled", "Touch the water") smaller.
   */
  function floater(text, col, x, y, size = col === C.muted ? WORDS_SIZE_SMALL : WORDS_SIZE) {
    floaters.push({ text: say(text), col, x, y, born: performance.now(), size });
  }

  function begin(e) {
    const p = toLow(e.clientX, e.clientY);
    const rod = ctx.rod();
    if (ctx.lineOut()) {
      // With the line out only the bobber strikes (D270), in every view; elsewhere nothing,
      // but the bobber's brackets flash to show where to tap.
      if (ctx.onBobber(p.x, p.y)) ctx.strike();
      else showBobberUntil = performance.now() + 900;
      return;
    }
    if (hold || !ctx.ready()) return;
    if (rod === 'drag-throw') {
      hold = { kind: 'pull', id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, low0: p };
    } else {
      // A held swing on a touch screen aims a little above the thumb, so the thumb hides nothing;
      // click & scatter lifts too, but only once held or slid (liftIfHeld), so a tap lands under it.
      const touch = e.pointerType === 'touch';
      const lift = rod === 'tap-release' && touch ? AIM_LIFT : 0;
      const aimP = lift ? toLow(e.clientX, e.clientY - lift) : p;
      const at = ctx.waterUnder(aimP.ndc);
      // A press off the water starts nothing: there is nothing to aim at.
      if (!at) {
        floater('Touch the water', C.muted, p.x, p.y - 12);
        return;
      }
      hold = {
        kind: rod === 'click-scatter' ? 'click' : 'swing',
        id: e.pointerId,
        at: clampToBox(at),
        off: false,
        low: p,
        aimLow: aimP,
        lift,
        // Click & scatter on touch: lifts later, when held or slid.
        mayLift: rod === 'click-scatter' && touch,
        cx0: e.clientX,
        cy0: e.clientY,
        cx: e.clientX,
        cy: e.clientY,
        t0: performance.now(),
        ms: swingMs(ctx.wind()),
      };
    }
    dismissCoach(false);
  }

  function move(e) {
    const p = toLow(e.clientX, e.clientY);
    if (!hold) {
      if (e.pointerType === 'mouse') hover = { x: p.x, y: p.y, at: ctx.waterUnder(p.ndc) };
      return;
    }
    if (hold.id !== e.pointerId) return;
    if (hold.kind === 'pull') {
      hold.x = e.clientX;
      hold.y = e.clientY;
    } else {
      hold.cx = e.clientX;
      hold.cy = e.clientY;
      if (hold.mayLift && Math.hypot(hold.cx - hold.cx0, hold.cy - hold.cy0) > CLICK_LIFT_SLIDE) hold.lift = AIM_LIFT;
      reaim();
    }
  }

  /** The aim from the finger's place now (CSS px), lifted above it or not. */
  function reaim() {
    const p = toLow(hold.cx, hold.cy);
    const aimP = hold.lift ? toLow(hold.cx, hold.cy - hold.lift) : p;
    const at = ctx.waterUnder(aimP.ndc);
    hold.low = p;
    hold.aimLow = aimP;
    hold.off = !at;
    if (at) hold.at = clampToBox(at);
  }

  /** Click & scatter's finger held past CLICK_LIFT_MS: the aim lifts above the thumb (each frame). */
  function liftIfHeld(now) {
    if (!hold?.mayLift || hold.lift || now - hold.t0 < CLICK_LIFT_MS) return;
    hold.lift = AIM_LIFT;
    reaim();
  }

  /** Lets go: casts as the aid shows, or cancels. */
  function release(now = performance.now()) {
    const hd = hold;
    hold = null;
    if (!hd) return;
    if (hd.kind === 'click') {
      if (hd.off) return cancelled(hd.aimLow);
      lastAim = { x: hd.aimLow.x * cssPerPx, y: hd.aimLow.y * cssPerPx, lifted: Boolean(hd.lift) };
      ctx.castLanding(ctx.scatterOnWater(hd.at, radiusAt(hd.at, 1)));
      if (ctx.cast().phase !== 'idle') coachDone('click-scatter');
    } else if (hd.kind === 'swing') {
      if (hd.off) return cancelled(hd.aimLow);
      const s = swingOf(hd.t0, now, hd.ms);
      const grade = swingGrade(s);
      const s0 = ctx.onScreen(hd.at);
      if (s0) floater(grade.text, grade.col, s0.x, s0.y - 10);
      // The grade in the log, as plain words: how far off the middle shows in the ring, not as a number.
      ctx.log(grade.cls === 'good' ? 'Clean cast.' : grade.cls === 'warn' ? `${grade.text.slice(0, -1)} on the swing: a wide cast.` : `${grade.text} on the swing.`);
      ctx.castLanding(ctx.scatterOnWater(hd.at, radiusAt(hd.at, swingK(s.q))));
      if (ctx.cast().phase !== 'idle') coachDone('tap-release');
    } else {
      const th = throwOf(hd);
      if (!th) return cancelled(hd.low0);
      const s0 = ctx.onScreen(th.at);
      if (th.over > 0) {
        if (s0) floater('Overthrown!', C.bad, s0.x, s0.y - 10);
        ctx.log('Overthrown: it wobbles off line.');
      } else if (s0) floater(metres(th.dist), C.cream, s0.x, s0.y - 10);
      ctx.castLanding(ctx.scatterOnWater(th.at, radiusAt(th.at, th.k)));
      if (ctx.cast().phase !== 'idle') coachDone('drag-throw');
    }
  }

  function cancelled(p) {
    floater('Cancelled', C.muted, p.x, p.y - 12);
  }

  /** Drops the press without casting (Escape, a right click, the browser taking the pointer). */
  function cancel() {
    if (!hold) return false;
    const p = hold.kind === 'pull' ? hold.low0 : hold.aimLow;
    hold = null;
    cancelled(p);
    return true;
  }

  ctx.input.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (e.button === 2) {
      cancel();
      return;
    }
    if (hold) return;
    ctx.input.setPointerCapture(e.pointerId);
    begin(e);
  });
  ctx.input.addEventListener('pointermove', move);
  ctx.input.addEventListener('pointerup', (e) => {
    if (hold && hold.id === e.pointerId) release();
  });
  ctx.input.addEventListener('pointercancel', (e) => {
    if (hold && hold.id === e.pointerId) cancel();
  });
  ctx.input.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hover = null;
  });
  ctx.input.addEventListener('contextmenu', (e) => e.preventDefault());

  // The keyboard: Space strikes with the line out; with it in, click & scatter casts anywhere (the
  // engine's keyboard cast, R2.1), tap & release swings while Space is held, aimed at the mouse (or
  // the middle of the water); drag & throw wants the mouse. Escape cancels a press or gives up.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      if (ctx.lineOut()) ctx.strike();
      else if (!hold && ctx.ready()) {
        const rod = ctx.rod();
        if (rod === 'click-scatter') {
          ctx.castAim(null);
          if (ctx.cast().phase !== 'idle') coachDone(rod);
        } else if (rod === 'tap-release') {
          const at = hover?.at ? clampToBox(hover.at) : toWorld({ x: (ctx.water.x0 + ctx.water.x1) / 2, y: (ctx.water.y0 + ctx.water.y1) / 2 });
          const s = ctx.onScreen(at) ?? { x: w / 2, y: h / 2 };
          hold = { kind: 'swing', id: 'key', at, off: false, low: s, aimLow: s, lift: 0, t0: performance.now(), ms: swingMs(ctx.wind()) };
        } else floater('Drag with the mouse to throw', C.muted, w / 2, h * 0.55);
      }
    } else if (e.code === 'Escape') {
      if (!cancel()) ctx.giveUp();
    } else if (MODES_BY_KEY[e.key]) ctx.setRod(MODES_BY_KEY[e.key]);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && hold?.id === 'key') release();
  });

  // ---------- The rod buttons ----------

  const MODES_BY_KEY = Object.fromEntries(Object.entries(MODES).map(([id, m]) => [m.key, id]));
  const VIEW_NAMES = { 'click-scatter': 'close-up', 'tap-release': 'middle', 'drag-throw': 'wide' };
  const buttons = /** @type {HTMLElement} */ (document.getElementById('rods'));
  buttons.replaceChildren();
  for (const [id, m] of Object.entries(MODES)) {
    const b = document.createElement('button');
    b.dataset.rod = id;
    b.innerHTML = `<span></span><small></small><span class="key"></span>`;
    b.children[0].textContent = m.label;
    b.children[1].textContent = say(`${m.gesture} · ${VIEW_NAMES[id]} view`);
    b.children[2].textContent = m.key;
    b.title = say(`${m.label}: ${m.idle} (key ${m.key})`);
    b.addEventListener('click', () => ctx.setRod(id));
    buttons.append(b);
  }

  // ---------- The first-time card ----------

  const seen = (id) => {
    try {
      return !params.has('coach') && localStorage.getItem(`proto3d.coach.${id}`) === '1';
    } catch {
      return false;
    }
  };
  let coachFor = '';
  function showCoach(id) {
    if (seen(id) || params.get('coach') === '0') {
      coachEl.classList.remove('show');
      coachFor = '';
      return;
    }
    const m = MODES[id];
    coachEl.replaceChildren();
    const b = document.createElement('b');
    b.textContent = m.coach.title;
    coachEl.append(b);
    for (const l of m.coach.lines) {
      const p = document.createElement('p');
      p.textContent = say(l);
      coachEl.append(p);
    }
    const p = document.createElement('p');
    p.textContent = say('When the bobber splashes, tap it.');
    p.style.color = '#ffd36b';
    coachEl.append(p);
    coachEl.classList.add('show');
    coachFor = id;
  }
  /** A press hides the card while aiming (it covers the water), done for good after the first cast. */
  function dismissCoach(forGood) {
    if (!coachFor) return;
    coachEl.classList.remove('show');
    if (forGood) coachFor = '';
  }
  function coachDone(id) {
    try {
      if (!params.has('coach')) localStorage.setItem(`proto3d.coach.${id}`, '1');
    } catch {}
    if (coachFor === id) dismissCoach(true);
  }

  // ---------- Status: what to do now ----------

  function status(now) {
    const c = ctx.cast();
    const rod = ctx.rod();
    if (hold) {
      if (hold.kind === 'click') return hold.off ? ['Let go to cancel', 'warn'] : [`Let go to cast · lands within ${metres(radiusAt(hold.at, 1))}`, ''];
      if (hold.kind === 'swing') {
        if (hold.off) return ['Let go to cancel', 'warn'];
        const s = swingOf(hold.t0, now, hold.ms);
        return [`Let go in the green · lands within ${metres(radiusAt(hold.at, swingK(s.q)))}`, ''];
      }
      const th = throwOf(hold);
      if (!th) return ['Pull back toward you · let go here to cancel', 'warn'];
      if (th.over > 0) return [`Too far: it will wobble off line`, 'warn'];
      return [`Let go to throw · ${metres(th.dist)} out`, ''];
    }
    if (c.phase === 'idle') return [rod === 'tap-release' && ctx.wind() >= WINDY ? `${MODES[rod].idle} Windy: the swing is quick.` : MODES[rod].idle, ''];
    if (c.phase === 'waiting') return ['Watch the bobber. Tap it when it splashes.', ''];
    if (c.phase === 'bite') return ['Splash! Tap the bobber!', 'alert'];
    if (c.phase === 'fight') return now >= c.fightAt ? ['It fights! Tap the bobber again!', 'alert'] : ['On the line… wait for its next splash.', ''];
    if (c.phase === 'done') return [ctx.lastLog(), c.outcome?.result === 'caught' ? 'good' : ''];
    return ['', ''];
  }

  // ---------- Drawing ----------

  function resize(size) {
    w = size.w;
    h = size.h;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${size.cssW}px`;
    canvas.style.height = `${size.cssH}px`;
    cssPerPx = size.cssW / w;
    g.imageSmoothingEnabled = false;
    // The words' canvas: the same CSS size, at whole device pixels, drawn in CSS px.
    dpr = window.devicePixelRatio || 1;
    wordsCanvas.width = Math.round(size.cssW * dpr);
    wordsCanvas.height = Math.round(size.cssH * dpr);
    wordsCanvas.style.width = `${size.cssW}px`;
    wordsCanvas.style.height = `${size.cssH}px`;
    wg.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** The swing's bar, above the thumb: whole pixels, the green in its middle, gold either side. */
  function meter(ax, ay, s) {
    const bw = 71;
    const bh = 9;
    const top = Math.round(96 / cssPerPx);
    let y = Math.round(ay - 30 - bh);
    if (y < top) y = Math.round(ay + 26);
    const x = Math.round(Math.max(3, Math.min(w - bw - 3, ax - bw / 2)));
    rect(x - 2, y - 2, bw + 4, bh + 4, C.ink);
    rect(x - 1, y - 1, bw + 2, bh + 2, C.accentDark);
    rect(x, y, bw, bh, C.track);
    const mid = x + (bw - 1) / 2;
    const fair = Math.round(bw * FAIR);
    const sweet = Math.round(bw * SWEET);
    rect(mid - fair, y, fair * 2 + 1, bh, '#6f5a22');
    rect(mid - sweet, y, sweet * 2 + 1, bh, C.goodDark);
    rect(mid - sweet, y + 1, sweet * 2 + 1, 2, C.good);
    // The needle: three pixels wide with dark edges, standing out above and below.
    const nx = Math.round(x + s.pos * (bw - 1));
    const inGreen = Math.abs(s.pos - 0.5) <= SWEET;
    rect(nx - 2, y - 4, 5, bh + 8, C.ink);
    rect(nx - 1, y - 3, 3, bh + 6, inGreen ? C.good : C.cream);
    // Which way it moves: a pixel arrow above.
    const dir = s.rightward ? 1 : -1;
    px(nx + dir * 3, y - 3, C.cream);
    px(nx + dir * 4, y - 3, C.cream);
    px(nx + dir * 3, y - 2, C.cream);
    return { x, y, bw };
  }

  /**
   * Words in the log's font on the words canvas, centred on `cx` (CSS px), their foot at `y`, kept on
   * the screen: the log's look (index.html #log: a hard shadow down-right and a soft dark halo),
   * with a thin dark outline so they read on bright water too.
   */
  function drawWords(str, cx, y, col, size, alpha = 1) {
    wg.font = `700 ${size}px ${WORDS_FONT}`;
    wg.textAlign = 'center';
    wg.textBaseline = 'alphabetic';
    const half = wg.measureText(str).width / 2;
    const x = Math.round(Math.max(half + 4, Math.min(w * cssPerPx - half - 4, cx)) * dpr) / dpr;
    y = Math.round(y * dpr) / dpr;
    wg.globalAlpha = alpha;
    // The halo (a shadow's offset and blur are in device pixels, not the transform's).
    wg.shadowColor = 'rgba(0, 0, 0, 0.9)';
    wg.shadowBlur = 3 * dpr;
    wg.lineJoin = 'round';
    wg.lineWidth = 2.5;
    wg.strokeStyle = '#000';
    wg.strokeText(str, x, y);
    wg.shadowBlur = 0;
    wg.shadowColor = 'transparent';
    wg.fillStyle = '#000';
    wg.fillText(str, x + 1, y + 1);
    wg.fillStyle = col;
    wg.fillText(str, x, y);
    wg.globalAlpha = 1;
  }

  /**
   * The slingshot's power, beside the press point (which the thumb has left, pulling down): a bar
   * that fills as you pull, a mark at a full pull, red past it.
   */
  function gauge(a, th) {
    const bh = 33;
    const bw = 5;
    const x = Math.round(a.x - 16);
    const y = Math.round(a.y - bh / 2);
    const full = Math.round(bh * 0.75);
    rect(x - 2, y - 2, bw + 4, bh + 4, C.ink);
    rect(x - 1, y - 1, bw + 2, bh + 2, C.accentDark);
    rect(x, y, bw, bh, C.track);
    const fill = Math.round(Math.min(1, th.pull) * full + Math.min(1, th.over / OVER_MAX) * (bh - full));
    rect(x, y + bh - Math.min(full, fill), bw, Math.min(full, fill), C.accent);
    if (fill > full) rect(x, y + bh - fill, bw, fill - full, C.bad);
    rect(x - 2, y + bh - full - 1, bw + 4, 1, C.cream);
  }

  /** The brackets on the corners of the bobber's strike square (main.js bobberHit): where to tap. */
  function brackets(b, col) {
    const m = 0;
    const x0 = b.x - m;
    const y0 = b.y - m;
    const x1 = b.x + b.w + m - 1;
    const y1 = b.y + b.h + m - 1;
    const L = 4;
    for (const [cx, cy, sx, sy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x0, y1, 1, -1],
      [x1, y1, -1, -1],
    ]) {
      for (let i = 0; i < L; i++) {
        px(cx + sx * i, cy + 1, C.ink);
        px(cx + 1, cy + sy * i, C.ink);
        px(cx + sx * i, cy, col);
        px(cx, cy + sy * i, col);
      }
    }
  }

  function draw(now) {
    g.clearRect(0, 0, w, h);
    wg.clearRect(0, 0, wordsCanvas.width, wordsCanvas.height);
    const view = ctx.view();
    const c = ctx.cast();

    // The castable water, faint, while aiming in the wider views (the box is part of the pond there).
    if ((hold || hover?.at) && view !== 'close' && !ctx.lineOut()) {
      poly(boxPts.map(ctx.onScreen).filter(Boolean), C.muted, { closed: true, dash: 2, edge: false });
    }

    liftIfHeld(now);
    if (hold?.kind === 'click') {
      const s = ctx.onScreen(hold.at);
      if (hold.lift) poly([hold.low, hold.aimLow], C.muted, { dash: 1, edge: false });
      if (hold.off) cross(hold.aimLow.x, hold.aimLow.y - (hold.lift ? 0 : 14), C.bad, 3, true);
      else {
        poly(patch(hold.at, radiusAt(hold.at, 1)), C.cream, { closed: true });
        if (s) cross(s.x, s.y, C.cream);
      }
    } else if (hold?.kind === 'swing') {
      const s = swingOf(hold.t0, now, hold.ms);
      const at = ctx.onScreen(hold.at);
      // The aim's tether up from the thumb, when it is lifted above it.
      if (hold.lift) poly([hold.low, hold.aimLow], C.muted, { dash: 1, edge: false });
      if (hold.off) cross(hold.aimLow.x, hold.aimLow.y - (hold.lift ? 0 : 14), C.bad, 3, true);
      else if (at) {
        const green = Math.abs(s.pos - 0.5) <= SWEET;
        // The ring is the scatter you'd get now; the tightest, dotted, for scale.
        poly(patch(hold.at, radiusAt(hold.at, SWING_TIGHT)), C.good, { closed: true, dash: 1, edge: false });
        poly(patch(hold.at, radiusAt(hold.at, swingK(s.q))), green ? C.good : C.cream, { closed: true });
        cross(at.x, at.y, green ? C.good : C.cream);
        meter(at.x, at.y, s);
      }
    } else if (hold?.kind === 'pull') {
      const a = hold.low0;
      const p = toLow(hold.x, hold.y);
      const th = throwOf(hold);
      const R = fullPull() / cssPerPx;
      const D = (fullPull() * DEAD_PULL) / cssPerPx;
      // The press point and its dead zone (cancel).
      const dz = [];
      for (let i = 0; i < 20; i++) dz.push({ x: a.x + Math.cos((i / 20) * Math.PI * 2) * D, y: a.y + Math.sin((i / 20) * Math.PI * 2) * D });
      poly(dz, th ? C.muted : C.bad, { closed: true, dash: th ? 1 : 0, edge: !th });
      if (!th) cross(a.x, a.y, C.bad, 3, true);
      else {
        // The band, from the press to the finger: gold up to a full pull, red past it, and the
        // full pull marked across it (dotted on ahead while short of it), so how far is left shows.
        const len = Math.hypot(p.x - a.x, p.y - a.y) || 1;
        const ux = (p.x - a.x) / len;
        const uy = (p.y - a.y) / len;
        const fx = a.x + ux * R;
        const fy = a.y + uy * R;
        if (len < R) line(p.x, p.y, fx, fy, C.accent, 2);
        const gx = len < R ? p.x : fx;
        const gy = len < R ? p.y : fy;
        line(a.x, a.y + 1, gx, gy + 1, C.ink);
        line(a.x, a.y, gx, gy, C.accent);
        if (len > R) {
          line(fx, fy + 1, p.x, p.y + 1, C.ink);
          line(fx, fy, p.x, p.y, C.bad);
        }
        for (let i = -4; i <= 4; i++) {
          px(Math.round(fx - uy * i), Math.round(fy + ux * i) + 1, C.ink);
          px(Math.round(fx - uy * i), Math.round(fy + ux * i), th.over ? C.bad : C.accent);
        }
        const col = th.over ? C.bad : C.cream;
        poly(arcTo(th.at), col, { dash: 2, edge: false });
        poly(patch(th.at, radiusAt(th.at, th.k)), col, { closed: true });
        const s = ctx.onScreen(th.at);
        if (s) {
          cross(s.x, s.y, col);
          if (fontReady) drawWords(th.over ? 'Too far' : metres(th.dist), s.x * cssPerPx, (s.y - 5) * cssPerPx, col, WORDS_SIZE_SMALL);
        }
        gauge(a, th);
      }
    } else if (hover?.at && !ctx.lineOut() && c.phase === 'idle' && ctx.ready()) {
      // A mouse's hover: where it would aim, and (click & scatter) the scatter round it.
      const at = clampToBox(hover.at);
      const s = ctx.onScreen(at);
      if (ctx.rod() === 'click-scatter') poly(patch(at, radiusAt(at, 1)), C.line, { closed: true, dash: 2, edge: false });
      else if (ctx.rod() === 'tap-release') poly(patch(at, radiusAt(at, SWING_TIGHT)), C.line, { closed: true, dash: 1, edge: false });
      if (s && ctx.rod() !== 'drag-throw') cross(s.x, s.y, C.line);
    }

    // The bobber wants a tap: brackets, blinking, on the splash and a fish's move (and after a stray tap).
    const b = ctx.bobberBox();
    const wants = c.phase === 'bite' || (c.phase === 'fight' && now >= c.fightAt);
    if (b && ctx.lineOut() && (wants || now < showBobberUntil)) {
      if (Math.floor(now / 160) % 2 === 0) brackets(b, wants ? C.accent : C.line);
    }

    // Words rising off the water, as WoW's combat text: a little pop as they appear, a steady
    // rise, a fade in the last part; kept below the status line.
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      const t = now - fl.born;
      if (t > WORDS_MS) {
        floaters.splice(i, 1);
        continue;
      }
      if (!fontReady) continue;
      const pop = 1 + 0.25 * Math.max(0, 1 - t / 120);
      const alpha = t < WORDS_FADE_AT ? 1 : 1 - (t - WORDS_FADE_AT) / (WORDS_MS - WORDS_FADE_AT);
      const y = Math.max(130, fl.y * cssPerPx) - (t / WORDS_MS) * WORDS_RISE;
      drawWords(fl.text, fl.x * cssPerPx, y, fl.col, Math.round(fl.size * pop), alpha);
    }

    // WoW's "Fishing" channel bar (an option): full at the cast, empty at the longest the wait can
    // last for this line (the engine's `biteDelayMax`), never telling the hidden bite time.
    const channel = channelOn && c.phase === 'waiting' && c.timing ? Math.max(0, 1 - (now - c.castAt) / c.timing.biteDelayMax) : -1;
    if (channel < 0 !== channelK < 0) channelEl.classList.toggle('show', channel >= 0);
    if (channel >= 0 && Math.abs(channel - channelK) > 0.001) channelFill.style.transform = `scaleX(${channel.toFixed(4)})`;
    channelK = channel;

    // The status line, and the buttons (greyed while a line is out, as WoW greys what can't be used).
    const [words, cls] = status(now);
    const key = `${words}|${cls}`;
    if (key !== statusKey) {
      statusKey = key;
      statusEl.textContent = say(words);
      statusEl.className = cls;
    }
    const locked = ctx.lineOut() || Boolean(hold);
    for (const btn of buttons.children) {
      /** @type {HTMLButtonElement} */ (btn).disabled = locked && btn.dataset.rod !== ctx.rod();
      btn.classList.toggle('on', btn.dataset.rod === ctx.rod());
    }
    ctx.input.style.cursor = ctx.lineOut()
      ? b && hover && ctx.onBobber(hover.x, hover.y)
        ? 'pointer'
        : 'default'
      : ctx.rod() === 'drag-throw'
        ? hold
          ? 'grabbing'
          : 'grab'
        : 'crosshair';
  }

  return {
    resize,
    draw,
    /** The rod changed (main.js setRod): the first-time card for it. */
    rodChanged(id) {
      hover = null;
      showCoach(id);
    },
    /** Is a press in progress (main.js won't switch rods under it)? */
    get holding() {
      return Boolean(hold);
    },
    /** For the checks. */
    get debug() {
      return {
        hold: hold && {
          kind: hold.kind,
          id: hold.id,
          off: Boolean(hold.off),
          cancel: hold.kind === 'pull' ? !throwOf(hold) : Boolean(hold.off),
          lifted: Boolean(hold.lift),
          // The aim and the finger, CSS px.
          aim: hold.aimLow && { x: hold.aimLow.x * cssPerPx, y: hold.aimLow.y * cssPerPx },
          finger: hold.cx !== undefined ? { x: hold.cx, y: hold.cy } : null,
        },
        lastAim,
        swing: hold?.kind === 'swing' ? swingOf(hold.t0, performance.now(), hold.ms) : null,
        status: statusEl.textContent,
        coach: coachEl.classList.contains('show') ? coachFor : '',
        channel: channelK,
        fontReady,
      };
    },
    cancel,
  };
}
