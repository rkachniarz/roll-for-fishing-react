---
id: junk-collector
title: A ragpicker at the water
once: false
face: junk-collector
needs: no-timer junk-away
placeholder: true
# The junk collector (8.12, D180, D200): a rare draw of the meter at the swamp, the reedy shore and the pond (still
# water), the three spots' own events lists in content/locations/lake.json, never in town. Every way out sets
# junk-away for 4d10 + 10 days, so once she has come she is out of the draw that long, traded with or not, or with
# nothing to trade. Each trade tells one of her ten lake tales she hasn't told yet, at random (pick: junk-tale, D204);
# after the last she has told all she knows. With no junk in the bags she only asks for some: no trade, no tale. The
# opening words on the first meeting are the owner's (docs/ideas.md).
---

## start
[no-flag met-junk-collector: A woman in a coat of a hundred patches comes picking along the shore, a sack over her
shoulder that clinks with every step. She stops, looks at your rod, and laughs. |
The ragpicker comes along the shore again, her sack clinking, and stops beside you as if she never left.]

[no-flag met-junk-collector: "Only a fool would fish in these waters! But if you're already doing it... you'll be
pulling up rubbish. I'll take it off your hands. All of it. I've better things for you." |
"Still fishing? Still a fool, then. Got any rubbish for me?"]

[no-junk: She peers into your bags, sniffs, and shakes her head. "Nothing? Fish I don't want. Junk, fool. Bring me
junk next time."]

- Hand over your junk -> tale
  needs: junk
  trade: junk junk-collector
  pick: junk-tale 10
  set: met-junk-collector
  timer: junk-away 4d10+10 days
- [junk: Not today | Next time, then] -> end
  set: met-junk-collector
  timer: junk-away 4d10+10 days

## tale
She stuffs it all into her sack without looking, presses something better into your hands, and settles on a stone
to talk, eyes on the water.

[count junk-tale 1: "They'll tell you this lake has no bottom. Wrong. It has a floor, and the floor has streets."]
[count junk-tale 2: "Ever wonder why nothing burns down by the water? Throw a coal in. Watch what the water does
to it."]
[count junk-tale 3: "Before the water there was a valley. Before your sort there were other folk in it. Taller.
Ruder. Fond of their own reflections."]
[count junk-tale 4: "Those cogwheels you keep hooking? Elves made those. Elves made everything, and told everyone
so."]
[count junk-tale 5: "The elves had a fire problem. Big fire, from the sky, with wings on. Lasted longer than any
king you could name."]
[count junk-tale 6: "They fixed it, too. Clever folk. Water that eats fire. Every drop in the valley, and every
elf who drank it, and no dragon could singe a hair."]
[count junk-tale 7: "A hundred years they crowed about it. Pride's heavy. Carry enough of it and it sinks you."]
[count junk-tale 8: "Then the sky went dark with wings again, and the elves cheered. A hunt, they thought.
Fools fishing in the wrong water."]
[count junk-tale 9: "Not the same dragons, those. These breathed water, ice and steam. The mountains fell on the
sea side, and the rain didn't stop."]
[count junk-tale 10: "So the valley filled, and here's your lake. The capital's still down there, under all that.
Your hook's touched its roofs, I'd wager, and never known it."]
[count junk-tale 0: "No more stories. I've told you all I know. The lake can tell you the rest, if you fish long
enough."]

- Thank her -> end
