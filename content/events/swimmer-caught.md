---
id: swimmer-caught
title: A familiar pumpkinseed
trigger: catch
once: false
placeholder: true
# The pumpkinseed the player helped through the reeds (fish-cant-swim.md, 14.2), caught again: it joined the pool at
# its biggest, met, so it stays its days like any fish let go (D139). Let go, it is gone for good, out of the bucket
# and not back in the pool; kept, it costs a point of Luck.
---

## start
The fish on your line looks up at you, and you know that face.

"Aw, man! You taught me how to swim, and now you're going to catch me? Come on. Let me go."

- Let it go -> end
  release: fish
- Keep it -> end
  lose: 1 luck
