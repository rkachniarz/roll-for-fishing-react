# The UI: how the page looks

The style of everything around the scene: the panes, the log, tooltips, buttons, windows and the words floating over
the water. It is to the page what `docs/art.md` is to the scene. Written from what `styles.css`, `src/ui/` and the
decisions hold (13.10, D202), as a finding first: the last two sections list what doesn't agree today and ask the owner
how to settle it. Until those are answered, what this guide calls a rule is what is built, not yet what is wanted.

**Not here:** the reasons in full (`docs/decisions.md`), the scene's pixel art (`docs/art.md`), the layout's
requirements (`docs/spec.md`, R16), the words themselves (`src/strings.js`), the plan (`DEV_PLAN.md`).

Taken at commit `368a988` (2026-12-02).

## The short answer

- **Copy World of Warcraft** where in doubt, and ask the owner where WoW's way isn't known (D29). Most of the page
  already is WoW's: the chat-frame log, the micro menu row, tooltips, the rarity colours, the buff bar, the paper doll
  and its flyout, the action bar, the red error text, the floating combat text, the game menu.
- **Two themes, one set of names.** Every colour that changes with the theme is a variable in `styles.css`'s `:root`,
  set again for `[data-theme='light']` (D81). Things drawn over the scene keep one look in both themes.
- **Pictures in whole device pixels, the rest in CSS pixels.** Icons, portraits, the map and the patterns are sized by
  `fit` (`src/main.js`) to a whole number of device pixels per picture pixel (D10, D119). Text, borders and boxes are
  ordinary CSS pixels, 1.25 times bigger on a wide screen (D121).
- **Tap first, hover as a bonus.** Nothing depends on hover (D10); a mouse gets hover tooltips (D119) and right-click,
  a finger gets taps and a long press (D163).
- **Flat colours for now.** No frame, button or window has art yet; every one is a placeholder look of CSS borders.

## Where it lives

- `styles.css`: every rule, one file, in sections marked `/* ---------- … ---------- */`. Its header comment holds the
  traps (font sizes, ligatures, the generated patterns, rarity colours).
- `index.html`: the page's frame, the dialogs, and the `<head>` script that reads the theme, font and background
  before the page draws (D132, D144).
- `src/main.js`: `fit`, which sets the sizes below; `src/ui/panes.js`: the panes' wiring.
- `src/ui/`: one file per piece (tooltips, the log, links, the bars, drag, the menu, the map, chatter, floaters).

## Colours (D81)

Every colour of the page is one of these, read as `var(--name)`. A new colour that should follow the theme is a new
variable, set in both blocks.

| Variable | Dark | Light | What for |
|---|---|---|---|
| `--bg` | `#14232b` | `#d9b98a` | The page behind everything, and the dialogs' background. |
| `--panel` | `#1d3540` | `#ecd7ae` | Inputs, buttons, tabs, empty bars. |
| `--panel-edge` | `#2c4f5e` | `#a87c4f` | Borders of slots, inputs, tooltips; dividers. |
| `--text` | `#e8f4f0` | `#3a2715` | Body text. |
| `--muted` | `#9cbcc4` | `#745334` | Secondary text: labels, the date, a roll's details, hints, sub-headings. |
| `--good` | `#7bdc7f` | `#2e7d32` | Upsides (R8.1), a buff's border, a cost met, an armed ability. |
| `--bad` | `#ff8f8f` | `#b3261e` | Downsides, a debuff's border, a cost short, a problem in the log. |
| `--accent` | `#ffd36b` | `#8a4b0f` | Headings, the selected tab, event choices, flavour text, a lit ability, the perk badge, the primary button. WoW's gold. |
| `--log-event` | `#e8d39a` | `#1f5a78` | An event's lines in the log (13.2, D202). |
| `--log-green-sun` | `#8fd14f` | `#2f7a12` | The green sun's line in the log (D211). |
| `--log-blood-moon` | `#e0503a` | `#a3160f` | The blood moon's line in the log (D211). |
| `--frame` | `#8a1f2d` | `#7a2a1c` | The red frame round the button row, the action bar, the log and the panes, from the owner's sketch (D79). |
| `--tile` | `#e9e6dc` | `#f7ecd4` | The ivory tile under an icon on a button, as the sketch draws them on white. |
| `--log-bg` | black 25% | cream 75% | Behind the log. |
| `--pane-bg` | `--bg` at 96% | `--panel` at 97% | Behind a pane and the context menu. |
| `--slot-bg` | black 35% | brown 15% | Inside a slot and a perk. |
| `--tip-bg` | near black 95% | cream 97% | Behind a tooltip and the flyout. |
| `--weather-bg` | none | `#4d7a96` | Behind the weather icon, which is drawn for a dark page (`docs/art.md`, outlines). |

