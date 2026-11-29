---
id: mechanical-bird
title: A bird on the fence
trigger: arrive
needs: location town
needs: spot square
needs: level 4
needs: no-flag bird-on-fence
placeholder: true
# The bird's first coming (8.18, docs/ideas.md "Three events"): the first arrival at the square once the player is
# level 4, a few days of fishing in ("a prospective customer has begun fishing in this lake"). Its order counts
# down in bird-epic-left and bird-cogs-left; the-bird.md takes the hand-ins.
---

## start
A mechanical bird sits on the fence, ticking.

- How odd -> end
  set: bird-on-fence
  add: bird-epic-left 3
  add: bird-cogs-left 3
