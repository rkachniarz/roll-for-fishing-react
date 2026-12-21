// @ts-check
// The views in the water's place (R17-R21, D123): the town and its buildings, an inside, the room and
// its aquarium, the dive (R20.3), Jump In (D218), and the wizard's look under the water (D139); what a tap
// does in each (a hotspot, D194; a building; a fish struck at); and the pointer over the scene, a hook
// over water that can be fished and over a fish to strike, a hand over a place in town.

import { poolKey } from '../engine/champions.js';
import { diveRollWon, diveStrike, endDive, landJump } from '../engine/dive.js';
import { sayNow } from '../engine/chatter.js';
import { guestName, guestTap } from '../engine/crowd.js';
import { arrive } from '../engine/events.js';
import { waterAt } from '../engine/features.js';
import { hotspotAt, hotspotsHere, insideHere, tapHotspot, tappable } from '../engine/hotspots.js';
import { spotInDemo, spotKnown } from '../engine/knowledge.js';
import { townsperson } from '../engine/people.js';
import { hasPerk } from '../engine/perks.js';
import { shadowsOf } from '../engine/pool.js';
import { clock } from '../engine/time.js';
import { content } from '../generated/content.js';
import { RADIUS as DIE_RADIUS } from '../scene/dice.js';
import { faceColours } from '../scene/faces.js';
import { PLANTS } from '../scene/views.js';
import { showDice } from '../settings.js';
import { t } from '../strings.js';
import { finishDice, setHeldState, showThrow } from './desk-dice.js';
import { promptPlayer } from './dialogs.js';
import { logEvents } from './log-lines.js';
import { $, CLOSE_UP, audio, canvas, cast, castInProgress, chatterClocks, chatterLayer, closeUp, lineOut, looking, onScreen, reducedMotion, save, scene, sceneryDraw, setState, settings, state } from './page.js';
import { BACK, inBox, onBobber, onWater } from '../scene/lens.js';
import { travelTo } from './panes.js';
import { render } from './render.js';
import { hideTip, showTipInCorner, tipOn } from './tooltip.js';

/** @typedef {import('../engine/state.js').GameState} GameState */

// ---------- The town, the dive, barter, a fish's options (R17-R21, D123) ----------

/**
 * The town's places as buildings, placeholders until CR-5: where each stands
 * in the play area, its size and colours. The room is inside the inn.
 * @type {Record<string, { x: number, w: number, h: number, colour: string, roof: string }>}
 */
const BUILDINGS = {
  inn: { x: 24, w: 84, h: 64, colour: '#b07a4a', roof: '#7a3b2e' },
  alchemist: { x: 152, w: 60, h: 52, colour: '#7a6a9a', roof: '#3e3560' },
  // The Tinker's workshop (8.47, D279): small and sooty, at the street's end.
  tinker: { x: 216, w: 34, h: 40, colour: '#6e6258', roof: '#3a3a42' },
};

/** How many of the spot's pool swim by the fish Jump In is after (D218): the rest stay out of sight. @knob */
const JUMP_SWIMMERS = 5;

/** The dive's fish on screen, by their place among the swimmers: index into state.dive.fish. */
/** @type {number[]} */
let diveMap = [];
/** When the dive's breath runs out (performance.now()). */
let diveEndsAt = 0;

/** A dive has begun (R20.3): its breath runs out in `seconds`. @param {number} seconds */
export function startDiveClock(seconds) {
  diveEndsAt = performance.now() + seconds * 1000;
}
/**
 * The fish struck at in the dive whose dice are still out (R20.3): one caught
 * swims on until they go.
 * @type {Set<number>}
 */
let diveStruck = new Set();

/** The hotspots the view on screen draws, set by viewFor: chatter's speakers among them. */
/** @type {import('../engine/hotspots.js').Hotspot[]} */
export let viewHotspots = [];

/**
 * The pool's fish as shadows under the surface (D139, R20.2): each in its own
 * patch of the spot's water, placed by its key, so it stays put between
 * redraws and no dice are spent on it.
 * @param {GameState} s
 */
