// @ts-check
// The title screen (D80, D134): continue, a new game, load one, or read one from a file (9.3), each into
// one of three save slots, or delete one (8.43); the water behind it with fish from every slot. Loading settles what a game
// left under way: a dive is over, Jump In's fish landed, a minigame lost (14.1), a spot since switched
// off for the demo left (D228). And the way back to it from the menu, and a game written to a file.

import { diceFor } from '../dice.js';
import { className } from '../engine/character.js';
import { endDive, landJump } from '../engine/dive.js';
import { finishMinigame, leaveDemo } from '../engine/events.js';
import { owedLevels, settlePerks } from '../engine/perks.js';
import { levelFor } from '../engine/state.js';
import { content } from '../generated/content.js';
import { deleteGame, exportGame, importGame, lastSlot, listSlots, loadGame, retireGame, saveGame } from '../save.js';
import { t } from '../strings.js';
import { openCreation } from './creation.js';
import { dropDice } from './desk-dice.js';
import { forgetEventLog, promptPlayer } from './dialogs.js';
import { showError } from './errors.js';
import { logEvents } from './log-lines.js';
import { $, castInProgress, joinPlayer, log, save, scenery, setBagOpen, setCast, setPane, setSlot, setState, state, storage } from './page.js';
import { finishDive } from './places.js';
import { render } from './render.js';
import { resetMinigamePage } from './minigame-page.js';
import { whenWords } from './event-words.js';

/** @typedef {import('../engine/game.js').GameCast} GameCast */

/** @typedef {import('../engine/state.js').GameState} GameState */

// ---------- The title screen: new game, load game (D80) ----------

/**
 * The game as a file to keep (9.3): the same text as its slot, downloaded.
 */
