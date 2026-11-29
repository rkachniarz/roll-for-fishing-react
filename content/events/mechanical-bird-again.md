---
id: mechanical-bird-again
title: The bird is back
trigger: arrive
once: false
needs: location town
needs: spot square
needs: timer-done bird-year
placeholder: true
# A new order, at most once a year (8.18): bird-year starts when the player takes a bag (the-bird.md). Each order
# asks for more of the same: 3 of each the first time (mechanical-bird.md), 4 the second, 5 from the third on. The
# 4 is added here; the fifth of each is put on the counters when the second and later bags are taken, so this
# event needs no choice per order.
---

## start
The mechanical bird sits on the fence again, ticking, a fresh order tucked under one brass wing.

- Back for more business -> end
  clear: bird-year
  set: bird-on-fence
  add: bird-epic-left 4
  add: bird-cogs-left 4
