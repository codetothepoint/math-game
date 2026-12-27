# Stall design: Warehouse Floor (World 4, Port Myriad)

Status: **being built as a rough playable version** (milestone W4, `specs/build-plan.md`; §10 says what is in it). The owner saw it in pictures and said "Go ahead and build it" (Dec 25), and has played it on his phone (Dec 26). His only note was that the whole width was nowhere on the floor: "I think we just need to show total width and total height clearly along the outside of the floor. Then the dimensions of the sub sections can be on the inside." That is marked **(owner, Dec 26)** where it stands. Every other rule here is still his to accept, change or drop, and carries no mark. It teaches `w04.nbt.multiply-multidigit`: up to four digits by one, and two by two (4.NBT.B.5). He asked for it because a player he builds for "needs to work on big number multiplication and division" (Dec 25).

The town, the building and the keeper are in `specs/design/world-04/port-ledger/port-myriad.md`. How a player sets a number is `specs/counter-wheels.md` (**CW-nn**). How a stall plays, lessons, sound and music are `specs/towns-and-stalls.md` (**TS-nn**); the top bar, the menu and saving are `specs/game-flow.md` (**GF-nn**); **EQ-nn** is `specs/equation-building.md`, and **BK-nn** the Bakery (`w04-bakery.md`), whose level, meter and hint rules this stall shares where it says so.

Pictures: `specs/design/world-04/port-ledger/reference/warehouse-floor.png` (mid-round) and `warehouse-floor-round.png` (one round, step by step). They are older than WF-01's tags: in them the tags on the outside still split where the bay is cut.

## 1. The job
Shakuntala runs the warehouse, and it is getting new floors. A bay in the floor is so many tiles wide and so many deep, and the tiles come as **slabs** of a hundred (ten by ten), **strips** of ten and **single tiles**. The player cuts the bay into parts that are easy to count, says how many tiles each part takes, and the crew lays them.

**The decision** (TS-10) is where to cut, and how many tiles each part then takes. Counting a bay of 23 by 14 in one go is hard. Cut at 20 and at 10 it is 200, 30, 80 and 12.

**How it differs from the Bakery.** There the player is handed a small measure and builds an amount up out of it, with cards, on a board. Here the whole thing is there from the start and the player takes it apart, in any way they like, with a string on the floor itself. The Bakery has one right count for a measure; here many cuts are right, and a good one makes the numbers easy.

## 2. One round
1. **The bay.** WF-01: The bay is drawn from above, with its whole width on a tag over it and its whole depth on one to its left (23 and 14), whatever the cuts, from the start of a round to the next one **(owner, Dec 26)**. Each tag sits in the middle of a line that runs the length of that side and has a mark at each end, as on a plan. The frame has a small mark at every tile, a longer one at every ten. A bay longer than 40 on a side has only the tens marked. The docket reads `23 × 14 =` and a blank. The round is live at once (TS-31).
2. **Cut.** WF-02: The player pulls a chalk string from one edge of the frame across the bay. A string from the top or bottom edge runs down the bay, and one from the left or right edge runs across it. The whole width of the frame is that edge, however thin the bay. A finger drawn over the bay itself pulls one too, the way the finger goes. It follows the finger, stops only on whole tiles (marked or not), and on letting go it snaps down with a puff of blue chalk. The two lengths it makes ride on the string itself, one on each side of it (20 | 3), so the player reads where it is without looking away from it: at its top or left end, or at the other end while the finger is near that one. They show while a string is pulled or moved and while a line is chosen or has the keyboard's focus, and go when it is let go, because the parts then say it (WF-07). With another line the same way, a length ends at that line. Where a string would slide back or be wiped, it has none.
   - WF-03: Up to two lines each way (three along a long quay, WF-18). A pull past that slides back.
   - WF-04: A line is moved by dragging it, from where it stands and with no jump, and wiped off by dragging it out past the frame. Adding, moving or wiping a line clears the numbers of the parts it changes, and no others.
   - WF-05: By taps alone (as EQ-08): tapping the frame puts a line at the nearest ten, or the nearest tile where there is no ten inside. A tap that slides a little is still a tap, and pulls nothing. A chosen line shows three buttons, each a full touch target: one tile back, one tile on, and wipe. It is let go, and they with it, as soon as a wheel or a part is touched or another line moved, so that they never hide what is counted next. From a keyboard, Enter on an edge adds a line at the largest ten still free, the arrow keys move it by one tile and with Shift by ten, and Delete wipes it.
   - WF-06: **Any cut is allowed**, and so is none. The game never says that one is better.
