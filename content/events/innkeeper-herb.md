---
id: innkeeper-herb
title: The innkeeper asks again
trigger: arrive
# The main questline's first step (D229): from the fourth day on, walking into the inn. The ask points out the still
# water, which nothing else does; the hand-in is a choice in the-inn, setting main-herb-done for what comes after.
needs: location town
needs: spot inn
needs: flag met-innkeeper
needs: days 3+
face: innkeeper
placeholder: true
---

## start
The innkeeper waves you over to the counter. "There you are. You've been yourself for a few days now, so I may as
well ask again. Would you bring me three sprigs of watershield from the calm water of the lake? For the stew. Here,
I'll show you the way again."

- Three sprigs of watershield. I'll find them. -> end
  set: main-herb-asked
  learn: spot lake still-water
