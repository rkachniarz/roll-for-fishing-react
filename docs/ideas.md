# Ideas: events, people, story

The owner's loose ideas for events, characters and the story, kept so they aren't lost. None of this is a requirement
yet: an idea becomes one when it's built or decided (`docs/decisions.md`). The engine work they would need is in
`DEV_PLAN.md`; each idea below names its tasks. Most of the engine work is built, and an idea that is built says so
("Built:", with its task and decisions); still to do are 8.8, 8.9, and the town ideas under DEV_PLAN.md's "From our
talks".

**Not here:** anything decided or built (`docs/decisions.md`, `docs/spec.md`), engine tasks (`DEV_PLAN.md`).

Item ideas, a hundred cut to twenty, are in [ideas/items.md](ideas/items.md). Kashubian folklore to draw events,
creatures and names from, with 18 game ideas, is in [ideas/kashubian-lore.md](ideas/kashubian-lore.md).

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
  Bobber (`ideas/items.md`, 20). Meeting him is where the ending is offered.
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

Loose notes from the owner on how the blood moon (D174, on the art sheet only so far) comes into the game:

- **When:** only at a full moon in autumn, on a 20 on a d20, rolled once per full moon. How often that works out is
  measured in `docs/sources.md` ("The blood moon and the green sun").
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

Loose notes from the owner on how the green sun (D175, on the art sheet only so far) comes into the game:

- **When:** at sunrise on a summer day with clouds and rain at 0, roll a d20 with disadvantage: 17 or more brings a
  green sun (1 in 25; at first the owner said a 1/4 chance). It lasts the whole day, and once it has
  come it can't come again that year. How often that works out, and at other chances, is measured in
  `docs/sources.md` ("The blood moon and the green sun").
- **Plants grow extremely fast** under it.
- **The harvest:** a year with a green sun has an abundant harvest, whatever else happened that year.
- **The fishing:** the chance of finding a fish is lower (plants overgrow the bottom), and everything caught that
  isn't a fish is a plant.
- **Events after it:** some events fire because a green sun happened: since it did, X happens when the player goes
  to Y. Needs the game to remember that it came this year (a flag or a dated record events can test).

## Three events: the bird, the prisoner, the bog (2026-11-29)

From the owner's voice notes, with their answers to Claude's questions the same day. **Built:** the engine work they
need as 8.17 (D192, D193), the events themselves, as placeholders, as 8.18 (D197); their words are CR-10. What is left
open below is the bounty board and the penal colony.

### The mechanical bird (town, a delivery with a wait)

A bird of brass and clockwork flutters into town and settles on a fence, where the player can tap it. Its voice is a bird's, but ticking and flat:

> "It has been established that a prospective customer has begun fishing in this lake. Kindly donate materials to
> receive a sample of our merchandise."

- **What it asks for:** 3 epic fish and 3 elven cogwheels. The cogwheel is a new white item (`stuff`), uncommon, fished
  up at the reedy shore.
- **Bit by bit:** the player can bring the materials over several visits; the bird keeps a tally ("2 of 3 epic fish")
  and stays until the order is complete, the way raid orders work (8.8).
- **Then it flies off,** and a d6 says how many days pass before it comes back with a bag holding one piece of
  **goblin engineering**: a fishing pole or a trinket, picked at random. For now a few placeholder pieces, each marked.
- **Goblin gear is unpredictable:** extra rolls, explosives, chance. A pole that now and then adds a second die to the
  cast, or blows up in the player's face; a trinket whose bonus changes from cast to cast. Never quite the same twice.
  All four kinds, piece by piece: **an extra die** on the cast, added to the catch roll on every cast, half its faces
  plus and half minus (no 0), so it averages out to nothing and is pure swing: on some pieces a signed die (−3 to +3,
  or −5 to +5), on others a coin, +5 or −5; **explosions** (a stunned fish, an easy catch; or
  everything scared off, a snapped line); **a shifting bonus**, rolled fresh each cast; **wild side effects** (an
  extra item hauled up, a singed hat, the event meter jumping). It backfires **rarely: a 1 on its own d20**. The first
  pool has six pieces or more, so that later, bigger orders have better pieces to grow into.
- **It can come again,** at most once a year, for a new order, and what it says the second time shows that the two
  are now doing business ("Valued customer…"). Each order asks for the same kinds of thing, but more of them, and
  brings better goblin gear back.

