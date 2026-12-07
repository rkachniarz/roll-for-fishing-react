# Roll for Fishing: design and requirements

What the game is meant to be: the vision, the requirements (`R1`–`R21`) and the catalogues. Code cites these by number
(`R2.3`, `§C.2`). The reasons behind them are in [decisions.md](decisions.md); work still to do is in
[DEV_PLAN.md](../DEV_PLAN.md). A requirement changes by recording a decision first, then editing it here.

**Not here:** reasons (`docs/decisions.md`), tasks (`DEV_PLAN.md`), how sure a fact is (`docs/sources.md`).

Sources: [OLD-CONCEPT.md](../OLD-CONCEPT.md), the design notes and data in the React prototype (tag `legacy-prototype`,
see [PORTING-NOTES.md](PORTING-NOTES.md)), and the decisions taken since.

Requirements marked *(open: Q-n)* depend on an open question in DEV_PLAN.md; the text there is the current proposal.

---

## 1. Vision

A tribute to World of Warcraft fishing, crossed with tabletop dice. You stand on the shore, cast, watch the bobber, and
strike when it splashes. **Timing earns you the roll; the dice decide the catch.** Around that small loop sit the things
that make it last: a character class with fishing abilities, items that always cost something for what they give, events
with choices, places to discover, weather and seasons, and records to beat.

Most of the dice are hidden at first. The d20 you roll to land a fish is always shown; the rest (is anything biting, which
fish, how big, what else is down there) are revealed as you level up, learn and find the right gear.

It's a small game for a small audience, played in short sessions on a phone or a desktop browser, and you can leave at any
moment without losing anything.

The UI follows World of Warcraft's wherever the design leaves a gap. Where it isn't clear how WoW does something, the owner
decides. *(D29)*

---

## 2. Requirements

### R1: Sessions and saving

- **R1.1** The game can be left at any time and resumed with nothing lost. Game time is frozen unless a cast is in
  progress, or an event's choice waits or sleeps (R17.2).
- **R1.2** Progress is saved after every resolved cast, and on any other change of state (equipping an item, an event
  choice).
- **R1.3** A save holds the whole game state and a version number. Loading an older save migrates it. Saves keep
  working as content is added and changed (R15.4). *(D13, D44)*
- **R1.4** There is always a way to start a new game, with a confirmation step.
- **R1.7** Three save slots, chosen on the title screen: New game or Load game, each listing the slots with who is in
  them. Starting in a taken slot asks first. *(D80)*
- **R1.5** Leaving or reloading during a cast voids that cast: no time passes and no roll is made. Buffs that last "the
  next n casts" spend a charge when the line goes out, so a voided cast still uses one up. *(D22)*
- **R1.6** A save holds the position of every random stream, so a reload continues the same dice. *(D53)*

### R2: The cast

- **R2.1** The player casts by tapping (or clicking) the water; the bobber lands near where they tapped, kept within the
  open water. How far off it may land is set by the rod's accuracy (R13.2). A key (Space or Enter) casts to a random
  spot. *(D18, D34)*
- **R2.2** After the cast, a fish bites after a random delay. The bite is shown as a splash: the bobber is pulled under,
  with spray and ripples.
- **R2.3** The player strikes by tapping anywhere on the scene, clicking, or pressing the key. Reaction time, from the
  splash appearing on screen to the strike, modifies the fishing roll: **fast +1, ok +0, bad −1**. *(D11)*
- **R2.4** No strike within **3 seconds** of the splash: whatever was on the line is gone, and no roll is made. The cast
  ends as resolved; then nothing happens to the bobber for 5 seconds, after which the line counts as freshly cast, a
  new cast with new dice. A tap during those 5 seconds pulls the line out (R2.5). A second miss in a row reels the line
  in. *(D64)*
- **R2.5** A strike before any bite pulls the line out: the cast ends with nothing, and no game time passes. *(D15,
  D85)*
- **R2.6** A successful strike leads to the fishing roll: d20 + skill + modifiers against the fish's difficulty. A natural
  20 lands the fish unless the fish's own hidden d20 is a 20 too; then the totals decide. A perk can make 19 a crit as
  well (D96). This roll is always shown to the player (R5).
- **R2.7** Reaction windows, bite delays and the 3-second limit are game values that items, perks and abilities can change.
- **R2.8** Every cast ends in a splash, whatever is on the line: junk and treasure bite too. Only a fish fights back
  (the d20, R2.6); anything else is landed by any strike in time. A "nothing" result is reported as an empty hook. No animation shows a fish or item being reeled in.
  *(D64, D69)*

### R3: What is on the line

The rolls behind a cast, in order. All are seeded (R9.1) and, at first, hidden (R5). They are made when the line goes
out; the splash only reveals the result. *(D63)*

- **R3.1** **Bite or not:** whether a fish takes the bait at all: a d20 plus Fish Find (base plus modifiers) against the
  location's threshold, 11 for even odds, each point 5% more. With no bite, the cast still resolves, via the non-fish
  table (R3.4). *(D20, D213)*
