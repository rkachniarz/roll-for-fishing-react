---
id: blackscale-wakes
title: Underwater
art: blackscale
trigger: arrive
# Blackscale's ride ends here (8.30, D231): the morning after, at the swamp. An arrive event, since `go:` arrives
# once the dragging event has closed. Named so it sorts before swamp-ghost, which also starts on arriving here.
needs: location lake
needs: spot swamp
needs: flag blackscale-rematch
placeholder: true
---

## start
You open your eyes underwater, among roots and mud, with the morning light green above you. You weren't there for a
while.

- Get out of the water -> end