The background pattern (D143, D144, D145) is `--pattern`: obsidian on dark, a pine tabletop on light, written into
`styles.css` by `npm run obsidian` and `npm run planks`, never by hand; Background: plain turns it off.

### Rarity (D49, D81)

WoW's six tiers, in WoW's colours on the dark theme and darker ones on the light, since WoW's white and green don't
read on pale wood. Read them with `rarityColour()` from `src/ui/links.js`, never the hex values in
`src/scene/icons.js` (the trap in `styles.css`).

| Tier | Dark | Light |
|---|---|---|
| Poor | `#9d9d9d` | `#6f6f6f` |
| Common | `#ffffff` | `#3a2715` (the text colour) |
| Uncommon | `#1eff00` | `#1c7a12` |
| Rare | `#0070dd` | `#0a5cb3` |
| Epic | `#a335ee` | `#7b2bbf` |
| Legendary | `#ff8000` | `#b85a00` |

Where rarity shows: a link's name in brackets (log, journal), a tooltip's title, the context menu's title, the
catch's flight. The event portrait's ring is always Legendary orange (D142).

### Colours that ignore the theme (D81)

The scene doesn't change with the theme, so what is drawn over it doesn't either. These are written as literal colours
in `styles.css`, not variables:

| What | Colour | Why fixed |
|---|---|---|
| Floating strike words (D82) | fast `#8dff7a`, strike `#ffffff`, slow `#ffbf5e`, too early `#ff7070`, wild `#d2a8ff`, roll `#fbf1d3`, natural 20 `#ffd75e`, the fish's roll `#7fd3e3` | Over the water; a black 1 px outline all round. |
| Error text (D83) | `#ff4040` | WoW's red error frame, over the scene, outlined. |
| Chatter (D199) | `#f3ead2` for every speaker | Over water, sky and walls; outlined in all eight directions. |
| A guest's name and job over their line (8.34, D256) | `#ffd100`, WoW's gold for names | Over the scene, outlined as chatter is. |
| The dive's timer (D128) | `#e8fbff` on dark teal 60% | Over the water. |
| A buff's square (D29) | dark teal 85% | The buff bar is part of the scene's corner (D81). |
| The XP bar's fill | `#8f4fd6` | A purple, after WoW's XP bar. Not a theme colour, though the bar's frame is. |
| A reputation bar's fill (8.39, D261) | Hated `#cc2222`, Wary `#ee6622`, Neutral `#c8a800`, Liked `#1f9e1f`, Beloved `#00a88a`; the step's name on it `#ffffff`, shadowed | WoW's reputation colours, Hostile red to Exalted teal, as the XP bar's purple is WoW's; the bar's frame is a theme colour. |
| The event die (8.19) | ivory face, gold `#b8860b` made, red `#c4241b` missed | The desk's dice (`DICE_COLOURS` in `src/scene/dice.js`). A placeholder look (CR-9). |
| The map (D161) | ink `#4a3121`, red `#8a2a1c` | Printed on the owner's paper, which doesn't change. |
| The reading window's page (13.8) | parchment `#ead9ae`, ink `#3b2a18`, edge `#a8875a` | The thing being read, like the map's paper. A placeholder look (CR-20). |
| A slot dragged over | white ring | Was picked for dark only (see "What doesn't agree"). |

Overlays darken what is behind a window: black at 60% behind a dialog, 55% behind the map, 15% behind the title
screen's menu, where the water is the picture (D134).

## Type (D132, D121)

