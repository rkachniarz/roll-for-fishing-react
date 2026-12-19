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
validated by schemas (D43). A 3D front end in JavaScript can import the engine and the generated content as they are;
any other engine would have to port them, with this repo's tests (`test/`) as the check that the port behaves the same.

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
- **The fish are seen below the surface,** as 3D models, when the weather and light allow (this game's swimming fish,
  R20, and the picture under the water, D159, are the 2D start).
- **Scenes, switched like an adventure game.** Myst and Obduction are the reference for moving through the world and
  for how the screen is presented: fixed places, one after another, not free walking. The story is decided by dice,
  sometimes, never by pixel hunting.
- **Places, people and interesting spots can be clicked,** in a fishing spot and in town, to go closer, as a hidden
  object game zooms in, though nothing is hidden to be found. A setting makes them glow faintly so the player knows
  where to click (R22). The closer scenes include the old cat's minigame and the fire with the stew.
- **Full screen, with the log over the bottom of the scene** (R16.8, open: Q-43 in DEV_PLAN.md).
- **The rod decides how casting plays** (R2.9). Every rod rolls for fishing; the first casting mechanic is WoW's:
  click a spot and the bobber lands near it, scattered by the rod's accuracy (R2.1).

## Scenes from plans

Every spot of this game is a 2D painting, drawn from the owner's photos (D100). For the 3D game each becomes a **plan**:
a simple model built from blocks (a block-out), laid out to match the painting and its photos, with the details that
matter drawn in. The inn already works this way here: a box block-out after the owner's own plan
(`src/scene/blockout.js`). Placeholder models stand in for anything not yet modelled, as placeholder art does here
(D105).

A spot's plan holds *(draft)*: a top view (shore line, water, reeds, trees, buildings, where the player stands), the
camera (height, facing, field of view, how far it may turn), the depth of the water and what lies under it, the
important details from the photos (each named, with the photo it comes from), and the clickable places with the closer
scene each opens. The plans are in `plans/`, one per spot, made by task 3D.2.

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

- **Which engine, and where the project lives.** *(draft)* Claude's recommendation would be three.js in a repository of
  its own, since it can import `src/engine/` unchanged; Godot or Unity would mean porting the engine. Q-45.
- **The bobber's size** in the owner's WoW view, measured (3D.3).
- **How far the player may look around** at a spot, and whether this game gets any of it (Q-44).
