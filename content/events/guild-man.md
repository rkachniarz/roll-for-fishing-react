---
id: guild-man
title: A man in the shade
trigger: arrive
needs: location town
needs: spot square
needs: time night
needs: flag guild-trust
placeholder: true
# The Guild comes calling (8.20, docs/ideas.md): the first night the player is at the square with the Guild's trust
# (the reeds' pouch, the-marked-stone.md). He waits in the shade outside the inn, the thief hotspot on the street
# (content/locations/town.json), while guild-wait runs, and only at night. Tapped: guild-offer.md. Ignored, he leaves
# without a word when guild-wait runs out (guild-man-gone.md, or guild-man-leaves.md after the first trip, both silent,
# D204) and is back later (guild-man-back.md).
---

## start
In the shade beside the inn's door, a man in a dark hood leans on the wall. On his sleeve, stitched small, is an
open hand over a closed eye.

- Best not to stare -> end
  timer: guild-wait d4 days
