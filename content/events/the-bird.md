---
id: the-bird
title: The mechanical bird
trigger: tap
once: false
needs: location town
needs: flag bird-on-fence
placeholder: true
# The bird hotspot on the fence (8.18, D194). Its order counts down in bird-epic-left and bird-cogs-left, set by
# the event that brought it (mechanical-bird.md, mechanical-bird-again.md); bird-orders counts the orders done and
# picks the bag's table: goblin-gear for the first, goblin-gear-2 for the second, goblin-gear-3 from the third on.
# The second and later bags put one of each on the counters, so the next order is 5 of each (4 + 1).
---

## start
[flag bird-back: The mechanical bird holds out a little canvas bag, stamped with a cog. | The mechanical bird turns its head to you with a click. Its voice is a bird's, but flat, and ticking.]

[flag bird-back: "Delivery. One sample of our merchandise, as agreed. Thank you for your custom."] [no-flag bird-back, count bird-orders 0: "It has been established that a prospective customer has begun fishing in this lake. Kindly donate materials to receive a sample of our merchandise."] [no-flag bird-back, count bird-orders 1+: "Valued customer. Our records show continued business between us. A new order follows. Kindly donate materials."]

[no-flag bird-back: Still wanted: {#bird-epic-left} epic fish and {#bird-cogs-left} elven cogwheels.]

- Hand over an epic fish -> start
  needs: no-flag bird-back
  needs: count bird-epic-left 1+
  needs: fish epic 1
  lose: 1 fish epic
  add: bird-epic-left -1
- Hand over an elven cogwheel -> start
  needs: no-flag bird-back
  needs: count bird-cogs-left 1+
  needs: item elven-cogwheel
  lose: elven-cogwheel
  add: bird-cogs-left -1
- That should be everything -> away
  needs: no-flag bird-back
  needs: count bird-epic-left 0-
  needs: count bird-cogs-left 0-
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
- Take the bag -> bag
  needs: flag bird-back
  needs: count bird-orders 2
  gain: table goblin-gear-2
  clear: bird-back
  clear: bird-on-fence
  timer: bird-year 365 days
  add: bird-epic-left 1
  add: bird-cogs-left 1
- Take the bag -> bag
  needs: flag bird-back
  needs: count bird-orders 3+
  gain: table goblin-gear-3
  clear: bird-back
  clear: bird-on-fence
  timer: bird-year 365 days
  add: bird-epic-left 1
  add: bird-cogs-left 1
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
