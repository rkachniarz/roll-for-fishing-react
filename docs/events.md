# Writing events

An event is a pop-up with slides and choices (R10). Each one is a text file in `content/events/`, named after its id:
`content/events/frog.md`. Run `npm run content` after editing; it reports mistakes with their line number. The format
is D45 and D84; the code that reads it is `tools/event-text.mjs`.

**Not here:** event ideas (`docs/ideas.md`), why a word works as it does (`docs/decisions.md`).

## A whole event

```
---
id: frog
title: A froggy encounter
---

## start
You see a frog in the shallow water, just outside your reach.

- Observe it closely -> observe
- Ignore it -> end
- Attempt to catch the frog -> lunge
  needs: class rogue-fisher

## observe
After a moment, a wave of calm washes over you. Everything is going to be alright.

- Thank you, frog -> end
  gain: 2 luck

## lunge
You lunge forward and get wet, and it's like it was never there.

- Well, shit. -> end
  lose: 1 luck
```

## The parts

**Front matter**, between the `---` lines:

| Key | | |
|---|---|---|
| `id` | required | lowercase-with-dashes, the same as the file name. Permanent once released (D44). |
| `title` | required | Shown at the top of the dialog. |
| `once` | `true` / `false` | Default `true`: it happens only once per game. `false` lets it happen again. |
| `again` | `50 casts` / `3 days` | A visitor who comes back: it can happen again, but not until that many casts or game days have passed since it last started. Leave `once` out. A wait rolled anew each time is a timer instead (below, "A visitor away for a rolled time"). |
| `trigger` | `meter` / `item` / `needs` / `arrive` / `tap` | What starts it; one per event, see below. Default `meter`. |
| `needs` | any number of lines | Requirements for it to start at all, in the words below. |
| `art` | a name | The picture in the round portrait beside the title: the 64×64 icon `event/<name>` in `src/scene/icons.js` (D142). Optional: without one, an old scroll. |
| `face` | a person's id | Someone's face in the portrait instead of a picture, with their name under the title (`Name the Role`, D188): a townsperson in `content/people/` (8.13, D187), as `face: innkeeper`. An event has `art` or `face`, not both. |
| `kept` | flag, counter or timer names | Names this event sets that nothing reads yet, on purpose: a record, or a hook for a quest still to come (8.31, D238). `npm run content` warns of any other name set and never read, and refuses one read and never set; say why in a `#` comment above it. Every chain of names is mapped in [quests.md](quests.md). |
| `stranger` | `carpet-man human m` | Someone the text names with `{stranger}` (8.30, D231): a label, and if you like their people (`human`, `dwarf`, `orc`) and `m` or `f`. They are rolled from the game's seed and the label, a name from the owner's lists, so every event with the same label names the same person all game, and another game someone else: the drunk names the man the bog's carpet holds, both with `stranger: carpet-man human m`. Nothing is saved. |
| `placeholder` | `true` | Claude's stand-in, to be rewritten (D124): listed in `docs/placeholders.md`, marked with a ° under `?ph`. |
| `retired` | `true` | No longer used: it never opens, but its id stays (D44). Never delete an event file. |

A line in the front matter starting with `#` is a note to yourself; the game ignores it.

**Slides** start with `## slide-id`. The first slide is where the event begins. The text under the heading is what
the player reads; a blank line starts a new paragraph. `end` is reserved.

**Choices** are bullets after a slide's text: `- What the player says -> next-slide`, or `-> end` to close the
event. A `*` works as the bullet too. The lines indented under a choice are its requirements and effects, one per line, in the order they apply.

A choice whose requirements aren't met is **hidden**, so give every slide at least one choice without requirements,
or a player could be stuck (`npm run content` warns about that).

## Requirements: `needs:` (D195, D197, D200)

