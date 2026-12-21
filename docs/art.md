# Art: how we make it

How the owner and Claude make the game's art together (D90). The owner sketches and chooses; Claude turns sketches
into pixel art, offers options and keeps the look consistent. This guide is for both: the owner's part first, then
the rules the art follows, then Claude's checklist.

**Not here:** what a particular picture was read from or why a particular number (`docs/sources.md`), decisions
(`docs/decisions.md`).

## The loop

1. **The owner gives a photo** of what something should be, with a few words on what matters (D97). For things no
   photo shows, a sketch instead (see "Drawing for this game" below).
2. **Claude draws it** as code, keeping to the photo or sketch and to the style rules below.
3. **Both look at the art sheet**, `http://localhost:8001/art.html` (with `npm run dev` running). It shows every
   sprite and icon enlarged, the fish that swim, the sky and weather tests, the testbeds, and any open **trials**: two or
   three options side by side. It holds only what has a job (D282): the painted spots on their own are seen in the game,
   and the palettes are on the **colour sheet**, `http://localhost:8001/color-sheet.html`. Any scene on the art sheet
   can be saved as a PNG, to draw over. Each section folds away and is built only when opened,
   and the ones open last time open again; `#open=all` at the end of the address opens them all, `#seed=2`
   lays the scenery out differently.
4. **The owner marks up what's wrong or picks an option.** Exporting Claude's version and marking it in Paint
   ("change this", "delete that") avoids misunderstandings; words work too. Claude changes it and the sheet shows the
   new version.
5. **Once settled**, the chosen version becomes the game's and the trial is deleted. Numbers Claude picked go on
   `docs/REVIEW.md` for the owner to check, as everything else Claude decides does (D76); what a picture was read
   from, and why a number is what it is, go in `docs/sources.md` or beside the number (D182).

## Asking for changes

Any plain request works: "make the reeds more dense" is fine. Some kinds of request get there faster:

- **Ask for options.** "Reeds: give me three densities" puts A, B and C on the sheet, and picking is easier than
  describing how much. Options cost Claude nothing.
- **Point at it.** "The left reeds look like a fence; the right ones are fine." A comparison says more than an
  adjective.
- **Say how it should feel**, not how to do it: "lush and overgrown, like nobody cuts the bank" rather than
  "add 12 blades". Claude works out the pixels.
- **Name a reference:** your sketch ("like the top left of my drawing"), or a screenshot of a game whose look you
  like. Claude takes the feel from it, never copies it.
- **Draw on it.** Export the sprite, scribble on it in Paint, and hand it back (below). A rough edit is clearer than
  any description.

## Drawing for this game

**A photo comes first** when the thing exists in life (D97): a spot, a fish, a tree. Claude carries far more detail
from a photo than a sketch can hold, then the drawing gets marked up as below. Photos go in `docs/design/`, which
isn't tracked by git (local only, to keep the repo small); the pond (`photo-autumn-pond.jpg`) and the carp
(`photo-carp.jpg`) were the first.

There are two kinds of drawing, and both help.

**A sketch** is any size, in any tool, as rough as you like. It says what's there, where it goes and what colour it
is. Write notes on it ("this is a lily pad", "darker here"). Sketches go in `docs/design/` too, and Claude reads them by
eye. The scene's layout came from `docs/design/sketch-fishing-spot.png`.

**A real-size drawing** is drawn at the size the game uses, pixel for pixel, so it *is* the sprite rather than a
picture of it. This is the most useful thing the owner can draw. In MS Paint:

1. **Image → Resize**, untick "Maintain aspect ratio", choose **Pixels**, and set the size from the table below.
2. **Zoom in** to 800% (View → Zoom), and turn on **View → Gridlines**.
3. Draw with the **Pencil**. It sets one pixel at a time. The brushes blur their edges into in-between colours, and
   so does resizing a finished drawing, so avoid both.
4. Paint the **background magenta** (`#FF00FF`, Edit colours → Red 255, Green 0, Blue 255): that's "nothing here".
   White counts as a colour, since foam and highlights are white. If you've already drawn on white, say so.
5. **Save as PNG** or as **24-bit Bitmap** (.bmp). Never JPEG: it changes colours to save space. Avoid Paint's
   "256 Color", "16 Color" and "Monochrome" bitmaps for the same reason.
6. Put it in `art/` and tell Claude its name.