**Built:** 8.18, 8.19, 8.22 (D193, D194, D196, D197). The bird sits on the street's fence as a hotspot, and the fence
itself is silent scenery. It comes after the player's first epic fish; its tally counts up and one choice hands in what
is still wanted; the orders are 3, 5, then 8 of each; ten placeholder pieces of goblin gear, four rods and six
trinkets.

### The escaped prisoner (the reedy shore, a choice)

A man crashes into the reeds, wild-eyed and in chains, and hisses: "You haven't seen anything." The player fishes on.
d6+3 casts later a guard comes along the shore, searching:

- **Give him up:** the guards think better of the player (a reputation counter), and the guard post in town opens a
  **bounty board**: small jobs for rewards and more reputation. To begin with: find something lost in the lake (a
  soldier's helmet, a seal ring), report poachers met at a spot (an event of its own), and supply the garrison with
  fish, like the raid orders.
- **Keep quiet:** the first step on a path to the City's **Thieves Guild**. The man leaves a marked stone in the
  reeds, and a later cast there hooks a pouch with the Guild's sign on it and a few coins. The sign leads to a Guild
  contact in the City's **sewers**, not the City itself: a new place to fish, underground, where the catch is rats
  and worse.

If the player leaves the shore before the guard comes, the guard never asks, and nothing changes either way.

**Built:** 8.18 (D197), as placeholder events; the Guild path leads on to 8.20 below. **Still open:** the bounty board
and what it holds.

**What starts it:** the reedy shore's ordinary event draw. Later it is to be tied both ways to the penal colony
arriving in town (soldiers bringing prisoners, "Simulating who comes to town", below): an escape can bring the
soldiers, and the soldiers' arrival can bring an escape. That waits for the world sim. **Once per game.**

### The body in the bog (the swamp, by class)

Two drunken men stagger through the bog with a body rolled up in a carpet, singing about how a man in the bog is a
problem solved. Then they see the player.

- **A Rogue** slips behind a tree until they have gone, and makes for town.
- **A Wizard** teleports to town.
- **Anyone** may stand their ground: a d20 plus Luck against 14. Making it, the men run; how it reads depends on the
  class. Missing it, the player runs for town and drops half their fish on the way: half the bucket, rounded up,
  picked at random.

**Once per game.** **Built:** 8.18, 8.22 (D197). **Since 8.30 (D231) it belongs to the drunk's way to the swamp:**
a drunk at the inn in the evenings, one of the two men, names the man in the carpet and shows the swamp, and the bog
comes only after that; it is no longer in the swamp's ordinary draw. The three ways to the swamp are in
DEV_PLAN.md's 8.30.

### The Guild comes calling (the sewers)

Once the player has the Guild's trust (the pouch from the reeds), a man waits **outside the inn, in the shade, at
night**: a hotspot on the street, there only after dark. Tapped, he speaks low: "The Thieves' Guild has need of your
services. Will you come with me?"

- **Yes:** a burlap sack goes over the player's head, and they wake in the **City's sewers**, a new location. The
  Guild's quest: fish up 20 **Sewer Ratfish**, a fish found only there. "Deal with the rats for us. Anything else you
  pull out is yours to keep."
- **Ignore him:** he leaves without a word and is back in the shade some nights later with the same offer.

The sewers hold far more of the white items the townsfolk need than any spot on the lake. **The only way in is with
the Guild** (another night, another sack); a ladder leads back up to town. The Sewer Ratfish is common there and
found nowhere else. For the 20, the Guild gives a **Guild item** of its own, once.

**Built:** 8.20 (D198, D204, D208): after the first trip he comes at most twice a year, with a fresh order for 20
ratfish and no further reward.

### Legendary fish (the owner, 2026-11-29)

Not a rarer kind of epic: each legendary fish is one of a kind, with its own events or rules for catching it. Some
give a perk when eaten, others are objectives. All of them are intelligent, like the class fish.

The lake's own legendary is the Sunken King, king of the fishmen (the owner, 2026-12-13; "What's left of the elven
valley").

## The world sim, group by group (2026-11-26)

The owner's answers to "Simulating who comes to town" (below), given one group at a time and aiming at a living world.
Nothing here is decided yet: once every group is in, they become world-sim data and requirements together.

### The dwarven caravan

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
   terrible on the left, amazing on the right, with generic lines.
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
  (generous/greedy, honest/sly, brave/timid); 2 or 3 adjectives each. The owner agreed to the pairs on 2026-12-10
  ("What a person holds", below); which pairs is still open.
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
- **It depends who's telling it,** an example of news read by each side ("News" under "What a person holds", below):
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

The owner: extend the NPC with every kind of data the world-sim notes mention. Today a person
(`schemas/person.schema.json`) has only id, people (human, dwarf, orc), sex, name, surname, role and look. Each field
below has a shape; nothing is a requirement until the sim is built. **Built as data** (D240):
`schemas/person.schema.json`, `content/rules/homes.json` and `content/rules/personality.json`.

**Where they belong** (answered, 2026-12-11):
1. **Group and role:** the group is what the player has standing with: Villagers (the lake farms), Townsfolk,
   Dwarves (Ferrstad), the Kingdom (soldiers, officers, penal recruits, couriers, tax collectors, nobles), the City
   (its traders and merchants), Settlers, the Wildlands (orcs, goblins, Wild Folk, adventurers, scholars). The role
   (the person's existing `role` field, kept by that name) is their job, the subgroup under the group, shown as
   `Name the Role` (Alchemist, Innkeeper). A person with no job to give is a `visitor`, the default.
2. **Home:** a place. For villagers, the farm and its ring (1-4, by distance from the lake); for others where they
   come from (the City, Ferrstad, the Breadbasket, the forts, the Wildlands). Home sets what news they carry and how
   stale it is ("Distance as a delay", below), so each home place needs a distance: **days of travel to the
   lake**, one number per place, in one rules file. News is that many days stale. The numbers are still to pick.
3. **Land:** yes or no, since that decides who pays tax and how they feel about the City.
4. **Age:** stored as a birth year, the age worked out from the calendar, next to years by the lake. (The game shows
   no children on screen.)
5. **Status:** alive, hurt, missing, moved away or dead. The sim remembers people like the lost noble (missing, which
   can later turn into any of the others); a hurt dwarf or ram shrinks the caravan.
6. **Named or generated:** a flag, so hand-made characters like the Onion Grandma are never rerolled. Groups like the
   caravan are rolled from a pool and may come again, so faces become familiar. A generated person the player gets
   to know can be promoted to named, and stays fixed from then on.

Family is covered by relationships.

**Who they are inside** (agreed):
- **Personality:** 2-3 traits, each one side of an opposite pair (brave or cowardly), not a position on a scale; a
  scale can come later if ever needed. This takes up Claude's opposite-pairs idea under "The families, answered"
  (above). Inherited, flipped only by a big event, and it sets who gets on with whom.
- **Two goals:**
  - **Visit goal:** what they want right now, at the inn; the game uses it to know what to do with this NPC (offer a
    quest, trade, and so on). It starts from their role and group (a City merchant comes to trade; a Wildlands
    villager may want work or news) and can change in play: answer them wrong and it may become "leave". They stay
    only while the player is on that screen.
  - **Life goal:** a general aim that colours how they behave ("make as much money as possible"), from their
    personality. A greedy one selling fish haggles hard.
- **Mood:** one word (content, tired, angry, drunk…), changing during the visit.
- **Needs:** no field. Physical needs overlap the visit goal too much, and what they want from the player lives in the
  events tied to them (maybe revisited later).
- **Relationships:** three tiers: family, friend, enemy. **Since replaced** (2026-12-11, D240): a standing on the
  five-step ladder below, with kin beside it. Family links name the exact relation (spouse, parent, child,
  sibling…), so the game can build a whole family tree.
  - **To their own group** (2026-12-11): everyone belongs to theirs as an ordinary member unless a tie says
    otherwise, so only the odd ones are written: a City person the City dislikes is a story seed by itself. The
    generator rolls one below Liked with their own group about 1 in 20 (Claude's guess, to tune once the inn list runs).
- **Years by the lake:** a plain number (the well, below).

**Standings** (the owner, 2026-12-11): one ladder for the player and every person, after WoW's reputations but
five steps with our own names: Hated, Wary, Neutral, Liked, Beloved (`content/rules/standings.json`). An ordinary
member stands Liked with their own group; the player starts Neutral with everyone, for now.

**Them and the player** (agreed):
- **Standing:** inherited from their group's standing with the player (the dwarves, the City…), then nudged by their
  own personality: a friendly villager likes the player a bit more than their group does, a greedy merchant a bit
  less.
- **Trade:** mostly from their role and group (the herring seller brings herring), but at least some from whatever is
  unique about them. A brave hunter brings a wolf pelt; someone feuding with their brother sells his stolen nets.
- **Inventory:** none for now (2026-12-11); to revisit once the inn list works. The options then: wares rolled on
  each visit from role, group and what's unique about them, gone when they leave (Claude's pick); the same, but kept
  between visits for named people; or a full inventory with counts that the sim moves around.
- **Greeting:** from the player's people (human, dwarf, orc) and their standing, again inherited from the group.

**Them in the scene** (agreed):
- **Arrival and leaving:** from the daily schedule (below), and where they stay: the inn, or the camp for a penal
  unit's guards.
- **News:** a few items from the sim (frontier unrest…), each carrying how far away it happened from that person. The
  distance sets how much they fumble the details: a soldier back from the forts tells frontier news fairly right; a
  City merchant passing it on third-hand muddles it.
- **Chatter lines:** picked by group, mood and traits, and by who else is there: a relationship's `as` (D240) is
  for exactly that (the owner, 2026-12-11). With the Onion Grandma in the inn, the Wild Folk say "Ah, the khan is
  here." Needs the inn list (who is in the inn) first.
- **Their own event:** optional, a link to an event if they have one.

**Testing NPCs by role-play** (the owner's idea): Claude plays an NPC from nothing but their data and talks to the
owner as them ("what drives you?"). Where the NPC feels flat, a field is missing or too vague, so the role-play both
deepens the NPC and checks the data. The first try: the Onion Grandma came alive from her concrete details (the well,
the onions, the soup), so generated NPCs need a few concrete hooks like that too.

### The first deliverable: who is in the inn (2026-12-10)

- **The first working version of the sim delivers a list of who is in the inn:** people who got there thanks to the
  sim. Its requirements are written once it works.
- **Run once a day, for the whole day, at sunrise (D241):** the daily run writes a schedule of arrivals and departures, so the game knows
  someone walks in at Night and leaves at Dawn; who is in the inn at any moment is read from it. **Built:** D248,
  in the game and the save, listed at the inn's big table (D253). Times use the game's
  time-of-day words (Night, Dawn, Morning, Noon, Afternoon, Sunset, Evening): always the standards the project
  already has.
- **A mock first:** a few dice rolled against the NPC generator (how many arrive, when, and who) give a working inn
  list before the real sim exists. **Built:** D242, on the art sheet ("The inn, day by day"); not in the game yet.
- **Before that:** extend the person data ("What a person holds", above). **Built:** D240, with the
  vocabularies and the eight named people's values as placeholders.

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
perpetual stew. Everyone could simply follow a slightly randomised schedule, but what more could be simulated? The
weather already is, so it could tell how good a harvest the nearby farmers have had. Below is Claude's outline in
answer; nothing here is decided.

**In short:** not many simulated people, but a handful of slow-moving numbers about the world. Each is pushed by
something the game already simulates; each group of visitors comes by its calendar and reacts to those numbers; the
stew is where it all ends up.

**What there is to build on:**

- **The weather** drifts every half hour over a 19-cell map per season (`src/engine/weather.js`), with temperature,
  rain, wind and clouds; seasons are 28 days.
- **Things that live on while the player is away:** the pools take a turn with each part of the day in `stepTime`
  (`src/engine/passage.js`, `stepPools`). A world ledger would take its turn the same way, once a day, at sunrise (D241).
- **Schedules that store nothing:** a vendor's days and days away are drawn from the seed per day
  (`src/engine/schedule.js`). That covers the "simple, slightly random schedule" already.
- **The player can change the weather:** the Shaman calls weather up (D114), so a player could in principle save a dry
  summer's harvest.

**The shape:**

1. **A world ledger.** A few numbers, stepped daily and kept in the save. They must be stored: the weather is a chain,
   so a season's harvest can't be worked out from the clock afterwards. For example:
   - the local harvest outlook, tallied from the weather over spring and summer (rain, heat, frost, hail);
   - flocks and poultry, hit by hard winters;
   - the river, from the water's temperature (already in the game), setting how much river fish the dwarves bring;
   - the roads: snow and mud slow travellers, so the caravan can be late, and a late caravan before winter means no
     mushrooms in the stew;
   - unrest on the frontier: mostly a random walk, nudged by bad harvests; it moves soldiers, penal units and how wary
     the Wild Folk are.
2. **Groups, not individuals,** each with a calendar and reacting to the ledger. Settlers come with more sick and less
   to trade after a poor harvest; tax collectors come after the harvest and take a share of it, so a lean year makes
   for ugly scenes; the caravan leaves Ferrstad on fixed dates and the roads decide when it arrives.
3. **A few named people with a memory:** the cat and the junk collector, using the counters those ideas need anyway.
4. **The stew as a pantry:** kinds of ingredient with amounts, the groups putting food in and the guests eating it
   ("Other guests at the stew", below, made general).

**Distance as a delay.** News from far away arrives only with the people who carry it: how things stand in the
Wildlands is learned when someone from there walks in. It costs nothing and makes the world feel big. A cheap guess
for the far west's weather, Claude's and not the weather's: the Breadbasket has today what the town has tomorrow.

**The catch: the player must be able to read it.** A simulation the player can't see just looks random. Every number
in the ledger needs a voice: what the innkeeper grumbles about, what is in the stew today, a notice on the board, what
travellers say over their bowls. That is where the writing goes, and what makes the simulation worth having.

**What it would need from the owner:**

1. The groups: for each, when they come, what they bring, what they want, and what changes them.
2. Which numbers matter in the world (the list above is a guess to start from).
3. The calendar, in 28-day seasons: the harvest, the caravan's dates, tax time.
4. How the player hears of it: gossip, the board, the stew, or all three.
5. What the player can change: selling fish in a lean year, the Shaman's rain, stocking the stew.

**Where to start:** one chain from end to end. The weather tallies the local harvest, the harvest decides what the
villagers put in the stew, and the innkeeper says one line about it. Small, it shows whether the idea is fun, and the
caravan can follow. It would need a new random stream, so a new `SAVE_VERSION` and its migration, and `npm run sim`
could run years of the world to check the numbers don't run away.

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
"Other guests at the stew", below), and the well gives the lake's magic a way to touch the townsfolk, and perhaps the
player who stays long enough. It fits the names the fish already use: the Great Sea, the Wildlands, the Grasslands,
Cassalan, Ferrstad. Nothing the engine needs yet; the visitors would be events, as the junk collector is.

## The stew as the world sim's end result (2026-12-13)

The owner's design talk of 2026-12-13 (voice and decision cards). It takes up "Other guests at the stew" (below) and
"The stew as a pantry" in "Simulating who comes to town" (above). What is in the stew, and how it looks, is the end
result of the world sim (season, weather, harvests, who visits the inn, caravans, the farm rings, events) plus what
the player does. The shared pot is built (8.32, D255: guests who eat and bring, give to take, the bowl, Hearty), and so
are the inn jobs, the pot's picture and the guests' mood (8.37, D258); harvests and caravans shifting the lists are
not. Marked *(Claude's
guess)* where the owner hasn't said yes.

**The rule: you have to give something to take something.** Every guest who eats puts something in. The innkeeper is
green (in MTG terms).

**Who puts what in:**
- **Guests.** Every guest in the daily inn schedule ("The first deliverable: who is in the inn", above) eats a bowl
  and brings one delivery from their home's list for the season, so vegetables come from all over the world.
  Harvests and caravans shift those lists.
- **Wildlands folk** bring spices, light to carry: bay leaves, peppercorns, allspice.
- **Meat is sparse,** but people do put some in. **Everyone's protein is mostly the player's fish.**
- **The Onion Grandma** gives an onion to anyone who has nothing, so sometimes people just add an onion: a poor day
  makes an oniony pot.
- **The base,** as now: onions and potatoes, and water to top the pot up ("What goes into the stew", above).
- **The innkeeper's wife** is never seen, but she is there, behind the bar. She cooks the more complicated dishes;
  they just appear on the table in the other section of the back rooms.

**How an ingredient lives in the pot:**
- **Each ingredient is tracked on its own,** and a fish is an ingredient too.
- **What goes in changes the taste later, not at once.** A bowl can be eaten straight away, because other people's
  ingredients are already in.
- **Each has a prep time and a time to full potency,** in real minutes from a researched table of cooking times
  (`docs/sources.md`, "The stew's cooking times"), on the game clock (a cast is 30 minutes). No 0-5 scale.
- **Edible as soon as it is added** (meat browned in the pan first, vegetables cooked a little).
- **Potency rises on a short ramp to full, then tapers slowly** as it melts into the base, each at its own speed:
  fast for dill, fatty fish, grated carrot; slow for sauerkraut, spices, smoked meat, barley. It counts toward the
  buff only near full potency.
- **Each lasts a number of portions,** taken by the guests and the player; then it is gone. **A fish's portions come
  from its weight** (about 3 bowls a kilogram), **the rest from a delivery's set size** (a cabbage about 25 bowls,
  spices about 10).

**What the pot does:**
- **The bowl's buff** comes from the potent ingredients, each adding a small effect (cabbage, mushrooms, lamb…).
- **A Hearty bonus for a perfect pot: thick and varied.** Potent solids outweigh the broth, with the player's fish and
  at least three other kinds in. Any mix can get there; a thin pot gives less.
- **A good pot puts the inn's guests in a good mood:** better gossip, better standing.

**The player's part:**
- **Their fish are the protein,** and they see the moment their fish "arrives" in the pot (at full potency).
- **Each inn job touches one part of the pot:** filleting cuts their fish's prep time and adds portions; chopping
  wood keeps the fire up, so things reach potency faster; saving the slop feeds the swineherd's pigs, so a little
  pork comes.
- **The inn jobs, settled (the owner, 2026-12-16):** filleting and washing the dishes (saving the slop) are for
  everyone. Besides them, **one job per player's people, for that people only, and not every day:** the dwarf
  chops wood ("You look like you can handle an axe"); the orc forages at the forest's edge ("You look like you know
  the woods"), bringing a wild ingredient by season (sorrel, nettle, mushrooms, berries, now and then a hare); the
  human tidies the larder, finding old, forgotten leftovers (extra vegetables and spices for the pot). Each job is
  a minigame candidate later: the larder is inventory tetris.

**What the player sees:** only what is in the pot now, edible and counting toward the buff; anything in prep or still
building up stays hidden. A top-down picture of the pot drawn in layers (broth level, carrot orange, beet red, dill
green, browned fish balls) above the list of potent ingredients. The owner's photo of the perfect state: thick grated
carrot and cabbage over browned balls, little broth showing.

**Claude's guesses for building it** *(not yet agreed)*:
1. Game time moves only with casts, waits and sleep, so the pot steps with `stepTime`, each 30 minutes, as the pools
   do; a fish put in shows up after the next cast or a wait.
2. Today's rule (`content/rules/stew.json`: minutes by rarity, the three rarest fish as flavours, the pot emptied by
   eating) becomes: the bowl's buff lasts by the potent portions of the player's own fish, their fish's stew buffs
   are the flavours while potent, and the pot is shared and never emptied by the player. Rarity still matters,
   through each fish's own stew buff.
