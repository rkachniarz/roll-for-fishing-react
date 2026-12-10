---
id: blackscale
title: A strange bite
art: blackscale
# One of the three ways to the swamp (8.30, D231), and the exception: a rare draw at the still water, at night,
# once per game, even after another way has shown the swamp. Reeling him in takes a natural 20 (no Luck): landed,
# Blackscale goes in the bucket and nothing else happens (not the way to the swamp). Missed, or the pole let go:
# he drags the player off, the whole bucket is lost, and they wake at the swamp the next morning, not rested
# (blackscale-wakes); that is the way to the swamp, and blackscale-rematch is kept for a later rematch.
needs: spot still-water
needs: time night
placeholder: true
---

## start
The line goes taut, and the water around the float goes still, too still. Something down there is breathing. You
feel that the fish you've hooked is a big one.

- Try to reel it in -> landed
  roll: d20 20+ else taken
- Let go of the pole -> taken

## landed
You haul and haul, and out of the black water comes a fish as long as you are, scaled like a coal seam. It opens
its mouth. "YOU'LL BE SORRY!" Then its eyes roll up, and it faints in your arms.

- Into the bucket with you -> end
  gain: fish blackscale

## taken
A voice comes up the line, wet and very close. "Oh no you won't. I'll take you for a ride, {race}."

The line jerks, and you go with it.

- ... -> dark

## dark
Black water. Cold. Somewhere, very far away, your bucket empties itself, fish by fish.

- ... -> end
  lose: all fish
  wait: morning
  learn: spot lake swamp
  set: swamp-way
  set: blackscale-rematch
  go: lake swamp
