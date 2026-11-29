---
id: sewer-ladder
title: The ladder
trigger: tap
once: false
needs: location sewers
placeholder: true
# The sewers' ladder tapped (8.20): the only way out, up to the town square. It lets go of the hold the sack put on
# the player (guild-offer.md); the only way back down is with the Guild.
---

## start
Iron rungs, slick with damp, climb to a grate under the lamp. [flag guild-order: The man in the hood watches you. "Up already? Mind, you'll not get down here again till we send for you." | Somewhere above is the town square.]

- Climb up -> end
  unlock:
  clear: guild-down
  go: town square
- Stay down here -> end
