# Roll for Fishing: development plan

What's left to do. Tick boxes as work lands; record decisions in [docs/decisions.md](docs/decisions.md) rather than
silently changing requirements. Within a phase, tasks are listed in the order they should be done; their numbers are
only ids, so a task added later keeps its number wherever it lands. **A task done moves out of here at once** into
[docs/history.md](docs/history.md), with what was built and measured, leaving its number in its phase's "Done" line;
the owner's answers that shaped it are in the decisions it cites.

**Not here:** what's done (`docs/history.md`), why things are so (`docs/decisions.md`), where a fact came from
(`docs/sources.md`), the owner's loose ideas (`docs/ideas.md`).

**Two tracks (D105), and a third (D267).** The plan is split in two: **development**, which builds the requirements and the owner's ideas,
and **creative work**, the art, writing and sound. Development never waits for creative work. Where a task needs a
picture, a name or a text that doesn't exist yet, it is built with a placeholder: squares and triangles, a flat colour,
a plain generic sentence, a stand-in rule. A town of placeholder squares is better than no town. Each placeholder is
listed under the creative task that will replace it, so nothing is forgotten; a placeholder that fits no task gets a
new one. The third track, **the 3D handoff** (`3D.n`), writes the brief for a 3D version of the game, a project of
its own; it never blocks the other two.

**Where things stand (2026-12-20):** Phases 1 to 7, 10 and 12 to 16 are done, with the testers' fixes (T.1–T.4);
Phases 8, 9, 11 and 17 are partly done. Every refined task is built, the latest 8.47, the Tinker's trade (D279): scrap
credit for scrap and unwanted gear, spent on his changing stock. The game plays as a demo
with fewer spots ([docs/locations.md](docs/locations.md), D228). **Open:** refining Tier 2/3 (the event words for the threads, Q-40, 8.15, 8.3, the Mage Tower, the fish
lover, the lost fishers); then the lower river (8.28), the rest of the town, supplies and the peoples
(8.3, 8.8, 8.15), the dice's feel and the installable game (9.5, 9.6), folklore events and balance by simulation
(11.10, 11.15), and the creative track (`CR-n`). **Since D267 and D268 (2026-12-19):** the owner's 3D direction, Phase 17
(looking closer, the rod's cast, full screen by taller paintings) and the 3D handoff's track (`3D.n`), in three.js. **Since D271 (2026-12-19):** the simulation first, everything that isn't graphics; the 3D game is
built afterwards and hooked up to the engine, and this game stays for prototypes and placeholders. Phase 17's
presentation tasks are parked for the 3D game, and the close-up at the water is off, behind `?closeup`. **Not yet seen by the owner in a browser:** the inn and the stew
(8.32 to 8.37), the harvest (8.35), the City's mood (8.38), the standings (8.39), the player record (8.40),
Ferrstad's mood (8.42), deleting a save (8.43), the caravan (8.44: its art sheet testbed, "The dwarves' caravan, a
year by seed") the grain trade (8.45: "The grain trade, years by seed") and the Tinker's trade window (8.47).

**The owner's questions** are in three places: [docs/REVIEW.md](docs/REVIEW.md) (Claude's guesses, for the owner to
check), [docs/dialogue.md](docs/dialogue.md) (where dialogue should live, 8.16) and
[docs/tech-stack.md](docs/tech-stack.md) (whether the stack keeps up, 8.24). Beyond them, the open tasks below and the
ideas under [From our talks](#from-our-talks-not-yet-planned) are the owner's to pick from.

## Where things are

| Cited as | What | Where |
|---|---|---|
| `D1`… | Decisions and their reasons | [docs/decisions.md](docs/decisions.md) |
| `R1.1`… `§C.1`… | Vision, requirements, catalogues | [docs/spec.md](docs/spec.md) |
| `0.1`…, `T.n` | Finished phases and tasks, task by task | [docs/history.md](docs/history.md) |
| `Q-n`, `8.x`, `9.x`, `11.x`, `17.x`, `3D.n` | Open questions, development still to do | here |
| `CR-n` | Creative work: art, writing, sound | here, [Creative work](#creative-work) |
| | The owner's loose ideas: events, people, the story, items | [docs/ideas.md](docs/ideas.md), [docs/ideas/kashubian-lore.md](docs/ideas/kashubian-lore.md) |
| | Claude's guesses and calls, for the owner to check | [docs/REVIEW.md](docs/REVIEW.md) |

---

## Open questions

Answered ones move into decisions.md (Q-1 → D9, Q-2 → D10, Q-3 → D19, Q-4 → D20/D21, Q-5 → D11, Q-6 → D22,
Q-7 → D12, Q-8 → D23, Q-9 → D1, Q-10 → D24, Q-11 → D25, Q-12 → D26, Q-13 → D2/D3/D8, Q-14 → "Ideas for later",
Q-15 → D27, Q-16 → D37, Q-17 → D32, Q-18 → D38, Q-19 → D39, Q-20 → D40, Q-21 → D41, Q-24 → D48, Q-25 → D49,
Q-26 → D50, Q-27 → D51, Q-28 → D52, Q-29 → D53, Q-30 → D54, Q-31 → D57, Q-32 → D55, Q-33 → D58, Q-34 → D59,
Q-22 → D61, Q-23 → D62, Q-35 → D64, Q-36 → D65, Q-37 → D66, Q-38 → D79, Q-39 → D70, Q-41 → D167, Q-42 → D166, Q-43 → D268, Q-44 → D268, Q-45 → D268).

- **Q-40 How are hidden numbers revealed?** Hidden rolls stay hidden until something reveals them (R5.2). The number
  a fish needed shows from level 1 (D107). Still open: what reveals the bite and treasure rolls and Luck (a perk, an
  item, a class?), and where those rolls would show; the game values to reveal them are in. *The owner (2026-11-22):*
  information should come with the level, the same for every class (see "Progression" under From our talks).

---

# Development

Building the requirements and the owner's ideas. Anything the creative track hasn't delivered yet is a placeholder
(D105), named in the task and listed under its `CR-n`.

**Done, in [docs/history.md](docs/history.md):** Phase 1, the feel trial; Phase 2, the engine core and the port;
Phase 3, the core loop, playable on GitHub Pages; Phase 4, the art pipeline and the living scene; Phase 5, items
and inventory; Phase 6, classes, levels, abilities and knowledge; Phase 7, events; Phase 10, the night, the town and
the stew; Phase 12, the map, the sun and the moon, the sky and its clouds; Phase 13, the owner's answers on REVIEW.md;
Phase 14, minigames; Phase 15, the green sun and the blood moon; Phase 16, starting stats and the three classes; the
testers' fixes, T.1–T.4. The done tasks of the phases below are there too.

## Phase 8: World and town

Done, each in history.md: 8.1, 8.2, 8.4–8.7, 8.9, 8.12, 8.13, 8.16–8.27, 8.29–8.45 and 8.47. The town, the inn, barter,
the stew and the Alchemist came with Phase 10 (D123); the owner's map (D161) took the place of 8.1's placeholder
shapes.

- [ ] **8.3** The rest of the town (R11.5, R10.4). Squares and triangles and plain lines until CR-5 and CR-13.
  - [ ] The scrap dealer (the Tinker, D180), who deals in equipment: unwanted gear traded for something they have,
    and equipment crafted from parts the player fishes up. **The trade is built** (8.47, D279: scrap credit, his
    stock, the mystery contraption, standing with him). Still open: crafting, new to the engine (what the parts are,
    where they are found and what each recipe makes are questions for the owner before it starts), his big projects
    and material orders ("From our talks", "The Tinker").
  - [ ] The inn's upgrades (R10.4): how they come and what each level changes. Open: are they earned by events
    (R10.4), by what has been traded, or by a quest?
  - [ ] Bought knowledge, R4.5's tip at the inn. Open: what a tip costs, and what it reveals (a fish at a place, an
    item, a spot)?
- [ ] **8.8** Raid supply orders in town: 10, 25 or 40 of one fish over several hand-ins, the progress shown,
  consumables and gear as the reward (7.7 and 7.8 are built). The orders are posted on the guards' bounty board,
  opened by helping the guards, and are mostly military in flavour (D275). Open: how many at once and how often a new
  one comes; which fish can be asked for (any size, or a minimum size or
  rarity); whether the rewards are fixed per order or rolled; whether a hand-in uses the Alchemist's barter screen.
- [ ] **8.14** Town figures from a 3D stand-in (D187; *parked for the 3D game since D274*): a page in this repo (as `editor.html` is; three.js as an ES
  module, no build step) where a scene's painting sits behind a few boxes and sliders move the camera (height, angle,
  lens) and the light until the boxes sit on the painted floor, bar and table; blocky figures posed there with short
  idle loops (stirring, wiping a tankard, lifting a mug); renders at the scene's size, unsmoothed, flat-shaded,
  outlined and snapped to the palette, one layer at a time from the same pose, exported for `npm run sprite import`.
  Free CC0 animated low-poly characters (Quaternius, for one) may stand in for hand-built figures once their licence is
  checked, credited in `assets/CREDITS.md`. Needs a painted interior to fit to; until then, the inn's placeholder.