3. The pot's thickness (for Hearty and the picture's broth level) is worked out from the list, not kept as a number.
4. This is the "one chain from end to end" to build first: weather, harvest, what the villagers bring, the pot, the
   innkeeper's line.

**What each home brings, by season** *(Claude's draft of 2026-12-16, placeholders; the owner liked it, not yet
final)*. A guest brings one item, drawn by weight from their home's list for the season. The farms trade and share
within a ring, so a ring's list holds (the owner). Items marked * have no cooking research yet (`docs/sources.md`,
"The stew's cooking times"): research them before the content file.

| Ring | Spring | Summer | Autumn | Winter |
|---|---|---|---|---|
| 1: vegetables, orchards, chickens | sorrel*, chives*, eggs | young carrots, kohlrabi*, green peas*, dill, eggs | white cabbage, beetroot, carrots, parsley root, celeriac | sauerkraut, beetroot, cellar carrots, prunes* |
| 2: chickens, ducks, geese, potatoes | eggs, old hen | chicken, duck*, eggs | goose*, duck*, chicken, eggs | old hen, smoked goose breast* |
| 3: sheep, goats, horses | dried peas, smoked bacon | lamb, goat, sorrel* | mutton, goat, turnip | mutton, smoked bacon, dried peas |
| 4: rye, oats, sheep | pearl barley, dried peas | barley, nettle* | barley, mutton, turnip | barley, dried beans, turnip |