- **R3.2** **Which fish:** a weighted pick from the location and spot tables, each fish likelier when the time of day,
  the weather, the season and the bait suit it (§C.4, D101); then by depth (D137, D148), spawning (D149) and plants
  (D150).
- **R3.3** **Size:** a size band (Tiny, Small, Medium, Large, Gigantic, Humongous), then a size in centimetres within that
  band's slice of the species' range. Bigger bands are harder to land. A fish is worth its difficulty + 1 in XP
  (D221): fish were made a point easier and kept their XP (D213).
- **R3.4** **Something else:** when no fish is found, a roll on the location's non-fish table: nothing, trash, a quest item,
  a collectible, or treasure. Treasure Find and Stuff Find (base plus modifiers, both fed by Loot Find, R6.1) raise the
  better outcomes. *(D20; now treasure, then stuff, then junk, R19.1, D125, D213)*
- **R3.5** **The fish's resistance:** the fish's own d20 (with its own advantage or disadvantage) is added to its
  difficulty.
- **R3.6** A fish that gets away can be met again later, marked as "seen before", and the catch record remembers how many
  tries it took. A released fish (R8.3) joins the same pool; caught again, it counts as a new catch for the book, but gives no XP (R6.2). *(D59, D60, D219)*
  The pool is what lives at the spot: stocked with 2d6+3 fish the first time it is looked at, topped up by the day,
  rolled anew each season and when it runs low; the wizard's Look Underwater shows it. *(D139)* A character with the
  Conservationist perk is paid for letting an endangered fish go: Luck, then XP. *(D140)*
- **R3.7** Fish fight their own way: each species has a fight style that tilts the roll by how it was struck, and
  now and then a fish makes its move after the roll has landed it, which the player must answer in time. Calming
  items switch it off. *(D141)*

### R4: Fish and records

The game has no end goal; collecting is the long-term pull. *(D23)*

- **R4.1** Each species has a name, optional subnames, a size range in cm, a base difficulty, a rarity, and what it
  prefers: parts of the day, weather, season, bait (§C.4, D101). Its table weight is per spot; its weight in grams comes from its length (D146). Later fields are in the decisions
  that added them (taste D138, depth D136, fight D141, swim D147, spawning D149, plants D150, shoals D151, predator
  D152, endangered D140).
- **R4.2** The accomplishments book keeps, per species: number caught, smallest, largest and average size, the heaviest (D146), with where,
  when and in what weather each record was set; per treasure: whether and where it was found, and how many; and overall
  casts and catch rate.
- **R4.3** A collection view shows every species and treasure found so far, with silhouettes for those the player knows
  of but hasn't found yet.
- **R4.4** Each location has a finite list of what can be found there (fish and non-fish), so its completion is a
  percentage.
- **R4.5** Entries not yet found start unknown: the player can't see what is missing from a location's list. They learn
  of them by fishing more, or by obtaining or buying knowledge (a book, a tip at the inn) that a species or an item can be
  found at a location (R5).
- **R4.6** A location's completion can drop when content is added. Retired content stays in the book for whoever found
  it but doesn't count towards completion. *(D52)*
- **R4.7** Every fish has a rarity (R8.8): its species' rarity, shifted by its size band (Tiny −1 tier, never below
  Poor; Large +1; Gigantic +2; Humongous +3; capped at Epic). Legendary fish are named and unique. *(D49, D63, D73)*

### R5: Hidden rolls and knowledge

- **R5.1** Every roll the game makes is recorded with what it was for, the dice, the result, its modifiers and whether
  the player may see it. The log and the scene show only visible rolls; hidden ones appear as "?". *(D7)*
- **R5.2** The fishing d20 (R2.6) is always visible. Other rolls become visible through levels, perks and items; the
  number a fish needed shows from level 1 *(D107)*. What reveals the bite and treasure rolls and Luck *(open: Q-40)*.
- **R5.3** Each location's completion percentage (R4.4) is a hidden discovery meter, revealed the same way.

### R6: Character

- **R6.1** The player has a name (with a generator), a gender (M/F), a class, and three stats, each point worth 5%:
  Fishing Skill (added to the d20), Fish Find (added to the bite's d20, R3.1) and Loot Find (each point +5 Stuff Find
  and +1 Treasure Find, R3.4, R19.1; Treasure Find and Stuff Find stay game values for items and perks). Stats are
  rolled at creation from a fixed total: 2 in the class's own stat and 2 points more, each to one of the three by a
  d3, with unlimited rerolls that change the character's shape, not its power (§C.1, D63, D213, D221). Class names follow the gender where they need to (Rogue Fisherman / Fisherwoman). *(D19, D20)*
