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

**Where things stand (2026-12-02):** Phases 1 to 7, 10, 12 and 13 are done, and so are the testers' fixes (T.1–T.4);
Phases 8, 9 and 11 have a few tasks each still open, listed below. Since Phase 12: the open water as the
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
they want something new; then, on 2026-12-02, Phase 13, the owner's answers on REVIEW.md (D202–D204), 23 tasks: the event
meter a d4 per cast; event text in the log; the first weekday rolled and hidden; plain, bent and class fish stacking
together; the dice, with everything waiting for them, a gold and a red natural 20, and the dive's d20s; reading windows
for the lorebook's pages (`src/ui/book.js`); `docs/knobs.md` (`npm run knobs`) and `docs/ui.md`, the UI style guide; the
scholar as a guest at the inn; the aquarium's live food; the Guild's man leaving silently; the junk collector's tales
at random; the verify server fix (Windows left node processes behind); and the owner's two bugs (the dive's square
dice, the title's grey square). The owner's questions from it are in [docs/REVIEW.md](docs/REVIEW.md) and
[docs/ui.md](docs/ui.md). Beyond them, the open tasks below and the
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
the stew; Phase 12, the map, the sun and the moon, the sky and its clouds; Phase 13, the owner's answers on REVIEW.md; Phase 14's first minigame (14.1); the testers' fixes, T.1–T.4. The done tasks of the phases below are there too.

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
`lose: 1d6 fish` (D209), with its testbed on the art sheet.

