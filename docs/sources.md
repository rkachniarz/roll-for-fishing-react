# Sources and reasons

Where the game's real-world facts, references and Claude's own numbers came from, and how sure each one is (D182).
Read the section for an area before changing it: it says what was looked up, what was read off a picture, what is
from memory and what is a plain guess. The numbers themselves live in the code and `content/`; this file holds what
those can't: the why and the how sure.

**Not here:** the numbers themselves (the code and `content/`), decisions (`docs/decisions.md`), plans (`DEV_PLAN.md`).

Written when the work is done, never left only on `docs/REVIEW.md`, which asks the owner and is emptied as items
settle. A measurement goes in `docs/history.md`, a gap or a thing never checked in DEV_PLAN.md ("Known gaps").

## The world's place: Gdynia

### The wind rose (D176)

- **Source:** the University of Gdańsk's seasonal wind roses for a point just north of Gdynia and Hel (55.00N
  18.33E, 1951-2010), page 4 of https://klimat.ug.edu.pl/wp-content/uploads/2013/01/geostrof_1951-2010.pdf.
- **How read:** off the chart, by code: 12 sectors of 30°, each sector's length against the chart's own scale.
  Every season came to 100.7-101.1%, so the reading is close; rounded to 100 in `content/rules/wind.json`
  (`seasons`, from N round by 30°). West and WNW lead all year (14-17% each in summer, autumn and winter); spring is
  the flattest, with E to SSE about 9% each.
- **It is the wind above the ground (geostrophic), not the surface wind,** and no turn is applied. Over the sea the
  surface wind turns back (anticlockwise) from it by roughly 10°-20° (a textbook figure, not measured here); turning
  for a sea due east would turn it about 20° clockwise (Gdynia's shore faces about 65°-75°, Claude's estimate from
  coordinates, not a map check). The two about cancel, so the rose's directions are used as they are.
- **The centre cell, a wind with no set direction, 4% in every season,** is Claude's pick: the rose has no such
  category. Its look (a swing of at most half a cross wind, gusts of 40%) is Claude's too (`src/scene/wind.js`).
- **The rule that makes the shares come out:** the 2d6 picks a neighbouring cell even-handedly, and a move towards
  a direction that blows less often is kept only on a d100 at or under 100 × new share / old share. A change of
  season takes over at once. It changes about as often as the weather offers to (roll12 at or under 3 each half
  hour, then 2d6 with 7 staying, then the d100), so somewhat less often than the weather.

### The view, the sun and the moon (D166, D167, D169)

- **One view of 60° for every spot** (`VIEW` in `src/engine/sky.js`): about what a phone camera sees across; wide
  enough that the sun or the moon is in the picture for a good part of its day at a spot facing its way, narrow
  enough that it isn't always there. 90° was weighed and left: the sun and the moon would show more often, but
  their path across the picture would be squeezed.
- **4 px a degree up** (`SKY_SCALE`), about the same as across (256 px over 60° is 4.3), so the sky isn't
  stretched. The top of the picture is then 27° up: a winter-noon sun (12°) sits just over the still water's
  trees, a summer-noon one (58°) is far off the top.
- **What that means at the painted spots:** the still water faces north-east and sees the sun only on summer
  mornings, mostly behind the beech leaves (a sun behind its trees at 04:30 in summer throws no glitter); the reedy
  shore faces east and sees it rise in spring, summer and autumn.
- **The moon's phases:** eight names, each an eighth of the 14-day cycle (about a day and three quarters). The
  blood moon (D174) shows only in the one named full: about a day either side of the full moon.

### The moon and the fish (D168)

- **The moon words:** `full` at 90% of the disc lit or more (about three days of the 14), `new` at 10% or less;
  both count day and night, as the anglers' "fish the days around the full and new moon" has it.
- **The anglers' tables:** printed tables give a major period of two hours round the moon due south or due north,
  and a minor one of one hour round moonrise and moonset; the game takes an hour and half an hour either side, the
  same. About a sixth of the time is major and a twelfth minor.
- **Which fish, and why.** Guesses unless said:
  - _Dark nights or the new moon:_ **eel** (new, dark: the best-grounded one; eels move and feed less under
    moonlight, and the silver eels run on dark nights), **sea lamprey** (dark: it runs at night and shuns light),
    **burbot** (dark), **wels catfish** (dark), **channel catfish** (new), **zander** (dark: it hunts in low light
    with its reflecting eyes).
  - _The full moon:_ **bluegill** (its spawning beds follow the moon, the best-grounded of these), **black
    crappie**, **largemouth bass**, **common carp**, **northern pike** and **muskellunge** (the last four anglers'
    lore, musky anglers' especially), and **walleye** (full and moonlit: walleye anglers swear by full-moon nights;
    the opposite of its cousin the zander, on purpose).
  - _Moonlit nights:_ **brown trout** and **lake brown trout** (they feed at night when there's light to see by).
- **Light through the clouds** (`rules/moon.json`): mostly cloudy lets 0.25 through, lowered from 0.4 when mostly
  cloudy's cover went to 0.75, so the two agree (a test keeps them within 0.15).

## The sky's pictures

### Cloud references (D170, CR-2)

Wikimedia Commons, used for shapes only, never traced or shipped. A contact sheet per type is in
`docs/design/commons/` (local only, git ignores it): `cloud-fewcumulus.jpg`, `cloud-scattered.jpg`,
`cloud-broken.jpg`, `cloud-towering.jpg`, `cloud-stratocumulus.jpg`, `cloud-cirrus.jpg`, `cloud-stratus.jpg`,
`cloud-nimbostratus.jpg`, `cloud-storm.jpg`; the ten fetched at size are in `docs/design/commons/clouds/` with
`credits.csv`.

- **Heaps:** _Cumulus Humilis Clouds - Tennessee, USA - July 7, 2014.jpg_, _Cumulus-humilis.jpg_.
- **Towers:** _Cumulus congestus cloud Finland.jpg_, _2016 Chmura Cumulus congestus 02.jpg_.
- **Layers:** _2020-10-01 17 27 08 Stratocumulus clouds above a field in the Dulles section of Sterling, Loudoun
  County, Virginia.jpg_.
- **Wisps:** _Cirrus at evening 7th Brigade Park Chermside P1080258.jpg_.
- **Sheets:** _2018-05-18 18 27 21 Low stratiform clouds (base near 3,000 feet AGL) with wavy, bumpy base…_.
- **Rain cloud:** _Nimbostratus Forest.jpg_. **Storm:** _Dark clouds above the hilly valley (Unsplash).jpg_.
- **Broken:** _Fishing boy in Laos 2.jpg_.

### The owner's sky photos

- **The rainy overcast** (`sheet-a`, `sheet-b`): drawn from noise to match it: cells about twice as wide as tall,
  up to twice as squashed at the horizon, pale soft streaks through broad blotches, darker low down. Its greys step
  half as far as the other sheets' (the owner wanted subtler differences): the `ceiling` ramp.
- **The dry spring and summer overcast** (`deck-a` from the grey photo, `deck-b` from the white one): every number
  in their `deck(...)` calls is Claude's tuning by eye against the two photos.
- **Mostly cloudy** (`mass-a`, `-b`, `-c`): the big broken mass; `mass-b` the tall grey bank in the photo's lower
  right; `mass-c` the wind-torn streaks in its lower left. Mostly cloudy should hide about 55-75% of the sky, read
  off the photo.
- **Heaped cloud over distant trees**, read at the game's 4 px a degree: a towering heap near 100×85 px, small heaps
  near 30×17. With the still water's old summer clouds (about 120×35 px) against the first library's 23×9 for a mid
  heap, that says the sky was drawn 3 to 5 times too small; `SKY_SIZE` is 3, the low end, so it errs small.
- **The special sky** (D173): isopropyl alcohol drying on a guitar's black finish. Long smears brushed on a slant
  with a grey sheen of hairline streaks; colour only where the film pools, ring on ring. The speckled patch (the
  photo's lower middle) is in `special-b` only, so `special-a`'s broad pools stay calm; the black guitar is the night
  sky. The colours (`FILM`) are the thin-film interference orders: three greys, then first order (straw, orange,
  red, magenta), second (violet, blue, sky blue, green, yellow, orange, rose), a paler third (purple, teal, green,
  pink).

### The blood moon and the green sun (D174, D175)

- **The blood moon's colours:** five reds from a very dark #4e0207 in the middle to a coppery #c4401f at the rim,
  the dark middle a little low and to the left, as the earth's shadow lies in a real eclipse. Its tint (#8a0a12 at
  30%) comes in as the sun goes from 2° to 10° under the horizon and fades as the moon sets (4° up to 2° under);
  by day, with the moon up before sunset, there's no tint. The fish feel a full moon's light, though a real
  eclipsed moon is much dimmer.
- **The green sun:** "strong sun" read as summer with clouds and rain at 0, at any height (the disc is off the top
  of the picture from about 27° up, so a high-sun rule would hide it). Five greens from #0a3a12 to #6abd3a, the
  dark middle a little off-centre like the blood moon's; the tint (#1f8a2a at 28%) comes in as the sun rises from
  2° under the horizon to 4° over.
- **How often a green sun would come** (measured 2026-12-06, for the owner's rule in `docs/ideas.md`: a chance at
  sunrise on a summer day with clouds and rain at 0, at most once a year). A simulation of 20,000 game years on the
  real weather engine (`stepWeather` every half hour, `changeSeason` at the seasons' turn), checking the weather at
  the first step after sunrise. Clouds and rain are both 0 in five of summer's 19 cells (4, 12, 13, 14, 15), and at
  38% of summer sunrises, about 11 of the 28 days. Clear days come in runs, so the odds are a little under what
  independent days would give. Years with a green sun, by the chance per clear sunrise:

  | Chance | Years with one | About one year in | Median day of summer |
  |---|---|---|---|
  | 1/4 | 94% | 1.1 | 7 (half in the first week) |
  | 1/10 | 66% | 1.5 | 11 |
  | 1/20 | 41% | 2.4 | 13 |
  | 1/25 (17+ on a d20 with disadvantage, the owner's pick) | 35% | 2.9 | 13 |
  | 1/50 | 19% | 5.2 | 14 |
  | 1/100 | 10% | 9.7 | 14 |

  Not counted: a Shaman's called weather (D114) and anything else that sets the weather by hand.
- **How often a blood moon would come** (worked out 2026-12-06, for the owner's rule in `docs/ideas.md`: a 20 on a
  d20 at each autumn full moon). The moon's cycle is 14 days (`MOON.cycleDays`) and a season 28, so every autumn has
  exactly two full moons, and a year (112 days, 8 cycles) puts them on the same days every year. Two rolls at 1 in 20:
  1 − (19/20)² ≈ 9.75% of years, about one year in 10. A 19 or more instead would be 19%, about one year in 5. If a
  full moon falls on autumn's first or last day, its named full phase (about a day either side) straddles the season's
  edge; it counts (the owner), so a year can now and then have three rolls.
- **Measured in the game** (2026-12-06, D211): 5,000 game years through `stepTime` gave a green sun in 33.5% of years
  (the 1/25 estimate above said 35%) and a blood moon in 10.7% (9.75% worked out; the full moons straddling autumn's
  edge add the rest).

## Icons and painted spots

### The toad's picture (CR-6)

- **The owner's photo** of a toad floating in a water butt, seen from above (2026-12-11). Claude took it for a
  common toad (*Bufo bufo*): warty orange-brown back, the big parotoid glands behind the eyes, a blunt snout
  (fairly sure from the photo). The copper-gold iris with a flat pupil is the species' (Wikipedia, "Common toad"),
  not seen in the photo.

### The mechanical bird's picture (CR-6)

- **No photo:** drawn as code after the saker falcon (*Falco cherrug*), the falcon of the Eurasian steppe:
  brown upperparts with rufous feather edges, a pale head with a pale brow and a thin dark malar stripe, a dark eye
  with a yellow eye-ring, cream underparts streaked dark, a barred tail (Wikipedia, "Saker falcon"; falcons.co.uk,
  "The saker falcon: description"). Sure of the markings; how they became brass, copper and iron is made up.

### Fish and item icons (D97, D98, D104)

- **The pictures:** the best of up to 12 Commons candidates per fish (mostly old atlas plates and studio shots),
  plus 69 Wikipedia photos of which 28 showed the whole fish side on. Licence, author and source of each are in
  `docs/design/fish_refs_commons/credits.csv` and, for the rift fish, `docs/design/refs_rift/credits.csv`, both
  local only. The icons aren't credited in the repo yet (DEV_PLAN.md, "Known gaps").
- **How a picture became an icon:** cut out with rembg, a draft by the photo-to-icon tool, one hand pass. Fish
  facing right were mirrored (head up and left, D98).
- **The hand pass was a script, not by eye:** an eye on every fish, about a tenth of the length in from the snout;
  speckles added to the black crappie and the Cassalan pike, whose drafts lost them. The colour comments ("upper
  flank", "fin colour") come from how dark and strong each colour is, not from looking.
- **Guessed rather than read off the photo:** every eye; the perch's bars and red-orange fins; the zander's
  saddles; the roach's red iris.
- **Shared and turned by hand:** brown trout and lake brown trout share an icon, as do the Great Sea salmon and its
  landlocked kin (one photo each). The barbel is turned less (its photo is already slanted); the wels dives steeply
  in its photo, so it was mirrored and turned 58°, which leaves it thin.
- **Weakest icons:** the Ferrstad carp's eye is lost in its bright head, the brown bullhead's is faint; the black
  crappie, smallmouth bass and walleye lost most of their pattern; the yellow perch is murky; the carp's scales come
  out as spots. Also weak: the frostfin sturgeon (a pale blob), the lake sturgeon (thin and dark, the eye far
  back), the sea lamprey (a brown stick, from a museum specimen), the mainland mudminnow (a light patch at the tail),
  the bluegill (a dark blob without its markings).
- **What a better picture would be:** the whole fish side on, fins spread, on a plain background (white best), either
  way round; old atlas plates and drawings work best. Note where it came from and its licence.
- **No icon of their own:** the mainland eel, golomyanka, Grasslands silverside and Wildlands pejerrey; their
  swimming colours are Claude's (D131). Searched for: Commons had the eel only coiled or among stones, the golomyanka
  in one blurry underwater photo, the silverside only several in a bucket; nothing on Wikipedia or Commons for the
  pejerrey.
- **Odd rift icons:** the coelacanth is green from an aquarium's light; the strange shark comes from a line drawing,
  so it is mostly white; the giant freshwater stingray is seen from above; the goonch is small, its long fins taking
  the room; the silver arowana and the four-eyed fish are plain grey shapes; for the snailfish, Commons' *Liparis*
  is mostly the orchid of that name.
- **The eight plants** are drawn as code from Commons pictures (`docs/design/refs/`, local only), not by the tool,
  whose drafts blurred thin plants into blobs. Each is drawn from what the plant is known by (the waterweed's
  whorls of three, the hornwort's forked needles, the lobelia's nodding lilac flowers…). The waterwheel plant's
  photo has tan water, so it is drawn green as in clear water; the lace plant is an old engraving, coloured as live
  leaves are.

### Fish drawn to swim (D131)

- **Shapes are Claude's, from what each fish is known by,** not from its photo: 19 presets for kinds of body, each
  fish with its own depth, fins, tail and pattern. Lengths run 18 to 62 px, the giants (wels, arapaima, sturgeon) at
  the top; the carp is 47.
- **Colours are read off the icon,** so a fish whose icon is dark or pale swims so (the crucian carp dark, the
  brown bullhead pale, the wolffish white).
- **The stingray** (`rayGrid` in `src/scene/fish-art.js`) is from the owner's two photos of other rays, for shape
  only. Guessed: the span (1.1 of the disc's length), the wings' ripple, the camera angles; the whip tail is 0.8 of
  the disc.
- **Seen from above (D230):** each preset's `above.width` (half the body's width along it) and `above.pectoral` (how
  far the pectoral fins spread) are Claude's guesses from what such fish look like from above, made for the
  fish-race prototype and not checked against photos: a pike's flat bill, a catfish's and a sculpin's broad heads, a
  bream's thin back. The tail from above shows 0.45 of its spread (`TAIL_FROM_ABOVE`), also a guess. Fairly sure of
  the order (wide heads wider than slim fish), not of any one number.

### The painted spots (D115-D118, D158, D159)

Which photo gave what is in the comments at the head of `src/scene/pond.js`, `reedy.js`, `swamp-pixels.js`,
`swamp-under.js` and `swamp-roots.js`. What they leave out:

- **The still water's winter** (D245) is from the owner's photos of the place under snow, 2026-12-13
  (`photo-winter-pond.jpg` for the layout and the light, `photo-winter-cattails.jpg` for the reed bed up close). The
  photo's pond is frozen; the painting's water is a guess, autumn's water made colder and greyer to match the
  overcast. Fairly sure of the land and the reeds, less of the water's colour (light and water are where a guess
  goes wrong, `docs/art.md`). The beech keeping its dead leaves in winter is marcescence, well known of beech and
  young oak, and the photo shows it.
- **The reeds through the year** (D246): the cattails' and common reed's seasons are general botany (Typha
  flowering June-July with the male spike above the female, heads ripening brown and bursting from late autumn
  through spring; Phragmites plumes from late July, going to seed and standing over winter), from Claude's
  knowledge, not looked up for this; fairly sure of the order, less of the exact months this far north. The winter
  heads' look is from the owner's close-up, `photo-winter-cattails.jpg`. How many heads each season shows is a
  guess.
- **The reedy shore's spring has no photo:** it was worked out from summer and the owner's word ("vivid green, last
  year's brown stalks"). Autumn was worked out from the summer photo alone; in a blind test it read more like autumn
  than the painting from the autumn photo, which is why one-photo seasons are allowed (D116).
- **The swamp's hummocks** (`hummocks`, winter only, white with snow like photo 10's humps) are Claude's invention
  to explain them; they lie under the weed the rest of the year. **The mist** along the far bank is in no photo;
  the murky olive mid-water (not photo 8's black) is so the dark fish under the surface still show.
- **Guesses in the swamp:** the autumn leaves' depth, the snow pillows and the blue of their shadows (`snowBlue`),
  the tall-legged tree's legs (5 px at the trunk to 2 at the water) and its knees, and every colour (by eye from
  photos 7 and 8, darkened; the far trees mixed towards the fog in three steps).
- **Under the swamp's water (D159):** the branch is Claude's after photo 12; the far tree joins photo 3's foot to
  photo 5's trunk (`docs/design/swamp/bake-far-tree.py`; the joint, the bark tones and its place are Claude's); the
  mound follows the owner's lines with Claude's points (`MOUND`); the colours, duckweed, shafts and silt are Claude's
  reading of "more green and murky".
- **Where a bobber can land** (`water` in `content/locations/lake.json`): the still water's box (x 40-216, rows
  128-185) is by eye, from just under the reed bed to where the old shore stopped a cast, the logs in front inside
  it so a bobber can land on one; the reedy shore's (118-180) goes down to just above the lowest reed tips; the
  swamp's (128-204) is a little bigger, and nothing drawn over the bobber reaches into it. `farLine` (the pond's
  145, about a quarter down its water; the reedy shore's 136, the swamp's 150) is by eye the same way.