- [ ] **8.28** The lower river, working differently (the owner, 2026-12-09, D228): how it is reached and what is
  there, still the owner's to say. Today it is noticed after 20 casts at the river, and the bottle quest sends the
  player there; both wait, out of play, while it is off.

- [ ] **8.15** The peoples in play (D188, refined by D277, 2026-12-20). To build:
  - [ ] Stats from the people, worked out and never stored: dwarf +1 Loot Find, human +1 Luck (through `luckOf`),
    orc +1 Fish Find.
  - [ ] Starting standing at the bottom of Liked with one's own: dwarf the Dwarves of Ferrstad, human the City, orc
    the Wildlands; no see-saw at the start; old saves too (a migration or worked out, Claude's call).
  - [ ] An event condition on the player's people, for choices and rewards (documented in `docs/events.md`); no event
    uses it yet.
  - [ ] `{race}` never from one's own people: `{race|word}` in event text for when they match; chatter and greeting
    lines with `{race}` drawn only when the peoples differ, and only in greetings and calls; the content check refuses
    a bare `{race}` in a speaker's line.
  - [ ] Greetings: a person tapped greets first, by standing and whether the peoples differ; placeholder lines.
  - [ ] Perks limited to a people, as to a class; one placeholder perk per people (under CR-10 or a new `CR-n`).
  - [ ] Eye heights by people (dwarf shortest, orc tallest), Claude's guess, in the 3D brief and as a knob.

## Phase 9: Balance and finish

Done: 9.1–9.4, 9.7.

- [ ] **9.6** The dice's feel (D99): timing, where they land, the floating total. The ivory colour is settled, and
  13.7 settled what waits for the dice, a natural 20's colours and the dive's dice (D202).
- [ ] **9.5** Installable and offline: web app manifest and service worker (R9.8, D55). *The owner (2026-12-10):* the name
  under the icon is **Fishing**; how a new version arrives is still to ask.

## Phase 11: What the real species do

Done: 11.1–11.9, 11.11–11.14, 11.16 (D138–D141, D146–D157, D232; 11.16 is every fish's burst and cruise speed, 0-5).

- [ ] **11.10** Folklore events: the carp leaping the dragon gate, the catfish that shakes the earth, the archerfish
  spitting insects off leaves. Writing work, so placeholders until the creative track. *The owner (2026-11-15):* to
  be used when Legendary fish are worked on, somewhere down the line.
- [ ] **11.15** Balance by simulation (the owner, 2026-11-15; Review 3's numbers are in history.md and D153): how
  strongly preferences, spawning, plants and now the moon (D168) stack (up to ×96 at Review 3, one fish up to 90% of a
  spot's bites); a new bed of plants rolled now and then; seasons that turn gradually instead of in a step. The
  mechanics exist and are knobs in `content/rules/`; the numbers wait for the simulations. **And a simulated player
  who helps** (D276): `npm run sim` taught to hand fish in, take the inn's jobs and help where events ask, so the runs
  show what helping costs (fish, time, items) and what it gives back (reputation, events, the stew), "empathy costs,
  but is rewarded" (`docs/spec.md`, the Vision).

## Phase 14: Minigames

Done: 14.1–14.5 (D206–D209, D234–D237), each in history.md. How a minigame is built is in the header of
`src/engine/minigames.js` and the `minigame-port` skill (`.claude/skills/minigame-port/`); new ones start as the
owner's prototypes (D227).

## Phase 15: The green sun and the blood moon in the game

Done: 15.1, 15.2 (D211), in history.md. What they do beyond the fishing waits under "The sky in the game" below.

## Phase 17: Looking closer, and the rod's cast (D267)

The owner's dictation of 2026-12-19: what of the 3D game's direction this game builds now. Each task is refined with
the owner before it is built. **Since D271** the simulation comes first: 17.2's rest, 17.3 and 17.4 are
presentation, parked for the 3D game (built here only as a prototype, if at all), and the close-up at the water is
switched off, behind `?closeup`. 17.5, the quiet path, is dropped (D276): fishing and helping is the game itself.

- [ ] **17.2** Clickable places in a scene (R22.1, R22.2): a spot's painting and a town place can list hotspots, each
  an area of the painting and the closer scene it opens, with a way back; the inn's table (D253) moves onto it.
  **Done: the close-up at the water** (D270, history.md), switched off since D271 (`?closeup`). *Parked for the 3D
  game (D271).* Left: the old cat's minigame and the fire with the stew as
  closer scenes, and things and people to click in the overviews (the owner: "current spots may in turn have things
  or people to click"). Open: what those are, spot by spot.
- [ ] **17.3** *Parked for the 3D game (D271).* The faint glow (R22.3): a device setting, off by default on a phone (by touch), on elsewhere; a faint
  pulse round each hotspot, in whole pixels (R7.3). Open: the glow's look (an outline, a shimmer), a trial on the art
  sheet.
- [ ] **17.4** *Parked for the 3D game (D271).* Full screen with the log over the scene (R16.8, D268): the scene at its whole-pixel scale filling the
  height, the added sky and shore as placeholders until each spot is repainted (under CR-1); the log as WoW's chat
  frame over the shore, a tap giving it a backing that fades; `docs/ui.md` updated; verify checks at the owner's
  phone's width (427 CSS px) and on a desktop. Open: where the micro menu goes, whether a wide screen keeps the UI
  beside the scene, and how long the backing stays.

## From our talks, not yet planned

Ideas the owner and Claude have talked over, written down so they have a place, but not yet a task or an order. A
line becomes a task once the owner picks it and answers its questions.

**To refine, the sim and the world's feel** (the owner, 2026-12-20, in no particular order; the answers go under
each as they come):
- **Inside the two cities** (the City, Kolradia's capital, and Ferrstad): class structure, industry, military, basic
  city maps, notable places, so events can happen inside them.
  *The owner's answers (2026-12-20):* both cities, kept as a written doc only for now, no engine data until an event
  needs it.
- **The innkeeper's schedule:** where he is and what he does through the day (only the Drunk keeps hours so far,
  `REGULAR_HOURS`, D256).
- **Families for the villagers and the Breadbasket's people** (`docs/ideas.md`, "The villagers": three generations,
  1d6+1 children, one family per farm type to begin with).
- **Decision trees for people and families,** from their character (`content/rules/personality.json`, D240), so they
  change over time.
  *The owner's answers (2026-12-20):* refined first, together with the families. The sim runs about one generation
  (~25 years) before a new game, so the village has a past. Decisions of three kinds: life events (marry, children,
  leave, take over the farm, fall out), the yearly economy (what to plant, sell, store; go to the gathering, the inn),
  and daily plans (come to the inn today, what to bring, what to ask the player). Reacting to the player was not
  picked for now.
  *Then (2026-12-20):* one family per farm type (about 11 in the rings) and 3 in the Breadbasket, to begin with; the
  inn's guests from the farms and the Breadbasket are these families' members, in place of the people pool's rolled
  faces (D254), while townsfolk, the City and the dwarves stay as now; the economy runs each season, life events once
  a year at midwinter, daily plans at sunrise as the inn's day is; seen first through an art-sheet testbed ("The
  village, years by seed") and `npm run sim village`.
  *Then (2026-12-20):* births and deaths from researched pre-industrial rates, softened so a family isn't a funeral a
  year (the well's water an in-world reason the lake folk live longer); traits steer a decision as weights on a roll,
  each trait tilting some choices, the weights knobs; the family decides as one on the farm, its head's traits
  weighing most, while marrying and leaving are each person's own. The Breadbasket's families are richer landowners
  (taxed, resenting the City) with hired hands, tied to the grain trade (D273), rarely at the inn (with the grain
  trader or for the gathering), and out of the well's reach.
- **The Tinker** (the scrap dealer, D180; a dwarf living in town, `content/people/scrap-dealer.json`): how he
  and his shop look, his character, the mechanics around him (8.3's crafting). **Built in 8.47 (D279):** who he is
  (his story in his person file), his workshop and its hours, the scrap flag on items, scrap credit from scrap and
  unwanted gear, his stock (1d3+1 weeks, the `tinker` stream) with its prices and standing's discount, the mystery
  contraption, and standing with him from trades. **Still open,** from the owner's notes (2026-12-20):
  - **His shop:** always working on something; a small forge, vices, jigs and contraptions. Takes any job:
    carpentry, stonecutting, roofing (no jobs for the player yet; only his words say it).
  - **Standing with him** from finished quests and events, and filled material orders: the hook is
    `raiseStanding` (`src/engine/tinker.js`); nothing calls it but the trades yet, and no event word gives it.
  - **Material orders:** his many projects need materials (scrap metal first); what he asks for, how often, and what
    filling one gives.
  - **Big projects:** as standing rises, the player steers what he builds next, two choices offered as with perks.
    Examples: an inn upgrade (a vegetable-cutting machine, a faster stew; ties to the kitchen tools below), his own
    workshop (fewer materials per craft), the Alchemist's lab (stronger consumables). A finished big project may add
    items to his stock for good (Claude's suggestion, not answered).
  - **Crafting** (8.3): recipes from parts the player fishes up.
- **The Alchemist** (an orc, D188; a shop in town with hours, D123; `content/people/alchemist.json`,
  `content/vendors/alchemist.json`): who they are, their house, and what they make.
  *The owner's notes (2026-12-20):*
  - **Who they are:** a steppe nomad who hates travelling, mostly because of their hoarding nature. Came to the Old
    Crossroads on a red moon pilgrimage (the Wild Folk's blood moon pilgrimage, `docs/ideas.md`, "Kyzył Kagan and
    the blood moon") and never left.
  - **Their house:** the tent eventually became a small house, built by the Tinker. No bed: they sleep on a chair
    (the shop's "asleep" line already has them asleep in a chair). The entire house is the lab, ingredient storage,
    notes and books.
  - **What they make:** potions, chum and (the owner thought said before) bait. Example potions: +5 fishing skill for the next 12
    casts; swap Fish Find and Stuff Find (stuff comes up where a fish would); ignore debuffs for 12 hours; no
    scatter for 12 hours. Example chum: all fish are greedy for the rest of the day; every fish in the pool grows one
    size; −2 to the fish's dice.
  - **Recipes past still water:** the basic recipes beyond still water's are unlocked by bringing them local plants
    to study. Bring one, and they start a research, which is rolled: they need 1d6 more of that plant, and say how
    many on the next visit.
  *Then (2026-12-20):* the Alchemist came first: 20 years by the lake (`alchemist.json`), so they were there to
  heal the Tinker (15). The hate is for moving with all their hoard, not for going out: the shop's away days ("Off
  to get ingredients") stay. A finished research opens every recipe that plant goes into, each plant a research of
  its own. Chum works at the spot it is thrown at (its pool), not as a buff on the player.
  *Then (2026-12-20):* **recipes wait:** a bag of beans to work out together with the items, not yet; the research
  above stands as the owner's note until then. **Chum** is thrown from the bag, or put into one of **two consumable
  slots**, which sit on the action bar as the abilities picked while levelling do (D96, D120). **Bait:** nothing
  written says the Alchemist makes it; the docs give "the best bait you can get" to the Wild Folk, who bring it to
  the inn (`docs/ideas.md`, "Who comes, bringing and wanting what"). Whether the Alchemist makes some too is open.
- **A better window for barter and hand-in quests,** after WoW's crafting order screen (D29); 8.8's hand-ins would
  use it.
- **Kitchen tools as the inn's upgrades** (8.3, R10.4): the player gets tools and hands them to the inn (a vegetable
  grater, a brass mortar, a set of chef's knives…). Each shortens the stew's prep stage for some ingredients (D255's
  prep, `content/rules/pantry.json`) and unlocks options at the gathering in the inn. A first research pass, the
  18th century as the cutoff (the dwarves crafty enough to stretch it), is in `docs/sources.md`, "Kitchen tools as
  the inn's upgrades".
- **Adventuring parties** (the owner, 2026-12-20: "the cherry on top", **the last piece of the world sim**, built
  after everything else in it): parties of 1d4+1 adventurers roam the world, and there are dangers around the world
  that they face. Adventurers already pass through as travellers from the Wildlands (`docs/ideas.md`, "The town and
  the lands around it"). Not yet asked: who the adventurers are and where they come from, what the dangers are and
  where they lie, how a party fares against one, and what the player sees of it (at the inn, in events, in the stew).

**Guests with events seen first** (the owner, 2026-12-16): a priority system for the inn's places, so guests who
have events of their own get a figure before purely flavour guests when the room is full (8.34's cap, D256).

**The junk collector at the inn** (the owner, 2026-12-16): she never comes to the inn as a guest; she will come in a
special event of her own, with no one but the Old Folks (a hidden faction) in the inn then. It comes later, as a PR
from the project's threads.

**The swamp, later** (8.30, D231): a fourth way there through the dice poker minigame, where winning gets *you*
rolled in a carpet; and Blackscale's rematch in the swamp (`blackscale-rematch` is set, nothing reads it yet).

**Laptop mode for the browser checks** (the owner, 2026-12-09): `npm run verify` on the owner's laptop (weaker than
the main PC), run after 8.30 on top of D230, failed 12 checks, all of them waiting on time rather than on what the
game does (my reading of the failures; not yet rerun on the main PC). **Landed as a stopgap, 2026-12-09:**
`npm run verify:laptop` (`LAPTOP` in `tools/verify.mjs`) prints a miss in the checks below as SLOW without failing,
skips the two clicks meant to land inside a dialog's guard, and gives the art sheet 300 s. Still open: those checks
are not checked on the laptop at all, so the real fix is to wait for what they are watching instead of a fixed
delay, and to see on the main PC that they still pass there. The checks:
- `strike after the splash: "Fast strike!" floats over the bobber`: got "Slow strike" (the strike's timing slips).
- `dice: the roll waits for them to land`, `dice: the total floats up over the die`, `dice: then the catch flies`.
- `the fish's dice: its total floats over its die`.
- `the dive's dice: then the log, and both totals float`, `the dive's dice: the losing die greys` (0 grey pixels).
- `a full bucket: a click as it opens lets nothing go`, and `a full bucket` itself: `page.click` timed out after 30 s
  (the element not visible).
- `events: a click as it opens picks nothing`.
- Seen in the first laptop-mode run (2026-12-09), also racy now: `dice: no catch flies before they go`, and
  `the clouds: "Scattered clouds rush through the sky" draws its own heaps` (2 heaps, not 3 or more; it passed when
  rerun alone, so my reading is that the scenery stream's position depends on how many frames drew first).
- `art sheet` and `art sheet on a phone`: `waitForSelector` timed out after 30 s on `art.html#open=all`. The
  fish-art session timed the whole sheet at 107 s on this laptop, already before D230 (the sky and cloud sections).

**A second pole** (the owner's napkin notes, 2026-12-07): the Fighter's level-7 perk Ambidextrous Angling (16.12,
D218) lets it equip a second pole. What two poles do (two lines out at once? a second rod's bonuses? which roll
uses which?) is still the owner's to say; the perk does nothing until then.

**Progression** (the owner, 2026-11-22):
- **Places opened by events and items, not by noticing.** The finished game has no "you noticed a spot" (`learnAfter`,
  D109): a boat to reach the open and the deep water, the dwarves' permission to cross the river's only bridge to the
  rocky shore, and so on. The machinery is partly there (`learn:`, `open:`, map fragments, D110); what opens each
  spot is the owner's to write.
- **Achievements**, a second track of progression: each one unlocks something, if only something cosmetic. The
  "same fish again and again" idea below would be one.
- **Information that comes with the level**, the same for every class: as the fish's roll shows from level 1 (D107),
  the other hidden numbers and knowledge (the bite and treasure rolls, Luck, the place's completion, a fish's
  spawning, taste and the like) open on a plan by level, instead of the mix of levels, perks and items they come from
  now. Takes in Q-40.

**The wider world** (the owner, 2026-11-22; `docs/ideas.md`, "The town and the lands around it"): the next stage after
the town's visitors, kingdoms and peoples that live beyond the town (Kolradia, Ferrstad, the Breadbasket, the
Wildlands), simulated as the pools are, their doings reaching the town and the lake. Growing in `docs/ideas.md`.
The first deliverable, who is in the inn, is built (D240–D243, D248, D253, then 8.32 to 8.43). The setting is a
fantasy Kashubia (`docs/ideas/kashubian-lore.md`).
- **Next, the owner's ask of 2026-12-11:** make the scholar and his event (`content/events/the-scholar.md`) wilder,
  more "MTG Green", to fit him belonging to the Wildlands (D240), once the person data is in use.
- **What the frontier answers ask of the sim** (2026-12-11; `docs/ideas.md`, "Frontier and Wildlands people", and
  the City's news under "City and kingdom humans"). The figures following the list (8.34), the City's mood (8.38),
the dials between groups and the see-saw (8.39) are built. None of the rest is a task yet:
  - **The road list:** who from the west may reach the inn, kept by the head tax collector; sometimes the road
    closes. The messenger to the keep and back, seen by the player, cuts it to about three names.
  - **The blood moon's pilgrimage:** kept out (no Wild Folk at the inn for about two seasons) or let in (the town
    ringed with yurts: new art, a `CR-5` placeholder when it comes).
  - **Low City standing** closes the bounty board and changes the chatter, nothing worse; nothing reads it yet
    beyond the prisoner's flag.
  - **The green actions still to count:** never armed, and selling raw fish without haggling (8.39 counts releasing
    small fish and the runaways, and has `amber` and `honest` ready with nothing giving them). Their reward is a
    secret wild spot (a spot to add to `docs/locations.md` when it is written).
  - **The horse trader,** a named regular, and the Wild Folk's wares (raw fish and amber wanted; the best bait,
    amber jewellery, leather, honey and beeswax, sheepskins, a little wheat and rice brought).
  - **Hawking for fish,** a minigame (Phase 14's shape): steer a bird of prey down onto a fish. The owner may
    prototype it first (the minigame-prototype skill, D227).
  - **The head tax collector,** a named regular with 1d6 minions, his first name generated.

**The sky in the game.** The green sun and the blood moon came into the game in Phase 15 (D211); what's left:
- **The special sky** (D173), the magic of the land: how the game brings it (a weather, an event, a place?), and how
  it looks by day.
- **What the blood moon and the green sun do beyond the fishing** (`docs/ideas.md`, "The blood moon in the game",
  "The green sun in the game"): the dwarves' winter crafts, the Wildlands' war and pilgrimage, the monsters' events,
  plants growing fast, and events that fire because one came (`omenThisYear` in `src/engine/omens.js` answers
  "this year"; an event word for it is still to make). Each waits for the system it acts on.
- **Clouds lit orange from below at dusk** (left for later in 12.5; the tints do for now).

**A busier town** (`docs/ideas.md`, 2026-11-18 and 2026-11-19):
- **Visitors**, as events like the junk collector: settlers coming with the seasons, the villagers, soldiers, tax collectors, travellers from the Wildlands.
- **The stew as the world sim's end result** (`docs/ideas.md`, 2026-12-13) is built (8.32, 8.35, 8.37: D255,
  D258, D259); the caravan brings its own lists since 8.44 (D272).
- **Delayed effects** such as D165's cooking and morning greeting, taken back by D172 until the town is busier.
- **The well**, fed by the lake: the lake's magic touching the townsfolk, and perhaps a player who stays long enough.
- **Later vendors**, unlocked by events (R11.5).

**The story's things** (`docs/ideas.md`, "The story"): elven treasure and ruins under the water, dragon things of fire
and of water, the water that once stopped dragonfire. Items, spots and events; writing under CR-10.

**A treasure pass** (the owner, 2026-11-30): once the town is fuller, go through where every piece of gear comes
from (treasure, vendors, rewards); the adjustable line stays in the common treasure until then.

**The scrap dealer's trinket from the Arcana** (14.3): the Arcana of Fish Explosions, won from the water devil, is
meant to be one of the ingredients the scrap dealer turns into a trinket, once crafting exists (8.3). What the
trinket does, and what else goes into it, are the owner's to say.

**Items** (`docs/ideas.md`, "Items: the twenty"): twenty picked from a hundred, among them the Lucky d20 bobber, the Fish-scale
compass, Polarised spectacles, the Trophy plaque in the room, the Stopped pocket watch and the Last Bobber. Each
needs a little engine work of its own; none is scheduled.

## Ideas for later

Not scheduled, and with less behind them than the above.

- **More casting mechanics for rods** (the owner, 2026-12-19; R2.9, D269): **hold to charge** (a power bar; how full
  it is sets how far the cast goes, then it scatters), **a timing ring** (a marker swings; a tap in the sweet spot lands
  tight, a miss scatters wide), **drag and throw** (drag back from the water and let go, like a slingshot). For the timing ring, the owner's earlier take: a bar with a
  marker running up and down, the target area set by the rod's quality, the marker's speed by the wind, the scatter
  (D85) carried over. Each is a
  value of a rod's `cast` and its function in `CASTS`; the first of them brings the tooltip line naming a mechanic that
  isn't the default (D269). Nothing more decided: which rods get them, and how the keyboard casts with them.
  **A view per mechanic** (the owner, 2026-12-19, after D270): drag to cast could fish from the full spot view, the
  overview, rather than the close-up, or each type of rod could have its own type of view, so each feels its own;
  much easier with the 3D game's scenes (`docs/3d/README.md`).

- **Ice floes in winter** (the owner, 2026-12-13; `docs/ideas.md`): the water never freezes (D149), but winter could
  bring floes drifting on it. Nothing more decided.

- **Consumables as a hand of cards** along the bottom of the screen, to make using them more tempting. A loose idea from
  the owner, not a decision.
- **Catching the same fish again and again**: a hidden event or achievement for catching one released fish several
  times (D60).
- **Every string in one sheet, for bulk edits and translation** (the owner, 2026-12-16; builds on D46): a tool that
  exports the whole string table (the content text collected by `npm run content` and `UI_STRINGS` in
  `src/strings.js`) to one CSV, with key, English and a column per language, maybe a placeholder flag, and reads the
  edits back into the right `content/` file or `strings.js`. With it, a test that fails on player-facing text that
  skips `t()`; today two lines do, the load-failure message in `index.html` and the page's `<title>`.

## Known gaps

Loose ends, limits and things never seen working, found along the way (D182). Not tasks yet; each wants a word from
the owner or a place in a phase.

- **The Tinker's trade (8.47, D279):** the trade window is seen only in headless Chromium (`tools/verify.mjs`), the
  mystery contraption's outcomes only in node. His stock is rolled only as his window opens from his event, so the
  dev bench can't show or change it, and a stock that ran out while the window stays open isn't changed until it is
  opened again. Credit and standing with him aren't shown anywhere but his window (standing only as his words, no
  bar). Handing in unique gear loses it for good; nothing warns. His standing and the group standings (8.39) are
  apart: trading with him moves neither the townsfolk's standing nor the see-saw. `trades-tinker` counts every
  hand-in and purchase; nothing reads it yet.

- **Left from Review 5 (2026-12-19):** fish-race learns its guide (`learn()`, up to 160 tries of 18,000 ticks per
  speed pair) on the first press, on the page's thread: unmeasured, it may stall visibly on the slower laptop.
  fish-swim's obstacles start from the play area's edge, not `view.right`, so on a wide screen the first appear
  inside the view (looks only). `play: … again` matches the last minigame by game alone, so "again" after another
  event's race reuses that race's seed. `npm run sim` empties the bucket by hand rather than through the engine.
  `data-jump` stays on the page if the title is reached during Jump In (the browser checks only).

- **The player record (8.40, D262):** the guest book has no page to read
  yet (with the lost fishers), and the record can't be exported (the owner: later). The cat's grudge isn't in the
  record's list, since the enemy branch that would set it isn't built. Two tabs at once were tried only in node
  (`test/player.test.js`), not in two real browser tabs.

- **Ferrstad's mood (8.42, D263):** seen only in node and on the dev bench's line, never in play. The dwarves who
  come with the caravan carry Ferrstad's news on the way out, as any dwarf does (the caravan's own mood, 8.44, is
  read by nothing yet); a hand coming back from the City carries none of home, but still carries the City's news as if they had
  left Ferrstad five days before (D260's rule for every traveller). A dwarf's mood as they walk in isn't pulled by
  Ferrstad's. The dev bench can't set either mood.

- **The dwarves' caravan (8.44, D272):** seen only in node and on the art sheet's testbed (not in a browser yet), never
  in play: nothing shows the player its mood or its reasons (kept for Tier 2's event words), and nothing tells them it
  is coming or late. The dev bench can't move it. A hand's news of the City on the way back is still D260's rule (as if
  they left Ferrstad five days before). Its world runs on the town's weather, so the City leg's weather is the town's
  too. A game that starts with it on the road walks the days it missed as dry. The hurt dwarf is the last hand, and
  lodges until the caravan's planned day home at most. Its mood mostly sits at 1 or 2 (measured, `docs/history.md`):
  the owner's terms pull down more than up. The caravan buys at the inn but the grain, onions and beer aren't in the
  sim; only the wife's larder feels it.

- **The stew's shared pot (8.32, D255):** the stew window's new list, the Hearty line, the give line and the
  innkeeper's refusal are seen in no browser, only in node; `tools/verify.mjs` has no check of eating a bowl. A new
  game's pot starts with the base only, so the first hours' bowls are thin until guests have brought things. Guests
  bring by their home and traits only (the caravan's dwarves bring nothing themselves: the caravan brings its own list,
  8.44): their job (8.34, now rolled, not yet read) doesn't touch the lists yet, and the
  dev bench can't show or jump the pot (the art sheet shows a new game's pot at supper since 8.37). A named regular
  brings from their home's list like a guest (the Drunk the town's), which nothing has decided.
- **The stew's second part (8.37, D258):** the jobs window and the pot's picture are seen only in headless
  Chromium (`tools/verify.mjs`, the dishes and filleting; the people's jobs only in node). A guest's good mood lasts
  until their next day is rolled, when a guest's mood is rolled afresh (D243); the people whose events bring them (the
  scholar, the gourmet) are never remembered, so a good pot neither cheers nor warms them. Foraged and larder finds
  aren't a give: only a fish lets the player eat. The pork due and the fire's heat are kept in the pot, not shown
  anywhere. The picture's fleck places are drawn afresh as the pot changes, so they jump when an item comes or goes.
- **Standings in play (8.39, D261):** a person's standing with the player is not yet inherited from their group's
  (D240's "Them and the player"): the stew's warming (D258) still starts from the player's starting standing.
  Nothing gives `amber`, `honest` or `lie` yet: amber has no use and no Wild Folk trader, and no event has a lie or an
  honest answer to the Wild Folk. A group is met only at a half-hour step with the player in the inn, so walking in
  and straight out meets nobody. A tie's `as` is matched by group only: the Onion Grandma's tie names the role "Wild
  Folk", which no guest's job is, so any Wildlands guest greets her as the khan. Low standing costs nothing yet
  beyond the bounty board the prisoner's flag already closes. The pane and the chatter lines are seen only in
  headless Chromium (the pane) and node (the lines).
- **The inn's crowd (8.34, D256):** the figures, their places, the tap's name and line, and the art sheet's "The inn's
  crowd" are seen in no browser, only in node; `tools/verify.mjs` taps a guest at the big table only when one sits
  there. The places were set by eye on the block-outs. A regular who walks in to a full room, and the gourmet and the
  scholar, who never count against the cap, make it seven to nine for a while. The Alchemist, the scrap dealer and the caravan master and his child stand among the crowd until they have
  places of their own; the junk collector is never at the inn.
- **The people pool (8.33, D254):** the art sheet's "The inn, day by day" (the line of who is about, "Next season") and
  the Who list with people who have come and gone are seen in no browser, only in node. The caravan's two stays and
  its master's and child's roles in the Who list are seen in no browser either. A new face's age is rolled as at a game's
  start (`born` from `rollNpc`), so one who arrives in year three reads two years older than they should. The art
  sheet replays every day from the first to the one shown, so many seasons ahead it is slow to step.
- **The old cat's petting on a phone (8.9, D252):** the drag, the pointer capture and the Leave button are seen
  only on the desktop and in headless Chromium; and the whole 256 × 256 canvas is painted and uploaded each frame,
  the cat a few thousand rects. Seen working with a mouse; the 20 s of good petting never played through in a browser.
- **A name the player types (D250)** is cleaned, but not checked for words the owner might not want shown; the
  field has no on-screen keyboard tweaks for phones.
- **The fish race on a phone (14.4, D234, D235):** its view draws every pixel of the visible scene each frame into a
  canvas uploaded as a texture; seen only on the desktop and in headless Chromium. The owner tries the roach's dare
  on their phone; made faster only if it stutters.
- **Fish speeds (11.16, D232):** only the fish race reads `speed` (14.4, D234); the other minigames and the
  underwater view still move fish by `swim` (D147), Claude's pixel numbers. Whether `swim.cruise` should come from `speed.cruise` is open.
- **The seam at column 320 under the water (D239):** the extra 64 columns are painted so that the shown part keeps
  its old pixels, so a few things stop at the seam when the picture slides: the pond's trunk keeps a column of moss
  at 319 (its old right edge), and the reedy shore's far stems and the river's stones painted for the extra columns
  are clipped at 320 where they would reach into the shown part. Never seen sliding: nothing slides yet.
- **Minigames (14.1):** a fish-swim run won has been played only in node (`test/minigames.test.js`); the browser
  check loses one on purpose. **fish-bombs (14.3)** has been seen only in headless Chromium (`tools/verify.mjs`):
  never in a real browser or on a real phone, so how it feels, whether the fish are big enough to tap, whether the
  little d20 per throw is too noisy, and whether the shake reads are all unknown. A run won, and a red fish armed and
  thrown, have been played only in node; the browser check throws one fish back (hit or miss) and loses the rest.
  The devil's place is the painting's horizon halfway to the bottom: on the open water and the reedy shore that is
  row 183; at the pond, the swamp and the sewers it has not been looked at. A choice with `play:` and `go:` together has never been written: the move happens when
  the choice is taken, and the arrival once the game is over. The helped pumpkinseed (14.2) starts its event only
  when caught on the line: grabbed in the Fighter's dive it goes in the bucket with no word, and a predator in the
  pool may eat it (D203) before it is ever caught. An event's `catch:` roll counts the player's one-attempt buffs
  (Battle Focus and the like, through `valuesFor`) without spending them, so the next cast has them too (the code
  review of 2026-12-06, not changed).
- **The fish race (14.4, D234)** has been seen only in headless Chromium (`tools/verify.mjs`: "the roach's dare",
  which holds a press, lets go and loses, and the art sheet's testbed), never on a real phone, so how the held press,
  the porthole and the countdown's big words feel there is unknown. A race won has been played only in node. Building a course and the rival's learning take about a third of a second in
  node when the race starts (the prototype said a tenth): on a slow phone the first frame may stall. The canvas is
  drawn whole every frame (about 12,000 pixels, as the prototype's page did); how a slow phone keeps up is unknown.
  The camera and the coloured bubbles' colour are kept in the module, not the run: two races at once (the art
  sheet's testbed and the game) would share them.
- **The sweep of 2026-12-10, never seen in a browser:** the line shown when the scripts don't arrive (`index.html`:
  a capturing error listener on the window; tried in no browser, with no network or otherwise), item icons in tooltips,
  and the sans-serif fallback font. Fog dimming the moonlight is tested in node only.
- **The dive's grey die (D208)** is checked by counting the grey die's colours anywhere in the screenshot, not on the
  die itself; the player's die greying (a strike lost) has only been seen in node, as `diveRollWon`'s tests.
- **Never seen in a browser:** a fight manoeuvre's splash and its text over the bobber (no check reaches one, and
  the dev bench can't force one); the aquarium's warning on putting in a fish beside a predator (Feed is checked since 13.14); a predator's
  strike under the water; whether hiding, the shoals' turning and scatter, the pike's lunge and resting fish read
  well in motion (a screenshot can't show it). A manoeuvre running out after `fightMs` (D141) has never been felt
  in play. The long presses on touch since the code review's batch C (a bucket fish's menu once per press, with no
  tooltip over it; a buff cancelled only by the 1200 ms hold) have never been tried on a real phone.
- **Chatter (8.23):** only the innkeeper's line has been seen in a browser; the bird's, the Guild's man's (street
  and sewers) and the class fish's over their aura are tested in node only. Where a class fish's line sits while
  the fish glides to a new place (the line goes where it is headed) has never been looked at.
- **Faces:** a face has only been seen in screenshots and on the art sheet, never on the owner's phone; the creator's
  sticky face over a scrolled parts list has only been seen in headless Chromium. The scrap dealer has a face but
  no event to show it in yet (8.3); the junk collector's shows in her pop-up (8.12). The player's people changes nothing in play
  until 8.15.
- **The junk collector (8.12):** her coming from the meter at the three spots has been tested in node only; the
  browser check starts her from the bench.
- **Uncredited icons:** the fish and item icons drawn from Commons photos (D97, D98) aren't in `assets/CREDITS.md`;
  their sources are only in the local, untracked `docs/design/refs/credits.csv`. Many are CC BY or CC BY-SA, so
  they want listing before the game is shared more widely.
- **The rivers' unlock order** (D161, D228): the river opens with the dwarf gourmet's order done, which points out
  the river mouth; the upper river (8.27) and the lower river (8.28) are off in the demo. The mouth's own
  `learnAfter` (50 casts at the river) and the lower river's (20) are left in place, unreachable while the rest of
  the river is off.
- **The innkeeper's watershield (D229) has never been played in a browser**, only in node tests; the watershield
  has a default icon (CR-3) and isn't among the plants drawn on the title.
- **The demo and the dwarf gourmet have never been seen in a browser** (D228): the greyed marks on the map, their
  "(not in the demo)" name, the dwarf and his table at the inn, his chatter over his head and his long list of
  wanted fish in the event pop-up are tested in node only. `npm run verify` has no check for them yet, and
  `npm run sim` never hands fish in.
- **Goblin gear has never been seen in play** (D193): the pieces came with 8.18, but their log lines and tooltip
  lines are only tested, never seen in a browser, nor the rebuilding debuff on the bar (D195), nor the bird on the
  fence or its pop-ups. `npm run sim` never equips a goblin piece. An extra item it
  hauls up doesn't fly to the bags as a catch does.
- **The bird's bag can come up empty** (8.18): goblin gear is unique, and once every piece in the order's table is
  found, `gain: table` finds nothing, and the bag holds nothing. Many years of orders away, but it would want a
  fallback.
- **The three ways to the swamp (8.30, D231) have never been played in a browser**, only in node
  (`test/swamp-ways.test.js`): the Onion Grandma and the drunk at the inn, their faces, their chatter, the drunk's
  coming only in the evening, Blackscale's d20 in the pop-up and his ride. **No black screen:** the screen going
  black is the dark slide's text; a fade to black would be scene and page work. Blackscale caught shows in his own
  icon, the bowfin's in blacks (CR-3), and lands in the bucket even when it is full, asking which to let go, as an
  event's catch does. In a save from before 8.30 that saw the bog already, the bog never comes again, so the
  drunk, once he has told his tale, stays at his table. `npm run sim` never leaves the reedy shore, so none of
  the three ways shows in its numbers.
- **Point and click on a phone** (D194): the hotspots and the inn's inside have only been tapped in headless
  Chromium; nothing marks a hotspot on touch, where there is no hand cursor, and there is no way to reach one from
  the keyboard. The event die has only been seen with a made-up event at desktop size, never a natural 20, a miss
  or reduced motion in a browser; it is drawn at about two CSS pixels a pixel, whatever the scene's scale.
- **The Guild and the sewers** (8.20) have been played only in tests and one headless check from the bench: the man
  in the shade at night on the street has never been seen in a browser, nor a return in a later half of the year. The
  sewers' pool and its endangered eel have never been fished there; `npm run sim` never goes down.
  The sewers have no sky, so the HUD's time and weather go on as above ground while the scene stays lamp-lit.
- **From Review 3, small rules meeting oddly:** a second twin is lost without a word when the bucket is full; a
  predator can eat an endangered fish or a class fish in the tank; a Conservationist can let the same fish go,
  Recall it and let it go again, counting each time; a pool fish struck at in a dive and missed is still "new".
- **The tank's hiding zone** (80 by 36) covers most of the glass (96 by 66), so small fish beside a pike flee about a
  third of the time. (Hiding now goes by the actual fish, as meals do, since 13.14.)
- **The pictures under the water are one all year and one all day** (the swamp's, the still water's, the reedy shore's and the river mouth's): no sinking
  leaves in autumn, no ice or darker winter, no dusk or night. The owner's thought (2026-12-10): perhaps a tint over
  them, by season and by the hour, rather than a painting for each.
- **The reedy shore's winter grass** sweeps through the lower reeds and may be too much next to the photo's dark
  mass; never judged.
- **The river mouth's placeholder doesn't sway** (CR-1): its willows, grass and spruces stand still in any wind;
  only the water moves. It shows on the art sheet as stills only (the sheet's 16 live scenes), so it has been seen
  moving only in the game, and not by the owner.
- **The UI against its own style** (`docs/ui.md`, "For Claude: changing the UI"; the owner's questions on it are on
  REVIEW.md):
  - D71 says the panels are drawn at the scene's whole-number scale; they aren't: panes, tooltips and dialogs are CSS
    pixels scaled by `--ui` (D121) with 1 and 2 px borders, and the buff bar's squares aren't at the scene's scale
    either. Only the pictures in them are whole pixels.
  - Two window looks: the panes and the game menu have the red `--frame` edge; the dialogs (the event window, the
    creator, the title menu, a full bucket) a `--panel-edge` one over the page's `--bg`, not `--pane-bg`.
  - The buff's tooltip has its own box (`.buff-tip`, `--panel`, 14 px) that changes with the theme; every other
    tooltip is `.tip` (`--tip-bg`, 15 px), and the buff bar under it doesn't change (D81).
  - Tap targets under 44 px: tabs, close buttons and Learn are 36 on a phone; the trade button, the context menu's
    rows and the bench smaller (R8.7).
  - Bold is written as 600, 700 or `bold`; each font draws it the same, but the stylesheet says three things.
  - Ten text sizes, several used once (11, 12, 16, 20). The event die's number (22 px) and its sparkles (18 px)
    ignore `--type`.
  - The white ring on a slot dragged over barely shows on the light theme's cream tiles.
  - Keyboard focus shows only the browser's default ring, except on the map.
- **A Tiny fish goes on the hook from a button** under the bucket's grid (5.8), since the bucket and the character
  pane don't show together on a phone; WoW would right-click it.
- **The content editor** (7.5) doesn't check what it saves (`npm run content` does), and nothing stops two windows
  saving the same file. Firefox and Safari can't open a folder.

---

# The 3D handoff

The third track (D267): the brief for a 3D version of the game, a project of its own, in
[docs/3d/README.md](docs/3d/README.md). It never blocks the other two; this game goes on as before. Placeholder models
stand in for what isn't modelled, as placeholder art does here (D105).

**Done, in [docs/history.md](docs/history.md):** 3D.1, the brief's first draft.

**The three.js prototype** of the still water's close-up
([prototypes/3d-still-water/README.md](prototypes/3d-still-water/README.md)): the owner's two rounds of notes
(2026-12-19) are built and their answers are in that README ("The owner's answers (aiming)"); its "How it looks" calls
are still the owner's to check, as multiple-choice rounds, folded into the brief and the 3D.n tasks after. Left for the
3D game: the engine scattering in metres, so a given landing no longer skips the wild cast (a Known gap until a 3D.n
task takes it).

- [ ] **3D.2** A plan for every demo spot: a block-out laid out after its painting and the owner's photos, with the
  important details drawn in and named (each with its photo), the camera (height, facing, field of view, how far it
  turns), the water's depth and what lies under it, and the hotspots with their closer scenes (17.2). The inn's
  block-out (`src/scene/blockout.js`) is the model to follow; then the reedy shore, the still water, the swamp, the
  river mouth, the outflow, the square, the room, the Alchemist. Open: the plan's form (a drawing on the art sheet, a
  three.js block-out like 8.14's, or both), and which spot first.
- [ ] **3D.3** The bobber's size: the owner's screenshots of WoW in first person with the enlarged bobber, at a known
  screen size and distance, turned into the bobber's share of the screen's height and a field of view for the
  camera. The owner's to take; Claude measures.
- [ ] **3D.4** What the scene is told: the contract between `src/engine/` and a front end (the state it reads, the
  events it animates, what it may never decide, the `scenery` stream), written into the brief from the code, so a 3D
  front end can be built against it.
- [ ] **3D.5** The placeholder models: everything a 3D scene needs (bobber, rod, line, each fish shape, reeds, trees,
  figures, the inn's furniture), each mapped to the sprite or painting it replaces here, with CC0 models where they
  fit (credited as in `assets/CREDITS.md`).
- [ ] **3D.6** The first painting style, the pixel art in 3D: render size, whole-pixel scaling, flat shading,
  outlines, palette snap; tried first by 8.14's figures, then on one spot's block-out.

# Creative work

Art, writing and sound: the owner's to lead, with Claude drawing and drafting under D90 and D97. Nothing in the
development track waits for these (D105). Each task lists the placeholders it replaces; when development leaves a new
placeholder, it's added here.

## Art

The owner's list of 2026-12-13, CR-23 and CR-24, is done.

- [x] **CR-23** Still water in winter, and how to turn a spot to winter (the owner, 2026-12-13). Paint the still water's
  winter from `docs/design/photo-winter-pond.jpg` and `photo-winter-cattails.jpg`, keeping the water open (D149), and
  write down in `docs/art.md` what changes from autumn to winter, so spots with no winter photo can be worked out
  (the owner can't get a reference for every biome). *Done (D245):* `POND_WINTER` in `src/scene/pond.js`, the winter
  row on the art sheet, the lessons in `docs/art.md`; the owner's look is on REVIEW.md.
- [x] **CR-24** The reeds, everywhere they grow (the owner, 2026-12-13): their heads and plumes through the seasons,
  from the winter cattails photo and what the reeds really do; the still water, the reedy shore, the swamp and any
  other painting with reeds. *Done (D246):* cattail heads and common reed plumes change with the season in
  `src/scene/pond.js` and `src/scene/reedy.js`; the swamp's sedge left plain; the owner's look is on REVIEW.md.
- [ ] **CR-1** The spots painted from the owner's photos (D97, D100; was 8.10), working from the pond trial on the art
  sheet (`src/scene/pond.js`): a version per season for each of the nine spots, and the Mage Tower's pool. *Replaces
  4.2's placeholder looks (each spot's `look` in `content/locations/`), each spot's close-up at the water (17.2,
  D270: for now the scene's own unpainted water, tinted as the spot), and 17.4's added sky and shore: each painting
  grows taller to fill a phone's screen (D268). Those two are parked with 17.2 and 17.4 since D271.* Painted so far: still water (the pond, D115,
  D116, D245; autumn, summer and winter, the winter from the owner's photos `docs/design/photo-winter-pond.jpg` and
  `photo-winter-cattails.jpg`, its water kept open, D149) and the reedy shore (D117, D118; all four seasons). The swamp (D158; all four seasons,
  from the photos in `docs/design/swamp/`), waiting on the owner's final pass, with the first picture under the
  water (D159); the pond's first pass is in (`src/scene/pond-under.js`, from the owner's aquarium photo), and the reedy
  shore's (`src/scene/reedy-under.js`, from the lower halves of the owner's two aquarium photos). The river mouth
  has a placeholder painting, above and under the water (`src/scene/river.js`, `river-under.js`), from Wikimedia
  Commons photos until the owner has their own (`docs/sources.md`). Spots painted from now on are painted without a
  sky, only their horizon, facing the spot's way (D166, D169).
  *Placeholder (D171):* every other spot shows the open water (`paintOpen`), the reedy shore's lake without the
  reeds, facing the spot's way, with its old `tint` over the water; the owner may make copies of it with slight
  differences per spot first.
- [ ] **CR-2** Weather and life on the painted spots (D100; the art half of 8.11): clouds per weather, rain, wind,
  light, moving plants and water. The clouds are in as code (D170), from Wikimedia Commons references (contact sheets
  in `docs/design/commons/`, local only; the files used are in `docs/sources.md`); the owner's own sky photos would go in
  beside them, as references only; most wanted: towering cumulus seen side on, whole, from a distance (the
  towers were drawn without a good reference).
  *Placeholders still here:* every cloud pattern, the table and the palettes in `content/rules/sky.json` (marked
  `placeholder`) are Claude's first go; the still water mirrors the live sky only faintly over its photo's baked
  sky (`mirrorSky`), not as a true reflection; the clouds' tints at dusk and night (`CLOUD_TINT`); the sky's
  twilight, golden and night colours (`SKY_LOW`) and the sun's and the moon's sprites (D169); the special sky's,
  the blood moon's and the green sun's colours (D173–D175). Not started: rain and wind on the painted spots beyond
  what the scene already lays over them, light, moving plants, and the painted trees and reeds leaning and swaying
  with the wind's direction (D176; the owner, 2026-11-21; `docs/art.md`), where now they lean one fixed way.
- [ ] **CR-3** Fish icons (D97, D98): the eyes, one by one, since they were placed by script (a 2×2 a tenth of the way
  in from the snout) and some look comedic or out of place; the weak icons (`docs/sources.md`); and
  the two with no icon yet: Grasslands silverside, Wildlands pejerrey (the mainland eel and the golomyanka were drawn
  as code with no photo, with the draw-sprite skill, 2026-12-11: first drafts for the owner's markup). *From 8.30:
  Blackscale the Whisperer, the first legendary fish, is the bowfin recoloured (D233): coal black and dark greys, purple in
  the eye and fins (`fish/blackscale`, the owner's ask of 2026-12-10); he swims at 62, the longest
  any fish is drawn, where the bowfin swims at 52; his shape beyond that is still the bowfin's. His two events
  (`blackscale`, `blackscale-wakes`) show `event/blackscale`: his head, mouth open, drawn as code from a
  bowfin's photo, on night water in a purple glow.* *From 14.5: the Crimson Dorado (`red-dorado`), the racing league's last rival, is the golden dorado's icon
  and swimming shape in forge reds, its outline a red glow (D233), at 62 like Blackscale; its own art, very red, made
  the way Blackscale's was, and its name.*
- [ ] **CR-4** Item icons, and the items' names and texts: the placeholder items and rods (5.3, 5.7), the bait items
  (D101) and Small fish (5.8), the Alchemist's potions and ingredients (8.6), the set pieces (8.7). *From Phase 10:
  the ten potions, the eight plants (the owner's names, Claude's flavour), the Shiny pebble, Alchemist's vial, Shiny
  fish scales, Mysterious resin and the Old torn doll, all on default icons. From Phase 11: the Warm woolen hat,
  Heavyweight heavy weights, the Paralysing rod and the Adjustable line. From 8.39: the Small Piece of Amber and the
  Chunk of Amber, on default icons, their flavour Claude's. From 8.47 (D279): the Tinker's wares (the Riveted rod,
  Wire-leader line, Brass bell bobber, Tin hat, Spring-loaded creel) and the Mystery contraption, on default icons,
  their names and flavour Claude's; the bobber's brass colours Claude's; the Clockwork hum buff.*
- [ ] **CR-5** The town and its people (8.3, 8.6, 8.9): the inn, the scrap dealer, the Alchemist, the cat, and the
  portraits. *Replaces the squares and triangles: the town's buildings, the room and the aquarium (the room and the inn's main room now 3D
  box block-outs after the owner's plans, `src/scene/blockout.js`, still placeholders; the inn's big table, its own spot,
  `INN_TABLE`, D253), the dive's water
  (`src/scene/views.js`), and the dive's dice as labels; the hotspots' shapes (8.19, D194: the street's fence; the
  inn's inside, its walls, door, stairs (8.21), hearth, fire, bar (the innkeeper's stand-in, D253), table (to the big table, where who is in is listed, D253) and the innkeeper as a figure, in `content/locations/town.json`;
  the mechanical bird on the fence, a brass ellipse, 8.18; the Guild's man in the shade outside the inn, a dark
  figure on a dark patch, 8.20). The sewers' painting (8.20, `src/scene/sewers.js`): the brick wall, pillars,
  arched outflow, dripping pipe, lamp, cobbled ledge and brown water in flat shapes after the owner's reference
  (`docs/design/sewers/reference-sewers.jpg`), with the ladder and the Guild's man as hotspots
  (`content/locations/sewers.json`). The dwarf gourmet at the inn's corner table, a figure behind a second table
  (D228). The Onion Grandma by the hearth and the drunk at the front table, figures (8.30, D231). The inn's crowd
  (8.34, D256): the block-out's figure in each guest's skin and hair, their clothes tinted by group (`GROUP_TINTS`),
  at placeholder places (`PLACES`, `src/engine/crowd.js`) in the main room and at the big table, until 8.14. The old cat (8.9, D251): a
  dark ellipse on the street at five placeholder places, one per stage of its trust, stepping from the far side
  towards the inn's door (`cat-stranger`… `cat-trusted` in `content/locations/town.json`), until the square is
  designed; and asleep on the rug by the inn's hearth (`cat-asleep`). The Elven cogwheel, the Guild pouch, the goblin gear and the Guild token are on
  default icons, and the Sewer ratfish swims in a bullhead's shape in sewer browns, with no icon (8.20).* The interiors are painted from photos like the spots;
  the owner looks for interior photos with simple, consistent perspective, so the 3D figures of 8.14 fit them
  (D187). The people in them are drawn over 8.14's renders, their scale found by trial.
- [ ] **CR-6** Event pictures (D142): 64×64 icons, `event/<name>`, in the round portrait beside the event's title,
  made from photos like the item icons. An event names its own with `art:`. *Replaces the default, an old scroll
  (`event/scroll`), that every event shows until it has its own; the scroll itself is a first draft for the owner's
  markup. Drawn as code with no photo, approved by the owner: `event/mechanical-bird` (the four bird events). Drawn,
  waiting for its event: `event/old-cat` (8.9), from the owner's photo. From the owner's photo, approved:
  `event/frog` (a common toad, on murky water).*
- [ ] **CR-7** The map's marks (8.1, 12.1). *The paper and the outline are the owner's (D161). Still placeholders:
  the green and red circles (`src/ui/map.js`), until the owner's picture for each spot once it is discovered.*
- [ ] **CR-8** Perk and ability icons (the action bar shows initials), and the look of a Greedy fish and a bent fish
  (6.3). *Also replaces the green eye around Look Underwater (D139), four flat rings in `src/scene/views.js`.*
- [ ] **CR-9** The fixed palette and the art sheet's open trials (`art.html`). *Also replaces the event die's look
  (8.19): the gold and red glow in the pop-up and the natural 20's two CSS sparkles (`styles.css`, `.event-die`), the
  same on a d6's 6; the d6's look (8.21, `src/scene/d6.js` and `src/scene/dice.js`: the desk's ivory, 3×3-pixel
  round pips), and the plain square every other die still is in the pop-up.*
- [ ] **CR-15** Class fish (D114): how each looks on the water, its aura and the witch's spells, and their log lines.
  *The fish itself shows below the surface in its ring, seen from the bank (D131). Still Claude's: the ring of dots
  (`src/scene/scene.js`) and the lines in `src/strings.js` (`log.champion-*`).*

- [ ] **CR-19** Face parts (D187, 8.13): heads, eyes, brows, noses, mouths, beards, hair, hats and hoods, ears for
  other peoples, and the palettes for skin and hair, drawn in Paint inside the 64×64 circle. The big shapes first,
  since they set faces apart. Then the handcrafted recipes of the most important people. The look the owner has in
  mind (2026-11-23): gritty, worn faces in the manner of *Papers, Please*, not the placeholders' goofy cartoon, and
  filling more of the circle than the placeholders do; 64×64 has the room for it (measured in `docs/sources.md`,
  "Faces"). The owner draws in pencil on the printed template or in Pixel Studio on the guide layer
  (`npm run face-template`, `docs/art.md`), and Claude adds the shading afterwards: the lower left as the viewer
  sees it in shade, narrow (D191). The owner means to base the dwarves' heads on real potatoes
  (2026-11-26): lumpy and lopsided is welcome, since a head is drawn whole, not mirrored. The face's size is settled first, at ×1.25 (D190), and the
  templates follow it. The placeholders' eyes come out a little different at each
  size, and a pupil can vanish at 32, because their shapes are sampled pixel by pixel (the owner noticed,
  2026-11-25); the drawn eyes must keep a one-pixel pupil at 64 and at 32, which means each size drawn by hand.
- [ ] **CR-20** The UI's art (`docs/ui.md`): the frames, buttons and window edges, which are all flat CSS today, with no
  drawing planned until the owner answers whether the frames and windows become pixel art (REVIEW.md, "The UI guide's questions"). *Placeholders:* the reading window (13.8, D202;
  `#book` in `index.html`, `.book` in `styles.css`), WoW's book frame as a flat parchment page (`#ead9ae`, a
  `#a8875a` edge) in the dialogs' plain frame, with text buttons for Prev and Next where WoW has arrows. The
  Reputation tab's bars (8.39, D261; `.rep-*` in `styles.css`): flat bars in WoW's reputation colours.
  *8.13's placeholders, all in
  `src/scene/faces.js` unless named: every head, ear, eye, brow, nose, mouth, beard, tusk, hair, hat and hood shape
  (plain ellipses, boxes and triangles); the shoulders and neck; the skin, hair, eye and clothes palettes
  (`src/engine/looks.js`); the d20 on the creator's roll buttons (`ui/d20` in `src/scene/icons.js`). And the
  writing: the townsfolk's roles in `content/people/` (the scrap dealer's "Tinker" and the junk collector's
  "Ragpicker" stand in for real titles), and their rolled names and looks, all marked placeholders.*
- [ ] **CR-21** The minigames' art (14.1). *Placeholders:* fish-swim's obstacles, plain bars in `src/scene/minigames.js`
  (a brown root from the top, green reeds from the bottom, each with a dark edge), and its water, the dive's bands with no
  shafts or weed; the hint "Tap to swim" in the dive timer's box. *From 14.3, fish-bombs, all drawn in code in
  `src/scene/minigames.js`:* the water devil (a blue square with cream horns, yellow eyes and a grin, a line of foam at
  his feet; white when hit); his fish in five sizes (a dark round blob with a tail, a fuse and a two-colour spark; a
  red one with its counter in a 3×5 digit; white flicker while it fizzles); the hearts (7×6, red or dark); the rings
  (gold on a fish, faint where a tap missed), the wall splash, the air burst and the explosion (rings of pixels and a
  dithered disc); the shake (one or two whole pixels); the hint "Tap a fish to throw it back" and the floating words
  ("19+", "17 Hit!", "17 Missed", "Armed!") in `src/strings.js`.
  *From 14.4, fish-race (`src/scene/fish-race.js`, `src/scene/race-sprites.js`):* the lakebed seen from above per spot
  (`LOOKS`, mixes of the game's underwater palettes, until a top-down painting per spot); the rocks, logs, roots,
  stumps and mussels drawn by code in the swamp's bark and the tank's stone colours; the bubble vent and the eel's
  burrow; the junk the game has no icon for (iron dagger, dwarven stein, candle stump, rusted saucepan, small wheel,
  old skull, rusted chain, fish skeleton, broken lute, dice cup), drawn for the race in the icons' manner, which
  would become icons of the game's junk table too; the plants at half and a quarter size; the bones where a predator
  hunts; the map, the progress bar, the hold button and the porthole's rim; the race's floating words and the hint
  "Tap to start, then hold to swim fast" (`minigame.fish-race.*`, `PLACEHOLDER_UI`).
  *From 8.9, cat-petting (`src/scene/cat-petting.js`, `src/scene/cat-petting-art.js`, D252):* the art of the owner's prototype (in
  git history) drawn as code: the old cat's four poses (curled, loaf, rolling, side), each normal and pleased, breathing in and
  out, after the owner's photos, awaiting the owner's markup; the inn's hearth with the stew pot, day and night, each
  a picture and a front layer, with flames, steam and glow drawn by code,
  standing in for the owner's own picture; the pixel hand and the sparkles; the Leave button; the purr, "meh" and
  Z z z lines, the hint "Stroke the old cat" and the buff's line (`minigame.cat-petting.*`, `PLACEHOLDER_UI`).

- [ ] **CR-22** Jump In's target indicators (16.12, D218). The owner's reference: four red pieces, each a trapezoid
  glowing red at its inner edge and fading to black, one for each side (top, bottom, left, right), as Half-Life's
  damage indicators; the picture is `docs/design/refs/jump-in-target.webp` (local only). *Placeholder (16.12, D225):*
  the four pieces drawn in code from that description (`WEDGE` and `SHADES` in `src/scene/target.js`), a trapezoid
  15×5 in five shades from black to red; how they fly in (`TARGET_*`).

## Writing

- [ ] **CR-10** Events: at least 200 meter events in the end (D205), starting with about ten more after the frog, the
  real quest chain (in place of 7.4's placeholder), the set pages (8.7), and the story (`docs/ideas.md`), with the
  town's visitors when they come. *Placeholders:* the events and their items, buffs, fish and loot tables in
  `content/` are listed in `docs/placeholders.md`; in `PLACEHOLDER_UI` (`src/strings.js`), the log lines for a piece
  rebuilding and a place that hides (8.19, 8.21) and the hint "Tap to swim" (`minigame.fish-swim.hint`, 14.1). Not
  written yet: the fish race's two other event ideas from the owner's prototype, a frightened fish asking to be led
  home past the pike, and a spawning run to beat a rival to the gravel.
- [ ] **CR-12** Names: the spots (placeholder names since D101), the "Greedy" and "Bent" marks on fish (D106), and the
  perks' names and texts (all Claude's). *Placeholders:* those in `content/` (the perks, the Queasy debuff, the fight
  styles, the taste lines) are listed in `docs/placeholders.md`; in `PLACEHOLDER_UI` (`src/strings.js`), the log's
  and dialog's words for finds, Polish and the white item's XP (16.5, 16.7: `log.found-choice`, `log.gutted-choice`,
  `log.polished`, `log.found-xp`, `log.item-xp`, `find.title`, `value.whiteItemXp`), Jump In's log lines (16.12:
  `log.jump-started`, `log.jump-caught`, `log.jump-ended`), and a fish caught again after being let go (16.13:
  `log.caught-again`, `log.caughtWeight-again`, `log.bent-again`).
- [ ] **CR-13** What the town's people say: the inn, the scrap dealer, the junk collector, the Alchemist, the raid
  orders (8.3, 8.6, 8.8, 8.12), and every guest, regular and named person since. *Placeholders:* the events, chatter,
  people's roles and the rules files' words (`city.json`, `ferrstad.json`, `reputation.json`, `jobs.json` in
  `content/rules/`) are listed in `docs/placeholders.md`, the owner's own lines among them, edited; in
  `PLACEHOLDER_UI` (`src/strings.js`), Phase 10's log lines, the Reputation tab's words and a step crossed (8.39:
  `journal.tab.*`, `reputation.none`, `log.standing`), the log's "You land …" (8.30: `log.event-landed`), the
  two lines for spots out of the demo (8.26: `error.notInDemo`, `map.notInDemo`), and the Tinker's trade window
  and log lines (8.47: `tinker.*`, `log.scrap-in`, `log.scrap-bought`, `log.mystery`, `log.mystery-credit`); his event
  (`tinker`) and the innkeeper's words about him (`the-inn`) are in `docs/placeholders.md`.
- [ ] **CR-16** Stew buffs and potions (R19.4): every fish's stew buff was set by rule (D127), the potions' by the
  plants' rarity; the owner's own, fish by fish, where they matter. Since 8.32 (D255) also each stew ingredient's
  effect, set by its kind (`kinds` in `content/rules/stew.json`), and the pot's lists and words (`content/rules/pantry.json`,
  the stew's lines in `src/strings.js`). *Listed in `docs/placeholders.md`.*
- [ ] **CR-25** The stew's pot and the inn jobs (8.37, D258). The pot's picture in the stew window, from the owner's
  photo of the perfect pot (thick grated carrot and cabbage over browned balls, little broth showing). *Placeholders:*
  the picture drawn as code (`src/ui/pot-picture.js`: an iron rim, a flat broth, 2-pixel flecks, 5-pixel balls, its
  size and scale `POT_SIZE`, `POT_SCALE`), its colours (`picture` and each kind's `colour` in `content/rules/stew.json`,
  the ingredients' own in `pantry.json`), the jobs window's and the log's words (`jobs.*`, `log.helped-*`,
  `log.stew-pork` in `src/strings.js`), the window's name "Helping out", the "Help out" choice on the inn's page, and
  each guest group's line about a good stew (`good-stew` in `content/chatter/guest-*.json`). Each job a minigame
  candidate later (the larder as inventory tetris), playing into the same effect (`JOB_EFFECTS`).
- [ ] **CR-17** Swimming fish drawn for swimming (R20.1): each fish its own side view, in its icon's colours, with a
  real swim. *Done as code for all 122 after the owner liked the carp trial (D131); the owner's markup, fish by fish,
  is what's left: `npm run sprite export swim-<fish>`. The stingray (a disc from above) is the roughest.*
- [ ] **CR-26** The bobber close to (17.2, D270; *parked for the 3D game since D271*): the close-up at the water's bobber, at WoW's size on the owner's
  phone (about 32×48 CSS pixels), with its dipped frame, in each bobber item's colours. *Replaces `BOBBER_CLOSE` in
  `src/scene/sprites.js`, the near bobber grown, drawn as code.*
- [ ] **CR-18** The logo (D135). *Replaces the first one in `src/scene/logo.js`: Pixelify Sans cut to pixels, gold
  ROLL, cream "for fishing", the game's d20 as the O.*

## Sound

- [ ] **CR-14** Sounds: water, splash, catch, and whatever else 9.2 plays. *Replaces the sounds made in code.*
