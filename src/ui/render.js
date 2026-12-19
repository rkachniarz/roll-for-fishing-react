// @ts-check
// Drawing it all: `render` brings the scene, the bars, the HUD and the panes up to the state, and
// `changeState` takes what an action returned (a barter, the stew, a fish's option): the new state, the
// log, the save. Between casts it tends the pool first (D139), so the save mid-cast stays the
// checkpoint (D74).

import { championClass, championsHere, poolKey } from '../engine/champions.js';
import { seeSpeakers, speakersHere } from '../engine/chatter.js';
import { conditionBuffs } from '../engine/conditions.js';
import { valuesFor } from '../engine/game.js';
import { waterAt } from '../engine/features.js';
import { hotspotsHere } from '../engine/hotspots.js';
import { omenNow } from '../engine/omens.js';
import { owedLevels, takePerk } from '../engine/perks.js';
import { poolDue, tended } from '../engine/pool.js';
import { clock } from '../engine/time.js';
import { windFrom, windKind } from '../engine/wind.js';
import { content } from '../generated/content.js';
import { t } from '../strings.js';
import { actionBar, buffBar, renderActions, setConditions, shownBuffs } from './bars.js';
import { finishDice, shown } from './desk-dice.js';
import { promptPlayer } from './dialogs.js';
import { renderHud } from './hud.js';
import { logEvents } from './log-lines.js';
import { $, CLOSE_UP, cast, castInProgress, closeUp, chatterClocks, chatterLayer, extraSources, lineOut, looking, pausing, save, scene, setLooking, setState, state } from './page.js';
import { renderPane } from './panes.js';
import { poolShadows, viewFor, viewHotspot, viewHotspots } from './places.js';
import { forgetTitleBackdrop, titleBackdrop } from './title.js';
import { lensFor } from '../scene/lens.js';
import { hideTip } from './tooltip.js';

/** @typedef {import('../engine/game.js').GameEvent} GameEvent */

/** @typedef {import('../engine/state.js').GameState} GameState */

export function render() {
  // The fish under the surface here, stocked or topped up if it's time (D139):
  // between casts, so the save mid-cast stays the checkpoint (D74).
  if (state && !lineOut() && !state.dive && !state.jump && poolDue(state)) {
    setState(tended(state));
    save(state);
  }
  if (looking && (!state || looking.where !== poolKey(state))) setLooking(null);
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
    scene.setView(titleBackdrop());
    renderPane();
    return;
  }
  forgetTitleBackdrop();
  setConditions(conditionBuffs(state, valuesFor(state, extraSources()).flat.warmth));
  buffBar.update(shownBuffs());
  renderActions();
  scene.setView(viewFor(state));
  // A fishing spot's own hotspots, over its painting (8.20); the town's views draw their own.
  // The close-up at the water (17.2, D270): the spot's own hotspots are the overview's; what floats is seen closer.
  const close = closeUp();
  const lens = close ? lensFor(waterAt(state.location, state.spot)) : null;
  const seen = (/** @type {{ x: number, y: number }} */ p) => (lens ? lens.see(p) : p);
  scene.setHotspots(!content.locations[state.location]?.town && !state.dive && !state.jump && !looking && !close ? hotspotsHere(state).map(viewHotspot) : []);
  scene.setFeatures([
    ...state.features.map((f) => ({ ...f, kind: content.features[f.id].kind, species: content.features[f.id].fish?.[0]?.id, ...seen(f) })),
    // Class fish (D114): a big fish with its class's aura.
    ...championsHere(state).map((c) => ({ id: `champion-${c.class}`, kind: 'champion', aura: championClass(c.class).aura, species: c.fish.species, ...seen(c), uses: 1, born: c.born })),
  ]);
  scene.setPoolFish(
    poolShadows(state).map((f) => {
      if (!lens) return f;
      const mid = lens.see({ x: (f.box.x0 + f.box.x1) / 2, y: (f.box.y0 + f.box.y1) / 2 });
      const hw = (f.box.x1 - f.box.x0) / 2;
      const hh = (f.box.y1 - f.box.y0) / 2;
      return { ...f, box: { x0: mid.x - hw, y0: mid.y - hh, x1: mid.x + hw, y1: mid.y + hh } };
    }),
  );
  // Chatter (8.23, D199): who can speak in this view; one new starts its clock, one gone takes its line along.
  seeSpeakers(chatterClocks, looking || state.dive || state.jump || state.minigame ? [] : speakersHere(state, viewHotspots), performance.now());
  chatterLayer.draw(chatterClocks);
  // The bobber slot is cosmetic: it only changes how the bobber looks (D83).
  const bobber = state.equipped.bobber;
  scene.setBobber(bobber ? (content.items[bobber.id]?.bobber ?? null) : null);
  const now = clock(state.time);
  // The spot's placeholder look until it's painted (4.2). The page notes which
  // it painted, for tools/verify.mjs: the scene moves, so pictures can't be compared.
  const spotLook = content.locations[state.location].spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot)?.look ?? null;
  // The close-up (D270) is the scene's own water for now, tinted as the spot (CR-1).
  const look = close ? { tint: spotLook?.tint, tintAlpha: spotLook?.tintAlpha, close: true } : spotLook;
  scene.setSpot(look);
  // For tools/verify.mjs (D270): where the overview's water goes closer, and where the bobber floats to be struck.
  document.body.dataset.close = close ? '1' : '';
  const water = waterAt(state.location, state.spot);
  const fishing = !content.locations[state.location]?.town && !state.dive && !state.jump && !state.minigame && !looking;
  document.body.dataset.water = CLOSE_UP && fishing && !close ? JSON.stringify(scene.toClient({ x: (water.x0 + water.x1) / 2, y: (water.y0 + water.y1) / 2 })) : '';
  document.body.dataset.bobber = close && lineOut() && cast.landing ? JSON.stringify(scene.toClient(seen(cast.landing))) : '';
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
export function learnPerk(id) {
  if (!state) return;
  // The pane drew the state from before the strike while the dice rolled (D202): they end now (R7.6).
  finishDice();
  const next = takePerk(state, id);
  if (next === state) return;
  setState(next);
  // Mid-cast the checkpoint stays the save (D74); the perk is saved when the
  // cast ends, and a reload before then only offers the choice again.
  if (!castInProgress()) save(state);
  logEvents([{ type: 'perk', perk: id }]);
  render();
}

/**
 * Takes what a barter, stew or fish option returned: the new state, the
 * log, the save.
 * @param {{ state: GameState, events: GameEvent[] }} out
 */
export function changeState(out) {
  if (!state) return;
  // An action ends the dice's show (R7.6): the panes drew the state from before the strike (D202).
  finishDice();
  // Refused, with a reason to tell (a full bucket): nothing else changes.
  if (out.state === state) return logEvents(out.events);
  setState(out.state);
  logEvents(out.events);
  // In the pause after a missed splash too: reeling in changes nothing, and so saves nothing.
  if (!castInProgress()) save(state);
  hideTip();
  render();
  promptPlayer();
}
