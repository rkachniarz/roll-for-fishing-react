// @ts-check
// Wiring: input -> engine -> scene and page. The engine (src/engine/) decides
// everything; this file feeds it taps and frame times, draws what it returns,
// and saves (DEV_PLAN 3.1). The page is laid out as the owner's phone sketch
// (D79): the scene, a row of buttons that open panes over it, and the log.
// It opens on the title screen, with three save slots (D80).
//
//   ?dev          puts the dev bench in the menu
//   ?seed=N       a new game from seed N (an existing save still wins)
//   ?wait=MS      fixes the time from cast to bite (used by tools/verify.mjs)
//
// Trap: `biteAt` is reset to the frame that first shows the splash (D16).
//  The engine's scheduled time can be most of a frame earlier; the player is timed from what they
//   can see.
//
// Trap: The roll's log lines, the catch's flight and any dialog wait for the dice (D99), and so does
// everything else the strike changed (D202): the HUD, the action bar, the buffs and the panes
// draw `shown()`, the state from before the strike, until they land; the next `apply` ends the
// show at once (`finishDice`).
//  `body[data-dice]` is set while they're out, "landed" once they land; `tools/verify.mjs` waits
//   for it to go before reading the log.
//
// Trap: A tap within 500 ms of the last action is ignored after a cast ends, so a double tap on the
// splash strikes once instead of striking and instantly recasting.
//
// Trap: `castInProgress()` is not `lineOut()`.
//  Saves are held back only while a cast is in progress; equipment can't change then, nor in the
//   pause after a missed splash (`lineOut()`).
//
// Trap: A cast in the phase `fight` (D141) is a line still out; the scene is given it as `waiting`,
// then `bite`.
//
// Trap: The event dialog ignores clicks for 400 ms after it opens (`openedAt`), so the Space press
// or tap that ended the cast can't pick a choice.
//
// Trap: A tap or left click on a paper-doll slot opens its list (D164), WoW's flyout, and relies on
// the click after a long press or right-click being swallowed (`src/ui/drag.js`): one that fired a
// click would open the list too.
//  The slot is kept in `flyoutKey` and the list redrawn with the pane, so it never shows stale
//   bags.

import { createRng, deriveSeed, mulberry32, randomSeed } from './rng.js';
import { DICE_COLOURS, RADIUS as DIE_RADIUS, ROLL_MS, createDice } from './scene/dice.js';
import { diceFor } from './dice.js';
import { content } from './generated/content.js';
import { t, tParts } from './strings.js';
import { newGame, levelFor } from './engine/state.js';
import { DEPTHS, MISS_LIMIT, cancelBuff, castLine, chooseFind, lineAdjustable, releaseFish, setLineDepth, strikeLine, tick, tickBuffs, travel, useAbility, valuesFor } from './engine/game.js';
import { abilityStatus, activePerks } from './engine/abilities.js';
import { createActionBar } from './ui/actionbar.js';
import { className, classes, generateName, rollStats } from './engine/character.js';
import { clock } from './engine/time.js';
import { weatherWords } from './engine/weather.js';
import { windFrom, windKind } from './engine/wind.js';
import { GAME_VALUES } from './engine/values.js';
import { exportGame, guardedStorage, importGame, lastSlot, listSlots, saveGame, slotKey } from './save.js';
import { completionShown, mapMarks, spotInDemo, spotKnown } from './engine/knowledge.js';
import { createAudio } from './audio.js';
import { applySettings, loadSettings, saveSettings, showDice } from './settings.js';
import { createScene } from './scene/scene.js';
import { waterAt } from './engine/features.js';
import { PLANTS } from './scene/views.js';
import { championClass, championDebuffs, championsHere, poolKey } from './engine/champions.js';
import { hasWater, lookStage, poolDue, tended, shadowsOf } from './engine/pool.js';
import { createBench } from './dev.js';
import { createBuffBar } from './ui/buffbar.js';
import { flyIcon } from './ui/flight.js';
import { createLog } from './ui/log.js';
import { bagTab, fishName, hoursText, link, logFishName, rarityColour, showStatusWhen, showTasteWhen, weightText } from './ui/links.js';
import { fishWeight } from './engine/fish.js';
import { createMap } from './ui/map.js';
import { createBook } from './ui/book.js';
import { bagPane, bucketPane, journalPane, menuPane, playerPane, settingsPane, shopPane, slotFlyout } from './ui/panels.js';
import { floatText } from './ui/floater.js';
import { createChatterLayer } from './ui/chatter.js';
import { seeSpeakers, speakersHere, tickChatter } from './engine/chatter.js';
import { bindTip, hideTip } from './ui/tooltip.js';
import { eventIcon, iconName, paintIcon, weatherIcon } from './scene/icons.js';
import { faceColours, paintFace } from './scene/faces.js';
import { PART_NAMES, PEOPLES, optionsFor, refit, rollPart, stepPart } from './engine/looks.js';
import { personName, playerLook, playerPicks, townsperson } from './engine/people.js';
import { equip, fits, hookFish, isTiny, moveEquipped, moveInBags, quickEquip, unequip, EQUIPMENT_SLOTS } from './engine/equipment.js';
import { setupDrag } from './ui/drag.js';
import { showError } from './ui/errors.js';
import { arrive, choose, finishMinigame, leaveDemo, openSlide } from './engine/events.js';
import { bombStart, bombStep, bombTap, swimKick, swimStart, swimStep } from './engine/minigames.js';
import { raceCourse, raceRelease, raceStart, raceStep, raceTap } from './engine/fish-race.js';
import { hotspotAt, hotspotsHere, insideHere, tapHotspot, tappable } from './engine/hotspots.js';
import { hasPerk, owedLevels, settlePerks, takePerk } from './engine/perks.js';
import { eventWords, sayEventText } from './ui/event-words.js';
import { useItem } from './engine/buffs.js';
import { addToStew, atAquarium, atStew, eatFish, eatStew, feedTank, fromAquarium, letGo, takeFromStew, tankDanger, toAquarium, trade } from './engine/barter.js';
import { diveRollWon, diveStrike, endDive, landJump } from './engine/dive.js';
import { conditionBuffs, indoors } from './engine/conditions.js';
import { omenNow } from './engine/omens.js';
import { moonNow } from './engine/moon.js';
import { showMenu } from './ui/menu.js';

/** @typedef {import('./engine/state.js').GameState} GameState */
/** @typedef {import('./engine/game.js').GameCast} GameCast */
/** @typedef {import('./engine/game.js').GameEvent} GameEvent */

const params = new URLSearchParams(location.search);
const DEV = params.has('dev');
const seedParam = params.has('seed') ? Number(params.get('seed')) >>> 0 : null;

// ---------- Sources of game values that are never saved ----------

/** ?dev bench overrides: game value -> how much to add. */
const devOverrides = /** @type {Record<string, number>} */ ({});

