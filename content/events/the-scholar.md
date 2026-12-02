---
id: the-scholar
title: A scholar at the inn
trigger: tap
once: false
# A guest at the inn's round table while the player holds a lorebook page, until the hand-in (13.12, D203).
needs: set old-lorebook 1
needs: no-flag lorebook-given
face: scholar
placeholder: true
---

## start
A thin figure in ink-stained robes looks up from the round table, a candle burning low beside his notes. "You've
found pages of the old lorebook. I'd give a great deal for the whole of it."

- Hand over all three pages -> thanks
  needs: set old-lorebook all
  lose: set old-lorebook
  gain: 100 xp
  gain: 10 worms
  set: lorebook-given
- Not yet -> end

## thanks
"At last. The valley, the dragons, the flood: it's all here." The scholar presses a purse of bait into your hands,
gathers his notes and is gone before his candle goes out.

- Farewell -> end
