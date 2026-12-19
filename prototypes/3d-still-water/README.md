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
`?outline=0` (no outlines), `?box` (draws the engine's water box on the water, dotted yellow),
`?weather=N` (the summer's weather cell, 0 to 18 in `content/weather/summer.json`, instead of the new game's own:
14 clear and calm, 5 scattered cloud, 10 windy, 8 a storm with rain), `?season=autumn` (the autumn the
prototype first had), `?channel` (WoW's "Fishing" channel bar while the bobber waits; off by default,
`CHANNEL_BAR` in `aim.js`; `?channel=0` off).

Keys: Space strikes with the line out; with it in, Space casts anywhere on the water (click & scatter) or swings
while held, aimed at the mouse (tap & release). Escape closes an open bag or bucket, else cancels a cast being aimed, else gives the line up
(`reelIn`). B opens and closes the bucket and the bag together. A right click cancels too. 1 2 3 switch rods. `?swing=MS` fixes how long the swing's needle takes
across the bar, whatever the wind (by default 1100 in a calm, quicker in wind); `?coach` shows the first-time
cards again (`?coach=0` never).

**The check:** `node prototypes/3d-still-water/check.mjs` serves the repo on :8421 (`PROTO_PORT` to change it),
plays every rod on a phone (427×900 CSS px, devicePixelRatio 2.625, touch) and a desktop (1280×800) in headless
Chromium: casts, taps the water away from the bobber with the line out (must do nothing), waits for the
splash, taps the bobber, answers a fish's manoeuvre, until a fish is caught or gets away. It fails on any page
error, if the strike's d20 isn't thrown over the scene (`body[data-dice]`, as the 2D game's `tools/verify.mjs`
reads it), if the log has no d20 line once the dice land, or if a caught fish's icon doesn't fly to the bucket
and count there; then, with the close-up's rod, it opens the bucket and the bag (tapping, on the phone), taps
a fish, an item and the last thing named in the log, and fails if a window doesn't open, the bucket's doesn't
sit above the bag's, a tap shows no tooltip, or Escape leaves a window open. The phone runs with `?channel`, and fail if the channel bar isn't draining while the bobber waits or still
shows on the bite. Screenshots land in `shots/` (untracked): `<device>-<rod>-idle|swing|pull|waiting|bite|dice|outcome|flight|bucket.png`, and with click & scatter
`bucket-open|bag-open|log-tip.png` (the two windows with a tooltip open in each, a log link's tooltip)
(`dice` as the die is thrown, though on the phone a screenshot is slow enough that it has mostly landed;
`outcome` once it has landed, its total over it, the log's roll line in; `flight` the fish's icon on its way to
the bucket, the check holding its animation two thirds of the way since a phone screenshot takes longer than the
whole flight; `bucket` once it has landed and counted)
(the phone's wait as `waiting-channel.png`, with the bar, as the aiming check has its own `waiting.png`).
`PEEK=1` takes only the idle shots.

**The aiming check:** `PROTO_PORT=8423 node prototypes/3d-still-water/check-aim.mjs` (default port 8423) plays
each rod's aiming as a newcomer would, on the phone with real touch (CDP touch events, so the page sees
`pointerType: touch`) and on the desktop with the mouse and the keyboard: the first-time card, a mouse's hover,
a cancelled cast (slid off the water; pulled back to the press), aiming (click & scatter held on the phone: the
aim must lift 72 CSS px above the finger, and the cast go where it showed; with the mouse it must not lift), a
cast that misses the sweet spot (an early swing, an overpull) and the words it gets, a stray tap while waiting (must change nothing), the splash
(the status must say to tap the bobber), the strike, a clean swing, a quick tap (click & scatter: aimed under the finger, no lift), Escape, Space held to swing. It slows the
needle (`?swing=3000`) and times the swing's release inside the page, since a headless round trip is too slow
and uneven to hit the green; what it checks is the grading, not a reflex. Fails on any page error. Shots:
`<device>-<rod>-first-time|hover|cancel|aiming|held-lift|overpull|release-feedback|waiting|bite|outcome|clean|tap|keyboard-swing.png`.
`ONLY=phone` or `ONLY=drag-throw` runs part of it.

**The models and weather shots:** `node prototypes/3d-still-water/shots.mjs` (serves on :8422, `PROTO_PORT` to
change it) plays casts in the close-up on the phone and the desktop and shoots each moment once:
`<device>-summer-idle|waiting|nibble|bite|fight-run|fight-manoeuvre|caught-thrash|caught-lift|escaped.png`, then
the phone in four weathers in every view, `phone-clear|scattered|windy|storm-<rod>.png`, and prints what a frame
costs (draw calls and triangles per pass, from `window.protoStats`). Not a check: it fails only on page errors.
A screenshot on the phone takes longer than the catch's lift, so `caught-lift` shows it on the desktop only.

## The three rods, each with its own view

| Rod | View | How it casts |
|---|---|---|
| **Click & scatter** | **The close-up** (D270): first person on the bank, water filling the screen up to the far reed bed and the hill's foot. | WoW's (R2.1): touch the water and let go; the bobber lands within the rod's scatter of the aim, a round patch in metres on the water. A quick tap lands where it touched; held or slid, the aim lifts above the thumb. The engine's mechanic, its scatter worked out in metres here (below, "What it found"). |
| **Tap & release** | **The middle view**, over the player's shoulder: the player, the near reeds, the water out to the far reeds. | Hold on the water where you aim: a needle swings back and forth along a bar above your thumb (1.1 s a pass in a calm, quicker in wind). Let go in the green for a tight cast; the further off, the wider (0.3× to 2× the rod's scatter). You can slide the aim while holding. |
| **Drag & throw** | **The wide view** of the whole spot from high behind the bank: the pond, the birch, the log, the reed bed, the hill. | A slingshot: press anywhere, pull back toward you and let go. The throw goes opposite the pull; how far you pull sets the distance (up to the box's far row), its angle where. Pulled past full, the throw wobbles off line (a wider scatter). |

### One rule for all three: press, aim, let go

All the aiming is in `aim.js` (main.js only wires it to the game). The calls, and why:

- **Nothing goes out on the press; it goes out when you let go.** Before, click & scatter cast on the touch,
  while the other two cast on the release, so a newcomer had two rules and no way to take a tap back. Now every
  rod shows what it will do while the finger is down, and the release casts. The cost: click & scatter is no
  longer WoW's click-to-cast on the down stroke, but a tap is still one tap.
- **The same cancel, said the same way:** let go where the aid shows a red cross, and the status line says
  "Let go to cancel". For the two rods aimed at the water that is off the water (slide up to the hill, or onto
  the bank); for the slingshot it is back at the press point (a small ring round it), or pulled upward.
  Escape and a right click cancel too. A cancel says "Cancelled" where it happened.
- **The ring is the real scatter, in true perspective,** and the same for all three rods: a round patch **in
  metres on the water**, an ellipse on screen as the water is foreshortened, and what you see is what lands
  (main.js `scatterOnWater` draws the landing from it). Its radius is the rod's `castScatter` in the box's pixels
  **across**, in metres at the aim's distance (a far cast scatters more metres than a near one), times the
  swing's or the throw's share; click & scatter's is the rod's scatter as it is. Click & scatter used to hand
  the engine its aim and draw the engine's own disc in the water box, which the close-up shows as a tall
  teardrop (below, "What it found"); the owner (2026-12-19) chose to scatter it in metres like the others, so
  a tap lands where the ring says.
- **Nothing that matters sits under the thumb** (the owner, trying it on the Pixel 9 Pro: the thumb hid the
  meter and the aim). Tap & release on a touch screen **aims 72 CSS px above the finger** (`AIM_LIFT`), with a
  dotted tether down to the thumb, and its bar sits above that aim (below it if it would go under the rod
  buttons), so the aim, the ring and the bar are all clear of the hand; slide to move the aim, as before.
  **Click & scatter lifts only when held** (the owner, 2026-12-19): a quick tap lands where it touched, under
  the finger, since a tap is aimed where it lands; a finger held 250 ms (`CLICK_LIFT_MS`, past a tap's usual
  100 to 150 ms) or slid 10 CSS px (`CLICK_LIFT_SLIDE`) is aiming, so its aim lifts the same 72 px with the same
  tether and slides with the finger. A mouse aims under the pointer, as before. The slingshot's finger pulls away from everything it shows (the arc, the ring, the
  metres are up the water), and its power gauge sits beside the press point, which the thumb has left.
- **Everything drawn on the water is pixel art, but its words are the log's** (the owner: "the game is pixely,
  the UI is not"): the rings, arc, band, reticles, bar, gauge and brackets are drawn into one low-res canvas at
  the scene's own art pixels, shown at whole device pixels with no smoothing, hard edges, dotted rather than
  smooth lines, a dark one-pixel edge for contrast. **The words on the water** ("Clean cast!", the throw's
  metres, "Too far", "Cancelled") are set in the log's font, Alegreya Sans bold (the owner, 2026-12-19: "use
  the log font"; it replaced a 5×7 pixel font drawn as code), with the log's look: a hard dark shadow down
  and right, a soft dark halo, and a thin dark outline so they read on the bright far water. They are drawn
  crisp **at the device's own pixels on a canvas of their own** over the pixel canvas, never into it: a TTF
  shrunk to the scene's art pixels (1.6 CSS px each, 4 device pixels on the phone) smears or breaks up, and
  the log beside them is crisp page text. A canvas rather than a page element per word, because the words
  move every frame with the aids drawn there; it waits for the font (`document.fonts.load`) before it draws a
  word, since a canvas falls back to another font silently. The chrome stays as page text: the rod buttons,
  the status line under them, the first-time card, the channel bar and the log. Whole art pixels, the game's
  colours (`docs/ui.md`: green `--good`, gold `--accent`): green in the middle, gold either side, a needle three
  pixels wide that turns green in the green, a pixel arrow for the way it moves. **A ping-pong, not a saw:** the
  old needle jumped back to the start each pass, so "too late" and "too early" were the same moment. The ring
  breathes with the needle (it is the scatter you would get now), with the tightest ring dotted inside for scale.
- **The slingshot's band and gauge:** a bar beside the press point fills as you pull, a mark at a full pull,
  red past it. The band runs from the press to the finger, gold up to a full pull, a mark across it where full
  is (dotted on ahead while short of it), red past it. The dotted arc runs from the rod's tip to the landing,
  with the scatter's ring and the distance in metres over it ("too far" when overpulled). The old full pull had
  no mark, so an overpull came as a surprise. The throw's angle is held within the water the engine can land on.
- **The castable water shows while aiming in the wider views:** the engine's box, dotted grey, since there it is
  only part of the pond (the wedge in front of the player); a press outside it aims at its nearest edge, and the
  ring shows that. The close-up sees nearly all of the box, so it isn't drawn there.
- **Words on release, WoW's floating combat text** (in the log's font, 20 CSS px; the asides 16): "Clean
  cast!" (green), "A touch early/late" (gold), "Too early!/Too late!" (red), "Overthrown!" (red), or the throw's
  metres, rising from the landing with a little pop as they appear, 46 CSS px in 1.3 s, fading in the last
  half second. The swing's grade also goes to the log in plain words ("Clean cast.", "A touch late on the
  swing.", "Too early on the swing: a wide cast."); how far off the middle it was shows in the ring, so the
  log no longer gives it as a percentage.
