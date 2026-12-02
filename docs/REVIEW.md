# For the owner's review

Things Claude decided, guessed or wrote that the owner should look at when there's time. None of them block work.

**Not here:** anything that must outlive the item (D182): sources and how sure (`docs/sources.md`), a number's reason
(beside it in the code), measurements (`docs/history.md`), loose ends (DEV_PLAN.md, "Known gaps").

**How to answer**, right here in the file:

- **Fine as it is:** delete the item. Deleted means settled.
- **Not looked at yet:** leave it untouched. It stays for another day.
- **A change or a question:** write under the item, indented as a quote. Claude answers the same way, and the thread
  carries on in place until it's settled:

  ```markdown
  - **The frog happens once per game** (`once: true`).
    > **Owner:** OK, but let it come back once a season.
    > **Claude:** Done: `once` can now be `season` too (D85).
  ```

When asked to go through the review, Claude takes every `**Owner:**` note in one pass:

- **A change:** Claude makes it, records a decision if it changes something, and deletes the item.
- **A question:** Claude answers it under the note.

Items with no note are left alone.

Newest first.

## The list of knobs: to look at in `docs/knobs.md`

Claude's calls in 13.9 (D202). Delete a line once it looks right, or say what's off.

- **Which constants count as knobs:** 42 in `src/`, the game's timings and chances, the sky's and the water's feel,
  the UI's timings. Left out: positions and sizes in the pictures, colours, the sky's palette, the save's version.
  Any you want added or dropped?
- **A long value is summed up** ("a list of 6", "by spring, summer, autumn, winter") rather than written out, and
  no line numbers, which would go stale with every edit. Enough to find them?
- **Seven constants had no comment;** Claude wrote one for each (the long presses, the error messages, the catch's
  flight, the floating text), and a description for six rules keys (the size bands, the fight styles, the champion
  classes, the name parts, the stew's name). Do they say it right?

## The reading window: to look at in the game

Claude's calls in 13.8 (D202). Delete a line once it looks right, or say what's off.

- **A page can be read with the line out,** as WoW lets you read while fishing; equipping still can't. Fine?
- **The page is parchment in both themes** (`dist/verify/read-dark.png`, `read-light.png`), its text a size up from
  the tooltips' (17 px), and the title in the item's rarity colour. Does it read?
- **The page turns are text buttons,** "Prev" and "Next" either side of "Page 2", where WoW has arrows
  (`dist/verify/read-pages.png`). Fine until CR-20 draws them?
- **A click outside the window closes it,** as do × and Escape. Fine?

## The dice: to look at in the game

Claude's calls in 13.7 (D202). Delete a line once it looks right, or say what's off.

- **The dive's dice land where the fish was struck** and stay there while it swims on, rather than following it; a
  second strike clears the first's dice at once (`dist/verify/dive-dice.png`). Fine?
- **The dive's dice no longer say caught or missed** (the old badges' green and red borders): both totals float up as
  above water, and the log says. Grey the losing die instead?
- **With "Show dice" off, the dive shows no dice,** only the log line. Fine?
- **A natural 20's red on the fish's teal die is outlined dark,** as the gold is (`dist/verify/dice-natural-20.png`,
  the art sheet's "The desk's dice"). Does it read?
- **What waits for the dice:** the bucket and the XP bar, and also the action bar (Jump In lights as they land), the
  buff bar, the perk badge, the bags and the HUD's time and weather; the sky in the scene moves at once. Fine?

## Weather and sky: to look at with your own eyes

Claude tuned these by eye or by guess, and no one has checked them in the game. Delete a line once it looks right,
or say what's off. The art sheet shows them all (the open water's Weather and Wind lists, Clouds, The sky).

