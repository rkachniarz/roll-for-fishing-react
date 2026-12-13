---
id: gourmet-walk
title: The dwarves' path
trigger: arrive
needs: spot river-mouth
needs: flag gourmet-supper-done
needs: no-flag gourmet-path
# 8.27: after the supper (`dwarf-gourmet`), the dwarf waits at the river mouth and walks the player up his kin's path
# to the upper river, where he fishes beside them for a few casts (a figure in content/locations/river.json while
# `gourmet-walk` runs) and then heads back to the inn (`gourmet-heads-home`). Out of play while the upper river is
# off in the demo (D228): it tells of the spot, so it can't start.
face: gourmet
placeholder: true
---

## start
The dwarf from the inn is sitting on a stone by the water, his napkin tucked into his belt. "There you are. Come on,
then." He leads you along the bank, past a stone with a dwarven rune cut into it, onto a path you would never have
found yourself. It climbs beside the river for an hour or more, until the water runs fast and clear over the stones.
"My kin's water," he says. "Trout, grayling, and the big ones further up. Let's see what bites."

- Cast beside him -> end
  set: gourmet-path
  learn: spot river upper-river
  go: river upper-river
  timer: gourmet-walk d4+2 casts while here