- **Two fonts, by setting** (D132): Alegreya Sans (Clear, the default; 400 and 700) or Pixelify Sans (Pixel; 400 and
  600), both from Google Fonts in one request. Alegreya Sans is set 1.05 times larger so the two read alike; that is
  `--font-scale`. WoW's own fonts are commercial and can't be used (D122).
- **Every size is `calc(Npx * var(--type))`** (the trap in `styles.css`): `--type` is `--ui` (1.25 on a wide screen,
  D121) times `--font-scale`. Exceptions on purpose: words over the scene are sized from the scene's scale in
  `src/ui/floater.js` (9 scene pixels) and `src/ui/chatter.js` (6, at least 10 CSS px), the map's from its own
  picture pixels (`--map-px`), and the action bar's initials from the icon size.
- **Ligatures off** (`font-variant-ligatures: none`), on every element that sets `font: inherit`: Pixelify Sans draws
  "fi" as an "A".
- **Line height** 1.35 on the page, 1.3 in tooltips, 1.2 in the HUD and the error text, 1 for numbers on icons.

The sizes in use, in CSS pixels before `--type`:

| Size | Where |
|---|---|
| 11 | A slot's name on the paper doll, an action's key number. |
| 12 | A buff's placeholder letter. |
| 13 | A stack's count, a buff's time left, a perk's kind, "Nothing in your bags fits here." |
| 14 | Tabs, a buff's tooltip, a perk's text and effect. |
| 15 | **The reading size:** the log, a pane's body, tooltips, the HUD's time and weather, the context menu, a save slot's line. |
| 16 | A heading in the depth window and the dev bench. |
| 17 | **The page's base**, the error text. |
| 18 | A pane's title, a name in the character pane. |
| 20 | The dive's timer. |
| 22 | A dialog's title, the close button's ×. |

**Weights:** bold is 600 in most places, 700 in a few (the primary button's 600, an action's initials and the dive's
timer 700, the map's names and the event die `bold`). Italic only for hints (D163) and "nothing fits" in the flyout.

## Sizes and the page's scale (D121, D10, D119)

`fit` in `src/main.js` sets these on every resize; CSS reads them and never works them out itself.

| Variable | What | How |
|---|---|---|
| `--ui` | The page's scale | 1.25 at 900 px wide and over, 1 on a phone (D121). |
| `--gutter` | The page's margin | 16 px wide, 2 px on a phone. |
| `--scene`, `--scene-height` | The scene's box | The scene at a whole number of device pixels per scene pixel (D10, D93). |
| `--hud` | The column beside the scene | 360 × `--ui` on a wide screen. |
| `--button` | A square of the button row and the action bar | Eight across with 3 px between (D94, D120). |
| `--icon`, `--icon-small` | An icon on the button row; the weather's | 32 picture pixels at a whole number of device pixels each (D98). |
| `--slot`, `--slot-icon` | A bag slot and its icon | The icon nearest 32 CSS px × `--ui` in whole device pixels (D119); the slot 20 px more, at least 52. |
| `--tip-icon` | A fish's picture in its tooltip, the player's face in the character pane | Twice a slot's icon (D119). |
| `--portrait`, `--portrait-big` | An event's picture; the face on the creator's look page | 64 pixels at 1.5 × `--ui`, whole (D142); at least 30% bigger (D189). |
| `--planks-size`, `--obsidian-size` | The background tile | Three CSS pixels to one, whole (D143, D145). |
| `--map-px` | One pixel of the map's picture | Set by `src/ui/map.js`, whole (D161). |

Widths that scale with `--ui`: a pane 360, a centred pane 280, a dialog 420, a tooltip 260 (340 with a fish), the
buff's tooltip 220, the context menu at least 160.

## Whole pixels (D10, R7.3)

The scene's rules carry onto the page for anything that is a picture:

- **Every canvas and pixel image is `image-rendering: pixelated`** and shown at a whole number of device pixels per
  picture pixel: icons, slots, tooltips' fish, portraits, the dice in the creator, the drag ghost, the map, the
  background tile. Never scale a picture by a CSS size that isn't one of the variables above.
- **Never resize an icon to fit a box;** size the box to the icon. A slot is its icon plus room; the round portrait is
  its picture plus 8 px.
- **Things placed over the scene go on whole pixels:** the catch's flight (`src/ui/flight.js`), floaters and
  chatter are placed on rounded positions, and positions come from `scene.toClient`, never from dividing by 256.
- **Text, borders and boxes are not pixel art.** They are CSS pixels, scaled by `--ui`, and borders are 1 or 2 px
  whatever the scale. This is what is built; D71 says otherwise (see "What doesn't agree").

## Shapes: frames, borders, corners (D79)

Three families, by what a thing is:

- **The HUD's frame**, from the owner's sketch: a 2 px `--frame` border, corners 2 px. The button row, the action
  bar, the log, a pane's edge, the centred menu (4 px corners), the context menu. Buttons in it are `--tile` squares
  with the icon on them.
- **Windows' insides:** a 2 px `--panel-edge` border, corners 3 px. Slots, the flyout, perks, the depth window (no
  corners), dialogs (4 px corners), the scene's own frame (4 px).
