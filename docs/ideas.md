# Ideas: events, people, story

The owner's loose ideas for events, characters and the story, kept so they aren't lost. None of this is a requirement
yet: an idea becomes one when it's built or decided (`docs/decisions.md`). The engine work they would need is in
`DEV_PLAN.md`; each idea below names its tasks. Most of the engine work is built, and an idea that is built says so
in a line ("Built:", with its task and decisions) and keeps only what is still open; the rest of the town ideas wait
under DEV_PLAN.md's "From our talks".

**Not here:** anything decided or built (`docs/decisions.md`, `docs/spec.md`), engine tasks (`DEV_PLAN.md`).

Item ideas, twenty kept from a hundred, are under "Items: the twenty" near the end. Kashubian folklore to draw
events, creatures and names from, with 18 game ideas, is in [ideas/kashubian-lore.md](ideas/kashubian-lore.md).

Newest first.

## The Mage Tower and its pool (2026-12-16)

The owner's design talk of 2026-12-15/16 (RoF Creative). Replaces the placeholder "Mage Tower pools" (D110): there is
**one pool**, never "pools". It goes **into the demo**. Engine work: DEV_PLAN.md, to be planned.

**Magic in the world.** A classic world with magic: magic runs underground, like water or ore, in lines, pockets and
deserts. Strong spots draw people who know what to look for. The elves mapped them (where lines cross, pockets of
power) and built **towers** there, reaching above and below ground to tap the source below. The towers are a
**network**, all elven leftovers. The lake itself sits on a huge crossing, which is why its water is magic and why the
elves put their capital there (Claude's guess, kept by the owner 2026-12-16).

**The towers today.** No elves are left, but every tower still has a magic user in it. The lake's tower answers to the
**mages' guild in the City** (the human mages' university of "The last war with Ferrstad"). Mages rotate, but a tower
is usually a post for life, a tenure. The lake's tower stands on the **eastern edge of the forest's sunny heart**
(north of the lake, ringed by the dark swamp); the map's mark should move there (now at the paper's top). It is
**whole, untouched by time**: a slender pale elven spire, kept perfect by the magic below, which is why a tenure there
is prized.

**The pool.** More or less natural: a deep pond (a Polish *staw*) fed by groundwater, where groundwater and magic run
close and mix. It lies in the old mage's **walled garden at the tower's foot**: stone edging, lilies, the tower rising
behind the water. The owner will bring a koi pond photo for the painting.

**The old mage**, never named (the owner, 2026-12-16: known only as "the old mage"), was very old and barely alive at the end, kept going mostly by the pool's water. Fascinated by life
and how it meets magic, he **seeded the pool with koi and goldfish**, which grew strange and multiplied until there
are far too many.

**The Mage of the Tower** (her title) is **Milena**, young and wanting to help everyone. She was the old mage's
**last apprentice**: she nursed him through his last years, and the guild gave her the tenure young, so she inherited
his mess and his fish (and won't just poison them). The player builds **standing** with her; it needn't do much yet.

**The quest.**
- **She comes to the inn** looking for a fisher, **2d10+10 days after the dwarf gourmet's order is done** (`dwarf-gourmet`): word
  of a fisher who catches anything has reached the tower.
- **Mages don't walk:** she **teleports** to the tower with the player. After that the pool is **a spot on the map**
  like any other.
- **The cull:** every fish caught there really thins the pool (D157's pools); once it falls below a healthy number
  she says so. The fish **breed back**, so she may ask again. **The healthy number** is the pool's normal size
  (D157), and she asks again only once it has climbed back to **double** that (the owner, 2026-12-16: rarely).
- **The reward:** at the end she dunks the player's bucket in the pool, making it **bigger on the inside: +8 fish**
  on top of whatever the bucket held (`bucketSize`).

**The fish:** koi and goldfish only, the old mage's (goldfish grow huge loose in ponds, as they really do). They are
**visibly magical**, drawn as their own fish: **three** of them (the owner, 2026-12-16), one glowing at night, a koi
with a dragon's whiskers, and a third Claude drafts as a placeholder; and **many are class
fish (D114), Witches and Shamans**: the existing classes, no new one.

**After the demo:** the tower network could carry the player elsewhere in the world for small quests, as the tower
pool and the sewers are now. The three map fragments ("towers and pools, and a path between them") become the
network's map, a later find, not the way to this tower.

**Names to fix in content** (text only; ids are permanent, D44): the place "The Mage Tower pools", the spot "the first
pool", the fragments' flavour.

## The fish lover (the owner, 2026-12-14)

A person in a homemade carp suit, met now and then at the lake's spots, who tells fishing superstitions, some of
them true. **THEY OFTEN SPEAK IN CAPITALS BECAUSE THEY JUST LOVE FISH SO MUCH.** Nobody knows if they are a he or a
she: the text always says "they". They learned it all from their own grandma, never seen (not the Onion Grandma).

**The owner's picks:**

- **Meter events at the lake, rare:** a few times a year, about once a season, telling two or three sayings a visit.
  A couple of events, not one.
- **The true sayings** hint at rules already in the game, and **two or three new small charms** are made true with
  a hidden buff. The false sayings do nothing.
- **The charms are aquarium decorations,** and they are earned by **freeing fish** in front of the fish lover: the
  fish lover asks to see a fish from the bucket, admires it, and the two of you let it go.
- **The charms are Polish folk charms:** a carp scale, a holey stone, a juniper sprig (below).
- **Players with the Conservationist perk get their own lines.**
- **One costume:** a homemade sackcloth carp suit with painted scales and a hood with a mouth, the same every visit
  (one 64×64 event picture, CR-6).

**The example is true already:** "let every Tiny fish go and you'll catch bigger fish". A fish let go goes back into
the spot's pool (R3.6), and a predator that eats it grows a size band (D212).

**Claude's guesses, not yet confirmed:**

*The visits.* The first meeting can come in any season; then one visit per season, each once (`needs: season`).
The 3d6+18-day timer only lets the next visit **join the event pool** (the owner, 2026-12-16: these special events
must not always happen); it comes when the pool's roll picks it, which may be a long while once there are many
metered events. Five events: `fish-lover` (first), `fish-lover-spring`,
`-summer`, `-autumn`, `-winter`, all in the lake location's `events` list at weight 1, as the toad is.

*The sayings,* three a visit; T = true through a rule already in, C = true through a new charm, F = does nothing.

| Visit | Saying | Kind | Where it comes from |
|---|---|---|---|
| First | "LET EVERY TINY FISH GO AND THE BIG ONES COME!" | T (D212) | the owner |
| First | Spit on the worm before you cast. | F | Polish anglers' custom (*pluć na robaka*) |
| First | When someone wishes you "break a rod!", never say thank you. | F | Polish anglers' custom (*połamania kija*) |
| Spring | Fish bite when the moon stands over the lake, or right under it. | T (D168, moon tables) | solunar tables |
| Spring | A stone with a hole, found on the shore, brings the first fish of the day. | C (holey stone) | the Slavic *kurzy bóg* ("chicken god") amulet |
| Spring | Wind from the east, fish bite least. | F | English and Polish anglers' rhyme |
| Summer | On a grey day the big ones feed. | T (carp, tench, bream, pike, zander prefer overcast) | anglers' lore |
| Summer | Carp love a full moon. | T (common carp `moon: full`) | anglers' lore |
| Summer | Never step over a rod. | F | anglers' custom |
| Autumn | The pike bites when the leaves fall. | T (pike prefers autumn) | anglers' lore |
| Autumn | Juniper by the bait keeps it on the hook. | C (juniper sprig) | juniper is protective in Kashubian custom |
| Autumn | Don't count your fish out loud. | F | anglers' custom |
| Winter | Keep a carp scale from Christmas Eve and you'll never go short. | C (carp scale) | Polish Christmas Eve custom |
| Winter | The burbot bites in snow, on the darkest nights. | T (burbot: winter, snow, night, dark moon) | anglers' lore |
| Winter | Whistling on the water calls up the wind. | F | sailors' and fishers' custom |

*The charms* (kept by the owner, 2026-12-16), items that work only while in the aquarium (the Aquarium perk); in the bags they do nothing. Each is
given once, for freeing a fish of the kind named; a visit offers any charm not yet earned, so one missed comes back.

| Charm | Freed to earn it | While in the tank |
|---|---|---|
| Carp scale | a Big fish (the first visit; the owner, 2026-12-16: pricier) | +1 Luck, as the marimo (D150) |
| Holey stone | a Tiny fish | +5 Fish Find on the first cast of each game day |
| Juniper sprig | a rare fish (the owner, 2026-12-16: pricier) | once a game day, a lost fight keeps its bait |

*The freeing.* The fish goes back into the spot's pool as a release from the bucket does, so it counts for the
Conservationist and can feed a predator. A Conservationist is greeted as "ONE OF US!", and an endangered fish freed in
front of them gets a line of pure joy. Freeing is always a choice; "Keep my fish" ends the visit with the sayings told.

**Fish tank decorations for fish (the owner, 2026-12-14).** Besides the charms, the fish lover sells plain aquarium decorations
that do nothing at all, paid for in fish. They let the fish go afterwards, but those fish don't rejoin the pool.
*Claude's guesses:* every visit has "Show me your decorations" (`shop: fish-lover`), a vendor with no place in town,
opened only by their events. The fish they take vanish from the lake because they carry them off in a bucket to
the pond behind grandma's house, "WHERE THE BIG ONES CAN'T BULLY THEM". A vendor's fish costs already take fish from
the bucket for good, so nothing new is needed there. The goods and prices:

| Decoration | Price | Note |
|---|---|---|
| Painted pebble with a fish on it | 3 fish, any | |
| Clay toad | 5 fish, any | a nod to the toad in the shallows |
| Little wooden boat | 2 uncommon fish | |
| Pine-cone giant | 2 uncommon fish | the Kashubian *stolem* tale: a fisherman dropping pine cones on sleeping giants |
| Little sunken castle | 1 rare fish | a nod to the drowned elven valley |
| Wooden fisherman who looks a bit like you | 1 epic fish | |

**Needs:** an event word to free a bucket fish into the pool as the player's release, by band, species or
`predator` (`release: fish` only lets a `trigger: catch` fish go for good); `needs: fish tiny` and
`needs: fish predator`; decorations in the aquarium (R17.5 names them, none exist) with buffs while placed; a
vendor with no place, opened only by events; the three charms' buffs (the first cast of the day, a lost fight
keeping its bait).

## What's left of the elven valley (2026-12-13)

The answer to "what are the signs that the story happened?" (the story is below). Agreed with the owner in the
project chat, by voice and yes/no answers; Claude's guesses are marked.

**The elves live on.** Very deep under the water, every elf of the valley lives on as a **fishman**, cursed never to
leave the valley they prized so much: the water that once saved them from dragonfire now keeps them. Their ruler is
**the Sunken King**. In Magic: The Gathering colours the fishmen are Sultai (black, green, blue).

- **The Sunken King is the lake's legendary fish** (see "Legendary fish"). How he is met is **not decided** (the
  owner, 2026-12-16: left for the ending's own talk); Claude's earlier guess was the deep water, only on the Last
  Bobber ("Items: the twenty", 20). Meeting him is where the ending is offered.
- **One ending of the game is joining the Sunken King's ranks,** by the player's own choice. Beyond the demo: the
  deepest water is at spots the demo switches off (D228), which suits it.
- **The fishmen stay hidden for the whole demo.** It shows only signs, and no bells ring under the lake in it.
- **The demo's spots still show signs:** the elven cogwheel is one (8.18), and the sets' pieces are more
  ("Strange people and their collections").
- **The townsfolk know the story only as superstitions;** the junk collector alone knows all of it.
- **The valley's old edge** is the line of fallen mountains on the north-east shore, towards the sea: where the
  storm sealed the valley off.

**The linden.** A big, very old linden (*lipa*) stands in town, made magical by the lake's water. It is an elven tree,
the last of their orchards. The Onion Grandma waters it from the well every day, as she waters her onions, and the tree
wishes it was an onion. It stands by the inn, where the old road began, and it can't burn (Claude's guesses, kept by
the owner 2026-12-16), after the Slavic belief that lightning spares a linden (`docs/sources.md`, "The elven valley's signs").

