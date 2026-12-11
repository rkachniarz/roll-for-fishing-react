# Will the stack keep up?

**Not here:** the decisions that chose the stack (`docs/decisions.md`: D2, D8, D14, D43, D53, D55, D179), the ideas
this looks ahead to (`docs/ideas.md`), plans (`DEV_PLAN.md`).

A finding for the owner (DEV_PLAN.md 8.24, 2026-11-30), taken at commit `b618d02`. The question: as the game grows the
way `docs/ideas.md` describes (the world sim, the villagers and their families, dialogue, the town, many more events
and items), will this stack keep up? **Refreshed on 2026-12-10** at commit `c318bad`, after the first big minigame
(the fish race, D234), with point and click (D194) and quest chains now in play too; the owner's answers are D235.

- **PixiJS** draws the scene (the water, the sky, the fish).
- **Plain DOM** for everything around it: panes, the log, tooltips, windows. No framework (a framework is a library
  such as React that redraws the page from the state for you).
- **No build step to run it:** the browser loads the source files as they are (ES modules), PixiJS from a CDN.
- **`node:test`** for unit tests, **headless Chromium** (a browser with no window) for `npm run verify`.
- **One-file copy** for claude.ai, made by esbuild (`npm run build`).
- **Saves** in the browser's `localStorage`, three slots, each a JSON text.

## The verdict

**It keeps up.** Nothing in `ideas.md` needs a different stack. The engine is the part that grows most with the world
sim, and it is already plain functions on plain data, fast and cheap to save. Two places will hurt first, and both are
fixed by tidying, not by new tools: **`src/main.js`** keeps growing because every feature wires itself in there, and
**the world sim's save** will grow without limit if it keeps a history of everything. Neither needs a framework, a
build step or a database.

**On 2026-12-10, the same.** The fish race showed a minigame can bring a view of its own (a 2D canvas, outside Pixi)
without the stack in the way. What grew is the wiring: `src/main.js` faster than before, a branch per minigame in it
and in `src/scene/minigames.js`, and quest chains whose flags nothing checks. Both are tidying (D235), below as 1, 7
and 8.

## The numbers

How each was taken is beside it. Measured on the owner's desktop (Windows 10, Node 22.16); a phone is slower, by how
much is not measured.

The second column is 2026-11-30; the third, 2026-12-10, taken the same way where filled ("–": not taken again).

| What | 2026-11-30 | 2026-12-10 | How measured |
|---|---|---|---|
| Source, without generated files | 34,025 lines in 87 files | 39,993 lines in 93 files | `wc -l` over `git ls-files 'src/*.js'` |
| `src/main.js` | 2,643 lines, 107 kB | 3,187 lines, 135 kB | `wc -l` |
| Biggest other files | `icons.js` 6,740 lines (icons drawn as code), `game.js` 1,350, `swamp-pixels.js` 1,343, `pond.js` 1,325, `clouds.js` 1,321 | `icons.js` 6,878, `art.js` 1,507, `game.js` 1,443, `engine/fish-race.js` 1,005 | `wc -l` |
| Content | 430 files: 123 fish, 121 items, 57 surface features, 31 events, 24 perks, 15 buffs, 5 locations… | 455: 124 fish, 123 items, 57 features, 42 events, 26 perks, 15 buffs, 5 locations… | `git ls-files content/<kind>` |
| `src/generated/content.js` | 571 kB, 22,788 lines; 69 kB gzipped | 671 kB, 26,256 lines; 80 kB gzipped | `ls -l`, `gzip -c \| wc -c` |
| Save version, random streams | – | 39, 20 | `SAVE_VERSION`, `STREAMS` in `src/engine/state.js` |
| A saved game | 22 kB (5 kB gzipped) after 5,000 casts; levels off | – | see below |
| One cast, played by the engine | 0.95 ms | – | see below |
| One game day passing (asleep) | 0.46 ms | – | see below |
| Writing the save (`JSON.stringify`) | 0.06 ms | – | 1,000 runs, averaged |
| Page: modules | 85 of ours, plus PixiJS | – | esbuild's list of inputs from `src/main.js` |
| Page: our code | 2.07 MB raw, 544 kB gzipped | – | the same, each file gzipped |
| Page: PixiJS | 841 kB raw, 238 kB compressed | – | downloaded from jsDelivr |
| Page load, to the title screen | 0.4 s on the desktop; 6 s on a slow phone; 94 requests, 844 kB transferred | – | headless Chromium against `serve`, empty cache; "slow phone": 1.6 Mbit/s, 150 ms latency, the processor slowed four times |
| `npm test` | 407 tests, 6.5 s | 523 `test(` calls in `test/` (a count, not run) | its own `duration_ms` |
| `npm run verify` | 388 checks, 5 min 15 s | – | wall clock |
| `dist/artifact.html` | 1.65 MB (388 kB gzipped); loads in 4.5 s on the same slow phone | – | `npm run build`, then as page load |