**Drawing over the scene** is how a whole spot gets worked on. Press **Save as PNG** under any scene on the art sheet
to get that frame at its real size (256×256, or up to 320×256 where the card shows the strips either side), open it
in Paint, and mark it up. Since the painted spots left the sheet (D282), only the open water, the sky's and the
trials' scenes have the button: a painted spot has no way out to Paint yet (DEV_PLAN.md, "Known gaps"). Then: paint what you want where you want it, or
scribble and write notes ("lily pads here", "too bright"). Save it in `art/` and tell Claude. Your marks land on real
pixels, so "here" means exactly there. A spot goes round this loop as often as it needs: your sketch first, Claude's
scene from it, then your marks on that scene, then the next version.

Colours don't need to match the palette exactly. Claude snaps near misses to the palette and asks about colours
that are really new.

**Face parts** (CR-19) are drawn on a template, so every part fits the same head and any nose goes with any eyes.
`npm run face-template` writes two into `art/`, with their lines taken from the game's code (`FACE_GUIDES` in
`src/scene/faces.js`):

- `face-template.pdf`: A4, two templates a page, one square to a pixel at 2 mm, for pencil. Print it at **actual
  size** (100%), not "fit to page". Draw one part per template, in lines and shapes only, since colours are swapped
  in the game; hatch where it should be darker. Scan it or photograph it flat, and put it in `docs/design/`. A JPEG
  is fine here: Claude reads it by eye and draws the pixels.
- `face-template-64.png`: 64×64, transparent but for the guides (the cut-off corners darkened, the oval head and
  shoulders in blue, the brow, eye and mouth rows outside the head). In Pixel Studio, open it, add a layer above it
  to draw on, and hide the guide layer before exporting the drawing as a PNG with a transparent background.

The guides follow the oval head; Claude fits each part to the other head shapes.

**To change an existing sprite**, start from the game's own copy:

```bash
npm run sprite list            # every sprite, with its size
npm run sprite export bobber   # -> art/bobber.png, at real size on magenta
npm run sprite export all      # every sprite
```

Type these in a terminal at the root of the repo. Open the PNG in Paint, zoom in, change it, save, and tell Claude.
Claude reads it back with `npm run sprite import art/bobber.png`, which prints the sprite as the code writes it and
lists any colour not in the palette with its nearest match.

## Sizes

The scene is **256×256** and is only ever enlarged by whole steps (×2, ×3…), so a pixel drawn is a pixel shown,
just bigger. On a screen with room to spare, strips either side widen it to fill the width, up to 320 (D93): the water,
the shore line, the waves and the weather carry on into them, and the reeds stand at the outer edges. Nothing the game
places goes in the strips.

| What | Size (pixels) | Notes |
|---|---|---|
| The scene | 256×256, up to 320 wide | Water about the top 86%, the sand below it. The strips either side are scenery only. |
| Bobber | 11×18 near, 9×13 far | The float's waterline is row 14 near, row 10 far. A bite shows only the top 12 / 9 rows (D94). |
| Splash | 15×5, 3 frames | |
| Waves | 5×2 far, 8×2 mid, 12×3 near; 2 frames each | |
| Reeds | 26×110 a side, 2 frames | Drawn by code today: a real-size drawing would replace it. |
| Icons | 32×32 | Items, fish, the button row, the weather (D98). Fish lie tilted about 30°, to fill the square. Older icons drawn at 16 show doubled until redrawn. |
| Swimming fish | 18 to 62 long, from the species' size unless its shape sets `len`; 8 frames to a beat | Drawn as code (D131), not by hand: see "Swimming fish" below. |
| Event pictures | 64×64 | Icons, `event/<name>` (D142), in a round portrait beside the event's title. Draw inside the circle: the corners are cut off. A person or creature in town sits on the **warm backdrop** (the owner's pick, from `event/old-cat`): a parchment-brown glow behind the head, dithered rings darkening to the rim, `#c9a77c` `#b8946a` `#a5825b` `#8f6f4d`. Kept for later pictures: **mist**, grey-green (`#b7bdb3` `#a6ada2` `#959d92` `#848c82`), and **dusk**, blue-grey (`#8f9bb0` `#7d89a0` `#6c778f` `#5b657d`). |
| Face parts | 64×64 layers | Stacked into a portrait from a person's recipe (D187, `src/scene/faces.js`), the face at 1.25 times the placeholders' first size (D190): draw on the template (`npm run face-template`); skin and hair are palette swaps, so draw them in the base colours. The silhouette parts matter most. |
| People in a scene | Found by trial in each scene | Part of the painting's scene, never on their own (D187): drawn over renders of a 3D stand-in fitted to the painting, one layer per part. |

Anything at two distances needs **one drawing per distance**. Nothing is shrunk in the game, because shrinking pixel
art smears it (R7.3). The far bobber is its own little drawing, not the near one made smaller.

## Style rules

