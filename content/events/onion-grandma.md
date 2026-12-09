---
id: onion-grandma
title: The Onion Grandma
trigger: tap
once: false
# An old woman by the inn's hearth, there every day (8.30, D231). Meeting her starts a rolled wait, 2d6 + 2 days,
# after which she tells of the previous madman in the swamp (grandma-madman): one of the three ways to the swamp.
# The wait is so she doesn't win nearly every game: Claude's guess at its length (D231).
needs: location town
needs: spot inn
face: onion-grandma
placeholder: true
---

## start
[no-flag grandma-met: An old woman sits by the hearth with a basket of onions on her knees, peeling one without
looking at it. "Sit, sit, dearie. You're the new one who fishes, aren't you? Have an onion. Good for the blood."]
[flag grandma-met: The Onion Grandma peels another onion. "Still fishing, dearie? Eat something. You're all bones."]

- Thank you, Grandma -> end
  needs: no-flag grandma-met
  set: grandma-met
  timer: grandma-gossip 2d6+2 days
- Goodbye, Grandma -> end