- [x] **14.3** The water devil: **fish-bombs**, a minigame **drawn on the scene** (the spot's painting still showing).
  The owner made it first as a stand-alone page with Claude desktop (a canvas game, "Bomb Toss", 800×560); this is
  that spec converted. *The owner's answers (2026-12-04)* are folded in; where the spec and these differ, these win.
  - **The game.** A blue water devil (a placeholder in code: a blue square with horns, CR-21) stands on the water
    **halfway between the bottom edge and the spot's horizon**, at a rolled x in the play area. He lobs **exploding
    fish** at the player, who is the bottom edge. Each side has **3 hearts: the devil's at the top of the scene, the
    player's at the bottom.** Whoever reaches 0 first loses. Clicking or tapping a fish throws it back.
  - **Depth (R7.3: never scaled).** A fish swaps between **5 sizes drawn in code** (a dark blob fish with a sparking
    fuse, CR-21) as it comes closer, and **each size is a toss-back band on a d20**: smallest, above the devil's line,
    can't be thrown back; then, in four equal bands from the devil's line down to the bottom, **20 (5%), 19+ (10%),
    18+ (15%), 17+ (20%)**. A fish thrown back shrinks again as it flies away.
  - **The toss-back roll** is a plain d20, no stats, **shown**: "19+" floats up, then the number and "Hit!" or
    "Missed". It follows the **show dice setting** (D99): with dice on, a small d20 rolls over the scene; with them
    off, only the text. The owner may drop the die if it's too noisy. The roll is decided at the click.
    - **Hit:** the fish arcs back (0.75–1.0 s, its own gravity) to the devil, explodes, the devil loses a heart and
      flashes white.
    - **Miss:** it arcs to a point to the devil's left or right and above him, and bursts harmlessly in the air a
      moment later.
    - A fish on its way back can't be clicked and never costs the player a heart.
  - **Randomness (D4, D53).** Pure dice, never `Math.random`: `rollMinigame` rolls a **seed** from the `minigames`
    stream when the choice is taken, and the page draws everything from it in order (landing points, arcs, the devil's
    moves, red fish, the toss-back d20s). A reload mid-game is a loss, as for fish-swim (D206), so nothing can be
    rerolled. The physics are plain functions of the time gone by (D7), so the tests can play a run.
  - **The devil's throws** ramp with the time played `t` (seconds, pauses not counted), as the spec: gravity
    `520 + min(380, 5t)`, a throw every `max(0.75, 2.1 − 0.025t) × 0.8–1.2` s, at most `min(4, 1 + floor(t/18))` fish
    in the air. A throw starts at the devil, rises 70…(a spec margin) above him and falls to a rolled x.
  - **Red fish:** a counter, 1 or 2 (even odds), drawn on it. None before 6 s, then a chance of
    `min(0.40, 0.12 + 0.006t)`. A click takes 1 off and bumps it upwards on a new arc with a sideways push; after a bump
    it ignores clicks for 0.12 s, so a double click counts once. At 0 it's a plain fish ("Armed!") and can be thrown back.
  - **Forgiving clicks:** a click hits a fish within its radius + a margin of the fish **or of where it was over the
    last ~100 ms**; of several, the closest. A gold ring on a hit, a faint ring where a miss landed.
  - **Walls: the visible scene's edges** (the owner's pick), not the play area's: on a wide screen the scene is wider
    (D93), so the game plays a little differently by device. A fish coming in bounces (sideways speed reversed, ×0.8, a
    splash); one going back doesn't.
  - **The ground:** a fish reaching the bottom **fizzles for 0.15 s**, still clickable at the full 17+; otherwise it
    explodes, the scene shakes, and the player loses a heart.
  - **A heart lost, either side:** every fish in the air bursts, and a pause of ~1.3 s: the devil fades out, moves at
    least the spec's 160 (scaled) from where he was, and fades in. Input is ignored through the pause and once it's
    over.
  - **Start and end as fish-swim:** a hint ("Tap a fish to throw it back", a placeholder), nothing thrown until the
    first tap, the event's win or loss slide straight after. No rules card, no Play again.
  - **Tuning.** All numbers in one `@knob` object in `src/engine/minigames.js`. The spec's distances are scaled by
    the play area's height over the spec's (256/560); its times kept. The devil-to-bottom drop is shorter here than in
    the spec, so the feel will differ: **a testbed on the art sheet** (a playable section with sliders for gravity,
    the throw rate, fish in the air, the click margin and so on) for the owner to tune by hand, then the numbers go
    back into the knob object.
  - **The event**, a placeholder (`placeholder: true`): a meter event at the lake's **open water**. The devil wins
    or loses through a choice's `play: fish-bombs else …`.
    - **Win:** the devil dies, tasting his own medicine. The player gets **[Arcana of Fish Explosions]**, a new item of
      common (white) rarity, later one of the ingredients the scrap dealer turns into a trinket (not built now; a line
      under "From our talks"). He never comes back.
    - **Lose:** the devil takes **1d6 of the player's fish** to turn into fish bombs (a new rolled count,
      `lose: 1d6 fish`, from the choice's `events` stream), and **comes back for revenge up to two more times**: after
      a **rolled wait** (a timer, as the junk collector's, a placeholder 1d6 + 2 days) he is back in the open water's
      meter draw, not guaranteed to be the next event. Each return is the game again; a win at any of them is the win
      above. Lost three times, he is gone for good.
  - **New words** in `docs/events.md`: `play: fish-bombs`, and the rolled count on `lose:` fish.
  - Placeholders under CR-21 (the devil, the fish in 5 sizes, the red fish, the hearts, the hint, the effects) and
    CR-n writing for the event; guesses in REVIEW.md (the game's name `fish-bombs`, the return wait, the scaled
    numbers, the hint's words).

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
  when caught on the line: grabbed in the Fighter's dive it goes in the bucket with no word.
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
- [ ] **CR-21** The minigames' art (14.1). *Placeholders:* fish-swim's obstacles, plain bars in `src/scene/minigames.js`
  (a brown root from the top, green reeds from the bottom, each with a dark edge), and its water, the dive's bands with no
  shafts or weed; the hint "Tap to swim" in the dive timer's box. *From 14.3, fish-bombs, all drawn in code in
  `src/scene/minigames.js`:* the water devil (a blue square with cream horns, yellow eyes and a grin, a line of foam at
  his feet; white when hit); his fish in five sizes (a dark round blob with a tail, a fuse and a two-colour spark; a
  red one with its counter in a 3×5 digit; white flicker while it fizzles); the hearts (7×6, red or dark); the rings
  (gold on a fish, faint where a tap missed), the wall splash, the air burst and the explosion (rings of pixels and a
  dithered disc); the shake (one or two whole pixels); the hint "Tap a fish to throw it back" and the floating words
  ("19+", "17 Hit!", "17 Missed", "Armed!") in `src/strings.js`.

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
  Explosions' flavour.*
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
