# Stall build spec: the Bakery (World 4, Hearthbake)

Status: **build v2, proposal** — Dec 25, 2026 (first written Dec 22). Not built yet; it is part of milestone W2 (`specs/build-plan.md`). The owner played build v1 on his phone (Dec 22), then a mockup of v2's play as it grew (Dec 24 and 25): "Okay! I genuinely like this now." "I like the recent adjustments to the level." This file is written around both (§0). The live web build still runs **v1** (Dec 21) until v2 is built: every v1 rule that v2 replaces is kept, word for word, in §18, and that section describes the live build. Platform-neutral; the web specifics are in `specs/platform/web/README.md` ("Stalls").

How the player answers is not the Bakery's own: it is the equation board in `specs/equation-building.md` (cited as **EQ-nn**). The owner, Dec 22: "This isn't Bakery specific. The bakery spec should refer to the 'equation building' spec." How a round opens, the optional lessons, sound and music are general too: `specs/towns-and-stalls.md` §5.1 (**TS-31** to **TS-40**, **TS-49**). The top bar, the menu, the saved game and leaving are the whole game's: `specs/game-flow.md` (**GF-nn**). This file only says what is the Bakery's: the story, its few lines, its lesson, the piles, each challenge level's board, the limits and the outcomes.

Sources:
- `specs/design/world-04/hearthbake/bakery.md` (the paper design, cited as **D §n**) is the source for the story, the rounds and the results. Where it describes the tray, tapping the sack, read-aloud or speech, it is superseded by EQ and this file (its banner says which parts). A v2 rule marked **(owner, …)**, **(played, Dec 24)** or **(proposal)** that differs from the design is the change under review: it replaces the design's text for that rule (the banner lists them too). Elsewhere, where this file and the design differ, the design wins and this file is wrong.
- `specs/design/canvas.md` (CV-nn) is the source for how the scene fits each screen; its tray (CV-05, CV-06) is replaced by the board (EQ-22, §10).
- `specs/design/world-04/hearthbake/bakery-art.md` lists the art. The look is changing (`specs/art-direction.md` AD-09).

Marks: **(owner, *date*)** is the owner's decision; **(played, *date*)** is a detail of the mockup, which he played and likes as a whole but has not ruled on by itself; **(proposal)** is new in v2 and his to accept, change or drop; **(build choice)** is a v1 choice that still stands. Each rule carries its mark where it stands; §0 sums up the two playtests behind v2, and the open proposals and build choices are gathered in §14.

