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

**Resume here (2026-12-16, the owner shut the PC down):** night work on the refined tasks, one fresh Opus subagent
per task, the main session rerunning `npm run check` and committing each. Done and committed: 8.35 (D259, 09d1fdc)
and 8.38 (D260, f1eda98); nothing is half-done or uncommitted. Next: 8.39, then 8.40, then push once at the end
(night work). On restart: `git status`, `npm run check`, build 8.39, and delete this note once acted on.

**Next (2026-12-17):** 8.39 (D261), 8.40 (D262) and 8.42 (D263) are in: every refined task is built. Next is
refining with the owner: Tier 1's caravan as a sim of its own (Ferrstad's mood stands ready for its "what has happened
in Ferrstad"), and Tier 2/3 (the event words for the threads, Q-40, 8.15, 8.3, the Mage Tower, the fish lover, the
lost fishers). The owner hasn't looked at the new inn and stew (8.32 to 8.37), the harvest (8.35), the City's mood
(8.38), the standings (8.39), the player record (8.40) or Ferrstad's mood (8.42) in a browser yet.

**Where things stand:** Phases 1 to 7, 10, 12 and 13 are done, with the testers' fixes (T.1–T.4). Phase 14, minigames
from events, is done: fish-swim, the helped fish coming back, the water devil with fish-bombs, the fish race, and
the racing league, five races from the reedy shore to the Crimson Dorado up the river (14.1–14.5, D206–D209,
D234, D236, D237), every minigame in one shape and `src/main.js` in parts in `src/ui/`. Phase 15, the green sun and the blood moon, is in (D211, D212). Phase 16,
starting stats and the three classes, is done (D213–D226) and measured: the Rogue levels as fast as the Fighter and
the Wizard slowest, a question for the owner in REVIEW.md. The game plays as a demo with fewer spots, tracked in
[docs/locations.md](docs/locations.md), and a dwarf at the inn shows the way to the river mouth (8.26, D228); the
still water and the swamp are told of only, the swamp by one of three ways a game (8.29, 8.30, D229, D231). Quests are checked both ways and mapped in `docs/quests.md` (8.31, D238). The dwarf gourmet's
supper and walk up the dwarves' path are in, waiting on the upper river to come on in the demo (8.27, D247). The
wider world has begun: what a person holds, who is in the inn as a dice mock on the art sheet, and guests who
remember (D240–D244), and the inn list in the game, rolled at sunrise and opened at the inn's big table (D248, D253), its guests from a
pool of people about who come and go by the season (8.33, D254), and each of them eats from and adds to the stew's
shared pot, where the player gives a fish to take a bowl (8.32, D255); the farms' harvest, graded late each summer from the
year's weather, changes what their guests bring until the next (8.35, D259); the City's mood, rolled weekly and pushed by
the omens and the harvest, reaches the inn late with travellers and changes who comes and what they say (8.38, D260),
and Ferrstad's, its sister, holds a grudge longer, shares the war and the tariffs with the City both ways and reaches
the inn later still, with dwarves only (8.42, D263); the player's standing with each group shows on the journal's
Reputation tab, moved by green acts and spread by a see-saw, and dials between groups, moved by the City and the
omens, decide who sits with whom and what they say of each other (8.39, D261); the old cat is the player's, not the
character's, kept in a player record beside the slots, so a new character finds it where it was, and a character
written over leaves a line in the guest book (8.40, D262). The room follows the list: the regulars stand
only while it has them in, and the guests, each with a job, sit as placeholder figures, mostly at the big table, a
tap for their name, job and a line (8.34, D256). The old cat's whole trust arc is in town, from the first meeting to its
naming and its place by the inn's fire, with the petting minigame ported (8.9, D249–D252). The rest of the stew as the world sim's end result (the inn jobs, the pot's picture, the guests' mood) is
designed, not planned (From our talks). Open next: the lower river (8.28), the rest of the town, supplies, 3D figures and the peoples' differences (8.3, 8.8, 8.14, 8.15), the dice's feel and the installable game (9.5, 9.6), the folklore events and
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
| | The owner's loose ideas: events, people, the story | [docs/ideas.md](docs/ideas.md), [docs/ideas/items.md](docs/ideas/items.md), [docs/ideas/kashubian-lore.md](docs/ideas/kashubian-lore.md) |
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
- [x] **8.26** The demo: fewer spots for now, switched off in `content/rules/demo.json`, greyed on the map, and
  tracked in [docs/locations.md](docs/locations.md); the dwarf gourmet at the inn, whose order of one of each of the
  shores' 34 fish shows the way to the river mouth; nightfall no longer opens the river (D228).

- [ ] **8.3** The rest of the town (R11.5, R10.4). Squares and triangles and plain lines until CR-5 and CR-13.
  - [ ] The scrap dealer (a codename, D180), who deals in equipment: unwanted gear traded for something they have,
    and equipment crafted from parts the player fishes up. Crafting is new to the engine: what the parts are, where
    they are found and what each recipe makes are questions for the owner before it starts.
  - [ ] The inn's upgrades (R10.4): how they come and what each level changes (town question 13).
  - [ ] Bought knowledge, R4.5's tip at the inn: what it costs and what it reveals (town question 14).
- [ ] **8.8** Raid supply orders in town: 10, 25 or 40 of one fish over several hand-ins, the progress shown,
  consumables and gear as the reward (7.7 and 7.8 are built; town questions 26–29).
- [x] **8.9** The old cat's trust arc, in town (`docs/ideas.md`, "The old cat" and "The trust arc", the owner
  2026-12-13; town questions 30–32). A placeholder cat on the square until CR-5. *The owner (2026-12-14):* build the
  whole arc, not the petting alone.
  - [x] The arc: first met on arriving in town with fish; on the square, nearer the inn's door at each of five
    stages; fed one fish a day on `cat-trust` (+1, +2 uncommon, +3 rare); the larder rat in the innkeeper's chatter
    from the start; the naming at full trust; the rat caught and `cat-at-inn` set. New code: a timer that runs out
    at the next sunrise (D241), and a choice where the player types a name, saved, with a text word for it. The
    square's spots for the cat are placeholders until the square is designed.
  - [x] Port the petting minigame (`prototypes/cat-petting/`, finished and approved by the owner 2026-12-12) with
    the `minigame-port` skill: the cat asleep by the inn's fire once `cat-at-inn` is set, tapped to pet any time,
    about 20 s of good petting gives "Warm and Calm"; only the first good petting of a day (from sunrise) gives it,
    later visits are for comfort. Its "Needs from the game" are in the SPEC comment at the top of
    `cat-petting.html`.
  - *Built (2026-12-14, D249–D252):* `timer: <name> till sunrise` and `name: <word>` / `{<word>}`; the four events
    (`old-cat-meets`, `old-cat`, `old-cat-trusts`, `old-cat-hearth`), the cat's chatter and the innkeeper's rat lines;
    `play: cat-petting` with the buff `warm-and-calm`. The hostile branch stays an idea.
  - *Later, not the demo:* the cat at the fishing spot, watching the bobber (a kinder strike window, now and then a
    gift); the eye-level spots have no room for it yet.
