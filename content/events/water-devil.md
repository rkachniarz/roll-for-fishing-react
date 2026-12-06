---
id: water-devil
title: A devil in the water
once: false
needs: no-flag devil-gone
needs: count devil-losses 2-
needs: no-timer devil-away
placeholder: true
# The water devil (14.3, D209): a meter event at the lake's open water, in the spot's own events list in
# content/locations/lake.json. "Stand your ground" plays fish-bombs. Won, he is gone for good and the player has the
# Arcana of Fish Explosions. Lost, he takes a d6 of the player's fish for his bombs and is away d6 + 2 days
# (devil-away), then back in the open water's draw; lost three times (devil-losses), he is gone for good too. The
# words, the wait and the reward are placeholders, listed under CR-10 in DEV_PLAN.md.
---

## start
[count devil-losses 0: The water out here goes still and dark, and a blue head with two curled horns comes up out of
it, grinning. He stands on the water as if it were a floor, and in his hand is a fish with a lit fuse in its mouth. |
The blue devil is back, standing on the water, grinning wider than ever, a fizzing fish in each hand.]

[count devil-losses 0: "Fisherman! Catch!" | "Missed me? I've missed you. Catch!"]

- Stand your ground -> won
  play: fish-bombs else lost

## won
The last fish sails back, straight into his grinning mouth. There's a muffled bang, a puff of blue smoke, and a great
deal of steam, and when it clears there's nothing on the water but a scorched old book, bobbing.

He got a taste of his own medicine.

- Fish out the book -> end
  gain: arcana-of-fish-explosions
  set: devil-gone

## lost
Your ears ring and your eyebrows smoke. The devil cackles, reaches into your bucket and helps himself.

[count devil-losses 2: "Good fish make good bombs! But I've had my fun with you." He sinks into the water, and
somehow you know he won't be back. | "Good fish make good bombs! I'll be back, fisherman, and I'll bring more."]

- Curse him -> end
  lose: 1d6 fish
  add: devil-losses 1
  timer: devil-away d6+2 days
