// @ts-check
// Character creation (3.3, D189): a name, a gender, a people, a class and its rolled stats on the first
// page, the face part by part on the second (8.13, D187). Rolled from the new game's seed (D4); nothing
// is saved until the player starts, so leaving (the X, Escape, Back) keeps the slot's old game.

import { diceFor } from '../dice.js';
import { classes, generateName, rollStats } from '../engine/character.js';
import { arrive } from '../engine/events.js';
import { optionsFor, PART_NAMES, PEOPLES, refit, rollPart, stepPart } from '../engine/looks.js';
import { playerLook, playerPicks } from '../engine/people.js';
import { newGame } from '../engine/state.js';
import { createRng, deriveSeed, randomSeed } from '../rng.js';
import { paintFace } from '../scene/faces.js';
import { paintIcon } from '../scene/icons.js';
import { t } from '../strings.js';
import { forgetEventLog, promptPlayer } from './dialogs.js';
import { $, joinPlayer, log, save, seedParam, setCast, setSlot, setState, state, storage } from './page.js';
import { retireGame } from '../save.js';
import { render } from './render.js';
import { openTitle } from './title.js';
import { resetMinigamePage } from './minigame-page.js';

/** @typedef {import('../engine/game.js').GameCast} GameCast */

// ---------- Character creation (DEV_PLAN 3.3) ----------

/** @param {number} chosen  The slot the new game goes in. */
export function openCreation(chosen) {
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
      look = refit(look, /** @type {import('../engine/looks.js').People} */ (v), gender, lookSeed);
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
    // The character this game writes over goes into the guest book, if they reached level 1 (D262).
    retireGame(storage, chosen);
    setSlot(chosen);
    // The cat finds the new character where the last one left it (D262).
    setState(joinPlayer(newGame({ seed, character: { name, gender, classId, stats, luck: 0, xp: 0, perks: {}, look }, month: new Date().getMonth() })));
    // The player arrives at the start: a welcome, if there is one (D89).
    arrive(state);
    save(state);
    log.clear();
    forgetEventLog();
    resetMinigamePage();
    setCast(/** @type {GameCast} */ ({ phase: 'idle' }));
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
export function cancelCreation(how = {}) {
  const dialog = /** @type {HTMLDialogElement} */ ($('create'));
  if (!dialog.open) return;
  dialog.close();
  if (!how.fromHistory) dropCreationEntry();
  openTitle();
}