The look so far, from the owner's sketches. A change to a rule is a decision (`docs/decisions.md`).

- **Hard pixels.** No blur, no soft edges, no half-transparent edges on sprites. Edges are stepped.
- **A small palette.** Every colour has a name (the colour sheet lists them, D282). Reuse a colour before adding a new one; a
  colour almost like an existing one *is* that one. A small palette is most of what makes pixel art look like pixel
  art.
- **Drawn for a clear spring noon.** Night, dusk, the seasons, cloud, rain and snow are tints and overlays the code
  lays over the whole scene. Don't draw a night version. A painted spot is the exception: it is painted per season
  (`PAINTINGS` in `src/scene/scene.js`, D118), seen in the game (no longer on the art sheet, D282).
- **Depth by size, paleness and count** (R7.4). Far things are smaller and paler and there are more of them; near
  things are bigger, stronger in colour and fewer. Water bands blend through a dithered row (a checkerboard of the two
  colours), never a hard line.
- **Outlines: icons yes, scene no.** Icons have a dark outline (`k`) so they read on the page. Weather icons don't,
  because they sit on the dark page as they are. Scene sprites have no outline; the bobber's rim is part of its
  design. A legendary fish may glow instead: Blackscale's icon and swimming outline are purple (D233).
- **The view is from the shore,** looking out; a painted spot is seen from eye level (D117). Things on the water lie flat: ripples are
  squashed ovals, flatter further out.
- **Little animation.** Two or three frames, flipped now and then: waves shimmer, reeds sway, the bobber bobs one
  pixel. Movement is in whole pixels.
- **Random but repeatable.** Scattered things (waves, sand streaks, reed blades) are placed by the `scenery` stream
  (D4), so the same seed draws the same scene and screenshots can be compared.

## Swimming fish

Every fish that swims is drawn as code (D131): `src/scene/fish-art.js` paints it from its shape in
`src/scene/fish-shapes.js` (a preset for its kind of body, its own fins, tail and pattern) and the colours of its
icon. A new fish needs a shape there; `test/fish-art.test.js` checks. To draw over one, `npm run sprite export
swim-<fish id>`. The art sheet's "Fish that swim" shows them all.

The same model draws every fish from above, in 16 directions, and from behind (D230): the preset's `above.width`
says how wide the body is along it. Not used in the game yet; made for the fish-race minigame. Export one with
`npm run sprite export above-<fish id>` or `behind-<fish id>`.

## Painting a spot from photos

