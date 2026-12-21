# Roll for Fishing: development history

Finished phases as they were done: what each task turned into, and what was found on the way. Code and docs cite task
numbers (`0.3`, `1.6`). Current work is in [DEV_PLAN.md](../DEV_PLAN.md).

**Not here:** plans (`DEV_PLAN.md`), reasons (`docs/decisions.md`). Measurements belong here, under the task they were
taken for.

## Milestones

**Before the fresh start:** a React + Vite prototype (2023–2026), tag `legacy-prototype`: one-button casts with the d20
roll, fish with sizes and weather preferences, junk and treasure, a weather engine with four seasons, a record book,
localStorage saves.

**Since Phase 0 (2026-10-28):** a new codebase without a framework or build step, seeded dice, the docs below, CI (switched off
since D133: `npm run check` runs locally before a push, and Pages runs `npm test`). Later phases are below, one
section each.

---

## Phase 0: Groundwork and spec (2026-10-28)

- **0.1** The prototype tagged `legacy-prototype`; work moved to the branch `fresh-start` and the old tree removed.
- **0.2** Skeleton as in SuperRollies (D2, D3, D6): `index.html` with an import map (PixiJS 8.22.0), `styles.css`,
  `src/`, `serve` for development, `jsconfig.json` with `checkJs`.
- **0.3** `src/rng.js` ported from SuperRollies unchanged, with its tests (D4).
- **0.4** `src/dice.js`: the prototype's named dice, bound to a stream (D5). Tests: faces, the 2d6 bell, advantage and
  disadvantage means (about 13.8 and 7.2 against 10.5), and determinism by seed.
- **0.5** `tools/verify.mjs`: Playwright checks that start their own server; `tools/build-artifact.mjs`: the single-file
  copy (about 26 kB, PixiJS from the CDN); `.github/workflows/ci.yml`: tests, checks and build on every push.
- **0.6** Docs: [spec.md](spec.md) from OLD-CONCEPT.md, the prototype's design notes and the decisions so far;
  [decisions.md](decisions.md) D1–D18; DEV_PLAN.md; CLAUDE.md; README.md. The first review of the prototype was
  written up (since deleted; at tag `legacy-prototype`).

## Phase 1: Feel trial (2026-10-28 to 2026-11-02)

- **1.1–1.3** The scene from the sketch in placeholder pixel art, all drawn by code. A first pass had a bobber too small
  to react to comfortably at 2× and hard stripes between the water bands that read as horizon lines; the bobber is now
  9×14 (7×11 when cast far) and the band edges are dithered.
- **1.6** The cast engine. Its tests found a bug on the first run: a single tick moved a cast from waiting to bite but
  didn't then check whether the bite had already run out, so a strike long after the bite was still rolled. Fixed in
  `tickCast`.

- **1.4** The owner tried the `?dev` timing presets on a real phone and kept Normal for now (D27): fast under 450 ms,
  ok under 900 ms, gone at 3 s, a bite 2.5 to 8 s after the cast.
- **1.5** On the owner's phone, over the local network, the frame rate looked stable. No lag in the splash-to-tap
  timing was reported; the reaction is timed from the frame that shows the splash (D16).
- **1.7** What the trial settled: Pixi with whole-device-pixel scaling holds up on a phone at devicePixelRatio 2.625
  and 3, the reflex loop works with taps and keys, and the cast engine's tests caught a real bug before any player
  could. The trial's page was replaced by the real engine in Phase 3.

## Phase 2: Engine core and the port (2026-11-02)

- **2.14** The content pipeline (D42–D46, D72). The prototype's Lake ported into `content/` by a one-off script, not by
  hand: 7 fish, 38 junk items, 7 treasures, 5 spots, and the size bands. Two flavour typos fixed ("bif", "Severly");
  `items-junk.js` turned out to be an older copy of the same list, differing only in "Rusted iron dagger". The laser
  sight finally has the −2 Treasure Find its text promised. `npm run content` checks schemas, ids against file names,
  every reference, and R8.5 (a warning for now: only the Mega Mass Fish Chum fails it), then writes the generated module
  (139 strings) and an overview page. A test feeds it a broken copy of the content to show each check bites.
- **2.4** The weather engine, ported faithfully into `content/weather/` and `src/engine/weather.js`. The data was ported
  by script, with the random-at-load calls stubbed so their arguments survived as ranges (`{ "min": 0, "max": 1 }`) and
  description lists, now rolled from the `weather` stream when the weather turns. Summer #8's north fixed to hold. The 38
  missing Autumn and Winter descriptions are written; the owner may want to rework them. `npm run content` now checks
  the maps: every move goes to the hex neighbour or holds, and every move can be made back. Restoring the prototype's
  Summer #8 makes that check fail, which a test confirms. The display words from `LocationInfo.jsx` are in
  `content/rules/weather-scales.json`; the cloud emoji became words until there are icons.
- **2.5** Time as its own clock (`src/engine/time.js`): whole game minutes since the first spring midnight, with day,
  season, year and part of the day worked out from them. A new game starts at 08:00 on day 1 of spring. The D66
  baseline (30 minutes a cast, 28-day seasons) is a `TIME` object the bench can change, like `TIMING`.
- **2.15** Game values and the effect vocabulary (`src/engine/values.js`): 19 named values with their bases and which
  direction helps the player, covering the rolls, the cast's timings, the rod's scatter and the bait chances.
  `deriveValues` totals them from the character's stats and any sources of effects; `applyValue` rolls an effect's
  dice each time a value is used and keeps the breakdown for the roll record.
- **2.2** Weighted tables (`src/engine/tables.js`) built from a location's lists plus its spot's, with shared tables
  expanded, retired content and found unique items skipped, the weather bonuses added to fish, and the empty hook as an
  entry of its own.
- **2.3** Fish generation (`src/engine/fish.js`), the prototype's algorithm with three fixes: the
  difficulty follows the shifted band, Medium has a name, plain weights. Sizes are whole centimetres in non-overlapping
  slices. Writing the rarity test showed that D63's band shifts didn't match the owner's examples (a Humongous roach came
  out Rare); D73 corrects them.
- **2.1** The game state (`src/engine/state.js`): ids and the player's own state only, with a version, migrations, and
  each random stream's position (D53). `src/save.js` holds the save slot; a save that can't be read is reported and
  left in place, never overwritten. A new game starts from `content/rules/new-game.json`.
- **2.6** The cast pipeline (`src/engine/game.js`): `castLine` rolls the bite (d100 + Fish Find), the fish or the
  treasure-or-junk roll, the fish's resistance d20, all hidden; `strikeLine` rolls the visible d20 for a fish only;
  `tick` handles the bite, a missed splash, the 5-second pause and the recast, and the reel-in after a second miss
  (D64). Every outcome returns plain events for the log. `cast.js` gained landed catches, end times, advantage and
  named modifiers.
- **2.7** Junk and treasure in `content/` (2.14); unique treasure found once; the escaped pool per location or spot,
  where a fish is met again with its tries counted.
- **2.9, 2.11** Buffs counted in casts (spent as the line goes out, covering that cast) and in real time (counted down
  by the page while the game is open); cancelling, but not debuffs.
- **2.10** Luck in the character, at 0.
- **2.12** The stick in the rod slot; the rod feeds the cast's values (scatter, bite delay, reaction windows) through
  the same effects as everything else. Bait used up on a catch unless saved, lost to an escaping fish 5% of the time.
- **2.13** Cast scatter in whole scene pixels from its own stream, clamped to the water. The scene doesn't use it yet:
  that is Phase 3's wiring.
- **2.8** A 1,000-cast session runs headless and replays exactly from its seed. Seed 2026, striking at 300 ms: 56% of
  casts bite, 55% of fish are landed, all seven treasures are found, and the weather changes on 38% of casts, as in the
  prototype. Once the treasures were gone, treasure rolls came up as "cleaned out" 47 times; the owner chose junk
  instead (D75).
- Phase end: 75 unit tests and all browser checks pass; the artifact builds (26 kB). The page is still the Phase 1
  trial, unaffected.

## Phase 3: Core loop, playable (done 2026-11-06)

- **3.1** The page runs on the Phase 2 engine. A tap aims; the engine scatters the landing and the scene throws the
  bobber there (the keyboard casts to a seeded random spot, since landings will matter for surface features). The
  result box shows the visible d20 with "needed ?", as the fish's own roll is hidden (R5). Every event goes to the log
  through `t()`. The page saves the checkpoint as the line goes out and the whole state once a cast resolves; a reload
  mid-cast leaves the clock where it was, which a browser check confirms. After a missed splash the bobber stays put
  for the pause and the line counts as cast again; a second miss reels it in. Spring's and the new descriptions got
  the full stop Summer's already had, so the log shows them as written.
- **3.3** Character creation in a dialog: a generated name with rerolls, gender, the three classes with their stat
  ranges (now content in `content/classes/`), stats rolled from the new game's seed with unlimited rerolls. The
  screenshot showed "A new Asher": Pixelify Sans draws "fi" as an "A". Ligatures are now off everywhere.
- **3.4** The `?dev` bench (`src/dev.js`): every game value as an override (not saved), timing presets, location, spot,
  weather and time, XP and Luck, adding and equipping items, the inventory and escaped pools at a glance, Empty bucket,
  test buffs of both kinds.
- Browser checks grew from 23 to 41: junk landed without a roll, the pause, recast and reel-in, saving and reloading,
  New game with the choices sticking, the bench.
- **3.6** The buff and debuff bar (`src/ui/buffbar.js`), over the scene's top right in the layer D71 describes: green
  and red rows, casts or time in the corner (nearest minute, then seconds), the effects on hover or tap, cancel by
  right-click or long-press, debuffs not. Taps on it never cast. Its browser check first failed because the bar only
  redrew on the next frame; it now redraws with the rest of the page too.

- **3.2** The owner's phone sketch, built (D79). The scene, then a row of eight square columns: the portrait, the
  time and weather across three, then the journal, map, bucket and bag; the log fills what's left, with the menu
  button in its corner. On a wide screen the row and log sit in a 360 px column beside the scene. The row's icons, like
  the scene, are a whole number of device pixels per icon pixel. The phone gutter went from 16 to 8 px, so the scene at
  devicePixelRatio 2.625 grew from 292 to 390 CSS px. Fifteen new 16×16 icons as code, in the sketch's colours. Each
  button opens a pane over the scene (`src/ui/panels.js`): character, journal, map, a bucket grid with a slot per
  free place, a bag grid with three tabs, and the menu, which now holds New game and the dev bench. The log
  (`src/ui/log.js`) runs oldest to newest and follows new lines unless scrolled up; fish and items are links in rarity
  colours (`src/ui/links.js`) with a tooltip (`src/ui/tooltip.js`), built with `tParts()`. The time shows as one of
  seven words; the clock moved to a data attribute the checks read. Browser checks now number 86, with the layout measured
  on three screens (square buttons, the log on screen, no sideways scroll) and every pane opened. The buff bar's
  tooltip turned out to block clicks on the debuff row below it; it no longer catches clicks.

- **3.7** The title screen (D80): New game and Load game, each listing three slots with who is in them. The old single
  save moves to slot 1 on first load. `src/save.js` takes a slot; the menu's Main menu goes back to the title between
  casts.
- **3.8** Settings (`src/settings.js`, D81), kept per device: the theme. The light one is wooden planks drawn in CSS,
  and rarity colours became CSS variables so each theme has its own. A line in `index.html`'s head applies the theme
  before the page draws.
- **3.9** The strike's grade floats over the bobber (`src/ui/floater.js`, D82), without the milliseconds; the roll
  stays in the log. The first screenshot showed the word sitting on the catch's flying icon, so it now starts higher.
  The weather icon shrank to three quarters of the row's icons, as in the sketch, since "Spring, day 1" was clipped.
  Unit tests 92, browser checks all passing, with new ones for the slots, the theme surviving a reload and the
  floating words.
- **Measured along the way:** the weather changes half as often as the prototype (D92: a d12 at 1 to 3), on about 19%
  of casts instead of 38%. The widest scene is 320 pixels (5:4, D93): 640 by 512 on a 1280×800 desktop; phones stay
  under (286 wide on an iPhone, 314 on the owner's Pixel 9 Pro, read off a screenshot of 427 by 830 CSS pixels at 2.25).

## Phase 4: Art pipeline and the living scene (done 2026-11-22)

- **4.4** A catch's icon appears at the bobber, rises, and flies to the new "Bucket & bags" button, outlined in its
  rarity colour; the game doesn't wait for it. Default 16×16 icons drawn as code (fish, boot, chest, bottle) stand in
  for every kind (R15.5); `iconName` picks an entity's own icon once its art exists. The button opens a plain list of
  what's equipped, in the bucket and in the bags, until Phase 5's inventory. The screenshot showed one cast's log lines
  upside down (the weather before the catch); a cast's lines now keep their order.
- **4.8** Champions, class fish (D114; `src/engine/champions.js`, `content/rules/champions.json`): a Witch, Knight,
  Shaman, Rogue and Cleric, Large or bigger, that come up now and then in place of a surface feature and stay on their
  spot until caught. Their effects are five new game values, on casts at their spot only; the witch's spell and the
  class effects show as debuffs; the Rogue's loot comes back with it. The save moved to version 11, with a
  `champions` stream. The bench spawns any class. Eleven tests (`test/champions.test.js`) and a browser check.
- **4.5** Surface features (`src/engine/features.js`, `content/features/`): a school of roach, a school of carp, a big
  pike under the surface and a glint, listed by the Lake with weights, a 12% chance per cast and at most two at once.
  They drift with each cast (not real time, so they replay from the seed), thin out as they are fished, and go when
  their casts run out. A cast landing inside one gets its effects and its fish or junk table; the big pike is at least
  Gigantic; a voided cast leaves the feature untouched. The save moved to version 2, its first migration (surface
  features and their own stream). The scene draws each kind differently and glides them between casts; the bench can
  spawn them. Disturbances have their kind and an `event` field, waiting for Phase 7.
- **4.3** Time, season and weather on the scene (`src/scene/sky.js`), drawn as code: tints for night, dawn and dusk
  that follow the game clock and ease between casts, a faint cast per season, an overcast grey with the clouds, cloud
  shadows drifting with the wind, rain slanting with it, snow when it's 2 or colder, livelier waves and reeds in the
  wind. Tints rather than palette swaps for now, which works for generated art; hand-drawn art may want real palettes
  (4.1). The first night screenshot lost the blizzard under the night tint, so rain and snow are now drawn above it.
- **4.2** A placeholder look per spot: a spot's `look` (a tint and flat shapes: lily pads, rocks, a far bank, a
  sandbar) draws over the water until the spot is painted (CR-1). A spot may set its own casting area (`water`), and
  surface features drift within it. The bench's pickers gained ids, and a browser check shows the spots differ.
- **4.7** Weather and life on a spot (D100), done by later work rather than as one task: the sky and its clouds in
  Phase 12 (D169, D170), the waves with the wind's strength and direction (D176, D177), the painted reeds swaying in
  it. Their art is CR-2.
- **4.1** The sprite atlas and Aseprite export, dropped (D178): the art is drawn as code or in MS Paint.
- **The first features' numbers** (4.5, D78): roach school weight 5 (+40 Fish Find, 4 casts, gone after 24, drifting 4
  px a cast, 14 px across), carp school 3 (+30, 3 uses, 20 casts), glint 2 (−100 Fish Find, +40 Treasure Find, 2 uses,
  16 casts), big pike 1 (+100, always Gigantic or Humongous, one cast, gone after 10, drifting 6 px and only 8 px
  across, a hard target). D102 kept these shapes per spot.

## Phase 5: Items and inventory (done 2026-11-22)

- **5.5** The bucket holds 16 fish to start (`bucketSize`, a game value, so bigger buckets can come as items). A fish
  caught with the bucket full still counts in the book and gives its XP, then waits as `pendingCatch`: no cast goes
  out until the player lets one go, the new one included (D59). The released fish goes into this spot's pool of fish
  that can be met again. A dialog lists the choices in rarity colours; the bench can fill the bucket. Two fixes from
  the phone-sized checks: the bench's long item names pushed its layout wider than the screen, so a section covered
  its buttons; and the dialog's scrolling list squeezed its buttons until their text spilled out.
- **5.1, 5.2** Seven equipment slots (`src/engine/equipment.js`): rod, line, bobber, bait, hat, two trinkets, each
  holding a stack; equipped items leave the bags, and every slot's effects feed the game values. Bait goes in as the
  whole stack and is used up from the slot. No rod: the cast is refused with "Must have a fishing pole equipped." in red
  over the scene (`src/ui/errors.js`). The save moved to version 3: equipped bait moves out of the bags. The character
  pane is a paper doll; the bag became its own pane over the log, so both can be open, on a phone too
  (`src/ui/drag.js`): a mouse drags at once, a finger after 350 ms of holding still, and the slots an item fits light up.
  Right-click equips and takes off. A bobber item recolours the bobber (`bobber` in an item's content). One placeholder
  item per slot, `devOnly`; the prototype's seven effect items became trinkets; the bench adds every equippable item at
  once. The phone checks drive real touch events through Chromium's DevTools protocol: a quick swipe scrolls, a
  long-press drags. Found on the way: the bench's scroll position carried over to the next pane, which opened halfway
  down; and a tap straight after a drag was being swallowed as the drag's own click.
- **5.4** Tooltips are made from an item's effects (`src/ui/effects.js`): "+2 Fishing Skill", "+0.5 s time to strike",
  "+15% chance to save bait", "+d6 Fishing Skill", in green when the change helps and red when it hurts, by the
  direction each game value is better in. Advantage reads as words ("Strong advantage on your roll" for 2 or more).
  Game values gained a `unit` for this. A test checks every game value and every effect in content has words.
- **7.1–7.3** Events, written as text in `content/events/` (D84; the format and its words in `docs/events.md`).
  `tools/event-text.mjs` reads a file into slides, choices, requirements and effects, with line numbers in its
  errors; `npm run content` checks what each event names and warns about slides nothing leads to and slides where
  every choice is locked. The engine (`src/engine/events.js`) hides a choice whose needs aren't met, applies Luck, XP,
  items and flags, and starts events three ways after a cast: an item fished up, an event's own needs met (hidden
  objectives), and the event meter (a d20 per cast, +5 for an empty hook, above 100), which picks from the location's
  list. The save moved to version 4, with an `events` stream, the meter and the open slide; no cast goes out while
  an event is open. The dialog copies WoW's gossip window and ignores a click in its first 400 ms, so the tap or key
  that ended the cast can't pick a choice. The frog is the first event, `once: true`, at the Lake; in the 1,000-cast
  test session the meter brings it once. The bench can start any event, fill the meter, forget seen events, clear
  flags and change class.
