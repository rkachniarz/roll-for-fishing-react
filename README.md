# Roll for Fishing

A pixel-art fishing game: cast, watch the bobber, strike when it splashes, and roll a d20 to land the catch. A tribute to
World of Warcraft fishing, crossed with tabletop dice. Plays on phones and desktop browsers.

**Not here:** rules for working on the code (`CLAUDE.md`), reasons (`docs/decisions.md`), plans (`DEV_PLAN.md`).

The game is in early development: see [DEV_PLAN.md](DEV_PLAN.md) for where things stand, and
[docs/spec.md](docs/spec.md) for what it's meant to become. The original React prototype is at the tag
`legacy-prototype`.

## Running it

```bash
npm install
npm run dev      # then open http://localhost:8001 (add ?dev for the dev bench)
                 # and http://localhost:8001/art.html for the art sheet
                 # and http://localhost:8001/editor.html for the content editor (Chrome, Edge)
npm run content  # after editing content/: checks it and regenerates the game's copy
npm test         # unit tests
npm run verify   # browser checks (headless Chromium); `npm run verify strike` runs only those
npm run build    # single-file copy in dist/artifact.html
npm run check    # all three in turn: test, verify, build (what ends a phase)
npm run sim      # balance: seeded games per class (casts=500 games=20 class=rogue-fisher …)
npm run prompts  # how many prompts this project has taken, kept in docs/prompts.json
npm run planks   # the light theme's tabletop tile into styles.css (`pine` or `oak`, D143)
npm run obsidian # the dark theme's obsidian tile into styles.css (`banded`: the art trial, D145)
npm run map      # the map's paper and outline into src/generated/map-paper.js (D161)
npm run areas    # rebuild docs/areas.md, the index of where to look by area (D184)
npm run knobs    # rebuild docs/knobs.md, every tunable number with its value and where it lives (D202)
npm run names    # the owner's name lists (docs/names/, local only) into content/names/, then npm run content
npm run face-template   # art/face-template.pdf to print and art/face-template-64.png for Pixel Studio, to draw face parts on

npm run sprite list                    # the sprites that can go out to MS Paint
npm run sprite export bobber           # -> art/bobber.png, to draw on
npm run sprite import art/bobber.png   # a drawing back into code (PNG or 24-bit BMP)
npm run photo-icon docs/design/photo-carp.jpg name=icon-fish-carp   # a photo to a first-draft 32×32 icon
npm run cutout setup                         # once: the Python tools' environment (.venv-cutout/)
npm run cutout docs/design/refs/Ruffe.jpg    # cut the subject out of a busy photo, onto magenta
npm run commons search ruffe "Category:Gymnocephalus cernua" shape=wide   # Commons pictures to pick from
npm run commons fetch ruffe 3 name=Ruffe   # one of them at 1280 px, with its licence
```

How the art is made, and drawing for the game in MS Paint: [docs/art.md](docs/art.md).

No build step is needed to play: any static file server works. The game is published to GitHub Pages from every push
to `master` whose tests pass (`.github/workflows/pages.yml`): https://rkachniarz.github.io/roll-for-fishing-react/,
and the art sheet at `/art.html` there.

## Files