| Words | Met when |
|---|---|
| `needs: class rogue-fisher` | the player is of that class (`content/classes/`) |
| `needs: gender f` / `needs: gender m` | the player is female or male |
| `needs: people dwarf` / `needs: people dwarf orc` | the player is of that people, or of any of those named: `human`, `dwarf`, `orc` (8.15, D277). To close a choice to some peoples, or give a different reward by people: one choice per people, each with its own `needs: people` |
| `needs: location lake` | the player is at that location (`content/locations/`) |
| `needs: spot upper-river` | the player is at that spot of a location |
| `needs: level 3` | the player is at least level 3 |
| `needs: luck 2` | Luck is at least 2 (R6.7) |
| `needs: item iron-key` / `needs: item bent-fork 3` | that many of the item are in the bags (default 1) |
| `needs: flag met-the-frog` | the flag is set |
| `needs: no-flag met-the-frog` | the flag is not set |
| `needs: season winter` | it is that season (`content/weather/`) |
| `needs: time dawn` | night, dawn, morning, noon, afternoon, sunset or evening (the words on the HUD) |
| `needs: caught northern-pike 10` | at least 10 northern pike caught, ever (the accomplishments book) |
| `needs: caught epic 1` | at least 1 fish of exactly that rarity caught, ever, as `fish epic` counts them (8.22); a fish the Bender bends counts as the rarity it is now |
| `needs: fish` / `needs: fish 3` / `needs: fish roach 3` | that many fish in the bucket (default 1), of that species if named |
| `needs: fish epic 3` | that many fish of exactly that rarity: `poor`, `common`, `uncommon`, `rare`, `epic`, `legendary` (D195; a legendary fish is not an epic one) |
| `needs: set old-lorebook 2` / `needs: set old-lorebook all` | that many different pieces of the set are in the bags, or every one |
| `needs: count cat-trust 5+` | a counter (see `add:`) is at that amount: `5` exactly, `5+`, `5-`, `3..8`, as the weather |
| `needs: count bird-epic bird-order+` | a counter against another (8.22): `bird-order` the same, `bird-order+` at least, `bird-order-` at most |
| `needs: wind 3+` | the weather now: `temperature`, `wind`, `clouds` or `precipitation`, with an amount |
| `needs: vendor alchemist open` | the vendor is in now; or `asleep`, `away` (off getting ingredients) or `closed` (not a day they work), R17.6 |
| `needs: perk aquarium` | the player has taken the perk |
| `needs: weekday fri` | it is that day of the week: `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun` |
| `needs: days 3+` | at least 3 whole days have gone by since the new game began (D229): from the fourth day on. Amounts as the weather's; a game saved before this was added counts as having played long enough |
| `needs: timer bird-away` | the timer (see `timer:`) is running |
| `needs: timer-done bird-away` | the timer was set and has run out (a timer never set, or cleared, is neither) |
| `needs: no-timer junk-away` | the timer is not running: never set, cleared, or run out (8.12): a visitor away for a rolled time, below |
| `needs: in-inn drunk` | the named person (`content/people/`) is in the inn now by its list (8.34, D256): the regulars' figures there stand only while it has them in |
| `needs: harvest 2 bad` / `needs: harvest any exceptional` | that ring of farms' harvest (1 to 4, nearest first), or any ring's, was graded so at the last harvest: `bad`, `good` or `exceptional`; every ring is good before a game's first harvest (8.35, D259) |
| `needs: news tense` / `needs: news royal-wedding` | the City's mood (`calm`, `tense`, `celebrating`, `grieving`) or its reason (content/rules/city.json), as the inn has heard it: the newest news a traveller has brought, which may be weeks behind the City's true mood; before any, the start's, Calm (8.38, D260) |
| `needs: news ferrstad tense` / `needs: news ferrstad mine-collapse` | Ferrstad's mood or its reason (content/rules/ferrstad.json), as the inn has heard it from dwarf travellers, the only ones who carry it: often weeks behind, as dwarves come seldom; before any, the start's, Calm (8.42, D263) |
| `needs: junk` / `needs: no-junk` | at least one useless junk item (grey, what `trade: junk` takes) is in the bags, or none is (13.22): the junk collector's trade shows only with junk to trade |

**Weather amounts:** `3` exactly, `3+` at least, `3-` at most, `2..4` between (both included). Wind, clouds and
precipitation go from 0 to 5, as the bench shows them; precipitation is rain or snow, by the temperature. Temperature
is a number, and can go below 0. The words: wind None, Light, Moderate, Considerable, Strong, Extreme; clouds Clear, A
few, Scattered, Mostly cloudy, Overcast, Black; precipitation None, Moist air, Light, Constant, Intense, Extreme;
temperature up to 0 Extremely cold, 1–3 Cold, 4–6 Moderate, 7–9 Just right, 10–12 Warm, 13–14 Hot, then Extremely
hot (`content/rules/weather-scales.json`).

## The words in the text: placeholders

Slide text, choices and the title can use these; they're filled in when the slide opens.

| Write | Becomes |
|---|---|
| `{name}` | the player's name |
| `{class}` | the player's class, as it reads for their gender: Rogue Fisherwoman |
| `{level}` | the player's level |
| `{location}` / `{Location}` | where the player is: the Lake / The Lake |
| `{season}` / `{Season}` | the season: spring / Spring |
| `{time}` / `{Time}` | the time of day, as on the HUD: dawn / Dawn |
| `{weather}` / `{Weather}` | the weather's name: clear and nippy / Clear and nippy |
| `{race}` / `{Race}` | the player's people, as picked in the creator: dwarf / Dwarf (8.30) |
| `{race\|friend}` / `{Race\|Friend}` | the same, except to one of the player's own people: then the word after the bar, as written (8.15, D277). No one calls someone of their own people by their people, so in an event with a `face:` (a person speaking) a bare `{race}` is refused: write `{race\|word}`. Without a face (a fish's voice, a cat, the telling) there is no people to match, and the bar's word is never said |
| `{stranger}` | the full name of the event's stranger, the person its front matter's `stranger:` names (8.30); `npm run content` refuses it in an event with no `stranger:` |
| `{cat}` | a name the player typed (D250): any word a choice's `name:` names, in every event; before it is named, the word itself, capitalised (`Cat`) |

The capitalised ones are for the start of a sentence. `npm run content` reports any other `{word}`, so a typo can't
slip through. More can be added (code work, D42); say which.

## Text that depends on something: `[ ]`

Square brackets hold text that shows only when its requirements are met, in the same words as `needs:`:

```
You stand on the sandy shore. [precipitation 3+: Your clothes are getting wet, but you don't care.]
```

- After a `|`, what shows otherwise: `[time night: The moon is out. | The sun is high.]`
- Several requirements, separated by commas, must all be met: `[time night, wind 3+: The wind howls in the dark.]`
- Mid-sentence works: `The water is [temperature 0-: frozen solid | cold and dark].`
- Gendered words: `Good day, [gender f: madam | sir].`
- They work in choices too: `- [gender f: Curtsy | Bow] -> greet`
- Brackets can't go inside each other. For a bracket or a `|` as a character, write `\[`, `\]` or `\|`.

