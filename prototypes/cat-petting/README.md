# The old cat: petting prototype

A stand-alone minigame page made with the minigame-prototype skill (D227), ready to port with the `minigame-port`
skill. The owner has approved it as finished (2026-12-12).

**Not here:** the port's plan (`DEV_PLAN.md`, 8.9), the game's own art rules (`docs/art.md`), the background's art
direction (`hearth-research.md` beside this file).

The old cat (8.9) sleeps by the inn's fire. Tapping it opens this close-up. You hold and drag to pet: scritches on the
cheeks, chin and behind the ears, long slow strokes along the back with the fur, and strokes or circles on the belly
when it shows. About 20 s of good petting gives the buff "Warm and Calm". There's no score and no losing, and the
Leave button bottom right ends the visit any time.

- `cat-petting.html`: the page, one self-contained file. Its SPEC comment at the top holds the whole spec, the
  placeholders and "Needs from the game". Open it in a browser to play. `#seed=N` replays a seed and `#day` starts
  in daylight.
- `hearth-research.md`: research and art direction for the background (the hearth, the stew pot on its crane,
  the fire at night).
- `art/`: the scripts that drew the art as code. They were run from a scratch folder, so the `/tmp/cat/...` paths
  inside them need pointing at this folder to run again.
  - `kit.py`, `feat.py`, `loaf.py`, `others.py`, `side.py`, `export.py` draw the cat's four poses (curled, loaf,
    rolling, side), each normal and pleased, breathing in and out. They write `cat-poses.json`, which the page
    embeds as `CAT_ART`.
  - `hearth.py` draws the background: one drawing lit two ways, day and night, each as a picture plus a front layer
    (the pots and firedogs) drawn over the animated flames. `backdrop.js` is the page's BACKDROP section, and
    `assemble.py` puts the pictures into it as `data:` URLs.

The owner's reference photos are kept in the project's files, not here.
