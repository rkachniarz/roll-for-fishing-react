---
id: old-cat-trusts
title: The old cat
trigger: tap
once: false
# The naming and the way into the inn (8.9, D250, D251; docs/ideas.md, "The trust arc", steps 6 and 7). The first
# slide's words are the owner's (2026-12-13), kept exactly; the innkeeper's "Fine. It can have the hearth. Not the
# stew." is in ideas.md too. The rest is Claude's. `name: cat` asks the player for a name, read as {cat} from then
# on. Once named, every way on ends with the cat at the inn (`cat-at-inn`), so a half-done naming can't strand it.
needs: location town
needs: count cat-trust 14+
needs: no-flag cat-at-inn
art: old-cat
placeholder: true
---

## start
The cat looks in your eyes and blinks slowly. You can feel what it asks of you. >>Name me, {race}<<

- Name it -> named
  needs: no-flag cat-named
  name: cat
  set: cat-named
- Go on -> named
  needs: flag cat-named
- Not yet -> end

## named
"{cat}." The cat blinks again, slow, as if to say it will do. Then it gets up, stretches each back leg in turn, and
walks to the inn's door. It looks back at you once.

- Open the door for {cat} -> larder

## larder
{cat} slips past your legs, under the tables, past the bar, and straight to the little door under the stairs.

"Oi! Not in my larder, you..." the innkeeper starts. A crash of pans, a squeal, then quiet. {cat} comes out with
the larder rat in its jaws, a fat one with a tail as long as the cat's own, and lays it at the innkeeper's feet.

- Look at the innkeeper -> hearth

## hearth
The innkeeper looks at the rat, then at the cat, then at you, for a long time. "Fine. It can have the hearth. Not
the stew."

{cat} is already curled up on the rug by the fire.

- Thank you -> end
  set: cat-at-inn
  go: town inn