/** @returns {import('./engine/values.js').Source[]} */
function extraSources() {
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

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const canvas = /** @type {HTMLCanvasElement} */ ($('scene'));
// Cosmetic only (D4): its own stream, so screenshots with ?seed are repeatable.
const scenery = createRng(deriveSeed(seedParam ?? randomSeed(), 'scenery'));
const scene = await createScene(canvas, () => scenery.next());
/** One draw from the scenery stream, made once so a frame makes no function for it. */
const sceneryDraw = () => scenery.next();

/** Chatter (8.23, D199): each speaker's clock, by its key, the page's alone (never saved). */
/** @type {Map<string, import('./engine/chatter.js').Clock>} */
const chatterClocks = new Map();
const chatterLayer = createChatterLayer($('sceneWrap'), scene);
/** The hotspots the view on screen draws, set by viewFor: chatter's speakers among them. */
/** @type {import('./engine/hotspots.js').Hotspot[]} */
let viewHotspots = [];

/** The button row and log beside the scene on a wide screen, before UI_WIDE. */
const HUD_WIDTH = 360;
/**
 * The page's text and boxes on a wide screen, against a phone's (D121): the
 * owner played a 1080p monitor at 125% browser zoom.
 */
const UI_WIDE = 1.25;
/** On a phone, the room kept under the scene for the log, at least. */
const LOG_MIN = 150;

/** A wide screen: the button row and log beside the scene, not under it (as in styles.css). */
const isWide = () => window.innerWidth >= 900;

function fit() {
  const wide = isWide();
  const ui = wide ? UI_WIDE : 1;
  const hudWidth = Math.round(HUD_WIDTH * ui);
  const gutter = wide ? 16 : 2;
  const width = wide ? window.innerWidth - hudWidth - 3 * gutter : window.innerWidth - 2 * gutter;
  // On a phone the row's buttons are an eighth of the width, square, and the
  // spacer above the scene is as tall again (D94). The action bar is on the
  // scene (D120), so it takes no room.
  const height = wide ? window.innerHeight - 2 * gutter : window.innerHeight - 2 * gutter - width / 4 - 22 - LOG_MIN;
  // Less the wrapper's border, so the canvas itself gets the whole multiple.
  // On a phone the scene widens to fill the width (D93).
  scene.fit(width - 4, height - 4);
  const box = canvas.getBoundingClientRect();
  const sceneWidth = box.width + 4;
  const root = document.documentElement.style;
  root.setProperty('--gutter', `${gutter}px`);
  root.setProperty('--ui', String(ui));
  root.setProperty('--hud', `${hudWidth}px`);
  root.setProperty('--scene', `${sceneWidth}px`);
  root.setProperty('--scene-height', `${box.height + 4}px`);
  // The row's icons, like the scene, at a whole number of device pixels per
  // icon pixel (D10).
  const dpr = window.devicePixelRatio || 1;
  const square = (wide ? hudWidth : sceneWidth) / 8;
  // The button row's squares, eight across with 3 px between (D94); the
  // action bar on the scene uses the same (D120).
  root.setProperty('--button', `${((wide ? hudWidth : sceneWidth) - 21) / 8}px`);
  // Icons are 32 pixels square (D98).
  const k = Math.max(1, Math.floor(((square - 10) * dpr) / 32));
  root.setProperty('--icon', `${(32 * k) / dpr}px`);
  // The weather's icon is smaller, as in the sketch, leaving room for the words.
  root.setProperty('--icon-small', `${(32 * Math.max(1, Math.floor((k * 3) / 4))) / dpr}px`);
  // A slot's icon: the nearest whole number of device pixels to 32 CSS px at
  // the page's scale, so it stays sharp; a tooltip's is twice that (D119).
  const s = Math.max(1, Math.round(ui * dpr));
  root.setProperty('--slot-icon', `${(32 * s) / dpr}px`);
  root.setProperty('--tip-icon', `${(64 * s) / dpr}px`);
  // The light theme's planks (D143): their 256 pixels, three CSS pixels to one, in whole device pixels.
  root.setProperty('--planks-size', `${(256 * Math.max(1, Math.round(3 * dpr))) / dpr}px`);
  // The dark theme's obsidian (D145): its 160 pixels, the same.
  root.setProperty('--obsidian-size', `${(160 * Math.max(1, Math.round(3 * dpr))) / dpr}px`);
  // An event's portrait (D142): its 64 pixels, half as big again as a slot's.
  const portrait = Math.max(1, Math.round(1.5 * ui * dpr));
  root.setProperty('--portrait', `${(64 * portrait) / dpr}px`);
  // The creator's appearance page shows it at least 30% bigger (D189), still a whole multiple.
  root.setProperty('--portrait-big', `${(64 * Math.ceil(portrait * 1.3)) / dpr}px`);
  // The slot fits its icon, with room for the border and the count.
  root.setProperty('--slot', `${Math.max(52, Math.ceil((32 * s) / dpr) + 20)}px`);
  // The title's menu (D135): where the log is. On a phone that is one button row
  // below the scene; on a wide screen the log's column beside it, so the menu
  // takes the log's place and size.
  const log = /** @type {HTMLElement} */ (document.querySelector('.log-frame')).getBoundingClientRect();
  root.setProperty('--title-top', `${Math.round(log.top)}px`);
  for (const [name, value] of [['--title-left', log.left], ['--title-width', log.width], ['--title-height', log.height]]) {
    if (wide) root.setProperty(name, `${Math.round(value)}px`);
    else root.removeProperty(name);
  }
}
fit();
window.addEventListener('resize', () => {
  fit();
  chatterLayer.draw(chatterClocks);
});

// ---------- The game ----------

// Blocked site data or a full quota never stops the game: what can't be
// written is kept for this visit, and the player is told once.
let saveFailShown = false;
const storage = guardedStorage(
  () => window.localStorage,
  () => {
    if (saveFailShown) return;
    saveFailShown = true;
    showError($('errors'), t('error.saveFailed'));
  },
);
let settings = loadSettings(storage);
applySettings(settings);
/** The save slot being played (D80). */
let slot = 1;
/** Another tab has played this slot since: this tab stops saving over it. */
let stale = false;
/** @param {GameState} s */
const save = (s) => {
  if (!stale) saveGame(storage, slot, s);
};
// Two tabs on one slot would overwrite each other's progress. The tab that
// didn't write last stops: it says so and starts again at the title screen.
window.addEventListener('storage', (e) => {
  if (!state || stale || e.key !== slotKey(slot)) return;
  stale = true;
  alert(t('title.otherTab'));
  location.reload();
});
/** @type {GameState | null} */
let state = null;
// A fish's tooltip tells how it eats to a Sushi enjoyer who has eaten one (D138).
showTasteWhen((species) => Boolean(state && hasPerk(state, 'sushi-enjoyer') && state.tasted?.[species]));
// And that it is endangered, to a Conservationist (D140).
showStatusWhen(() => Boolean(state && hasPerk(state, 'conservationist')));
/** @type {GameCast} */
let cast = /** @type {GameCast} */ ({ phase: 'idle' });
let lastActAt = -Infinity;
const log = createLog($('log'));

/** The pause after a first missed splash, before the line counts as cast again (D64). */
function pausing() {
  return (
    cast.phase === 'done' &&
    cast.outcome.result === 'missed' &&
    !cast.reeledIn &&
    state !== null &&
    state.missStreak < MISS_LIMIT
  );
}

/** A cast is in progress: the save stays its checkpoint (D74). */
function castInProgress() {
  return cast.phase === 'waiting' || cast.phase === 'bite' || cast.phase === 'fight';
}

/** The line is out, or about to go out again: no changing equipment (D83). */
function lineOut() {
  return castInProgress() || pausing();
}

/**
 * Takes what the engine returned: the new state and cast, the log, the save.
 * @param {{ state: GameState, cast: GameCast, checkpoint?: GameState, events: GameEvent[] }} out
 */
function apply(out) {
  // Whatever the last dice held back happens now: the game never waits for them (R7.6).
  finishDice();
  const before = state;
  const changed = out.state !== state;
  const ended = out.cast.phase === 'done' && cast.phase !== 'done';
  // The line whips out (9.2); not again for the recast after a missed splash.
  if (out.events.some((e) => e.type === 'cast') && !out.events.some((e) => e.type === 'recast')) audio.play('cast');
  state = out.state;
  cast = out.cast;
  if (cast.landing && out.events.some((e) => e.type === 'cast')) scene.aimAt(cast.landing);
  // One cast in a hundred flies way off (D85): said over where it landed.
  if (cast.landing && out.events.some((e) => e.type === 'wild-cast')) {
    floatText({ text: t('float.wild'), tone: 'wild', at: scene.toClient(cast.landing), scale: scene.pixelScale() });
  }
  if (ended) floatStrike();
  if (out.events.some((e) => e.type === 'no-rod')) showError($('errors'), t('error.noRod'));
  if (out.events.some((e) => e.type === 'no-water')) showError($('errors'), t('error.noWater'));
  // The roll first, then what came of it.
  const roll = ended ? describeRoll() : null;
  const landing = cast.landing;
  const reveal = () => {
    if (roll) log.add(roll, 'roll');
    logEvents(out.events);
    playOutcome(out.events);
  };
  const flights = () => {
    for (const e of out.events) {
      if ((e.type === 'caught' || (e.type === 'found' && !e.alt)) && landing) {
        const thing = e.type === 'caught' ? { kind: /** @type {const} */ ('fish'), id: e.fish.species } : { kind: /** @type {const} */ ('item'), id: e.item };
        flyIcon({
          icon: iconName(thing),
          rarity: e.type === 'caught' ? e.fish.rarity : content.items[e.item].rarity,
          from: scene.toClient(landing),
          to: $(e.type === 'caught' ? 'bucket' : 'bag'),
          scale: scene.pixelScale(),
        });
      }
    }
    promptPlayer();
  };
  // While a cast is in progress, only the checkpoint is saved (D74).
  if (out.checkpoint) save(out.checkpoint);
  else if (changed && !castInProgress()) save(state);
  const dicing = Boolean(roll) && cast.phase === 'done' && showDice(settings, reducedMotion.matches);
  // The bucket, the XP bar, a level-up and the rest wait for the dice too (D202): drawn from before the strike.
  heldState = dicing ? before : null;
  render();
  if (dicing) rollDice(cast.outcome.rolls[0], reveal, flights);
  else {
    reveal();
    flights();
  }
}

// ---------- Sound (9.2) ----------

const audio = createAudio(settings.sound);

/**
 * What came of a cast, heard as the log shows it: the best news wins.
 * @param {GameEvent[]} events
 */
function playOutcome(events) {
  const has = (/** @type {string} */ type) => events.some((e) => e.type === type);
  if (has('level-up')) audio.play('level');
  else if (has('caught')) audio.play('catch');
  else if (has('found')) audio.play('found');
  else if (has('escaped')) audio.play('escape');
}

// ---------- The dice on the desk (D99) ----------

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * The dice being shown: what happens when they land (the log, the score) and
 * when they go (the catch's flight, any dialog).
 * @type {{ settled: number, gone: number, landed: (() => void) | null, after: (() => void) | null } | null}
 */
let diceShow = null;
/** While the dice roll, what the HUD and panes draw (D202): the state from before the strike. */
let heldState = /** @type {GameState | null} */ (null);

/** What the HUD, the action bar, the buffs and the panes show: the state, or while the dice roll, the one before (D202). */
function shown() {
  return heldState ?? state;
}

/**
 * Rolls the fight's d20 over the scene, every die of it, each to rest on
 * what the engine rolled; and the fish's, once its roll shows (6.8, D107).
 * @param {import('./engine/cast.js').Roll} roll
 * @param {() => void} landed
 * @param {() => void} after
 */
function rollDice(roll, landed, after) {
  const now = performance.now();
  const crit = roll.result === 20;
  const values = [...(roll.dropped ?? []).map((value) => ({ value, kept: false })), { value: roll.result, kept: true, crit }];
  // A roll still hidden throws no fish dice.
  const theirs = cast.line.kind === 'fish' ? cast.rolls.find((r) => r.kind === 'resistance' && r.visible) : undefined;
  const fishValues = theirs
    ? [...(theirs.dropped ?? []).map((value) => ({ value, kept: false, fish: true })), { value: theirs.result, kept: true, crit: theirs.result === 20, fish: true }]
    : [];
  const out = scene.rollDice([...values, ...fishValues], now);
  showThrow(out, values.length, { total: roll.total, crit: crit || Boolean(roll.crit) }, theirs ? theirs.total : null, landed, after);
}

/**
 * Dice thrown (D99): when they land, what was held back and the totals floating over the kept dice;
 * when they go, `after`.
 * @param {{ settled: number, gone: number, points: { x: number, y: number }[] }} out  As the scene threw them.
 * @param {number} mine  How many of them are the player's, first.
 * @param {{ total: number, crit: boolean }} total  The player's total.
 * @param {number | null} fishTotal  The fish's, if its dice were thrown.
 * @param {() => void} landed
 * @param {() => void} after
 */
function showThrow(out, mine, total, fishTotal, landed, after) {
  audio.play('dice');
  const kept = out.points[mine - 1];
  const fishKept = out.points[out.points.length - 1];
  diceShow = {
    settled: out.settled,
    gone: out.gone,
    landed: () => {
      // The held state goes first, so what `landed` draws is the new one (D202).
      heldState = null;
      landed();
      render();
      if (diceShow) document.body.dataset.dice = 'landed';
      floatText({ text: String(total.total), tone: total.crit ? 'crit' : 'roll', at: scene.toClient(kept), scale: scene.pixelScale() });
      if (fishTotal !== null) floatText({ text: String(fishTotal), tone: 'fish', at: scene.toClient(fishKept), scale: scene.pixelScale() });
    },
    after,
  };
  document.body.dataset.dice = '';
}

/** @param {number} now */
function updateDice(now) {
  if (!diceShow) return;
  if (diceShow.landed && now >= diceShow.settled) {
    const landed = diceShow.landed;
    diceShow.landed = null;
    landed();
  }
  if (now >= diceShow.gone) finishDice();
}

/** Ends the show now, doing whatever it still held back. */
function finishDice() {
  if (!diceShow) return;
  const { landed, after } = diceShow;
  diceShow = null;
  delete document.body.dataset.dice;
  scene.clearDice();
  landed?.();
  after?.();
}

/** Ends the show now without what it held back: the game it belonged to is gone. */
function dropDice() {
  if (!diceShow) return;
  diceShow = null;
  heldState = null;
  delete document.body.dataset.dice;
  scene.clearDice();
}

/** Whatever waits for the player: a full bucket first, then two finds, then an open event. */
function promptPlayer() {
  // While the dice roll, the show asks again when they go (D99).
  if (diceShow) return;
  if (state?.pendingCatch) openRelease();
  else if (state?.pendingFind) openFind();
  else if (state?.event) openEvent();
}

// ---------- Two finds: keep one (Fence, D106, D214) ----------

/** The full bucket's dialog, with the two treasures or two white items as its choices. */
function openFind() {
  const dialog = /** @type {HTMLDialogElement} */ ($('release'));
  if (dialog.open || !state?.pendingFind) return;
  // The choices as they stand now; a click acts on the state as it is then,
  // since buffs and cooldowns run on while the dialog is open.
  const s = state;
  // As with the bucket: the tap that ended the cast mustn't also choose.
  const openedAt = performance.now();
  $('releaseTitle').textContent = t('find.title');
  $('releaseText').textContent = t('find.text');
  $('releaseList').replaceChildren(
    ...s.pendingFind.map((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t(content.items[id].name);
      b.style.color = rarityColour(content.items[id].rarity);
      b.addEventListener('click', () => {
        if (performance.now() - openedAt < 400 || !state?.pendingFind) return;
        const out = chooseFind(state, id);
        state = out.state;
        logEvents(out.events);
        save(state);
        dialog.close();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        render();
        promptPlayer();
      });
      return b;
    }),
  );
  dialog.showModal();
}

// ---------- A full bucket: let one go (D59) ----------

function openRelease() {
  const dialog = /** @type {HTMLDialogElement} */ ($('release'));
  if (dialog.open || !state?.pendingCatch) return;
  // The choices as they stand now; a click acts on the state as it is then.
  const s = state;
  // The tap or key that struck the fish mustn't also let one go: on a phone,
  // the tap's click lands on the first choice as the dialog opens under it.
  const openedAt = performance.now();
  $('releaseTitle').textContent = t('release.title');
  $('releaseText').textContent = t('release.text');
  /**
   * @param {import('./engine/fish.js').FishInstance} fish
   * @param {number | 'new'} choice
   * @param {string} [note]
   */
  const option = (fish, choice, note) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t('release.fish', { fish: fishName(fish), size: fish.size }) + (note ? ` (${note})` : '');
    b.style.color = rarityColour(fish.rarity);
    b.addEventListener('click', () => {
      if (performance.now() - openedAt < 400 || !state?.pendingCatch) return;
      const out = releaseFish(state, choice);
      state = out.state;
      logEvents(out.events);
      save(state);
      dialog.close();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      render();
      promptPlayer();
    });
    return b;
  };
  $('releaseList').replaceChildren(
    option(/** @type {import('./engine/fish.js').FishInstance} */ (s.pendingCatch), 'new', t('release.new')),
    ...s.bucket.map((b, i) => option(b.fish, i, b.count > 1 ? `×${b.count}` : undefined)),
  );
  dialog.showModal();
}

// ---------- Events (R10, D84) ----------

/**
 * The open event's slide, as WoW's gossip window: the title, room for a
 * picture, the text, and the choices the player can take.
 */
function openEvent() {
  const dialog = /** @type {HTMLDialogElement} */ ($('event'));
  const slide = state ? openSlide(state) : null;
  if (!slide || !state?.event) {
    if (state?.minigame) {
      // The event waits, hidden, while its minigame is played (14.1): its title stays logged, and nothing else
      // is over the scene, as nothing is beside an event's dialog (D210).
      pane = null;
      bagOpen = false;
      hideTip();
      renderPane();
    } else eventLogged = null;
    if (dialog.open) dialog.close();
    return;
  }
  // The key or tap that ended the cast mustn't also pick a choice.
  const openedAt = performance.now();
  const words = eventWords(state);
  const say = (/** @type {string[]} */ keys) => sayEventText(keys, words, state?.flags);
  $('eventTitle').textContent = say(slide.title);
  // Into the log as well, Baldur's Gate style (13.2, D202): the title when the event first shows, then the slide's
  // text, once per slide shown; asked again for the same slide (promptPlayer), it isn't written twice.
  const key = `${state.event.id}/${state.event.slide}`;
  if (eventLogged?.key !== key) {
    if (eventLogged?.id !== slide.id) logEventLine([Object.assign(document.createElement('strong'), { textContent: say(slide.title) })]);
    for (const p of say(slide.text).split('\n\n')) logEventLine([p]);
    eventLogged = { id: slide.id, key };
  }
  // Its picture in the round frame, or the old scroll (D142); or someone's face, with their name under the title (D187, D188).
  const who = slide.face && content.people[slide.face] ? townsperson(slide.face) : null;
  $('eventArt').replaceChildren(who ? paintFace(who) : paintIcon(eventIcon(slide.art)));
  $('eventWho').hidden = !who;
  $('eventWho').textContent = who ? personName(who) : '';
  $('eventText').replaceChildren(
    ...say(slide.text).split('\n\n').map((p) => Object.assign(document.createElement('p'), { textContent: p })),
  );
  $('eventChoices').replaceChildren(
    ...slide.choices.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = say(c.text);
      b.addEventListener('click', () => {
        if (!state || performance.now() - openedAt < 400) return;
        // The choice goes in before its roll and what came of it (13.2); the next slide is written again, even the same one.
        logEventLine([t('log.event-choice', { choice: say(c.text) })]);
        if (eventLogged) eventLogged.key = null;
        const out = choose(state, c.index);
        state = out.state;
        save(state);
        const next = () => {
          if (!state) return;
          logEvents(out.events);
          if (state.event) openEvent();
          else {
            eventLogged = null;
            dialog.close();
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            // A choice that opened a barter window (R18.2).
            if (state.shop) pane = 'shop';
            // A fish its catch roll held back for a full bucket (D59) is asked about now.
            promptPlayer();
          }
          render();
        };
        // A choice that rolled (D192): the die rolls in the pop-up first, and the log tells it once it lands.
        // An event's catch roll (14.1) shows the player's d20 the same way.
        const caught = out.events.find((e) => e.type === 'event-catch');
        const roll = out.events.find((e) => e.type === 'event-roll') ?? (caught && { die: 'd20', result: caught.player, made: caught.caught });
        if (roll) showEventDie(roll, next);
        else next();
      });
      return b;
    }),
  );
  if (!dialog.open) {
      dialog.showModal();
  }
}

/**
 * What of the open event is in the log already (13.2): its id, for the title, and the slide last written, null once
 * a choice is taken. Null with no event open, or the log cleared.
 * @type {{ id: string, key: string | null } | null}
 */
let eventLogged = null;

/**
 * One line of an event in the log, in the event's own colour (13.2, D202).
 * @param {(string | Node)[]} parts
 */
function logEventLine(parts) {
  log.add(parts, 'event');
}

/** The event die's pixels, as drawn by src/scene/dice.js: room for the die to roll in from the right and bounce. */
const EVENT_DIE = { w: 112, h: 64 };
/** How long the event die stays still, its colour showing, before the next slide. @knob */
const EVENT_DIE_HOLD_MS = 900;

/**
 * The event die (8.19, D195): a choice's roll (D192) shown in the pop-up, where its
 * choices were. It rolls and lands gold if it was enough, red if not, with a
 * natural 20 lit up (a placeholder look, CR-9), and a d6's 6 the same (8.21);
 * then `done` goes on to the next slide. The engine rolled it already; the
 * total, with the hidden Luck, is never shown (R6.7). A d20 is the desk's die
 * and a d6 one with pips (src/scene/dice.js, 8.21), drawn at a whole number of
 * device pixels (D10); other dice are a plain square with the number until
 * they have their own. Reduced motion: it is there at once.
 * @param {GameEvent} roll  The `event-roll` event: its die, the face it shows, whether it was enough.
 * @param {() => void} done
 */
function showEventDie(roll, done) {
  // The die's top face: the flair a natural 20 has, a d6 has on a 6 (8.21).
  const drawn = /** @type {Record<string, number>} */ ({ d20: 20, d6: 6 })[roll.die];
  const natural = roll.result === drawn;
  const box = document.createElement('div');
  box.className = 'event-die';
  box.dataset.die = roll.die;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', t(roll.made ? 'log.event-roll-made' : 'log.event-roll-missed', { die: roll.die, result: roll.result }));
  $('eventChoices').replaceChildren(box);
  const still = reducedMotion.matches;
  /** Frees the drawn die's texture once it has shown (the code review): set below if it is drawn. */
  let free = () => {};
  const land = () => {
    box.classList.add(roll.made ? 'made' : 'missed');
    if (natural) box.classList.add('natural');
    window.setTimeout(() => {
      free();
      done();
    }, EVENT_DIE_HOLD_MS);
  };
  if (!drawn) {
    const face = Object.assign(document.createElement('span'), { className: 'event-die-face', textContent: still ? String(roll.result) : '?' });
    box.append(face);
    if (still) land();
    else
      window.setTimeout(() => {
        face.textContent = String(roll.result);
        land();
      }, ROLL_MS);
    return;
  }
  // Cosmetic only (D4): the throw's path, the same for the same face.
  const dice = createDice(() => {}, mulberry32(roll.result * 7919));
  dice.setSize(EVENT_DIE.w, EVENT_DIE.h);
  free = dice.destroy;
  const canvas = dice.canvas();
  // A whole number of device pixels per die pixel (D10), about two CSS pixels.
  const ratio = window.devicePixelRatio || 1;
  const k = Math.max(1, Math.round(2 * ratio)) / ratio;
  canvas.style.width = `${EVENT_DIE.w * k}px`;
  canvas.style.height = `${EVENT_DIE.h * k}px`;
  box.append(canvas);
  const ink = roll.made ? DICE_COLOURS.gold : DICE_COLOURS.crit;
  const start = performance.now();
  const { settled } = dice.roll([{ value: roll.result, kept: true, landInk: ink, shape: roll.die }], { x: EVENT_DIE.w / 2, y: EVENT_DIE.h / 2 + 4 }, still ? start - 1e5 : start, undefined, { stay: true });
  let landed = false;
  const frame = () => {
    const now = performance.now();
    dice.update(now);
    if (now >= settled && !landed) {
      landed = true;
      land();
    }
    if (box.isConnected && !landed) requestAnimationFrame(frame);
  };
  frame();
}

/**
 * One action: cast, strike, or pull the line out during the pause.
 * @param {number} now  The event's timestamp (same clock as performance.now()).
 * @param {{ x: number, y: number } | null} point  Where on the water, if tapped.
 */
