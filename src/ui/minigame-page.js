// @ts-check
// Minigames on the page (14.1, D206): the run under way, played in real time. A press starts it and
// plays it (`kickMinigame`), letting go is passed on (`releaseMinigame`, fish-race's held input), and
// each frame (`updateMinigame`) moves it on by the time gone by, draws it, shows each of its new moments
// once in floating words, and once it's over hands the result to the event (`finishMinigame`).
//
// Any game is played the same way, through the parts every game has (D235): its rules
// (`MinigameRules`, src/engine/minigames.js) from RULES, its words and its report for tools/verify.mjs
// (`MinigameDrawing`, src/scene/minigames.js) from DRAWINGS. Nothing here is one game's: a new game is
// one line in RULES.
//
// Trap: A run is the page's alone, never saved (D206): a reload, or leaving for the title, is a loss
//   (`finishMinigame` on loading). `resetMinigamePage` forgets it on every way out, so a run never
//   carries into the next game (D210).
// Trap: Words timed to land later (a toss-back's die, D99) check `runs` first: the run they belong to
//   may be gone by then.

import { finishMinigame } from '../engine/events.js';
import { fishBombs } from '../engine/fish-bombs.js';
import { fishRace } from '../engine/fish-race.js';
import { fishSwim } from '../engine/fish-swim.js';
import { catPetting } from '../engine/cat-petting.js';
import { ROLL_MS } from '../scene/dice.js';
import { DRAWINGS } from '../scene/minigames.js';
import { showDice } from '../settings.js';
import { t } from '../strings.js';
import { promptPlayer } from './dialogs.js';
import { floatText } from './floater.js';
import { logEvents } from './log-lines.js';
import { $, audio, reducedMotion, save, scene, setState, settings, state } from './page.js';
import { render } from './render.js';

/** @typedef {import('../engine/minigames.js').Minigame} Minigame */
/** @typedef {import('../engine/minigames.js').MinigameRules} MinigameRules */
/** @typedef {import('../scene/minigames.js').MinigameWord} MinigameWord */

/** Every game's rules, by its name (MINIGAMES, src/engine/minigames.js). @type {Record<string, MinigameRules>} */
const RULES = {
  'fish-swim': fishSwim,
  'fish-bombs': fishBombs,
  'fish-race': fishRace,
  'cat-petting': catPetting,
};

/** How long a run's end stays on screen, won or lost, before the event goes on. @knob */
const MINIGAME_HOLD_MS = 900;
/** The longest step a run takes at once, seconds: a slow frame is played in pieces, not skipped through. */
const STEP = 1 / 120;
/** How long a moment's last words wait without the die (the show dice setting off, D99). */
const WORDS_WAIT_MS = 350;

/** The run under way, as the page plays it; null before the first press or frame. @type {any} */
let run = null;
/** The last of its moments (`run.fx`) shown in words. */
let seen = 0;
/** The last frame's time (performance.now()), for the time gone by. */
let lastFrame = 0;
/** When the end of a run stops showing and the event goes on: 0 until it's over. */
let doneAt = 0;
/** Counts runs forgotten (resetMinigamePage): words timed to land later skip a run that's gone. */
let runs = 0;
/** What `report` set on the page for tools/verify.mjs, to take off again. @type {Set<string>} */
const reported = new Set();

/** The minigame under way and its rules, if any. */
function playing() {
  const game = state?.minigame;
  const rules = game ? RULES[game.game] : undefined;
  return game && rules ? { game, rules } : null;
}

/** What the scene tells a run: the spot's horizon and the visible edges. */
const view = () => ({ horizon: scene.horizon(), ...scene.edges() });

/**
 * The run, started if it hasn't been: from what was rolled, the scene and the game's setup.
 * @param {Minigame} game @param {MinigameRules} rules
 */
function current(game, rules) {
  run ??= rules.start(game, view(), state && rules.setup ? rules.setup(state, game, { guided: Boolean(settings.guided) }) : {});
  return run;
}

/**
 * A tap, a click or Space: the game takes it (a kick, a throw, the race's held press). The first time
 * starts the run.
 * @param {{ x: number, y: number } | null} point  In the play area's pixels; null for a key.
 */
export function kickMinigame(point) {
  const now = playing();
  if (!now || doneAt) return;
  run = now.rules.tap(current(now.game, now.rules), point);
}

/**
 * The pointer moved over the scene (cat-petting's drag, D252): only a game with `move` takes it.
 * @param {{ x: number, y: number } | null} point  In the play area's pixels; null, it left the scene.
 * @param {boolean} down  Pressed (a mouse button, or a finger).
 */
export function moveMinigame(point, down) {
  const now = playing();
  if (!now?.rules.move || doneAt || (!run && !point)) return;
  run = now.rules.move(current(now.game, now.rules), point, down);
}