- **Controls:** a 1 px `--panel-edge` border on `--panel`, corners 3 px. Inputs, buttons in dialogs and the bench,
  tabs, tooltips, the buff's tooltip.

**States:** selected or pressed is the `--accent` border (a tab, a bar button, a perk, an equipment choice); a
lit ability or a perk to choose glows in `--accent`; disabled is 45–50% opacity or `--muted` text; an empty
equipment slot has a dashed border; a fish known but not caught is its black silhouette at 55%. A slot dragged over
gets a white ring, a slot it may go to an `--accent` ring.

**Round:** only portraits (an event's picture, the player's face), in a 3 px ring.

## Touch and pointer (D10, D119, D163, D164)

- **A tap does what a click does; nothing needs hover** (D10). With a mouse, tooltips show on hover and a click keeps
  one open; on touch, a tap shows it and a second tap or a tap elsewhere closes it (`bindTip` in
  `src/ui/tooltip.js`; a bare `showTip` has no hover).
- **Right-click is the quick move; a long press is right-click on touch** (D163): half a second held still. A finger
  that moves first is a scroll; only a mouse drags (D83). A long press never selects text (`user-select: none`,
  `-webkit-touch-callout: none` on slots and actions).
- **Say how:** an item that can be equipped or used ends its tooltip with how, in `--muted` italics, by the pointer
  last used: "Right-click to equip" / "Long press to equip" (D163), "Right-click to read" / "Long press to read"
  (13.8, D202), "Click to equip" / "Tap again to equip" in the flyout (D164).
- **Two taps on touch where a mouse has hover:** the map's spots and the flyout's items take a first tap to show
  what it is and a second to do it (D161, D164).
- **Taps on the UI never reach the water** (D71); the scene has `touch-action: none` so a tap on it is a strike.
- **Sizes:** R8.7 asks for slots of at least 44 CSS px. Slots are at least 52; dialog and menu buttons, the
  creator's fields and choices are at least 44 tall. Tabs, a pane's close button and the perk's Learn are 36 × `--ui`
  (36 on a phone); the trade button, the context menu's rows and the bench's buttons are smaller still.
- **Keyboard:** Escape closes the menu, the flyout and dialogs; keys 1, 2, 3… use the action bar; the map's marks
  have a focus ring. Elsewhere focus shows only the browser's default.

## WoW's patterns, copied so far (D29)

