// @ts-check
// The button row, the time and the weather (R16.4): the row's buttons opening the panes and the bag
// (panes.js), the time of day, the season and day, the weather's icon with the moon in its tooltip
// (D168), the player's face (D188) and the XP bar. It draws `shown()`, so the XP bar fills as the dice
// land (D202).

import { mapMarks } from '../engine/knowledge.js';
import { moonNow } from '../engine/moon.js';
import { levelFor } from '../engine/state.js';
import { clock } from '../engine/time.js';
import { weatherWords } from '../engine/weather.js';
import { content } from '../generated/content.js';
import { paintFace } from '../scene/faces.js';
import { paintIcon, weatherIcon } from '../scene/icons.js';
import { t } from '../strings.js';
import { shown } from './desk-dice.js';
import { $, state } from './page.js';
import { toggleBag, togglePane } from './panes.js';
import { bindTip } from './tooltip.js';

/** @typedef {import('./page.js').Pane} Pane */

/** @type {Record<string, string>} */
const BAR_ICONS = { player: 'ui/portrait', journal: 'ui/journal', map: 'ui/map', bucket: 'ui/bucket', bag: 'ui/bag', menu: 'ui/menu' };
/** The row's buttons, their icons and words, and the weather's tooltip: once, at the start. */
export function setupHud() {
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
}

export function renderHud() {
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