| Home | Brings (all year unless said) |
|---|---|
| The town | dill, leek, garlic, parsley root; spring and summer chives*, sorrel* (the gardens behind the houses) |
| Ferrstad | goat, fresh mushrooms (autumn), dried mushrooms (the rest of the year), smoked sausage |
| The City | salted herring*, sea salt*, dried herbs* |
| The forts | smoked bacon, dried peas, pearl barley (marching rations) |
| The Breadbasket | buckwheat groats, dried beans, millet* |
| The Wildlands | bay leaf, peppercorns, allspice; now and then honey* or a little rice* |
| Nothing to give | the Onion Grandma's onion |

**As built (8.32, D255),** Claude's additions to the draft above, so no guest's list is all protein (protein guests
are rare, the owner): ring 2 brings potatoes all year and eggs in autumn too; ring 3 sorrel from the pastures in
summer, fodder turnips in autumn and dried peas in winter. Ring 4's barley is pearl barley all year. The lists live in
`content/rules/pantry.json`.

**The owner's answers (2026-12-16),** for 8.32:
- **A few traits nudge what a guest brings;** home and season still decide what. Generous brings two items; greedy
  or thrifty sometimes brings nothing and takes the Onion Grandma's onion; wasteful sometimes brings something from
  another list. A handful of traits only, as knobs.
