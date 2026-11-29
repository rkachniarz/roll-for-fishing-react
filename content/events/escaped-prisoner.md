---
id: escaped-prisoner
title: A man in the reeds
needs: spot reedy-shore
placeholder: true
# The reedy shore's draw, once per game (8.18, docs/ideas.md "Three events"). The guard comes d6+3 casts later, and
# only if the player stays at the shore (prisoner-guard.md). The tie to the penal colony waits for the world sim.
---

## start
The reeds thrash and part. A man crashes out of them, wild-eyed, his wrists in iron and a length of chain dragging
in the mud. He sees you and goes still. Then he hisses:

"You haven't seen anything."

He sinks down among the reeds and is gone from sight, though not, you suspect, very far.

- Fish on -> end
  timer: guard d6+3 casts while here
