---
id: inn-stairs
title: The stairs
trigger: tap
once: false
needs: location town
needs: spot inn
placeholder: true
retired: true
# Retired (13.20, D204): the room is always the player's, so the inn's stairs always lead up to it. This was the
# stairs' line before the room was the player's (8.22), the stairs hotspot's "otherwise" in content/locations/town.json.
---

## start
You set a foot on the bottom stair. The rooms up there belong to the inn's guests, and as far as you know, none of
them is yours. Not yet.

- Step back down -> end
