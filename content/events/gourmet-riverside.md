---
id: gourmet-riverside
title: A dwarf on the bank
trigger: tap
once: false
needs: spot upper-river
needs: timer gourmet-walk
# 8.27: the dwarf fishing beside the player at the upper river while `gourmet-walk` runs (`gourmet-walk`).
face: gourmet
placeholder: true
---

## start
The dwarf doesn't look up from his line. "Quiet water's for lake folk. Here the fish fight the river all their lives,
and it makes them taste of something." He nods upstream. "Further up, where the river comes out of the mountain,
there are fish as long as I am. Not today, though."

- Leave him to his line -> end
