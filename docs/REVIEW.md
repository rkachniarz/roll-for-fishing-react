# For the owner's review

Things Claude decided, guessed or wrote that the owner should look at when there's time. None of them block work.

**Not here:** anything that must outlive the item (D182): sources and how sure (`docs/sources.md`), a number's reason
(beside it in the code), measurements (`docs/history.md`), loose ends (DEV_PLAN.md, "Known gaps").

**How to answer**, right here in the file:

- **Fine as it is:** delete the item. Deleted means settled.
- **Not looked at yet:** leave it untouched. It stays for another day.
- **A change or a question:** write under the item, indented as a quote. Claude answers the same way, and the thread
  carries on in place until it's settled:

  ```markdown
  - **The frog happens once per game** (`once: true`).
    > **Owner:** OK, but let it come back once a season.
    > **Claude:** Done: `once` can now be `season` too (D85).
  ```

When asked to go through the review, Claude takes every `**Owner:**` note in one pass:

- **A change:** Claude makes it, records a decision if it changes something, and deletes the item.
- **A question:** Claude answers it under the note.

Items with no note are left alone.

Newest first.

## The Alchemist's chum and the consumable slots: Claude's calls (8.48, D280)

- **"All fish greedy"** read as the Greedy Fish perk's greedy (D106): every fish that bites at that spot comes up
  with junk or treasure on it. Or did you mean hungrier, biting more often?
