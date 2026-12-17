# Where dialogue should live: a finding (8.16)

**Not here:** the event format itself (`docs/events.md`), the owner's ideas for the villagers (`docs/ideas.md`), what is
decided (`docs/decisions.md`), the plan (`DEV_PLAN.md`).

The question (8.16): the world sim's people talk by mood, needs and personality, and the trading chains are guided
by dialogue (`docs/ideas.md`, "The villagers"). Can the event format (D84) carry that, or should dialogue live
somewhere else, at least in part? This is Claude's finding for the owner to decide on. Nothing is built.

**The short answer:** keep events for scenes and quests, where they are good. Give everyday talk a home of its own:
lines picked by topic, in files shaped like the chatter files (D199), from a person's mood, needs and personality.
Give trades their own home too: offers, as the vendors already have. Build none of it before the world sim gives
people a mood to talk about.

## What there is today

- **Events** (`docs/events.md`): a pop-up with slides and choices. A choice can need things (`needs:`), change
  things (`gain:`, `lose:`, `set:`, `add:`, `timer:`, `roll:`, `trade:`, `shop:` and more), and go to another slide.
  Text can change with a condition: `[time night: Late one. | Good day.]`. One event is open at a time, and play
  stops while it is.
- **Flags and counters:** one shared list of names for the whole game (`met-junk-collector`, `junk-tale`). They
  belong to nobody in particular.
- **Chatter** (D199, `content/chatter/`): a list of short lines per speaker, each with optional `needs:`. One line
  floats over the speaker once a minute. No window, no choices, no effects.
- **People** (D187, D240, `src/engine/people.js`): a face and a name, a group and role, two or three traits, a mood
  and goals (D240); a memory of their visits, last mood and standing with the player (D243); and the player's
  standing with each group, on the journal's Reputation tab (D261). Chatter already picks lines by group, mood and
  who else is in (D256, D258, D261). Still no needs, and nothing yet picks what a person *says to* the player.
- **Vendors** (`content/vendors/`): offers that give something and cost something, each with `needs:` in the
  event words. Every trade counts up a counter events can read.

## What events carry well

- **A scene with a choice that matters:** the body in the bog, the escaped prisoner, the Guild's sack.
- **A quest step:** hand in pages, get a reward (`the-scholar`); an order filled bit by bit (`the-bird`, `tally`).
- **A visitor who comes back:** the junk collector's timer, and her tales told in order by a counter.
- **A named person's handful of written scenes:** the innkeeper's first words, the inn's menu.

All of this is written by hand, for one person, with a few flags. For that, the format is clean, and it should stay
as it is.

## Where it strains

**1. Nothing belongs to a person.** Mood, needs and personality are per person, but flags and counters are one
shared list. Every villager would need their own counters, named by hand, and their own event file. For the Onion
Grandma's greeting alone:

```
## start
[count mood-onion-grandma 4+: "There you are, love! Take an onion."]
[count mood-onion-grandma 2..3: "Onions, dear? Always onions."]
[count mood-onion-grandma 1-: "Not today. The roof's leaking again."]
[flag harvest-bad, count mood-onion-grandma 2+: "Bad year. We'll pull through."]
```

That is four lines for one person, one number and one flag. Thirty villagers means thirty such files, and a
generated villager, who has no file at all, can't be written this way.

**2. Needs only mean "all of these".** There is no "or" (half covered since by `tally`, D197: a choice with tallies
shows only while one would take something). "A good mood, or a generous person in an ordinary mood"
must be written as two copies of the same choice. The bird already has this in a small way: three "Take the bag"
choices, one per order, the same but for the table. The dwarves' haggling would look like:

```
- Haggle -> haggled
  needs: count caravan-mood 4+
  roll: d20 + luck 10+ else no-deal
- Haggle -> haggled
  needs: count caravan-mood 2..3
  roll: d20 + luck 14+ else no-deal
- Offer them a gift first -> gift
  needs: count caravan-mood 1-
```

Each new thing that matters (personality, the harvest, the season) multiplies the copies.

**3. No word for the speaker.** An event names one fixed face (`face: innkeeper`). There is no `{person}` in the
text and no way to say "this person's mood". The same "How was the harvest?" talk can't be shared by every farmer.

**4. No shared pieces.** An event can't open another event (listed under "Not there yet" in `docs/events.md`). So a
topic every villager has, "the weather", "taxes", has to be copied into each person's file.

**5. Rules for trades don't fit in choices.** "The shepherd trades wool for anything of high quality" is a rule, not
a scene. As a choice it can name only one item by its id (`needs: item elven-cogwheel`); there is no word for "any
item of this kind". Twenty such rules as choices would bury the talk around them.

**6. A pop-up stops play.** Fine for a scene. Heavy for "Nice day for it", said by the tenth villager today.

None of these is a bug. The format was made for hand-written scenes, and it does those well. Mood-led talk is a
different job: many people, a few states each, and the same topics again and again.

## Three options

### A. Grow the event format

Add words to events: `{person}` in the text, needs such as `mood good`, `trait grumpy`, `needs-help food`, an
`any:` for "or", and a way to open one event from another. An event could then be "the harvest talk" for any farmer.

- **In content:** the same event files, with more words in them. Talk and quests stay in one place.
- **Engine:** a person's own state (mood, traits, needs) in the save; events that know who is speaking; the new
  words in `tools/event-text.mjs` and `docs/events.md`; "or" in the needs.
