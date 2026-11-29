---
id: body-in-the-bog
title: A song in the bog
needs: flag town-open
placeholder: true
# The swamp's draw, once per game (8.18, docs/ideas.md "Three events"). Every way out but standing firm and winning
# ends in town, so it waits until the town is open (nightfall.md sets town-open). Standing your ground is no fight
# (8.22): anyone may pick it, so the slide has a choice with no requirement, and a win reads by class: the Fighter
# scares them off, the Rogue shows them who's boss, the Wizard talks them into the ground. The Rogue and the Wizard
# have their own ways out besides.
---

## start
Two men come staggering through the bog with a rolled-up carpet between them, sagging in the middle. A boot sticks
out of one end. They are singing, badly:

"Oh, a man in the bog is a problem solved, a problem solved, a problem solved..."

Then they see you, and the song stops.

- Slip behind a tree -> hidden
  needs: class rogue-fisher
- Speak the word, and be elsewhere -> teleported
  needs: class fishing-wizard
- Stand your ground -> they-run
  roll: d20 + luck 14+ else you-run

## hidden
You press yourself into the shadow of a dead willow and hold your breath. They curse, peer about, and stagger on.
You don't wait to see where the carpet ends up.

- Make for town -> end
  go: town

## teleported
A word, a twist of the air, and the bog is gone. You stand in the town square, smelling faintly of marsh.

- Breathe -> end
  go: town

## they-run
[class fish-fighter: You square your shoulders, plant your boots in the mud and give them a look that has sent pike
diving for the bottom. They look at you, then at each other, then drop the carpet and run, still humming.]
[class rogue-fisher: You don't move. You only smile, and turn a knife over in your fingers, slowly, the way someone
who has done this before turns a knife. They glance at the carpet, then at you, and back away from both of them.
"Your bog, friend," says one. "Your bog entirely."]
[class fishing-wizard: You clear your throat and explain, at length and with footnotes, the preserving qualities of
peat, the hydrology of bog water, and the precise number of witnesses that a song like theirs invites. Somewhere
around the third footnote they drop the carpet and flee into the reeds, babbling about the hydrology.]

- Let them go -> end

## you-run
There are two of them, and one has a shovel. You run for town, and your bucket swings and spills the whole way.

- Keep running -> end
  lose: half fish
  go: town
