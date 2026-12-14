// @ts-check
// The dialogs that wait for the player (R10, D59, D106): a full bucket's choice of a fish to let go, two
// finds to keep one of, and an open event's slide, WoW's gossip window, with its rolled die (D192, D195).
// `promptPlayer` opens whichever is due, once the dice on the desk have gone (D99).
//
// Trap: The event dialog ignores clicks for 400 ms after it opens (`openedAt`), so the Space press
// or tap that ended the cast can't pick a choice.

import { choose, cleanName, NAME_MAX, openSlide } from '../engine/events.js';
import { chooseFind, releaseFish } from '../engine/game.js';
import { personName, townsperson } from '../engine/people.js';
import { content } from '../generated/content.js';
import { mulberry32 } from '../rng.js';
import { createDice, DICE_COLOURS, ROLL_MS } from '../scene/dice.js';
import { paintFace } from '../scene/faces.js';
import { eventIcon, paintIcon } from '../scene/icons.js';
import { t } from '../strings.js';
import { diceOut } from './desk-dice.js';
import { eventWords, sayEventText } from './event-words.js';
import { fishName, rarityColour } from './links.js';
import { logEvents } from './log-lines.js';
import { $, log, reducedMotion, save, setBagOpen, setPane, setState, state } from './page.js';
import { renderPane } from './panes.js';
import { render } from './render.js';
import { hideTip } from './tooltip.js';

/** @typedef {import('../engine/game.js').GameEvent} GameEvent */

/** Whatever waits for the player: a full bucket first, then two finds, then an open event. */
export function promptPlayer() {
  // While the dice roll, the show asks again when they go (D99).
  if (diceOut()) return;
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
        setState(out.state);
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
   * @param {import('../engine/fish.js').FishInstance} fish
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
      setState(out.state);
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
    option(/** @type {import('../engine/fish.js').FishInstance} */ (s.pendingCatch), 'new', t('release.new')),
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
      setPane(null);
      setBagOpen(false);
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
      // A choice that asks for a name (D250): a field above its button, which stays greyed until a name is typed.
      const field = c.asks ? nameField(b) : null;
      b.addEventListener('click', () => {
        if (!state || performance.now() - openedAt < 400) return;
        const typed = field?.value;
        if (field && !cleanName(typed)) return field.focus();
        // The choice goes in before its roll and what came of it (13.2); the next slide is written again, even the same one.
        logEventLine([t('log.event-choice', { choice: say(c.text) })]);
        if (eventLogged) eventLogged.key = null;
        const out = choose(state, c.index, { typed });
        setState(out.state);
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
            if (state.shop) setPane('shop');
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
      return field ? field.parentElement ?? b : b;
    }),
  );
  if (!dialog.open) {
      dialog.showModal();
  }
}

/**
 * The field a choice that asks for a name shows above its button (`name:`, D250): at most `NAME_MAX` characters,
 * Enter takes the choice, and the button is greyed while nothing but spaces is typed.
 * @param {HTMLButtonElement} button
 * @returns {HTMLInputElement}  In a box with the button, which takes the button's place.
 */
function nameField(button) {
  const input = Object.assign(document.createElement('input'), {
    type: 'text',
    className: 'event-name',
    maxLength: NAME_MAX,
    autocomplete: 'off',
    spellcheck: false,
    placeholder: t('event.name-placeholder'),
  });
  input.setAttribute('aria-label', t('event.name-placeholder'));
  const sync = () => {
    button.disabled = !cleanName(input.value);
  };
  input.addEventListener('input', sync);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !button.disabled) {
      e.preventDefault();
      button.click();
    }
  });
  sync();
  const box = Object.assign(document.createElement('div'), { className: 'event-naming' });
  box.append(input, button);
  return input;
}

/**
 * What of the open event is in the log already (13.2): its id, for the title, and the slide last written, null once
 * a choice is taken. Null with no event open, or the log cleared.
 * @type {{ id: string, key: string | null } | null}
 */
let eventLogged = null;

/** The log was cleared, for a new game or a loaded one: an event open then is written again. */
export function forgetEventLog() {
  eventLogged = null;
}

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
