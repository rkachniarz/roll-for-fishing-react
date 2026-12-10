---
id: fish-cant-swim
title: A fish that can't swim
again: 5 days
placeholder: true
# The first minigame (14.1): "Help the fish" plays fish-swim, the fish through the reeds to its supper; "Try to catch
# it" is a catch roll there and then. The reedy shore's draw of the meter, in its own events list in
# content/locations/lake.json. Helped, it eats its fill and joins the pool here at the biggest a pumpkinseed grows,
# and catching it later starts swimmer-caught.md (14.2). The species, the reward and how often it comes back are
# placeholders, listed under CR-10 in DEV_PLAN.md.
# Set and not read yet (a record of the fish helped, for a quest to come): npm run content would warn without this (8.31).
kept: helped-swimmer
---

## start
A pumpkinseed flops about in the shallows between the reeds, fins going every which way and none of them helping.

"You there, fisherman! I never learnt to swim, and my supper's on the far side of those reeds. Help a fish out?"

- Help the fish -> made-it
  play: fish-swim pumpkinseed else sank
- Try to catch it -> landed
  catch: pumpkinseed else got-away

## made-it
The pumpkinseed shoots out past the last of the reeds and into a cloud of midge larvae, gulping. It eats and eats,
and by the time it's done it's the biggest pumpkinseed you have ever seen.

"Much obliged, fisherman! I'll tell the others you're one of the good ones."

- Enjoy your supper -> end
  gain: 1 luck
  gain: 25 xp
  set: helped-swimmer
  pool: pumpkinseed biggest event swimmer-caught

## sank
The pumpkinseed tangles in the reeds and sinks, sulking, to the bottom. It won't be reaching its supper today.

- Poor thing -> end

## landed
It flaps in your hands, more indignant than afraid, and into the bucket it goes.

- Back to fishing -> end

## got-away
It slips out of your grip and darts off between the reeds, swimming perfectly well, you can't help noticing.

- The cheek of it -> end