- **The swing's pace follows the wind** (the owner, 2026-12-19: "wind should be considered"): the needle
  crosses the bar 100 ms quicker per level of the engine's wind (`state.weather.wind`, the same the scene's
  ripples and reeds read; `SWING_WIND_MS` in `aim.js`): 1100 ms in a calm, 1000 light, 900 moderate, 800
  considerable, 700 strong (the summer's strongest, "Fierce wind" and "Torrential rain"), 600 extreme. It is
  read at the press, so a swing keeps its pace while held, even if the weather turns. The green keeps its
  width. From a moderate wind up, tap & release's idle line adds "Windy: the swing is quick.", so the change
  isn't a surprise; the aiming line stays as it was, not to crowd it. `?swing=MS` still fixes the pace.
- **WoW's "Fishing" channel bar, an option** (`?channel`, off by default: `CHANNEL_BAR` in `aim.js`): while
  the bobber is out waiting, a bar centred low over the scene, above the log (a dark frame edged in gold, a
  gold fill, "Fishing" on it in the log's font), drains from full at the cast to empty at **the longest the
  engine's wait for this line can last**: the cast's own `timing.biteDelayMax` (`timingFrom` in
  `src/engine/game.js`, the game value `biteDelayMax`, 8000 ms from the cast, the bobber's flight included,
  after anything that changes it), never the hidden `biteAt`, so it tells only that the bite will come by the
  time it empties. It hides on the bite, when the line comes in, and on Escape (the engine's `reelIn`); a
  recast after a missed splash fills it again. With `?wait=MS` the longest wait is that wait, so there the
  bar runs out exactly on the bite: a check's setting, not the game's.
- **What happens next is always said** on the status line under the rods: the rod's one-line instruction while
  idle, the live state while aiming ("Let go in the green · lands within 0.7 m", "Let go to throw · 27 m out"),
  "Watch the bobber. Tap it when it splashes." while waiting, "Splash! Tap the bobber!" in gold, blinking, on
  the splash (and "It fights! Tap the bobber again!" on a fish's move), the outcome after.
- **The bobber is bracketed when it wants a tap** (gold corners, blinking) on the splash and a fish's move, and a
  stray tap while waiting flashes the brackets in grey: it still does nothing (D270), but shows where to tap.
- **A first-time card per rod** (a WoW tutorial tip: dark, gold-edged), over the near water, saying how to aim,
  how to cancel, and to tap the bobber on the splash. It hides while a finger is down and goes for good after
  the first cast with that rod (remembered in `localStorage`).
- **The rod buttons** name the gesture and the view under the rod ("hold · middle view") and carry the key in the
  corner, as WoW's action bar does; the other rods grey out while a line is out or a cast is being aimed (they
  can't be switched then). With a mouse the words say "click" for "tap".
- **Desktop:** a mouse's hover shows the aim before the click (click & scatter's whole scatter, tap & release's
  tightest ring); the cursor is a crosshair, a grab hand for the slingshot, a pointer over the bobber.

In every view, with the line out **only a tap on the bobber strikes** (D270); a tap anywhere else does nothing.
The bobber's hit area is a square centred on its float, wherever the bite's animation has dragged it:
1.8 times the bobber's height on the screen across, never less than 56 CSS px on a touch screen (36 with a
mouse) so a small far bobber is still easy to tap (`main.js` `bobberHit`; the owner, 2026-12-19: a more
generous, square hit area). On the phone that is about 88 CSS px in the close-up at the middle row (104 near
the bank, 66 at the far row), 56 to 72 in the middle view, 56 in the wide one. The gold brackets on the splash
sit on its corners. A fish's
manoeuvre (D141) shows as a second splash: tap the bobber again.

### The owner's answers (aiming)

The first round (2026-12-19):

1. *Cast on the release for click & scatter too, or on the touch as WoW does?* Casting on the release is good
   as it is: kept, one rule for all three rods.
2. *Is drag & throw too easy against the swing?* Not too easy: unchanged (tight unless overpulled, its
   distance free).
3. *Should the swing move faster with the wind?* Yes, the wind should be considered: built, the needle 100 ms
   a pass quicker per level of the engine's wind, 1100 ms in a calm to 700 in the summer's strongest (above,
   "The swing's pace follows the wind"). The green's width was left alone.
4. *Is the 72 px lift above the thumb right?* It feels fine: kept.
5. *The pixel font for words on the water, or the game's own lettering?* Use the log's font: built (above).
6. *The first-time card: how often?* Once: as it is, once per rod for good.
7. *WoW's "Fishing" channel bar?* As an option: built, off by default, `?channel` (above).

The second round (2026-12-19):

8. *Click & scatter's scatter is a tall streak in depth: how to fix it?* Scatter in metres, as the other two:
   built (above, "The ring is the real scatter").
9. *Should click & scatter lift its aim above the finger when held and slid?* Lift when held: built (above,
   "Nothing that matters sits under the thumb"); a quick tap still lands under the finger.
10. *The dice over the near water on the left, the total green on a catch and red on an escape?* Keep both.
11. *The channel bar's colour (WoW's cast bar is gold, its channel green)?* Gold: kept.
12. *One bag, or a bucket for fish beside it as in the 2D game?* Bucket and bag: built (below, "The bucket
    and the bag").
13. *The bag's size?* Like the active Fishing icon in the owner's WoW phone screenshot. The screenshot isn't
    in the repo, so the owner agreed to a guess of about 48 CSS px, the bobber's height there: built.
14. *The prototype's own log lines (an event answered for you, a fish let go)?* Leave them out: done (below,
    "The log").
15. *Where should a caught fish start its flight?* Where it leaves the view: kept.

## What is the engine's, and what is the prototype's

**The engine's, unchanged:** `newGame`, `travel` to `lake/still-water`, `castLine` (with `landing` for all
three rods, and no aim for the keyboard's cast anywhere), `tick`, `strikeLine`, `reelIn`, `releaseFish`, the pool (`tended`,
`shadowsOf`, `state.escaped`), `valuesFor` (the rod's `castScatter`), `scatter`, `diceFrom`, `choose` and
`openSlide` for events, the content and `t()` for names.

**The 2D game's own interface code, run unchanged** (so the 3D page shows a roll, says a line and flies a catch
exactly as the game does, and stays in step when the game changes them):

