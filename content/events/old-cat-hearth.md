---
id: old-cat-hearth
title: {cat} by the fire
trigger: tap
once: false
# The old cat asleep on the rug by the inn's fire, for good (8.9, D252): tapped any time to pet it, the petting
# minigame (`play: cat-petting`). Only the first good petting of a day, from sunrise (`timer: cat-petted till
# sunrise`, D249), gives "Warm and Calm"; later visits are for comfort. A visit that didn't fill the meter gives
# nothing, and can be tried again.
needs: location town
needs: spot inn
needs: flag cat-at-inn
art: old-cat
placeholder: true
---

## start
{cat} is asleep on the rug before the fire, a black heap breathing slow.[timer cat-petted: It has had its fuss
today, but it won't say no to more.]

- Pet {cat} -> warm
  needs: no-timer cat-petted
  play: cat-petting else dreams
- Pet {cat} -> purring
  needs: timer cat-petted
  play: cat-petting else dreams
- Let it sleep -> end

## warm
You leave {cat} to its dreams, its purr still in your hands. Warm and Calm.

- Get up quietly -> end
  buff: warm-and-calm
  timer: cat-petted till sunrise

## purring
You leave {cat} to its dreams, its purr still in your hands.

- Get up quietly -> end

## dreams
You leave {cat} to its dreams.

- Get up quietly -> end
