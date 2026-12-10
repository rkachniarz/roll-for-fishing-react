---
id: guild-rats
title: The Guild's man
trigger: tap
once: false
needs: location sewers
placeholder: true
# The Guild's man in the sewers tapped (8.20): the order of 20 Sewer Ratfish, handed in by tally (guild-rats). The
# first order done gives the Guild token, which does nothing yet (the owner's answer); later ones give nothing, and
# the sewers' white items are the payoff. guild-orders counts the orders done.
# Set and not read yet (the Guild's orders done, for its later quests): npm run content would warn without this (8.31).
kept: guild-orders
---

## start
[flag guild-order: The man in the hood keeps count in chalk on the bricks. "Ratfish so far: {#guild-rats} of 20." | The man in the hood is cleaning his nails with a knife. "The rats are dealt with. Fish all you like; the ladder's there when you're done."]

- Hand over your Sewer Ratfish -> start
  needs: flag guild-order
  lose: fish sewer-ratfish tally guild-rats to 20
- That's twenty -> paid
  needs: flag guild-order
  needs: count guild-rats 20+
  needs: no-flag guild-paid
  clear: guild-rats
  clear: guild-order
  set: guild-paid
  add: guild-orders 1
  gain: guild-token
- That's twenty -> done
  needs: flag guild-order
  needs: count guild-rats 20+
  needs: flag guild-paid
  clear: guild-rats
  clear: guild-order
  add: guild-orders 1
- Back to it -> end

## paid
He wipes the chalk off the bricks with his sleeve and presses something cold into your hand.

"The Guild remembers its friends."

- Thank him -> end

## done
He wipes the chalk off the bricks with his sleeve. "That's the lot. We'll send for you when they're back."

- Fair enough -> end