- **R6.2** Fish give XP, each only the first time it is caught: one let go and caught again gives none (D219, D226); the Rogue also gets XP for each white item found, half its level rounded up (D214, D222); treasure and other items give none (every item's `xp` is 0, though an item may still set one). Levels follow the XP curve (§C.1).
- **R6.3** Levels bring perks (§C.2): level 1 gives the class's first active ability; levels 3 and 5 offer a choice
  between the class's passive and active (the Wizard's level 3 between two actives, Recall and Look Underwater, D217);
  levels 2, 4, 6 and 8 offer a choice of two universal perks; level 7 gives the Fighter a choice of two passives,
  Overwhelm and Ambidextrous Angling (D218), and the other classes nothing yet. Passive perks are bonuses;
  active abilities have cooldowns counted in attempts at a catch. A class perk with no level (Rift Fishing) is offered
  among the universals (D139), and one may be offered for certain at a universal level, beside one perk drawn (Rift
  Fishing at the Wizard's level 4, D217). A class perk held is not offered again. *(D96)*
- **R6.4** Abilities feel like the class: the Warrior overpowers fish, the Rogue goes after everything that isn't a fish (D214), the Mage bends the
  odds.
- **R6.5** *Dropped (D181).* Was: button and flavour texts vary by class. Events and dialogue vary by class
  themselves (`needs: class`, `{class}`).
- **R6.6** Every number used in a calculation (stats, chances, timings, thresholds, table weights, cooldowns) is a game
  value that modifiers can change: items, consumables, buffs, perks, events, weather. Stats are base values; the
  modifiers on top are always derived from the state. *(D13, D20)*
- **R6.7** **Luck** is a hidden fourth stat, a karma meter. It plays no part in the cast; events check it (an option that
  only appears when Luck is positive). The player doesn't see it. *(D21)*

### R7: The fishing scene

- **R7.1** The scene is the view from the shore, as in
  [design/sketch-fishing-spot.png](design/sketch-fishing-spot.png) (local only, D97): open water filling most of the frame, a sandy shore
  along the bottom, reeds framing both sides, the bobber with its red feather out on the water, and the line running back
  to the player.
- **R7.2** The scene is pixel art, drawn at **256×256** and scaled up by a **whole number of device pixels**, the largest
  that fits. Where there is room to spare at that scale, strips of scenery either side widen it to fill the width, up
  to 320 pixels; the 256×256 play area stays in the middle. On a phone in portrait the scene sits above the rest of the
  UI; on a wide screen the UI sits beside it. *(D10, D93)*
- **R7.3** Pixels stay crisp: nearest-neighbour scaling only, sprite positions snapped to whole pixels, and nothing
  scaled at runtime. Things at different depths get pre-drawn sprites per depth band.
- **R7.4** Depth is shown by layering: far water paler, with smaller and denser waves; ripples flatter further out; the
  bobber smaller when cast far.
- **R7.5** Time of day, season and weather change the scene by palette and overlays (rain, snow, wind on the water, cloud
  shadows), driven by the weather engine (R11.3).
- **R7.6** The scene animates the cast's current phase and never holds up the game: the engine doesn't wait for an
  animation. *(D7)*
- **R7.7** Placeholder art is generated (sprites as code first). *(D9)*

### R8: Items and inventory

- **R8.1** Inventory works like WoW's: a grid of bag slots, one item per slot, identical items stacking, drag and drop,
  and a tooltip with name (coloured by rarity), effects, downsides (in red) and flavour text.
- **R8.2** Equipment slots: rod, line, bobber, bait, hat and two trinkets; only equipped items apply their effects. The
  trinket is the generic slot for extra effects; perks and items may add more slots. The bobber slot is cosmetic: it
  changes how the bobber looks. Items move between the bags and the slots by dragging, and on desktop by right-click.
  *(D83)*
- **R8.3** Caught fish go into a bucket container, which holds only fish; the bags hold everything else. Fish keep their
  species and size, and stack only with an identical twin. The starting bucket holds 16 fish, so a full one sends the
  player to town; the bags stay generous. Uses for fish (selling, eating for buffs, quests) unlock gradually as the
  player fishes more. Landing a fish with a full bucket asks the player to release one, the new one included; a
  released fish joins the spot's pool of fish that got away (R3.6). *(D24, D50, D57, D59)*
- **R8.4** Five item categories: **fish**, **treasure** (gear and other items with effects), **consumables** (bait,
  potions…), **stuff**, the things used for something (an event requirement, an alchemical ingredient (R11.7), a quest
  item, a collectible such as a map fragment or a set's piece), and **junk**, grey and of no use but its value in a
  trade. *(D65, D112)*
- **R8.5** **Every beneficial item has at least one downside.** The data is checked for this.
- **R8.6** Tooltips are generated from an item's effects, so text and behaviour can't disagree.
- **R8.7** Everything works by touch: long-press to drag, tap to inspect, slots at least 44 CSS px. Nothing depends on
  hover.
- **R8.8** Rarity tiers, as in WoW: Poor (grey), Common (white), Uncommon (green), Rare (blue), Epic (purple), Legendary
  (orange). *(D49)*
- **R8.9** Items are hand-made: each is defined once and is always the same. An effect may roll when it applies (+1d4
  to a roll), with a named die (D5). Goblin gear rolls afresh every cast: dice on its game values, signed ones among
  them, and its own d20 that may stun a fish, scare everything off, snap the line, haul up an extra item, give a
  buff or jolt the event meter, backfiring only on a 1 (`rolled` in `schemas/item.schema.json`). *(D48, D193)*
- **R8.10** An item marked unique can be found once per save. Most treasure is unique, as are some pieces of stuff (quest
  items, D112). A location whose unique items are all found stops offering them: a treasure roll there brings up junk. *(D65,
  D75)*

### R9: Non-functional

- **R9.1** All randomness that can affect an outcome comes from a seed, split into one stream per consumer, so a seed
  replays a session exactly. *(D4)*
- **R9.2** Phone and desktop are both first-class targets. *(D10)*
- **R9.3** No build step to run the game: static files served as-is. Content is the exception: one command builds it
  after an edit (R15.3). *(D2, D43)*
- **R9.4** Unit tests for the engine and data; browser checks for the page, in Chromium. *(D6)*
- **R9.5** A development-only bench behind `?dev`: timings, and later location, weather, items, level and events, plus
  `?seed=N` replay. It exposes as many game values (R6.6) as practical, for tuning by hand. *(D27)*
- **R9.6** The latest changes can be tried on desktop and phone without deploying: `npm run dev` on the local network.
  *(D25)*
- **R9.7** No tutorial: the player learns from dialogue and events. *(D54)*
- **R9.8** Late in development, the game can be installed to the home screen and played offline. *(D55)*

### R10: Events

- **R10.1** Events are pop-ups with slides and choices, defined as data: options may have requirements (class, stats,
  items, flags, weather, time) and effects (stats, items, XP, flags, unlocks, follow-up events).
- **R10.2** Triggers: an event meter that fills with each cast (a d4 per cast, +1 for finding nothing, fires above
  100, so about one event every 40 casts; the prototype's d20 and +5 were four times as often), world conditions
  (weather, season, time of day), and fishing up certain items. *(D202)*
- **R10.3** Choices matter: each leads to a visible reward, cost or change.
- **R10.4** Events drive meta progression: upgrading the inn, unlocking vendors.
- **R10.5** The first event is the frog encounter (§C.6).
- **R10.6** Events can recur. The first recurring one is the Alchemist's visit to town (R11.7). *(D30; the Alchemist became a shop with hours,
  R17.6, R18)*
- **R10.7** Quests are events linked by flags. Their objectives are mostly hidden conditions on what the game counts
  (catches per species, records), which can trigger events: catch enough of one species and the minor deity who loves
  it turns up, angry. *(D51)*
- **R10.8** An event can move the player to a location they can't leave until they meet an objective (the portal to
  hell); the event explains this. *(D51)*

### R11: World

- **R11.1** Locations each have their own fish, non-fish and event tables, and spots within them that add to those
  tables. The player starts at the Lake behind the inn and can switch freely between unlocked locations.
- **R11.8** Each location has a map of its spots. While at a location, the player can switch spots at any time. Spots
  start unknown and are learned about like other entries (R4.5). *(D58)*
- **R11.2** New locations are unlocked through collectibles and quests (River, Mage Tower pools); quest locations may
  disappear once done.
- **R11.3** **Weather and seasons:** the prototype's weather engine, ported (PORTING-NOTES §1.1): four seasons, each with
  19 weathers on a hex map, drifting one step at a time; fish preferences respond to temperature, wind, clouds and
  precipitation. The directions carry no meaning; the 2d6 bias towards some of them is intended. A move off the map
  wraps around, except across a marked edge, where the weather stays the same. *(D26)*
- **R11.4** **Time** is its own clock: each resolved cast advances it by 30 game minutes; a day is 48 casts and a season
  28 days. The weather steps once per cast. All of these are game values. A strike before any bite moves nothing on.
  A new game starts on a random morning of the year, leaning towards the season outside. Sunrise and sunset follow
  Gdynia's year. *(D66, D85)*
- **R11.5** The town: the inn (trades for fish; upgrades raise demand), a scrap dealer (trades and crafts equipment),
  later more vendors; the junk collector, a visitor, takes junk for white stuff. There is no money: trading is barter,
  and what an item is worth stays hidden. The first use of fish: putting them into the inn's perpetual stew for a buff
  (R12.6). *(D24, D28, D86, D180)*
- **R11.6** The game has no ending; it ends when the player stops. Collecting (R4) is the long-term goal. *(D23)*
- **R11.7** **The Alchemist** visits town from time to time (R10.6; now a shop with hours and barter, R17.6, R18). While in town, they sell buffing potions and buy
  alchemical ingredients, which are fished up as stuff (D112) and range from vials to rare magical goo. *(D30)*

### R12: Buffs and debuffs

- **R12.1** Buffs and debuffs are temporary modifiers on game values (R6.6), kept in the game state (D13). Each one comes
  from a source (the stew, a potion, an event, a perk…) and has a description.
- **R12.2** A buff or debuff lasts for one of two kinds of duration: **a number of casts** (charges spent when the line
  goes out, R1.5) or **a length of time**. Both kinds are needed. Cast-counted modifiers are the stronger ones. Timed
  ones count down in real time, but only while the game is open; game time (R11.4) is separate and still moves only with
  the player's actions. *(D32; four kinds now: casts, attempts (D96), real time and game minutes, R19.5)*
- **R12.3** Active buffs and debuffs are shown as square icons in the **top right of the game area**: buffs in one row
  with a green border, debuffs in a separate row with a red border. *(D29)*
- **R12.4** Each square shows its remaining duration in its **lower right corner**, clearly legible: the number of casts
  left, or the time left, rounded to the nearest minute (`4m`) until less than a minute remains, then in seconds
  (`45s`). Rounding to the nearest minute is deliberate; WoW rounds up. *(D31)*
- **R12.5** Hovering a square shows its description; on touch screens, tapping does (R8.7, D10).
- **R12.6** **The perpetual stew** (R11.5) gives a buff that is substantial in the early game. That creates the loop:
  fish while the buff lasts, then put the catch in the stew for the next one. The buff is stronger the rarer the fish
  added, measured against their location's table, and longer the more fish are added. It runs on time (R12.2); each
  fish added is worth some extra buff time, with the amounts left for balancing. *(D28, D37; replaced by R19.4 and D127:
  game minutes by each fish's own rarity)*
- **R12.7** The player can cancel a buff early: right-click on desktop, long-press on touch. Debuffs can't be cancelled.
  *(D31)*

### R13: Rods and bait

- **R13.1** A rod is needed to fish: with none equipped, a cast is refused with "Must have a fishing pole equipped."
  The line and the bobber are optional (R8.2). A new game starts with a stick with some string tied to it; better rods
  come from fished-up treasure, events and the like. *(D35, D83)*
- **R13.2** All stats are the player's, each a total of what feeds it: character, items, buffs (R6.6). The rod and the
  character feed different stats. The character feeds the stats behind the rolls (R6.1); the rod feeds the stats behind
  the cast: **accuracy** (how far from the aim the bobber may land, R2.1), the **reaction window** for the strike bonus
  (R2.3), and the **bite delay** (R2.2). *(D35, provisional)*
- **R13.3** **Bait** is an optional consumable attached to the rod. Fishing without bait always works. Bait raises the
  chance of a fish rather than junk or treasure (R3.1), and some baits favour particular fish (bread pulp, meat, live
  bait). It is used up when a fish is caught, with a chance that it is saved, and the message says which ("[bait] was
  recovered", "[fish] has eaten [bait]"). Items can raise the recovery chance. A fish that gets away takes the bait
  with a small chance, 5% for now ("[fish] got away with [bait]"). *(D36, D39, D61)*
- **R13.4** Any fish landed in the Tiny size band (R3.3) can be used as bait, to catch predators. It is caught like any
  other fish first (accomplishments book, bucket). *(D36, D41)*
- **R13.5** Rods follow R8.5: each better rod has a downside, which lets its upsides be stronger. For example, a more
  accurate rod with a longer bite delay, or a wider reaction window with a bobber that drifts. *(D38)*

### R14: The water's surface

- **R14.1** Schools of fish, curious spots and disturbances show up on the water's surface. *(D33)*
- **R14.2** If the bobber lands directly in one, the odds of what comes up change (R3). Since the bobber lands near the
  aim rather than on it (R2.1), hitting one takes aim and an accurate rod. *(D33, D34)*
- **R14.3** Features drift around the scene and thin out as they are fished. A school favours a species or raises the
  bite rate; sometimes a single, specific big fish shows just under the surface. A curious spot does the same for
  treasure or specific junk. *(D40)*
- **R14.5** Features appear at random or are triggered (by an event, an item, the weather). They are never hidden: a
  feature is either on the water, visible and aimable, or not there at all. *(D62)*
- **R14.4** A disturbance starts a magical event (R10): a fish that can talk, a lady of the lake, a merman fishing for
  people, or a portal to hell that pulls the player in and changes the location (R11). *(D40)*

### R15: Content

- **R15.1** Locations, fish, items of every kind, events, buffs, surface features, spots, weather, classes and class
  texts can be added without changing code, one file per entity, as long as existing fields and effect words can
  express them. Items, buffs and events share one vocabulary of effects. *(D42, D56)*
- **R15.2** A location lists what can be found there, with weights, and may include shared lists; whatever only one
  location lists is exclusive to it. *(D42)*
- **R15.3** One command checks all content, reports mistakes and missing art, and builds what the game loads, plus a
  read-only overview of all content. The tests run the same checks. *(D43)*
- **R15.4** Existing saves pick up new and changed content. Ids are permanent; removed content is retired, not deleted.
  *(D44)*
- **R15.5** Every kind of entity has a default icon, used until its own art exists. *(D42)*
- **R15.6** Events are written as text, with a fixed vocabulary of requirements and effects (`docs/events.md`).
  *(D45, D84)*
- **R15.7** All player-facing text is read through a string table, so the game could be translated. *(D46)*


### R16: The screen

- **R16.1** The layout follows the owner's sketch (D79), in WoW's spirit: the scene on top, then a row of buttons
  (the micro menu) for the character, the time and weather, the journal (the accomplishments book), the map, the
  bucket and the bag, then the log (the chat frame) with the menu button in its corner. The buttons open panes over
  the scene. On a wide screen the row and the log sit beside the scene. *(D67, D79)*
- **R16.2** Every cast's result is written to the log. Anything landed also appears as its icon at the bobber, flies to
  the bucket and bags button and disappears; escapes and empty hooks get only the log line. *(D70)*
- **R16.4** The time is shown as a word (Night, Dawn, Morning, Noon, Afternoon, Sunset, Evening) with the season and
  day, never as a clock; the words follow the sun through the year (D85). The weather is an icon; a tap names it. The character pane shows the portrait (a default
  until portraits exist), level, XP, stats and equipment; the bag has the tabs Equipment, Consumables, Stuff and Junk (D112); the
  menu holds the main menu (the title screen), settings, and the dev bench. *(D79, D80)*
- **R16.5** The log scrolls, oldest line at the top, and isn't numbered. Fish and items in it are links: the name in
  brackets in its rarity colour, showing its tooltip when tapped. *(D79)*
- **R16.6** Settings belong to the device, not to a save. The first is the theme: dark, or light wooden planks, with
  rarity colours that stay readable on each. *(D81; now also the background, the font, Show dice and the volume: D132,
  D143-D145)*
- **R16.7** How a strike went ("Fast strike!", "Too early!") floats up from the bobber and fades; no milliseconds. The
  roll goes in the log. *(D82)*
- **R16.3** The player can keep fishing with a panel open; taps on a panel stay in it. On a phone the main view is the
  scene, a small log and the buttons, and inventory or equipment panels may take most of the screen. *(D71)*

### R17: The town and its people

From the owner's brainstorm of 2026-11-14 (`docs/brainstorm-2026-11-14.md`, D123).

- **R17.1** The town is a location with no water: its spots are places (the inn, the player's room, the Alchemist's
  shop…). There is no casting there; the scene shows the places, and choosing one goes there. Arriving at a place opens
  its dialogue, WoW's gossip window: the event dialog, with choices that may open a barter window, wait, or sleep.
- **R17.2** **Time doesn't pass in town** unless a choice says so: sleeping until morning, or waiting ("I'll wait
  here") for so many hours. Waiting moves the clock, steps the weather once per half hour and runs down buffs counted
  in game time, as casts would; nothing else of a cast happens.
- **R17.3** **The game starts in the morning** at the start spot (D85); a welcome event asks for the character's
  background, which is a flag for later events and a small gift, not a change of stats. The town is not on the map
  until the first night (the first day is where a tutorial would live). **When it gets dark** an event points the
  player to town, with going to town, going straight to the inn, or staying; whichever they choose, the town is on
  the map from then on. The night's cold starts then too. At first the inn is the only place in town the player can
  use.
- **R17.4** **The inn:** the innkeeper has been paid already (the player gave them all their money for a permanent
  room, which the player may not remember: a story hook). The inn offers sleep until the next morning, the perpetual
  stew ("give something to take something") and the player's room.
- **R17.5** **The room** holds decorations, and what some perks bring: the aquarium.
- **R17.6** **Vendors keep hours** that suit them: days of the week, hours of the day, and days away. The Alchemist
  is open Friday to Sunday, sleeps from 5 AM to 1 PM, and is sometimes off getting ingredients. The clock has a
  weekday for this: the first day of a new game is a rolled weekday (a d8, rerolled on 8), and the HUD doesn't show
  it, so the player learns a vendor's days by visiting. Whether a vendor is in is something events can check.
  *(D202)*
- **R17.7** Every vendor but the innkeeper is paid in things fished up (R18).

### R18: Barter

- **R18.1** There is no money (D86). A vendor has **offers**: what it gives (an item, a potion, a service), and what it
  wants for it: items from the bags and fish from the bucket, by count, and fish by species or by rarity at least.
- **R18.2** **The barter window** lists a vendor's offers, WoW's vendor window crossed with its crafting window: each
  offer's result with its tooltip, and each cost with how many the player has and needs, green when there are enough
  and red when not. A button makes the trade when every cost is met. Values stay hidden: no prices in numbers beyond
  counts.
- **R18.3** An offer can need something to show at all (a flag, a level, a count of trades), in the event words.
- **R18.4** Every trade with a vendor is counted per vendor and per offer, and events can read the counts (`needs:
  count`), so a vendor can have more to say after so many trades: the Alchemist, asked about Shiny pebbles after
  enough brews, never says why.
- **R18.5** Fish handed over in a trade go from the bucket, the least valuable that qualifies first (7.8); equipped
  items are never taken (D83).
- **R18.6** A vendor's whole stock is data: a file per vendor in `content/vendors/`, with its schedule and offers.
- **R18.7** The perpetual stew is a barter window of its own kind: the player puts fish in (any fish, any number),
  and eats a bowl, whose buff follows from what went in (R19.4).
- **R18.8** What a trade gives can be an item, or a buff straight away (a meal, a service). Potions are consumables:
  used from the bags (right-click, as WoW's), they give their buff.

### R19: Cold, night and the stew

- **R19.1** **White items** (stuff, D112) are the common non-fish: a non-fish is junk (gray), stuff (white) or
  treasure (green and up). A second roll after the treasure roll decides stuff (D125), with **Stuff Find** as a game value, fed by Loot Find (R6.1); the Rogue has the most.
  Each spot has its own list of stuff; stuff is always findable, whether or not the player knows its use.
- **R19.2** **Cold** has three levels, each a debuff worse than the last, worked out from the temperature, the time
  of day and the player's **warmth**, a game value. At first a night out is cold even in summer, and the inn is the
  way through it; winter nights need more warmth than the stew alone gives.
- **R19.3** **Night fishing pays:** bigger fish and more XP at night.
- **R19.4** **The perpetual stew** gives a buff that lasts game hours: each fish put in adds time by its rarity (12
  epic fish make 24 hours). It gives warmth and, on top, the stew buffs of the fish that went in: every fish has one,
  and the strange (rift) fish have the strangest. A fish's **taste** (poor, plain, good, a delicacy) makes its time in
  the bowl shorter or longer (D138).
- **R19.5** Buffs can last a length of game time as well as casts or real time (refines R12.2).

### R20: Fish that swim

- **R20.1** Fish can be shown swimming, in a way pleasant to watch and like fish: gliding, a beat of the tail, turns.
  Seen from the side, drawn as code from their shapes, with their icons' colours (D131). Never scaled (R7.3).
- **R20.2** They swim in the aquarium, just under the surface (schools and big fish), and under the water in the
  Fighter's dive and Jump In; also on the title screen (D134), in Look Underwater and as the pool's shadows (D139).
- **R20.3** **The dive** (the Fighter's Jump In with Deep Dive, the level-5 passive, D218): the scene goes under the
  water for a few seconds; a few fish swim by, the one that got away among them. Each can be clicked for its own
  roll: the desk's d20s (D99), the player's landing under the fish and the fish's over it, as above water (D202), and
  the log says whether it's caught. A fish can be struck once. Time up, the dive ends.
- **R20.4** The pointer is a fish hook over water that can be fished, over a fish in the dive, and over Jump In's
  target.
- **R20.5** **Jump In** without Deep Dive (D218): the fish that got away goes into the bucket, no roll. The scene goes
  under the water, the spot's pool swimming; four red indicator pieces, as Half-Life's damage indicators, fly in from
  the screen's edges, overshoot a touch and snap into a cross around the fish that got away, locked on it as it
  swims. One click inside the cross lands it and brings the player back to the shore; no timer, nothing told about
  the fish, the other fish can't be clicked. A full bucket asks to keep or let go, as any catch.

### R21: A fish's options

- **R21.1** A fish's slot or link has options on right-click (long-press on a phone): a menu like WoW's. **Release
  fish** is there everywhere but in town, which has no water; **Hook as bait** for a Tiny fish (D41); **Eat** with the Sushi enjoyer perk, which gives the
  fish's stew buff for 5 casts, fewer or more by its taste, with a hidden chance that a raw freshwater fish leaves the
  player queasy (D138); **Put in the stew** at the inn and **Put in the aquarium** in the room.
---

## 3. Catalogues

The prototype's full data (fish, 38 junk items, weathers) is ported in Phase 2; the lists below are the design view.
Once a catalogue's data is in `content/`, its section here points there instead of copying it (D56).

### §C.1 Classes and levels

| Class (prototype name) | Its own stat | Points in it | Points rolled |
|---|---|---|---|
| Warrior (Fish Fighter) | Fishing Skill | 2 | 2 |
| Mage (Fishing Wizard) | Fish Find | 2 | 2 |
| Rogue (Rogue Fisherman) | Loot Find | 2 | 2 |

Each rolled point goes to Fishing Skill, Fish Find or Loot Find by a d3, so every character starts with 4 points, at
least 2 in its own stat (D213, D221). The prototype rolled each stat within a range per class (Fighter Skill 2–7,
Wizard Fish Find 5–10 on the d100, Rogue Treasure Find 5–10); rerolling until they were high paid off.

XP to reach each level: 0, 10, 25, 50, 100, 250, 500, 1000, 2000, 5000 (level 9). The prototype names are the class
names, with Rogue Fisherwoman for a female Rogue. *(D19)*

### §C.2 Perks (from the prototype's design notes)

Levels 1, 3, 6 and 9 per class; even levels draw from the universal list. Cooldowns count casts. *(As built, D96:
level 6 moved to 5, level 9 and later wait; cooldowns count attempts at a catch.)*

**Warrior**
- L1 active: jump in and beat up a fish that escaped, to catch it. Cooldown 10.
- L3 passive: critical success on 18 and up.
- L3 active: add your level to your fishing skill for the next cast. Cooldown 10 − level.
- L6 passive: fish with advantage; advantage from different sources stacks (roll one extra die per source, keep the
  best).
- L6 active: use Fish Find + Fishing Skill for both rolls on the next cast. Cooldown 10 − level.
- L9 passive: double your Fishing Skill, including skill from items.
- L9 active: jump into the water to fight fish: for 5 casts, immediately fight anything found. Chance of underwater
  events.

**Mage**
- L1 active: your next fish-find chance is 100%. Cooldown 10.
- L3 passive: sometimes find fish from other dimensions.
- L3 active: make sure your next fish comes from the pool of fish that escaped.
- L6 passive: your L1 ability becomes passive, with cooldown 1.
- L6 active: bend reality to make a caught fish bigger and special.
- L9 passive: fish find 100%; treasure only rarely; choose between two fish when you catch one.
- L9 active: choose 5 of 10 fish and catch them all immediately.
- *(As built, D217: level 3 offers Recall or Look Underwater, which shows the pool's fish and gives +1, +2 or +3
  Fishing Skill against a fish by how well it is known; Rift Fishing is offered on the universal levels, for certain
  at level 4.)*

**Rogue**
- L1 active: gut a caught fish to look for junk or treasure. Cooldown 10.
- L3 passive: sometimes find Greedy fish, which carry junk or treasure.
- L3 active: make sure your next catch is not a fish. Cooldown 10.
- L6 passive: choose between two treasures when you find one; L1 cooldown becomes 3.
- L6 active: the next junk you'd find becomes jewellery or treasure. Cooldown 10.
- L9 passive: ignore the downsides of treasure.
- L9 active: bonuses to all rolls for 3 casts, scaling with your wealth. Cooldown 8.
- *(As built, D214, D222: Fence offers two of a kind, two treasures or two white items; Polish turns the next junk
  into a white item, never treasure; Gut finds whatever a cast without a fish would. The class gets XP for every
  white item found, from level 1.)*

**Universal (even levels)**
- A cow accompanies you; you can feed it weeds.
- Double the chance of events.
- A chance to find edible fish, which give temporary bonuses.
- Immediately find a piece of treasure from the current location.
- Reroll your base stats twice and keep one of the three sets.
- See the barter value of everything; the elusive vendor fish is twice as likely.
- Put any fish from your inventory into an aquarium.
- Fish with two rods at once.
- +level to your main stat; or +½ level to your main stat and another random stat.
- Level 10: reset to level 0, empty your inventory, and start levelling a second class, keeping your abilities. Or:
  level cap raised to 99, with some events only after level 10.

### §C.3 Items (prototype treasure, with their downsides; 5.3)

| Item | Effect in the prototype | Downside |
|---|---|---|
| Mega Mass Fish Chum | Fish size band +2 | −5 Treasure Find (Claude's; bigger fish are harder too, PORTING-NOTES §1.3) |
| Fishing pole laser sight | +2 Fishing Skill | −2 Treasure Find (promised in text, missing in data) |
| Heavy bait | +5 Fishing Skill | Disadvantage on the fishing roll |
| Industrial-strength gelatin | Fish roll with disadvantage | −2 Fish Find (−10 on the old d100, D213) |
| Four-leaf underwater clover | Advantage on the fishing roll | +3 fish difficulty |
| Fish and where to find them (compendium) | +6 Fish Find (+30 on the old d100, D213), and what each fish needs shows (R5.2) | Fish give 1 less XP |
| Eight-leaf underwater clover | "Strong" advantage | +5 fish difficulty (and advantage doesn't stack yet: §C.2 Warrior L6) |

### §C.4 The Lake and the River

- **Fish:** 80, from the owner's spawn table (D101), from the Central mudminnow (5–14 cm) to the Wels catfish
  (80–270 cm), each with what it prefers. The data is in `content/fish/`; `dist/content-overview.html` (from
  `npm run content`) lists it.
- **Spots:** The Lake: the reedy shore (where a new game starts), the swamp, still water, the rocky shore, open water,
  deep water. The River: the upper river, the lower river, the river mouth. Each holds its fish, rarer down the list:
  `content/locations/`.
- **Non-fish:** the prototype's junk (Vendor trash, Soggy treasure map, Dwarven stein…), the seven items in §C.3, and
  since then placeholder gear, rods, baits, map fragments and set pieces: `content/items/`, shared by the locations
  through `content/tables/`.
- **Rift fish:** 42 fish from another world, 3 to 6 in each spot's `rift` table, for the wizard's Rift Fishing (D104).
- **The Mage Tower pools,** a placeholder (8.4, D110): hidden until three map fragments are found, one pool holding six
  of the fish above until the owner's list.

### §C.5 Weather

Four seasons × 19 weathers, on a hex map per season: `content/weather/`, with the words for each level in
`content/rules/weather-scales.json`. The engine is `src/engine/weather.js`; PORTING-NOTES §1.1 has its history.

### §C.6 Events

In `content/events/`, one file each, in the format of `docs/events.md` (D84). The first is **A froggy encounter**
(`frog.md`, the prototype's sketch): observe the frog for +2 Luck, ignore it, or, as a Rogue, try to catch it for −1
Luck. Luck is the hidden fourth stat (R6.7). *(D21)*
