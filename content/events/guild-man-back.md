---
id: guild-man-back
title: A man in the shade
trigger: arrive
once: false
needs: location town
needs: spot square
needs: time night
needs: timer-done guild-call
placeholder: true
# The Guild's man back in the shade (8.20): a d6 of nights after he was ignored, before the first trip; after it, on a
# random day of each half of the year, set by guild-offer.md or, when he is ignored, by the engine (guildManLeaves in
# src/engine/events.js, D208). He waits a d4 of nights again.
---

## start
[count guild-trips 0: The man in the dark hood is back in the shade beside the inn's door. | The man in the dark hood is back in the shade beside the inn's door, and this time he nods to you.]

- Best not to stare -> end
  clear: guild-call
  timer: guild-wait d4 days