- [ ] **8.14** Town figures from a 3D stand-in (D187): a page in this repo (as `editor.html` is; three.js as an ES
  module, no build step) where a scene's painting sits behind a few boxes and sliders move the camera (height, angle,
  lens) and the light until the boxes sit on the painted floor, bar and table; blocky figures posed there with short
  idle loops (stirring, wiping a tankard, lifting a mug); renders at the scene's size, unsmoothed, flat-shaded,
  outlined and snapped to the palette, one layer at a time from the same pose, exported for `npm run sprite import`.
  Free CC0 animated low-poly characters (Quaternius, for one) may stand in for hand-built figures once their licence is
  checked, credited in `assets/CREDITS.md`. Needs a painted interior to fit to; until then, the inn's placeholder.
- [x] **8.29** The main questline's first step: from day 4, the innkeeper asks for three watershield for the stew
  and shows the still water, which is no longer noticed by casting (`toldOnly`); `needs: days` (D229). The steps
  after it need `main-herb-done`; the owner writes them.
- [x] **8.27** The dwarves' path to the upper river (D228, D247): the dwarf gourmet's supper, four river-mouth fish
  (lake sturgeon, sterlet, sea lamprey, mainland eel), then he meets the player at the river mouth and walks them up
  to the upper river, fishing beside them a few casts (`dwarf-gourmet`, `gourmet-walk`, `gourmet-riverside`,
  `gourmet-heads-home`). The upper river is `toldOnly` now. *Waiting:* the upper river stays off in the demo (the
  owner, 2026-12-13), so the walk can't start until `content/rules/demo.json` switches it on. Never played in a
  browser.
- [ ] **8.28** The lower river, working differently (the owner, 2026-12-09, D228): how it is reached and what is
  there, still the owner's to say. Today it is noticed after 20 casts at the river, and the bottle quest sends the
  player there; both wait, out of play, while it is off.
- [x] **8.30** Three ways to the swamp, only one per game (D231): the swamp is told of only; the Onion Grandma's
  gossip after a rolled wait, the evening drunk's tale with the body in the bog after it, and Blackscale the
  Whisperer's ride from the still water at night; the first to show it sets `swamp-way` and closes the others,
  landing Blackscale (a natural 20) doesn't count. New words `{race}`, `stranger:` with `{stranger}`, `gain: fish`,
  `lose: all fish`. *Later, not now:* a fourth way through the dice poker minigame, where winning gets *you* rolled
  in a carpet; Blackscale's rematch in the swamp (`blackscale-rematch` is set, nothing reads it yet).
- [x] **8.31** Quests checked (D235, D238): `npm run content` errors on a flag, counter or timer read and never
  set, warns of one set and never read unless the setting event says `kept:`, and generates `docs/quests.md`, each
  chain as a map. The 12 found unread were records or hooks, now `kept:` (history.md).