**How `src/main.js` and the content grew** (lines, and the generated content's size, at the last commit of each
day; `git show <commit>:<file>`):

| Day | `main.js` | all source | files | `content.js` |
|---|---|---|---|---|
| 2026-11-01 | 233 | 1,041 | 6 | (none yet) |
| 2026-11-05 | 933 | 6,132 | 37 | 88 kB |
| 2026-11-10 | 1,334 | 16,128 | 47 | 237 kB |
| 2026-11-15 | 2,059 | 24,304 | 64 | 411 kB |
| 2026-11-20 | 2,191 | 29,263 | 74 | 426 kB |
| 2026-11-25 | 2,437 | 32,404 | 81 | 470 kB |
| 2026-11-30 | 2,643 | 34,025 | 87 | 571 kB |
| 2026-12-10 | 3,187 | 39,993 | 93 | 671 kB |

**The save.** `tools/sim.mjs`, copied to a scratch folder, played one Rogue game of 5,000 casts (about 130 game
days) and printed the saved game's length now and then: 3.5 kB at the first cast, 15 kB at 100, 20 kB at 500,
22 kB at 2,000 and at 5,000. It levels off because the bags and the bucket are full and the book only grows with new
kinds of fish. The biggest parts: the book 6.9 kB, what the player knows of each place 3.4 kB, the bags 2.8 kB, the
bucket 2.6 kB. A spot's pool of fish is under 100 bytes: it keeps a few numbers and draws the fish again from the seed
(D157). That is the pattern the world sim should copy. Then a game year (112 days) passed while asleep, through
`passTime`: 52 ms, so 0.46 ms a day.

## Where it holds

- **The engine.** Plain functions that take the state and return the next one, no clock, seeded dice (D4, D7). A
  world sim is more of the same: a ledger stepped once a day in `stepTime`, at sunrise (D241), beside the pools. At today's half a
  millisecond a day, a hundred people stepped daily would still be small, though that is a guess until it is built.
- **PixiJS.** The scene is 256×256, small for PixiJS, which is built for thousands of sprites. Town figures, chatter
  and a busier town are well inside what it does.
- **Content as data.** 430 files, checked by `npm run content` with schemas, edited in the content editor. Doubling or
  tripling it changes nothing about how it works.
- **Saves.** 22 kB a slot, three slots: about 66 kB. Browsers give a site about 5 MB of `localStorage`. Writing a save
  takes 0.06 ms.
- **Tests.** `npm test` runs 407 tests in 6.5 s.
- **No build step.** The page loads 85 modules straight from the server. Browsers fetch them side by side over HTTP/2,
  so this is fine on a desktop; see page load below for a phone.
- **Type checking** works in the editor (`// @ts-check`, `jsconfig.json`) without TypeScript or a build.

## Where it strains, and what to do

Ranked by how soon each will hurt. The options under each are ranked, the first one recommended. Size is told by
what each touches and what it leaves alone.

### 1. `src/main.js` keeps growing

2,643 lines and about 200 more every five days. It holds the wiring, but also the log's words for every kind of event
(`describeEvent`, about 190 lines), the panes, the bag, the flyout, drag and drop, the town and the dive, character
creation and the hook cursor. Every new feature adds a piece. Dialogue, the villagers, the standing book, raid orders
and the bounty board would each add another. A file this long is slow to read for Claude too: each change needs more of
it loaded to be safe.

1. **Split it along its own section headers** into modules in `src/ui/` (or a new folder beside it): the log's words, the
   town and the dive, character creation, the panes and the bag. Touches `main.js` and the new files' imports;
   leaves the engine, the scene, the tests and the save alone. Best done as the first step of the next task that adds a
   window (dialogue), so the new window gets its own file from the start.
2. **Split it now, as a task of its own.** The same work, before it is needed.
3. **Leave it.** Works, but every feature makes the next one slower to place.