They are checked when the slide opens. If a condition shows nothing, the spaces around it are tidied, so
`Hello. [wind 9+: It howls.] Bye.` reads "Hello. Bye." in calm weather.

## Effects (D197, D207, D209)

| Words | Does |
|---|---|
| `gain: 2 luck` / `lose: 1 luck` | changes Luck, which the player never sees |
| `gain: 50 xp` | XP, with a level-up if it is enough; the log says so |
| `gain: iron-key` / `gain: 3 bread-crumbs` | puts items in the bags; the log says so |
| `lose: bent-fork` / `lose: 2 bent-fork` | takes items out of the bags (equipped ones are safe); the log says so |
| `set: met-the-frog` / `clear: met-the-frog` | sets or clears a flag, for later events and quests (`clear:` stops a timer of the name too) |
| `add: cat-trust 1` / `add: cat-trust -2` | a counter goes up or down; it starts at 0, and `clear:` sets it back |
| `lose: fish` / `lose: 3 fish` | takes fish from the bucket, the least valuable first (lowest rarity, then smallest); the log says so |
| `lose: 1d6 fish` / `lose: d6 fish roach` | as many as a die rolls (14.3): any die a `roll:` can name, `1d6` the same as `d6`, rolled from the `events` stream when the choice is taken; then as `lose: 3 fish` (the water devil's toll) |
| `lose: 10 fish roach` | that many of a species, the smallest first |
| `lose: set old-lorebook` | every piece of the set in the bags, handed in; the log says so |
| `lose: rarest fish` / `lose: 2 rarest fish` | the rarest fish in the bucket, the biggest if there's a tie (the cat's theft) |
| `lose: 3 fish epic` | that many fish of exactly that rarity, the least valuable first; the log says so |
| `lose: half fish` | half the fish in the bucket, rounded up, each picked at random; the log says so |
| `lose: all fish` | every fish in the bucket, and one waiting for room in it (8.30, D231: Blackscale's ride); the log says so |
| `gain: fish blackscale` | one of the species straight into the bucket, with no catch roll (8.30, D231): rolled as `catch:` rolls it, its size and XP as a catch's, in the book; a full bucket asks which to let go. The log says "You land …". One fish; an event that names one also makes it found at the place (`npm run content` doesn't ask a spot to list it) |
| `lose: fish epic tally bird-epic to bird-order` / `lose: elven-cogwheel tally bird-cogs to 3` | a hand-in toward an order (8.22): only as many as the counter still lacks of the number or other counter after `to`, as many as there are, and the counter goes up by as many as went; see below |
| `gain: table goblin-gear` | one reward from a loot table, picked by weight (below); the log says so |
| `roll: d20 + luck 14+ else run` | rolls a die: the choice goes to its arrow if the total reaches the target, else to the slide named (below) |
| `play: fish-swim pumpkinseed else sank` / `play: fish-bombs else lost` | switches to a minigame: a win goes to the arrow, a loss to the slide named (below) |
| `pool: pumpkinseed biggest event swimmer-caught` | a fish of the species joins the pool here, met (it stays its days, as one let go); `biggest` at the most the species grows; with `event`, catching it starts that event, a `trigger: catch` one (14.2) |
| `release: fish` | in a `trigger: catch` event: the fish caught goes from the bucket back to the water for good, not into the pool (14.2) |
| `catch: pumpkinseed else got-away` | a catch roll at once: landed, the fish goes in the bucket and the choice to its arrow; else to the slide named (below) |
| `timer: bird-away d6 days` / `timer: guard d6+3 casts while here` / `timer: guild-call next half-year` / `timer: cat-fed till sunrise` | starts a timer, see below; `clear: bird-away` stops it |
| `name: cat` | the player types a name as they take the choice (D250): a field above its button, which stays greyed until something is typed; Enter takes it. Kept in the save, cleaned (spaces tidied, at most 20 characters), and read as `{cat}` in any event from then on. One word, no dashes, not a text word already there (`name`, `race`…); one per choice |
| `go: river` / `go: river upper-river` | moves the player there, to the first spot if none is named; the log says so. A spot out of the demo (D228) lands them where a new game starts instead |
| `lock:` / `unlock:` | the player can't leave the location they're at (other spots there are fine) until an event says `unlock:`. The event should say why (R10.8) |
| `learn: spot river lower-river` / `learn: fish lake wels-catfish` / `learn: item lake iron-key` | the player learns it's there: a spot shows on the map (the log says so), a fish or item in the journal as not yet found. An event that tells of a spot out of the demo, or needs one, can't start while it is off (D228) |
| `open: mage-tower` / `close: mage-tower` | a hidden location shows on the map, or a quest's location is gone from it (a player there goes back to where a new game starts); the log says so |
| `trade: junk junk-collector` | every useless junk item in the bags goes, and their values, added up, pick the reward from the table (below) |
| `pick: junk-tale 10` | one of 1 to 10 not picked before, at random from the `events` stream: sets the flag `junk-tale-3` and the counter `junk-tale` to 3; once all ten are picked, the counter goes to 0. A line told once each, in no set order (13.22, below) |
| `buff: hornwort-tonic` | the player gets a buff from `content/buffs/` (it starts over if they have it already) |
| `act: hid-runaway` | an act that moves the player's standing with the groups (8.39, D261): its points by group in `content/rules/reputation.json`'s `acts`, spread by the see-saw to each group's friends and rivals; the groups it names are met, and a step crossed is told in the log. `hid-runaway` and `turned-in-runaway` (the escaped prisoner, 8.18), `amber` (a piece brought to the Wild Folk), `honest` and `lie` (an answer to the Wild Folk; a lie told to anyone else counts for nothing, so give it only there) |
| `wait: 2 hours` / `wait: morning` | time passes, as in waiting at the inn: the clock, the weather once per half hour, buffs that last game time (R17.2) |
| `sleep:` | the player sleeps until the next morning and wakes with the buff `rested` (R17.4) |
| `shop: alchemist` | the vendor's barter window opens once the event closes (`content/vendors/`, R18.2); `shop: stew` is the stew's pot, `shop: aquarium` the room's tank, `shop: inn-jobs` the inn jobs (8.37, D258) |

