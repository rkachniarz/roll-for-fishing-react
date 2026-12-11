---
name: draw-sprite
description: Draw a sprite or icon for Roll for Fishing as code when there is no photo to start from - a fish, item or event icon, a scene sprite - with PNG previews for the owner beside the icons it should match. Use when the owner asks for new art, a placeholder icon, options to pick from, or a CR task's art without giving a photo.
---

# Drawing a sprite as code

All of the game's small art is code (D9): a grid of one-letter keys, one character a pixel, `.` for nothing, and a
palette that maps each key to a colour. Icons live in `src/scene/icons.js` (`ICONS`, their own colours in
`OWN_KEYS`), the scene's sprites in `src/scene/sprites.js`. This skill draws such a grid with a small pixel canvas,
renders previews to look at, and hands the owner something to mark up. Read `docs/art.md` first: its sizes and style
rules are the brief.

**Not this skill:** a photo to an icon is `photo-to-icon` (better from a photo, always ask for one if the thing exists
in life, D97). The fish that swim are drawn from their shape in `src/scene/fish-shapes.js` (D131), the painted spots
like `src/scene/pond.js`, face parts on the owner's template (CR-19). Use this skill when there is no photo, for
something that doesn't exist (a magic fish, a goblin gadget, a placeholder), or for options to pick from.

## The brief, from the repo

- **Sizes** (`docs/art.md`, "Sizes"): icons 32×32 (D98), event pictures 64×64 inside the round portrait's circle
  (D142), scene sprites at whatever the table gives, one drawing per distance (R7.3). Nothing is ever scaled.
- **Icons:** a one-pixel outline `k` (`#1b2b34`, from `KEYS`) all round, no gaps, nothing touching the square's
  edge. Weather icons have no outline. Fish face left, head up and left, tilted about 30° to fill the square (D98).
- **Hard pixels:** no anti-aliasing, no in-between edge colours, no transparency but `.`.
- **Palette:** there is no fixed palette yet (CR-9). Reuse before adding: the shared `KEYS`, then the colours of the
  icons it sits among (a sibling species, the same kind of item). A fish takes 10 to 14 colours besides the outline;
  an item fewer. Every own colour gets a note saying what it's for; the notes become the comments in `OWN_KEYS`.
- **Lit for a clear spring noon** (night, seasons, weather are tints laid over by code): never draw a night version.
- **Names:** an icon is `fish/<id>`, `item/<id>`, `event/<name>`, after the content id it belongs to. Content ids
  are permanent (D44), and so is an icon name once content points at it.
- **Facts:** what the real fish or thing looks like goes in `docs/sources.md` with how sure it is (D182); anything
  you made up goes on `docs/REVIEW.md` as a question (D76).

## 1. Look before drawing

`npm run sprite list` names every sprite and icon. Pick two or three the new one must sit beside (for a fish: its
nearest relatives, or fish of the same body shape) and preview them on their own once, so the new one matches their
size on the square, their shading and how much detail they carry:

```bash
node .claude/skills/draw-sprite/preview.mjs fish/brown-bullhead fish/weatherfish out=dist/sprite-drafts/refs.png
```

## 2. Draw it in a script

One script per sprite in `dist/sprite-drafts/<name>.mjs` (untracked, like `dist/verify/`), so a change is an edit
and a rerun, never a hand-edited grid. It uses `.claude/skills/draw-sprite/draw.mjs`:

| Call | What |
|---|---|
| `new Canvas(w, h)` | Empty grid of colours (`''` is nothing). |
| `px`, `rect`, `line`, `ellipse(cx, cy, rx, ry, c, deg)`, `poly(pts, c)` | Hard-edged shapes; a pixel is in when its centre is. |
| `frame(cx, cy, len, deg)` | A turned frame to draw a long thing along: `u` from the front end to `len`, `v` across, negative towards the back. `deg = 30` is the fish icons' tilt. |
| `profile(f, back, belly, bands)` | A body along a frame from its outline: `back(t)` and `belly(t)` its half-heights at `t` from 0 (snout) to 1, filled in bands from the back colour to the belly's. A wave added to both bends it (an eel's S). |
| `polyAt(f, pts, c)`, `pxAt(f, u, v, c)` | Fins, eyes, marks placed along the frame. |
| `map(fn)`, `swap(a, b)` | Recolour: a pattern on some bands, a merged colour. Patterns from pixel positions (`(x * 3 + y * 5) % 7`), never `Math.random` (D4). |
| `outline()` | The `k` outline round everything. Draw the eye, whiskers and other one-pixel lines **after** it, so they stay thin. |
| `flip()`, `turn(deg)`, `pad(n)`, `crop()`, `centre(w, h)` | Facing, tilt, room for the outline, placing on the square. |
| `fromFishShape(id)` | A fish's mechanical first draft from its swimming shape, turned and outlined. Quick, but thin and muddy: a start for a fish with a shape, not a finished icon. |
| `c.toDraft(name, notes)`, `saveDraft(path, draft)` | The game's form: rows of keys, own colours, notes by hex. Shared `KEYS` colours keep their letters (the outline is `k`). |