export function poolShadows(s) {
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
 * @returns {import('../scene/views.js').View | null}
 */
export function viewFor(s) {
  // Which painted spot's picture under the water shows (D159), for tools/verify.mjs.
  document.body.dataset.under = '';
  document.body.dataset.hotspots = '{}';
  // None until a view with hotspots sets them.
  viewHotspots = [];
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
    noteHotspots(s, viewHotspots);
    return null;
  }
  if (s.spot === 'room') {
    // Keyed by the fish, not by its place in the list, so taking one out leaves the others swimming on;
    // twins are told apart by a count.
    /** @type {Record<string, number>} */
    const twins = {};
    const tankKey = (/** @type {import('../engine/fish.js').FishInstance} */ f) => {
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
  noteHotspots(s, here);
  const hotspots = here.map(viewHotspot);
  const inside = insideHere(s);
  if (inside) return { kind: 'inside', place: inside.id, hotspots, night };
  const buildings = Object.entries(BUILDINGS)
    .filter(([id]) => spotKnown(s, s.location, id) && spotInDemo(s.location, id))
    .map(([id, b]) => ({ id, ...b }));
  return { kind: 'town', buildings, here: s.spot, night, hotspots };
}

/**
 * Where the tappable hotspots are on the page, for tools/verify.mjs: each one's middle, or, where something drawn
 * later covers that (a figure over the inn's stairs), the first point of its box a tap reaches; left out if none does.
 * @param {GameState} s
 * @param {import('../engine/hotspots.js').Hotspot[]} here
 */
function noteHotspots(s, here) {
  /** @param {import('../engine/hotspots.js').Hotspot} h */
  const reached = (h) => {
    const middle = { x: Math.floor(h.x + h.w / 2), y: Math.floor(h.y + h.h / 2) };
    if (hotspotAt(s, middle)?.id === h.id) return middle;
    for (let y = h.y; y < h.y + h.h; y += 2) for (let x = h.x; x < h.x + h.w; x += 2) if (hotspotAt(s, { x, y })?.id === h.id) return { x, y };
    return null;
  };
  /** @type {[string, { x: number, y: number }][]} */
  const at = [];
  for (const h of here.filter(tappable)) {
    const p = reached(h);
    if (p) at.push([h.id, scene.toClient({ x: p.x + 0.5, y: p.y + 0.5 })]);
  }
  document.body.dataset.hotspots = JSON.stringify(Object.fromEntries(at));
}

/**
 * A hotspot as the view draws it (D194): its box and placeholder shape, and a
 * figure's townsperson's colours (D187); a guest at the inn in their own skin and hair, their clothes tinted by
 * their group (8.34, D256).
 * @param {import('../engine/hotspots.js').Hotspot} h
 * @returns {import('../scene/views.js').ViewHotspot}
 */
export function viewHotspot(h) {
  const look = h.person && content.people[h.person] ? faceColours(townsperson(h.person)) : h.look ? faceColours(/** @type {any} */ (h.look)) : null;
  return {
    id: h.id,
    x: h.x,
    y: h.y,
    w: h.w,
    h: h.h,
    shape: h.shape ?? 'rect',
    colour: h.colour,
    ...(look ? { skin: look.skin, hair: look.hair, clothes: h.look ? h.colour : look.clothes } : {}),
  };
}

/**
 * A tap or click in a view: a hotspot is tapped (D194); a building is gone to
 * (or its dialogue opened again, if the player is there); a fish in the dive
 * is struck at.
 * @param {{ x: number, y: number }} point  In the play area's pixels (scene.toScene).
 */
export function actInView(point) {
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
export function tapSpot(id) {
  if (!state || state.event) return;
  // The dice still rolling land now, so what is drawn next is the state acted on (R7.6, D202).
  finishDice();
  const out = tapHotspot(state, id);
  if (out.guest) {
    showGuest(id, out.guest);
    return;
  }
  if (out.go) {
    setState(out.state);
    travelTo(state.location, out.go);
    return;
  }
  if (out.state === state) return;
  setState(out.state);
  logEvents(out.events);
  save(state);
  render();
  promptPlayer();
}

/**
 * One of the inn's crowd tapped (8.34, D256): their name and job over their head, and a line for their mood from
 * their group's chatter, drawn from the scenery stream (D4); a greeting first (8.15, D277). Nothing changes in the game.
 * @param {string} id  The hotspot's.
 * @param {string} key  The guest's `memoryKey`.
 */
function showGuest(id, key) {
  if (!state) return;
  // The first tap since they came into view is a greeting (8.15, D277); the clock goes with them, and the mark too.
  const speaker = `${state.location}/${state.spot}/hotspot/${id}`;
  const clock = chatterClocks.get(speaker);
  const said = guestTap(state, key, sceneryDraw, !clock?.greeted);
  if (!said) return;
  if (clock) clock.greeted = true;
  sayNow(chatterClocks, speaker, said.line ?? null, said.who, performance.now(), said.race);
  chatterLayer.draw(chatterClocks);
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
  setState(next);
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
  setState(out.state);
  const f = /** @type {import('../engine/dive.js').DiveFish} */ (state.dive?.fish[index]);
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
  setHeldState(before);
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
export function updateDive(now) {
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
export function finishDive() {
  if (!state?.dive) return;
  // The last strike's dice land first: their lines belong before coming up.
  finishDice();
  diveStruck.clear();
  delete document.body.dataset.diveFish;
  $('diveTimer').hidden = true;
  const out = endDive(state);
  setState(out.state);
  logEvents(out.events);
  if (!castInProgress()) save(state);
  render();
}

/**
 * Jump In, each frame (D218): where the target is on the page and whether it has locked on, for tools/verify.mjs
 * to click it.
 */
export function updateJump() {
  const at = scene.viewFishAt(0);
  document.body.dataset.jump = at ? JSON.stringify(scene.toClient(at)) : '';
  document.body.toggleAttribute('data-jump-locked', scene.viewTargetLocked());
}

/** Jump In's target clicked (D218): the fish in the bucket, or waiting on a full one, and back to the shore. */
function landFromJump() {
  if (!state?.jump) return;
  const out = landJump(state);
  if (out.state === state) return;
  setState(out.state);
  delete document.body.dataset.jump;
  document.body.removeAttribute('data-jump-locked');
  logEvents(out.events);
  audio.play('catch');
  if (!castInProgress()) save(state);
  render();
  promptPlayer();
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
/** The guest whose tooltip shows now, by their hotspot's id, or ''. */
let hovered = '';

/**
 * A guest at the inn hovered with a mouse (8.41, D257): their name and job in a tooltip in the scene's bottom
 * right corner, as WoW's mouseover shows an NPC's name and title there, clear of the line over their head; gone when the pointer leaves them. Anyone the Who list has in, the named
 * figures too (a named person's role as their job); nobody else (the innkeeper is the inn). A tap still does what it
 * did: a guest's line (D256), a named figure's event.
 * @param {import('../engine/hotspots.js').Hotspot | null} spot  What the pointer is over.
 */
function hoverGuest(spot) {
  // Anyone the Who list has in: the crowd by their key, a named figure by their person (the Drunk, the gourmet…).
  const key = spot?.guest ?? spot?.person;
  const id = key && state && !state.event ? /** @type {NonNullable<typeof spot>} */ (spot).id : '';
  if (id === hovered && (!id || tipOn(canvas))) return;
  if (hovered && tipOn(canvas)) hideTip();
  hovered = '';
  if (!id || !key || !spot || !state) return;
  const who = guestName(state, key);
  if (!who) return;
  showTipInCorner(canvas, $('sceneWrap'), { title: who.name, colour: 'var(--accent)', lines: [{ text: t('crowd.job', { job: who.job }) }] });
  hovered = id;
}

/** The pointer over the scene follows what is under it: once, at the start. */
export function setupCursor() {
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hoverGuest(null);
  });
  // A click opens an event or a line over the guest's head: the name goes till the mouse moves again, or it would
  // stay up over what the click opened.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') hoverGuest(null);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state || e.pointerType !== 'mouse') return;
    const p = scene.toScene(e.clientX, e.clientY);
    hoverGuest(state.dive || state.jump ? null : hotspotAt(state, p));
    let cursor = 'default';
    if (state.dive) cursor = scene.viewHit(p)?.kind === 'fish' ? hookCursor : 'default';
    else if (state.jump) cursor = scene.viewHit(p)?.kind === 'target' ? hookCursor : 'default';
    else if (content.locations[state.location]?.town) cursor = hotspotAt(state, p) || scene.viewHit(p) ? 'pointer' : 'default';
    else if (!CLOSE_UP) {
      // Without the close-up (D271): its hotspots, and its water, where the line goes out.
      if (hotspotAt(state, p)) cursor = 'pointer';
      else if (onWater(p, waterAt(state.location, state.spot))) cursor = hookCursor;
    } else if (!closeUp()) {
      // The overview (D270): its hotspots, and its water, which goes closer.
      if (hotspotAt(state, p) || onWater(p, waterAt(state.location, state.spot))) cursor = 'pointer';
    } else if (inBox(p, BACK)) cursor = 'pointer';
    else if (lineOut()) {
      // Only the bobber strikes (D270).
      if (cast.landing && onBobber(p, onScreen(cast.landing))) cursor = hookCursor;
    } else cursor = hookCursor;
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  });
}
