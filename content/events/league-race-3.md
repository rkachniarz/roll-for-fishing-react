---
id: league-race-3
title: The League, race 3
needs: flag league-2-won
needs: no-flag league-3-won
needs: spot swamp
placeholder: true
# The racing league (14.5), race 3 of 5: at the swamp, against a ferrstad carp, its course always the same (seed 12, picked
# by simulating a perfect and a good player). The roach races faster each time, its speed in `play:` (3, 4, 4, 5, then 6). The spot's draw of the meter, once; a player who gives up, or won't
# race, is handed the race-starter and can call the race back with it (content/items/race-starter.json). The words
# are placeholders, listed under CR-10 in DEV_PLAN.md.
---

## start
A Ferrstad carp heaves itself out of the bog, scales streaked with black mud, and grins.

"Long way through the bog, this. Weed, roots, eels in the mud. Plenty of places to give up." The water round your boots begins to fizz.

- Race -> won
  play: fish-race roach run hard extra-long rival ferrstad-carp speed 4 seed 12 else lost
- Not now -> later

## lost
Your rival crosses the line ahead of you, and you're back on the bank, dripping.

"Same course again, if you've the fins for it?"

- Again! -> won
  play: fish-race roach run hard extra-long rival ferrstad-carp speed 4 seed 12 else lost
- I give up -> later

## later
Your rival spits something onto the bank at your feet.

"When you're ready to be humiliated again, toss this in the water. I'll find you."

- Take it -> end
  gain: race-starter

## won
You're back on the bank, out of breath, with the taste of the water in your mouth. Your rival is nowhere to be seen,
and somewhere near your boots, a roach is doing a victory lap, quicker than it was this morning. It's getting
faster.

- On to the next -> end
  set: league-3-won
