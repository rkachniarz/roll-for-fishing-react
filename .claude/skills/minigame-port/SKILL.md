---
name: minigame-port
description: Port a minigame prototype the owner made in Claude Desktop (the minigame-prototype skill, D227) into the game as an event's `play:` minigame - rules, drawing, page, words, event, tests, verify check, art-sheet testbed, docs. Use when the owner hands over a stand-alone minigame page, or asks to bring one into the game.
---

# A prototype to a minigame

The owner finds the fun in a stand-alone page made with the Claude Desktop skill `minigame-prototype` (its source is
`tools/minigame-skill/`, built by `npm run minigame-skill` into `dist/minigame-kit/`, published by Pages at
`/minigame-kit/` so the Desktop side can check for a newer build). After a port that changes what the reference
shows (a new fish, a newly painted spot, a new minigame), the next push to Pages brings the kit up to date by itself. That page is already in the game's shape: a 256 × 256 play
area, the game's own `rng.js` and dice, pure `start` / `step` / `tap` rules, one `KNOBS` object, `run.fx` for what is
shown once, and a SPEC comment at the top. Porting it is mostly moving sections into place. **The feel must not
change:** keep its numbers and its order of draws exactly, so a seed plays the same game in both.

fish-bombs (14.3, D209) is the model for everything below. It was ported from a page made before the skill, so it
also shows the extra work the skill now saves. Read the Minigames area in `docs/areas.md` first.

## 1. Read and ask

- The owner puts the page in `drafts/` (local only). Read it whole: the SPEC comment, then each section.
- **Check the contract** (`tools/minigame-skill/SKILL.md`, "The contract"): no `Math.random` / `Date.now` /
  `performance.now` in RULES, the RNG section untouched (diff it against `src/rng.js` and `src/dice.js`), walls from
  `view`, every number in KNOBS. Whatever breaks it gets rewritten in the port. Tell the owner what and why.
- **Ask, multiple choice, recommendation first:** the event around it (which spot, the meter, the choice's words that
  don't give the game away, what a win and a loss do), spot or own view if the spec doesn't say, anything under
  "Needs from the game", and every (guess) knob that matters to the feel.
- **Record the decision** in `docs/decisions.md` (the next D-number), like D209: the game, its view, its rolls, what
  was kept from the prototype and what changed. Add a task to DEV_PLAN.md's Phase 14, and the placeholder art under
  its CR task (CR-21 for minigame art).

## 2. Rules: `src/engine/minigames.js`

- Its id (the spec's name) into `MINIGAMES`.
- `rollMinigame`: a branch rolling **one seed** from the `minigames` stream, as fish-bombs:
  `{ gaps: [], seed: dice.getRandomNumber(1, 0xffffffff) }`. No new stream, so no new save version (D53).
- **KNOBS** becomes one `@knob` object named after the game in capitals (`FISH_BOMBS`), with the same keys and
  numbers. Keep each comment; "(owner)" becomes "the owner's" and "(guess)" "Claude's guess" (fish-bombs' style).
- **RULES** becomes `<game>Start`, `<game>Step`, `<game>Tap` (camelCase from the id: `bombStart`), with JSDoc types
  for the run (`@typedef … BombRun`). Change only the names: `draw`, `show` and the die helper come over as they are
  (`draw` and `tossDie` in fish-bombs). A die is `diceFor(rng).roll20()` from `../dice.js` (D5); if the prototype
  needs one the game hasn't got, add it to `src/dice.js` as a named function. `start(seed, view)` becomes whatever
  the game can give: `view.horizon` is `scene.horizon()`, the walls `scene.edges()`.
- The header comment gets a paragraph for the game and its `Trap:` lines stay true.

## 3. Drawing: `src/scene/minigames.js`

- **DRAW** becomes `draw<Game>Run(g, run, left, right)` like `drawBombRun`: `px(x, y, w, h, c, a)` becomes
  `g.rect(x, y, w, h).fill({ color: c, alpha: a })`, `pattern` is already there, `COLOURS` becomes a const named after
  the game (`BOMB`), marked as placeholders (CR-21). It returns the shake if the game shakes.
- **View:** over a spot, nothing behind it (`paint` returns early, as for fish-bombs); the prototype's
  `SPOT_PICTURE` was only a stand-in. A view of its own: a backdrop in `paint`, as fish-swim's water, drawn from the
  prototype's BACKDROP. **A new angle (top down, a board…) is expected work, not a defect** (D227): its backdrop and
  sprites become new drawings in the game's style (`docs/art.md`), each a placeholder under CR-21 until the owner
  draws it. Everything the spec lists under "Needs from the game" becomes a task or a CR line, never silently
  dropped.
- `set` makes the game's sprites if any; a `draw<Game>` method on the returned object; `src/scene/scene.js` passes it
  through, as `drawBombs`.

## 4. The page: `src/main.js`

- `kickMinigame`: a branch starting the run (`??= <game>Start(game.seed ?? 1, …)`) and passing the tap, `null` for a
  key.
- `updateMinigame`: a branch calling `update<Game>(now, game)`, written like `updateBombs`: the fixed 1/120 s step
  capped at 0.1 s, the drawing, each new `fx` once (`speak` from the prototype becomes `show<Game>Fx`, with
  `floatText` and, for a roll, `scene.rollDiceAt` when the show dice setting is on, D99), the hint, and
  `document.body.dataset.minigame` and anything verify needs.
- `resetMinigamePage` forgets the new run (D210).

## 5. Words and the event

- **WORDS** become `minigame.<game>.<name>` in `src/strings.js`, in `PLACEHOLDER_UI` unless the owner wrote them.
- The event: `content/events/<id>.md` with `play: <game> else <slide>` (docs/events.md), `placeholder: true` unless
  the owner wrote it; then `npm run content`.
- `docs/events.md`: the new game in `play:`'s list.

## 6. Tests and checks

- `test/minigames.test.js`: `play:` reads the game and rolls one seed; nothing moves before the first tap; **the same
  seed and taps give the same run**; a run with no taps ends the way the spec says; a path that wins; and each rule
  the spec names, measured (fish-bombs' tests measure the toss-back odds over 2000 seeds). Run the rules for many
  seeds the way the prototype's page would.
- `tools/verify.mjs`: a check like fish-bombs', through the dev bench (`?dev`, `#dev-event`): the event gives way to
  the game, the hint, a tap starts it, it ends and the event goes on to the loss slide.
- **Art sheet testbed** (`src/art.js`): a section like "The water devil (fish-bombs)", its sliders from the
  prototype's SLIDERS, with the same ranges, and "The numbers" to copy back. The owner keeps tuning there.

## 7. Docs and finish

- `npm run knobs`, `npm run areas` (the Minigames area already holds both files), `npm run content`.
- `docs/history.md` (the task, what was measured), DEV_PLAN.md (tick, "Where things stand"), `docs/REVIEW.md` for
  every (guess) knob and every call you made, README.md if a file was added.
- `npm run check`.
- Tell the owner what changed in the feel, if anything had to. Ideally nothing did.