3. **Count each part.** WF-07: Each part shows its own sides inside it (`20 × 10`) **(owner, Dec 26)**, always across × down, as in the docket's equation, also beside its number. The player taps a part and sets its number of tiles on the counter wheels, whose pictures are a slab, a strip and a tile. The number is written in the part and on the docket as the wheels turn, in the same red-orange: `23 × 14 = 200 + 30 + 80 + 12`. Parts can be done in any order and set again. The wheels stay with a part until the player taps another (CW-24); the first part still to be written is chosen when the round opens, and the first of the new parts when a line cuts or joins the chosen one.
   - WF-08: Nothing says whether a number is right (CW-06), and no part's tint depends on its number. A part is tinted by its sides alone: teal where a slab would fit, yellow or red where only strips would, cream where only single tiles would.
4. **Submit.** WF-09: Live when every part has a number above 0 (and, from level 4, so has the total, WF-12). A tap on it before that makes the first place still to be written light up once, on the docket and on the floor.
5. **The crew lays it.** WF-10: Each part gets exactly the tiles the player wrote for it (EQ-19), in the biggest pieces that fit it. Where a part is too narrow the crew opens a slab into strips, or a strip into tiles: the 12 for a 3 by 4 part goes down as twelve single tiles. It takes about half a second a part, 3 seconds at most, and the docket's numbers light in turn.
6. **The result** (§4), then **why** (WF-13).
7. **Next.** WF-11: **Next floor** starts another round as soon as the result shows, and **Lay it again** beside it plays the same bay again, as BK-36 and BK-141 have it. A finger that came down on Submit's place before the result showed, or in its first moment (0.4 seconds), was meant for Submit and does nothing, on either button. So does a key in that first moment.

- WF-12: **The total.** At levels 1 to 3 the docket adds the parts up itself when every part was right: `= 322`. After a miss it stays blank, and nothing shows it. From level 4 the player adds them up. The docket ends in `=` and a place for the total from the start of the round, and it is written as a part is: a tap on it brings the wheels to it (CW-24), and the number is written there as they turn. No part is chosen on the floor meanwhile.
  - It is plain when its turn has come: once every part has a number and the total has none, and nothing has been done for 1.5 seconds, its place on the docket glows, gently, on and off, until it is tapped. In level 4's first round the small hand taps it as well (WF-16).
  - A tap goes to it over the whole of its place and a finger's width round it. From the keyboard it comes after the parts.
  - Cutting, moving or wiping a line clears it, because it was the total of other parts, and wheels that were on it go to the first of the new parts. Nothing else clears it.
  - The floor is always laid from the parts. The total is judged against the player's own parts, never against the bay, and only when every part is right: a missed part shows first, by itself.
  - After a missed total alone, **Lay it again** keeps the lines and the parts, which were right, and only the total is to be written again. Its place is framed from the start. It counts as any repeated round does (BK-141).
- WF-13: **Why.** When the whole round is right, the parts light one at a time, each with its sides and its number (on its tag where it is too small to hold them, WF-41), while the docket counts up beside them: 200, 230, 310, 322. From level 4 it counts up in the total's own place, and ends on the player's total, which lights last. After a miss, each part that was short or over shows its rows instead (4 rows of 20), one part at a time, in turns, with no number for the whole. After a missed total the parts light in turn with the player's own numbers, on the floor and on the docket, over and over, and no sum; the number that was off stays on the docket with a ring round it. So laying it again is still the player's work. Pressing Next floor ends it at once.

## 3. Levels
WF-14: The numbers grow; the way of working stays. Which level the player is on is never shown (TS-28).

| Level | Bay | Wheels | What is new | First round, fixed (TS-29) |
|-------|-----|--------|-------------|----------------------------|
| 1 | 11 to 19 by 3 to 9 | 2 | The line at ten is already chalked and stays put. The player counts two parts | 13 × 4 = 40 + 12 = 52, with the 40 already written |
| 2 | 21 to 99 by 3 to 9 | 3 | The player pulls the lines | 24 × 6 = 144 |
| 3 | 12 to 29 by 11 to 19 | 3 | Both sides are worth cutting: four parts | 23 × 14 = 322 |
| 4 | 21 to 99 by 21 to 99 | 4 | The player writes the total (WF-12) | 36 × 25 = 600 + 150 + 120 + 30 = 900 |
| 5 | A long quay, 101 to 9,999 by 3 to 9 (WF-18). Half the bays are level 4's | 5 | Hundreds and thousands. Up to three lines along it | 213 × 4 = 800 + 40 + 12 = 852 |