- **Under the still water and the reedy shore:** the owner's own photos, taken at the Gdynia aquarium through thick
  glass (so the haze, scratches and glare are partly the glass, not the water). The still water's main reference is
  `docs/design/photo-underwater-still-water.jpg` (a mossy log over sand, eelgrass-like ribbons, sticklebacks),
  painted in `src/scene/pond-under.js`: the trunk's curve, the sand, the stones and the weed tufts follow the photo
  loosely; the far bank's post is its middle column of algae; the shafts, the colours (by eye, a little darker) and
  the trunk's moss pattern are Claude's. The photo's lamp is the light in the middle. The reedy shore's are
  `photo-underwater-reedy-shore-1.jpg` (a reed bed with fluffy,
  overgrown heads under hazy light, a dark log in front) and `-2.jpg` (a dense tuft of thin rush stems lit yellow
  from above), painted in `src/scene/reedy-under.js` mostly from their lower halves, as the owner asked: the
  fanning stems and their lit and reddish colours from photo 2, the log's lit red-brown top, its cut end on the right
  and the black under it from photo 1, the pale stone from photo 2's bottom right. The fluffy heads are only a faint
  far fringe; the stems' count, the bent-over ones, the colours (by eye, a little darker) and the close stems at the
  edges are Claude's. The rocky shore's (not painted yet, its spot not in the demo) are
  `photo-underwater-rocky-shore-1.jpg` (a close wall of grey-brown boulders, cracked and blotched pale, over pale
  speckled sand) and `-2.jpg` (a gully between rock walls furred green with algae, rounded mossy stones and
  boulders tumbling down to a strip of pale gravel, cichlids over them).
- **The reedy shore's outline** (`SKETCH_TOP`) is read off the owner's sketch column by column, with their red line
  over the painting from x 24 to 123 and 180 to 268; blade tips poke up to 7 px over it so the edge is ragged.
- **The river mouth, above and under the water:** a placeholder, since the owner has no photos of their own yet
  (2026-12-10). Wikimedia Commons photos in `docs/design/river/` (local; `credits.csv` there, and
  `assets/CREDITS.md`), found after a fact-finder's search for Polish mountain rivers running into lakes. Above
  the water (`src/scene/river-pixels.js`), the layout follows `wiselka-mouth-3.jpg` (the Biała Wisełka into
  Jezioro Czerniańskie, Beskid Śląski): hills over a calm lake, spruces either side, a willow bank and gravel spit
  on the left, a gravel bar on the right; `wiselka-mouth-1.jpg` gave the shallow stony river running out towards
  the lake. The stones' colours (grey, warm, a few pink) are from `bialka-gravel.jpg` and `bialka-stones.jpg`
  (the Białka, Podhale). Under the water (`src/scene/river-under.js`), the bed of rounded stones is from
  `bialka-stones.jpg` and `bialka-boulders.jpg`, seen from above the water, so how it looks from under it is
  Claude's guess: the clear blue-green water, the web of light on the bed (caustics: curved Voronoi cells, flattened by the slant, wavering through four frames), the algae on the stones' tops and the
  water-crowfoot (common in mountain rivers, but in no photo here). The other seasons, the riffle's place and the
  colours are Claude's, by eye. Places worth the owner's own photos, by the fact-finder: the Białka's mouth at
  Jezioro Czorsztyńskie and the Wisełka at Wisła Czarne (it found no Polish aquarium with a mountain-stream tank).

## The inn's hearth (D252, CR-21)

The art direction behind the old cat's petting background (`src/scene/cat-petting-art.js`), researched by Claude on
2026-12-12 for the owner's prototype, from museum pages and the sources below; the pick for the scene is Claude's.

- **The hearth:** an inn would have a **wide, floor-level wall fireplace under a big smoke hood**, brick or stone,
  much bigger than the fire in it (an older layout is the open floor hearth mid-hall, the Low German *Flett*, the only
  cooking place and winter heat). Logs on two **firedogs** over a thick bed of ash; sometimes benches inside the
  opening (the **inglenook**). Hams and sausages hung to smoke under the hood; the Ammerland farmhouse's hood is
  soot-blackened oak ending in two carved horse heads (1655), a good folk detail for a fantasy Kashubia.
- **How the pot hangs**, oldest to newest, all plausible side by side: chain and S-hooks from a crossbeam (Rundāle);
  the **trammel** (*Kätelhaken*), a notched iron bar raised or lowered a notch at a time, the most readable silhouette
  in pixel art (in Ammerland deals and weddings were sealed by touching its three tips); the **crane**, an iron arm
  hinged to the side wall that swings the pot over the fire and out (18th–19th century Europe); pots on three short
  legs or a trivet standing in raked coals. **The pick:** a cauldron on a trammel from a crane, a small pot on legs in
  the coals beside it.
- **Around it:** poker, tongs, ash shovel and bellows by the jamb; worn hearthstones with ash; a high-backed settle;
  split wood; a mantle beam with jugs, a salt box, herbs or onions.
