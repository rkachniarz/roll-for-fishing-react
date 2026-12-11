---
id: bird-returns
title: A delivery
art: mechanical-bird
trigger: arrive
once: false
needs: location town
needs: spot square
needs: timer-done bird-away
placeholder: true
# The bird back with the bag, a d6 of days after its order was complete (8.18; the-bird.md sets bird-away).
---

## start
The mechanical bird sits on the fence again, ticking, a little canvas bag hanging from its claws.

- Go and see -> end
  clear: bird-away
  set: bird-on-fence
  set: bird-back
