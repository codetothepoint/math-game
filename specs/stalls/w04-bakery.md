# Stall build spec: the Bakery (World 4, Hearthbake)

Status: **build v1** — Dec 21, 2026. What the first playable Bakery does, rule by rule, so it can be built, tested and later ported to Android or iOS. Platform-neutral; the web specifics are in `specs/platform/web/README.md` ("Stalls"). Owner, Dec 21: "Merge PR 5, then build".

This file turns the paper design into something buildable. It does not redesign it:
- `specs/design/world-04/hearthbake/bakery.md` (the design, cited as **D §n**) is the source for the play, the copy and the results. Where this file and the design differ, the design wins and this file is wrong.
- `specs/design/canvas.md` (CV-nn) is the source for how the scene fits each screen.
- `specs/design/world-04/hearthbake/bakery-art.md` lists the art used.
- The design is a **proposal**: every choice it leaves to the owner (D §12, canvas §6, bakery-art §6) is built the way the design currently has it and listed in §14, not decided here. Choices this file had to make that the design does not cover are marked **(build choice)** and are also listed in §14, so the owner can overrule each one.

## 1. What is built
- BK-01: The Bakery is entry `{ world: 4, stall: 'bakery' }` in the stall registry (`specs/harness.md` H-20). Its Play opens the stall's game.
- BK-02: Everything in D §4 to §11 is built, except the items in §13 (not in this build).
- BK-03: Art is the round 1 to 3 picks (`bakery-art.md`): the plate `round-2/plate-c2.png`, Ada `round-2/ada-1.png`, and the round 3 pieces. Where a piece has no art yet (§12), the build draws a plain placeholder and lists it.

## 2. Measures and amounts
- BK-10: Every amount and measure is an exact fraction of its unit (a cup, or a dozen eggs). No floating point anywhere in a decision or a result.
- BK-11: The flour measures are the 1/2 cup, 1/3 cup and 1/4 cup (tin cups) and the 1/8 scoop (brass). Eggs are single eggs, each 1/12 of a dozen.
- BK-12: The 2-cup jug holds 4 of the 1/2, 6 of the 1/3, 8 of the 1/4 and 16 of the 1/8; the egg tray holds 12 eggs (D R-03).

## 3. The round pool
Each level's pool is exactly this list (D §6). A round is an amount, its unit, the measures on the tray, and a batch.

| Level | Rounds (amount with measure → exact count) | Board slots (D R-03) |
|-------|---------------------------------------------|------|
| 1 | 1 cup with 1/2 → 2 · 1 cup with 1/4 → 4 · 1/2 cup with 1/4 → 2 · 1/4 cup with 1/8 → 2 | 6 |
| 2 | 1/2 cup with 1/8 → 4 · 3/4 cup with 1/8 → 6 · 1 cup with 1/8 → 8 | 10 |
| 3 | eggs: 1/4 dozen → 3 · 1/2 dozen → 6 · 2/3 dozen → 8 · 3/4 dozen → 9 · 5/6 dozen → 10 | 12 |
| 4 | old cards: 6/8 cup with 1/4 → 3 · 4/8 cup with 1/4 → 2 · 4/8 cup with 1/2 → 1 · 8/8 cup with 1/4 → 4 | 6 |
| 5 | see BK-21 | 8 |

- BK-20: Level 4 amounts are written as the old card has them (6/8, not 3/4) and never reduced on the card, the caption or in speech.
- BK-21: Level 5 trays, each listed largest measure first (the tray order, **build choice**). The measures that make the amount are in bold.

| Amount | Trays |
|--------|-------|
| 1/4 cup | 1/2, **1/8** · 1/3, **1/8** · 1/2, 1/3, **1/8** |
| 1/2 cup | 1/3, **1/4** · 1/3, **1/8** · 1/3, **1/4**, **1/8** |
| 3/4 cup | 1/2, **1/8** · 1/3, **1/8** · 1/2, 1/3, **1/8** |
| 2/3 cup | **1/3**, 1/4 · **1/3**, 1/8 |

