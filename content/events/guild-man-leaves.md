---
id: guild-man-leaves
title: An empty shade
trigger: arrive
once: false
needs: location town
needs: spot square
needs: timer-done guild-wait
needs: count guild-trips 1+
placeholder: true
# The Guild's man ignored after the first trip down (8.20): gone once guild-wait runs out, and back on a random day of
# the next half of the year (a year is 112 days), so at most twice a year (guild-man-back.md).
---

## start
The shade beside the inn's door is empty. The man in the hood is gone; the rats will have to wait.

- Never mind -> end
  clear: guild-wait
  timer: guild-call next half-year