export function exportSave() {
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
 * @param {string} [said]  Words in place of the usual prompt: what a delete just did (8.43).
 */
export function openTitle(view = 'main', imported, said) {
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

  /** @param {import('../save.js').Loaded & { slot: number }} saved */
  const play = (saved) =>
    leave(() => {
      setSlot(saved.slot);
      // Read again as the button is pressed: another tab may have played the slot since the title listed it, and the
      // list's copy would write over that (the code review of 2026-12-19).
      const stored = loadGame(storage, saved.slot).state ?? saved.state;
      // A character from before perks, or one that levelled up with an old
      // version, gets what its level gives at once (D96).
      // The player record laid over the slot's game (D262): the old cat as the player left it, in any slot.
      const settled = settlePerks(joinPlayer(stored));
      setState(settled.state);
      if (settled.taken.length) save(state);
      // A dive under way when the game was left is over: up for air (R20.3).
      if (state.dive) {
        setState(endDive(state).state);
        save(state);
      }
      // Jump In under way: its fish is landed, as the click would have (D225); no roll was to come.
      if (state.jump) {
        setState(landJump(state).state);
        save(state);
      }
      // So is a minigame, and lost (14.1): the event goes on to its slide for a loss, unless the run was already over
      // and only holding its end on screen (`ended`): then as it ended.
      if (state.minigame) {
        setState(finishMinigame(state, state.minigame.ended === 'won').state);
        save(state);
      }
      // Saved at a spot since switched off for the demo: where a new game starts (D228).
      const moved = leaveDemo(state);
      if (moved !== state) {
        setState(moved);
        save(state);
      }
      resetMinigamePage();
      // A barter window left open opens again (R18.2).
      setPane(state.shop ? 'shop' : null);
      setCast(/** @type {GameCast} */ ({ phase: 'idle' }));
      log.clear();
      forgetEventLog();
      logEvents([...settled.taken.map((id) => ({ type: 'perk', perk: id })), ...(owedLevels(state).length ? [{ type: 'perk-owed' }] : [])]);
      render();
      promptPlayer();
    });

  /**
   * Deleting a save (8.43, D264): WoW's way, the word DELETE typed before the button wakes, in the title's own window
   * (never the browser's confirm). Cancel goes back to the Load page with the slot as it was. Deleting writes the
   * character into the guest book first if they reached level 1 (`deleteGame`, D262); the player record stays.
   * @param {import('../save.js').Loaded & { slot: number }} saved
   */
  const askDelete = (saved) => {
    const c = saved.state?.character;
    $('titlePrompt').textContent = c
      ? t('title.deleteAsk', { name: c.name, level: levelFor(c.xp), className: t(className(c.classId, c.gender)), slot: saved.slot })
      : t('title.deleteAskBroken', { slot: saved.slot });
    const field = document.createElement('label');
    field.className = 'delete-word';
    const hint = document.createElement('span');
    hint.textContent = t('title.deleteType');
    const input = Object.assign(document.createElement('input'), { type: 'text', id: 'deleteWord', autocomplete: 'off', spellcheck: false });
    // A phone's keyboard starts in capitals; the word is taken in any case.
    input.setAttribute('autocapitalize', 'characters');
    field.append(hint, input);
    const typed = () => input.value.trim().toUpperCase() === t('title.deleteWord').toUpperCase();
    const yes = button(
      t('title.deleteYes'),
      () => {
        if (!typed()) return;
        const line = deleteGame(storage, saved.slot);
        openTitle('load', undefined, line ? t('title.deletedBook', { name: line.name }) : t('title.deleted', { slot: saved.slot }));
      },
      'deleteYes',
    );
    yes.disabled = true;
    input.oninput = () => {
      yes.disabled = !typed();
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter') yes.click();
    };
    const no = button(t('title.deleteNo'), () => openTitle('load'), 'deleteNo');
    const buttons = document.createElement('div');
    buttons.className = 'delete-buttons';
    buttons.append(yes, no);
    $('titleMenu').replaceChildren(field, buttons);
    input.focus();
  };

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
      said ??
      (view === 'import' ?t('title.pickImport', { name: imported?.character.name ?? '' }) : t(view === 'new' ? 'title.pickNew' : 'title.pickLoad'));
    const slots = listSlots(storage).map((saved) => {
      const b = button('', () => {}, `slot-${saved.slot}`);
      b.className = 'slot-choice';
      const head = document.createElement('strong');
      head.textContent = t('title.slot', { slot: saved.slot });
      const line = document.createElement('span');
      if (saved.state) {
        const c = saved.state.character;
        // The day as the time and weather panel shows it (D244).
        line.textContent = t('title.game', {
          name: c.name,
          level: levelFor(c.xp),
          className: t(className(c.classId, c.gender)),
          day: whenWords(saved.state.time).day,
        });
      } else line.textContent = saved.error ? t('title.broken', { error: saved.error }) : t('title.empty');
      b.append(head, line);
      if (view === 'load') {
        b.disabled = !saved.state;
        b.onclick = () => play(saved);
        // Delete beside each slot, as WoW's character screen has Delete Character (8.43, D264); greyed on an empty one.
        const del = button(t('title.delete'), () => askDelete(saved), `delete-${saved.slot}`);
        del.className = 'slot-delete';
        del.disabled = !saved.state && !saved.error;
        del.setAttribute('aria-label', t('title.deleteLabel', { slot: saved.slot }));
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.append(b, del);
        return row;
      } else if (view === 'import' && imported) {
        b.onclick = () => {
          const taken = saved.state
            ? t('title.importOverwrite', { slot: saved.slot, name: saved.state.character.name, imported: imported.character.name })
            : saved.error
              ? t('title.importOverwriteBroken', { slot: saved.slot, imported: imported.character.name })
              : null;
          if (taken && !confirm(taken)) return;
          // The character written over goes into the guest book, if they reached level 1 (D262), unless the import
          // is the same character coming back (D274).
          retireGame(storage, saved.slot, imported);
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
 * @type {import('../scene/views.js').View | null}
 */
let titleView = null;

/** The title screen's water, chosen when it first shows. */
export function titleBackdrop() {
  titleView ??= titleScene();
  return titleView;
}

/** A game is on: the title screen's water is chosen anew when it next shows. */
export function forgetTitleBackdrop() {
  titleView = null;
}

/**
 * Under the water behind the title screen: 2d6+3 fish, from every fish caught
 * in any slot and every fish of the reedy shore, where a new game starts.
 * Cosmetic: the scenery stream (D4).
 * @returns {import('../scene/views.js').View}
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
export function toTitle() {
  if (!state || castInProgress()) return;
  // Dice still rolling would land their lines in the next game's log.
  dropDice();
  // Up from a dive: its timer would stay over the title.
  finishDive();
  // A minigame's run, its hint and words still to come (D210): saved as it is, it's a loss on loading (D206).
  resetMinigamePage();
  document.getElementById('depthPicker')?.remove();
  save(state);
  setState(null);
  setCast(/** @type {GameCast} */ ({ phase: 'idle' }));
  setPane(null);
  setBagOpen(false);
  log.clear();
  forgetEventLog();
  render();
  openTitle();
}