/** The Leave button or Escape (cat-petting, D252): a game that never ends by itself ends. @returns {boolean} Taken. */
export function leaveMinigame() {
  const now = playing();
  if (!now?.rules.leave || doneAt) return false;
  run = now.rules.leave(current(now.game, now.rules));
  return true;
}

/** A press let go: in fish-race (14.4) the fish slows. */
export function releaseMinigame() {
  const now = playing();
  if (run && now) run = now.rules.release(run);
}

/**
 * The minigame, each frame: the run moves on by the time gone by, the scene draws it, its new moments
 * show, and once it's over the event goes on.
 * @param {number} now
 */
export function updateMinigame(now) {
  const here = playing();
  if (!here) return;
  const { game, rules } = here;
  current(game, rules);
  // A tab left in the background doesn't play on by itself: at most a tenth of a second a frame.
  let left = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
  lastFrame = now;
  const edges = view();
  while (left > 0 && !isOver(rules.status(run))) {
    run = rules.step(run, Math.min(left, STEP), edges);
    left -= STEP;
  }
  scene.drawMinigame(run, now);
  const drawing = DRAWINGS[game.game];
  for (const e of run.fx ?? []) {
    if (e.id <= seen) continue;
    seen = e.id;
    for (const word of drawing?.say?.(e) ?? []) say(word);
  }
  const status = rules.status(run);
  const hint = $('minigameHint');
  hint.hidden = status !== 'waiting';
  hint.textContent = t(`minigame.${game.game}.hint`);
  // A game that never ends by itself shows Leave, bottom right, until it's over (cat-petting, D252).
  const leave = $('minigameLeave');
  leave.hidden = !rules.leave || isOver(status);
  leave.textContent = t('minigame.leave');
  // How it's going, for tools/verify.mjs.
  document.body.dataset.minigame = status;
  for (const [key, value] of Object.entries(drawing?.report?.(run, scene.toClient) ?? {})) {
    document.body.dataset[key] = value;
    reported.add(key);
  }
  if (!isOver(status)) return;
  if (!doneAt) {
    doneAt = now + MINIGAME_HOLD_MS;
    // The result kept in the game and saved at once, so a reload or the title during the hold keeps a win
    // (`ended`, read on loading); the event goes on once the hold is done.
    setState({ ...state, minigame: { ...game, ended: status } });
    save(state);
  }
  else if (now >= doneAt) endMinigame(status === 'won');
}

/** @param {string} status */
const isOver = (status) => status === 'won' || status === 'lost';

/**
 * A moment of the run in words over the scene: a sound, the words, and a die rolled to rest before its
 * last words (D99). Only looks: the run has decided all of it (D4).
 * @param {MinigameWord} word
 */
function say(word) {
  const scale = scene.pixelScale();
  const at = scene.toClient(word.at);
  if (word.tally) {
    document.body.dataset[word.tally] = String(Number(document.body.dataset[word.tally] ?? 0) + 1);
    reported.add(word.tally);
  }
  if (word.sound) audio.play(/** @type {any} */ (word.sound));
  if (word.text) floatText({ text: word.text, tone: /** @type {any} */ (word.tone ?? 'roll'), at, scale, big: word.big });
  const then = word.then;
  if (!then) return;
  const mine = runs;
  const said = () => mine === runs && floatText({ text: then.text, tone: /** @type {any} */ (then.tone), at, scale });
  if (!word.die || !showDice(settings, reducedMotion.matches)) {
    setTimeout(said, WORDS_WAIT_MS);
    return;
  }
  const { value, kept, crit, at: dieAt } = word.die;
  scene.rollDiceAt([{ value, kept, crit }], performance.now(), dieAt, dieAt);
  setTimeout(said, ROLL_MS);
}

/**
 * The minigame is over: the event goes on to its slide for a win or a loss.
 * @param {boolean} won
 */
function endMinigame(won) {
  if (!state?.minigame) return;
  const out = finishMinigame(state, won);
  setState(out.state);
  resetMinigamePage();
  logEvents(out.events);
  save(out.state);
  render();
  promptPlayer();
}

/**
 * Forgets the page's part of a minigame: the run, its hold at the end, the
 * hint, its dice and words still to come. On its end, and on leaving the game
 * for the title, a new game or a loaded one, so a run never carries into the
 * next game (the code review, D210).
 */
export function resetMinigamePage() {
  run = null;
  seen = 0;
  lastFrame = 0;
  doneAt = 0;
  runs++;
  scene.clearDice();
  delete document.body.dataset.minigame;
  for (const key of reported) delete document.body.dataset[key];
  reported.clear();
  $('minigameHint').hidden = true;
  $('minigameLeave').hidden = true;
}
