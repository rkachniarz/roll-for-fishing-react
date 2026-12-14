---
id: old-cat
title: The old cat
trigger: tap
once: false
# The old cat on the square (8.9, D251; docs/ideas.md, "The trust arc", steps 2 to 4). Fed one fish a day, the day
# from sunrise (`timer: cat-fed till sunrise`, D249): a poor or common fish +1, uncommon +2, rare +3 on `cat-trust`;
# epic and legendary are never asked for. Trust never drops; a missed day costs nothing. Its stage picks where its
# hotspot sits on the square (content/locations/town.json) and what it does here: Stranger 0 to 2, Wary 3 to 5,
# Curious 6 to 9, Friend 10 to 13. At 14 the hotspot by the inn's door starts old-cat-trusts instead.
needs: location town
needs: flag cat-met
needs: no-flag cat-at-inn
art: old-cat
placeholder: true
---

## start
[count cat-trust 0..2: The old black tom sits on the far side of the square, by the wall, and watches you with its
yellow eyes. It doesn't come any nearer.]
[count cat-trust 3..5: The old cat sits midway across the square. When you look at it, it looks away, but it doesn't
leave.]
[count cat-trust 6..9: The old cat sits nearer the inn now, waiting for you.]
[count cat-trust 6..9, no-timer cat-fed: It meows once, low and cracked.]
[count cat-trust 10..13: The old cat sits by the inn's door, looking in at the fire. It purrs when you come near.]
[timer cat-fed: It has eaten today. It licks its torn ear clean and pays you no mind.]

- Toss it a scrawny fish -> fed
  needs: no-timer cat-fed
  needs: fish poor
  lose: fish poor
  add: cat-trust 1
  timer: cat-fed till sunrise
- Toss it a fish -> fed
  needs: no-timer cat-fed
  needs: fish common
  lose: fish common
  add: cat-trust 1
  timer: cat-fed till sunrise
- Give it a good fish -> fed
  needs: no-timer cat-fed
  needs: fish uncommon
  lose: fish uncommon
  add: cat-trust 2
  timer: cat-fed till sunrise
- Give it a rare fish -> fed
  needs: no-timer cat-fed
  needs: fish rare
  lose: fish rare
  add: cat-trust 3
  timer: cat-fed till sunrise
- Leave it be -> end

## fed
[count cat-trust 1..2: You step back. Only when you are well away does it creep up, snatch the fish and carry it
off behind the well.]
[count cat-trust 3..5: It eats in front of you, a tail's length away, one eye on you the whole time.]
[count cat-trust 6..9: It eats at your feet, then sits and washes its face.]
[count cat-trust 10..13: It eats, then rubs its scarred head once against your boot, purring.]
[count cat-trust 14+: It eats, and then it doesn't walk off. It sits by the inn's door, looks up at you, and waits.]

- See you tomorrow -> end