- **The pot runs on the real cooking times ×6,** in the same order: fish balls in prep 3 hours, potent 1.5 hours
  later, gone about 6 hours after; cabbage lasts most of a day; sauerkraut and spices a day or two. Put a fish in,
  fish a few casts, come back and eat.
- **Guests' protein counts fully** (the City's salted herring, kept; lamb, goat, fowl…): it counts like the player's
  fish for the bowl's length and for Hearty. The player needs fish for trading and quests too, so a stew made good
  by other guests is welcome. **But protein guests are rare:** most deliveries are vegetables, grains and spices.
- **Give to take, the player too:** the player may eat once they have put a fish in since the last sunrise; one fish
  can feed them more than once. Without one, the innkeeper waves them off politely.
- **Prunes** go into ring 1's winter list (as in *bigos*).
- **The innkeeper's wife adds something now and then,** never seen, from her larder (a ham bone, a spoon of lard,
  marjoram): a pinch of the unexpected on slow days.

**Open:** each ingredient's own effect (CR-16); how much the inn jobs change (built with Claude's numbers, 8.37, D258;
their questions on REVIEW.md).

## Other guests at the stew (2026-11-18)

Taken up by "The stew as the world sim's end result" (2026-12-13, above).

The stew never spoils: it is perpetual (D127). What a player leaves in the pot runs out another way: other guests at
the inn add their own catch and eat from it too, so a pot left for days isn't all the player's when they come back.

