# The 3D game: the handoff

The brief for a second project, the 3D version of Roll for Fishing, written here while this game goes on (D267). Once
a 3D project starts, this folder is what it gets: what the game is, what carries over unchanged, how it should look,
and a plan of every spot.

**Not here:** this game's requirements (`docs/spec.md`), why they are so (`docs/decisions.md`), the work still to do
on the handoff (DEV_PLAN.md, "The 3D handoff", tasks `3D.n`), where real-world facts came from (`docs/sources.md`).

**Status:** a first draft (2026-12-19), from the owner's dictation. The open questions are at the end; anything marked
*(draft)* is Claude's reading, not yet the owner's word.

## What the game is

A tribute to World of Warcraft fishing crossed with tabletop dice, set in a fantasy Kashubia (`docs/ideas/kashubian-lore.md`).
Timing earns you the roll; the dice decide the catch (`docs/spec.md`, Vision). Around the fishing, the game simulates a
small kingdom, its fish and its plants, on a map with other small kingdoms and forces, which change whether the player
takes part or not. Simply fishing and helping the neighbourhood is a full way to play: **empathy costs, but is
rewarded.** The measure of done is mechanical perfection, as the owner judges it.

## What carries over unchanged

**The mechanics.** The fishing and everything under it (the cast, the hidden dice, the fight's d20, fish, items,
classes, events, weather, time, the world sim) are kept as they are; only the presentation is new. They live in
`src/engine/`, which was built to be carried: plain JavaScript with no DOM and no clock (D7), every random draw from a
named seeded stream (D4, D53), the line's outcome rolled when it goes out (D63), and content as data in `content/`
validated by schemas (D43). The 3D front end imports them as they are.

**The engine: three.js, in a repository of its own** (D268), importing `src/engine/` and the generated content as
they are, with this repo's tests keeping the two in step.

**What the scene is told, and what it must not decide.** The scene animates the engine's state and never holds the
game up (R7.6); nothing it does may change an outcome (D4). Its cosmetic randomness comes from the `scenery` stream so
screenshots stay reproducible.

## How it should look

- **Like WoW, with its own flavour.** A 3D world in painting styles. **The first style is this game's pixel art**
  (`docs/art.md`): low-resolution renders shown with whole pixels (D10), flat shading, outlines, colours snapped to the
  palette. Task 8.14 of this game already plans exactly that render (three.js, unsmoothed, outlined, palette-snapped)
  for its town figures, and is the first trial of it.
- **First person at the water, a semi-static camera.** The owner fishes in WoW in first-person view with an enlarged
  bobber; the scene is framed so the bobber shows at that size (task 3D.3 measures it). The player can look around a
  little, but always faces mostly the same way.
- **The camera's eye height follows the player's people** (D277): dwarves the shortest, humans average, orcs the
  tallest, a small difference that changes how the water and the bobber look from where the player stands. The
  heights are a knob, `eyeHeight` in metres per people in `content/rules/peoples.json` (dwarf 1.25, human 1.6, orc
  1.8), read with `eyeHeight(people)` from `src/engine/peoples.js`; Claude's guess, and this game draws nothing with
  them. A spot's plan gives its camera's height for a human; the other peoples' are that less or more by the
  difference.
- **The fish are seen below the surface,** as 3D models, when the weather and light allow (this game's swimming fish,
  R20, and the picture under the water, D159, are the 2D start).
- **Scenes, switched like an adventure game.** Myst and Obduction are the reference for moving through the world and
  for how the screen is presented: fixed places, one after another, not free walking. The story is decided by dice,
  sometimes, never by pixel hunting.
- **Places, people and interesting spots can be clicked,** in a fishing spot and in town, to go closer, as a hidden
  object game zooms in, though nothing is hidden to be found. A setting makes them glow faintly so the player knows
  where to click (R22). The closer scenes include the old cat's minigame and the fire with the stew.
- **The water is fished from a close-up** (D270): a spot's scene is the overview, and a click on its water goes
  closer, the water filling most of the screen, the bobber at WoW's size on the owner's phone (about 32×48 CSS pixels
  of 427, from the owner's screenshot of WoW in a phone's resolution). Only a click on the bobber strikes. **From the
  close-up the player can look up to see the weather** (the owner, 2026-12-19); this game's close-up is water to the
  top, since looking around is the 3D game's only (D268). **A spot may have several close-ups** (the owner,
  2026-12-19): with a plan of the scene, each is only another camera on the same water (the jetty, the reeds); this
  game has one per spot (behind `?closeup` since D271).
- **Full screen, with the log over the bottom of the scene** as WoW's chat frame, text with a shadow (R16.8, D268).
- **The rod may decide the view too** (the owner, 2026-12-19): drag to cast fishing from the whole spot rather than
  the close-up, or each type of rod with its own type of view, so that each feels its own; a camera per rod type on
  the same plan.
- **The rod decides how casting plays** (R2.9). Every rod rolls for fishing; the first casting mechanic is WoW's:
  click a spot and the bobber lands near it, scattered by the rod's accuracy (R2.1).

**A first prototype** (2026-12-19): `prototypes/3d-still-water/`, the still water in three.js on the real engine,
three rods each with its own view; its README says what it found, among it that the engine's scatter is a disc in
the water box's pixels, which a 3D view stretches, so the plan's water (3D.2) wants scatter in metres.

## Scenes from plans

Every spot of this game is a 2D painting, drawn from the owner's photos (D100). For the 3D game each becomes a **plan**:
a simple model built from blocks (a block-out), laid out to match the painting and its photos, with the details that
matter drawn in. The inn already works this way here: a box block-out after the owner's own plan
(`src/scene/blockout.js`). Placeholder models stand in for anything not yet modelled, as placeholder art does here
(D105).

A spot's plan holds *(draft)*: a top view (shore line, water, reeds, trees, buildings, where the player stands), the
camera (height, facing, field of view, how far it may turn), the depth of the water and what lies under it, the
important details from the photos (each named, with the photo it comes from), and the clickable places with the closer
scene each opens. The plans will be in `plans/`, one per spot, once task 3D.2 settles their form.

| Spot | Painting in this game | Plan |
|---|---|---|
| Reedy shore | `src/scene/reedy.js`, faces east | not yet |
| Still water | `src/scene/pond.js`, faces north-east | not yet |
| Swamp | `src/scene/swamp.js`, no sky | not yet |
| River mouth | `src/scene/river.js` (placeholder), faces east | not yet |
| The outflow (sewers) | `src/scene/sewers.js` | not yet |
| The inn, the big table | `src/scene/blockout.js` (the owner's plan) | the block-out is the start |
| The square, your room, the Alchemist | placeholder squares | not yet |

The spots out of the demo (`docs/locations.md`) get plans once they are painted.

## Open questions

- **The bobber's size** in the owner's WoW view, measured (3D.3).
- **How far the player may look around** at a spot (this game gets none of it, D268).
- **When the project starts.**