**The old folks,** a hidden faction: the Onion Grandma, the junk collector and the innkeeper. Standing gained with one
of them gives some standing with all of them (D240's standings). The junk collector trades for the fishmen: she buys
the player's junk for them under a bargain, and her "better things" come from below. She may visit the inn; when she
does, everyone leaves but the staff and the Onion Grandma, who stay and talk about the old days.

**More signs, Claude's guesses** (not agreed): the old road's pale paving under the inn shows at the reedy shore in a
dry year; fire burns low and bluish by the lake, and dwarves won't forge here; patches of open water never freeze
where the water dragons breathed (the frostfin grayling fits); people who drink from the well a long time have warm
hands and are slow to burn; after the demo, bells ring under the lake on still nights, as in the Kashubian sunken-bell
tales ([ideas/kashubian-lore.md](ideas/kashubian-lore.md), section 2).

**The innkeeper's ending** (the owner's brainstorm, 2026-12-13, not developed yet). After two or more game years the
innkeeper, thinking of retiring, offers the player the inn; other triggers talked of were holding the right standing
with him for two game years, or a "worthiness" checklist. He then builds a boat and leaves to join the fishmen.
Standing with him grows through errands, helping around the inn, its minigames (saving the slop, chopping wood,
filleting fish) and collecting debts from troublesome customers; it falls when the player plays dice, which he
hates, though powerful people play there.

**Open:** does joining the King end the save for good, or play on under the water?

## The lost fishers (2026-12-15)

