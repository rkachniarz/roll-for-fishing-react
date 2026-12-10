---
id: league-race-1
title: The League, race 1
needs: flag league-roach
needs: no-flag league-1-won
needs: spot reedy-shore
placeholder: true
# The racing league (14.5), race 1 of 5: at the reedy shore, against a common carp, its course always the same (seed 10, picked
# by simulating a perfect and a good player). The roach races faster each time, its speed in `play:` (3, 4, 4, 5, then 6). The spot's draw of the meter, once; a player who gives up, or won't
# race, is handed the race-starter and can call the race back with it (content/items/race-starter.json). The words
# are placeholders, listed under CR-10 in DEV_PLAN.md.
---

## start
A fat common carp noses out of the reeds, barbels twitching, and eyes your roach-shaped reflection.

"So you're the new one. Round the reeds and back, twice. Try not to get lost." The water round your boots begins to fizz.

- Race -> won
  play: fish-race roach loop easy rival common-carp speed 3 seed 10 else lost
- Not now -> later

## lost
Your rival crosses the line ahead of you, and you're back on the bank, dripping.

"Same course again, if you've the fins for it?"

- Again! -> won
  play: fish-race roach loop easy rival common-carp speed 3 seed 10 else lost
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
  set: league-1-won
