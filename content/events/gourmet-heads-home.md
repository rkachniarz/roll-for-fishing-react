---
id: gourmet-heads-home
title: Back to the inn
trigger: needs
needs: timer-done gourmet-walk
# 8.27: the dwarf's walk (`gourmet-walk`) is over: he heads back to his table at the inn. Leaving the upper river
# first ends the timer without this ever showing (`while here`); he is back at the inn either way.
face: gourmet
placeholder: true
---

## start
The dwarf reels in, empty-handed and content. "That's my belly telling me it's time for the inn. You know the way
now, friend. Mind the rune stone."

- Thank him -> end
  clear: gourmet-walk
