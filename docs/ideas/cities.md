# Inside the two cities: the City and Ferrstad

What the inside of Kolradia's capital (the City) and of Ferrstad, the dwarves' city in the mountain, look like: who
lives there and how they rank, what they make and trade, who fights for them, a rough plan of each, and the places
and people worth an event (8.49, D281). Both cities are four and five days' road from the lake, so the player never
walks their streets in the demo; what this doc gives is what their people carry to the inn and the lake, and the
ground for any event that does take place inside.

**Not here:** anything the engine already simulates about the cities (their moods, the caravan, the grain trade:
`docs/decisions.md` D260, D263, D272, D273, and `docs/history.md`), the real history behind them (`docs/sources.md`,
"The setting" and "The dwarves' food"), the folklore (`docs/ideas/kashubian-lore.md`), the town and the lands around
it (`docs/ideas.md`), plans (`DEV_PLAN.md`).

**How to read it.** Each part says first what is **already written** elsewhere (the owner's word, with where it
lives), then **Claude's proposal** to fill the rest. Nothing in a proposal is decided: every one is asked on
`docs/REVIEW.md` ("Inside the two cities"), and an answer moves it into the "already written" half. **No engine
data** comes from this doc until an event needs it (D281): no rules file, no new home, no new group.

## The City, Kolradia's capital

### Already written