**Needs:** guests at the inn, and a pot that changes while the player is away (likely with each part of the day, as
the pools do in `stepTime`); not in the plan yet.

## The junk collector

A seemingly crazy person approaches the player and offers to take their junk. If the player accepts, they lose all
grey items and gain white stuff of appropriate value (D180; first written as bait or treasure). This person appears periodically and seems to know a
lot about the lake and the area. They welcome the player with:

> "Only a fool would fish in these waters! But if you're already doing it..."

They are also the one person who knows the story (below).

She trades for the fishmen, and belongs to the old folks ("What's left of the elven valley", 2026-12-13).

**Built:** 8.12 (D200, D204), on 7.9 (giving up all the junk for a reward from a table) and a rolled wait: she comes
only at the swamp, the reedy shore and the pond, tells a tale about the lake each trade, and is away 4d10 + 10 days.

## The old cat

In town, an old, ragged cat approaches the player carefully. You can build a relationship with it by feeding it fish,
eventually earning its trust to the point it joins you at your fishing spot. You can also shoo it away, and if you
repeatedly make it your enemy it eventually starts bothering you in town: stealing your highest-rarity fish from the
bucket, or scratching you for a debuff to your fishing.

**Needs:** a count kept across events, not just a flag (trust up, trust down, 7.7); an event that takes a fish from
the bucket, including "the rarest one" (7.8); a debuff as an event effect (`buff:`, built);
the town (8.3); a companion at the fishing spot (8.9).