- BK-22: Every round in the pool satisfies D R-01 and R-05; tests check every one (§15).
- BK-23: A round is drawn uniformly at random from the current level's pool (a level-5 round: an amount uniformly, then one of its trays uniformly), except that it never repeats the previous round's amount and measure, including the last round of the previous visit, which is stored (**build choice**), (D R-02; at level 5, the same amount and tray). The draw uses an injectable random source so tests are repeatable.
- BK-24: Batch, by unit (**build choice**, D §4.1 names rolls, biscuits and a cake): flour rounds are "a tray of rolls" or "a pan of biscuits", picked at random; egg rounds are "a cake".

## 4. One round
The steps are D §4. In order:

1. **Job.** Ada gives the job (BK-60). The recipe card in the scene shows the amount as a stacked fraction with its unit; the caption shows the line. Teaching lines (BK-62) come first where due.
2. **Build.**
   - BK-30: Levels 1 to 4: the tray holds the source (the flour sack, or at level 3 the egg basket) and, at levels 1, 2 and 4, the one measure in play. At level 3 there is no measure piece: the eggs come straight from the basket (CV-06's widest tray).
   - BK-31: Level 5: the tray holds the sack and the round's measures. The sack does nothing until a measure is picked (**build choice**); tapping a measure picks it (it is shown lifted). Picking a different measure while the board holds any tips the board back into the sack (D §6, level 5). Tapping the picked measure again changes nothing on the board, and reads its fraction like any measure tap (BK-61).
   - BK-32: Tapping the source puts one level measure (or one egg) in the leftmost empty slot. A tap is refused when the board is full (silently) or when the count would pass the jug's or the egg tray's limit (Ada: "That's all the jug holds."; eggs: "That's all the tray holds." **build choice**, D R-03 names the jug only).
   - BK-33: Tapping a filled slot tips that one measure back; the ones to its right shift left so the board stays filled from the left (**build choice**).
   - BK-34: Nothing on the board, the bowl or the basket shows a running total or a mark (D R-04). The board shows the level's slot count every round (D R-03).
3. **Commit.**
   - BK-35: **Into the bowl** is disabled until the board holds at least one measure. Tapping it locks the board: no more taps on the tray until the next round.
4. **Result.** BK-40 to BK-44.
5. **Why.** BK-50 to BK-53.
6. **Next.** BK-36: After the why step, a **Next batch** control starts the next round (**build choice**: the design does not say what moves the player on; a tap keeps the pace the player's own). Leave is live through every step (TS-08).

## 5. Results
- BK-40: r = (count × measure) ÷ amount, as an exact fraction. Bands (D §7): r = 1 proper; 3/4 ≤ r < 1 a bit flat; r < 3/4 pancake; 1 < r ≤ 5/4 a bit tight; r > 5/4 brick.
- BK-41: Flour rounds (levels 1, 2, 4, 5) bake a loaf: dough onto the peel, into the oven, then the result sprite on the oven ledge (`loaf-proper`, `loaf-flat`, `loaf-pancake`, `loaf-tight`, `loaf-brick`).
- BK-42: Egg rounds (level 3) bake a cake (D §7): proper → `cake-proper`; a bit flat (short) → `cake-proper` that rises less with a crack (shown by motion on the same sprite); pancake → `cake-crumbly`; a bit tight (over) → `cake-proper` that settles a little as it cools; brick → `cake-sunken`.
- BK-43: Ada's line is D §7's for the band. A proper cake, which D §7 gives no line for (**build choice**): "That's a proper cake." or "That cake rose just right.", picked at random. Egg rounds use D §7's egg lines for pancake and brick; for the two slight misses, which D §7 gives no egg line for (**build choice**): "Not yet. A touch dry. Look at the tray." (short) and "Not yet. A touch damp. Look at the tray." (over).
- BK-44: Level 5, a measure that cannot make the amount at any count ("can't be done", D §7): the bread follows BK-40's band, and Ada's line is "That cup won't land on {amount read aloud}. Look at the other measures on the tray." For the 1/8 scoop it says "That scoop" (**build choice**). "Can't be done" is a miss for every counter in §7.
- BK-45: A proper loaf goes on the window rack when the rack is in view (CV-04 scenery): the rack holds 3, the oldest goes when a fourth arrives. The rack is not stored between visits (**build choice**). (A customer taking it is in §13.)

## 6. The why step
- BK-50: Runs after every result (D §7). A close-up panel (CV-08) shows the 2-cup glass jug for flour rounds, marked in eighths for the 1/2, 1/4 and 1/8, in thirds for the 1/3 (D §4.5). The recipe's line is drawn at the amount; the player's measures stack in one at a time (about 250 ms apart, **build choice**). The stack top lands on, under or over the line.
- BK-51: Egg rounds show the 12-hollow egg tray, 3 rows of 4 (a row is 1/3 dozen, a column 1/4 dozen; D §5). The eggs are laid in row by row, left to right; the recipe's line is an outline around the first k hollows, k = amount × 12, which always fills whole rows or a run along the last row (**build choice**).
- BK-52: On a proper result Ada chalks the equality (BK-70). On any other result the panel shows the stack against the line and nothing is chalked.
- BK-53: The panel closes on Next batch (or Leave).

## 7. Challenge level, meter and hint
All of this is D §8, a proposal built as written (§14). None of it is ever shown as a number, a counter, a streak or a timer (TS-28).

- BK-80: **Level.** A new player starts at level 1. Three proper results in a row at the current level move up one (to at most 5); three misses in a row move down one (to at least 1). Both counts start over when the level changes.
- BK-81: **Returning.** A visit is one time the game is opened (Play, or the game's address), or brought back to the front on a later calendar day than the visit it was in. A pending day check (BK-85a) from an earlier day is dropped. At the start of a visit on a later calendar day than the last visit (the device's local date), the level starts one below where it was left, never below 1, and the climb and fall counts start over (D §8: "A returning player starts one level below"; applying it only on a later day, not on every visit, is a **build choice**). The stored last-visit day only ever moves forward: a visit on an earlier date than the stored one (a clock change, travel) is treated as the same day and leaves the stored day as it was.
- BK-82: **★** first proper result, hinted or not.
- BK-83: **★★** five proper results in a row, each at level 3 or above. A miss, or a round below level 3, ends the run. The run carries across level changes. Hinted rounds neither count nor break it.
- BK-84: **★★★** needs ★★ and that the player has ever reached level 4. On a visit on a later calendar day than the last visit, if the first three rounds of the visit are all proper and none hinted, ★★★ is earned. Because the climb count starts over at such a visit (BK-81), those three rounds are all at the level the player restarts at (D §8).
- BK-85: **Revisit.** With ★★★, a visit on a later calendar day whose first three rounds are not all proper (and unhinted) drops the meter to ★★. It comes back as in BK-84.
- BK-85a: The later-day check of BK-84 and BK-85 belongs to the day, not to one opening of the game: it stays pending, with the rounds counted so far, across visits that day until three rounds have finished (**build choice**; a visit with no rounds must not use up the day's check).
- BK-86: Stars are earned in order. The meter shows a star only once it has arrived in the why step; nothing redraws it earlier (for example on returning to the app mid-bake). The meter's change is shown as stars arriving (tier-adventure §3.4, 250 ms apart) with the star chime; nothing is written about it.
- BK-87: **Hint.** After two misses in a row (counted across levels, **build choice**), the next round opens with Ada's offer "The glass jug's here if you want it." and a **Use the jug** control. Taking it shows the jug panel (or egg tray) during the build with the recipe's line and **the measure's own marks** (halves for the 1/2, thirds for the 1/3, quarters for the 1/4, eighths for the 1/8, single hollows for eggs), so the marks up to the line are the exact count; for that round only. At level 5 the marks follow the measure picked; before a pick the panel shows the line alone. The why step's jug (BK-50) keeps its eighths or thirds. A hinted round still bakes and still earns ★ (BK-82), but does not count toward the climb, the fall, ★★ or ★★★, and does not break a ★★ run. Finishing a hinted round sets the miss count for the offer to 0. The offer stays on every round until it is taken or a proper result clears the misses.

## 8. Copy and voice
- BK-60: **Job lines** (**build choice**, after D §4.1's example; the reason clause is said on the first round of a visit only):
  - Levels 1 and 2: "{Batch} next. {amount} of flour." + first round: "The other cups have gone next door, so all we've got is the {measure}." Otherwise: "Use the {measure}."
  - Level 3: "A cake next. {amount} eggs."
  - Level 4: "One of my old cards. {amount} of flour. The {measure} is back, so use that."
  - Level 5: "{Batch} next. {amount} of flour. Pick a measure off the tray."
- BK-61: **Reading fractions aloud** (D §11), one way in captions and speech: 1 cup "one cup"; 1/2 "half a cup"; 1/3 "a third of a cup"; 2/3 "two thirds of a cup"; 1/4 "a quarter of a cup"; 3/4 "three quarters of a cup"; n/8 "{n} eighths of a cup" (1/8 "one eighth of a cup"); dozens: 1/4 "a quarter of a dozen", 1/2 "half a dozen", 2/3 "two thirds of a dozen", 3/4 "three quarters of a dozen", 5/6 "five sixths of a dozen". Measures: "the half cup", "the third cup", "the quarter cup", "the little eighth scoop". Tapping a fraction on an object reads it, both ways where they differ ("three quarters, also said three fourths").
- BK-62: **Teaching** (D §5), each once ever, stored (BK-91), said before the job line. D §5's lines are written for 3/4 with the 1/8; the build fills them in for the round in front of the player (**build choice**, since a new player's first round is level 1 and may be 1 cup with the 1/2):
  - The card, on the first round whose amount is a fraction: "{amount}. The bottom number says the cup is split into {d} equal parts. The top number says take {n} of them." (For 3/4, D's "also said three fourths" is added.)
  - Each measure, the first time it is in play on a round whose amount is not a whole cup (or whole card, 8/8): "This {measure} holds one {name}. {d} of them fill the cup." On a whole-cup round that clause would be the answer (TS-10, D §1), so the lesson waits for the measure's next round that isn't one. No opening line may say how many of a measure that makes the amount are needed (a number in a line about something else, such as the card's "split into 2 equal parts", is not that).
  - The slate, on the first proper result: "{left} is the same amount of flour as {right}. Same flour, smaller scoops." ("bigger" where the measure is bigger than the parts of the amount, as at level 4; for eggs: "{left} is the same number of eggs as {right}. Same eggs, counted in twelfths.")
  - The first egg round: "A dozen is 12. {amount}."
  - The first level-4 round: "I wrote these when the eighth was the only scoop we had, so they count in eighths. The {measure} is back now." before the job; D §5's last sentence, "{amount} is {amount reduced}.", is said after that round's result, in the why step, and the old-card lesson is stored as taught only once that sentence has been said in full (**build choice**: said before the job it would give the count on 6/8 with the 1/4 and 4/8 with the 1/2, against TS-10 and the count rule above).
  The card's drawing (a cup in parts, or a bar in parts for a dozen, never 12 eggs) shows on every round of the player's first visit (a visit counts once its first round has gone into the oven, so opening and leaving at once doesn't use it up) whose amount is written as a fraction (a whole cup has no drawing) (D §5: "After the first visit the drawing folds away"); after that, tapping the card's fraction brings it back for that round.
- BK-64: A read-aloud tap (the card, a measure, the slate) or a refusal line (BK-32) said while Ada is mid-opening is said at once, and the rest of the opening (teaching, job, hint offer) then carries on from where it stopped. A teaching flag is stored as taught only once its line has been said in full.
- BK-63: Every line Ada says is shown as a caption (top right, CV-05) and spoken (BK-101). No line has an exclamation mark, "wrong", "incorrect" or "try again" (tier-adventure §3.6); a unit test checks every string the stall can show.

## 9. The slate
- BK-70: The slate shows the latest four equalities made, newest at the bottom, as "{amount} = {count × measure}" (D §5: **3/4 = 6/8**; eggs **3/4 = 9/12**; level 4 **6/8 = 3/4**; level 5 with the 1/4, **1/2 = 2/4**). Fractions are stacked (D §11). The right-hand side is never reduced. The same equality made again moves to the bottom instead of showing twice, and an equality whose two sides are written the same (level 5, 2/3 with the 1/3: "2/3 = 2/3") is not chalked and has no teaching line (**build choice**).
- BK-71: During a round, any line whose value equals the round's amount is drawn as a smudge (D §5) and chalked back in at the result.
- BK-72: Tapping the slate reads aloud the lines it shows (not smudged ones, not ones cut for space, BK-73). The slate is stored (BK-91).
- BK-73: The slate's lines sit on the part of the chalkboard in view, right-aligned (bakery-art §5, the narrowest shapes cut its left part). The chalk is at least 13 dp (tier-adventure §3.2 caption size); where four lines don't fit at that size, the slate shows the latest lines that do (**build choice**).
- BK-71a: A smudged line (BK-71) is drawn as a chalk smear with no numerals in it, so it can't be read at any size.

## 10. Scene, tray and screen
- BK-75: The scene follows canvas.md §2 to §5 exactly. The plate's core is x 232–448, y 8–224 (bakery-art §5). Sprite places on the plate, in world pixels (top-left corner, from bakery-art §5 and its mock-ups):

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

- BK-76: The tray, the controls and the captions are screen-space interface (CV-05, CV-06), drawn plainly; their tokens are open (D §3). Captions never cover the keeper or the result (CV-03), which CV-12's 120 dp corner is too small to hold a sentence in (**build choice**, a change to CV-05's "captions top right" for the owner, §14): where the part of the window left of the core is at least 240 dp wide (on the targets: the folded phone and the 16:10 tablet), the caption sits there, under the top-left controls; otherwise it sits top right, no further left than the keeper's right edge (world x 352) and no lower than the oven mouth's top (world y 78). One-row trays put Into the bowl and Next batch at a fixed place in the top-right corner, under the 56 dp band (CV-06, CV-12); two-row trays put them at the tray's right end.
- BK-77: Measures on the tray and in the slots carry their fraction stamped in the numeral face, set by the game over the art (bakery-art §7), at least 14 dp, as is the recipe card's fraction (tier-adventure §3.2, ticks). The tin cups' sizes on the tray come from scale: 1/2 at 100%, 1/3 at 85%, 1/4 at 70% of the piece (**build choice**); the 1/8 scoop at 100% of its own art.
- BK-78: The top-left corner holds, left to right: Menu (H-23, to Home), Leave (to the Bakery's harness screen, BK-79), and the sound control (BK-102). The star meter sits to their right (**build choice**: the design shows the meter nowhere in the room).
- BK-79: **Leave** plays the shop bell and goes to the Bakery's Stall screen as harness H-24 says. Menu goes to Home (H-10).
- BK-74: Windows narrower than tall by more than the unfolded phone held upright (width ÷ height under 0.9) show "Turn the phone sideways to play." with Menu, Leave and the caption (so a line Ada is saying stays readable), and no new round or tap starts until the window turns; a bake or why step already under way plays out behind the message (**build choice**; canvas §6.1 supports landscape and the unfolded phone either way).

## 11. Motion
- BK-110: D §9's beats are built with the sprites in §1, as short tweens: dough to peel to oven, the result on the ledge, steam on a proper loaf, the flour puff on fill and into the bowl, Ada's flour puff on her greeting. Ambient motion (dust in the window light, heat shimmer) is in §13.
- BK-111: Under the platform's reduce-motion setting every beat collapses to a 120 ms crossfade (tier-adventure §3.4).
- BK-112: The time-lapse in the oven mouth is the dough sprite growing, spreading or staying, then the result sprite (**build choice**; no in-between art).

## 12. Sound and speech
- BK-100: D §10's beats are built as short synthesised placeholder sounds (no sound files exist yet): bell, tock, dig, whump, latch, crackle, pfff, thunk and two knocks, chalk, the star chime. D §10 lists no sound for the two slight misses; so that every band differs in sound as well as shape (D §11, acceptance 4), a bit flat gets a soft slump and a bit tight a short crack (**build choice**). The ambient crackle and the music are in §13.
- BK-101: Ada's lines are spoken with the platform's own text-to-speech where it has one, with the caption always shown (D §2). Speech and sound never block a tap. A caption stays up until its line has actually finished being spoken (or, with no speech, for its reading time), so captions never run ahead of speech; a line cut short by a read-aloud tap (BK-64), including a result line, is said again after the tap's line.
- BK-102: One sound control turns all sound and speech off or on; it is remembered (BK-91). On by default.

## 13. Not in this build
Each needs art, sound or a decision that does not exist yet.
- Ambient motion (dust motes, heat shimmer), the door swing on Enter and the walk-out on Leave (D §9): animation art.
- The customer at the window (D §3, §9): character art.
- Ada's habits as animation (knocking on a brick, tapping the card; D §2): sprite frames.
- The glass jug and the 12-hollow egg tray as painted art: drawn as plain placeholders (BK-50, BK-51).
- Recorded sound, the ambient fire and street, and Hearthbake's music (D §10): no sound files.
- The secret goal `fewest-scoops` (D §6): the owner's open choice (D §12.8); the curriculum still names `same-edge`.
- Ada's lighting from the fire (bakery-art §6.2).

## 14. Open choices built as the design has them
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

## 15. Data and storage
- BK-90: The stall's state is the level, the climb and fall counts, the hint miss count, the ★★ run, the stars, whether level 4 was ever reached, the last visit's calendar day, the slate's lines, the teaching flags, whether the player has had a first visit (BK-62), the last round (BK-23) and the day's pending first-three-rounds check (BK-85a).
- BK-91: That state, and the sound setting, are stored on the device (ADR 0004) under the platform's naming rule, with a version number. An unreadable or unknown version starts fresh rather than failing, and the unreadable text is first kept under a backup key, so a newer build's state is never silently lost (**build choice**). Export (ADR 0004) waits for M6.
- BK-92: The harness's Stall screen for the Bakery has builder controls (harness H-25): start at level 1 to 5, and start over (clears the stall's state, after a second tap to confirm). The screen shows the star meter; it shows the challenge level only in the line confirming a builder control just used, never by default (D §6: level names are internal).

## 16. Tests
Every rule above with an id has a test that fails if it is broken. At least:
- Every pool round: exact count matches the table, R-01, R-05, the slot count, the jug limit is never below the exact count.
- Bands at every edge (r = 3/4, 1, 5/4, just either side), with exact fractions.
- The level, meter, run, revisit and hint rules (BK-80 to BK-87) as scripted sequences, including a hinted round inside a ★★ run and a later-day visit.
- R-02 over many draws with a seeded random source.
- The copy check (BK-63) over every string the stall can show.
- In a browser on the folded and unfolded shapes: a full round from job to Next batch; Leave and Menu mid-round; the tray fits without sideways scrolling.

## 17. Acceptance (the owner, on his phone)
1. Home › Built stalls lists the Bakery; its Stall screen has Play.
2. Play opens the bakery filling the screen, folded and unfolded; Ada gives a job aloud with a caption.
3. A round plays through: fill, undo, Into the bowl, the oven result, the jug, the slate on a proper loaf, Next batch.
4. Short and long misses look and sound different, and never say "wrong".
5. Leave and Menu work from any step.
6. Using the builder control to start at level 5, a round offers two or three measures and one of them can't make the amount.
7. Offline (airplane mode), the installed app plays the Bakery.