**2026-12-10:** 544 lines in ten days, faster than before. About 400 of them are the minigames' section, where
every function branches on the game (`if (game.game === 'fish-bombs') … 'fish-race'`); `src/scene/minigames.js` names
the games 19 times. Each new minigame adds a branch in each place. **Answered (D235):** before the next minigame
(the first step of 14.5), a minigame interface (each game one rules file and one drawing file with the same parts,
dispatched without a branch per game) and the split above. **Done (14.5, D236):** `src/main.js` is 376 lines, the
rest in 13 files in `src/ui/`, the largest `panes.js` at 471; each minigame is a rules file and a drawing file, and
the page and the scene name the games only in one list each (`RULES`, `DRAWINGS`).

### 2. The world sim's save

Today's save levels off. The world sim's would not, if it kept a history. A guess at the size, from a made-up record:
a villager with a seed, a family, three adjectives, a mood, needs, standing, flags and ties to others is about 200
bytes, so 120 people (four farms of three generations, the dwarves' pool, the named people) is about 25 kB. That is
fine. A history of what happened (births, deaths, marriages, a harvest) at about 35 bytes a line and 200 lines a year
is 68 kB for ten years, and it never stops growing. Three slots of that is still under 5 MB for years of play, but:

- **`localStorage` is shared by everything at `rkachniarz.github.io`**, every project the owner publishes on GitHub
  Pages, not just this game.
- **Safari clears a site's storage** after seven days without a visit, unless the game is installed (D55, 9.5).
- A slot is written whole after every cast; at 0.06 ms that is nothing now, and still small at ten times the size.

1. **Keep people as a seed plus what changed,** the way the pools already are (D157), and **keep history short**: the
   last season or two in full, older years as a few numbers. Touches the world sim's design only (it is not built
   yet); leaves the save code alone.
