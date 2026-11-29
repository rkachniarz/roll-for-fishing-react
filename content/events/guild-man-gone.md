---
id: guild-man-gone
title: An empty shade
trigger: arrive
once: false
needs: location town
needs: spot square
needs: timer-done guild-wait
needs: count guild-trips 0
placeholder: true
# The Guild's man ignored before the first trip down (8.20): he waited a d4 of days (guild-wait) and is gone, noticed
# on the next arrival at the square, and back a d6 of nights later (the owner's answer; guild-man-back.md). After the
# first trip, guild-man-leaves.md instead.
---

## start
The shade beside the inn's door is empty. The man in the hood is gone.

- Never mind -> end
  clear: guild-wait
  timer: guild-call d6 days
