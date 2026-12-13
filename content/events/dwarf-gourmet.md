---
id: dwarf-gourmet
title: A dwarf with an appetite
trigger: tap
once: false
# A dwarf at the inn's corner table (D228): one of each of the 34 species the reedy shore, the swamp and the
# still water hold, handed in bit by bit (a tally each); the way to the river mouth for it. The list is every fish
# those three spots list in content/locations/lake.json: change the two together. Then the supper (8.27): four
# river-mouth fish the dwarves can't get at home, two of them thought to taste poor (docs/ideas.md, the dwarven
# caravan); done, he walks the player up the upper river (`gourmet-walk`), once it is in the demo.
face: gourmet
placeholder: true
---

## start
[no-flag gourmet-order: A stout dwarf sits alone at the corner table, a napkin tucked into his beard and an empty
plate before him. "Every cook in Ferrstad swears the finest fish come from the river. That I must taste for myself!
But first, bring me everything these shores have to offer!"]
[flag gourmet-order, no-flag gourmet-done: The dwarf sets down his fork. "Well? What have you brought me?" He runs a
thick finger down his list. Still wanted:] [flag gourmet-order, count gourmet-roach 0: · roach] [flag gourmet-order, count gourmet-rudd 0: · rudd] [flag gourmet-order, count gourmet-perch 0: · perch] [flag gourmet-order, count gourmet-yellow-perch 0: · yellow perch] [flag gourmet-order, count gourmet-pumpkinseed 0: · pumpkinseed] [flag gourmet-order, count gourmet-bluegill 0: · bluegill] [flag gourmet-order, count gourmet-golden-shiner 0: · golden shiner] [flag gourmet-order, count gourmet-tench 0: · tench] [flag gourmet-order, count gourmet-northern-pike 0: · northern pike] [flag gourmet-order, count gourmet-largemouth-bass 0: · largemouth bass] [flag gourmet-order, count gourmet-common-carp 0: · common carp] [flag gourmet-order, count gourmet-chain-pickerel 0: · chain pickerel] [flag gourmet-order, count gourmet-cassalan-pike 0: · Cassalan pike] [flag gourmet-order, count gourmet-muskellunge 0: · muskellunge] [flag gourmet-order, count gourmet-crucian-carp 0: · crucian carp] [flag gourmet-order, count gourmet-ferrstad-carp 0: · Ferrstad carp] [flag gourmet-order, count gourmet-central-mudminnow 0: · central mudminnow] [flag gourmet-order, count gourmet-weatherfish 0: · weatherfish] [flag gourmet-order, count gourmet-brown-bullhead 0: · brown bullhead] [flag gourmet-order, count gourmet-cassalan-sleeper 0: · Cassalan sleeper] [flag gourmet-order, count gourmet-mainland-eel 0: · mainland eel] [flag gourmet-order, count gourmet-bowfin 0: · bowfin] [flag gourmet-order, count gourmet-northern-snakehead 0: · northern snakehead] [flag gourmet-order, count gourmet-trahira 0: · trahira] [flag gourmet-order, count gourmet-mainland-mudminnow 0: · mainland mudminnow] [flag gourmet-order, count gourmet-common-bream 0: · common bream] [flag gourmet-order, count gourmet-silver-bream 0: · silver bream] [flag gourmet-order, count gourmet-black-crappie 0: · black crappie] [flag gourmet-order, count gourmet-ide 0: · ide] [flag gourmet-order, count gourmet-grasslands-silverside 0: · grasslands silverside] [flag gourmet-order, count gourmet-zander 0: · zander] [flag gourmet-order, count gourmet-walleye 0: · walleye] [flag gourmet-order, count gourmet-grass-carp 0: · grass carp] [flag gourmet-order, count gourmet-wels-catfish 0: · wels catfish]
[flag gourmet-done, no-flag gourmet-supper: The dwarf pats his belly. "The river mouth suits you, I hope. Now, at
home we eat trout and grayling till our beards smell of them. But some fish never swim up to Ferrstad: the sturgeon,
the sterlet. And the lamprey and the eel, which my cousins swear taste of mud. Bring me one of each and I'll be the
judge of that. They bite at night, mind, and mostly in spring."]
[flag gourmet-supper, no-flag gourmet-supper-done: The dwarf taps his empty plate. "Supper isn't served yet." Still
wanted:] [flag gourmet-supper, count gourmet-supper-sturgeon 0: · lake sturgeon] [flag gourmet-supper, count gourmet-supper-sterlet 0: · sterlet] [flag gourmet-supper, count gourmet-supper-lamprey 0: · sea lamprey] [flag gourmet-supper, count gourmet-supper-eel 0: · mainland eel]
[flag gourmet-supper-done: The dwarf folds his napkin. "Meet me at the river mouth, friend. My kin have a path
upriver, and I'll walk you up it myself."]

- One of everything? I'll see what I can catch -> end
  needs: no-flag gourmet-order
  set: gourmet-order
- Hand over what he still lacks -> start
  needs: flag gourmet-order
  lose: fish roach tally gourmet-roach to 1
  lose: fish rudd tally gourmet-rudd to 1
  lose: fish perch tally gourmet-perch to 1
  lose: fish yellow-perch tally gourmet-yellow-perch to 1
  lose: fish pumpkinseed tally gourmet-pumpkinseed to 1
  lose: fish bluegill tally gourmet-bluegill to 1
  lose: fish golden-shiner tally gourmet-golden-shiner to 1
  lose: fish tench tally gourmet-tench to 1
  lose: fish northern-pike tally gourmet-northern-pike to 1
  lose: fish largemouth-bass tally gourmet-largemouth-bass to 1
  lose: fish common-carp tally gourmet-common-carp to 1
  lose: fish chain-pickerel tally gourmet-chain-pickerel to 1
  lose: fish cassalan-pike tally gourmet-cassalan-pike to 1
  lose: fish muskellunge tally gourmet-muskellunge to 1
  lose: fish crucian-carp tally gourmet-crucian-carp to 1
  lose: fish ferrstad-carp tally gourmet-ferrstad-carp to 1
  lose: fish central-mudminnow tally gourmet-central-mudminnow to 1
  lose: fish weatherfish tally gourmet-weatherfish to 1
  lose: fish brown-bullhead tally gourmet-brown-bullhead to 1
  lose: fish cassalan-sleeper tally gourmet-cassalan-sleeper to 1
  lose: fish mainland-eel tally gourmet-mainland-eel to 1
  lose: fish bowfin tally gourmet-bowfin to 1
  lose: fish northern-snakehead tally gourmet-northern-snakehead to 1
  lose: fish trahira tally gourmet-trahira to 1
  lose: fish mainland-mudminnow tally gourmet-mainland-mudminnow to 1
  lose: fish common-bream tally gourmet-common-bream to 1
  lose: fish silver-bream tally gourmet-silver-bream to 1
  lose: fish black-crappie tally gourmet-black-crappie to 1
  lose: fish ide tally gourmet-ide to 1
  lose: fish grasslands-silverside tally gourmet-grasslands-silverside to 1
  lose: fish zander tally gourmet-zander to 1
  lose: fish walleye tally gourmet-walleye to 1
  lose: fish grass-carp tally gourmet-grass-carp to 1
  lose: fish wels-catfish tally gourmet-wels-catfish to 1
- That is all of them -> done
  needs: no-flag gourmet-done
  needs: count gourmet-roach 1+
  needs: count gourmet-rudd 1+
  needs: count gourmet-perch 1+
  needs: count gourmet-yellow-perch 1+
  needs: count gourmet-pumpkinseed 1+
  needs: count gourmet-bluegill 1+
  needs: count gourmet-golden-shiner 1+
  needs: count gourmet-tench 1+
  needs: count gourmet-northern-pike 1+
  needs: count gourmet-largemouth-bass 1+
  needs: count gourmet-common-carp 1+
  needs: count gourmet-chain-pickerel 1+
  needs: count gourmet-cassalan-pike 1+
  needs: count gourmet-muskellunge 1+
  needs: count gourmet-crucian-carp 1+
  needs: count gourmet-ferrstad-carp 1+
  needs: count gourmet-central-mudminnow 1+
  needs: count gourmet-weatherfish 1+
  needs: count gourmet-brown-bullhead 1+
  needs: count gourmet-cassalan-sleeper 1+
  needs: count gourmet-mainland-eel 1+
  needs: count gourmet-bowfin 1+
  needs: count gourmet-northern-snakehead 1+
  needs: count gourmet-trahira 1+
  needs: count gourmet-mainland-mudminnow 1+
  needs: count gourmet-common-bream 1+
  needs: count gourmet-silver-bream 1+
  needs: count gourmet-black-crappie 1+
  needs: count gourmet-ide 1+
  needs: count gourmet-grasslands-silverside 1+
  needs: count gourmet-zander 1+
  needs: count gourmet-walleye 1+
  needs: count gourmet-grass-carp 1+
  needs: count gourmet-wels-catfish 1+
- Sturgeon, sterlet, lamprey, eel. I'll see what bites -> end
  needs: flag gourmet-done
  needs: no-flag gourmet-supper
  set: gourmet-supper
- Hand over the fish for his supper -> start
  needs: flag gourmet-supper
  lose: fish lake-sturgeon tally gourmet-supper-sturgeon to 1
  lose: fish sterlet tally gourmet-supper-sterlet to 1
  lose: fish sea-lamprey tally gourmet-supper-lamprey to 1
  lose: fish mainland-eel tally gourmet-supper-eel to 1
- Supper is served -> supper
  needs: flag gourmet-supper
  needs: no-flag gourmet-supper-done
  needs: count gourmet-supper-sturgeon 1+
  needs: count gourmet-supper-sterlet 1+
  needs: count gourmet-supper-lamprey 1+
  needs: count gourmet-supper-eel 1+
- Not now -> end

## done
The dwarf tastes the last of them, closes his eyes and sighs. "The lake is not half bad. But the river, now..." He
draws you a map on his napkin: a path along the shore, down to where the river meets the lake. "Go and see the
river mouth. Tell me what bites."

- I will -> end
  set: gourmet-done
  gain: 250 xp
  open: river
  learn: spot river river-mouth

## supper
The dwarf eats in silence: the sturgeon first, then the sterlet, then, with a frown, the lamprey and the eel. At last
he wipes his beard. "My cousins are wrong about the eel. Don't tell them I said so." He pushes back his chair. "You've
earned the path. Meet me at the river mouth and I'll walk you up it."

- I'll be there -> end
  set: gourmet-supper-done
  gain: 250 xp