- [x] **8.33** The people pool: guests come and go like the fish (the owner's answers of 2026-12-16). Today the inn
  draws 1d4 a day from 60 fixed faces (D242, D248), so after about a game year nobody new ever comes. Instead, one
  pool with a normal size of about 60, tended at each sunrise as a fish pool is (D157):
  - **Leaving by how far home is:** villagers and townsfolk stay for years (a few leave a year), settlers a season
    or two, City people a season, the Kingdom's a few weeks, the Wildlands' a few weeks, dwarves while the caravan
    is about. No deaths yet: leaving is moving away or going home (deaths come later as the sim's events).
  - **Arriving tops the pool back up,** with **seasonal weights** by group: dwarves mostly in early spring and late
    autumn, the Kingdom's tax collectors in spring and autumn, more villagers at the autumn gathering (simple
    weights; the caravan and blood-moon sims replace them later).
  - **Travellers go home and may return:** an arrival of their group is sometimes a face already met rather than a
    new one (the caravan's faces become familiar); a villager who moves away is gone for good. New faces get new
    numbers, never reused (`guest/61`…), each rolled from the seed as now.
  - **Who walks in on a day:** travellers lodge at the inn, so they're in most days while they're in the pool;
    townsfolk often; villagers now and then (a day's walk). Replaces the flat 1d4.
  - **The save stays bounded:** the pool and its comings and goings in the save; memories (D243) kept for those in
    the pool, for those gone home (they may return), and for anyone whose standing with the player has moved.
  - **Old saves and new games:** the 60 faces become the first pool, every memory kept; from the next sunrise they
    come and go like anyone, so day one plays as now. A new save version and a migration (D53 if a stream is added).
  - The numbers (stays, weights, how often each kind walks in) are Claude's, `@knob`s, listed in REVIEW.md.
  - **Reworked** (the owner's review, 2026-12-16): the inn should see about 6–10 guests a day, 2–4 at once in the
    evening; travellers lodge a few nights and are in every day they lodge; the locals as built; the gathering kept.
  - **Built** (2026-12-16, D254): `tendPeople`, `firstFolk`, `forget` and the walk-ins in `src/engine/inn.js`, kept in
    `state.inn.folk` (save version 42), from the `inn` stream: about 25 locals, and 0–3 travellers a sunrise lodging
    their nights (`LODGING`). The art sheet's inn shows who is about. Measured in `test/inn.test.js` and history.md:
    about 8 guests a day, about 3 at once in the evening.

- [x] **8.32** The stew's shared pot, the first part of the stew as the world sim's end result (`docs/ideas.md`,
  "The stew as the world sim's end result"; the owner's answers of 2026-12-14). Each ingredient tracked on its own
  with its prep time, time to full potency, slow taper and portions (`docs/sources.md`, "The stew's cooking times");
  a fish's portions from its weight (about 3 bowls a kilogram). The day's inn guests (D248) each eat a bowl and add
  one item from their home's list for the season; the Onion Grandma gives an onion to a guest with nothing; the base
  of onions, potatoes and water as now. The pot steps with `stepTime` every 30 minutes, as the pools do. **Today's
  rule is replaced** (`content/rules/stew.json`): the pot is shared and never emptied by the player, the bowl's buff
  lasts by the potent portions of the player's own fish, their stew buffs are the flavours while potent, rarity
  counts only through each fish's own stew buff. Each other ingredient adds one small placeholder effect from the
  game's existing buff stats, by a simple rule (CR-16 replaces them); a Hearty bonus when potent solids outweigh the
  broth with the player's fish and at least three other kinds in, thickness worked out from the list. The player
  sees only what is potent now, as a plain list; the moment their fish reaches the pot is shown. Each home's list by
  season drafted by Claude from what grows and is eaten in Kashubia and the region (sources in `docs/sources.md`),
  marked placeholder. *Not in this task:* the inn jobs, the layered picture of the pot, the guests' mood, harvests
  and caravans shifting the lists.
  **The owner's answers of 2026-12-16 refine the above** (`docs/ideas.md`, "What each home brings, by season" and
  "The owner's answers (2026-12-16)"): the lists drafted there (research the * items into `docs/sources.md` first);
  a few traits nudge what a guest brings (generous two, greedy or thrifty sometimes nothing and the Grandma's onion,
  wasteful sometimes from another list); the cooking times ×6 on the game clock; **guests' protein counts fully**
  (salted herring, lamb, goat, fowl count like the player's fish for the bowl's length and Hearty), but protein
  guests are rare; the player may eat once they've put a fish in since the last sunrise (give to take); prunes in
  ring 1's winter; the innkeeper's wife adds something from her larder now and then. Since 8.33 (D254) the inn
  sees about 5–9 guests from outside a day by season (about 6.6 on average since the owner's answers on 8.36, against the d4's 2.5): each eating a bowl must be
  tuned to that.
  - **Built** (2026-12-16, D255): `src/engine/stew.js`, `state.stew` (save version 43, a new stream, `stew`); the
    ingredients and each home's lists in `content/rules/pantry.json`, the rules in `content/rules/stew.json`, all
    placeholder; the * items researched into `docs/sources.md`. Reworked the same day after the owner's answers:
    bowls take only from what is ready, guests eat at supper, Hearty counts kinds of food, protein about 8%, 40
    minutes a portion. Measured in `test/stew.test.js` and history.md: about 12 things brought a day; about 3 kinds
    potent of an evening; Hearty on about 1 evening in 4 with the player's fish, 2 in 100 without; bowls of 1.5 hours
    without it, 2 to 4 with it; the player's fish always reaches the pot.
  - **After the owner's answers** (2026-12-16): a lodger brings only on the first day of a stay; the Onion Grandma's
    onion only while she is in; prep capped at a game day (`prepMost`). With fewer guests the pot is thinner: about 7
    things a day, 2 kinds potent of an evening, Hearty with the player's big bream about 1 evening in 9 (history.md;
    a question on REVIEW.md).

- [x] **8.34** The inn's figures follow the list (the owner's answers of 2026-12-16; D248's open items). The
  regulars' figures (the Drunk, the Onion Grandma, the Alchemist, the scrap dealer) stand in the room only while the
  list has them in, and the events that bring the gourmet, the scholar and the junk collector put them on it
  (D242). **The Drunk arrives in the evening** (or late afternoon) only, so the list and his figure agree and his
  tale still comes at night. **A real job for each guest,** rolled from their group and home (a ring-3 shepherd, a
  City fishmonger's buyer, a Kingdom courier, a dwarf carter, a Wildlands horse trader; placeholder job lists,
  marked), shown in the Who list in place of the group, and later read by chatter and the stew. **The Who list
  shows only who is in now** (it will be what the room is drawn from), and the first day is still rolled at once
  when a game starts. **Generated guests are drawn as placeholder figures** (the block-out's shapes, tinted by
  group) until CR-5 and 8.14: **mostly at the big table** (the owner), otherwise by what they came for (drink: the
  bar, trade or news: the dice table, rest: by the fire), overflowing to the next free place; **about 6 figures at
  most** besides the innkeeper, the rest in the list only; **a tap shows their name and job and a chatter line**
  by group and mood (their own events come later).
  - **Built** (2026-12-16, D256): `src/engine/crowd.js` (`whoIsIn`, one list for the Who list and the room;
    `seatDay`, `crowdHotspots`, `guestTap`), a new event word `needs: in-inn <person>` and a hotspot key `listed`;
    the Drunk's own hours (`REGULAR_HOURS`); jobs in `content/rules/jobs.json` rolled on the `job` label; the guests'
    chatter in `content/chatter/guest-<group>.json` with a new line key `moods`, spoken only when tapped
    (`tapOnly`, `sayNow`); the name and job over the line in WoW's gold. No save change. Measured in
    `test/crowd.test.js` and history.md: three in four of the crowd get a place, four in five of those at the big
    table, at most nine figures at once (after the review: the seating reads the day's visits only, so a flag set
    mid-day re-seats nobody; the Onion Grandma's madman tale waits for her, `needs: in-inn onion-grandma`). The art sheet's "The inn's crowd" shows both views by day and hour.

- [x] **8.36** The people pool's follow-ups (the owner's answers on D254's REVIEW items, 2026-12-16): the lodging
  lengths stay; **busy times bring a few more travellers** (the caravan's days and the tax rounds add arrivals on
  top, winter a little quieter, still about 6–10 a day on average); **the caravan arrives as a group** on a rolled
  day in its window: the caravan master, his child and a few rolled dwarves (`docs/ideas.md`, "The dwarven
  caravan"), lodging 2 nights on the way out and 1 on the way back (its mood, orders and accidents stay for the
  caravan sim); **lodgers are in every evening and night**, out and about in the day perhaps.
  - **Built** (2026-12-16, D254 updated): `TRAVELLERS_A_DAY` by season and `TAX_ROUNDS`; the caravan in
    `tendCaravan` (`folk.caravan`, `folk.crew`, `CARAVAN`, `CARAVAN_SIZE`, `CARAVAN_NIGHTS`, `CARAVAN_TRIP`,
    `CARAVAN_FAMILIAR`), the master and his child with placeholder roles; lodgers back in before the evening
    (`LODGERS_BACK`) and in through the night. Still save version 42 (the new fields come with the caravan's first
    season). Measured in history.md: about 9 guests a day over the year, 6 in winter to 11.5 in autumn, about 16 while
    the caravan lodges; about 6 in at once in the evening (on REVIEW.md).
  - **After the owner's answers** (2026-12-16): fewer travellers (a d6 a sunrise), about 4 in at supper on a normal
    evening and about 6.6 guests a day; the caravan master and his child are named people (`content/people/`, save
    version 44 for a build that had them numbered). Measured in history.md.

- [x] **8.41** The crowd's follow-ups (the owner's answers on D256's REVIEW items, 2026-12-16):
  - **A list-only guest takes the next seat that frees,** from the moment it frees, quietly (no word of a back room:
    nobody but the innkeeper goes there); nobody already seated moves. The cap rule stays as built.
  - **The scholar and the gourmet eat and bring at the stew** like anyone the Who list shows (the gourmet from
    Ferrstad's list, the scholar from the Wildlands'): one rule for everyone in.
  - **The Drunk skips the odd day** (most days he comes, now and then the list is without him).
  - **Hovering a guest on the desktop shows their name and job** as a tooltip, as WoW's mouseover; the tap stays.
  - Approved as built: the bar's seats, two in three at the big table, the Drunk's hours. The jobs, tints and lines
    are judged later with the art (CR-13, CR-5).
  - **Built** (D257; measured in history.md): a waiting guest takes the seat just left; the scholar and the gourmet
    in from sunrise while their figures stand; the Drunk away one day in seven (`STAYS_AWAY`, from the inn stream's
    roll for him, no save change); the hover's tooltip in the scene's bottom right corner, for anyone on the list.

- [x] **8.37** The stew's second part: the guests' mood, the inn jobs, the pot's picture (`docs/ideas.md`, "The
  stew as the world sim's end result", with "The inn jobs, settled"; the owner's answers of 2026-12-16). Builds on
  8.32 (D255).
  - **A good pot, a good mood:** a guest who eats a Hearty bowl turns glad or content (their remembered mood, D243)
    and their chatter warms; one who ate a Hearty bowl with the player's fish in it nudges their standing with the
    player up a little (Liked comes over time).
  - **Inn jobs:** "Help out" at the inn offers the jobs; each takes half an hour of game time (one step, like a
    cast). For everyone: **filleting** (the player's fish in the pot skip part of their prep and give a portion
    more) and **washing the dishes** (the slop feeds the swineherd's pigs: a few days later a little pork comes to
    the pot). **One per people, only for that people and not every day** (how often: Claude's knob): the dwarf
    **chops wood** ("You look like you can handle an axe": the fire burns hotter for a while, so things reach
    potency faster); the orc **forages** ("You look like you know the woods": a wild ingredient by season into the
    pot); the human **tidies the larder** (old, forgotten leftovers: extra vegetables and spices). Each is a plain
    choice now and a minigame candidate later (the larder as inventory tetris), so keep each job's effect apart
    from how it is played.
  - **The pot's picture,** a placeholder: a layered circle above the list in the stew window (the broth's level
    from thickness, coloured flecks for each potent ingredient, balls for fish), with a testbed on the art sheet
    and a `CR-n` entry for the real art (the owner's photo of the perfect pot: thick grated carrot and cabbage over
    browned balls, little broth showing).
  - **Built** (D258; measured in history.md): a Hearty bowl turns a guest content, glad with the player's fish in it,
    and every three such bowls with the fish warm them a step, as far as Liked (`eatenBy`); "Help out" on the inn's
    page opens the jobs window (`helpOut`, `src/engine/inn-jobs.js`): filleting and the dishes for everyone, a
    people's job one day in two (wood, foraging, the larder), each once a day but filleting, each effect apart from
    how it is played (`JOB_EFFECTS`); four new ingredients (pork, hare, bilberries, rosehips); a new stream, `jobs`
    (save version 45); the pot's picture over the stew window's list (`src/ui/pot-picture.js`) and on the art sheet
    ("The stew's pot"); its art under CR-25.

- [x] **8.35** The harvest feeds the pot, the "one chain end to end" (`docs/ideas.md`, "The harvest, answered" and
  "Claude's guesses for building it" 4; the owner's answers of 2026-12-16). **Each farm ring's harvest is graded
  once a year, late in summer:** bad, good or exceptional, from that year's spring and summer weather, holding until
  the next year's. The game keeps no weather history yet, so a running tally of the year's spring and summer (rain,
  temperature, sun) goes into the save. **Claude drafts a rule per ring** from farming research (ring 1 vegetables
  like rain and hate drought, its orchards hate a cold spring; ring 2's potatoes hate a very wet summer; ring 3's
  pasture likes rain; ring 4's rye and oats hate a wet late summer), plus a die for luck; sources in
  `docs/sources.md`, the rules as knobs. **The grade changes how much that ring's guests bring to the stew:** bad,
  often nothing (the Onion Grandma's onion: an oniony pot); good, as listed; exceptional, sometimes two items and the
  rarer things on the list more often; it lasts until the next harvest, so a bad year shows all winter. **The
  player hears of it from the innkeeper's line about the pot and the villagers' chatter** by their ring's grade; no
  numbers shown. Builds on 8.32.
  - **Built** (D259; measured in history.md): the year's weather tallied in `state.harvest` (`src/engine/harvest.js`,
    save version 46, a new stream, `harvest`) by `spring`, `summer` and `late`; on summer's 22nd each ring rolls 2d6
    plus its rule's points (`content/rules/harvest.json`, sources in `docs/sources.md`), 4 or less bad, 11 or more
    exceptional: each ring bad about 1 year in 5, exceptional about 1 in 14; a farm guest brings by their ring's grade
    (`delivery`, `homeGrade`): bad, half nothing but the onion; exceptional, sometimes one more and the rarer things
    more often; the innkeeper's words open the stew window (`potWords`), his chatter and anyone's read a new need word,
    `needs: harvest <ring | any> <grade>`, the villagers' a chatter line's `harvests` and `rings`. Every grading is a
    game event (`harvest`), logging nothing, for 8.38 to read with `gradeOf`. All words placeholders.

- [x] **8.38** The City's mood, the first simple form of news (`docs/ideas.md`, "News from the City" under "City and
  kingdom humans"; the owner's answers of 2026-12-16). **Calm, Tense, Celebrating or Grieving, rolled once a game
  week** on tabletop ranges: most rolls keep the mood, some shift it, so a mood lasts a few weeks; each comes with a
  reason rolled from that mood's list (a royal wedding, war rumours with Ferrstad, a plague…; placeholders).
  **Pushed by:** a blood moon (Tense), a bad harvest (Tense) and a good one (Calm) as 8.35 grades them (D259: the
  `harvest` game event at each grading, `gradeOf(state, ring)`, `state.harvest.graded`), the green
  sun (Celebrating). **The inn hears it late, with travellers:** each carries the mood as it was when they left
  home (`content/rules/homes.json`'s days: the City 4), so a soldier from the forts may not know at all. **It
  changes:** travellers' and the innkeeper's chatter by mood and reason; who travels (Tense: fewer City folk, more
  of the Kingdom's soldiers; Celebrating: more City folk; Grieving: fewer travellers in all, through D254's
  arrival weights); and City guests' moods as they arrive (glad when Celebrating, worried when Tense). Its own
  stream or the `inn` stream, by CLAUDE.md's rules.
  - **Built** (D260; measured in history.md): `state.city` (`src/engine/city.js`, save version 47, a new stream,
    `city`): each Monday a d20 on the mood's ranges (`content/rules/city.json`), Calm about half the weeks, a mood
    lasting 2.5 to 4 weeks; a change rolls a reason, a kept mood keeps it; the omens and the harvest (two rings bad,
    none bad) queue pushes that roll their own d20 at the next Monday; each traveller arriving carries the mood as it
    was their home's days before (`Face.news`, none from the Wildlands), and the inn has heard the newest
    (`heardMood`); Tense halves the City's traders and adds soldiers, Celebrating adds City folk, Grieving cuts
    travellers by a third, all on the `inn` stream's same draws; a City guest walks in glad, worried or sad by their
    news; travellers' chatter by a line's new `city` and `reasons`, the innkeeper's by a new need word, `needs: news
    <mood | reason>`; the dev bench shows both moods. Every change is a game event (`city`), logging nothing. All
    words placeholders.

- [x] **8.39** Standings in play: the reputation pane, the see-saw and the dials between groups (`docs/ideas.md`,
  "Standing, a see-saw" under "Frontier and Wildlands people"; D240's standings; the owner's answers of
  2026-12-16).
  - **A reputation pane in the book** (not the character pane), as WoW's Reputation tab (D29): each group the player
    has met, a bar and its step (Hated, Wary, Neutral, Liked, Beloved), no numbers beyond the bar.
  - **Green acts raise the Wild Folk and lower the Kingdom and the City** (the see-saw): releasing small fish (the
    Conservationist's count exists), helping runaways (sparing or hiding the escaped prisoner, 8.18; the bounty
    board already closes), bringing amber, and the honest answer. **Amber:** add `Small Piece of Amber` and `Chunk of
    Amber` to the swamp's white item pool now (placeholders; their use comes later). **Lies:** `[Lie]` choices in
    events may come now or later; only a lie told to the Wild Folk counts (they aren't omniscient). Selling raw fish
    fairly is left out for now.
  - **Every dial is a see-saw:** the player's standing with one group nudges its friends a little up and its rivals
    a little down, by the dials between groups.
  - **Dials between groups** (villagers and the Wild Folk start at mild curiosity, the City and the villagers
    friendly…; numbers Claude's, as knobs): moved for now by 8.38's City mood and the omens (Tense: the Kingdom and
    the Wild Folk cool; a blood moon: the villagers wary of the Wild Folk), drifting slowly back. **Reading the City
    (D260):** `cityMood(state)` is the true mood (`{ mood, reason, from }`), `heardMood(state)` what the inn has heard
    (`{ mood, reason, left }`), both in `src/engine/city.js`, never `state.city` straight; each change of the true
    mood is a game event from `stepTime`, `{ type: 'city', mood, reason, was }`, and the omens are `{ type: 'omen',
    omen: 'green' | 'blood' }` (D211). A dial between peoples who live far from the City may want the heard mood,
    or a traveller's own `Face.news`. The pilgrimage and
    the incursions come with their own sims.
  - **What the dials change:** chatter between groups when both are in the inn (D240's `as`: "Ah, the khan is
    here."; side-eye when cool), and who sits with whom (8.34's places: groups that like each other share the big
    table, cool ones keep apart).
  - **Built** (D261; measured in history.md): `state.standings` (`src/engine/standings.js`, save version 48, no
    stream): the player's points with each group on the ladder (`content/rules/reputation.json`, `widths`), the groups
    met (in the inn while the player is, `groupsInInn` in `passage.js`, or named by an act), and the dials moved off
    their base. The journal's Reputation tab (`reputationPane`, `src/ui/panels.js`). Green acts: a small fish let go
    (`releasedSmall`, both release paths), the prisoner hidden or given up through a new effect word, `act:`
    (`prisoner-guard.md`); `amber`, `honest`, `lie` ready, nothing giving them yet; the two ambers in the swamp's
    white pool. The see-saw (`moveStanding`, `seesaw`); the dials moved by `city` and `omen` game events (`moves`),
    drifting back each midnight. The seating by the feelings kept on the inn's day as rolled (`InnDay.feel`,
    `feelings`); three new chatter line keys, `with`, `feel` and `as` (`companyOf` in `crowd.js`). A step crossed is a
    game event, `standing`, told in the log. **For 8.40:** the standings stay in the slot (`state.standings`), not the
    player record; read them through `standingsOf`, `standingWith`, `pointsWith` and `dial`, never
    `state.standings` straight. All words placeholders.

- [x] **8.40** The player record: progress kept across characters (`docs/ideas.md`, "The player, not the
  character", its calls approved 2026-12-15; the owner's answers of 2026-12-16).
  - **A player record in storage beside the three slots** (`src/save.js`): the old cat's trust, whether it is at the
    inn, its name and its grudge; the achievements' storage (empty: the achievements themselves are a task of their
    own, to refine with the owner); the guest book's lines. Every other standing stays in the slot.
  - **Which flags and counters are the player's is a list in a rules file;** event text stays as it is. Events read
    and write those names in the player record, so a slot opened later sees what another did to the cat. The cat's
    daily feeding stays once a day per slot.
  - **A new game finds the cat where it was** (its trust, its name, by the fire), with no first meeting to play again.
  - **No old games to merge:** there are none with the cat's arc in them (the owner), so the record starts empty.
  - **The guest book's lines:** an ending (when endings exist) writes the character's name, people, class, level and
    ending and frees the slot. **Now already:** when a save is deleted or overwritten by a new game and its
    character is at least level 1, the book gets a line for them with "Never heard from again."
  - **An exported save carries only its character,** not the player record (exporting the record is later).
  - The book's page to read comes with the lost fishers.
  - **Built** (D262; in history.md): the record in storage as `roll-for-fishing:player` (`src/save.js`; its shape and
    the list in `src/engine/player.js`), the list in `content/rules/player.json` (the cat's four names and `{cat}`).
    The page lays it over a game opened or made (`joinPlayer` in `src/ui/page.js`), saves it apart from the slot
    (`savePlaying`, writing back only what the game changed) and takes another tab's change in at once.
    `old-cat-meets` needs `no-flag cat-met`. The guest book on a new or imported game over a level-1 character
    (`retireGame`), `deleteGame` ready for a button there isn't yet. **For later tasks:** a flag that should outlive
    the character goes in `content/rules/player.json`, never a timer; the achievements go in the record's
    `achievements` (empty now), an ending's line through `bookLine(state, ending)` with a `book.ending.<id>` string;
    the cat's grudge joins the list with its enemy branch; the record has a version (`RECORD_VERSION`) for when its
    shape changes.

- [x] **8.42** Ferrstad's mood, a sister to the City's (8.38, D260; the owner's answers of 2026-12-17). The dwarven
  city state (`docs/ideas.md`, "Ferrstad" and "The last war with Ferrstad") has no mood of its own: today it only
  appears in two of the City's Tense reasons. Most of the machinery carries over from `src/engine/city.js`.
  - **The same four moods as the City** (Calm, Tense, Celebrating, Grieving), rolled weekly, each with a dwarven
    reason (a new deep vein, a mine collapse, a grudge stirred up, the mages' great project…; placeholders, Claude's).
  - **Shared reasons push both ways:** the tariff and war reasons belong to both. Either side turning Tense for one of
    them gives the other a chance to turn Tense for the same reason the next week, as the omens push the City.
    Reasons of its own (a plague, a mine collapse) stay at home.
  - **Nothing else pushes it:** not the omens, not the harvest. Only the weekly roll and the City's shared reasons.
  - **A grudge doesn't simply fade:** the same kind of weekly table as the City's, but once Tense, Ferrstad is slower
    to calm down. Otherwise steady.
  - **The news comes late with dwarf travellers,** as the City's comes with its travellers: a heard mood beside the
    true one.
  - **What it changes at the inn:** the dwarves' chatter leans on the mood and its reason; the innkeeper repeats it a
    little once the news has arrived; Tense and Grieving bring fewer dwarf travellers, Celebrating more.
  - **The caravan is left for later:** when the caravan's mood is built (`docs/ideas.md`, "The caravan's mood"),
    Ferrstad's mood stands in for "what has happened in Ferrstad" there, instead of the d100. 8.42 doesn't touch it.
  - **Built** (D263; measured in history.md): `src/engine/city.js` steps any place with a mood (`PLACES`), Ferrstad's
    from `content/rules/ferrstad.json` into `state.ferrstad` (save version 49, a new stream, `ferrstad`), each change a
    `ferrstad` game event; read it through `cityMood(state, 'ferrstad')` / `ferrstadMood`, `heardMood(state,
    'ferrstad')` / `heardFerrstad`, never `state.ferrstad` straight. The City's table but Tense kept on 16 faces, so
    Tense lasts about 5 weeks and holds three weeks in ten. `shared` reasons (`ferrstad-war`, `ferrstad-tariffs`, the
    same ids in both files) queue a push for the other place's next roll (`stepMoods`, `sharedPushes`). Only dwarves
    carry it (`carriers`, `Face.ferrstadNews`; a caravan hand going home carries none): the inn hears a change about
    17 days late at the median. Dwarves travelling alone halve when Tense or Grieving, grow by half when Celebrating
    (`arrivalWeights`' third argument). The dwarves' chatter by a line's `ferrstad` and `ferrstadReasons`, the
    innkeeper's by `needs: news ferrstad <mood | reason>`; the dev bench shows both. Ferrstad Tense cools the dwarves
    and the Kingdom (`moves`' `ferrstad`, D261). **For the caravan's mood:** read `cityMood(state, 'ferrstad')` (or
    the caravan's dwarves' `ferrstadNews`) for "what has happened in Ferrstad". All words placeholders.

- [ ] **8.43** Deleting a save (the owner, 2026-12-17, answering 8.40's REVIEW item): a Delete button per slot on the
  title screen's Load page, as WoW's character screen has Delete Character (D29), with a confirmation before it
  goes. It calls `deleteGame` (`src/save.js`, D262), so a character of level 1 or more gets the guest book's "Never
  heard from again." The player record stays. A verify check: delete asks first, cancel keeps the slot, confirm
  empties it and writes the book's line.

- [ ] **8.15** The peoples in play (D188): what being a dwarf, a human or an orc changes for the player beyond looks,
  and an event branching on the player's people (`{race}` in event text came with 8.30, D231). Questions for
  the owner before it starts: which differences (stats, perks, prices, how townsfolk greet them), and how big.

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
  mechanics exist and are knobs in `content/rules/`; the numbers wait for the simulations.

## Phase 14: Minigames

Small games an event can switch to, the player not knowing one is coming (the owner, 2026-12-04). The dive (D128)
is the model: its own view, everything rolled when it starts, a reload ends it. The owner's shape: usually a meter
event, a little flavour for what's going on, and a choice whose words don't say a game follows ("Help the fish").
A minigame may be **drawn on the scene** (over the water, the spot still showing) **or be a new scene entirely**, as
fish-swim is. Each game is **one rules file and one drawing file with the same parts** (D235, D236): its rules in
`src/engine/<game>.js` (`start`, `tap`, `release`, `step`, `status`, `setup`: `MinigameRules` in
`src/engine/minigames.js`), its drawing in `src/scene/<game>.js` (`create`, `say`, `report`: `MinigameDrawing` in
`src/scene/minigames.js`). A new one: its name in `MINIGAMES` and what it rolls in `rollMinigame`
(`src/engine/minigames.js`), its two files, one line each in `RULES` (`src/ui/minigame-page.js`) and `DRAWINGS`
(`src/scene/minigames.js`), and its word in `docs/events.md`. The page plays any game through those parts alone. **New minigames start as prototypes (D227):** the
owner finds the fun in Claude Desktop with the `minigame-prototype` skill (`npm run minigame-skill` builds it), and
Claude ports the page with the `minigame-port` project skill, which lists every step above and more.

Done: 14.1, the fish that can't swim, `play:` and `catch:` (D206); 14.2, the helped fish comes back, `pool:`,
`trigger: catch` and `release:` (D207); 14.3, the water devil, `play: fish-bombs` drawn over the spot, and
`lose: 1d6 fish` (D209), with its testbed on the art sheet. The numbers are the `@knob` object `FISH_BOMBS` in
`src/engine/minigames.js`; the event and the item are placeholders (CR-10, CR-21). 14.4, the fish race, the
owner's prototype ported (D234), its rules in `src/engine/fish-race.js` and its view in `src/scene/fish-race.js`,
with its testbed on the art sheet; its numbers are the `@knob` object `FISH_RACE`.

- [x] **14.4 The fish race** (D234): `play: fish-race` from the owner's prototype, held input, the course from one
  seed, the fish's speeds and a spot's predators from content, the race's words in `play:` and `again` for the same
  course, the "Guided minigames" option, the porthole; the roach's dare at the reedy shore (`roach-race`).
- [x] **14.5 The racing league** (D236, D237, 2026-12-10). First the minigame interface and `src/main.js` in parts
  (D236). Then the league, from the owner's answers of 2026-12-10: a roach on the line begs to be let go
  (`league-roach`, in place of the retired dare), and the player races as that roach, faster each race (the owner's
  pick: a new speed and a new track to learn each time); one race per demo spot, each
  drawn by the spot's meter once the one before is won, on a fixed course (`seed`), and the Crimson Dorado
  (`red-dorado`, a legend, speed 6) up the river (`upstream`) at the end, defeated, not caught. A player who gives up
  or won't race gets the race-starter (`race-starter`), which calls the race back when tossed in at its spot
  (`use.events`, the first item that calls up events). The sewers are left out (no easy way down); their own race is
  not planned yet.

  | # | Spot | Rival | Rival's level | The roach's speed | Course |
  |---|---|---|---|---|---|
  | 1 | reedy shore | common carp (3/3) | easy | 3 | loop, seed 10 |
  | 2 | still water | zander (3/3) | medium | 4 | loop, seed 1 |
  | 3 | swamp | Ferrstad carp (3/3) | hard | 4 | run, extra-long, seed 12 |
  | 4 | river mouth | lake brown trout (4/4) | hard | 5 | run, extra-long, seed 3 |
  | 5 | river mouth | the Crimson Dorado (6/6) | very hard | 6 | run upstream, extra-long, seed 3 |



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

## From our talks, not yet planned

Ideas the owner and Claude have talked over, written down so they have a place, but not yet a task or an order. A
line becomes a task once the owner picks it and answers its questions.

**Guests with events seen first** (the owner, 2026-12-16): a priority system for the inn's places, so guests who
have events of their own get a figure before purely flavour guests when the room is full (8.34's cap, D256).

**The junk collector at the inn** (the owner, 2026-12-16): she never comes to the inn as a guest; she will come in a
special event of her own, with no one but the Old Folks (a hidden faction) in the inn then. It comes later, as a PR
from the project's threads.

**Progress kept across characters** (the owner, 2026-12-15; `docs/ideas.md`, "The player, not the character"): the
old cat's trust, achievements and the guest book's ended characters belong to the player, in a record shared by all
three slots; every other standing stays per character. An ending frees its slot. Needs a player record beside the
slots and a way for events to read and write it. Built as task 8.40 (D262); the achievements, the endings, the
book's page and exporting the record are still to come.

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
The owner's first deliverable (2026-12-10; `docs/ideas.md`, "The first deliverable: who is in the inn"): extend
the person data (done: D240), then a dice mock against the NPC generator (done: D242, on the art sheet as "The inn, day by day"), with what changes about a person remembered (done: D243), then a daily schedule of who is in the inn, rolled at sunrise for the day ahead (D241): done (D248), `rollInnDay` (`src/engine/inn.js`) called from `stepTime` as a step crosses sunrise, from a new `inn` stream (save version 40), the day's schedule and the memories (D243) kept in the save, and the list shown at the inn's big table (D253). The setting
is a fantasy Kashubia (`docs/ideas/kashubian-lore.md`). *The owner's answers (2026-12-13):* the list is shown as a
plain list panel of names and roles, opened from the inn (like the art sheet's mock), not as figures in the room.
- **Next, the owner's ask of 2026-12-11:** make the scholar and his event (`content/events/the-scholar.md`) wilder,
  more "MTG Green", to fit him belonging to the Wildlands (D240), once the person data is in use.
- **What the frontier answers ask of the sim** (2026-12-11; `docs/ideas.md`, "Frontier and Wildlands people", and
  the City's news under "City and kingdom humans"). None of it is a task yet; each waits for the inn list:
  - **The figures in the inn follow the list:** built in 8.34 (D256).
  - **The City's mood:** now task 8.38.
  - **Dials between groups,** not only between a group and the player (D240's standings): villagers and Wild Folk
    start at mild curiosity, the City and the villagers friendly. The sim moves them.
  - **The road list:** who from the west may reach the inn, kept by the head tax collector; sometimes the road
    closes. The messenger to the keep and back, seen by the player, cuts it to about three names.
  - **The blood moon's pilgrimage:** kept out (no Wild Folk at the inn for about two seasons) or let in (the town
    ringed with yurts: new art, a `CR-5` placeholder when it comes).
  - **The standing see-saw:** the Wild Folk up means the Kingdom and the City down; low City standing closes the
    bounty board and changes the chatter, nothing worse.
  - **The six green actions** that raise Wild Folk standing, each needing a way to be counted: never armed,
    releasing small fish, selling raw fish without haggling, the honest answer, helping runaways, bringing amber.
    Their reward is a secret wild spot (a spot to add to `docs/locations.md` when it is written).
  - **The horse trader,** a named regular, and the Wild Folk's wares (raw fish and amber wanted; the best bait,
    amber jewellery, leather, honey and beeswax, sheepskins, a little wheat and rice brought).
  - **Hawking for fish,** a minigame (Phase 14's shape): steer a bird of prey down onto a fish. The owner may
    prototype it first (the minigame-prototype skill, D227).
  - **The head tax collector,** a named regular with 1d6 minions, his first name generated.

**The sky in the game.** The green sun and the blood moon came into the game in Phase 15 (D211); what's left:
- **The special sky** (D173), the magic of the land: how the game brings it (a weather, an event, a place?), and how
  it looks by day.
- **What the blood moon and the green sun do beyond the fishing** (`docs/ideas.md`, "The blood moon in the game",
  "The green sun in the game"): the harvest, the dwarves' winter crafts, the Wildlands' war and pilgrimage, the
  City's mood, the monsters' events,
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
- **The stew as the world sim's end result** (`docs/ideas.md`, 2026-12-13): each ingredient tracked with its prep
  time, potency and portions; guests give and take; the player's fish are the protein; a Hearty bonus for a thick,
  varied pot; inn jobs touch the pot. The shared pot is built (8.32, D255); the inn jobs, the pot's picture and the
  guests' mood come after it.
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

- **Ice floes in winter** (the owner, 2026-12-13; `docs/ideas.md`): the water never freezes (D149), but winter could
  bring floes drifting on it. Nothing more decided.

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
- **Every string in one sheet, for bulk edits and translation** (the owner, 2026-12-16; builds on D46): a tool that
  exports the whole string table (the content text collected by `npm run content` and `UI_STRINGS` in
  `src/strings.js`) to one CSV, with key, English and a column per language, maybe a placeholder flag, and reads the
  edits back into the right `content/` file or `strings.js`. With it, a test that fails on player-facing text that
  skips `t()`; today two lines do, the load-failure message in `index.html` and the page's `<title>`.

## Known gaps

Loose ends, limits and things never seen working, found along the way (D182). Not tasks yet; each wants a word from
the owner or a place in a phase.

- **The player record (8.40, D262):** there is no way to delete a save in the game (`deleteGame` in `src/save.js`
  is ready for a button), so the guest book only gets its lines from a slot written over. The book has no page to read
  yet (with the lost fishers), and the record can't be exported (the owner: later). The cat's grudge isn't in the
  record's list, since the enemy branch that would set it isn't built. Two tabs at once were tried only in node
  (`test/player.test.js`), not in two real browser tabs.

- **Ferrstad's mood (8.42, D263):** seen only in node and on the dev bench's line, never in play. The dwarves who
  come with the caravan carry Ferrstad's news on the way out, as any dwarf does, though the caravan's own mood is left
  for later; a hand coming back from the City carries none of home, but still carries the City's news as if they had
  left Ferrstad five days before (D260's rule for every traveller). A dwarf's mood as they walk in isn't pulled by
  Ferrstad's. The dev bench can't set either mood.

- **The stew's shared pot (8.32, D255):** the stew window's new list, the Hearty line, the give line and the
  innkeeper's refusal are seen in no browser, only in node; `tools/verify.mjs` has no check of eating a bowl. A new
  game's pot starts with the base only, so the first hours' bowls are thin until guests have brought things. Guests
  bring by their home and traits only: their job (8.34, now rolled, not yet read), the harvests and caravans don't touch the lists yet, and the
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
  4.2's placeholder looks (each spot's `look` in `content/locations/`).* Painted so far: still water (the pond, D115,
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
  in from the snout) and some look comedic or out of place; the weak icons on `docs/design/fish-image-hunt.md`; and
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
  Chunk of Amber, on default icons, their flavour Claude's.*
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
  drawing planned until the owner answers ui.md's question 2. *Placeholders:* the reading window (13.8, D202;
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
  *From 8.9, cat-petting (`src/scene/cat-petting.js`, `src/scene/cat-petting-art.js`, D252):* the prototype's art
  drawn as code: the old cat's four poses (curled, loaf, rolling, side), each normal and pleased, breathing in and
  out, after the owner's photos, awaiting the owner's markup; the inn's hearth with the stew pot, day and night, each
  a picture and a front layer, with flames, steam and glow drawn by code (`prototypes/cat-petting/hearth-research.md`),
  standing in for the owner's own picture; the pixel hand and the sparkles; the Leave button; the purr, "meh" and
  Z z z lines, the hint "Stroke the old cat" and the buff's line (`minigame.cat-petting.*`, `PLACEHOLDER_UI`).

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
  Explosions' flavour.* *From 14.5: the racing league's events (`league-roach`, `league-race-1` to `league-race-5`), all of their words,
  the rivals' taunts and the dorado's, the final reward (100 XP) and closing slide, and the race-starter's name and
  flavour (`Race Starter Item PH`).* *From 14.4: the roach's dare (`roach-race`, retired in 14.5), all of it; and the race's other two event
  ideas from the prototype, not written: a frightened fish asking to be led home past the pike, and a spawning run
  to beat a rival to the gravel.* *From 14.1 and 14.2: the fish that can't swim's events (`fish-cant-swim` and `swimmer-caught`), all their text, the pumpkinseed's words and the helped fish's later plea; and the hint "Tap to swim" (`minigame.fish-swim.hint` in `src/strings.js`, `PLACEHOLDER_UI`).*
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
  *From 8.39: the groups' names on the Reputation tab (`content/rules/reputation.json`), the tab's words and the
  log's line for a step crossed (`journal.tab.*`, `reputation.none`, `log.standing` in `PLACEHOLDER_UI`), and the
  guests' lines about who else is in (the `with`, `feel` lines in `content/chatter/guest-*.json`; the khan's is the
  owner's).*
  *From 8.42: Ferrstad's mood's reasons and their names (`content/rules/ferrstad.json`), the dwarves' lines about
  home (the `home-*` lines in `content/chatter/guest-dwarves.json`) and the innkeeper's three `ferrstad-*` lines.*
  *From 8.38: the City's mood's reasons and their names (`content/rules/city.json`), and the news lines of the
  travellers and the innkeeper (the `news-*` lines in `content/chatter/guest-city.json`, `guest-kingdom.json`,
  `guest-settlers.json`, `guest-dwarves.json` and `innkeeper.json`).*
  *From 8.30: the three ways to the swamp, all Claude's words around the owner's lines: the Onion Grandma
  (`onion-grandma`, `grandma-madman`, `content/chatter/onion-grandma.json`), the drunk (`the-drunk`,
  `content/chatter/drunk.json`, the owner's two carpet lines), the bog's new lines naming the man in the carpet and
  the drunk (`body-in-the-bog`), Blackscale (`blackscale`, `blackscale-wakes`, the owner's lines), Blackscale's
  name, taste line and numbers (`content/fish/blackscale.json`), the roles "Onion Grandma" and "Drunk", and the log's
  "You land …" (`log.event-landed`, `PLACEHOLDER_UI`). The screen going black is a dark slide (D231).*
  *From 8.29: the innkeeper's ask (`innkeeper-herb`, the owner's words edited), the hand-in in `the-inn` and its
  thanks, the watershield's name and flavour line, and still water's name.* *From 8.26: the dwarf gourmet's event (`dwarf-gourmet`, the opening line the owner's, edited) and chatter
  (`content/chatter/gourmet.json`), his role "Gourmet", and the two lines for spots out of the demo
  (`error.notInDemo`, `map.notInDemo`).* *From Phase 10: Claude's events (`welcome`, `nightfall`, `innkeeper-first`, `the-inn`, `your-room`, `alchemist`,
  `swamp-ghost`, all `placeholder: true`) and the new log lines (`PLACEHOLDER_UI` in `src/strings.js`); the
  innkeeper's first words are the owner's, edited.* *From 8.23: the chatter's placeholder lines
  (`content/chatter/`; `docs/placeholders.md` lists them): the bird's, the Guild's man's in the sewers, the
  innkeeper's, and every line of the five class fish (`champion-*.json`).* *From 8.12: the junk collector's event
  (`content/events/junk-collector.md`): her greetings past the owner's first words, her line when the bags hold no
  junk (13.22), and her ten tales about the lake and the line after the last, which tell `docs/ideas.md`'s story a
  piece at a time; her trade table (`content/tables/junk-collector.json`).* *From 13.12: the scholar at the inn: his event's
  words (`content/events/the-scholar.md`) and his chatter (`content/chatter/scholar.json`), calls and life lines.*
  *From 8.34: the guests' lines by group and mood (`content/chatter/guest-*.json`) and their jobs
  (`content/rules/jobs.json`).*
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
- [ ] **CR-18** The logo (D135). *Replaces the first one in `src/scene/logo.js`: Pixelify Sans cut to pixels, gold
  ROLL, cream "for fishing", the game's d20 as the O.*

## Sound

- [ ] **CR-14** Sounds: water, splash, catch, and whatever else 9.2 plays. *Replaces the sounds made in code.*
