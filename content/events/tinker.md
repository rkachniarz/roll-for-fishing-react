---
id: tinker
title: The Tinker's workshop
trigger: arrive
once: false
needs: location town
needs: spot tinker
face: scrap-dealer
placeholder: true
---

## start
[vendor tinker open: The forge ticks as it cools. Vices, jigs and half-made contraptions hang on every wall. The Tinker looks up from his bench, leaning on the crutch he made himself. "Something on your mind? I can make it for ya."]
[vendor tinker asleep: The shutters are down and the forge is cold. Someone is snoring in the back.]
[vendor tinker away: A slate hangs on the door: "Out on a job. Leave the scrap by the door and I'll know it's you."]
[vendor tinker closed: The workshop is shut. A slate on the door says: "Sundays I rest the leg."]

- Let's trade -> end
  needs: vendor tinker open
  shop: tinker
- Leave -> end