- **Leaves alone:** chatter, vendors, the event window.
- **The catch:** this is exactly the mess the owner feared. Each event turns into a table of moods and traits, and
  the clean format stops being clean.

### B. Talk lines by topic, apart from events (recommended)

Everyday talk is not a tree but a pick. Each topic (a greeting, the harvest, the weather, taxes, "what I need") is a
list of lines, like a chatter file, each line with needs, including new words about the speaker. The game picks the
line whose needs fit best: the most specific line that fits wins, and a plain line with no needs is the fallback.

```json
{
  "id": "harvest",
  "lines": [
    { "id": "plain", "text": "Harvest's in. Could be worse." },
    { "id": "bad-grumpy", "text": "Ruined. And the tax man still wants his share.", "needs": ["harvest bad", "trait grumpy"] },
    { "id": "bad-kind", "text": "Lean year. We'll share what we have.", "needs": ["harvest bad", "trait kind"] },
    { "id": "good", "text": "Best rye in years! Come by the gathering.", "needs": ["harvest good+"] }
  ]
}
```

Talking to someone opens WoW's gossip window (D29): their greeting line at the top, then a few topics to ask about,
then "Trade" if they have offers, then any quest events they hold. A topic shows a line; a quest opens the event as
today.

- **In content:** a new `talk` folder in `content/`, one file per topic, shared by everyone; a named person (the
  Onion Grandma) can have a file of their own lines, which win over the shared ones. Chatter could become the
  same files, a line marked short floating over the head.
- **Engine:** a person's own state (needed by the world sim anyway); the new need words about the speaker; a
  picker (the chatter picker, plus "most specific wins"); the gossip window, close to the inn's menu that exists.
- **Leaves alone:** the event format, entirely. Events stay for scenes and quests and are offered from the window.
- **The catch:** a person's talk is less of a story and more of a mood. Hand-written moments still go in events.

### C. Trades as rules on people

The trading chains as data, the way vendors already are: an offer that wants something and gives something, with
needs in the event words. "Shepherd: wants anything of high quality, gives wool, while his mood is fair or better."
The chain is the player's to find, from rules that join up; talk lines hint at them ("Grandma's always short of
wool, come winter").

- **In content:** offers in a person's file or a vendor file, as the Alchemist's are now.
- **Engine:** offers that can want "any item of a kind" (a new kind of cost), people who can be vendors, needs
  about the speaker (shared with B).
- **Leaves alone:** events and talk. The barter window stays as it is.
- **The catch:** it is only the trading half. It pairs with B rather than replacing it.

## Recommendation: B and C together, events as they are

- **Three homes, one rule each.** A scene with a choice that matters is an **event**. Something a person says that
  depends on how things are is a **talk line**. Something a person will swap is an **offer**.
- **It keeps what works.** The event format, the chatter files and the vendor offers stay as they are; B and C reuse
  their needs words and their pickers.
- **It scales with the sim.** Thirty generated villagers cost no new files: they share topics, and their traits and
  mood pick the lines. The named people get their own lines on top.
- **One new kind of state, used by all three:** a person's mood, traits and needs. That is the world sim's work, so
  talk should be built after its first chain (harvest, then the stew, then the innkeeper's line, as `docs/ideas.md`
  suggests), with the innkeeper as the first person to talk this way.
- **A small thing worth having sooner, whatever is chosen:** an "or" in event needs, since the bird's three copies
  show events already miss it.

## Questions for the owner

Each has Claude's recommendation first. Answer under each question, written as a quote (`> `).

1. **Where does everyday talk live?**
   - a) Talk lines by topic, apart from events (B), with trades as offers (C). *Recommended.*
   - b) In events, with more words added (A).
   - c) Decide after the world sim's first chain is playable.
2. **How does the player talk to someone?**
   - a) WoW's gossip window: a greeting, topics to ask about, Trade, and their quests. *Recommended.*
   - b) A pop-up event, as the inn's menu is today.
   - c) Only chatter over their heads; a window only for quests.
3. **Are chatter and talk the same lines?**
   - a) Yes: one set of files, a line marked short also floats over the head. *Recommended.*
   - b) No: chatter stays its own files, as now.
4. **Do generated villagers talk, or only the named people?**
   - a) Everyone, from shared topics; the named people get hand-written lines on top. *Recommended.*
   - b) Only the named people; the rest just chatter.
   - c) Only the named people, and the rest stay silent.
5. **How does the player learn someone's mood?**
   - a) Only from what they say and how they greet. *Recommended.*
   - b) From words, and a standing line in the book as well ("Farmers: liked"). *The standing line is built since:
     the journal's Reputation tab, D261.*
   - c) A visible number or bar.
6. **Do personality traits change the words, or only the mood?**
   - a) Both: a line can need a trait, and a plain line is the fallback. *Recommended.*
   - b) Only the mood; the words follow the mood alone.
7. **How are the trading chains written?**
   - a) As offers on people (C); talk only hints at them; an event marks the end of a long chain. *Recommended.*
   - b) Each step as an event.
   - c) A mix, chosen chain by chain.
8. **When is talk built?**
   - a) After the world sim's first chain, the innkeeper first. *Recommended.*
   - b) Now, for the named townsfolk, before the sim.
   - c) Not until the villagers come to town.
9. **An "or" in event needs, sooner, on its own?**
   - a) Yes, as a small task of its own. *Recommended.*
   - b) No, only if a new event needs it.