- **Where:** on the coast of the Great Sea, north-east of the lake, beyond the crushed mountains; 4 days from the town
  (`content/rules/homes.json`). The road from town runs straight north, then on to the City. Kolradia (a placeholder
  name) is a city state: the City and its Territories, the Breadbasket and the town among them (`docs/ideas.md`, "The
  town and the lands around it").
- **What it is like:** a mix of the Tricity (Gdańsk, Gdynia, Sopot) and a small Kashubian town like Kartuzy; a port, and
  a proper castle up on a hill, after the Ducal Castle in Oleśnica: once ringed by a moat, now on a rise steep on one
  side (`docs/ideas.md`, "The setting"; `docs/sources.md`, "The City's castle").
- **Trade:** herring (the sea-fish trader brings only herring), sea salt, thread and cloth, spices, wine and
  metalwork go out to the Territories; amber is the City's own craft; it wants the Breadbasket's grain and the lake's
  smoked eel and whitefish. The City's traders at the inn: the fishmonger's buyer, the apothecary's agent, the trophy
  hunter's servant, the cloth trader, the spice merchant (`content/rules/jobs.json`, `docs/ideas.md`, "City and
  kingdom humans").
- **The crown:** a king, who declares special needs for tax, and royal weddings to celebrate (`content/rules/city.json`).
  **Only land is taxed** (a share of the harvest), so the landowners further out resent the City. The tax collectors
  ride out in March and September; the head tax collector, polite and by the book (white-black), keeps the list of
  who may come in from the west.
- **The mages' university:** the human mages of the last war, a grey eminence over the kingdom's diplomacy; as the
  mages' guild it gives out the elven towers' tenures, the lake's tower among them (`docs/ideas.md`, "The Mage Tower
  and its pool").
- **Underneath:** the City's sewers, where the Thieves' Guild keeps its rat problem and the Sewer Ratfish swim
  (D198, `content/locations/sewers.json`).
- **Its people at the inn:** the tax collector's clerks, couriers, a royal surveyor, a bailiff
  (`content/rules/jobs.json`, `kingdom-city`); a travelling chess player (the elven chess set); an eccentric noble who
  comes to fish (`docs/ideas.md`).
- **Its colour:** the kingdom's order is white (`docs/ideas.md`, "Frontier and Wildlands people"). It fears
  temptation more than attack: that its commoners like the Wild Folk's life better.
- **Its moods:** Calm, Tense, Celebrating, Grieving, with reasons that include a plague in the capital (D260).

### People and class structure (proposal)

From the top, with the Kashubian social history (`docs/ideas/kashubian-lore.md`, §5) as the way in:

1. **The king and the court** in the castle on the rise. Few, seen rarely, felt through their officers.
2. **The landed houses:** the old families who own the Breadbasket's estates and the farms around the City, and pay
   the land tax. They winter in the City and summer on their land. Below them, a crowd of **petty nobles**
   (the *szlachta zagrodowa*): a sword and a name, hardly more land than a farmer. The eccentric noble who comes to
   fish is one of the great ones; a squire claiming fishing rights on the lake (lore idea 14) would be a petty one.
3. **The university,** outside the ladder: mages answer to their own masters, and everyone else is careful with them.
   Since the last war a mage at a dinner table is a reminder nobody wants.
4. **The burghers:** guild masters, shipowners and merchant houses, who run the Old Town's council, the port and the
   markets. They pay no land tax, because they own little land; the crown takes its share from them through tolls at
   the gate and the harbour, tariffs on Ferrstad's trade and the amber monopoly. So the tariffs are the burghers'
   business as much as the crown's.
5. **Crafts and their journeymen:** amber cutters, rope and thread makers, coopers, smokers and salters of fish,
   shipwrights.
6. **The fishing crews,** organised as **maszoperie** (from the Kashubian *maszoperëjô*): co-operatives that pool
   boats and big nets and split the herring catch in shares. Freer and better off than any farmhand, and proud of it.
7. **The labourers:** dockhands, porters, carters, servants, the hill-folk who come down to sell eggs and geese and
   are looked down on by the burghers.
8. **The prisons:** debtors, thieves and smugglers, the pool the penal units are filled from when the frontier asks.

The Thieves' Guild lives off all of them, below the streets.

### Industry and trade (proposal)

- **Herring** is the City's bread: caught by the crews in autumn, salted in barrels with sea salt from the salt pans
  on the shore, and sent inland by the cartload. The weekly fish market is where the fishmonger's buyer learns what
  the lake's smoked eel and whitefish are worth.
- **Amber** washes up after storms and belongs to the crown (a monopoly, as it was): only the amber guild may buy it
  raw and work it. Raw amber traded privately is smuggling, which makes the Wild Folk's wish for raw amber (and the
  player's sixth green act, "bringing amber") a quiet crime in the City's eyes.
- **Thread, rope and cloth:** flax and hemp from the Territories spun in the City; the cloth trader's dyes come in by sea.
- **Through trade:** the Breadbasket's grain comes down the north road and out by sea; Ferrstad's glass, tools and
  refined ore come round the long way (the Sea Road is ruined), past the Old Crossroads, and are sold on. Spices and
  wine come in by ship.
- **Tolls and the list:** every cart pays at the gate; the list of who may come in from the west is kept in the head
  tax collector's counting house.

### Military (proposal)

- **The royal army** is small in peacetime and lives on the frontier: the forts and outposts on the west road, and
  the keep, the big fort the messenger rides to. Its officers are from the landed houses, its soldiers volunteers and
  penal units.
- **The City watch** keeps the gates, the harbour and the streets; the castle has its own guard. A **guard post** in
  the Territories' towns (the Old Crossroads has one, with the bounty board to come) answers to the watch's captain.
- **No navy to speak of:** a few armed ships against smugglers and pirates, and to escort the herring fleet.
- **The real deterrent is the university.** Nobody says it, because of what the last war was.

### A plan of the City (proposal)

Three towns grown into one along the shore (the Tricity's three), with the Kartuzy-like hill town around the castle.
North is up; the Great Sea along the top.

```text
                              THE GREAT SEA
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
   [The Strand]          [The Harbour]                    [The Old Town]
   pier, bathing,        herring quays, salting           river mouth, crane gate,
   the landed houses'    sheds, maszoperia boat-          guild halls, amber street,
   summer villas         sheds, shipyards, harbour        the council house, the
                         toll house, sailors' taverns     weekly fish market
        |                         |                              |
        '-------- the shore road ----------+---------------------'
                                           |
                     [The Hill Town]  castle on its rise (the old moat's ditch on the
                     steep side), market square, the university's towers, the prison
                     under the castle, the head tax collector's counting house
                                           |
                                    the South Gate (tolls)
                                           |
                       the road to the Territories, south and west to the Old Crossroads

   Under it all: the sewers, running down to the sea at the outflow (the Thieves' Guild)
```

### Notable places (proposal)

- **The castle on the rise,** its arcaded courtyard and tall tower (after Oleśnica's), the king's seat.
- **The university** in the hill town: a cluster of towers, where the tenures to the elven towers are given, and where
  Milena was sent from.
- **The counting house** of the head tax collector, where the list is kept and the messenger sets out for the keep.
- **The weekly fish market** on the Old Town's quay, and the **amber street**, where the guild's cutters work behind
  barred windows.
- **The South Gate,** with its toll and a haughty clerk who misspells every name (lore idea 13).
- **The prison under the castle,** emptied into penal units when the frontier calls.
- **The sewers' outflow** at the sea, and somewhere beneath the Old Town the Thieves' Guild's ledge.

### Notable people (proposal)

All placeholders, named from the name lists when an event needs them (D188, D240):
- **The head tax collector** (already written), and the **captain of the watch**, his opposite: blunt where he is polite.
- **The amber guild's master,** who would pay well to know who sells raw amber to the Wild Folk.
- **A maszoperia's skipper,** who knows what the fishmonger's buyer pays for the lake's eel.
- **The rector of the university,** the grey eminence in person; seen only through letters to the tower.
- **The travelling chess player** (already written) and **the eccentric noble** (already written).

### Hooks for events at the town and the lake (proposal)

- **The fishmonger's buyer's order:** smoked eel for the City's feast when the mood is Celebrating (a royal wedding),
  none wanted when it is Grieving (a plague in the capital).
- **Raw amber fished up:** the amber guild's agent wants it handed over (City standing), the Wild Folk want it (green);
  the see-saw of D261 already weighs it.
- **A smuggler at the inn** who asks to leave a sealed crate by the lake overnight.
- **The university's letter to the tower:** Milena summoned to the City, or a second mage sent to look over her pool.
- **The watch's captain** comes with a penal unit and asks the player about the escaped prisoner (8.18's choice).
- **A maszoperia's crew** come inland after a failed herring season, to see if the lake can feed them; the villagers'
  dial with the City moves on how it ends.
- **The plague in the capital** reaching the inn as a frightened family who left the City.
- **The Thieves' Guild** in the City's own words: the rat problem gets worse when the City is Tense (more trips down).

## Ferrstad, the dwarves' city

### Already written

- **Where:** south of the lake, carved wholly inside the mountain the dwarves call Eisernberg, the tallest peak of
  the Iron Mountains; 5 days up a mountain road from the town (`content/rules/homes.json`). The Cassalan springs
  underground, and is the dwarves' water long before it sees daylight; it is the river that runs into the lake (D103;
  `docs/ideas.md`, "The town and the lands around it").
- **What they make:** they are miners and crafters, trading refined ore, glass, tools and instruments for timber and
  food; glass jars and other containers, and salt from their mines (`docs/ideas.md`, "The villagers").
- **What they eat** (`docs/ideas.md`, "What the dwarves eat"; `docs/sources.md`, "The dwarves' food"): plain at home
  (porridge, soured milk, butter, goat's whey, oat cakes); goats on the high pastures in summer; the Giant Dwarven
  Rams pull the carts and their manure feeds the mushroom halls; cheese caves; bimber and mead cellars, the bimber's
  still by the forges; chicory and rhubarb forced in the dark. **The mountain can't feed itself:** it needs the
  Breadbasket's grain, which is why the last war began over tariffs (D273). At home they eat trout and grayling till
  their beards smell of them (`content/events/dwarf-gourmet.md`).
- **The last war:** fought on the Sea Road, which the dwarves built long ago through the crushed mountains; it is
  ruined now, collapsed tunnels and a magical *zone rouge*. Veterans are rare. The dwarven mages' university turned
  to great projects inside and hardly deals with anyone, even in its own city.
- **Grudges** do not simply fade, and a conversation about the war is best left unstarted; Ferrstad's mood holds
  Tense longer than the City's, with reasons of its own: the forges, the storehouses, a new deep vein, the mages'
  great project, a mine collapse, a sickness in the lower halls, an old grudge stirred up in the halls (D263,
  `content/rules/ferrstad.json`).
- **The caravan:** twice a year to the City and back, its master (who owns land at home) and his child always with
  it; mostly dwarves who want peaceful cooperation (D272, `content/people/caravan-master.json`). Carters, jar traders,
  smiths and stonecutters come to the inn alone (`content/rules/jobs.json`, `dwarves`).
- **Dwarves** prize anything of high quality, love human beer and wine, and are inspired by a blood moon: everything
  crafted the next winter is of the highest quality. Dwarf women have beards too (D188). The Tinker was a dwarf of
  Ferrstad first, angry all his life until the well mellowed him (DEV_PLAN.md, "The Tinker").

### People and class structure (proposal)

The real grounding is the Górale and the Alpine Swiss (`docs/sources.md`, "The dwarves' food"): poor at home, proud,
governed by their own assemblies, and trading dairy for grain.

1. **The halls (clans):** Ferrstad is a city of a dozen or so halls, each a clan with its own stretch of the mountain:
   its mine shares, workshops, cellars and pasture rights. Owning a hall's share is what "land" means inside the
   mountain (the caravan master's `land: true`).
2. **The moot:** the heads of the halls meet in the Great Hall, as the Swiss cantons' *Landsgemeinde* met in the open;
   no king. Grudges between halls are its business, and some are older than anyone alive.
3. **The master crafters:** smiths, glassmiths, instrument makers; their marks are known in the City. A master's word
   counts at the moot even if their hall is small.
4. **The mages,** apart, in the deep works: the dwarven university. They answer to the moot on paper.
5. **Miners and hall workers:** the bulk of the city; they hold a hall's share through their family.
6. **The outside folk:** goatherds on the high pastures, ram drovers and the caravan's hands. The most travelled and
   least grand; the dwarves who want peace with humans come mostly from here, since they are the ones who meet them.
7. **The landless:** dwarves who left or lost their hall, through a grudge or a debt. Some go to the human lands for
   good, as the Tinker did.

### Industry and trade (proposal)

- **The mines:** iron above all (the Iron Mountains), with copper and silver veins and **rock salt** deep down; the
  ore is refined at home and only sold refined.
- **The forges** on the Cassalan's underground falls, which drive the bellows and hammers; the bimber's still keeps
  warm beside them.
- **The glassworks:** jars for the villagers' preserves, vials, mirrors (the vain mirror of the draft sets), lenses
  for instruments.
- **Food halls** (already written): mushrooms, cheese, forced vegetables, cellars, goats and rams outside.
- **What goes out:** refined ore, tools, glass, instruments, salt, cheese, bimber and dried meat. **What comes in:**
  grain above all, timber, onions, beer and wine, wool. The caravan carries the City's share; the grain trader meets
  it at the Old Crossroads (D273).

### Military (proposal)

- **No standing army since the war.** Each hall keeps its own **hall guard,** and the moot calls them together only
  when the mountain is threatened.
- **The gate wardens** keep the Rams' Gate, the one way in on the human side, and turn back anyone not expected.
- **The sealed east gate** to the ruined Sea Road is watched day and night, though nothing has come through it in years.
- **The caravan guards itself:** the hands take turns at the carts each night (D272), and bandits are beaten off half
  the time.
- **The mages again are the deterrent,** and the dwarves trust their own less than the humans do theirs.

### A plan of Ferrstad (proposal)

A cut through the mountain, looking east; the lake lies north (to the left), the ruined Sea Road east (behind).

```text
                                 /\     Eisernberg's peak
                                /  \    (the watch post, snow most of the year)
                               /    \
         high pastures ------>/ goat \<------ summer huts, cheese made up here
         (goats, summer)     / sheds  \
                            /----------\
     the Rams' Gate  ===>  | Gate Hall: wardens, ram stables, the caravan's yard,
     (the road north to    |   the traders' hall (the only rooms humans sleep in)
      the Old Crossroads)  |------------------------------------------------------
                           | The Great Hall (the moot) | the halls' homes, by clan
                           |------------------------------------------------------
                           | Forge levels: forges and glassworks on the Cassalan's
                           |   falls, the bimber stills, the instrument makers
                           |------------------------------------------------------
                           | Food halls: mushroom beds, cheese caves, forcing halls,
                           |   bimber and mead cellars, the grain stores
                           |------------------------------------------------------
                           | The mines: iron, copper, silver; the salt deeps
                           | The lower halls (where the sickness comes from)
                           |------------------------------------------------------
                           | The mages' deep works (the great project, sealed)
                            \  the Cassalan's spring, the trout and grayling pools
                             \_______________________________________________/
                   the sealed east gate -> the ruined Sea Road (zone rouge)
```

### Notable places (proposal)

- **The Rams' Gate** and its **traders' hall,** the only part of Ferrstad most humans ever see.
- **The Great Hall,** where the moot meets and grudges are aired.
- **The Cassalan's falls,** the forges' power, and the **spring pools** below them where the trout and grayling the
  gourmet is tired of are caught.
- **The cheese caves** where the trade wheels age, and the **mushroom halls** on the rams' manure.
- **The salt deeps,** the source of the villagers' salt.
- **The sealed east gate** to the ruined Sea Road.
- **The mages' deep works,** sealed even to most dwarves.

### Notable people (proposal)

- **The caravan master** and **his child** (already written), the dwarves the player knows best.
- **The gourmet** (already written), whose cooks swear by river fish.
- **A glassmith** of renown, the one who would want the vain mirror (the draft sets in `docs/ideas.md`).
- **A gate warden** who distrusts humans, and the moot's **eldest head,** who remembers the grudges.
- **The Tinker's old hall,** which he left in anger: his kin, if they ever come asking for him.

### Hooks for events at the town and the lake (proposal)

- **The hurt dwarf who stays at the inn** (D272) brings news of home: a mine collapse, a new vein, a grudge.
- **A glassmith's commission:** a lens or mirror made from something fished up, carried by the caravan.
- **The Tinker's kin** come with the caravan to take him home; he refuses (his standing, his mellowing).
- **A blood moon winter:** the caravan's spring goods are the best ever made, and a hand wants a fish to match.
- **Salt short in a Tense year:** the villagers' preserving after a bad harvest goes harder without the dwarves' salt.
- **The Cassalan brings something down** from the mountain to the river mouth: a lost tool, a glass float, a dwarf's
  message in a bottle.
- **A gate warden on leave,** suspicious of every human at the inn, softened by the stew.
- **The mages' great project finished** (a Celebrating reason): something strange in the river for a week.

## Open questions

Beyond the proposals asked on `docs/REVIEW.md`:
- **The sewers' ladder** comes up in the town square, though the sewers are the City's (D198) and the City is four
  days away; the sack's hour hides the journey. Whether that is a magic of the sewers (an elven way, the tower
  network), or the sewers become the town's own, is the owner's to say.
- **Religion:** the Wild Folk speak of gods and of Kyzył Kagan; nothing yet says what the City and Ferrstad believe.
