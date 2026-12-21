---
id: the-inn
title: The inn
trigger: tap
once: false
needs: location town
needs: spot inn
needs: flag met-innkeeper
face: innkeeper
placeholder: true
---

## start
The fire crackles. The innkeeper nods at you from behind the counter.[time night: " Late one, isn't it?"]

- Here's your watershield -> herb
  needs: flag main-herb-asked
  needs: no-flag main-herb-done
  needs: item watershield 3
  lose: 3 watershield
  gain: 50 xp
  set: main-herb-done
- The perpetual stew -> end
  shop: stew
- Help out -> end
  shop: inn-jobs
- Anything warm to wear? -> end
  shop: innkeeper
- Go up to my room -> end
  go: town room
- Sleep until morning -> end
  sleep:
- Anything going on in town? -> town
- Leave -> end

## town
"Not much. [flag knows-alchemist: The Alchemist's in from Friday to Sunday, if you can wake them. | There's an
Alchemist on the corner, from Friday to Sunday. Never before one in the afternoon, mind, they sleep like the
dead.]"

- Thanks -> end
  set: knows-alchemist
  learn: spot town alchemist
- Anyone who mends things? -> tinker
  set: knows-alchemist
  learn: spot town alchemist

## tinker
"The Tinker. A dwarf, works the little forge past the square. Lost a leg on the road, years back, and came in
angry as a hornet. The lake mellowed him. Anything you need made or mended, he's your man. Not on a Sunday, mind."

- Thanks -> end
  learn: spot town tinker

## herb
The innkeeper sniffs the watershield, nods and drops it straight into the pot. "That's the stew sorted. Thank
you, friend."

- You're welcome -> end
