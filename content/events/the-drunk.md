---
id: the-drunk
title: A drunk at the table
trigger: tap
once: false
# One of the three ways to the swamp (8.30, D231): a drunk at the inn's table in the evenings. His tale shows the
# swamp and sets swamp-way, closing the other two, and drunk-told, which puts body-in-the-bog in the swamp's draw:
# the carpet holds the man he names, {stranger}, rolled from the game's seed and the label carpet-man. Once the bog
# has happened (drunk-gone), he is gone from the inn. Another way won first: he only snores.
needs: location town
needs: spot inn
stranger: carpet-man human m
face: drunk
placeholder: true
---

## start
[no-flag swamp-way: A man slumped over the table lifts his head and squints at you. "Shh. Shh! You know
{stranger}? Course you don't. Nobody knows {stranger}. Not anymore." He giggles into his mug.]
[flag drunk-told: The drunk stares into his mug. "Never said a word about any swamp. Not a word."]
[flag swamp-way, no-flag drunk-told: The drunk is snoring into his mug.]

- Who is {stranger}? -> tale
  needs: no-flag swamp-way
- Leave him be -> end

## tale
"Cheated at dice, he did. Up at the horse farm. Loaded bones! So they beat him blue, and then... then we..." He makes
a rolling motion with both hands, nearly knocks over his mug, and leans close. "The swamp. Out past the reeds. Nobody
goes to the swamp. Don't tell."

- I won't tell. -> end
  learn: spot lake swamp
  set: swamp-way
  set: drunk-told