function act(now, point) {
  if (!state) return;
  // A minigame takes every tap and key (14.1).
  if (state.minigame) {
    kickMinigame(point);
    return;
  }
  // Any tap ends a look under the water (D139).
  if (looking) {
    looking = null;
    render();
    return;
  }
  // Under the water, a fish is struck at, or Jump In's target clicked; in town, a place is gone to (R20.3, D218, R17.1).
  if (state.dive || state.jump || content.locations[state.location]?.town) {
    if (point) actInView(point);
    return;
  }
  // A fishing spot's own hotspot (8.20, the sewers' ladder), tapped with the line in: its event, not a cast.
  if (point && (cast.phase === 'idle' || (cast.phase === 'done' && !pausing())) && !menuOpen()) {
    const spot = hotspotAt(state, point);
    if (spot) {
      tapSpot(spot.id);
      return;
    }
  }
  // A double tap on the splash shouldn't strike and then instantly recast,
  // nor yank the hook from a fish about to make its move (D141).
  if ((cast.phase === 'done' || cast.phase === 'fight') && now - lastActAt < 500) return;
  lastActAt = now;
  if (cast.phase === 'idle' || (cast.phase === 'done' && !pausing())) {
    // No casting with the game menu open; a strike still lands, so opening
    // it mid-cast never costs a fish (D94).
    if (menuOpen()) return;
    // The depth is set before the line goes out (D148).
    document.getElementById('depthPicker')?.remove();
    apply(castLine(state, now, { aim: point, bounds: waterAt(state.location, state.spot), extra: extraSources() }));
  } else {
    apply(strikeLine(state, cast, now));
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  // A minigame takes every tap (14.1); no pane is open to close during one (D210).
  if (!state?.minigame && closedByTap()) return;
  act(e.timeStamp, scene.toScene(e.clientX, e.clientY));
});

// fish-race is held (14.4, D234): letting go of the press, the tap or Space, slows the fish.
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, releaseMinigame);
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') releaseMinigame();
});
window.addEventListener('blur', releaseMinigame);

window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') {
    closePane();
    return;
  }
  const target = e.target;
  // 1, 2, 3…: the action bar, as in WoW (D96).
  if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key) && !(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
    const id = state ? barIds(state)[Number(e.key) - 1] : undefined;
    if (id) {
      e.preventDefault();
      useFromBar(id);
    }
    return;
  }
  if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
  if (target instanceof HTMLInputElement || target instanceof HTMLButtonElement || target instanceof HTMLSelectElement) return;
  e.preventDefault();
  act(e.timeStamp, null);
});

// ---------- The buff bar (R12.3-R12.7) ----------

const buffBar = createBuffBar($('buffBar'), (id) => {
  if (!state) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  state = cancelBuff(state, id);
  // Mid-cast, the resolved cast will save it (D74).
  if (!castInProgress()) save(state);
  render();
});

// ---------- The action bar (D96) ----------

const actionBar = createActionBar($('actions'), useFromBar);

/**
 * The player uses an ability, from the bar or its key.
 * @param {string} id
 */
function useFromBar(id) {
  // Nothing from the bar while a minigame is played, as while an event's dialog is open (D210).
  if (!state || state.minigame) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  // Its tooltip would cover what it does: the look, the depth window.
  hideTip();
  // Not an ability: the adjustable line's depth (D148).
  if (id === 'line-depth') {
    openDepthPicker();
    return;
  }
  // A look under the water, or a dive, takes the scene: not while a line is out on it (D139), nor in the pause
  // after a missed splash, when the line goes out again by itself (D64).
  if ((id === 'look-underwater' || id === 'jump-in') && lineOut()) {
    showError($('errors'), t('error.ability.lineOut'));
    return;
  }
  const status = abilityStatus(state, id);
  if (!status.usable) {
    const why = !status.working ? 'notYet' : status.waiting ? 'waiting' : status.cooldown ? 'notReady' : status.armed ? 'armed' : 'notLit';
    showError($('errors'), t(`error.ability.${why}`));
    return;
  }
  const out = useAbility(state, id, extraSources());
  if (out.state === state) return;
  state = out.state;
  const dive = out.events.find((e) => e.type === 'dive-started');
  if (dive) diveEndsAt = performance.now() + dive.seconds * 1000;
  // Look Underwater (D139): the pool's fish, each as well as it's known by now, until a tap.
  const looked = out.events.find((e) => e.type === 'looked');
  if (looked) {
    looking = {
      where: poolKey(state),
      fish: looked.fish.map((/** @type {{ species: string, size: number, looks: number }} */ f, /** @type {number} */ i) => ({
        key: `look-${i}-${f.species}-${f.size}`,
        species: f.species,
        size: f.size,
        look: lookStage(f.looks) === 'shadow' ? /** @type {const} */ ('shadow') : /** @type {const} */ ('own'),
      })),
    };
  }
  // Mid-cast the checkpoint stays the save (D74); the cast saves it when it ends.
  if (!castInProgress()) save(state);
  logEvents(out.events);
  render();
  promptPlayer();
}

/**
 * The bar's buttons in order, as keys 1, 2, 3… reach them: the abilities, then
 * an adjustable line's depth button (D148).
 * @param {GameState} s
 */
function barIds(s) {
  return [...activePerks(s), ...(lineAdjustable(s) ? ['line-depth'] : [])];
}

/** The bar, from the state. */
function renderActions() {
  const s = shown();
  if (!s) return;
  /** @type {any[]} */
  const statuses = barIds(s).filter((id) => id !== 'line-depth').map((id) => abilityStatus(s, id));
  // An adjustable line equipped: its depth button, after the abilities (D148).
  if (lineAdjustable(s)) {
    const depth = s.lineDepth;
    statuses.push({
      id: 'line-depth',
      usable: !lineOut(),
      cooldown: null,
      lit: false,
      armed: false,
      working: true,
      waiting: false,
      needsLight: false,
      label: depth ? t(`depth.${depth}.short`) : '–',
      tip: {
        title: t('depth.title'),
        lines: [
          { text: depth ? t('depth.setTo', { depth: t(`depth.${depth}`) }) : t('depth.unset') },
          { text: t('depth.hint'), tone: 'flavor' },
        ],
      },
    });
  }
  actionBar.update(statuses);
}

/**
 * The adjustable line's depth (D148): a small window over the scene drawing
 * the line from the float down, with its four depths as radio buttons, and
 * below the line a fifth, "Any depth", that clears it (D203).
 */
function openDepthPicker() {
  if (!state || !lineAdjustable(state)) return;
  if (lineOut()) {
    showError($('errors'), t('error.depth.lineOut'));
    return;
  }
  document.getElementById('depthPicker')?.remove();
  // The button's tooltip would cover it.
  hideTip();
  const box = document.createElement('div');
  box.id = 'depthPicker';
  box.className = 'depth-picker';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('depth.title'));
  const title = document.createElement('h3');
  title.textContent = t('depth.title');
  const line = document.createElement('div');
  line.className = 'depth-line';
  /** @param {typeof DEPTHS[number] | null} depth */
  const choice = (depth) => {
    const label = document.createElement('label');
    label.className = depth ? 'depth-spot' : 'depth-spot depth-any';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'line-depth';
    input.id = `depth-${depth ?? 'any'}`;
    input.checked = (state?.lineDepth ?? null) === depth;
    input.addEventListener('change', () => {
      if (lineOut()) return box.remove();
      changeState(setLineDepth(/** @type {GameState} */ (state), depth));
      box.remove();
    });
    const span = document.createElement('span');
    span.textContent = t(`depth.${depth ?? 'any'}`);
    label.append(input, span);
    return label;
  };
  for (const depth of DEPTHS) line.append(choice(depth));
  // The fifth choice, off the line: back to every depth alike (D203).
  const any = choice(null);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'depth-close';
  close.textContent = t('depth.close');
  close.addEventListener('click', () => box.remove());
  box.append(title, line, any, close);
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('sceneWrap').append(box);
}

// ---------- The frame loop ----------

let buffSavedAt = 0;
/** The manoeuvre already shown, by when it came (D141). */
let fightShownAt = 0;
scene.app.ticker.add((ticker) => {
  const now = performance.now();
  if (state) {
    const out = tick(state, cast, now);
    // The reaction is timed from when the splash is on screen, not from when
    // the engine scheduled it, which can be most of a frame earlier (D16).
    if (cast.phase === 'waiting' && out.cast.phase === 'bite') {
      out.cast = { ...out.cast, biteAt: now };
      audio.play('splash');
    }
    // A fish's manoeuvre (D141): it splashes again, and says what it does.
    if (cast.phase === 'fight' && out.cast.phase === 'fight' && now >= cast.fightAt && fightShownAt !== cast.fightAt) {
      fightShownAt = cast.fightAt;
      audio.play('splash');
      const line = cast.line;
      const style = line.kind === 'fish' ? content.rules['fight-styles'].styles.find((/** @type {{ id: string }} */ s) => s.id === line.fight?.style) : null;
      if (style && cast.landing) floatText({ text: t(style.manoeuvre), tone: 'wild', at: scene.toClient(cast.landing), scale: scene.pixelScale() });
    }
    if (out.cast !== cast || out.state !== state) apply(out);

    // Timed buffs run down while the game is open (D32). The ticker stops in a
    // background tab, so a hidden game costs nothing.
    const buffs = tickBuffs(state, ticker.deltaMS);
    if (buffs.state !== state) {
      state = buffs.state;
      logEvents(buffs.events);
      const idle = cast.phase === 'idle' || cast.phase === 'done';
      if (idle && (buffs.events.length || now - buffSavedAt > 5000)) {
        save(state);
        buffSavedAt = now;
      }
    }
  }
  if (state) {
    // Chatter's clocks (8.23): a line comes or goes; the scenery stream picks which (D4).
    if (chatterClocks.size && tickChatter(chatterClocks, state, now, sceneryDraw)) chatterLayer.draw(chatterClocks);
    buffBar.update(shownBuffs());
    renderActions();
    // The dive's breath runs out (R20.3).
    if (state.dive) updateDive(now);
    // Jump In's target, for tools/verify.mjs (D218).
    if (state.jump) updateJump();
    // A minigame an event started (14.1).
    if (state.minigame) updateMinigame(now);
  }
  // A fish's manoeuvre looks like the wait and then the bite to the scene (D141).
  scene.update(cast.phase === 'fight' ? /** @type {any} */ ({ ...cast, phase: now >= cast.fightAt ? 'bite' : 'waiting' }) : cast, now);
  updateDice(now);
});

/** The cold and the night, worked out when the state changes (R19.2, R19.3). */
/** @type {import('./engine/state.js').Buff[]} */
let conditions = [];

/** Every buff for the bar: the state's, with game time left (R19.5), the class fish's, the cold's. */
function shownBuffs() {
  const s = shown();
  if (!s) return [];
  const time = s.time;
  return [
    ...s.buffs.map((b) => (b.until !== undefined ? { ...b, gameLeft: b.until - time } : b)),
    ...championDebuffs(s),
    ...conditions,
  ];
}

// ---------- The log (R16.5) ----------

/**
 * A fish in a log line: a class fish's size left out of the name (D202), its tooltip whole.
 * @param {import('./engine/fish.js').FishInstance} fish
 */
const fishLink = (fish) => link({ kind: 'fish', fish }, logFishName(fish));
/** @param {string} id */
const itemLink = (id) => link({ kind: 'item', id });

/**
 * A log line with the XP a white item gave the Rogue after it (D214), if any.
 * @param {(string | Node)[]} parts
 * @param {number | undefined} xp
 */
const withXp = (parts, xp) => (xp ? [...parts, ' ' + t('log.item-xp', { xp })] : parts);

/**
 * A catch's log line, with why it gave no XP if the fish was let go before (D219, D226).
 * @param {(string | Node)[]} parts
 * @param {{ released?: boolean }} fish
 */
const noXpAgain = (parts, fish) => (fish.released ? [...parts, ' ' + t('log.no-xp-released')] : parts);

/**
 * The log line for an event, or null for none.
 * @param {GameEvent} e
 * @returns {(string | Node)[] | null}
 */