Flags and counters are free-form names; use them to link events into quests (R10.7). Taking fish or items takes as
many as there are, up to the amount, so give the choice a `needs:` if it should only show when there are enough.

**The player's flags (D262).** A flag, counter or typed name listed in `content/rules/player.json` belongs to the
player, not the character: the events write it as any other, but it is kept in the player record beside the save
slots, so every slot and every new character sees it (the old cat's `cat-met`, `cat-trust`, `cat-named`, `cat-at-inn`
and `{cat}`). An event that only a new player should see guards against such a flag (`needs: no-flag cat-met`), as
its `once` is the character's. Timers are never the player's: they stay in the slot. `docs/quests.md` marks the
player's names.

**Showing a counter:** write `{#cat-trust}` in the text, and it becomes the number: `The raid has {#raid-perch} of 25
perch.`

**Handing in toward an order: `tally`.** An order of so many of each (the mechanical bird's 3 epic fish and 3 elven
cogwheels) is a counter per thing that counts up, and the order's size, a number or another counter. One choice can
hand over everything still wanted, never more than the order needs:

```
The order so far: {#bird-epic} of {#bird-order} epic fish, and {#bird-cogs} of {#bird-order} elven cogwheels.

- Hand over what the bird still wants -> start
  lose: fish epic tally bird-epic to bird-order
  lose: elven-cogwheel tally bird-cogs to bird-order
- That should be everything -> away
  needs: count bird-epic bird-order+
  needs: count bird-cogs bird-order+
```

Each `tally` takes what the player has of it, up to what is still missing, and counts it in. A choice with tallies is
**shown only while at least one of them would take something**, as if it had a need: with nothing the order still
wants, it isn't offered, and once every tally is full it is gone. A tally goes after an item, or fish of a species, a
rarity or any, with no amount before it (the tally sets the amount).

**Something told once each, at random: `pick:`** (13.22, the junk collector's ten tales). `pick: junk-tale 10`
picks one of the ten not yet picked and puts its number in the counter `junk-tale`, so the next slide shows that
one with `[count junk-tale 3: …]`, one bracket per tale, and what's said once all are told with
`[count junk-tale 0: …]`. Each one picked is the flag `junk-tale-3`, for any event to read.

**Trading junk:** only complete junk goes, the gray items (`"category": "junk"`). Anything used for something, a
quest piece, an Alchemist's ingredient, a set's piece, is `"category": "stuff"`, in white, and stays (D112). The reward table is a
`content/tables/` file of kind `rewards`: each reward has a `min`, the total value its tier needs, a `weight` and a
`count`. The trade picks among the richest tier the total reaches, by weight. See
`content/tables/junk-collector.json`, a placeholder.

**A loot table** is a `content/tables/` file of kind `loot`: `rewards` as in a trade's table, each with a
`weight` and a `count`, but no `min`. `gain: table` picks one by weight; a unique item already found is left out.

## Rolling a die: `roll:` (D192, D195)

A choice can roll a die and go one way or the other by the result (D192):

```
- Stand your ground -> they-run
  needs: class fish-fighter
  roll: d20 + luck 14+ else you-run
```

The die is rolled when the player takes the choice. With `+ luck` the player's Luck is added (the marimo's too); a
number can be added or taken away as well: `roll: 2d6 + 1 14+ else miss`. If the total reaches the target (`14+`:
14 or more), the choice goes to its arrow, `they-run`; if not, to the slide after `else` (or `end`). The dice:
`d4`, `d6`, `d12`, `d14`, `d20`, `d100`, `2d6`, `4d10` (another is code work, D5). One `roll:` per choice. The
choice's other effects happen whichever way it goes, so what only a hit or a miss brings goes on the next slide's
choices. The log says what the die showed and whether it was enough, but never the total, since Luck is hidden.

The player doesn't know a roll is coming (D195): once they take the choice, the die appears in the pop-up where
the choices were, rolls, and lands with its number gold if it was enough or red if not, a natural 20 lit up; then
the next slide opens, and the log tells the roll. A `d20` is the desk's d20, and a `d6` a drawn die with pips in the
same style (8.21), lit up on a 6; any other die is a plain square with its number for now.

## Minigames: `play:` (D206, D209)

A choice can switch the game to a minigame (14.1, D206), the player not knowing one is coming:

```
- Help the fish -> made-it
  play: fish-swim pumpkinseed else sank
```

The pop-up goes, and the minigame takes the scene until it's over; then the event comes back at the arrow,
`made-it`, on a win, or at the slide after `else`, `sank`, on a loss (or `end`). The choice's other effects happen
whichever way it goes, so a reward for winning goes on the next slide's choices. No line goes out while it's played,
and a reload mid-game counts as a loss. One `play:`, `roll:` or `catch:` per choice. The minigames:

