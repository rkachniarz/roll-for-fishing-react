// @ts-check
// Hotspots (8.19, D194): clickable things inside a view, old point-and-click
// style, written in content/locations/. A town's street has the location's
// `hotspots`; a spot drawn as its own inside (`"inside": true`, the inn) has
// its own, and the street's buildings don't show there. A fishing spot may
// have its own too, drawn over its scene (the sewers' ladder, 8.20): a tap on
// one, with the line in, is the hotspot's, not a cast. Each hotspot is a box
// in the play area's 256×256 pixels with a placeholder shape (until CR-5), and:
//
//   needs   shown only while these are met, in the event words (docs/events.md);
//           left out, always there (the fence on the street)
//   event   a `trigger: tap` event it starts when tapped (the innkeeper's talk)
//   go      a spot of the same location it walks to (the inn's door, out; its
//           stairs, up to the room, 8.21; its big table, D253); not shown while the player doesn't
//           know of that spot, as the map wouldn't show it (R11.8), unless
//   otherwise  with `go`: a `trigger: tap` event a tap starts while that spot
//           isn't known, so the hotspot is always there (8.22; none uses it
//           since the room is the player's from the start, 13.20)
//   chatter what it says now and then, floating over its head: a file in
//           content/chatter/ (8.23, D199; src/engine/chatter.js); a tap
//           quiets its calls until it asks for something new (8.25, D201)
//   listed  a named person at the inn whose events bring them: on the Who
//           list while the figure stands (8.34, D256)
//
// The inn's crowd (8.34, D256, src/engine/crowd.js) are hotspots too, built
// from who is in rather than written: a tap shows who they are and a line.
//
// With neither `event` nor `go` it is scenery: drawn, never tapped (the inn's hearth,
// and the street's fence, silent since 8.21: only the bird on it does anything).
// A spot may name a pane of the page that opens on arriving there (`pane`, D253:
// the big table's list of who is in the inn); `paneHere` reads it for the page.
// Which show for a state and what a tap does is here, so the tests can play it
// without a page; src/scene/views.js draws them and src/ui/places.js taps them,
// converting the pointer with scene.toScene (CLAUDE.md, whole pixels).
//
// Trap: A later hotspot is drawn over an earlier one and is tapped first (`hotspotAt` looks from the
// end of the list): put what sits on something after it (8.18's bird after the fence).

import { content } from '../generated/content.js';
import { meetsAll, tapEvent } from './events.js';
import { spotInDemo, spotKnown } from './knowledge.js';
import { quietCalls } from './chatter.js';
import { crowdHotspots } from './crowd.js';

/** @typedef {import('./state.js').GameState} GameState */
/** @typedef {import('./game.js').GameEvent} GameEvent */

/**
 * @typedef {Object} Hotspot  As content/locations/ writes it, its `needs` read into event words by `npm run content`.
 * @property {string} id
 * @property {number} x  Its box, in the play area's pixels.
 * @property {number} y
 * @property {number} w
 * @property {number} h
 * @property {'rect' | 'ellipse' | 'triangle' | 'figure' | 'fence' | 'stairs' | 'ladder' | 'none'} [shape]  Its placeholder look; a box by default;
 *   none where the place's block-out draws it (the inn).
 * @property {string} colour
 * @property {string} [person]  A figure's townsperson (content/people/), for their colours (D187).
 * @property {import('../../tools/event-text.mjs').Need[]} [needs]
 * @property {string} [event]
 * @property {string} [go]
 * @property {string} [otherwise]  With `go`: the event a tap starts while that spot isn't known (8.22).
 * @property {string} [chatter]  What it says now and then over its head, a file in content/chatter/ (8.23; chatter.js).
 * @property {boolean} [listed]  With `person` at the inn: on the Who list while it stands (8.34, D256; crowd.js).
 * @property {string} [guest]  One of the inn's crowd (8.34, crowd.js): their `memoryKey`. Built by the code, never
 *   written in content; a tap shows who they are and a line, and their chatter speaks only then.
 * @property {string} [mood]  A guest's mood, for their chatter's lines (8.34).
 * @property {{ skin: string, hairColour: string, clothes: string }} [look]  A guest's colours, from their face (D187).
 * @property {boolean | string[]} [placeholder]
 */

