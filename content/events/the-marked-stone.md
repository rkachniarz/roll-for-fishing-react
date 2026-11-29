---
id: the-marked-stone
title: Something on the hook
trigger: needs
needs: spot reedy-shore
needs: timer-done guild-stone
placeholder: true
# The prisoner's thanks (8.18): a d6+2 casts at the water after keeping quiet (prisoner-guard.md), on the next cast
# at the reedy shore. guild-trust is what the Guild's man outside the inn waits for (8.20).
---

## start
Your line comes back heavy, by the marked stone. Snagged on the hook is a pouch of oiled leather, and stitched on it
is the same sign: an open hand over a closed eye. Something clinks inside.

- Keep it -> end
  clear: guild-stone
  gain: guild-pouch
  set: guild-trust
