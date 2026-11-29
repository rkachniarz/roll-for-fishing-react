---
id: inn-stairs
title: The stairs
trigger: tap
once: false
needs: location town
needs: spot inn
placeholder: true
# The inn's stairs tapped before the room is the player's (8.22): the stairs hotspot in content/locations/town.json
# is always there, and walks up to the room once the player knows of it (its "otherwise").
---

## start
You set a foot on the bottom stair. The rooms up there belong to the inn's guests, and as far as you know, none of
them is yours. Not yet.

- Step back down -> end
