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
// Trap: A tap within 500 ms of the last action is ignored after a cast ends, so a double tap on the
// splash strikes once instead of striking and instantly recasting.
//
// Trap: A cast in the phase `fight` (D141) is a line still out; the scene is given it as `waiting`,
// then `bite`.
//
// The rest of the page is in src/ui/, one file per part (D235): page.js the shared state (the game, the
// cast, the settings, the scene, saving), desk-dice.js the dice on the desk, dialogs.js the dialogs and
// events, bars.js the buff and action bars, log-lines.js the log's words, hud.js the button row,
// panes.js the panes and moving items, render.js drawing it all, places.js the town, the dive and the
// views, minigame-page.js the minigames, fish-menu.js a fish's options, creation.js and title.js the
// character creator and the title screen.

import { barIds, buffBar, renderActions, shownBuffs, useFromBar } from './ui/bars.js';
import { cancelCreation } from './ui/creation.js';
import { finishDice, rollDice, setHeldState, updateDice } from './ui/desk-dice.js';
import { promptPlayer } from './ui/dialogs.js';
import { tickChatter } from './engine/chatter.js';
import { waterAt } from './engine/features.js';
import { castLine, reelIn, strikeLine, tick, tickBuffs } from './engine/game.js';
import { BACK, inBox, onBobber, onWater } from './scene/lens.js';
import { hotspotAt } from './engine/hotspots.js';
import { content } from './generated/content.js';
import { describeRoll, floatStrike, logEvents } from './ui/log-lines.js';
import { $, CLOSE_UP, audio, canvas, cast, castInProgress, closeUp, lensHere, onScreen, setCloseUp, chatterClocks, chatterLayer, extraSources, isWide, log, looking, pausing, reducedMotion, save, scene, sceneryDraw, setCast, setLooking, setState, settings, state, whenPlayerChanges } from './ui/page.js';
import { closedByTap, closePane, menuOpen, setupPanes } from './ui/panes.js';
import { actInView, setupCursor, tapSpot, updateDive, updateJump } from './ui/places.js';
import { setupHud } from './ui/hud.js';
import { setupFishMenu } from './ui/fish-menu.js';
import { render } from './ui/render.js';
import { iconName } from './scene/icons.js';
import { showDice } from './settings.js';
import { t } from './strings.js';
import { openTitle } from './ui/title.js';
import { showError } from './ui/errors.js';
import { flyIcon } from './ui/flight.js';
import { floatText } from './ui/floater.js';
import { kickMinigame, leaveMinigame, moveMinigame, releaseMinigame, updateMinigame } from './ui/minigame-page.js';

/** @typedef {import('./engine/state.js').GameState} GameState */
/** @typedef {import('./engine/game.js').GameCast} GameCast */
/** @typedef {import('./engine/game.js').GameEvent} GameEvent */

// ---------- The scene ----------

/** The button row and log beside the scene on a wide screen, before UI_WIDE. */
const HUD_WIDTH = 360;
/**
 * The page's text and boxes on a wide screen, against a phone's (D121): the
 * owner played a 1080p monitor at 125% browser zoom.
 */
const UI_WIDE = 1.25;
/** On a phone, the room kept under the scene for the log, at least. */
const LOG_MIN = 150;

/** The scene at a whole number of device pixels (D10), and the page's sizes from it. */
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

/** When the last tap or key acted, for the double tap on the splash. */
let lastActAt = -Infinity;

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
  setState(out.state);
  setCast(out.cast);
  if (cast.landing && out.events.some((e) => e.type === 'cast')) scene.aimAt(onScreen(cast.landing));
  // One cast in a hundred flies way off (D85): said over where it landed.
  if (cast.landing && out.events.some((e) => e.type === 'wild-cast')) {
    floatText({ text: t('float.wild'), tone: 'wild', at: scene.toClient(onScreen(cast.landing)), scale: scene.pixelScale() });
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
          from: scene.toClient(onScreen(landing)),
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
  setHeldState(dicing ? before : null);
  render();
  if (dicing) rollDice(cast.outcome.rolls[0], reveal, flights);
  else {
    reveal();
    flights();
  }
}

// ---------- Sound (9.2) ----------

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

