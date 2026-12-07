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

## Starting stats and the classes: Claude's calls (Phase 16, D213)

- **The classes' levelling, measured on the build** (16.6, numbers in `docs/history.md`): the Rogue reaches level 5
  as soon as the Fighter (about 290–300 casts) and level 7 in more games, its white items about half its XP; the
  Wizard is the slowest (about 320 casts to level 5) and loses the most fights (56–60%). D213 allowed the Rogue to be
  slower. Leave it, or slow the Rogue (its white-item XP at a third of the level?) or speed the Wizard? Nothing was
  retuned.
- **Overwhelm comes late** (16.6): at level 7, about 1,050 casts in, so most of a 1,000-cast game never sees it; once
  taken it cuts the Fighter's lost fights by about 10 points. And Deep Dive beats Full Force at level 5 by about 0.12
  XP a cast. Fine as they are?

- **The log for a fish caught again after being let go** (16.13, D226; placeholders, CR-12): "You caught: Roach (20
  cm). No XP: you let this one go before.", the XP left out of the line. The dive's and Jump In's catch lines add the
  same sentence. Reads right?
- **A twin of a fish let go gives its XP** (16.13, D226): the stew's identical twin is a fish of its own, never let
  go. Fine?
- **Bend Reality on a fish let go gives no XP either** (16.13, D226): the fish still grows, and the log says "You
  bend reality around Roach. It grows to 25 cm. No XP: you let this one go before." Or should growing give the
  difference?

- **Jump In's target** (16.12, D225; placeholder, CR-22): each piece a trapezoid 15 pixels long and 5 deep, from
  black outside to red inside, 3 pixels clear of the fish; they fly in over 0.48 s, each setting off up to 0.16 s
  after the others, and overshoot by about a seventh of the way before snapping back (`TARGET_*` in
  `src/scene/target.js`). Look right in `dist/verify/jump-in.png`? Bigger, slower, more bounce?
- **A click counts only once every piece has arrived** (16.12): a click while they still fly does nothing. Or should
  an early click land it too?
- **Up to 5 of the pool's fish swim by** in Jump In's view (`JUMP_SWIMMERS`), the dive showing 3. Fine?
- **A reload while Jump In waits lands the fish** (D225), as the click would have; the dive's reload puts its fish
  back in the pool instead. Fine?
- **Jump In's log lines** (`PLACEHOLDER_UI`): "You jump in after it!" and "You beat [fish] into submission. Into the
  bucket it goes.", after the perk's own text. Reads right?
- **Deep Dive** (placeholder, CR-12), the level-5 passive's name, and its text: "Jump In takes you under the water
  for a few seconds, among the fish there: strike at each, and every one you beat goes in your bucket."
- **Ambidextrous Angling's text** (placeholder): "You can equip a second pole. It does nothing yet." No second pole
  slot comes with it yet. Fine until the second pole is decided?
- **A saved Fighter that took Overwhelm at level 5** is given Ambidextrous Angling at 7 without a choice, being the
  only perk left there. Fine, or should it be offered something in its place?

- **Look Underwater's Skill goes with the fish, not the perk** (16.11, D224): a fish's looks give the Skill to
  whoever fishes it, with no check that Look Underwater is held. Only a Wizard with it can look, so today it is the
  same either way. Or should the Skill need the perk held, in case something else ever shows a fish?
- **Look Underwater's text** (placeholder, CR-12): "…The better you know a fish, the better you fight it: +1 Fishing
  Skill against one you have seen as a shadow, +2 in its colours, +3 once you know what it is." Reads right?
- **The roll shows it as "+ 3 Look Underwater"** (16.11), the perk's name as the term, as an item's or perk's
  bonus shows. Or a word of its own ("known")?
- **Rift Fishing can be drawn at level 2 too** (16.11, D224), as every class perk with no level is, before level 4
  offers it for certain. Or keep it out of the draw before level 4?
- **The dive gives no Look Underwater Skill** (16.11, D224): it isn't the fishing roll, and only a Fighter dives.
  Fine?
