# Roll for Fishing: development plan

What's left to do. Tick boxes as work lands; record decisions in [docs/decisions.md](docs/decisions.md) rather than
silently changing requirements. Within a phase, tasks are listed in the order they should be done; their numbers are
only ids, so a task added later keeps its number wherever it lands. Once a phase is done, its tasks move out of here
into [docs/history.md](docs/history.md), and the owner's answers that shaped them are in the decisions they cite.

**Not here:** what's done (`docs/history.md`), why things are so (`docs/decisions.md`), where a fact came from
(`docs/sources.md`), the owner's loose ideas (`docs/ideas.md`).

**Two tracks (D105).** The plan is split in two: **development**, which builds the requirements and the owner's ideas,
and **creative work**, the art, writing and sound. Development never waits for creative work. Where a task needs a
picture, a name or a text that doesn't exist yet, it is built with a placeholder: squares and triangles, a flat colour,
a plain generic sentence, a stand-in rule. A town of placeholder squares is better than no town. Each placeholder is
listed under the creative task that will replace it, so nothing is forgotten; a placeholder that fits no task gets a
new one.

**Where things stand:** Phases 1 to 7, 10, 12 and 13 are done, with the testers' fixes (T.1–T.4). Phase 14, minigames
from events, has its first three tasks done: fish-swim, the helped fish coming back, and the water devil with
fish-bombs (14.1–14.3, D206–D209). Phase 15, the green sun and the blood moon, is in (D211, D212). Phase 16,
starting stats and the three classes, is planned from the owner's first pass at the numbers (D213–D219), 16.1–16.5 and 16.7–16.12 built (D220–D225). Open next: the rest of the town, supplies, companions, 3D figures and the peoples'
differences (8.3, 8.8, 8.9, 8.14, 8.15), the dice's feel and the installable game (9.5, 9.6), the folklore events and
balance by simulation (11.10, 11.15), the open question Q-40, and the creative track (`CR-n`). What is finished,
task by task and with what was measured, is in [docs/history.md](docs/history.md).

