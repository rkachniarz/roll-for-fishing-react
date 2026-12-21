# The wider world map

The world beyond the lake, drawn for rk to correct and for the game to use: where the lake, the town, the City,
Ferrstad, the forts and the Wildlands lie, and how far apart. Coordinates are in km with the inn at (0, 0), x east,
y south; a day's travel is about 25 km.

**Not here:** the in-game map of the spots round the lake (`src/ui/map.js`, D161); the lore behind the places
(`docs/ideas.md`, `docs/ideas/cities.md`); the spots themselves (`docs/locations.md`).

Files: `world.png` and `lake-lands.png` are the sketch (with their SVGs), drawn by `map.py`
(`python3 -I map.py <out-dir>`); `world-painted.png` and `lake-lands-painted.png` are the same maps painted as a
fantasy map, by `map_painted.py`. Made in the creative project on claude.ai (threads "Draw the wider world map" and
"Paint the world map as a fantasy map").

## The sketch

Two maps, north up, for rk to correct: `world.png` (the whole known world) and `lake-lands.png` (the lands round
the lake). `map.py` draws both as SVG (`python3 -I map.py <out-dir>`), coordinates in km with the inn at (0, 0);
change a list of points there to move a coast, road or range.

**From the repo and rk's words (drawn in upright black):** the lake west to east, the town at its west end, the
lake's outline and the spots from the in-game map (D161); the forest and the swamp on the north shore; the road north;
the City NE on the Great Sea; the crushed mountains at the east end, the valley's old edge on the NE shore; Ferrstad
in Eisernberg in the Iron Mountains to the south, the Cassalan springing there; the ruined Sea Road through the
crushed mountains; the Breadbasket west, then the line of forts with the keep on the ancient west road, then the
Wildlands; the farm rings; the lake district's small ponds; the blood-moon pilgrimage east. Distances from
`content/rules/homes.json` (City 4 days, Ferrstad 5, Breadbasket 6, forts 12, Wildlands 20).

**rk's corrections (2026-12-15):** the sea is east only. A thin strip of land parts the lake from the sea, like
Poland's Hel: the crushed mountains, which the dwarves turned into a road full of tunnels that later became unusable
("war is Hel"). The strip's north end goes from steep cliffs to gentler land, and the City lies there. The Cassalan is
mostly a mountain river. The forest north of the lake runs all the way to the cliffs; a dark swamp where it's never
fully daytime surrounds it on the west, south and north; in its middle is a lush, beautiful, peaceful land where every
day is sunny.

A day's travel is about 25 km (rk, 2026-12-15). The caravans' road from Ferrstad starts along the river, leaves it, joins it again, then runs along the lake shore some distance from it (rk, 2026-12-15). The old elven road runs from the inn straight into the lake, toward the drowned capital (rk,
2026-12-15; docs/ideas.md still says it "vanishes into the river", to correct there). The Mage Towers are a network of elven leftovers; the lake's one stands on the eastern edge of
the forest's sunny heart. The forest runs all the way to the sea, like Gdynia's cliff forests (rk, 2026-12-15).
The forgotten fort and the rumoured penal-fort city are one place: a forgotten penal fort at the north end of the
line, on the Wild Folk's side, rumoured to have grown into a city (rk, 2026-12-15; docs/ideas.md reads as two).

The Iron Mountains run along the south, a natural barrier keeping Kolradia safe (except from the dwarves), then turn
sharply north between the Breadbasket and the Wildlands (our not-Urals): WoW-style borders between zones, a little
hidden. The northward arm is not dense: valleys and long flat stretches, on the same line as the forts. The biggest fort, the keep on the Old Road, is called **the King's Gate** (rk, 2026-12-15). Kolradia is Kashubia: smaller and larger lakes aplenty (none over 20% of Our Lake), dense forests wherever
humans and dwarves haven't cleared them; south of the Old Road the dwarves cut them, so forests there are sparse
(rk, 2026-12-15).

**The Old Road** is one elven road: the ancient west road, running on from the inn under the lake (rk, 2026-12-15).

**The City** (rk, 2026-12-21) sits on the outlet of a river that comes in from the north-west, with four bridges
across it; it is drawn bigger than scale, for the rule of cool. The river is **the Kolra**, which gives Kolradia its name (rk, 2026-12-21). Shaped after the lower Vistula (rk's ask): a broad lowland river that
meanders and widens downstream, three tributaries (from the west, the south-west and the north), and near the sea a
delta of flat fenland behind dikes, like Zulawy, splitting into three arms; the City sits on the southern arm, as
Gdansk on the Dead Vistula. The tributaries and the delta's shape are Claude's.

**The Cassalan** (rk, 2026-12-21) is mostly a mountain river and bends a lot; the land is hilly, so the road to
Ferrstad winds. By the river on that road lies a massive cave system of several unconnected parts, and the road goes
through a natural tunnel 3-4 times (drawn: 4).

**Left for the Code side:** docs/ideas.md says the old road "vanishes into the river" and reads the forgotten fort and
the penal-fort city as two places; the in-game map's Mage Tower mark (mage-tower.json) should move to the eastern edge
of the forest's sunny heart.
The Grasslands are part of the Wildlands (rk, 2026-12-15). "Mainland" (in fish names) means this whole continent (rk, 2026-12-15).

## The painted maps (2026-12-21)

`world-painted.png` and `lake-lands-painted.png` are the sketch (`world.png`, `lake-lands.png`) painted as a fantasy
map: relief shading lit from the north-west, inked mountains and hills, trees, ripple-lined coasts, parchment.
`map_painted.py` draws them (`python3 -I map_painted.py <out-dir> [lake|world]`, about 2 minutes each; numpy, Pillow,
Node with Playwright). It reads every coast, river, road and place from `map.py`, so correct the sketch there and
re-run this; it only paints. Lettering is IM Fell English (`fonts/`, SIL Open Font License).

What the painting adds, all Claude's and decoration only: the ragged detail of coasts and woods, the hills round the
Cassalan and south of the lake, the moraine hills of northern Kolradia, the rolling patches of the steppe, the
mountain country south of the Iron Mountains, the black pools of the dark swamp, the forests and lakes of Kolradia
(new random shapes, the sketch's lake district ponds kept), cliffs along the forest coast.