- **`fish-swim [fish id]`**: a fish that can't swim, side on under the water. It sinks; a tap, a click or Space
  kicks it up. Get it through the gaps of eight obstacles coming from the right; touching one, or the bottom, loses.
  Pure skill: only where the gaps fall is rolled. The fish named is the one drawn (none named: no fish shows).
- **`fish-bombs`** (14.3, D209): the water devil, drawn over the spot's painting. He stands on the water halfway
  between the horizon and the bottom edge and lobs exploding fish at the player; a tap on a fish throws it back, on a
  d20 that must reach 20, 19, 18 or 17 the lower the fish has come (none above his line). Red fish need a tap or two
  first. Three hearts each: a fish landing costs one of the player's, a fish thrown back that hits costs one of his.
  Skill and dice both: one seed is rolled when the choice is taken, and the whole game is drawn from it. Takes no
  fish id.
- **`fish-race [fish id] [race words]`** (14.4, D234): a race against a rival fish, seen from above in a view of its
  own, the course built from one seed rolled when the choice is taken. The player holds a press (or Space) to swim
  fast and lets go to slow down and turn tighter; rocks, weed and junk stun, a predator lunging across the course
  puts the fish back. The fish named is the player's (a roach if none). At the spot the event is at: its look, its
  predators and eels; the weather and the player's "Guided minigames" option come from the game. Any of these words
  may follow the fish, in any order:
  - `loop` or `run`: round a loop, or from A to B (neither: the seed's choice);
  - `easy`, `medium`, `hard` or `very-hard`: the rival's level (medium if none);
  - `<n> laps`: a loop's laps (2 if none); `extra-long`: about twice the usual length;
  - `ghost`: the rival drawn pale and see-through; `rival <fish id>`: the rival's species (the player's if none);
  - `speed <0-6>`: the player's fish this fast for this race, in place of its own (14.5, D237: the league's roach,
    faster each race);
  - `upstream`: a run up a river (14.5, D237): every current runs against the fish, and there are more of them;
  - `seed <n>`: always the same course, nothing rolled (14.5, D237: each league race); as long as the wind is the
    same, since the wind's lanes are part of a course. Not with `again`;
  - `again`: the same course as the last race, for a retry; with no race before it, a new course.

  ```
  - Race me again! -> won
    play: fish-race roach run easy again else lost
  ```

- **`cat-petting`** (8.9, D252): the old cat asleep on the rug by the inn's fire, a close-up of its own, lit for
  day or night by the time of day. The player holds and drags to pet it: scritches back and forth on the cheeks,
  chin and behind the ears, long slow strokes along the back with the fur, circles on the belly where it shows.
  About 20 s of good petting fills a hidden meter. It never ends by itself: a Leave button, bottom right (or
  Escape), ends it, a win once the meter has filled, a loss before. One seed is rolled when the choice is taken (the
  pose and the chatter). Takes no fish id. The once-a-day buff is the event's to give, on the win's slide
  (`content/events/old-cat-hearth.md`).

Another minigame is code work (`src/engine/minigames.js` and `src/scene/minigames.js`).

## Catching a fish: `catch:` (D206)

```
- Try to catch it -> landed
  catch: pumpkinseed else got-away
```

A catch roll there and then (14.1, D206), as on the line or in the dive: a fish of the species is rolled, its size
and difficulty as a bite's, and the player's d20 plus Fishing Skill goes against the fish's d20 plus its difficulty;
a natural 20 lands it unless the fish's own d20 is a 20 too. Landed, it goes in the bucket (a full one asks which to
let go) and the choice goes to its arrow; if not, to the slide after `else`. The player's d20 rolls in the pop-up as
a `roll:` does, and the log tells both dice.

## Timers: `timer:` (D198, D200, D208)

A timer starts now and runs out after a number of casts or game days, fixed or rolled when it starts:

| Words | Runs out |
|---|---|
| `timer: nap 5 casts` | after 5 more casts |
| `timer: bird-away d6 days` | after a d6 of game days |
| `timer: junk-away 4d10+10 days` | after four d10s and 10 more game days (8.12) |
| `timer: guard d6+3 casts while here` | after a d6 + 3 casts; `while here` ends it once the player is anywhere but the spot they were at when it started |
| `timer: guild-call next half-year` | at the start of a random day of the next half of the year (8.20): the calendar's halves, spring and summer or autumn and winter, 56 days each, drawn from the `events` stream. Set again on every visit, a visitor comes at most once a half: the Guild's man, twice a year |
| `timer: cat-fed till sunrise` | at the next sunrise, however near (D249): the world's day starts at sunrise (D241), so this is "once a day". `1 days` would count 24 hours from now instead. The old cat's one fish a day, and its petting's buff |

`needs: timer bird-away` is met while it runs, `needs: timer-done bird-away` once it has run out, until something
says `clear: bird-away`. Setting a timer again starts it over. Casts are only counted at the water: a timer in casts
waits while the player is in town, one in days doesn't. To have something happen when it runs out, give an event
`trigger: needs` (checked after every cast) or `trigger: arrive` (checked on arriving) with `needs: timer-done`.