function describeEvent(e) {
  switch (e.type) {
    case 'caught': {
      // With its weight, if its species has a formula (D146).
      const weight = fishWeight(e.fish);
      // A fish let go before gives no XP caught again (D219, D226): the line says why in place of the XP.
      const again = e.fish.released ? '-again' : '';
      const caught =
        weight === null
          ? tParts(`log.caught${again}`, { fish: fishLink(e.fish), size: e.fish.size, xp: e.fish.xp })
          : tParts(`log.caughtWeight${again}`, { fish: fishLink(e.fish), size: e.fish.size, weight: weightText(weight), xp: e.fish.xp });
      const parts = noXpAgain(caught, e.fish);
      return e.seenBefore ? [...parts, ' ' + t('log.seenBefore')] : parts;
    }
    case 'escaped':
      return tParts(e.snapped ? 'log.snapped' : e.thrown ? 'log.thrown' : 'log.escaped', { fish: fishLink(e.fish) });
    case 'gear': {
      // Goblin gear as the line goes out (D193): a line only when its own d20 sets something off (8.19); the
      // plain swing of its dice shows in the roll's breakdown.
      if (!e.did.length) return null;
      return [
        ...tParts('log.gear', { item: itemLink(e.item) }),
        ...e.did.flatMap((/** @type {string} */ what) => [' ', t(`log.gear-${what}`, { roll: e.d20 })]),
      ];
    }
    case 'gear-rebuilding':
      // A snapped piece mends, its own d20 resting for a while (8.19, D196).
      return tParts('log.gear-rebuilding', { item: itemLink(e.item) });
    case 'place-hid':
      // A place that hid with the player in it sends them back where they came from (D196), silently (D204).
      return null;
    case 'gear-item': {
      const parts = tParts('log.gear-found', { item: itemLink(e.found) });
      return withXp(e.count > 1 ? [...parts, ` ×${e.count}`] : parts, e.xp);
    }
    case 'missed':
      return e.fish ? tParts('log.missed', { fish: fishLink(e.fish) }) : [t('log.missedSomething')];
    case 'found':
      // A white item's XP for the Rogue (D214), as a fish's is shown.
      if (e.alt) return tParts('log.found-choice', { item: itemLink(e.item), alt: itemLink(e.alt) });
      return e.xp ? tParts('log.found-xp', { item: itemLink(e.item), xp: e.xp }) : tParts('log.found', { item: itemLink(e.item) });
    case 'greedy':
      return withXp(e.alt ? tParts('log.greedy-choice', { item: itemLink(e.item), alt: itemLink(e.alt) }) : tParts('log.greedy', { item: itemLink(e.item) }), e.xp);
    case 'kept':
      return withXp(tParts('log.kept', { item: itemLink(e.item) }), e.xp);
    case 'bent':
      // The fish as it is now, its new band in its name (D208).
      if (e.again) return [...tParts('log.bent-again', { fish: fishLink(e.fish), size: e.fish.size }), ' ' + t('log.no-xp-released')];
      return tParts('log.bent', { fish: fishLink(e.fish), size: e.fish.size, xp: e.xp });
    case 'bait-saved':
      return tParts('log.bait-saved', { bait: itemLink(e.bait) });
    case 'bait-eaten':
    case 'bait-lost':
      return tParts(`log.${e.type}`, { bait: itemLink(e.bait), fish: fishLink(e.fish) });
    case 'level-up':
      return [t('log.level-up', { level: e.level })];
    case 'perk':
      return [t('log.perk', { perk: t(content.perks[e.perk].name) })];
    case 'perk-owed':
      return [t('log.perk-owed')];
    case 'ability':
      return [t('log.ability', { ability: t(content.perks[e.perk].name) })];
    case 'lit':
      return [t('log.lit', { ability: t(content.perks[e.perk].name) })];
    case 'gutted':
      if (e.alt) return tParts('log.gutted-choice', { fish: fishLink(e.fish), item: itemLink(e.item), alt: itemLink(e.alt) });
      return e.item ? withXp(tParts('log.gutted', { fish: fishLink(e.fish), item: itemLink(e.item) }), e.xp) : tParts('log.gutted-empty', { fish: fishLink(e.fish) });
    case 'weather':
      return [t('log.weather', { description: t(e.weather.description) })];
    case 'omen':
      return [t(e.omen === 'green' ? 'log.green-sun' : 'log.blood-moon')];
    case 'season':
      return [t('log.season', { season: t(content.weather[e.season].name), description: t(e.weather.description) })];
    case 'buff-ended':
      return [t('log.buff-ended', { buff: buffName(e.buff) })];
    case 'buff-gained':
      return [t('log.buff-gained', { buff: buffName(e.buff) })];
    case 'waited':
      return [t('log.waited', { hours: hoursText(e.minutes) })];
    case 'looked': {
      // What the wizard saw (D139), and the fish known by name by now.
      const named = [...new Set(e.fish.filter((/** @type {{ looks: number }} */ f) => lookStage(f.looks) === 'named').map((/** @type {{ species: string }} */ f) => t(content.fish[f.species].name)))];
      return [t('log.looked', { count: e.fish.length }), ...(named.length ? [' ', t('log.looked-named', { names: named.join(', ') })] : [])];
    }
    case 'ate-stew':
      return [
        t('log.ate-stew', { hours: hoursText(Math.max(30, e.minutes)) }),
        // One of the fish in it, and how it eats (D138).
        ...(content.fish[e.taste]?.tasteLine ? [' ', t('log.stew-taste', { fish: t(content.fish[e.taste].name), taste: t(content.fish[e.taste].tasteLine) })] : []),
      ];
    case 'used':
      return tParts('log.used', { item: itemLink(e.item) });
    case 'traded-away': {
      const parts = tParts('log.traded-away', { item: itemLink(e.item) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'traded-fish': {
      const parts = tParts('log.traded-fish', { fish: fishLink(e.fish) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'ate-fish': {
      // How it eats (D138), and whether it sat badly.
      const line = content.fish[e.fish.species]?.tasteLine;
      return [...tParts('log.ate-fish', { fish: fishLink(e.fish) }), ...(line ? [' ', t(line)] : []), ...(e.queasy ? [' ', t('log.queasy')] : [])];
    }
    case 'stewed':
    case 'to-aquarium':
    case 'twin':
    case 'twin-escaped':
      return tParts(`log.${e.type}`, { fish: fishLink(e.fish) });
    case 'dive-started':
      return [t('log.dive-started', { seconds: e.seconds })];
    case 'jump-caught':
      return noXpAgain(tParts('log.jump-caught', { fish: fishLink(e.fish) }), e.fish);
    case 'event-released':
      return tParts('log.event-released', { fish: fishLink(e.fish) });
    case 'event-catch':
      return tParts(e.caught ? 'log.event-caught' : 'log.event-got-away', { fish: fishLink(e.fish), player: e.player, total: e.total, required: e.required });
    case 'event-landed':
      // Into the bucket with no catch roll (8.30, D231, `gain: fish`).
      return tParts('log.event-landed', { fish: fishLink(e.fish) });
    case 'dive-caught':
    case 'dive-escaped': {
      const parts = tParts(`log.${e.type}`, { fish: fishLink(e.fish), player: e.player, total: e.total, required: e.required });
      return e.type === 'dive-caught' ? noXpAgain(parts, e.fish) : parts;
    }
    case 'slept':
    case 'time-slip':
    case 'dive-ended':
    case 'jump-started':
    case 'jump-ended':
      return [t(`log.${e.type}`)];
    case 'feature-appeared':
    case 'feature-hit':
    case 'feature-moved':
    case 'feature-gone': {
      const name = t(content.features[e.feature].name);
      return [t(`log.${e.type}`, { feature: name, Feature: name.charAt(0).toUpperCase() + name.slice(1) })];
    }
    case 'released':
      return tParts('log.released', { fish: fishLink(e.fish) });
    case 'tank-eaten':
      return tParts('log.tank-eaten', { eater: fishLink(e.eater), fish: fishLink(e.fish) });
    case 'tank-fed':
      // A live bait, or a small fish from the bucket (D203).
      return e.fish ? tParts('log.tank-fed-fish', { fish: fishLink(e.fish) }) : tParts('log.tank-fed', { item: itemLink(e.item) });
    case 'tank-hungry':
      return [t('log.tank-hungry')];
    case 'depth-set':
      return [e.depth ? t('log.depth-set', { depth: t(`depth.${e.depth}`) }) : t('log.depth-cleared')];
    case 'conserved':
      // An endangered fish let go (D140): XP, or Luck, which is never shown (R5.2).
      return [e.xp ? t('log.conserved-xp', { xp: e.xp }) : t('log.conserved-luck')];
    case 'champion-appeared':
    case 'champion-hit':
    case 'champion-caught':
    case 'champion-knight':
      return tParts(`log.${e.type}`, { fish: fishLink(e.fish) });
    case 'champion-spell': {
      const spell = championClass(e.fish.champion).spells.find((/** @type {{ id: string }} */ s) => s.id === e.spell);
      return tParts('log.champion-spell', { fish: fishLink(e.fish), spell: t(spell.name) });
    }
    case 'champion-weather':
      return tParts('log.champion-weather', { fish: fishLink(e.fish), description: t(e.weather.description) });
    case 'champion-stole':
      return tParts('log.champion-stole', { fish: fishLink(e.fish), item: itemLink(e.item) });
    case 'champion-recovered':
      return withXp(tParts('log.champion-recovered', { item: itemLink(e.item) }), e.xp);
    case 'event-gained':
    case 'event-lost': {
      const parts = tParts(`log.${e.type}`, { item: itemLink(e.item) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'event-xp':
      return [t('log.event-xp', { xp: e.xp })];
    case 'event-roll':
      return [t(e.made ? 'log.event-roll-made' : 'log.event-roll-missed', { die: e.die, result: e.result })];
    case 'event-lost-fish': {
      const parts = tParts('log.event-lost-fish', { fish: fishLink(e.fish) });
      return e.count > 1 ? [...parts, ` ×${e.count}`] : parts;
    }
    case 'place-opened':
    case 'place-closed':
      return [t(`log.${e.type}${e.by ? '-' + e.by : ''}`, { place: t(content.locations[e.location].name) })];
    case 'spot-learned': {
      const where = content.locations[e.location].spots.find((/** @type {{ id: string }} */ s) => s.id === e.spot);
      return [t('log.spot-learned', { spot: t(where.name) })];
    }
    case 'moved': {
      const where = content.locations[e.location].spots.find((/** @type {{ id: string }} */ s) => s.id === e.spot);
      return [t('log.travel', { spot: t(where?.name ?? content.locations[e.location].name) })];
    }
    case 'empty':
      // Goblin gear scared everything off, or snapped the line (D193).
      return [t(e.reason === 'scared' || e.reason === 'snapped' ? `log.empty-${e.reason}` : 'log.empty')];
    case 'rift':
    case 'polished':
    case 'bucket-full':
    case 'too-early':
    case 'reeled-in':
    case 'recast':
      return [t(`log.${e.type}`)];
    default:
      return null;
  }
}

/**
 * A buff's name for the log: a content buff's, a perk's, a fish's eaten raw
 * (sushi-…), the stew's.
 * @param {string} id
 */
function buffName(id) {
  if (content.buffs?.[id]) return t(content.buffs[id].name);
  if (content.perks[id]) return t(content.perks[id].name);
  if (id.startsWith('sushi-') && content.fish[id.slice(6)]) return t(content.fish[id.slice(6)].name);
  if (id === 'perpetual-stew') return t(content.rules.stew.name);
  return id;
}

/** @param {GameEvent[]} events  In the order they happened. */
function logEvents(events) {
  for (const e of events) {
    // A predator takes a fish (D157): seen on the water, never told.
    if (e.type === 'pool-strike') scene.swirl(e.at.x, e.at.y);
    const line = describeEvent(e);
    // The green sun's line in green, the blood moon's in red (D211).
    if (line) log.add(line, e.type === 'omen' ? (e.omen === 'green' ? 'green-sun' : 'blood-moon') : undefined);
  }
}

/** The visible roll (R2.6, R5), for the log; null if there was none. */
function describeRoll() {
  if (cast.phase !== 'done') return null;
  const roll = cast.outcome.rolls[0];
  if (!roll) return null;
  // The roll goes in as a mark, so the die that didn't count can be put
  // before it, struck through.
  const MARK = '\u0001';
  const text = t('log.roll', {
    roll: MARK,
    mods: roll.mods.map((m) => ` ${m.value < 0 ? '−' : '+'} ${Math.abs(m.value)} ${modName(m.label)}`).join(''),
    total: roll.total,
    // The fish's own roll stays hidden until something reveals it (R5.2, D107).
    needed: cast.line.kind === 'fish' && cast.rolls.some((r) => r.kind === 'resistance' && r.visible) ? cast.line.required : '?',
  });
  const [before, after] = text.split(MARK);
  /** @type {(string | Node)[]} */
  const dice = [String(roll.result)];
  for (const d of [...(roll.dropped ?? [])].reverse()) dice.unshift(Object.assign(document.createElement('s'), { textContent: String(d) }), ' ');
  const crit = roll.result === 20 ? t('log.natural20') : roll.crit ? t('log.critical') : '';
  return [before, ...dice, after + crit];
}

/**
 * A roll modifier's name for the log: an item's or a perk's name for its id,
 * anything else as it is ('skill', 'fast reaction').
 * @param {string} label
 */
function modName(label) {
  const named = content.items[label] ?? content.perks[label];
  return named ? t(named.name) : label;
}

/** How the strike went, floating up from the bobber (D82): only when the player struck. */
function floatStrike() {
  if (cast.phase !== 'done' || !cast.landing) return;
  const { result, grade } = cast.outcome;
  const tone = result === 'too-early' ? 'early' : grade === 'fast' || grade === 'ok' || grade === 'bad' ? grade : null;
  if (!tone) return;
  floatText({ text: t(`float.${tone}`), tone, at: scene.toClient(cast.landing), scale: scene.pixelScale() });
}

// ---------- The button row, the time and the weather (R16.4) ----------

/** @type {Record<string, string>} */
const BAR_ICONS = { player: 'ui/portrait', journal: 'ui/journal', map: 'ui/map', bucket: 'ui/bucket', bag: 'ui/bag', menu: 'ui/menu' };
for (const [id, icon] of Object.entries(BAR_ICONS)) {
  const button = $(id);
  const art = paintIcon(icon);
  art.className = 'icon';
  button.append(art);
  button.setAttribute('aria-label', t(`hud.${id}`));
  button.title = t(`hud.${id}`);
  button.addEventListener('click', (e) => {
    // A minigame is played out first, as an event's dialog is answered (D210).
    if (state?.minigame) return;
    if (id === 'bag') toggleBag();
    else togglePane(/** @type {Pane} */ (id));
    // A click shouldn't leave the keyboard on the button: Space casts (R16.3).
    if (e.detail > 0) button.blur();
  });
}
$('weather').setAttribute('aria-label', t('hud.weather'));
$('actions').setAttribute('aria-label', t('hud.actions'));
// The moon's phase under the weather's name (D168), while there is a moon.
bindTip($('weather'), () => {
  if (!state) return null;
  const moon = moonNow(state);
  return { title: t(weatherWords(state.weather).name), lines: moon ? [{ text: t('hud.moon', { phase: t(`moon.${moon.name}`) }) }] : [] };
});

function renderHud() {
  // From before the strike while the dice roll (D202): the XP bar fills as they land.
  const state = shown();
  if (!state) return;
  // The character's button shows the player's face (8.13, D188), at 32 like the other icons.
  const player = $('player');
  const face = JSON.stringify(state.character.look);
  if (player.dataset.face !== face) {
    const art = paintFace(state.character.look, 32);
    art.className = 'icon';
    player.querySelector('canvas')?.replaceWith(art);
    player.dataset.face = face;
  }
  const now = clock(state.time);
  $('timeOfDay').textContent = t(`time.${now.partOfDay}`);
  // No weekday (D202): the game keeps one, and the player learns the Alchemist's days by visiting.
  $('seasonDay').textContent = t('hud.seasonDay', { season: t(content.weather[now.season].name), day: now.day });
  // The exact time isn't shown (R16.4); the checks read it from here.
  $('world').dataset.clock = `${String(now.hour).padStart(2, '0')}:${String(now.minute).padStart(2, '0')}`;
  const icon = weatherIcon(state.weather, now.partOfDay === 'night' || now.partOfDay === 'evening');
  const weather = $('weather');
  if (weather.dataset.icon !== icon) {
    const art = paintIcon(icon);
    art.className = 'icon';
    weather.replaceChildren(art);
    weather.dataset.icon = icon;
  }

  // The map only once there is somewhere else to go (12.1). Hidden, not
  // removed, so the row keeps its squares.
  $('map').style.visibility = mapMarks(state).length > 1 ? '' : 'hidden';

  const xp = state.character.xp;
  const curve = content.rules.levels.xp;
  const level = levelFor(xp);
  const next = curve[level + 1];
  $('xpFill').style.width = next === undefined ? '100%' : `${(100 * (xp - curve[level])) / (next - curve[level])}%`;
  $('xp').title = next === undefined ? t('player.maxLevel', { xp }) : t('hud.xp', { xp, next });
}

// ---------- The panes over the scene (R16.4) ----------

/** @typedef {'player' | 'journal' | 'map' | 'bucket' | 'menu' | 'settings' | 'dev' | 'shop'} Pane */
/** @type {Pane | null} */
let pane = null;
/** The paper doll's slot whose list is open (D164): kept across redraws, so it shows what the bags hold now. */
let flyoutKey = /** @type {string | null} */ (null);
/** The bag opens over the log, alongside any pane (D83). */
let bagOpen = false;
/** @type {import('./ui/panels.js').BagTab} */
let bagTabShown = 'equipment';

/** The game menu, or the settings opened from it, is over the scene. */
function menuOpen() {
  return pane === 'menu' || pane === 'settings';
}

/** @param {Pane} name */
function togglePane(name) {
  pane = pane === name ? null : name;
  leftShop();
  hideTip();
  renderPane();
}

/** The barter window closed: the state forgets it (R18.2). */
function leftShop() {
  if (pane === 'shop' || !state?.shop) return;
  state = { ...state, shop: null };
  if (!castInProgress()) save(state);
}

function toggleBag() {
  bagOpen = !bagOpen;
  hideTip();
  renderPane();
}

/**
 * On a phone, a tap on the scene closes the panes the button row opened, the
 * bag too, and does nothing else (D162); a second tap acts. On a wide screen
 * there is room for both, so the tap acts with a pane open. The map covers
 * the scene; with the barter window open, the bag beside it stays too.
 * @returns {boolean} Whether the tap was spent closing.
 */
function closedByTap() {
  if (isWide() || pane === 'map' || pane === 'shop') return false;
  const closing = pane !== null;
  if (!closing && !bagOpen) return false;
  if (closing) pane = null;
  bagOpen = false;
  hideTip();
  renderPane();
  return true;
}

/** Escape closes a slot's list first (D164), then the pane over the scene, then the bag. */
function closePane() {
  if (flyoutKey) closeFlyout();
  else if (pane) pane = null;
  else if (bagOpen) bagOpen = false;
  else return;
  leftShop();
  hideTip();
  renderPane();
}
$('paneClose').setAttribute('aria-label', t('hud.close'));
$('paneClose').addEventListener('click', () => {
  pane = null;
  leftShop();
  hideTip();
  renderPane();
});
$('bagClose').setAttribute('aria-label', t('hud.close'));
$('bagClose').addEventListener('click', toggleBag);
// Dropped on the bag button, an equipped item goes back to the bags.
$('bag').dataset.drop = 'bag:pane';

/** The map, over the whole screen (12.1): the pane called map, shown on its own. */
const mapView = createMap($('mapPopup'), {
  onTravel: (location, spot) => {
    pane = null;
    renderPane();
    travelTo(location, spot);
  },
  onClose: () => {
    pane = null;
    renderPane();
  },
});

function renderPane() {
  if (pane !== 'player') flyoutKey = null;
  renderBag();
  const box = $('pane');
  box.hidden = !pane || !state || pane === 'map';
  if (pane === 'map' && state) mapView.show(state);
  else mapView.hide();
  box.classList.toggle('pane-center', menuOpen());
  for (const b of document.querySelectorAll('[data-pane]')) {
    const name = b.getAttribute('data-pane');
    b.setAttribute('aria-pressed', String(name === 'bag' ? bagOpen && Boolean(state) : name === pane));
  }
  if (!pane || !state || pane === 'map') return;
  // From before the strike while the dice roll (D202): the bucket's count changes as they land.
  const s = /** @type {GameState} */ (shown());
  const body = $('paneBody');
  // Another pane starts at its top, not where the last one was scrolled to.
  const fresh = body.dataset.shown !== pane;
  if (fresh) {
    body.dataset.shown = pane;
    queueMicrotask(() => (body.scrollTop = 0));
  }
  if (pane === 'shop' && !s.shop) {
    pane = null;
    box.hidden = true;
    return;
  }
  $('paneTitle').textContent =
    pane === 'player' ? s.character.name : pane === 'shop' ? t(content.vendors[/** @type {string} */ (s.shop)].name) : pane === 'dev' || pane === 'settings' ? t(`menu.${pane}`) : t(`hud.${pane}`);
  switch (pane) {
    case 'player':
      body.replaceChildren(...playerPane(s, valuesFor(s, extraSources()).flat, learnPerk));
      if (flyoutKey) showFlyout(s);
      break;
    case 'journal':
      body.replaceChildren(...journalPane(s, completionShown(s, valuesFor(s, extraSources()))));
      break;
    case 'bucket':
      body.replaceChildren(...bucketPane(s, valuesFor(s, extraSources()).flat.bucketSize));
      break;
    case 'shop':
      body.replaceChildren(
        ...shopPane(s, /** @type {string} */ (s.shop), {
          trade: (offer) => changeState(trade(/** @type {GameState} */ (state), /** @type {string} */ (s.shop), offer)),
          stew: (i) => changeState(addToStew(/** @type {GameState} */ (state), i)),
          unstew: (i) => changeState(takeFromStew(/** @type {GameState} */ (state), i)),
          eat: () => changeState(eatStew(/** @type {GameState} */ (state))),
          toTank: (i) => toTankWarned(i),
          fromTank: (i) => changeState(fromAquarium(/** @type {GameState} */ (state), i)),
          feed: () => changeState(feedTank(/** @type {GameState} */ (state))),
        }),
      );
      break;
    case 'menu':
      body.replaceChildren(
        ...menuPane({ onMainMenu: toTitle, onSettings: () => togglePane('settings'), onDev: bench ? () => togglePane('dev') : null, onExport: exportSave }),
      );
      break;
    case 'settings':
      // Built once when opened; a cast ending mustn't replace a slider being dragged.
      if (!fresh && body.hasChildNodes()) break;
      body.replaceChildren(
        ...settingsPane(settings, (change) => {
          settings = { ...settings, ...change };
          saveSettings(storage, settings);
          applySettings(settings);
          audio.setVolume(settings.sound);
          // The inputs already show the change: rebuilding them would take
          // the keyboard off the slider after one step.
        }, showDice(settings, reducedMotion.matches)),
      );
      break;
    case 'dev':
      // Put back only if it isn't there, so a field being typed in keeps focus.
      if (body.firstChild !== benchRoot) body.replaceChildren(benchRoot);
      bench?.refresh();
      break;
  }
}

function renderBag() {
  const box = $('bagPane');
  box.hidden = !bagOpen || !state;
  if (box.hidden || !state) return;
  $('bagTitle').textContent = t('hud.bag');
  $('bagBody').replaceChildren(
    ...bagPane(/** @type {GameState} */ (shown()), bagTabShown, (tab) => {
      bagTabShown = tab;
      hideTip();
      renderBag();
    }),
  );
}

/**
 * Going to another spot from the map pane (D101): only between casts, as
 * with equipment, so a cast keeps its checkpoint (D74).
 * @param {string} location
 * @param {string} spot
 */
function travelTo(location, spot) {
  if (!state) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  if (lineOut()) {
    showError($('errors'), t('error.busyTravel'));
    return;
  }
  if (state.dive || state.jump) {
    showError($('errors'), t('error.busyDive'));
    return;
  }
  const out = travel(state, location, spot);
  if (out.error) showError($('errors'), t(`error.${out.error}`));
  if (out.state === state) return;
  // A barter window stays with its vendor (R18.2).
  state = out.state.shop ? { ...out.state, shop: null } : out.state;
  if (pane === 'shop') pane = null;
  const where = content.locations[location].spots.find((/** @type {{ id: string }} */ s) => s.id === spot);
  log.add(t('log.travel', { spot: t(where.name) }));
  logEvents(out.events);
  save(state);
  render();
  promptPlayer();
}

/**
 * A Tiny fish from the bucket onto the hook (R13.4, D41): only between casts,
 * as with equipment.
 * @param {number} index  Into the bucket.
 */
function hookFromBucket(index) {
  if (!state) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const out = hookFish(state, index);
  if (out.fish) log.add(tParts('log.hooked', { fish: fishLink(out.fish) }));
  changeItems(out);
}

// ---------- Moving items: drag and drop, right-click (R8.1, R8.7; D83) ----------

/**
 * Takes what an equipment move returned: an error in red, or the new state,
 * saved. Only between casts, so a cast keeps its checkpoint (D74).
 * @param {{ state: GameState, error?: string }} out
 */
function changeItems(out) {
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  if (out.error) showError($('errors'), t(`error.${out.error}`));
  if (out.state === state) return;
  state = out.state;
  save(state);
  hideTip();
  render();
}

/** @param {string} where  "bag:3", "bag:end", "bag:pane" or "equip:rod". */
const parseSpot = (where) => {
  const [kind, key] = where.split(':');
  return { kind, key, index: kind === 'bag' && /^\d+$/.test(key) ? Number(key) : null };
};

/**
 * @param {string} fromSpot
 * @param {string} toSpot
 */
function moveItem(fromSpot, toSpot) {
  if (!state || fromSpot === toSpot) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const from = parseSpot(fromSpot);
  const to = parseSpot(toSpot);
  if (from.kind === 'bag' && from.index !== null) {
    if (to.kind === 'equip') changeItems(equip(state, from.index, to.key));
    // Onto the bag's background: it stays where it was.
    else if (to.key !== 'pane') changeItems(moveInBags(state, from.index, to.index));
  } else if (from.kind === 'equip') {
    const stack = state.equipped[from.key];
    if (to.kind === 'equip') changeItems(moveEquipped(state, from.key, to.key));
    else {
      // Show the tab it lands in.
      if (stack) bagTabShown = bagTab(stack.id);
      changeItems(unequip(state, from.key, to.index));
    }
  }
}

setupDrag({
  onDrop: moveItem,
  onUse: quickMove,
  // While dragging, the slots it fits light up.
  targetsFor: (fromSpot) => {
    if (!state) return [];
    const from = parseSpot(fromSpot);
    const id = from.kind === 'bag' ? state.bags[from.index ?? -1]?.id : state.equipped[from.key]?.id;
    if (!id) return [];
    return EQUIPMENT_SLOTS.filter((s) => fits(id, s.key) && s.key !== from.key).map((s) => `equip:${s.key}`);
  },
});

/** The reading window (13.8, D202): a page from the bags, WoW's book frame. */
const book = createBook(/** @type {HTMLDialogElement} */ ($('book')));

/**
 * A right-click, or a long press on a phone (drag.js, D163): a bag item into
 * its slot, an equipped item back to the bags, a page read, as WoW's.
 * @param {string} from  The slot's data-drag: "bag:3" / "equip:rod".
 */
function quickMove(from) {
  if (!state) return;
  const spotFrom = parseSpot(from);
  const reading = spotFrom.kind === 'bag' && spotFrom.index !== null ? state.bags[spotFrom.index]?.id : null;
  // A page is read (13.8, D202), even with the line out: reading changes nothing.
  if (reading && content.items[reading]?.page) {
    hideTip();
    const item = content.items[reading];
    book.open(t(item.name), rarityColour(item.rarity), t(item.page));
    return;
  }
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  const spot = parseSpot(from);
  const id = spot.kind === 'bag' && spot.index !== null ? state.bags[spot.index]?.id : null;
  // A potion is drunk (R18.8); anything else goes into its slot.
  if (id && content.items[id]?.use) changeState(useItem(state, id));
  else if (spot.kind === 'bag' && spot.index !== null) changeItems(quickEquip(state, spot.index));
  else if (spot.kind === 'equip') {
    const stack = state.equipped[spot.key];
    if (stack) bagTabShown = bagTab(stack.id);
    changeItems(unequip(state, spot.key));
  }
}

// ---------- A slot's list, as WoW's flyout (T.3, D164) ----------

/**
 * Draws the open slot's list beside its slot on the paper doll, over the
 * stats: to the right of the left column, to the left of the right one.
 * @param {GameState} s
 */
function showFlyout(s) {
  const doll = document.getElementById('doll');
  const at = /** @type {HTMLElement | null} */ (doll?.querySelector(`[data-slot="${flyoutKey}"]`) ?? null);
  if (!doll || !at || !flyoutKey) {
    flyoutKey = null;
    return;
  }
  doll.querySelector('.flyout')?.remove();
  const box = slotFlyout(s, flyoutKey, (index) => pickFor(/** @type {string} */ (flyoutKey), index));
  const gap = 4;
  box.style.top = `${at.offsetTop}px`;
  // Between the two columns, so the other column's slots stay in sight; it scrolls sideways.
  box.style.maxWidth = `${doll.clientWidth - 2 * (at.offsetWidth + gap)}px`;
  if (at.offsetLeft < doll.clientWidth / 2) box.style.left = `${at.offsetLeft + at.offsetWidth + gap}px`;
  else box.style.right = `${doll.clientWidth - at.offsetLeft + gap}px`;
  doll.append(box);
}

function closeFlyout() {
  flyoutKey = null;
  document.querySelector('.flyout')?.remove();
}

/**
 * An item picked from a slot's list: equipped as anywhere else, never with
 * the line out (D83).
 * @param {string} key  The slot.
 * @param {number} index  Into the bags.
 */
function pickFor(key, index) {
  if (!state) return;
  if (lineOut()) {
    showError($('errors'), t('error.busy'));
    return;
  }
  closeFlyout();
  changeItems(equip(state, index, key));
}

// A tap or a left click on a slot on the paper doll opens its list, or closes
// it again. A long press or a right-click is the quick move (D163): it fires
// no click. The slot's own tooltip shows as before (bindTip).
$('paneBody').addEventListener('click', (e) => {
  const at = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest?.('#doll [data-slot]'));
  if (!at || pane !== 'player' || !state) return;
  const key = /** @type {string} */ (at.dataset.slot);
  if (flyoutKey === key) {
    closeFlyout();
    return;
  }
  flyoutKey = key;
  showFlyout(state);
});

// A press anywhere but the list and its own slot closes the list.
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!flyoutKey) return;
    const target = /** @type {Element} */ (e.target);
    if (target.closest?.('.flyout') || target.closest?.(`#doll [data-slot="${flyoutKey}"]`)) return;
    closeFlyout();
  },
  true,
);

// ---------- Drawing it all ----------

function render() {
  // The fish under the surface here, stocked or topped up if it's time (D139):
  // between casts, so the save mid-cast stays the checkpoint (D74).
  if (state && !lineOut() && !state.dive && !state.jump && poolDue(state)) {
    state = tended(state);
    save(state);
  }
  if (looking && (!state || looking.where !== poolKey(state))) looking = null;
  document.body.dataset.phase = cast.phase;
  document.body.dataset.place = state?.minigame ? 'minigame' : state && content.locations[state.location]?.town ? 'town' : state?.dive ? 'dive' : state?.jump ? 'jump' : looking ? 'look' : 'water';
  scene.setMinigame(state?.minigame ? { game: state.minigame.game, species: state.minigame.species } : null);
  $('status').textContent = state && content.locations[state.location]?.town ? t('status.town') : t(pausing() ? 'status.pause' : `status.${cast.phase}`);
  // The title screen hides the button row and the log: only the water (D134).
  document.body.toggleAttribute('data-title', !state);
  if (!state) {
    chatterClocks.clear();
    chatterLayer.clear();
    // The bars draw over the scene, not in the HUD the title hides: emptied, or the last game's
    // buttons and buffs stay over the title's water (13.23).
    buffBar.update([]);
    actionBar.update([]);
    titleView ??= titleScene();
    scene.setView(titleView);
    renderPane();
    return;
  }
  titleView = null;
  conditions = conditionBuffs(state, valuesFor(state, extraSources()).flat.warmth);
  buffBar.update(shownBuffs());
  renderActions();
  viewHotspots = [];
  scene.setView(viewFor(state));
  // A fishing spot's own hotspots, over its painting (8.20); the town's views draw their own.
  scene.setHotspots(!content.locations[state.location]?.town && !state.dive && !state.jump && !looking ? hotspotsHere(state).map(viewHotspot) : []);
  scene.setFeatures([
    ...state.features.map((f) => ({ ...f, kind: content.features[f.id].kind, species: content.features[f.id].fish?.[0]?.id })),
    // Class fish (D114): a big fish with its class's aura.
    ...championsHere(state).map((c) => ({ id: `champion-${c.class}`, kind: 'champion', aura: championClass(c.class).aura, species: c.fish.species, x: c.x, y: c.y, uses: 1, born: c.born })),
  ]);
  scene.setPoolFish(poolShadows(state));
  // Chatter (8.23, D199): who can speak in this view; one new starts its clock, one gone takes its line along.
  seeSpeakers(chatterClocks, looking || state.dive || state.jump || state.minigame ? [] : speakersHere(state, viewHotspots), performance.now());
  chatterLayer.draw(chatterClocks);
  // The bobber slot is cosmetic: it only changes how the bobber looks (D83).
  const bobber = state.equipped.bobber;
  scene.setBobber(bobber ? (content.items[bobber.id]?.bobber ?? null) : null);
  const now = clock(state.time);
  // The spot's placeholder look until it's painted (4.2). The page notes which
  // it painted, for tools/verify.mjs: the scene moves, so pictures can't be compared.
  const look = content.locations[state.location].spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot)?.look ?? null;
  scene.setSpot(look);
  document.body.dataset.spotLook = JSON.stringify(look);
  // The wind's direction rides beside the weather's strength (D176).
  // The green sun or the blood moon, when the dice brought one (D211), is the sky the art sheet sets by hand.
  const sky = omenNow(state);
  const weather = { ...state.weather, windFrom: windFrom(state.wind), windKind: windKind(state.wind), ...(sky ? { sky } : {}) };
  scene.setWorld({ hour: now.hour, minute: now.minute, season: now.season, sun: now.sun, weather, time: state.time, fullMoonAt: state.fullMoonAt });
  renderHud();
  // A perk to choose: the character button glows, as WoW's does for a talent
  // point, without stopping the game (D96).
  const owed = owedLevels(/** @type {GameState} */ (shown())).length > 0;
  $('player').classList.toggle('badge', owed);
  $('player').setAttribute('aria-label', owed ? `${t('hud.player')}: ${t('hud.perkOwed')}` : t('hud.player'));
  renderPane();
}

/**
 * The player learns a perk from the character pane (D96).
 * @param {string} id
 */
function learnPerk(id) {
  if (!state) return;
  // The pane drew the state from before the strike while the dice rolled (D202): they end now (R7.6).
  finishDice();
  const next = takePerk(state, id);
  if (next === state) return;
  state = next;
  // Mid-cast the checkpoint stays the save (D74); the perk is saved when the
  // cast ends, and a reload before then only offers the choice again.
  if (!castInProgress()) save(state);
  logEvents([{ type: 'perk', perk: id }]);
  render();
}

// ---------- The town, the dive, barter, a fish's options (R17-R21, D123) ----------

/**
 * The town's places as buildings, placeholders until CR-5: where each stands
 * in the play area, its size and colours. The room is inside the inn.
 * @type {Record<string, { x: number, w: number, h: number, colour: string, roof: string }>}
 */
const BUILDINGS = {
  inn: { x: 24, w: 84, h: 64, colour: '#b07a4a', roof: '#7a3b2e' },
  alchemist: { x: 152, w: 60, h: 52, colour: '#7a6a9a', roof: '#3e3560' },
};

/** How many of the spot's pool swim by the fish Jump In is after (D218): the rest stay out of sight. @knob */
const JUMP_SWIMMERS = 5;

/** The dive's fish on screen, by their place among the swimmers: index into state.dive.fish. */
/** @type {number[]} */
let diveMap = [];
/** When the dive's breath runs out (performance.now()). */
let diveEndsAt = 0;
/**
 * The fish struck at in the dive whose dice are still out (R20.3): one caught
 * swims on until they go.
 * @type {Set<number>}
 */
let diveStruck = new Set();

/**
 * The wizard's look under the water (D139), while it lasts: where, and the
 * pool's fish as they were seen. The page's own, never saved: a reload is back
 * on the bank.
 * @type {{ where: string, fish: { key: string, species: string, size: number, look: 'own' | 'shadow' }[] } | null}
 */
let looking = null;

/**
 * The pool's fish as shadows under the surface (D139, R20.2): each in its own
 * patch of the spot's water, placed by its key, so it stays put between
 * redraws and no dice are spent on it.
 * @param {GameState} s
 */
function poolShadows(s) {
  // Which fish show, and where, is the engine's (D156): a cast that lands on one is after that fish. Each keeps
  // its number, so a fish that drifts, or lunges at another, swims there instead of jumping (D157).
  return shadowsOf(s).map((f) => {
    const cx = f.x ?? 0;
    const cy = f.y ?? 0;
    return { key: `pool-${poolKey(s)}-${f.n}`, species: f.species, box: { x0: cx - 16, y0: cy - 4, x1: cx + 16, y1: cy + 4 } };
  });
}

/**
 * What the scene shows in the water's place (R17.1, R17.5, R20.3).
 * @param {GameState} s
 * @returns {import('./scene/views.js').View | null}
 */
function viewFor(s) {
  // Which painted spot's picture under the water shows (D159), for tools/verify.mjs.
  document.body.dataset.under = '';
  document.body.dataset.hotspots = '{}';
  if (looking && !s.dive && !s.jump) {
    // Only the weed that grows at this spot (the owner, D139): the plants in its own lists.
    const loc = content.locations[s.location];
    const spot = loc.spots?.find((/** @type {{ id: string }} */ x) => x.id === s.spot);
    const here = new Set([...(loc.stuff ?? []), ...(spot?.stuff ?? [])].map((/** @type {{ id?: string }} */ e) => e.id));
    // A painted spot's own picture under the water, if it has one (D159).
    document.body.dataset.under = spot?.look?.painting ?? '';
    return { kind: 'look', fish: looking.fish, plants: PLANTS.filter((id) => here.has(id)), under: spot?.look?.painting };
  }
  if (s.dive) {
    diveMap = [];
    /** @type {{ key: string, species: string, size: number }[]} */
    const fish = [];
    s.dive.fish.forEach((f, i) => {
      // A fish caught is gone once its dice are.
      if (f.struck && f.caught && !diveStruck.has(i)) return;
      diveMap.push(i);
      fish.push({ key: `dive-${i}`, species: f.fish.species, size: f.fish.size });
    });
    const spot = content.locations[s.location]?.spots?.find((/** @type {{ id: string }} */ x) => x.id === s.spot);
    document.body.dataset.under = spot?.look?.painting ?? '';
    return { kind: 'dive', fish, under: spot?.look?.painting };
  }
  if (s.jump) {
    // Jump In (D218): the fish that got away first, the target's, and the spot's pool swimming by it.
    const spot = content.locations[s.location]?.spots?.find((/** @type {{ id: string }} */ x) => x.id === s.spot);
    document.body.dataset.under = spot?.look?.painting ?? '';
    const pool = (s.escaped[poolKey(s)] ?? []).slice(0, JUMP_SWIMMERS);
    return {
      kind: 'jump',
      fish: [
        { key: 'jump-escapee', species: s.jump.fish.species, size: s.jump.fish.size },
        ...pool.map((f, i) => ({ key: `jump-${f.n ?? `i${i}`}`, species: f.species, size: f.size })),
      ],
      under: spot?.look?.painting,
    };
  }
  if (!content.locations[s.location]?.town) {
    // A fishing spot's own hotspots (8.20, the sewers' ladder): drawn by the scene over its painting.
    viewHotspots = hotspotsHere(s);
    noteHotspots(viewHotspots);
    return null;
  }
  if (s.spot === 'room') {
    // Keyed by the fish, not by its place in the list, so taking one out leaves the others swimming on;
    // twins are told apart by a count.
    /** @type {Record<string, number>} */
    const twins = {};
    const tankKey = (/** @type {import('./engine/fish.js').FishInstance} */ f) => {
      const id = `${f.species}-${f.size}-${f.condition ?? 1}`;
      twins[id] = (twins[id] ?? 0) + 1;
      return `tank-${id}-${twins[id]}`;
    };
    return { kind: 'room', tank: hasPerk(s, 'aquarium') ? (s.aquarium ?? []).map((f) => ({ key: tankKey(f), species: f.species, size: f.size })) : null };
  }
  const part = clock(s.time).partOfDay;
  const night = part === 'night' || part === 'evening';
  // Hotspots (8.19, D194): an inside's own, or the street's; where the tappable ones are, for tools/verify.mjs.
  const here = hotspotsHere(s);
  viewHotspots = here;
  noteHotspots(here);
  const hotspots = here.map(viewHotspot);
  if (insideHere(s)) return { kind: 'inside', hotspots, night };
  const buildings = Object.entries(BUILDINGS)
    .filter(([id]) => spotKnown(s, s.location, id) && spotInDemo(s.location, id))
    .map(([id, b]) => ({ id, ...b }));
  return { kind: 'town', buildings, here: s.spot, night, hotspots };
}

/**
 * Where the tappable hotspots are on the page, for tools/verify.mjs.
 * @param {import('./engine/hotspots.js').Hotspot[]} here
 */
function noteHotspots(here) {
  document.body.dataset.hotspots = JSON.stringify(
    Object.fromEntries(here.filter(tappable).map((h) => [h.id, scene.toClient({ x: h.x + h.w / 2, y: h.y + h.h / 2 })])),
  );
}

/**
 * A hotspot as the view draws it (D194): its box and placeholder shape, and a
 * figure's townsperson's colours (D187).
 * @param {import('./engine/hotspots.js').Hotspot} h
 * @returns {import('./scene/views.js').ViewHotspot}
 */
function viewHotspot(h) {
  const look = h.person && content.people[h.person] ? faceColours(townsperson(h.person)) : null;
  return {
    id: h.id,
    x: h.x,
    y: h.y,
    w: h.w,
    h: h.h,
    shape: h.shape ?? 'rect',
    colour: h.colour,
    ...(look ? { skin: look.skin, hair: look.hair, clothes: look.clothes } : {}),
  };
}

/**
 * A tap or click in a view: a hotspot is tapped (D194); a building is gone to
 * (or its dialogue opened again, if the player is there); a fish in the dive
 * is struck at.
 * @param {{ x: number, y: number }} point  In the play area's pixels (scene.toScene).
 */
function actInView(point) {
  if (!state) return;
  const hit = scene.viewHit(point);
  if (state.dive) {
    if (hit?.kind === 'fish') strikeInDive(diveMap[hit.index]);
    return;
  }
  if (state.jump) {
    if (hit?.kind === 'target') landFromJump();
    return;
  }
  const spot = hotspotAt(state, point);
  if (spot) tapSpot(spot.id);
  else if (hit?.kind === 'building') visit(hit.id);
  else if (state.spot === 'room') visit('room');
}

/**
 * A hotspot tapped (8.19, D194): its event opens, or the player walks where it
 * goes (the inn's door), as a building takes them.
 * @param {string} id
 */
function tapSpot(id) {
  if (!state || state.event) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  const out = tapHotspot(state, id);
  if (out.go) {
    state = out.state;
    travelTo(state.location, out.go);
    return;
  }
  if (out.state === state) return;
  state = out.state;
  logEvents(out.events);
  save(state);
  render();
  promptPlayer();
}

/**
 * Goes to a place in town, or, already there, opens its dialogue again.
 * @param {string} spot
 */
function visit(spot) {
  if (!state || state.event) return;
  if (state.spot !== spot) {
    travelTo(state.location, spot);
    return;
  }
  const next = structuredClone(state);
  if (!arrive(next).length) return;
  state = next;
  save(state);
  render();
  promptPlayer();
}

/**
 * Strikes at a fish in the dive: the desk's d20s are thrown to it (D99), the
 * player's to land under it and the fish's over it, as above water (D202), the
 * losing one greyed as they land (D208); the log, the bucket and the rest wait
 * for them to land, as a cast's do.
 * @param {number} index  Into state.dive.fish.
 */
function strikeInDive(index) {
  if (!state?.dive || index === undefined) return;
  // The last strike's dice give way to this one's (R7.6).
  finishDice();
  // The rest of its shoal bolt (D151): the swimmer is its place among those shown.
  const place = diveMap.indexOf(index);
  const at = place >= 0 ? scene.viewFishAt(place) : null;
  if (place >= 0) scene.viewScatter(place);
  const before = state;
  const out = diveStrike(state, index);
  if (out.state === state) return;
  state = out.state;
  const f = /** @type {import('./engine/dive.js').DiveFish} */ (state.dive?.fish[index]);
  const reveal = () => {
    logEvents(out.events);
    if (out.events.some((e) => e.type === 'dive-caught')) audio.play('catch');
  };
  const after = () => {
    diveStruck.delete(index);
    render();
    promptPlayer();
  };
  // Mid-cast the checkpoint stays the save (D74); no line goes out under a dive, but should one be out, it holds.
  if (!castInProgress()) save(state);
  if (!at || !showDice(settings, reducedMotion.matches)) {
    audio.play('dice');
    reveal();
    render();
    promptPlayer();
    return;
  }
  diveStruck.add(index);
  heldState = before;
  render();
  // Clear of the fish, and inside the play area.
  const y = (/** @type {number} */ v) => Math.round(Math.min(256 - DIE_RADIUS - 2, Math.max(DIE_RADIUS + 2, v)));
  const x = Math.round(Math.min(256 - DIE_RADIUS - 2, Math.max(DIE_RADIUS + 2, at.x)));
  // The losing die greys as it lands (D208): `kept` is whose roll won, not whether the fish went in the bucket.
  const won = diveRollWon(f);
  const thrown = scene.rollDiceAt(
    [
      { value: f.playerRoll, kept: won, crit: f.playerRoll === 20 },
      { value: f.fishRoll, kept: !won, crit: f.fishRoll === 20, fish: true },
    ],
    performance.now(),
    { x, y: y(at.y + at.h / 2 + DIE_RADIUS + 2) },
    { x, y: y(at.y - at.h / 2 - DIE_RADIUS - 2) },
  );
  showThrow(thrown, 1, { total: f.playerTotal, crit: f.playerRoll === 20 }, f.required, reveal, after);
}

/**
 * The dive, each frame: the breath counts down, and at the end the player
 * comes up.
 * @param {number} now
 */
function updateDive(now) {
  if (!state?.dive) return;
  const timer = $('diveTimer');
  timer.hidden = false;
  timer.textContent = t('dive.time', { seconds: Math.max(0, Math.ceil((diveEndsAt - now) / 1000)) });
  // Where the fish are on the page, for tools/verify.mjs to tap one.
  document.body.dataset.diveFish = JSON.stringify(
    diveMap.map((_, i) => {
      const at = scene.viewFishAt(i);
      return at ? scene.toClient(at) : null;
    }),
  );
  if (now >= diveEndsAt && !state.pendingCatch) finishDive();
}

/** Up for air: the dive ends. */
function finishDive() {
  if (!state?.dive) return;
  // The last strike's dice land first: their lines belong before coming up.
  finishDice();
  diveStruck.clear();
  delete document.body.dataset.diveFish;
  $('diveTimer').hidden = true;
  const out = endDive(state);
  state = out.state;
  logEvents(out.events);
  if (!castInProgress()) save(state);
  render();
}

/**
 * Jump In, each frame (D218): where the target is on the page and whether it has locked on, for tools/verify.mjs
 * to click it.
 */
function updateJump() {
  const at = scene.viewFishAt(0);
  document.body.dataset.jump = at ? JSON.stringify(scene.toClient(at)) : '';
  document.body.toggleAttribute('data-jump-locked', scene.viewTargetLocked());
}

/** Jump In's target clicked (D218): the fish in the bucket, or waiting on a full one, and back to the shore. */
function landFromJump() {
  if (!state?.jump) return;
  const out = landJump(state);
  if (out.state === state) return;
  state = out.state;
  delete document.body.dataset.jump;
  document.body.removeAttribute('data-jump-locked');
  logEvents(out.events);
  audio.play('catch');
  if (!castInProgress()) save(state);
  render();
  promptPlayer();
}

// ---------- Minigames (14.1) ----------

/** The run of the minigame under way, as the page plays it; null before the first frame. */
/** @type {import('./engine/minigames.js').SwimRun | null} */
let swimRun = null;
/** fish-bombs' run (14.3), the same way. */
/** @type {import('./engine/minigames.js').BombRun | null} */
let bombRun = null;
/** The last of its effects the page has shown the floating words for. */
let bombSeen = 0;
/** fish-race's run (14.4), the same way, and the last of its effects shown. */
/** @type {import('./engine/fish-race.js').RaceRun | null} */
let raceRun = null;
let raceSeen = 0;
/** The last frame's time (performance.now()), for the time gone by. */
let swimAt = 0;
/** When the end of a run stops showing and the event goes on: 0 until it's over. */
let minigameDoneAt = 0;
/** Counts runs forgotten (resetMinigamePage): words timed to land later skip a run that's gone. */
let minigameRun = 0;
/** How long a run's end stays on screen, won or lost, before the event goes on. @knob */
const MINIGAME_HOLD_MS = 900;
/** The longest step the physics take at once, seconds: a slow frame is played in pieces, not skipped through. */
const SWIM_STEP = 1 / 120;

/**
 * A tap, a click or Space: in fish-swim the fish kicks upwards; in fish-bombs
 * a tap throws a fish back (a key only starts it). The first time starts the run.
 * @param {{ x: number, y: number } | null} point  In the play area's pixels.
 */
function kickMinigame(point) {
  const game = state?.minigame;
  if (!game || minigameDoneAt) return;
  if (game.game === 'fish-bombs') {
    bombRun ??= bombStart(game.seed ?? 1, scene.horizon());
    if (point || !bombRun.started) bombRun = bombTap(bombRun, point ?? { x: -999, y: -999 });
    return;
  }
  // fish-race (14.4): the first press starts the countdown; then held is swimming fast, until let go.
  if (game.game === 'fish-race') {
    raceRun ??= raceStart(game.seed ?? 1, scene.edges(), raceSetup(game));
    raceRun = raceTap(raceRun, point);
    return;
  }
  swimRun = swimKick(swimRun ?? swimStart());
}

/** A press let go: in fish-race (14.4) the fish slows. Nothing in the other games. */
function releaseMinigame() {
  if (raceRun && state?.minigame?.game === 'fish-race') raceRun = raceRelease(raceRun);
}

/**
 * What the game sets for a race (14.4, D234): the event's own (`play:`'s words), the spot, the fish, the weather
 * now and the player's "Guided minigames" option.
 * @param {import('./engine/minigames.js').Minigame} game
 */
function raceSetup(game) {
  if (!state) return {};
  return {
    spot: state.spot,
    fish: game.species ?? 'roach',
    ...(game.setup ?? {}),
    guide: Boolean(settings.guided),
    weather: { wind: state.weather.wind, windFrom: windFrom(state.wind), windKind: windKind(state.wind), water: state.water },
  };
}

/**
 * The minigame, each frame: the physics move on by the time gone by, the
 * scene draws it, and once it's over the event goes on.
 * @param {number} now
 */
function updateMinigame(now) {
  const game = state?.minigame;
  if (!game) return;
  if (game.game === 'fish-bombs') {
    updateBombs(now, game);
    return;
  }
  if (game.game === 'fish-race') {
    updateRace(now, game);
    return;
  }
  swimRun ??= swimStart();
  // A tab left in the background doesn't play on by itself: at most a tenth of a second a frame.
  let left = swimAt ? Math.min(0.1, (now - swimAt) / 1000) : 0;
  swimAt = now;
  while (left > 0 && !swimRun.over) {
    swimRun = swimStep(swimRun, game.gaps, Math.min(left, SWIM_STEP));
    left -= SWIM_STEP;
  }
  scene.drawSwim(swimRun, game.gaps, now);
  const hint = $('minigameHint');
  hint.hidden = swimRun.started;
  hint.textContent = t(`minigame.${game.game}.hint`);
  // How it's going, for tools/verify.mjs.
  document.body.dataset.minigame = swimRun.over ?? (swimRun.started ? 'playing' : 'waiting');
  if (!swimRun.over) return;
  if (!minigameDoneAt) minigameDoneAt = now + MINIGAME_HOLD_MS;
  else if (now >= minigameDoneAt) endMinigame(swimRun.over === 'won');
}

/**
 * fish-bombs, each frame (14.3): as fish-swim, and the toss-back rolls shown
 * as they happen: the d20 needed floats up, then the die (with the show dice
 * setting, D99) and the number with Hit! or Missed.
 * @param {number} now
 * @param {import('./engine/minigames.js').Minigame} game
 */
function updateBombs(now, game) {
  bombRun ??= bombStart(game.seed ?? 1, scene.horizon());
  let left = swimAt ? Math.min(0.1, (now - swimAt) / 1000) : 0;
  swimAt = now;
  const edges = scene.edges();
  while (left > 0 && !bombRun.over) {
    bombRun = bombStep(bombRun, Math.min(left, SWIM_STEP), edges);
    left -= SWIM_STEP;
  }
  scene.drawBombs(bombRun);
  for (const e of bombRun.fx) {
    if (e.id <= bombSeen) continue;
    bombSeen = e.id;
    showBombFx(e);
  }
  const hint = $('minigameHint');
  hint.hidden = bombRun.started;
  hint.textContent = t(`minigame.${game.game}.hint`);
  // How it's going, for tools/verify.mjs: the hearts, and where the fish coming in are on the page.
  document.body.dataset.minigame = bombRun.over ?? (bombRun.started ? 'playing' : 'waiting');
  document.body.dataset.hearts = `${bombRun.hearts.devil}-${bombRun.hearts.player}`;
  document.body.dataset.bombFish = JSON.stringify(bombRun.fish.filter((f) => !f.back).map((f) => ({ ...scene.toClient(f), red: f.red, y0: f.y })));
  if (!bombRun.over) return;
  if (!minigameDoneAt) minigameDoneAt = now + MINIGAME_HOLD_MS;
  else if (now >= minigameDoneAt) endMinigame(bombRun.over === 'won');
}

/**
 * fish-race, each frame (14.4): as fish-bombs, its words shown as they happen, the view drawn whole.
 * @param {number} now
 * @param {import('./engine/minigames.js').Minigame} game
 */
function updateRace(now, game) {
  raceRun ??= raceStart(game.seed ?? 1, scene.edges(), raceSetup(game));
  let left = swimAt ? Math.min(0.1, (now - swimAt) / 1000) : 0;
  swimAt = now;
  const edges = scene.edges();
  while (left > 0 && !raceRun.over) {
    raceRun = raceStep(raceRun, Math.min(left, SWIM_STEP), edges);
    left -= SWIM_STEP;
  }
  scene.drawRace(raceRun);
  for (const e of raceRun.fx) {
    if (e.id <= raceSeen) continue;
    raceSeen = e.id;
    showRaceFx(e);
  }
  const hint = $('minigameHint');
  hint.hidden = raceRun.started;
  hint.textContent = t(`minigame.${game.game}.hint`);
  // How it's going, for tools/verify.mjs: waiting, the countdown, racing, then won or lost; and how far along.
  document.body.dataset.minigame = raceRun.over ?? (raceRun.racing ? 'playing' : raceRun.started ? 'countdown' : 'waiting');
  const course = raceCourse(raceRun);
  const total = course.loop ? raceRun.laps * course.length : course.finish * course.pt;
  document.body.dataset.race = JSON.stringify({ me: Math.round((raceRun.me.prog / total) * 100), rival: Math.round((raceRun.rival.prog / total) * 100), held: raceRun.held });
  if (!raceRun.over) return;
  if (!minigameDoneAt) minigameDoneAt = now + MINIGAME_HOLD_MS;
  else if (now >= minigameDoneAt) endMinigame(raceRun.over === 'won');
}

/**
 * What a moment of the race says over the scene, as floating words (the prototype's `speak`): the countdown big, in
 * chatter's style; a lap, a bump, a vent, being eaten. Only looks: the run has decided all of it.
 * @param {{ kind: string, x: number, y: number, n?: number, lap?: number, last?: boolean, thing?: string, fish?: string }} e
 */
function showRaceFx(e) {
  const scale = scene.pixelScale();
  const R = 'minigame.fish-race.';
  // The prototype stands its words' foot at (x, y): the floater lifts its own by 24 scene pixels.
  const at = scene.toClient({ x: e.x, y: e.y + 24 });
  if (e.kind === 'count' || e.kind === 'go') {
    floatText({ text: e.kind === 'go' ? t(R + 'go') : t(R + 'count', { n: e.n ?? 0 }), tone: 'chatter', at: scene.toClient(e), scale, big: true });
    return;
  }
  let text = '';
  let tone = /** @type {'fast' | 'bad' | 'early'} */ ('fast');
  if (e.kind === 'lap') text = e.last ? t(R + 'lastLap') : t(R + 'lap', { n: (e.lap ?? 0) + 1 });
  else if (e.kind === 'vent') text = t(R + 'vent');
  else if (e.kind === 'bonk') {
    text = t(e.thing === 'eel' ? R + 'bite' : R + 'bonk', { thing: raceThing(e.thing ?? '') });
    tone = 'bad';
  } else if (e.kind === 'eaten') {
    text = t(R + 'eaten', { fish: withArticle(t(`fish.${e.fish}.name`)) });
    tone = 'early';
  }
  if (e.kind === 'bonk' || e.kind === 'eaten') audio.play('splash');
  if (text) floatText({ text, tone, at, scale });
}

/** What the fish bumped into, in words: an obstacle's or the bank's, or the eel's. @param {string} thing */
function raceThing(thing) {
  if (thing === 'eel') return withArticle(t('fish.mainland-eel.name'));
  return t(`minigame.fish-race.thing.${thing}`);
}

/** A fish's name with "A" or "An" before it, for the race's words. @param {string} name */
const withArticle = (name) => `${/^[aeiou]/i.test(name) ? 'An' : 'A'} ${name}`;

/**
 * What a moment of fish-bombs says over the scene: a toss-back roll, a red
 * fish armed, a bang. Only looks: the run has decided all of it (D4).
 * @param {import('./engine/minigames.js').BombFx} e
 */
function showBombFx(e) {
  const scale = scene.pixelScale();
  if (e.kind === 'armed') floatText({ text: t('minigame.fish-bombs.armed'), tone: 'wild', at: scene.toClient(e), scale });
  else if (e.kind === 'boom' || e.kind === 'splash') audio.play('splash');
  if (e.kind !== 'toss') return;
  document.body.dataset.bombTosses = String(Number(document.body.dataset.bombTosses ?? 0) + 1);
  const at = scene.toClient(e);
  floatText({ text: t('minigame.fish-bombs.need', { need: e.need ?? 20 }), tone: 'roll', at, scale });
  const run = minigameRun;
  const said = () => run === minigameRun && floatText({ text: t(e.hit ? 'minigame.fish-bombs.hit' : 'minigame.fish-bombs.missed', { value: e.value ?? 0 }), tone: e.hit ? 'ok' : 'bad', at, scale });
  audio.play('dice');
  if (!showDice(settings, reducedMotion.matches)) {
    setTimeout(said, 350);
    return;
  }
  // A small d20 over the scene, coming to rest on the roll beside where the fish was.
  const x = Math.round(Math.min(256 - DIE_RADIUS - 2, Math.max(DIE_RADIUS + 2, e.x)));
  const y = Math.round(Math.min(256 - DIE_RADIUS - 2, Math.max(DIE_RADIUS + 2, e.y - DIE_RADIUS - 6)));
  scene.rollDiceAt([{ value: e.value ?? 1, kept: Boolean(e.hit), crit: e.value === 20 }], performance.now(), { x, y }, { x, y });
  setTimeout(said, ROLL_MS);
}

/**
 * The minigame is over: the event goes on to its slide for a win or a loss.
 * @param {boolean} won
 */
function endMinigame(won) {
  if (!state?.minigame) return;
  const out = finishMinigame(state, won);
  state = out.state;
  resetMinigamePage();
  logEvents(out.events);
  save(state);
  render();
  promptPlayer();
}

/**
 * Forgets the page's part of a minigame: the run, its hold at the end, the
 * hint, its dice and words still to come. On its end, and on leaving the game
 * for the title, a new game or a loaded one, so a run never carries into the
 * next game (the code review, D210).
 */
function resetMinigamePage() {
  swimRun = null;
  bombRun = null;
  bombSeen = 0;
  raceRun = null;
  raceSeen = 0;
  swimAt = 0;
  minigameDoneAt = 0;
  minigameRun++;
  scene.clearDice();
  delete document.body.dataset.hearts;
  delete document.body.dataset.bombFish;
  delete document.body.dataset.minigame;
  delete document.body.dataset.race;
  $('minigameHint').hidden = true;
}

/**
 * Takes what a barter, stew or fish option returned: the new state, the
 * log, the save.
 * @param {{ state: GameState, events: GameEvent[] }} out
 */
function changeState(out) {
  if (!state) return;
  // An action ends the dice's show (R7.6): the panes drew the state from before the strike (D202).
  finishDice();
  // Refused, with a reason to tell (a full bucket): nothing else changes.
  if (out.state === state) return logEvents(out.events);
  state = out.state;
  logEvents(out.events);
  // In the pause after a missed splash too: reeling in changes nothing, and so saves nothing.
  if (!castInProgress()) save(state);
  hideTip();
  render();
  promptPlayer();
}

/**
 * A fish into the aquarium (R17.5), but first a warning if it would share the
 * tank with one that would eat it, or that it would eat (D152), as WoW asks
 * "are you sure".
 * @param {number} index  Into the bucket.
 * @param {{ x: number, y: number }} [at]  Where to ask; the middle of the pane if not given.
 */
function toTankWarned(index, at) {
  if (!state) return;
  const fish = state.bucket[index]?.fish;
  const danger = fish ? tankDanger(state, fish) : null;
  if (!danger) {
    changeState(toAquarium(state, index));
    return;
  }
  const box = $('pane').getBoundingClientRect();
  const where = at ?? { x: box.left + box.width / 2, y: box.top + box.height / 3 };
  const title = t('aquarium.warn', { eater: fishName(danger.eater), eaten: fishName(danger.eaten) });
  showMenu(where, title, 'var(--bad)', [
    { label: t('aquarium.anyway'), onClick: () => changeState(toAquarium(/** @type {GameState} */ (state), index)) },
    { label: t('aquarium.keepOut'), onClick: () => {} },
  ]);
}

/**
 * A fish's options (R21.1), at the pointer: Release, except in town; Hook as bait for
 * a Tiny fish; Eat with Sushi enjoyer; into the stew at the inn; into the
 * aquarium in the room.
 * @param {number} index  Into the bucket.
 * @param {{ x: number, y: number }} at
 */
function fishMenu(index, at) {
  if (!state) return;
  const stack = state.bucket[index];
  if (!stack) return;
  const s = state;
  /** @type {import('./ui/menu.js').MenuOption[]} */
  const options = [];
  if (!indoors(s)) options.push({ label: t('fishMenu.release'), onClick: () => changeState(letGo(/** @type {GameState} */ (state), index)) });
  if (isTiny(stack.fish)) options.push({ label: t('fishMenu.hook'), onClick: () => hookFromBucket(index) });
  if (hasPerk(s, 'sushi-enjoyer')) options.push({ label: t('fishMenu.eat'), onClick: () => changeState(eatFish(/** @type {GameState} */ (state), index)) });
  if (atStew(s)) options.push({ label: t('fishMenu.stew'), onClick: () => changeState(addToStew(/** @type {GameState} */ (state), index)) });
  if (atAquarium(s)) options.push({ label: t('fishMenu.aquarium'), onClick: () => toTankWarned(index, at) });
  options.push({ label: t('fishMenu.cancel'), onClick: () => {} });
  hideTip();
  showMenu(at, fishName(stack.fish), rarityColour(stack.fish.rarity), options);
}

// A fish in the bucket: right-click, or a long press on a phone. Android fires
// contextmenu for the long press, iOS may not, so a timer does too: whichever
// comes first opens the menu, once per press. A finger that moves further than
// drag.js's slop is a scroll; the tap that ends a long press isn't a tap on the
// fish (its tooltip would open over the menu).
{
  /** @type {{ node: HTMLElement, id: number, x: number, y: number, timer: number } | null} */
  let press = null;
  /** The menu opened from this press: its closing click is swallowed. */
  let held = false;
  /** @param {PointerEvent | MouseEvent} e */
  const fishAt = (e) => /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest?.('[data-fish]'));
  const endPress = () => {
    if (press) window.clearTimeout(press.timer);
    press = null;
  };
  /** @param {HTMLElement} node @param {{ x: number, y: number }} at */
  const open = (node, at) => {
    const touch = press !== null;
    endPress();
    held = touch;
    fishMenu(Number(node.dataset.fish), at);
  };
  document.addEventListener(
    'contextmenu',
    (e) => {
      const node = fishAt(e);
      if (!node) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (press) open(press.node, { x: press.x, y: press.y });
      else if (!held) open(node, { x: e.clientX, y: e.clientY });
    },
    true,
  );
  document.addEventListener('pointerdown', (e) => {
    held = false;
    endPress();
    const node = fishAt(e);
    if (!node || e.pointerType === 'mouse') return;
    const at = { x: e.clientX, y: e.clientY };
    press = { node, id: e.pointerId, ...at, timer: window.setTimeout(() => press && open(node, at), 600) };
  });
  document.addEventListener('pointermove', (e) => {
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) endPress();
  });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, endPress);
  document.addEventListener(
    'click',
    (e) => {
      if (!held || !fishAt(e)) return;
      held = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
}

// The pointer is a fish hook over water that can be fished, and over a fish
// in the dive (R20.4); a hand over a place in town.
const HOOK = [
  '......kk....',
  '.....kwwk...',
  '.....kwwk...',
  '......kk....',
  '......kg....',
  '......kg....',
  '......kg....',
  '......kg....',
  '......kg....',
  '.k....kg....',
  '.kk...kg....',
  '.kgk..kg....',
  '..kgkkkg....',
  '...kgggk....',
  '....kkk.....',
];
const hookCursor = (() => {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 30;
  const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const colours = /** @type {Record<string, string>} */ ({ k: '#1b2b34', g: '#c9d3d8', w: '#f4f4f4' });
  HOOK.forEach((row, y) =>
    [...row].forEach((k, x) => {
      if (k === '.') return;
      ctx.fillStyle = colours[k];
      ctx.fillRect(x * 2, y * 2, 2, 2);
    }),
  );
  // The hotspot is the hook's point.
  return `url(${c.toDataURL()}) 2 20, crosshair`;
})();
canvas.addEventListener('pointermove', (e) => {
  if (!state || e.pointerType !== 'mouse') return;
  const p = scene.toScene(e.clientX, e.clientY);
  let cursor = 'default';
  if (state.dive) cursor = scene.viewHit(p)?.kind === 'fish' ? hookCursor : 'default';
  else if (state.jump) cursor = scene.viewHit(p)?.kind === 'target' ? hookCursor : 'default';
  else if (content.locations[state.location]?.town) cursor = hotspotAt(state, p) || scene.viewHit(p) ? 'pointer' : 'default';
  else if (hotspotAt(state, p)) cursor = 'pointer';
  else {
    const w = waterAt(state.location, state.spot);
    if (p.x >= w.x0 && p.x <= w.x1 && p.y >= w.y0 && p.y <= w.y1) cursor = hookCursor;
  }
  if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
});

// ---------- Character creation (DEV_PLAN 3.3) ----------

/** @param {number} chosen  The slot the new game goes in. */
function openCreation(chosen) {
  const seed = seedParam ?? randomSeed();
  const dice = diceFor(createRng(deriveSeed(seed, 'character')));
  const dialog = /** @type {HTMLDialogElement} */ ($('create'));
  const nameInput = /** @type {HTMLInputElement} */ ($('createName'));
  const list = classes();
  let gender = /** @type {'m' | 'f'} */ (dice.getRandomNumber(0, 1) ? 'f' : 'm');
  let classId = list[dice.getRandomNumber(0, list.length - 1)].id;
  let stats = rollStats(classId, dice);
  // The face (8.13, D187): rolled from the seed as an old save's is, then picked over part by part. The creator's
  // own rolls come from a stream of the seed's too (D4), though nothing they change is an outcome.
  const lookSeed = deriveSeed(seed, 'player');
  const lookRng = createRng(deriveSeed(seed, 'look'));
  let look = playerLook(seed, gender);
  /** @type {'who' | 'look'} */
  let page = 'who';

  $('createClose').title = t('hud.close');
  $('createClose').setAttribute('aria-label', t('hud.close'));
  $('createClose').onclick = () => cancelCreation();
  $('createTabWho').textContent = t('create.page.who');
  $('createTabLook').textContent = t('create.page.look');
  $('createPeopleLabel').textContent = t('create.people');
  const d20 = paintIcon('ui/d20');
  $('createRollLook').replaceChildren(d20, t('create.rollLook'));
  $('createNameLabel').textContent = t('create.name');
  $('createRerollName').textContent = t('create.rerollName');
  $('createGenderLabel').textContent = t('create.gender');
  $('createClassLabel').textContent = t('create.class');
  $('createStatsLabel').textContent = t('create.stats');
  $('createRerollStats').textContent = t('create.rerollStats');
  $('createStart').textContent = t('create.start');
  nameInput.value = generateName(dice);
  // The heading is the character's name once the player has touched it, rolled or typed (D189).
  let named = false;
  const drawTitle = () => ($('createTitle').textContent = (named && nameInput.value.trim()) || t('create.title'));
  nameInput.oninput = () => {
    named = true;
    drawTitle();
  };
  drawTitle();

  /**
   * @param {HTMLElement} box
   * @param {string} name
   * @param {{ value: string, label: string, detail?: string }[]} options
   * @param {string} selected
   * @param {(value: string) => void} onChange
   */
  function radios(box, name, options, selected, onChange) {
    box.replaceChildren(
      ...options.map((o) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = o.value;
        input.checked = o.value === selected;
        input.addEventListener('change', () => onChange(o.value));
        const text = document.createElement('span');
        text.textContent = o.label;
        label.append(input, text);
        if (o.detail) {
          const small = document.createElement('small');
          small.textContent = o.detail;
          label.append(small);
        }
        return label;
      }),
    );
  }

  /**
   * The appearance page (8.13): a row per part the player's people has a choice of, and WoW's arrows either side of
   * which one it is (D29). No roll per part, only the whole face's (D189), and no hat (PLAYER_FIXED).
   */
  function drawParts() {
    $('createParts').replaceChildren(
      ...PART_NAMES.filter((part) => playerPicks(part) && optionsFor(part, look.people, look.sex).length > 1).map((part) => {
        const ids = optionsFor(part, look.people, look.sex).map((o) => o.id);
        const name = t(`look.${part}`);
        const at = ids.indexOf(/** @type {Record<string, string>} */ (/** @type {unknown} */ (look))[part]);
        const button = (/** @type {string} */ text, /** @type {string} */ label, /** @type {() => void} */ onclick) => {
          const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick });
          b.setAttribute('aria-label', label);
          b.title = label;
          return b;
        };
        const row = document.createElement('div');
        row.className = 'look-part';
        row.dataset.part = part;
        row.append(
          Object.assign(document.createElement('span'), { className: 'label', textContent: name }),
          button('‹', t('create.prev', { part: name }), () => {
            look = stepPart(look, part, -1);
            drawLook();
          }),
          Object.assign(document.createElement('span'), { className: 'which', textContent: t('create.option', { n: at + 1, count: ids.length }) }),
          button('›', t('create.next', { part: name }), () => {
            look = stepPart(look, part, 1);
            drawLook();
          }),
        );
        return row;
      }),
    );
  }
  function drawLook() {
    $('createFace').replaceChildren(paintFace(look));
    drawParts();
  }
  function showPage() {
    dialog.dataset.page = page;
    $('createScroll').scrollTop = 0;
    $('createWho').hidden = page !== 'who';
    $('createLook').hidden = page !== 'look';
    $('createTabWho').setAttribute('aria-selected', String(page === 'who'));
    $('createTabLook').setAttribute('aria-selected', String(page === 'look'));
  }
  $('createTabWho').onclick = () => {
    page = 'who';
    showPage();
  };
  $('createTabLook').onclick = () => {
    page = 'look';
    showPage();
  };
  $('createRollLook').onclick = () => {
    for (const part of PART_NAMES.filter(playerPicks)) look = { ...look, [part]: rollPart(part, look.people, look.sex, lookRng) };
    drawLook();
  };
  showPage();

  const statKeys = /** @type {const} */ (['fishingSkill', 'fishFind', 'lootFind']);
  function draw() {
    radios($('createGender'), 'gender', [{ value: 'm', label: t('create.gender.m') }, { value: 'f', label: t('create.gender.f') }], gender, (v) => {
      gender = /** @type {'m' | 'f'} */ (v);
      look = refit(look, look.people, gender, lookSeed);
      draw();
    });
    // The player picks their people (D188); what they change in play is 8.15's.
    radios($('createPeople'), 'people', PEOPLES.map((p) => ({ value: p, label: t(`people.${p}`) })), look.people, (v) => {
      look = refit(look, /** @type {import('./engine/looks.js').People} */ (v), gender, lookSeed);
      draw();
    });
    drawLook();
    radios(
      $('createClass'),
      'class',
      list.map((c) => ({
        value: c.id,
        label: t(c.name[gender]),
        detail: c.description ? t(c.description) : undefined,
      })),
      classId,
      (v) => {
        classId = v;
        stats = rollStats(classId, dice);
        draw();
      },
    );
    $('createStats').replaceChildren(
      ...statKeys.flatMap((k) => {
        const name = document.createElement('span');
        name.textContent = t(`value.${k}`);
        const value = document.createElement('strong');
        value.textContent = String(stats[k]);
        return [name, value];
      }),
    );
  }
  draw();

  $('createRerollName').onclick = () => {
    nameInput.value = generateName(dice);
    named = true;
    drawTitle();
  };
  $('createRerollStats').onclick = () => {
    stats = rollStats(classId, dice);
    draw();
  };
  $('createForm').onsubmit = (e) => {
    e.preventDefault();
    const name = nameInput.value.trim() || generateName(dice);
    slot = chosen;
    state = newGame({ seed, character: { name, gender, classId, stats, luck: 0, xp: 0, perks: {}, look }, month: new Date().getMonth() });
    // The player arrives at the start: a welcome, if there is one (D89).
    arrive(state);
    save(state);
    log.clear();
    eventLogged = null;
    resetMinigamePage();
    cast = /** @type {GameCast} */ ({ phase: 'idle' });
    dialog.close();
    dropCreationEntry();
    // Give the keyboard back to the game: Space and Enter cast (R2.1).
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    render();
    promptPlayer();
  };
  dialog.showModal();
  // An entry in the browser's history (D189), so Back leaves the creator for the title screen, as the X does.
  try {
    history.pushState({ create: true }, '', `${location.pathname}${location.search}#new`);
  } catch {
    // A sandboxed frame (the claude.ai copy) may refuse: the X and Escape still leave.
  }
}

