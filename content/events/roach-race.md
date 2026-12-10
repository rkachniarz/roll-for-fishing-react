---
id: roach-race
title: A roach with a dare
again: 5 days
needs: no-flag roach-race-won
placeholder: true
retired: true
# The fish race (14.4, D234): the reedy shore's draw of the meter, in its own events list in
# content/locations/lake.json. "Take the dare" plays fish-race: the player races as a roach against a cocky
# one, a short run from A to B at the rival's easiest. Won, 25 xp, and the roach speaks of a racing league
# (roach-race-won, the hook for the league questline, DEV_PLAN 14.5); the dare doesn't come again. Lost, the
# player may race the same course again as often as they like (`again`), or leave it for another day. The
# words and the reward are placeholders, listed under CR-10 in DEV_PLAN.md. Retired (14.5): the racing league's
# begging roach (league-roach) is the way in instead, at the owner's word (2026-12-10).
---

## start
A roach pokes its head out of the shallows and looks you up and down, fins on its hips, as far as a fish can manage
that.

"Oi, fisherman! You lot think you're so clever, with your rods and your little floats. Bet you couldn't beat me to
the far reeds if you were a fish yourself." It winks, and the water round your boots begins to fizz.

- Take the dare -> won
  play: fish-race roach run easy else lost
- Not today -> end

## won
You blink, and you're back on the bank, dripping and out of breath, with the taste of pondweed in your mouth. The
roach bobs up beside the far reeds, gasping.

"Beaten! By a landlubber! You ought to race in the League, you ought. I'll put in a word."

- What league? -> end
  gain: 25 xp
  set: roach-race-won

## lost
The roach shoots past the last reed a length ahead of you, and you're back on the bank before you can blink,
dripping.

"Ha! Slowcoach! Same course again, if you've the fins for it?"

- Race me again! -> won
  play: fish-race roach run easy again else lost
- Enough for today -> end