// ---------- Input: a tap, a click or a key ----------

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
    setLooking(null);
    render();
    return;
  }
  // Under the water, a fish is struck at, or Jump In's target clicked; in town, a place is gone to (R20.3, D218, R17.1).
  if (state.dive || state.jump || content.locations[state.location]?.town) {
    if (point) actInView(point);
    return;
  }
  const lineIn = cast.phase === 'idle' || (cast.phase === 'done' && !pausing());
  // Without the close-up (D271): a fishing spot's own hotspot (8.20, the sewers' ladder), tapped with the line in, is
  // its event, not a cast; everything else fishes.
  if (!CLOSE_UP && point && lineIn && !menuOpen()) {
    const spot = hotspotAt(state, point);
    if (spot) {
      tapSpot(spot.id);
      return;
    }
  }
  // The overview (17.2, D270, behind `?closeup`): nothing is fished here. A hotspot is tapped; the water, or the key,
  // goes to the close-up.
  if (CLOSE_UP && !closeUp()) {
    if (menuOpen()) return;
    const spot = point ? hotspotAt(state, point) : null;
    if (spot) tapSpot(spot.id);
    else if (!point || onWater(point, waterAt(state.location, state.spot))) {
      setCloseUp(true);
      render();
    }
    return;
  }
  // The bank behind the player goes back to the overview, giving up the line if it's out (D270).
  if (closeUp() && point && inBox(point, BACK)) {
    if (menuOpen() && lineIn) return;
    if (!lineIn) {
      const out = reelIn(state, cast, now);
      setCloseUp(false);
      apply(out);
    } else {
      setCloseUp(false);
      render();
    }
    return;
  }
  // A double tap on the splash shouldn't strike and then instantly recast,
  // nor yank the hook from a fish about to make its move (D141).
  if ((cast.phase === 'done' || cast.phase === 'fight') && now - lastActAt < 500) return;
  if (lineIn) {
    lastActAt = now;
    // No casting with the game menu open; a strike still lands, so opening
    // it mid-cast never costs a fish (D94).
    if (menuOpen()) return;
    // The depth is set before the line goes out (D148).
    document.getElementById('depthPicker')?.remove();
    const lens = lensHere();
    apply(castLine(state, now, { aim: point && lens ? lens.unsee(point) : point, bounds: waterAt(state.location, state.spot), extra: extraSources() }));
    return;
  }
  // With the line out, only the bobber strikes (D270, as in WoW): a tap elsewhere does nothing. The key still strikes.
  if (closeUp() && point && cast.landing && !onBobber(point, onScreen(cast.landing))) return;
  lastActAt = now;
  apply(strikeLine(state, cast, now));
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  // A minigame takes every tap (14.1); no pane is open to close during one (D210).
  if (!state?.minigame && closedByTap()) return;
  // A drag stays the minigame's when it leaves the scene (cat-petting, D252).
  if (state?.minigame) canvas.setPointerCapture?.(e.pointerId);
  act(e.timeStamp, scene.toScene(e.clientX, e.clientY));
});

// The pointer's moves, for a minigame that is dragged (cat-petting, D252): a mouse hovering shows the hand too.
canvas.addEventListener('pointermove', (e) => {
  if (state?.minigame) moveMinigame(scene.toScene(e.clientX, e.clientY), e.buttons > 0 || e.pointerType === 'touch');
});
canvas.addEventListener('pointerleave', (e) => {
  if (state?.minigame && e.pointerType === 'mouse') moveMinigame(null, false);
});
$('minigameLeave').addEventListener('click', () => leaveMinigame());

// fish-race is held (14.4, D234): letting go of the press, the tap or Space, slows the fish.
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, releaseMinigame);
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') releaseMinigame();
});
window.addEventListener('blur', releaseMinigame);

window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') {
    // Escape leaves a minigame that has a Leave button (cat-petting, D252).
    if (state?.minigame && leaveMinigame()) return;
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
      if (style && cast.landing) floatText({ text: t(style.manoeuvre), tone: 'wild', at: scene.toClient(onScreen(cast.landing)), scale: scene.pixelScale() });
    }
    if (out.cast !== cast || out.state !== state) apply(out);

    // Timed buffs run down while the game is open (D32). The ticker stops in a
    // background tab, so a hidden game costs nothing.
    const buffs = tickBuffs(state, ticker.deltaMS);
    if (buffs.state !== state) {
      setState(buffs.state);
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

// ---------- Start ----------

// The parts' wiring, in the order the page always added it: listeners on the same target run in that order.
setupHud();
setupPanes();
setupFishMenu();
setupCursor();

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

// Another tab changed the player record (the old cat, D262): this game shows it at once.
whenPlayerChanges(render);

render();
openTitle();
