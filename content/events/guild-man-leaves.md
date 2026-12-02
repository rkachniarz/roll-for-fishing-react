---
id: guild-man-leaves
title: An empty shade
trigger: needs
silent: true
once: false
needs: timer-done guild-wait
needs: count guild-trips 1+
# The Guild's man ignored after the first trip down (8.20): he leaves without a word once guild-wait runs out (13.19,
# D204), never shown, and is back on a random day of the half of the year after the one his wait ran out in, so at
# most twice a year (guild-man-back.md).
---

## start
Never shown: the man in the hood leaves the shade beside the inn's door; the rats will have to wait.

- He is gone -> end
  clear: guild-wait
  timer: guild-call next half-year