/**
 * The spot the player is at, if it is drawn as its own inside (D194).
 * @param {GameState} state
 */
export function insideHere(state) {
  const spot = content.locations[state.location]?.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot);
  return spot?.inside ? spot : null;
}

/**
 * The pane of the page the spot the player is at opens on arriving and keeps open (D253): the big table's list of
 * who is in the inn (D248); null for none.
 * @param {GameState} state
 * @returns {'guests' | null}
 */
export function paneHere(state) {
  const spot = content.locations[state.location]?.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot);
  return spot?.pane ?? null;
}

/**
 * The hotspots in the view the player sees now, in drawing order: an inside's
 * own, a fishing spot's own (8.20), or else the location's (a town's street),
 * each while its needs are met.
 * @param {GameState} state
 * @returns {Hotspot[]}
 */
export function hotspotsHere(state) {
  const loc = content.locations[state.location];
  if (!loc) return [];
  const inside = insideHere(state);
  const spot = loc.spots?.find((/** @type {{ id: string }} */ s) => s.id === state.spot);
  /** @type {Hotspot[]} */
  const written = (inside ? inside.hotspots : (!loc.town && spot?.hotspots) || loc.hotspots) ?? [];
  // The inn's crowd (8.34, D256), under the named people's own figures: just before the first of them, so those are
  // drawn over the crowd and tapped first; at the end where there are none (the big table).
  const crowd = inside ? crowdHotspots(state) : [];
  const at = written.findIndex((h) => h.person);
  const all = crowd.length ? (at < 0 ? [...written, ...crowd] : [...written.slice(0, at), ...crowd, ...written.slice(at)]) : written;
  return all.filter((h) => (!h.needs?.length || meetsAll(state, h.needs)) && (!h.go || h.otherwise || (spotKnown(state, state.location, h.go) && spotInDemo(state.location, h.go))));
}

/**
 * Can a hotspot be tapped at all? Scenery can't.
 * @param {Hotspot} h
 */
export function tappable(h) {
  return Boolean(h.event || h.go || h.guest);
}

/**
 * The tappable hotspot at a point in the play area, the topmost (the last
 * drawn) if several overlap; null for none.
 * @param {GameState} state
 * @param {{ x: number, y: number }} p
 * @returns {Hotspot | null}
 */
export function hotspotAt(state, p) {
  const here = hotspotsHere(state);
  for (let i = here.length - 1; i >= 0; i--) {
    const h = here[i];
    if (tappable(h) && p.x >= h.x && p.x < h.x + h.w && p.y >= h.y && p.y < h.y + h.h) return h;
  }
  return null;
}

/**
 * A hotspot tapped: its event starts, if it can; or the page is told where to
 * walk (`go`), as a building would take it (travel's to do, with its checks).
 * A speaker's calls go quiet (8.25), even when nothing else happens.
 * @param {GameState} state
 * @param {string} id
 * One of the inn's crowd (8.34) changes nothing: the page is told whom (`guest`), to show their name and a line.
 * @returns {{ state: GameState, events: GameEvent[], go?: string, guest?: string }}  The same state if nothing happens.
 */
export function tapHotspot(state, id) {
  const h = hotspotsHere(state).find((x) => x.id === id);
  if (!h || state.event) return { state, events: [] };
  // Its calls heard (8.25, D201): quiet until it asks for something new, whatever the tap then does.
  if (h.guest) return { state, events: [], guest: h.guest };
  if (h.chatter) state = quietCalls(state, h.chatter);
  if (h.event) return tapEvent(state, h.event);
  if (h.go && h.otherwise && !spotKnown(state, state.location, h.go)) return tapEvent(state, h.otherwise);
  if (h.go && h.go !== state.spot) return { state, events: [], go: h.go };
  return { state, events: [] };
}