**Something that happens unseen** has no word of its own (D208, which dropped D204's `silent`): an event always shows.
The one thing that happens unseen so far, the Guild's man leaving the shade when his wait (`guild-wait`) runs out,
the engine does itself (`guildManLeaves` in `src/engine/events.js`), counting his next coming from when the wait ran
out, however long the player stayed away.

**Someone who comes only while the player stays** (the prisoner's guard): the choice says
`timer: guard d6+3 casts while here`, and the guard's event is

```
---
id: the-guard
title: A guard on the shore
trigger: needs
needs: timer-done guard
---
```

Leaving the spot ends the timer, so the guard never comes. Its choices can say `clear: guard`.

**A visitor away for a rolled time** (the junk collector, 8.12): `again:` is a fixed wait, so a wait that is rolled
anew each visit is a timer instead. The event is `once: false` with `needs: no-timer junk-away`, and every way out of
it sets the timer, so she is out of the draw until it runs out, whatever the player chose. With no junk in the bags
the trade isn't offered (`needs: junk`), and she only asks for some (13.22):

```
---
id: junk-collector
title: The ragpicker
once: false
needs: no-timer junk-away
---

## start
...
[no-junk: "Nothing? Bring me junk next time."]

- Trade -> tale
  needs: junk
  trade: junk junk-collector
  pick: junk-tale 10
  timer: junk-away 4d10+10 days
- [junk: Not today | Next time, then] -> end
  timer: junk-away 4d10+10 days
```

**A visitor who comes back a few times, then never** (the water devil, 14.3): the same, with a counter of the
times and a flag for the end. The event needs `no-timer devil-away`, `count devil-losses 2-` and
`no-flag devil-gone`; a loss's choice says `add: devil-losses 1` and `timer: devil-away d6+2 days`, a win's
`set: devil-gone`. Lost a third time, the counter is at 3 and he is out of the draw for good.

**One of several ways, the first wins** (the swamp, 8.30, D231): every way that counts sets one flag, `swamp-way`,
and every way's events and choices need `no-flag swamp-way`. A way that shouldn't count (Blackscale landed) simply
doesn't set it. A person who belongs to one way can check it in their hotspot's needs and their text: the drunk
snores, `[flag swamp-way, no-flag drunk-told: …]`, once another way won.

## Places that come and go (D196)

A spot in `content/locations/` can have `needs`, in the words above: `"needs": ["flag bird-waiting"]`. While they
are not met the spot isn't there: not in the town view, not on the map, and nobody can go to it. A timer works too:
`"needs": ["timer bird-away"]`. A player standing in a place when it hides goes back where they came from (the
place they walked, travelled or were sent there from), or to the town's first spot if they can't go back there
(where a new game starts, before the town is open), with a line in the log (D196), after the choice or the cast
that hid it; an event that wants them somewhere else says `go:`.

## Hotspots: things to tap in a view (D194)

Old point-and-click style (D194): a view can hold things to tap, besides the buildings that take the player places.
They are written in `content/locations/`: a location's `"hotspots"` are on its street (a town's), and a spot with
`"inside": true` is drawn as its own inside, in place of the street, with its own `"hotspots"` (the inn). A spot
at the water can have its own `"hotspots"` too, drawn over its scene (the sewers' ladder and the Guild's man, 8.20,
`content/locations/sewers.json`): a tap on one, with the line in, starts its event instead of casting; they never
`go`, which is a town's, so an event's `go:` takes the player up the ladder. In `content/locations/town.json`:

```json
"hotspots": [
  { "id": "fence", "x": 116, "y": 160, "w": 30, "h": 20, "shape": "fence", "colour": "#8a6a44", "placeholder": true },
  { "id": "bird", "x": 122, "y": 150, "w": 12, "h": 12, "colour": "#9a9a9a", "needs": ["flag bird-waiting"], "event": "the-bird" }
]
```

| Key | | |
|---|---|---|
| `id` | required | lowercase-with-dashes, once per view. |
| `x`, `y`, `w`, `h` | required | Its box in the play area's 256×256 pixels: what is drawn, and where a tap counts. |
| `colour` | required | `#rrggbb`. |
| `shape` | `rect` / `ellipse` / `triangle` / `figure` / `fence` / `stairs` / `ladder` / `none` | Its placeholder look until CR-5; a box by default. A `figure` is a person, in `person`'s colours; `stairs` rise to the right; a `ladder` is two rails and rungs (8.20); `none` is only a place to tap, where the place's block-out already draws the thing (the inn). |
| `person` | a person's id | A figure's townsperson in `content/people/`: their skin, hair and clothes (D187). |
| `needs` | a list | Shown only while these are met, in the words above: `["flag bird-waiting"]`. Left out, always there. |
| `event` | an event id | What a tap starts: an event with `trigger: tap`. |
| `go` | a spot id | Where a tap walks to, a spot of the same location (the inn's door goes to the square, its stairs up to the room, its table to the big table, D253). Not shown while the player doesn't know of that spot, unless it has `otherwise`. |
| `otherwise` | an event id | With `go`: what a tap starts while the player doesn't know of that spot, an event with `trigger: tap`; the hotspot is then always there (8.22). None uses it since the room became the player's from the start (13.20). |
| `chatter` | a file in `content/chatter/` | What it says now and then over its head (below, 8.23). |
| `listed` | `true` | With `person`, at the inn: someone whose own events bring them (the scholar, the dwarf gourmet), on the inn's Who list while the figure stands (8.34, D256). A regular the list rolls stands by `needs: in-inn` instead. |
| `placeholder` | `true` | Listed in `docs/placeholders.md` (D124). |

**The inn's crowd** (8.34, D256): the guests from outside, and the named people the list rolls who have no figure of
their own, are hotspots too, made by the code from who is in (`src/engine/crowd.js`), never written here: a
placeholder figure each at a place of the inn's (`PLACES`), drawn under the named people's figures. A tap shows their
name and job over their head and a line from their group's chatter (below).

With neither `event` nor `go`, a hotspot is scenery: drawn, never tapped (the inn's hearth, the street's fence: only the
bird on it does anything, 8.21). They are drawn in order, so
a later one is drawn over an earlier one, and a tap takes the topmost: put what sits on something after it (the bird
after the fence). On a desktop the pointer is a hand over one that can be tapped.

## Chatter: lines over people's heads (D199, D201)

Short lines that float over a speaker in the scene now and then, apart from events (D199): no pop-up, no choices,
never in the log. Each speaker's lines are a file in `content/chatter/`, named after its id, and a hotspot (above) or
a class fish's class (`content/rules/champions.json`) says them by naming the file in its `"chatter"`. One file can
be said in two places: the Guild's man on the street and in the sewers is `guild-man.json`, his lines told apart by
`needs: location`. In `content/chatter/bird.json`:

```json
{
  "$schema": "../../schemas/chatter.schema.json",
  "id": "bird",
  "lines": [
    { "id": "customer", "text": "CUSTOMER! APPROACH ME!", "needs": ["no-flag bird-back"] },
    { "id": "delivery", "text": "DELIVERY! COLLECT YOUR MERCHANDISE!", "needs": ["flag bird-back"], "placeholder": true }
  ]
}
```

| Key | | |
|---|---|---|
| `id` | required | Per line, lowercase-with-dashes, permanent (D44): the line's string key. |
| `text` | required | The line, kept short: it floats on one line over the speaker. |
| `needs` | a list | Said only while these are met, in the words above. Left out, always. |
| `call` | `true` | A call: the speaker calling the player over (8.25, D201). Below. |
| `moods` | a list | For a guest at the inn (8.34): said only by one in one of these moods (`content/rules/personality.json`). Left out, any mood. |
| `harvests` | a list | For a guest at the inn from the farms (8.35, D259): said only by one whose own ring's harvest was graded one of these (`bad`, `good`, `exceptional`). Left out, whatever the harvest; a guest from elsewhere never says a line that has it. |
| `rings` | a list | With `harvests`: only by a guest from one of these rings (1 to 4), for a line about that ring's crop. |
| `city` | a list | For a traveller at the inn (8.38, D260): said only by one carrying news of the City in one of these moods (`calm`, `tense`, `celebrating`, `grieving`), the City's mood as it was when they left home. Left out, whatever the news; a local, or a traveller from beyond the news's reach (the Wildlands), never says a line that has it or `reasons`. |
| `reasons` | a list | For a traveller at the inn (8.38, D260): only by one whose news is for one of these reasons (content/rules/city.json). With `city` too, both must hold. |
| `ferrstad` | a list | For a dwarf at the inn (8.42, D263): said only by one carrying news of Ferrstad in one of these moods, its mood as it was when they left home. Only Ferrstad's own carry it, so a line with it or `ferrstadReasons` goes in `guest-dwarves.json`. |
| `ferrstadReasons` | a list | For a dwarf at the inn (8.42, D263): only by one whose news of Ferrstad is for one of these reasons (content/rules/ferrstad.json). With `ferrstad` too, both must hold. |
| `with` | a list | For a guest at the inn (8.39, D261): said only while someone of one of these groups (`villagers`, `townsfolk`, `dwarves`, `kingdom`, `city`, `settlers`, `wildlands`) or one of these named people (`content/people/`) is in the inn with them. With `feel`, only of a group the speaker's feels so about. |
| `feel` | `warm` / `cool` | For a guest at the inn (8.39, D261): said only while someone of another group is in whom the speaker's group feels so about now, by the dial between them (content/rules/reputation.json): a nod to friends, side-eye for rivals. |
| `as` | a word | For a guest at the inn (8.39, D261): said only while someone is in whose tie to the speaker's group (a person's relationship to a whole group, D240) has this `as`: `"as": "khan"` for the Wild Folk's "Ah, the khan is here." with the Onion Grandma in. |
| `placeholder` | `true` | A placeholder line (D124), listed in `docs/placeholders.md`; on the whole file, every line. |

Each speaker speaks once a minute, the first time a moment after the player arrives, the speakers in a view spread
over the minute; a line stays six seconds. Which line is a draw among those whose needs are met, never the one said
last while there is another; with none met, the speaker says nothing that minute. `npm run content` warns about a
file nobody says.

**The peoples** (8.15, D277). No one calls someone of their own people by their people. A line may name the
player's people with `{race}` / `{Race}` only if it is a call or a greeting (below; `npm run content` refuses it in
other chatter, and any other `{word}`: chatter fills no other), and it is drawn only when the speaker's people differs
from the player's; a speaker with no people (the bird, a class fish) always differs. `{race|word}` says the word to
one's own people instead, as in events. The speaker's people is their person's (`content/people/`, by a hotspot's
`person`) or a guest's.

