---
name: minigame-prototype
description: Prototype a minigame for Roll for Fishing as one stand-alone HTML page that is fun on its own and already in the game's shape, so Claude Code can port it into the repo almost by copying. Use when the owner wants to try out, build or tune a minigame, a small arcade game, or a "game inside the fishing game", or brings back a prototype made this way to change it.
---

# A minigame prototype for Roll for Fishing

The owner makes minigames in two steps. First they find the fun here, in a stand-alone page they can play, change and
replay at once. Then Claude Code ports it into the game's repo, using a checklist made for pages built from this
skill. The page is also kept as a little game in its own right, so it has to stand on its own.

Your job is the first step: a page that plays well, **written in the game's shape**, so the port changes almost
nothing about how it plays. Last time, the prototype was 800 × 560, used `Math.random` and mixed its rules into its
drawing. The port had to scale it to 256 × 256, which changed the feel, rebuild its randomness and pull it apart. This
skill exists so that doesn't happen again.

## The game it goes into

A pixel-art fishing game for phone and desktop: cast, watch the bobber, strike, roll a d20 to land the catch. It has a
tabletop feel (named dice, rolls shown as "17+", then "19 Hit!"), and its UI copies World of Warcraft. A **minigame** is
something an event switches to without warning ("Help the fish" turns into a game). It ends **won or lost**, and the
event goes on to a slide for either result.

## First: check for a newer build

The game changes often: new fish, newly painted spots, new rules. This skill carries a snapshot, `reference/`, made
from the game's code on the date in `reference/version.json`. At the start of a session, and before you rely on
the reference, **check for a newer one** if you can fetch web pages:

1. Fetch `https://rkachniarz.github.io/roll-for-fishing-react/minigame-kit/version.json`.
2. If its `commit` differs from `reference/version.json`'s, the game has moved on. Read the live
   `…/minigame-kit/style.md` instead of `reference/style.md`, and the live `…/minigame-kit/SKILL.md` for changes to
   these instructions. The pictures are at `…/minigame-kit/pictures/<the same file names>`.
3. Tell the owner, in a line, that a newer skill is at `…/minigame-kit/minigame-prototype.zip`, to upload in place
   of this one.

If you can't fetch, say so once and work from `reference/`.

## How the game is seen

Look at `reference/pictures/` before drawing anything: every fishing spot, the page on a phone and a desktop, and the
minigames there are so far. `reference/style.md` has the facts: the places and the fish that live there, every
species with its size, rarity and whether it is a predator, the colours, the type, the sizes of things, the style
rules, the sounds, the owner's own writing to match, and what is still a placeholder.

- **The fishing view** is a painted spot seen from the shore, across the water to a horizon: sky above, water below,
  the bobber out on it, fish moving under the surface. It is 256 × 256, widened by scenery strips to up to 320 on a
  wide screen. Seasons, weather, the time of day and the wind change it.
