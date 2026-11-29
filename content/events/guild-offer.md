---
id: guild-offer
title: A man in the shade
trigger: tap
once: false
needs: location town
needs: spot square
placeholder: true
# The thief hotspot on the street tapped (8.20): the Guild's offer, the first time and on every return. "Yes" puts
# a sack over the player's head: an hour passes and they wake in the sewers, held there (lock:) until they climb the
# ladder (sewer-ladder.md). guild-down keeps the night's pop-up (nightfall.md) from calling them to town meanwhile.
# Each trip sets an order for 20 Sewer Ratfish (guild-order; an order not yet done carries on, its count kept in
# guild-rats) and the next return on a random day of the next half of the year (guild-call), so he comes at most
# twice a year.
---

## start
[count guild-trips 0: The man in the hood doesn't look at you. He speaks low, to the street: "The Thieves' Guild has need of your services. Will you come with me?" | The man in the hood doesn't look at you. "The rat problem has returned." He tilts his head towards the dark end of the street.]

- Yes -> sack
  clear: guild-wait
  add: guild-trips 1
  set: guild-order
  set: guild-down
  timer: guild-call next half-year
  wait: 1 hours
  go: sewers
  lock:
- Not tonight -> end

## sack
A burlap sack comes down over your head. Rough hands, a long walk, steps going down, and a smell that gets worse
with every one.

An hour later the sack comes off. You are on a wet ledge by brown water, under the City, and the man in the hood is
leaning on a ladder.

[count guild-trips 1: "Deal with the rats for us: twenty Sewer Ratfish. Anything else you pull out is yours to keep. The ladder takes you up to the square when you're done." | "Twenty of them, same as before. The ladder's where you left it."]

- Get to work -> end