Fins first, then the body over them, then the pattern, then `outline()`, then the eye. `examples/` holds the first
ones, worked through with the owner: the golomyanka, the mainland eel and the sewer ratfish's icons, and the ratfish's
eight swimming frames (run them from the repo's root; they write into `dist/sprite-drafts/`).

What makes a 32-pixel fish read as a fish: the eye (2×2 dark with a light glint, or 1 pixel on a small head), fins in
a colour that stands off the body with a few ray pixels, banded shading from a dark back to a pale belly, and a
pattern only on the upper body, every other row. A thing's one telling feature (a bullhead's whiskers, an eel's long
fin) is worth exaggerating; detail beyond that is noise at this size.

## 3. Preview, one hand pass, stop

```bash
node dist/sprite-drafts/fish-<id>.mjs
node .claude/skills/draw-sprite/preview.mjs dist/sprite-drafts/fish-<id>.json fish/<sibling> out=dist/sprite-drafts/preview.png zoom=8
```

Each sprite gets a row: enlarged with a pixel grid, then three times on the dark theme's panel and the light theme's
tile (about a phone's bag slot), then real size on both. It also checks each draft: the size, keys without colours,
pixels on the edge, pixels meeting the background without an outline (fine for whiskers and a thin tail, on
purpose), too many colours, colours without a note.

Something that moves gets its frames as an animated PNG, which the owner can watch in a browser:

```bash
node .claude/skills/draw-sprite/preview.mjs anim dist/sprite-drafts/swim-<id>.png dist/sprite-drafts/swim-<id>-{0..7}.json zoom=8
```

Look at the preview once, fix what's wrong in the script, look once more, and stop. The owner's markup is the next
step and is cheaper than guessing (`docs/art.md`, "The loop"). When "how much" is open (a fin's size, how pink),
draw two or three options as separate drafts and put them in one preview: picking is easier than describing (D90).

## 4. Show the owner

Copy the preview PNG to where the owner will see it (in a project thread, `/mnt/project-files/<subdir>/` and attach
it), say in a line per sprite what is a guess, and ask them to pick or mark up. To mark up, the owner needs the grid
in the game first (step 5), then `npm run sprite export icon-fish-<id>`, draws on it in Paint, and you read it back
with `npm run sprite import art/icon-fish-<id>.png` (the `photo-to-icon` skill, step 5).

## 5. Into the game (when the owner says so)

1. `node .claude/skills/draw-sprite/preview.mjs code dist/sprite-drafts/fish-<id>.json` prints the grid and its
   `OWN_KEYS` entry with the notes as comments. Paste them into `src/scene/icons.js` in an `Object.assign(ICONS, …)`
   **after** `DRAWN_AT_16` (the trap at the top of the file), with a comment saying it was drawn as code with no
   photo, from what (a species' description, an idea of the owner's).
2. Point the content at it (`"icon": "fish/<id>"`), then `npm run content`. A scene sprite goes in
   `src/scene/sprites.js` instead, with any new colour named in `PALETTE` or its `KEYS`.
3. `npm test` (sizes, keys, that every icon exists), then `node tools/verify.mjs "art sheet"` and look at the icon on
   `dist/verify/art.png`.
4. **Placeholders:** art that stands in for the owner's art is listed under its `CR-n` task in `DEV_PLAN.md` (art isn't
   marked in `content/`; `docs/placeholders.md` says so). Guesses go on `docs/REVIEW.md`, facts on
   `docs/sources.md`.
5. A fish whose body no preset fits (legs, ears: the sewer ratfish) is drawn side on by a function of its own in
   `src/scene/fish-art.js`, picked by its shape's `body` (`axolotlSide`), ported from the agreed preview script; its
   shape's `top` and `bottom` still draw the views from the bank, above and behind.
6. A fish whose icon changes may want its swimming colours checked too: they are read off the icon unless its shape
   names its own (`src/scene/fish-art.js`), so look at it under "Fish that swim" on the art sheet.