**The owner's questions** are in four places: [docs/REVIEW.md](docs/REVIEW.md) (Claude's guesses, for the owner to
check), [docs/ui.md](docs/ui.md) (a finding on the UI's style), [docs/dialogue.md](docs/dialogue.md) (where dialogue
should live, 8.16) and [docs/tech-stack.md](docs/tech-stack.md) (whether the stack keeps up, 8.24). Beyond them, the
open tasks below and the ideas under [From our talks](#from-our-talks-not-yet-planned) are the owner's to pick from.

## Where things are

| Cited as | What | Where |
|---|---|---|
| `D1`… | Decisions and their reasons | [docs/decisions.md](docs/decisions.md) |
| `R1.1`… `§C.1`… | Vision, requirements, catalogues | [docs/spec.md](docs/spec.md) |
| `PORTING-NOTES §n` | What carries over from the prototype, and its lessons | [docs/PORTING-NOTES.md](docs/PORTING-NOTES.md) |
| `0.1`…, `T.n` | Finished phases and tasks, task by task | [docs/history.md](docs/history.md) |
| `Q-n`, `8.x`, `9.x`, `11.x`, `14.x`, `16.x` | Open questions, development still to do | here |
| `CR-n` | Creative work: art, writing, sound | here, [Creative work](#creative-work) |
| | The owner's loose ideas: events, people, the story | [docs/ideas.md](docs/ideas.md), [docs/ideas/items.md](docs/ideas/items.md) |
| | Questions about the town, many still open | [docs/town-questions.md](docs/town-questions.md) |
| | Claude's guesses and calls, for the owner to check | [docs/REVIEW.md](docs/REVIEW.md) |

---

## Open questions

Answered ones move into decisions.md (Q-1 → D9, Q-2 → D10, Q-3 → D19, Q-4 → D20/D21, Q-5 → D11, Q-6 → D22,
Q-7 → D12, Q-8 → D23, Q-9 → D1, Q-10 → D24, Q-11 → D25, Q-12 → D26, Q-13 → D2/D3/D8, Q-14 → "Ideas for later",
Q-15 → D27, Q-16 → D37, Q-17 → D32, Q-18 → D38, Q-19 → D39, Q-20 → D40, Q-21 → D41, Q-24 → D48, Q-25 → D49,
Q-26 → D50, Q-27 → D51, Q-28 → D52, Q-29 → D53, Q-30 → D54, Q-31 → D57, Q-32 → D55, Q-33 → D58, Q-34 → D59,
Q-22 → D61, Q-23 → D62, Q-35 → D64, Q-36 → D65, Q-37 → D66, Q-38 → D79, Q-39 → D70, Q-41 → D167, Q-42 → D166).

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
the stew; Phase 12, the map, the sun and the moon, the sky and its clouds; Phase 13, the owner's answers on REVIEW.md; Phase 14's first three minigames (14.1–14.3); the testers' fixes, T.1–T.4. The done tasks of the phases below are there too.

## Phase 8: World and town

Done: 8.2, 8.4–8.7, 8.13 (faces and names from parts, D187, D188); and **8.1**, the spots learned and travelled to (D101, D109), with the owner's map (D161) in place
of the planned placeholder shapes; the town, the inn, barter, the stew and the Alchemist came with Phase 10 (D123). The rest, each in history.md:

- [x] **8.12** The junk collector, a meter event at three spots with `needs: no-timer` and a rolled wait; her tales at random, and she only asks for junk when there is none (D200, D204).
- [x] **8.16** Dialogue apart from events, a finding: [docs/dialogue.md](docs/dialogue.md), with the owner's questions at its end.
- [x] **8.17** The engine the bird, the prisoner and the bog needed: `roll:`, timers, `lose:` by share and rarity, loot tables, places that come and go, gear that rolls (D192, D193).
- [x] **8.18** The mechanical bird, the escaped prisoner and the body in the bog, with the elven cogwheel and ten pieces of goblin gear, all placeholders (D193).
- [x] **8.19** Hotspots in a view, the inn drawn inside and the event die (D194, D195).
- [x] **8.20** The Guild comes calling, and the sewers: a new timer form, hotspots at a fishing spot, a painting of the sewers (D198, D204, D208).
- [x] **8.21** The owner's answers on 8.19: the inn's stairs, a silent fence, a drawn d6, a hidden place sends the player back where they came from (D196, D204).
- [x] **8.22** The owner's answers on 8.18 and 8.21: the bird after the first epic fish, orders that count up and are handed in with `tally`, the bog's win by class (D197, D204).
- [x] **8.23** Chatter, short lines floating over people and class fish (D199).
- [x] **8.24** Will the tech stack keep up? A finding: [docs/tech-stack.md](docs/tech-stack.md), with the owner's questions at its end.
- [x] **8.25** Chatter that calls the player, quiet once the speaker is tapped (D201).

- [ ] **8.3** The rest of the town (R11.5, R10.4). Squares and triangles and plain lines until CR-5 and CR-13.
  - [ ] The scrap dealer (a codename, D180), who deals in equipment: unwanted gear traded for something they have,
    and equipment crafted from parts the player fishes up. Crafting is new to the engine: what the parts are, where
    they are found and what each recipe makes are questions for the owner before it starts.
  - [ ] The inn's upgrades (R10.4): how they come and what each level changes (town question 13).
  - [ ] Bought knowledge, R4.5's tip at the inn: what it costs and what it reveals (town question 14).
- [ ] **8.8** Raid supply orders in town: 10, 25 or 40 of one fish over several hand-ins, the progress shown,
  consumables and gear as the reward (7.7 and 7.8 are built; town questions 26–29).
- [ ] **8.9** Companions at the fishing spot: the cat, once it trusts the player (`docs/ideas.md`, town questions
  30–32). A placeholder cat until CR-5.
- [ ] **8.14** Town figures from a 3D stand-in (D187): a page in this repo (as `editor.html` is; three.js as an ES
  module, no build step) where a scene's painting sits behind a few boxes and sliders move the camera (height, angle,
  lens) and the light until the boxes sit on the painted floor, bar and table; blocky figures posed there with short
  idle loops (stirring, wiping a tankard, lifting a mug); renders at the scene's size, unsmoothed, flat-shaded,
  outlined and snapped to the palette, one layer at a time from the same pose, exported for `npm run sprite import`.
  Free CC0 animated low-poly characters (Quaternius, for one) may stand in for hand-built figures once their licence is
  checked, credited in `assets/CREDITS.md`. Needs a painted interior to fit to; until then, the inn's placeholder.
- [ ] **8.15** The peoples in play (D188): what being a dwarf, a human or an orc changes for the player beyond looks,
  and `{race}` in events (`docs/events.md`), so an event can name the player's people or branch on it. Questions for
  the owner before it starts: which differences (stats, perks, prices, how townsfolk greet them), and how big.

## Phase 9: Balance and finish

Done: 9.1–9.4, 9.7.

- [ ] **9.6** The dice's feel (D99): timing, where they land, the floating total. The ivory colour is settled, and
  13.7 settled what waits for the dice, a natural 20's colours and the dive's dice (D202).
- [ ] **9.5** Installable and offline: web app manifest and service worker (R9.8, D55).

## Phase 11: What the real species do

Done: 11.1–11.9, 11.11–11.14 (D138–D141, D146–D157).

- [ ] **11.10** Folklore events: the carp leaping the dragon gate, the catfish that shakes the earth, the archerfish
  spitting insects off leaves. Writing work, so placeholders until the creative track. *The owner (2026-11-15):* to
  be used when Legendary fish are worked on, somewhere down the line.
- [ ] **11.15** Balance by simulation (the owner, 2026-11-15; Review 3's numbers are in history.md and D153): how
  strongly preferences, spawning, plants and now the moon (D168) stack (up to ×96 at Review 3, one fish up to 90% of a
  spot's bites); a new bed of plants rolled now and then; seasons that turn gradually instead of in a step. The
  mechanics exist and are knobs in `content/rules/`; the numbers wait for the simulations.

## Phase 14: Minigames

Small games an event can switch to, the player not knowing one is coming (the owner, 2026-12-04). The dive (D128)
is the model: its own view, everything rolled when it starts, a reload ends it. The owner's shape: usually a meter
event, a little flavour for what's going on, and a choice whose words don't say a game follows ("Help the fish").
A minigame may be **drawn on the scene** (over the water, the spot still showing) **or be a new scene entirely**, as
fish-swim is. A new one: its name in `MINIGAMES`, what it rolls in `rollMinigame` and its rules in
`src/engine/minigames.js`, its drawing in `src/scene/minigames.js`, its frame and input in `src/main.js`
(`updateMinigame`, `kickMinigame`), its word in `docs/events.md`.

Done: 14.1, the fish that can't swim, `play:` and `catch:` (D206); 14.2, the helped fish comes back, `pool:`,
`trigger: catch` and `release:` (D207); 14.3, the water devil, `play: fish-bombs` drawn over the spot, and
`lose: 1d6 fish` (D209), with its testbed on the art sheet. The numbers are the `@knob` object `FISH_BOMBS` in
`src/engine/minigames.js`; the event and the item are placeholders (CR-10, CR-21).


## Phase 15: The green sun and the blood moon in the game

Both skies were on the art sheet only (D174, D175); this brings them into the game with what they do to the fishing.
Done (D211): the rules in `content/rules/omens.json`, the rolls in `src/engine/omens.js`; what happened in
`docs/history.md`.
The owner's notes are in `docs/ideas.md` ("The green sun in the game", "The blood moon in the game"), the odds in
`docs/sources.md`. **Later, not here:** the harvest, the dwarves' winter crafts, the Wildlands' war, the monsters'
events, and plants growing beyond the catches; they wait for the systems they act on. The game does remember the
year each came, so events can test it ("since the green sun, X happens at Y").

- [x] **15.1 The green sun.** At sunrise on a summer day with clouds and rain at 0, a d20 with disadvantage: 17 or
  more brings a green sun, at most once a year (about one year in 3). It lasts the whole day, sunrise to sunset
  (the owner, 2026-12-06), and **the whole day has no cloud or rain: full sun all day** (the
  owner, 2026-12-06), so the weather is held clear while it lasts. While it lasts, at a spot with plants: fish find
  −10 (a placeholder), and everything caught that isn't a fish is one of the spot's plants; a spot without them is
  as ever. Its line in the log, in green: "Nature calls for growth! The green sun rises!" Its look is D175's, set by the game instead of the art sheet's
  Weather list. The rolls draw from their own stream (a new `SAVE_VERSION` and a migration, D53).
- [x] **15.2 The blood moon.** At each autumn full moon a d20: a 20 brings a blood moon (about one year in 10). It
  lasts **one night**, sunset to sunrise. While it lasts, the predators in every pool eat whenever there is prey,
  until there is none, growing a size band a meal (as they now do any night, D212). Its line in the log, in red: "The
  blood moon rises." Its look is D174's. A full moon whose full phase overlaps autumn at all counts, even one
  peaking just outside it (the owner, 2026-12-06).

## Phase 16: Starting stats and the three classes

The owner's first pass at the fishing numbers (2026-12-07, D213). Rolling a character had no guard on the totals,
so rerolling until the numbers were high paid off, and the gap between the lowest and highest rolls was too wide to
leave room for levels, buffs and items. The classes stay as the owner meant them: **the Fighter lands fish more
easily, the Wizard gets more bites, the Rogue finds more of what isn't a fish** (white items, ingredients, quest
progress) and levels slower for it, catching up through the alchemist's buffs. The measurements behind every
number here are in D213; `npm run sim -- stats=S,F,L` replays them. In the order to do them:

- [x] **16.1 Every stat point is worth 5%.** Fish Find moves to Fishing Skill's scale: the bite becomes **d20 + Fish
  Find ≥ 11** (50% at 0, as now) in place of d100 + Fish Find ≥ 50, and the depth bonuses with it (D137, D148).
  Every Fish Find bonus in `content/` is divided by 5 and rounded, a small one to at least ±1 (most +3 to +12 become
  +1 or +2; the green sun's −10 becomes −2); `biteCertain` stays as it is. The locations' `biteThreshold` becomes
  a d20 number. *Built (D220): goblin gear's d6 of Fish Find a d2; the classes' Fish Find ranges a fifth until 16.3.*
- [x] **16.2 Loot Find in place of Treasure Find as the third stat.** A point of Loot Find gives +5 Stuff Find and +1
  Treasure Find; Treasure Find and Stuff Find stay as game values for items and perks to add to. The Rogue's
  placeholder +10 Stuff Find (`content/classes/rogue-fisher.json`) goes. Treasure stays rare: the spot's treasures
  are unique (R8.10), so a bonus to them only finds the same ones sooner. R6.1 and the class descriptions change
  with it. *Built (D220): `LOOT_FIND` in `src/engine/values.js`; save version 35 renames the stat and divides Fish
  Find; the classes' Loot Find ranges are their old Treasure Find's until 16.3.*
- [x] **16.3 A fixed total, rolled.** Each class starts with **2 in its own stat** (Fighter Skill, Wizard Fish Find,
  Rogue Loot Find) **and 2 more points**, each given to one of the three stats at random: a new die function in
  `src/dice.js` (D5). Rerolls stay unlimited (D63); they change the character's shape, not its power. The class
  files' `stats` ranges become the class's own stat and the rolled points. A save from before gets a new split from
  a stream derived in its migration (D53), so an old Wizard with Fish Find 10 isn't worth 50 points of bites.
  *Built (D221): a d3 a point (`roll3`); the class files hold `own`, `points` and `rolled`; save version 36 rolls the
  split again from a one-off `restat` stream; the sim's `stats=max` is 4 in the own stat, `min` 2 with 1 and 1.*
- [x] **16.4 Fish one point easier, worth as much XP.** Every fish's difficulty −1, so a starting Skill of 0 loses
  about half its fights and a Fighter about a quarter. A fish's XP is its difficulty today (`src/engine/fish.js`,
  `xp = difficulty + fishXp`), so the two come apart here, and the XP stays where it was. *Built (D221): XP is the
  difficulty + 1 (`XP_OVER_DIFFICULTY`) + `fishXp`; save version 36 makes the fish waiting in the pools a point
  easier too.*
- [x] **16.5 The Rogue's XP for white items.** Built into the class from level 1, not a perk (D214): each white
  item the Rogue finds gives **XP equal to half its level, rounded up**, however it was found (a cast, Gut, Greedy Fish, Polish).
  A class effect, as the Rogue's showmanship is, with the class page saying so. Treasure and other items give no
  XP (every `xp` in `content/items/` is 0, though R6.2 says treasure gives XP: R6.2 is brought in line here).
  *Built (D222): `whiteItemXp`, a game value in percent of the level (the Rogue's class file adds 50), given in
  `takeItem` for every item found, a new character counted as level 1; the log adds "+N XP." to the find; the sim
  reports how much of the XP came from white items.*
- [x] **16.7 The Rogue's perks turn to white items** (D214). Treasure, the gear fished up, stays rare; the Rogue's
  perks work on everything that isn't junk. **Fence:** a white find offers two white items to choose from, as a
  treasure offers two treasures; never a treasure beside a white one (`pickTreasure`'s `alt` in
  `src/engine/game.js`, and the stuff branch of `rollLoot`). **Polish:** the next junk becomes a white item from the
  spot's list instead of treasure (`junkToTreasure`); treasure comes only from the ordinary treasure roll, as on any
  cast. **Gut** already rolls the swallowed find as a cast without a fish, white items included; only its text,
  "junk or treasure", changes. The three descriptions are rewritten (CR-12); the event names and `polished` follow.
  *Built (D222): `pickTwo` draws Fence's second from the first's table; the values are `findChoice` and
  `junkToWhite`, the state's `pendingFind` (save version 37), `chooseFind`; `polished` keeps its name.*
- [x] **16.8 Perks from the old numbers** (D215). **Magpie Eye** becomes **+1 Loot Find** (it was +5 Treasure
  Find, which doubled the treasure chance a pick, and is repeatable). **Fish Sense** becomes +1 Fish Find with 16.1,
  the same odds as now. **Battle Focus** keeps +level to Skill, on a **fixed 13-cast cooldown**; **Full Force** on a
  **fixed 10** (both were 10 − level, so from level 9 Battle Focus was a permanent +9 Skill). Nothing else uses
  `minusLevel`: it goes, with its string (`perk.cooldownMinusLevel`) and its schema field. The texts change with
  the numbers (CR-12). *Built (D223): Magpie Eye adds `lootFind`; the two Fighter actives' descriptions never named
  a number, so only Magpie Eye's text changed.*
- [x] **16.9 Gut and Bend Reality after a full bucket** (D215). A fish caught with the bucket full waits for the
  keep-or-release choice, and an ability it lights (`light` in `src/engine/game.js`, `LIGHTS`) is dropped because
  the choice is waiting. It lights once the choice is made, on the fish if it was kept. The sim's player **keeps
  every catch** (D219): its bucket is emptied whenever it fills, as a trip to town or the stew would, and nothing
  goes back to the pool (in `tools/sim.mjs`'s `settle`, in place of letting the new fish go). So Gut and Bend
  Reality are measured as a player would use them (a simulated Rogue used Gut about 6 times a game), and the sim no
  longer farms its pool (D219). *Built (D223): the ability stays in `state.lit` while the choice waits, and
  `releaseFish` lights it or puts it out; no save change.*
- [x] **16.10 Ever-Summoning makes Summon Fish last 3 casts** (D216). The passive no longer summons by itself every
  other cast (`summoned` in `castLine`, `src/engine/game.js`): with it, Summon Fish makes the **next 3 casts** bite
  for certain, and its 10-cast cooldown starts **after the third**. Its text says so (CR-12). *Built (D223): the
  buff holds 3 attempts (`EVER_SUMMONED`) and the cooldown is 13 from the first, so 3 certain bites in 13 casts (the
  stand-in sim's was 12); no save change.*
- [x] **16.11 Look Underwater: the better the Wizard knows a fish, the better it fights it** (D217). On the fishing
  roll against a fish from the pool, by that fish's looks (`lookStage`, `src/engine/pool.js`): its shadow **+1
  Fishing Skill**, its colours **+2**, its name **+3**, shown on the roll as its own line. Fish that never were in
  the pool (passers-by from the spot's table, rift fish) get nothing; a fish keeps its looks when it gets away (Recall
  brings it back known) and when it grows from eating (D212). A **class fish** looked at gives the full +3: the
  state remembers that it was looked at, as a pool fish's `looks` do. **The Wizard's level 3 becomes Recall or Look
  Underwater**, two actives. **Rift Fishing** loses its level and so joins the universal perks a Wizard is offered
  (D139), and a Wizard's **level 4 always offers it**, beside one perk drawn as usual (`offers`, `src/engine/perks.js`);
  one not taken can still be drawn at 6 and 8. A saved Wizard keeps the perks it has. The text, a placeholder, says the bonus (CR-12).
  *Built (D224): `lookSkill` in the pool's rules, a `look-underwater` term on the roll; a class fish's record is
  marked `looked` (no save version); Rift Fishing's `offeredAt: 4`; `offers` no longer offers a class perk held,
  which 16.12 needs for Overwhelm; the sim reports fights against a fish looked at.*
- [x] **16.12 Jump In as first meant; the dive at level 5** (D218). **Jump In** (Fighter, level 1, lit when a fish
  gets away): the fish that got away goes into the bucket, no roll, as its text has always said; its cooldown stays
  10 casts. **What the player sees** (the owner, 2026-12-07): the scene goes under the water as for the dive, the
  spot's pool swimming; four red indicator pieces, in the manner of Half-Life's damage indicators, fly in from the
  four screen edges, overshoot a touch and snap into a cross around the fish that got away, a comedy "target
  acquired", and stay locked on it as it swims. One click inside the cross puts it in the bucket and brings the
  player back to the shore. No timer, no dice, nothing told about the fish; the other fish swim but can't be
  clicked. The pieces are drawn in code until CR-22.
  **The dive** (R20.3, D128), which Jump In has been since D128, becomes what a new **level-5 Fighter
  passive** does to it: with it, Jump In takes the Fighter under the water as today. Its name and text are
  placeholders (CR-12). Level 5 offers it or Full Force. **Overwhelm** moves to **level 7**, opposite **Ambidextrous
  Angling** (the owner's name): equipping a second pole, which does nothing yet (marked placeholder; the second pole
  is under From our talks). R6.3 says level 7 gives nothing yet: it does now, for the Fighter. A saved Fighter keeps
  its perks; one that took Overwhelm at level 5 isn't offered it again at 7 (`offers` skips a held class perk, as
  it skips held universal ones).
  *Built (D225): the fish waits in `state.jump` (save version 38) until the click lands it (`landJump`,
  `src/engine/dive.js`), a full bucket asking to keep or let go; a reload lands it. The level-5 passive is
  `deep-dive` (Deep Dive); the target is `src/scene/target.js`, up to 5 of the pool swimming by.*
- [x] **16.13 A fish gives XP only the first time it is caught** (D219). A fish let go (`released`, D203) swims back
  into the pool and grows when it eats (D212); caught again it gave its full XP, more each time it grew. Now a fish
  that was let go gives no XP when caught again (`catchFish`, `src/engine/game.js`); the book still counts the
  catch. A fish that got away and is caught for the first time still gives its XP. The log says why there was none.
  *Built (D226): `catchFish` adds no XP for a fish marked `released`, on every path (a cast, the dive, Jump In; an
  event's catch rolls a new fish); a stew twin of one is a fish of its own and gives its XP; Bend Reality on one
  gives none for the growth. The log leaves the XP out and says why (`log.caught-again`, `log.caughtWeight-again`,
  `log.no-xp-released`, `log.bent-again`). The sim never lets a fish go (D219), so it never meets one: its numbers
  are unchanged by this.*
- [ ] **16.6 Measure it.** `npm run sim` for every class at its best and worst split, to history.md, against the
  numbers D219 measured with all of Phase 16 stood in (`node tools/sim-stand-in.mjs`, run from a checkout of 81c3211 since 16.1 changed the content it rescales, which reproduces them, to tell a
  bug in the build from a rough stand-in; delete it after; D213 and D214's were taken by a sim farming its pool), and with 16.8's perks; watch Overwhelm (advantage on
  every roll, the Fighter's level-5 passive), which the sim always takes and which carries much of the Fighter's lead,
  and the Wizard's bites once Ever-Summoning is 16.10's (they were 75–83% with the old one). The sim also takes whichever universal perk is drawn
  first, and three do nothing in it (Aquarium, Conservationist, Sushi Enjoyer); at the Fighter's level 7 "first" takes
  Ambidextrous Angling (two passives, sorted by id), which does nothing yet, so run `perks=` both ways there; the levelling speed between classes is the number to watch, with the Rogue allowed to be slower.


## From our talks, not yet planned

Ideas the owner and Claude have talked over, written down so they have a place, but not yet a task or an order. A
line becomes a task once the owner picks it and answers its questions.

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

**The sky in the game.** The green sun and the blood moon came into the game in Phase 15 (D211); what's left:
- **The special sky** (D173), the magic of the land: how the game brings it (a weather, an event, a place?), and how
  it looks by day.
- **What the blood moon and the green sun do beyond the fishing** (`docs/ideas.md`, "The blood moon in the game",
  "The green sun in the game"): the harvest, the dwarves' winter crafts, the Wildlands' war, the monsters' events,
  plants growing fast, and events that fire because one came (`omenThisYear` in `src/engine/omens.js` answers
  "this year"; an event word for it is still to make). Each waits for the system it acts on.
- **Clouds lit orange from below at dusk** (left for later in 12.5; the tints do for now).

**A busier town** (`docs/ideas.md`, 2026-11-18 and 2026-11-19):
- **Visitors**, as events like the junk collector: settlers coming with the seasons, the villagers, the dwarven caravan
  twice a year (before winter and after), soldiers, tax collectors, travellers from the Wildlands.
- **Other guests at the stew**: they add their own catch and eat from the pot, so a pot left for days changes while
  the player is away (likely stepped with each part of the day, as the pools are).
- **What goes into the pot** changes with who is in town and the season (the dwarves' goat and mushrooms, the
  villagers' eggs and fowl, fruit and vegetables in season).
- **Delayed effects** such as D165's cooking and morning greeting, taken back by D172 until the town is busier.
- **The well**, fed by the lake: the lake's magic touching the townsfolk, and perhaps a player who stays long enough.
- **Later vendors**, unlocked by events (R11.5, town question 35).

**The story's things** (`docs/ideas.md`, "The story"): elven treasure and ruins under the water, dragon things of fire
and of water, the water that once stopped dragonfire. Items, spots and events; writing under CR-10.

**A treasure pass** (the owner, 2026-11-30): once the town is fuller, go through where every piece of gear comes
from (treasure, vendors, rewards); the adjustable line stays in the common treasure until then.

**The scrap dealer's trinket from the Arcana** (14.3): the Arcana of Fish Explosions, won from the water devil, is
meant to be one of the ingredients the scrap dealer turns into a trinket, once crafting exists (8.3). What the
trinket does, and what else goes into it, are the owner's to say.

**Items** (`docs/ideas/items.md`): twenty picked from a hundred, among them the Lucky d20 bobber, the Fish-scale
compass, Polarised spectacles, the Trophy plaque in the room, the Stopped pocket watch and the Last Bobber. Each
needs a little engine work of its own; none is scheduled.

## Ideas for later

Not scheduled, and with less behind them than the above.

- **A precision timing bar for the cast**: tap a spot, a bar appears with a marker running up and down; the target
  area depends on the rod's quality, the marker's speed on the wind. The scatter (D85) would carry over to it. The
  owner's idea.
- **Consumables as a hand of cards** along the bottom of the screen, to make using them more tempting. A loose idea from
  the owner, not a decision.
- **Full screen, with the UI drawn over the game, as in WoW** (the owner, 2026-11-14): the scene fills the whole
  screen and the panes, the log, the buff bar and the action bar sit on top of it, instead of beside and below it as
  now. Touches the layout (`styles.css`, `fit` in `src/main.js`), the scene's sizing (D10, D93) and every pane. To
  look into later; nothing decided.
- **Catching the same fish again and again**: a hidden event or achievement for catching one released fish several
  times (D60).

## Known gaps

Loose ends, limits and things never seen working, found along the way (D182). Not tasks yet; each wants a word from
the owner or a place in a phase.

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
- **The old schools' code stays (13.16, D203):** the school features are retired and listed nowhere, but the engine
  still handles a feature of kind `school` (its few fish in the pool, `rules/pool.json`'s `school`, the scene's
  milling shadows), and `test/game.test.js` still spawns `roach-school` to test it. Nothing in play brings one up;
  it could go with its tests.
- **A failed load** (the scripts never arrive, say no network for the graphics library) leaves a blank background.
  A line of text could say so.
- **The rivers' unlock order** is still the interim one (D161): the upper river opens with the town, the lower river
  and the mouth are noticed after 20 and 50 casts there.
- **Goblin gear has never been seen in play** (D193): the pieces came with 8.18, but their log lines and tooltip
  lines are only tested, never seen in a browser, nor the rebuilding debuff on the bar (D195), nor the bird on the
  fence or its pop-ups. `npm run sim` never equips a goblin piece. An extra item it
  hauls up doesn't fly to the bags as a catch does.
- **The bird's bag can come up empty** (8.18): goblin gear is unique, and once every piece in the order's table is
  found, `gain: table` finds nothing, and the bag holds nothing. Many years of orders away, but it would want a
  fallback.
- **The bog's town-open flag** is set by nightfall from 8.18 on: an older save that has seen nightfall gets it on the
  next night, so the bog waits a day longer there.
- **Point and click on a phone** (D194): the hotspots and the inn's inside have only been tapped in headless
  Chromium; nothing marks a hotspot on touch, where there is no hand cursor, and there is no way to reach one from
  the keyboard. The event die has only been seen with a made-up event at desktop size, never a natural 20, a miss
  or reduced motion in a browser; it is drawn at about two CSS pixels a pixel, whatever the scene's scale.
- **The Guild and the sewers** (8.20) have been played only in tests and one headless check from the bench: the man
  in the shade at night on the street has never been seen in a browser, nor a return in a later half of the year. The
  sewers' pool and its endangered eel have never been fished there; `npm run sim` never goes down.
  The sewers have no sky, so the HUD's time and weather go on as above ground while the scene stays lamp-lit.
- **Fog doesn't dim the moonlight** (`src/engine/moon.js` reads only the clouds).
- **From Review 3, small rules meeting oddly:** a second twin is lost without a word when the bucket is full; a
  predator can eat an endangered fish or a class fish in the tank; a Conservationist can let the same fish go,
  Recall it and let it go again, counting each time; a pool fish struck at in a dive and missed is still "new".
- **The tank's hiding zone** (80 by 36) covers most of the glass (96 by 66), so small fish beside a pike flee about a
  third of the time. (Hiding now goes by the actual fish, as meals do, since 13.14.)
- **The swamp's picture under the water is one all year:** no sinking leaves in autumn, no darker winter.
- **The reedy shore's winter grass** sweeps through the lower reeds and may be too much next to the photo's dark
  mass; never judged.
- **The fallback font** is still `ui-monospace, monospace` (`styles.css`) if Google Fonts doesn't load; with
  Alegreya Sans the default, a plain sans-serif may be the better stand-in.
- **Only fish show their icon in a tooltip** (D119); items could too, the same way (`icon` in `tipFor`,
  `src/ui/links.js`).
- **The buff bar's squares** aren't drawn at the scene's pixel scale (D71).
- **A Tiny fish goes on the hook from a button** under the bucket's grid (5.8), since the bucket and the character
  pane don't show together on a phone; WoW would right-click it.
- **The content editor** (7.5) doesn't check what it saves (`npm run content` does), and nothing stops two windows
  saving the same file. Firefox and Safari can't open a folder.

---

# Creative work

Art, writing and sound: the owner's to lead, with Claude drawing and drafting under D90 and D97. Nothing in the
development track waits for these (D105). Each task lists the placeholders it replaces; when development leaves a new
placeholder, it's added here.

## Art

- [ ] **CR-1** The spots painted from the owner's photos (D97, D100; was 8.10), working from the pond trial on the art
  sheet (`src/scene/pond.js`): a version per season for each of the nine spots, and the Mage Tower's pool. *Replaces
  4.2's placeholder looks (each spot's `look` in `content/locations/`).* Painted so far: still water (the pond, D115,
  D116; autumn and summer) and the reedy shore (D117, D118; all four seasons). The swamp (D158; all four seasons,
  from the photos in `docs/design/swamp/`), waiting on the owner's final pass, with the first picture under the
  water (D159); the pond's and the reedy shore's are still to do. Spots painted from now on are painted without a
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
  in from the snout) and some look comedic or out of place; the weak icons on `docs/design/fish-image-hunt.md`; and
  the four with no icon yet: Mainland eel, golomyanka, Grasslands silverside, Wildlands pejerrey.
- [ ] **CR-4** Item icons, and the items' names and texts: the placeholder items and rods (5.3, 5.7), the bait items
  (D101) and Small fish (5.8), the Alchemist's potions and ingredients (8.6), the set pieces (8.7). *From Phase 10:
  the ten potions, the eight plants (the owner's names, Claude's flavour), the Shiny pebble, Alchemist's vial, Shiny
  fish scales, Mysterious resin and the Old torn doll, all on default icons. From Phase 11: the Warm woolen hat,
  Heavyweight heavy weights, the Paralysing rod and the Adjustable line.*
- [ ] **CR-5** The town and its people (8.3, 8.6, 8.9): the inn, the scrap dealer, the Alchemist, the cat, and the
  portraits. *Replaces the squares and triangles: the town's buildings, the room and the aquarium, the dive's water
  (`src/scene/views.js`), and the dive's dice as labels; the hotspots' shapes (8.19, D194: the street's fence; the
  inn's inside, its walls, door, stairs (8.21), hearth, fire, bar, table and the innkeeper as a figure, in `content/locations/town.json`;
  the mechanical bird on the fence, a brass ellipse, 8.18; the Guild's man in the shade outside the inn, a dark
  figure on a dark patch, 8.20). The sewers' painting (8.20, `src/scene/sewers.js`): the brick wall, pillars,
  arched outflow, dripping pipe, lamp, cobbled ledge and brown water in flat shapes after the owner's reference
  (`docs/design/sewers/reference-sewers.jpg`), with the ladder and the Guild's man as hotspots
  (`content/locations/sewers.json`). The Elven cogwheel, the Guild pouch, the goblin gear and the Guild token are on
  default icons, and the Sewer ratfish swims in a bullhead's shape in sewer browns, with no icon (8.20).* The interiors are painted from photos like the spots;
  the owner looks for interior photos with simple, consistent perspective, so the 3D figures of 8.14 fit them
  (D187). The people in them are drawn over 8.14's renders, their scale found by trial.
- [ ] **CR-6** Event pictures (D142): 64×64 icons, `event/<name>`, in the round portrait beside the event's title,
  made from photos like the item icons. An event names its own with `art:`. *Replaces the default, an old scroll
  (`event/scroll`), that every event shows until it has its own; the scroll itself is a first draft for the owner's
  markup.*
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
  drawing planned until the owner answers ui.md's question 2. *Placeholders:* the reading window (13.8, D202;
  `#book` in `index.html`, `.book` in `styles.css`), WoW's book frame as a flat parchment page (`#ead9ae`, a
  `#a8875a` edge) in the dialogs' plain frame, with text buttons for Prev and Next where WoW has arrows.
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

- [ ] **CR-22** Jump In's target indicators (16.12, D218). The owner's reference: four red pieces, each a trapezoid
  glowing red at its inner edge and fading to black, one for each side (top, bottom, left, right), as Half-Life's
  damage indicators; the picture is `docs/design/refs/jump-in-target.webp` (local only). *Placeholder (16.12, D225):*
  the four pieces drawn in code from that description (`WEDGE` and `SHADES` in `src/scene/target.js`), a trapezoid
  15×5 in five shades from black to red; how they fly in (`TARGET_*`).

## Writing

- [ ] **CR-10** Events: at least 200 meter events in the end (D205), starting with about ten more after the frog, the real quest chain (in place of 7.4's placeholder), the set
  pages (8.7), and the story (`docs/ideas.md`), with the town's visitors when they come. *From 8.18: the
  bird's events (`mechanical-bird`, `mechanical-bird-again`, `bird-returns`, `the-bird`), the prisoner's
  (`escaped-prisoner`, `prisoner-guard`, `the-marked-stone`) and the bog's (`body-in-the-bog`), from the owner's notes,
  edited; the Elven cogwheel and the Guild pouch; the ten goblin pieces (`goblin-*`), their names, flavour and
  numbers, and their three loot tables; the Singed hat debuff.
  Also the rebuilding debuff's words (`content/buffs/rebuilding.json`) and the log lines for a piece rebuilding and a
  place that hides (`PLACEHOLDER_UI`), 8.19, both reworded in 8.21; the fence's look (`content/events/fence.md`) is
  retired (8.21). From 8.22: the bird's tally line and hand-in, the bog's three wins by class, and the stairs' line
  before the room is the player's (`inn-stairs`, retired in 13.20). From 8.20: the Guild's events (`guild-man`,
  `guild-man-back`, `guild-offer`, `guild-rats`, `sewer-ladder`), the night's line kept out of the sewers (`nightfall`), the Sewer ratfish (name, taste line, numbers), the Guild token (name, flavour), and the
  sewers' names (`the City's sewers`, `the outflow`).* *From 14.3: the water devil's event (`water-devil`), all of
  it, his first words and his return's, the win (he tastes his own medicine) and the loss, and the Arcana of Fish
  Explosions' flavour.* *From 14.1 and 14.2: the fish that can't swim's events (`fish-cant-swim` and `swimmer-caught`), all their text, the pumpkinseed's words and the helped fish's later plea; and the hint "Tap to swim" (`minigame.fish-swim.hint` in `src/strings.js`, `PLACEHOLDER_UI`).*
- [ ] **CR-12** Names: the spots (placeholder names since D101), the "Greedy" and "Bent" marks on fish (D106), and the
  perks' names and texts (all Claude's). *From 16.5 and 16.7: Fence's, Polish's and Gut's descriptions, and the
  log's and dialog's words for two finds, Polish and the white item's XP (`log.found-choice`, `log.gutted-choice`,
  `log.polished`, `log.found-xp`, `log.item-xp`, `find.title`, `value.whiteItemXp` in `PLACEHOLDER_UI`).* *From 16.8
  and 16.10: Magpie Eye's and Ever-Summoning's descriptions.* *From 16.11: Look Underwater's description, which
  now names its bonus.* *From 16.12: Deep Dive's name and description, Ambidextrous Angling's description, and Jump
  In's log lines (`log.jump-started`, `log.jump-caught`, `log.jump-ended` in `PLACEHOLDER_UI`).* *From 16.13: the log's words for a
  fish caught again after being let go (`log.caught-again`, `log.caughtWeight-again`, `log.no-xp-released`,
  `log.bent-again` in `PLACEHOLDER_UI`).* *From Phase 11: the Conservationist's and Look
  Underwater's descriptions, the Queasy debuff, the fight styles' journal and manoeuvre lines
  (`content/rules/fight-styles.json`), and six placeholder taste lines (`docs/placeholders.md` lists them).*
- [ ] **CR-13** What the town's people say: the inn, the scrap dealer, the junk collector, the Alchemist, the raid
  orders (8.3, 8.6, 8.8, 8.12).
  *From Phase 10: Claude's events (`welcome`, `nightfall`, `innkeeper-first`, `the-inn`, `your-room`, `alchemist`,
  `swamp-ghost`, all `placeholder: true`) and the new log lines (`PLACEHOLDER_UI` in `src/strings.js`); the
  innkeeper's first words are the owner's, edited.* *From 8.23: the chatter's placeholder lines
  (`content/chatter/`; `docs/placeholders.md` lists them): the bird's, the Guild's man's in the sewers, the
  innkeeper's, and every line of the five class fish (`champion-*.json`).* *From 8.12: the junk collector's event
  (`content/events/junk-collector.md`): her greetings past the owner's first words, her line when the bags hold no
  junk (13.22), and her ten tales about the lake and the line after the last, which tell `docs/ideas.md`'s story a
  piece at a time; her trade table (`content/tables/junk-collector.json`).* *From 13.12: the scholar at the inn: his event's
  words (`content/events/the-scholar.md`) and his chatter (`content/chatter/scholar.json`), calls and life lines.*
- [ ] **CR-16** Stew buffs and potions (R19.4): every fish's stew buff was set by rule (D127), the potions' by the
  plants' rarity; the owner's own, fish by fish, where they matter. *Listed in `docs/placeholders.md`.*
- [ ] **CR-17** Swimming fish drawn for swimming (R20.1): each fish its own side view, in its icon's colours, with a
  real swim. *Done as code for all 122 after the owner liked the carp trial (D131); the owner's markup, fish by fish,
  is what's left: `npm run sprite export swim-<fish>`. The stingray (a disc from above) is the roughest.*
- [ ] **CR-18** The logo (D135). *Replaces the first one in `src/scene/logo.js`: Pixelify Sans cut to pixels, gold
  ROLL, cream "for fishing", the game's d20 as the O.*

## Sound

- [ ] **CR-14** Sounds: water, splash, catch, and whatever else 9.2 plays. *Replaces the sounds made in code.*
