# The still water in 3D: a prototype

A stand-alone three.js page that shows what the game's close-up fishing view (D270) could look like in 3D,
for the 3D handoff (`docs/3d/README.md`, D267, D268). It runs the game's own engine at the still water: every
cast, bite, hidden roll, strike, d20, catch and pool fish is `src/engine/`'s. Nothing in `src/`, `content/` or
the game's pages was changed for it.

**Not here:** the brief for the 3D game (`docs/3d/README.md`), why the close-up works as it does (D270 in
`docs/decisions.md`), the 2D still water (`src/scene/pond.js`), the casting mechanics' requirement (R2.9 in `docs/spec.md`).

## Opening it

It must be served (ES modules), from the repo root:

```bash
npx serve . --listen 8421
# http://localhost:8421/prototypes/3d-still-water/
```

URL options: `?rod=click-scatter|tap-release|drag-throw` (the rod, and so the view, to start with),
`?seed=N` (default 7), `?wait=MS` (fixes the bite delay, as the game's `?wait`), `?snap=0` (no palette snap),
`?outline=0` (no outlines), `?box` (draws the engine's water box on the water, dotted yellow).

Keys: Space strikes with the line out (casts anywhere on the water with it in), Escape gives the line up
(`reelIn`), 1 2 3 switch rods.

**The check:** `node prototypes/3d-still-water/check.mjs` serves the repo on :8421 (`PROTO_PORT` to change it),
plays every rod on a phone (427×900 CSS px, devicePixelRatio 2.625, touch) and a desktop (1280×800) in headless
Chromium: casts, taps the water away from the bobber with the line out (must do nothing), waits for the
splash, taps the bobber, answers a fish's manoeuvre, until a fish is caught or gets away. It fails on any page
error. Screenshots land in `shots/` (untracked): `<device>-<rod>-idle|swing|pull|waiting|bite|outcome.png`.
`PEEK=1` takes only the idle shots.

## The three rods, each with its own view

| Rod | View | How it casts |
|---|---|---|
| **Click & scatter** | **The close-up** (D270): first person on the bank, water filling the screen up to the far reed bed and the hill's foot. | WoW's (R2.1): tap the water, and the engine scatters the bobber round it by the rod's `castScatter`, a wild cast included. The real engine mechanic. |
| **Tap & release** | **The middle view**, over the player's shoulder: the player, the near reeds, the water out to the far reeds. | Press on the water and hold: a needle sweeps the swing meter and back (1.4 s). Let go as it crosses the middle (the green band): the nearer, the tighter the scatter (0.3× to 2× the rod's `castScatter`). The scatter disc shows round the aim while held, solid in the sweet spot. You can slide the aim while holding. |
| **Drag & throw** | **The wide view** of the whole spot from high behind the bank: the pond, the birch, the log, the reed bed, the hill. | A slingshot: press anywhere, drag back (down) and let go. The throw goes opposite the drag; how far you pull sets the distance (up to the box's far row), its angle where. A dotted arc and a ring show the landing while you pull. Pulled past full, the arc turns red and the throw wobbles off line (a wider scatter). |

In every view, with the line out **only a tap on the bobber strikes** (D270); a tap anywhere else does nothing.
The bobber's hit area is its sprite plus 8 art pixels round it (about 13 CSS px on the phone). A fish's
manoeuvre (D141) shows as a second splash: tap the bobber again.

## What is the engine's, and what is the prototype's

**The engine's, unchanged:** `newGame`, `travel` to `lake/still-water`, `castLine` (with `aim` for click &
scatter, `landing` for the other two), `tick`, `strikeLine`, `reelIn`, `releaseFish`, the pool (`tended`,
`shadowsOf`, `state.escaped`), `valuesFor` (the rod's `castScatter`), `scatter`, `diceFrom`, the content and
`t()` for names. The log shows the engine's events; the d20 line is the fishing roll the game always shows
(R5.1), the hidden rolls stay hidden.

**The prototype's only:**

- **Tap & release and drag & throw** (R2.9, D269: no such mechanic is in the engine yet). The page works out an
  aim and a radius, draws the landing with the engine's own `scatter` from the state's `scatter` stream
  (`tended` first, then `diceFrom`, its `commit()` stored: the trap in CLAUDE.md), and hands it to `castLine`
  as `landing`. So the engine still rolls everything on the line, but **a given landing skips the wild cast**
  (`castLine` rolls it only when it chooses the landing itself); a real mechanic in `CASTS` would get it.
- **The mapping between the engine's water and the 3D water** (`toWorld` / `toEngine` in `world.js`): the
  still water's box (40..216 × 128..185) laid on the pond as a wedge in front of the player, its far row 40 m
  out, its near row 1.6 m out, each row the same share further than the last, its columns across the
  close-up's view at that distance. The close-up sees the whole box.
- **Events and the bucket answer themselves**: the welcome and any event take their last choice, a minigame is
  skipped, a full bucket lets the new fish go. The log says so each time.
- **The fish's movements**: where each fish is, and which show as shadows, is the engine's; their wandering
  round that place, the line's fish coming to the bobber before the bite, being pulled to the bank or darting
  off, are cosmetic, from the `scenery` stream (D4). Nothing uses `Math.random`.

## How it looks (the calls the owner should check)

1. **Pixels.** The scene is rendered small and shown at a whole number of device pixels per art pixel (D10):
   about 1.6 CSS px each, like the 2D game's 256 across the phone's 427, so 4 device pixels on the owner's
   phone (a render 280 wide), 2 on a 1280-wide desktop (capped at 640 wide). No smoothing anywhere.
2. **Palette snap and outlines.** A post pass snaps every pixel to the still water's autumn palette
   (`palette.js`, a copy of `POND` from `src/scene/pond.js`, plus a few darks) and darkens the near side of
   every jump in depth, as a drawn outline. Both can be turned off (`?snap=0`, `?outline=0`) to compare.
3. **Flat-shaded block-out after the photo** (`docs/design/photo-autumn-pond.jpg`): a wooded hill of pines and
   autumn broadleaves (some birches), a reed bed thick along the far shore, the birch leaning in on the left,
   the fallen log and a tangle of sticks, floating leaves, the beech spray hanging in at the top right of the
   close-up, common reeds in the near corners, grass tufts on the bank. Textures are canvas pixel art in the
   palette (reeds, birch bark, leaves); the ground is coloured per face from broad noise patches.
4. **The water** is one sheet with its own shader: the pond's greys, darkest near, ruffled bands of sheen, now
   and then a glint, and a real mirror (a second, half-size render from under the surface, clipped at the
   waterline) so the hill and the reeds hang upside down in it, toned down as the 2D painting tones its
   reflection down. Clearer near the bank, a mirror far off. Rings spread where the bobber lands, on a bite, and
   now and then where a fish rises.
5. **The fish under the water** are the game's own fish seen from above (`aboveFrames` from
   `src/scene/fish-art.js`, 8 swim frames) on a card lying flat at the fish's depth (from its `swims`: surface
   0.18 m, upper 0.4, lower 0.75, bottom 1.25), so the 3D view foreshortens them. A fish the engine doesn't show
   as a shadow keeps half a metre lower and dimmer. They are drawn after the surface and faded by depth and by
   distance (the far water's glare hides them). **They are three times life size** (0.45 to 1.5 m), as the 2D
   game's shadows are larger than life; at true size a roach in the middle of the box would be two pixels.
6. **The bobber** is the 2D game's sprite, never scaled (R7.3), drawn over the render: the close-up's
   `BOBBER_CLOSE` (19×29), which the check measures at **29×44 CSS px on the phone**, D270's WoW size; the
   middle view uses `BOBBER` (17×27 CSS px there), the wide view `BOBBER_FAR` (14×20). Its size doesn't change
   with distance in a view, as WoW's barely does. The line runs from the rod's tip (off the top right in the
   close-up) to the feather.
7. **The cameras.** The close-up looks 27° down from eye height on the bank, its field of view 72° tall
   (widened on a narrow screen so the box fits across); on a phone the far reeds and the foot of the hill show
   at the top, no sky (in the 3D game the player could look up for the weather). A tall phone would need a very
   tall view to fit the wider views across, so past 82° the sides are cut instead. Switching rods flies the
   camera between views (0.7 s).
8. **The log** sits over the bottom of the scene as WoW's chat frame (R16.8), white text with a shadow, the last
   seven lines.

## What it found

- **The engine's scatter is a disc in the box's pixels, and the box's rows cover far more metres in depth than
  its columns do across** (the far row is 40 m out, the near one 1.6 m; across, the box is about a metre wide near
  and 24 m far). In the close-up that disc looks round, as it does in the 2D painting; seen from the middle or
  wide view it is a tall ellipse (the tap & release ring shows it). A 3D game would want the scatter in metres
  on the water, which means the engine's water box becoming a plan's water in metres (3D.2), or the mapping
  being part of each spot's plan.
- **The fish's approach tells what is on the line before the bite**: only a fish swims up to the bobber; junk,
  treasure or an empty hook just splash. The 2D game shows nothing of the line before the splash (D63). Either
  keep it as a tell (a skill could even reveal it), or send a fish of the pool to nose at the bobber for every
  line.
- **The close-up wants the bobber nearer the middle distance**: with the rows spaced by distance, the middle of
  the box is about 8 m out; the near quarter of the screen is the bank and the water at the player's feet.

## What I'd do next

- Look up from the close-up (drag up) to the sky and the weather, and a little round, as `docs/3d/README.md`
  plans; clouds and rain from the game's weather; seasons from the pond's other palettes.
- Fish as small 3D models (the `aboveModel` points already give a body) instead of flat cards, so they turn
  and roll; the bite as the fish rising and taking the bait.
- The pool's fish as shadows only at first, coloured at the wizard's second look, as the 2D game does (D139).
- Put the two new mechanics into the engine's `CASTS` (R2.9), with the wild cast, so the page only hands in the
  aim and the swing or pull, and none of this file's casting maths is needed.
- A plan for the still water (3D.2) laid out from the photos in metres, with the box replaced by it.
- A wider desktop close-up (the 72° field is wide on a 16:10 screen) or a narrower one with a little look-around.