- **At night:** a medieval fire was **covered**, not left blazing (the *curfew*, from *couvre-feu*: a domed cover kept
  the embers till morning). So historians doubt a real perpetual stew could boil all night (Jenni Lares, via
  Wikipedia); the game keeps its stew anyway. The honest night: low embers, the pot swung half off the fire, steam,
  not boiling. One warm light, low down; the room nearly black; objects lit from below and the fire's side, the pot a
  dark silhouette rimmed in orange; coals deep red with orange cores, flame tips bluish-white (the owner's photo).
- **The cat** takes the warmest spot that isn't too hot: the hearthstones or rug in front of the fire.

Reference objects: trammels at The Henry Ford (https://www.thehenryford.org/collections/explore/artifact/29506,
https://www.thehenryford.org/collections/explore/artifact/481923) and Colonial Williamsburg
(https://emuseum.history.org/objects/24317/lug--hole-trammel); a pot crane, Museum Wales
(https://museum.wales/collections/online/object/29119426-a87a-3dc3-9443-d08bf920ce16); hearth hooks, Rundāle
(https://rundale.net/en/museum/collection/the-tales-of-things/hearth-hooks/); a cauldron holder, Science Museum
(https://collection.sciencemuseumgroup.org.uk/objects/co8061430/cauldron-holder-from-a-selection-of-ancient-turnspit-utensils);
an andiron with pots and tongs (https://smartify.org/artworks/andiron-with-cooking-pots-and-a-pair-of-fire-tongs-2);
a brass curfew, the Netherlands c. 1685, V&A (https://collections.vam.ac.uk/item/O89972/curfew-unknown); a 1785
kitchen with crane and spits, NLM
(https://digitalgallery.nlm.nih.gov/gallery/fireandfreedom/explore/18thcenturykitchens/2); real Kashubian cottages at
the Wdzydze open-air museum (https://exploregdansk.info/around-gdansk/open-air-museum-in-wdzydze/).

Sources: the Ammerland farmhouse audio guide on the Flett and pot hanger
(https://www.museum.de/public/de/audioguide/447/104/EN/0) and the smoke frame
(https://www.museum.de/de/audioguide/447/105/EN/0); the Museum of Warsaw on the kitchen
(https://muzeumwarszawy.pl/en/for-here-and-to-go-warsaws-cuisine-audioguide/2-the-evolution-of-a-kitchen-2); Fort
Scott NHS on hearth tools (https://home.nps.gov/fosc/learn/education/cooktools.htm); Wikipedia on the pot crane,
the perpetual stew and the inglenook; Wikiwand on the curfew bell.

## The map (D161)

- **The marks' places:** at the numbers on the owner's drawing (open and deep water at their O and D). The Mage
  Tower is their (180, 40) on the 256-pixel reference they sent, which is (221, 56) on the 320-pixel map, just under
  the name. The upper river (195, 291) is as low in the channel as a circle fits on the paper; the lower river (189,
  247) is in the channel between the mouth and the old spot 6. The town is moved a little in from the paper's edge.
- **The paper's size:** 320 pixels at whole device pixels, so on a 1280×800 screen it is 640 pixels and the
  margin is bigger than "small".

## The fish

### The species behind the made-up names (D104, D136)

- **Rift fish read as real species:** snailfish is the sea snail _Liparis liparis_; icefish the blackfin icefish
  _Chaenocephalus aceratus_; hillstream loach _Sewellia lineolata_ (its weight uses _Beaufortia kweichowensis_, a
  stand-in); snow trout _Schizothorax richardsonii_; pacu the red-bellied pacu _Piaractus brachypomus_; strange cod
  the Murray cod; strange shark the Greenland shark.
- **Read for where they swim (D136):** wildlands perch is the Patagonian creole perch (_Percichthys trucha_); strange
  perch the Nile perch; strange tilapia the Nile tilapia; strange giant catfish the Mekong giant catfish.
- **The weights don't follow these readings:** each `lengthWeight.from` borrows a kin with data (strange perch
  _Perca fluviatilis_, strange giant catfish _Silurus glanis_, strange cod _Gadus morhua_, strange shark
  _Carcharhinus leucas_), so a fish's kin for behaviour and for weight can differ, on purpose.

### The lake's fish and their real species (the owner's list, 2026-11-30)

The owner's fish list came from Claude's research, with the Latin names; the names were dropped from the CSV later and
survived in the image-reference script (the owner, 2026-11-30). Every lake fish's `lengthWeight.from` matched it
exactly then, so for the lake's fish (not the rift's) `from` is also the real species, except the ratfish, which
borrows. The rift's fish are read in the section above. Kept here by hand (the owner's choice, D203), not in the data.

| In the game | The real fish | Latin |
|---|---|---|
| Asp | Asp | _Leuciscus aspius_ |
| Barbel | Barbel | _Barbus barbus_ |
| Black crappie | Black crappie | _Pomoxis nigromaculatus_ |
| Bleak | Bleak | _Alburnus alburnus_ |
| Bluegill | Bluegill | _Lepomis macrochirus_ |
| Bowfin | Bowfin | _Amia calva_ |
| Brook trout | Brook trout | _Salvelinus fontinalis_ |
| Brown bullhead | Brown bullhead | _Ameiurus nebulosus_ |
| Brown trout | Brown trout | _Salmo trutta_ |
| Burbot | Burbot | _Lota lota_ |
| Cassalan pike | Amur pike | _Esox reichertii_ |
| Cassalan sleeper | Amur sleeper | _Perccottus glenii_ |
| Central mudminnow | Central mudminnow | _Umbra limi_ |
| Chain pickerel | Chain pickerel | _Esox niger_ |
| Channel catfish | Channel catfish | _Ictalurus punctatus_ |
| Chub | Chub | _Squalius cephalus_ |
| Cisco | Cisco | _Coregonus artedi_ |
| Common bream | Common bream | _Abramis brama_ |
| Common carp | Common carp | _Cyprinus carpio_ |
| Crucian carp | Crucian carp | _Carassius carassius_ |
| Dace | Dace | _Leuciscus leuciscus_ |
| Deepwater sculpin | Deepwater sculpin | _Myoxocephalus thompsonii_ |
| Ferrstad carp | Prussian carp | _Carassius gibelio_ |
| Frostfin char | Arctic char | _Salvelinus alpinus_ |
| Frostfin grayling | Arctic grayling | _Thymallus arcticus_ |
| Frostfin sturgeon | Siberian sturgeon | _Acipenser baerii_ |
| Golden dorado | Golden dorado | _Salminus brasiliensis_ |
| Golden shiner | Golden shiner | _Notemigonus crysoleucas_ |
| Golomyanka | Golomyanka | _Comephorus baicalensis_ |
| Grass carp | Grass carp | _Ctenopharyngodon idella_ |
| Grasslands silverside | Pampas silverside | _Odontesthes bonariensis_ |
| Grayling | Grayling | _Thymallus thymallus_ |
| Great Sea salmon | Atlantic salmon | _Salmo salar_ |
| Gudgeon | Gudgeon | _Gobio gobio_ |
| Huchen | Huchen | _Hucho hucho_ |
| Ide | Ide | _Leuciscus idus_ |
| Lake brown trout | Lake brown trout | _Salmo trutta_ |
| Lake sturgeon | Lake sturgeon | _Acipenser fulvescens_ |
| Lake trout | Lake trout | _Salvelinus namaycush_ |
| Lake whitefish | Lake whitefish | _Coregonus clupeaformis_ |
| Landlocked Great Sea salmon | Landlocked Atlantic salmon | _Salmo salar_ |
| Largemouth bass | Largemouth bass | _Micropterus salmoides_ |
| Lenok | Lenok | _Brachymystax lenok_ |
| Mainland bullhead | European bullhead | _Cottus gobio_ |
| Mainland eel | European eel | _Anguilla anguilla_ |
| Mainland mudminnow | European mudminnow | _Umbra krameri_ |
| Mainland whitefish | European whitefish | _Coregonus lavaretus_ |
| Minnow | Minnow | _Phoxinus phoxinus_ |
| Muskellunge | Muskellunge | _Esox masquinongy_ |
| Nase | Nase | _Chondrostoma nasus_ |
| Northern pike | Northern pike | _Esox lucius_ |
| Northern snakehead | Northern snakehead | _Channa argus_ |
| Omul | Baikal omul | _Coregonus migratorius_ |
| Perch | Perch | _Perca fluviatilis_ |
| Pumpkinseed | Pumpkinseed | _Lepomis gibbosus_ |
| Rainbow trout | Rainbow trout | _Oncorhynchus mykiss_ |
| Roach | Roach | _Rutilus rutilus_ |
| Rock bass | Rock bass | _Ambloplites rupestris_ |
| Rudd | Rudd | _Scardinius erythrophthalmus_ |
| Ruffe | Ruffe | _Gymnocephalus cernua_ |
| Sauger | Sauger | _Sander canadensis_ |
| Sea lamprey | Sea lamprey | _Petromyzon marinus_ |
| Sewer ratfish | none (made up; weighs as a brown bullhead) | _Ameiurus nebulosus_ |
| Silver bream | Silver bream | _Blicca bjoerkna_ |
| Silver carp | Silver carp | _Hypophthalmichthys molitrix_ |
| Smallmouth bass | Smallmouth bass | _Micropterus dolomieu_ |
| Smelt | Smelt | _Osmerus eperlanus_ |
| Sterlet | Sterlet | _Acipenser ruthenus_ |
| Stone loach | Stone loach | _Barbatula barbatula_ |
| Taimen | Taimen | _Hucho taimen_ |
| Tench | Tench | _Tinca tinca_ |
| Trahira | Trahira | _Hoplias malabaricus_ |
| Vendace | Vendace | _Coregonus albula_ |
| Walleye | Walleye | _Sander vitreus_ |
| Weatherfish | Weatherfish | _Misgurnus fossilis_ |
| Wels catfish | Wels catfish | _Silurus glanis_ |
| White sucker | White sucker | _Catostomus commersonii_ |
| Wildlands pejerrey | Patagonian pejerrey | _Odontesthes hatcheri_ |
| Wildlands perch | Creole perch | _Percichthys trucha_ |
| Yellow perch | Yellow perch | _Perca flavescens_ |
| Zander | Zander | _Sander lucioperca_ |

### Sizes, difficulty and rarity (D101, D104)

- **Sizes in cm are Claude's figures** for what an angler meets, not record sizes (roach 10-40, northern pike
  40-130, wels catfish 80-270, lake sturgeon 80-220); the rift fish's are for adults, some huge (strange shark
  200-640, arapaima and giant freshwater stingray to 300).
- **Difficulty follows the largest size:** up to 20 cm −2, to 45 −1, to 80 0, to 130 1, to 200 2, above 3. All 122
  fish follow it; nothing in the code enforces it, so a new fish is set by hand. The rift fish are mostly 3.
- **Base rarity follows how far down its best spot's list a fish is:** the top 30% common, to 60% uncommon, to 85%
  rare, the rest epic. The owner's order decides it, so the mainland mudminnow (last in the swamp) is epic and the
  burbot (second in deep water) common. Rift fish are one tier rarer than their rank gives, never below uncommon.
- **The rank curve:** each rank is three quarters as likely as the one above (rank 1 100, rank 5 32, rank 10 8,
  rank 14 2), so a spot's first fish is about 50 times as common as its 14th.
- **Preferences multiply by 2** (`factor` in `rules/fish-preferences.json`) so a fish in its own conditions can
  outweigh a common one: with all four met it is 16 times likelier, and the muskellunge (last at the reedy shore)
  outweighs a bluegill (rank 6) at an overcast autumn sunset with a lure on. Nothing makes a fish less likely out
  of its conditions.

### Where fish swim (D136)

- **Looked up by two research agents** from where the real species spends its time: 12 surface, 30 upper, 39 lower,
  41 bottom.
- **Least sure:** golomyanka (lower; deep open water); icefish (bottom, taken as an Antarctic icefish from its
  size); blackfish (lower, as the Alaska blackfish); black crappie (upper); frostfin char and lake whitefish (lower,
  could be bottom); lenok (upper); muskellunge (upper); red-bellied piranha and peacock bass (lower); walleye and
  zander (lower, could be bottom); polar cod (upper).
- **Surface fish that aren't quite fish of the water:** the mudskipper and the arapaima (an air-breather); the pacu,
  which takes fruit falling on the water.

### Weight from length (D146)

- **FishBase's numbers, from each species' summary page** (the raw pages kept locally). Many are FishBase's own
  estimates from relatives, not measurements of the species; each fish's `lengthWeight.from` says whose.
- **Two borrow the European eel's numbers** (_Anguilla anguilla_), as FishBase's estimates for their body shapes made
  them far too heavy: the electric eel (118 kg at 2.5 m; now near 20 kg) and the marbled lungfish (52 kg at 2 m, the
  real one nearer 17 kg; now about 19 kg, D203). An eel is slimmer than a lungfish, so a small lungfish may come
  out light (0.4 kg at 60 cm; not checked against a real one).
- **The goonch** is listed on FishBase as _Bagarius bagarius_, whose page opens as _B. yarrelli_; the numbers are
  that page's. **The giant freshwater stingray** is weighed by total length, tail included: 389 kg at 3 m.
- **The Blackfish is read as the Alaska blackfish** (_Dallia pectoralis_), since it sits among the swamp's other
  air-breathers in the rift.
- **The strange fish weigh as their kin would,** so the 6.4 m Strange shark weighs nearly two tonnes.
- **The spread of ±10%** is a guess.

### How each fish swims (D147)

- **Claude's numbers, from what the fish do, not looked up:** there's no published "swimming speed in pixels".
  Each fish starts from one of seven ways of swimming, then gets its own: the pike rests 75% of the time and lunges
  at 7× its cruise; bleak cruise at 22 px/s and dart; eels and lampreys wind 3 px; trout and grayling hold still
  half the time, as if against the current.

### How fast each fish swims (D232)

- **Looked up 2026-12-10 by two lookup agents, and mostly not found:** few species have a published burst or
  cruising speed the agents could reach (FishBase's speed pages answered "no records", the Environment Agency's
  "Swimming speeds in fish" report wouldn't open). So **most scores are Claude's judgement** from how the fish lives
  (ambusher, bottom-sitter, open-water schooler, long-distance migrant), held against the measured ones and
  FishBase's rule of thumb that a burst is about ten times the sustained speed
  (https://fishbase.se/manual/FishBaseThe_SWIMMING_and_SPEED_Tables.htm).
- **The steps,** for an adult of the game's size, in metres a second: burst 1 under 0.75, 2 to 1.5, 3 to 3, 4 to 5,
  5 over; cruise 1 under 0.1, 2 to 0.3, 3 to 0.7, 4 to 1.2, 5 over. Claude's.
- **The measured ones:** common carp, Ucrit 4.2 BL/s and bursts of 0.8-1.05 m/s at 13-21 cm (Heliyon 2023);
  lake sturgeon, Ucrit 0.39 m/s at 16 cm (Webb 1986, via USGS Peake), and Siberian sturgeon about 1.05 m/s at
  58-64 cm (Downie and Kieffer, PMC4806727); nase, from its relative _Pseudochondrostoma polylepis_, Ucrit 0.78 m/s
  (Romão's thesis); bluegill, 1.0-1.3 BL/s at will (Jayne and Lauder 1995); burbot, tracked adults averaging
  2.3 cm/s (Carl 1995), hence a cruise of 1; sea lamprey, about 0.9 BL/s upstream; sauger, bursts to 2.19 m/s
  (USGS Peake); walleye, startled bursts 1.6-2.6 m/s and Ucrit60 0.3-0.7 m/s (USGS); Arctic grayling, 1.66 m/s
  (5.6 BL/s) at 29 cm (Northwest Science 92:3); brown and brook trout, sprints over 25 BL/s against a flume's current
  (Castro-Santos 2013, USGS); snow trout from its relative _Schizothorax prenanti_, bursts to 3.49 m/s. Roach, perch
  and zander rank among Europe's best for Ucrit, stone loach and bullhead the worst (a meta-analysis, figures not
  seen).
- **The fastest (burst 5):** both great sea salmon, the bull shark and the strange shark, the golden dorado, the
  goliath tigerfish, the payara. **The slowest (1, 1):** the sculpins and bullhead, mudminnows, loaches, the
  weatherfish, lumpfish, snailfish, icefish and golomyanka. The ambushers (pike, muskellunge, snakehead, trahira,
  wels) burst high and cruise low.
- **Made-up fish score as their kin at the game's size:** the strange perch (to 2 m) bursts 4 where a perch bursts 3;
  Blackscale (to 1.5 m) 4 where the bowfin bursts 3.

### Fight styles (D141)

- **Each fish's style is Claude's, from what it knows of the real fish, not looked up.** The least obvious: roach,
  chub, ide and the small silver fish as jumpers (they flip at the surface but hardly fight); bluegill and
  pumpkinseed as head-shakers (they circle more than shake); lake trout, char and the whitefish as long runners;
  mangrove jack as a bottom-hugger (it dives for the snags, which is its fame).
- **The famous fighters** (`fighter: true`): the fish anglers know for it, from memory.
- **Guesses:** each style's tilt, the 1.5 s to answer a manoeuvre, its delay of 0.5-1.2 s. "Harder on a light
  line" became "−2 with no line equipped", since lines have no strength yet.

### Spawning (D149)

- **About 2 °C a step of the weather's scale** is Claude's reading of its words (cold 1-3, moderate 4-6, just right
  7-9, warm 10-12, hot 13-14). The water's floor is level 1, so a fish that spawns colder still (burbot, polar cod,
  icefish) spawns at the coldest water there is.
- **Where sources disagreed, one was picked;** each fish's `spawn.from` keeps the °C used: capelin 10-12.5 (out of
  2.8-13.7 by stock), channel catfish 18-27, pumpkinseed 16-18, rainbow trout 4-10, perch FishBase's own narrow
  7-8 (its records run 6-16), Arctic char an autumn record of 5-6.
- **A single threshold got 4 °C added** for the top of the window (roach, rudd, chub, wels, gudgeon, ide,
  weatherfish and others): their `from` shows the widened range.
- **The eel's** 20-24 °C is the Sargasso Sea's, put on the scale at 10-12. Not measured whether the game's water
  reaches it often.
- **Known only by their season** (`from: "season: ..."`, 25 fish, mostly tropical and rift): spring is warming
  water at 3-7, summer warming at 8-12, autumn cooling at 4-8, winter cooling at 1-3, the rains warming at 10-14.
- **No spawning at all** (12): the coelacanth and the stingray (live-bearers), the goliath tigerfish, the yellow lab
  cichlid, frontosa, the four-eyed fish, the mudskipper, the hillstream loach, peacock bass, mangrove jack, silver
  arowana, tiger shovelnose: all year round, by the rains, or no record.
- **Burbot, icefish and polar cod spawn up to 2,** wider than their sources (0.6 to 1.7 °C and colder), because the
  game's winter water averages 3 (D153).
- **Tripled in the tables while spawning** is a guess.

### Plants (D150)

- **From FishBase's own sentences:** every species' page searched for vegetation, weed, macrophytes, water plants,
  then cut by hand to the clear cases.
- **Left out:** the ruffe's `lives` (its page says it prefers water _without_ vegetation; it still spawns on weed),
  the bleak's and chub's spawning ("occasionally", "rarely"), the chub's `lives`, the brown trout, grayling,
  barramundi and archerfish (they keep under _overhanging_ bank plants), the lumpfish (sea-weed), the snow trout (it
  eats plants). **Added:** the stone loach, which "breeds among aquatic vegetation".
- **Which plants doesn't matter,** only whether a spot has any: real fish keep to weed beds, not to one species of
  plant. A marimo counts.
- **Twice as likely** is a guess. Most of the lake's spots have plants, so it mostly shifts the balance between
  weed fish and others there.
- **Watershield** (D229, the innkeeper's herb for the stew): *Brasenia schreberi*, picked from a lookup of edible
  plants that grow *in* still water (search summaries, not pages read in full; about 70% sure it is the best fit).
  It floats on rooted stems in ponds and lakes 0.5–3 m deep ([USFS](https://www.fs.usda.gov/wildflowers/plant-of-the-week/brasenia_schreberi.shtml));
  its young, jelly-coated shoots go into soup (West Lake water shield soup in Hangzhou, *junsai* in Japan;
  [NC State](https://plants.ces.ncsu.edu/plants/brasenia-schreberi)); IUCN Least Concern. Not native to Europe today.
  Weighed against it: watercress (a soup and stew herb, but of cold running water), water mint (a flavouring, on the
  margin rather than in the water), the water chestnut *Trapa natans* (invasive in the US, protected in parts of
  Europe) and arrowhead (tubers dug from the mud). Its weight at the still water (8) and value (4) are Claude's.

### Shoaling (D151, D154)

- **From FishBase:** bream, bleak, silver bream, barbel, nase, dace, minnow, gudgeon, vendace, whitefish, smelt,
  both graylings, yellow perch, black crappie, piranha, discus, frontosa, capelin, four-eyed fish, archerfish,
  peacock bass, silver carp, mangrove jack, pejerrey. **Roach and perch** from the owner's examples, though
  FishBase's pages don't say it in so many words.
- **From common knowledge, not a source** (FishBase says nothing either way): rudd, ruffe, crucian carp, common
  carp, Ferrstad carp, white sucker.
- **Alone:** ide, chub and asp, whose young shoal but adults don't; and, taken as keeping alone, central
  mudminnow, deepwater sculpin, mainland bullhead, stone loach, rock bass.
- **The scatter** (1.5 s, only the middle of a bolting fish counting as a tap) is a guess.

### Who eats whom (D152, D155)

- **Predators from FishBase's diet sentences** ("feed mainly on fishes", "piscivore", "voracious predator"), 44 of
  them, and **eight known fish-eaters whose pages are silent:** muskie and chain pickerel (pike's genus), brown
  trout, Wildlands perch, payara, goliath tigerfish, arapaima, goonch.
- **Left out,** eating a little fish among much else: bluegill, lenok, rainbow trout, capelin. **In,** since
  FishBase says the bigger ones eat mainly fish: perch, yellow perch, ide, chub.
- **The tank's numbers** (`rules/tank.json`: under half its length, 15% a day, up to 7 days, 3 days for a feeding)
  are guesses. A fish hides from one that could eat it by the same half (D203).
- **Big fish kept though the predator rule wouldn't make them today:** channel catfish, landlocked salmon, eel, sea
  lamprey, pejerrey (no predator mark); black crappie and silverside (they shoal). Left out as too small: Cassalan
  sleeper, Wildlands perch.

### Endangered fish (D140)

The status belongs to the species and many fish live at several spots, so the picks had to overlap exactly for every
spot to have two.

- **Confirmed** (web searches, secondary sources citing the Red List; the Red List's own pages didn't come up):
  European eel, critically endangered; lake sturgeon, endangered since 2022; huchen, endangered; Siberian taimen,
  vulnerable (an older source says critically endangered); European mudminnow, vulnerable. Common carp: sources
  disagree (vulnerable in one, least concern in another).
- **Not confirmed, from memory:** Mainland whitefish and Omul (searches found nothing); Golden dorado (threatened in
  parts of its range); the coelacanth (critically endangered).
- **Not threatened in our world, there only to fill a spot's second place:** Muskellunge, Grass carp, Frostfin
  (Arctic) char, Wildlands perch.
- **Really threatened but left out to keep two per spot:** the Sterlet and the Frostfin (Siberian) sturgeon; either
  would give the river mouth three or four.
- **The Mage Tower's first pool has only one** (Golden dorado): any second pick there would give another spot three.
- **Rift fish:** coelacanth, giant freshwater stingray (endangered in the sources found), golden mahseer
  (endangered in one source).

### Taste (D138)

- **The grades are Claude's reading of each fish's reputation at the table,** not a measured thing. Pike is plain
  (good meat, counted down for its bones); carp is plain for the mud.
- **The taste lines for real species are written from memory, not checked against a source.** The ones most worth
  a second look: barbel roe being poisonous, raw eel blood being poisonous, grayling smelling of thyme, smelt
  smelling of cucumber, the coelacanth making people ill, the icefish's colourless blood, a king dying of lampreys,
  chub as "cotton wool stuffed with needles".
- **High parasite risk:** the pikes and perches (pike, Cassalan pike, pickerel, muskellunge, perch, yellow perch,
  walleye, sauger, ruffe), burbot, roach, ide and dace, the snakehead, the weatherfish and the eel (for its blood),
  loosely after the real hosts of fish tapeworm and liver fluke. Every other freshwater fish is low; zander as low
  is a guess.

## People's names (D187)

The owner's lists in `docs/names/` (local only): for each of the dwarves, humans and orcs, 30 male and 30 female
first names and 100–135 surnames. The dwarves' names lean Scandinavian, the humans' Slavic, the orcs' Turkic and
Mongolic. The owner chose them with real people in mind: the surnames are very rare ones, with letters shuffled so
none matches a real one. The orcs are rare guests in town, from the far Wildlands (`docs/ideas.md`). Imported as
they are, in their order, into `content/names/` by `npm run names` (8.13): 30 first names per list, 100 dwarf, 134
human and 100 orc surnames.

## Faces (D187, D188)

All of 8.13's colours and shapes are Claude's, from memory, with no reference looked up; placeholders until CR-19.

- **Human skin** (`SKIN` in `src/engine/looks.js`): ten steps from porcelain to deep, picked by eye to span the real
  range evenly, not measured from any skin-tone scale. A guess at what reads at 64×64.
- **Orc skin:** four greens and three greys from fantasy convention; the seven brick colours are D188's list as
  Claude read it (brick red, orange-red, ochre, sandy yellow, clay brown, dark purple-brown, near-black engineering
  brick), each one hex value picked by eye.
- **Hair, eyes, clothes:** the usual natural hair colours with grey and white; eyes in strong colours since an eye is
  two pixels, the orcs' amber, red and yellow from fantasy convention; clothes in strong, distinct colours so the
  silhouette reads (D187). All guesses.
- **The shades** are worked out from each colour (`faceColours` in `src/scene/faces.js`): 84% for skin's shade, 72%
  for hair's (a lighter tone for near-black hair), the mouth a darker skin on light skin and a lighter one on dark.
  Picked by looking at the thirty-faces test bed.
- **The town's shares of strangers** (8 human, 1 dwarf, 1 orc, `TOWN_PEOPLES` in `src/engine/people.js`): a guess
  at "mostly human" (D188), until the world's numbers (`docs/ideas.md`) say otherwise.
- **The size the finished faces aim for** (CR-19): the owner's screenshot of *Papers, Please* on a Pixel 9 Pro
  (2026-11-23, downscaled to 960 wide, so give or take a pixel or two), measured by Claude. The phone version is about
  213 art pixels wide, each 6 device pixels. An entrant's face, skin only, is about 45×50 art pixels, the head with
  its hood about 60; an eye with lid and brow about 13 wide, its pupil one pixel; the passport photo about 40×48,
  with a face of about 20. So the 64×64 portrait has room for that look: what sets it apart is the drawing (eyes
  in dark bands, two or three flat tones per colour, a dark outline, big plain silhouettes), not the resolution.

## The setting: a fantasy Kashubia (the world sim, not built yet)

For `docs/ideas.md`, "The setting: a fantasy Kashubia". Researched by Claude in the owner's Claude Desktop chat of
2026-12-10; the folklore, with its own sources and a note on what is folk and what is literary, is in
[ideas/kashubian-lore.md](ideas/kashubian-lore.md). Its Kashubian spellings, and which creatures are folk belief
rather than a novelist's invention, are not yet checked by a native speaker.

### The City's castle: Oleśnica (2026-12-10)

The Ducal Castle in Oleśnica, Lower Silesia, the owner's hometown, the model for the City's castle. From Claude's
research in that chat; its links were not kept. Moderate.
- A Piast stronghold, mentioned before 1238; the castle first recorded in 1292.
- Rebuilt in Gothic brick under Duke Konrad I from the 1320s-30s.
- Turned Renaissance in 1542-1561 by the Poděbrady dukes, who added the east wing called the Widows' House.
- Best known for its Renaissance arcaded inner courtyard; a tall tower with views; town walls with the Wrocław Gate
  and shell bastions nearby.
- The moat and the rise it left: the owner's own memory (`docs/ideas.md`).

### Pomerania's trade (2026-12-10)

What Pomerania traded over roughly the last 500 years, for the City's trade. From Claude's research in that chat,
links not kept; general history, moderate.
- **Out through Gdańsk:** grain above all (rye and wheat floated down the rivers from noble estates), timber, tar, ash
  and potash, flax, linen and hemp, hides and furs, and amber, worked by the city's own guilds.
- **From Pomerania's own ports:** food (flour, bread, butter, cheese, honey, lard), malt and beer, boards, wool.
- **Coming in by sea:** salt and salted herring, spices, wine, English and Dutch cloth, metals (iron, copper, tin),
  sugar and southern fruit.
- **From the Kashubian lakes:** eel, pike and whitefish, traditionally smoked in a barrel.

### Real parallels for the frontier (2026-12-11)

The real history behind `docs/ideas.md`, "Frontier and Wildlands people" and "The last war with Ferrstad". Offered by
Claude from general knowledge in the owner's Claude Desktop chat of 2026-12-10/11, as things to react to; no links
kept, nothing looked up. General history, moderate; the Avars are the thinnest fit (their heartland was the
Carpathian Basin, and how far onto today's Polish lands they reached is uncertain).
- **The Wild Fields and the Cossacks:** the open steppe borderland of Poland-Lithuania, towards the Crimean Khanate.
  Serfs who fled there became Cossacks, and the Commonwealth feared exactly that drain: the model for the kingdom
  fearing temptation more than attack.
- **The Tatars and the Lipka Tatars:** the Crimean Tatars raided the Commonwealth for centuries; the Lipka Tatars
  settled in Lithuania and Poland from the 14th century and served the kings as light cavalry. The Mongol invasion of
  1241 (Legnica) is the older memory. Scythians, Sarmatians and Huns complete the list of steppe peoples once on
  today's Polish lands.
- **The Amber Road:** the old trade route from the Baltic coast to the Mediterranean, through today's Poland; the
  reason amber is what the Wild Folk want and work.
- **Steppe falconry:** hunting with birds of prey, a steppe tradition (the Kazakh and Kyrgyz eagle hunters are its
  best-known living form); behind the hawking-for-fish event. Ospreys are the fishing raptor of the Polish lakes.
- **Kagan and kyzył:** *kagan* (khagan) was the ruler's title among the Avars and the Turkic peoples, and Polish keeps
  the word; *kyzył* (qizil, kyzyl) is red in the Turkic languages.
- **The *zone rouge*:** land in north-eastern France closed off after the First World War, too wrecked and full of
  unexploded shells to resettle; the model for the ruined Sea Road.
- **Adolphus Murtry** (The Expanse, season 4): the owner's inspiration for the head tax collector, a character only.

## Travel (the world sim, not built yet)

### Caravan pace (2026-11-26)

Looked up for the dwarven caravan (`docs/ideas.md`, "The world sim, group by group"). Read from search summaries,
not the full pages; nothing from ORBIS or a study of medieval ox carts turned up.

- **A laden ox wagon, about 12-15 mi (19-24 km) a day, about 10 hours on the road:** the best-supported figure. The
  Oregon Trail's wagons averaged 10-15 mi a day (NPS, https://www.nps.gov/articles/000/traveling-emigrant-trails.htm
  and https://www.nps.gov/jeff/planyourvisit/overland-wagon.htm; History.com agrees). Britannica's 15-20 mi is the
  high outlier. Oxen walk at about 2 mph, about 1.5 mph averaged over a ten-hour day with rests (NPS California
  Trail journal, https://www.nps.gov/cali/learn/historyculture/upload/OJ-spring2015-oxen.pdf). Fairly sure.
- **Laden against light:** no source separates them. Since the ox's walk sets the pace, a light cart is likely
  hardly faster, only less strain. Claude's inference, not a sourced figure.
- **Horses and mules:** about 20 mi a day against the ox's 15, a mule team 25-30 on good ground; oxen move at a half
  to two-thirds of their speed but pull more and live on grass (heritage and popular sites, e.g.
  https://oregontrailcenter.org/mules-oxen). Low to moderate.
- **A Roman two-ox cart (plaustrum),** about 15-25 km a day (a popular article,
  https://imperiumromanum.pl/en/roman-geography/transport-and-travel-in-ancient-rome/). Low, but it agrees.
- **Pack goats** carry about 25% of their body weight (Wikipedia, https://en.wikipedia.org/wiki/Pack_goat; UConn
  says 25-30% for a fit goat) and walk about 12 mi a day, at most about 15 against a pack horse's 30
  (https://www.spokesman.com/stories/1995/oct/01/goats-take-naturally-to-life-on-trail). Moderate. A goat may pull
  about 1.5 times its weight in a cart (an uncited popular piece; low). **Nothing found on rams or sheep pulling
  carts:** the dwarves' rams will be a guess.
- **Weather and roads:** no figure found. Heavy rain could halt a wagon train for days, wagons sinking to the axles
  (sourcing unclear). Any slowdown for mud, snow or a good road will be Claude's or the owner's guess.
- **Rest days:** nothing found; trains stopped for weather, river crossings and repairs.

### Days of travel to the lake (D240, 2026-12-11)

`content/rules/homes.json`: **Claude's guesses, with nothing measured behind them,** until the owner's larger map
gives distances. The only figure used is the caravan's pace above (about 20 km a day), and the order follows the
setting (`docs/ideas.md`, "The town and the lands around it"): the City north-east on the coast, 4 days; Ferrstad
south of the lake, up a mountain road, 5; the Breadbasket to the west, 6; the forts at its far edge, 12; the
Wildlands beyond them, 20. The rings of farms are "a day's walk or less" (`docs/ideas.md`, "The villagers"): ring 1
by the lake counts as 0, the next two half a day, the outermost a day.

## The dwarves' food (8.44, D272, 2026-12-19)

Looked up for the caravan's stew lists and to give Ferrstad's dwarves a real-world grounding: three fact-finder
lookups (Sonnet), the Górale, late-medieval Alpine Switzerland, and food grown or kept underground. Marks: **S**
scholarly (a journal, the Historisches Lexikon der Schweiz, HLS), **E** encyclopedic (Wikipedia), **P** popular or
official page, **T** tourism. Some facts were read from search summaries only, said where so. The owner's picks
are in the content since 8.44 ("In the content", the end of this section).

### The Górale (Podhale, the Tatras)

- **The best source describes the 19th century, not earlier:** Walczak, "Góralska kuchnia", Zeszyty Wiejskie 2024
  (**S**), quoting eyewitnesses of 1858, 1901 and 1914:
  https://czasopisma.uni.lodz.pl/zwiej/article/download/23673/23692/56459. It warns that today's restaurant
  "highlander cuisine" differs a lot from what was eaten. Nothing found in detail before 1800.
- **The everyday food (S, Walczak):** soured milk, butter, buttermilk, sheep cheese; oat flour; potatoes ("grule",
  18th–19th century, no date found for Podhale); cabbage; sometimes swede, turnip, broad beans, pork fat, flax oil.
  Oats, potatoes and cabbage grown at home; maize (from Spisz), barley and rice bought. Meat rare, from the farm's own
  pigs, sheep or calves. Dishes: kluska (thick oat porridge cooked a day or two to save fuel, with browned butter and
  soured milk), bryja (oat crumbs in boiling water, a Lent dish), moskol (oat cakes baked in the ashes; potato moskol
  is later), Lenten noodles in a sour broth with dried mushrooms. Kwaśnica with meat is probably modern (P/T).
- **Cheese and whey were sold, not eaten at home** (S, Walczak): oscypek, bryndza and eggs fetched good prices.
  Żentyca (sheep whey) was drunk for strength and doesn't keep. Matlakowski (1901): highlanders made no cow cheese.
- **The shepherds' season (E, https://pl.wikipedia.org/wiki/Redyk):** up to the high pastures on St Adalbert's
  (23 April), down on St Michael's (29 September), earlier in a warm summer. Shepherding in the Tatras is presumed
  from the 14th century, Wallachian shepherds reaching Podhale late in it (P,
  https://www.etnozagroda.pl/gorale-podhalanscy/gospodarka-wiejska-na-podhalu). A shepherd tends about 100 sheep,
  each ewe giving a quarter to half a litre a milking, three milkings a day; the head shepherd (baca) is paid in
  cheese, owners get shares tallied on a stick (P, same page). Oscypek: salted curd in wooden moulds, brined a night
  or two, smoked under the hut's roof over conifer wood up to 14 days (E, https://en.wikipedia.org/wiki/Oscypek);
  made late April to early October; cheese in the Tatras first mentioned 1416, a first recipe 1748 (E). Bundz is
  fresh; bryndza is made from it, said to be kept in barrels under melted butter (P, unconfirmed). Redykołki, small
  decorated cheeses, were shepherds' pay and gifts brought down in autumn (T,
  https://visitmalopolska.pl/-/bacowskie-delikatesy-310).
- **Trade:** sold dairy, eggs, garlic (to Gdańsk), linen; bought maize, barley, rice; shepherds carried salt for the
  flock (P, etnozagroda). No source on the salt or grain trade before 1800.
- **Foraged:** mushrooms cooked and thickened with flour, dried mushrooms for Lent (S, Walczak); berries and autumn
  mushrooms (rydze, boletes) (T). Better sources not read: Köhler 2018 and Kustosz 2018 (S,
  https://journals.ur.edu.pl/ep/article/view/8127).
- **Drinks:** soured milk, buttermilk, żentyca. No source for mead, beer or spirits in Podhale; vodka is known in
  Poland from the 15th–16th century (P); śliwowica łącka is from Łącko, not Podhale (E).
- **Fish:** trout and grayling in the streams (T, undated); Walczak's diet has no fish. A minor item at most.

### Alpine Switzerland, about 1300–1550

- **Porridge and bread, not cheese, was everyday food** ("Mus und Brot"): grain the main food (chestnuts in the
  south), pulses, vegetables and dried fruit beside it; dairy did not dominate even where cattle were raised for the
  market (S, HLS "Ernährung", https://hls-dhs-dss.ch/de/articles/016224/). Millet as porridge; "Paschi", a mixed
  porridge grain of barley, lentils, peas, vetch and oats (S, snippet, https://hls-dhs-dss.ch/de/articles/013926/).
  Rye the Valais staple, baked in a shared oven a few times a year to save wood (E/P, snippet,
  https://www.vallesiana.ch/data/documents/RoggenanbauundRoggenbrotbacken.pdf).
- **Cattle and cheese for grain:** from the late Middle Ages the Alps turned to cattle, cheese and Ziger (S,
  https://hls-dhs-dss.ch/de/articles/013952); the inner cantons traded livestock and cheese for grain, wine and rice
  (S, https://hls-dhs-dss.ch/de/articles/007466/); Graubünden bought much of its grain (E, snippet).
- **Ziger came first:** a drained, herb-seasoned curd cheese, keeping longer and dearer than the soft cheeses; rennet
  ("fat") cheese from the 13th–14th century in places; hard cheese spread from the 15th century, its salted rind what
  let it travel; Engadin about 1530, from Italy (S, HLS "Käse", https://hls-dhs-dss.ch/de/articles/013951). Cheese,
  butter and Ziger paid as rent (1309, 1363; S). Butter the main cooking fat (S, "Ernährung"). Glarus Schabziger's
  rules of 1463 are the oldest sure record (E/P).
- **Meat** a feast-day food below the well-off; Basel's cathedral works spent 54% of its food money (grain aside) on
  meat in 1438, 27% on salted and dried sea fish (S, "Ernährung"). Air-dried beef (Bündnerfleisch: made in winter,
  dried 3–6 months at 12–18 °C) has **no medieval source**; the name is 20th century (E,
  https://en.wikipedia.org/wiki/B%C3%BCndnerfleisch).
- **Drinks:** wine, Most, spiced wine, mead and beer (Ekkehard IV, before 1025; S); beer brewed mostly in monasteries
  (S, https://hls-dhs-dss.ch/de/articles/013991). **Spirits are too late:** distilling regulated only after 1600 (S,
  https://hls-dhs-dss.ch/de/articles/013995/).
- **The mule trains (Säumerei):** farmers carrying in stages, station to station (Sust), each with their own pack
  animal, in a fixed rotation, a fee paying for the road; horses, mules, donkeys; more traffic in winter; commercial
  from the early 14th century (S, https://hls-dhs-dss.ch/de/articles/014053/). About 170 t a year over the Gotthard,
  1493–1503 (S, 007466). An ox sledge in winter carrying up to 600 kg, four times the summer load (P, snippet, not
  confirmed by the HLS, https://www.viastoria.ch/wp-content/uploads/2019/10/Schiedt_Langsamverkehr_2009.pdf). Cheese
  went south in barrels on mules over the Grimsel and Gries, 10–15 days, traded at Domodossola for wine, rice and oil
  (P/E, https://en.wikipedia.org/wiki/Sbrinz; the sources disagree whether that is late medieval or 17th century).
- **Fish** stood in for meat on fast days, but year-round mostly for monasteries and the well-off (S,
  https://hls-dhs-dss.ch/de/articles/013943).
- **Rock cellars:** cheese stores in rock crevices, and a water-cooled rock cellar at Braunwald, Glarus (S, HLS
  "Käse"). Raclette first mentioned 1574 (P).
- **Not found:** whey drinks, sausages, the salt trade, mule loads and day stages, mushrooms and wild plants.

### Food underground

- **Caves:** deep ones sit near the place's mean yearly temperature at 90–100% humidity, steadier away from the
  entrance (S, https://www.nps.gov/grba/learn/nature/airflow-and-cave-climate.htm,
  https://nckri.org/about-caves/cave-environment/). Root cellars aim at 0–2 °C and 90–95% (E,
  https://en.wikipedia.org/wiki/Root_cellar).
- **Mushrooms need no light;** they feed on their bed (E, https://en.wikipedia.org/wiki/Mushroom_farming). Button
  mushrooms in the Paris quarries at about 12 °C, on fermented horse manure under a thin layer of quarry dust, from
  about 1780 or the 19th century (accounts differ) (P, https://atlasobscura.com/articles/paris-catacomb-mushrooms;
  https://www.ars-grin.gov/npgs/pi_books/scans/7/pi007_042.pdf); oyster mushrooms on straw or sawdust, in old rail
  tunnels and mines today (P). Penn State Extension calls caves and old mines unreliable farms without much work (S,
  https://extension.psu.edu/basic-procedures-for-agaricus-mushroom-growing).
- **Forcing in the dark:** chicory roots grown outside, lifted, then sprouted pale in the dark (Belgium, 1850s; E,
  https://en.wikipedia.org/wiki/Witloof); rhubarb crowns forced in dark sheds, picked by candlelight, sweeter (E,
  https://en.wikipedia.org/wiki/Rhubarb).
- **Better for a cave:** Roquefort must ripen in the Combalou caves, a monopoly since 1411 (E,
  https://en.wikipedia.org/wiki/Roquefort); Gruyère wants 94–98% humidity at 13–14 °C, "close to a natural cave" (E);
  Kaltbach's sandstone cave ages Gruyère and Emmentaler at about 12.5 °C and 95% (modern, P); lager was cold-aged in
  caves in the Middle Ages (E, https://en.wikipedia.org/wiki/Lager); Champagne matures in chalk cellars (E).
  Sauerkraut keeps months at 15 °C or below (E). Potatoes, roots, cabbage and squash keep through winter in a
  cellar (squash 6–8 months); apples apart, for their ethylene (E).
- **Animals:** the Wieliczka salt mine's horses lived underground from the 16th century to 2002, about 60 in the
  18th (P, https://artsandculture.google.com/story/LQWBoGwI0OCwKg); what they and the miners ate, not found.
  Derinkuyu's underground city had stables, wine and oil presses, kitchens and air shafts (E,
  https://en.wikipedia.org/wiki/Derinkuyu_underground_city). Cave fish eaten only once on record: cave mollies at a
  yearly ceremony in Mexico (S, search summary, https://pmc.ncbi.nlm.nih.gov/articles/PMC4407882).

### In the content (8.44)

- **The caravan's lists** (`caravan` in `content/rules/pantry.json`) are the owner's picks of D272, nothing more:
  autumn's cave-aged goat cheese, smoked cheese, butter, fresh and dried mushrooms, smoked goat, mead and a little
  river fish; spring's dried mushrooms, aged cheese, dried and smoked goat and bimber. How often each comes (an item
  twice on a list) and how many a caravan brings are Claude's guesses.
- **The eight new ingredients' cooking times, grams and portions are Claude's guesses by analogy, not looked up:**
  goat cheese melts in a few minutes, like a soft cheese stirred in at the end; smoked cheese the same; butter and
  bimber dissolve (no grams), like lard and the spices; smoked goat as the smoked goose breast, a little longer;
  dried goat soaked an hour and simmered an hour, as jerky in a soup; dried river fish soaked four hours, as dried
  stockfish is soaked for days, cut down for the game; mead dissolves as honey does. Kinds: goat cheese, smoked goat,
  dried goat and the river fish are protein (as the smoked goose breast); smoked cheese and butter flavour (the
  `smoked` kind, as lard); mead `sweet`; bimber a `spice`.

## The villagers (the world sim, not built yet)

### The farms around the town (2026-11-28)

Looked up for the villagers (`docs/ideas.md`, "The world sim, group by group"). Read partly from search summaries;
several figures asked for turned up nowhere and are marked missing rather than guessed.

- **Land use by distance (von Thünen):** inner to outer, market gardens, fruit and dairy (perishable); timber and
  firewood (heavy to haul); grain (light, keeps); livestock (walks to market) (https://en.wikipedia.org/wiki/Von_Th%C3%BCnen_model).
  High, but it is a theory of transport costs on a flat plain with one market, not a record of village layout.
- **A late-medieval German village:** farmsteads at the centre with their own gardens; arable and meadow around them
  in the three-field rotation; commons (wood, pasture) outermost
  (https://germanhistorydocs.org/en/from-the-reformations-to-the-thirty-years-war-1500-1648/functional-model-of-the-late-medieval-village).
  Moderate. The Angerdorf form has a common green at the centre, often with a pond (https://en.wikipedia.org/wiki/Angerdorf).
- **Three fields:** autumn grain (winter wheat or rye), spring crops (oats, barley, peas, beans), fallow, rotating
  yearly; the fallow grazed and manured. Oats were mostly horse feed (https://en.wikipedia.org/wiki/Three-field_system). High.
- **Against the owner's sketch** (Claude's inference where no source said): ducks and geese belong by the water;
  chickens belong at every farmstead, not a ring of their own; sheep suit dry commons and fallow; rye was probably
  the commoner bread grain (unverified); woodland is missing from the sketch, though both models have it.
  Hay meadows on wet ground by water: plausible, unsourced.
- **Potatoes:** in Europe from the late 16th century, a field crop only after about 1750, widespread in central
  Europe after 1815 (https://en.wikipedia.org/wiki/Potato). High. Fine for the fantasy, just late.
- **Households:** no average size found. Farmhands and maids lived in as part of the household; in the west families
  were mostly nuclear, with young people in service for years before a late marriage; east of the Hajnal line, early
  marriage and extended households (https://en.wikipedia.org/wiki/Hajnal_line; disputed). Moderate. About a third
  of children died before five in 1800s Germany (via Statista/Gapminder). Moderate.
- **Harvests:** grain returned low single digits per seed sown; Battle Abbey, late 14th century: wheat 4.3, barley
  4.0, oats 2.9 (https://en.wikipedia.org/wiki/Open-field_system). Moderate. Cold springs and wet summers or harvest
  times caused the failures (Pfister; the early 1770s,
  https://www.environmentandsociety.org/mml/social-vulnerability-climate-little-ice-age-example-central-europe-early-1770s;
  the wet summer of 1315). High. How often harvests failed: not found. Late frost, hail, drought: plausible, unsourced.
- **Putting food by:** stock that couldn't be wintered was slaughtered in late autumn and smoked, dried or salted;
  fish were salted, dried or smoked until the 19th century (https://en.wikipedia.org/wiki/Salted_fish). Moderate.
  Salt: a modern figure only, 10-30 kg per 100 kg of herring. Brined barrel herring keeps up to a year (low).
  Sauerkraut, salted cabbage in earthen vessels, is ancient (https://en.wikipedia.org/wiki/Sauerkraut).
- **Glass jars:** sealed-jar preserving dates from Appert, 1809-10; the Mason jar from 1858. Before that: crocks,
  barrels, casks. High. So the dwarves' jars are a dwarven advance, not a common thing.
- **The farm year** (an Italian calendar of about 1305, and English ones; no German one found): spring sowing in
  March, sheep shearing April, hay June-July, grain harvest July-September, ploughing and autumn sowing
  September-November, pigs to the acorns in November, slaughter November-December. Moderate.

### NPC personality (2026-11-28)

Looked up for the villagers' adjectives (`docs/ideas.md`, "The families, answered"). Several game wikis would not
load, so the Crusader Kings and Sims facts rest on guides and forums.

- **Saucier's Big Five Mini-Markers (1994): exactly 40 adjectives, 8 per factor** (Saucier's scoring page,
  https://pages.uoregon.edu/gsaucier/gsau41.pdf). High. Positive pole, then negative:
  - Extraversion: talkative, extroverted, bold, energetic / shy, quiet, bashful, withdrawn.
  - Agreeableness: sympathetic, warm, kind, cooperative / cold, unsympathetic, rude, harsh.
  - Conscientiousness: organized, efficient, systematic, practical / disorganized, sloppy, inefficient, careless.
  - Emotional stability: unenvious, relaxed / moody, jealous, temperamental, envious, touchy, fretful.
  - Intellect: creative, imaginative, philosophical, intellectual, complex, deep / uncreative, unintellectual.

  Office and psychology words, and nothing on courage, honesty or greed (the researcher's reading).
- **Goldberg's 100 unipolar markers (1992)** add village words: generous, selfish, trustful, distrustful, daring,
  timid, helpful (list via https://psywww.com/intropsych/ch11-personality/big-five.html). Moderate.
- **HEXACO** adds a sixth factor, honesty-humility: sincerity, fairness, greed avoidance, modesty
  (https://hexaco.org/scaledescriptions). High. The nearest thing to sharers and hoarders.
- **Crusader Kings III:** about 35 personality traits, mostly in opposite pairs (brave/craven, generous/greedy);
  characters tend to have no more than 3, "so that you can at a quick glance tell who they are" (a developer diary,
  quoted at https://segmentnext.com/crusader-kings-3-characters-and-personalities/). Moderate. Opinion: about +10
  toward someone with the same trait, -10 toward the opposite (guides; low-moderate, unchecked against the game
  files).
- **RimWorld:** adults have 1-3 traits; about 73 in all, some as spectrums (industrious … slothful) of which a pawn
  holds one step; conflicting traits are never rolled together; fixed in adulthood
  (https://www.rimworldwiki.com/wiki/Trait). High.
- **Dwarf Fortress:** 50 facets scored 0-100, most in a neutral middle that isn't shown; a grudge forms when one
  creature is above 60 and another below 40 on the same facet; memories can shift facets over time
  (https://dwarffortresswiki.org/index.php/Facet). High. About 30 values (beliefs) besides: moderate.
- **The Sims:** opposite traits exclude each other; how many an adult has, the sources disagree. Low.

## The stew's cooking times (8.32, D255)

For `docs/ideas.md`, "The stew as the world sim's end result" (2026-12-13). Typical home-cooking times in real
minutes, Claude's research from common cookery references, taking the middle where they differ; not checked by the
owner. Moderate: cooking times vary with cut size and heat, but the order (grated carrot fast, goat slow) is sure.
Portions: a bowl of thick stew taken as about 350 g; a freshwater fish's edible flesh as 40-50% of its weight.

**In the game** (`content/rules/pantry.json`): each number here, ×6 on the game clock (`timeScale`, the owner's
answer of 2026-12-16). Where a row gives a range or "+", the game takes: sauerkraut 240, bay leaf, peppercorns and
allspice potent at 45, 30 and 45 and gone at 480 (a day or two ×6), dill and chives 0 and 10, smoked bacon and
sausage 240, onion and potato as the base's row. **Delivery sizes** (how many bowls one guest's item makes) are
Claude's guesses from a typical household amount over the portion here: a cabbage 25, a sack of potatoes 30, a bird
10 (a goose 20), a joint of lamb or goat 12, a dozen eggs 10, a bunch of herbs 10, a bag of groats or dried pulses
15, a twist of spice 10 (salt 30), a fish by its weight. Claude's guess, unchecked.

### Columns

- **Prep:** done before it goes into the pot (peel, grate, brown, soak). Happens off the pot: in the game it's the
  delay between a guest arriving and the ingredient being in.
- **To potency:** simmering until it's done and has given its taste to the pot. Before this: edible, not counted.
- **Falls apart after:** roughly when it starts to break down into the broth (the taper). In a perpetual pot this is
  where it stops being "an ingredient" and becomes the base: a natural end to its buff.
- **Portion:** a typical amount in one bowl (a bowl of thick stew ~350 g), for working out how many portions a
  delivery lasts.

### Base (always there, the innkeeper's own)

| Ingredient | Prep | To potency | Falls apart after | Portion |
|---|---|---|---|---|
| Onion, chopped, fried | 10 | 20 | 60 (melts into the base) | 30 g |
| Potato, cubed | 10 | 20 | 45-60 (thickens the pot) | 100 g |
| Water / broth | 0 | 0 | never | - |

### Vegetables (come with guests, by season)

| Ingredient | Prep | To potency | Falls apart after | Portion | Notes |
|---|---|---|---|---|---|
| Carrot, grated | 10 | 10 | 40 | 40 g | the photo's orange; grated cooks fast |
| Carrot, chunks | 5 | 25 | 90 | 40 g | |
| White cabbage, shredded | 10 | 30 | 90 | 60 g | the photo's pale shreds |
| Sauerkraut | 5 (rinse) | 45 | 180+ | 60 g | winter staple, keeps for months; gets better with time |
| Beetroot | 10 | 45 | 120 | 50 g | turns the pot red: a visible change |
| Turnip / swede | 10 | 25 | 75 | 50 g | |
| Parsnip / parsley root | 5 | 20 | 60 | 30 g | |
| Celeriac | 10 | 25 | 75 | 30 g | |
| Leek | 5 | 15 | 45 | 20 g | |
| Garlic | 5 | 10 | 60 | 5 g | |
| Fresh mushrooms | 10 | 15 | 60 | 40 g | dwarves; autumn |
| Dried mushrooms | 30 (soak) | 30 | 120+ | 5 g | dwarves; keep all year |
| Dried peas | 480 (soak overnight) | 60 | 120 (to mush, thickens) | 30 g | |
| Dried beans | 600 (soak) | 90 | 180 | 40 g | |
| Pearl barley (kasza) | 0 | 45 | 120 (thickens a lot) | 30 g | |
| Buckwheat groats | 0 | 15 | 40 | 30 g | |
| Dill, fresh | 2 | 0 (stir in) | 10 | 3 g | gone almost at once: the fastest taper |
| Sorrel, fresh leaves* | 5 | 5-10 | 15 (wilts to olive mush at once) | 20 g | spring greens; the game takes 8 to potency |
| Chives* | 2 | 0 (stir in) | 10 (loses colour and bite) | 3 g | as dill |
| Nettle, young leaves* | 6 (gloves, wash) | 3-5 | 10 | 18 g | |
| Kohlrabi, diced* | 6 | 15-20 | 50 | 50 g | Claude's estimate: no source found |
| Green peas, fresh* | 5 (shell) | 5-8 | 40 | 35 g | |
| Millet groats* | 3 (rinse, scald) | 15-20 | 35 (thickens) | 25 g | |
| Rice* | 2 (rinse) | 15-18 | 40 | 22 g | |
| Prunes* | 3 (halve, pit) | 15-20 | 50 (jammy) | 25 g | as in *bigos*: added late, 15 min; 1-2 h if simmered with the whole pot |

### Meat (sparse, rk: people do put some in)

| Ingredient | Prep | To potency | Falls apart after | Portion | Notes |
|---|---|---|---|---|---|
| Chicken / fowl pieces, browned | 15 | 45 | 120 | 80 g | villagers |
| Old hen (boiling fowl) | 15 | 150 | 240 | 80 g | the honest village bird |
| Lamb / mutton, browned | 15 | 120 | 240 | 80 g | shepherds |
| Goat, browned | 15 | 150 | 270 | 80 g | dwarves; tougher than lamb |
| Smoked bacon / sausage | 5 | 15 | 240 (just keeps giving) | 20 g | travels well |
| Eggs, hard-boiled, added | 12 | 0 | 60 | 1 egg | villagers |
| Duck pieces, browned* | 12 | 90-120 | 135 | 90 g | duck legs braise in about 90 min |
| Goose pieces, browned* | 15 | 120-180 | 180 | 90 g | 2-4 h on the stove; a young bird less |
| Smoked goose breast* | 3 (slice) | 10-20 (only warmed through) | 60 (dry and stringy after) | 40 g | already cured |
| Salted herring* | 720 (soak 12-24 h, the water changed) | 5-10 | 30 (flakes; best added last) | 50 g | the soak is sure (several sources); its time in a hot stew is Claude's estimate |
| Ham bone* (the innkeeper's wife) | 5 (rinse) | 60-90 | 150 (the meat slips off) | 35 g picked meat | |
| Lard, a spoon* (the innkeeper's wife) | 0 | 1-2 (melts) | 120 in the game (it never falls apart; it melts into the base) | 6 g | |

### Fish (the player's: almost all the protein)

Fish in the photo's shape: **fish balls** (pulpety rybne), browned first. The time depends on how the fish is
cooked, not much on the species; group the game's fish by how they're used.

| How it goes in | Prep | To potency | Falls apart after | Notes |
|---|---|---|---|---|
| Fish balls, browned (most fish) | 30 (fillet, mince, roll, brown) | 15 | 60 | the photo's balls; bony fish (roach, bream) are minced, which takes the bones out |
| Firm chunks (pike, zander, catfish, sturgeon, eel, burbot) | 15 | 15 | 45 | firm, white flesh holds |
| Fatty chunks (salmon, trout, eel) | 10 | 10 | 30 | flakes fast |
| Small fish whole / heads and frames (bleak, gudgeon, ruffe) | 5 | 40 (stock) | 90 | becomes the broth's taste, not lumps: base, not bowl |
| Salted / dried fish | 720 (soak) | 20 | 60 | preserves from the villagers (ideas.md) |

**Portions from a fish's weight:** the game already gives every caught fish a weight. Edible flesh is about 40-50%
of a whole freshwater fish; a bowl's fish portion is about 100-150 g. So **portions ≈ 3 × weight in kg** (a 1 kg
perch feeds 3 bowls, a 10 kg catfish 30). Small fish go to the stock instead (see above).

### Spices (Wildlands folk: light to carry)

| Spice | Prep | To potency | Falls apart after | Portion | Notes |
|---|---|---|---|---|---|
| Bay leaf, whole | 0 | 30-60 | keeps giving for hours; bitter if left very long | 1 leaf ≈ 8-10 bowls | |
| Black peppercorns, whole | 0 | 30 | hours | 10 corns ≈ 10 bowls | |
| Allspice (ziele angielskie), whole | 0 | 30-60 | hours | 4 berries ≈ 10 bowls | |

| Sea salt* | 0 | 1-2 (dissolves) | never: 480 in the game, as the spices | 2-3 g | |
| Dried herbs* (thyme, lovage, savory) | 1 (crumble) | 15-30 | 75 (the taste flattens after 60-90) | under 1 g | |
| Marjoram, dried* (the innkeeper's wife) | 1 (rub) | 10-15 | 50 (fades after 45-60) | a pinch | |
| Honey, a spoon* | 0 | 1 | never: 240 in the game | 4 g | |

Items marked * were researched for 8.32 (2026-12-16) from the search results below, not the full pages; most of
their numbers are Claude's estimates from common cookery knowledge, and only the sorrel, prunes, herring soak, goose
and duck, and millet times are backed by a source. Low to moderate.

Spices last by **time**, not portions: a handful flavours the whole pot for a day or two. A fit for "lasts N
portions" is to give them a large N.

### The inn jobs' finds (8.37, D258)

What the swineherd's pigs give back and what the orc forages, added for the inn jobs. Claude's estimates from common
cookery knowledge (a pork shoulder stew, jugged hare, bilberries stirred into a sauce, rosehips simmered soft), not
looked up and not checked by the owner. Low: the order (berries fast, hare slow) is sure, the minutes are not.

| Ingredient | Prep | To potency | Falls apart after | Portion | Notes |
|---|---|---|---|---|---|
| Pork, shoulder in chunks, browned | 15 | 90 (tender in 1-2 h) | 210 (shreds after 3-4 h) | 80 g | "a little pork": 4 bowls a delivery, in the game |
| Hare, jointed, browned | 20 | 150 (jugged hare 2.5-3 h) | 240 | 70 g | 6 bowls; `weight` 1, so one forage find in eleven in autumn and one in six in winter |
| Bilberries, a handful | 2 (pick over) | 5 (they burst) | 20 (dissolve into the broth) | 15 g | |
| Rosehips, halved and seeded | 10 | 25 (soften) | 60 | 10 g | the winter forage, with the hare |

### Sources

- Dummies, "Soup making basics": https://www.dummies.com/article/soup-making-basics-145472
- Tasting Table, individual cook times for vegetable soups: https://www.tastingtable.com/1165352/its-essential-to-consider-individual-cook-times-for-vegetable-heavy-soups
- America's Test Kitchen, phases of cooking vegetables: https://www.americastestkitchen.com/lessons/articles/2249-the-phases-of-cooking-vegetables?classId=1552
- America's Test Kitchen, fish stew: https://www.americastestkitchen.com/recipes/879-fish-stew
- SBS Food, which seafood holds up in soups and stews: https://www.sbs.com.au/food/article/what-seafood-holds-up-the-best-in-braises-soups-and-stews/tqgtjpj84
- MasterClass, lamb stew: https://www.masterclass.com/articles/lamb-stew
- Goat stew cooking times: https://eathealthy365.com/cooking-times-for-a-goat-stew-recipe/
- Cook's Illustrated, bay leaf: https://www.americastestkitchen.com/cooksillustrated/how-tos/6501-best-bang-for-your-bay-leaf
- Kotanyi, timing spices: https://www.kotanyi.com/en/blog/the-perfect-timing
- Sorrel soup (sorrel 5-15 min): https://blogs.transparent.com/polish/polish-sorrel-soup-zupa-szczawiowa/ and https://winiary.pl/przepisy/zupa-szczawiowa-ze-swiezego-szczawiu-zwz
- Bigos with prunes (15 min late, 1-2 h with the pot): https://smaker.pl/przepisy-dania-glowne/przepis-tradycyjny-polski-bigos,1943815,smaker.html and https://wiescirolnicze.pl/dla-domu/domowy-bigos
- Salted herring's soak: https://livestrong.com/article/463268-how-to-cook-salty-herring-fish-that-is-sold-with-salt and https://food52.com/hotline/5760-does-anyone-have-a-recipe-for-schmaltz-herring
- Duck and goose legs braised: https://honest-food.net/braised-duck-recipe-german and https://honest-food.net/?p=10857
- Millet groats: https://go4taste.pl/blog/jak-gotowac-kasza-jaglana/

## The harvest (8.35, D259)

What each ring of farms likes and hates in the weather, for the rules in `content/rules/harvest.json`. Claude's, from
general farming knowledge; the pages below were named from memory as where each fact is told, **not re-read for this
task**, so each pick says how sure it is. The thresholds themselves are not from any source: each sits about where one
year in five passes it on the game's weather hexflower (measured over 3000 game years, `docs/history.md`, 8.35).

- **Vegetables need steady water; drought costs the most** (ring 1, a dry summer -2, a wet one +1): cabbage, carrots
  and beetroot fail to size up in a dry summer, and the old gardens by the lake were watered by hand at best. High.
  (General; https://en.wikipedia.org/wiki/Drought#Effects_on_agriculture.)
- **Orchards fear a cold spring** (ring 1, -1): a late frost at blossom kills the year's fruit (plums for the prunes,
  apples). High on the fact; the game has no frost, so a cold spring's average temperature stands in for it: low on
  that stand-in. (https://en.wikipedia.org/wiki/Frost#Effect_on_plants.)
- **Potatoes hate a very wet summer** (ring 2, -2): late blight (*Phytophthora infestans*) spreads in warm, wet
  weather; the wet summers of the 1840s brought the potato famines. High. A dry summer gives small tubers (-1):
  moderate. (https://en.wikipedia.org/wiki/Phytophthora_infestans, https://en.wikipedia.org/wiki/Great_Famine_(Ireland).)
- **Chickens, ducks and geese** (ring 2) are left out: weather touches them least. Claude's call.
- **Pasture likes rain** (ring 3, a wet spring +1, a wet summer +1, drought -2): grass grows with water, and a dry
  summer browns it, so the flocks are kept close and slaughtered early. High on grass; that a very wet year rots
  sheep's feet and brings liver fluke is left out (moderate, and it would make ring 3 a see-saw). (General.)
- **Rye and oats hate a wet late summer** (ring 4, -2): rain at harvest lays the grain flat (lodging) and makes it
  sprout in the ear; a dry, sunny harvest (+1) brings it in sound. High, and the record agrees: wet summers and
  harvest times caused the failures (this file, "The farms around the town": Pfister, 1315).
  (https://en.wikipedia.org/wiki/Lodging_(agriculture), https://en.wikipedia.org/wiki/Pre-harvest_sprouting.)
  Oats want moisture early, so a dry summer -1: moderate. Ergot in rye after a cool, wet flowering is left out (it
  would want a June tally of its own).
- **When:** the grain harvest ran July to September (this file, "The farm year"); the game's summer is June to
  August (D85: the year starts on 1 March), so the grading day, summer's 22nd, is about 10 August, and the late-summer
  tally, days 15 to 21, about late July to early August. Moderate.

## Smaller numbers and their reasons

- **The dice's timing** (`ROLL_MS` 700, `HOLD_MS` 550, `FADE_MS` 200 in `src/scene/dice.js`, D99): first guesses,
  so the catch flies about 1.45 s after the strike; never tuned in play. **The fish's die** is four steps round
  `#31899F` with pale numbers, because dark ink didn't read on teal.
- **Slot icons stay 32 px at 1080p** while the text grows by 1.25 (`fit` in `src/main.js`, D119, D121): 40 px would
  smear and 64 would make the bucket very tall; with more device pixels they grow to the nearest sharp size.
- **The time words** follow the scene's light: Dawn (5-7) and Sunset (18-20) are centred on its warm glow at 06:00
  and 19:00; Night 22-5, Morning 7-11, Noon 11-13, Afternoon 13-18, Evening 20-22.
- **The Heavyweight heavy weights are a trinket** (D137), not a slot of their own: weights go on the line, and the
  line slot holds the line.
- **A released fish rejoins the pool with `tries: 0`** (`letGo` in `src/engine/barter.js`): the catch record's
  "most tries" (R3.6) counts escapes, not releases.
- **A Tiny fish forgets its kind on the hook** ("You put Tiny Roach on the hook", later "has eaten Small fish") and,
  taken off, goes to the bags, not the bucket. Its +2 Fish Find is the placeholder bait value; its real pull is
  the predators that like small-fish bait (D101).
- **Goblin gear's numbers** (8.18, `content/items/goblin-*.json`): Claude's, not tested in play. The fixed effects
  are kept to the size of the rods and trinkets they sit beside (+1 or +2 Fishing Skill on the rare and epic pieces,
  as the dwarven steel rod; +4 cast scatter, as the ash rod). Each piece rolls a different mix, so that two pieces
  rarely share effects; the better tables' pieces go off on more good faces (the thunder rod stuns on 18-20, the
  masterwork rod on 17-20) and have a fixed bonus besides. Anything bad sits on a 1 only (the owner's "backfires
  rarely", D193). The meter jumps (25, 30) are a quarter of the meter or so.
- **The bird's orders** (8.18, 8.22): 3, then 5, then 8 of each are the owner's (8.22); staying at 8 after that is
  Claude's, a guess at as much as a year's fishing can be asked to find. It first comes after the first epic fish
  (the owner's, 8.22), in place of 8.18's level 4.
- **The Guild and the sewers** (8.20, D198): the d4 of days he waits, the d6 of nights before he is back, the hour
  under the sack, twice a year on a random day of each half and the 20 ratfish are the owner's. The rest is
  Claude's, untested in play: half-years are the calendar's (spring and summer, autumn and winter) so "each half"
  has one meaning; the sewers' stuff threshold of 60 (the lake's 20) is "far more white items" read as about three
  times as many, from the four white things the Alchemist's offers ask for most (`content/vendors/alchemist.json`);
  the treasure threshold of 3 (the lake's 5) keeps the trip about the white items. **The Sewer ratfish** is made up,
  a bullhead in sewer browns: its weight, spawning and swimming numbers are the brown bullhead's (_Ameiurus
  nebulosus_), a catfish that puts up with warm, muddy, stale water (from memory, not looked up); it is common and easy (difficulty -1) so twenty
  of them are a night's work, and the sewers' pool is mostly ratfish (100) with a few bullheads (20) and eels (6).
- **The three ways to the swamp** (8.30, D231), all Claude's, untested in play. The owner asked only that the Grandma,
  at the inn every day, shouldn't win nearly every game. **Her wait,** 2d6 + 2 days (4 to 14, about 9) from meeting
  her: the swamp used to be noticed after 15 casts, a few hours' fishing, so the Grandma's way is a week or two of
  play, long enough for the other two to come first now and then. **The drunk in the evening only** (the owner's
  "evenings"): the two hours after sunset's hour, which a player reaches at the inn only by walking in then, since
  nightfall's "Go straight to the inn" comes at night. **Blackscale at night only, weight 1** at the still water
  (beside the junk collector's 1 and the frog's 1 at the lake): the meter fills about once in a day of casts (D202),
  so at the still water by night he comes on a fraction of the fills, and the still water itself is known only from
  day 4 (D229). **The bog at weight 2** in the swamp's draw (the junk collector's 1), so it is the likelier draw at
  the swamp's next fill once the drunk has told his tale: "after fishing there a while". **Blackscale himself** is
  made up: his weight is the bowfin's formula (_Amia calva_, an old, dark, air-breathing fish of swamps), the shape
  and icon borrowed with it until his own art; 110–150 cm (bigger than any bowfin, as "a big one" and a legend),
  difficulty 12 (a hard fish's, so his XP, difficulty + 1, is among the most a catch gives), a bottom-hugger
  (D141), +3 Fishing Skill in the stew (the bowfin's +2 and one for the legend), poor taste.

## The elven valley's signs (2026-12-13)

For `docs/ideas.md`, "What's left of the elven valley".
- **Lightning spares the linden:** a Slavic folk belief, from Claude's memory, not checked: the linden was sacred
  and said never to be struck, so people sheltered under it in storms. A web search (2026-12-14) turned up pages on
  it (English Wikipedia, "Lime tree in culture"; National Geographic Polska on the Slavic thunder god) that weren't
  opened. Low until read.
- **Sunken bells:** [ideas/kashubian-lore.md](ideas/kashubian-lore.md), section 2 (Wineta and the inland versions),
  with its sources.

## Kitchen tools as the inn's upgrades (2026-12-20, not built yet)

A first research pass (a fact-finder agent, 2026-12-20) for the owner's idea of tools handed to the inn that shorten
the stew's prep (`DEV_PLAN.md`, "To refine"). The cutoff is the 18th century: no electricity, but the dwarves are
crafty, so a device that existed late or barely is a **dwarven stretch** (S). **How sure:** low overall. Only three
items were checked against a source; the other dates are background knowledge, and **every speed-up is a guess**.

**Checked:**
- **Roasting jacks:** clockwork jacks by the 1580s, the smoke jack drawn in 1607 and 1680, the bottle jack late in the
  1700s ([Wikipedia, "Roasting jack"](https://en.wikipedia.org/wiki/Roasting_jack);
  [Researching Food History, "Smoke jacks"](https://researchingfoodhistory.blogspot.com/2019/01/smoke-jacks.html);
  not read: Schinto, "The Clockwork Roasting Jack", *Gastronomica* 2004).
- **The cabbage plane (Krauthobel):** a board with two blades, some cranked; the museum pieces found are dated
  1890–1970 only ([museum-digital Brandenburg](https://brandenburg.museum-digital.de/pdf/object/97342.pdf?lang=en)), so
  an earlier one is a guess.
- **The pepper mill** is 19th-century (Peugeot, 1842 or 1874 by source,
  [Peugeot Saveurs](https://uk.peugeot-saveurs.com/en/inspiration/history)); before that, the mortar. Coffee mills were
  about in the 1700s.

**Unchecked, by the stew's prep they would touch** (speed-ups all guesses):
- **Cutting:** a forged steel knife set (medieval; all roots and greens, about −15%); cleaver and boning knife
  (butchering 15 → 10 min; unlocks butchering for sausages and hams); a chopping block; a two-handled rocking chopper
  (herbs, garlic, sorrel, nettle 2 → 1 min); the cabbage plane (cabbage 10 → 4 min, also kohlrabi and turnip; bulk
  sauerkraut).
- **Grating and grinding:** a tin or iron grater (pierced tin perhaps 1500s+; roots about −30%); a brass or bronze
  mortar (Roman onwards; spices, garlic, herbs; spice mixes, herb salt); a stone mortar (the same, slower); a hand
  quern (grain to flour for dumplings, a thickener); a spice mill (S); a crank meat mincer (**S, pure invention**:
  nothing found before about 1800; pork, goose, hare 15 → 8 min, sausage meat).
- **Preserving (gathering options):** a sausage stuffer (horn funnels old, screw pistons perhaps 1700s); a screw
  press (antiquity; cheese, juice, fruit syrups); a cabbage barrel and stamper (sauerkraut, pickled cucumbers and
  beets); stoneware crocks (pickling, jarring); a salting tub and brine barrel (salting; with running water, the
  herring's desalting 720 → about 480 min); a smoke hood or smokehouse (smoking ham, sausage, fish, bacon); drying
  racks (mushrooms, herbs, fish); a bread oven (baking, drying with the waning heat).
- **Fire:** a cranked spit and a clockwork jack (S; a roast at the gathering, no prep change); a hearth crane and pot
  hooks; a cast-iron pot (S; the Dutch oven about 1700; soaked beans and peas cook faster); a closed iron stove (S;
  tiled and iron-plate stoves in the German and Baltic lands from about the 1500s).
- **Soaking** has no tool that shortens it, beyond warm water and a little lye or ash (unchecked).
- **Not kitchen:** glass or oiled-linen windows, benches and long tables (more at the gathering), a proper flue, a
  sign and a lantern for the road, a stable and hay loft, a water barrel and a well sweep, scales and tally sticks
  for fair pooling at the gathering.
- **Against the lore:** a cellar or cold store (the inn has no cellar, `docs/ideas.md`, "The town and the lands around
  it").

**Leads not followed yet** (for Polish tavern inventories, *inwentarz karczmy*): *Kwartalnik Historii Kultury
Materialnej*'s 17th–18th-century inventories
([2829](https://journals.iaepan.pl/khkm/article/download/2829/2791),
[982](https://journals.iaepan.pl/khkm/article/download/982/2259/4686)); a Radom karczma's glass
([Łódź](https://czasopisma.uni.lodz.pl/archaeo/article/download/15573/16840/41137)); town catering, karczma to gospoda
([Łódź](https://czasopisma.uni.lodz.pl/tourism/article/download/10086/9781/26385)). A second pass could check the
Kashubian Ethnographic Park in Wdzydze's collections for Polish and Baltic dates.

**Second pass (2026-12-20): tavern inventories and fish preservation.** No karczma inventory was found. Of the
leads, the two KHKM papers were read in full but are about noble houses, not taverns; the two Łódź papers couldn't be
read (a logo; a scan with no text). The manor-house objects, as the nearest thing (Główka, "Szlachcic w domu", 238
noble inventories of the Zakroczym land, Mazovia, 1677–1795, [KHKM 69(3), 2021](https://journals.iaepan.pl/khkm/article/download/2829/2791);
Kicińska, [KHKM 65(4), 2017](https://journals.iaepan.pl/khkm/article/download/982/2259/4686): everyday vessels were
pewter, copper and iron):
- a roasting spit (*rożen*, 1722, among a widow's tools with grain bins, a trough, axes, augers, sickles);
- the *fajerka*, a table brazier keeping dishes warm (silver, brass, iron, tin plate; 1677–1785);
- pewter plates and platters (about ten of each a house), pewter tankards and glass ones with pewter lids, pewter
  and copper flasks up to 4 *garniec*, jugs; glazed and plain pots (16 and 7 in one house, 1785); clay and wooden
  bowls for the servants;
- a pine sideboard, a cupboard of flasks and jars, an iron-bound chest, a spice casket (*szkatuła do korzeni*, 1746);
  benches, stools, tables of pine, oak and ash; candlesticks; a plain stove; laundry kettles, tubs, a mangle, brass
  irons (1791);
- forks were a novelty; faience first appears there in 1764; Gdańsk goods (linen, chests, plates) named again and
  again.
Not found anywhere: a brewing kettle, a mash tun, a malt kiln, the bar (*szynkwas*), stable gear. From search
summaries only (not read): the *karczma szynkowa* brewed and the *karczma przewoźna* sold beer brought in; tavern
rooms were cramped, horses led through the entry hall to a stall room. Wdzydze has over 50 furnished buildings,
inns among them ([etnomuzeum.pl](https://etnomuzeum.pl/en/the-ethnographic-park)); no object list found yet.

**Fish preservation, read in a source:**
- **Gibbing** takes the gills and part of the gullet and leaves the liver and pancreas, whose enzymes make the
  flavour; about 1 part salt to 20 herring; Beukelszoon's invention (about 1380) is a story, not proven
  ([Wikipedia, "Gibbing"](https://en.wikipedia.org/wiki/Gibbing)).
- **The Scania herring market** ran about 250 years, Lübeck's and the Hanse's merchants there, up to 300,000 barrels
  in a good 14th-century year, salt and barrels brought in ([Wikipedia, "Scania market"](https://en.wikipedia.org/wiki/Scania_market)).
- **Pomeranian smokehouses:** "there was a smokehouse on every estate"; eel the most wanted, boiled and smoked;
  Miedwie whitefish (*sieja*) for royal tables; alder smoke; salted fish sold too (Western Pomerania, 19th century,
  [gov.pl, Miedwie smoked fish](https://www.gov.pl/web/rolnictwo/miedwienskie-miedwianskie-ryby-wedzone)).
- **Smoked vendace** (*sielawa*): brined 30–60 min, drained about 30 min on rods, smoked about 15 min at 70 °C then
  at 50 °C (Drawsko lakes, 20th-century oral evidence, a plausible method only,
  [gov.pl, sielawa](https://www.gov.pl/web/rolnictwo/sielawa-wedzona-z-pojezierza-drawskiego)).
- **Ice houses** (*lodownia*): Gostomski (1588) told manors to keep one; one of 1685 was dug into the ground and
  covered with boards and sheaves; ice cut from rivers and lakes in winter (a search summary of
  [Folia Archaeologica, Łódź](https://czasopisma.uni.lodz.pl/archaeo/article/download/9500/9375/24984)). For the inn
  it would be a building of its own, as the inn has no cellar.
- Drying, salting, smoking and pickling made fish keep for the fasts (Masuria, 14th–17th c., a search summary of
  [Komunikaty Mazursko-Warmińskie, 2000](https://bazhum.muzhp.pl/media/texts/komunikaty-mazursko-warminskie/2000-numer-1/komunikaty_mazursko_warminskie-r2000-t-n1-s29-62.pdf)).

**Fish preservation, background knowledge only** (times and keeping are guesses): dry salting in a tub under a press
stone (days to weeks; keeps months; herring, pike, bream); brine in a cooper's barrel (keeps months; herring,
whitefish, eel); cold smoking in a smokehouse on rods over alder or beech (1–3 days; weeks to months, longer salted
first; eel, whitefish, vendace, bream); hot smoking in a box over embers (hours; days to two weeks; eel, perch);
air drying split lean fish on shore racks (weeks; a year or more; perch, roach; stockfish proper wants a colder
north); pickling in vinegar with onions and spices in a crock (weeks to months; herring, pike, eel); fish in fat or
aspic (weeks; pike, tench); freezing outdoors in winter, then an ice house (all winter); keeping fish alive in a
wooden fish box (*sadz*), a pond or a boat's well (weeks to months; tench, pike, eel). Nothing specifically Kashubian
was found; smoked eel, flounder and sprats on the coast and the Hel peninsula are likely but unchecked.

**Next leads:** Szczygielski, *Z dziejów gospodarki rybnej w Polsce w XVI–XVIII wieku* (1967); the Wdzydze museum's
own site (muzeum-wdzydze.gda.pl) for inn interiors; the Łódź karczma paper, which needs OCR; two PDFs that came back
unread ([Muszyna's taverns](https://www.almanachmuszyny.pl/spisy/2011/karczmy%20knajpy.pdf),
[Justyniarska, Sandomierz](https://bibliotekacyfrowa.ujk.edu.pl//Content/4494/PDF/235_250_Justyniarska.pdf)).