- **How long chum lasts:** you said "the rest of the day" for the greedy one; the drowsy one (−2 on the fish's roll)
  lasts to sunrise too. Fine, or shorter (a few hours, a number of casts)?
- **The fattening chum** grows the fish in the pool once, when thrown; fish that come later are their normal size,
  and nothing shows on the buff bar. Should it last the day instead, every fish that comes or bites a size up?
- **Chum thrown again** before it runs out starts its day over, as a potion does; two different chums work together.
  Fine?
- **What chum costs** at the Alchemist (placeholders): greedy, any 2 fish and a Shiny fish scale; drowsy, any 2 fish
  and a Water lobelia; fattening, 2 fish of Uncommon or better and a Shiny pebble. Fish make sense for chum; which
  fish, and how many?
- **The two potions built:** the Steady-hand draught (+5 Fishing Skill for 12 casts) costs a Hornwort, a pebble and a
  vial; the True-aim tonic (no scatter for 12 hours) a Floating water plantain, a pebble and a vial. +5 is a lot, 25%
  on the catch roll: fine for a rare potion? The tonic leaves the 1% wild cast as it is: should "no scatter" stop it
  too?
- **The names** (Greedy chum, Drowsy chum, Fattening chum, Steady-hand draught, True-aim tonic) and their lines are
  mine, placeholders.
- **The slots show** only once the bags hold something usable, so a new game's bar stays empty. Or always, as WoW
  shows its empty bar?
- **What goes in a slot:** anything used from the bags (potions, chum, the race-starter). Only potions and chum?
- **A slot points at the item in the bags** (WoW's way): it shows how many are left, and stays greyed when none are,
  until you change it. Fine, or should an empty slot clear itself?
- **Changing a slot** is a right-click or a long press on it, which opens the same picker a tap on an empty slot does;
  on a phone that long press replaces the tooltip on those two buttons. Fine?
- **The Alchemist's `about`** is your notes in my words, one paragraph. Anything to add or change?

## The Tinker's trade: Claude's calls (8.47, D279)

- **Credit per rarity:** grey 1, white 2, green 3, blue 5, purple 8, orange 12 (`content/rules/tinker.json`), so a
  green thing of his costs 6 and takes six bits of scrap. Too dear, too cheap?
- **Standing with him:** 40 at the top, +1 a hand-in, +2 a purchase; the 1 credit off comes only at the very top
  (whole credits). Fine, or should it come in at half way?
- **What is scrap:** the bent fork, brass doorknob, iron dagger, iron key, rusted chain, rusted saucepan, single ball
  bearing, small wheel, old compass and the spectacles' frame. Any to add or take off?
- **The junk collector still takes every grey item, scrap too,** so scrap can go to either. Or should scrap be his
  alone?
- **Unwanted gear** is any item with a slot except bait, unique finds included: handed in, a unique piece is gone for
  good. Fine, or keep unique gear out of his hands (or warn)?
- **His stock:** three things at a time from five placeholder wares (a riveted rod, a wire-leader line, a brass bell
  bobber, a tin hat, a spring-loaded creel), one of each; names, flavour and effects mine. Fine for now?
- **The mystery contraption:** 5 credit, one per stock, standing takes nothing off; its six outcomes are a new buff
  (Clockwork hum: +1 Fish Find, a wider scatter, 10 casts), the Calming draught's buff, a singed hat, queasiness,
  three ball bearings, or 4 credit back. Good surprises, or should it lean kinder?
- **His hours:** Monday to Saturday ("Sundays I rest the leg"), asleep 21 to 7, out on a job one day in ten. Fine?
- **His story** (`content/people/scrap-dealer.json`) is your notes in my words, with "a long winter" of nursing
  added; he is now a man (`sex: m`), which gave him a new rolled name. Fine?
- **The innkeeper's words about him** ("came in angry as a hornet. The lake mellowed him.") and his workshop's lines
  in `content/events/tinker.md` are mine, beside your line. Fine?
- **The trade window** copies WoW's merchant: his stock with prices and a Buy button, then the bag's takeable items
  to tap, the credit at the foot in gold. His standing shows only as his greeting line (four steps). Want a bar?

## The peoples in play: Claude's calls (8.15, D277)

- **Who is the speaker in an event:** the person whose face the event shows (`face:`). An event with no face (a
  fish's voice, the old cat, the telling) has no people, so a bare `{race}` stays allowed there, as in the blackscale
  and the cat's naming, and `{race|word}` always says the people. Should the `stranger:` count as a speaker too?
- **Old saves:** a migration (save 51) moves the standing with one's own group up by a whole step, on top of whatever
  was done since, rather than setting it to the bottom of Liked; so an orc who had lost 30 with the Wildlands starts
  30 under the bottom of Liked, at Neutral. Fine?
- **One's own group is met from the start,** so the Reputation tab lists it on a new game. Fine?
- **Greetings, only for the inn's crowd so far:** the first tap on a guest after they come into view greets; the next
  taps are their chatter. The named people the player taps (the innkeeper, the Alchemist) open their events instead,
  and greet no one. Should those greet too, and should a greeting be once per visit, per day, or per tap?
- **The greetings' lines** (`content/chatter/greetings.json`, placeholders under CR-13): one file for everyone, a
  line per standing, one with `{race}` for another people and one for one's own at Neutral and Liked ("Cousin! Come,
  drink with your own."). Should each group have its own greetings?
- **A call or a greeting may say `{race}`;** a guest's ordinary chatter may not (`npm run content` refuses it), as
  D277 has it. `{race|word}` is held to the same rule in chatter, though it never names one's own people. Too strict?
- **`needs: people`** takes one or more peoples (`needs: people human orc`), met by any of them. Fine as the word?
- **The three perks** (placeholders under CR-12), universal, passive, offered only to their people: Stone Patience
  (dwarf, +2 Treasure Find), Make Do (human, +5% bait saved), River Blood (orc, +1 Bottom Fish Find). The numbers are
  small on purpose; the names and texts are Claude's.
- **The eye heights:** dwarf 1.25 m, human 1.6 m, orc 1.8 m (`content/rules/peoples.json`), in the brief
  (`docs/3d/README.md`). Right sizes?
- **A roll's breakdown** names the people's bonus by the people ("+ 1 Dwarf"), as it names a perk or an item. Fine?
## Inside the two cities: Claude's proposals (8.49, D281, `docs/ideas/cities.md`)

The City:
- **Three shore towns and a hill town:** the Strand (Sopot: the landed houses' villas), the Harbour (Gdynia: herring,
  shipyards), the Old Town (Gdańsk: guilds, amber, the fish market), and the castle's hill town (Kartuzy, with
  Oleśnica's castle) with the university and the prison. Is that the shape you see?
- **The ladder of classes:** king and court; landed houses with many petty nobles below them; the university outside
  the ladder; burghers; crafts; fishing co-operatives (*maszoperie*); labourers; the prisons. Anything missing or
  wrong?
- **How the crown is paid,** since only land is taxed: tolls at the gate and harbour, tariffs on Ferrstad's trade, and
  a crown monopoly on amber. The monopoly would make raw amber traded to the Wild Folk smuggling in the City's eyes.
  Keep it?
- **The military:** a small royal army living on the frontier (forts and the keep), a City watch over the gates and
  the Territories' guard posts, hardly a navy (a few ships against smugglers), and the university as the unspoken
  deterrent. Fine?
- **Its people to come:** the captain of the watch, the amber guild's master, a maszoperia's skipper, the
  university's rector. Any of them worth keeping, or others you'd rather have?

Ferrstad:
- **Halls and a moot, no king:** a dozen or so clans (halls), each with its own mine shares, workshops and pasture
  rights (owning a share is what the caravan master's land means), whose heads meet as a moot in the Great Hall, as
  the Swiss cantons' assemblies did. Or does Ferrstad have a ruler?
- **The outside folk are the friendliest:** goatherds, drovers and the caravan's hands are the least grand dwarves,
  and the ones who want peace with humans. Fine?
- **What it mines:** iron above all, copper and silver, and rock salt in the deeps; forges and glassworks driven by
  the Cassalan's falls underground. Fine?
- **The military:** no standing army since the war, a guard per hall, gate wardens at the Rams' Gate (the one gate
  on the human side), and the sealed east gate to the ruined Sea Road. Fine?
- **The plan:** the Rams' Gate and a traders' hall (the only rooms humans sleep in) at the foot, then the halls'
  homes and the Great Hall, the forge levels, the food halls, the mines and lower halls, and the mages' deep works
  at the bottom by the Cassalan's spring, with goat pastures above. Is that how you see it?

Both:
- **The hooks for events** at the end of each city's part (the fishmonger's buyer's feast order, a smuggler's crate,
  the Tinker's kin coming to take him home, the Cassalan bringing something down, and the rest): any you'd like
  planned, or dropped?

## The Tinker after your notes (2026-12-20, `content/people/scrap-dealer.json`)

- **His traits:** "sly" became "hot-tempered" (the temper is still in him, only quieter), beside hardworking and
  curious; his mood is now mellow rather than content.
- **His 15 years by the lake** stay: the caravan accident, the healing and the staying all fall inside them.

## The caravan's refinement: Claude's readings (8.44, D272)

- **"Count days before leaving"** read as: rain in the two days before a leg sets out counts toward the wet road (the
  road is still muddy). Two days, or a different number, or did you mean something else?
- **A hurt ram** costs only the delay and the news; nobody stays behind for it. Fine?
- **The guards at the carts** are a third each night, in turns (each hand every third night), not a fresh draw. Fine?
- **The caravan's shopping:** on its way home it buys at the inn, and for 3 days after, the innkeeper's wife's larder
  gives nothing to the pot (the base of onions and potatoes stays). Beer and wine aren't in the sim, so they're only
  words for now. Fine, or should it bite harder (thin the base too)?

## The caravan as built: Claude's calls (8.44, D272)

- **Its mood is mostly low:** 1 or 2 on about 60% of arrivals in spring and 70% in autumn, 4 or 5 on about 1 in 10
  (`npm run sim caravan`). From 3, Ferrstad Tense (a third of journeys), a wet road and running late pull down far more
  often than a fine harvest or a celebrating Ferrstad lift it. Start it at 4, or soften some terms?
- **What counts as rain on the road:** a day of 12 hours' steady rain (Constant or more) is rainy; 12 hours of Intense
  rain, a storm or snow is heavy and costs half a day. Shorter spells made every caravan late (the weather flower is
  wet). Feel right?
- **The City stay never drops below one day** (they came to trade). Late by more than a day at the town, the town's
  first stay loses a night instead. Or may the City stay go to nothing?
- **A late autumn caravan gets home after winter has begun** about 1 journey in 8 (only 3% know it on the return
  night, the grim one; the rest are slowed on the last leg). Fine, or should leaving early be likelier?
- **The size:** Ferrstad Tense or Grieving takes a d4 off, so a quarter of spring caravans are just the master, his
  child and one hand (the least, 3). Too small?
- **What it brings:** autumn 3 to 5 things on the way out, spring 2 or 3, one more after a good year and one fewer
  after a bad one, one more as a gift in a mood of 4 or 5 (on the way back too), fresh mushrooms left out when late;
  nothing else on the way back. Goat cheese and fresh mushrooms twice as likely in autumn, dried mushrooms in spring.
  Too much, too little?
- **The new ingredients:** goat cheese, smoked goat, dried goat and dried river fish are protein (so they lengthen a
  bowl); smoked cheese and butter flavour like lard; mead sweet like honey; bimber a spice. Their cooking times are
  guesses (`docs/sources.md`). The river fish is "Dried river fish". Right kinds?
- **The grain trader** is a placeholder: a human man from the Breadbasket, of the Kingdom's group, talkative, thrifty
  and honest, who likes the caravan master. He waits at the inn from the caravan's planned return
  night to the morning it leaves, bringing from the Breadbasket's list on his first day. His name, look and group?
- **A hurt dwarf** is the caravan's last hand, never on watch, and lodges until the caravan comes back. Only one hurt on
  the first leg stays; hurt on a later leg is only news. Should a later leg's hurt stay on the way back too?
- **The spring goods' winter:** a winter averaging 2.7 degrees or less counts as cold (+1), 3.02 or more mild (-1), and
  snow on 5% of its steps or more adds +1. Each about one winter in five. Right cut-offs?
- **Ferrstad's harvest** takes +1 when more of the town's rings were exceptional than bad, -1 when more were bad; so it
  is bad a little more often (20%) than a single town ring. Fine, or should the town's year weigh less?
- **The grain and the caravan's mood:** 8.45 as first written had the Breadbasket's grain (its price or plenty)
  feeding the autumn caravan's mood, but D273 doesn't say so, so it's out of the task for now. Should it be in?
- **The Breadbasket's harvest (8.45)** is graded on the town's grading day, nudged by the town's rings as Ferrstad's
  is, rather than tallied from the town's weather shifted by a day ("the same sky a day later"): bad 20% of years,
  exceptional 7%. Close enough, or should it have its own rule on a shifted sky?
- **How hard the grain pulls on the tariffs (8.45):** a bad Breadbasket year turns one more Calm face Tense over the
  tariffs and weighs them three times among the Tense reasons; an exceptional one halves their weight. The City is
  then Tense over the tariffs on 22% of the days after a bad year against 9% after a good one, Ferrstad 32% against 15%
  (the two push each other). Too strong, too weak?
- **Nobody says it yet (8.45):** the grade shows only on the dev bench and the art sheet. Should the grain trader or
  the innkeeper grumble about the Breadbasket's year, and the tariff news carry the grain as its cause?

## The close-up at the water: Claude's calls (17.2, D270)

Parked with the close-up behind `?closeup` (D271): for when the 3D game takes it up.

- **The close-up for now is the old unpainted water,** to the top of the view, tinted as the spot, until each spot's
  close-up is painted (CR-1). Fine as a placeholder?
- **The way back is the sand along the bottom edge,** drawn as nothing but the sand, as the big table's strip is. Is
  that where you'd look for it, or should it be a button or an arrow?
- **A reload opens the overview,** not the close-up: the close-up isn't saved. Fine?
- **Space on the overview goes to the close-up,** and the next press casts. Or should it go closer and cast at once?
- **The bobber is struck within 14 scene pixels of its middle** (about 23 CSS pixels on your phone). Generous enough?
- **Giving up the line on the splash counts as a missed fish** (a miss in a row, time passes, no pause); before the
  bite it is a strike too early (no time). Right?
- **The action buttons stay as they are:** on your phone they're about 50 CSS pixels, a little bigger than WoW's
  Fishing button in your screenshot (about 38). Shrink them to WoW's size?

## The 3D direction (D267, `docs/3d/README.md`)

- **The faint glow is on by default on a desktop** (R22.3). You said off by default on mobile; on elsewhere is
  Claude's reading. Should it be off everywhere until switched on?
- **"Plans" read as block-outs** (3D.2): a simple model of blocks laid out after the painting, as the inn's is, plus a
  top view and the camera. Is that what you meant by plans, or a drawn floor plan only?
- **"Use placeholder models" read as the 3D project's,** and "scenes from picture references with important details
  drawn" as how its plans are made: this game goes on as it is. Right?
- **The 3D prototype's new icons** (`prototypes/3d-still-water/README.md`, "How it looks" 16): a leather satchel
  for the bag, a wooden pail with a fish's tail for the bucket, a linen bundle for an item with no art. Right
  look? And for the default: the bundle, or WoW's red question mark (drawn too, `draw-icons.mjs`)?
- **The prototype's bag and bucket windows stay open while fishing,** as WoW's bags do, and on the phone they
  cover the log. Close them on a cast instead?
- **B opens both together** (WoW's B opens only the backpack, Shift+B all bags). Fine, or a key each?
- **The vision's new paragraph** (`docs/spec.md`, Vision) is your dictation put in the spec's words: the small
  kingdom, the quiet path, "empathy costs, but is rewarded", mechanical perfection as the aim. Does it say it?

## The UI guide's questions (13.10, D202, `docs/ui.md`)

Found while writing the UI guide; the mismatches themselves are in DEV_PLAN.md's "Known gaps". Claude's
recommendation is first in each.

- **Is the UI guide a rulebook or a record?** (a) A rulebook, as `docs/art.md`'s style rules are: new UI follows it,
  and changing a rule is a decision. (b) A record of what is built, updated as things change.
- **Should the frames and windows become pixel art?** D71 says the panels are drawn at the scene's whole-number scale,
  but they are CSS pixels scaled by `--ui` (D121); only the pictures in them are whole pixels. (a) Yes, later: CR-20,
  the creative task for UI art (frames, buttons, the window edges, the book page), drawn at the scene's whole-number
  scale as D71 meant; flat colours until then. (b) No: the page stays crisp CSS, and D71 is changed to say only the
  pictures are pixel art. (c) Only some: the HUD's frame and buttons drawn, windows stay CSS.
- **One look for windows?** The panes and the game menu have the red `--frame` edge; the dialogs have a
  `--panel-edge` one on the page's `--bg`. (a) Everything that opens over the game takes the red `--frame` edge on
  `--pane-bg`; `--panel-edge` stays for what is inside them. (b) Keep two: panes framed red, dialogs edged plain.
  (c) The other way: every window edged plain, the red frame only on the HUD.
- **The buff's tooltip** has its own box (`.buff-tip`) that changes with the theme, unlike every other tooltip and
  the buff bar under it. (a) Make it a tooltip like every other, as WoW's are. (b) Keep its own box, but fixed dark
  like the bar. (c) Leave it.
- **Tap targets under 44 px** (tabs, close buttons, Learn, trade, the context menu's rows, the bench). (a) At least 44
  CSS px for everything tappable on a phone, as R8.7 means. (b) Only for what is used while fishing. (c) Leave them.
- **Text sizes and bold:** ten sizes, several used once, and bold written three ways. (a) A fixed set of named sizes
  (small 13, reading 15, base 17, heading 18, title 22) with the odd ones folded in, and one bold per font. (b) Only
  one bold; sizes stay free. (c) Leave both.
- **The small fixes** (the event die's sizes ignoring `--type`, the white drag ring on light, a focus ring for the
  keyboard): (a) one small task for all three; (b) the first two only, no keyboard focus work until a player asks;
  (c) leave them for the UI's art.
- **WoW's look beyond its ways:** WoW's tooltips are dark blue-black with a grey edge, the same everywhere (from
  memory, not checked). (a) Keep the themes' own colours; copy WoW's ways, not its paint. (b) Make tooltips WoW's dark
  in both themes, as the buff bar and the scene's words are.


## The player record: Claude's calls (8.40, D262)

- **An imported game written over a slot counts as written over:** the character it replaces gets "Never heard from
  again." too, as a new game's would. Fine?
- **The guest book line keeps the gender as well** (name, people, class, gender, level, ending), so the class can be
  named as the title screen names it, by gender (`className`). Fine?
- **Two slots in two tabs:** each tab writes back only what it changed of the cat, and takes the other's change in at
  once. A tab with a cast under way takes it in too; nothing about a cast depends on the cat. Fine?

## Standings in play: Claude's calls (8.39, D261)

Every number is a knob in `content/rules/reputation.json` (`docs/knobs.md`); the measurements are in
`docs/history.md`. To see it in the game: the journal's Reputation tab, once you've sat in the inn with someone in;
hide or give up the escaped prisoner at the reedy shore, or let small fish go, and watch the bars.

- **The bar's size:** Neutral and Wary 200 points wide, Hated and Liked 400, Beloved 800, the player starting at
  Neutral's bottom. A small fish let go is +2 with the Wildlands, so a hundred of them reach Liked; hiding the
  runaway is +60 (Wildlands), -60 (Kingdom), -30 (City). Too slow, too fast?
- **The Wildlands as one group:** the green acts raise the Wildlands, D240's group for orcs, goblins, the Wild Folk,
  adventurers and scholars alike, named "The Wildlands" on the pane. Should the Wild Folk be a group of their own, or
  the row called "Wild Folk"? The other names (Villagers, Townsfolk, Dwarves of Ferrstad, The Kingdom, The City,
  Settlers) are placeholders too. The same answer settles the Onion Grandma's khan tie
  (`content/people/onion-grandma.json`), Beloved `as: khan` with the Wildlands narrowed to the role "Wild Folk": the
  frontier answers make the tribes Wild Folk and orcs together, which to Claude argues for the whole group as the
  side, the tie widened to it with no role.
- **Giving the runaway up** is an act too, the other way (Kingdom +40, Wildlands -40), beside the guard's own
  `guard-rep`. Or should only the green side count?
- **Small fish:** the Tiny and Small bands, once a fish, on both ways of letting one go (from the bucket, or the one
  just caught when the bucket is full). Any species, or only some?
- **The see-saw's strength:** a quarter of each change, times the dial between the groups: hiding the runaway also
  costs the settlers about 10 points. Enough to feel, or should friends and rivals move more?
- **The dials' starting values:** the villagers and the townsfolk 50, the Kingdom and the City 50, the City and the
  villagers 40, the townsfolk and the dwarves 30, the Kingdom and the settlers 30; the Kingdom and the Wildlands -50,
  the settlers and the Wildlands -30, the City and the Wildlands -20; the villagers and the Wildlands 10 (mild
  curiosity); the Kingdom with the villagers and the dwarves -10 (taxes, the old war); the rest near 0. Warm at 30,
  cool at -20. Which feel wrong?
- **What moves them:** the City turning Tense cools the Kingdom and the Wildlands (-20); a death blamed on an
  incursion cools the villagers' curiosity (-15); a blood moon makes the villagers wary of the Wildlands (-30); the
  green sun warms them (+10, Claude's addition). Each drifts back 2 a day. The dials read the City's true mood, not
  what the inn has heard: right?
- **Met:** a group shows on the pane once someone of it was in the inn while you were there, or an act named it.
  The pane starts empty. Should the villagers and the townsfolk be known from the start?
- **The log's line:** "Standing with The Wildlands: Liked." when a step is crossed, either way, as WoW's "You are now
  Friendly with…". Words placeholders. Is it the right moment to log it?
- **The bars' colours:** WoW's reputation colours (red, orange, yellow, green, teal), the same in both themes. Fine on the dark theme?
- **Who sits with whom:** someone cool with a group at the big table takes the bar or where their errand takes them;
  someone warm with another group sitting there joins them. Measured: the table goes from four in five of the crowd
  to three in four. Is that enough of a change to see?
- **The chatter lines** about who else is in: one side-eye and one nod per group or so, and the owner's "Ah, the khan
  is here." for the Wild Folk with the Onion Grandma in. All but the khan's are placeholders (`?ph`).
- **Amber:** "Small Piece of Amber" and "Chunk of Amber" in the swamp's white items, weights 4 and 1 against the
  hornwort's 20, worth 4 and 10. Their flavour text is a placeholder. Rarer, or worth more?

## Ferrstad's mood: Claude's calls (8.42, D263)

Every number is a knob in `content/rules/ferrstad.json` (`docs/knobs.md`); the measurements are in `docs/history.md`.
To see it in the game: the dev bench's clock line (`?dev`) shows Ferrstad's true mood and what the inn has heard; the
player hears it only from dwarves tapped at the inn and a little from the innkeeper.

- **How long a grudge holds:** once Tense, Ferrstad keeps it on 16 faces of the d20 (the City 13) and turns Calm on
  only 2 (the City 5); the other rows are the City's. So a Tense spell lasts about 5 weeks (the City's 3) and
  Ferrstad is Tense about three weeks in ten (the City's one in five), Calm a little under half. Too grim, or not
  grim enough?
- **The dwarven reasons** (all placeholders, `?ph`): the forges steady, full storehouses (Calm); war rumours, tariff
  trouble, an old grudge stirred up (Tense); a new deep vein, the mages' great project finished (Celebrating); a mine
  collapse, a sickness in the lower halls (Grieving). Which do you want?
- **Shared reasons:** the City and Ferrstad share the war rumours and the tariff trouble, by the same ids. One side
  turning to one of them gives the other a d20 of 10 or less at the next Monday's roll (about one in two) to turn
  Tense for the same reason. Should the chance be higher, or should it work only towards war and not the tariffs?
- **Late, and seldom:** only dwarves carry the news (five days on the road), and dwarves are rare: one travelling
  alone comes about once in seven weeks; most of the news comes with the caravan's hands on their way out, twice a
  year (a hand on the way home from the City carries none). Measured with a change every 30 days, the inn heard about
  four in five of them before the next, after about 17 days at the median and 31 for nine in ten. Too slow?
- **Fewer or more dwarves:** dwarves travelling alone halve when Ferrstad is Tense or Grieving and grow by half when it
  celebrates (4 to 2 or 6 in the arrival weights). The caravan now shrinks or grows by d4 (D272). Enough to notice?
- **The dwarves' dial with the Kingdom** (D261): Ferrstad turning Tense cools it by 20, drifting back 2 a day, as the
  City turning Tense cools the Kingdom and the Wild Folk. Right pair, or should it be the dwarves and the City too?
- **The innkeeper repeats it a little:** three lines, for Tense, Celebrating and Grieving as heard, none for Calm.
- **A dwarf's own mood isn't pulled** by Ferrstad's as a City guest's is by the City's. Should a dwarf walk in sad
  when the halls grieve?

## The City's mood: Claude's calls (8.38, D260)

Every number is a knob in `content/rules/city.json` (`docs/knobs.md`); the measurements are in `docs/history.md`. To
see it in the game: the dev bench's clock line (`?dev`) shows the true mood and what the inn has heard; the player
hears it only from the innkeeper's chatter and from travellers tapped at the inn.

- **The week's table:** a d20 each Monday; from Calm, 15 keep it, 2 Tense, 2 Celebrating, 1 Grieving; the other moods
  keep on 12 or 13 and mostly fall back to Calm. So the City is Calm about half the weeks, Tense one in five,
  Celebrating one in six, Grieving one in ten, a mood lasting 2.5 to 4 weeks. Too restless, or too settled?
- **The reasons:** the four ideas.md gave per mood, plus "quiet roads and full markets" for Calm, and the pushes'
  own (the blood moon, the green sun, the harvest), which the table never rolls. Names and every line are
  placeholders (`?ph`). Which reasons do you want, and should a reason ever change while the mood holds?
- **The pushes wait for Monday** and roll their own d20: the blood moon wins on 14 or less, the green sun 12, a bad
  harvest 10, a good one 8, tried in that order. A bad harvest is two or more rings bad (about 1 year in 5), a good
  one no ring bad (about 2 in 5). Should a push act at once instead, or count for more than one week?
- **The green sun read as a blessing** by the City (Celebrating). Right reading, or should it unsettle them?
- **Who travels:** Tense, half the City's traders and half as many more soldiers; Celebrating, half as many more City
  folk; Grieving, about a third fewer travellers in all (the d6 one face lower). Enough to notice at the inn?
- **A City guest's mood:** glad (Celebrating), worried (Tense) or sad (Grieving, Claude's addition) for about 7 in 16
  City guests instead of 1 in 10. Only guests whose home is the City, so a soldier from the forts is untouched.
- **The news's reach:** travellers from the forts (12 days) still carry the City's news, stale; from the Wildlands
  (20 days) none, the City's business being none of theirs. Should the Wild Folk carry their own news instead
  (8.39's standings, the pilgrimage)?
- **The game starts Calm, the taxes collected,** known to the inn, with no die rolled. Or roll a starting mood?

## The harvest: Claude's calls (8.35, D259)

Every number is a knob in `content/rules/harvest.json` (`docs/knobs.md`); what each ring likes and how sure each pick
is are in `docs/sources.md` ("The harvest"), the measurements in `docs/history.md`. To see it in the game: the stew
window's first line, and the innkeeper's and the villagers' chatter, once a summer's 22nd has passed.

- **When the harvest is graded:** summer's day 22 (about 10 August), one grading for every ring at once. Should the
  rings come in at different times (the rye first, the potatoes in autumn)?
- **The rules per ring:** the gardens fear drought and a cold spring, the potatoes a very wet summer, the pasture
  drought, the rye and oats a wet late summer; the fowl are left out. Each threshold passes about one year in five.
  Right likes and dislikes, and right to leave the fowl out?
- **How often:** each ring bad about 1 year in 5, exceptional about 1 in 14 (2d6 and the points: 4 or less bad, 11 or
  more exceptional), so some ring is lean in about 3 years in 5. Too gloomy, or too rare for exceptional?
- **What a grade does:** after a bad harvest half of that ring's guests bring nothing (the Grandma's onion while she
  is in); after an exceptional one, 3 in 10 bring one more and the meat comes a little more often. Enough to taste?
- **Before the first harvest every ring counts as good,** and a game begun after the 22nd of summer waits for next
  year's. Or should a new game roll a harvest for "last year" at once?
- **The innkeeper names the rings** by what they grow ("the gardens by the lake", "out past the gardens", "the
  pastures", "the far farms"), at most two lines, bad years first. The words, his two chatter lines and the
  villagers' seven are placeholders (`?ph`).

## The stew's second part: Claude's calls (8.37, D258)

Every number is a knob in `content/rules/stew.json` (`goodPot`, `jobs`, `picture`) or `pantry.json` (`forage`,
`leftovers`, the new ingredients' times), `docs/knobs.md`; the measurements are in `docs/history.md`. To try in the
game: at the inn, tap the innkeeper, "Help out".

- **The pot's picture:** 48 pixels, shown at 3 to a pixel; balls under the flecks, as in your photo; the broth all
  covered at 220 g of solids a bowl (a Hearty pot shows about a third broth). See the art sheet's "The stew's pot".
- **The words** of the jobs window, the log's lines, the guests' stew lines and the innkeeper's ask for the human
  ("That larder. Heaven knows what is at the back of it by now.") are placeholders (`?ph`).

## The inn's figures and its crowd: Claude's calls (8.34, D256)

The numbers are `@knob`s in `src/engine/crowd.js` and `src/engine/inn.js` (`docs/knobs.md`), the jobs in
`content/rules/jobs.json`, the lines in `content/chatter/guest-*.json`, all placeholders. The art sheet's "The inn's
crowd" shows the main room and the big table at any day and hour of a new game, with the places outlined on a tick.
None of it has been seen in a browser yet.

- **The places** (`PLACES`): five seats on the big table's far bench, facing you at the table; the one at the
  room's end also shows from the main room, at the table's end beside the Drunk (a painter's cheat, as the table
  is); two at the bar (one standing at its left end, one sitting below the innkeeper), one at the dice table left of
  the gourmet, one by the fire. Right places, and enough of them?
- **The guests' jobs, tints and lines** (`content/rules/jobs.json`, `GROUP_TINTS`, `content/chatter/guest-*.json`):
  to judge once you see the inn in the browser, with the art (CR-13, CR-5).

## The stew's shared pot: Claude's numbers and calls (8.32, D255, after your answers)

Every number is a knob in `content/rules/stew.json` or `content/rules/pantry.json` (`docs/knobs.md`), marked
placeholder; the cooking times and their sources are in `docs/sources.md`, the measurements in `docs/history.md`.

- **The wording** of the innkeeper waving you off, the line when your fish cooks into the stew, and the stew window's
  lines are placeholders (`?ph`).

## The inn's big table, its own spot: Claude's calls (D253)

To try in the game: in the inn, tap the big table's end at the left edge; the bottom edge takes you back.

- **Where the table is tapped:** only its far end at the left edge shows in the main room; the drunk and the
  scholar stand at it, and a tap on the table's end goes to the table, above it to them. Enough of the table to find?
- **The spot's name** in the log is "the big table" (a placeholder).
- **The list doesn't open when a saved game loads at the table,** only when you walk there. Open it on loading too?

## The inn as a block-out: Claude's calls (2026-12-14, `src/scene/blockout.js` INN and INN_TABLE)

- **Both tables are pulled inwards** in the main view (the big table's far end shows at the left edge, the dice table
  at the bottom right), since from two steps in they're really beside you. Enough of each to read as tappable?
- **Where the people stand:** the drunk at the big table's end, the scholar on the stool left of the fire, the Onion
  Grandma on the stool right of it, the dwarf gourmet at the dice table. The drunk and the scholar overlap when both are in. Fine?
- **Leaving:** the door is a strip along the bottom edge (your call); nothing marks it yet (edge arrows later?).
- **Sizes and colours:** the room 8.8 by 4.7 m and 2.6 m high from the plan's proportions; cobbles shown as lines
  across the floor; at night a plain shade over everything.

## The fish lover: Claude's guesses (2026-12-14, ideas.md)

- **The fifteen sayings** and which are true, false or a charm: the table in ideas.md. Fine, or swap any?
- **Fish tank decorations for fish:** six decorations, their fish prices, and why the fish don't rejoin the pool (grandma's pond):
  the table in ideas.md.

## The player's room as a block-out: Claude's calls (2026-12-14, `src/scene/blockout.js`)

- **The chest of drawers stands against the far wall's right half,** not along the right wall as on your plan, so
  the aquarium on it faces you and the fish can swim in a flat tank. Fine, or should it go back to the right wall?
- **Sizes and colours:** the room 3.4 m wide and 3.6 m deep, the bed's red duvet, the chest painted dark green with
  yellow lines (after Pomeranian painted chests), the main beam near the door.
- **The room's text** now names the chest instead of a chair: "A narrow bed, a painted chest of drawers, a window
  over the lake," and the aquarium "bubbles away on the chest." Fine?

## The elven valley's signs and sets: Claude's guesses (2026-12-13, ideas.md)

- **The other signs:** the paving at the reedy shore, low fires, water that never freezes, warm hands from the well,
  bells after the demo.
- **The five other sets, the rune beads and the Last Bobber:** a first draft, all of it.

## The old cat in town and its petting: Claude's calls (8.9, D249–D252)

- **The cat's five places on the street** (`content/locations/town.json`, a dark ellipse until CR-5): the far right
  of the road (Stranger), in front of the Alchemist's (Wary), by the fence (Curious), and beside the inn's door
  (Friend and trusted). Do they read as coming nearer?
- **The first meeting is also the first day's feeding**, with the same choices as on the square. Fine, or should
  the first meeting only show the cat?
- **The feeding choices are one per rarity** ("Toss it a scrawny fish", "Toss it a fish", "Give it a good fish",
  "Give it a rare fish"), so the player picks which fish, and an epic or legendary fish never shows as one. Fine,
  or one choice that takes the least valuable fish?
- **All the cat's words but the naming are Claude's:** the first meeting, each stage's line, how it eats at each
  stage, "It has eaten today", the naming's slides after the owner's words, the larder and the hearth, "{cat} by the
  fire". Do they read right?
- **The cat's chatter on the square** (`content/chatter/old-cat.json`): "Mrrow?" while Curious and not fed today,
  "Prrrr…" from Friend on, "Z z z" by the fire.
- **The innkeeper's rat lines:** "There's a rat in my larder, under the stairs. Big as a boot." and "That rat's been
  at the cheese again.", until the cat is in; then "The hearth, yes. The stew, no."
- **The innkeeper's leaving line** (yours) is said now and then on any day the cat was petted well, not right after
  leaving it: chatter can't follow a single moment. Fine?
- **"Not yet" at the naming:** the player can walk away and come back to name it later. Fine, or must it be named
  then?
- **A name of at most 20 characters,** and before the cat is named, `{cat}` would read "Cat" (never seen in the arc).
- **The log line when naming:** "Named: Smudge."
- **Warm and Calm:** +150 ms on the strike window (`reactionOk`), until the next sunrise; its line on the bar, "The old
  cat's purr is still in your hands: a little more time to strike."
- **The petting's Z z z** floats up as one line "Z z z", where the prototype floated three letters one after another.
- **The Leave button** is a plain small button bottom right of the scene, as in the prototype; Escape leaves too.

## The reeds through the year: to look at on the art sheet (CR-24, D246)

- **Summer's flowering cattails:** a gold spike over each head, at the reedy shore and in the still water's far bed.
  Too many, too few, too bright?
- **Spring's tattered heads** at the reedy shore: last year's, faded, mostly fluff. There are few of them (2% of the
  blades, as before), so they're easy to miss.
- **The reedy shore's winter reeds,** repainted pale straw from your close-up (your pick): the exact straw colours
  (`REEDY_WINTER` in `src/scene/reedy.js`) are mine, matched by eye to the photo.
- **The common reeds' plumes in winter** (the still water's front clump and lone reed): pale and fuller, on about
  half the stems.

## Still water in winter: to look at on the art sheet (CR-23, D245)

- **The painting as a whole** (art sheet, "Still water (the pond)", the winter row): does it read as your photo of
  the place, with the water open?
- **The water's colour:** autumn's grey made colder and a little darker, a guess since your photo shows ice.
- **How much snow:** on the pines' tiers, flecked through the scrub and the bare crowns, on the logs (a cap two or
  three pixels deep), on the boughs, along the birch's upper side and on most cattail heads.
- **The reed bed:** straw stalks, about a third with dark heads, a quarter snapped over. CR-24 is next for the reeds,
  so a note here feeds straight into it.
- **The front reeds** (the clump bottom left, the lone reed bottom right) are kept, dead and straw-coloured, though
  your photo has none there under the snow. Keep them, or leave the corners bare in winter?
- **On the art sheet** the winter card took the place of "Pond in summer, 256 wide" (the sheet keeps at most 16 live
  scenes).

## Who is in the inn: the guests' makings (D242, D243)

Every number is a `@knob` in `src/engine/inn.js` or `src/engine/people.js`; the rest of the dice mock was overtaken
by the people pool (D254).

- **Who the guests are:** villagers 4 in 12, the kingdom and the City 2 each, townsfolk, dwarves, settlers and the
  Wildlands 1 each. The Wildlands' guests are half orcs, half human; a soldier comes from the forts twice as often as
  from the City; settlers come from the Breadbasket.
- **The rest of a guest:** ages (humans 19–55, orcs 20–50, dwarves 38–110), land (villagers one in 2, townsfolk and
  the City one in 4, the kingdom one in 6), a visit goal by group, and a life goal from the first trait that names
  one (greedy for wealth, curious for knowledge, proud for fame, bold or brave for adventure, calm for peace,
  hardworking for mastery, lazy for comfort, warm for family), else rolled. Generated guests have no role (job) yet:
  they show as `Name Surname`.
- **What is remembered (D243):** visits, first and last seen, the last mood, and the standing with the player once
  something moves it. A guest's mood is rolled afresh each visit from every mood, `drunk` included; a named person
  always comes in their file's mood (the Drunk drunk, the Grandma mellow). Should the named people's moods vary too,
  or the guests' lean on their traits?

## Three fish icons drawn as code, and the sewer ratfish's new body (draw-sprite skill)

- **The sewer ratfish** (`fish/sewer-ratfish` in `src/scene/icons.js`; swimming: `axolotlSide` in
  `src/scene/fish-art.js`): the owner's idea, an axolotl's body with rat ears and the solid tail only. Claude's
  calls: pale whiskers kept from the old ratfish, sewer browns mottled, legs folded back when it swims, and its
  views from the bank, above and behind drawn from a plain outline (`top`, `bottom` in `src/scene/fish-shapes.js`)
  with no legs or ears. Do those views look like it?
- **The golomyanka** (`fish/golomyanka`): no photo; see-through pink, the spine showing as dots, big wing-like
  pectorals. Does it read at bag-slot size?
- **The mainland eel** (`fish/mainland-eel`): no photo; olive-brown in an S, a yellow belly. Its eye hardly shows
  against the dark back: worth a lighter ring?

## The toad's picture and words: to look at on the art sheet (CR-6)

- **The `frog` event is now a toad** (title, text, "Thank you, toad"), to match the owner's photo; the id stays
  `frog` (D44). The new text is Claude's; "Well, shit." is the owner's, kept.
- **The copper-gold eyes** in `event/frog` are Claude's: the photo shows them dark, real toads have them gold.

## The mechanical bird's picture: to look at on the art sheet (CR-6)

- **The open chest hatch with a cog inside, the nostril pins and the wind-up key** in `event/mechanical-bird` are
  Claude's; the event only says it ticks, has brass wings and a hatch in its chest.
- **The saker falcon** as its model is Claude's pick (the steppe's falcon, flown by its nomads); the owner asked for
  a steppe bird of prey and approved the look, not the species.

## The old cat's picture: to look at on the art sheet (CR-6)

- **The grey scar beside the nose and the pale tuft on the forehead** in `event/old-cat` are Claude's, to make him look
  battered; they stand in for the speckles on the muzzle in the photo.
- **The cat's look now follows the photo** (black, yellow eyes), not the cat's first design draft ("a thin grey tabby,
  one eye clouded"): the event text written for 8.9 should describe a black cat.

## The old cat's trust arc: Claude's numbers and lines (8.9, ideas.md)

- **Trust from fish:** +1 for any fish, +2 uncommon, +3 rare, and 14 to be trusted; epic and legendary never asked for.
- **The five stages** and their thresholds (0, 3, 6, 10, 14), and where the cat sits at each on the square.
- **The enemy branch's numbers:** one shoo a day, −1 each; the stages below 0 (Aloof −1, Hostile −3, Spiteful −6,
  Nemesis −10, down to −14) and how often each steals (5, 3, 2 days) and scratches (5, 3 days); the grab a d20 + Luck
  of 15; the scratch Fishing Skill −1 for 10 casts; looking the other way +1; a fish thrown to a hated cat counting
  as feeding does (+1/+2/+3); junk thrown −2; one of these a day; a won-back cat trusts at 20.
- **Where the cat is each day:** square, inn or away a third each before full trust; hearth or room half each after.
- **The rat scene's lines,** the innkeeper's "Fine. It can have the hearth. Not the stew." included.

## What a person holds: Claude's picks (D240)

- **The 21 trait pairs** (`content/rules/personality.json`): Saucier's 40 in plain words, plus generous/greedy,
  honest/sly, brave/cowardly, trusting/suspicious and humble/proud. Too many, too few, or a pair you'd rather word
  differently?
- **The 10 moods, 9 visit goals and 10 life goals** (same file): moods content, glad, mellow (the well), tired,
  bored, worried, sad, angry, impatient, drunk; visit goals trade, quest, news, work, eat, drink, rest, company,
  leave; life goals wealth, comfort, family, knowledge, mastery, fame, adventure, peace, faith, revenge. Anything
  missing?
- **The days of travel to the lake** (`content/rules/homes.json`): the City 4, Ferrstad 5, the Breadbasket 6, the
  forts 12, the Wildlands 20; the farm rings 0, ½, ½ and 1. Right order and rough size?
- **1 in 20 below Liked with their own group,** for the generator to roll (D242): Claude's guess, to tune once the
  inn list runs.
- **Vendors' days still turn at midnight** (D241): only new once-a-day things start at sunrise; a vendor's
  working day and days away follow the calendar as before. Leave them, or move them to sunrise too?
- **The eight named people's data** (`content/people/`): where each belongs, their land, ages and years by the lake,
  traits, moods and goals. Claude's reasons are in `docs/ideas.md`, "The eight named people". Right, or any to
  change? And should any of them be family or friends (the innkeeper and the drunk, say)?

## The frontier answers: Claude's guesses still open (2026-12-11)

- **Amber fished up from the lake** (`docs/ideas.md`, "Who comes, bringing and wanting what" under the frontier):
  Claude's bonus guess in the chat, never confirmed. In, or amber only from traders?
- **The ruined Sea Road is why the caravan passes the town** (`docs/ideas.md`, "The last war with Ferrstad"):
  Claude's note, never confirmed. Right?
- **The real parallels** (`docs/sources.md`, "Real parallels for the frontier"): written from general knowledge, not
  looked up; the Avars are the thinnest fit for "once on today's Polish lands". Keep them on the list?

## The world sim's people: to check in text (2026-12-10)

- **The Kashubian lore** (`docs/ideas/kashubian-lore.md`): the spellings, and which creatures are folk belief rather
  than a writer's invention. Worth asking your Kashubian friend?

## The pictures under the water, 64 pixels wider (D239)

- **What fills the extra 64 columns** (seen only once something slides the picture, as fish-swim's drift will):
  Claude kept the scatter as thick as in the rest (silt, leaves, shells, grains, far stems, stones), gave the swamp
  one more shaft of light and the title's water one, the plain dive's teal its next shaft along, and the reedy shore
  one more middle-distance tuft (at column 350). Nothing else was added: no second tree, trunk or log. Right, or
  should the extra be plainer (just water and floor)?

## The river mouth's placeholder: to look at on the art sheet (CR-1)

- **Above the water** (`src/scene/river-pixels.js`; art sheet, "The river mouth", four seasons; in the game at
  the river mouth). From Commons photos of the Biała Wisełka running into Jezioro Czerniańskie: hills and spruces
  beyond a calm lake, a willow bank and gravel spit on the left, a gravel bar on the right, the shallow stony river
  with a riffle across it. Does the layout suit the spot, and the line landing in both the lake and the river?
- **Under the water** (`src/scene/river-under.js`): clear blue-green water, a web of light wavering on the bed and the stones (caustics), rounded stones (grey,
  warm, a few pink, after the Białka) and water-crowfoot streaming in the current. Clear enough, or murkier?
- **Where the line lands** (`water` in `content/locations/river.json`): rows 120 to 196, so over the lake and the
  riffle; the closest shallows are left out.

## Under the reedy shore: to look at on the art sheet (D159)

- **The first pass from your two aquarium photos, mostly their lower halves** (`src/scene/reedy-under.js`; art
  sheet, "The reedy shore", at the bottom; in the game, Look Underwater or the dive at the reedy shore). Tufts of
  thin stems fan up out of dark murk, lit yellow-green, a few reddish and a few bent over; photo 1's dark log lies
  across the bottom with its cut end on the right, a pale stone past it. The fluffy heads are only a faint fringe far
  off. Does it read as the photos? More heads, fewer, or none?

## Under the still water: to look at on the art sheet (D159)

- **The first pass from your aquarium photo** (`src/scene/pond-under.js`; art sheet, "Still water (the pond)", at
  the bottom; in the game, Look Underwater or the dive at the still water). Does it read as the photo? The trunk
  comes down from the top left and lies along the back, the ribbon weed stands at both sides with one ribbon across
  the sand, and the middle is kept open for the fish. The colours are by eye, a little darker than the photo.

## The sweep of known gaps: Claude's calls (2026-12-10)

- **Fog lets 0.3 of the moonlight through** (`fogCover`), on top of the clouds' share. Thicker or thinner?
- **The line when the game can't load:** "The game couldn't load. Check the connection, then reload the page."
  In English only, since the strings didn't load either.

## Quests checked: Claude's calls (8.31, D238)

- **Twelve flags and counters marked `kept:`**, set and read by nothing yet: `helped-swimmer`, `guild-orders`,
  `red-dorado-defeated`, `town-open`, `guard-rep`, `bounty-board`, `guild-path`, `bottle-done` and the four
  `background-…` from the welcome. I took each for a record or a hook for a quest to come. Any you'd rather see
  go, say so. The whole map is [quests.md](quests.md).
- **Set and never read is a warning, read and never set an error.** The second is always a bug (a misspelt
  `no-flag` is always met); the first is often a hook, so it only warns.

## The racing league: Claude's calls (14.5, D237)

Try it with `?dev` and the bench's event list: `league-roach` (choose "Let it go"), then `league-race-1` at the
reedy shore; the others need their spot (the bench's spot picker) and the race before won.

- **The roach's speeds, 3, 4, 4, 5, 6**: the last as fast as the dorado, so at very hard a perfect run is close to
  a dead heat, and the chosen course is won by under two seconds.
- **The five courses** (seeds 10, 1, 12, 3, 3), picked by simulation so each race is closer than the last at 95 %
  of a perfect line: +13.9, +7.6, +2.9, then −0.4 and −1.6 s (only near-perfect wins the last two). Try them; any
  you'd swap, say so.
- **Upstream doubles the currents** (`upstreamMore: 2`), and every one runs against the fish.
- **The Crimson Dorado**: its name (`red-dorado` is its id, permanent; the name can change), 120-140 cm, its look
  for now (the golden dorado in reds, outlined in a red glow like Blackscale's purple), and its speed, 6 and 6.
- **The words** of all six events: the begging roach ("I'm not supper. I'm a racer."), each rival's taunt, the
  loss ("Same course again, if you've the fins for it?"), your line edited to "When you're ready to be humiliated
  again, toss this in the water. I'll find you.", the dorado's ("Nobody has ever beaten me, little thing.") and its
  defeat ("Then the river is yours, racer."), and the win slide shared by races 1 to 4.
- **"Not now" at a race's start hands over the race-starter too**, as giving up does; each race comes by the meter
  only once, so the race-starter is the only way back to one not raced or not won.
- **The begging roach, kept, gets away** ("Your loss, fisherman!") and begs again in 5 days.
- **The reward for the dorado** is 100 XP and the flags `league-5-won` and `red-dorado-defeated`; the races before
  give nothing but the next race, as you said.
- **The weights in the spots' event lists are 2**, twice the other events there, so a race comes soon after the
  one before is won.
- **A course is the same only while the wind is the same:** the wind's lanes are part of a course. Fix the weather
  for league races?

## The fish race: Claude's calls (14.4, D234)

Try it in the game (`?dev` and the bench's event list: `roach-race`, retired in 14.5 but still startable there) and on the art sheet
(`art.html`, "The fish race (fish-race)"), where the sliders and menus change it as you play.

- **"Guided minigames" starts off**, as the prototype's spec said, under its own heading "Minigames" in the settings.
  On at first for a new player instead?
- **The hint over the race:** "Tap to start, then hold to swim fast" (`minigame.fish-race.hint`). The prototype had
  none in the scene ("Tap the water to start" was its status line).
- **The predators' cutoff, 75 cm** (`predatorLeast`): the reedy shore races five predators (pike, largemouth bass,
  pickerel, Cassalan pike, muskellunge), the still water four, the lower river four (ide, asp, zander, golden
  dorado). The prototype's lists were three each.
- **A retry is the same course every time** (`again`), the rival as easy as before; nothing changes between tries.
- **The race's words** keep the prototype's: "Thunk! Iron dagger", "Gulp! A Northern pike" (the game's fish names,
  with "A" or "An" put before them), "Whoosh!", "Lap 2", "Last lap!", the countdown "3, 2, 1, Swim!".

## Fish speeds: Claude's calls (11.16, D232)

- **Every fish's burst and cruise, 1-5,** mostly Claude's judgement since few real numbers were found
  (`docs/sources.md`, "How fast each fish swims"). Measured on a grown fish, in metres a second, so the small quick
  fish (bleak, minnow, smelt) burst only 2-3 and the big hunters 4-5. Should small fish rate by how quick they look
  for their size instead? And does any fish's score look wrong to you? (The minigame kit's fish table lists them all.)

## Three ways to the swamp: Claude's calls (8.30, D231)

- **The gates, so the Grandma doesn't win nearly every game.** She tells of the madman a rolled 2d6 + 2 days (4 to
  14) after the player first meets her, walking into the inn. The drunk is at the inn only in the evening (the two
  hours after sunset's hour), and nightfall sends the player to the inn at night, so meeting him is a choice.
  Blackscale bites only at night at the still water, at weight 1 there beside the junk collector's 1 and the frog's.
  Are these about right, or should one way come sooner or later?

- **The Grandma's first meeting** sets her wait only when the player answers "Thank you, Grandma"; "Goodbye,
  Grandma" leaves her calling "Come here, dearie, let me look at you!" until met. Her madman line is an arrive event
  at the inn, as the innkeeper's ask is, not something said on a tap. Fine?

- **All the words around your lines are Claude's:** the Grandma's onions and her tale ("talking to the fish, and the
  fish talking back"), her chatter; the drunk's "You know {stranger}? … Nobody knows {stranger}. Not anymore.", his
  tale (loaded bones at the horse farm, "Don't tell."), his three snoring and denying lines and two more chatter
  lines; the bog's boot "{stranger}'s, if the drunk at the inn told it true", and the drunk as the man at the back;
  Blackscale's "Something down there is breathing", his size ("as long as you are, scaled like a coal seam"), the
  dark slide ("Black water. Cold. … your bucket empties itself, fish by fish."), and waking "among roots and mud".
  Do they read right?

- **The drunk only snores** once another way has shown the swamp, and stays at his table (his carpet lines stop).
  Should he be gone instead?

- **Blackscale's numbers:** 110 to 150 cm, difficulty 12, legendary, his XP as any fish's (difficulty + 1), a
  bottom-hugger, +3 Fishing Skill in the stew, a poor taste ("it seems to mutter as it cooks"). He is in no spot's
  pool, so he doesn't count to the lake's completion and the dwarf doesn't want him.
- **Blackscale's blacks** (`fish/blackscale` in `src/scene/icons.js`, his shape in `src/scene/fish-shapes.js`):
  the greys, and how much purple: the icon's tail and eye a clear magic purple, the swimming fins only a
  near-black purple (the first go, a clear purple, was loud); both shade from a black back to a grey belly and
  have a purple iris, a pale gill cover's edge and a purple outline (D233), to match his event picture. Right
  amount?
- **Blackscale's event picture** (`event/blackscale`): his head side on, the mouth open on a row of teeth
  (wider than the photo's, as if shouting), a slit purple eye (the photo's is round and dark), on night water with a
  purple glow; shown in both `blackscale` and `blackscale-wakes` (he isn't in the second's text, but it
  is his ride). Both events, or only the bite?

- **The "..." choices** on Blackscale's two dark slides, so the player clicks through the dark: fine, or words?

- **{race} reads lower case** mid-sentence ("I'll take you for a ride, dwarf."); `{Race}` is there for the start of
  a sentence.

## Fish from above and from behind: to look at on the art sheet (D230)

- **How wide each kind of body is from above** is Claude's guess, per preset (`above` in
  `src/scene/fish-shapes.js`). On the art sheet, "Fish that swim", the last rows: does each fish look right from
  above (the pike's flat bill, the catfish's broad head, the bream thin)? A fish that's wrong can get its own `above`.
- **From behind,** the pectoral and pelvic fins lie out flat to the sides, the dorsal stands up, the anal fin hangs
  down, and the tail swings across; the eyes and barbels show only where the head is wider than the body behind it.
  The tail sweeps a lot from behind on its beat; say if it should swing less.

## The innkeeper's watershield: Claude's calls (8.29, D229)

- **Your line, edited:** "There you are. You've been yourself for a few days now, so I may as well ask again. Would
  you bring me three sprigs of watershield from the calm water of the lake? For the stew. Here, I'll show you the
  way again." "Hey" became "There you are", "try again" became "ask again", and "For the stew." is added.

- **The hand-in is Claude's:** a choice "Here's your watershield" at the innkeeper, shown with three in the bags;
  the innkeeper drops them in the pot: "That's the stew sorted. Thank you, friend." 50 XP (the scholar gives 100 for
  three pages). The quest has one choice only, so the player can't ask "again?" yet: that's your story to tell.

- **Watershield turns up only at the still water,** about one in eight of the plants and things there (weight 8 of 66),
  worth 4. It counts as a water plant for the fish that keep to weed (D150).

- **A game saved before today counts as having played 3 days**, so the innkeeper asks on the next visit to the inn.

## The dwarf gourmet's supper and walk: Claude's calls (8.27, D247)

- **His words are Claude's** (`dwarf-gourmet`'s supper slides, `gourmet-walk`, `gourmet-riverside`,
  `gourmet-heads-home`, four new chatter lines): the trout-and-grayling complaint, "my cousins are wrong about the
  eel", the rune stone by the path, "fish as long as I am" further up. Keep, change?

- **250 XP for the supper**, the same as the first order, though it is four fish, not 34. Less?

- **The walk lasts d4+2 casts** at the upper river, ending early if the player leaves; he stands at x 196, y 96 in
  the placeholder scene. The rune stone is only in the words; does it want to be a hotspot, or a mark on the map?

- **He waits at the river mouth whenever the player next arrives there**, at any hour, not at a set time.

## The demo and the dwarf gourmet: Claude's calls (8.26, D228)

- **The dwarf's opening line, edited from yours:** "Every cook in Ferrstad swears the finest fish come from the
  river. That I must taste for myself! But first, bring me everything these shores have to offer!" "But first" is
  added, so the lake order reads as the step before the river. Keep it?

- **The rest of his words are Claude's** (`content/events/dwarf-gourmet.md`, `content/chatter/gourmet.json`): the
  napkin in his beard, his list of what's still wanted as "· roach · rudd …", the napkin map to the river mouth,
  "another time, friend" once it's done, and five chatter lines (two of them calls). His role reads "Gourmet", his
  first name is rolled from the dwarf list.

- **250 XP for the whole order**, the most any event gives (the scholar's three pages give 100). The order spans a
  game year (34 species, five epic, every season). More, less?

- **The grey of a mark out of the demo** on the map (`#9a907e`, faded ink on the paper), and its name, "Rocky shore
  (not in the demo)"; travelling there from elsewhere says "That place isn't in the demo yet." Placeholders.

- **The dev bench still goes anywhere**, spots out of the demo included, so they can be looked at while being worked
  on. Or should it obey the demo too?

- **Nightfall's three choices no longer say `open: river`**, so the river now comes only from the dwarf, even with
  the demo switched off. Was that what you meant by "dwarves need to show you a path there first"?

## Starting stats and the classes: Claude's calls (Phase 16, D213)

- **The classes' levelling, measured on the build** (16.6, numbers in `docs/history.md`): the Rogue reaches level 5
  as soon as the Fighter (about 290–300 casts) and level 7 in more games, its white items about half its XP; the
  Wizard is the slowest (about 320 casts to level 5) and loses the most fights (56–60%). D213 allowed the Rogue to be
  slower. Leave it, or slow the Rogue (its white-item XP at a third of the level?) or speed the Wizard? Nothing was
  retuned.

- **Jump In's target** (16.12, D225; placeholder, CR-22): each piece a trapezoid 15 pixels long and 5 deep, from
  black outside to red inside, 3 pixels clear of the fish; they fly in over 0.48 s, each setting off up to 0.16 s
  after the others, and overshoot by about a seventh of the way before snapping back (`TARGET_*` in
  `src/scene/target.js`). Look right in `dist/verify/jump-in.png`? Bigger, slower, more bounce?
- **A click counts only once every piece has arrived** (16.12): a click while they still fly does nothing. Or should
  an early click land it too?
- **Up to 5 of the pool's fish swim by** in Jump In's view (`JUMP_SWIMMERS`), the dive showing 3. Fine?

- **The roll shows it as "+ 3 Look Underwater"** (16.11), the perk's name as the term, as an item's or perk's
  bonus shows. Or a word of its own ("known")?


- **The bite on a d20** (16.1): d20 + Fish Find ≥ 11 rather than keeping the d100 and counting each point as 5. The
  same odds a point; the d20 matches the fishing roll, but the bite loses the d100's fine steps. Fine?
- **Content's Fish Find bonuses divided by 5,** a small one rounded to at least ±1: a +3 becomes +1, worth more than
  before (5% against 3%).
- **Fish one point easier, not two** (16.4): at −1 a starting Skill of 0 loses about half its fights (51–55%) and
  a Fighter about a quarter (25–28%); at −2 they were 39–43% and 19%.
- **An old save's character gets a new split** in the migration (16.3) rather than having its old numbers scaled down.
- **Goblin gear's rolled Fish Find is a d2** (16.1, D220), a new die, in place of a d6 a fifth as big: the ticking
  charm, the fortune wheel and the pocket cannon now add 1 or 2. Or a flat +1?
- **The stew's Fish Find lost its spread** (16.1): fish that gave +2, +3 or +6 all give +1 now, +9 and +12 give +2.
  Should some stew fish give more, or is the d20 too coarse for stew buffs?
- **The rolled points are a d3 each** (16.3, D221), every stat as likely: a class rolls its own stat to 4 one time
  in 9, and puts both points elsewhere four times in 9. Or should the dice lean towards the class's own stat?
- **A fish's XP is its difficulty + 1** (16.4, D221), so the lucky hook and the clovers, which make a fish easier,
  still make it worth less, as before. Or should XP come from the species and band alone, whatever makes it easier?
- **An old save's fish already in the pools** (and the class fish on the water) are made a point easier in the
  migration, their XP kept, as new ones are; fish already caught keep their numbers. Fine?
- **The sim's `stats=min`** (16.3) shares the rolled points over the two other stats (Fighter 2/1/1), `stats=max`
  puts both on the class's own (4/0/0). Is 2/1/1 the "worst" character you want measured, or 2/2/0?
- **The Rogue's class line** (`content/classes/rogue-fisher.json`): "Has an eye for anything that isn't a fish: the
  most Loot Find, for white items and the odd treasure." Reads right?
- **The character pane shows Loot Find only**, not the Stuff Find and Treasure Find it adds up to. Show those too?
- **The Rogue's white-item XP counts a new character as level 1** (16.5, D222): at level 0 (under 10 XP) half the
  level rounded up would be 0. Fine, or should a level-0 Rogue get nothing?
- **What counts as a white item found** (16.5, D222): anything that goes into the bags from the water, goblin gear's
  finds and a class fish's stolen goods won back included; items from events, trades and vendors give no XP. Right
  line?
- **The XP shows after the find's line** as a fish's does: "You caught: Alchemist's vial. +1 XP." (`log.found-xp`,
  `log.item-xp`, placeholders). Or a line of its own?
- **The Rogue's class line** now ends "Every white item found gives XP, half the Rogue's level, rounded up." Reads
  right?
- **Fence under a green sun** (16.7, D222) offers two water plants, as everything found then is a plant: they are
  white items. Fine?
- **Polish with every white item here found** leaves the junk as junk and keeps waiting (16.7, D222). Or should it
  fall back to treasure, or be spent anyway?
- **The perks' new texts** (placeholders, CR-12): Fence "When you find a treasure, choose between two treasures; when
  you find a white item, between two white items. Gut is ready again after 3 casts."; Polish "The next junk you find,
  however many casts away, turns out to be a white item worth keeping."; Gut "…there may be something inside."; the
  log's "Under the grime, it is something worth keeping." and "Two things come up: …", and the choice dialog's
  title "Two finds".
- **Magpie Eye's text** (16.8, D223, placeholder, CR-12): "+1 Loot Find.", as Fish Sense's "+1 Fish Find." Fine?
- **Battle Focus and Full Force kept their descriptions** (16.8, D223): neither named its cooldown, and the line
  under them now says "every 13 casts" and "every 10 casts". Enough, or should the texts say more?
- **A fish waiting in a full bucket** (16.9, D223) lights Gut or Bend Reality only once it is kept, whichever fish
  was let go to make room; the log then says "Gut is ready!". A fish caught in the dive or an event into a full
  bucket lights nothing, as with room in it. Fine?
- **Ever-Summoning's 13 casts** (16.10, D223): the 3 summoned casts, then 10, so 3 certain bites in 13, as D216
  says; plain Summon Fish's 10 count its own summoned cast (once in 10). Or 10 counting the third (3 in 12, what the
  stand-in sim measured)?
- **Ever-Summoning's text** (placeholder, CR-12): "Summon Fish lasts for your next 3 casts, and its cooldown starts
  after the third." Reads right?
- **Slow (the witch's spell) doubles only Summon Fish's 10 casts** with Ever-Summoning (16.10, D223), not the 3
  summoned ones: 23 casts, not 26. Fine?

## The green sun and the blood moon: Claude's calls (15.1, 15.2, D211)

- **A treasure or a white find** that would have come under a green sun is a plant too, and there is no empty hook,
  at a spot with plants.
- **A blood moon is rolled at the first sunset of the full phase**, once per full moon, not every night of it.
- **The blood moon's buff** on the bar names it, with no effects; the green sun's carries fish find −10.
- **The omens' colours in the log** (`styles.css`): the green sun's #8fd14f in the dark theme and #2f7a12 in the
  light, the blood moon's #e0503a and #a3160f. Read well on both, and apart from the bad news's red?
- **The aquarium's predators don't grow** when they eat (D212 is the pools only). Should they?

## The minigame prototype skill: to try in Claude Desktop (D227)

`npm run minigame-skill`, then upload `dist/minigame-prototype.zip` in Claude Desktop (Settings, Capabilities,
Skills). `dist/minigame-template.html` is the template as it plays.

- **The example game in the template** (falling minnows, a d20 to grab one) is mine, there so a new prototype
  plays from its first load. Fine, or would you rather it started from fish-bombs?
- **Won or lost only:** the skill tells Claude Desktop that a minigame gives back nothing else, and to write any
  other need (a score, fish saved) into the spec instead. Fine, or should prototypes be free to keep a score?
- **Where a finished page goes:** the port skill expects it in `drafts/` (local only, not tracked). Fine, or
  somewhere tracked, so the prototype is kept with the game?

## The water devil: to try in the game and on the art sheet (14.3)

Start it from the `?dev` bench (Events: `water-devil`), best at the open water; or play it on the art sheet
(`art.html`, "The water devil (fish-bombs)"), where the sliders change the numbers as you play.

- **The game's name, `fish-bombs`**, as `play: fish-bombs` writes it. Fine, or another?
- **The numbers I had to guess** (`FISH_BOMBS` in `src/engine/minigames.js`; the spec didn't give them): a tap counts
  6 px outside a fish; a throw goes no higher than 18 px from the top; it lands at least 12 px inside the walls; the
  first throw 0.8 s after the first tap and after each heart lost; a bumped red fish goes up at 137 px/s and 55 px/s
  sideways; a miss flies 18–34 px to his side and 12–28 px above his hands; he flashes white 0.3 s; he stands at
  least 24 px inside the play area. The fish's five sizes are radii 2, 3, 4, 5 and 6 px.
- **The spec's numbers scaled by 256/560** (gravity 238 rising to 412, the rise of 32 px, his move of 73 px), its
  times kept. The drop from the devil to the bottom is only 73 px at the open water, so the fish fall fast and the
  bands are 18 px each. Too fast, too easy, too hard?
- **A d20 per throw:** each toss-back rolls the small d20 over the scene with the show dice setting on, as you
  asked; with several fish it may be a lot of dice. Keep it, or the words only?
- **The words on screen** (placeholders): the hint "Tap a fish to throw it back", "19+", "17 Hit!", "17 Missed" and
  "Armed!".
- **Where things are:** the devil's hearts along the top middle, yours along the bottom middle (fish land on them);
  a key (Space) only starts the game, it can't throw.
- **The event** (`content/events/water-devil.md`, all placeholder words): at the open water only, weight 1 in its
  own draw (the spot had none). One choice, "Stand your ground": should there be a way to flee, and what would it
  cost? Lost, he takes a d6 of fish, the least valuable first, and is away **d6 + 2 days**.
- **The Arcana of Fish Explosions:** common stuff, value 3 (a guess), flavour mine.

## The first minigame: to try in the game (14.1)

Start it from the `?dev` bench (Events: `fish-cant-swim`), at the reedy shore or anywhere.

- **How fish-swim feels** (`FISH_SWIM` in `src/engine/minigames.js`, in `docs/knobs.md`): eight obstacles, a 70 px
  gap, sinking at up to 170 px a second, a kick of 120 px a second, the obstacles coming at 52 px a second. Too hard,
  too easy, too long?
- **The event** (`content/events/fish-cant-swim.md`, a placeholder): a pumpkinseed at the reedy shore, in its own
  draw beside the prisoner and the junk collector; back again 5 days after it last came. Helping it gives 1 Luck,
  25 XP and the flag `helped-swimmer`; a loss gives nothing. Right fish, right place, right reward?
- **Your line, edited:** "You there, fisherman! I never learnt to swim, and my supper's on the far side of those
  reeds. Help a fish out?" Does it read right?
- **The catch roll shows only your d20** in the pop-up, gold or red, as an event's roll does; the fish's d20 and both
  totals are in the log, as the dive's are. Or should the fish's die be thrown too, as on the line?
- **The helped fish's return** (14.2, `content/events/swimmer-caught.md`): titled "A familiar pumpkinseed", it
  opens "The fish on your line looks up at you, and you know that face." before your line, edited: "Aw, man! You
  taught me how to swim, and now you're going to catch me? Come on. Let me go." The choices: "Let it go" and "Keep
  it". Letting it go gives nothing back but the Luck kept. Read right?
- **Before the first tap nothing moves,** with "Tap to swim" over the water, so a phone player isn't caught out. A
  run's end holds 0.9 s, the fish belly up if lost, before the event's next slide.


## The reading window: to look at in the game

Claude's calls in 13.8 (D202). Delete a line once it looks right, or say what's off.

- **A page can be read with the line out,** as WoW lets you read while fishing; equipping still can't. Fine?
- **The page is parchment in both themes** (`dist/verify/read-dark.png`, `read-light.png`), its text a size up from
  the tooltips' (17 px), and the title in the item's rarity colour. Does it read?
- **The page turns are text buttons,** "Prev" and "Next" either side of "Page 2", where WoW has arrows
  (`dist/verify/read-pages.png`). Fine until CR-20 draws them?
- **A click outside the window closes it,** as do × and Escape. Fine?

## The dice: to look at in the game

Claude's calls in 13.7 (D202). Delete a line once it looks right, or say what's off.

- **The dive's dice land where the fish was struck** and stay there while it swims on, rather than following it; a
  second strike clears the first's dice at once (`dist/verify/dive-dice.png`). Fine?
- **With "Show dice" off, the dive shows no dice,** only the log line. Fine?
- **The dive's losing die is the roll's loser** (D208): a fish whose roll the player won but a full bucket let go
  still greys the fish's die, not the player's. And above water the losing die doesn't grey, only one that didn't
  count (advantage). Both fine?
- **A natural 20's red on the fish's teal die is outlined dark,** as the gold is (`dist/verify/dice-natural-20.png`,
  the art sheet's "The desk's dice"). Does it read?
- **What waits for the dice:** the bucket and the XP bar, and also the action bar (Jump In lights as they land), the
  buff bar, the perk badge, the bags and the HUD's time and weather; the sky in the scene moves at once. Fine?

## Weather and sky: to look at with your own eyes

Claude tuned these by eye or by guess, and no one has checked them in the game. Delete a line once it looks right,
or say what's off. The art sheet shows them all (the open water's Weather and Wind lists, Clouds, The sky).

- **Extreme wind on the water:** every ripple mark shows. Too rough for a lake?
- **An offshore wind** (at your back) leaves the water by the bank calmer, the waves growing further out.
- **The storm's greys** still step far, from pale to near black. Should they be subtler, like the overcast's?
- **Mostly cloudy** hides 55-75% of the sky, against your photo.
- **The sky's size:** the sun, the moon and the clouds are drawn 3 times their old size. Big enough?
- **Which clouds come in which season and weather** (`content/rules/sky.json`, all Claude's first go).
- **The still water's mirror of the sky:** the live sky laid faintly over the photo's own, not a true reflection.

## Fish: to look at in the game

Claude's guesses that no one has watched in play. Delete a line once it looks right, or say what's off. The aquarium,
the dive and Look Underwater show most of them.

- **Hiding on the title screen** (13.14): its fish are species with no actual fish behind them, so there they hide
  by their species' middle lengths. Fine?
- **The marbled lungfish on the eel's numbers** (13.11, D203) is about 19 kg at 2 m, but a small one is light:
  0.4 kg at 60 cm, as an eel is slimmer. Fine?
- **A fish you let go can be eaten under the water before Recall brings it back** (13.18, D203), and one that got
  away with Jump In lit can be gone before the dive (the ability then does nothing). Fine?
- **Bend Reality's line now reads** "You bend reality around [Large Northern pike]. It grows to 87 cm." (D208): it
  can sound as if the pike was large before. Reword it, as "You bend reality: the pike becomes a [Large Northern
  pike], 87 cm."?
- **An event's `release: fish` still takes a marked fish first** (D208): Claude counted only letting go from the
  bucket (and from a full bucket) as letting go; an event's release isn't counted for the Conservationist anyway. Fine?
- **A predator's strike under the water:** its shadow swims to where the prey was, three rings and a little foam.
  Big enough to notice?
- **The deep water shows few shadows,** since its fish swim low (bottom swimmers show 15% of the time).
- **Hiding** in the tank, the dive and the look: does it read as hiding, or as fish twitching?
- **Shoals** turning together, and scattering when one of them is struck.
- **Swimming:** the pike's lunge, and whether resting fish look alive or stuck.
- **Fight styles:** roach, chub, ide and the small silver fish as jumpers; bluegill and pumpkinseed as head-shakers;
  lake trout, char and whitefish as long runners; mangrove jack as a bottom-hugger. The whole list is `fights` in
  the fish files.
- **A manoeuvre's splash and its text over the bobber** ("It leaps!"); no browser check reaches one yet.
- **The tank's warning** on putting a fish in beside a predator: no browser check opens it yet.

## Town and events: to look at in the game

Claude's guesses and first goes in the town and its events, unchecked in play. Delete a line once it looks right, or
say what's off.

- **The junk collector with empty bags** (13.22, `content/events/junk-collector.md`): she peers into the bags and
  says "Nothing? Fish I don't want. Junk, fool. Bring me junk next time.", and the one choice reads "Next time,
  then". Do the line and the choice read right?
- **The scholar's lines** (13.12, D203): his calls are "Those pages... may I?" and, once all three are held, "All
  three? Bring them here!" (a new request, so his call comes back after a "Not yet"); his life lines are "Dragons, a
  flood, a valley. But in what order?" and "This ink is older than the town.". Do they read right?
- **The scholar's event kept its id** (13.12): `the-scholar` changed its trigger in place to a tap rather than being
  retired for a new one, since its slides and flag stayed the same. Fine?
- **The Guild's man's leaving lives in the engine** (D208, `guildManLeaves` in `src/engine/events.js`): his flag
  and timer names are written there, and the d6 of days before the first trip is a knob in the code
  (`GUILD_BACK_DIE`), no longer in an event file. Fine there?
- **Chatter's timing and size:** the first line 2.5 seconds after arriving, the others spread over the minute; the
  text six scene pixels tall, never under 10 CSS pixels (`dist/verify/chatter.png`).
- **The sewers' placeholder painting** (`src/scene/sewers.js`): lamp-lit at any hour, dry in any weather. Does the
  layout read as the reference?
- **The bog's three wins by class** (`content/events/body-in-the-bog.md`): the Fighter's look, the Rogue's knife, the
  Wizard's footnotes on peat. Do they read right?
- **The ten goblin pieces' numbers** (`content/items/goblin-*.json`): which faces do what, the dice, the fixed
  downsides; the singed hat is −2 warmth for 10 casts.
- **The junk collector's trade table** (`content/tables/junk-collector.json`): roughly the junk's worth back in white
  stuff, from one pebble under 5 in value to twelve pebbles, eight vials or four resin from 30.
- **Smaller event numbers:** the elven cogwheel at weight 8 at the reedy shore (one white find in twelve); the
  prisoner's pouch d6+2 casts after keeping quiet.