- WF-15: Rounds are drawn at random and never run out (TS-11, TS-13). A round never repeats the one before it, either way round. A side that ends in 0 appears only from level 4, because it takes one cut fewer, and never both sides at once, where nothing would be worth cutting. Of a quay's length at least two digits are not 0, so that there is always something to cut, and about half the quays are a thousand or longer. The lessons' bays (WF-32) are never drawn.
- WF-16: The first rounds of levels 1 and 2 are teaching rounds (TS-29) and count toward nothing, like BK-25, because a small hand gives the first move away. In level 1's, the first round ever, it shows the wheels being turned; in level 2's it shows the string being pulled at the ten. It goes when the player starts. Level 3's first round has no hand, and counts. In level 4's the hand shows only where the total is written (WF-12), after every part has a number. That gives nothing away, so the round counts.
- WF-17: Level 1 needs only World 3's skills (3.OA.C.7 and 3.MD.C.7c), so the stall can be open from the first visit (TS-53).
- WF-18: **The long quay** is the edge of the harbor outside, seen from above, with the water along its back. It is too long to draw to scale, so it is drawn in **stretches**, one for each place of its length: 7,346 is a stretch of 7 thousands, one of 3 hundreds, one of 4 tens and one of 6 single tiles. A place with a 0 has none.
  - The stretches are about as wide as each other, the first a little wider, because its numbers are the longest. Each is marked on the frame at every one of what it counts: 7 marks a thousand apart, then 3 a hundred apart, and so on. All but the single tiles have a **break mark** through them, two wavy lines close together with nothing between, because there tiles are left out. It is near the stretch's far end, and stops short of what is written over it. The whole length on its tag (WF-01), the lengths on a string and the sides in a part are always the true ones.
  - A string stops where a stretch is marked: at whole thousands in the first, whole hundreds in the next, then tens, then tiles. So a finger, which could never find one tile in ten thousand, always makes a round number. A tap on the frame puts a line at the nearest **end** of a stretch (7,000, 7,300 or 7,340), and Enter on that edge at the largest of these still free; where none is left, at the nearest mark. What is nearest is what looks nearest. The three buttons of WF-05, and the arrow keys, move a line by one tile from there, so any cut can still be made (WF-06). A line off the marks stands as far between them as it really is, but never closer to one, or to another line, than can be seen (4 dp, or halfway where the marks are too close for that).
  - Up to three lines along it, and up to two the other way, as anywhere else.
  - The crew lays rows. A part is laid row by row with the tiles the player wrote for it, and the last row goes as far along the quay as its tiles really do. So the bare patch of a part with too few is as many rows, and as much of a row, as is missing, and never narrower than can be seen (6 dp). There are no slabs on a bay this thin, so none wait beside it either: its pictures come out in the strips (WF-20).
  - A quay is drawn as deep as makes its parts easy to write in, whatever its depth, with its rows all as deep as each other. Shakuntala stands under it, smaller where that is what it takes, and only on the smallest phone beside it.
  - The wheels gain a stack of ten slabs (1,000) from level 4, and at level 5 a wagon of ten stacks (10,000). From a thousand on, numbers are written with a comma, here and on the docket.

  It is the least certain part of the design, and only trying it on a phone shows whether it is clear.

**Climb, fall, coming back, stars and hint** are the Bakery's (BK-80 to BK-87), with these differences. Levels 3 and up count toward ★★, as there. The hint is WF-19.
- WF-19: **Hint.** After two misses in a row Shakuntala offers "Want my chalk lines?" with a **Chalk the tens** button. She snaps a line at the largest ten on each side (at the hundreds and thousands on a quay), and the player still counts every part. Where the lines are there already (level 1), the button is **Show the rows** and draws the rows inside each part.

## 4. What happens
A part is right when its number is exactly its two sides multiplied. The floor shows each part's own result, so two mistakes never hide each other.