| Key | | |
|---|---|---|
| `peoples` | `same` / `differ` | Said only when the speaker's people is the player's, or isn't. Left out, either. |
| `standings` | a list | Only in `greetings.json`: said only while the player's standing with the speaker's group is one of these steps (`hated`, `wary`, `neutral`, `liked`, `beloved`). Left out, at any. |

**Greetings** (8.15, D277): a person tapped greets the player first, with a line from `content/chatter/greetings.json`
picked by the player's standing with their group (`standings`) and whether their peoples are the same (`peoples`, and
a bare `{race}` only to another people); their next taps, while they stay in view, are their own chatter. With no
greeting that suits, they say their chatter at once. Only the inn's crowd can be tapped as people so far.

**The inn's guests** (8.34, D256) say their group's file, `content/chatter/guest-<group>.json` (`guest-villagers`,
`guest-city`…), named by the code rather than a hotspot: a line for their mood, and only when tapped, under their name
and job. Each file needs a line for every mood (a test checks): lines without `moods` do for any.

**Calls** (8.25, D201). A line marked `"call": true` is a notification: the bird's CUSTOMER, the Guild's man's "A
moment of your time.". While a speaker has a call whose needs are met, a call is the line it says (same look, same
clock). Tapping the speaker's hotspot quiets its calls until the request changes; its other lines carry on
meanwhile. The request is which calls are met, with their `location` and `spot` words set aside, and what their other
needs read: the flags, counters and timers they name. So whatever makes a new request must be in a call's needs: the
bird's `flag bird-back` (its bag is ready) and `count bird-orders 1+` (the next order), the Guild's man's
`timer guild-wait` (set anew on each visit). Walking off and back is not a new request. Only a hotspot that can be
tapped can quiet a call, so a class fish's file has none (`npm run content` refuses them). The quiet is kept in the
save (`quiet`).

