// @ts-check
// The page's shared state (D235): what every part of src/main.js's wiring, now in src/ui/, reads. The
// game being played (`state`, the cast under way), the settings, the save slot and saving, the scene,
// the sound and the log, and which panes are open. Each is a module binding read live by whoever
// imports it; only its setter changes it (`setState`), since an import can't be assigned.
//
// Nothing here imports the other parts of the page (dialogs.js, render.js…), so this file is always
// whole before any of them runs: the scene is made here, awaited once, and is there for every one of
// them at their start.
//
// Trap: `castInProgress()` is not `lineOut()`.
//  Saves are held back only while a cast is in progress; equipment can't change then, nor in the
//   pause after a missed splash (`lineOut()`).
//
// Trap: A game opened or started goes through `joinPlayer` before `setState` (D262): the slot's save holds none of
//   the player's flags and names (the old cat's), so without it the cat is a stranger again.
//
// Trap: A cast in the phase `fight` (D141) is a line still out; the scene is given it as `waiting`,
// then `bite`.

import { createAudio } from '../audio.js';
import { MISS_LIMIT } from '../engine/game.js';
import { hasPerk } from '../engine/perks.js';
import { GAME_VALUES } from '../engine/values.js';
import { content } from '../generated/content.js';
import { waterAt } from '../engine/features.js';
import { lensFor } from '../scene/lens.js';
import { createRng, deriveSeed, randomSeed } from '../rng.js';
import { withPlayer } from '../engine/player.js';
import { PLAYER_KEY, guardedStorage, joinGame, loadPlayer, savePlaying, slotKey } from '../save.js';
import { createScene } from '../scene/scene.js';
import { applySettings, loadSettings } from '../settings.js';
import { t } from '../strings.js';
import { createChatterLayer } from './chatter.js';
import { showError } from './errors.js';
import { showStatusWhen, showTasteWhen } from './links.js';
import { createLog } from './log.js';

/** @typedef {import('../engine/state.js').GameState} GameState */
/** @typedef {import('../engine/game.js').GameCast} GameCast */

const params = new URLSearchParams(location.search);
/** `?dev`: the dev bench in the menu. */
export const DEV = params.has('dev');
/**
 * `?closeup`: the close-up at the water (17.2, D270), off by default (D271): without it a tap on the water casts and
 * any tap strikes, as before D270. The 3D prototype carries the idea on; this game keeps to the simulation.
 */
export const CLOSE_UP = params.has('closeup');
/** `?seed=N`: a new game from seed N (an existing save still wins). */
export const seedParam = params.has('seed') ? Number(params.get('seed')) >>> 0 : null;

// ---------- Sources of game values that are never saved ----------

/** ?dev bench overrides: game value -> how much to add. */
export const devOverrides = /** @type {Record<string, number>} */ ({});

/** @returns {import('../engine/values.js').Source[]} */
export function extraSources() {
  const extra = [];
  if (params.has('wait')) {
    const ms = Number(params.get('wait'));
    extra.push({
      label: '?wait',
      effects: [
        { value: 'biteDelayMin', add: ms - /** @type {number} */ (GAME_VALUES.biteDelayMin.base) },
        { value: 'biteDelayMax', add: ms - /** @type {number} */ (GAME_VALUES.biteDelayMax.base) },
      ],
    });
  }
  const dev = Object.entries(devOverrides).filter(([, add]) => add !== 0);
  if (dev.length) extra.push({ label: 'dev', effects: dev.map(([value, add]) => ({ value, add })) });
  return extra;
}

// ---------- The scene ----------

export const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
export const canvas = /** @type {HTMLCanvasElement} */ ($('scene'));
// Cosmetic only (D4): its own stream, so screenshots with ?seed are repeatable.
export const scenery = createRng(deriveSeed(seedParam ?? randomSeed(), 'scenery'));
export const scene = await createScene(canvas, () => scenery.next());
/** One draw from the scenery stream, made once so a frame makes no function for it. */
export const sceneryDraw = () => scenery.next();

/** Chatter (8.23, D199): each speaker's clock, by its key, the page's alone (never saved). */
/** @type {Map<string, import('../engine/chatter.js').Clock>} */
export const chatterClocks = new Map();
export const chatterLayer = createChatterLayer($('sceneWrap'), scene);

/** A wide screen: the button row and log beside the scene, not under it (as in styles.css). */
export const isWide = () => window.innerWidth >= 900;

// ---------- The game ----------

// Blocked site data or a full quota never stops the game: what can't be
// written is kept for this visit, and the player is told once.
let saveFailShown = false;
export const storage = guardedStorage(
  () => window.localStorage,
  () => {
    if (saveFailShown) return;
    saveFailShown = true;
    showError($('errors'), t('error.saveFailed'));
  },
);
export let settings = loadSettings(storage);
/** @param {typeof settings} value */
export const setSettings = (value) => {
  settings = value;
};
applySettings(settings);
/** The save slot being played (D80). */
export let slot = 1;
/** @param {number} value */
export const setSlot = (value) => {
  slot = value;
};
/** Another tab has played this slot since: this tab stops saving over it. */
let stale = false;
/**
 * The player's part of the game as this tab last saw the player record (D262): a save writes back only what changed
 * since, so another tab's change to the cat isn't undone by this one's older value.
 * @type {import('../save.js').Seen}
 */
