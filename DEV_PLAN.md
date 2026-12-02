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

**Resume here (2026-12-02):** Phase 13 is being built, the owner's go given 2026-12-02. Batches (1)–(14), (16) and (17) are built and
committed, not yet pushed; stopped there for the owner's weekly usage. Next: batch (15). One fresh subagent per batch,
in this order, each committed on its own: (1) 13.5+13.13+13.4, (2) 13.1, (3) 13.6+13.21, (4) 13.3, (5) 13.15+13.18,
(6) 13.16+13.11, (7) 13.17, (8) 13.20+13.19, (9) 13.22, (10) 13.12, (11) 13.2, (12) 13.7, (13) 13.14, (14) 13.8,
(15) 13.9, (16) 13.10, (17) 13.23. Ticked tasks below are committed. On restart: `git status` (an uncommitted half-done batch:
finish it or `git checkout .`), `npm run check`, carry on with the first unticked batch; push once at the end.

**Where things stand (2026-11-30):** Phases 1 to 7, 10 and 12 are done, and so are the testers' fixes (T.1–T.4);
Phases 8, 9 and 11 have a few tasks each still open, listed below, and Phase 13 holds the owner's answers on REVIEW.md (D202), planned and not started. Since Phase 12: the open water as the
default scene (D171), three skies on the art sheet only (the special sky, the blood moon, the green sun, D173–D175),
the wind's direction (D176) and waves that follow it (D177); on 2026-11-23 the docs were put in order (D182–D185:
`docs/sources.md`, the self-checking pointers, `docs/areas.md`, traps beside their code), and a code review of the whole codebase was fixed in four batches (history.md); then 8.13, faces and names from
parts: the owner's name lists in `content/names/`, a look per person, the named townsfolk, portraits of placeholder
shapes, the player's creator and face (D187, D188). On 2026-11-29, 8.17, all the engine the three new events
need: event words (rolls, timers, losing half or by rarity, loot tables, places that come and go) and goblin gear that
rolls as the line goes out (D193), ready for 8.18's placeholders; then 8.19, point and click: hotspots in the town's
views (D194), the inn drawn inside with the innkeeper tapped to talk, the event die in the pop-up, and the owner's
answers on 8.17 (D195); then 8.18, the mechanical bird, the escaped prisoner and the body in the bog as placeholder
events, with the elven cogwheel and ten pieces of goblin gear; then 8.21, the owner's answers on 8.19 (D196): stairs
in the inn, a silent fence, a drawn d6 for events, rebuilding that rests only the piece's d20, and a place that hides
sending the player back where they came from; then 8.22, the owner's answers on 8.18 and 8.21 (D197): the bird
after the first epic fish, its order counting up and handed in with one choice (a new word, `tally`), orders of 3,
5 and 8, the bog's win by class, and the inn's stairs always there; then 8.20, the Guild comes calling (D198): a man in
the shade outside the inn at night, a sack over the head, the City's sewers with a ladder back up, 20 Sewer Ratfish
for a Guild token, and his returns at most twice a year (a new timer form, `next half-year`); then 8.23, chatter (D199): short lines
floating over the bird, the Guild's man, the innkeeper and the class fish, once a minute each, from
`content/chatter/`; on 2026-11-30, 8.12, the junk collector (D200): a ragpicker at the swamp, the reedy shore and
the pond, grey junk for white stuff, a tale about the lake each trade, then away 4d10 + 10 days (a new word,
`needs: no-timer`, and a new die, `4d10`); then two findings for the owner to answer, 8.16 (where dialogue should
live, `docs/dialogue.md`) and 8.24 (whether the stack keeps up, `docs/tech-stack.md`); then 8.25, chatter that
calls the player (D201): the bird's and the Guild's man's calls said first, quiet once the speaker is tapped until
they want something new. Beyond them, the open tasks below and the
ideas under [From our talks](#from-our-talks-not-yet-planned) are the owner's to pick from. Claude's guesses are on
[docs/REVIEW.md](docs/REVIEW.md).

## Where things are

| Cited as | What | Where |
|---|---|---|
| `D1`… | Decisions and their reasons | [docs/decisions.md](docs/decisions.md) |
| `R1.1`… `§C.1`… | Vision, requirements, catalogues | [docs/spec.md](docs/spec.md) |
| `PORTING-NOTES §n` | What carries over from the prototype, and its lessons | [docs/PORTING-NOTES.md](docs/PORTING-NOTES.md) |
| `0.1`…, `T.n` | Finished phases and tasks, task by task | [docs/history.md](docs/history.md) |
| `Q-n`, `8.x`–`13.x` | Open questions, development still to do | here |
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
the stew; Phase 12, the map, the sun and the moon, the sky and its clouds; the testers' fixes, T.1–T.4. The done tasks of the phases below are there too.

## Phase 8: World and town

Done: 8.2, 8.4–8.7, 8.13 (faces and names from parts, D187, D188); and **8.1**, the spots learned and travelled to (D101, D109), with the owner's map (D161) in place
of the planned placeholder shapes; the town, the inn, barter, the stew and the Alchemist came with Phase 10 (D123).

- [ ] **8.3** The rest of the town (R11.5, R10.4). Squares and triangles and plain lines until CR-5 and CR-13.
  - [ ] The scrap dealer (a codename, D180), who deals in equipment: unwanted gear traded for something they have,
    and equipment crafted from parts the player fishes up. Crafting is new to the engine: what the parts are, where
    they are found and what each recipe makes are questions for the owner before it starts.
  - [ ] The inn's upgrades (R10.4): how they come and what each level changes (town question 13).
  - [ ] Bought knowledge, R4.5's tip at the inn: what it costs and what it reveals (town question 14).
- [x] **8.12** The junk collector (D180, `docs/ideas.md`): the crazy visitor who comes now and then and takes all
  the grey items for white stuff, through `trade: junk` (7.9) and `again:` (7.10); the one person who knows the
  story. A placeholder event until CR-13.
  *The owner's answers (2026-11-29):*
  - **Never in town, and no graphics:** she turns up only at the swamp, the reedy shore or the pond, as an event.
  - **A rare, metered event:** once she has come, she can't come again (isn't back in the pool) until 4d10+10 days
    have passed.
  - **Each time the player agrees** (trades), she tells a new tidbit about the lake: a placeholder list of lake
    lore, one new line each time, under CR-13.
  *Built 2026-11-30 (D200, history.md): a meter event in the three spots' own lists, her face in the portrait; every
  way out sets `timer: junk-away 4d10+10 days` and the event needs the new `needs: no-timer`; ten tales in order,
  counted by `junk-tales`; her trade table gives the white stuff the vendors want.*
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
- [x] **8.16** Dialogue apart from events: an investigation first (the owner, 2026-11-28). The world sim's people
  (`docs/ideas.md`, "The villagers") talk by mood, needs and personality, and the trading chains are guided by
  dialogue; putting all that into the event and quest format (D84, `docs/events.md`), clean as it is now, looks
  badly complicated. Find out what the event system can carry as it is and what it can't, and propose where dialogue
  should live instead, at least in part. Also in scope: **chatter**, short lines shown above people (and perhaps
  fish) that show a mood, an intent or a need. A written finding for the owner, no code, before anything is built.
  *Chatter itself is built as 8.23 (the owner, 2026-11-29); the finding can build on it.* *Written 2026-11-30:
  [docs/dialogue.md](docs/dialogue.md), with the owner's questions as multiple choice at its end.*
