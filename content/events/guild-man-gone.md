---
id: guild-man-gone
title: An empty shade
trigger: needs
silent: true
once: false
needs: timer-done guild-wait
needs: count guild-trips 0
# The Guild's man ignored before the first trip down (8.20): he waited a d4 of days (guild-wait) and leaves without a
# word (13.19, D204): never shown, it happens once guild-wait runs out, wherever the player is, and he is back a d6 of
# nights after that (guild-man-back.md). After the first trip, guild-man-leaves.md instead.
---

## start
Never shown: the man in the hood leaves the shade beside the inn's door.

- He is gone -> end
  clear: guild-wait
  timer: guild-call d6 days