- **Review 1 (D85, D86)** The owner's first pass through docs/REVIEW.md. `src/engine/time.js` gained the sun
  (Gdynia's sunrise and sunset as a curve over the year), time words that follow it, and a random start date leaning
  to the season outside; the light (`src/scene/light.js`) follows the same sun. An early strike moves no time on (the features already there still age, or retrying a school would be free), so
  the 1,000-cast test session ends 142 casts' worth of time sooner. One cast in 100 goes wild ("Way off!"); the
  stick's scatter went from 12 to 20 px after measuring that a 14 px school was hit every time it was aimed at. The
  big pike swims off once with the same fish. Medium fish lost their size word, tooltips their sell price (barter,
  D86), character creation its stat ranges (a random class, class descriptions instead); the title screen gained
  Continue; a buff's cancel long-press is 1.2 s. Hidden numbers became open question Q-40.
- **Events, once more (D87)** `once` defaults to true; requirements on the weather's four levels, with exact, at
  least, at most and between amounts; a front matter key given twice is an error.
- **Event text (D88)** Placeholders (`{name}`, `{class}`…, filled by `src/ui/event-words.js`) and conditional
  text in square brackets (`tools/event-text.mjs`, `parseText`); slide, choice and title text became lists of parts,
  each with its own string key, which the engine picks from when a slide opens (`textNow`). A `gender` requirement.
- **Arriving (D89)** `trigger: arrive` and the `location` / `spot` requirement words; a new game arrives at its
  location, and so does a move with the bench's pickers. An empty `gain:` or `lose:` line now says what's missing.
- **4.6 How the art is made (D90)** `docs/art.md`: the loop, how to ask for changes, drawing at real size in MS
  Paint, the sizes and the style rules as they stand. `art.html` (`src/art.js`) is the art sheet: trials from
  `src/art-trials.js`, the scene at noon, sunset, in rain, in snow and at night, every sprite and icon enlarged on
  its pixel grid, and the palettes. `createScene` takes a `SceneLook` for trials; the first knob is the reeds'
  blade count. `tools/sprite-png.mjs` exports any grid sprite as a PNG on magenta and imports PNG or 24-bit BMP back
  into keys, with no image library (zlib only); a test round-trips every sprite and reads filtered RGB, 4-bit palette
  and BMP files. `npm run verify` loads the sheet and saves `dist/verify/art.png`; a test keeps the sheet's import
  map the same as the game's. Each scene on the sheet has a Save as PNG button, which reads the frame back from
  the renderer at 256×256 for the owner to draw over; `verify` presses it and checks the file.
- **3.5 GitHub Pages (D91)** `.github/workflows/pages.yml` publishes on a push to `fresh-start` or `master` once
  `npm test` passes, copying only what the page loads. The art sheet fits a phone's width (a verify check), so the owner
  can look at it away from home.
- **Notes from the phone (D92–D95)** The owner played on GitHub Pages. Every fish is worth at least 1 XP; the
  weather changes half as often (a d12 at 1–3 instead of a d6), and the log shows only the new weather's description.
  A fish that gets away after the strike reels the bobber in. On a phone the scene keeps its whole-device-pixel scale
  and widens to fill the screen (D93): the 256×256 play area in the middle, strips of water, shore, waves and reeds
  either side, up to 320 pixels, so nothing the engine places can be cut off; the browser checks gained the owner's
  Pixel 9 Pro. The owner picked reeds C and bobber B from the art sheet's trials (D94); a spacer the height of the
  button row sits above the scene on a phone; the game menu and settings open in the middle of the scene, and no line
  can be cast while either is open. With advantage or disadvantage the log shows the dropped d20 struck through (D95).
  The full-bucket dialog ignores clicks for 400 ms: on a phone the strike's own tap landed on "let the new fish go".
- **Icons at 32×32 (D97, D98)** The older 16×16 grids are drawn doubled (`DRAWN_AT_16`); an icon can keep its own
  colours (`OWN_KEYS`). `npm run photo-icon` makes a first-draft icon from a photo, and the photo-to-icon skill
  describes the hand pass after it; the carp was the first. The art sheet gained a trial scene painted from a photo of
  an autumn pond. `docs/design/` became local only.
- **Dice over the scene (D99)** The fight's d20s are thrown across the scene, drawn pixel by pixel at its scale, and
  come to rest on what the engine rolled; dice that didn't count turn grey. The total floats up when they land, the
  log follows, and the catch flies when they go; the next action ends the show at once. The d20's geometry and
  numbering are SuperRollies'. Settings gained Show dice, which follows the device's reduce-motion preference until
  set.
- **The owner's fish (D101–D104)** 80 fish over nine spots from the owner's spawn table: six at the Lake, three at a
  new River, each fish's weight in a spot set by its rank. The old seven fish and the lake's old spots went; a save
  from version 5 drops them. A fish's preferences (time of day, weather, season, bait) each double its weight when
  met; fog and snow are tags on the weather cells, and bait items carry a bait kind. Each spot has schools of its
  three commonest fish and its predators as big fish (D102). No places from our world in fish names (D103). 76 icons
  were drawn from Wikipedia and Wikimedia Commons pictures, cut out and given eyes; four fish kept the default icon.
  The build grew from 386 kB to 532 kB with them. Then 42 rift fish (D104), from the rest of the world, 3 to 6 in
  each spot's `rift` table, with icons made the same way.
- **Tools for reference pictures** `npm run cutout` cuts the subject out of a busy photo (rembg) in its own Python
  environment, `.venv-cutout/`; `npm run commons` searches Wikimedia Commons into a numbered contact sheet and fetches
  a pick with its licence and author; `photo-icon eye=1` places a fish's eye.
- **Two tracks (D105)** The plan split into development and creative work (`CR-n`); development builds with
  placeholders, each listed under the creative task that replaces it.
- **5.8** A Tiny fish in the bucket has an "On the hook" button that puts it on the bait slot as a Small fish, the
  bait predators prefer. Bait kinds and placeholder baits came with D101.
- **5.3, 5.7** Sixteen unique pieces of placeholder gear in the shared treasure list: four rods (the willow rod, ash
  rod, reed pole and dwarven steel rod), two lines, a bobber, two hats and seven trinkets, using the game values
  nothing used yet. The chum got its downside, and "every upside has a downside" became an error, bait aside. Unique
  rewards already found are left out of a junk trade. The equipment check scrolls a long bag.
- **Junk and stuff (D112)** Junk is grey and of no use but its value; things used for something (the bottle, map
  fragments, the lorebook's pages) became the category `stuff`, white. The bag gained a Junk tab, the `useful` flag
  went, and the content check keeps junk grey and without a use.
- **5.6** The review of D8 (D179): the UI stays plain DOM; what is ahead for it is more of the same kind.

## Phase 6: Classes, levels, abilities, knowledge (done 2026-11-22)

How it works is D96.

- **6.6** Perks as content (`content/perks/`, `src/engine/perks.js`); the save keeps only the perks taken, level by
  level, and what is owed is worked out from the level. Passive perks feed the game values as items do. Crits as D96:
  a natural 20 lands the fish unless the fish's own d20 is a 20 too. The bench grants perks.
- **6.1** Choosing a perk: a badge on the character button, and the choice in the character pane; a level-up never
  stops the game.
- **6.2, 6.7** The action bar under the button row (`src/ui/actionbar.js`), keys 1–9: active abilities with cooldowns
  that count attempts at a catch (`src/engine/abilities.js`). Jump In and Gut light up after something happens and
  stay lit until the next line goes out.
- **6.3** The last level 3 and 5 perks (D106): Rift Fishing brings fish from the spot's rift table now and then,
  twice as often with Bend Reality held; a Greedy fish brings a loot roll with it; Ever-Summoning makes every other
  cast a certain bite; Bend Reality makes the fish just caught one band and one rarity higher; Fence offers two
  treasures to keep one of (save version 7, `pendingTreasure`) and shortens Gut's cooldown; Polish waits for junk and
  turns it to treasure.
- **6.4** The number a fish needed shows from level 1 (D107): each roll record says whether the player sees it, from
  a level in `rules/levels.json` or a perk or item with `revealResistance`, `revealBite` or `revealTreasure`.
- **6.8** The fish's dice on the desk (D99, D107): once its roll shows, its d20s come in from the top right in teal;
  the resistance roll records its dropped dice from the same draws.
- **6.5** Class-flavoured texts, dropped (D181): events and dialogue vary by class themselves.

## Phase 7: Events (done 2026-11-10)

7.1–7.3 are above, under Phase 5, where they were written up as they landed.

- **7.6–7.10** Event words for the owner's ideas (D108, `docs/events.md`): counters among the flags (`add:`,
  `needs: count`, `{#name}` in text), fish taken from the bucket (`lose: fish`, the least valuable first; of a species,
  the smallest first; `lose: rarest fish`; `needs: fish`), visitors who come back after so many casts or days
  (`again:`, with the save keeping when each event last started), the player moved and held at a location (`go:`,
  `lock:`, `unlock:`; travel and the map refuse the rest), and every useless piece of junk traded at once for a reward
  picked by their total value from a `rewards` table (`trade: junk`). Save version 8.
- **7.4** A placeholder quest chain, the message in a bottle: an item starts it, a stranger at the lower river takes
  three roach, a package on the line brings the reward. Item, arrive, hand-in and needs triggers, linked by flags; a
  test plays it through. Adding the bottle to the Lake's junk changed which junk a seeded cast brings up, so the
  browser check now reads the item's name from the log rather than expecting one.
- **7.5** The content editor (`editor.html`, D47): forms drawn from the schemas, saving into `content/` through the
  browser's File System Access API (Chrome, Edge), events as text. Its browser check stands the private file system
  in for the folder picker; the first run read the file back before the save had finished.
- Phase end, measured at the review on 2026-11-10 (after D112): `npm run check` passes, with 197 unit tests and every
  browser check; the artifact builds at 708.5 kB.

## Phase 8: World and town (in progress)

- **8.1, 8.5** What the player knows of each place (`src/engine/knowledge.js`, D109): spots with `learnAfter` are
  noticed after that many casts at their location, or from an event's `learn:`; the map lists only known spots. Each
  location has its list and a completion, hidden until revealed (level 3, or `revealCompletion`). The journal shows
  each place's found entries and silhouettes of the rest. Save version 9; an old save keeps every spot. The spot map
  of placeholder shapes (8.1) was never built: the owner's map (D161, 12.1) took its place.
- **8.2, 8.4** Hidden places (D110): a hidden location stays off the map until its map fragments are found or an event
  opens it (`open:`); `close:` takes a quest's place away. The Mage Tower pools are a placeholder: one pool, six fish,
  three fragments in the junk. Save version 10.
- **8.7** Item sets and readable pages (D111): sets are content (`content/sets/`), their pieces unique items with
  `set`, and an item's `page` reads in its tooltip. Events check `needs: set` and take pieces with `lose: set`; the
  journal shows each set's progress. A placeholder three-page lorebook, from the owner's story notes, and a scholar
  who comes by while the player holds a page.
- **8.13** Faces and names from parts (D187, D188, 2026-11-23). `npm run names` (`tools/names.mjs`) imports the
  owner's nine one-column lists from `docs/names/` into `content/names/<people>.json` (30 first names per list, 100
  to 134 surnames per people) and runs `npm run content`; the CSVs stay local, the JSON is tracked, so the tests and
  GitHub never need them. A look is plain data (`src/engine/looks.js`): people, name list, head, skin, ears, eyes and
  their colour, brows, nose, mouth, beard, tusks, hair and its colour, hat, clothes, each part rolled on its own
  label of the person's seed (`face.<part>`), the name on `name` and `surname`. Skin per people as D188 says (10
  human, 4 greens, 3 greys, 7 brick colours). Named townsfolk live in `content/people/` (the innkeeper, the
  Alchemist, the scholar, the scrap dealer as a "Tinker", the junk collector as a "Ragpicker"), rolled from their id
  with anything written out winning; strangers roll from the game's seed and a label, 8 in 10 human. Names read
  `Name the Role` or `Name Surname`. The portrait (`src/scene/faces.js`) layers placeholder shapes inside the 64
  circle, sampled at pixel centres so the same drawing gives the 32 icon; colours are palette swaps. Events name a
  face with `face:` (`docs/events.md`): the innkeeper's two, the Alchemist's and the scholar's, with the person's
  name under the title. The creator has a second page, Appearance, with WoW's arrows per part, a d20 roll for the
  face and one per part, and the people on the first page; the face sits over both pages. The look is saved with
  the character (save version 26; an old save gets one rolled from its seed). The face is the character button's
  icon at 32 and the pane's portrait at 64. The art sheet's "Faces: thirty at once" rolls thirty with their names,
  by town shares or one people, and shows the named townsfolk. Tests: `test/people.test.js`; browser checks: the
  creator, and the innkeeper's face and name.
- **8.17** What the bird, the prisoner and the bog need from the engine (2026-11-29), as
  event words in `tools/event-text.mjs` and `docs/events.md`. **`roll:`** (D192): `roll: d20 + luck 14+ else
  you-run` rolls one of the named dice (`EVENT_DICE` in `src/engine/events.js`, d4 to d100 and 2d6) from the `events`
  stream when the choice is taken, adds Luck through `luckOf` and any number, and sends a miss to the slide after
  `else`; the log shows the die and whether it was enough, not the total. **Timers:** `timer: guard d6+3 casts while
  here` / `timer: bird-away d6 days` / `timer: nap 5 casts`, kept in `state.timers` (save version 28) as the cast
  count or game minute each runs out at; `needs: timer` while it runs, `needs: timer-done` once it has run out;
  `clear:` stops one; "while here" binds it to the spot, and `tendTimers` drops it on arriving anywhere else or after
  a cast there, so a guard with `trigger: needs` and `needs: timer-done guard` comes only to a player who stayed.
  **`lose: half fish`**: half the bucket, rounded up, each fish picked at random. **`lose: 3 fish epic`** and
  `needs: fish epic 3`: that rarity or rarer, the least valuable first, as offers' costs count it. **`gain: table
  <id>`**: one reward by weight from a new table kind, `loot` (a trade's list without tiers). **Places that come and
  go:** a spot's `needs` (event words, read by `npm run content`) hide it while unmet, through `spotKnown`, so it is
  off the map and the town view and can't be travelled to. The bench's Events section clears timers with the flags
  and lists them. Tests in `test/events.test.js`. **Gear that rolls** (D193), last: an item's `rolled` (in
  `schemas/item.schema.json`, rolled by `src/engine/gear.js` in `castLine`) draws from a new `gear` stream (save
  version 29), each equipped piece in slot order. `effects` put a die on any game value for this cast only, as a flat
  effect labelled with the piece, so on `fishingSkill` it is named in the catch roll's breakdown; three new signed
  dice, `±3`, `±5` and the `+5/-5` coin (`rollSigned6`, `rollSigned10`, `flipCoin5` in `src/dice.js`), average to
  nothing and count as neither upside nor downside. `d20` rolls the piece's own d20 every cast: `stun` adds
  `biteCertain` and marks the fish `stunned` (no fight; `sure` in `strike` lands it on any strike in time); `scare`
  skips `rollLine` for an empty hook (`reason: 'scared'`); `snap` marks a fish `snapped` (`snaps` in `strike`: it gets
  away whatever the roll, and the bait goes too) or empties anything else (`reason: 'snapped'`); `item`, `buff` and
  `meter` wait in `cast.gear` for `resolveCast`, which skips them for a line pulled out too early. The content check
  wants a slot, the right field for each kind, a warning for anything bad off the 1, and counts the outcomes for R8.5.
  The log gets a line per piece as the line goes out and tooltips list the rolled parts, all text marked
  `PLACEHOLDER_UI`. `npm run sim` unchanged (no item has `rolled` yet). Tests in `test/gear.test.js`, one per effect
  with a fixture item, and in `test/dice.test.js` and `test/content.test.js`.
- **8.20** The Guild comes calling, and the sewers (2026-11-29, D198). **A new timer form,** `timer: <name> next
  half-year` (`tools/event-text.mjs`, `docs/events.md`; `nextHalfYear` in `src/engine/events.js`): it runs out at the
  start of a random day of the calendar half (56 days) after the one it is set in, drawn from the `events` stream, so
  a visitor set again on each visit comes at most once a half. No new stream and no save version: a timer is a game
  minute as before. **Hotspots at a fishing spot:** a spot of a location that isn't a town may have its own
  `hotspots` (`hotspotsHere`), drawn by the scene over its painting (`setHotspots` in `src/scene/scene.js`, with the
  shapes moved out of the views into `drawHotspots` in `src/scene/views.js`, and a new shape, `ladder`); `act` in
  `src/main.js` gives a tap on one, with the line in, to the hotspot instead of a cast, and the pointer is a hand over
  it. The content check refuses a `go` there. **The sewers' painting,** `src/scene/sewers.js`: flat Graphics after the
  owner's reference (brick courses, four pillars, an arched outflow pouring through a gap in the ledge, a pipe that
  drips every second or two, the lamp's glow, cobbles, six bands of brown water and three frames of glints); `roofed`
  in the scene's `PAINTINGS` keeps rain, cloud shadows, wind and the hour's light off it (`underRoof`), and it has no
  facing (`test/sky.test.js`). **Content,** all placeholders: `content/locations/sewers.json` (hidden, never opened;
  one spot, the outflow, mostly Sewer ratfish; a stuff threshold of 60 over four white items), the fish
  `sewer-ratfish` (a bullhead's numbers and a swimming shape in sewer browns, no icon), the item `guild-token`, a thief
  and his shade on the town's street (`time night` and `timer guild-wait`), and seven events: `guild-man` (first
  seen, a d4 of days' wait), `guild-offer` (the tap; "Yes": `wait: 1 hours`, `go: sewers`, `lock:`, an order, the
  next half-year), `guild-rats` (the Guild's man on the ledge: the tally of 20, the token on the first order),
  `sewer-ladder` (`unlock:`, `go: town square`), `guild-man-gone` (ignored before the first trip: back a d6 of days
  later), `guild-man-leaves` (after it: the next half-year) and `guild-man-back`. `nightfall` waits while
  `guild-down` is set. Tests in `test/events.test.js` (the word, the whole trip with its order and return, being
  ignored before and after the first trip, the sewers' content) and the content check's hotspot test; a browser check
  (`npm run verify sewers`) takes the offer from the bench, sees the painting, taps the Guild's man and climbs the
  ladder to town; the sewers' painting joins the frees-every-frame check. Two old tests moved with the content: 81
  fish outside the rift, and the sewers' one endangered kind.
- **8.23** Chatter (2026-11-29, D199). **A new kind of content,** `content/chatter/` (`schemas/chatter.schema.json`):
  one file per speaker, a list of lines, each with an id, its text and optional `needs` in the event words, read
  once by `npm run content`, which checks that every `chatter` named exists, the line ids are unique, and warns of a
  file nobody says; placeholder lines are listed one by one in `docs/placeholders.md`. **Speakers** name their file:
  a hotspot's `chatter` (`schemas/location.schema.json`: the bird, the thief on the street and the Guild's man in the
  sewers, both `guild-man`, and the innkeeper) and a class fish's class's (`schemas/champions.schema.json`, five
  `champion-*` files). **`src/engine/chatter.js`:** `speakersHere` (the hotspots the page's view draws, passed in, as
  only the page knows which view is up, over their heads; the class fish at the spot over their aura; none while
  diving), `linesNow` and `pickLine` (by the needs, never the last line twice running while there is another),
  `seeSpeakers` (a clock per speaker keyed by location, spot and speaker, staggered over the minute on arrival) and
  `tickChatter` (once a minute, six seconds a line, a clock left behind restarted from now). **`src/ui/chatter.js`**
  draws the lines as page elements in the scene's frame, touched only when a line comes or goes, the speakers
  change, or the page is resized; `src/main.js` keeps the clocks, ticks them each frame with the `scenery` stream,
  and clears them on the title screen. Content: the owner's four lines and 24 placeholder lines (CR-13). Tests in
  `test/chatter.test.js` (the owner's lines by their needs, every speaker marked, the pick, the speakers in a view,
  the clocks, a speaker with nothing to say); a browser check (`npm run verify chatter`) goes down to the inn and
  waits for the innkeeper's line: over their head, `#f3ead2` with no box, on whole pixels, gone after six seconds,
  never in the log.
- **8.12** The junk collector (2026-11-30, D200). **Two new event words,** in `tools/event-text.mjs` and
  `docs/events.md`: `needs: no-timer <name>`, met while a timer is not running (never set, cleared, or run out;
  `meets` in `src/engine/events.js`), and the die `4d10` (`roll4d10` in `src/dice.js`, in `EVENT_DICE`), so a
  visitor can be away for a wait rolled anew each visit: `again:` stays a fixed wait. No new stream and no save
  version. **Content,** placeholders: the event `content/events/junk-collector.md` (her face in the portrait, the
  owner's first words on the first meeting, `met-junk-collector`; "Hand over your junk" trades through
  `trade: junk junk-collector`, counts `junk-tales` and opens the tale slide, ten tales by `[count junk-tales n: ...]`
  and a last line after them; "Not today" ends it; both set `timer: junk-away 4d10+10 days`), in the own `events`
  lists of the reedy shore, the swamp and still water (`content/locations/lake.json`); her trade table now gives the
  white stuff the vendors want (shiny pebbles, fish scales, the Alchemist's vials, resin), as the owner asked on the
  old review item. Tests in `test/events.test.js` (the two words; she is drawn at those three spots only, never in a
  location's or the town's list; the trade, the tales in order to the last line, the wait either way); the meter test
  and the frog's browser check moved off her spots (the frog's to the rocky shore). A browser check
  (`npm run verify junk`) starts her from the bench: her face and name ("the Ragpicker"), the owner's words, the
  trade and the first tale.
- **8.25** Chatter that calls the player (2026-11-30, D201). **A per-line mark,** `"call": true` in
  `schemas/chatter.schema.json`, on the owner's five calls (the bird's CUSTOMER, DELIVERY and VALUED CUSTOMER, the
  Guild's man's two street lines, which also gained `timer guild-wait` so each visit is a new request).
  **`src/engine/chatter.js`:** `callsNow`, `isCall`, `requestOf` (the met calls, their `location`/`spot` words set
  aside, with what their other needs read: flags, counters, timers), `quieted`, `quietCalls` and `choicesNow` (the
  calls while not quieted, else the life lines), which `pickLine` now draws from; `tickChatter` takes down a call the
  frame it is quieted. **`tapHotspot`** (`src/engine/hotspots.js`) quiets a speaker's calls on every tap, kept in
  the save as the optional `state.quiet` (no save version). **`npm run content`** refuses calls in a class fish's
  file and warns of calls no tappable hotspot says. Tests in `test/chatter.test.js` (exactly the five calls; a call
  picked first and life once quiet; the tap, through a save and load, the showing call taken down; the bird's bag
  and its next two orders bringing the call back; the Guild's man quiet after a walk to the lake and back, calling
  again on his next visit and on a return); the 8.23 tests now give the Guild's man his wait. A browser check
  (`npm run verify chatter`) loads a save by the bird with an order under way: it calls CUSTOMER first, a tap takes
  the call down at once and writes the quiet into the save, and after a reload it says ORDER IN PROGRESS instead.
- **8.22** The owner's answers on 8.18 and 8.21 (2026-11-29, D197). Three new event words (`docs/events.md`,
  `tools/event-text.mjs`): **`needs: caught epic 1`**, fish caught of exactly a rarity, read from a new
  `book.rarities` (rarity -> how many caught), counted in `catchFish` and moved along when the Bender bends a fish;
  **`needs: count a b+`**, a counter against another (exactly, `+` at least, `-` at most; held as `than` with
  `min`/`max` as the difference); and **`lose: … tally <counter> to <n | counter>`** on an item or fish, a hand-in
  that takes only what the counter still lacks and counts it in. A choice with tallies shows only while one of them
  would take something (`choiceOpen` in `src/engine/events.js`, used by `openSlide` and `choose`), which is what
  lets one choice hand in two things without an "or" in `needs:`. **The mechanical bird** first comes on the next
  arrival at the square after the first epic fish, in place of level 4. Its order counts up: `bird-epic` and
  `bird-cogs` toward `bird-order`, "The order so far: 2 of 3 epic fish, and 1 of 3 elven cogwheels."; the two
  hand-in choices became one, "Hand over what the bird still wants"; the bags grow the next order, 3 then 5 then 8,
  and 8 from then on. Save version 31: `book.rarities` starts empty for an older save (the book never kept it, so an
  epic fish caught before doesn't count), and an order under way keeps what was handed in (`birdTally` in
  `src/engine/state.js`). **The bog:** standing your ground was already open to anyone; a win now reads by class in
  `[class …: …]` text (the Fighter's look, the Rogue's knife, the Wizard's footnotes). **The inn's stairs are always
  there:** a hotspot's new `otherwise` (an event a `go` hotspot starts while its spot isn't known; schema, content
  check, `src/engine/hotspots.js`) starts `inn-stairs`, a placeholder line that the rooms aren't the player's yet.
  Tests in `test/events.test.js` (the words, the tally's limits, the book by rarity, the bird's three orders, the
  migration, the bog by class) and `test/town.test.js` (the stairs both ways); the browser's town walk already goes
  up the stairs once the room is known, unchanged.