The owner's design talk of 2026-12-15 (decision cards). It answers "what happened to everyone else who tried to fish
the lake, and why does nobody we know have the idea?" and makes the answer a quest. Nothing here is built; marked
*(Claude's guess)* where the owner hasn't said yes.

**Taken, then forgotten.** People did fish the lake, and the lake took them: some joined the Sunken King's ranks
(the same road as the player's ending, "What's left of the elven valley" above), others died to its hazards. The
townsfolk don't remember them, and the idea of fishing the lake no longer occurs to them: the well, fed by the lake,
mellows whoever drinks from it for about two years ("The town and the lands around it"), and this is part of it. The
player is new, so not yet. This is why the junk collector greets them with "Only a fool would fish in these waters!",
why the eccentric noble ignores "the stories" ("City and kingdom humans"), and why the stew's fish are mostly the
player's.

**The inn's guest book** ties the stories together. Every lodger signs it; beside some names is "came to fish". The
player is already in it, the last line, and doesn't remember signing, just as they don't remember giving the
innkeeper all their money (the `welcome` event's forgotten past). The innkeeper can't say what became of the others.
When a story is solved, the fisher's fate is written in beside their name.

- **More names than stories:** the book lists about a dozen fishers; the demo solves four, and the rest wait for
  spots beyond the demo (D228), so the book itself says the lake has taken many.
- **Each story is told its own way,** so they don't get samey: one in pieces found in any order, one a chain, one a
  single find, one in talk (below).
- **The reward is the fisher's gear, restored:** each solved story gives that fisher's own item as usable gear, with
  an upside and a cost like every item. *(The items below are Claude's guesses; their numbers are not set.)*
- **Past characters join the book:** a character of the player's who reaches an ending shows up in a later game's
  guest book. That needs progress kept across characters, planned in its own talk (the owner, 2026-12-15).
- **Player death** will become possible too, later (the owner); the lost fishers' hazards are where it would come from.

**The four in the demo** *(Claude's guesses: names, spots, fates, signs and gear; the owner picked the drunk, and on
2026-12-16 kept the four, changed Agata's fate and the drunk's telling, and dropped the innkeeper's memory)*. **Their
gear** (the owner, 2026-12-16) is items like any other, with benefits and drawbacks, each named as the fisher's own:
"Wojtek's net", "Halvar's reel", "Agata's ice rod".

1. **Wojtek Sadura**, a coast fisher who brought his own boat (reedy shore). Rowed to the deep water on a still night
   and joined the Sunken King. *Pieces in any order:* his boat's ribs in the reeds, his net fished up (the innkeeper
   remembers nothing of him: the owner dropped that clue, 2026-12-16). The last piece comes from below: the junk collector brings his
   knife with his greetings. *Gear:* his net.
2. **Halvar**, a dwarf from Ferrstad (river mouth). The spring flood took him. *A chain:* a dwarven reel fished up at
   the river mouth; the dwarf gourmet knows the maker's mark and sends the player to ask the caravan; a caravan dwarf
   remembers Halvar going out in flood season; his rune is carved on a tree above the old flood line. *Gear:* his reel.
3. **Agata Mrozek** (the swamp). Died there, and something in the swamp half ate her; how she died is never known,
   and the player never finds out (the owner, 2026-12-16). *A single find:* at the spring thaw the bog gives up what
   is left of her, with her ice rod. *Gear:* Agata's ice rod, good in winter.
4. **The drunk** (the inn's `the-drunk`, picked by the owner): once a lake fisher himself, he drank the well for two
   years and forgot. He leaves the inn after the bog (`drunk-gone`) and comes back a season later (the owner); his
   story goes on from there. *In talk* (the owner, 2026-12-16): once the player has read the guest book, they can
   talk to the drunk and confront him with his name in it. Complicated feelings cross his face; he drinks what is
   left in his cup and leaves for the night. End of story: no memory coming back. *Gear:* his old rod, found the
   next morning (or the next time the player goes there) on arriving at the reedy shore (the owner, 2026-12-16).

**Needs:** a guest book the player can read (a lorebook-like page that fills in), the drunk's return a season after
`drunk-gone`, a thaw event at the swamp, and kept-across-characters progress for the ending names.

## Ice floes in winter (2026-12-13)

The water never freezes (D149), but some time later winter could bring **ice floes** (Polish *kry*) drifting on it.
Nothing more decided yet.

## The setting: a fantasy Kashubia (2026-12-10)

The world is a fantasy version of Kashubia, the owner's own region: the humans the player meets most are Slavic (the
idea of the owner's wife). Places and people are based on the real ones, never copies of them. The folklore, the
calendar, the social history and the naming patterns are gathered in
[ideas/kashubian-lore.md](ideas/kashubian-lore.md); read it before writing events, creatures or names.

**The City** (Kolradia's capital) is on the coast: a mix of the Tricity (Gdańsk, Gdynia, Sopot) and a small Kashubian
town like Kartuzy.
- **A port, and a proper castle up on a hill.** If the castle is ever drawn or described, it is based on the owner's
  hometown castle, the Ducal Castle in Oleśnica (Lower Silesia; the facts are in `docs/sources.md`, "The setting").
  The owner, who grew up there: it was once ringed by a moat, since eroded and partly gone, so it now sits on a rise,
  steep on one side. The owner can supply a photo when one is needed; no image search until then. The town's motto:
  "A Town of Towers and Roses".
- **The sea-fish trader brings only herring,** as Gdynia is famous for. One sea fish, one piece of art.
- **Thread:** made, or once made, close to the Tricity, so the City trades thread, not only cloth. It fits the
  villagers who make clothing.
- **What else the City trades:** open, to be picked from what Pomerania traded over the last 500 years
  (`docs/sources.md`, "Pomerania's trade"). Claude's first guess at how it fits: the Breadbasket's grain passes
  through town on its way to the City; the City sends back herring, salt, spices, wine, cloth and metalwork; amber is
  the City's own craft; the lake's smoked eel and whitefish are what a City buyer would want.

## The blood moon in the game (2026-12-06)

Loose notes from the owner on how the blood moon (D174) comes into the game. **Built:** when it comes, and the
predators growing as they eat (15.2, D211, D212); the rest below is open.

- **The fish:** predator fish hunt constantly until there is no prey left.
- **The dwarves** are greatly inspired: everything they craft the next winter is of the highest quality.
- **The Wildlands** take it as a sign from the gods to prepare for war: sometimes between the clans, sometimes on the
  forts, depending on what's going on there. Far enough away that chance decides which. Refined 2026-12-11 (under
  "Frontier and Wildlands people"): to the steppe it is a night of truth before Kyzył Kagan, a time of gathering and
  rituals that often ends in fighting among themselves, and they attack only when recent events give them a reason;
  to humans it means the Wild Folk will fight, so it pushes the City's mood towards Tense. And the Wild Folk make a
  pilgrimage east to bathe in the lake, which the kingdom tries to stop: kept out, or the town ringed with yurts.
- **Monsters** in the lake and nearby are agitated, with events during the blood moon and after it.

## The green sun in the game (2026-12-06)

Loose notes from the owner on how the green sun (D175) comes into the game. **Built:** when it comes, the lower
fish find and the plants caught in place of anything else (15.1, D211); the rest below is open.

- **Plants grow extremely fast** under it.
- **The harvest:** a year with a green sun has an abundant harvest, whatever else happened that year.
- **Events after it:** some events fire because a green sun happened: since it did, X happens when the player goes
  to Y. Needs the game to remember that it came this year (a flag or a dated record events can test).

## Three events: the bird, the prisoner, the bog (2026-11-29)

From the owner's voice notes. **Built:** the mechanical bird and its goblin gear, the escaped prisoner, the body in
the bog and the Guild's sewers (8.17 to 8.22, D192 to D198, D204, D208; their words are CR-10); since 8.30 (D231) the
bog belongs to the drunk's way to the swamp. What is still open:

- **The bounty board.** Giving the prisoner up makes the guards think better of the player (`guard-rep`, kept), and
  the guard post in town opens a bounty board: small jobs for rewards and more reputation. To begin with: find
  something lost in the lake (a soldier's helmet, a seal ring), report poachers met at a spot (an event of its own),
  and supply the garrison with fish, like the raid orders.
- **The prisoner and the penal colony,** tied both ways: an escape can bring the soldiers, and the soldiers bringing
  prisoners to town ("City and kingdom humans") can bring an escape. That waits for the world sim. Once per game.
- **The bird's later orders** ask for more of the same; the owner wanted them to bring better goblin gear back too,
  from a first pool of six pieces or more.
- **The Guild's repeat orders** give nothing after the first (D198); going down is the payoff for now.

## Legendary fish (the owner, 2026-11-29)

Not a rarer kind of epic: each legendary fish is one of a kind, with its own events or rules for catching it. Some
give a perk when eaten, others are objectives. All of them are intelligent, like the class fish.

The lake's own legendary is the Sunken King, king of the fishmen (the owner, 2026-12-13; "What's left of the elven
valley").

## The world sim, group by group (2026-11-26)

The owner's answers to "Simulating who comes to town" (below), given one group at a time and aiming at a living world.
Nothing here is decided yet: once every group is in, they become world-sim data and requirements together.

### The dwarven caravan

**Refined (2026-12-19, D272), built the same day (8.44, `src/engine/caravan.js`):** the journey, the mood, the size and
the stew; the numbers there replace the guesses below. The orders, the haggling and the gifts are still ideas, and
the mood is kept with its reasons for them (Tier 2).

**The route.** The caravan sets out from Ferrstad, stays two nights in town, goes on to the City (Kolradia's capital),
comes back, stays one night, and goes home. Spring and autumn take the same route.

**Twice a year, before and after winter.**

- **Autumn:** they bring their harvest and trade it for supplies, mostly food and wood, and take crafting orders. They
  must reach the City and get back home after their harvest but before the first day of winter. The window is tight,
  with 28-day seasons and the cities some way apart, and a wet summer that delays the harvest makes it tighter. When
  time runs short they cut their stay in town short. They carry goods their city needs, so they never give up on
  getting home. (d12+8) dwarves.
- **Over winter** the dwarves craft the goods ordered in autumn. A cold winter with a lot of snow keeps them inside the
  mountain, so they make more goods, and better ones.
- **Spring:** they set out from Ferrstad on day d4 of spring, carrying the winter's goods to sell. An easier journey.
  (d4+3) dwarves.

**What they bring to eat:** as in "What goes into the stew" in "The town and the lands around it" (below), for both
caravans. That list gets polished before the requirements are written.

**Carts and rams.** Mostly carts drawn by Giant Dwarven Rams, plus pack rams. The autumn caravan has at least two carts
(food and wood); the spring one has one cart or none, and mostly packs. The numbers are still to be worked out. The
rams walk at an ox's pace or a little faster, once the map gives the distances and the day's travel (`docs/sources.md`,
"Caravan pace": a laden ox wagon makes about 12-15 miles, 19-24 km, a day).

**The caravan's mood,** strongest first:

1. **An accident on the road,** rare (1-2 on a d20, rolled once per journey; if it happens, a roll decides which of
   the four legs). Bandits, or a ram or a dwarf hurt. An accident on the last leg, from town home to Ferrstad, costs
   the town nothing, but it can come up in what they say next time ("Last time we travelled, things got rough"). Stronger than anything else, and it snowballs: it slows them, so they are likely to run late too, and a hurt
   dwarf or ram means a smaller caravan arrives, with news of why. It never harms the player's order.
2. **Autumn:** how good their summer harvest was. **Spring:** how good the goods they bring are, which follows how
   harsh the winter was, with some wiggle.
3. **What has happened in Ferrstad.** Later a source of gossip and dialogue; to begin with a d100 on a bell curve,
   terrible on the left, amazing on the right, with generic lines. Since 8.42, Ferrstad's mood (D263) can stand in for
   the d100: `cityMood(state, 'ferrstad')`, or the caravan dwarves' `ferrstadNews`.
4. **Running late.** Arriving in town later than planned, they cut the first stay short, which sours the mood a
   little but is no catastrophe. Real lateness bites on the way back, once they know they can't make it home before
   winter and can do little about it: the one-night return stay is the grim one.
5. **Rain on the road,** either way. They may grumble about the human lands' weather.

**What the mood does:** flavour in what they say. In a good mood they let the player haggle for a better price (a
luck roll, at a lower DC). In a bad mood they take no orders at all, unless the player first gives them something they
like for free: the same things orders are paid in (a fish they like, or an item of high quality), so in effect it
adds to the price, and it can lift their mood. Food and drink (what they eat and drink at the inn, what they put in the stew) is for later.

**The people.** The dwarves stay at the inn, and some of them always guard the caravan, in shifts. The caravan master
and his child come every time; the others are rolled from a pool and may come again in later caravans, the way the
fish pool keeps its fish: a player seeing their second caravan should know most of the faces. The first caravan is
the master, his child and a band of rolled dwarves. The child is a young adult (the game has no children), and since
dwarves live long, everyone stays roughly the same over the years. Being the master's child is flavour and a constant,
perhaps a source of events. How many come is
mostly flavour: how packed the town and the inn are. A very early idea: any dwarf may carry an event of their own, so
a bigger caravan means a better chance of one.

**For the player (first ideas):**

- Order gear in autumn, paying up front, and collect it in spring: the way to get dwarven fishing poles, lines and
  trinkets. An order the player doesn't collect is left at the inn as a package; it waits for the player's next
  visit and is handed over as they come in ("You got something from the dwarves").
- The dwarves like two kinds of fish: fish that can't be caught in their river, and fish thought to taste poor. The
  tastiest fish belong to both. Like all dwarves they prize anything of high quality; nothing in the game uses that
  yet, so probably the usual trading, and some white items (examples of elven craftsmanship?).

### The villagers (2026-11-28)

Everyone who lives a day's walk from the inn or less, and so comes by often.

**The Old Crossroads.** The town is hardly a town at all, but everyone knows it as the Old Crossroads. The inn and a
few houses stand by the lake; beyond them the buildings thin out until there is nothing but farmland and pasture.

**The farms, by distance from the lake.** The world is whatever the owner says, but a little research spares it
embarrassing mistakes. A central-European climate, well watered. The owner's sketch, nearest first:

1. Vegetables in season, fruit orchards, chickens.
2. Chickens, ducks, geese, potatoes.
3. Sheep, goats, and a horse breeder's ranch.
4. Grain (wheat and oats), and sheep pasture.

The reasoning: the further from the lake, the less water, so what is grown changes with distance. The dry country lies
further west, in the Wildlands. (Checked against farming history in `docs/sources.md`, "The farms around the town".)

After the research (2026-11-28):

- **Potatoes and glass jars stay,** though both are late on Earth: this is a fantasy world.
- **The lake is the player's.** The ducks and geese live on ponds near it instead: a lake district like Poland's, many
  small pools, mostly unconnected, around one great lake. They are for the sim and the lore, and may never be a number
  in the game if nothing needs one; the player never goes there.
- **Woodland belongs in the rings.** Where exactly waits for the owner's larger map of the world, which a tool will
  then make more realistic.
- **Rye is the bread grain,** not wheat. Wheat and rice are more exotic crops, brought from the Wildlands.
- **One family per farm type** to begin with, to see how many people that makes to keep up.

**The families, answered (2026-11-28):**

- **Three generations** under one roof, with 1d6+1 children. People from one family may help with another family's
  work.
- **Human only.** Any exception lives further west.
- **Families change over the years:** births, deaths, marriages, people leaving. Perhaps the sim runs some years
  before the game begins (ten? a generation?) so the village has a past. The player would notice little of it unless
  devoted to one save for five years or more.
- **The goals** show in all three ways: what a family talks about, what they ask the player for, and a level that sets
  their mood (to refine).
- **Personality:** a global list of adjectives, about 40 ("NPC personality" in `docs/sources.md`: psychology's
  standard short list happens to be 40). Claude's suggestion, not yet settled: start from that list as about 20
  opposite pairs, plain village words in place of the stiff ones, plus pairs for honesty, greed and courage
  (generous/greedy, honest/sly, brave/timid); 2 or 3 adjectives each. The owner agreed to the pairs on 2026-12-10;
  Claude's 21 pairs are built as data (D240, `content/rules/personality.json`).
  - **Opposite pairs,** never both halves on one person.
  - **They set who gets on with whom,** and they run in families: children take theirs mostly from their parents,
    with some wobble on top to mix things up.
  - **They change over the years;** with pairs, a change can be a flip to the opposite.
  - **Children have them too.**

**The harvest, answered (2026-11-28):**

- **Each farm type has its own harvest,** from the weather: a wet summer can ruin the rye and suit the vegetables.
- **Three grades: bad, good, exceptional.** A middling harvest counts as good.
- **The gatherings run from late summer through all of autumn,** and the dwarves' autumn caravan joins in at some
  point. If 28-day seasons get too tight or too eventful, the 28 may change, but try it with 28 first.
- **Built:** the grades, from the year's weather, and what they change at the stew (8.35, D259); the gatherings and
  preserves are not.

**Preserves and the player, answered:**

- **No fixed exchange:** literally one or two jars back. Trading for more later, perhaps; to be worked out.
- **Giving nothing in a bad year** lowers the mood. It has a floor, and the player can raise it. Nothing punishes the
  player: metaphorical doors stay shut until opened, with bad vibes and wishes for help that come as quests and events.
- **Standing per group, family or person:** an early concept, for later.

**The good-year trading, answered:**

- **Mostly general rules** ("the shepherd trades wool for anything of high quality") that players chain together, guided
  by some dialogue. The owner more and more thinks dialogue should grow apart from events, at least partly.
- **Villagers make clothing** (the clothing slots); the dwarves make fishing gear.

**Chatter (the owner, 2026-11-29):** text for people appearing above their heads in the scene: "A moment of your
time." (the Guild's man), "I wish I had some dwarven mead." (the innkeeper), "CUSTOMER! APPROACH ME!" (the
mechanical bird). A person can have lines that need flags; each shows about once a minute and stays a few seconds.
The class fish speak too, above their aura. **Built:** 8.23, and 8.25 for the lines that call the player over (D199, D201).

**Follow-ups, answered (2026-11-28):**

- **Dialogue apart from events:** mood-led dialogue looks too complicated for the clean event and quest format, so
  it was an investigation first, written as `docs/dialogue.md` (8.16, with the owner's questions at its end), together
  with **chatter**: short lines above people (and perhaps fish) that show a mood, an intent or a need; chatter is built
  (above).
- **An adjective flips only with a big event** in a person's life.
- **The autumn gathering:** leaning towards a few villagers in town each day, to be settled by testing.
- **The dwarves** turn up at the gathering and make it better if they have something to add, and trade with the
  villagers too.
- **Clothing slots:** the game has only a hat so far (rod, line, bobber, bait, hat and two trinkets); what the
  villagers make needs more clothing slots, still to be chosen.

**The named people, answered:**

- **The sim is nudged so they come often enough.** The Onion Grandma is there every day with her never-ending onions.
- **They belong to families and have needs like everyone,** but a person "upgraded" to a named character gets more
  written by hand than the generic quests ("mood and hunger: gather food", "give this one a white item for
  standing").

**Families.** Each farm is worked by at least one family. Family sizes follow pre-industrial farming on Earth: there
is some magic and some machinery, but families are still large, for the working hands. Some families are wholly
generated, most partly; some people are written by hand. For example:

- **The Onion Grandma,** who always brings her onions and their kin (leeks, garlic, shallots) to the inn.
- **A hardy human shepherd** who brings meat now and then, and thanks the sheep for their sacrifice.
- **A disgruntled oat farmer,** forever complaining about taxes, and how the Khans of the Wildlands (a word we may not
  keep) don't make their people cough up nearly as much.

**Once a family is generated, it lives.** Each person has a personality: probably a couple of adjectives from one
global list, shared by every NPC in the game and used both by the sim and in dialogue (requirements to come). Each
family pursues, in order: survival; a good harvest; enough food to last the winter; keeping their roof sound; a better
life; and creative pursuits.

**After a bad harvest** many of them gather in town to pool what they have and ready themselves for winter. There is
pickling, salting and other ways of putting food by (research needed). The dwarves bring glass jars and other
containers; salt comes from the dwarves' mines and from the City's humans (sea salt). Here the player can make a great
difference to whether everyone gets through the winter, by giving fish. The village makes all kinds of fish preserves
from it, and these come back to the player as consumables that give stew buffs (requirements to refine): give a lot of
fish, get a jar or two back. Helping raises the player's standing with the villagers.

**Standing, later perhaps:** a line in the log or book for each group the player knows. "Farmers: liked", "Dwarven
caravan: suspicious". **Built** as the journal's Reputation tab (8.39, D261).

**After a good harvest** they gather too, but in a different mood: more sharing, so more variety in the stew and the
preserves. Fish isn't what they need then; they want more, so they ask for unique white items and are open to crafting
gear. For example: give the shepherd an artifact fished from the lake and get wool; give the wool and some water plants
to the Onion Grandma and she makes you winter clothes. It also shows the kind of longer chain of player actions that
leads to the better rewards.

**Harvests and needs** follow farming on Earth (research needed), which should help give all this its shape.

### City and kingdom humans (2026-12-10)

The owner's answers to questions 1-12 of Claude Code's list, given by voice in a Claude Desktop chat. Names of
particular people are placeholders: they come from the name generator.

**Who comes:**
- **Tax collectors,** around March and September (as in real medieval settings), and also whenever the king declares a
  special need. A named regular, like the caravan master. Like the caravan, they stop at the inn both ways, to and
  from the Breadbasket, so each trip is two visits.
- **Soldiers** are not a common sight. Some years there are no army convoys; in others a request comes from the
  frontier and the prisons are emptied to fill penal units. A common soldier coming back from the forts is rarer
  still. Military couriers come 1-8 times a year. The sim tells the story: more unrest on the frontier, more
  couriers, then a request for soldiers.
- **Travelling merchants** who deal with cooks and bakers: they bring salt, herbs and spices, and want fish and
  alchemical ingredients.
- **City traders,** all four of Claude's suggestions:
  1. A fishmonger's buyer: brings sea salt and dried sea fish (herring, see the setting above), wants smoked or salted
     lake fish for the City market.
  2. An apothecary's agent: brings glass vials and wax, wants rare lake weeds and fish organs, competing with the
     town's own Alchemist.
  3. A trophy hunter's servant: brings fine hooks or line, wants only record-sized fish.
  4. A cloth trader: brings dyes, wool and thread, wants preserves for the road.
- **An eccentric noble** who comes to fish (an event): ignores the stories of the cursed, dangerous lake and invites
  the player to a friendly competition the next day, sunrise to sunset, most fish wins. A 50% chance they get lost,
  and a follow-up event finds their body.

**Calendar or chance:** the tax collectors on a calendar, everyone else by chance.

**The tax collectors.** Tax comes with owning land, so the player is never taxed; it takes a share of the harvest. A
bad harvest with the autumn collection is a chance for ugly scenes, and for the collector to end up dead in the lake
or the swamp. **An event:** the collector confronts the Alchemist (who clearly has a house), who answers "I have
nothing that is subject to the royal tax." The player may pay instead; there is no coin (barter, D86), so a valuable
white item. In return, a favour from the Alchemist: standing that lowers prices, or no vials needed because the
Alchemist supplies their own.

**Soldiers.** Penal units bring events (one is already in the game: the escaped prisoner, 8.18). When a penal unit
comes, the officers sit at the inn while foot soldiers guard the "recruits" in a camp by the town. Soldiers and
officers want booze and preserves.

**City people and villagers.** It depends on who you are. Only land is taxed, so the landowners, the richer families
further out, resent the City. The villagers nearest the lake own next to no land, just a small hut, so they pay
little tax and feel it less. To ordinary people, City folk turning up is an event in itself. The Old Crossroads is slow
and busy at once: always different faces passing, but in the end everyone cares about what they're actually doing, and
everyone who has lived there long enough is mellow (the well, below).

**News from the City (11, 2026-12-11):** a first version rolls on ranges, tabletop style, for a simple **City mood**
that travellers' chatter reflects; real news tables can come later. The moods, with example reasons:
- **Calm:** a good harvest; taxes collected without trouble.
- **Tense:** rumours of war with Ferrstad, or tariff trouble with it; the road list cut.
- **Celebrating:** a royal wedding; a victory at the frontier.
- **Grieving:** a plague in the capital; a death blamed on a Wild Folk incursion.

A blood moon pushes the mood towards Tense (to humans it means the Wild Folk will fight). The university's mages
could feed it too ("The last war", under "The town and the lands around it").
- **Built:** the four moods with reasons, rolled weekly, pushed by the omens and the harvest, brought to the inn late
  by travellers, and what they change at the inn (8.38, D260); the university's mages and real news tables are not.

**How City people and villagers see each other (12, 2026-12-11):** friendly by default, as part of the same kingdom;
like every group relationship, a dial the sim can move.

**Still open:** how the player helps the poorer villagers.

### Frontier and Wildlands people (2026-12-11)

The owner's answers, given by voice while walking in a Claude Desktop chat (2026-12-10/11), with real Polish-lands
parallels as the way in (`docs/sources.md`, "Real parallels for the frontier"). They fill the same slots as the City.
Next, when the owner asks, "fill in the jigsaw": work out how all the pieces connect (beer, the well, the dwarves,
the soldiers, taxes, the harvest, news, the list, the blood moon).

**Ground rules for this group:**
- **As Polish as possible.** Inspiration only from peoples who were once on today's Polish lands: Scythians,
  Sarmatians, Huns, Avars, the Mongols of 1241, the Crimean Tatars and the Lipka Tatars who settled and served Polish
  kings. This narrows the inspiration; the orc name lists already in the game draw on wider steppe names.
- **Magic: The Gathering colours.** The owner thinks of factions in them: the Wild Folk are **green**, the kingdom's
  order **white**, the head tax collector **white-black**.
- **No combat in town, ever.** Conflict stays offstage: soldiers on the road, the road list, rumours at the inn.
- **Cosy, not punishing.** Consequences are soft: a closed bounty board, side-eye in the chatter.

**Who the Wild Folk are:**
- **Wild Folk and orcs together** make up the tribes and the pilgrims. The only difference is where they came from;
  for the game it's mostly the person's people (human or orc).
- **Not bloodthirsty savages.** Kingdom people from the far frontier who met the nomads and joined them ("The
  Breadbasket", below). They live by nature's rules (green): community kitchens, no taxes, living off the land.
  Conflict happens because it's natural.
- **The kingdom fears temptation, not attack:** that commoners like the Wild Folk's life better. The Wild Folk speak
  to the heart first; no taxes comes second. So the kingdom is harsh on anyone who won't pay taxes they could afford:
  it reads as leaning towards the Wild Folk.
- **Several tribes,** which seldom fight each other. When they do, it's over love or a hard harvest (two bad years in
  a row will get anyone fighting).
- **Joining them:** come unarmed and you're welcome; come armed and you die. The player is never armed (bar trash
  fished up), so the Wild Folk instinctively treat them as one of their own and talk to them as equals. "This is how
  they get you."

**Kyzył Kagan and the blood moon** (adds to "The blood moon in the game", above):
- **The oath:** "We do not lie before Kyzył Kagan" (*kyzył*, Turkic for red; *kagan*, the Avar title, still Polish).
  Chosen over Krasny Kagan and Krasnokan for its steppe flavour.
- **A night of truth:** old grudges come out, and nobody lies before Kyzył Kagan.
- **The pilgrimage.** In autumn the full moon rises in the east, over the far end of the lake and the crushed
  mountains. At a blood moon the Wild Folk make a pilgrimage east: all they want is to bathe in the lake. The kingdom
  doesn't want to let them in. The sim decides how it ends, with no fighting shown in town:
  - **Kept out:** no Wild Folk at the inn for about two seasons.
  - **They got in, one way or another:** the town is overwhelmed with Wild Folk, their yurts all around it (more art).
- **It depends who's telling it,** an example of news read by each side ("News fumbled by distance" under "What a person holds", below):
  to humans a blood moon means "these wild bastards are gonna fight"; on the steppe it's a time of gathering and
  rituals, which often ends in fighting among themselves. Sometimes they do decide to attack, especially when what has
  happened since the last blood moon gives them a reason.

**The road, the forts and the list:**
- **The main road west is ancient and practically indestructible.** Some forts sit off it, in the middle of nowhere
  (the owner thinks of the Wall in Game of Thrones). One forgotten fort is basically on the Wild Folk's side. A rumour:
  a penal fort nobody has visited in years has turned into a whole city.
- **The Wild Folk have no official way into the kingdom;** an incursion happens now and then, and the kingdom reacts.
- **The list.** Travellers from the west reach the inn only if their name is on the list, which the head tax
  collector keeps. Sometimes nobody gets in: the road closes. The player isn't on the list; it is for travellers.
- **The messenger, a drama the player sees:** sometimes the collector demands a messenger from the keep, the big fort
  on the road. A rider goes there, comes back with the current list, then races back as fast as the horse allows with
  an updated one, cut to about three names. Why it was cut reaches the inn only if the news gets there naturally.

**The head tax collector:**
- **Inspired by Adolphus Murtry** (The Expanse, season 4; for inspiration only): polite, by the book, loyal to whoever
  hired him, or mostly to himself, but the rules are the rules. White-black. A stereotype, but you can get a smile out
  of him.
- **1d6 minions** with him, seen as a necessary evil. The lesson: when people aren't too pushy, taxes aren't a problem.
- **A named regular** (as the City answers have it), his first name generated from the name lists like everyone
  else's.
- **Someday, parked as scope creep:** a hidden event around him (getting that smile?).

**Standing, a see-saw:** **Built** (8.39, D261): the reputation pane, the green acts but selling fairly, the see-saw and the
dials between groups (`src/engine/standings.js`); the reward and the Wild Folk's own trade wait.
- **Gaining standing with the Wild Folk costs standing with the military** and those who work for the City.
- **Low standing with the City's people costs little:** the bounty board is closed (as it already is if you hid the
  runaway prisoner), and chatter like "watch where your hands are". They don't trust you; nothing worse.
- **Being green,** the six player actions that raise standing with the Wild Folk (the game works out how to track
  each):
  1. **Unarmed:** never carrying a weapon (always true for the player; the baseline that gets you in).
  2. **Releasing small fish:** throwing back undersized catches.
  3. **Selling fresh, and fairly:** raw fish straight off the line, not salted or smoked, without haggling them down.
  4. **Telling the truth:** the honest answer in dialogue when a lie would be easier (weightier around a blood moon).
  5. **Helping runaways:** sparing or hiding the escaped prisoner (the same choice closes the bounty board, so it also
     costs City standing).
  6. **Bringing amber:** trading raw amber to them rather than to the City traders.

  Dropped: not overfishing a spot, giving to their kitchens, keeping junk out of the lake.
- **The reward:** at some point the Wild Folk take the player to a place to fish: a secret wild spot, maybe a new
  biome beyond the road.

**Who comes, bringing and wanting what:**
- **The Wild Folk** want **raw fish** (and raw meat): they don't trust the inn's ways of preserving. They bring **the
  best bait you can get,** want **raw amber**, and sell **amber jewellery and figurines.** Claude's guess, not
  confirmed: amber washes up from water, so the player could fish it up.
- **The horse trader,** "corrupted in reverse": no longer green at heart, he wants the wealth that comes with the
  horses. The horse breeder's ranch among the farms ("The villagers", above) deals with him.
- **Also:** the best leather anywhere; bee products (wild honey, beeswax); sheepskins, on purpose, so the villagers'
  sheep people (the shepherd) can dislike these traders; wheat and rice (the exotic crops; rye is the local bread
  grain), only in small amounts, never by the cartload. Not picked: felt, horse tack, furs.

**Calendar or chance:** a trickle normally (whoever is on the list), then feast or famine after each blood moon: none
for about two seasons, or the town full of yurts.

**Named regular: the horse trader.** At the inn he wants to eat as much as possible, take as much food back as
possible, and anything shiny.

**Their own event: hawking for fish.** A Wild Folk hunter brings a bird of prey (an osprey or a falcon) and teaches
the player; the player steers the bird down onto a fish, a minigame.

**How the villagers feel about them:** like every relationship between groups, a dial the sim moves. It starts at
mild curiosity, pushed up or down by the pilgrimage's outcome and the like. The kingdom always makes a big deal of
anyone killed in an incursion: the collector's minions repeat it at the inn, and curiosity drops. **Built** as the
dial between the villagers and the Wildlands (8.39, D261), starting at 10, cooled by a blood moon and by the City
grieving a death blamed on an incursion; the pilgrimage waits for its sim.

### What a person holds (2026-12-10)

The owner: extend the NPC with every kind of data the world-sim notes mention. **Built as data** (D240, refined by
D243 and D261): group and role, home and its days of travel, land, birth year, status, named or generated, two or
three traits from opposite pairs, mood, a visit goal and a life goal, years by the lake, and relationships at a
standing on the five-step ladder with kin beside it (`schemas/person.schema.json`, `content/rules/homes.json`,
`content/rules/personality.json`, `content/rules/standings.json`). No field for needs: what a person wants from the
player lives in the events tied to them. Not built yet:

- **A generated person the player gets to know can be promoted to named,** and stays fixed from then on.
- **Goals that act:** the visit goal can change in play (answer them wrong and it may become "leave"); the life goal
  colours how they behave (a greedy one selling fish haggles hard).
- **News fumbled by distance:** a soldier back from the forts tells frontier news fairly right; a City merchant
  passing it on third-hand muddles it.

**Them and the player** (agreed):
- **Standing:** inherited from their group's standing with the player, then nudged by their own personality: a
  friendly villager likes the player a bit more than their group does, a greedy merchant a bit less.
- **Trade:** mostly from their role and group (the herring seller brings herring), but at least some from whatever is
  unique about them. A brave hunter brings a wolf pelt; someone feuding with their brother sells his stolen nets.
- **Inventory:** none for now (2026-12-11); to revisit once the inn list works. The options then: wares rolled on
  each visit from role, group and what's unique about them, gone when they leave (Claude's pick); the same, but kept
  between visits for named people; or a full inventory with counts that the sim moves around.
- **Greeting:** from the player's people (human, dwarf, orc) and their standing, again inherited from the group.

**Testing NPCs by role-play** (the owner's idea): Claude plays an NPC from nothing but their data and talks to the
owner as them ("what drives you?"). Where the NPC feels flat, a field is missing or too vague, so the role-play both
deepens the NPC and checks the data. The first try: the Onion Grandma came alive from her concrete details (the well,
the onions, the soup), so generated NPCs need a few concrete hooks like that too.

### The eight named people (Claude's picks, D240)

Why each of the eight sits where they do in their data; the question whether it's right is on REVIEW.md.

- **The Onion Grandma** is a villager from ring 1 (the vegetable farms by the lake), with no land, not a townswoman:
  the owner listed her among the farm families, and ring 1 is close enough to the well for a lifetime of its water.
  Born in year -129, much older than anyone believes, as the owner asked; the number is Claude's.
- **The ragpicker** is a villager from ring 1 too, with no land: she comes along the shore and is never in town.
- **The scholar** belongs to the Wildlands and comes from there, as the group list puts scholars; the City was the
  other choice.
- **The Tinker (scrap dealer)** is a dwarf, but counted as townsfolk, since she lives in town; the gourmet is counted
  with the dwarves, from Ferrstad.
- **Land:** only the innkeeper owns any (the inn's plot). The Alchemist owns none, as they tell the tax collector.
- **Traits, read from what each does:** the drunk is cowardly (he helped roll the cheat into the swamp); the
  ragpicker rude ("only a fool…") and generous (better things for rubbish); the gourmet's visit goal is his list of
  fish, the scholar's the lorebook. The rest are in `content/people/`.
- **No relationships yet:** nothing written ties any of the eight to another, so none was made up; the Grandma's
  relatives are all dead, as settled.

### The first deliverable: who is in the inn (2026-12-10)

**Built:** the inn's daily list, first as a dice mock, then rolled at sunrise and kept in the save, listed at the
inn's big table (D241, D242, D248, D253).

### The Onion Grandma (2026-12-10)

- **The oldest person around,** so the most mellow person you've ever talked to: a lifetime of well water.
- **She waters her onions from the well,** and they always grow; she should say so. A fact of the game: she always
  has onions, there will always be onions.
- **Her onion soup:** nothing but onions, and it keeps you warm for three hours (an item; ties into the game's cold).
- **A trinket idea:** a magic jar that keeps soup warm, so the player can eat their soup out at the lake.
- **Alone in the world (2026-12-11):** all her relatives are dead, and no one knows exactly how old she is. Her life
  goal is family because she wants everyone to be family.
- **The Wild People love her** and treat her as the local khan. In her data (D240): much older than anyone believes
  (born in year -129, Claude's number), a white bun and a smile, and the Wild Folk's friend `as: khan`.

### The well-water brewery (an event, to refine; 2026-12-10)

Once the player knows the well water changes people (mellows them, "makes people funny"), they can choose to help
someone set up beer making with water from the well: the well is almost endless and the water tastes really good, so
it makes great beer. It ties in with what's already wanted: the dwarves love human beer, the soldiers and officers
want booze, and the innkeeper wishes for dwarven mead.

## Simulating who comes to town (2026-11-19)

The owner's question: the lands around the town are a device to bring interesting people into town and food into the
perpetual stew; what more than a slightly randomised schedule could be simulated? Claude's outline in answer was a
handful of slow-moving numbers about the world, each pushed by something already simulated, with groups of visitors
coming by their calendars and the stew where it all ends up. **Built since, in that shape:** everything once a day at
sunrise (D241), the people pool (D248, D254), the stew (D255), the harvest (D259), the City's and Ferrstad's moods
(D260, D263). Still open from the outline:

- **More numbers in the world ledger:** flocks and poultry hit by hard winters; the river, from the water's
  temperature, setting how much river fish the dwarves bring; the roads, where snow and mud make the caravan late, and
  a late caravan before winter means no mushrooms in the stew; unrest on the frontier, a random walk nudged by bad
  harvests, moving soldiers, penal units and how wary the Wild Folk are.
- **Groups reacting to it:** settlers with more sick and less to trade after a poor harvest; tax collectors taking a
  share after the harvest, so a lean year makes for ugly scenes; the caravan leaving Ferrstad on fixed dates, the
  roads deciding when it arrives.
- **A cheap guess for the far west's weather,** Claude's: the Breadbasket has today what the town has tomorrow.
- **`npm run sim` running years of the world** to check the numbers don't run away.

**The catch: the player must be able to read it.** A simulation the player can't see just looks random. Every number
in the ledger needs a voice: what the innkeeper grumbles about, what is in the stew today, a notice on the board, what
travellers say over their bowls. That is where the writing goes, and what makes the simulation worth having.

## The town and the lands around it (2026-11-19)

The town stands at a crossroads older than anyone's memory. This is where the road into the elven valley began (see
the story, below). The inn has no cellar for that reason: it is built on the old road itself, which runs on, overgrown
and forgotten, until it vanishes into the river.

**The kingdom.** These days the human kingdom of Kolradia (a placeholder name), a city state, lies to the north. The
road from town runs straight north; the City itself lies to the north-east, on the shore of the Great Sea. The town
belongs to the kingdom's Territories, though most days you would be hard pressed to find any sign of it.

**The lake and the forest.** The lake lies east of the town. A dense and dangerous forest begins on its northern
shore; the Swamp is part of it. The lake runs west to east, the town and the inn at its west end; at the east end
stand the crushed mountains, and beyond them the Great Sea, with the City on it to the north-east (the owner,
confirmed 2026-12-11).

**Ferrstad.** South of the lake stands Ferrstad, the dwarven city state, carved wholly inside a mountain the dwarves
call Eisernberg; to humans it is the tallest peak of the Iron Mountains. The Cassalan springs underground, and long
before it sees daylight it is the dwarves' water. They are miners and crafters: they trade refined ore, glass, tools
and instruments to the Kolradians for timber and food. Not long ago the two kingdoms were at war, a war that began
with a grudge over tariffs. Soon enough everyone saw that living side by side made more sense than endless squabbling.
Still, a dwarven grudge does not simply fade, and that is a conversation best left unstarted.
- **Built:** Ferrstad's mood, a sister to the City's, Tense held longer, sharing the war and the tariffs with the
  City both ways, heard at the inn from dwarves only (8.42, D263).

**What the dwarves eat** (the owner, 2026-12-19; the real-world grounding in `docs/sources.md`, "The dwarves'
food": the Górale and the Alpine Swiss both lived poor at home and sold their dairy to buy lowland grain).
- **Everyday food is plain:** porridge, soured milk, butter, goat's whey, oat cakes. The fine things are for trade.
- **Goats give the milk,** on the high pastures in summer, up in spring and down in autumn as the Górale's flocks
  go; the Giant Dwarven Rams pull the carts and carry the packs, and their manure feeds the mushroom beds.
- **The halls:** mushroom farms on the rams' manure in cool steady halls (as in the Paris quarries); cheese caves
  where the trade wheels age (as Roquefort's and Gruyère's); bimber and mead cellars, the bimber's still by the
  forges; pale chicory and rhubarb forced in the dark, a dwarven oddity humans find strange.
- **Kept for the road:** dried and smoked goat, smoked cheese, dried mushrooms, bimber (the owner: "I want that
  dwarven bimber"). Spirits and dried meat are later than the real Middle Ages; kept on purpose.
- **They buy:** grain, onions and beer and wine (they love human beer and wine). The caravan buys at the inn on its
  way home (8.44, D272).

**The grain trade** (the owner, 2026-12-19, D273): the mountain can't feed itself, so the dwarves need the
Breadbasket's grain, which is why the kingdom guards its grain and why the last war began over tariffs. A grain
trader from the Breadbasket meets the caravan at the Old Crossroads, where the west road meets the south road
(8.44); the Breadbasket's harvest drives tariff trouble (8.45). Still ideas:
- **A customs man at the crossroads** in a tense year, coming with the tax collectors: a cheap extra face and ugly
  scenes at the inn.
- **A real parallel, from Claude's memory and not yet checked:** in 1531 Zurich and Bern blockaded grain and salt to
  the five inner Swiss cantons, who answered with war (the Second Kappel War). Look it up before leaning on it.

**The last war with Ferrstad** (the owner, 2026-12-11) was fought away from the town, on the Sea Road on the far side
of the lake, which the dwarves built long ago through the crushed mountains. Fought with magic, it became a bloodbath
on the scale of a nuclear war, until both sides saw their mages were now so powerful there was no point fighting any
more: magical mutually assured destruction, and why nobody mentions the war. What it left behind:
- **It feels like the 1960s after WW2:** people are used to how things are since, but it can still be felt.
- **The Sea Road is ruined:** collapsed tunnels, and stretches that are a magical *zone rouge* (the French no-go zones
  after WWI). Claude's note: so traffic between Ferrstad and the City goes the long way, past the town, which fits the
  caravan's route.
- **Veterans are rare:** the sheer number of soldiers killed on both sides is what started the peace talks.
- **The mages are in universities on both sides.** The human one has great influence on the kingdom's diplomacy, a
  grey eminence in the City (it could feed the City's mood). The dwarven one, as dwarves do, turned to great projects
  inside and hardly deals with anyone, even in its own city.
- **The dwarven caravan is mostly dwarves who want peaceful cooperation;** anti-human feeling is rare among them.
- **Out of scope for now:** magic or war wreckage washed into the lake. Food for thought, but the demo covers only a
  few spots (D228).

The crushed mountains were crushed by the water dragons ("The story", below), not by the war.

**The Breadbasket.** To the west lies the Breadbasket, where the kingdom's grain and livestock come from. Where it ends
and the Wildlands begin is no easy question, but there is a clear line of forts and outposts, and beyond it only the
bold and the desperate try to settle. Rumour has it that some of them find it easier to make peace with the nomads, and
some even join them, becoming the Wild Folk.

**The Wildlands.** Far to the west lie the Wildlands, so named by humans and dwarves, where the orc nomads roam. Long
judged not worth the trouble by the civilisations of the coast, they remain a mystery to the common citizen.

**Who passes through the town:**

- **Settlers.** Those living nearby come often; those from further west come with the seasons: to bring their harvest
  to the mills and markets, to buy supplies, to find help for their sick.
- **The villagers round about** come to put food by and to trade among themselves, so that every pantry stays full and
  varied.
- **The dwarven caravan,** twice a year, before winter and after it, on its way to the City.
- **Soldiers** on their way to and from the forts and outposts, penal units among them.
- **Tax collectors.**
- **Now and then, travellers from the Wildlands:** traders, adventurers and scholars; orcs, goblins and the Wild Folk.

**What goes into the stew.** The innkeeper always has onions and potatoes in good supply: the stew's foundation.
The rest comes with whoever is passing:

- **The dwarves** bring goat's milk and goat meat, mushrooms of every kind, and fish from the river; mead and distilled
  spirits too. They love human beer and wine.
- **The villagers** bring eggs, chicken and other fowl.
- **A few shepherds** bring lamb and mutton.
- **Fruit and vegetables** of every kind are traded, and go into the pot when they are in season.

**The well.** Every drop of water in town comes from the well, and the well is fed by the lake. So the lake's magic
works on anyone who lives here long enough: it mellows them, after about two years (the owner, 2026-12-10; "The
well-water brewery" and "The Onion Grandma", above).

**What it gives the game:** a cast of visitors for the town's events, some tied to the seasons (the harvest, the
settlers' trips, the caravan before and after winter), some passing once; a reason for the inn to stand on the old
elven road, and so a way into the story. The stew's pot can change with who is in town and with the season (see
"The stew as the world sim's end result", below), and the well gives the lake's magic a way to touch the townsfolk, and perhaps the
player who stays long enough. It fits the names the fish already use: the Great Sea, the Wildlands, the Grasslands,
Cassalan, Ferrstad. Nothing the engine needs yet; the visitors would be events, as the junk collector is.

## The stew as the world sim's end result (2026-12-13)

The owner's design talk of 2026-12-13, answered 2026-12-16: what is in the stew, and how it looks, is the end result
of the world sim (season, weather, harvests, who visits the inn, caravans, the farm rings, events) plus what the
player does. **You have to give something to take something;** the innkeeper is green (in MTG terms). **Built:** the
shared pot, its guests, traits, the wife's larder and give to take (8.32, D255); the good pot's mood, the inn jobs and
the pot's picture (8.37, D258); the harvest shifting what the rings bring (8.35, D259). **What each home brings, by
season** is now `content/rules/pantry.json`. Still open:

- **The caravans** shifting the lists, as the harvests do (8.44, D272).
- **The grain trader bringing to the larder** too, not only to the pot (the owner's note for later, D273).
- **The innkeeper's wife** is never seen, but she cooks the more complicated dishes; they just appear on the table in
  the other section of the back rooms.
- **A good pot** should also bring better gossip, not only a better mood and standing.
- **Each ingredient's own effect** (CR-16).
- **The inn jobs, settled** (the owner, 2026-12-16; built as plain choices, D258): each is a minigame candidate later.
  The human's tidying of the larder is inventory tetris.

## The junk collector

A seemingly crazy ragpicker who takes the player's junk for white stuff, and greets them with "Only a fool would fish
in these waters! But if you're already doing it..." **Built:** 8.12 (D200, D204). She is the one person who knows the
whole story (below), trades for the fishmen, and belongs to the old folks ("What's left of the elven valley").

## The old cat

In town, an old, ragged cat approaches the player carefully. Feeding it fish earns its trust; shooing it away again
and again makes it an enemy that steals the rarest fish from the bucket and scratches for a debuff.

### The trust arc (the owner, 2026-12-13)

**Built:** 8.9 (D249–D252), the whole arc in town and the petting minigame, ported from the owner's prototype (D252;
in git history). For the demo the cat never comes to the water: trust ends at the inn. **Its nature:** an old black
tom, yellow-eyed, one ear torn; it never eats anything of people's it isn't given, but it hunts, so the larder rat is
fair game, and only a cat that hates the player steals from them. The steps, as content cites them:

1. **First meeting:** it trails the player onto the square the first time they come to town with fish.
2. **Where it is:** somewhere in town each day, or away; once trusted, by the hearth or in the player's room.
3. **Feeding:** one fish a day, rarer fish counting for more.
4. **Seeing trust grow:** each stage it sits nearer the inn's door, and its words change.
5. **The rat, planted early** in the innkeeper's chatter.
6. **The naming,** in the owner's words: "The cat looks in your eyes and blinks slowly. You can feel what it asks of
   you. >>Name me, {race}<<"
7. **Into the inn:** it catches the rat, and the innkeeper gives in: "Fine. It can have the hearth. Not the stew."

### The enemy branch (the owner, 2026-12-14)

Settled in a design talk with the owner; the numbers are Claude's guesses (REVIEW.md).

- **Making an enemy: a mirror of the trust stages.** Every meeting on the square offers "Shoo it away", once a day
  (as feeding is). Each shoo takes 1 from `cat-trust`, at any stage while the cat lives on the square; once it
  sleeps by the inn's fire it is safe for good. Below 0 the stages mirror trust's, each one worse, down to −14 (as
  long a road as to full trust):

  | Stage | `cat-trust` | What it does |
  | --- | --- | --- |
  | Aloof | −1 to −2 | Keeps away, turns its back on you. |
  | Hostile | −3 to −5 | Hisses; steals now and then (at most every 5 days). |
  | Spiteful | −6 to −9 | Steals more often (every 3 days); starts scratching (every 5 days). |
  | Nemesis | −10 to −14 | Steals every other day, scratches every 3 days, and lies in wait on the square. |

- **Theft.** Walking onto the square with fish in the bucket, as often as its stage allows, it snatches the rarest
  fish. The player can grab for it, `roll: d20 + luck 15+`: made, the cat drops it; missed, `lose: rarest fish`. Or they
  can look the other way (the owner): the fish goes, and the cat thinks a little better of them, +1 trust. An epic
  fish can go (the owner).
- **Scratching,** on a timer of its own, apart from the theft (the owner): from Spiteful on, now and then at the inn
  it drops onto the player and scratches. A debuff, Fishing Skill −1 for 10 casts.
- **A hated cat is still in town** (the owner): tapping it opens its event, as at any other stage. The player can
  throw a fish its way, which wins trust back as feeding does (+1, +2, +3 by rarity); or shoo it, or throw a piece of
  junk at it (−2), to deepen the grudge on purpose. One of these a day, as with feeding.
- **Winning it back, with a grudge.** Back at 0 it is a stranger again, but it remembers: it trusts the player only
  at 20, not 14. Climbing back from Nemesis is as long as falling there.
- **New word it needs:** throwing one piece of junk (`lose: 1 junk`, the least valuable grey item); today only
  `trade: junk` takes junk, and it takes all of it. The rest is in the format already: counters go below 0 and
  `needs: count cat-trust -14..-10` reads the stages; the floor at −14 is a `needs: count cat-trust -13+` on the
  shoo; the theft is `lose: rarest fish`, the grab `roll:`, the scratch a buff lasting 10 casts, the waits timers.

**Later, not the demo:** the cat at the fishing spot, watching the bobber (the owner's pick: a kinder strike window
and now and then a gift; the small fish it would have taken as a toll is dropped, by its nature above).

## The player, not the character: progress kept across characters (the owner, 2026-12-15)

**Built in 8.40 (D262):** the player record beside the slots, with the old cat's arc in it, shared by every character
in every slot; only the cat remembers the player. Still to come:

- **Achievements are the player's,** earned across all characters, as WoW's account-wide ones (DEV_PLAN.md,
  "Progression"). The journal's lifetime records stay with the character who made them.
- **An ending ends the character.** After an ending's last slide the character goes into the inn's guest book and
  their slot is freed. The endings talked of so far: joining the Sunken King, taking over the inn.
- **The guest book's lines:** each character who reached an ending gets one, as "Borek, dwarf Fighter, level 6. Took
  over the inn." (the lost fishers, above); the book's page to read, and exporting the record, are still to build.
- **The enemy branch is shared too:** a cat made a Nemesis in one slot hates every character, grudge and all.

## Raid supplies

A wink at WoW: the town has quests where a raid needs 10, 25 or 40 of a specific fish ("Raid team looking for
supplies"). Completing one rewards consumables and gear. Progress carries over several hand-ins; a hand-in works like
bartering with the Alchemist.

**Needs:** progress kept across hand-ins and shown to the player (7.7, 8.8); handing in fish from the bucket (7.8);
the barter screen (8.3, 8.6).

## Strange people and their collections

Different strange people come to town, each looking for something. One turns up once you've fished up something they
need. One collects a chess set; another wants a lorebook, completed by fishing up its pages. So there are sets of
specific, unique items scattered across the spots.

**Needs:** item sets (a set id on each piece, progress per set, a reward for the whole set); unique pieces spread over
the spot tables (unique items exist already, R8.10); a visitor who appears when the player holds a piece; a page that
can be read (8.7).

**Built:** 8.7 (D111, D203): the old lorebook and the scholar, the first set. Its pages 1 and 3 lie at the deep water
and the first pool, both off in the demo (D228), so it can't be finished there.

### The elven chess set (the owner, 2026-12-13)

A chess set for sure, its pieces scattered across the demo spots, all six findable in the demo. Its collector is a
new stranger who turns up at the inn while the player holds a piece, as the scholar does. One piece of each kind in
pale elven stone, a pawn at the reedy shore, the queen and (rarer) the king at the still water, a bishop (an elven
mage) in the swamp, a knight at the river mouth, a rook at the outflow (Claude's guesses, kept by the owner
2026-12-16). The stranger is a travelling chess player from the City (the owner, 2026-12-16: a City person, but not
one who "has never lost a game", which is silly); who they are beyond that is open.

### More sets, Claude's draft (2026-12-11, not agreed)

One small set per demo spot, each telling one act of the story, each with a visitor who wants it; every hand-in also
gives a rune bead, and five beads make the Last Bobber, the bait the Sunken King takes. Seed jars from the valley
(reedy shore; a Wild Folk seed-keeper), the vain mirror (still water; a Ferrstad glassmith), relics of the fire years
(swamp; a dragonslayer who never saw a dragon), the great work (river mouth; the goblin engineer behind the
mechanical bird), coins of the hundred years (the outflow; the tax collector or the Guild's fence). After the demo,
water dragon relics (open water) and the drowned capital (deep water, given back to the King). Written up in the
owner's Claude Doc "Elven valley lore as fishable sets".

## Items: the twenty (2026-11-15)

A hundred items Claude drafted, cut to twenty; the full hundred are in git history. Built ones are in
`content/items/`.

1. **Lucky d20 bobber:** painted with one die face; a natural roll of that number counts as a 20.
2. **Fish-scale compass:** a trinket that points to the spot with the fullest pool today.
3. **Groundbait ball:** thrown onto the water, it raises Fish Find there for the next 10 casts.
4. **Polarised spectacles:** the shadows under the surface show bigger and named on hover.
5. **Trophy plaque:** mount your heaviest fish on the room's wall.
6. **Smoking rack:** smoked fish keep, and go into the stew later.
7. **Willow switch with a living bud:** a rod that gains +1 skill each season you keep it, to a cap.
8. **Dowser's fork:** the bobber drifts towards the spot's best surface feature.
9. **Bone rod of the Old Pike:** advantage on pike, disadvantage on everything else.
10. **Glow-worms:** night bait for night fish.
11. **Mayflies:** early-summer bait; trout and grayling go wild for them.
12. **Live frog:** a reward from the frog event, and bait for pike and muskie. **Built.**
13. **Spider-silk line:** rare fish find it harder to see, but it snaps on Humongous runners.
14. **Lucky rabbit's foot:** one reroll of the fishing d20 a day.
15. **Hag stone:** look through it to tell rift fish before they bite.
16. **Stopped pocket watch:** once a day, five casts take no time.
17. **A drowned journal, page by page:** a set of lore pages. **Built** as the old lorebook (8.7, D111).
18. **Ice auger rod:** winter-only, for fish that only come up through ice.
19. **Bucket of holding:** a bigger bucket that sometimes returns a fish you never caught.
20. **The Last Bobber:** a legendary bobber, the key to a legendary fish biting at all.

## Perk ideas (from the old catalogue)

The prototype's perks (the spec's old §C.2) not built as any perk in `content/perks/` (as built: D96, D214, D217,
D222):

- **Fighter, level 9:** double Fishing Skill, items' included; or jump into the water for 5 casts and fight anything
  found at once, with a chance of underwater events (Deep Dive is a few seconds of it).
- **Wizard, level 9:** fish find 100%, treasure only rarely, and a choice between two fish on every catch; or choose
  5 of 10 fish and catch them all at once.
- **Rogue, level 9:** ignore the downsides of treasure; or bonuses to all rolls for 3 casts, scaling with wealth.
- **Universal:** a cow that comes along, fed on weeds; a chance of edible fish that give a short bonus; a piece of the
  spot's treasure at once; rerolling the starting stats twice and keeping one of the three sets; seeing every barter
  value, with the elusive vendor fish twice as likely; two rods at once (Ambidextrous Angling equips a second, which
  does nothing yet); +level to the class's own stat, or +½ level to it and another.
- **Level 10:** start over at level 0 with empty bags and level a second class, keeping the first's abilities; or the
  level cap raised to 99, with some events only after level 10.

## The story

Only the crazy junk collector seems to know it, but hints are scattered across the game (the lorebook's pages are an
obvious place).

Long ago, in the age before humans, a great valley lay where the lake is now. A land of plenty, it was home to an
entire self-sustaining elven civilisation, with a capital city and many towns. The elves were proud, arrogant people,
and makers of great treasures. That eventually attracted dragons, who terrorised the valley with their dragonfire.

The age of terror lasted a long time, and it made the elves very angry. Their mages and engineers worked tirelessly
on a solution, and found it. So the greatest achievement of the elven race was created: soon dragonfire had no effect
on anything in the valley. Any water in the valley neutralised it and gave immunity! The elves started to shoot down
the dragons, who, confused, left the valley for a long time.

There was no end to the pride of the elves. The greatest threat they had ever faced was defeated, the unbeatable enemy
humiliated. Little did they know, the dragons had a plan of their own. While the elves enjoyed a hundred years of peace,
the dragons were preparing. And then the day came. The horizon was once again dark with monstrous wings. Scouts
announced it with excitement: a dragon hunt! Little did they know, these were different dragons, wielding different
powers. With them came the greatest storm the world has ever seen. The earth trembled and mountains fell, sealing off
the valley on the side of the great sea. No fire came, but plenty of water. For these dragons breathed water, ice and
steam! So great were their numbers and so wounded their pride that when they were finished the valley was no more. A
great lake now took its place.

Ages later, the lake is thought to be bottomless, magical and dangerous.

**What it gives the game:** elven treasure and ruins under the water (the capital, the towns); dragon things, both
fire and water; water that once stopped dragonfire. Room for items, spots and events, nothing the engine needs yet.