- **The dice:** `src/scene/dice.js` draws each die pixel by pixel into a canvas (the d20's faces, its 3×5
  numbers, the four-step shading, the checkerboard shadow, the dithered fade), and `src/ui/desk-dice.js` throws
  the strike's dice from the engine's roll (every die of it: a dropped one greys out when it lands; the fish's
  teal die too when its roll is visible, 6.8), holds the log back until they land (D99), floats the total over
  the kept die and ends the show at the next cast (R7.6). Both import things the prototype doesn't have, so
  `index.html`'s import map sends `pixi.js` to `pixi-shim.js` (dice.js only hands its canvas to a Pixi sprite;
  the shim's sprite just remembers whether it shows) and the 2D page (`src/ui/page.js`, `render.js`) to
  `game-page.js`, which gives them only what they read: the cast and state now, the log, the scene's dice and
  pixel conversions, no sound. `dice-layer.js` shows dice.js's canvas over the scene at the render's own size,
  so a die's pixel is one of the scene's art pixels (17 pixels from its middle to a corner: about 55 CSS px
  across on the phone, as in the 2D game). The tumble's randomness is the `scenery` stream's (D4); every number
  shown is the engine's.
- **The log's lines:** `src/ui/log-lines.js` (`logEvents`, `describeRoll`) through the same stand-in page: every
  event in the 2D log's words (`t()`), things as links in brackets in their rarity colour ("You caught: [Grass
  carp] (93 cm, 12 kg). +4 XP."), the weather in words, the roll as the game phrases it ("d20: 17 + 3 skill + 1
  fast reaction − 2 its fight = 19, needed ?.", in the quieter colour; "needed" stays "?" while the fish's own
  roll is hidden, R5.2, D107). An event the 2D log says nothing of (the cast going out, a shadow hit, an
  event starting) says nothing here either.
