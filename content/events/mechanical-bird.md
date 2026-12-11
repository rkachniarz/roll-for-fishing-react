---
id: mechanical-bird
title: A bird on the fence
art: mechanical-bird
trigger: arrive
needs: location town
needs: spot square
needs: caught epic 1
needs: no-flag bird-on-fence
placeholder: true
# The bird's first coming (8.18, 8.22, docs/ideas.md "Three events"): the first arrival at the square after the
# player's first epic fish, wherever it was caught; it "detects a potential customer". Its order counts up in
# bird-epic and bird-cogs toward bird-order, the size of each (3 the first time); the-bird.md takes the hand-ins.
---

## start
A mechanical bird sits on the fence, ticking.

- How odd -> end
  set: bird-on-fence
  add: bird-order 3