/** Takes the creator's history entry back off, if it is the one showing. */
function dropCreationEntry() {
  try {
    if (history.state?.create) history.back();
  } catch {
    // As in openCreation.
  }
}

/**
 * Leaves the creator for the title screen (D189), by the X, Escape or Back. Nothing was saved, so the slot's old
 * game, if any, is still there.
 * @param {{ fromHistory?: boolean }} [how]  Back has already taken the history entry off.
 */
function cancelCreation(how = {}) {
  const dialog = /** @type {HTMLDialogElement} */ ($('create'));
  if (!dialog.open) return;
  dialog.close();
  if (!how.fromHistory) dropCreationEntry();
  openTitle();
}

// ---------- The title screen: new game, load game (D80) ----------

/**
 * The game as a file to keep (9.3): the same text as its slot, downloaded.
 */
function exportSave() {
  if (!state) return;
  // Mid-cast the state has the line's dice spent: a file of it, read back, would roll the line anew (D63, D74).
  if (castInProgress()) {
    showError($('errors'), t('error.export.lineOut'));
    return;
  }
  const file = exportGame(state, new Date());
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([file.text], { type: 'application/json' })), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * Picks a save file (9.3) and, if it reads, asks which slot it goes in.
 */
function pickSaveFile() {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    const loaded = importGame(await file.text());
    if (!loaded.state) alert(t('title.importBroken', { error: loaded.error ?? '' }));
    else openTitle('import', loaded.state);
  });
  input.click();
}