let playerSeen = { flags: {}, names: {} };
/**
 * A game opened or started, with the player record laid over it (D262): the old cat as the player left it, in any slot.
 * @param {GameState} s
 */
export const joinPlayer = (s) => {
  const joined = joinGame(storage, s);
  playerSeen = joined.seen;
  return joined.state;
};
/** @param {GameState} s */
export const save = (s) => {
  if (!stale) playerSeen = savePlaying(storage, slot, s, playerSeen);
};
/** Told when another tab changed the player record and this game has taken it in (src/main.js renders). */
let playerChanged = () => {};
/** @param {() => void} fn */
export const whenPlayerChanges = (fn) => {
  playerChanged = fn;
};
// Two tabs on one slot would overwrite each other's progress. The tab that
// didn't write last stops: it says so and starts again at the title screen.
window.addEventListener('storage', (e) => {
  // Another slot, in another tab, did something to the cat (D262): this game sees it at once.
  // What this tab last saw (`playerSeen`) stays: a state from before this, still held by a cast under way, then
  // writes nothing back over the other tab's change.
  if (state && !stale && e.key === PLAYER_KEY) {
    state = withPlayer(state, loadPlayer(storage));
    playerChanged();
    return;
  }
  if (!state || stale || e.key !== slotKey(slot)) return;
  stale = true;
  alert(t('title.otherTab'));
  location.reload();
});

/** The game being played; null on the title screen. @type {GameState | null} */
export let state = null;
/** @param {GameState | null} value */
export const setState = (value) => {
  state = value;
};
// A fish's tooltip tells how it eats to a Sushi enjoyer who has eaten one (D138).
showTasteWhen((species) => Boolean(state && hasPerk(state, 'sushi-enjoyer') && state.tasted?.[species]));
// And that it is endangered, to a Conservationist (D140).
showStatusWhen(() => Boolean(state && hasPerk(state, 'conservationist')));

/** The cast under way, or the last one, done. @type {GameCast} */
export let cast = /** @type {GameCast} */ ({ phase: 'idle' });
/** @param {GameCast} value */
export const setCast = (value) => {
  cast = value;
};

/**
 * The close-up at the water (17.2, D270, `src/scene/lens.js`): the spot it shows, as `location/spot`, or null for
 * the overview. Kept by spot, so going anywhere else ends it; not saved, so a game opens on the overview.
 * @type {string | null}
 */
let closeAt = null;
/** The close-up shows: the line may go out. */
export function closeUp() {
  if (!CLOSE_UP) return false;
  // Gone somewhere else since: coming back opens the overview.
  if (closeAt && (!state || closeAt !== `${state.location}/${state.spot}`)) closeAt = null;
  return Boolean(state && closeAt === `${state.location}/${state.spot}` && !state.dive && !state.jump && !content.locations[state.location]?.town);
}
/** @param {boolean} on */
export const setCloseUp = (on) => {
  closeAt = on && state ? `${state.location}/${state.spot}` : null;
};

/**
 * The close-up's lens at this spot (D270), or null on the overview.
 */
export function lensHere() {
  return closeUp() && state ? lensFor(waterAt(state.location, state.spot)) : null;
}
/**
 * A point on the engine's water as the scene shows it now: closer in the close-up (D270).
 * @param {{ x: number, y: number }} p
 */
export function onScreen(p) {
  return lensHere()?.see(p) ?? p;
}

/** The pause after a first missed splash, before the line counts as cast again (D64). */
export function pausing() {
  return cast.phase === 'done' && cast.outcome.result === 'missed' && !cast.reeledIn && state !== null && state.missStreak < MISS_LIMIT;
}

/** A cast is in progress: the save stays its checkpoint (D74). */
export function castInProgress() {
  return cast.phase === 'waiting' || cast.phase === 'bite' || cast.phase === 'fight';
}

/** The line is out, or about to go out again: no changing equipment (D83). */
export function lineOut() {
  return castInProgress() || pausing();
}

export const log = createLog($('log'));

// ---------- Sound (9.2) and motion ----------

export const audio = createAudio(settings.sound);
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- What is open over the scene (R16.4) ----------

/** @typedef {'player' | 'journal' | 'map' | 'bucket' | 'menu' | 'settings' | 'dev' | 'shop' | 'guests'} Pane */
/** The pane over the scene, if any (panes.js). @type {Pane | null} */
export let pane = null;
/** @param {Pane | null} value */
export const setPane = (value) => {
  pane = value;
};

/** The bag opens over the log, alongside any pane (D83). */
export let bagOpen = false;
/** @param {boolean} value */
export const setBagOpen = (value) => {
  bagOpen = value;
};

/**
 * The wizard's look under the water (D139), while it lasts: where, and the
 * pool's fish as they were seen. The page's own, never saved: a reload is back
 * on the bank.
 * @typedef {{ where: string, fish: { key: string, species: string, size: number, look: 'own' | 'shadow' }[] }} Look
 */
/** @type {Look | null} */
export let looking = null;
/** @param {Look | null} value */
export const setLooking = (value) => {
  looking = value;
};
