---
id: guild-man-gone
title: An empty shade
trigger: needs
once: false
retired: true
needs: timer-done guild-wait
needs: count guild-trips 0
# Retired (D208): the Guild's man ignored before the first trip down left the shade here, a "silent" event (D204);
# the engine now clears his wait itself (guildManLeaves in src/engine/events.js), as this did. Kept for its id (D44).
---

## start
Never shown: the man in the hood leaves the shade beside the inn's door.

- He is gone -> end
  clear: guild-wait
  timer: guild-call d6 days
