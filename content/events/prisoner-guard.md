---
id: prisoner-guard
title: A guard on the shore
trigger: needs
needs: spot reedy-shore
needs: timer-done guard
placeholder: true
# The escaped prisoner's guard (8.18). Giving the man up raises guard-rep and sets bounty-board, for the guards'
# bounty board to come; keeping quiet sets guild-path, and the marked stone's pouch comes a few casts later
# (the-marked-stone.md). Either is an act on the player's standing (8.39, D261): hiding him a green act, raising the
# Wildlands and lowering the Kingdom and the City; giving him up the other way.
# Set and not read yet (for the guards' bounty board and the Guild, to come): npm run content would warn without this (8.31).
kept: guard-rep bounty-board guild-path
---

## start
Boots squelch along the shore. A guard in a dented helmet, spear in hand, looks you over, then looks at the reeds.

"A prisoner got loose from the convoy. Chains on him, mad eyes. You seen him?"

- Point at the reeds -> given-up
  clear: guard
  add: guard-rep 1
  set: bounty-board
  act: turned-in-runaway
- "Nobody's been by." -> kept-quiet
  clear: guard
  set: guild-path
  timer: guild-stone d6+2 casts
  act: hid-runaway

## given-up
The guard wades in. A shout, a splash, a rattle of chain, and he comes back hauling the man by the collar.

"The watch won't forget this. Come by the guard post some time; there's always work for a sharp pair of eyes."

- Just doing my part -> end

## kept-quiet
The guard grunts and moves on down the shore. When his boots have gone quiet, a hand reaches out of the reeds and
sets a flat stone on the bank beside you. Scratched into it is a sign: an open hand over a closed eye.

Then the reeds are still.

- Remember the stone -> end
