---
id: league-race-5
title: The League, the last race
needs: flag league-4-won
needs: no-flag league-5-won
needs: spot river-mouth
placeholder: true
# The racing league (14.5), the last race: the Crimson Dorado (red-dorado, the second legendary fish), up the river
# against the current, its course always the same (seed 3), at very hard. The roach has been getting faster race by
# race and is as fast as the dorado now (speed 6): a simulated perfect roach wins this course by under two seconds,
# one at 95 % loses. It is defeated, not caught. The river mouth's draw of the meter, once; a player who gives up is handed the
# race-starter. The words and the reward are placeholders, listed under CR-10 in DEV_PLAN.md.
# Set and not read yet (the league's end, for what comes after the Crimson Dorado): npm run content would warn without this (8.31).
kept: red-dorado-defeated
---

## start
The river goes quiet. Every fish in it has fled, and in the gap they leave hangs a dorado the colour of a forge,
longer than you are tall, burning red through the brown water.

"So this is the roach that beat the League. Upstream, against the river. Nobody has ever beaten me, little thing.
Nobody ever will." The water round your boots begins to boil.

- Race -> won
  play: fish-race roach run very-hard extra-long upstream rival red-dorado speed 6 seed 3 else lost
- Not now -> later

## lost
A red streak flashes past you and is gone up the river, and you're back on the bank, steaming.

"As I said. Nobody."

- Again! -> won
  play: fish-race roach run very-hard extra-long upstream rival red-dorado speed 6 seed 3 else lost
- I give up -> later

## later
Something hot lands on the bank at your feet and hisses in the mud.

"When you're ready to be humiliated again, toss this in the water. I'll find you."

- Take it -> end
  gain: race-starter

## won
For one long moment there's nothing but the river and your heartbeat. Then the dorado drifts back down the current,
red fading to gold, and turns to face you.

"Beaten. By a roach." It sounds almost glad. "Then the river is yours, racer." It sinks into the deep water of the
mouth, and is gone.

- The champion of the League -> end
  set: league-5-won
  set: red-dorado-defeated
  gain: 100 xp
