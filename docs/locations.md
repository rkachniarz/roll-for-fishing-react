# Locations: what's in the demo, and how far each has come

Every spot in the game, on or off in the demo (D228), with its progress. The game plays as a demo with a short list
of spots, so each can get its own flavour with the place in view; the rest wait, switched off.

**Not here:** why the demo works as it does (D228 in `docs/decisions.md`), the work still to do on each spot
(DEV_PLAN.md: CR-1 for the paintings, 8.27 and 8.28 for the river), where the spots' facts came from
(`docs/sources.md`).

**Switching a spot on or off:** `content/rules/demo.json` lists the spots switched off, by location. Move the spot's
row to the other half of this file in the same change (`test/demo.test.js` checks the two agree). A spot switched off
still shows on the map once known, greyed, and can't be gone to; what only it holds (its fish, the events and
treasure that lead there) is out of play. The rules are in D228, in `docs/decisions.md`.

**Regular** spots are the fishing spots of the Lake and the River. **Special** ones are the rest: the sewers, the
Mage Tower, the town.

**The columns.** *Painting:* the scene (CR-1), the picture under the water (D159) and the compass facing of its sky
(D166); "placeholder" is the open water stand-in (D171). *Fish:* the species the spot lists, and how many of them live
at no other spot. *Events:* the ones that start there or send the player there. *Mood / notes:* the owner's, for the
flavour aimed at and what's left to do.

## In the demo

### Regular

| Spot | Location | Painting | Fish | Events | Mood / notes |
|---|---|---|---|---|---|
| Reedy shore (`reedy-shore`) | Lake | Painted, all four seasons (D117, D118); under the water a first pass (`src/scene/reedy-under.js`, D159); faces east (90°) | 14 (5 only here) | Where a new game starts; `escaped-prisoner`, `prisoner-guard`, `the-marked-stone`, `fish-cant-swim`, `league-roach` and `league-race-1` (the racing league, D237; `roach-race` retired), `junk-collector`, `frog`; `swamp-ghost` sends the player here | |
| Swamp (`swamp`) | Lake | Painted, all four seasons (D158), waiting on the owner's final pass; under the water painted (D159); no sky | 12 (9 only here) | Shown by one of three ways a game, never noticed by casting (8.30, D231): `grandma-madman` (the Onion Grandma at the inn), `the-drunk` (at the inn, evenings), or `blackscale`'s ride from the still water, which ends in `blackscale-wakes` here; `body-in-the-bog` only on the drunk's way; `swamp-ghost`, `junk-collector`, `league-race-3`, `frog` | |
| Still water (`still-water`) | Lake | Painted as the pond, summer, autumn and winter (D115, D116, D245); under the water a first pass (`src/scene/pond-under.js`, D159); faces north-east (35°) | 12 (4 only here) | Shown by `innkeeper-herb` from day 4 (the main questline's first step; never noticed by casting); its watershield is handed in at `the-inn`; `blackscale` at night (8.30, D231; his fish, Blackscale, is the event's, in no pool); `junk-collector`, `league-race-2`, `frog` | The name is a placeholder |
| River mouth (`river-mouth`) | River | A placeholder painting from Commons photos, all four seasons, and under the water (`src/scene/river.js`, `river-under.js`; CR-1); faces east (95°) | 13 (2 only here) | Reached through `dwarf-gourmet` (the dwarf at the inn); `league-race-4` and the Crimson Dorado's `league-race-5`, up the river (D237); `frog` | |

### Special

| Spot | Location | Painting | Fish | Events | Mood / notes |
|---|---|---|---|---|---|
| The outflow (`outflow`) | Sewers | Painted in flat shapes (8.20); no sky | 3 (1 only here) | `guild-offer` sends the player here; `sewer-ladder`, `guild-rats` | |
| The square (`square`) | Town | Placeholder squares (CR-5) | — | `nightfall`, `guild-man`, `guild-man-back`, `guild-offer`, `mechanical-bird`, `mechanical-bird-again`, `bird-returns`, `sewer-ladder` | |
| The inn (`inn`) | Town | A box block-out after the owner's plan (CR-5, `src/scene/blockout.js`); the bar talks as the innkeeper, the table leads to the big table (D253) | — | `the-inn`, `innkeeper-first`, `inn-morning`, `inn-stairs`, `your-room`, `nightfall`, `the-scholar`, `dwarf-gourmet`, `onion-grandma`, `grandma-madman`, `the-drunk` | |
| The big table (`inn-table`) | Town | The table's block-out from the player's seat (CR-5, `INN_TABLE`); the list of who is in opens here (D248, D253); the bottom edge back to the inn | — | none yet | The name is a placeholder |
| Your room (`room`) | Town | Placeholder squares (CR-5) | — | `your-room`, `the-inn`, `innkeeper-first` | |
| The Alchemist's shop (`alchemist`) | Town | Placeholder squares (CR-5) | — | `alchemist` | |
| The Tinker's workshop (`tinker`) | Town | Placeholder squares (CR-5) | — | `tinker`; shown by `the-inn` ("Anyone who mends things?") | His trade window (8.47, D279) |

## Out of the demo

### Regular

| Spot | Location | Painting | Fish | Events | Mood / notes |
|---|---|---|---|---|---|
| Rocky shore (`rocky-shore`) | Lake | Placeholder; the owner's two photos for under its water in `docs/design/` (see `docs/sources.md`); faces north-north-west (335°) | 9 (3 only here) | — | |
| Open water (`open-water`) | Lake | Placeholder; faces west (270°) | 13 (8 only here) | `water-devil` | |
| Deep water (`deep-water`) | Lake | Placeholder; faces south-west (210°) | 9 (2 only here) | — | |
| Upper river (`upper-river`) | River | Placeholder; faces north-north-east (25°) | 12 (9 only here) | Reached through `gourmet-walk`, the dwarf gourmet's walk after his supper (8.27, D247), once the spot is in the demo | |
| Lower river (`lower-river`) | River | Placeholder; faces north-east (60°) | 15 (8 only here) | `quest-bottle`, `quest-bottle-river`, `quest-bottle-reward` (out of play while it is off); how it is reached is to change (DEV_PLAN) | |

### Special

| Spot | Location | Painting | Fish | Events | Mood / notes |
|---|---|---|---|---|---|
| The first pool (`the-first-pool`) | Mage Tower | Placeholder; faces south (180°) | 6 (0 only here) | Opened by its three map fragments, which aren't found while it is off | |