- **A saved Wizard that took Look Underwater at a universal level** is offered only Recall at level 3, given
  without a choice; one that took Rift Fishing at level 3 gets two drawn perks at level 4. Fine?

- **The bite on a d20** (16.1): d20 + Fish Find ≥ 11 rather than keeping the d100 and counting each point as 5. The
  same odds a point; the d20 matches the fishing roll, but the bite loses the d100's fine steps. Fine?
- **Content's Fish Find bonuses divided by 5,** a small one rounded to at least ±1: a +3 becomes +1, worth more than
  before (5% against 3%).
- **Fish one point easier, not two** (16.4): at −1 a starting Skill of 0 loses about half its fights (51–55%) and
  a Fighter about a quarter (25–28%); at −2 they were 39–43% and 19%.
- **An old save's character gets a new split** in the migration (16.3) rather than having its old numbers scaled down.
- **Goblin gear's rolled Fish Find is a d2** (16.1, D220), a new die, in place of a d6 a fifth as big: the ticking
  charm, the fortune wheel and the pocket cannon now add 1 or 2. Or a flat +1?
- **The stew's Fish Find lost its spread** (16.1): fish that gave +2, +3 or +6 all give +1 now, +9 and +12 give +2.
  Should some stew fish give more, or is the d20 too coarse for stew buffs?
- **The rolled points are a d3 each** (16.3, D221), every stat as likely: a class rolls its own stat to 4 one time
  in 9, and puts both points elsewhere four times in 9. Or should the dice lean towards the class's own stat?
- **A fish's XP is its difficulty + 1** (16.4, D221), so the lucky hook and the clovers, which make a fish easier,
  still make it worth less, as before. Or should XP come from the species and band alone, whatever makes it easier?
- **An old save's fish already in the pools** (and the class fish on the water) are made a point easier in the
  migration, their XP kept, as new ones are; fish already caught keep their numbers. Fine?
- **The sim's `stats=min`** (16.3) shares the rolled points over the two other stats (Fighter 2/1/1), `stats=max`
  puts both on the class's own (4/0/0). Is 2/1/1 the "worst" character you want measured, or 2/2/0?
- **The Rogue's class line** (`content/classes/rogue-fisher.json`): "Has an eye for anything that isn't a fish: the
  most Loot Find, for white items and the odd treasure." Reads right?
- **The character pane shows Loot Find only**, not the Stuff Find and Treasure Find it adds up to. Show those too?
- **The Rogue's white-item XP counts a new character as level 1** (16.5, D222): at level 0 (under 10 XP) half the
  level rounded up would be 0. Fine, or should a level-0 Rogue get nothing?
- **What counts as a white item found** (16.5, D222): anything that goes into the bags from the water, goblin gear's
  finds and a class fish's stolen goods won back included; items from events, trades and vendors give no XP. Right
  line?
- **The XP shows after the find's line** as a fish's does: "You caught: Alchemist's vial. +1 XP." (`log.found-xp`,
  `log.item-xp`, placeholders). Or a line of its own?
- **The Rogue's class line** now ends "Every white item found gives XP, half the Rogue's level, rounded up." Reads
  right?
- **Fence under a green sun** (16.7, D222) offers two water plants, as everything found then is a plant: they are
  white items. Fine?
- **Polish with every white item here found** leaves the junk as junk and keeps waiting (16.7, D222). Or should it
  fall back to treasure, or be spent anyway?
- **The perks' new texts** (placeholders, CR-12): Fence "When you find a treasure, choose between two treasures; when
  you find a white item, between two white items. Gut is ready again after 3 casts."; Polish "The next junk you find,
  however many casts away, turns out to be a white item worth keeping."; Gut "…there may be something inside."; the
  log's "Under the grime, it is something worth keeping." and "Two things come up: …", and the choice dialog's
  title "Two finds".
- **Magpie Eye's text** (16.8, D223, placeholder, CR-12): "+1 Loot Find.", as Fish Sense's "+1 Fish Find." Fine?
- **Battle Focus and Full Force kept their descriptions** (16.8, D223): neither named its cooldown, and the line
  under them now says "every 13 casts" and "every 10 casts". Enough, or should the texts say more?
