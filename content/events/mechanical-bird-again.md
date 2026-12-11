---
id: mechanical-bird-again
title: The bird is back
art: mechanical-bird
trigger: arrive
once: false
needs: location town
needs: spot square
needs: timer-done bird-year
placeholder: true
# A new order, at most once a year (8.18): bird-year starts when the player takes a bag (the-bird.md). Each order
# asks for more of the same, 3, then 5, then 8 of each (8.22); the bag the player takes grows bird-order for the
# next one, so this event needs no choice per order.
---

## start
The mechanical bird sits on the fence again, ticking, a fresh order tucked under one brass wing.

- Back for more business -> end
  clear: bird-year
  set: bird-on-fence