- [x] **8.17** What the three new events need from the engine (`docs/ideas.md`, "Three events", 2026-11-29). Each
  addition is new words in `docs/events.md` and `tools/event-text.mjs`:
  - [x] **Rolls in choices:** a choice rolls a die from the `events` stream, with Luck added through `luckOf`, and
    goes to one slide or another by the result (the bog's d20 + Luck against 14), D192.
  - [x] **Timers:** a timer set with a rolled length (`d6 days`, a few casts), and a `needs:` that checks whether it
    has run out (the bird's return; the guard coming). `again:` only counts from an event's last start.
  - [x] **Losing a share:** `lose:` half the fish, rounded up, picked at random (the bog).
  - [x] **Losing by kind:** `lose:` fish by rarity (3 epic fish), as offers' `costs` already can (the bird).
  - [x] **A reward from a table:** an effect that picks a reward from a `content/tables/` file, apart from `trade:`
    (the goblin bag).
  - [x] **Places that come and go in town:** a place shown only while a flag is set (the bird's fence); the caravans
    and soldiers will want it too.
  - [x] **Gear that rolls** (D193): an item's `rolled` effects, from a new `gear` stream (save version 29) as the
    line goes out: dice on any game value for the cast (an extra die on the catch roll, a shifting bonus; the signed
    `±3`, `±5` and `+5/-5`, D5), and the piece's own d20 every cast, whose faces set off `stun`, `scare`, `snap`,
    `item`, `buff` (the singed hat) or `meter`. Written in `schemas/item.schema.json`; 8.18 writes the pieces.
  - [x] **A guard who only comes while the player stays:** the timer's `needs:` together with `needs: spot`, and the
    timer cleared on leaving the spot.
- [x] **8.18** The bird, the prisoner and the bog as placeholder events, once 8.17 is in, with the elven cogwheel (a
  white item, uncommon, at the reedy shore) and six or more placeholder goblin poles and trinkets. The guards'
  bounty board (`docs/ideas.md`) comes after as a task of its own; the sewers are 8.20. The bird sits on the fence
  as a hotspot (8.19); its arrival is a short pop-up on the player's next arrival in town ("A mechanical bird sits on
  the fence, ticking."), with no animation: it is simply there. The prisoner's tie to the penal colony waits for the
  world sim. Placeholders listed under CR-10. *Built 2026-11-29 (history.md); the bird first came at level 4 (after the first epic fish since 8.22), the
  bog waits for the town to be open (the flag `town-open`, set by nightfall).*
- [x] **8.19** Point and click, the event die, and the owner's answers on 8.17 (D194, D195; history.md). *The owner's answers (2026-11-29):*
  - **Hotspots:** old point-and-click style. Buildings still take the player places; each view (the town street, the
    inn) can also hold clickable things, which are common: some always drawn (the fence on the street), some shown
    only while their `needs:` are met (the bird on the fence), each starting its event when tapped. Content-driven,
    placeholder shapes until CR-5.
  - **The inn's inside is drawn,** placeholder shapes, with the innkeeper at the bar as a hotspot: tap them to talk.
  - **The event die:** the player doesn't know a roll is coming. They pick a choice ("Confront them"), a die appears
    in the pop-up and rolls, and lands gold for a success or red for a failure, with extra flair on a natural 20;
    then the next slide. The log keeps the die and whether it was enough, never the total (Luck stays hidden).
  - **`fish epic` means exactly epic,** not "or rarer" (legendary fish are another thing, `docs/ideas.md`).
  - **A place that hides moves a player standing there** out to the location's first spot. Kept for later (caravans,
    soldiers), though the fence no longer uses it.
  - Timers in casts count only at the water; "while here" ends for good on leaving; the `loot` table kind: as built.
  - **Goblin gear:** a log line only when its d20 sets something off (the swing shows in the roll's breakdown); a
    scare gives no empty-hook bonus to the event meter; side effects skipped on an early reel-in, as built; stun and
    the dice names as built; when two pieces go off together, bad beats good, as built.
  - **A snap** loses the fish and the bait, and the piece's rolling stops while it mends: a debuff **"Rebuilding…"**,
    "The Goblin Fishing Line is rebuilding" (the piece's name), for **6 casts**, during which that piece's `rolled`
    effects don't happen.
- [x] **8.20** The Guild comes calling, and the sewers (`docs/ideas.md`, "The Guild comes calling"), after 8.18. With
  the Guild's trust (the reeds' pouch: the flag `guild-trust`, set by `the-marked-stone`), a thief stands in the shade outside the inn at night, a hotspot shown only
  then; "Yes" puts a sack over the player's head and `go:`es to the sewers, a new hidden location reached only this
  way, with a ladder back up to town. The Guild's quest: 20 Sewer Ratfish (a placeholder fish, common, sewers only),
  rewarded once with a placeholder Guild item. Ignored, he leaves after a d4 of days and comes back some nights later
  (Claude picks the wait). The sewers' items lean heavily to the white items townsfolk need. Placeholder art: a
  rough version of the owner's reference, `docs/design/sewers/reference-sewers.jpg` (2026-11-29), with its layout:
  a brick wall with pillars across the back, an arched outflow on the left pouring into the water, a dripping pipe,
  a ladder up the middle under a lamp (the way out, as a hotspot), a cobbled ledge along the wall, and murky brown
  water filling the lower half, where the line goes. Listed under CR-10 and CR-5.
  *The owner's answers (2026-11-29):*
  - **Ignored, he comes back after d6 nights** (on top of the d4 days he waits).
  - **The sack takes an hour:** the player wakes in the sewers an hour later; the ladder comes up in the town square.
  - **The Guild item does nothing yet:** a keepsake with a placeholder name, marked placeholder (CR-10).
  - **After the first trip he comes rarely: at most twice a year** (a year is 112 days), once at a random time in
    each half (56 days), drawn from the `events` stream, and waits d4 nights each time: "The rat problem has
    returned." Each return is a fresh order for 20 Sewer Ratfish with no reward; the Guild item comes only the first
    time. Going down again is the payoff: the sewers are where the white items are.
  *Built 2026-11-29 (D198, history.md): a new timer form, `timer: <name> next half-year`, for the twice-a-year
  returns; hotspots at a fishing spot (the ladder, the Guild's man), drawn over the sewers' own placeholder painting,
  which is under a roof. Each "he comes" and "he's gone" is a short pop-up on arriving at the square; an unfinished
  order carries over to the next trip.*
- [x] **8.21** The owner's answers on 8.19 (2026-11-29; D196; history.md):
  - The innkeeper's first greeting still opens on arrival, as built.
  - **The inn's inside gets stairs** up to the room as a hotspot, beside the door to the square.
  - **The fence is silent scenery:** no look of its own; only the bird on it does anything (drop `fence.md`'s look
    by retiring the event, D44, or keep its id unused).
  - The event die's timing and the natural 20's flair: fine for now (9.6).
  - **A drawn d6 for events,** in the style of the desk's d20, borrowed from SuperRollies (`C:\Github\SuperRollies\src\d6.js`,
    the owner's sibling project); other dice stay a plain square for now.
  - **"Rebuilding…" stops only the piece's own d20** (its bangs); its signed die and shifting bonus keep working.
  - **A place that hides boots the player to the previous location** (where they came from), or the town's default
    spot if there is none, not to the location's first spot; the fence is no longer a place, so the log line names
    no fence.
- [x] **8.22** The owner's answers on 8.18 and 8.21 (2026-11-29; D197; history.md):
  - **The bird first comes after the player's first epic fish** (it "detects a potential customer"), not at level 4,
    on the next arrival at the square.
  - **The tally counts up:** "2 of 3 epic fish".
  - **One hand-in choice that gives everything still wanted,** worded so it can't sound like giving more than the
    order needs ("Hand over what the bird still wants", or the like), taking only up to what is missing.
  - **Later orders grow in bigger steps:** 3, then 5, then 8 of each (Claude picks how it goes on after 8, if at all).
  - **The bog: "Stand your ground" isn't a fight,** and anyone may pick it; winning reads by class: a Fighter scares
    them off, a Rogue shows them who's boss, a Wizard overwhelms them with intelligence and they run away babbling.
    The bog waits for the town to open, as built.
  - The d6's flair on a 6: as built.
  - **The inn's stairs are always there;** tapped before the room is the player's, they say it isn't theirs yet.
- [x] **8.23** Chatter (the owner, 2026-11-29; `docs/ideas.md`, "Chatter"): short lines floating above people and
  class fish in the scene, apart from 8.16's dialogue question. *The owner's answers (2026-11-29):*
  - **Content:** each speaker has a list of lines, each with optional `needs:` (flags and the rest, as events have);
    only lines whose needs are met can be picked.
  - **Speakers first:** the mechanical bird ("CUSTOMER! APPROACH ME!" while an order is open), the Guild's man
    ("A moment of your time.", and a rat-problem line on his returns), the innkeeper ("I wish I had some dwarven
    mead."), and the class fish (D114), the line floating above the fish and its aura in the water.
  - **Lines:** the owner's three, plus two or three marked placeholder lines per speaker gated by existing flags,
    listed under CR-13.
  - **Timing:** each speaker has their own once-a-minute clock, started at staggered offsets on arrival so lines
    rarely overlap (when they do, both show); a line stays about 6 seconds (the owner guessed 5–6).
  - **Look:** floating text, no box, one pale colour for every speaker with a dark outline so it reads over the
    scene; whole pixels. Not written to the log.
  - Which line is picked is cosmetic: the `scenery` stream, not `events` (D4).
  *Built 2026-11-29 (D199, history.md): one file per speaker in `content/chatter/`, named by a hotspot's or a class
  fish's `chatter`; the lines are page elements over the scene, in the dice's ivory with a dark outline.*
- [x] **8.25** Chatter that calls the player (the owner, 2026-11-30), after 8.23 (D199). Some chatter is a
  notification: a person calling the player over. Tapping that person quiets the call; the rest of chatter is life
  going on around the player. *The owner's answers (2026-11-30):*
  - **Which lines:** the calls to come over, marked per line in `content/chatter/`: the bird's CUSTOMER, DELIVERY and
    VALUED CUSTOMER, and the Guild's man's "A moment of your time." and "The rat problem has returned." Everything
    else (ORDER IN PROGRESS, the sewer lines, the innkeeper, the class fish) is life.
  - **Quiet until they want something new:** a tap on the speaker silences their call until the request changes
    (the bird's next order, or its bag ready to collect; the Guild's man's next visit); then the call comes back.
  - **Life goes on:** only the call stops; the speaker's other lines carry on.
  - **Same look, always picked first:** a call has the same pale text and the same minute clock, but while one is
    active and not quieted, it is the line that speaker says.
  *Built 2026-11-30 (history.md): `"call": true` on those five lines; the request is the met calls and what their
  needs read, so the Guild's man's calls also need `timer guild-wait`; the quiet is kept in the save (D201).*
- [x] **8.24** Will the tech stack keep up? (the owner, 2026-11-29). An investigation, a written finding, no code:
  taking `docs/ideas.md` into account (the world sim, dialogue, the town and its people, many more events and
  items), will PixiJS for the scene, plain DOM for the UI, no framework and no build step to run it keep up? Where it
  holds, where it strains (`src/main.js`'s size, the save's size, the content's count and load, the sim's cost,
  test and verify times), measured where possible, with options ranked for the owner to choose from. *Written
  2026-11-30: [docs/tech-stack.md](docs/tech-stack.md), with the owner's questions at its end.*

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

## Phase 13: The owner's answers on REVIEW.md

The owner's notes in `docs/REVIEW.md`, settled on 2026-11-30 (D202; the fish pass, D203; the town and its events, D204); more batches may follow as the owner works
through the rest. Each task stands alone, written for one agent at a time: **What** is to change, **Where** to start
looking (not every file it will touch), **Done when** says how to tell. Any order; 13.7 takes this batch's dice items
off 9.6. Each task ends with `npm test` and the checks it names passing, a line in history.md, and a REVIEW.md item for
any call the agent makes that the owner didn't (D76).

- [x] **13.1** The event meter: a d4 per cast, +1 when the hook comes up empty (D202, refines R10.2).
  - **What:** `afterCast` rolls `dice.roll4()` instead of `roll20()`; `METER_EMPTY_BONUS` 1. `METER_FIRES` stays 100
    and the `eventMeterFill` game value still scales it.
  - **Where:** `src/engine/events.js` (`afterCast`, its header comment's "a d20 per cast (+5…)"), `docs/spec.md`
    R10.2, `docs/events.md` if it gives the meter's numbers, tests that count casts to an event.
  - **Done when:** a test shows the meter fires after about 40 casts (36–46 at fill 100, no empty hooks); `npm run
    sim` re-run and the events per cast written in history.md.
  *Built 2026-12-02 (history.md): `roll4()` and +1; the meter fires a quarter as often, events per cast unchanged.*
- [x] **13.2** Event text in the log, Baldur's Gate style (D202).
  - **What:** every slide shown in the event pop-up writes its title (on the first slide) and text to the log, and the
    chosen choice as "> {choice}", in a tone of its own (a new `tone` in `src/ui/log.js`, a colour token in
    `styles.css` for both themes). The roll's lines (D192) already log; keep their order: slide, choice, roll,
    gains. Placeholder marks (°, `?ph`) carry over. Not saved, like the rest of the log.
  - **Where:** `src/main.js` (the event dialog, from about `const dialog = … $('event')`), `src/ui/log.js`,
    `styles.css`.
  - **Done when:** a verify check opens an event from the bench, picks a choice, and finds the slide's text and
    "> choice" in the log; screenshots in both themes.
  *Built 2026-12-02 (history.md): a tone `event` in `--log-event`; the title in bold, each slide once, "> choice" before its roll.*
- [x] **13.3** The first weekday rolled, the weekday hidden (D202, refines R17.6).
  - **What:** a new game rolls the first day's weekday: a d8 rerolled on 8, a new named die in `src/dice.js` in the
    style of the others (D5), from its own `deriveSeed(seed, 'weekday')` drawn once and not kept, as the start day is
    (`src/engine/state.js`, `startTime`), so no other draw shifts. Kept in the state as an optional offset (left out
    = Monday, as now): no `SAVE_VERSION`, no migration. `clock()` adds it to `weekday`. The HUD's date drops the
    weekday ("Spring 5"); the `weekday.*` strings stay, for later use.
  - **Where:** `src/engine/time.js` (`weekday`, `WEEKDAYS`), `src/engine/state.js`, `src/dice.js`, `src/main.js`
    (`hud.seasonDay`), `src/strings.js`; the Alchemist's `days` in `content/vendors/alchemist.json` read the weekday.
  - **Done when:** tests show seeds giving different first weekdays, old saves still Monday, vendor hours following
    the offset; the HUD shows no weekday.
  *Built 2026-12-02 (history.md): `firstWeekday` from `roll8Reroll8()`, read through `clockOf(state)`; "Winter 5".*
- [x] **13.4** A class fish's log lines leave out its size (D202): "A Witch Northern pike rises to the surface."
  - **What:** when the fish has a `champion`, the log's name skips the size band (`fishNameKeys`' band). Only the
    log; the tooltip, the bucket and the journal keep the full name.
  - **Where:** `src/engine/fish.js` (`fishNameKeys`), the log's fish names in `src/main.js` (`fishLink`).
  - **Done when:** a unit test for the name with and without a class.
  *Built 2026-12-02 (history.md): `fishNameKeys(fish, { log: true })`, and `link()` takes the log's name.*
- [x] **13.5** A bent fish is like all others (D202, refines D106).
  - **What:** Bend Reality still makes the fish bigger and rarer, but drops the mark: no `fish.bent` in its name, and
    `sameFish` no longer compares `bent`, so it stacks with a plain twin. The log line `log.bent` no longer names it
    "Bent" (e.g. "You bend reality around {fish}. It grows to {size} cm. +{xp} XP."). An old save's `bent: true` is
    ignored; the field can stay on old fish. Retire the `fish.bent` string rather than leave it unused.
  - **Where:** `src/engine/fish.js` (`fishNameKeys`, `sameFish`, `bendFish`), `src/strings.js`, tests on stacking.
  - **Done when:** tests: a bent fish stacks with an identical plain one, and its name has no mark.
  *Built 2026-12-02 (history.md): `bendFish` sets no mark; the `fish.bent` string removed.*
- [x] **13.6** The rift fish's line (D202): just "This fish is not from here.", straight after the catch line.
  - **What:** `log.rift` becomes "This fish is not from here."; check the `rift` event comes right after the catch's
    line in the log, and move it there if not.
  - **Where:** `src/strings.js` (`log.rift`), the event order in `src/engine/game.js` and `logEvents` in `src/main.js`.
  - **Done when:** a test or verify check sees the two lines in that order.
  *Built 2026-12-02 (history.md): the new line; the `rift` event already came straight after `caught`.*
- [x] **13.7** The dice (D202, refines D99, D128). Takes this batch's items off 9.6.
  - **What:** (a) **everything waits for the dice:** the bucket's count, the XP bar and anything else that changes at
    the strike (a level-up too) change when the dice land, as the log already does; (b) **a natural 20 is gold on
    the player's die** (`DICE_COLOURS.gold`, as the title's die, outlined to read on ivory) and **red on the
    opposing die** (`crit`, the fish's teal die); (c) **in the dive, the player's dice under and the fish's over**,
    as above water.
  - **Where:** `src/main.js` (the trap at the top: what waits for the dice, `body[data-dice]`), `src/scene/dice.js`
    (`DICE_COLOURS`, `drawDie`), the dive's dice (D128).
  - **Done when:** verify checks that the bucket count and XP bar don't change until `data-dice` goes; screenshots of
    a natural 20 on both dice and of the dive's dice.
  - **Bug (the owner, 2026-12-02):** in the dive, tapping a fish to try for it shows square dice, not d20s. Fix
    with (c).
  *Built 2026-12-02 (history.md): the HUD and panes held until the dice land, a gold and a red 20, the desk's d20s in the dive (they had always been page badges).*
- [x] **13.8** Reading windows (D202, refines D111): right-click to read.
  - **What:** an item with `page` text (the lorebook's pages, `content/items/lorebook-page-*.json`) opens a reading
    window on right-click, or a long press on a phone (as D163 equips), instead of showing its text in the tooltip.
    Copy WoW's book frame (D29): a parchment page, the item's name as the title, a close button, page turns once a
    text is longer than a page. The tooltip's hint reads "Right-click to read" / "Long press to read" by the pointer
    last used, as D163's hints do. A placeholder look (flat colours), listed under the creative task for UI art.
  - **Where:** the bags and their tooltips (`src/ui/`), `src/main.js`, `styles.css`, `src/strings.js`.
  - **Done when:** verify opens a page from the bags by right-click and by a long press on the phone viewport,
    screenshots in both themes; the tooltip no longer holds the text.
  *Built 2026-12-02 (history.md): `src/ui/book.js`, pages cut by measuring; a placeholder look under the new CR-20.*
- [x] **13.9** A list of knobs (D202): `knobs.md` in `docs/`, generated.
  - **What:** `npm run knobs` (a new `knobs.mjs` in `tools/`) writes every tunable number with its value, what it does (one line)
    and where it lives: every key of `content/rules/*.json` (descriptions from their schema, or a line added there)
    and the constants in `src/` marked as knobs (a tag in their doc comment, e.g. `@knob`; mark the obvious ones:
    `METER_FIRES`, `ROLL_MS`, `WAVE_LEVELS`, `SKY_SIZE`…), grouped by area as `docs/areas.md` is. A test fails while
    it is behind, as for `npm run areas` (D184).
  - **Where:** `tools/areas.mjs` as the model, `test/docs.test.js`, `package.json`, CLAUDE.md's docs list and
    commands, README.md.
  - **Done when:** the file lists them all, the test catches a changed value, and CLAUDE.md says to mark a new knob.
  *Built 2026-12-02 (history.md): `tools/knobs.mjs`, 148 knobs (92 rules keys, 42 constants marked `@knob`).*
- [x] **13.10** A UI style guide (D202): `ui.md` in `docs/`, a finding first.
  - **What:** written from what exists: the colour tokens in `styles.css` per theme (rarity, good and bad, muted,
    tooltips, panels), fonts and sizes, whole-pixel rules (D10), and the WoW patterns copied so far (D29: tooltips,
    the flyout D164, hints D163, the chat-frame log), with the decisions behind each; questions for the owner at its
    end. No code changes.
  - **Where:** `styles.css`, `docs/decisions.md`, `docs/art.md` (the scene's style, which this mirrors for the UI).
  - **Done when:** written, listed in CLAUDE.md's docs list and the area index (`tools/areas.mjs`).
  *Written 2026-12-02: [docs/ui.md](docs/ui.md), with ten things that don't agree and the owner's questions as
  multiple choice at its end.*
- [x] **13.11** The marbled lungfish borrows the European eel's weight numbers (D203, refines D146).
  - **What:** its `lengthWeight` takes _Anguilla anguilla_'s `a` and `b` (as `content/fish/electric-eel.json` does),
    `from` saying so; about 20 kg at 2 m instead of 52.
  - **Where:** `content/fish/marbled-lungfish.json`, then `npm run content`; `docs/sources.md` ("Weight from length").
  - **Done when:** `npm test` passes and sources.md no longer calls it heavy.
  *Built 2026-12-02 (history.md): `a` 0.00095, `b` 3.17 from _Anguilla anguilla_; about 19 kg at 2 m.*
- [x] **13.12** The scholar as a guest at the inn (D203, refines D111).
  - **What:** once the player holds a lorebook page, the scholar sits at the inn's round table: a hotspot to tap and
    talk to (as the innkeeper is, D194), his face from `content/people/`, with chatter in `content/chatter/` whose
    call ("Those pages... may I?") is quieted by a tap (D201), and a life line or two. Tapping opens the hand-in
    (the event's slides as now: all three pages for 100 XP and ten worms, or "not yet"). He leaves after the
    hand-in. The shore pop-up goes: `content/events/the-scholar.md` stops being a meter or `needs` event (retire it
    and write a new one if the trigger can't change in place, D44). Placeholder words (CR-13).
  - **Where:** `content/events/the-scholar.md`, the inn's hotspots (`src/engine/hotspots.js`, the inn's view),
    `content/chatter/`, `docs/events.md` for the trigger words.
  - **Done when:** tests: holding a page puts him at the table, the hand-in clears him; a verify check taps him in
    the inn; no pop-up on the shore.
  *Built 2026-12-02 (history.md): `the-scholar` became `trigger: tap` in place; a `scholar` hotspot at the round table.*
- [x] **13.13** Plain fish in the bucket (D203, refines D146, D114).
  - **What:** `sameFish` ignores `condition`, so same species, subname, length and band share a slot; the slot keeps
    the first fish's condition (records are taken at the catch, so nothing is lost). A caught class fish goes into
    the bucket without its `champion` (its class leaves its name and it stacks with plain twins); the journal's
    class tally (`book.champions`) still counts it. Lines before and at the catch still name its class.
  - **Where:** `src/engine/fish.js` (`sameFish`), `src/engine/game.js` (the catch, `catchFish`, the champion branch).
    Goes with 13.5 (bent fish), which touches the same function.
  - **Done when:** tests: two fish of different condition stack; a caught Witch pike stacks with a plain pike of the
    same size and the class tally still goes up.
  *Built 2026-12-02 (history.md): the class is stripped in `catchFish` and `light`; `sameFish` still compares it, for
  old saves' class fish (REVIEW.md asks).*
- [x] **13.14** The aquarium: hiding by the actual fish, and live food (D203, refines D152).
  - **What:** a fish hides from a predator only if it is under half that predator's actual length (the meal rule),
    not by the species' middle lengths. Feeding takes, in order: a live bait from the bags (worms, maggots,
    crayfish, shrimp, live frog, small fish), else the smallest bucket fish the predator could eat; with neither,
    Feed is refused with a line saying what it needs. Nothing in the tank is protected from being eaten.
  - **Where:** `src/scene/swim.js` (the hiding check, `hideRatio`), `content/rules/tank.json`, the tank's feeding in
    `src/engine/` and its button in `src/main.js`, the bait items in `content/items/` (mark them live, e.g.
    `"live": true` in the schema).
  - **Done when:** tests for the food order and the refusal; a verify check feeds a tank with a predator.
  *Built 2026-12-02 (history.md): `"live": true` on six baits; `tankFood` picks; `hideRatio` gone, hiding uses `preyRatio`.*
- [x] **13.15** The Conservationist counts each fish once (D203, refines D140).
  - **What:** a fish let go marks itself (e.g. `released: true` on the fish in the pool); letting it go again adds
    nothing to the count or the 10th/20th hints. Both ways of letting go (the fish's options and the full bucket).
  - **Where:** the release in `src/engine/game.js`, the pool (`src/engine/pool.js`).
  - **Done when:** a test catches, lets go, Recalls and lets go the same fish, counting one.
  *Built 2026-12-02 (history.md): `released: true` on the fish let go; a bucket slot counts its marked fish.*
- [x] **13.16** Retire the old school lists (D203, refines D154).
  - **What:** the school features get `"retired": true` (ids stay, D44); `schools` in `content/rules/spawning.json`
    and its schema go; the dev bench stops offering them. Check nothing in play reads them first.
  - **Where:** `content/features/*-school.json`, `content/rules/spawning.json`,
    `src/dev.js`, `npm run content`.
  - **Done when:** `npm test` and `npm run verify` pass; the bench lists no schools.
  *Built 2026-12-02 (history.md): all school features retired and off the spots' lists; the bench skips retired ones.*
- [x] **13.17** "Any depth" on the adjustable line (D203, refines D148).
  - **What:** a fifth choice in the line's window, back to every depth alike; the action bar shows a dash, as when
    unset.
  - **Where:** the line's window and button in `src/main.js` / `src/ui/`, the depth in the engine.
  - **Done when:** a test sets a depth and clears it; a verify screenshot of the window.
  *Built 2026-12-02 (history.md): a fifth radio, "Any depth", below the drawn line; `setLineDepth(state, null)`.*
- [x] **13.18** Predators may eat any pool fish (D203, refines D157).
  - **What:** the pool's predators no longer skip fish that got away or were let go; the "known" fish can be eaten
    like the rest.
  - **Where:** the pool's turn in `src/engine/pool.js` (`eat`).
  - **Done when:** a test sees a met fish eaten.
  *Built 2026-12-02 (history.md): the prey no longer has to be wild.*
- [x] **13.19** The Guild's man leaves without a word (D204, refines D198).
  - **What:** `guild-man-gone` and `guild-man-leaves` show nothing: their effects (`clear: guild-wait`, and
    `timer: guild-call d6 days` or `next half-year`) happen silently once `guild-wait` runs out, counted from then
    rather than from the next arrival at the square. Either the engine runs a pop-up-less event (a front-matter word
    such as `silent: true`, written up in `docs/events.md`), or the engine clears the wait itself; pick the smaller.
    His first coming stays a pop-up.
  - **Where:** `content/events/guild-man-gone.md`, `content/events/guild-man-leaves.md`, `src/engine/events.js`,
    `tools/event-text.mjs` if a word is added.
  - **Done when:** tests: he is gone and his return timer set with no event shown, whether or not the player comes by.
  *Built 2026-12-02 (history.md): `silent: true`, taken unseen on arriving or casting, counted from the wait's end.*
- [x] **13.20** The room is always the player's (D204, refines D197).
  - **What:** the inn's stairs always go up to the room; the room is known from the start of a town visit, not from
    the innkeeper's first talk. `content/events/inn-stairs.md` is retired (D44) and the stairs hotspot loses its
    `otherwise`. The innkeeper's `learn: spot town room` lines stay harmless or go.
  - **Where:** `content/locations/town.json` (the `stairs` hotspot), `content/events/inn-stairs.md`,
    `content/events/innkeeper-first.md`, what learns the town's spots when the town opens.
  - **Done when:** a test or verify check climbs the stairs before talking to the innkeeper.
  *Built 2026-12-02 (history.md): the room has no `learnAfter`, the stairs no `otherwise`; `inn-stairs` retired.*
- [x] **13.21** No log line when a place hides (D204, refines D196).
  - **What:** the player is still sent back (to the square, or where a new game starts), silently; `log.place-hid`
    goes from `src/strings.js` and from where it is logged.
  - **Where:** `src/strings.js`, `src/main.js` (`logEvents`), the engine's event for it.
  - **Done when:** `npm test` passes and the string is gone.
  *Built 2026-12-02 (history.md): the event stays, unlogged; `log.place-hid` removed.*
- [x] **13.22** The junk collector: random tales, and empty bags (D204, refines D200).
  - **What:** each trade tells a tale she hasn't told yet, picked at random from the events stream (D4), not in
    order; once all ten are told, "I've told you all I know" (placeholder). With no junk in the bags she only says
    she wants junk: no trade choice, no tale; she still sets her 4d10 + 10 days away. Likely needs a small event
    word or two: a requirement for having junk (e.g. `needs: junk`) and a way to pick an untold line at random (e.g.
    a flag per tale and a roll among those not set); write them up in `docs/events.md`.
  - **Where:** `content/events/junk-collector.md`, `tools/event-text.mjs`, `src/engine/events.js`, `docs/events.md`.
  - **Done when:** tests: ten trades tell ten different tales, the eleventh says she's told all; with no junk there
    is no trade and no tale, and her timer is set.
  *Built 2026-12-02 (history.md): new words `needs: junk` / `no-junk` and `pick:`; save version 32.*
- [x] **13.23** The owner's bug: a grey square with "10" over the title scene after leaving a game for the menu.
  - **What:** find what is left over from play on the title's water, and why leaving doesn't clear it.
  - **Where:** `src/main.js` (`toTitle`, `render`), the bars over the scene.
  - **Done when:** a verify check plays a cast, goes back to the menu, and finds nothing left on the title.
  *Fixed 2026-12-02 (history.md): the action bar and buff bar, never emptied without a game; now they are.*

## From our talks, not yet planned

Ideas the owner and Claude have talked over, written down so they have a place, but not yet a task or an order. A
line becomes a task once the owner picks it and answers its questions.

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

**The sky in the game.** Each is on the art sheet only so far:
- **The special sky** (D173), the magic of the land: how the game brings it (a weather, an event, a place?), and how
  it looks by day.
- **The blood moon** (D174): how often the game brings one, and whether it does anything beyond the look.
- **The green sun** (D175): how the game brings one on a cloudless, dry summer day, and whether it does anything
  beyond the look.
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
- **The junk collector (8.12)** offers her trade whether or not the bags hold any junk (no event word asks for "any
  junk"): with none, nothing goes, nothing comes, and she tells her next tale all the same. Her coming from the
  meter at the three spots has been tested in node only; the browser check starts her from the bench.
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
  sewers' names (`the City's sewers`, `the outflow`).*
- [ ] **CR-12** Names: the spots (placeholder names since D101), the "Greedy" and "Bent" marks on fish (D106), and the
  perks' names and texts (all Claude's). *From Phase 11: the Conservationist's and Look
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
