---
id: nightfall
title: Nightfall
trigger: needs
again: 1 days
needs: time night
needs: no-flag guild-down
# Not while the player is down in the sewers (8.20): no lights of the town down there.
placeholder: true
---

## start
The light is gone and the cold comes up off the water. Somewhere behind you, the lights of the town are on, and
the inn's chimney is smoking.

- Head into town -> end
  open: town
  open: river
  set: town-open
  go: town square
- Go straight to the inn -> end
  open: town
  open: river
  set: town-open
  go: town inn
- Stay out here and fish -> end
  open: town
  open: river
  set: town-open