| Result | What the player sees | Shakuntala says |
|--------|----------------------|-----------------|
| **Right:** every part (and the total) | The floor is full. The slabs turn out to carry a picture: a whale, a crab, a boat. She takes a run and slides across it in her socks | "That's a floor." |
| **Short:** a part has too few | A bare patch, exactly as many tiles as are missing. She stands at the edge of it | "Not yet. There's a gap." |
| **Over:** a part has too many | The floor is full there, and the extra tiles stand in a stack beside the bay, in tens, to be counted | "Not yet. Ten to spare." (the true number up to twenty; past that, "Not yet. Lots to spare.") |
| **Both** | Both of those | "Not yet. Spare here, a gap there." |
| **The total** (level 4 up): the floor is full, but the parts don't add up to what was written | The floor is laid and lies there full, with no pictures yet. She holds up the docket's slip, and the total on the docket has a ring round it (WF-13) | "Not yet. Add the parts again." |

- WF-20: The picture is drawn at random from a set of at least 12, never the same one twice running. Each slab carries one, all different. They come out only when the floor is right, so a missed floor keeps its surprise. A bay with no slab in it has its pattern in the strips: their waves turn into fish, shells, stars or boats.
- WF-21: A miss is never called wrong (TS-32), and nothing already laid is taken away.
- WF-22: The secret goal `four-partials` (`specs/curriculum/worlds/world-04.yaml`): a level 3 or 4 bay cut into four parts, all right the first time.

## 5. Words
- WF-30: The opening line is **"Help Shakuntala order tiles for this floor"**. On a long quay it ends "for this quay". It fades at the first touch. It stays off the tags of WF-01 until then, in smaller words or along the foot of the floor where that is what it takes. Beyond it, §4 and WF-19 have every line she says.
- WF-31: **Learn how** (TS-33 to TS-35) uses sheets of stamps, torn along their holes, so that it never works a round:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Rows and columns | A sheet of stamps, 12 across and 6 down | "12 stamps in a row, 6 rows. That is 12 × 6 stamps." |
| 2 | Tear it where it's easy | The sheet torn after the 10th column: 10 × 6 and 2 × 6 | "Tear it at 10. Now it is 60 and 12. Put them together: 72." |
| 3 | Tear both ways | A sheet 15 by 12 torn at 10 each way: 100, 50, 20, 10 | "Two tears make four pieces. 100 + 50 + 20 + 10 = 180." |
| 4 | Your own way | The same sheet torn in half across: 15 × 6 and 15 × 6 | "90 + 90 = 180. Any tear works. Pick one that makes it easy." |

On the drawings the sheet's whole width and depth are on lines along the outside, and each torn piece has its own sides in it, as on the floor (WF-01, WF-07).

- WF-32: The lessons' sizes, 12 × 6, 15 × 6 and 15 × 12, are never a round, either way round.
- WF-33: **Learn more** (TS-36):

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Names for the numbers | 15 × 12 = 180, labelled | "15 and 12 are **factors**. 180 is the **product**. Each piece of the sheet is a **partial product**." |
| 2 | Why tearing works | 12 × 6 = 10 × 6 + 2 × 6, over the torn sheet | "Tearing a sheet doesn't change how many stamps there are. This is the **distributive property**." |
| 3 | Written the short way | 15 × 12 set out in columns: 30, then 150, then 180 | "First 15 × 2 = 30. Then 15 × 10 = 150. Add them: 180. It is the same sheet in two pieces." |
| 4 | Sometimes it's done like this | The tiled rods for 1 and 5 side by side, with row 6 lit: 0/6 and 3/0 | "John Napier made rods for this 400 years ago. Row 6 says 0, then 6 and 3, then 0. Add along the slant: 90. So 15 × 6 = 90." |

  Step 4's rods are the ones that stand by the town's floor (`port-myriad.md` §4). The lesson shows how such rods work. It doesn't mention the town's.