The pond trial (`src/scene/pond.js`, now still water's scene, D115, D116) is painted as code from the owner's photos,
and it's the way the spots will be made (CR-1).

- **A season can be worked out from another season's photo** (the blind test of D116). What changes, and how, comes
  from knowing the plants: birch thins and yellows, pines stay dark, reed beds go tan from the tips, leaves lie on the
  water. Aim for a season that reads clearly as that season rather than for one particular day: the guessed autumn
  looked more like autumn than the one painted from the autumn photo, and the owner preferred that.
- **Light and water are where a guess goes wrong.** The guessed water came out too dark and slate where the real
  one was a light mauve-grey. When a season matters, one photo of it (even of another place) for the sky, the water
  and how far the season has gone is worth more than any number of close-ups.
- **Close-ups of single things** (a reed bed in winter, snow on a log) help with shapes, not colours. Take colours
  from one photo per scene, so they agree.
- **A photo of the same place in another season beats working it out:** the reedy shore's winter comes from the
  owner's November photo (D118). Photos taken under heavy cloud come out darker than the place looks; lighten them.
- **Turning a spot to winter without a photo** (CR-23). Learned from setting the owner's winter photos of the still
  water (`docs/design/photo-winter-pond.jpg`, `photo-winter-cattails.jpg`) beside the autumn one (D245), for the
  spots that will never have a winter photo:
  - **Winter is lighter and greyer than autumn, not darker.** Colour drains out, but snow and a pale overcast lift
    everything. The contrast comes from dark things against white: the evergreens, the cattails' heads, wet bark.
  - **Evergreens become the darkest thing in the picture,** a cold blue-green, with snow on the tip and along the top
    of each tier on its lit side.
  - **Broadleaf crowns and scrub lose their colour, not their mass.** Seen from a distance a bare crown is still a
    shape: a lace of twigs in grey, mauve and the reddish purple of willow and alder shoots, flecked with snow. Keep
    the autumn shapes and repaint them; don't hollow them out. Too many flecks reads as noise: a few along the top,
    very few inside.
  - **Dead reeds and cattails bleach to pale straw,** lighter than their autumn tan, while the cattails' heads stay
    near black and often wear a cap of snow. The leaves snap partway up and fold over at sharp angles.
  - **Beech and young oak keep their dead leaves** (marcescence): the only warm colour left, a rusty brown.
  - **Birch bark stays white;** snow sticks along the upper side of leaning trunks and lies on boughs that run more
    across than up.
  - **Anything flat and facing up gets a rounded white cap,** a pixel or two deep, shaded along its lower edge: logs,
    stumps, banks, rocks.
  - **The water stays open (D149)**: it turns a colder grey and mirrors a pale overcast, with fewer leaves on it and
    fewer glints.
  - **Dead reeds stay pale straw all winter,** with or without snow. The owner's November photo showed them dark
    brown, but that was the heavy cloud; their close-up shows them straw, and the reedy shore's winter follows the
    close-up (D246). With no snow the rest of a winter spot is darker and browner than with snow, but the reeds
    don't change.
- **Reeds through the year** (CR-24, D246), for any painting with reeds:
  - **Cattails:** in summer (June, July) the head is a green-brown spike with a gold male spike of pollen above it;
    in autumn a velvet brown cigar, a few bursting; in winter near black and the strongest dark in the reed bed,
    more of them bursting, capped with snow when there is snow; in spring last year's heads stand faded among the new
    green, mostly in tatters of white fluff.
  - **Common reed:** plumes come in late summer, purple-brown and thin; by winter they're seed, pale silvery buff
    and fuller, and they stand all winter on the bleached stems.
  - **Sedge** has no showy heads at this size: leave it plain.
  - At painting size a head is two or three pixels; what makes it read is contrast with the stalks behind it, not
    its shape.
- **No sky, and facing the spot's way.** A spot is painted down to its horizon only; the sky layer draws the sky,
  the sun, the moon and the clouds behind it (D169). It faces the compass way the spot has in its `look.facing`
  (D166), so the land and the light agree with where the sun and the moon stand.
- **Leave room for the wind's direction.** The trees and reeds painted so far lean and sway one fixed way, while the
  wind now comes from a direction (D176) that the waves already follow (D177). The owner wants the painted plants to
  follow it too (2026-11-21): paint new spots so their lean and sway can change with the wind, not baked one way.
  Not built yet (CR-2).
- **The art sheet keeps at most 16 live scenes:** the browser drops the oldest WebGL canvas after that, and the
  "no page errors" check fails. A new card means taking one off, or drawing some as still images.
- **A section on the art sheet needs a job (D282):** a test, a testbed, a trial, or art to review (the sprites, the
  icons, the fish that swim). Every section opened costs load time, and the browser checks open them all and wait 30 s
  for the lot (`ART_SHEET_TIMEOUT` in `tools/verify.mjs`). A scene only to look at belongs in the game, a palette on
  the colour sheet (`src/color-sheet.js`).

## For Claude: changing art

- Read the owner's sketch or drawing first, and keep to it. Where it's silent, follow the style rules above, and put
  each guess on `docs/REVIEW.md` as a question; what it was read from and how sure it is go in `docs/sources.md`
  (D182).
- When the owner's request leaves "how much" open, **offer a trial** rather than one guess: add the knob to
  `SceneLook` (`src/scene/scene.js`), with the game's current value as its default, and add the options to
  `src/art-trials.js`. When the owner picks one, make it the default, delete the trial, and remove the knob unless
  something else uses it.
- With no photo to start from (a made-up fish, a gadget, a placeholder, options to pick from), follow the
  draw-sprite skill (`.claude/skills/draw-sprite/`): the sprite drawn in a script on a pixel canvas, previewed beside
  the icons it sits among.
- A real-size drawing becomes a grid via `npm run sprite import` (`keys=icons` for an icon, `bg=ffffff` for a
  drawing on white). Snap near-miss colours to the palette; ask about genuinely new ones, and name any that stay.
- A marked-up scene from the art sheet's **Save as PNG** is read by eye: compare it with the same scene (its file name
  says which caption and seed) and change the code to match the marks.
- Look before saying it's done: `node tools/verify.mjs "art sheet"` writes `dist/verify/art.png`, the whole sheet.
  Read it, and the scene screenshots in `dist/verify/` when the scene changed.
- A sprite named in `tools/sprite-png.mjs` (`sprites()`) should also be on the art sheet (`src/art.js`), under the
  same name.
- Large pictures, such as future backdrops per spot, are the hardest to draw well as code. Event pictures are icons
  at 64 (D142), made from a photo like any icon. For the large ones, prefer the owner's real-size drawing or a CC0 pack (credited in `assets/CREDITS.md`, D9), fitted to the
  palette.