- **Extreme wind on the water:** every ripple mark shows. Too rough for a lake?
- **An offshore wind** (at your back) leaves the water by the bank calmer, the waves growing further out.
- **The storm's greys** still step far, from pale to near black. Should they be subtler, like the overcast's?
- **Mostly cloudy** hides 55-75% of the sky, against your photo.
- **The sky's size:** the sun, the moon and the clouds are drawn 3 times their old size. Big enough?
- **Which clouds come in which season and weather** (`content/rules/sky.json`, all Claude's first go).
- **The still water's mirror of the sky:** the live sky laid faintly over the photo's own, not a true reflection.

## Fish: to look at in the game

Claude's guesses that no one has watched in play. Delete a line once it looks right, or say what's off. The aquarium,
the dive and Look Underwater show most of them.

- **Feeding the tank** (13.14, D203): the first live bait in the bags goes, whichever it is (a crayfish as soon as
  worms); with none, the smallest bucket fish a hunter in the tank could eat, and only if there is such a hunter.
  The Feed button is always pressable, and with nothing to feed the log says what it needs
  (`dist/verify/aquarium-fed.png`). Should it rather take the cheapest bait first, or be greyed out?
- **Hiding on the title screen** (13.14): its fish are species with no actual fish behind them, so there they hide
  by their species' middle lengths. Fine?
- **"Any depth" sits below the adjustable line's drawn line,** not on it, as it isn't a depth
  (`dist/verify/depth-picker.png`). Right place, or at the top?
- **A bucket slot counts the fish in it you have let go before** (13.15, D203): twins with and without the mark
  still share a slot, and whatever takes a fish out of it (letting go, a trade, the stew, Gut, the hook) takes a
  marked one first. So letting go from a mixed slot counts nothing for the Conservationist until the marked ones
  are gone. Fine, or should letting go take an unmarked one first?
- **The marbled lungfish on the eel's numbers** (13.11, D203) is about 19 kg at 2 m, but a small one is light:
  0.4 kg at 60 cm, as an eel is slimmer. Fine?
- **A fish you let go can be eaten under the water before Recall brings it back** (13.18, D203), and one that got
  away with Jump In lit can be gone before the dive (the ability then does nothing). Fine?
- **A class fish already in an old save's bucket** keeps its class and stacks only with others of the same class;
  only fish caught from now on go in plain (13.13, D203). Strip the class from old saves too?
- **Bend Reality's log line names the fish as it was** ("You bend reality around [Medium Northern pike]. It grows to
  95 cm."), so the new band shows only in its tooltip and the bucket. Name the new one instead?
- **A predator's strike under the water:** its shadow swims to where the prey was, three rings and a little foam.
  Big enough to notice?
- **The deep water shows few shadows,** since its fish swim low (bottom swimmers show 15% of the time).
- **Landing on a shadow** takes luck: the patch is 16 by 6 pixels, a cast scatters 20. Too hard?
- **Hiding** in the tank, the dive and the look: does it read as hiding, or as fish twitching?
- **Shoals** turning together, and scattering when one of them is struck.
- **Swimming:** the pike's lunge, and whether resting fish look alive or stuck.
- **Fight styles:** roach, chub, ide and the small silver fish as jumpers; bluegill and pumpkinseed as head-shakers;
  lake trout, char and whitefish as long runners; mangrove jack as a bottom-hugger. The whole list is `fights` in
  the fish files.
- **A manoeuvre's splash and its text over the bobber** ("It leaps!"); no browser check reaches one yet.
- **The tank's warning** on putting a fish in beside a predator: no browser check opens it yet.

## Town and events: to look at in the game

Claude's guesses and first goes in the town and its events, unchecked in play. Delete a line once it looks right, or
say what's off.

- **Event text in the log** (13.2, `dist/verify/event-log.png`, `event-log-light.png`): its colour is a pale gold
  on the dark theme and a slate blue on the light (`--log-event` in `styles.css`), and the event's title goes in bold
  above its first slide. The roll's line and what the choice gave keep the log's usual colours. Right colours, and
  should the roll and the gains take the event's colour too?
- **The junk collector with empty bags** (13.22, `content/events/junk-collector.md`): she peers into the bags and
  says "Nothing? Fish I don't want. Junk, fool. Bring me junk next time.", and the one choice reads "Next time,
  then". Do the line and the choice read right?
- **The scholar at the inn** (13.12, D203): he sits behind the round table, at the front left; his calls are "Those
  pages... may I?" and, once all three are held, "All three? Bring them here!" (a new request, so his call comes back
  after a "Not yet"); his life lines are "Dragons, a flood, a valley. But in what order?" and "This ink is older than
  the town.". Right place, and do the lines read right?
- **The scholar's event kept its id** (13.12): `the-scholar` changed its trigger in place to a tap rather than being
  retired for a new one, since its slides and flag stayed the same. Fine?
- **The Guild's man leaving unseen is a new event word,** `silent: true` (13.19, D204): an event never shown, whose
  choice only sets flags, counters and timers. Fine as a general word, or should the engine have cleared his wait
  itself?
- **The hotspot word `otherwise`** (D197) is kept in the engine though nothing uses it since the stairs always lead
  up (13.20). Keep it for later, or take it out?
- **Chatter's timing and size:** the first line 2.5 seconds after arriving, the others spread over the minute; the
  text six scene pixels tall, never under 10 CSS pixels (`dist/verify/chatter.png`).
- **The sewers' placeholder painting** (`src/scene/sewers.js`): lamp-lit at any hour, dry in any weather. Does the
  layout read as the reference?
- **The inn's inside** until CR-5's painting: a door on the left, a hearth, the innkeeper behind a bar on the right, a
  round table at the front.
- **The bog's three wins by class** (`content/events/body-in-the-bog.md`): the Fighter's look, the Rogue's knife, the
  Wizard's footnotes on peat. Do they read right?
- **The ten goblin pieces' numbers** (`content/items/goblin-*.json`): which faces do what, the dice, the fixed
  downsides; the singed hat is −2 warmth for 10 casts.
- **The junk collector's trade table** (`content/tables/junk-collector.json`): roughly the junk's worth back in white
  stuff, from one pebble under 5 in value to twelve pebbles, eight vials or four resin from 30.
- **Smaller event numbers:** the elven cogwheel at weight 8 at the reedy shore (one white find in twelve); the
  prisoner's pouch d6+2 casts after keeping quiet.