- **The catch's flight:** `src/ui/flight.js` (`flyIcon`): the game's own icon (`iconName`, `paintIcon`), at
  whole device pixels, edged in its rarity colour, popping up and flying to the bucket (a fish) or the bag (a
  thing found), as the 2D game's `src/main.js` sends them; and `src/ui/floater.js`
  for the total over the die and "Wild cast!" over a wild landing (D85).
- **The slots and tooltips in the bucket and the bag, and on the log's links:** `src/ui/links.js` (`slot`,
  `tipFor`, `link`) and `src/ui/tooltip.js`, as the 2D game's bag and bucket show them (below, "How it looks", 14
  and 15).
- Their CSS (`.flying-icon`, `.floater`, `.link`, `.tip`, the rarity colours) is copied into `index.html` from
  `styles.css`, as the prototype doesn't load the game's stylesheet.

**The prototype's only:**

- **Where every rod's cast lands.** Tap & release and drag & throw are the prototype's own (R2.9, D269: no
  such mechanic is in the engine yet); click & scatter is the engine's, but its scatter is worked out here, in
  metres, since the engine's disc in the box's pixels is a streak in depth on the 3D water (below, "What it
  found"). For all three, `aim.js` works out an aim on the water and a radius in metres; main.js's `scatterOnWater` draws the offset in tenths of a metre with
  the engine's own `scatter` from the state's `scatter` stream (`tended` first, then `diceFrom`, its `commit()`
  stored: the trap in CLAUDE.md), turns the point into the box's whole pixels (`toEngine`), and hands it to
  `castLine` as `landing`. So the engine still rolls everything on the line, but **a given landing skips the wild cast**
  (`castLine` rolls it only when it chooses the landing itself), for click & scatter now too: a known gap until
  the engine works in metres (3D.2) and the new mechanics are in `CASTS`. Only the keyboard's cast anywhere
  (Space with click & scatter) still goes through the engine's own aim and scatter, wild cast included.
- **The mapping between the engine's water and the 3D water** (`toWorld` / `toEngine` in `world.js`): the
  still water's box (40..216 × 128..185) laid on the pond as a wedge in front of the player, its far row 40 m
  out, its near row 1.6 m out, each row the same share further than the last, its columns across the
  close-up's view at that distance. The close-up sees the whole box.
- **Events and the bucket answer themselves, silently**: the welcome and any event take their last choice, a
  minigame is skipped, a full bucket lets the new fish go. The log says nothing of the prototype's answering
  (the owner, 2026-12-19: leave those lines out; they were short dim italics such as "The new fish goes back
  for you."), so it holds only the game's own lines; what the choice or the release brings ("You receive:
  [Shiny pebble]", "You let the [Roach] go.") still shows, as it is the game's own line from the engine's
  events.
- **When the catch flies**: the 2D game flies its catch from the bobber when the dice have gone; here a caught
  fish flies once it has been lifted out (fish.js), from the last place its mouth was on the screen clear of the
  edges and the rod buttons (in the close-up the rod's tip is off the top, so it is where the fish leaves the
  view; the owner, 2026-12-19, kept this), and a thing found flies from the bobber as the dice land. A fish
  goes to the bucket, a thing to the bag (`bag.js`), as the 2D game keeps them (the owner chose the two
  over one bag).
- **The total over the die in the outcome's colour** (`body[data-outcome]` in `index.html`): green when the fish
  is landed, red when it gets away. The 2D game's total is always cream (gold on a natural 20).
- **The fish's movements and the bobber's**: where each fish is, and which show as shadows, is the engine's;
  their wandering, the line's fish coming to the bobber and nosing at it, its fight, its lift out of the water
  or its dart away are cosmetic, from the `scenery` stream (D4), and follow the cast's phases: they show an
  outcome the engine has already rolled, never make one. Nothing uses `Math.random`.
- **Summer** (`season.js`): `newGame` starts on a random day, even odds of the season outside, so the page moves
  the new game's clock to the same day of the summer at noon and rolls the summer's weather for it with the
  engine's `weatherAt` from the state's own `weather` stream. The inn's day, the moon and the jobs keep the day
  `newGame` rolled (none shows here). From then on time and weather are the engine's: each cast moves the clock
  30 minutes (the sun moves) and may turn the weather.

## How it looks (the calls the owner should check)

1. **Pixels.** The scene is rendered small and shown at a whole number of device pixels per art pixel (D10):
   about 1.6 CSS px each, like the 2D game's 256 across the phone's 427, so 4 device pixels on the owner's
   phone (a render 280 wide), 2 on a 1280-wide desktop (capped at 640 wide). No smoothing anywhere.
2. **Palette snap and outlines.** A post pass snaps every pixel to the still water's palette for the season
   (`palette.js`: `POND_SUMMER` copied from `src/scene/pond.js`, with a few of the prototype's own for clouds,
   rain, dragonflies and a shade darker of the greens and the water for cloud shadows to land on), plus the
   bobber's colours and every still-water fish's icon colours and a shade of each (about 190 colours), and
   darkens the near side of every jump in depth, as a drawn outline. Both can be turned off (`?snap=0`,
   `?outline=0`) to compare.
3. **Flat-shaded block-out after the photos** (`docs/design/photo-summer-pond.png`, `photo-autumn-pond.jpg`):
   a wooded hill of pines and broadleaves (some birches), a reed bed thick along the far shore, the birch leaning in on the left,
   the fallen log and a tangle of sticks, floating leaves, the beech spray hanging in at the top right of the
   close-up, common reeds in the near corners, grass tufts on the bank. Textures are canvas pixel art in the
   palette (reeds, birch bark, leaves); the ground is coloured per face from broad noise patches.
4. **The water** is one sheet with its own shader: the pond's greys, darkest near, ruffled bands of sheen, now
   and then a glint, and a real mirror (a second, half-size render from under the surface, clipped at the
   waterline) so the hill and the reeds hang upside down in it, toned down as the 2D painting tones its
   reflection down. Clearer near the bank, a mirror far off. Rings spread where the bobber lands, on a bite, and
   now and then where a fish rises.
5. **The fish are 3D models** (`models.js`), one per species, built from the game's own data so each reads as
   itself: the body is rings of eight round the centre line, the back's height, the belly's depth and the width
   from above taken from the fish's shape (`shapeOf`, `src/scene/fish-shapes.js`: a bream deep and thin, a
   zander long and low, a wels broad-headed), with flat cards for the tail and the dorsal and anal fins and two
   paddling pectorals. The texture is the game's own side view of the fish (`sideGrid`, frame 0, no outline:
   its icon's colours, its pattern, its eye, its fins) laid on from the side, so the back reads from above as
   the icon's back band, and a texel with nothing in it isn't drawn, so the fins keep their pixel outline.
   Flat-lit per face, about 200 triangles and one draw call a fish. They swim at their depth (from `swims`:
   surface 0.18 m, upper 0.4, lower 0.75, bottom 1.25); the water's colour is laid over them by depth and
   distance in their own shader (the far water's glare hides them), and none over a fish lifted out. A fish the
   engine doesn't show as a shadow keeps half a metre lower and dimmer. **Two and a half times life size**
   (0.4 to 1.4 m; the cards were three times): a body with depth and a lit back reads larger than a flat
   silhouette, and at three times a big fish near the bank filled a third of the phone.
6. **The bobber is a 3D model** (`models.js` `bobberModel`, `bobber.js`): one low lathe, a round cream float
   with a brown rim and a red quill with its lit stripe, the 2D sprite's colours
   (`BOBBER_CLOSE`), coloured from a pixel texture a row per segment, lit but glowing through so it never goes
   dark against the sun. Taller and leaner than the sprite (the owner, 2026-12-19): the float 0.9 across
   and the quill a seventh longer, about 22% taller for its width. **Its size** is set per view in the
   render's pixels at the water box's middle row, as before (D270's WoW size: 32 in the close-up, 22 in the
   middle view, 15 in the wide one), but now **larger near the bank and smaller far out** (the owner,
   2026-12-19: the far bobber should look smaller): 1.2 times that at the near row, 0.75 at the far one,
   linear by rows between (`bobber.js` `BOBBER_NEAR_FACTOR`, `BOBBER_FAR_FACTOR`), so the far bobber is about
   60% of the near one, as the 2D game's far band is to its near one; whole pixels. On the phone
   (CSS px, width × height; measured, but the middle rows and the wide view's near row worked out):
   close-up 30×56 near, 26×49 middle, 20×37 far; middle view 21×40 near, 18×34 middle, 14×26 far; wide
   view 15×27 near, 12×23 middle, 9×17 far. It shows in the water's
   mirror. The line runs from the rod's tip (off the top right in the close-up) to the quill's tip, sagging
   while it waits (and bowed by the wind), straight on the bite and in the fight, lying on the water rather
   than under it.
9. **The fishing, animated by the cast's phases** (`src/engine/cast.js`, never changing them):
   - *The fish:* a body wave and a tail beat that quicken with speed, the body bending into its turns, the
     pectorals paddling (faster while it hangs still); now and then a fish rests, darts off a little way, or
     noses down at the bed.
   - *Casting:* the bobber flies the arc from the rod's tip, tumbling; lands with a plop under and back, a ring
     and a few drops; then bobs on the ripples and leans with the wind.
   - *Waiting:* the line's fish (only a fish: junk and treasure just splash, see "What it found") swims up in
     the last 1.8 s, hangs nose-up under the bait and pokes at it: each poke twitches the bobber down and aside.
   - *The bite:* the bobber goes under to its quill, jerking, dragged a little toward the fish; a splash of
     drops and a ring; the fish thrashes, pulling down and away.
   - *A fight (D141):* the fish runs round in an arc, the bobber dragged after it half under, the line taut; at
     the manoeuvre it surges to the surface and thrashes, rolling, the bobber under again, a splash.
   - *Caught:* a moment's thrash at the surface, then the fish is lifted on the line to the rod's tip, nose up,
     swinging and flapping, the bobber riding just above its mouth (inside the second before the page takes the
     line in, on the page's clock).
   - *Escaped:* it darts off deep; the bobber pops back up and is reeled in. *Missed or too early:* the fish
     turns away (darting, if struck too early).
10. **Summer weather, from the engine's state** (`weather.js`, every frame, easing as the engine's weather
   turns): the sun's height from the engine's hour between the day's sunrise and sunset (high and warm at noon,
   58° at most), its light dimmed by cloud; **clouds** as pixel sprites in the sky, as many as the cloud level
   (a few to overcast), white or grey, drifting with the wind, seen in the wider views and in the water's mirror
   in the close-up; their **shadows** drifting over the ground, the trees, the reeds and the water; overcast greys
   the sky. **Wind** (by its level, from the engine's bearing; the scene faces south): shorter, faster, rougher
   ripples across the wind and gusts of rough water crossing the pond, the reeds, grass and tree crowns swaying
   in it in gusts, the clouds' drift. **Rain** (light and up): one-pixel streaks falling past the eye, slanted by
   the wind, and rings where the drops land. **Sun glitter:** single pixels flickering on the crests of the
   further water toward the sun, in the sun only. **Life** on a fine, calm day: three dragonflies hawking over
   the near water, a cloud of midges by the near reeds.
7. **The cameras.** The close-up looks 27° down from eye height on the bank, its field of view 72° tall
   (widened on a narrow screen so the box fits across); on a phone the far reeds and the foot of the hill show
   at the top, no sky (in the 3D game the player could look up for the weather). A tall phone would need a very
   tall view to fit the wider views across, so past 82° the sides are cut instead. Switching rods flies the
   camera between views (0.7 s).
8. **The log** sits over the bottom of the scene as WoW's chat frame (R16.8), white text with a shadow, the last
   seven lines, in the 2D game's words (above, "What is the engine's"), the roll's line quieter. What the
   prototype does for the player says nothing (above, "Events and the bucket answer themselves"). The cast's
   own words stay: the swing's grade ("Clean cast.", "A touch late on the swing.") and "Overthrown: it wobbles
   off line.", as they are what the cast did, not the prototype answering. It stops short of the bucket and
   bag's column (main.js sets its right edge from `bag.js`), 8 CSS px clear.
   Before (2026-12-19) it had the prototype's own lines: "You cast.", "Caught: Grass carp, 93 cm. d20 17 +3 skill
   +1 fast reaction -2 its fight = 19.", "(event "welcome": the prototype takes its last choice)", "The weather
   turns: ." with the weather's id, "Level up! ()", "(type)" for any other event, "Splash! Strike!".
11. **What a frame costs** (`shots.mjs`, phone): about 80 draw calls and 90,000 triangles for the scene, about
   the same again for the mirror (a quarter of the pixels), at a render of 280×591. Most of the triangles are
   the ground sheet (68,000, from before) and the trees; the fish add about 2,600 and 13 calls, the bobber 176.
   Each floating leaf is still its own draw call (40 in summer); instancing them and halving the ground sheet
   would be the first savings if a phone struggles.
12. **The dice** (`dice-layer.js`, above): on a strike that ends the cast with a roll, the 2D game's d20 is thrown
   in from below and tumbles to rest on the engine's number in 0.7 s, its total floating over it, lies 0.55 s and
   dithers away. They rest **over the near water on the left, just above the log's room** (28% across, 40 CSS px
   above the top of seven lines of log), clear of the bobber (mid-screen) and of the caught fish's lift (up to
   the rod's tip, on the right); the fish's teal die, when its roll shows, rests at 72% across on the same row,
   thrown from above. The status line waits for the dice, then says the outcome's line. No other roll is shown
   to the player during a cast here: the 2D game's other dice (goblin gear's own d20, an event's d6 in its
   pop-up, a dive's) belong to things the prototype doesn't have or answers for the player.
13. **The bucket and the bag** (`bag.js`): the prototype's own 32-pixel icons (`icons.js`, below), each in a
   dark slot edged in the rod buttons' gold, in the lower right above the `#tag` line, **the bucket
   above the bag** so the log beside them keeps its width (a row of two would take a third of the phone's width
   from it). **About 48 CSS px an icon** (`SLOT_ICON_CSS`; the owner, 2026-12-19: like the active Fishing icon in
   their WoW phone screenshot, which is about the bobber's height there; a guess they agreed to, as the
   screenshot isn't in the repo): the whole number of device pixels per icon pixel nearest it, so the 32-pixel
   icon stays crisp: 4 on the phone (128 device px, 48.8 CSS px; the slot with its edge and room 144 device px,
   54.9 CSS px), 2 on a desktop at devicePixelRatio 1 (64 CSS px: 32 and 64 are equally far from 48, and the
   tie goes to the larger), 2 at 1.5 (42.7). Edge, room and place are whole device pixels too. Before
   (2026-12-19) the bag alone was 3 device pixels an icon pixel on the phone (36.6 CSS px). The count in each
   corner (WoW's stack count) is **what it holds now**, from the state: the fish in the bucket, the things in
   the bag (an event's gift included, which comes with no flight). When an icon lands its slot hops 2 and 1
   icon pixels up and back, in steps with no easing, so it stays on the pixel grid.
14. **They open, as WoW's bags** (the owner, 2026-12-19: "make the bag and bucket openable"): a tap or a click
   on the slot opens a small framed window beside the column (dark, edged in the same gold, the name in gold,
   a × to close), and a second tap closes it; B opens and closes both, as WoW's "Open All Bags"; Escape closes
   them first, before it cancels or gives up the line. They stay open while fishing, as WoW's bags do, and
   stack upward from the bottom, the bag lowest. **What is in them is the game's own:** a slot per stack, made
   by the 2D game's `slot` (`src/ui/links.js`), edged in the thing's rarity colour, its count in the corner;
   the bucket shows its room left as empty slots, "1 of 16 fish" over them (the 2D `bucketPane`'s line, the
   game's `bucketSize`); the bag shows whole rows of four, at least one, with "3 things found" over them. **One
   grid for the bag, no tabs** (the 2D bag's four tabs, equipment to junk, are for a whole game's things; the
   prototype finds a handful), and no options on a fish (the 2D bucket's right-click to release or eat): there
   is nothing to do with them here. The windows' icons are the whole number of device pixels per icon pixel
   nearest 32 CSS px (`WINDOW_ICON_CSS`): 3 on the phone (36.6 CSS px), 1 on a desktop.
15. **Tooltips, by a tap** (the owner, 2026-12-19: "tap items and fish"): the 2D game's own
   (`src/ui/tooltip.js`, `tipFor` in `src/ui/links.js`, D119): a tap on a slot in a window, or on a thing named
   in the log ("[Small Bluegill]"), shows its tooltip, WoW's dark box: the name in its rarity colour, the
   picture at twice the slot's size, then a fish's length and weight and what it adds to the stew, an item's
   flavour text. A tap anywhere else, or a second tap on it, closes it; a mouse shows it on hover. The log
   still lets every other tap through to the water: only its links take a tap. Its CSS is the 2D `.tip`'s in
   the prototype's colours (gold edge, cream text).
16. **The icons** (`icons.js`, drawn as code by `draw-icons.mjs` with no photo, the draw-sprite skill): 32 by 32
   in the game's form (D98), registered into the game's `ICONS` and `OWN_KEYS` at load, so the game's own
   `paintIcon`, `iconName`, flight and tooltips draw them with nothing in `src/` changed. **The bag** is a
   brown leather satchel with a flap, a carrying loop, stitches and a brass buckle (the game's was a small pink
   pouch); **the bucket** a wooden pail of staves with two iron hoops and a handle, water in it and a fish's
   tail standing out (the game's was a grey tin pail). They are `proto/bag` and `proto/bucket`, since the
   game's `ui/bag` and `ui/bucket` sit above its `DRAWN_AT_16` line and a 32-wide grid there would be doubled
   to 64: into the game, they replace those two grids, moved below the line. **The default item** is
   `default/stuff`, a linen bundle tied with twine, a thing of no telling shape: the name the game's `iconName`
   already asks for an item of the category "stuff" with no icon, which the game doesn't have, so 20 such
   items fell back to the boot (`default/junk`). Junk keeps its boot, treasure its chest, consumables their
   potion. `draw-icons.mjs` also draws a second option for the default, WoW's red question mark on a dark
   tile, to compare.

## What it found

- **The engine's scatter is a disc in the box's pixels, and the box's rows cover far more metres in depth than
  its columns do across** (the far row is 40 m out, the near one 1.6 m; across, the box is about a metre wide near
  and 24 m far). Drawn honestly through the mapping, **even the close-up shows it as a tall teardrop**, about
  four times as tall as wide on the phone (as `shots/phone-click-scatter-aiming.png` showed it before 2026-12-19): the box's 57 rows fill most
  of the screen's height while its 176 columns fill its width. So click & scatter landed anywhere over a long
  stretch in depth, which read as imprecise against the two new rods' round patches. **Worked round in the
  prototype** (the owner, 2026-12-19: scatter in metres): click & scatter now scatters in metres on the water
  as the other two do, its radius the rod's scatter across at the aim's distance, and hands `castLine` the
  landing (so it skips the engine's wild cast, above). **The real fix is the engine in metres** (3D.2): a 3D
  game wants the scatter in metres on the water, which means the engine's water box becoming a plan's water in
  metres, or the mapping being part of each spot's plan.
- **The fish's approach tells what is on the line before the bite**: only a fish swims up to the bobber; junk,
  treasure or an empty hook just splash. The 2D game shows nothing of the line before the splash (D63). Either
  keep it as a tell (a skill could even reveal it), or send a fish of the pool to nose at the bobber for every
  line.
- **A screenshot in the close-up at noon puts the sun's true glitter at the player's feet** (the sun high and
  ahead): the real reflection made a block of sparkle over the near fish. The glitter is a painter's path on
  the further water instead.
- **The pool is summer's now**, so the still water's lines differ from the autumn version's for the same seed:
  more junk and treasure on the first casts (seed 7).
- **The close-up wants the bobber nearer the middle distance**: with the rows spaced by distance, the middle of
  the box is about 8 m out; the near quarter of the screen is the bank and the water at the player's feet.

## What I'd do next

- Look up from the close-up (drag up) to the sky and the weather, and a little round, as `docs/3d/README.md`
  plans: the clouds, the sun and the rain are there now, but the close-up only shows them in the water.
- Winter from `POND_WINTER` (snow on the bank and the reeds, ice at the edge), and spring as its own.
- Fish models drawn by hand per species (CR) where the shape-built one doesn't read: the side view stretched
  over the body blurs a pattern that runs along the back (a pike's spots from above). A real swim cycle per
  body kind (an eel's whole-body wave is there; a ray's flap isn't).
- A splash sprite for the bite, as the 2D game's, over the drops; foam on the water round a thrashing fish.
- The rest of the scenery animated by the weather: the birch and the beech spray in the wind, the floating
  leaves drifting with it, rain darkening the bank.
- The pool's fish as shadows only at first, coloured at the wizard's second look, as the 2D game does (D139).
- Put the two new mechanics into the engine's `CASTS` (R2.9), with the wild cast, so the page only hands in the
  aim and the swing or pull, and none of this file's casting maths is needed.
- A plan for the still water (3D.2) laid out from the photos in metres, with the box replaced by it.
- A wider desktop close-up (the 72° field is wide on a 16:10 screen) or a narrower one with a little look-around.