- **Under the water** is seen side on (the tank, the dive, the fish that can't swim).
- **The page around it** (log, buttons, panes) is HTML in the style of World of Warcraft, with two fonts to choose
  from: Alegreya Sans and Pixelify Sans.

## What kind of minigame

A minigame can look any way it needs to: **over a spot**, or **a view of its own** from any angle (side on, top down,
a board). What it changes is how much work the port takes on the game's side, and that work is fine: we are making
the game's data and art as we go. Say which kind it is in the spec, and tell the owner which kind their idea is when
it isn't obvious.

- **Over a spot (cheap to port).** Drawn on top of a spot's painting, with the sky and water still moving: the water
  devil throwing exploding fish, or something like shooting things out of the sky over the lake. The game already
  has, for free: the spot's painting and its horizon row; the sky, with the weather, time of day, sun, moon and
  clouds; ripples and rings on the water; the bobber, near and far; a splash; every fish species' side-on swimming
  art; a d20 and a d6 rolled on the scene; floating words in the roll, ok, bad and wild tones; a whole-pixel shake;
  and a 32 × 32 icon for every fish and item. Set `SPOT_PICTURE` in the template to a spot's picture so it looks like
  the game while you prototype.
- **A view of its own (more work).** A new scene: new backdrop, new art, maybe new rules for the game's engine. A
  top-down pond, a river from above, a board of tiles. Draw the whole scene in BACKDROP and DRAW. Reuse what the game
  has where it fits (the fish's colours from their pictures, the palette of the spot it happens at), and list in the
  spec what the game will need that it hasn't got ("top-down art for 3 fish", "a river seen from above").

Whatever the view, the contract below still holds: 256 × 256, whole pixels, the game's dice.

## Start from the template

Start every new prototype from `template.html` in this skill. Copy it whole and make it the page, as an HTML artifact
when you can. It is one self-contained file: no libraries, no image files, no network (a spot's picture goes in
as a `data:` URL, in `SPOT_PICTURE`). It already plays a small
example game (falling minnows), so the owner can see it working before anything changes. Replace the example; keep
the frame.

The template has these sections, marked `// ===== NAME =====`. Keep the sections, their order and their names: the
port works section by section.

| Section | What goes there | Rules |
| --- | --- | --- |
| SPEC (the comment at the top, just inside `<head>`) | The game in the owner's words, for the port | Update it whenever the game changes |
| RNG | The game's own random numbers and dice | **Never edit.** It is a copy of the game's code |
| WORDS | Every word the page shows | Words only, `{name}` to fill in |
| KNOBS | Every number the game is tuned by, one comment each | Mark each one (owner) or (guess) |
| SLIDERS | The Knobs panel's ranges | One entry per knob worth tuning by hand |
| RULES | `start`, `step`, `tap` (and `release`, `move`, `leave` if needed) and their helpers | The contract below |
| DRAW | `drawRun`, `speak`, `COLOURS`, pixel patterns | Whole pixels, never scaled |
| BACKDROP | What the game draws behind | Over a spot: set `SPOT_PICTURE` and `HORIZON`. Own view: the whole scene |
| PAGE | The loop, input, scale, Knobs panel | Change only what the game needs, and say why in the spec |

## The contract: what makes the port easy

These are the game's rules, not preferences. Breaking one means the port has to rewrite that part.

1. **The play area is 256 × 256 pixels**, and distances are in those pixels. Times are in seconds. Don't design at
   another size and scale it down: the feel changes.
2. **The rules are pure functions.** `start(seed, view)` returns a new run, waiting for the first tap or key.
   `step(run, dt, view)` returns the run `dt` seconds later. `tap(run, point)` takes a tap at a point in the play area,
   or `null` for Space; the first tap or key only starts the run. `run.over` is `null` while it plays, then `'won'` or
   `'lost'`. Nothing happens before the first tap. Only when the game needs them, three more, which the template's
   page calls if they exist: `release(run)`, the press let go (a game played by holding); `move(run, point, down)`,
   the pointer moved over the play area, `down` while pressed, `null` once it left (a game played by dragging); and
   `leave(run)`, the Leave button or Escape, for a game that never ends by itself (the page shows the button only
   then). A countdown before play starts lives in the run too (`run.countdown`, seconds left), so the port can tell
   it apart from play.
3. **The rules never read a clock** (`Date.now`, `performance.now`), never touch the page, and **never use
   `Math.random`.** Every random draw comes from the run's own stream through `draw(run)`, or from a named die such as
   `rollD20(run)`, so the same seed and the same taps replay the same game. The page may use other randomness only
   for looks (`scenery` in DRAW).
4. **Dice are named functions** (`roll20`, `roll6`, `roll2d6`… in the RNG section's `diceFor`), never a generic
   `roll('2d6')`. A die rolled by the rules follows `rollD20`'s pattern: a stream from `run.rand`, the die, and the
   stream's state saved back.
5. **A run is plain data** (numbers, strings, arrays, plain objects). No classes, functions or DOM inside it.
   `structuredClone` must copy it.
6. **What the page shows once** (a splash, a roll's words, a bang) goes into `run.fx` through `show(run, {...})`,
   with an id. The page shows each new id once. The rules decide everything; `speak` and `drawRun` only show it.
7. **One result, won or lost.** The game takes nothing else back from a minigame. If a game really needs more (a
   score, how many fish were saved), write it under "Needs from the game" in the spec rather than building it in.
8. **Every number is a knob**: in `KNOBS` with a comment saying what it does, and **(owner)** if the owner set it,
   **(guess)** if you picked it. A guess never gets dressed up as fact. Numbers in the rules other than 0, 1 and 2
   belong in KNOBS.
9. **Walls come from `view`**, never from 0 and 256. In the game a wide screen shows more than the 256 play area
   (`view.left` below 0, `view.right` above 256). Anything that bounces off or spawns at the edges uses `view`.

## Looks

- **Facts from the reference, never made up.** Colours, sizes, fish and their habits, places and words come from
  `reference/style.md` and the pictures. When something the game needs isn't there (how a fish looks from above,
  a place nobody has painted), draw a placeholder and write it in the spec as **TBD**, under "Needs from the game".

- **Whole pixels, never scaled.** Draw only with `px(x, y, w, h, colour, alpha)` and `pattern(rows, x, y, colour)`,
  at whole-pixel positions. Something that looks nearer or further is a **separate drawing per size** (the water
  devil's fish come in five sizes, each its own drawing), never a scaled one. Mirroring is fine.
- **Placeholders are welcome:** squares, triangles, a 7 × 6 heart as a pattern of `#`s. The owner draws the real art
  later, so don't spend effort on art. List every placeholder in the spec.
- Colours go in `COLOURS`, by name.
- **Phone first:** a tap is the main input, targets are generous (a tap margin knob), and Space does something sensible
  on a desktop. A short hint shows until the first tap.
- Rolls show the way the game shows them: the number needed ("17+") floats up first, then the roll and the result
  ("19 Hit!"), in the `roll`, `ok` and `bad` tones.

## Working with the owner

- **The owner tunes by hand.** Keep the Knobs panel working (the K key or the Knobs button) and give every knob worth
  trying a slider in `SLIDERS`. When the owner pastes numbers from "Copy the numbers", put them into `KNOBS` and mark
  each changed one (owner).
- **Ask multiple-choice questions**, with your recommendation first and marked as recommended, rather than listing
  questions in prose.
- **Small steps:** one change, then let them play it. Say what changed in a line or two.
- Never give time estimates. Never present a guess as a fact or a number with nothing behind it.
- `#seed=123` at the end of the page's address replays a seed, so the owner can report "seed 123 is unfair".

## Handing it over

When the owner is happy, bring the page up to date for the port:

- [ ] The SPEC comment at the top: name (a short id like `fish-bombs`), view (over which spot, or its own and
      from which angle), the game in a sentence or two, win and lose, input, dice, which numbers are the owner's,
      the placeholders, ideas for the event around it, and "Needs from the game": art, rules or data the game
      hasn't got yet ("a top-down pike", "a score"), each marked TBD.
- [ ] Every knob marked (owner) or (guess).
- [ ] RNG untouched; no `Math.random`, `Date.now` or `performance.now` in RULES.
- [ ] Every word in WORDS.
- [ ] It still plays from a fresh load, and a seed replays the same game.

Then the owner saves the page (or copies the artifact's code) into the game's repo and gives it to Claude Code, which
ports it with its `minigame-port` skill. The page itself stays as a game of its own.

## Reference: a finished one

`reference/fish-bombs-rules.js` and `reference/fish-bombs-draw.js` are the water devil's game as it is now in the
game, ported from a prototype made before this skill: the rules (`bombStart`, `bombStep`, `bombTap`, the `FISH_BOMBS`
knobs, and `fishBombs`, the parts every game has) and the drawing (`drawBombRun`, and `fishBombsDrawing` with its
words). Read them to see where your sections end up. Don't copy their imports: the
template's RNG section already has `createRng`, `deriveSeed`, `mulberry32` and `diceFor`.
