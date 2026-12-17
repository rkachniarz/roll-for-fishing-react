---
id: old-cat-meets
title: An old cat
trigger: arrive
# The old cat's first meeting (8.9, D251; docs/ideas.md, "The trust arc", step 1): the first time the player walks
# onto the square with fish in the bucket, the cat has smelled them. Feeding it here counts as the day's fish, as
# on the square (old-cat): a poor or common fish +1, uncommon +2, rare +3; epic and legendary never asked for.
# `cat-met` is the player's (D262, content/rules/player.json): a new character finds the cat already met, so the
# first meeting isn't played again.
needs: no-flag cat-met
needs: location town
needs: spot square
needs: fish
art: old-cat
placeholder: true
---

## start
Something has followed you onto the square: an old black tom, ragged, one ear torn, its yellow eyes on your bucket.
It keeps its distance. When you stop, it stops.

- Toss it a scrawny fish -> fed
  needs: fish poor
  set: cat-met
  lose: fish poor
  add: cat-trust 1
  timer: cat-fed till sunrise
- Toss it a fish -> fed
  needs: fish common
  set: cat-met
  lose: fish common
  add: cat-trust 1
  timer: cat-fed till sunrise
- Toss it a good fish -> fed
  needs: fish uncommon
  set: cat-met
  lose: fish uncommon
  add: cat-trust 2
  timer: cat-fed till sunrise
- Toss it a rare fish -> fed
  needs: fish rare
  set: cat-met
  lose: fish rare
  add: cat-trust 3
  timer: cat-fed till sunrise
- Leave it be -> end
  set: cat-met

## fed
The fish lands on the cobbles between you. The cat doesn't move until you have stepped well back; then it creeps
up, takes the fish and carries it off behind the well.

- Off you go, then -> end