## 0. What changed from v1 (the owner, Dec 22, 24 and 25)
- "The fake voice has to go... If anything, we should just print text to be read." What few words there are, are printed; nothing is spoken (§8, §12).
- "When I first landed on the bakery screen, it wasn't immediately clear what needed to be done." One short line says what the player is there for, and a small animation shows the first move (BK-60, BK-130). "All the instructions should say is "Help Ada make up for missing measuring cups". When the player begins moving the cards, the instructions fade." (Dec 24)
- "I think the "lesson" should be a separate panel." The teaching lines are gone from play; an optional picture lesson holds them (BK-62, BK-133 to BK-135).
- "The pallet of selected items feels a little off." The tray and its board of measures are gone (§18 keeps v1's).
- "I do want the player to become familiar with the proper notations, so selecting items doesn't quite fit." The player drops cards that become a written equation: `1/8 + 1/8 = 1/4` (EQ-01, EQ-26, §4).
- "Submitting an answer should animate the scene based on what the player entered." Ada scoops once per value in the equation, then the oven shows the loaf (EQ-19, BK-41).
- The story of the first round: "maybe the baker is missing their quarter cup and only has a one-eighth cup available on the bench" (BK-25).
- "Early rounds provide the player with more on the board. Later rounds push the player to build more of the equation." Level 1 arrives as a full shape; levels 2 to 5 make the player extend it with `+` (§3).
- The look is to be cartoonish and cute, in the direction of the mockup ("It looks playful and fun.", Dec 24): `specs/art-direction.md` AD-09, BK-03.
- "The rounds should be random and continue on as long as the player keeps going." No numbers for rounds anywhere (TS-13, §3). (Dec 25)
- A plain chevron back to the town, **Learn how** as a clear button at the top, and a hamburger menu that holds the sound and nothing of the play (GF-20 to GF-24, BK-78). (Dec 25)
- Music from the start of the level, and five tunes to pick from, or Off (TS-39, TS-49, BK-103). (Dec 24)

## 1. What is built
- BK-01: The Bakery is entry `{ world: 4, stall: 'bakery' }` in the stall registry (`specs/harness.md` H-20). In the game it stands behind the Bakery's door in Hearthbake (GF-28); in the harness, Play opens it (H-24).
- BK-02: Everything in D §4 to §11 is built, except the parts its banner marks superseded and the items in §13 (not in this build). The answer is built on the equation board, `specs/equation-building.md` §2 to §6, with the Bakery's piles, boards and limits below.
- BK-03: **Look and art.** v2 is drawn in AD-09's direction: clean, bright cartoon shapes drawn by Claude in code, as in the mockup (`specs/design/world-04/hearthbake/reference/bakery-room.png`), with Ada after the version the owner picked and a more finished scene **(owner, Dec 24; of the mockup with both: "This looks great! I really like this.")**. The build uses the mockup's drawing. The painted round 1 to 3 pieces (`bakery-art.md`) are what the live v1 uses and don't carry over **(proposal)**.

## 2. Measures and amounts
- BK-10: Every amount and measure is an exact fraction of its unit (a cup, or a dozen eggs). No floating point anywhere in a decision or a result (EQ-20).
- BK-11: The flour measures are the 1/2 cup, 1/3 cup and 1/4 cup (tin cups) and the 1/8 scoop (brass). Eggs are single eggs, each 1/12 of a dozen; an egg's card reads **1/12** **(proposal)**.
- BK-12: The 2-cup jug holds 4 of the 1/2, 6 of the 1/3, 8 of the 1/4 and 16 of the 1/8; the egg tray holds 12 eggs (D R-03).

## 3. The round pool and each level's board
The player keeps playing as long as they like; the rounds are drawn at random and never run out (TS-11, TS-13) **(owner, Dec 25)**. The pool of rounds is v1's (D §6). What v2 changes is what is written on the board when the round opens and which piles are on the bench.

| Level | Rounds (amount with measure → exact count) | Board arrives as (EQ-16) | Piles on the bench | Slot limit |
|-------|---------------------------------------------|------|------|------|
| 1 | 1 cup with 1/2 → 2 · 1 cup with 1/4 → 4 · 1/2 cup with 1/4 → 2 · 1/4 cup with 1/8 → 2 | **Full shape** **(proposal; the owner, Dec 22: "Okay. Yeah, I like this.")**: as many slots as the exact count, joined by given `+`, then `= amount` (`_ + _ = 1/4`) | The measure and one that doesn't fit (BK-26) | (the shape) |
| 2 | 1/2 cup with 1/8 → 4 · 3/4 cup with 1/8 → 6 · 1 cup with 1/8 → 8 | **One slot**: `_ = amount` | 1/8, `+` | 10 |
| 3 | eggs: 1/4 dozen → 3 · 1/2 dozen → 6 · 2/3 dozen → 8 · 3/4 dozen → 9 · 5/6 dozen → 10 | **One slot** | 1/12 (eggs), `+` | 12 |
| 4 | old cards: 6/8 cup with 1/4 → 3 · 4/8 cup with 1/4 → 2 · 4/8 cup with 1/2 → 1 · 8/8 cup with 1/4 → 4 | **One slot** | the measure, `+` | 6 |
| 5 | see BK-21 | **One slot** | the round's measures, `+` | 8 |

The slot limits are v1's board slots (D R-03): the level's largest answer plus 2, never shown.

- BK-20: Level 4 amounts are written as the old card has them (6/8, not 3/4) and never reduced on the card, the board or in any line.
- BK-21: Level 5 benches (v1's trays, now piles), each listed largest measure first (the pile order, **build choice**). The measures that make the amount alone are in bold.

| Amount | Piles |
|--------|-------|
| 1/4 cup | 1/2, **1/8** · 1/3, **1/8** · 1/2, 1/3, **1/8** |
| 1/2 cup | 1/3, **1/4** · 1/3, **1/8** · 1/3, **1/4**, **1/8** |
| 3/4 cup | 1/2, **1/8** · 1/3, **1/8** · 1/2, 1/3, **1/8** |
| 2/3 cup | **1/3**, 1/4 · **1/3**, 1/8 |

- BK-27: **Fixed first rounds** (TS-29, EQ-17; which rounds, **proposal**). The first time the player reaches each level, its first round is this one; after it the level's rounds are random (BK-23). A fixed round is exempt from BK-23's no-repeat rule, and the next random round still never repeats it.

| Level | Fixed first round | What it shows |
|-------|-------------------|---------------|
| 1 | BK-25's story round | Cards into blanks, Submit |
| 2 | 1/2 cup with the 1/8, `_ = 1/2` | The `+` card adds a blank (BK-130's ghost `+`) |
| 3 | 1/4 dozen eggs, `_ = 1/4` | Egg cards, counted in twelfths |
| 4 | 6/8 cup with the 1/4, `_ = 6/8` | An old card in eighths, a bigger measure |
| 5 | 1/2 cup with the 1/3 and the 1/4 | More than one measure on the bench, one that can't make the amount |

  A fixed round counts as played once it is submitted; one left or put away before Submit comes back next time. Only the level-1 round gives its answer away, so only it is a teaching round (BK-25); the others count like any round. Whether a level needs more fixed rounds is open (§14).
- BK-28: **Egg rounds wait for their drawings.** The egg card, tray and cakes are not drawn in the new look yet, so until they are the build leaves level 3 out: the levels run 1, 2, 4, 5, and a climb from 2 goes to 4, a fall or a later-day step down (BK-81) from 4 goes to 2 **(played, Dec 25)**. A stored level 3 (from v1) is read as level 2. Everything here about eggs stands for when they arrive (§13).
- BK-22: Every round in the pool satisfies D R-01 and R-05; tests check every one (§16).
- BK-23: Apart from the fixed rounds (BK-25, BK-27), a round is drawn uniformly at random from the current level's pool (a level-5 round: an amount uniformly, then one of its benches uniformly), except that it never repeats the previous round's amount and measure, including the last round of the previous visit, which is stored (**build choice**), (D R-02; at level 5, the same amount and bench). The draw uses an injectable random source so tests are repeatable.
- BK-24: Batch, by unit: flour rounds bake a loaf, egg rounds a cake (BK-41, BK-42). The opening line never names the batch (BK-60) **(proposal)**.
- BK-25: **The first round ever** is the owner's story round: 1/4 cup with the 1/8 scoop, `_ + _ = 1/4`, and the 1/8 pile alone, because the quarter cup is missing and the eighth scoop is all that's on the bench **(owner, Dec 22)**. The bench tells that story; no line has to (BK-60). Its shape and its one pile give the answer away, so it is a teaching round (EQ-17): it bakes and is chalked like any round. It counts toward no level, star or hint rule (§7) **(proposal)**.
- BK-26: **Level 1's second pile** **(owner, Dec 22)**. After the first round ever, every level-1 round adds one pile that doesn't fit, so the decision is which measure (the slots give the count; EQ-17, TS-10). Never the amount's own size (the 1/4 cup is missing for 1/4 cup, EQ-10), and never a size that fills the shape another way:

| Round | Board | Piles (largest first) | The other pile alone gives |
|-------|-------|-----------------------|----------------------------|
| 1 cup with 1/2 | `_ + _ = 1` | 1/2, 1/4 | 1/4 + 1/4: a pancake |
| 1 cup with 1/4 | `_ + _ + _ + _ = 1` | 1/2, 1/4 | 1/2 four times: a brick |
| 1/2 cup with 1/4 | `_ + _ = 1/2` | 1/4, 1/8 | 1/8 + 1/8: a pancake |
| 1/4 cup with 1/8 | `_ + _ = 1/4` | 1/2, 1/8 | 1/2 + 1/2: a brick |

  Mixed fillings (`1/2 + 1/4`) are allowed and bake by their total (BK-40); none of them makes the amount either.

## 4. One round
1. **Job.** The opening line shows (BK-60) and the round is live at once (TS-31, EQ-28). The recipe card in the scene shows the amount as a stacked fraction with its unit, and the board gives the same amount after the `=`. The board shows the level's shape (§3) and the bench shows the round's piles.
2. **Build.** The player builds the equation on the board as EQ-02 to EQ-09 and EQ-26 say.
   - BK-120: Scalar cards fill slots. At levels 2 to 5 the player extends the built side with `+` cards (EQ-03, EQ-04) **(owner, Dec 22: the player drags a `+` card, which adds an empty slot)**. Level 1 has no `+` pile; its `+` are given (EQ-12).
   - BK-121: **Slot limit** (EQ-09): once the built side has the level's slot limit (§3), the equation no longer opens for a `+`, and one dropped anyway slides back, silently except at level 3 (BK-122).
   - BK-122: **Jug limit** (EQ-09): a flour card dropped that would bring the built side's total over 2 cups slides back, and Ada says "That's all the jug holds." If the slot it was meant for was added by the player, that slot and the `+` that goes with it (EQ-07) go too **(played, Dec 24)**. The player makes room by pulling a value off (EQ-07). The egg limit is the slot limit (12, the egg tray): at level 3 a `+` past it slides back and Ada says "That's all the tray holds."
   - BK-34: The board follows EQ-13: no running total and no mark of whether the equation is true. The bowl and the sack carry no marks (D R-04).
3. **Submit.** EQ-18: the green **Submit** is live once the board has no open slot. Pressing it locks the board.
4. **Result.** BK-40 to BK-46. Ada says a few words (BK-43).
5. **Why.** BK-50 to BK-53.
6. **Next.** BK-36: A **Next batch** control shows as soon as the result line does, and starts the next round, for as long as the player keeps going (**build choice**: the design does not say what moves the player on; a tap keeps the pace the player's own). The player need not wait for the why step **(played, Dec 24)**: pressing it early finishes the step at once, with the chalked equality and any star arriving together, and then starts the next round **(proposal)**. The chevron is live through every step (TS-08, GF-21).
   - BK-141: A smaller, plainer **Bake again** beside it plays the same round once more, from an empty board, whatever the result was **(played, Dec 25)**. After a miss the repeat counts like any round, except that if that miss moved the player down a level, the repeat is no longer at their level and counts toward neither climb nor fall. After a proper result it bakes and is chalked as usual but counts toward no level, star or hint rule, so repeating a solved round never climbs **(proposal; the mockup counted it)**. A repeated fixed round is not fixed the second time, except that the first round ever still counts toward nothing (BK-25).

- BK-140: **Kept from v1's build readings** (each a **build choice**, so they outlive §18):
  - The hint's jug (BK-87) shows the marks and the recipe's line only; nothing stacks in it during the build (EQ-13). The measures stack in the why step.
  - A round's result is saved the moment Submit is pressed, so leaving mid-bake keeps it.
  - Coming back on a later day (BK-81) to a board half built (not submitted) puts that round away and starts the new visit's first round; a bake or why step under way plays out.
  - ★★★ eligibility (★★ and level 4 reached) is checked at the start of the visit. A ★★★ revisit drop happens at the first miss among the first three rounds.
  - A slate line is smudged when its value equals the round's amount, whatever the unit.
  - Builder "start at level N" puts away an unfinished round, sets the last visit to today (so the level is not dropped on Play), and level 4 or 5 counts as having reached level 4.
  - Builder "start at level N" also counts the first round ever and the fixed rounds of the levels below N as played, so the first round is level N's fixed round (BK-27).
  - The rack's loaves are drawn at half size so three fit on the 64-wide rack; a proper loaf hops there when Next batch starts the next round.
  - Close-up panels sit between the slate and the oven ledge (world x 282 to 362), over part of Ada.
  - Where the view would be wider than the plate (never on the targets), it slides only as far as keeps the whole plate in view, and bars fill the rest.

## 5. Results
- BK-40: r = (the built side's total) ÷ amount, as an exact fraction. Bands (D §7): r = 1 proper; 3/4 ≤ r < 1 a bit flat; r < 3/4 pancake; 1 < r ≤ 5/4 a bit tight; r > 5/4 brick.
- BK-41: **Ada plays out the equation** (EQ-19) **(owner, Dec 22; the details, played, Dec 24)**. For each value, left to right, the written value lights, and Ada dips that measure into the sack, levels it and tips it into the bowl with a puff of flour (an egg: she cracks one into the bowl). About half a second a value, faster for long equations so the scooping takes at most 3 s. Then she stirs, and flour rounds (levels 1, 2, 4, 5) bake a loaf: dough onto the peel, into the oven, then the result on the oven ledge, one of five loaves told apart by shape (proper, a bit flat, pancake, a bit tight, brick).
- BK-42: Egg rounds (level 3) bake a cake (D §7): proper → a proper cake; a bit flat (short) → a cake that rises less, with a crack; pancake → a crumbled cake; a bit tight (over) → a cake that settles a little as it cools; brick → a cake with a sunken middle.
- BK-43: **Ada's result line** is a few words (TS-32) and says "not yet" on a miss, never "wrong". The oven shows the rest.

| Band | Flour **(played, Dec 24)** | Eggs **(proposal)** |
|------|-------|------|
| Proper | "That's a proper loaf." | "That's a proper cake." |
| A bit flat (short) | "Not yet. A bit flat." | "Not yet. A bit dry." |
| Pancake | "Not yet. That's a pancake." | "Not yet. That one crumbled." |
| A bit tight (over) | "Not yet. A bit tight." | "Not yet. A bit damp." |
| Brick | "Not yet. That's a brick." | "Not yet. That one sank." |

- BK-44: **Can't be done** (D §7). At level 5, when every value in the equation is the same measure and that measure cannot make the amount at any count: the bread follows BK-40's band, and Ada's line is "Not yet. Try the other measure." **(played, Dec 24)**, or "Not yet. Try another measure." where the bench has three **(proposal)**. "Can't be done" is a miss for every counter in §7.
- BK-45: A proper loaf goes on the window rack when the rack is in view (CV-04 scenery): the rack holds 3, the oldest goes when a fourth arrives. The rack is not stored between visits (**build choice**). (A customer taking it is in §13.)
- BK-46: **Mixed measures** **(owner, Dec 22; TS-30)**. A board may mix measures (`1/2 + 1/8 + 1/8 = 3/4` at level 5). It bakes by its total like any board: the oven goes by the flour (AD-04). Adding unlike fractions is World 5's skill (5.NF.A.1), so a mix is never needed: every round, fixed or random, can be made with one measure alone, which needs only like denominators (D R-01, TS-30). A test checks every round in the pool and every fixed round for a one-measure answer.

## 6. The why step
- BK-50: Runs after every result (D §7). A close-up panel (CV-08) shows the 2-cup glass jug for flour rounds, marked in eighths, or in thirds where the amount or any value in the equation is a third (D §4.5). The recipe's line is drawn at the amount; the player's measures stack in one at a time, in the order they stand in the equation, each at its own size **(played, Dec 24)** (about 250 ms apart, **build choice**). The stack top lands on, under or over the line.
- BK-51: Egg rounds show the 12-hollow egg tray, 3 rows of 4 (a row is 1/3 dozen, a column 1/4 dozen; D §5). The eggs are laid in row by row, left to right; the recipe's line is an outline around the first k hollows, k = amount × 12, which always fills whole rows or a run along the last row (**build choice**).
- BK-52: On a proper result Ada chalks the equality (BK-70), with no words about it. On any other result the panel shows the stack against the line and nothing is chalked.
- BK-53: The panel closes on Next batch or Bake again (or the chevron).

## 7. Challenge level, meter and hint
All of this is D §8, a proposal built as written (§14). None of it is ever shown as a number, a counter, a streak or a timer (TS-28). The first round ever counts toward none of it (BK-25).

- BK-80: **Level.** A new player starts at level 1. Three proper results in a row at the current level move up one (to at most 5); three misses in a row move down one (to at least 1) **(proposal, the numbers; played, Dec 25)**. Both counts start over when the level changes.
- BK-81: **Returning.** A visit is one time the Bakery is opened (from the town, by Resume, or from the harness), or the game is brought back to the front on a later calendar day than the visit it was in. A pending day check (BK-85a) from an earlier day is dropped. At the start of a visit on a later calendar day than the last visit (the device's local date), the level starts one below where it was left, never below 1, and the climb and fall counts start over (D §8: "A returning player starts one level below"; applying it only on a later day, not on every visit, is a **build choice**). The stored last-visit day only ever moves forward: a visit on an earlier date than the stored one (a clock change, travel) is treated as the same day and leaves the stored day as it was.
- BK-82: **★** first proper result, hinted or not, on any round but the first round ever (BK-25) **(proposal; v1: any first proper result)**.
- BK-83: **★★** five proper results in a row, each at level 3 or above. A miss, or a round below level 3, ends the run. The run carries across level changes. Hinted rounds neither count nor break it.
- BK-84: **★★★** needs ★★ and that the player has ever reached level 4. On a visit on a later calendar day than the last visit, if the first three rounds of the visit are all proper and none hinted, ★★★ is earned. Because the climb count starts over at such a visit (BK-81), those three rounds are all at the level the player restarts at (D §8).
- BK-85: **Revisit.** With ★★★, a visit on a later calendar day whose first three rounds are not all proper (and unhinted) drops the meter to ★★. It comes back as in BK-84.
- BK-85a: The later-day check of BK-84 and BK-85 belongs to the day, not to one opening of the game: it stays pending, with the rounds counted so far, across visits that day until three rounds have finished (**build choice**; a visit with no rounds must not use up the day's check).
- BK-86: **Where the meter shows** is open: the top bar no longer has room for it (GF-20). Until it has a place, stars are counted and stored but not shown, and the chime waits with them **(proposal)**; the rest of this rule is for when it does. Stars are earned in order. The meter shows a star only once it has arrived in the why step; nothing redraws it earlier (for example on returning to the app mid-bake). The meter's change is shown as stars arriving (tier-adventure §3.4, 250 ms apart) with the star chime; nothing is written about it.
- BK-87: **Hint.** After two misses in a row (counted across levels, **build choice**), the next round opens with Ada's offer "The glass jug's here if you want it." and a **Use the jug** control (BK-63). Taking it shows the jug panel (or egg tray) during the build with the recipe's line and **the measure's own marks** (halves for the 1/2, thirds for the 1/3, quarters for the 1/4, eighths for the 1/8, single hollows for eggs), so the marks up to the line are the exact count; for that round only. At levels 1 and 5, where the bench has more than one measure, the marks follow the pile the player last took a card from; before any card, the panel shows the line alone **(proposal; v1: the measure picked)**. The why step's jug (BK-50) keeps its eighths or thirds. A hinted round still bakes and still earns ★ (BK-82), but does not count toward the climb, the fall, ★★ or ★★★, and does not break a ★★ run. Finishing a hinted round sets the miss count for the offer to 0. The offer stays on every round until it is taken or a proper result clears the misses.

## 8. Copy
Every line is printed text. Nothing is spoken **(owner, Dec 22)**.

- BK-60: **The opening line** (TS-31) is "Help Ada make up for missing measuring cups", and it is the only instruction a round gives **(owner, Dec 24)**. It shows when the round opens and fades when the player first picks up a card, by drag or by tap. It comes back only with the next round. It is the same in every round, except that egg rounds have no measuring cup missing, so there it reads "Help Ada count out the eggs" **(proposal)**.
- BK-61: **Fractions in words** (D §11), one way wherever a fraction is written out as words (holding a card, a written value, the given amount or the recipe card's fraction, EQ-25): 1 cup "one cup"; 1/2 "half a cup"; 1/3 "a third of a cup"; 2/3 "two thirds of a cup"; 1/4 "a quarter of a cup"; 3/4 "three quarters of a cup"; n/8 "{n} eighths of a cup" (1/8 "one eighth of a cup"); 1/12 "one egg, a twelfth of a dozen"; dozens: 1/4 "a quarter of a dozen", 1/2 "half a dozen", 2/3 "two thirds of a dozen", 3/4 "three quarters of a dozen", 5/6 "five sixths of a dozen". Quarters add "also said a fourth" / "three fourths" when held. (v1's rule, now as text, not speech.)
- BK-62: **No teaching in play** **(owner, Dec 24)**. Nothing explains the math, the notation or the board during a round. The recipe card, the stamped measures, the board and the slate carry the notation (TS-09); the lesson explains it to a player who opens it.
- BK-133: **Learn how** (TS-33, TS-34), the big button at the top (BK-78), opens Ada's lesson, on building an amount from equal smaller parts **(owner, Dec 24: "I really like the lesson, too!"; the content below, played)**. Four steps, each one drawing and a line or two:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | What the bottom number means | A glass cup in 6 equal parts fills, one scoop at a time, beside a big 1/6 (top: 1 scoop; bottom: 6 fill the cup) | "6 equal scoops fill this cup. So 1 scoop is 1/6 of the cup." |
| 2 | More parts, smaller parts | Three cups the same size, with 1/2, 1/3 and 1/6 of each filled | "If it takes more scoops to fill the cup, each scoop is smaller." |
| 3 | Add scoops to reach the line | A cup with a line at 1/2; three 1/6 scoops go in, and 1/6 + 1/6 + 1/6 = 3/6 is written under it as they land | "Add 1/6 scoops until you reach the line. 3 scoops make 3/6." |
| 4 | Same amount, two names | Two cups side by side, 3/6 and 1/2, one line across both | "3/6 and 1/2 reach the same line. They are the same amount." |

  Fractions in the words are stacked, as on the board. The controls are **Next**, **Back**, a close button, and **Play** on the last step, which closes the lesson, with **Learn more** beside it; a sideways swipe turns the step too.
- BK-134: **The lessons' numbers** (TS-35). The first lesson adds in sixths and the deeper one in fifths, and neither is ever on a bench, so no step works a round. Bench sizes are only shown for what they mean: the 1/2 and 1/3 cups in step 2, the 1/2 in step 4, and the 1/4 the deeper lesson's last step names. Such a drawing shows that 2 halves or 4 quarters fill a cup, which on a whole-cup round (1 cup, 8/8) is close to the answer; that is accepted because it is what the bottom number means, and the player chose to look it up **(proposal)**. The check: no equation, count or drawing in either lesson adds bench measures together to make a round's amount.
- BK-135: **Learn more** (TS-36) opens the deeper lesson from the last step of the first, in the same panel, with the same controls; **Back** on its first step returns to the first lesson. **(owner, Dec 24: it "could cover the terminology like "numerator" and "denominator" and "quotient". Maybe something about, "sometimes it's written like ..." that shows alternate notation")** Its steps, with "sum" and "common denominator" added because adding is what the stall does **(played, Dec 24: "I find it well organized and thoughtful.")**:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Names for the two numbers | A glass cup in 5 equal parts, 3 full, beside a big 3/5 with both numbers labelled | "The **numerator** counts the parts you have. The **denominator** tells how many equal parts make the whole." |
| 2 | A fraction is a division | One loaf cut and shared onto 5 plates; 1 ÷ 5 = 1/5, with the 1/5 labelled quotient | "Share 1 loaf among 5 plates. Each plate gets 1 ÷ 5, or 1/5 of the loaf. The answer to a division is the **quotient**." |
| 3 | Adding with the same denominator | Three cups in fifths, 1/5 + 2/5 = 3/5, with the common denominator and the sum labelled | "1/5 and 2/5 both have the denominator 5. That is a **common denominator**. Add the numerators: 1 + 2 = 3. The answer is the **sum**." |
| 4 | Sometimes it's written like this | A cup in 4 equal parts, 1 full, and six ways to write it: stacked 1 over 4, 1/4, 1 ÷ 4, 0.25, one fourth, one quarter | "You may see any of these. They all mean the same amount." |

  A fraction as a division is World 5's skill (`w05.nf.fraction-as-division`), and no round here needs it (TS-30, TS-36).
- BK-63: **What Ada says, and when.** Never more than one line shows, and none of them blocks a drop, a tap or a button (TS-31, TS-32). Nothing has to be tapped away.
  - **Opening line** (BK-60): from the start of the round until the player picks up a card.
  - **Hint offer** (BK-87), where due: takes the opening line's place and fades the same way. Its **Use the jug** control stays for the whole build.
  - **Refusal line** (BK-122): shows at once, until the player's next lift or tap.
  - **Result line** (BK-43): from the result until the next round.
  No line has an exclamation mark, "wrong", "incorrect" or "try again" (tier-adventure §3.6); a unit test checks every string the stall can show, the lessons' included.
- BK-130: **The first move, shown** **(owner, Dec 24: "The simple animation showing the card being dragged onto the board was enough.")**. On the player's first round, until they pick up a card, a ghost card glides from the pile to the first blank every few seconds, and the pile has a soft glow. On the first round with a `+` pile (level 2's, for a new player), once a value is written and until the player has used a `+`, a ghost `+` does the same toward that value's right side **(played, Dec 24)**. No ghost measure shows where the bench has more than one, since it would point at one of them (only a player coming from v1 at level 5 can meet that). Nothing else on any round points at a pile.
- BK-132: **The recipe card's drawing** (D §5): a cup in parts, or a bar in parts for a dozen, never 12 eggs. It is a picture on the card with no words, on every round of the player's first visit whose amount is written as a fraction (a visit counts once its first round has been submitted); after that, tapping the card's fraction brings it back for that round.

## 9. The slate
- BK-70: The slate shows the latest four equalities made, newest at the bottom (D §5). With one measure on the board it is "{amount} = {count}/{measure's denominator}" (**3/4 = 6/8**; eggs **3/4 = 9/12**; level 4 **6/8 = 3/4**; level 5 with the 1/4, **1/2 = 2/4**), never reduced. With mixed measures (BK-46) it is the amount and the built side as entered (**3/4 = 1/2 + 1/8 + 1/8**) **(proposal)**. Fractions are stacked (D §11). The same equality made again moves to the bottom instead of showing twice, and an equality whose two sides are written the same ("2/3 = 2/3") is not chalked (**build choice**).
- BK-71: During a round, any line whose value equals the round's amount is drawn as a smudge (D §5) and chalked back in at the result.
- BK-71a: A smudged line (BK-71) is drawn as a chalk smear with no numerals in it, so it can't be read at any size.
- BK-72: The slate is stored (BK-91). (v1's read-aloud tap is in §18.)
- BK-73: The slate's lines sit on the part of the chalkboard in view, right-aligned (bakery-art §5, the narrowest shapes cut its left part). The chalk is at least 13 dp (tier-adventure §3.2 caption size); where four lines don't fit at that size, the slate shows the latest lines that do (**build choice**).

## 10. Scene, board and screen
- BK-75: The scene follows canvas.md §2 to §5 exactly, with the board in the tray's place (EQ-22). The places below are for the painted v1 pieces; new art (BK-03) sets its own, keeping every piece's role and order. The plate's core is x 232–448, y 8–224 (bakery-art §5). Sprite places on the plate, in world pixels (top-left corner, from bakery-art §5 and its mock-ups):

| Sprite | Place | Notes |
|--------|-------|-------|
| Ada (`ada-1`, 96 × 128) | 256, 30 | behind the table line |
| Recipe card (`recipe-card`, 32 × 40) | 228, 118 | the stacked fraction is set over it at screen resolution |
| Bowl (`bowl`, 56 × 40) | 276, 136 | in front of the table line |
| Dough, loaves and cakes (48 × 32) | 366, 125 | on the oven ledge; the dough goes into the oven mouth (about 372, 96) |
| Peel (`peel`, 96 × 32) | 330, 128 | brought out to load and unload |
| Steam (32 × 48) | above the loaf | |
| Flour puff (32 × 32) | over the bowl or the sack | |
| Cooling rack (64 × 32) | 58, 108 | on the window sill, scenery |
| Chalkboard text area | x 202–277, y 42–94, cut to the view (x 236–277 on the narrowest shapes) | BK-73 |

- BK-76: **The board** is a framed writing board on the front of the bench, with the piles on the bench to its left **(played, Dec 24)**. What the round gives is in white chalk and what the player writes in warm yellow (EQ-27). Submit is at the bench's right end, or in the top right corner on one-line windows (EQ-22, CV-06, CV-12). **Bake again** (BK-141) sits by it. Each scalar pile is a short stack of its card with the measure's small picture on it (the brass scoop, a tin cup, an egg); the `+` pile is plain. **Next batch** takes Submit's place when it appears (BK-36; **build choice**, v1's place for it).
  - How much fits, at EQ-23's sizes with 66 dp for each pile, while the equation is closed **(proposal, worked out from the mockup's layout)**: on the folded phone (one line, 88 dp, 927 dp wide) 7 values with two or three piles and 6 with four. So levels 1 and 4 don't scroll, every level-5 exact answer fits (with 29 dp to spare at its longest; side insets wider than that make it scroll), and longer equations at levels 2, 3 and 5 scroll as EQ-24 and EQ-24a say, with the amount pinned at the right. On the unfolded phone (two lines, 148 dp) everything fits, except that a 12-egg equation scrolls when the phone is held upright. On the folded phone held upright (BK-74) the board's lines are the window's width, and what three lines can't hold scrolls (EQ-24). Tablets don't scroll. An equation opened for a tapped `+` (EQ-08) is wider and may wrap or scroll where the closed one doesn't.
  - The scene keeps v1's scale on every target, so the folded phone shows no bars (CV-11). To be checked in the build against `specs/platform/target-screens.md`.
- BK-77: **Where lines show.** The opening line is a plain caption with no tail, since it is not Ada talking. Ada's own lines are in a speech bubble with its tail toward her **(played, Dec 24)**. Both sit below the top bar, left of the core where that part of the window is at least 240 dp wide, otherwise top right, no further left than Ada's right edge (world x 352) and no lower than the oven mouth's top (world y 78). They never cover the board, Ada, the result, the recipe card or the chalkboard's text area; a line that doesn't fit wraps, and its type gets smaller, never under 13 dp **(proposal)**.
- BK-78: **The top bar** is GF-20's: the chevron at the top left, **Learn how** in the middle, with a small drawn book beside the words, and the menu button at the top right, just left of Submit on one-line windows **(owner, Dec 25; the book and the exact places, played)**. They work at every step of a round.
- BK-79: **Leaving.** The chevron plays the shop bell and goes back to where the Bakery was opened from: the town, outside the Bakery's door (GF-21), or its Stall screen in the harness (H-24).
- BK-74: **Upright too** (GF-30) **(proposal; the mockup plays this way)**. A window narrower than tall (width ÷ height under 0.9: a folded phone held upright) keeps the whole core in view across its width, with the scene at the top and the bench under it: the piles in a row with Submit at their right end, and below them the board, across the whole width, with up to three lines (EQ-22 has the sizes). Nothing asks the player to turn the phone.

## 11. Motion
- BK-110: D §9's beats are built as short tweens of the scene's pieces (BK-03): Ada's scoop per value (BK-41), dough to peel to oven, the result on the ledge, steam on a proper loaf, the flour puff into the bowl, Ada's flour puff as the round opens. The equation eases open and closed as a card passes over it (EQ-03), a dropped card melts into the writing (EQ-26), and cards slide back to their pile when refused or removed (EQ-05, EQ-07). Everything in the scene waits while a lesson is open (TS-34). Ambient motion (dust in the window light, heat shimmer) is in §13.
- BK-111: Under the platform's reduce-motion setting every beat collapses to a 120 ms crossfade (tier-adventure §3.4), and the ghost card (BK-130) becomes a still arrow **(proposal, the arrow)**.
- BK-112: The time-lapse in the oven mouth is the dough sprite growing, spreading or staying, then the result sprite (**build choice**; no in-between art).

## 12. Sound
- BK-100: **Sound effects** follow TS-38. They are all redone "using examples from Retro Diffusion" **(owner, Dec 24)**, from real public-domain recordings, and the owner has played them: "This is looking and sounding great!" (Dec 24). Each starts the moment it is touched off and lasts as long as the real thing. The moments, the sounds and the least number of versions of each **(proposal; the set in the mockup has at least these)**:

| How often | Moment | Sound | Versions, at least |
|-----------|--------|-------|----|
| Once or more for every value | Lifting a card or a written piece | a light lift | 6 |
| | A card written into the equation | a chalk stroke with a soft wooden note | 6 |
| | Each scoop (BK-41); an egg | a dig into flour, then a pour; an egg: a soft crack | 6 |
| | Measures stacking in the jug, eggs in the tray | a soft tap | 6 |
| Now and then in a round | A card sliding back to its pile | a paper slide | 4 |
| Once a round | Submit, Next batch | a soft press | 3 |
| | Dough into the oven | the oven latch | 3 |
| | The slate | chalk | 3 |
| Less than once a round | Each result | proper: crackle; a bit flat: a soft slump; pancake: pfff; a bit tight: a short crack; brick: a thunk and two knocks | 2 |
| | A star (BK-86); leaving | the star chime; the shop bell | 1 |

  Where scoops come faster than about two a second (BK-41, long equations), each one plays a single short soft dig, and the full dig and pour are kept for the slower pace **(proposal)**.
- BK-103: **Music** is the game's (TS-39, TS-49): the tune the player picked is already playing as the Bakery opens, and plays on when they leave. The Bakery has none of its own.
- BK-101: Nothing is spoken **(owner, Dec 22)**. (v1's speech rule is in §18.)
- BK-102: **The sound controls** are the menu's Sound section (GF-24, TS-40). The open panel may cover the scene and any line showing, never the board or the chevron; on the shortest windows it may cover Submit and Learn how, which come back as it closes **(proposal)**.

## 13. Not in this build
Each needs art, sound or a decision that does not exist yet.
- Egg rounds, until the egg card, tray and cakes are drawn (BK-28).
- The star meter on screen, until it has a place (BK-86). Its counting is built.
- Ambient motion (dust motes, heat shimmer), the door swing on the way in and the walk-out on the way out, seen from inside (D §9): animation art.
- The customer at the window (D §3, §9): character art.
- Ada's habits as animation (knocking on a brick, tapping the card; D §2): shown as simple tweens until then.
- The hint (BK-87): the mockup has no drawing for the offer or for the jug during a build, so W2 leaves it out, and the offer never shows. Its miss count is kept from the start; its tests (§16) come with it.
- The ambient fire and street (D §10): not made yet.
- The secret goal `fewest-scoops` (D §6): the owner's open choice (D §12.8); the curriculum still names `same-edge`. With mixed measures (BK-46) it would mean fewest values.
- Everything in `specs/equation-building.md` §8 (other operators, templates, the notebook, the textbook layout).

## 14. Open choices
The owner's, not decided here.

New in v2:
- BK-25: the story round as a teaching round that counts toward nothing.
- BK-27: which round is fixed at each level, and whether any level needs more than one (for example a full shape on the first egg or old-card round).
- BK-82: ★ on any round but the first round ever.
- BK-60: the egg rounds' own opening line; "missing measuring cups" isn't true of eggs.
- BK-43, BK-44: the egg lines, and "another measure".
- BK-28: leaving the egg level out until it is drawn.
- BK-36: Next batch being able to cut the why step short. BK-141: Bake again, and a repeat of a solved round counting toward nothing.
- BK-41: the scooping pace, about half a second as in the mockup.
- BK-03: dropping the painted pieces.
- BK-77: where lines show.
- EQ-05: whether a card dropped on a filled slot replaces what's there.
- EQ-08: playing by taps alone. EQ-25: names shown on hold.
- EQ-23: a written `+` being narrower than the usual touch size, the line height, and how 1/12 is set (no egg round has been played yet). EQ-27: a handwritten face on the board.
- BK-134: the lessons showing what a half and a quarter mean, though that is close to the answer on a whole-cup round.
- BK-70: the slate for a mixed board.
- BK-87: the hint's marks following the last pile used.
- BK-90, BK-91: a half-built board coming back as it was; v2 reading v1's state.
- BK-80: the numbers behind the climb and the fall.
- BK-86: where the star meter shows, if it does.
- BK-100: the least number of versions of each sound. BK-102: what the open menu may cover.
- BK-11: the egg card reading 1/12. BK-111: the still arrow.
- BK-121, BK-122: the slot and jug limits on the board and the rollback of a refused card's slot.
- BK-140: v1's build readings kept as v2 build choices.
- BK-24: rounds no longer naming rolls or biscuits.
- BK-74: the layout with the folded phone held upright.
- EQ-24a: the scrolling and lifting gestures.
- §3: level 1 as a full shape and levels 2 to 5 starting from one slot (the owner liked it, Dec 22; this file's exact boards are the proposal).
- BK-26: on the 1/4-cup round every other size is bigger than the whole amount, so its second pile is an easy decision; no size fits that round better.
- BK-76 and EQ-24: the folded phone's long equations, settled in the build (scrolling is the owner's lean; two rows would make the scene a fifth smaller and put bars at its sides unless the plate is made wider, CV-01).
- The label: the owner named a green "Submit"; v1's button read "Into the bowl".

Still open from v1:
- World 4 as a river valley around 1900 (D §12.2, `look.md` §7.1).
- The Pizza Counter vs Pie Shop rename (`look.md`).
- Level 5's two choices, measure and count (D R-06, §12.10).
- The meter and threshold, D §8 in full (D §12.5), and whether a hinted loaf counts (D §12.6).
- The slate keeping four lines (D §12.7).
- The period liberties (D §12.9), fifths (§12.3), two ingredients (§12.4), pool size (§12.11), paths in town (§12.12).
- Canvas §6: the board along the bottom, bars.

v1 build choices that still stand, each marked above: BK-21, BK-23, BK-36, BK-45, BK-50 (pace), BK-51, BK-70 (repeats, same-written sides), BK-73, BK-76 (where Next batch sits), BK-81, BK-85a, BK-87 (across levels), BK-112, BK-91. v1's other build choices and the readings the v1 build took are in §18.

## 15. Data and storage
- BK-90: The stall's state is the level, the climb and fall counts, the hint miss count, the ★★ run, the stars, whether level 4 was ever reached, the last visit's calendar day, the slate's lines, whether the player has had the first round ever (BK-25), a first visit (BK-132) and the first `+` (BK-130), which levels' fixed first rounds have been played (BK-27), the last round (BK-23) and the day's pending first-three-rounds check (BK-85a). An unfinished round is stored with it: which round it is, and every slot, value and `+` on the board with its origin (EQ §7), whether it is a repeat that counts for nothing (BK-141), and whether its hint was taken (BK-87), so it comes back as it was (GF-10) **(proposal)**; one that can't be read back is put away and a new round starts. A piece in the player's hand goes back where it came from first (EQ-08). Opening a lesson is not stored: it counts for nothing (TS-33).
- BK-91: That state is part of the saved game (GF-09), under the stall's id, with a version number of its own. An unreadable or unknown version starts the Bakery fresh rather than failing, and the unreadable text is first kept aside in the saved game, so a newer build's state is never silently lost (**build choice**). In Explore (GF-06) the Bakery starts with no state, keeps it only until Explore ends, and stores nothing. v2 reads v1's state **(proposal)**: every field v1 stored keeps its value (level, climb, fall and miss counts, ★★ run, stars, level 4 reached, last visit's day, slate, first visit, last round, the pending day check), except the teaching flags, which are dropped. v1's level 3 is read as level 2 while egg rounds are out (BK-28). v1's one sound setting, if off, turns both music and sound effects off in the game's setting (TS-40). v2's new fields start as not yet had: no fixed round counts as played, so the next round is the fixed round of the player's current level (the story round, BK-25, at level 1); the ghost cards (BK-130) are still due. Export (ADR 0004) waits for M6.
- BK-92: The harness's Stall screen for the Bakery has builder controls (harness H-25): start at any level the build has (BK-28), and start over (clears the stall's state, after a second tap to confirm). The screen shows the star meter, the one place it shows for now (BK-86); it shows the challenge level only in the line confirming a builder control just used, never by default (D §6: level names are internal).

## 16. Tests
Every rule above with an id has a test that fails if it is broken. At least:
- Every pool round: the exact count matches the table, R-01, R-05, and neither the slot limit nor the jug limit is below the exact count.
- Every level-1 bench (BK-26): exactly one way to fill the shape makes the amount, mixed fillings included.
- Every level's first round is BK-27's fixed round the first time the level is reached, and random rounds after it; a fixed round left before Submit comes back; the fixed rounds have a one-measure answer (BK-46); v1 state (BK-91) and the builder's start level (BK-140) lead to the right fixed round.
- The board rules the Bakery uses (EQ-02 to EQ-09, EQ-13, EQ-18) on its own boards, including: a drop writes exactly what the open equation showed (EQ-03), wrapped and scrolled boards included; during a drag, nothing is drawn for a snap point but the one lit opening (EQ-03a); undo of a `+` whose slot holds a value; for any order of `+` drops on either side, each placed `+` takes its own slot beside it, never a given one (EQ-07); the slot limit, the jug limit and the rollback of a refused card's slot; and a board where the given slot can't be filled until a value is pulled off.
- With egg rounds out (BK-28): no egg round is ever drawn, the climb and the fall step over level 3, and a stored level 3 is read as 2.
- Bake again (BK-141): the same round from an empty board; after a proper result nothing in BK-80 to BK-87 changes; the first round ever still counts toward nothing.
- An unfinished round, with values and placed `+` anywhere on the board, comes back exactly as it was after leaving by the chevron, after closing the game, and not on a later day (GF-10, BK-140). Nothing played in Explore changes the saved game (GF-06).
- Nothing on the screen shows a round's number, a count of rounds or a challenge level (TS-13, TS-28).
- BK-40 on single and mixed boards; bands at every edge (r = 3/4, 1, 5/4, just either side), with exact fractions.
- The scene's playback (BK-41) gets one scoop per value, in the order written.
- The level, meter, run, revisit and hint rules (BK-80 to BK-87) as scripted sequences, including the first round ever counting toward nothing, a hinted round inside a ★★ run, and a later-day visit.
- R-02 over many draws with a seeded random source.
- The copy check (BK-63) over every string the stall can show, and the lesson check (BK-134) over every round in the pool and every fixed round.
- Nothing blocks play: on every round, a card can be dropped while the opening line, the hint offer or the ghost is showing; Next batch works from the moment the result line shows.
- Opening either lesson at any step of a round (building, a card lifted by a tap, mid-bake, why step) and closing it at any of its steps leaves the round, the state and the meter as they were.
- Each sound has at least BK-100's number of versions, no more frequent row has fewer than a less frequent one, and no version plays twice in a row where there is more than one.
- Turning music off or down changes no sound effect, and the reverse; both settings and the chosen tune survive closing the game, New (GF-04) and starting the stall over (TS-40). Off stays off, and picking a tune turns music on. With the menu open, a drag from a pile works and closes it (GF-24). The music repeats with no gap, and entering or leaving the Bakery doesn't restart it (TS-39).
- In a browser on the folded and unfolded shapes, upright and sideways: a full round from job to Next batch with drags, and with taps only (EQ-07, EQ-08); the chevron and the menu mid-round; the piles, the amount and Submit always in view; no bars on any target; a closed equation scrolls only where BK-76 says it does.

## 17. Acceptance (the owner, on his phone)
1. The Bakery opens from its door in Hearthbake, and from its Stall screen in the harness.
2. It fills the screen, folded and unfolded, upright and sideways, with the music already playing and one line: "Help Ada make up for missing measuring cups". Nothing is spoken, the first card can be dragged at once, and the line fades.
3. The first round makes it clear what to do: the board reads `_ + _ = 1/4`, and the 1/8 pile shows how to drop a card in.
4. A round plays through: cards that turn into writing on the board, one pulled back off, Submit, Ada scooping once per value, the oven result, the jug, the slate on a proper loaf, Next batch.
5. At level 2 (builder control), the board starts `_ = amount` and the equation spreads open under a `+` card and gets a new blank where it opened. No dots.
6. Short and long misses look and sound different, and never say "wrong".
7. The chevron and the menu work from any step. Rounds keep coming, different each time, with no numbers on them.
8. Using the builder control to start at level 5, a round offers two or three measures and one of them can't make the amount.
9. **Learn how**, the big button at the top, opens the picture lesson over the whole screen, **Learn more** at its end opens the deeper one, and closing either goes back to the round just as it was.
10. The sounds are soft and unhurried, and dropping several cards in a row doesn't repeat the same sound. Music plays quietly underneath, and can be changed to another tune, turned down or turned off without touching the sound effects.
11. Offline (airplane mode), the installed app plays the Bakery.

## 18. Superseded (v1, Dec 21): still what the live build runs
Kept word for word from build v1 so the live web build has a spec until v2 is built (CLAUDE.md: code never contradicts the spec silently). Each block names the v2 rule that replaces it. Ids here carry a "v1" in front so they are never confused with the v2 rules above; the code written for v1 cites them without it. When v2 is built this section goes.

### v1 status and sources (replaced by the header above)
Status: **build v1** — Dec 21, 2026. What the first playable Bakery does, rule by rule, so it can be built, tested and later ported to Android or iOS. Platform-neutral; the web specifics are in `specs/platform/web/README.md` ("Stalls"). Owner, Dec 21: "Merge PR 5, then build".

This file turns the paper design into something buildable. It does not redesign it:
- `specs/design/world-04/hearthbake/bakery.md` (the design, cited as **D §n**) is the source for the play, the copy and the results. Where this file and the design differ, the design wins and this file is wrong.
- `specs/design/canvas.md` (CV-nn) is the source for how the scene fits each screen.
- `specs/design/world-04/hearthbake/bakery-art.md` lists the art used.
- The design is a **proposal**: every choice it leaves to the owner (D §12, canvas §6, bakery-art §6) is built the way the design currently has it and listed in §14, not decided here. Choices this file had to make that the design does not cover are marked **(build choice)** and are also listed in §14, so the owner can overrule each one.

### v1 rules replaced in v2
- v1 BK-02: Everything in D §4 to §11 is built, except the items in §13 (not in this build). *(replaced by BK-02)*
- v1 BK-03: Art is the round 1 to 3 picks (`bakery-art.md`): the plate `round-2/plate-c2.png`, Ada `round-2/ada-1.png`, and the round 3 pieces. Where a piece has no art yet (§12), the build draws a plain placeholder and lists it. *(replaced by BK-03)*
- v1 BK-21: Level 5 trays, each listed largest measure first (the tray order, **build choice**). The measures that make the amount are in bold. *(replaced by BK-21 (trays are now piles))*
- v1 BK-23: A round is drawn uniformly at random from the current level's pool (a level-5 round: an amount uniformly, then one of its trays uniformly), except that it never repeats the previous round's amount and measure, including the last round of the previous visit, which is stored (**build choice**), (D R-02; at level 5, the same amount and tray). The draw uses an injectable random source so tests are repeatable. *(replaced by BK-23 (tray is now bench))*
- v1 BK-30: Levels 1 to 4: the tray holds the source (the flour sack, or at level 3 the egg basket) and, at levels 1, 2 and 4, the one measure in play. At level 3 there is no measure piece: the eggs come straight from the basket (CV-06's widest tray). *(replaced by BK-120, EQ-02 to EQ-08)*
- v1 BK-31: Level 5: the tray holds the sack and the round's measures. The sack does nothing until a measure is picked (**build choice**); tapping a measure picks it (it is shown lifted). Picking a different measure while the board holds any tips the board back into the sack (D §6, level 5). Tapping the picked measure again changes nothing on the board, and reads its fraction like any measure tap (BK-61). *(replaced by BK-120, BK-46)*
- v1 BK-32: Tapping the source puts one level measure (or one egg) in the leftmost empty slot. A tap is refused when the board is full (silently) or when the count would pass the jug's or the egg tray's limit (Ada: "That's all the jug holds."; eggs: "That's all the tray holds." **build choice**, D R-03 names the jug only). *(replaced by BK-121, BK-122)*
- v1 BK-33: Tapping a filled slot tips that one measure back; the ones to its right shift left so the board stays filled from the left (**build choice**). *(replaced by EQ-07)*
- v1 BK-34: Nothing on the board, the bowl or the basket shows a running total or a mark (D R-04). The board shows the level's slot count every round (D R-03). *(replaced by BK-34, EQ-13)*
- v1 BK-35: **Into the bowl** is disabled until the board holds at least one measure. Tapping it locks the board: no more taps on the tray until the next round. *(replaced by EQ-18)*
- v1 BK-40: r = (count × measure) ÷ amount, as an exact fraction. Bands (D §7): r = 1 proper; 3/4 ≤ r < 1 a bit flat; r < 3/4 pancake; 1 < r ≤ 5/4 a bit tight; r > 5/4 brick. *(replaced by BK-40)*
- v1 BK-41: Flour rounds (levels 1, 2, 4, 5) bake a loaf: dough onto the peel, into the oven, then the result sprite on the oven ledge (`loaf-proper`, `loaf-flat`, `loaf-pancake`, `loaf-tight`, `loaf-brick`). *(replaced by BK-41)*
- v1 BK-44: Level 5, a measure that cannot make the amount at any count ("can't be done", D §7): the bread follows BK-40's band, and Ada's line is "That cup won't land on {amount read aloud}. Look at the other measures on the tray." For the 1/8 scoop it says "That scoop" (**build choice**). "Can't be done" is a miss for every counter in §7. *(replaced by BK-44)*
- v1 BK-50: Runs after every result (D §7). A close-up panel (CV-08) shows the 2-cup glass jug for flour rounds, marked in eighths for the 1/2, 1/4 and 1/8, in thirds for the 1/3 (D §4.5). The recipe's line is drawn at the amount; the player's measures stack in one at a time (about 250 ms apart, **build choice**). The stack top lands on, under or over the line. *(replaced by BK-50)*
- v1 BK-82: **★** first proper result, hinted or not. *(replaced by BK-82)*
- v1 BK-87: **Hint.** After two misses in a row (counted across levels, **build choice**), the next round opens with Ada's offer "The glass jug's here if you want it." and a **Use the jug** control. Taking it shows the jug panel (or egg tray) during the build with the recipe's line and **the measure's own marks** (halves for the 1/2, thirds for the 1/3, quarters for the 1/4, eighths for the 1/8, single hollows for eggs), so the marks up to the line are the exact count; for that round only. At level 5 the marks follow the measure picked; before a pick the panel shows the line alone. The why step's jug (BK-50) keeps its eighths or thirds. A hinted round still bakes and still earns ★ (BK-82), but does not count toward the climb, the fall, ★★ or ★★★, and does not break a ★★ run. Finishing a hinted round sets the miss count for the offer to 0. The offer stays on every round until it is taken or a proper result clears the misses. *(replaced by BK-87)*
- v1 BK-90: The stall's state is the level, the climb and fall counts, the hint miss count, the ★★ run, the stars, whether level 4 was ever reached, the last visit's calendar day, the slate's lines, the teaching flags, whether the player has had a first visit (BK-62), the last round (BK-23) and the day's pending first-three-rounds check (BK-85a). *(replaced by BK-90)*
- v1 BK-61: **Reading fractions aloud** (D §11), one way in captions and speech: 1 cup "one cup"; 1/2 "half a cup"; 1/3 "a third of a cup"; 2/3 "two thirds of a cup"; 1/4 "a quarter of a cup"; 3/4 "three quarters of a cup"; n/8 "{n} eighths of a cup" (1/8 "one eighth of a cup"); dozens: 1/4 "a quarter of a dozen", 1/2 "half a dozen", 2/3 "two thirds of a dozen", 3/4 "three quarters of a dozen", 5/6 "five sixths of a dozen". Measures: "the half cup", "the third cup", "the quarter cup", "the little eighth scoop". Tapping a fraction on an object reads it, both ways where they differ ("three quarters, also said three fourths"). *(replaced by BK-61)*
- v1 BK-62: **Teaching** (D §5), each once ever, stored (BK-91), said before the job line. D §5's lines are written for 3/4 with the 1/8; the build fills them in for the round in front of the player (**build choice**, since a new player's first round is level 1 and may be 1 cup with the 1/2): *(replaced by BK-62)*
- v1 BK-64: A read-aloud tap (the card, a measure, the slate) or a refusal line (BK-32) said while Ada is mid-opening is said at once, and the rest of the opening (teaching, job, hint offer) then carries on from where it stopped. A teaching flag is stored as taught only once its line has been said in full. *(replaced by BK-63: nothing is spoken and no opening can be broken into)*
- v1 BK-63: Every line Ada says is shown as a caption (top right, CV-05) and spoken (BK-101). No line has an exclamation mark, "wrong", "incorrect" or "try again" (tier-adventure §3.6); a unit test checks every string the stall can show. *(replaced by BK-63)*
- v1 BK-70: The slate shows the latest four equalities made, newest at the bottom, as "{amount} = {count × measure}" (D §5: **3/4 = 6/8**; eggs **3/4 = 9/12**; level 4 **6/8 = 3/4**; level 5 with the 1/4, **1/2 = 2/4**). Fractions are stacked (D §11). The right-hand side is never reduced. The same equality made again moves to the bottom instead of showing twice, and an equality whose two sides are written the same (level 5, 2/3 with the 1/3: "2/3 = 2/3") is not chalked and has no teaching line (**build choice**). *(replaced by BK-70)*
- v1 BK-72: Tapping the slate reads aloud the lines it shows (not smudged ones, not ones cut for space, BK-73). The slate is stored (BK-91). *(replaced by BK-72)*
- v1 BK-76: The tray, the controls and the captions are screen-space interface (CV-05, CV-06), drawn plainly; their tokens are open (D §3). Captions never cover the keeper or the result (CV-03), which CV-12's 120 dp corner is too small to hold a sentence in (**build choice**, a change to CV-05's "captions top right" for the owner, §14): where the part of the window left of the core is at least 240 dp wide (on the targets: the folded phone and the 16:10 tablet), the caption sits there, under the top-left controls; otherwise it sits top right, no further left than the keeper's right edge (world x 352) and no lower than the oven mouth's top (world y 78). One-row trays put Into the bowl and Next batch at a fixed place in the top-right corner, under the 56 dp band (CV-06, CV-12); two-row trays put them at the tray's right end. *(replaced by BK-76, BK-77)*
- v1 BK-77: Measures on the tray and in the slots carry their fraction stamped in the numeral face, set by the game over the art (bakery-art §7), at least 14 dp, as is the recipe card's fraction (tier-adventure §3.2, ticks). The tin cups' sizes on the tray come from scale: 1/2 at 100%, 1/3 at 85%, 1/4 at 70% of the piece (**build choice**); the 1/8 scoop at 100% of its own art. *(replaced by BK-76)*
- v1 BK-74: Windows narrower than tall by more than the unfolded phone held upright (width ÷ height under 0.9) show "Turn the phone sideways to play." with Menu, Leave and the caption (so a line Ada is saying stays readable), and no new round or tap starts until the window turns; a bake or why step already under way plays out behind the message (**build choice**; canvas §6.1 supports landscape and the unfolded phone either way). *(replaced by BK-74)*
- v1 BK-110: D §9's beats are built with the sprites in §1, as short tweens: dough to peel to oven, the result on the ledge, steam on a proper loaf, the flour puff on fill and into the bowl, Ada's flour puff on her greeting. Ambient motion (dust in the window light, heat shimmer) is in §13. *(replaced by BK-110)*
- v1 BK-100: D §10's beats are built as short synthesised placeholder sounds (no sound files exist yet): bell, tock, dig, whump, latch, crackle, pfff, thunk and two knocks, chalk, the star chime. D §10 lists no sound for the two slight misses; so that every band differs in sound as well as shape (D §11, acceptance 4), a bit flat gets a soft slump and a bit tight a short crack (**build choice**). The ambient crackle and the music are in §13. *(replaced by BK-100)*
- v1 BK-101: Ada's lines are spoken with the platform's own text-to-speech where it has one, with the caption always shown (D §2). Speech and sound never block a tap. A caption stays up until its line has actually finished being spoken (or, with no speech, for its reading time), so captions never run ahead of speech; a line cut short by a read-aloud tap (BK-64), including a result line, is said again after the tap's line. *(replaced by BK-101)*
- v1 BK-102: One sound control turns all sound and speech off or on; it is remembered (BK-91). On by default. *(replaced by BK-102)*
- v1 BK-60: **Job lines** (**build choice**, after D §4.1's example; the reason clause is said on the first round of a visit only):
  - Levels 1 and 2: "{Batch} next. {amount} of flour." + first round: "The other cups have gone next door, so all we've got is the {measure}." Otherwise: "Use the {measure}."
  - Level 3: "A cake next. {amount} eggs."
  - Level 4: "One of my old cards. {amount} of flour. The {measure} is back, so use that."
  - Level 5: "{Batch} next. {amount} of flour. Pick a measure off the tray." *(BK-60 replaced by BK-60)*

v1 BK-62's sub-rules, in full *(replaced by BK-62)*:
  - The card, on the first round whose amount is a fraction: "{amount}. The bottom number says the cup is split into {d} equal parts. The top number says take {n} of them." (For 3/4, D's "also said three fourths" is added.)
  - Each measure, the first time it is in play on a round whose amount is not a whole cup (or whole card, 8/8): "This {measure} holds one {name}. {d} of them fill the cup." On a whole-cup round that clause would be the answer (TS-10, D §1), so the lesson waits for the measure's next round that isn't one. No opening line may say how many of a measure that makes the amount are needed (a number in a line about something else, such as the card's "split into 2 equal parts", is not that).
  - The slate, on the first proper result: "{left} is the same amount of flour as {right}. Same flour, smaller scoops." ("bigger" where the measure is bigger than the parts of the amount, as at level 4; for eggs: "{left} is the same number of eggs as {right}. Same eggs, counted in twelfths.")
  - The first egg round: "A dozen is 12. {amount}."
  - The first level-4 round: "I wrote these when the eighth was the only scoop we had, so they count in eighths. The {measure} is back now." before the job; D §5's last sentence, "{amount} is {amount reduced}.", is said after that round's result, in the why step, and the old-card lesson is stored as taught only once that sentence has been said in full (**build choice**: said before the job it would give the count on 6/8 with the 1/4 and 4/8 with the 1/2, against TS-10 and the count rule above).
  The card's drawing (a cup in parts, or a bar in parts for a dozen, never 12 eggs) shows on every round of the player's first visit (a visit counts once its first round has gone into the oven, so opening and leaving at once doesn't use it up) whose amount is written as a fraction (a whole cup has no drawing) (D §5: "After the first visit the drawing folds away"); after that, tapping the card's fraction brings it back for that round.

### v1 rules changed in place in v2
- v1 BK-11: The flour measures are the 1/2 cup, 1/3 cup and 1/4 cup (tin cups) and the 1/8 scoop (brass). Eggs are single eggs, each 1/12 of a dozen. *(replaced by BK-11)*
- v1 BK-20: Level 4 amounts are written as the old card has them (6/8, not 3/4) and never reduced on the card, the caption or in speech. *(replaced by BK-20)*
- v1 BK-24: Batch, by unit (**build choice**, D §4.1 names rolls, biscuits and a cake): flour rounds are "a tray of rolls" or "a pan of biscuits", picked at random; egg rounds are "a cake". *(replaced by BK-24)*
- v1 BK-42: Egg rounds (level 3) bake a cake (D §7): proper → `cake-proper`; a bit flat (short) → `cake-proper` that rises less with a crack (shown by motion on the same sprite); pancake → `cake-crumbly`; a bit tight (over) → `cake-proper` that settles a little as it cools; brick → `cake-sunken`. *(replaced by BK-42)*
- v1 BK-43: Ada's line is D §7's for the band. A proper cake, which D §7 gives no line for (**build choice**): "That's a proper cake." or "That cake rose just right.", picked at random. Egg rounds use D §7's egg lines for pancake and brick; for the two slight misses, which D §7 gives no egg line for (**build choice**): "Not yet. A touch dry. Look at the tray." (short) and "Not yet. A touch damp. Look at the tray." (over). *(replaced by BK-43)*
- v1 BK-52: On a proper result Ada chalks the equality (BK-70). On any other result the panel shows the stack against the line and nothing is chalked. *(replaced by BK-52)*
- v1 BK-75: The scene follows canvas.md §2 to §5 exactly. The plate's core is x 232–448, y 8–224 (bakery-art §5). Sprite places on the plate, in world pixels (top-left corner, from bakery-art §5 and its mock-ups): *(replaced by BK-75)*
- v1 BK-78: The top-left corner holds, left to right: Menu (H-23, to Home), Leave (to the Bakery's harness screen, BK-79), and the sound control (BK-102). The star meter sits to their right (**build choice**: the design shows the meter nowhere in the room). *(replaced by BK-78)*
- v1 BK-91: That state, and the sound setting, are stored on the device (ADR 0004) under the platform's naming rule, with a version number. An unreadable or unknown version starts fresh rather than failing, and the unreadable text is first kept under a backup key, so a newer build's state is never silently lost (**build choice**). Export (ADR 0004) waits for M6. *(replaced by BK-91)*
- v1 BK-111: Under the platform's reduce-motion setting every beat collapses to a 120 ms crossfade (tier-adventure §3.4). *(replaced by BK-111)*
- v1 §13: Ada's habits as animation (knocking on a brick, tapping the card; D §2): sprite frames. *(replaced by §13)*

### v1 §3, the round pool's intro and table *(replaced by §3)*
Each level's pool is exactly this list (D §6). A round is an amount, its unit, the measures on the tray, and a batch.

| Level | Rounds (amount with measure → exact count) | Board slots (D R-03) |
|-------|---------------------------------------------|------|
| 1 | 1 cup with 1/2 → 2 · 1 cup with 1/4 → 4 · 1/2 cup with 1/4 → 2 · 1/4 cup with 1/8 → 2 | 6 |
| 2 | 1/2 cup with 1/8 → 4 · 3/4 cup with 1/8 → 6 · 1 cup with 1/8 → 8 | 10 |
| 3 | eggs: 1/4 dozen → 3 · 1/2 dozen → 6 · 2/3 dozen → 8 · 3/4 dozen → 9 · 5/6 dozen → 10 | 12 |
| 4 | old cards: 6/8 cup with 1/4 → 3 · 4/8 cup with 1/4 → 2 · 4/8 cup with 1/2 → 1 · 8/8 cup with 1/4 → 4 | 6 |
| 5 | see BK-21 | 8 |

- v1 BK-10: Every amount and measure is an exact fraction of its unit (a cup, or a dozen eggs). No floating point anywhere in a decision or a result. *(replaced by BK-10)*
- v1 BK-22: Every round in the pool satisfies D R-01 and R-05; tests check every one (§15). *(replaced by BK-22)*

### v1 §13, not in this build *(replaced by §13)*
Each needs art, sound or a decision that does not exist yet.
- Ambient motion (dust motes, heat shimmer), the door swing on Enter and the walk-out on Leave (D §9): animation art.
- The customer at the window (D §3, §9): character art.
- Ada's habits as animation (knocking on a brick, tapping the card; D §2): sprite frames.
- The glass jug and the 12-hollow egg tray as painted art: drawn as plain placeholders (BK-50, BK-51).
- Recorded sound, the ambient fire and street, and Hearthbake's music (D §10): no sound files.
- The secret goal `fewest-scoops` (D §6): the owner's open choice (D §12.8); the curriculum still names `same-edge`.
- Ada's lighting from the fire (bakery-art §6.2).


### v1 §4, one round *(replaced by §4)*
The steps are D §4. In order:

1. **Job.** Ada gives the job (BK-60). The recipe card in the scene shows the amount as a stacked fraction with its unit; the caption shows the line. Teaching lines (BK-62) come first where due.
2. **Build.**
   - v1 BK-30: Levels 1 to 4: the tray holds the source (the flour sack, or at level 3 the egg basket) and, at levels 1, 2 and 4, the one measure in play. At level 3 there is no measure piece: the eggs come straight from the basket (CV-06's widest tray).
   - v1 BK-31: Level 5: the tray holds the sack and the round's measures. The sack does nothing until a measure is picked (**build choice**); tapping a measure picks it (it is shown lifted). Picking a different measure while the board holds any tips the board back into the sack (D §6, level 5). Tapping the picked measure again changes nothing on the board, and reads its fraction like any measure tap (BK-61).
   - v1 BK-32: Tapping the source puts one level measure (or one egg) in the leftmost empty slot. A tap is refused when the board is full (silently) or when the count would pass the jug's or the egg tray's limit (Ada: "That's all the jug holds."; eggs: "That's all the tray holds." **build choice**, D R-03 names the jug only).
   - v1 BK-33: Tapping a filled slot tips that one measure back; the ones to its right shift left so the board stays filled from the left (**build choice**).
   - v1 BK-34: Nothing on the board, the bowl or the basket shows a running total or a mark (D R-04). The board shows the level's slot count every round (D R-03).
3. **Commit.**
   - v1 BK-35: **Into the bowl** is disabled until the board holds at least one measure. Tapping it locks the board: no more taps on the tray until the next round.
4. **Result.** BK-40 to BK-44.
5. **Why.** BK-50 to BK-53.
6. **Next.** BK-36: After the why step, a **Next batch** control starts the next round (**build choice**: the design does not say what moves the player on; a tap keeps the pace the player's own). Leave is live through every step (TS-08).

### v1 §14, open choices and readings *(replaced by §14)*
The owner's, not decided here:
- World 4 as a river valley around 1900 (D §12.2, `look.md` §7.1).
- The Pizza Counter vs Pie Shop rename (`look.md`): not touched by this build.
- Level 5's two choices, measure and count (D R-06, §12.10).
- The meter and threshold, D §8 in full (D §12.5), and whether a hinted loaf counts (D §12.6).
- The slate keeping four lines (D §12.7).
- The period liberties (D §12.9), fifths (§12.3), two ingredients (§12.4), pool size (§12.11), paths in town (§12.12).
- Canvas §6: landscape only, the tray along the bottom, bars, the commit button top right on one-row windows. Also CV-05's "captions top right": the build moves captions where they can't cover Ada (BK-76).

Build choices made here, each marked above: BK-23 (stored last round), BK-62 (filled-in lines), BK-85a, BK-100 (slight-miss sounds), BK-24, BK-43 (cake line), BK-64, BK-70 (same-written sides), BK-73 (13 dp floor), BK-76 (captions), BK-31, BK-32 (egg line), BK-33, BK-36, BK-43, BK-44 (scoop wording), BK-45, BK-50 (pace), BK-51, BK-60, BK-70 (repeats), BK-74, BK-77, BK-78, BK-81, BK-87 (across levels), BK-112, BK-90 to BK-92.

Readings the build took where this file was silent (each marked `QUESTION:` in the code):
- Level 3: the 13th egg tap is the silent full-board refusal (12 slots and the 12-egg tray fill together).
- D §7's two proper lines: one is picked at random each time.
- The slate's teaching line follows D §5's order ("Six eighths is the same amount of flour as three quarters"); "smaller" where the measure is the same size as the amount's parts.
- Several teaching lines on one round (only reachable from the builder): eggs, old card, card, then each new measure. At level 5, every untaught measure on the tray is taught when the round opens.
- The hint offer follows the job line. A hinted round neither counts toward nor breaks the climb and fall counts.
- ★★★ eligibility (★★ and level 4 reached) is checked at the start of the visit. A ★★★ revisit drop happens at the first miss among the first three rounds.
- A slate line is smudged when its value equals the round's amount, whatever the unit. Smudged lines are not read aloud.
- Builder "start at level N" sets the last visit to today (so the level is not dropped on Play), and level 4 or 5 counts as having reached level 4.
- The rack's loaves are drawn at half size so three fit on the 64-wide rack; a proper loaf hops there when Next batch starts the next round, so it stays on the ledge during the why step.
- The hint shows the marks and the recipe line only; the measures stack in the why step.
- Close-up panels sit between the slate and the oven ledge (world x 282 to 362), over part of Ada.
- A round's result is saved the moment Into the bowl is tapped, so leaving mid-bake keeps it.
- Returning to the app on a later day with a round half built (nothing in the bowl) puts that round away and starts the new visit's first round; a bake or why step under way plays out.
- Job lines open "A tray of rolls next." (D §4.1 writes "Tray of rolls next.").
- Every quarter amount gets "also said a fourth" / "three fourths" on tap, not only 3/4.
- A slate tap reads each line as "{left} is the same as {right}."
- Where the view would be wider than the plate (never on the targets), it slides only as far as keeps the whole plate in view, and bars fill the rest.

### v1 §16 and §17 *(replaced by §16, §17)*
Every rule above with an id has a test that fails if it is broken. At least:
- Every pool round: exact count matches the table, R-01, R-05, the slot count, the jug limit is never below the exact count.
- Bands at every edge (r = 3/4, 1, 5/4, just either side), with exact fractions.
- The level, meter, run, revisit and hint rules (BK-80 to BK-87) as scripted sequences, including a hinted round inside a ★★ run and a later-day visit.
- R-02 over many draws with a seeded random source.
- The copy check (BK-63) over every string the stall can show.
- In a browser on the folded and unfolded shapes: a full round from job to Next batch; Leave and Menu mid-round; the tray fits without sideways scrolling.

v1 §17, acceptance:
1. Home › Built stalls lists the Bakery; its Stall screen has Play.
2. Play opens the bakery filling the screen, folded and unfolded; Ada gives a job aloud with a caption.
3. A round plays through: fill, undo, Into the bowl, the oven result, the jug, the slate on a proper loaf, Next batch.
4. Short and long misses look and sound different, and never say "wrong".
5. Leave and Menu work from any step.
6. Using the builder control to start at level 5, a round offers two or three measures and one of them can't make the amount.
7. Offline (airplane mode), the installed app plays the Bakery.