- **8.21** The owner's answers on 8.19 (2026-11-29, D196). **Stairs in the inn:** a hotspot `stairs` beside the
  door (`go: room`), drawn as steps rising to the right (a new placeholder shape, `stairs`, in `src/scene/views.js`
  and the schema); the hearth and fire moved right to make room. A `go` hotspot to a spot the player doesn't know of
  isn't shown (`hotspotsHere`). **The fence is silent scenery:** its hotspot names no event and `fence.md` is
  retired (D44); the bird keeps its own hotspot and event, which already said all the fence's look did about it.
  The content check no longer warns that nothing starts a retired event. **A drawn d6 for events:** `src/scene/d6.js`,
  a sharp cube with SuperRollies' numbering (opposites add to 7) and pips on a 3×3 grid; `src/scene/dice.js` draws
  either shape (faces as convex polygons, a d6's corners on a 19-pixel circle, a face 22 pixels across) and prints a
  d6's pips on every face turned well to the viewer, five-pixel round pips face on, one pixel slanted, outlined in
  the landing gold or red like the d20's number. The pop-up's flair comes on a 6 as on a natural 20 (`showEventDie`).
  Not on the art sheet, which doesn't show the d20 either. **"Rebuilding…" rests only the piece's own d20:**
  `rollGear` still rolls its `effects` while it mends; the log line and comments say so. **A place that hides**
  sends the player back where they came from: a new `cameFrom` in the state (save version 30, a migration to
  `null`), set by `travel`, an event's `go:` and a place closing, and used by `leaveHidden` when the player can still
  go there; else the town's first spot, or a new game's start before the town is open; held at a location, a spot
  of the same one. The log line names only where they go ("The place is gone; you go back to …", placeholder).
  Tests in `test/town.test.js` (the silent fence, the stairs), `test/events.test.js` (where a hidden place sends the
  player, the migration), `test/gear.test.js` (dice rolling while the d20 rests) and `test/d20.test.js` (the d6's
  numbering, faces and rest pose); browser checks: the town walk goes up the stairs and back, finds the fence
  untappable, and a made-up event rolls a d6 that lands gold.
- **8.19** Point and click, the event die, and the owner's answers on 8.17 (2026-11-29). **Hotspots** (D194):
  clickable things in a view, written as `hotspots` in `content/locations/` (`schemas/location.schema.json`): on the
  location, its street; on a spot with `"inside": true`, that inside, in place of the street. Each is a box in the
  play area's 256×256 pixels, a placeholder shape (`rect`, `ellipse`, `triangle`, `figure` in a townsperson's
  colours, `fence`), optional `needs` in the event words, and `event` (a new `trigger: tap`) or `go` (a spot it walks
  to); with neither it is scenery. `src/engine/hotspots.js` says which show for a state, which is under a point (the
  last drawn first) and what a tap does; `src/scene/views.js` draws them and the inside (`kind: 'inside'`), and
  `src/main.js` taps them from `scene.toScene` and shows a hand over them. The content check reads their needs and
  wants each tap to lead somewhere real. **The town:** a fence on the street, always there, with a placeholder look
  (`content/events/fence.md`); the inn drawn inside: a door out, a hearth with a fire, the innkeeper at the bar as a
  figure, the bar and a table, all placeholder shapes. `the-inn` is `trigger: tap` now, opened by tapping the
  innkeeper; the first arrival still opens `innkeeper-first` at once. **The event die:** a choice's `roll:` shows its
  die in the pop-up in place of the choices (`showEventDie` in `src/main.js`): a d20 is the desk's die drawn by
  `src/scene/dice.js` into its own canvas, at a whole number of device pixels, landing with its number gold if it was
  enough and red if not (`landInk`), the pop-up glowing to match, with sparkles on a natural 20 (CSS, a placeholder
  look); other dice a plain square. The log line waits for it to land; reduced motion shows it landed at once.
  **`fish epic` is exactly epic** now, in `needs:` and `lose:` (offers' costs still count "or rarer"). **A place
  that hides** with the player in it moves them to the location's first spot still there (`leaveHidden`, after a
  choice and after a cast; a placeholder log line). **Goblin gear:** a log line only when a piece's d20 sets
  something off; a scare gives the meter no empty-hook bonus; a snap leaves the piece rebuilding, the debuff
  `rebuilding` (6 casts, one per piece, "The <piece> is rebuilding" through a buff's new `text` with `{item}`),
  during which nothing rolls for it (D195). No save version change. Tests in `test/town.test.js`,
  `test/events.test.js` and `test/gear.test.js`; browser checks: the town walked through the inn's inside, its
  door and the fence, and the event die with a made-up event put into the page's content.
- **8.18** The bird, the prisoner and the bog as placeholder events (2026-11-29), from the owner's notes in
  `docs/ideas.md`, "Three events". **The mechanical bird:** `mechanical-bird` (`trigger: arrive` at the town square,
  once, from level 4) sets `bird-on-fence`, which shows a new hotspot, `bird`, after the fence in
  `content/locations/town.json`; tapping it opens `the-bird`, which takes epic fish and Elven cogwheels one at a time
  against two counters that count down (`bird-epic-left`, `bird-cogs-left`, shown with `{#…}`). With the order done it
  flies off (`timer: bird-away d6 days`, `bird-orders` up by one); `bird-returns` brings it back with the bag
  (`bird-back`), and taking it is `gain: table` from `goblin-gear`, `goblin-gear-2` or `goblin-gear-3` by the orders
  done, starting `bird-year` (365 days). `mechanical-bird-again` comes when that runs out with a bigger order: 3 of
  each, then 4, then 5 (the fifth put on the counters as the bag is taken, so the event needs one choice). The fence's
  text says when the bird is on it. **Goblin gear:** ten placeholder pieces, `goblin-*`, four rods and six trinkets
  across the three tables, every one rolling differently (D193): signed dice on the catch roll, shifting bonuses on
  fish, treasure and white finds and the cast's scatter, and own-d20 faces for stun, an extra item (junk or
  treasure), the event meter and a new debuff, the Singed hat (−2 warmth, 10 casts); scare, snap or the hat only on a
  1. **The Elven cogwheel:** white stuff at the reedy shore, weight 8. **The escaped prisoner** (`escaped-prisoner`,
  the reedy shore's own draw, once) sets `timer: guard d6+3 casts while here`; `prisoner-guard` (`trigger: needs`)
  either adds `guard-rep` and sets `bounty-board`, or sets `guild-path` and a `guild-stone` timer of d6+2 casts, after
  which `the-marked-stone` hooks the Guild pouch on the next cast at the shore and sets `guild-trust` for 8.20 (there
  is no money, so the coins are only in its flavour). **The body in the bog** (`body-in-the-bog`, the swamp's own
  draw, once, once the town is open): the Rogue hides and the Wizard teleports, both to town; anyone may stand their
  ground, a d20 + Luck against 14: the men run, or the player runs for town dropping half the bucket. Nightfall now
  sets `town-open` for it. The content check counts a loot table's rewards and an event's `gain:` as places an item
  is found. No save version change. Tests in `test/events.test.js`, one per event's main paths through the engine.
- **8.30** Three ways to the swamp, one per game (2026-12-09, D231). The swamp is told of only (`toldOnly`, its
  `learnAfter` of 15 gone; a save that noticed it keeps it). The first way to show it sets `swamp-way`, which the
  others need unset. **The Onion Grandma** (`content/people/onion-grandma.json`, a figure by the inn's hearth with
  chatter and a call until met): `onion-grandma` on a tap, meeting her starts `timer: grandma-gossip 2d6+2 days`, and
  then `grandma-madman` on walking into the inn tells of the previous madman and shows the swamp. **The drunk**
  (`content/people/drunk.json`, at the front table, a hotspot with `time evening` and `no-flag drunk-gone`, carpet
  chatter until the swamp is shown): `the-drunk` names a man rolled for the game and shows the swamp, setting
  `drunk-told`; `body-in-the-bog` now needs `drunk-told` (in place of `town-open`), weight 2 in the swamp's draw, names
  the same man in the carpet, has the drunk as one of the men, and every way out sets `drunk-gone`. **Blackscale the
  Whisperer** (`blackscale`, the still water's draw at night, once): a natural 20 lands the first legendary fish,
  `content/fish/blackscale.json` (in no spot's pool, the bowfin's icon and shape for now), and shows nothing; missed
  or let go, the whole bucket goes, the morning comes unrested, the swamp is shown, `blackscale-rematch` is set, and
  `blackscale-wakes` meets the player arriving at the swamp. **New engine words** (`tools/event-text.mjs`,
  `docs/events.md`): `{race}` / `{Race}` (`src/ui/event-words.js`, from the creator's look); `stranger:` in the front
  matter and `{stranger}` in the text (`stranger()` in `src/engine/people.js`, from the game's seed and a label, with
  the people and sex given; nothing saved); `gain: fish <id>` (a new effect, `land`, in `src/engine/events.js`,
  logged by `log.event-landed`); `lose: all fish`. `npm run content` refuses `{stranger}` without `stranger:`, and
  counts a fish an event lands as found there. No save version change. Tests: `test/swamp-ways.test.js` (the words,
  each way, the one-way rule, Blackscale's landing not counting, the ride); the spot-noticing test moved to the
  rocky shore. Never played in a browser (DEV_PLAN, Known gaps).

- **8.31** Quests checked (2026-12-10, D235, D238). `tools/quests.mjs`, run by `npm run content`, gathers every flag,
  counter and timer that events, chatter, spots, hotspots and vendors set, read or clear. Read and never set is an
  error (it was for counters and timers already, now flags too); set and never read a warning, unless the setting
  event's front matter says `kept: <name>`. It writes `docs/quests.md`, 12 chains, each as a Mermaid map and a table.
  **Measured:** the first run found 12 names set and never read, not the rough grep's 18: the grep had missed reads in
  the town's hotspots (`drunk-gone`), chatter and the junk collector's `pick:` flags. All 12 were records or hooks
  (`helped-swimmer`, `guild-orders`, `red-dorado-defeated`, `town-open`, `guard-rep`, `bounty-board`, `guild-path`,
  `bottle-done`, the four `background-…`), now marked `kept:`. Nothing was read and never set. The Guild, the
  escaped prisoner and the inn come out as one chain, since the innkeeper's chatter reads the Guild's trust.

- **8.16** Dialogue apart from events (2026-11-30), a finding, not code: [docs/dialogue.md](dialogue.md) weighs
  whether the event format (D84) can carry everyday talk by mood, needs and personality, recommends a home of its own
  for talk and for trades, and ends with the owner's questions.
- **8.24** Will the tech stack keep up? (2026-11-30, refreshed 2026-12-10 after the fish race), a finding, measured:
  [docs/tech-stack.md](tech-stack.md), with the owner's questions at its end; the answers so far are D235.
- **8.26** The demo (2026-12-09, D228): fewer spots for now, switched off in `content/rules/demo.json`, greyed on the
  map and tracked in `docs/locations.md`; what only those spots hold is out of play. The dwarf gourmet at the inn's
  corner table wants one of each of the shores' 34 fish, handed in with a tally each, and done shows the way to the
  river mouth; nightfall no longer opens the river.
- **8.29** The main questline's first step (2026-12-09, D229): from day 4 (`needs: days`, kept as `startedAt`) the
  innkeeper asks for three watershield for the stew and shows the still water, which is no longer noticed by casting
  (`toldOnly`). The hand-in gives 50 XP and sets `main-herb-done`, which the next steps need; the owner writes them.
- **8.27** The dwarves' path to the upper river (2026-12-13, D247): the dwarf gourmet's supper, four river-mouth fish
  (lake sturgeon, sterlet, sea lamprey, mainland eel), then he meets the player at the river mouth and walks them up
  to the upper river, fishing beside them a few casts (`dwarf-gourmet`, `gourmet-walk`, `gourmet-riverside`,
  `gourmet-heads-home`). The upper river is `toldOnly`, and stays off in the demo (the owner), so the walk can't start
  until `content/rules/demo.json` switches it on. Never played in a browser.

- **Known gaps, a sweep** (2026-12-10, the owner's picks). The old schools' code is gone (D203): a feature brings one
  fish now, a big fish's (`bringFeature`), `rules/pool.json`'s `school` and the scene's milling shadows went, and
  the feature tests use `big-pike` instead of `roach-school` (whose id, as every school's, stays retired, D44); the
  big fish's draws are unchanged. Fog dims the moonlight: `fogCover` (0.3) in `rules/moon.json`, read through
  `isFog` (`src/engine/moon.js`) for the fish and `weatherTags` for the sky. Items show their icon in a tooltip,
  as fish do (D119). The fallback font is `system-ui, sans-serif`. A page whose scripts never arrive says so in a
  line (`index.html`, `.load-failed`) instead of staying blank.

## Phase 9: Balance and finish (in progress)

- **9.3** A save to a file: Save to a file in the in-game menu downloads the game as JSON; Load from a file on the
  title screen reads one, migrated, into a slot the player picks, asking before overwriting.
- **9.4** The collection in the journal (R4.3): every species caught, its records on a tap, silhouettes for fish that
  got away before one was caught, then the treasure found. It later moved into per-place sections (8.5).
- **9.1** `npm run sim` (`tools/sim.mjs`): seeded games per class on the real engine, the player striking within a
  reaction range, taking perks, using abilities and answering every prompt. It reports outcomes, what came up, fish
  rarity, XP per cast, casts to each level, abilities and events. A test checks it plays every cast and is repeatable.
  Measured on its first run (20 games of 500 casts per class, striking 250-900 ms after the splash, the first perk
  on offer, every ability used when it can be): levels at about 16, 35-45, 65-90, 125-165 and 300-390 casts (L1-L5;
  only a few fighters reach L6); XP a cast 0.88 fighter, 0.77 wizard, 0.60 rogue (Sleight of Hook and Gut trade
  fish for loot, which gives little XP); a fish gets away 16-28% of the time, most for the wizard (Summon Fish
  brings fish it then has to land); treasure 3-4% of casts, junk about 20%, the empty hook 13-19%; Epic 11-13% of
  catches, as the size bands' rarity shift lifts big fish of rarer kinds to Epic.
- **9.2, 9.3** Placeholder sounds made with the Web Audio API (`src/audio.js`): the cast, the splash of a bite, a
  catch, an escape, a find, the dice and a level. The volume is a setting, 60 of 100 to start; the sound starts on the
  first tap or key.

## Review 2 (2026-11-10)

A code and docs review of everything since Review 1, by four reviewers (engine, page, tools and tests, docs), each
finding checked before it was fixed.

- **Engine:** no ability can be used while a full bucket or two treasures wait for a choice: Gut could overwrite
  Fence's pair, and Jump In a fish waiting for a full bucket. Travel waits for that choice too, and puts out lit
  abilities. An event's XP levels up like a cast's (`levelUp`, now in `perks.js`): the level-1 ability given, a perk
  owed logged. Bend Reality writes the bent fish's own record into the book. Gut draws only from the abilities'
  stream (D4).
- **Page:** the bucket and treasure dialogs act on the state as it is when clicked, not as it was when they opened;
  leaving for the title screen drops dice still rolling; no dialog opens before the dice land; the action bar gives
  the keyboard back after a click; Ctrl, Alt and Cmd with a number use no ability; the settings pane isn't rebuilt
  under a slider being moved; the dialogs' Escape guards are added once.
- **Editor:** typing in a field marks the file changed; "+ new" won't save over a file that is there; an emptied
  number box leaves the key out; saving a file whose id differs from its name asks first.
- **Content checks:** a map fragment of no location, a cooldown with neither casts nor time, a perk's `cooldowns` for
  something that isn't an active perk, a spot's water box out of order, and an event picture that isn't there. A test
  shows each newer check catching a mistake.
- **Browser checks:** the spot check compares the looks painted (`body[data-spot-look]`), since the moving water made
  two pictures of one spot differ and the check could never fail; two checks wait for what they test instead of a
  fixed sleep.
- **Cooldowns (D113, the owner's call):** an ability used while the line was out came back one cast early, since
  that cast counted towards its cooldown. A cooldown now counts from the next line out, as the ability's buff does.
- **Docs:** brought up to date with the code; decisions changed by later ones point at them; REVIEW.md items
  overtaken by later work are marked for the owner.
- Measured: `npm run check` passes, with 200 unit tests and every browser check; the artifact builds at 709.5 kB.

## Phase 10: The night, the town and the stew (built 2026-11-14, overnight)

The owner's brainstorm (D123; the file since deleted), built with placeholders while the owner slept.

- **10.1** Placeholders marked where they live (D124): `"placeholder"` in content, `placeholder: true` in events,
  `PLACEHOLDER_UI` for the game's own text; `npm run content` writes `docs/placeholders.md` and the bundle carries
  the keys, so `?ph` marks them with a °. The schemas got the field by inserting one line each: rewriting them with
  `JSON.stringify` had reflowed every file.
- **10.2** The clock's weekday (day 0 a Monday); buffs that last game minutes (`until`); time passing in half-hour
  steps (`src/engine/passage.js`), shared by casts and by `wait:` and `sleep:`; `buff:`, `shop:`, `needs: vendor`,
  `needs: perk`, `needs: weekday`. An event's `go:` arrives when the event closes, which is how the night's "straight
  to the inn" reaches the innkeeper.
- **10.3** White items as a tier (D125): a second d100 against `stuffThreshold`, Stuff Find, the Rogue's +10 as a
  class effect; the CSV's plants and the other white things in per-spot `stuff` lists. The extra roll shifted the
  dice of a seeded test that waited for the Rogue champion to steal something; it settled once the stuff lists existed.
- **10.4** The town: a location with `town: true`, no casting, its places drawn as squares and triangles
  (`src/scene/views.js`), a click going to a place or opening its dialogue again; the welcome, nightfall, the
  innkeeper (the owner's words), the inn, the room. The welcome made every new game open with a dialog, so the
  browser checks, the balance sim and the unit tests' helpers now take an event's last choice (staying, leaving).
- **10.5** Barter (R18): vendors in `content/vendors/` with schedules and offers; `src/engine/barter.js`; the barter
  window as a pane; trades counted as `trades-<vendor>` counters; potions used from the bag by right-click.
- **10.6** Cold and night (D126): worked out from the state like the class fish's effects; shown on the buff bar.
  A perk test that read a raw Fishing Skill caught a chilly morning and now compares against the same moment.
- **10.7** The stew (D127) and every fish's stew buff, by rule; new game values. Save version 12.
- **10.8** A fish's options on right-click or long-press (`src/ui/menu.js`); Tiny fish hooking moved there from the
  bucket's buttons.
- **10.9–10.11, 10.13** Fish that swim (D129, `src/scene/swim.js`): side views turned level from the icons (a check on
  a synthetic diagonal showed the turn's direction, 29×5 one way, 17×27 the other), the aquarium, the dive (D128),
  shadows under the surface, the hook pointer. The turned icons were replaced by fish drawn as code (D131).
- **10.12** The haunted swamp and the Old torn doll; at weight 12 the doll turns up within 200 casts in 83% of
  simulated games with no Treasure Find (weight 9 gave 77%).
- **10.14** Measured at the end: `npm run check` passes, with 226 unit tests and every browser check (a new one walks
  the town: the map, the innkeeper, the room, the inn, the stew); the artifact builds at 915.4 kB.
- **10.15** The owner's answers (D130): the town hidden until nightfall, the cold from dark, no Release in town, the
  Warm woolen hat at the inn (a placeholder).
- **10.16** The title screen under the water (D134): the art sheet's tank across the scene, with fish caught in any
  slot and the reedy shore's.
- **10.17** The title's logo (D135, `src/scene/logo.js`): ROLL with the d20 as its O, "for fishing" under it.
- **10.18** Fish keep to their depth (D136): every fish's `swims` quarter, used wherever fish swim side on.
- **10.19** Fish Find by depth (D137): `bottomFishFind` and `otherFishFind`, and the Heavyweight heavy weights.

## Alongside the tasks (2026-11-11 to 2026-11-14)

Work that came from the owner's asks rather than a numbered task; the decisions hold the detail.

- **Painted spots** (D115-D118): the pond trial became still water's scene, the reedy shore was painted from the
  owner's sketch, then in four seasons; the original scene left the art sheet.
- **The page** (D119-D121): tooltips on hover, the action bar on the scene's bottom left, the page 1.25 times larger
  on a wide screen.
- **Every fish drawn to swim** (D131, CR-17): shapes and colours as code, replacing D129's turned icons.
- **The font** (9.7, D132): Alegreya Sans by default, Pixelify Sans as a setting.
- **CI off, the branches swapped** (D133): `master` publishes.
- **Event pictures** (D142): 64×64 icons in a round portrait, an old scroll by default.
- **Backgrounds** (D143-D145): the first load shows only the background; a pine tabletop for the light theme,
  obsidian for the dark, and a setting to turn them off.

## Phase 11: What the real species do (in progress)

- **11.1** Taste (D138): `taste`, `tasteLine` and `parasites` on all 122 fish; the grade's factor on a bowl's
  minutes and a raw fish's casts; the Queasy debuff from a hidden d100; `state.tasted` and a `taste` stream (save
  version 13); the line in the log, the journal and, for a Sushi enjoyer, the tooltip. The tooltip has no way to
  see the game, so the page tells `src/ui/links.js` when to show a taste (`showTasteWhen`). Measured: 236 unit
  tests, and a browser check that plants the perk and two roach in a save, eats one and reads the log and the
  tooltip.
- **11.13** The stocked pools and Look Underwater (D139): `src/engine/pool.js` tends a pool when it is looked at
  (`castLine`, the dive, the look, and the page before each redraw between casts); `state.pools` and a `pool`
  stream, in save version 13 with 11.1. Seven seeded unit tests had counted on an empty pool and now count the fish
  the player has met; two browser checks changed (the collection's fish got away under the new dice, and the dive's
  timer is waited for). The look reuses the title's water with the spot's own plants. Measured: 239 unit tests, a
  browser check that stocks a pool of 12, looks, and taps back to the bank; the artifact builds at 1041.0 kB.
- **11.2** Endangered fish (D140): `endangered` on 16 fish, the Conservationist perk, `conserve` in
  `src/engine/barter.js` called from both ways of letting a fish go, counted in a flag so the save needed no new
  version. Six web searches for Red List statuses confirmed five species and left the rest to memory (REVIEW.md).
  Measured: 240 unit tests, one of which checks that every spot has exactly two endangered kinds.
- **A fix to 11.13:** `startDive` took the streams, then stocked the pool, then wrote the old positions back,
  winding the pool stream back. Found reading the code back; a test now fails on the old order.
- **11.3** Fight styles (D141): `fights` and `fighter` on all 122 fish, `rules/fight-styles.json`, a `fight` phase
  in `src/engine/cast.js` (`fightStrike`, a timeout in `tickCast`), the tilt and a head-shaker's throw in `strike`,
  `fightFor` in `src/engine/game.js` drawing from a new `fight` stream (save version 14). Three test helpers and
  the sim strike again when a cast goes to `fight`. The scene sees the fight as a wait, then a bite, so it needed no
  change. Measured: 244 unit tests; the sim's catch rates unchanged within noise (it strikes fast).
- **11.4** Weight (D146): the scientific names from the owner's reference lists, mapped back through D103's renames;
  117 species looked up on FishBase by three helpers in parallel, reading the summary pages with curl so the numbers
  weren't retyped; every fish checked at its largest size for anything absurd (the electric eel was). A `condition`
  stream (save version 15), `fishWeight` in `src/engine/fish.js`, the heaviest record in the book. Seeded tests that
  compared streams around the pool's stocking now leave the condition stream out too. Measured: 248 unit tests.
- **11.5** Swimming (D147): `swim` on all 122 fish, written by a script from seven ways of swimming and per-species
  changes; `createShoal` (`src/scene/swim.js`) rests, bursts with the species' lunge, and winds. Measured: 249 unit
  tests, every browser check; the motion itself not seen.
- **11.6** The adjustable line (D148): Fish Find per depth, `depthSources` in `valuesFor`, `setLineDepth`, a gear
  button on the action bar (the bar now takes statuses that aren't perks, with their own label and tooltip) and its
  window over the scene. A browser check plants the line in a save, opens the window and sets the bottom; the first
  screenshot showed the button's tooltip covering the window, so opening it hides the tooltip. Measured: 251 unit tests.
- **11.7** Spawning (D149): three helpers looked up each species' spawning temperatures and seasons (85 with a
  temperature, 25 with a season alone); a script turned them into windows on the scale. `src/engine/spawning.js`: the
  water (stepped in `stepTime`), `spawningIn`, `spawningNow`; spawning fish weigh three times as much in
  `preferenceFactor`, and their schools in the feature pick. A migration crashed on a file that wasn't a save, before
  the loader could refuse it, so it reads the weather carefully. Measured: 254 unit tests, every browser check.
- **11.8** Plants and fish (D150): every species' FishBase page fetched and its plant sentences pulled out by a script,
  then cut by hand; `plants` on 35 fish, `hasPlants` and the factor in `src/engine/tables.js`, `luckOf` in
  `src/engine/events.js`. The spot-table test now counts the plants (the muskie lives among them). Measured: 255 unit
  tests, every browser check.
- **11.9** Shoaling (D151): `shoals` on 27 fish; leaders and followers, and `scatter`, in `createShoal`; the dive calls
  `viewScatter` on a strike. The look's screenshot now waits three seconds, long enough for a shoal to gather; it also
  showed the ability's tooltip covering the view, so using one hides it. Measured: 256 unit tests, every browser check.
- **11.11** Who eats whom (D152): `predator` on 52 fish from the saved FishBase pages (a first pattern caught the pages'
  own menus, "Food items (preys)", everywhere; the second left them out); `eats`, `tankDanger`, `tankMeals` and
  `feedTank` in `src/engine/barter.js`, the meals on coming into the room; the warning through the fish's menu; hiding
  in `createShoal`. One full check failed when its local server stopped partway; the rerun passed. Measured: 258 unit
  tests, every browser check.

## Review 3 (2026-11-15)

A code and doc review of everything since Review 2 (D114 to D152), and a look at how the lake's rules meet. What
the rules do together, where it may not be what was meant, is at the top of REVIEW.md for the owner; nothing there
was changed. Fixed:

- **The fight (D141):** a manoeuvre nobody answered never ran out in the real game, since `timingFrom` left out
  `fightMs` (the test used the default timing); a double tap on the splash yanked the hook from a fish about to move.
- **The line's depth (D148):** set to the bottom, the "something else" roll could replace a summoned fish or a class
  fish cast by; the depth window stayed open after the line went out and could set a depth mid-cast.
- **The aquarium (D152):** its meals ran only on walking to the room, never on going up by the inn's dialog, the usual
  way, so in practice nobody was ever eaten; and a first walk there could then roll a week of meals on fish just
  put in. An event's `go:` runs them now.
- **The bucket:** fish taken back from the pot or the tank could fill it past its size.
- **Barter:** a trade worked from anywhere, and the window stayed open on walking to another place in town.
- **Saves:** a file saved while the line was out held the state with the line's dice spent, so reading it back rolled
  the line anew; a release or a meal in the pause after a missed splash wasn't saved if the player then reeled in.
- **The dive:** a failed dive set the fish's "got away" count back to one; leaving for the title mid-dive left the
  breath timer on screen.
- **The log:** "cast again" was written when an event had opened on the missed splash and no line went out.
- **Swimming (D147, D151):** a fish in a small patch (a big fish's or a class fish's shadow) rolled a new goal every
  frame and so barely moved; shoal-mates' places were rolled anew on every redraw, so a school drew together onto one
  point; followers swam tail first; goals too near the glass left fish pressing on it; taking a fish out of the tank
  moved every fish after it.
- **Bubbles:** the title's carried into the room and rose outside the tank; their speed went by the frame.

The docs were checked against the code and brought up to date: CLAUDE.md, README.md's file map, DEV_PLAN.md,
decisions.md (earlier rows now say what refined or replaced them), spec.md where later decisions contradict it,
this file's missing entries, art.md, events.md. Left for the owner: REVIEW.md's own length and its stale items, the
content checker's gaps (ids the engine names that it never checks), and requirements for the systems spec.md doesn't
cover.

Then, at the owner's word, the three fixes Claude proposed (D153): the water's trend from its own slow average
(`waterSlow`, save version 19), burbot, icefish and polar cod spawning up to 2, and pools stocked with no bait and
none of the player's values. And the schools brought in step with the shoaling marks (D154): six fish marked, six
schools retired, two new; and the big fish with the predator mark (D155): five new. Measured: 265 unit tests, every
browser check.

- **11.14** The pool turns over, and a shadow is a fish to aim at (D156): `tendPool` rewritten (a part of the day's
  turn, the met fish's days, a place for every fish), `joinPool`, `shadowsOf` and `aimedAt` in
  `src/engine/pool.js`; `bringFeature`, `fishOf` and `partFish` in `src/engine/features.js`, a school's and a big
  fish's own fish in the pool marked `of`; `rollLine` takes the aimed fish or the feature's; the schools' Fish Find
  gone from their files; save version 20. A first rule, "only the unsuited leave", turned over 3 pools in 20,
  nearly every fish having its season or hour met, so every wild fish can leave, the less likely the better
  suited. Measured: 270 unit tests, every browser check; the sim plays through.
- **11.12** The simulation under the surface (D157): `stepPools`, `driftPool` and `shoalsIn` in
  `src/engine/pool.js`, called from `stepTime` (which takes the whole dice record now) and from `resolveCast`;
  `rollLine` takes the pool's own fish for most bites, `onLine` giving it the cast's values; schools no longer come
  up from the list; `scene.swirl` for a predator's strike; the shadows keyed by each fish's number. A research pass
  on what real predators eat found usable numbers for pike only. Tuned by measuring a year of unfished pools: the
  chance to leave from 50% to 30%, spawners slow to leave where they first stayed for certain, the crowd's cap from
  twice the number to one and a half. Why: with spawners staying for certain every pool sat at its cap for whole
  seasons, since some kind spawns at most spots through spring and summer; at a 50% chance to leave a pool held only
  0.6 of its number. Bites from the pool measured 65-92% in play against the 80% aimed at (`fromPool`); the deep
  water, with about six predators in its pool, loses its small fish fastest. Measured: 275 unit tests, every browser
  check; the sim plays through, the Fish Fighter landing a fish on 28% of casts as before.
  The bench has a section for the pool here (who is in it, its schools, who spawns, the predators' chance; add
  fish of a kind and size, stock anew, empty), a button to the next part of the day, and its time buttons now pass
  time as the game does, so the weather, the water and every pool move with them.

## Phase 12: The map, the sun and the moon, the sky and its clouds (2026-11-18 to 2026-11-19)

The owner's ask (D160): clouds that follow the weather, which first needed the map, the spots' facings and the sun
and the moon. One task at a time, with the owner's refinement questions before each; their answers are in the
decisions.

- **12.1** The map from the owner's drawing (D161) and every spot that shows sky facing a compass bearing, one 60°
  width of view for all (D166): `look.facing` on each spot in `content/locations/`, `VIEW`, `facingOf` and
  `acrossView` in `src/engine/sky.js`, `test/sky.test.js`. The swamp and the town have none.
- **12.2** The sun's and the moon's height and bearing for Gdynia, and a 14-day moon whose first full moon is rolled
  (D167): `sunPosition`, `moonPosition`, `moonPhase`, `moonPhaseName`, `sunOf`, `moonOf`, `firstFullMoon`, `MOON`,
  `HORIZON` in `src/engine/sky.js`; `roll14` in `src/dice.js`; `state.fullMoonAt` (`SAVE_VERSION` 22, from the
  one-off stream `moon`).
- **12.3** The moon counts for the fish, all four ways the owner asked for (D168): phase preferences (`prefers.moon`
  on fifteen fish), solunar periods as buffs on the bar, moonlight at night, and the pools feeding in the periods;
  `src/engine/moon.js` (`moonNow`, `moonWords`, `moonlight`, `solunarPeriod`), `moonHourAngle` in
  `src/engine/sky.js`, `content/rules/moon.json`, the phase in the weather's tooltip, `test/moon.test.js`.
  Measured (`npm run sim`, 20 games of 500 casts per class, before → after): fish brought up 31.2% → 33.2% (fish
  fighter), 29.4% → 30.3% (wizard), 22.4% → 23.4% (rogue); XP a cast 1.63 → 1.75, 0.96 → 0.99, 0.72 → 0.75. A little
  more fish, mostly from the periods' Fish Find.
- **12.4** The sky as its own layer behind the still water and the reedy shore (D169, `src/scene/sky-layer.js`): its
  colour by the sun's height, the stars, the sun, the moon in its phase, and a path of glitter under a low sun or
  moon. Each sky-showing painting gives `horizon` (row 110), `skyline`, `waterLayer` and `isWater` and paints no sky
  of its own; the art sheet's "The sky (12.4)", the verify check "the sky layer".
- **12.5** Clouds that follow the weather (D170): references from Wikimedia Commons first (a contact sheet per cloud
  type, local only), then a library of cloud types drawn as code (`CLOUD_PATTERNS`, `skySpec`, `layOutSky` in
  `src/scene/clouds.js`) and a table per season and cloud level in `content/rules/sky.json`
  (`schemas/sky.schema.json`); the 23 descriptions that name a sky as their own case; fog hiding the sky; Downpour,
  Heavy downpour and Hail moved up to black, a storm overcast that brings a dusk; the light coming and going with a
  cloud over the sun (`setShade` in `src/scene/sky.js`); the still water mirroring the sky (`mirrorSky`); fewer
  glints under cloud. Measured: every unit test and browser check pass, with a new check, "the clouds", and its
  screenshots (`dist/verify/clouds-*.png`); `test/clouds.test.js`.

## The testers' fixes (2026-11-18 to 2026-11-19)

The owner's list after testers played on phones, built before Phase 12 went on, one task at a time.

- **T.1** On a phone, a tap on the scene closes an open pane and does nothing else; a second tap casts (D162,
  `closedByTap` in `src/main.js`). A wide screen, 900 px and up, is unchanged.
- **T.2** A long press equips on a touch screen, as a right-click does with a mouse, and touch dragging went; a fish
  in the bucket keeps its long-press menu. An equippable item's tooltip says how, by the last pointer used (D163,
  `hold` in `src/ui/drag.js`, `quickMove` in `src/main.js`).
- **T.3** A tap or left click on a paper-doll slot opens a list of what in the bags fits it, as WoW's flyout (D164,
  `slotFlyout` in `src/ui/panels.js`).
- **T.4** The stew cooking for two game hours and the inn's morning greeting (D165), taken back after testing (D172):
  the stew's buff stands still in town and asleep instead.

## Alongside the tasks (2026-11-19 to 2026-11-22)

After Phase 12, from the owner's asks; the decisions hold the detail.

- **The open water** (D171): the reedy shore's lake without the reeds is the default scene for every spot without a
  painting of its own, each facing its own way, with an art sheet testbed to turn it by hand.
- **Skies on the art sheet only** (D173–D175): the special sky (the land's magic, a film of colour over the night), the
  blood moon (a full moon gone red over a red night) and the green sun (a cloudless summer sun gone green). How the
  game brings them is still open (DEV_PLAN.md, "From our talks").
- **Clouds** (after D170): broken masses that no longer cut off at their box, lopsided towers, a noise-drawn overcast,
  blue between the cells of a dry spring and summer overcast. Measured:
  - **The sky three times bigger** (`SKY_SIZE`): clouds are laid out until their own pixels fill 35% of the sky
    times the cover (±20%, at least one, at most 40). A few then fills about 5% of the sky with 2-4 clouds, scattered
    about 9% with 4, broken about 16% with 5-7 (before: 1%, 5% and 13% with 5, 12 and 24 small ones). Towers are
    never drawn near any more: they would stand 98 px, nearly the whole sky.
  - **Mostly cloudy** went from hiding 14-28% of the sky to 55-75% (each level's own `fill`, 1.2 for mostly cloudy).
  - **Broken masses cut off straight:** over 200 clouds a pattern, a third of mass-a and half of mass-b had a straight
    side, runs up to 51 px; after `ROOM` about 1 in 100, none longer than 9 px. mass-b could float up to 22 px over
    the horizon, showing the cut; its base now sits on it.
- **The wind** (D176): a direction on its own hexflower, each season blowing as Gdynia's wind rose says, turned for a
  sea due east; the clouds drift by the share across the view.
- **The waves** (D177): the open water and the reedy shore draw their ripples live, more, longer and darker in a
  stronger wind, rolling in or out with its direction.
- **Ideas written down** (`docs/ideas.md`): the town and the lands around it, the dwarven caravan, the stew's makings
  and the well; other guests at the stew.

## The docs put in order (2026-11-23)

The owner, going through REVIEW.md, found it had become the only record of much that was known. Now each kind of
knowledge has one home (D182), and the docs check themselves (D183, D184).

- **Mined into their homes:** everything on REVIEW.md and in the 42 sections deleted from it before went into the new
  `docs/sources.md` (sources and how sure), this file (measurements), DEV_PLAN.md's "Known gaps", and the comments
  beside the numbers; no code cites REVIEW.md any more.
- **Every doc says what is not in it** (a **Not here:** line near its top) and is named in CLAUDE.md.
- **`test/docs.test.js`:** every D, R and CR cited exists, docs about the present name files that exist, decisions
  that change earlier ones are named on them (50 rows given their *Later* note), every doc has its line, every source
  file is in an area, and `docs/areas.md` is up to date. Measured: about 0.4 s of the suite's 5.
- **`docs/areas.md`** (`npm run areas`): ten areas, each with its files, tests, requirements, decisions, traps and
  what else to read.
- **Traps beside their code** (D185): CLAUDE.md's 70 "look arbitrary" bullets went into the header comments of 36
  files as `Trap:` paragraphs, collected into `docs/areas.md`; CLAUDE.md keeps the nine that cross every area and
  went from about 31,500 to 11,800 characters. Measured: 332 unit tests and every browser check pass; the build too.
- **A doc review after it:** `docs/areas.md` came out different once `tools/areas.mjs` was committed (the file list
  is sorted now); README.md was missing three files, which a test now catches (D186); the painting rules (no sky,
  the spot's facing, room for the wind's lean) moved from CR-1 into `docs/art.md`; spec R5.2 brought up to D107.

## The code review fixed (2026-11-23)

A review of the whole codebase, fixed in four batches, one per session; an item the review marked *plausible* was
confirmed in the code before it was changed. Code and checks cite the items by id (`C1`, `B1`…). Line numbers in the
review were as of commit `b0e9246`. *Not a bug (the owner):* the dive ignoring natural-catch and advantage
(`src/engine/dive.js`, plain d20s).

**A. Engine and save** (a unit test for each)

- **A1** A cast could go out under a dive: Jump In lit after a missed splash, the line recast when the miss pause
  ended, and the dive saved the full state mid-cast (against D74). Now Jump In is refused while the line is out,
  `castLine` refuses during a dive, and nothing saves the full state while a cast is in progress.
- **A2** A twin caught with a full bucket overwrote the pending catch, losing a fish the book and XP still counted.
  The twin now gets `dive.js`'s guard: it gets away, with its own line in the log.
- **A3** An event's `go:` into the room rewound the `tank` stream (the D53 trap), so the aquarium's predators ate the
  same way on every visit. `tankMeals` now draws from the caller's dice.
- **A4** An event that closed the player's place left a big fish's wild fish in that spot's pool for good. It now
  cleans up as `go` does (`partFish`, `state.lit`).
- **A5** A unique treasure the Rogue stole wasn't marked found, so it could come up again, and catching the Rogue gave
  a second copy; with Fence both items of a pair were stolen; a polished line the Rogue took never used up Polish. The
  Rogue now snatches only the first of a pair, and what it takes goes through `receive()`.

**B. Scene.** `verify`'s "scene: paintings and views free every frame" check covers B1, B2 and B4 by loading the
scene's modules on the art sheet. B3, B5, B6 and the dice half of B7 have no check: no check can read their pixels
from the WebGL canvas.

- **B1** Swimming fish with an odd width or height sat on half-pixels (R7.3, D10); they are placed by a rounded
  top-left now.
- **B2** Every repaint leaked textures (the swamp's, the pond's trees and reeds, reedy's reeds, the ripple caches, the
  light shafts, the plants), and the title repaints on every width change. Each painting and view has a `destroy()`
  that frees all its frames.
- **B3** Cloud shadows drew NaN on their last row (a fractional height); fixed.
- **B4** A swimmer kept by key never changed its look, so a fish crossing `farLine` kept the wrong-sized sprite; it
  is rebuilt when its look changes.
- **B5** More half-pixels, in the fallback dive's water bands and the fallback feature shadows; rounded.
- **B6** Two ponds of different seasons on the art sheet mixed their water colours (module state); each pond keeps
  its own.
- **B7** New ripple sprites every frame; the ripples now share `src/scene/rings.js`, whose sprites are kept and
  reused. Confirmed in Pixi 8.22: its GC keeps every sprite it has drawn until the sprite has sat unused a while.
  Dice thrown before a resize now move with the stage.

**C. UI and the top level.** `verify` checks C1, C2, C3 and C7. C4, C5 and C6 have none: Playwright's touchscreen
only taps, so the long presses were never seen on a real phone (DEV_PLAN.md, "Known gaps"), and nothing on the art
sheet throws to try C6 on.

- **C1** Browser storage was never guarded: with site data blocked the game never started, and a full quota could
  stop the loop. Every read and write is wrapped; the game plays on and says once that it can't save.
- **C2** A new game deleted the old save before the character was made; it is deleted on submit now.
- **C3** The depth button showed a number key that did nothing; the key opens its picker.
- **C4** On Android a long press cancelled a buff at about 500 ms; only the 1200 ms hold does now.
- **C5** A bucket fish's long press on touch: any movement killed it, the menu could open twice, and the tooltip
  opened alongside. Now it allows 10 px of slop, opens once per press, without the tooltip.
- **C6** One art-sheet section that threw stopped every later one from building; now it says so in its body and the
  rest still build.
- **C7** Two tabs on one save slot overwrote each other. A `storage` event now sends the tab behind back to the title,
  its save untouched (the owner: fix only if small).

**D. Tools and tests**

- **D1** `docs/areas.md` sorted R8.10 between R8.1 and R8.2; requirements sort by number now.
- **D2** An area's Tests missed tests that `import('../…')` or use double quotes; four more tests are listed, among
  them `test/docs.test.js` under the tools.
- **D3** `git check-ignore` exits 1 when nothing is ignored, which crashed the missing-paths test; exit 1 is an answer.
- **D4** `# Trap:` lines in Python were dropped, and an HTML or CSS trap over several lines kept only its first line.
  Both read now; tried on made-up files, since no Python tool has a trap yet.
- **D5** The area index read untracked files, so a loose file changed it and the clean checkout on GitHub then
  failed. It is built from tracked files only (`repoFiles()`; `{ untracked: true }` for the checks that must see a new
  file), and `test/docs.test.js` names a new file in an area that isn't added yet. `git ls-files -z`, so non-ASCII
  names aren't skipped.
- **D6** `.gitattributes` keeps text files LF, so `docs/areas.md` isn't "behind" under `core.autocrlf=true`.
- **D7** "drops CR-3 and CR-4" now counts both as dropped.
- **D8** "CLAUDE.md names every doc" matches whole paths, so `art/README.md` no longer passes for `README.md`.

## Phase 13: The owner's answers on REVIEW.md (2026-12-02)

The owner's notes on `docs/REVIEW.md` (D202, the fish pass D203, the town and its events D204), tasks 13.1–13.23, built
in batches on 2026-12-02. Listed in the order they landed; the owner's questions that came out of it are in
`docs/REVIEW.md` and `docs/ui.md`.

- **13.5** A bent fish is like all others (2026-12-02, D202): `bendFish` no longer marks it, `fishNameKeys` has no
  "Bent" and `sameFish` no longer compares `bent`, so it stacks with a plain twin; an old save's `bent: true` is
  ignored. `log.bent` reads "You bend reality around {fish}. It grows to {size} cm. +{xp} XP."; the `fish.bent`
  string is gone. Tests in `test/fish.test.js` and `test/abilities.test.js`.
- **13.13** Plain fish in the bucket (2026-12-02, D203): `sameFish` ignores `condition` (the slot keeps the first
  fish's), and `catchFish` puts a class fish into the bucket without its `champion`, as does the fish an ability
  lights on (`light`), so Bend Reality and Gut find its slot. The catch's lines still name its class, and
  `book.champions` still counts it. `sameFish` still compares the class, for an old save's class fish. Tests in
  `test/fish.test.js` and `test/champions.test.js` (a Witch pike stacking with a plain one of another condition).
- **13.4** A class fish's log lines leave out its size (2026-12-02, D202): `fishNameKeys(fish, { log: true })`
  skips the band when the fish has a class; `fishLink` in `src/main.js` names it so through `logFishName` and a
  new optional name for `link()`, while its tooltip, the bucket and the journal keep the full name. A unit test in
  `test/fish.test.js`.
- **13.1** The event meter, a d4 per cast (2026-12-02, D202): `afterCast` rolls `roll4()` and `METER_EMPTY_BONUS` is
  1; `METER_FIRES` stays 100 and `eventMeterFill` still scales it. `test/events.test.js` measures casts to the meter
  firing over 200 seeds at fill 100 with no empty hooks: a mean between 36 and 46, never under 26 or over 101. The
  sim now also counts the meter's fires. Measured (`npm run sim`, 20 games of 500 casts per class, before → after):
  the meter fired 59.4 → 14.7 times per game (Fighter), 57.0 → 14.0 (Wizard), 57.5 → 14.2 (Rogue), once every 34–36
  casts with empty hooks, gear and perks; events started stayed at 15.8–15.9 per game, 0.032 per cast, since the
  Lake's meter events come once a game either way (nightfall, by its needs, is about 10 of them).
- **13.6** The rift fish's line (2026-12-02, D202): `log.rift` reads "This fish is not from here."; `resolveCast`
  already pushed the `rift` event straight after `caught`, so nothing moved. A test in `test/abilities.test.js`
  catches rift fish and finds `rift` right after `caught` in the events, the order the log writes them in.
- **13.21** No log line when a place hides (2026-12-02, D204): `leaveHidden` still sends the player back and returns
  its `place-hid` event (the tests read it), but `describeEvent` in `src/main.js` gives it no line, and the
  `log.place-hid` string is gone, from the placeholders too. `test/events.test.js` checks the string is gone.
- **13.3** The first weekday rolled, the weekday hidden (2026-12-02, D202): `newGame` rolls `firstWeekday` (0 for
  Monday to 6) with a new die, `roll8Reroll8()` in `src/dice.js`, from its own `deriveSeed(seed, 'weekday')` drawn
  once and not kept, as the start day and the first full moon are. Left out, a Monday, so an old save is unchanged
  and there is no save version. `clock(minutes, time, firstWeekday)` adds it, and `clockOf(state)` passes the
  state's; the Alchemist's hours (`vendorStatus`) and `needs: weekday` read through it. The HUD reads "Winter 5";
  the dev bench's clock line names the weekday. Tests in `test/town.test.js` (700 seeds: every weekday, each within 61–139
  times; an old save a Monday; the Alchemist's days from a Thursday start), and the sky's verify check finds no
  weekday in the HUD.
- **13.15** The Conservationist counts each fish once (2026-12-02, D203): both ways of letting go (`letGo`,
  `releaseFish`) put the fish back marked `released: true`, and `conserve` counts nothing for a marked fish. The mark
  rides on the fish in the pool, on the line, in the stew pot and the aquarium; in the bucket the stack counts its
  marked fish instead (`released`, left out none, so no save version), so marked and plain twins still share a slot.
  Every way into and out of the bucket goes through `stackFish` / `unstackFish` (`src/engine/fish.js`), which take a
  marked one out first. A test in `test/town.test.js` lets a sturgeon go, Recalls it, catches it and lets it go again:
  one counted; also the full bucket's two choices and a mixed slot.
- **13.18** Predators may eat any pool fish (2026-12-02, D203): `stepPools` no longer skips met fish when a predator
  picks its prey (a big fish's and a school's are still left alone); one just put back with no place yet leaves the
  eater where it was. A test in `test/town.test.js` sees a roach let go eaten by a pike.
- **13.16** The old school lists retired (2026-12-02, D203): nothing in play read them any more (`updateFeatures`
  already skipped schools, D157, and nothing read `rules/spawning.json`'s `schools`). All 25 `*-school` features are
  `retired` (19 newly, ids kept, D44) and gone from the spots' `features` lists in `content/locations/lake.json` and
  `river.json`; every such spot still lists its big fish, so the class fish's roll is drawn as before. `schools` is
  gone from `rules/spawning.json` and its schema; the dev bench offers no retired feature. The D154 test in
  `test/town.test.js` now checks every school retired and listed nowhere; the surface-features verify check finds
  no school on the bench and casts into a glint instead. The engine's code for a `school` feature stays (DEV_PLAN.md,
  "Known gaps").
- **13.11** The marbled lungfish borrows the European eel's weight numbers (2026-12-02, D203): `lengthWeight` a
  0.00095, b 3.17, `from` _Anguilla anguilla_, as the electric eel's; 18.7 kg at 2 m (was 52), 0.4 kg at 60 cm.
  `docs/sources.md` ("Weight from length") updated.
- **13.17** "Any depth" on the adjustable line (2026-12-02, D203): the line's window has a fifth radio button,
  "Any depth" (`depth.any`), below the drawn line rather than on it, checked while no depth is set; choosing it calls
  `setLineDepth(state, null)`, which the engine already took, logging "Your line is no longer set for a depth." and
  leaving the button's dash. A test in `test/town.test.js` sets the bottom and clears it, the values back to the
  line's own; the depth verify check counts five choices, clears it and finds the dash
  (`dist/verify/depth-picker.png`, `depth-picker-set.png`).
- **13.20** The room is always the player's (2026-12-02, D204): the town's `room` spot lost its `learnAfter`, so it
  is known as soon as the town is; the inn's `stairs` hotspot lost its `otherwise`, and `content/events/inn-stairs.md`
  is retired (D44). The innkeeper's four `learn: spot town room` lines went. The engine keeps the `otherwise` word,
  unused. A test in `test/town.test.js` arrives at the inn from the night, closes the innkeeper's first talk unread,
  and goes up the stairs.
- **13.19** The Guild's man leaves without a word (2026-12-02, D204): the smaller of the two ways, a new front-matter
  word, `silent: true` (`tools/event-text.mjs`, `docs/events.md`), for a `trigger: needs` event of one slide whose
  choices only set, clear and count flags and set timers. `settleSilent` in `src/engine/events.js` takes its first
  open choice unseen on arriving anywhere (`arrive`, drawing from the `events` stream) and after every cast, with the
  clock set back to when its last `timer-done` timer ran out, so `timer: guild-call d6 days` or `next half-year`
  counts from the end of his wait. `guild-man-gone` and `guild-man-leaves` are silent, with no place in their needs,
  and no longer placeholders; an old save mid-wait settles the same way. Tests in `test/events.test.js`: he is gone
  and his return set from the wait's end with nothing shown, at the Lake, after a cast, or arriving at the square;
  and the word's checks.
- **13.22** The junk collector's tales at random, and empty bags (2026-12-02, D204): two new words
  (`tools/event-text.mjs`, `docs/events.md`). `needs: junk` / `no-junk`, met while useless junk (what `trade: junk`
  takes) is or isn't in the bags; and `pick: junk-tale 10`, which picks one of 1 to 10 whose flag `junk-tale-<n>`
  isn't set, from the `events` stream, sets that flag and the counter `junk-tale` to it, or to 0 once all ten are
  picked. `content/events/junk-collector.md` shows each tale by `[count junk-tale n: …]` and "I've told you all I
  know" by `[count junk-tale 0: …]`; the trade needs junk, and with none she asks for some (a placeholder line) and
  the one choice, "Next time, then", sets her 4d10 + 10 days as the others do. Save version 32: an old save's
  `junk-tales` (heard in order) becomes the flags of the first n tales. Tests in `test/events.test.js`: ten trades
  tell ten different tales, not in order, the eleventh tells all; with no junk, no trade, no tale, her timer set;
  `pick:` and the migration. The junk collector's verify check puts a bent fork in the bags first.
- **13.12** The scholar as a guest at the inn (2026-12-02, D203): `content/events/the-scholar.md` changed in place
  (same id and slides), from `trigger: needs` with `again: 100 casts` to `trigger: tap`, `once: false`, needing a
  lorebook page and `no-flag lorebook-given`, so it never opens on the shore. A `scholar` hotspot in the inn
  (`content/locations/town.json`), a figure in his colours (`person: scholar`) behind the round table, shown under
  the same needs, so he leaves with the hand-in's `set: lorebook-given`. He is listed before the innkeeper, so his
  chatter comes first in the inn's minute. `content/chatter/scholar.json`: two calls, "Those pages... may I?" (a page
  held) and "All three? Bring them here!" (all three, a new request, so a call quieted by "Not yet" comes back once
  the set is whole), and two life lines, all placeholders. Tests in `test/events.test.js` (no pop-up after a cast on
  the shore with a page; at the table with a page; tapped, quieted; "Not yet" keeps him; the hand-in clears him for
  good) and `test/chatter.test.js` (the calls); a verify check loads a save in the inn with the three pages, hears
  his call, taps him and hands them in (`dist/verify/scholar-inn.png`).
- **13.2** Event text in the log, Baldur's Gate style (2026-12-02, D202): `openEvent` in `src/main.js` writes the
  event's title (in bold, when the event first shows) and each paragraph of a slide's text to the log, once per slide
  shown (`eventLogged`, so `promptPlayer` asking again writes nothing twice, while a choice that leads back to the
  same slide writes it again); a choice writes "> {choice}" (`log.event-choice`) as it is taken, before its roll and
  what came of it, so the order is slide, choice, roll, gains. A new tone `event` in `src/ui/log.js`, coloured by
  `--log-event` in `styles.css` (a pale gold on the dark theme, a slate blue on the light). The text goes through
  `sayEventText`, so `?ph`'s ° marks carry over. A verify check opens the frog from the bench and finds its title,
  slide, "> Observe it closely", the next slide and "> Thank you, frog" in order, in a colour of their own
  (`dist/verify/event-log.png`, `event-log-light.png`); the event die's check finds "> Roll it" before the roll.
- **13.7** The dice (2026-12-02, D202): (a) everything waits for the dice. While they roll, the HUD (the XP bar), the
  action bar, the buff bar, the perk badge and the panes and bags draw `shown()`, the state from before the strike
  (`heldState` in `src/main.js`), and draw the new one when the dice land, as the log does; `body[data-dice]` reads
  "landed" from then until they go. (b) A natural 20 is gold on the player's die (`DICE_COLOURS.gold`, as the
  title's) and red (`crit`) on the fish's, both outlined (`drawDie` in `src/scene/dice.js`). (c) The dive throws the
  desk's d20s (`scene.rollDiceAt`): the player's to land under the fish struck at, the fish's over it, both totals
  floating up as above water; the log line and the catch wait for them, and a second strike ends the first's show
  (R7.6). The owner's bug, square dice in the dive: the dive never had the drawn dice. Since D128 (Phase 7) its dice
  were page badges, a bordered box with the number (`.dive-die`, gone now), which 8.21's d6 didn't touch. Also fixed:
  every dive strike threw before its log line, the save and the redraw, since `diveStrike`'s events had the fish's d20
  (`fish`) overwrite the fish; the d20 is `fishRoll` now (a check in `test/abilities.test.js`). Verify: "everything
  waits for the dice" (the bucket's count and the XP bar hold while they roll, then change) and "the dive's dice"
  (`dist/verify/dive-dice.png`, `dive-dice-rolling.png`); the art sheet's new "The desk's dice" shows a natural 20 on
  both, and its check finds the gold and the red (`dist/verify/dice-natural-20.png`).
- **13.23** The owner's bug, a grey square with "10" over the title's lake bed after leaving a game for the main menu
  (2026-12-02): the action bar, its first button (key 1) greyed and cooling with ten casts left. The bar and the buff
  bar draw over the scene, outside the `.hud` that `body[data-title]` hides, and `render()` returned early with no
  state without emptying them, so they kept the last game's buttons. With no state it now updates both with nothing.
  Also, `.buff-bar`'s `display: flex` won over `hidden`, so an empty buff bar was never really hidden;
  `.buff-bar[hidden]` now is, as `.actions[hidden]` already was. Verify: "the title after a game" plays a warrior's
  cast with Battle Focus, goes to the main menu, and finds nothing showing over the scene but the canvas, and no dice
  out (`dist/verify/title-after-game.png`).
- **13.14** The aquarium (2026-12-02, D203): (a) a fish hides from a predator only if that fish could eat it, by
  the two fish's own lengths and the meal rule's `preyRatio`; `hideRatio` is gone from `rules/tank.json`. The tank,
  the dive and the look pass each fish's `size` to `createShoal`'s `set` (`src/scene/swim.js`); the title screen's
  fish have none, so they use their species' middle length. (b) Feed takes live food: the six baits marked
  `"live": true` (worms, maggots, crayfish, shrimp, the live frog, the small fish; `npm run content` refuses `live`
  off the bait slot), the first in the bags; else the smallest bucket fish a hunter in the tank could eat
  (`tankFood` in `src/engine/barter.js`); with neither, refused with a log line saying what it needs
  (`tank-hungry`), so the button is always pressable. Bread crumbs, flies, sweetcorn and the lures feed nothing now.
  A test in `test/town.test.js` walks the order and the refusal; verify "the aquarium" feeds a tank with a pike:
  the worms, then a roach from the bucket (not the bream, too big), then the refusal
  (`dist/verify/aquarium-fed.png`).
- **The flaky verify server, found (2026-12-02):** `npm run verify` started `serve` through a shell, and on Windows `server.kill()` stopped only the shell; 86 leftover node processes sat on :8123, so later runs failed with connection refused partway. `tools/verify.mjs` now stops the whole process tree (`taskkill /T`); none is left after a run.
- **13.10** A UI style guide (2026-12-02, D202): `docs/ui.md`, written from `styles.css`, `src/ui/` and the
  decisions, as `docs/art.md` is for the scene: the colour variables of both themes and the colours fixed over the
  scene, the fonts and the ten text sizes in use, what `fit` sets, the whole-pixel rules, the three border families,
  touch and pointer, and the WoW patterns copied so far with their decisions. It found ten things that don't agree
  (D71's pixel-art panels aren't built, two window looks, the buff's own tooltip, tap targets under 44 px, three
  bolds, the event die's sizes ignoring `--type`, no creative task for UI art among them) and ends with eight
  questions for the owner. No code changed; `tools/areas.mjs` reads its sections into the area index.
- **13.8** Reading windows (2026-12-02, D202, refines D111): a readable item (the lorebook's pages) opens WoW's book
  frame on a right-click, or a long press on a phone, through the same quick move as equipping (`quickMove` in
  `src/main.js`); reading is allowed with the line out, since it changes nothing. `src/ui/book.js` shows the item's
  name as the title, in its rarity colour, a parchment page of fixed height, a close button (Escape and a click
  outside close it too), and Prev, "Page N" and Next once the text runs past a page. Pages are cut by measuring the
  words in the open window, again on a resize, so a bigger font or a narrower phone just gives more pages. The
  tooltip lost the page's text and its `page` tone, and ends with "Right-click to read" / "Long press to read" by
  the pointer last used (D163). The look is a placeholder, listed under a new creative task, CR-20, the UI's art.
  Verify: "reading" right-clicks each page on the desktop and long-presses on the phone, both themes
  (`dist/verify/read-dark.png`, `read-light.png`, `read-phone-dark.png`, `read-phone-light.png`), and turns the pages
  of a text made long by a changed content file served to the page: ten pages on the desktop, no word lost
  (`read-pages.png`).
- **13.9** A list of knobs (2026-12-02, D202): `npm run knobs` (`tools/knobs.mjs`) writes `docs/knobs.md`, by area
  as `docs/areas.md` is: every key of `content/rules/*.json` with its schema's description (six keys given one), and
  every constant in `src/` whose doc comment carries `@knob` (42 marked, an object listed key by key). 148 knobs in
  all (92 from the rules, 56 from the code). `test/docs.test.js` fails while the list is behind or a knob has no
  description, and shows that a changed number changes the list. Not part of `npm run check`: `npm test` already
  fails while it is behind, as for `docs/areas.md`.

## Phase 14: Minigames (2026-12-04)

- **14.1** The fish that can't swim (2026-12-04, D206): the owner's idea of minigames started by events, settled in
  four answers (pure skill, its own underwater view, a catch roll at once, a reload is a loss). New event words
  `play:` and `catch:` in `tools/event-text.mjs`, forking a choice as `roll:` does; `choose` in
  `src/engine/events.js` sets `state.minigame` and leaves the event open and hidden, `finishMinigame` goes on, and
  `catchRoll` rolls the fish and both d20s from the choice's `events` stream. `src/engine/minigames.js` holds
  fish-swim's knobs (`FISH_SWIM`), what it rolls (eight gaps, from the new `minigames` stream; save version 33) and
  its physics; `src/scene/minigames.js` draws it over the scene, the fish's swimming art mirrored to face right, the
  obstacles plain bars (CR-21). The page (`src/main.js`) plays it each frame in steps of at most 1/120 s, a tap, a
  click or Space kicking; the end holds 0.9 s, then the event's next slide. The event (`fish-cant-swim`) is a
  placeholder at the reedy shore. Measured in `test/minigames.test.js`: a fish left alone sinks to the bottom and
  loses; one kicking whenever it is below the next gap's middle gets through all eight; kicking every frame holds it
  under the surface into the first root. Over forty seeds the catch roll both lands the pumpkinseed and lets it go.
  The browser check (`minigames` in `tools/verify.mjs`) helps the fish, taps once, and sees it lose.
- **14.2** The helped fish comes back (2026-12-04, D207): the owner's follow-up, with two answers (it lives like any
  met fish; the species' maximum size). New event words in `tools/event-text.mjs`: `pool:` (in `applyEffect`,
  `src/engine/events.js`, a fish rolled in the top band at `size.max` and put in through `joinPool`, carrying
  `event`), `release: fish` and `trigger: catch`; `castLine` passes the fish caught to `afterCast`, which opens the
  event the fish names and keeps the fish on `state.event`, carried from slide to slide by `goOn`; `catchFish` drops
  `event`, so the bucket's fish stacks as any other. The content check ties a `pool: … event` to a `trigger: catch`
  event, and warns of one nothing names. The new event `swimmer-caught` is a placeholder. Tests in
  `test/minigames.test.js`: the fish in the pool at the species' maximum, met; caught, the event opens and
  knows it; let go it leaves bucket and pool, kept it costs 1 Luck; another pumpkinseed starts nothing.
- **14.3** The water devil, fish-bombs (2026-12-04, D209): the owner's stand-alone "Bomb Toss" page, converted with
  the owner's answers. `src/engine/minigames.js` holds its rules as pure functions of the time gone by
  (`bombStart`, `bombStep`, `bombTap`) and its numbers in one `@knob` object, `FISH_BOMBS`, the spec's distances
  scaled by 256/560; `rollMinigame` rolls only a seed from the `minigames` stream and the run draws the rest from it
  in order (the toss-back d20 with `roll20`), so no new stream and no new save version. `src/scene/minigames.js`
  draws it over the spot's painting (`drawBombRun`, all placeholders, CR-21), and `src/scene/scene.js` gives the
  painting's horizon, the visible edges and the shake. The page (`src/main.js`, `updateBombs`) shows each toss-back
  roll as floating words and, with the show dice setting, a d20 over the scene. `lose: 1d6 fish` is a new rolled
  count in `tools/event-text.mjs`, rolled in `applyEffect` from the `events` stream. The event `water-devil` and the
  item `arcana-of-fish-explosions` are placeholders at the open water. The art sheet has a playable testbed with
  sliders ("The water devil (fish-bombs)"). Measured in `test/minigames.test.js`: over 2000 seeds per band the
  toss-back hits 5%, 10%, 15% and 20% of the time (within 2.5 points); a fish landing costs exactly one heart, bursts
  the rest and moves the devil at least 73 px over 200 seeds; a red 2 takes two taps 0.12 s apart and a third throws
  it, a tap within 0.12 s counting for nothing; with no taps the game is lost on the player's third heart, and a
  player throwing back every fish once it is within 10 px of the ground beats the devil in some of thirty seeds. The
  browser check (`fish-bombs` in `tools/verify.mjs`) taps a fish once it is low, sees "19+" and then the number with
  Hit! or Missed float up, and loses the rest.
- **14.4** The fish race, fish-race (2026-12-10, D234): the owner's prototype (`drafts/fish-race.html`, made with
  the minigame-prototype skill, D227) ported with the minigame-port skill and the owner's answers. Its rules are
  `src/engine/fish-race.js` (`raceStart`, `raceStep`, `raceTap`, `raceRelease`; numbers in the `@knob` object
  `FISH_RACE`), extracted from the prototype's KNOBS and RULES and changed only in names and data sources: each
  fish's speeds and each predator's size from content, a spot's predators its fish marked predator that grow to at
  least 75 cm (the owner's pick). Its view is `src/scene/fish-race.js`, drawn a pixel at a time into a canvas shown
  as one sprite (`src/scene/minigames.js`), its pictures `src/scene/race-sprites.js`; the fish come from the game's
  own top and back views (`aboveModel`, `behindModel`, now exported from `src/scene/fish-art.js`). `play:` takes the
  race's words and `again`, which reuses the seed kept in the new `lastMinigame` (save version 39). The page holds
  the press until it is let go (pointer up, Space or Enter up, the window losing focus), shows the countdown big in
  chatter's colour (`floatText`'s new `big`), and the settings have "Guided minigames" (off). The event `roach-race`
  is a placeholder at the reedy shore. The art sheet has a playable testbed ("The fish race (fish-race)") with the
  prototype's sliders and the setup as menus. **Measured:** the prototype's own rules, run in node beside the port,
  played 30 races of 30 alike (six spots whose predators agree, five seeds, a fixed hold pattern), to the
  thousandth of a pixel. In `test/fish-race.test.js`: a fish never held loses on four seeds; one braking as the
  rival does (without its waits for predators) beats an easy rival on at least three of four; the reedy shore's
  courses over 40 seeds draw only its five content predators and no eel; held through a predator, the fish is put
  back 24 track points before it. Drawing a frame takes 10 to 28 ms in node (about 12,000 single pixels), and
  starting a race about a third of a second, the rival's learning most of it. The browser checks (`the roach's dare`
  in `tools/verify.mjs`, and the art sheet's race testbed) pass: the countdown shows big, a held press swims and
  shows as held, let go it is released, and left alone the race is lost to the rival. `npm run check` on the
  owner's laptop otherwise failed only the 11 checks DEV_PLAN already lists as the laptop's timing races; the art
  sheet passed in laptop mode.
- **14.5, first step** One shape for every minigame, and the page in parts (2026-12-10, D235, D236). fish-swim's and
  fish-bombs' rules moved out of `src/engine/minigames.js` into `src/engine/fish-swim.js` and
  `src/engine/fish-bombs.js`, their drawings out of `src/scene/minigames.js` into `src/scene/fish-swim.js` and
  `src/scene/fish-bombs.js`; each game, fish-race too, now exports a rules object (`fishSwim`, `fishBombs`,
  `fishRace`) and a drawing object (`fishSwimDrawing`…) with the same parts, and `src/ui/minigame-page.js` plays them
  with no branch per game (fish-race's `raceSetup` became its rules' `setup`, its and fish-bombs' words their
  drawings' `say`). `src/main.js` went from 3,187 lines to 376: the rest is 13 files in `src/ui/`, cut along its
  section headers by a script, with what they share in `src/ui/page.js`. Nothing in the engine's behaviour changed:
  the tests needed only their imports moved. **Measured:** `npm test` 526 of 526; `npm run build` bundles it; a type
  check (TypeScript's, run from outside the repo for this, `checkJs` with unused names on) finds no missing or unused
  name in `src/main.js` and `src/ui/`. `npm run verify:laptop` passes, with the 7 checks that race the animations
  slow or skipped as laptop mode allows; a first run had one failure, not named in what was kept of its output, which
  did not come back on the rerun.
- **14.5** The racing league (2026-12-10, D237), from the owner's answers of that day. A roach on the line begs to be
  let go (`league-roach`, the reedy shore's meter, in place of the roach's dare, now retired); let go, it is the
  player's racer. Five races (`league-race-1` to `-5`), each its spot's draw of the meter once the race before is
  won, each on a fixed course, the roach faster each time (the owner's pick, after the first measurement below):
  `play: fish-race` gained `speed <0-6>` (the player's fish), `seed <n>` (nothing rolled) and `upstream` (every current
  against the fish, twice as many: `FISH_RACE.upstreamMore`; the drawn current drifts back). The last rival is the
  Crimson Dorado (`red-dorado`), legendary, the first fish at speed 6 (the schema and the race now allow 6, for a
  legend only), drawn for now as the golden dorado in reds with a red glowing outline. Giving up, or refusing, gets
  the race-starter (`race-starter`), whose `use.events` calls the race back where it's tossed in
  (`useEventItem` in `src/engine/events.js`; `canStart(…, { summoned: true })` counts only the needs); used
  elsewhere, it says nothing happens and stays. `npm run content` checks a raced fish exists, a speed of 6 is a
  legend's, and an item's events exist. The browser check of the race now plays the league's first race, gives up
  and takes the race-starter, and a new one tosses it back in from the bags. **Measured:** the seeds were picked by
  a bot that drives the player's roach with the rival's own planner (a copy of `src/engine/fish-race.js` with its
  `rivalHolds` and `swim` exported, in a scratch folder), at 100 %, 95 % and 90 % of its best line, over seeds 1 to
  12, the wind at 2 from the west. First, with the roach at its own 3/3 throughout: at very hard, the dorado at 6/6
  (or 6/4) beat the 100 % bot on all twelve seeds, by 2.6 to 7.8 s; at hard, the bot won on five of twelve, seed 3
  by 0.7 s. Its cruise hardly matters: the rival seldom lets go. So the roach gets faster instead, and the last race
  stays very hard. Winning margins in seconds (positive: the roach first) for the seeds chosen:

  | Race | Roach | Seed | 100 % | 95 % | 90 % |
  |---|---|---|---|---|---|
  | 1, common carp, easy, loop | 3 | 10 | +15.5 | +13.9 | +12.0 |
  | 2, zander, medium, loop | 4 | 1 | +8.6 | +7.6 | +5.9 |
  | 3, Ferrstad carp, hard, run, extra-long | 4 | 12 | +4.7 | +2.9 | −0.5 |
  | 4, lake brown trout, hard, run, extra-long | 5 | 3 | +3.5 | −0.4 | −2.1 |
  | 5, Crimson Dorado (6/6), very hard, upstream, extra-long | 6 | 3 | +1.9 | −1.6 | −3.9 |

  With the roach as fast as the dorado, most courses end in a dead heat at 100 % (within 0.1 s on six of twelve).
  `npm run verify:laptop` passes, the 5 checks that race the animations slow or skipped as laptop mode allows (run
  before the roach's speeds, then the league's checks again after). The bench's "Start" in the checks is now the
  button itself (`button:text-is("Start")`): the race-starter's name in the bench's item list matched `text=Start`.
  `npm test` 533 of 533.

## The owner's notes on REVIEW.md (2026-12-04)

Five `**Owner:**` notes taken in one pass (D208).

- **The dive's losing die greys** (refines D202): `strikeInDive` in `src/main.js` throws the die whose roll lost as
  not kept, so it greys as the dice land, as a die that didn't count does (`src/scene/dice.js`). Whose roll won is
  `diveRollWon` in `src/engine/dive.js`, which the dive's start now uses too: the roll itself (a natural 20, else the
  totals), so a fish won but let go by a full bucket still greys the fish's die. Unit test in
  `test/abilities.test.js` (a tie goes to the player, a natural 20, two 20s); the browser check (`dive` in
  `tools/verify.mjs`) counts the grey die's colours in `dist/verify/dive-dice.png`: 11072 grey pixels, the fish's
  die grey after the player's 15 + 2 = 17 beat its 12.
- **Feeding the tank takes the cheapest live bait first** (refines D203): `tankFood` in `src/engine/barter.js` picks
  the live bait of lowest item `value`, the first in the bags of those as cheap; the small-fish bait (value 0) before
  worms, maggots, crayfish, shrimp or a frog (value 1 each). The button and its log line are unchanged. Tested in
  `test/town.test.js`; the aquarium's browser check still passes.
- **Letting go takes an unmarked fish first** (refines D203): `unstackFish` in `src/engine/fish.js` takes
  `{ unmarked: true }`, passed only by `letGo` (`src/engine/barter.js`) and `releaseFish` (`src/engine/game.js`);
  every other removal still takes a marked one first. Tested in `test/fish.test.js` (a slot of three, two marked,
  emptied both ways) and `test/town.test.js` (the Conservationist counts at once from a mixed slot).
- **Bend Reality's log line names the new fish**: `describeEvent` in `src/main.js` names `e.fish`, not `e.from`. New
  browser check (`Bend` in `tools/verify.mjs`): a medium pike bent, the line reads "You bend reality around [Large
  Northern pike]. It grows to 87 cm".
- **No `silent` event word** (drops D204's word): `guildManLeaves` in `src/engine/events.js` replaces `settleSilent`,
  clearing `guild-wait` once it has run out, on arriving and after every cast, and setting `guild-call` as from when
  the wait ran out (a d6 of days before the first trip, `GUILD_BACK_DIE`, a knob; a day of the next half of the year
  after). `guild-man-gone` and `guild-man-leaves` are retired (D44); the word left `tools/event-text.mjs`,
  `tools/content.mjs` (a retired `trigger: needs` event no longer warns) and `docs/events.md`. No new save version:
  the same timers and counter drive it, and no save can be part-way through an event never opened. The Guild's
  test in `test/events.test.js` passes unchanged but for one line (no event seen); a new test shows `silent:` is now
  an unknown key, the two events retired, a wait not yet run out left alone with no die drawn, and one run out by
  casts cleared with his call a d6 of days on.

## Review 4 (2026-12-06)

A code and doc review of everything since the last code review was fixed (`dce2770`, 2026-11-23): Phases 13 and
14.1–14.3. Four reviewers (engine; page and scene; tools, tests and content; docs), each finding checked in the code
before it was fixed; the owner's calls on three are D210. Measured: 460 unit tests and every browser check pass.

- **Minigames (D210):** nothing else could be done while one was played. Its event's dialog is closed, so the bar's
  keys started abilities (a dive under the event), the map travelled, the bucket let fish go (dodging the water
  devil's `lose: 1d6 fish`), and a tap on the scene closed a pane instead of kicking. The engine now refuses
  abilities, travel and every way a fish leaves the bucket by hand while `state.event` is set, and the page closes the
  panes and holds the bar and the buttons. Leaving for the title mid-game left the run behind: a new game picked it up
  (fish-bombs with the old game's seed), and a leave during the hold at the end made every later minigame ignore taps.
  `resetMinigamePage` in `src/main.js` forgets it on the end, the title, a new game and a load; a toss's words still
  to come skip a run that is gone.
- **Goblin gear (D210):** a scare used up a glint it landed on and logged the hit (against D193); a snap on a splash
  missed started the piece rebuilding though nothing snapped (D195).
- **`pool:` (D210):** the helped fish carried the player's values at the choice, counted again when hooked (D153).
- **The page:** the event die's texture was never freed (`createDice` has a `destroy()`); a fish held back for a full
  bucket by an event's catch roll waited with no dialog until some later action; the event's title was logged twice
  around a minigame; chatter floated over one; actions taken while the dice rolled drew the state from before the
  roll until they landed (they finish the dice first now).
- **Content checks:** a counter or timer an event reads must be written by an event or the engine (`ENGINE_WRITES`
  in `tools/content.mjs`), so `needs: count cat-trust fivee` or `no-timer devil-awy` no longer pass as never set;
  `tally … to 0` is refused. The checks of 14.1–14.3 (a pooled fish's event, `release:` outside a catch event, a
  minigame's fish, an event's face) had no test; one in `test/events.test.js` now breaks each. A gear test that could
  pass on `false === false`, and the water devil's testbed check that passed on "0.0 s played", fixed.
- **Docs:** DEV_PLAN.md's finished tasks (8.12, 8.16–8.25, 14.3) cut to one line each, several of them wrong since
  D196–D208; "Where things stand" cut to the current state; built ideas in `docs/ideas.md` marked; content no longer
  cites REVIEW.md, and `test/docs.test.js` now reads `content/**/*.md` for it; `docs/events.md`'s headings cite their
  decisions, so `docs/areas.md` links them; D197, D206 and D207 cited in the code; README's file map and commands.
- **Not changed, in Known gaps:** an event's `catch:` counts one-attempt buffs without spending them; the helped fish
  is lost without a word to a dive or a predator.

## Phase 15: The green sun and the blood moon in the game (2026-12-06)

- **15.1, 15.2** (D211): from the owner's loose notes (`docs/ideas.md`) and four answers (the green sun's day stays
  clear, the blood moon lasts one night, fish find −10 as a placeholder, plants only as catches for now), then two
  more (the green sun ends at sunset; a full moon whose full phase touches autumn counts). `src/engine/omens.js`
  rolls at a step crossing sunrise (the green sun: summer, clouds and rain at 0, a d20 with disadvantage at 17 or
  more, once a game year) or sunset (the blood moon: the first sunset of a full phase touching autumn, a 20), from a
  new `omens` stream (save version 34), and keeps the last of each in `state.omens`. `stepTime` doesn't move the
  weather under a green sun; `conditionBuffs` adds a buff for each (the green sun's with fish find −10);
  `rollLoot` gives a water plant for anything not a fish under a green sun; a pool's predators, under a blood moon,
  eat until there's no prey they can take; `src/main.js` sets `omenNow` as the weather's `sky`, so the scene draws
  D174's and D175's looks. Before building, a simulation of the summer weather (`docs/sources.md`) gave the odds per
  chance; after, 5,000 game years through `stepTime` gave a green sun in 33.5% of years and a blood moon in 10.7%.
  Tests in `test/omens.test.js`.
- **After, the same day** (D211, D212): the owner's log lines for both, the green sun's in its own green; the green sun
  only overgrows spots with plants, giving their own plants at their weights (`plantsHere`), and leaves the others be;
  and a pool's predator now grows a size band for each fish it eats, any night (`growFish`, Bend Reality's step
  without the rarity). Measured in `test/omens.test.js`: under a blood moon a pike of 90 cm eats every roach under
  half its length, growing a band for each; on an ordinary day, each meal is one band up, its rarity kept.

## Phase 16: Starting stats and the three classes (2026-12-07)

The owner's first pass at the fishing numbers (D213): rolling a character had no guard on the totals, so rerolling
paid off, and the gap between the lowest and highest rolls left no room for levels, buffs and items. The classes
stayed as the owner meant them: the Fighter lands fish more easily, the Wizard gets more bites, the Rogue finds more
of what isn't a fish and may level slower for it. The measurements that shaped the numbers are in D213, D214, D218
and D219 (the last with all of the phase stood in on the engine before it); what the build measured is under 16.6.

- **16.1** Every stat point worth 5% (D220): the bite became `roll20` + Fish Find against the location's
  `biteThreshold` (11 at every fishing place, 40 in town), in place of d100 + Fish Find ≥ 50, the depth bonuses with
  it. Every Fish Find in `content/` divided by 5 and rounded, a small one to at least ±1 (the green sun's −10 became
  −2, the big fish's ±100 ±20); goblin gear's d6 of Fish Find a d2 (`roll2`, a new die). Save version 35.
- **16.2** Loot Find in place of Treasure Find as the third stat (D220): a game value of its own, which
  `deriveValues` turns into +5 Stuff Find and +1 Treasure Find a point (`LOOT_FIND`, `src/engine/values.js`); Treasure
  Find and Stuff Find stay for items and perks. The Rogue's placeholder +10 Stuff Find went; R6.1 and the class
  descriptions changed with it. Save version 35 renames the stat and divides Fish Find.
- **16.3** A fixed total, rolled (D221): each class has 2 in its own stat (Fighter Skill, Wizard Fish Find, Rogue
  Loot Find) and 2 points, each given by a d3 (`roll3`); the class files hold `own`, `points` and `rolled`. Rerolls
  stay unlimited. Save version 36 rolls an old character's split again from a one-off `restat` stream. The sim's
  `stats=max` is 4 in the own stat, `min` 2 with 1 and 1.
- **16.4** Fish one point easier, worth as much XP (D221): every fish's difficulty −1 in `content/fish/`, and a
  fish's XP is its difficulty + 1 (`XP_OVER_DIFFICULTY`, `src/engine/fish.js`) + `fishXp`. Save version 36 makes the
  fish waiting in the pools a point easier too, their XP kept.
- **16.5** The Rogue's XP for white items (D214, D222): `whiteItemXp`, a game value in percent of the level (the
  Rogue's class file adds 50), given in `takeItem` for every white item found (a cast, Gut, Greedy Fish, Polish,
  Fence's pick, goblin gear, a class fish's stolen goods), a new character counted as level 1; the log adds
  "+N XP." to the find. R6.2 brought in line: items give no XP but these.
- **16.7** The Rogue's perks turned to white items (D214, D222): **Fence** offers two of the same kind (`pickTwo`
  draws the second from the first's table; `findChoice`, `pendingFind` in save version 37, `chooseFind`);
  **Polish** turns the next junk into a white item (`junkToWhite`); **Gut**'s text only. Their descriptions are
  placeholders (CR-12).
- **16.8** Perks off the old numbers (D215, D223): Magpie Eye +1 Loot Find; Fish Sense +1 Fish Find with 16.1;
  Battle Focus a fixed 13-cast cooldown and Full Force 10, `minusLevel` gone from the schema, `cooldownFor` and the
  strings.
- **16.9** Gut and Bend Reality after a full bucket (D215, D223): an ability a catch lights stays in `state.lit`
  while the keep-or-release choice waits, and `releaseFish` lights it if the fish was kept. The sim keeps every
  catch (D219): its bucket is emptied whenever it fills, nothing goes back to the pool.
- **16.10** Ever-Summoning makes Summon Fish last 3 casts (D216, D223): the buff holds 3 attempts
  (`EVER_SUMMONED`), its cooldown 13 from the first, so 3 certain bites in 13 casts; it no longer summons by itself.
- **16.11** Look Underwater adds Skill by a fish's looks (D217, D224): +1, +2, +3 for its shadow, colours and name
  (`lookSkill` in `content/rules/pool.json`), a `look-underwater` term on the roll, for every fish the line takes
  from the pool; a class fish looked at is marked `looked` and gives +3. The Wizard's level 3 is Recall or Look
  Underwater; Rift Fishing has `offeredAt: 4`, so level 4 always offers it beside one drawn perk; `offers` no longer
  offers a class perk already held.
- **16.12** Jump In as first meant; the dive at level 5; Overwhelm at 7 (D218, D225): Jump In holds the fish that
  got away in `state.jump` (save version 38) until a click inside the target lands it (`landJump`,
  `src/engine/dive.js`), a reload landing it too. The target is `src/scene/target.js`: four red pieces after
  Half-Life's damage indicators fly in and lock on the fish, up to 5 of the pool swimming by (placeholders, CR-22).
  The dive is now what the level-5 passive **Deep Dive** (placeholder name) makes of Jump In, opposite Full Force;
  Overwhelm moved to level 7, opposite **Ambidextrous Angling**, a second pole that does nothing yet.
- **16.13** A fish gives XP only the first time it is caught (D219, D226): `catchFish` adds no XP for a fish marked
  `released`, on every path; the book still counts it, a stew twin is a fish of its own, Bend Reality on one gives
  no XP for the growth, and the log says why (placeholders, CR-12).
- **16.6** Measured (2026-12-07), `npm run sim` on the build, 50 games of 1,000 casts a run, the sim keeping every
  catch, taking the first perk offered unless named; against D219's stand-in rerun at the same splits (from a
  checkout of 81c3211, `tools/sim-stand-in.mjs run`, deleted after).

  | Class, split | Bites | Fights lost | XP a cast | Casts to level 5 | Games at level 7 | Stand-in: lost, XP, L5, L7 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Fighter 4/0/0 (max) | 49% | 44.5% | 0.98 | 295 | 18/50 | 43.3%, 1.03, 272, 23/50 |
  | Fighter 2/1/1 (min) | 55% | 53.2% | 0.94 | 301 | 11/50 | 51.3%, 0.98, 277, 16/50 |
  | Wizard 0/4/0 (max) | 75% | 60.1% | 0.84 | 318 | 6/50 | 58.1%, 0.89, 301, 11/50 |
  | Wizard 1/2/1 (min) | 67% | 55.8% | 0.82 | 324 | 3/50 | 53.9%, 0.88, 304, 8/50 |
  | Rogue 0/0/4 (max) | 50% | 61.2% | 1.08 | 296 | 35/50 | 59.6%, 1.11, 284, 39/50 |
  | Rogue 1/1/2 (min) | 55% | 57.8% | 1.02 | 291 | 26/50 | 56.5%, 1.06, 282, 32/50 |

  Rolled stats: Fighter 0.95 XP a cast, level 5 in 301; Wizard 0.84, 320; Rogue 1.04, 292. **No bug found:** every
  number is within the stand-in's spread over the splits (D219: Fighter 0.90–1.06, Wizard 0.79–0.94, Rogue
  1.01–1.11), and the build runs a little behind it everywhere: 0.03–0.06 XP a cast, 1–2 points more fights lost,
  9–24 casts more to level 5. How much of that is chance: the same run's first and second 50 games (seeds 1000–1049
  and 1050–1099) differ by up to 0.05 XP a cast, 2 points of fights lost and 8 casts to level 5. Beyond it, the
  differences the stand-in was known to have: Ever-Summoning's 13 casts against its 12 (D223), its Jump In giving the
  fish's XP while leaving the fish in the pool to be caught again, and its Look Underwater a guess (+1.7 Skill on the
  casts it covered; the build gives +2.2 on the 53–54% of the Wizard's fights against a fish looked at).
  **The Wizard's bites** with 16.10's Ever-Summoning: 67–75% (the old one gave 75–83%), Summon Fish and its passive
  used about 164 times a game; it still loses the most fights (56–60%), a fifth of its fish being rift fish, which
  Look Underwater never saw. **Levelling speed:** the Rogue is not slower: it reaches level 5 as soon as the Fighter
  (291–296 casts against 295–301) and level 7 in more games (26–35 of 50 against 11–18), its white items worth
  0.42–0.58 XP a cast (white items on 11–16% of its casts); the Wizard is the slowest (318–324 casts, 3–6 games of 50
  at level 7). **The Fighter's levels 5 and 7, both ways:** at level 5, Deep Dive (taken by `first`) against Full
  Force (`prefer=full-force`): 0.98 and 0.94 XP a cast against 0.86 and 0.83, level 7 in 18 and 11 games against 5
  and 4. At level 7 the sim's `first` takes Ambidextrous Angling, which does nothing; the sim gained `prefer=` to take
  a named perk whenever offered (`tools/sim.mjs`, tested in `test/sim.test.js`). Over 30 games of 2,500 casts
  Overwhelm, taken at level 7 (1,028 casts at the best split, 1,071 at the worst), cut the fights lost over the whole
  game from 45.0% to 34.9% and from 53.8% to 44.3%, XP a cast from 1.02 to 1.11 and 0.98 to 1.09, level 8 in 1,880
  casts against 1,993 (1,924 against 2,090). With both actives (`perks=active`: Battle Focus, Full Force) 0.87 and
  0.84, with Overwhelm 0.97 and 0.95. Over 1,000 casts Overwhelm barely shows (0.98 against 0.99): only a third of
  the Fighters reach level 7 by then. **Perks that do nothing in the sim:** Aquarium, Conservationist and Sushi
  Enjoyer (held by 10–23 of 50 games each) and Ambidextrous Angling, so the sim's levels run a little behind a player
  who takes something that works. Not in it, as before: quests, the stew, the alchemist, other spots, releasing fish.

## Fish speeds (2026-12-10)

- **11.16** Every fish's speed from the real fish (D232): `speed: { burst, cruise }`, whole steps 0-5, in all 124
  fish files and required by `schemas/fish.schema.json`; the minigame kit's fish table gained both columns. Two
  lookup agents found measured figures for about a dozen species; the rest are Claude's judgement from the fish's
  way of life (`docs/sources.md`). Spread: burst 1-5 for 11, 37, 44, 25 and 7 fish; cruise 25, 42, 48, 8 and 1 (the great sea salmon). No engine change, no save
  version change.

## The old cat in town (2026-12-14)

- **8.9** The old cat's whole trust arc, and its petting ported (D249–D252). Two new event words: `timer: <name>
  till sunrise` (runs out at the next sunrise, `nextSunrise` in `src/engine/time.js`) and `name: <word>`, a name the
  player types, kept in the save's new `names` (save version 41), read as `{<word>}`; a buff can now last
  `{ "sunrise": true }`. Four events (`old-cat-meets`, `old-cat`, `old-cat-trusts`, `old-cat-hearth`), the cat's
  chatter and the innkeeper's rat lines, five placeholder places for the cat on the street and one by the inn's
  hearth. The petting minigame (`play: cat-petting`) ported from the owner's prototype with its numbers and order of
  draws; the minigames' shape gained `move` and `leave`, and the page a Leave button. Measured in
  `test/old-cat.test.js`: a whole arc from the first meeting to the cat by the fire, seven days of feeding with one
  fish a day (14 trust from 1 + 1 + 2 + 1 + 3 + 3 + 2 + 1), the feeding refused until the next sunrise even 23 hours
  on, never an epic or legendary fish; the buff only from the first won visit of a day; every pose coming up over
  200 seeds; 10 s of scritching leaves the meter short, 22 s fills it. `tools/verify.mjs` checks the cat on the
  square, the naming's field, and the petting opening and leaving at the hearth. The art sheet has a testbed with the
  prototype's sliders ("The old cat (cat-petting)").

## The people pool (2026-12-16)

- **8.33** Guests come and go like the fish (D254). The inn's sixty fixed faces became the people about,
  `state.inn.folk` (save version 42), tended at each sunrise from the `inn` stream (`tendPeople`, `src/engine/inn.js`):
  about 25 locals, who stay for years and move away for good, each replaced by a newcomer; and travellers, 0 to 3 a
  sunrise by the season's weights, who lodge a rolled number of nights (`LODGING`), are in the inn every day of it,
  then go home, where they may be remembered and come back. A new face always gets a new number. Locals drop in by
  their kind's chance, villagers twice as often in autumn. Memories are forgotten for anyone neither about nor among
  the last 60 gone home, unless their standing moved (`forget`). An old save's sixty faces split into the first
  locals and travellers at home, every memory kept. First built with the travellers staying weeks in a pool of 60
  and walking in most days, about 24 guests a day; reworked the same day after the owner's review (6–10 a day,
  lodgers in every day). **Measured** (eight seeds, three years each, a throwaway script; the long-run checks are in
  `test/inn.test.js`): 7.9 guests from outside a day (7.2 in spring, 7.8 in summer, 8.7 in autumn, 7.7 in winter;
  from 1 to 18 on single days), 10.2 with the regulars; 2.8 in at once at mid-evening, 3.6 at the evening's busiest
  moment on average (11 at most); 1.5 travellers arriving a sunrise, 37% of them faces met before, 4.5 lodging at
  once; about 110 new faces a year; about 21 villagers and 4 townsfolk about; 1.4 dwarves lodging in the caravan's
  last week, 0.1 in summer and winter. A new game has 3 or more guests from outside on its first day on average.
  A game three years on keeps 11 kB for the inn (3.9 kB the people about and gone home, 6.4 kB the memories of 93
  people, 0.8 kB the day), against 3.1 kB at the start, and levels off there; three years of sunrises step in 0.1 s.

- **8.36** The people pool's follow-ups (D254 updated; the owner's answers on its review items). Busy times busier:
  0 to 3 travellers a sunrise, 0 to 2 in winter, and on the tax rounds (spring, autumn) none or one more from the
  Kingdom. The dwarves' caravan comes as a group (`tendCaravan`): on a rolled day of spring 1–4 or autumn 14–17, the
  master, his child (the same two faces every time, placeholder roles) and 2–5 (spring) or 4–9 (autumn) dwarves lodge
  two nights, and eight days later one night on the way back; no dwarf travels alone while it is about. Lodgers are
  back in before the evening (a d6 of morning to sunset) and in through supper and the night. **Measured** (eight seeds,
  three years each, a throwaway script): 8.8 guests from outside a day and 6.6 in at once at mid-evening, too many
  for the owner, so the next entry's numbers replace these; 74% of a later caravan's dwarves met before. A game three
  years on keeps 12.6 kB for the inn (4.1 kB the people, 7.7 kB the memories of 112 people), against 3.4 kB at the
  start.

- **The owner's answers on 8.36 and the stew** (2026-12-16; D254, D255 updated). Fewer travellers: a d6 of 0, 0, 1,
  1, 1, 2 a sunrise (0, 0, 0, 1, 1, 1 in winter), the tax rounds and the caravan on top, the caravan's nights kept.
  The caravan master and his child became named people (`content/people/caravan-master.json`, `caravan-child.json`),
  lodging through `folk.caravan.named` (save version 44 moves a build's numbered pair to their ids, memories with
  them). The stew: a lodger brings only on the first day of a stay; the Onion Grandma's onion only while she is in;
  prep capped at a game day (`prepMost`). **Measured** (eight seeds, three years each, a throwaway script; checks in
  `test/inn.test.js`): 6.6 guests from outside a day over the year, 9.0 with the regulars; spring 7.1, summer 5.7,
  autumn 9.2, winter 4.7 (single days 0 to 24); in at supper 3.8 on an evening without the caravan (spring 5.0,
  summer 3.5, autumn 5.9, winter 2.6 with it), 11.3 while it lodges (21 at most), 14 guests on its days; about 80 new
  faces a year. **The stew** (three seeds, eight weeks each from a new game, a throwaway script): 7.0 things brought a
  day (12.3 before these changes), 8% protein, 1% the Grandma's onion (4%), the innkeeper's wife 2.0 a day (1.5);
  of an evening (20:00) without the player's fish 4.5 items in the pot, 1.9 kinds potent (3.6), protein potent on 13%,
  a bowl of 82 minutes (89), Hearty on 2% (1%); with a 1.2 kg bream (4 portions) put in at 15:00, 2.8 kinds potent
  (4.5), a bowl of 201 minutes (209), Hearty on 11% (30%). The pot never held more than 19 items.


## The stew's shared pot (2026-12-16)

- **8.32** The stew's shared pot (D255). The pot became `state.stew` (save version 43, a new stream, `stew`), stepped
  with `stepTime` every half hour (`stepStew`, `src/engine/stew.js`): each ingredient tracked on its own through prep,
  building up, potent, tapering and gone on the real cooking times ×6, with portions from a fish's weight or a
  delivery's size; each guest who walks in eats a bowl and brings an item from their home's list for the season
  (`content/rules/pantry.json`), nudged by traits; the Onion Grandma's onion for a guest with nothing; the innkeeper's
  wife's larder on slow days. The player gives to take (a fish since sunrise); the bowl's buff from what is potent,
  its length from potent protein, a guest's counting fully; Hearty for a thick, varied pot; the stew window lists only
  what is potent; the moment the player's fish reaches the pot is logged. The * items researched into
  `docs/sources.md`. **Reworked the same day after the owner's answers to a review:** bowls take only from what is potent
  or tapering, so a fish always reaches the pot (a 25 cm perch had arrived only 56% of the time); Hearty and the
  innkeeper's wife's slow day count kinds of food, not ingredients; guests bring on arrival but eat at supper if
  lodging or still in then; protein weighs 3 in a list (from 1); 40 minutes a portion (from 20); mushrooms give Stuff
  Find. **Measured** after it (three seeds, two seasons each from a new game's start, a throwaway script; the
  long-run checks are in `test/stew.test.js`): 12.1 things brought a day, 8% of them protein, 11% the Grandma's
  onion, 1.4 a day from the innkeeper's wife; all 48 kinds came in. **A typical evening** (20:00) without the
  player's fish: 6.3 items in the pot, 3.0 kinds potent and shown, protein potent on 17% of evenings, a bowl of 96
  minutes, Hearty on 2%. **With the player's fish** put in at 15:00: a 1.2 kg bream (4 portions) 4.0 kinds potent, a
  bowl of 223 minutes, Hearty on 26%; a 0.7 kg bream (2 portions) a bowl of 135 minutes, Hearty on 24%; a 25 cm perch
  (1 portion) 112 minutes, Hearty on 22%, and it reached the pot every time (99% counted, the last day's fish still
  cooking when the run ended). The pot never held more than 27 items. Two earlier rounds, before the rework, took
  `potent` to 75 and Hearty's solids to 150 g (from 175 g, when Hearty never came without the player's fish), and
  had bowls of only 37 minutes without the player's fish.
  **After the people pool's rework (8.36) and the inn's crowd (8.34)** fewer guests came and lodgers brought only on
  their first day: about 7 things a day, Hearty with the 1.2 kg bream on 1 evening in 9 (12% once D256 made the Drunk
  eat every supper). The owner chose more per guest: **each arriving guest brings one or two items** (`items`). With
  that alone Hearty with the bream came back to 20%; so `potent` went to 85 and Hearty's solids to 130 g. The stew now
  also feeds and takes from only who is really in (`reallyIn`, D256), so the Drunk stops once the bog has him.
  **Measured** after it (the same method: three seeds, two seasons each, evenings at 20:00, the player's fish put in
  at 15:00): 9.9 things a day from guests and 1.7 from the innkeeper's wife (11.7 in all), 8% protein, 9% the
  Grandma's onion. Without the player's fish: 5.2 items in the pot, 2.5 kinds potent, protein potent on 20% of
  evenings, bowls of 113 minutes, Hearty on 4%. With it: a 1.2 kg bream 3.5 kinds potent, bowls of 232 minutes,
  Hearty on 25%; a 0.7 kg bream 171 minutes, 27%; a 25 cm perch 139 minutes, 25%, and it reached the pot every
  time. At most 31 items in the pot.

## The inn's crowd (2026-12-16)

- **8.34** The inn's figures follow the list (D256). Who is in now became one list for the Who list and the room
  (`whoIsIn`, `src/engine/crowd.js`): the Drunk's and the Onion Grandma's figures stand only while the day's list has
  them in (a new event word, `needs: in-inn <person>`), a named figure whose other needs fail is off the list too, and
  the scholar and the dwarf gourmet, whom their events bring, are on it while they stand (a hotspot key, `listed`).
  The Drunk keeps his own hours (`REGULAR_HOURS`): in at sunset's hour or in the evening, on a d6, every day, till the
  next dawn's first hour. Each guest rolls a job on a label of its own (`content/rules/jobs.json`, by group, home and
  ring), shown in the Who list's role; six seeds' rolls from before were checked unchanged. Everyone in without a
  figure of their own is a placeholder figure tinted by group, placed as they walk in and kept till they go
  (`seatDay`), mostly at the big table, about six figures at most with the named ones; a tap shows their name and
  `<job>` over a line from their group's chatter for their mood (`content/chatter/guest-*.json`, a line key
  `moods`), and guests speak only then. A first count of the seating was
  replaced after the review below. With the Drunk in at every supper the stew's Hearty with a 1.2 kg bream went from 18% of evenings to 12%
  (`test/stew.test.js`, two seasons). No save change.
  **After an independent review:** the cap had counted the named figures at each arrival by today's flags and timers,
  so giving the scholar his page or the gourmet leaving for his walk re-seated the whole day (177 guests moved, 34
  vanished, 2,420 appeared over five seeds and thirty days); the seating now reads the day's visits only, the
  regulars counted by the list and the gourmet and the scholar never, and a test toggles those flags and timers and
  the bog's mid-evening and finds nobody moved. **Measured** (five seeds, twenty days each from a new game, `test/crowd.test.js`, the game stepped
  sunrise to sunrise): 574 of 734 got a place (78%), 464 of those at the big table (81%), 160 in the list only; at
  most 9 figures at once. Also: the Onion Grandma's madman tale waited for nothing and could come with her figure
  gone (now `needs: in-inn onion-grandma`, and `npm run content` refuses `in-inn` for anyone never on the list by
  name); a tapped guest with no line for their mood kept their name over their head for good (the name now goes with
  the line's time); the art sheet's days stepped a whole day's minutes from the first sunrise, which lands before
  the next one as the season moves it (seed 7 from day 80), and now step from each day's own end.
- **8.41** The crowd's follow-ups (D257), the owner's answers on 8.34's review items. **A guest in the list only takes
  the next seat that frees** (`seatDay` plays every leaving too, and keeps when each place was taken; `placeAt`):
  the seat just left, else the one they want; nobody seated moves. **Measured** (the same five seeds and twenty days
  as 8.34, sunrise to sunrise): of 736 visits by the crowd, 568 seated as they came, 116 waited in the list and then
  sat down (a median wait of 377 game minutes, a mean of 447: mostly an evening's lodgers waiting for the day's guests
  to leave), and 52 never got a place, from 160 of 734 before. **The scholar and the gourmet eat and bring at the
  stew** (`listedVisits`), in from sunrise while their figures stand. **The Drunk stays away one day in seven**
  (`STAYS_AWAY`), from the roll the inn stream already drew for him, so no stream and no save change: on the crowd
  test's 112 days rolled from their own seeds he came on 101. **The stew** over two seasons (`test/stew.test.js`,
  seed 4), before and after the gourmet's daily bowl and delivery and the Drunk's odd days off: deliveries 12.6 to
  13.0 a day, protein 7% to 10% of them, potent kinds of an evening 2.4 to 2.7, Hearty without the player's fish 1.7%
  to 5% of evenings, with a 1.2 kg bream put in mid-afternoon 21% to 28%. **Hovering a guest** with a mouse shows
  their name and `<job>` in a tooltip in the scene's bottom right corner (`hoverGuest`, `showTipInCorner`); the
  first try put it over the guest, where the verify screenshot showed it covering the line a tap says over their
  head. A verify check hovers a guest at the big table. No save change. **An independent review** (Opus) found no
  bug; after it, a click takes the tooltip down (it stayed up over what the click opened till the mouse moved), the
  verify check fails if seed 1 seats nobody at the table instead of passing untested, `REGULARS` says the Drunk's
  number is ruled by `STAYS_AWAY`, and two seating cases are tested: a waiter beats a newcomer at the same moment, and
  a regular leaving seats the first waiting.

## The stew's second part (2026-12-16)

- **8.37** A good pot's mood, the inn jobs, the pot's picture (D258). **A good pot, a good mood:** a guest who eats a
  Hearty bowl turns content, glad if the player's fish was potent in it (a guest from outside; the named people keep
  their own), remembered as their mood, so their chatter
  warms (a line about the stew per group for glad and content); every three Hearty bowls with the player's fish move
  their standing with the player one step, as far as Liked (`eatenBy`, a count `fed` in their memory). **The inn
  jobs** (`src/engine/inn-jobs.js`): "Help out" on the inn's page opens a jobs window (a vendor of a new kind, `jobs`),
  each job half an hour, one step as a cast's (`helpOut`): filleting (the player's fish in prep skip half of it and
  feed a bowl more) and the dishes (2 to 4 days later, at sunrise, the swineherd's pork, 4 bowls) for everyone; the
  dwarf's wood (the fire hot four hours, 40% of the building up sooner), the orc's foraging (one or two wild things by
  season) and the human's larder (one or two leftovers) one day in two each, rolled at sunrise. A new stream, `jobs`,
  save version 45; four new ingredients (pork, hare, bilberries, rosehips). **The pot's picture** over the stew
  window's list (`src/ui/pot-picture.js`, `potPicture`), and the art sheet's "The stew's pot". A verify check helps
  out (filleting, the dishes) and reads the picture; another opens the testbed. **Tuned while building:** the pork
  first came at the hour the dishes were washed, a few days on, so it was potent only after midnight (never at
  20:00): it now comes at that day's sunrise. At 8 bowls a daily wash made bowls of 415 minutes from 220; at 4, 319.
  The larder's 2 or 3 leftovers took Hearty with the player's fish from 31% of evenings to 49%; at 1 or 2, 42%.
  **Measured** (three seeds, 180 days each from a new game's start, a 45 cm bream (4 portions) put in at 15:00 every
  day and the jobs done then, read at 20:00; a throwaway script, the season's checks in `test/inn-jobs.test.js`):

  | Done daily at 15:00 | Kinds potent | Bowl | Hearty | Fish potent after | Guests glad / content a day | Guests Liked (three runs) |
  |---|---|---|---|---|---|---|
  | nothing (the fish only) | 3.7 | 220 min | 31% | 270 min | 0.51 / 0.42 | 34 |
  | filleting | 3.6 | 221 min | 28% | 180 min | 0.64 / 0.34 | 40 |
  | the dishes | 4.1 | 319 min | 31% | 270 min | 0.41 / 0.56 | 31 |
  | wood (a dwarf, on its days) | 4.0 | 296 min | 32% | 254 min | 0.55 / 0.62 | 33 |
  | foraging (an orc, on its days) | 3.8 | 220 min | 37% | 270 min | 0.51 / 0.44 | 35 |
  | the larder (a human, on its days) | 4.2 | 227 min | 42% | 270 min | 0.74 / 0.54 | 47 |
  | filleting, the dishes, the larder | 4.6 | 319 min | 36% | 180 min | 0.90 / 0.59 | 83 |
  | filleting, the dishes, wood | 4.3 | 365 min | 28% | 163 min | 0.74 / 0.57 | 60 |
  | filleting, the dishes, foraging | 4.2 | 322 min | 31% | 180 min | 0.71 / 0.52 | 54 |

  Without the player's fish: 2.7 kinds, bowls of 111 minutes, Hearty on 4%, 0.59 guests content a day; with the dishes
  alone (no fish) the pork made it 3.3 kinds, 200 minutes and Hearty on 16%. The pork was potent at supper on about
  half the evenings (44 to 51%). With the fish alone the first guests reached Liked from day 12. Filleting makes Hearty
  at 20:00 a little rarer: the fish is in by 18:00, so more of the supper's guests eat it (more glad, more Liked) and
  it runs out sooner.
  **An independent review** (Opus) found no engine bug; after it, the pot's picture is sized to a whole number of
  device pixels (`potCssSize`, D10: at devicePixelRatio 2.625 its 3 CSS pixels smeared), the pork's day is counted in
  sunrises from today's (washing before dawn brought it a day early, and a `days` of 0 or 1 could set it at a sunrise
  already past, so it never came; the schema's least is now 1), and save migration 44 derives the `jobs` stream even
  for a save without a pot. The owner then cut the pork to 2 bowls (was 4); measured again (seeds 1–3, 180 days, no
  fish): the pot Hearty at 20:00 on 4.1% of evenings, 15.9% with a daily wash, so the size hardly matters: the
  pork comes at sunrise and is still in the pot at supper. So the pigs now take time to grow (`dishes.every`, 7 days:
  no pork while one is on its way or within a week of the last): with a daily wash, 69 deliveries in 540 days (one in
  about 8), the pork potent at supper on 10% of evenings, and the pot Hearty without the player's fish on 4.3% of
  evenings (4.1% without washing).

## The harvest feeds the pot (2026-12-16)

- **8.35** The farms' harvest, the world sim's first chain from end to end (D259). **The weather tallied:** every
  half-hour step adds the weather's rain, warmth and sun to the year's `spring`, `summer` (up to the grading day) and
  `late` (summer's days 15 to 21) sums, in `state.harvest` (`src/engine/harvest.js`, save version 46, a new stream,
  `harvest`). **Graded once a year** on summer's 22nd: 2d6 a ring plus its rule's points (`content/rules/harvest.json`,
  sources in `docs/sources.md`, "The harvest"), at most 4 bad, at least 11 exceptional. **At the stew,** a farm guest
  brings by their ring's grade (`delivery`'s `grade`): bad, half bring nothing (the Onion Grandma's onion while she
  is in); exceptional, 3 in 10 one more and the rarer things more often. **Heard of** in the stew window's first
  lines (`potWords`), the innkeeper's chatter (`needs: harvest any bad`, a new need word) and the villagers' (new line
  keys `harvests`, `rings`), all placeholders. A verify check opens the stew with ring 2 bad and ring 1 exceptional.
  **Tuned while building:** the grading first ran on any summer day from the 22nd on, so a game begun on the 25th
  graded at once on an empty tally; now only on the 22nd, and such a game waits a year.
  **Measured.** The thresholds, from the weather hexflower alone (3000 game years, a throwaway script; each period's
  average, by percentile):

  | Period, measure | 10% | 20% | 50% | 80% | 90% | Threshold in the rules |
  |---|---|---|---|---|---|---|
  | spring rain | 0.99 | 1.06 | 1.22 | 1.36 | 1.44 | wet 1.35 |
  | spring warmth | 5.74 | 5.94 | 6.34 | 6.74 | 6.96 | cold 5.95 |
  | summer rain (days 1-21) | 0.59 | 0.66 | 0.80 | 0.96 | 1.05 | dry 0.65, wet 0.95, very wet 1.05 |
  | late rain (days 15-21) | 0.43 | 0.54 | 0.79 | 1.07 | 1.21 | wet 1.05 |
  | late sun (days 15-21) | 3.04 | 3.23 | 3.57 | 3.87 | 4.03 | sunny 3.85 |

  The grades over 300 game years (seeds 5 and 6, the weather and `stepHarvest` alone): ring 1 bad 58, good 219,
  exceptional 23; ring 2 66, 214, 20; ring 3 60, 212, 28; ring 4 69, 214, 17. Terms met: a dry summer 54 years, a wet
  one 62, a very wet one (blight) 23, a cold spring 51, a wet spring 59, a wet late summer 69, a sunny one 70. The
  test's 200 years (`test/harvest.test.js`) agree: some ring bad in about 3 years in 5. **A farm guest's delivery**
  (4000 each, no traits): bad, 50% nothing and 0.75 items a guest; good, 1.5; exceptional, 1.8, ring 2's protein
  from 48% of its items to 53% in autumn (ring 1's and ring 4's winter lists have no rarer things, so only the extra
  item shows). **The pot over a game year** with every ring at one grade (seeds 1 to 3, a new game in autumn, read at
  20:00; a throwaway script):

  | Every ring | Things brought a day | Of them onions | Kinds potent | Bowl, no fish | Hearty, no fish | Hearty, a 45 cm bream at 15:00 | Bowl with it |
  |---|---|---|---|---|---|---|---|
  | bad | 10.3 | 13% | 2.7 | 63 min | 1.8% | 39% | 180 min |
  | good | 11.8 | 9% | 3.0 | 99 min | 3.9% | 38% | 203 min |
  | exceptional | 12.4 | 9% | 2.9 | 108 min | 5.7% | 36% | 222 min |

  So a bad year thins the pot mostly through the bowl's length (less protein from the farms); with the player's fish
  in, Hearty hardly moves, the fish being the protein that counts.

## The City's mood (2026-12-16)

- **8.38** The City's mood, the first simple form of news (D260). **Rolled weekly:** each Monday's first step a d20
  from a new stream, `city` (save version 47), on the mood's tabletop ranges (`content/rules/city.json`, `week`); a
  change rolls a reason from the new mood's list, a kept mood keeps its reason; every change a game event (`city`).
  **Pushed:** a blood moon or the green sun (`omen` events) and the farms' grading (two rings bad, or none) queue a
  push that rolls its own d20 at the next Monday. **Heard late:** each traveller arriving at a sunrise carries the
  City's mood as it was their home's days before (`Face.news`, `carryNews` in `src/engine/inn.js`; none from the
  Wildlands), and the inn has heard the newest (`City.heard`). **At the inn:** the arrival weights and the
  travellers' d6 move by the mood (`travel`, `fewer`), a City guest's mood die gets more faces of glad, worried or sad
  (`pull`), both without a die added to the `inn` stream; travellers' chatter by a line's `city` and `reasons`, the
  innkeeper's by `needs: news`; all words placeholders. The dev bench's clock line shows the true mood and the heard
  one; a verify check reads it with the City grieving and the inn still Calm. `test/city.test.js` covers the weekly
  roll, the pushes, the delay, the arrival weights and the guests' moods.
  **Measured.** The week's table alone over 20,000 weeks (seed 12, `test/city.test.js`):

  | Mood | Share of weeks | Lasts on average |
  |---|---|---|
  | Calm | 54% | 4.1 weeks |
  | Tense | 21% | 2.9 weeks |
  | Celebrating | 16% | 2.4 weeks |
  | Grieving | 10% | 2.7 weeks |

  The harvest's pushes over 300 game years (seeds 5 and 6, as 8.35's run; a throwaway script): two or more rings bad
  (Tense) in 20% of the years, none bad (Calm) in 40%. **Who travels** over a whole game year (8 seeds, `tendPeople`
  with the mood held; a throwaway script; the caravan left out, the tax rounds in):

  | City's mood | Travellers a day | City | Kingdom | Wildlands | Settlers | Dwarves |
  |---|---|---|---|---|---|---|
  | Calm | 0.99 | 21% | 43% | 22% | 12% | 1% |
  | Tense | 0.99 | 10% | 53% | 23% | 12% | 2% |
  | Celebrating | 0.99 | 28% | 42% | 19% | 10% | 1% |
  | Grieving | 0.67 | 18% | 52% | 19% | 9% | 2% |

  Grieving's Kingdom share rises because the tax rounds' travellers come on top of the d6, which Grieving lowers. A
  City guest carrying a Celebrating City's news walks in glad about 7 times in 16 (200 seeds in the test), against 1
  in 10 otherwise.

## Standings in play (2026-12-17)

- **8.39** Standings in play: the reputation pane, the see-saw and the dials between groups (D261). **The player's
  standing** with each of the seven groups is points in the save (`state.standings`, `src/engine/standings.js`,
  save version 48, no stream), each step of the ladder `widths` points wide (`content/rules/reputation.json`).
  **The reputation pane** is the journal's second tab (Catches, Reputation), as WoW's Reputation tab: each group met,
  a bar through its step with the step's name on it in WoW's reputation colours, no numbers (`reputationPane`,
  `src/ui/panels.js`). A group is met when its people are in the inn while the player is there, or an act names it.
  **The green acts:** a small fish let go (Tiny or Small, once a fish, both release paths), the escaped prisoner
  hidden or given up (a new effect word, `act:`, in `prisoner-guard.md`); `amber`, `honest` and `lie` ready for
  events, none giving them yet; two amber items in the swamp's white pool. **The see-saw:** each change moves the
  other groups by a quarter of it times the dial between them. **The dials** between each pair of groups, from a base,
  moved by the City turning Tense, a death blamed on an incursion, a blood moon and the green sun, drifting back 2 a
  day. **At the inn:** who sits at the big table by how the groups felt as the day was rolled (`InnDay.feel`), and
  three new chatter line keys, `with`, `feel` and `as` ("Ah, the khan is here." with the Onion Grandma in). A step
  crossed is told in the log. `test/standings.test.js` covers the ladder, the see-saw, the acts, the dials and their
  drift, meeting at the inn, the seating, the chatter and the migration; a verify check opens the pane on a phone.
  **Measured** (200 game days, 8 seeds of 25 days, `seatDay` on each day's visits as rolled; a throwaway script):

  | Seating | Of the crowd seated, at the big table | Times a cool pair sat there together |
  |---|---|---|
  | Without the feelings (as 8.34) | 82% | 175 |
  | With them | 77% | 0 |

## Ferrstad's mood (2026-12-17)

- **8.42** Ferrstad's mood, a sister to the City's (D263). **The same machine:** `src/engine/city.js` steps every
  place with a mood (`PLACES`, `stepMoods` from `stepTime`), Ferrstad's from `content/rules/ferrstad.json` (its
  schema reusing the City's definitions) into `state.ferrstad`, on a new stream, `ferrstad` (save version 49); each
  change a `ferrstad` game event. The City's readers take a place as an optional last argument. **A grudge holds:**
  the City's table but for Tense, kept on 16 faces and calmed on 2. **Pushed only by the City:** the shared reasons
  (`ferrstad-war`, `ferrstad-tariffs`) queue a push for the other place's next Monday, both ways, after both have
  rolled; the omens and the harvest push only the City. **Heard late, from dwarves:** a rules file may name its
  `carriers` instead of a `reach`; Ferrstad's are its own, kept on a face as `ferrstadNews`; a caravan hand going
  home carries none. **At the inn:** dwarves travelling alone halve when Tense or Grieving, grow by half when
  Celebrating; the dwarves' chatter by a line's `ferrstad` and `ferrstadReasons`; the innkeeper's by
  `needs: news ferrstad <word>`. Ferrstad Tense cools the dwarves and the Kingdom (D261's `moves`). The dev bench
  shows both moods. All words placeholders. `test/ferrstad.test.js` covers the weekly roll, Tense holding longer,
  nothing outside pushing it, shared reasons both ways (and its own not), the news with dwarves only, the delay, the
  dwarves travelling by it, the chatter and the need word, the dial, the stream and the migration.
  **Measured.** The week's table alone over 20,000 weeks (seed 12, `test/ferrstad.test.js`), the City's beside it:

  | Mood | Ferrstad's share | Lasts on average | The City's share | Lasts on average |
  |---|---|---|---|---|
  | Calm | 45% | 4.1 weeks | 54% | 4.1 weeks |
  | Tense | 31% | 5.0 weeks | 21% | 2.9 weeks |
  | Celebrating | 14% | 2.4 weeks | 16% | 2.4 weeks |
  | Grieving | 10% | 2.7 weeks | 10% | 2.7 weeks |

  **Dwarves travelling alone** over a game year (8 seeds, `tendPeople` with Ferrstad's mood held, the City Calm, the
  caravan left out; a throwaway script): 0.63 a month when Calm, 0.42 when Tense or Grieving, 0.96 when Celebrating.
  **How late the inn hears** (40 seeds, 400 days each, `stepInn` with Ferrstad's mood changed every 30 days; a
  throwaway script): with the caravan's hands, about 5.7 dwarves arrive a month, 3.1 of them carrying news; 79% of the
  changes were heard before the next, after 17 days at the median, 19 on average, 31 for nine in ten.

## The player record (2026-12-17)

- **8.40** The player record: progress kept across characters (D262). **A record beside the three slots**
  (`roll-for-fishing:player`, `src/save.js`; its shape and the list's reading in `src/engine/player.js`): the
  player's flags and names, the achievements' storage (empty) and the guest book's lines. **Which flags and names are
  the player's** is `content/rules/player.json`: the old cat's `cat-met`, `cat-trust`, `cat-named`, `cat-at-inn` and
  its name; `npm run content` refuses a timer or an unknown name there, and `docs/quests.md` marks them. The events
  are unchanged but one: `old-cat-meets` needs `no-flag cat-met`, so a new character finds the cat already met (and
  by the fire, named, if it was). **The page** lays the record over a game when it is opened or made (`joinPlayer`),
  never saves the player's part in a slot, writes back only what the game changed of it (`savePlaying`), and takes
  another tab's change in at once. **The guest book:** a character of level 1 or more written over by a new game or
  an imported one gets a line, "Never heard from again." (`retireGame`; `deleteGame` ready for a delete button).
  **Exports** carry only the character. No save version (the slot's shape is the same). `test/player.test.js` covers
  the list, the record surviving a new game in another slot, two tabs, the guest book on overwrite and delete, and the
  export; a verify check writes a new game over a level-1 character and finds the cat asleep by the fire, by its
  name. The old cat's verify check now puts the cat in the record.

## Deleting a save (2026-12-17)

- **8.43** Deleting a save (D264). A Delete beside each slot on the title screen's Load page (`src/ui/title.js`,
  `askDelete`), greyed on an empty slot, live on a saved game and on a save that can't be read. It asks in the title's
  own window, as WoW's Delete Character does: the character's name, level and class, then its Delete wakes only once
  DELETE is typed (any case); Cancel goes back to the Load page with the slot untouched. Deleting calls `deleteGame`
  (D262), which now returns the guest book's line, and the Load page says what happened. `test/player.test.js` checks
  the returned line; a verify check, on the desktop and at the Pixel 9 Pro's 427 px, checks that Delete asks first and
  fits the window, that Cancel keeps the slot, that a half-typed word keeps Delete asleep, and that DELETE empties the
  slot, writes "Never heard from again." for the level-1 character, keeps the cat in the player record, drops Continue
  and never opens the browser's own box.

## The 3D direction (2026-12-19)

- **3D.1** The 3D handoff's brief, first draft (D267): `docs/3d/README.md`, from the owner's dictation, with what the
  game is, what carries over unchanged (`src/engine/` and `content/`), how the 3D game should look, scenes from plans
  and a table of the spots to plan. In the same change the dictation went into the spec (the Vision, R2.9, R16.8,
  R22), the plan (Q-43 to Q-45, Phase 17, the handoff's tasks 3D.2 to 3D.6) and CLAUDE.md.

## The rod's cast (2026-12-19)

- **17.1** The rod names its casting mechanic (R2.9, D269): `cast` on a rod item, an enum in the item schema, each
  value a function in `CASTS` (`src/engine/game.js`); every rod casts by the default, `click-scatter`. The wild cast is
  rolled before the mechanic, for every rod. Tests: each schema value has its function and no more, every rod casts by
  the default, and click-scatter lands on the same draws as before (seed 42).
- **17.2, the close-up at the water** (R2.1, R2.3, R22.1, D270): a spot's painting is the overview, where nothing is
  fished; a tap on its water, or the key, goes to the close-up (`closeUp`, `src/ui/page.js`), the scene's own unpainted
  water to the top of the view under the spot's tint, the engine's water stretched onto rows 20-196 by a lens
  (`src/scene/lens.js`) for the bobber, the features and the pool's shadows, and back for a tap. With the line out
  only a tap on the bobber strikes (within 14 scene pixels of its middle); the sand along the bottom edge goes back,
  giving the line up through `reelIn` (`src/engine/game.js`). A close-up bobber band, 19×29 (`BOBBER_CLOSE`, about
  32×48 CSS pixels on the owner's phone, WoW's size from the owner's screenshot). Engine, saves and seeds unchanged.
  Tests: the lens maps every spot's water corner to corner and back, the close-up is mostly water above the sand,
  only a tap near the bobber strikes, and giving up the line before the bite, on the splash and in the pause; verify's
  tap goes to the close-up first and strikes the bobber where the page says it floats (`data-water`, `data-bobber`).
- **The close-up switched off** (D271): the simulation comes first, so the close-up waits behind `?closeup` and the
  game plays as before it, a tap on the water casting and any tap striking. Verify's checks fish without it again;
  the close-up's own check runs with `?closeup`.

## The dwarves' caravan (2026-12-19)

- **8.44** The caravan as a sim of its own (D272, D273): `src/engine/caravan.js`, kept in the save as `caravan` with
  its own stream (save version 50; stepped by `stepTime` after the moods and before the inn's sunrise;
  an old save gets it as a new game starts it, and a caravan the old rolled day already brought this season is marked home so it doesn't come twice). Each journey is planned on its season's
  first day with every die rolled then (the day it leaves, the wet summer's delay, Ferrstad's harvest or the spring
  goods on 2d6 nudged by the town's year or winter, the size, the accident), and walked day by day on the town's
  weather, tallied per day (`dayClass`). The inn lodges it from the sim: the master, his child and its hands, a third
  of the hands at the carts each night in shifts (`Face.watch`), a hurt dwarf from the first leg staying on; the grain
  trader (`content/people/grain-trader.json`, a placeholder) waits from its planned return night. Its dwarves bring
  nothing to the stew themselves; the caravan's own list goes in at supper as it arrives, and the wife's larder is
  short 3 days after it bought. Seen on the art sheet ("The dwarves' caravan, a year by seed") and in
  `npm run sim caravan`. Tests: `test/caravan.test.js`; the inn's caravan tests rewritten on the sim.
- **The road's weather, measured first** (30 years on 6 seeds of the weather hexflower): the flower is wet, so a day
  counts as rainy only with 12 hours of Constant rain or more (spring about 1 day in 8, autumn 1 in 5) and heavy only
  with 12 hours of Intense rain, a storm or snow (spring about 1 in 50, autumn 1 in 10); with the first draft's 2 and
  4 hours every leg was wet and nearly every caravan late, its mood pinned at 1. The town's winter averages 2.7 to
  3.0 degrees between its 20th and 80th percentiles, snow on about 6% of its steps (8% at the 80th).
- **Measured** (`npm run sim caravan years=60 seeds=5`, 600 journeys): spring reaches the town on days 6 to 9, late
  8% of the time, never grim, an accident in 10%, mood out 1: 21%, 2: 36%, 3: 31%, 4: 10%, 5: 1%; autumn reaches it on
  days 6 to 13 (mostly 7 to 10), late 34% (1 day nearly always), the City stay cut to one day half the time, the
  town's first stay cut 3%, grim 3%, home after autumn's end 12%, an accident in 8%, Ferrstad's harvest bad 20% and
  exceptional 7%, mood out 1: 39%, 2: 31%, 3: 24%, 4: 6%. The commonest reasons: late and a wet road (35% of autumn
  arrivals each), Ferrstad Tense (a third). Size: spring 3 to 11 (3 in a quarter, Ferrstad Tense or Grieving), autumn
  5 to 23. It brings 2.8 items a spring journey and 4.0 an autumn one.
- **The pork's lift on the bowls** (8.37's season test, `test/inn-jobs.test.js`): with the caravan's own protein in
  the pot the plain bowls are longer (216 minutes) and the pork lengthens them to 241 (×1.12, from over ×1.2); the test
  now asks ×1.1.

## Review 5 (2026-12-19)

A code and doc review of everything since Review 4 (`881e6de`, 2026-12-06) up to the caravan (`d9a3850`), the 3D
prototype left out: five reviewers (the engine's world and economy; the minigames; the page; the scene, tools and
tests; the docs), each finding checked in the code before it was fixed. Measured: 712 unit tests and every browser
check pass.

- **The caravan (D272):** an autumn save from before version 50 whose caravan was still coming, taken up after the new
  sim had already passed through town, lodged no hands on the way back (the out stay picks them); the inn now picks
  them on the way back when there was no stay out. The return's "grim" (home after autumn's end) measured against the
  season of the arrival, so a return slipped into winter was never grim; now against the autumn it left in. The
  road's legs are tested against `content/rules/homes.json`, their other home.
- **Minigames:** a run won and then left during the hold at its end (a reload, the title) was a loss on loading (D206
  meant a run under way): the result is kept in `state.minigame.ended` and saved the moment it's over. The buff bar
  could cancel a buff during one (D210 holds the bars). A toss's tally for the browser checks outlived the run.
- **The title:** Continue and Load opened the slot as the title had listed it, so a slot played meanwhile in another
  tab was written over; the slot is read again as the button is pressed.
- **The content check:** `in-inn grain-trader` was refused though the trader is on the inn's list (D273); a broken
  `src/engine/inn.js` switched the `in-inn` check off without a word. The quest check (8.31, D238) took a timer read
  as met by a flag or counter of the same name and the other way round; a read is now met only in its own store
  (`test/quests.test.js`).
- **The minigame kit (D227):** its contract and template still taught only `start`, `step` and `tap`; they now have
  `release`, `move` and `leave` (D236, D252) and the countdown. Its pictures served on a fixed port; it now follows
  `VERIFY_PORT`.
- **The docs:** done tasks out of DEV_PLAN (8.44, 17.1), D271 carried into R2.3, CR-1, CR-26 and the 3D brief, the
  built half of the caravan's ideas cut, D272's "built" paragraph moved here, a requirement in 8.45 that no decision
  held taken out (asked on REVIEW.md), REVIEW items that only stated a fact given a question, stale pointers (the
  prototype's questions, `plans/`), README's rows for the inn and the page, tech-stack.md's word on the 3D game.
- **The owner's calls (D274):** a backup of the same character imported over its slot no longer puts them in the
  guest book (`test/player.test.js`); 8.14's town figures parked for the 3D game.

## The grain trade (2026-12-19)

- **8.45** The Breadbasket's harvest and the tariffs (D273). **The harvest:** graded with the town's farms, on their
  grading day, after the rings, from the same `harvest` stream (so no ring's die moved and no new save version): 2d6
  plus the town's nudge (`townNudge` in `src/engine/harvest.js`, +1 with more of the town's rings exceptional than bad,
  -1 with more bad; Ferrstad's harvest now uses the same function), graded on the rings' cut-offs. Kept in the save
  beside the rings' (`Harvest.breadbasket`, read through `breadbasketGrade`, good before any grading and in an older
  save) and carried on the `harvest` game event. **The tariffs** (`src/engine/city.js`, a `grain` rule in both
  `content/rules/city.json` and `ferrstad.json`): at each weekly roll, in a bad Breadbasket year the Calm row's highest
  Calm face turns Tense over `ferrstad-tariffs` with no reason rolled (`grainFace`), and when the table turns the mood
  Tense the reason is rolled by weight (`reasonWeight`): the tariffs 6 after a bad year, 2 after a good one, 1 after an
  exceptional one, every other Tense reason 2. Still one d20 and one reason die, so a good year rolls as before. The
  shared pushes (D263) carry a tariff spell to the other side as ever. Seen on the art sheet ("The grain trade, years
  by seed"), on the dev bench's clock line and in `npm run sim caravan`. Tests: `test/harvest.test.js`,
  `test/city.test.js`; the inn's season test now runs six seeds, as four sat on the edge of its winter margin once the
  moods' rolls moved.
- **Measured** (`npm run sim caravan years=400 seeds=5`, 2,000 years): the Breadbasket bad 20%, good 73%,
  exceptional 7%. The share of days Tense over the tariffs (and Tense at all) under each grade: the City 22% (33%) after
  a bad year, 9% (26%) after a good one, 6% (23%) after an exceptional one; Ferrstad 32% (44%), 15% (37%), 10% (33%).

## The quiet path, dropped (2026-12-20)

- **17.5** The quiet path, dropped (D276): fishing and helping the neighbourhood is what the game is, not one path to
  check against others. Its two useful parts went elsewhere: the simulated player who helps into 11.15, and "empathy
  costs, but is rewarded" stays the Vision's rule for writing helping events.

## Inside the two cities (2026-12-21)

- **8.49** The City and Ferrstad, written as a doc (D281): `docs/ideas/cities.md`. For each city, what is already
  written elsewhere (gathered with its source) and Claude's proposal for the rest: its people and class structure
  (the City's crown, landed houses, university, burghers, crafts, fishing co-operatives, labourers and prisons;
  Ferrstad's halls, moot, master crafters, mages, miners, outside folk and the landless), industry and trade, military,
  a plan in text (the City as three shore towns and a hill town round the castle; Ferrstad as a cut through the
  mountain, level by level), notable places and people, and hooks for events at the town and the lake. Every proposal
  is asked on `docs/REVIEW.md`; no rules file, home or group was added.

## The peoples in play (2026-12-21)

- **8.15** The peoples in play (D188, D277). New: `src/engine/peoples.js` and `content/rules/peoples.json` (with
  `schemas/peoples.schema.json`). **Stats:** each people's `effects` are a source of their own in `valuesFor`
  (`peopleSource`, labelled `people.<id>`, so a roll's breakdown names the people): a dwarf +1 Loot Find, an orc +1
  Fish Find; a human's +1 Luck goes through `luckOf`. Worked out from the look's people each time, never stored
  (`playerPeople`, human with no look). **Standing:** `startStandings(time, people)` puts one's own group (a dwarf the
  Dwarves of Ferrstad, a human the City, an orc the Wildlands) at the bottom of `homeStanding` (Liked), and met; a
  state with no standings reads so too. **Save 51:** an old save's standing with its own group moves up by the same
  step, on top of what was done since, clamped, and the group is met; no see-saw. **Events:** `needs: people dwarf`
  (one or more peoples, any of them) in `tools/event-text.mjs` and `meets`; no event uses it yet. `{race|word}` /
  `{Race|Word}` in event text says the word when the event's speaker (its `face:` person) is of the player's people,
  the people otherwise (`raceWords`, filled in `sayEventText`); `npm run content` refuses a bare `{race}` in an event
  with a `face:`, and a `{word|…}` on anything but race. **Chatter:** a line with a bare `{race}` is drawn only when
  the speaker's people differs (`raceDrawable`; a speaker with no people always differs; a hotspot's `person` gives
  a townsperson's people, a guest their own); a line's new `peoples` (`same` / `differ`) and, in the greetings only,
  `standings`; `npm run content` refuses `{race}` in chatter other than calls and greetings, and any other `{word}`
  in chatter. The words are filled where the line is drawn (`src/ui/chatter.js`, from the clock's `race`).
  **Greetings:** `content/chatter/greetings.json` (placeholders, CR-13), a line per standing, with and without
  `{race}`, and one for one's own people at Neutral and Liked; `greetingFor` picks one by the player's standing with
  the speaker's group, and `guestTap` greets on the first tap of an inn guest after they came into view (the clock's
  `greeted`), their chatter after. **Perks:** a perk's `people` limits it as `class` does (`offers`); three
  placeholder universal passives, one per people (CR-12): Stone Patience (dwarf, +2 Treasure Find), Make Do (human,
  +5% bait saved), River Blood (orc, +1 Bottom Fish Find). **Eye heights:** `eyeHeight` per people in the rules file
  (dwarf 1.25 m, human 1.6 m, orc 1.8 m, Claude's guess), read by `eyeHeight(people)`, in `docs/3d/README.md`.
  Tests: `test/peoples.test.js` (new), and the standings, crowd, events and town tests brought up to the new start
  and Luck.
- **Measured:** nothing new to measure; +1 Fish Find is 5% more bites on the bite's d20 and +1 Loot Find +5 Stuff
  Find and +1 Treasure Find (D213). Adding the three perks to the universal pool changes which two a universal level
  draws for a given seed, as any new universal perk does.

## The Tinker's trade (2026-12-21)

- **8.47** The Tinker's trade (D279), from the owner's notes and answers of 2026-12-20. **Who he is:** his story in
  `content/people/scrap-dealer.json` (`story`, a new person field; he is now a man, `sex: m`, which changes his rolled
  name), the Alchemist beloved of him; his workshop a spot in town (`tinker`), told of by the innkeeper ("Anyone who
  mends things?" in `the-inn`), with its event (`content/events/tinker.md`, his line the owner's) and hours
  (`content/vendors/tinker.json`, a vendor of the new kind `tinker`). **Scrap:** `flags` on an item
  (`schemas/item.schema.json`), `scrap` on ten metal junk items; `npm run content` refuses it on anything but junk.
  **The trade** (`src/engine/tinker.js`, `content/rules/tinker.json`): `handIn` takes one of a bag stack (scrap, or any
  gear but bait) for credit by rarity; `buy` spends it on his stock at twice the rarity's credit, less standing's
  discount (whole credits, the full one only at the top); `restock` sets out three of his five placeholder wares and the
  mystery contraption for 1d3+1 weeks, as `shop: tinker` opens his window; `useMystery` draws one of six placeholder
  outcomes (a buff, the new Clockwork hum, a debuff, ball bearings, credit back). Every die from a new stream,
  `tinker`: save version 51, the migration deriving it; the record (`state.tinker`: credit, standing, stock, until)
  is left out until the first visit and read through `tinkerOf`. **The window** (`tinkerPane`, `src/ui/panels.js`),
  after WoW's merchant: his words by standing, his stock with prices and Buy, the bags' takeable items to tap, the
  credit at the foot (`.tinker-credit`). Tests: `test/tinker.test.js`; the browser check "the Tinker's trade window".

## The Alchemist's chum and two consumable slots (2026-12-21)

- **8.48** The Alchemist's chum and two consumable slots (D280). **The Alchemist** has the owner's backstory in
  `content/people/alchemist.json` (`story`, the key the Tinker's branch added for who someone is, never shown); the away days stay.
  **Chum** (`src/engine/chum.js`): an item's `use.chum` (`schemas/item.schema.json`) has `effects`, game values for
  every cast at the spot it was thrown at until the next sunrise, and/or `grow`, size bands every fish in that pool
  grows at once. It is kept in the pool's record (`state.pools[key].chum`, the item and the game minute it ends), read
  into `valuesFor` by `chumSources` only at that pool, dropped from the record at the pool's next turn once spent, and
  shown on the buff bar there, green and not cancellable (`keep`, `src/ui/buffbar.js`). The growth draws from the
  `pool` stream after `tendPool`, so a pool never looked at is stocked first. Three items, all traded by the
  Alchemist for fish and a plant or a pebble: Greedy chum (`greedyChance` +100, so every fish that bites has something
  on it), Drowsy chum (`fishResistance` −2; the fish's roll now names each part of it by its source, so the Cleric's
  +3 still reads "cleric" and the chum's −2 the chum's name) and Fattening chum (every pool fish one band up).
  **Two consumable slots** (`src/engine/consumables.js`, `src/ui/bars.js`, `src/ui/actionbar.js`): after the abilities
  and the line's depth on the action bar, on the next number keys, shown once the bags hold anything usable; a slot
  points at an item in the bags (`state.consumables`), shows its icon and how many, and greys with none left or the
  line out. A tap or its key uses it (`useConsumable`: chum thrown, a potion drunk, an event item used, as a
  right-click in the bags is); a tap on an empty slot, or a right-click or long press on a filled one, opens a picker
  over the scene (as the depth picker) with "Empty slot"; a mouse can drag a bag item onto a slot. **Two potions** the
  buff machinery already does: the Steady-hand draught (+5 Fishing Skill, 12 casts) and the True-aim tonic
  (`castScatter` −100, 12 hours). No save version: both are left out of an older save, which reads as none.
  Tests: `test/chum.test.js`; verify's "consumable slots" checks (desktop: the picker, the key, the buff bar, the save,
  the right-click, a throw from the bags, a drag onto a slot; a phone: a tap fills and a tap throws).
