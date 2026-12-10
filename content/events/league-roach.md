---
id: league-roach
title: A roach with a future
again: 5 days
needs: no-flag league-roach
placeholder: true
# The racing league (14.5): the way in, in place of the roach's dare (roach-race, retired). The reedy shore's draw of
# the meter, in its own events list in content/locations/lake.json. Let go, the roach is the player's racer: every
# league race puts the player in its fins (league-race-1 to league-race-5). Kept, nothing; it comes again in 5 days.
# The words are placeholders, listed under CR-10 in DEV_PLAN.md.
---

## start
Your line goes taut, and up comes a roach. It doesn't thrash. It hangs from the hook, looks you in the eye, and
clears its throat.

"Before you reach for the pan, fisherman: I'm not supper. I'm a racer. Fastest fins in the reeds, me, and the League
starts any day now. Let me go, and I'll make it worth your while."

- Let it go -> deal
  set: league-roach
- Into the bucket with you -> kept

## deal
The roach slips off the hook and turns a neat circle at your boots.

"Here's how it works. When a racer comes calling, the water fizzes, and you're in my fins: your nerve, my tail. We
win together. Don't come looking for them. They'll find us."

- Good luck, little racer -> end

## kept
You reach for it, and it wriggles free with a flick of the tail, gone before your hand closes.

"Your loss, fisherman! Think it over."

- Hm -> end