## 6. On the screen
- WF-40: On a window near square or taller, the bay is on top and the bench under it, with the docket at the left, then the wheels, then Submit, as pictured. On a wide, short window (a folded phone held sideways) the docket, the wheels and Submit are one column at the right, and the bay has the rest. On a narrow one (a folded phone held upright) the docket and Submit share one row, and the wheels have the row below to themselves, so that five wheels fit across it, as narrow as CW-08 lets them be on the narrowest. The same goes for any upright window where the docket would be less than 200 dp wide beside them. On the docket everything a level can write stays at 13 dp or more, the longest too: nine parts on a floor cut every way, twelve on a quay, and the total. Only on a phone narrower than 340 dp do twelve numbers of five digits each go down to 11.
- WF-41: The bay is as big as fits: it is what the player looks at, so what is written round it gives way to it, and no room is kept beside it for a string's numbers. The two tags of WF-01 have the largest figures on the floor after the player's own numbers; nothing written stands on them, and Shakuntala and her words stop where both can be read, and her words where each part's sides and number can (WF-13). They are not buttons: a finger there, or between them and the bay, is on the frame's edge, as anywhere else along it. The numbers on a string (WF-02) are at least 16 dp. Close to the bay's edge, where a stretch is narrower than its number, they stop at the edge and the string runs on under them. Where the bay is too small for them and a finger, the string runs on past the frame and they ride there, over the width's tag, or to the right of the bay. Where the top bar leaves no room over the width's tag, as on a phone held sideways, they are on its line instead, and beside the tag where the string comes up behind it. A part whose writing they would cover moves it over, or leaves it out until they go. A part too small to hold its sides and its number at 13 dp shows them on a tag beside the bay with a short line to it, clear of WF-01's tags and of Shakuntala. A part is tapped over an area of at least 48 dp where there is room for it. The frame is always the lines' (WF-02), so a thin part can also be tapped on its tag, over an area of at least 48 dp but for the frame, and in its place on the docket. A tag wins over anything it covers, a line's end too.
- WF-42: Every picture, tint and line also reads without color: slabs, strips and tiles have their own patterns, and each part carries its sides in figures.
- WF-43: A screen reader hears the bay ("23 across, 14 down"), each line with the lengths on either side of it ("at 20 across, between 20 and 3"), each part with its sides and its number, the total's place and what is in it ("The total: blank"), and the result part by part. From the keyboard, the focus goes from Submit to Next floor when the result shows, and from there to the new round.
- WF-44: Under reduce motion the string, the laying and the slide show their ends at once (as BK-111). So do the rows of a missed part (WF-13); where there is more than one, they still take turns.

## 7. Sound
Soft, varied and unhurried (TS-38). Most often: a wheel's click (6 versions or more) and a tile set down (6). Then the string's twang (6), a slab (4), Submit (3), and the slide in socks and the spare tiles clinking (3). Nothing is spoken. The music is the game's (TS-39). A sound whose moment passed while the game was in the background is left out.

## 8. State and tests
- WF-50: What is kept is what the Bakery keeps for level, meter, day and hint (BK-90), and with it which fixed rounds have been played, the last bay, and an unfinished round with its lines, numbers and total. A game saved before there was a total is read as before. It is part of the saved game, and Explore stores nothing.
- WF-51: At least these are tested: every bay the levels can draw is inside its level's range and wheels, whatever the cut; for any lines at all, the parts cover the bay exactly once; what the crew lays is exactly what was written, in pieces that fit; short, over, both and right at one tile either side; the total (WF-12) too small, too big and right, over right parts and over missed ones; what clears it, and what Lay it again keeps of it; on a quay, that its stretches add up to its length, that every tap and every pull ends on a mark or a stretch's end, that a line one tile from a mark can be seen beside it, and that what is laid is what was written; adding, moving and wiping a line clears only the parts it changes; on every bay the levels can draw, a pull and a tap on the frame each add a line, and a tap on a part's tag chooses the part; on every one of them, with none, one and two lines each way, the whole width and depth are on their tags, clear of everything else, and the numbers on a string are the lengths it makes, whole, and off the finger and those tags; those numbers follow a pull; the bay's tiles are never smaller than a set least on each screen; on every screen, her words, the opening line and the label of a missed part's rows are off those tags, and each part lights with its sides and its number; no lesson size is ever drawn; every line in §4 and §5 passes the copy rules; a round by taps alone and by keyboard alone.

## 9. Open choices
The owner's:
- Whether pulling chalk lines and turning wheels is fun, which only playing tells (§10). The owner has played it and had one note (WF-01), which didn't say.
- WF-12: whether the player should write the total, and from which level.
- WF-18: the long quay, or stopping at two digits by two; and a string that stops only at round numbers there.
- WF-14: the ranges, and how fast it climbs (BK-80's numbers).
- Shakuntala, and how she looks.

## 10. The rough playable version
What the owner has played (Dec 26) and a player tries first, to find out whether it is fun:
- **In it:** all five levels with their fixed first rounds, the written total and the long quay, chalk lines, counter wheels, docket, the results of §4, the why step, **Next floor** and **Lay it again**, **Learn how**, saving, and everything in §6. The owner has played levels 1 to 3; nobody has played 4 and 5 yet. The slabs have 6 pictures so far.
- **Not in it yet:** the hint, **Learn more**, stars and the secret goal (what they count is not kept yet either), and sounds of its own: it uses the nearest of the game's sounds.