| Pattern | Here | Decisions |
|---|---|---|
| The chat frame | The log under (or beside) the scene: oldest at the top, follows new lines unless scrolled up, keeps 200 (`src/ui/log.js`) | D67, D79, R16.5 |
| Item links | Names in brackets in their rarity colour, a tooltip on tap or hover (`src/ui/links.js`) | D49, D79, D119 |
| The micro menu | The button row: character, time and weather, journal, map, bucket, bag; the menu button in the log's corner | D67, D79, R16.1 |
| Tooltips | One at a time; the title in its rarity colour, then plain lines; effects green or red; flavour in gold; a fish's picture beside the words | D29, D119, R8.6 |
| Rarity tiers | Grey, white, green, blue, purple, orange | D49, D81 |
| The buff bar | Top right of the scene; buffs green-edged in one row, debuffs red-edged below; time in the corner, to the nearest minute; right-click or long press cancels | D29, D31, R12.3 |
| Bags and the paper doll | Slots, stacks with a count, drag with a mouse, right-click to equip; the bag over the log | D83, D57 |
| The equipment flyout | A slot's list of what fits, beside it | D164 |
| The red error frame | Red words near the scene's top, fading; the same again starts over (`src/ui/errors.js`) | D83 |
| Combat text | How the strike went floats up from the bobber (`src/ui/floater.js`) | D82 |
| The game menu | A box in the middle of the scene, not a pane | D94 |
| The action bar | Cooldowns over a darkened button, a glow when lit (Overpower after a dodge), greyed when unusable | D96, D120 |
| The talent point | The character button glows with a dot while a perk waits | D96 |
| The gossip and quest windows | Events: a title beside a round portrait, text, choices in gold; the inn's jobs (`jobsPane`, `src/ui/panels.js`): the innkeeper's words, then each job a line in gold to click, what it does under it, greyed when not open | D84, D123, D142, D258 |
| Right-click menus | A fish's options in the bucket (`src/ui/menu.js`) | R21.1 |
| Character creation | One row per face part, arrows either side | D188, D189 |
| Delete Character | The title's Load page: a Delete beside each slot; the title's own window asks, its Delete asleep until DELETE is typed (`askDelete`, `src/ui/title.js`, 8.43) | D264 |
| The Who list | Who is in the inn, opened on sitting at its big table (D253): a plain table of name, role (a guest's job, 8.34) and when each came in, under the day and time (`guestsPane`, `src/ui/panels.js`); the same people the room draws (`whoIsIn`) | D248, D253, D244, D256 |
| Nameplates | A guest at the inn tapped: their name and `<job>` over what they say, as WoW puts a title under an NPC's name (`src/ui/chatter.js`) | D256 |
| The mouseover tooltip | Anyone the Who list has in, hovered with a mouse: their name in `--accent` and `<job>` under it in a tooltip in the scene's bottom right corner, WoW's default place, clear of the line over their head (`hoverGuest`, `src/ui/places.js`; `showTipInCorner`, `src/ui/tooltip.js`); a tap does what it did | D256 (8.41) |
| The Reputation tab | The journal's second tab (Catches, Reputation; 8.39): each group met, its name, then a bar through its step with the step's name on it, coloured by the step, no numbers (`reputationPane`, `src/ui/panels.js`); in the journal, not the character pane (the owner) | D261 |
| The book frame | A readable item opens in a window of its own on right-click or a long press: its name as the title, a parchment page, Prev and Next once the text is longer than a page (`src/ui/book.js`, 13.8) | D202, D111 |

**From elsewhere:** the dice thrown across the scene as on a table (D99); an event's lines in the log in a colour of
their own, as Baldur's Gate's dialogue (D202); the map on the owner's own paper (D161).

## Motion (R7.6)

- **Nothing waits for an animation** (R7.6), except what waits for the dice on purpose (D99, D202).
- Glows pulse (the perk badge, a lit ability, a natural 20 on the event die); the error text fades; floaters rise and
  fade.
- **`prefers-reduced-motion`** stops every pulse and leaves the glow at its brightest. A new animation adds itself to
  that rule.

## For Claude: changing the UI

- Copy WoW's way when there is one, and ask the owner if WoW's way isn't known for sure (D29).
- A colour is a variable from the table, or a new one set in both themes; check it on the light theme too.
- Text sizes are `calc(Npx * var(--type))`, from the sizes in use above before a new one is added. `font: inherit`
  needs `font-variant-ligatures: none` beside it.
- A picture is shown at a size `fit` worked out, never at a round CSS number.
- Anything with an effect says it in green or red from the effect itself (`src/ui/effects.js`, R8.6); anything that
  can be used says how in its tooltip (D163).
- A placeholder look is fine (flat colours, initials for icons), but list it under the creative task that will
  replace it, as the event die's is under CR-9, the ability icons under CR-8 and the reading window under CR-20,
  the UI's art.
- Words go in `src/strings.js`; the owner's changes there stand (D85).

## What doesn't agree today

Found while writing this; each is a question below.

1. **D71 says the panels are drawn at the scene's whole-number scale "so they look part of the pixel art".** They
   aren't: the panes, tooltips and dialogs are CSS pixels scaled by `--ui` (D121), with 1 and 2 px borders. Only the
   pictures in them are whole pixels.
2. **Two window looks.** The panes and the game menu have the red `--frame` edge; the dialogs (the event window, the
   creator, the title menu, a full bucket) have a `--panel-edge` one and the page's `--bg` behind them, not
   `--pane-bg`.
3. **The buff's tooltip is not a tooltip.** It has its own box (`.buff-tip`, `--panel`, 14 px) and changes with the
   theme, while every other tooltip is `.tip` (`--tip-bg`, 15 px), and the buff bar under it doesn't change (D81).
4. **Tap targets under 44 px.** Tabs, close buttons and Learn are 36 on a phone; the trade button, the context menu's
   rows and the bench smaller (R8.7 names slots only, but says everything works by touch).
5. **Bold is 600, 700 or `bold`.** Alegreya Sans comes in 400 and 700 only, so its 600 is drawn as 700; Pixelify Sans
   comes in 400 and 600, so its 700 is drawn as 600. It looks the same in each font, but the stylesheet says three
   things.
6. **Ten text sizes**, several used once (11, 12, 16, 20).
7. **The event die's number (22 px) and its sparkles (18 px) ignore `--type`**, against the stylesheet's own rule;
   they don't grow on a wide screen or with the font.
8. **The white ring on a slot dragged over** barely shows on the light theme's cream tiles.
9. **No plan for the UI's art.** 13.8 asked for the reading window's placeholder to be listed "under the creative
   task for UI art", and there was none; CR-20 now holds it, but the frames, buttons and windows are flat CSS with
   no drawing planned until question 2 is answered.
10. **Keyboard focus** shows only the browser's default ring, except on the map.

## Questions for the owner

Each has Claude's recommendation first. Answer under each, as in `docs/town-questions.md`.

1. **Is this guide a rulebook or a record?**
   - a) A rulebook, as `docs/art.md`'s style rules are: new UI follows it, and changing a rule is a decision.
     *Recommended.*
   - b) A record of what is built, updated as things change.