/**
 * @param {'main' | 'new' | 'load' | 'import'} view
 * @param {GameState} [imported]  For 'import': the game from a file, to put in a slot.
 */
function openTitle(view = 'main', imported) {
  const dialog = /** @type {HTMLDialogElement} */ ($('title'));
  $('titleName').textContent = t('title.name');
  /** @param {string} text @param {() => void} onclick @param {string} [id] */
  const button = (text, onclick, id) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick, ...(id ? { id } : {}) });
  /** @param {() => void} next */
  const leave = (next) => {
    dialog.close();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    next();
  };

  /** @param {import('./save.js').Loaded & { slot: number }} saved */
  const play = (saved) =>
    leave(() => {
      slot = saved.slot;
      // A character from before perks, or one that levelled up with an old
      // version, gets what its level gives at once (D96).
      const settled = settlePerks(saved.state);
      state = settled.state;
      if (settled.taken.length) save(state);
      // A dive under way when the game was left is over: up for air (R20.3).
      if (state.dive) {
        state = endDive(state).state;
        save(state);
      }
      // Jump In under way: its fish is landed, as the click would have (D225); no roll was to come.
      if (state.jump) {
        state = landJump(state).state;
        save(state);
      }
      // So is a minigame, and lost (14.1): the event goes on to its slide for a loss.
      if (state.minigame) {
        state = finishMinigame(state, false).state;
        save(state);
      }
      // Saved at a spot since switched off for the demo: where a new game starts (D228).
      const moved = leaveDemo(state);
      if (moved !== state) {
        state = moved;
        save(state);
      }
      resetMinigamePage();
      // A barter window left open opens again (R18.2).
      pane = state.shop ? 'shop' : null;
      cast = /** @type {GameCast} */ ({ phase: 'idle' });
      log.clear();
      eventLogged = null;
      logEvents([...settled.taken.map((id) => ({ type: 'perk', perk: id })), ...(owedLevels(state).length ? [{ type: 'perk-owed' }] : [])]);
      render();
      promptPlayer();
    });

  if (view === 'main') {
    $('titlePrompt').textContent = '';
    // Continue: the game played last, if it's still there.
    const last = listSlots(storage).find((s) => s.slot === lastSlot(storage) && s.state);
    $('titleMenu').replaceChildren(
      ...(last ? [button(t('title.continue'), () => play(last), 'titleContinue')] : []),
      button(t('title.new'), () => openTitle('new'), 'titleNew'),
      button(t('title.load'), () => openTitle('load'), 'titleLoad'),
      button(t('title.import'), pickSaveFile, 'titleImport'),
    );
  } else {
    $('titlePrompt').textContent =
      view === 'import' ? t('title.pickImport', { name: imported?.character.name ?? '' }) : t(view === 'new' ? 'title.pickNew' : 'title.pickLoad');
    const slots = listSlots(storage).map((saved) => {
      const b = button('', () => {}, `slot-${saved.slot}`);
      b.className = 'slot-choice';
      const head = document.createElement('strong');
      head.textContent = t('title.slot', { slot: saved.slot });
      const line = document.createElement('span');
      if (saved.state) {
        const c = saved.state.character;
        const when = clock(saved.state.time);
        line.textContent = t('title.game', {
          name: c.name,
          level: levelFor(c.xp),
          className: t(className(c.classId, c.gender)),
          season: t(content.weather[when.season].name),
          day: when.day,
        });
      } else line.textContent = saved.error ? t('title.broken', { error: saved.error }) : t('title.empty');
      b.append(head, line);
      if (view === 'load') {
        b.disabled = !saved.state;
        b.onclick = () => play(saved);
      } else if (view === 'import' && imported) {
        b.onclick = () => {
          const taken = saved.state
            ? t('title.importOverwrite', { slot: saved.slot, name: saved.state.character.name, imported: imported.character.name })
            : saved.error
              ? t('title.importOverwriteBroken', { slot: saved.slot, imported: imported.character.name })
              : null;
          if (taken && !confirm(taken)) return;
          saveGame(storage, saved.slot, imported);
          play({ slot: saved.slot, state: imported });
        };
      } else {
        b.onclick = () => {
          const taken = saved.state
            ? t('title.overwrite', { slot: saved.slot, name: saved.state.character.name })
            : saved.error
              ? t('title.overwriteBroken', { slot: saved.slot })
              : null;
          if (taken && !confirm(taken)) return;
          // The old game stays until the new character is made: the save on
          // submit replaces it, so a tab closed during creation loses nothing.
          leave(() => openCreation(saved.slot));
        };
      }
      return b;
    });
    $('titleMenu').replaceChildren(...slots, button(t('title.back'), () => openTitle('main'), 'titleBack'));
  }
  if (!dialog.open) {
      dialog.showModal();
  }
}

