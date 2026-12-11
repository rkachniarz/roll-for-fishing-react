---
id: the-bird
title: The mechanical bird
art: mechanical-bird
trigger: tap
once: false
needs: location town
needs: flag bird-on-fence
placeholder: true
# The bird hotspot on the fence (8.18, D194). Its order counts up (8.22): bird-epic and bird-cogs are what has been
# handed in, toward bird-order, the size of each. bird-orders counts the orders done and picks the bag's table:
# goblin-gear for the first, goblin-gear-2 for the second, goblin-gear-3 from the third on. The bags grow the next
# order: 3 of each the first time (mechanical-bird.md), then 5, then 8, and it stays at 8 from then on, as many as
# a year's fishing can be asked to find. One hand-in gives whatever is still wanted, as much as the player has of
# it, and never more than the order needs (the tally, docs/events.md); it is only offered while there is something
# to hand in.
---

## start
[flag bird-back: The mechanical bird holds out a little canvas bag, stamped with a cog. | The mechanical bird turns its head to you with a click. Its voice is a bird's, but flat, and ticking.]

[flag bird-back: "Delivery. One sample of our merchandise, as agreed. Thank you for your custom."] [no-flag bird-back, count bird-orders 0: "It has been established that a prospective customer has begun fishing in this lake. Kindly donate materials to receive a sample of our merchandise."] [no-flag bird-back, count bird-orders 1+: "Valued customer. Our records show continued business between us. A new order follows. Kindly donate materials."]

[no-flag bird-back: The order so far: {#bird-epic} of {#bird-order} epic fish, and {#bird-cogs} of {#bird-order} elven cogwheels.]

- Hand over what the bird still wants -> start
  needs: no-flag bird-back
  lose: fish epic tally bird-epic to bird-order
  lose: elven-cogwheel tally bird-cogs to bird-order
- That should be everything -> away
  needs: no-flag bird-back
  needs: count bird-epic bird-order+
  needs: count bird-cogs bird-order+
  clear: bird-epic
  clear: bird-cogs
  clear: bird-on-fence
  add: bird-orders 1
  timer: bird-away d6 days
- Take the bag -> bag
  needs: flag bird-back
  needs: count bird-orders 1
  gain: table goblin-gear
  clear: bird-back
  clear: bird-on-fence
  timer: bird-year 365 days
  add: bird-order 2
- Take the bag -> bag
  needs: flag bird-back
  needs: count bird-orders 2
  gain: table goblin-gear-2
  clear: bird-back
  clear: bird-on-fence
  timer: bird-year 365 days
  add: bird-order 3
- Take the bag -> bag
  needs: flag bird-back
  needs: count bird-orders 3+
  gain: table goblin-gear-3
  clear: bird-back
  clear: bird-on-fence
  timer: bird-year 365 days
- Walk on -> end

## away
The bird stuffs it all into a hatch in its chest, which should not have held half of it.

"Order complete. Expect delivery."

Its wings whirr, it lifts off the fence, and it is gone over the rooftops, ticking.

- Watch it go -> end

## bag
The bird lets go of the bag, gives one last tick, and flies off over the rooftops.

[count bird-orders 1: "Until next time, prospective customer." | "Until next year, valued customer."]

- Open the bag -> end