- **A fish waiting in a full bucket** (16.9, D223) lights Gut or Bend Reality only once it is kept, whichever fish
  was let go to make room; the log then says "Gut is ready!". A fish caught in the dive or an event into a full
  bucket lights nothing, as with room in it. Fine?
- **Ever-Summoning's 13 casts** (16.10, D223): the 3 summoned casts, then 10, so 3 certain bites in 13, as D216
  says; plain Summon Fish's 10 count its own summoned cast (once in 10). Or 10 counting the third (3 in 12, what the
  stand-in sim measured)?
- **Ever-Summoning's text** (placeholder, CR-12): "Summon Fish lasts for your next 3 casts, and its cooldown starts
  after the third." Reads right?
- **Slow (the witch's spell) doubles only Summon Fish's 10 casts** with Ever-Summoning (16.10, D223), not the 3
  summoned ones: 23 casts, not 26. Fine?

## The green sun and the blood moon: Claude's calls (15.1, 15.2, D211)

- **A treasure or a white find** that would have come under a green sun is a plant too, and there is no empty hook,
  at a spot with plants.
- **A blood moon is rolled at the first sunset of the full phase**, once per full moon, not every night of it.
- **The blood moon's buff** on the bar names it, with no effects; the green sun's carries fish find −10.
- **The omens' colours in the log** (`styles.css`): the green sun's #8fd14f in the dark theme and #2f7a12 in the
  light, the blood moon's #e0503a and #a3160f. Read well on both, and apart from the bad news's red?
- **The aquarium's predators don't grow** when they eat (D212 is the pools only). Should they?

## The water devil: to try in the game and on the art sheet (14.3)

Start it from the `?dev` bench (Events: `water-devil`), best at the open water; or play it on the art sheet
(`art.html`, "The water devil (fish-bombs)"), where the sliders change the numbers as you play.

- **The game's name, `fish-bombs`**, as `play: fish-bombs` writes it. Fine, or another?
- **The numbers I had to guess** (`FISH_BOMBS` in `src/engine/minigames.js`; the spec didn't give them): a tap counts
  6 px outside a fish; a throw goes no higher than 18 px from the top; it lands at least 12 px inside the walls; the
  first throw 0.8 s after the first tap and after each heart lost; a bumped red fish goes up at 137 px/s and 55 px/s
  sideways; a miss flies 18–34 px to his side and 12–28 px above his hands; he flashes white 0.3 s; he stands at
  least 24 px inside the play area. The fish's five sizes are radii 2, 3, 4, 5 and 6 px.
- **The spec's numbers scaled by 256/560** (gravity 238 rising to 412, the rise of 32 px, his move of 73 px), its
  times kept. The drop from the devil to the bottom is only 73 px at the open water, so the fish fall fast and the
  bands are 18 px each. Too fast, too easy, too hard?
- **A d20 per throw:** each toss-back rolls the small d20 over the scene with the show dice setting on, as you
  asked; with several fish it may be a lot of dice. Keep it, or the words only?
- **The words on screen** (placeholders): the hint "Tap a fish to throw it back", "19+", "17 Hit!", "17 Missed" and
  "Armed!".
- **Where things are:** the devil's hearts along the top middle, yours along the bottom middle (fish land on them);
  a key (Space) only starts the game, it can't throw.
- **The event** (`content/events/water-devil.md`, all placeholder words): at the open water only, weight 1 in its
  own draw (the spot had none). One choice, "Stand your ground": should there be a way to flee, and what would it
  cost? Lost, he takes a d6 of fish, the least valuable first, and is away **d6 + 2 days**.
- **The Arcana of Fish Explosions:** common stuff, value 3 (a guess), flavour mine.

## The first minigame: to try in the game (14.1)

Start it from the `?dev` bench (Events: `fish-cant-swim`), at the reedy shore or anywhere.

- **How fish-swim feels** (`FISH_SWIM` in `src/engine/minigames.js`, in `docs/knobs.md`): eight obstacles, a 70 px
  gap, sinking at up to 170 px a second, a kick of 120 px a second, the obstacles coming at 52 px a second. Too hard,
  too easy, too long?
- **The event** (`content/events/fish-cant-swim.md`, a placeholder): a pumpkinseed at the reedy shore, in its own
  draw beside the prisoner and the junk collector; back again 5 days after it last came. Helping it gives 1 Luck,
  25 XP and the flag `helped-swimmer`; a loss gives nothing. Right fish, right place, right reward?
- **Your line, edited:** "You there, fisherman! I never learnt to swim, and my supper's on the far side of those
  reeds. Help a fish out?" Does it read right?
- **The catch roll shows only your d20** in the pop-up, gold or red, as an event's roll does; the fish's d20 and both
  totals are in the log, as the dive's are. Or should the fish's die be thrown too, as on the line?
- **The helped fish's return** (14.2, `content/events/swimmer-caught.md`): titled "A familiar pumpkinseed", it
  opens "The fish on your line looks up at you, and you know that face." before your line, edited: "Aw, man! You
  taught me how to swim, and now you're going to catch me? Come on. Let me go." The choices: "Let it go" and "Keep
  it". Letting it go gives nothing back but the Luck kept. Read right?
- **Before the first tap nothing moves,** with "Tap to swim" over the water, so a phone player isn't caught out. A
  run's end holds 0.9 s, the fish belly up if lost, before the event's next slide.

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
- **With "Show dice" off, the dive shows no dice,** only the log line. Fine?
- **The dive's losing die is the roll's loser** (D208): a fish whose roll the player won but a full bucket let go
  still greys the fish's die, not the player's. And above water the losing die doesn't grey, only one that didn't
  count (advantage). Both fine?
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

- **Hiding on the title screen** (13.14): its fish are species with no actual fish behind them, so there they hide
  by their species' middle lengths. Fine?
- **The marbled lungfish on the eel's numbers** (13.11, D203) is about 19 kg at 2 m, but a small one is light:
  0.4 kg at 60 cm, as an eel is slimmer. Fine?
- **A fish you let go can be eaten under the water before Recall brings it back** (13.18, D203), and one that got
  away with Jump In lit can be gone before the dive (the ability then does nothing). Fine?
- **Bend Reality's line now reads** "You bend reality around [Large Northern pike]. It grows to 87 cm." (D208): it
  can sound as if the pike was large before. Reword it, as "You bend reality: the pike becomes a [Large Northern
  pike], 87 cm."?
- **An event's `release: fish` still takes a marked fish first** (D208): Claude counted only letting go from the
  bucket (and from a full bucket) as letting go; an event's release isn't counted for the Conservationist anyway. Fine?
- **A predator's strike under the water:** its shadow swims to where the prey was, three rings and a little foam.
  Big enough to notice?
- **The deep water shows few shadows,** since its fish swim low (bottom swimmers show 15% of the time).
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

- **The junk collector with empty bags** (13.22, `content/events/junk-collector.md`): she peers into the bags and
  says "Nothing? Fish I don't want. Junk, fool. Bring me junk next time.", and the one choice reads "Next time,
  then". Do the line and the choice read right?
- **The scholar at the inn** (13.12, D203): he sits behind the round table, at the front left; his calls are "Those
  pages... may I?" and, once all three are held, "All three? Bring them here!" (a new request, so his call comes back
  after a "Not yet"); his life lines are "Dragons, a flood, a valley. But in what order?" and "This ink is older than
  the town.". Right place, and do the lines read right?
- **The scholar's event kept its id** (13.12): `the-scholar` changed its trigger in place to a tap rather than being
  retired for a new one, since its slides and flag stayed the same. Fine?
- **The Guild's man's leaving lives in the engine** (D208, `guildManLeaves` in `src/engine/events.js`): his flag
  and timer names are written there, and the d6 of days before the first trip is a knob in the code
  (`GUILD_BACK_DIE`), no longer in an event file. Fine there?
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