## What starts an event (D194, D207)

- **`trigger: meter`** (the default): the event meter. Every cast adds a d4 to it (+1 when the hook comes up empty, D202),
  and above 100, about every 40 casts, it empties and picks an event from the location's `events` list, by weight,
  among those whose `needs` are met and that haven't used up their `once`. So `needs` is how an event joins the draw only when
  something is true: `needs: season winter`, `needs: flag met-the-frog`, `needs: wind 4+`. Add the event to a location:
  `"events": [{ "id": "frog", "weight": 1 }]` in `content/locations/lake.json` (spots can have their own list).
- **`trigger: item`**: fishing up an item that names it, with `"event": "the-event-id"` in the item's file. Its
  `needs` are checked too, after the item is in the bags. A doodad in two halves, starting when the second half
  comes up, whichever it is:

  ```
  ---
  id: doodad
  title: The doodad, whole
  trigger: item
  needs: item left-half-of-doodad
  needs: item right-half-of-doodad
  ---
  ```

  with `"event": "doodad"` in both halves' item files.
- **An item used from the bags** (14.5, D237): an item with `"use": { "events": [...] }` in its file calls up the
  first of those events whose `needs` are met here and now, **seen before or not**: whatever its trigger, `once` and
  `again` don't count. One of the item is used up; where none can start, nothing is, and the log says nothing
  happens. So give each such event a `needs: spot`. The racing league's race-starter (`race-starter`), handed over
  by a rival when the player gives up, calls back the race at the spot it is tossed in at.
- **`trigger: needs`**: as soon as its `needs` are met, checked after every cast, anywhere. For hidden objectives:
  `needs: caught northern-pike 10` and the minor deity who loves pike turns up (D51). Leave `once` at its default: with
  `once: false` it starts again after every cast.

- **`trigger: catch`**: catching a fish that names it, one an event put in the pool with `pool: <fish> event <id>`
  (14.2, D207): the pumpkinseed helped through the reeds (`fish-cant-swim`), caught again, starts
  `swimmer-caught`. Its `needs` are checked too, with the fish in the bucket already; the event knows which fish it
  was, so `release: fish` lets that one go. Give it `once: false` if more than one such fish can be about.
  `npm run content` warns if no `pool:` names it. Only a fish on the line starts it, not one grabbed in the dive.

One event is open at a time, and no cast goes out until it ends. A reload comes back to the same slide.

- **`trigger: tap`**: a hotspot that names the event being tapped (above), checked with its `needs`. Give it
  `once: false` to talk to someone again and again (the innkeeper's `the-inn`), and a place's `needs: spot` if it
  is about that place. `npm run content` warns if no hotspot names it.

- **`trigger: arrive`**: the player arriving somewhere, checked with its `needs`. A new game counts as arriving at
  the start, so a welcome is:

  ```
  ---
  id: welcome
  title: A familiar shore
  trigger: arrive
  needs: location lake
  ---
  ```

  With `once` at its default it happens on the first arrival only; `once: false` makes it every time (a greeting
  on each visit to town). A new game and going somewhere on the map count as arriving, and so do the bench's
  location and spot pickers. Being moved by an event's `go:` counts once the event has closed (R17.3), so the night's
  "Go straight to the inn" leads to the innkeeper the first time. In town, tapping the place the player is at arrives
  again: the place's dialogue opens once more. A place drawn inside (the inn) has no building to tap; its dialogue
  is a hotspot's `trigger: tap` event instead (D194), and only a first greeting there is `trigger: arrive`.

## Trying one out

The `?dev` bench has an Events section: start any event straight away (its needs aren't checked), fill the meter so
the next cast fires it, forget which events have been seen, and clear flags and timers (the line under it lists the timers running). The Character section can change the
class, for choices like the rogue's.

## Vendors and their windows

A vendor is a file in `content/vendors/`: a name, the place in town where they are, their hours (`schedule`: the days,
the hours asleep, the chance of being away), and their `offers`. An offer `gives` an item (and a count) or a buff, and
`costs` items and fish: `{ "item": "shiny-pebble", "count": 1 }`, `{ "fish": "any", "rarity": "rare", "count": 1 }`.
An offer's `needs` are the words above: `"count trades-alchemist 5+"`. Every trade counts up `trades-<vendor>` and
`trades-<vendor>-<offer>`, counters any event can read. The place's event opens the window with `shop:`.

## Not there yet

These are code work first (D42): starting another event as an effect. (A background never changes the character's
stats, D130.)
