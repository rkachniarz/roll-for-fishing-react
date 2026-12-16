---
id: grandma-madman
title: The Onion Grandma remembers
trigger: arrive
# One of the three ways to the swamp (8.30, D231): the first to fire wins and sets swamp-way, which closes the
# other two (the drunk's tale, Blackscale's ride). Her wait (grandma-gossip) is set when the player first meets her.
needs: location town
needs: spot inn
needs: in-inn onion-grandma
needs: flag grandma-met
needs: timer-done grandma-gossip
needs: no-flag swamp-way
face: onion-grandma
placeholder: true
---

## start
The Onion Grandma waves you over to the hearth. "You remind me of him, you know. The previous madman who fished
here. Out on the lake in all weathers, talking to the fish, and the fish talking back, he said. Then one day he went
off to the swamp and never came back. Go and look for him there, dearie, since you're so fond of water. And take an
onion."

- The swamp. I'll go and look. -> end
  learn: spot lake swamp
  set: swamp-way