/**
 * The title screen's water, while it shows: chosen once each time it opens.
 * @type {import('./scene/views.js').View | null}
 */
let titleView = null;

/**
 * Under the water behind the title screen: 2d6+3 fish, from every fish caught
 * in any slot and every fish of the reedy shore, where a new game starts.
 * Cosmetic: the scenery stream (D4).
 * @returns {import('./scene/views.js').View}
 */
function titleScene() {
  const dice = diceFor(scenery);
  const reedy = content.locations.lake.spots.find((/** @type {{ id: string }} */ s) => s.id === 'reedy-shore');
  const pool = [
    ...new Set([
      ...listSlots(storage).flatMap((saved) => Object.keys(saved.state?.book.fish ?? {})),
      ...(reedy?.fish ?? []).map((/** @type {{ id: string }} */ f) => f.id),
    ]),
  ].filter((id) => content.fish[id] && !content.fish[id].retired);
  const count = dice.roll2d6() + 3;
  /** @type {{ key: string, species: string }[]} */
  const fish = [];
  // Every one different while there are enough; then again from the start.
  /** @type {string[]} */
  let left = [];
  for (let i = 0; i < count && pool.length; i++) {
    if (!left.length) left = [...pool];
    const species = left.splice(dice.getRandomNumber(0, left.length - 1), 1)[0];
    fish.push({ key: `title-${i}-${species}`, species });
  }
  return { kind: 'title', fish };
}