2. **Keep the full history and compress the save** (a small library such as lz-string, about a fifth of the size for
   text like this; a guess from today's gzip ratio). Touches `src/save.js` and a migration; leaves the engine alone.
3. **Move saves to IndexedDB** (the browser's bigger database). Touches `src/save.js`, the title screen's slots and
   the verify checks; only worth it past a megabyte a slot.

### 3. Windows and UI state without a framework

D179 kept plain DOM, and the reason still holds: what is coming is more of the same kind (dialogue windows, a
standing book, an order tally, a bounty board). `render()` redraws the open pane from the state, which is simple and
works. It strains when a window has state of its own that a redraw would wipe: a scroll position, a half-typed name,
which reply is picked in a long dialogue. Today that is handled one case at a time (`flyoutKey`, `bagTabShown`).

1. **Stay plain DOM, one module per window,** each with the same three parts: open, draw from the state, close; its
   own small state kept in that module. Touches each new window only; leaves the existing panes alone. Revisit by
   D179's rule.
2. **Move `src/ui/` to Preact with `htm`** (D8's fallback; a small React-like library that needs no build step).
   Touches `src/ui/`, `main.js`'s drawing and the import map; leaves the engine, the scene and the content alone. A
   rewrite of what works, for nothing the player sees.

### 4. The cost of the world sim per day, and the village's past

A day costs 0.46 ms today. `ideas.md` floats running the village for ten years, or a generation, before the game
begins (1,120 game days for ten years). At 1 ms a day that is about a second on this desktop; at 5 ms a day, six
seconds, and a phone is slower still. Those per-day figures are guesses, the 1,120 days are not.

1. **Give the daily step a budget** and measure it with `npm run sim` as it is built (years of the world, timed);
   run as many years before the game as fit in about a second on the owner's phone. Touches the sim tool and the world
   sim; leaves everything else alone.
2. **Run the past in the background** while the title screen shows (a Web Worker: a second thread in the browser).
   Touches the new-game path in `main.js` and adds a worker file; the engine runs there unchanged.
3. **No run before the game:** the village's past is written as flavour and rolled from the seed. Touches nothing
   built; loses the past that grew out of the rules.

### 5. Page load

The game loads 94 files, 844 kB over the wire (the server compresses them), and is ready in 0.4 s on the desktop.
On a made-up slow phone (a slow mobile connection with the processor slowed four times) it takes 6 s; the bundled
one-file build takes 4.5 s on the same settings, because it is one request instead of 86. Each new feature adds a file
or two, so this creeps up slowly. Only the first visit pays it in full: later visits come from the browser's cache.

1. **Leave it, measure again at 9.5** (installable and offline), when a service worker keeps the files on the phone
   and later visits load from there. Touches nothing now. 9.5 must also keep a copy of PixiJS, which today comes from
   jsDelivr.
2. **Publish the bundled build to GitHub Pages** (one file, as `dist/artifact.html` already is) while keeping the
   no-build version for `npm run dev`. Touches `.github/workflows/pages.yml` and `tools/build-artifact.mjs`; leaves
   the source alone. Costs a difference between what is tested and what is published, unless `verify` also runs on the
   bundle.
3. **Shrink the biggest files:** `content.js` written without its indenting (571 kB to about 230 kB raw) and
   `icons.js` (266 kB). Touches `tools/content.mjs` and the icon code; the generated file gets harder to read in a
   diff.

### 6. Test and check times

`npm test` takes 6.5 s and will stay quick: the engine has no clock and no page. `npm run verify` takes 5 min
15 s for 388 checks, one after another in one browser, and it grows with every feature that adds checks. It is the
slowest part of ending a task, and the one to watch.

1. **Leave it,** using `npm run verify <label>` while working and the full run at the end of a task. Touches nothing.
2. **Run verify's checks in several browser pages at once.** Touches `tools/verify.mjs` only; checks that share a
   save would need their own browser context, which most already have.

### 7. Quest chains that nothing checks

Quests are flags, counters and timers in events' words (`docs/events.md`), and the one-of-several-ways pattern
(D231) is plain content too. That keeps them simple to write, but `npm run content` checks schemas, not whether a
flag one event reads is set by any other. A grep on 2026-12-10 (`set:`/`clear:` against `flag`/`no-flag` in
`content/`) found about 18 names set and seemingly never read; most are likely read as timers, in `[flag …]` text or
in code, which the grep misses, so it shows the need for a check, not 18 bugs. With the racing league and the main
questline coming, a dangling flag is a quest that silently never starts. **Answered (D235, 8.31):** a check in
`npm run content`, with a way to mark a name kept on purpose, and a generated `quests.md` beside the other docs (not yet written), mapping each chain.
Touches `tools/content.mjs` and a test; leaves the event format alone.

### 8. A minigame's own view on a phone

The fish race draws as the owner's prototype did: every pixel of the visible scene with `fillRect` into a canvas,
each frame, uploaded to Pixi as one texture (D234). Cheap on the desktop; on a phone, not measured, and the file is
`@ts-nocheck` (kept line for line with the prototype). **Answered (D235):** the owner plays it on their phone; made
faster (an `ImageData` buffer written directly, or the still lakebed drawn once) only if it stutters. Known gaps in
DEV_PLAN.md holds it until then.

### Things that don't strain

- **Content's count and load.** One generated module, loaded once; reading it costs nothing next to PixiJS. Content
  ids are permanent (D44), so the file only grows, but even ten times today's content is under a megabyte gzipped.
- **The one-file build.** Not published (D25); it only proves the game bundles. It keeps working as long as all art
  stays code, as it does today.
- **Point and click** (D194): hotspots are content and DOM, the same machinery as the town's buildings.
- **A minigame with a view of its own:** a 2D canvas shown as one sprite works beside Pixi; the scene doesn't have to
  draw everything through Pixi.
- **The three.js page for town figures** (8.14) is a separate page, as the editor is, so it adds nothing to the game's
  load.

## Questions for the owner

Each with Claude's recommendation first. Question 1 and the new points 7 and 8 are answered (D235); 2 to 6 are open.

2. **Windows:** (a) stay plain DOM, one module per window, with D179's rule to revisit; (b) move `src/ui/` to Preact
   before dialogue is built.
3. **The world sim's save:** (a) people as a seed plus what changed, and a short history (recent seasons in full,
   older years as a few numbers); (b) keep everything and compress the save; (c) move saves to IndexedDB.
4. **The village's past:** (a) run as many years before the game as fit in about a second on your phone, measured as
   it is built; (b) always a full generation, in the background behind the title screen; (c) no run, a past written as
   flavour.
5. **Page load:** (a) leave it until 9.5 makes the game installable and keeps its files on the phone; (b) publish the
   bundled one-file build to GitHub Pages now.
6. **Saves and other projects on `rkachniarz.github.io`:** (a) fine as it is, the game's saves are small; (b) move the
   game to its own address (a custom domain) one day, so no other project shares its storage.