| Path | What |
|---|---|
| `index.html` | The page, and the import map pinning PixiJS |
| `art.html` | The art sheet: trials, fish that swim, the painted spots by season, every sprite and icon enlarged (`src/art.js`, `src/art-trials.js`; how we work: `docs/art.md`) |
| `art/` | The owner's real-size drawings, and sprites exported to draw on |
| `styles.css` | Layout: scene above the panel on phones, beside it on wide screens; both themes' background patterns as data URLs (D143, D145) |
| `content/` | Game content as data, one JSON file per thing: fish, items, locations, classes, perks, sets, weather, surface features, tables, buffs, vendors, the peoples' names, the named townsfolk (`people/`), what people and class fish say over their heads (`chatter/`), rules; events are text (`.md`) |
| `schemas/` | A JSON Schema per kind of content; VS Code uses them to check and complete content files |
| `src/generated/content.js` | Built from `content/` by `npm run content`; don't edit |
| `src/generated/map-paper.js` | The map's picture as a data URL, baked by `npm run map`; don't edit |
| `src/strings.js` | `t()`: all player-facing text goes through it |
| `src/save.js` | The three save slots in the browser's storage, and the player record beside them (D262): opening a game joins it, saving writes back what changed, a character written over or deleted goes into the guest book |
| `src/settings.js` | Settings, kept per device: the theme, the background (D144), the font (D132), Show dice, the volume |
| `src/ui/buffbar.js` | The buff and debuff bar over the scene's top right |
| `src/ui/actionbar.js` | The action bar on the scene's bottom left (D120): abilities, cooldowns, glows; statuses such as the line's depth (D148) |
| `src/dev.js` | The `?dev` bench: game values, world, character, inventory, buffs |
| `src/main.js` | Wiring: input → engine → scene and page: the cast and the strike (`apply`), taps and keys, the frame loop, the start; the rest of the page is in `src/ui/`, one file per part (D235) |
| `src/rng.js` | Seeded random streams (from SuperRollies) |
| `src/dice.js` | The dice: `roll20`, `roll2d6`, `roll100`… |
| `src/engine/cast.js` | One cast: waiting, bite, strike, reaction grade, the d20 roll; a landed fish's fight (`fightStrike`, D141) |
| `src/engine/values.js` | Game values and the effect vocabulary |
| `src/engine/tables.js` | Weighted tables from a location's and spot's lists; what fish prefer (D101), who is spawning (D149), plants at a spot (D150) |
| `src/engine/fish.js` | One fish: species, subname, size band, size, difficulty, rarity; condition and weight (`fishWeight`, D146); a band up (`growFish`, D212; `bendFish`, D106) |
| `src/engine/state.js` | The game state: new game, saves and their migrations, the random streams |
| `src/engine/game.js` | One cast from the game's side: the line, the strike, what it changes; buffs, abilities, travel, the line's depth (`setLineDepth`, D148) |
| `src/engine/equipment.js` | The equipment slots; moving items between them and the bags |
| `src/engine/gear.js` | Goblin gear: an item's `rolled` effects, rolled from the gear stream as the line goes out (D193) |
| `src/engine/events.js` | Events: requirements, choices and their effects, the event meter and other triggers |
| `src/engine/hotspots.js` | Hotspots: the things to tap in a town's views, which show for a state and what a tap does (D194) |
| `src/engine/chatter.js` | Chatter (D199): who speaks in a view, which lines their needs allow, each speaker's once-a-minute clock; calls said first and quieted by a tap (D201) |
| `src/engine/character.js` | Character creation: names, classes, the stats (Fishing Skill, Fish Find, Loot Find: a class's own 2 and 2 points by a d3 each, D221) |
| `src/engine/perks.js` | Perks: what each level offers, what is owed and taken, passive perks' effects |
| `src/engine/knowledge.js` | What the player knows of each place: spots noticed, its list, completion, hidden places opened (D109, D110) |
| `src/engine/abilities.js` | Active abilities: the action bar's contents, cooldowns, which are lit |
| `src/engine/features.js` | Surface features: appearing, drifting, thinning out; a school's and a big fish's own fish in the pool (D156); the open water's bounds |
| `src/engine/champions.js` | Class fish (D114): appearing, their effects on the spot, spells, weather, the Rogue's loot |
| `src/engine/passage.js` | Time passing in half-hour steps: casts, waiting and sleeping in town; buffs that last game time (R17.2, R19.5) |
| `src/engine/schedule.js` | When a vendor is in: days, hours asleep, days away (R17.6) |
| `src/engine/barter.js` | Barter (R18): offers and trades; giving a fish to the stew and eating a bowl (give to take, D255); helping out at the inn (`helpOut`, D258); a fish let go, eaten, put in the aquarium (R21); the Conservationist (`conserve`, D140); the tank's meals and feeding (D152) |
| `src/engine/stew.js` | The stew's shared pot (D255): each ingredient's life (prep, building up, potent, tapering, gone) and portions, the guests who eat and bring by home, season and traits, the innkeeper's wife, the bowl, Hearty, the half-hour step; a good pot's mood and standing, the pot's picture (D258) |
| `src/engine/harvest.js` | The farms' harvest (8.35, D259): the year's spring and summer weather tallied in the save, each ring graded bad, good or exceptional late in summer from its rule and a die, what a grade does to what the ring's guests bring, the innkeeper's words over the stew |
| `src/engine/city.js` | The City's mood (8.38, D260) and Ferrstad's (8.42, D263): Calm, Tense, Celebrating or Grieving with a reason, rolled once a game week, the City's pushed by the omens and the harvest, each by the other's turns for the reasons they share; the news a traveller carries (Ferrstad's only with dwarves), what the inn has heard, and who travels by it |
| `src/engine/player.js` | The player record (8.40, D262): which flags and names are the player's, not the character's (`content/rules/player.json`, the old cat's arc), laid over a game and kept out of its slot; the guest book's lines |
| `src/engine/standings.js` | Standings in play (8.39, D261): the player's standing with each group as points on the ladder, the green acts and the see-saw that spreads them, the dials between groups that the City's mood and the omens move, and the groups met at the inn |
| `src/engine/inn-jobs.js` | The inn jobs (8.37, D258): filleting and the dishes for everyone, a job for each people on some days (wood, foraging, the larder), each job's effect on the pot apart from how it is played |
| `src/engine/buffs.js` | Buffs from `content/buffs/`: potions, a night's rest; using a potion from the bags |
| `src/engine/conditions.js` | The cold and night fishing, worked out from the state (R19.2, R19.3, D126) |
| `src/engine/spawning.js` | The water's temperature, and who is spawning (D149) |
| `src/engine/pool.js` | The fish under the surface at a spot (D139, D156, D157): stocking its pool, every pool's turn with each part of the day (leaving, predators, arrivals, spawners), the drift and the shoals, its room, which fish show as shadows and the one a cast lands on, the wizard's Look Underwater |
| `src/engine/dive.js` | The Fighter's dive (R20.3, D128), Deep Dive's since D218: the fish, their rolls, strikes, coming up; and Jump In without it, landing the fish that got away (`landJump`, D225) |
| `src/engine/minigames.js` | Minigames an event starts (14.1, D206): their names, what each rolls, and the shape every game's rules have (`MinigameRules`: start, tap, release, step, status, setup; D235) |
| `src/engine/fish-swim.js` | fish-swim's rules (14.1, D206): the fish that can't swim, its physics and its `@knob` object `FISH_SWIM` |
| `src/engine/fish-bombs.js` | fish-bombs' rules (14.3, D209): the water devil's game, drawn from its seed, its numbers the `@knob` object `FISH_BOMBS` |
| `src/engine/cat-petting.js` | cat-petting's rules (8.9, D252): the old cat petted by the inn's fire, dragged rather than tapped, a hidden meter, the pose and chatter drawn from its seed; its numbers the `@knob` object `CAT_PETTING` |
| `src/engine/fish-race.js` | The fish race's rules (14.4, D234), ported from the owner's prototype: the course built from the seed, both fish's physics, the rival that learns the course; the fish's speeds and a spot's predators read from content; its numbers the `@knob` object `FISH_RACE` |
| `src/engine/looks.js` | How a person looks (D187, D188): the parts of a face and their options per people, the skin, hair, eye and clothes colours, a look rolled part by part from a seed |
| `src/engine/people.js` | Who someone is: a look with a name from their people's lists, the named townsfolk (`content/people/`), what a person holds inside (D240) and the generator that rolls it (`rollNpc`), strangers, the player's look; `Name the Role` or `Name Surname` on screen |
| `src/engine/inn.js` | Who is in the inn (D242): the dice mock of the day's visits, sunrise to sunrise (D241), who is in at a moment, and what is remembered of each person (D243) |
| `src/engine/crowd.js` | The inn's crowd (D256): who is in now as the Who list and the room both read it, and the place each guest takes in the inn and at its big table, kept until they leave; a guest's tap, their name, job and a line |
| `src/engine/time.js` | Game time: minutes per cast, days, seasons, part of the day |
| `src/engine/sky.js` | Which way each spot looks (`look.facing`) and the shared 60° width of view; where a compass bearing falls in the picture (D166); the sun's and the moon's height and bearing, and the moon's 14-day phase (D167) |
| `src/engine/moon.js` | The moon and the fish (D168): moon words, the moonlight at night, the anglers' moon tables (solunar periods) |
| `src/engine/omens.js` | The green sun and the blood moon in the game (D211): their rolls at sunrise and sunset, which is on now, their buffs |
| `src/engine/weather.js` | Weather drifting over each season's hex map (`hexmap.js`: the layout) |
| `src/engine/wind.js` | The wind's direction (D176): a compass hexflower drifting like the weather (`content/rules/wind.json`) |
| `src/scene/scene.js` | The PixiJS fishing view; whole-pixel scaling |
| `src/scene/sprites.js` | Placeholder pixel art, drawn by code |
| `src/scene/rings.js` | Rings on the water (ripples, rain, a plop): sprites kept and reused, one texture per size |
| `src/scene/sky.js` | Time of day, season and weather on the scene: tints, cloud shadows, rain, snow (`light.js`: the day's light curves) |
| `src/scene/sky-layer.js` | The sky behind the painted spots that show sky (D169): its colour by the sun's height, the stars, the sun and the moon in its phase, the clouds drifting and fading in (D170), the still water's mirror of it, and the glitter on the water under a low sun or moon |
| `src/scene/clouds.js` | Clouds that follow the weather (D170): the library of cloud patterns drawn as code (heaps, towers, layers, wisps, sheets, rain cloud, storm, scud, fog), which show for a weather (`skySpec`, from `content/rules/sky.json`) and how they are laid out |
| `src/scene/wind.js` | The wind's direction on screen (D176): its share across the view, which moves clouds and ripples sideways (`windAcross`, `windFlow`) |
| `src/scene/waves.js` | The ripple marks on the open water by the wind's strength and direction (D177), and the still water's mirror broken up by it |
| `src/scene/pond.js` | Still water's scene, painted as code from photos of a pond (D115, D116); also on the art sheet |
| `src/scene/swim.js` | Fish that swim: the swimming motion, the tank's and the surface's shoals (D129, D131); each species' swim style (D147), shoaling and scatter (D151), hiding (D152) |
| `src/scene/fish-art.js` | Every fish drawn to swim, as code: side on and from the bank below the surface, its colours from its icon (D131) |
| `src/scene/fish-shapes.js` | Each fish's shape for swimming: presets for kinds of body, and each fish's own fins, tail and pattern |
| `src/scene/views.js` | What takes the water's place: the town, the room and its aquarium, the dive and Jump In (placeholders, CR-5; D218), the title screen's water (D134), Look Underwater (D139) |
| `src/scene/blockout.js` | Block-outs: a place as plain boxes in a simple 3D view, between the squares and the painting (CR-5): the player's room, the inn's main room and its table view |
| `src/scene/target.js` | Jump In's target (D218, D225): four red pieces fly in from the screen's edges and lock on the fish that got away (placeholders, CR-22) |
| `src/scene/minigames.js` | Minigames on the scene (14.1): the layers a game draws in, every game's drawing by name, and the shape a drawing has (`MinigameDrawing`: create, say, report; D235) |
| `src/scene/fish-swim.js` | fish-swim's drawing (14.1, D206): the water, the obstacles and the fish (placeholders, CR-21) |
| `src/scene/fish-bombs.js` | fish-bombs' drawing (14.3, D209), over the spot's painting: the devil, the fish in five sizes, the hearts, the bursts (placeholders, CR-21), and its words |
| `src/scene/cat-petting.js` | cat-petting's drawing (8.9, D252), a view of its own: the hearth by day or night with its flames, the cat in its four poses, the sparkles and the hand (placeholders, CR-21), and its words |
| `src/scene/cat-petting-art.js` | cat-petting's art as data (D252): the cat's poses run-length coded and the hearth's pictures, from the prototype (CR-21) |
| `src/scene/fish-race.js` | The fish race's view (14.4, D234): the lakebed from above following the player's fish, the course and all on it, the game's fish from above and behind, the map, the porthole; drawn into a canvas, a pixel at a time; and its words |
| `src/scene/race-sprites.js` | The fish race's pictures: the game's plant and junk icons without outlines at half and a quarter size, and placeholder junk (CR-21) |
| `src/scene/logo.js` | The title's logo: ROLL with the d20 as its O, "for fishing" under it (D135, CR-18) |
| `src/scene/deep.js` | Under the water, side on: the bands, the sand and the shafts of light, for the art sheet's tank and the title (D134) |
| `src/scene/reedy.js` | The reedy shore's scene, painted as code from a sketch and a photo of dense reeds (D117); no sky of its own (D169); without its reeds, the open water, the default scene (`paintOpen`, D171) |
| `src/scene/swamp.js` | The swamp's moving scene (D158): shimmer, rings, drifting mist, swaying sedge |
| `src/scene/sewers.js` | The City's sewers (8.20): a placeholder painting in flat shapes after the owner's reference, under a roof; a dripping pipe and a pouring outflow |
| `src/scene/swamp-under.js` | Under the swamp's water (D159): murky water, the sunk branch, a far beech foot |
| `src/scene/pond-under.js` | Under the still water (D159): hazy lit water, a mossy sunk trunk, sand, ribbon weed |
| `src/scene/reedy-under.js` | Under the reedy shore (D159): hazy water, rush stems fanning out of the murk, a dark log |
| `src/scene/river.js` | The river mouth's moving scene (CR-1): the riffle and the current run, rings on the lake |
| `src/scene/river-pixels.js` | The river mouth painted as code, a placeholder from Commons photos: hills, spruces, the lake, gravel bars, the stony river; four seasons |
| `src/scene/river-under.js` | Under the river mouth (D159): clear water, a web of light wavering on the bed (caustics), rounded stones, water-crowfoot |
| `src/scene/swamp-roots.js` | Photo 3's beech foot, baked into a grid of tones for the picture under the water |
| `src/scene/swamp-pixels.js` | The swamp painted as code from the owner's photos, into plain pixel buffers: its layout, four seasons and palettes |
| `src/scene/faces.js` | Portraits layered from parts (D187): a look drawn at 64 for the round portrait, or 32 for an icon, colours as palette swaps; placeholder shapes until CR-19 |
| `src/scene/dice.js` | The fight's d20s thrown over the scene, coming to rest on the numbers rolled (D99; `d20.js`: the die's shape and numbering), and the event die in the pop-up, a d20 or a d6 with pips (8.21; `src/scene/d6.js`: its shape, numbering and pips, from SuperRollies) |
| `src/scene/icons.js` | 32×32 icons (D98): items and fish (a default for each kind), the button row, the weather; the 64×64 event pictures (D142); rarity colours |
| `src/ui/flight.js` | A catch's icon flying from the bobber to the bucket or bag |
| `src/ui/floater.js` | How a strike went, floating up from the bobber |
| `src/ui/chatter.js` | Chatter's lines floating over the speakers in the scene (D199) |
| `src/ui/log.js` | The log under the scene |
| `src/ui/links.js` | Names of fish and items, links to them in rarity colours, bag tabs |
| `src/ui/tooltip.js` | The one tooltip, for links and slots |
| `src/ui/book.js` | The reading window, WoW's book frame: a readable item's text, in pages (13.8) |
| `src/ui/drag.js` | Dragging items between the bag and the slots, by mouse and long-press |
| `src/ui/menu.js` | A fish's options on right-click or long-press (R21.1) |
| `src/audio.js` | Sound: placeholder sounds made with the Web Audio API, and the volume (9.2) |
| `editor.html`, `tools/editor/editor.js` | The content editor (7.5): opens `content/` in Chrome or Edge, a form per file from its schema; not published |
| `tools/names.mjs` | `npm run names`: the owner's name lists (`docs/names/*.csv`, local only) into `content/names/`, then `npm run content` |
| `tools/sim.mjs` | `npm run sim`: seeded games played headless per class, for balance (9.1) |
| `tools/areas.mjs` | `npm run areas`: the areas of the game and their files, kept by hand, and `docs/areas.md` written from them (D184) |
| `tools/knobs.mjs` | `npm run knobs`: `docs/knobs.md`, every key of `content/rules/` and every constant marked `@knob` in `src/`, with its value, by area (D202) |
| `tools/minigame-skill.mjs` | `npm run minigame-skill`: the Claude Desktop skill for minigame prototypes into `dist/minigame-kit/` (published at `/minigame-kit/`): the zip, the game's RNG and dice in its template, a style reference from the content and docs, and pictures of every spot (D227) |
| `tools/minigame-skill/SKILL.md`, `tools/minigame-skill/template.html` | That skill's instructions and its template page: a minigame in the game's shape, with a Knobs panel (D227) |
| `tools/prompts.mjs` | `npm run prompts`: the owner's prompts per Claude Code session, added to `docs/prompts.json`, plus the creative project's own tally in `docs/prompts-creative.json` |
| `src/ui/event-words.js` | The placeholders in event text (`{name}`, `{class}`…), and putting a slide's text together |
| `src/ui/effects.js` | An item's effects as tooltip lines, green or red |
| `src/ui/errors.js` | Red error text over the scene ("Must have a fishing pole equipped.") |
| `src/ui/map.js` | The map over the whole screen (12.1, D161): the paper, a circle per spot, the name at the top |
| `src/ui/panels.js` | The panes: character (the paper doll), journal, bucket, bag (over the log), menu, settings; the barter, stew, inn jobs and aquarium window (`shopPane`) |
| `src/ui/pot-picture.js` | The pot's picture in the stew window (D258): the rim, the broth, fish balls and flecks, a placeholder |
| `src/ui/page.js` | The page's shared state (D235): the game being played, the cast, the settings, the save slot and saving, the scene, the sound, the log, what is open; each read live by the other parts, changed by its setter |
| `src/ui/desk-dice.js` | The dice on the desk (D99): the strike's dice over the scene, and what waits for them to land and go; `shown()`, the state from before the strike (D202) |
| `src/ui/dialogs.js` | The dialogs that wait for the player: a full bucket, two finds, an event's slide and its rolled die (R10, D192) |
| `src/ui/bars.js` | What the buff bar's and the action bar's buttons do (R12.3, D96), and the adjustable line's depth window (D148) |
| `src/ui/log-lines.js` | The log's words for each event, the roll's line, and how a strike went (R16.5, D82) |
| `src/ui/hud.js` | The button row, the time and the weather, the XP bar (R16.4) |
| `src/ui/panes.js` | Opening and closing the panes and the bag, the map's travel, moving items (drag, right-click) and a slot's list (D83, D164), the dev bench |
| `src/ui/render.js` | Drawing it all from the state (`render`), and taking what an action returned (`changeState`) |
| `src/ui/places.js` | The views in the water's place: the town, an inside, the room, the dive, Jump In, the look under the water; a tap in them; the pointer |
| `src/ui/minigame-page.js` | A minigame played on the page (14.1): any game through its rules and its drawing's parts (D235), its words, its end |
| `src/ui/fish-menu.js` | A fish's options from the bucket (R21.1): right-click or long press, and the aquarium's warning (D152) |
| `src/ui/creation.js` | Character creation (3.3, D189): who, then the face part by part |
| `src/ui/title.js` | The title screen (D80): continue, new, load, a game from a file; and back to it from the menu |
| `test/` | Unit tests (`node:test`) |
| `tools/content.mjs` | Checks content and builds the generated module, plus `dist/content-overview.html` |
| `tools/event-text.mjs` | Reads the event text format (`content/events/*.md`) and holds its vocabulary |
| `tools/quests.mjs` | Every flag, counter and timer the content sets and reads: checked both ways, and mapped into `docs/quests.md` (8.31) |
| `tools/verify.mjs` | Browser checks (Playwright) |
| `tools/sprite-png.mjs` | Sprites out to PNG for drawing in MS Paint, and PNG or BMP drawings back into the code's grids |
| `tools/face-template.mjs` | Templates for drawing face parts (CR-19): a PDF to print and a 64×64 guide layer, into `art/` |
| `tools/photo-icon.mjs` | A photo to a first-draft 32×32 icon, a fish's eye included (`eye=1`); the photo-to-icon skill |
| `tools/cutout.py` | Cuts the subject out of a photo (rembg), onto magenta or transparent; run by `tools/py.mjs` |
| `tools/planks.py` | The light theme's pine tabletop, from a photo, written into `styles.css` (`npm run planks`, D143) |
| `tools/map.py` | The map's paper and the lake's outline, from the owner's photo and drawing, into `src/generated/map-paper.js` (`npm run map`, D161) |
| `tools/obsidian.py` | The dark theme's obsidian, drawn as code, written into `styles.css` (`npm run obsidian`, D145) |
| `tools/commons.py` | Wikimedia Commons pictures: search to a contact sheet, fetch a pick with its licence |
| `tools/py.mjs` | Runs the Python tools in their own environment, `.venv-cutout/` (`npm run cutout setup`); `tools/python-requirements.txt` lists what it installs |
| `tools/build-artifact.mjs` | Builds `dist/artifact.html` |
| `docs/` | Spec, decisions, history, porting notes; `docs/design/` holds sketches and photos, local only (D97); `docs/events.md` is how to write an event, `docs/art.md` how the art is made, `docs/ideas.md` the owner's ideas for events and the story, `docs/locations.md` every spot, in the demo or out of it, and its progress (D228), `docs/placeholders.md` every placeholder (generated, D124), `docs/quests.md` every quest's flags, counters and timers, chain by chain (generated, D238), `docs/REVIEW.md` calls the owner hasn't checked yet (D76), `docs/areas.md` the index of where to look by area (generated, D184), `docs/knobs.md` every tunable number (generated, D202), `docs/sources.md` where the real-world facts and Claude's numbers came from (D182), `docs/prompts.json` the prompt count and `docs/prompts-creative.json` the creative project's own; `docs/town-questions.md`, `docs/brainstorm-2026-11-14.md` and `docs/ideas/items.md` are dated records; `docs/ideas/kashubian-lore.md` is the folklore behind the setting |
| `.claude/skills/photo-to-icon/SKILL.md` | The photo-to-icon skill: a photo to a 32×32 icon (D97, D98) |
| `.claude/skills/draw-sprite/` | The draw-sprite skill: a sprite or icon drawn as code with no photo, a pixel canvas (`draw.mjs`) and PNG previews (`preview.mjs`) |
| `.claude/skills/minigame-port/SKILL.md` | The minigame-port skill: a prototype from the Claude Desktop skill into the game (D227) |
| `.github/workflows/` | `pages.yml` publishes to GitHub Pages (D91); `ci.yml` is disabled on GitHub (D133) |
| `assets/CREDITS.md` | Where outside pictures the art is drawn from came from, with their licences |
| `OLD-CONCEPT.md` | The prototype's concept, kept for reference |
| `jsconfig.json` | Type checking in the editor |
| `drafts/` | Local drafts, ignored by git |