2. **Should the frames and windows become pixel art?** (D71's wording, and the missing creative task.)
   - a) Yes, later: CR-20, the creative task for UI art (frames, buttons, the window edges, the book page), drawn at
     the scene's whole-number scale as D71 meant; flat colours until then. *Recommended.*
   - b) No: the page stays crisp CSS, and D71 is changed to say only the pictures are pixel art.
   - c) Only some: the HUD's frame and buttons drawn, windows stay CSS.
3. **One look for windows?**
   - a) Everything that opens over the game (panes, dialogs, the context menu) takes the red `--frame` edge on
     `--pane-bg`; `--panel-edge` stays for what is inside them. *Recommended.*
   - b) Keep two: panes framed red, dialogs edged plain.
   - c) The other way: every window edged plain, the red frame only on the HUD.
4. **The buff's tooltip:**
   - a) Make it a tooltip like every other, as WoW's are. *Recommended.*
   - b) Keep its own box, but fixed dark like the bar.
   - c) Leave it.
5. **Tap targets:**
   - a) At least 44 CSS px for everything tappable on a phone (tabs, close buttons, Learn, trade, menu rows), as
     R8.7 means. *Recommended.*
   - b) Only for what is used while fishing; the bench and the rare buttons may stay small.
   - c) Leave them.
6. **Text sizes and bold:**
   - a) A fixed set of named sizes (small 13, reading 15, base 17, heading 18, title 22) with the odd ones folded in,
     and one bold per font. *Recommended.*
   - b) Only one bold; sizes stay free.
   - c) Leave both.
7. **The small fixes** (the event die's sizes, the white drag ring on light, a focus ring for the keyboard):
   - a) One small task for all three. *Recommended.*
   - b) The first two only; no keyboard focus work until a player asks.
   - c) Leave them for the UI's art.
8. **WoW's look beyond its ways:** WoW's tooltips are dark blue-black with a grey edge, the same everywhere (from
   memory, not checked against the game).
   - a) Keep the themes' own colours; copy WoW's ways, not its paint. *Recommended.*
   - b) Make tooltips WoW's dark in both themes, as the buff bar and the scene's words are.