### The trust arc (the owner, 2026-12-13)

Settled in a design talk with the owner; the numbers and the rat scene's lines are Claude's guesses (REVIEW.md). For
the demo, the cat never comes to the water: the eye-level spots have no room for it. Trust ends at the inn instead.

**Its nature.** An old black tom, yellow-eyed, one ear torn (its event picture, the icon `event/old-cat`). It never eats anything of people's
that it isn't given. It hunts, so the larder rat is fair game; only a cat that hates the player steals from them (the
hostile branch above stays).

1. **First meeting.** The first time the player walks into town with fish in the bucket, the cat has smelled it and
   trails them onto the square at a distance: an `arrive` event with `needs: fish`, once.
2. **Where it is** (the owner, 2026-12-14). Until trust is full, each day the cat is somewhere in town, on the main
   square or at the inn, in any weather, or it is gone, doing cat things, and can't be met that day. Its exact spots
   are chosen when the square is designed, as the inn was. Once trust is full, each day it is either by the hearth or
   in the player's room. Which, each day, is a roll (Claude's guess at the odds: square, inn or away a third each
   before; hearth or room half each after); nothing in the event words rolls a place per day yet.
3. **Feeding.** One fish a day, the day starting at sunrise (D241; `timer: cat-fed 1 days` would count 24 hours from the
   feeding instead, so a timer that runs out at the next sunrise is needed), and rarer fish count for more: any fish +1 (`lose: fish`,
   the least valuable), an uncommon one +2, a rare one +3, on a counter `cat-trust`. Epic and legendary fish are never
   asked for. Trust never drops on its own; missed days cost nothing. About two weeks with ordinary fish, four or five
   days with rare ones (the owner confirmed the two weeks).
