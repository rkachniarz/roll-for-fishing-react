---
id: junk-collector
title: A ragpicker at the water
once: false
face: junk-collector
needs: no-timer junk-away
placeholder: true
# The junk collector (8.12, D180, D200): a rare draw of the meter at the swamp, the reedy shore and the pond (still
# water), the three spots' own events lists in content/locations/lake.json, never in town. Every way out sets
# junk-away for 4d10 + 10 days, so once she has come she is out of the draw that long, traded with or not. Each trade
# tells the next of her lake tales, in order, counted by junk-tales; after the last she has no more. The opening
# words on the first meeting are the owner's (docs/ideas.md).
---

## start
[no-flag met-junk-collector: A woman in a coat of a hundred patches comes picking along the shore, a sack over her
shoulder that clinks with every step. She stops, looks at your rod, and laughs. |
The ragpicker comes along the shore again, her sack clinking, and stops beside you as if she never left.]

[no-flag met-junk-collector: "Only a fool would fish in these waters! But if you're already doing it... you'll be
pulling up rubbish. I'll take it off your hands. All of it. I've better things for you." |
"Still fishing? Still a fool, then. Got any rubbish for me?"]

- Hand over your junk -> tale
  trade: junk junk-collector
  add: junk-tales 1
  set: met-junk-collector
  timer: junk-away 4d10+10 days
- Not today -> end
  set: met-junk-collector
  timer: junk-away 4d10+10 days

## tale
She stuffs it all into her sack without looking, presses something better into your hands, and settles on a stone
to talk, eyes on the water.

[count junk-tales 1: "They'll tell you this lake has no bottom. Wrong. It has a floor, and the floor has streets."]
[count junk-tales 2: "Ever wonder why nothing burns down by the water? Throw a coal in. Watch what the water does
to it."]
[count junk-tales 3: "Before the water there was a valley. Before your sort there were other folk in it. Taller.
Ruder. Fond of their own reflections."]
[count junk-tales 4: "Those cogwheels you keep hooking? Elves made those. Elves made everything, and told everyone
so."]
[count junk-tales 5: "The elves had a fire problem. Big fire, from the sky, with wings on. Lasted longer than any
king you could name."]
[count junk-tales 6: "They fixed it, too. Clever folk. Water that eats fire. Every drop in the valley, and every
elf who drank it, and no dragon could singe a hair."]
[count junk-tales 7: "A hundred years they crowed about it. Pride's heavy. Carry enough of it and it sinks you."]
[count junk-tales 8: "Then the sky went dark with wings again, and the elves cheered. A hunt, they thought.
Fools fishing in the wrong water."]
[count junk-tales 9: "Not the same dragons, those. These breathed water, ice and steam. The mountains fell on the
sea side, and the rain didn't stop."]
[count junk-tales 10: "So the valley filled, and here's your lake. The capital's still down there, under all that.
Your hook's touched its roofs, I'd wager, and never known it."]
[count junk-tales 11+: "No more stories. I've told you all of it. The lake can tell you the rest, if you fish long
enough."]

- Thank her -> end