/** Back to the title screen from the menu, between casts. The game is already saved. */
function toTitle() {
  if (!state || castInProgress()) return;
  // Dice still rolling would land their lines in the next game's log.
  dropDice();
  // Up from a dive: its timer would stay over the title.
  finishDive();
  // A minigame's run, its hint and words still to come (D210): saved as it is, it's a loss on loading (D206).
  resetMinigamePage();
  document.getElementById('depthPicker')?.remove();
  save(state);
  state = null;
  cast = /** @type {GameCast} */ ({ phase: 'idle' });
  pane = null;
  bagOpen = false;
  log.clear();
  eventLogged = null;
  render();
  openTitle();
}

// ---------- ?dev: the bench, opened from the menu (DEV_PLAN 3.4) ----------

const benchRoot = document.createElement('div');
benchRoot.className = 'dev';
benchRoot.id = 'devBench';
const bench = DEV
  ? createBench(benchRoot, {
      getState: () => state,
      // Only between casts, so a cast in progress keeps its checkpoint (D74).
      setState: (/** @type {GameState} */ next) => {
        if (castInProgress()) return;
        // A new level from the bench gives its level-1 perk as a cast would (D96).
        const settled = settlePerks(next);
        state = settled.state;
        logEvents(settled.taken.map((id) => ({ type: 'perk', perk: id })));
        save(state);
        render();
        promptPlayer();
      },
      overrides: devOverrides,
      extraSources,
      onChange: render,
    })
  : null;

// ---------- Start ----------

// Escape doesn't close these: each waits for a choice. Added once, here, not
// each time one opens.
for (const id of ['release', 'event', 'title']) $(id).addEventListener('cancel', (e) => e.preventDefault());
// The creator is the exception: Escape, like its X and the browser's Back, leaves for the title screen (D189).
$('create').addEventListener('cancel', (e) => {
  e.preventDefault();
  cancelCreation();
});
window.addEventListener('popstate', () => cancelCreation({ fromHistory: true }));
// A reload during creation opens the title screen: the creator's address goes with it.
if (location.hash === '#new') history.replaceState(null, '', `${location.pathname}${location.search}`);

render();
openTitle();