4. **Seeing trust grow.** Each stage the cat sits nearer the inn's door, and its words change: Stranger (0 to 2,
   the far side of the square, eats only once you've stepped back), Wary (3 to 5, midway, eats in front of you a
   tail's length away), Curious (6 to 9, nearer the inn, waits for you and meows while not fed today), Friend (10 to
   13, by the inn's door looking in at the fire, purrs), and at 14 it trusts you.
5. **The rat, planted early.** From the start the innkeeper's chatter grumbles about a rat in the larder, under the
   stairs (the inn has no cellar).
6. **The naming.** At full trust, in the owner's words: "The cat looks in your eyes and blinks slowly. You can feel
   what it asks of you. >>Name me, {race}<<" The player types a name, kept in the save and shown from then on.
7. **Into the inn.** The cat follows the player through the door and makes straight for the larder; it comes out
   with the rat. The innkeeper gives in: "Fine. It can have the hearth. Not the stew." A flag `cat-at-inn`: the cat
   leaves the square for good, and from then on is by the hearth or in the player's room (step 2). Tapping it
   starts the petting minigame (`prototypes/cat-petting/`), whose "Warm and Calm" buff, a wider strike window for
   the rest of the day, is the arc's reward.

**New code it needs:** a timer that runs out at the next sunrise (D241), for the feeding and the petting's
once-a-day buff; a choice where the player types a name, saved, with a text word for it (such as `{cat}`); the
petting minigame ported (the minigame-port skill). The rest is content in words the event format already has.

**Built:** 8.9 (D249–D252): the whole arc in town, steps 1 to 7, and the petting ported; the square's places for the
cat are placeholders. **Still open:** the hostile branch (designed below, not built), and the cat at the spot below.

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

Settled in a design talk with the owner; Claude's calls below were approved by the owner the same day. **Built in
8.40 (D262):** the player record beside the slots with the old cat's arc in it, a new character finding the cat where
it was, the guest book's line for a character written over or deleted, and exports without the record. Still to
come: the achievements, the endings and their lines, the cat's grudge (with its enemy branch), the book's page to
read and exporting the record.

- **Only the cat remembers you.** The old cat's trust belongs to the player, the person at the screen, not to the
  character. Every other standing (`content/rules/standings.json`) starts at Neutral with each new character, as now.
- **One cat for all three slots.** Trust earned in any slot shows in every slot, games already running included. So
  the cat's state lives in a player record beside the slots, not in a slot's save.
- **A new character finds the cat where it was.** A new game starts with the cat at its old trust: if it slept by
  the fire, it is there on day one, already named. There is no first meeting to play again.
- **Achievements are the player's,** earned across all characters, as WoW's account-wide ones (DEV_PLAN.md,
  "Progression"). The journal's lifetime records stay with the character who made them.
- **An ending ends the character.** After an ending's last slide the character goes into the inn's guest book and
  their slot is freed for a new one. The endings talked of so far: joining the Sunken King, taking over the inn.
- **The guest book remembers them** (the lost fishers quest, being designed in another talk): each character who
  reached an ending gets a line with their name, people, class, level and ending, as "Borek, dwarf Fighter, level 6.
  Took over the inn." The player's own name is already in the book when they arrive, and they don't remember
  signing it, as they don't remember giving the innkeeper all their money.

**Claude's calls, approved by the owner (2026-12-15):**
- **The enemy branch is shared too:** `cat-trust` below 0 is the same counter, so a cat made a Nemesis in one slot
  hates every character, in every slot, and the grudge (trust only at 20) carries as well.
- **What goes in the player record:** the cat's trust, whether it is at the inn, its name, its grudge; the
  achievements; the guest book's lines. Everything else stays in the slot.
- **An exported save** (`exportGame`) **carries only its character,** not the player record, so importing it on
  another device doesn't bring the cat with it. Exporting the player record is a separate button, later.
- **Two slots at once:** the cat's events read the player record when they run, so a slot opened later sees what
  another slot did to the cat since. The cat's daily feeding stays once a day per slot.

**New code it needs:** a player record in storage beside the three slots, read and written by events (the cat's
counter and flags would be marked as the player's, such as a `player:` prefix on their names); a new game reading
it; the guest book's ended characters written on an ending; achievements, when they come.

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
