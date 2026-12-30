# Stall build spec: Luthier (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.n.rational-irrational-closure` (N.RN.B.3). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/luthier-*.png`.

## 1. The job
Marie inlays guitar necks. A pearl diamond is set in a slot: a square 1 cm on a side, turned on its corner, so it is √2 cm wide. **Fill the rest of the slot exactly.**

**The decision** (TS-10) is which lengths can ever add up to a whole number once there is a √2 in the slot: a plain piece can come very close and never fits; only a piece with a √2 taken away does.

**Made simpler:** a real guitar maker would cut a piece to fit. Here the pieces are what they are.

## 2. One round
- LU-01: The slot, up close, with a ruler along it from 0 to its length, and gold marks at both ends. The diamond is in it already and stays. It says `√2`, "about 1.41". A root is coral wherever it is written on the pearl and on the paper (HS-02), since it is what to look for. A share of a diamond (LU-22) is cut off straight at its right.
- LU-02: Under it is a rack with five to seven pieces (at level 4 four or five, beside the squares), each drawn as long as it is, with its length on it: `3`, `3 3/5`, `1/2`, `2 − √2`. Pieces with a √ in them say what they are about in small numbers when they are held or in the slot; in the lowest windows, where a share of √2 leaves no room for that over the slot, only while they are held. A piece too short for its length has it beside it on the rack, and on a small plate over it in the slot. A piece's color goes by its place on the rack and says nothing about it (HS-15).
- LU-03: The player drags a piece up, or taps it, and it goes in after what is there. Tapping a piece in the slot takes it out, and the rest close up. A piece may stick out over the end; one that would stick out by more than 1 cm goes back. So does a diamond at level 4. What goes back leaves the place that it would have needed, dashed and red past the end, for a moment; at level 5 the places that are taken are ringed. That shows with reduce motion on as well, where nothing hops. What is held is over the finger and a little bigger, and its place in the slot glows. A drop with the finger anywhere over the guitar counts, and one let go of anywhere else goes back to the rack: a finger over the rack never puts a piece in, though what it holds is drawn higher than it.
- LU-04: The paper writes the sum as it stands, `√2 + 3 1/2`, and after the equals sign the goal (HS-03). A piece that is a sum itself stands in parentheses: `√2 + (2 − √2) + 3`. While no piece is in yet, an empty place follows the plus sign, so that nothing untrue stands there: `√2 + □`. It doesn't say what the sum comes to until the result does.
- LU-05: Submit is live with a piece in the slot; at level 4 with a diamond and a piece, and at level 5 with every jump picked.

## 3. What happens
A glass cover slides over the slot. Then a lens goes to the end of it and looks closer and closer, at a right one just as close as at a near one, and says what it finds beside it. Only then does the round say whether it is right.

| Result | What the player sees | Marie says |
|--------|----------------------|------------|
| Exact | However close it looks there is no gap: "exactly 5 cm". The mark and the goal turn gold, and on the paper the √2s cross each other out | "Yes. The roots cancel, so it fits exactly." |
| Off by less than 0.2 cm | It looks right until the lens shows by how much it is out, in red: "about 0.014 cm too long" | "Not yet. So close, but never exact." |
| Too long | It sticks out, striped, with the amount | "Not yet. That sticks out." |
| Too short | A gap, striped, with the amount | "Not yet. That leaves a gap." |

- LU-10: How far it is out is worked out from the exact lengths, and written to three decimals with "about" where it doesn't end, and as it is where it does: "1.5 cm too short". What the work really came to (HS-03) is written the same way, or as a whole number and a fraction where no root is left in it. After a miss where a root is left, the roots are ringed, on the paper and on the pearl: that is what to look at next (HS-11).

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "Fill the 5 cm slot exactly." | One √2 to cancel |
| 2 | "Fill the 5 cm slot exactly." | Shares of it: ½√2, ¾√2 |
| 3 | "Fill the 4 cm slot, if you can." | Sometimes it can't be done, and the player says so |
| 4 | "Pick a diamond, then fill the slot." | √2 × √2 is 2: a diamond from the right square is a plain length |
| 5 | "Which jumps land exactly halfway?" | Frets: each jump divides the string |

The second line: "The diamond stays. What else do you need?", at 3 "Or say that it can't be done.", at 4 "Some diamonds are a whole number wide.", at 5 "Each jump makes the string shorter."

- LU-20: **Every round** of levels 1 to 4 has at least one set of plain pieces that comes within 0.1 cm beside a root and isn't exact, and exactly one or two sets that are, apart from the rounds of level 3 that can't be done. A set whose roots cancel is exact or at least 0.2 cm out, so that "so close, but never exact" is only said where a root is left. At level 1 at least two pieces have a √2 in them, and one of them doesn't lead anywhere (`√2 − 1`, or one whose partner isn't in the rack), so taking "the piece with the root" isn't enough. Most often that one is another `a − √2`, so taking "the one with √2 taken away" isn't either. At every level one piece with a root leads nowhere.
- LU-21: Slots of 3 to 7 cm. Plain pieces are whole numbers, halves, thirds, quarters and fifths, from 1/2 up, and a rack has at most two kinds of parts in them (halves and quarters are one). Pieces with a root are `a − √2`, `a − ½√2` and the like, or `√2 − 1` and `√2 − 1/2`, with a whole or in halves, and are at least 0.25 cm long. The pieces of a rack together are at most 2.6 times as long as the slot, so that they can lie there at its scale (LU-40).
- LU-22: Level 2: the pearl is a diamond, or half or three quarters of one, and what cancels it is made of one or two pieces.
- LU-23: Level 3 has a **Can't be done** button on the guitar, beside the slot or over it, which is an answer: it empties the slot and lights up, the paper says `√2 + □ ≠ 4`, and Submit is live. A tick comes on it only with the result, where it is right; where it isn't it goes out, and the paper has its equals sign back (SH-05: never a cross). The result lights up everything with a root in it, one after another, the pearl first, whether it is right or not. In two rounds of five it is true, so that saying it every time is right less than half the time: no set of the pieces loses the root, so none is exact, though the rack has roots in it. Those racks have as many pieces and as many roots as the others. The pearl may be a share of a diamond, as at level 2. Marie: "Yes. No set of these can lose the root." and "Not yet. There is a way to cancel the root." After a wrong "can't be done" the way isn't shown.
- LU-24: Level 4: the slot is empty. In a tray lie three or four squares in any order, in their true sizes beside each other, each with its side under it. `√2`, `√8` and `√18` make a diamond a whole number wide, 2, 4 and 6. `√5`, `√6`, `√7`, `√10` and `√13` don't (√5 × √2 is √10), and neither do the whole sides `1` and `2`. After the first round there is always at least one root that doesn't, and in one round in three there are two or three, so "take the one with the root" is right one time in three or so (HS-15), and "two irrationals can go either way" (LU-31) is so in play too. In half the rounds two are a whole number wide and only one of those has the pieces that go with it, the smaller about as often as the bigger. `√2` is what is right two times in five, though it is there more often. Every diamond leaves room for a piece. The one the player picks grows to the slot's scale and turns on its corner in the slot, where the edges of the neck cut off what is higher than it. Its width is its side times √2: `√2 × √2 = 2`. The pearl and its button say `√2 × √2`, `√5 × √2` or `2 × √2`, all in the same way and never what that is about, until the result says what it comes to: `2`, or `√10`, "about 3.16". Then plain pieces fill the rest. The paper writes `√2 × √2 + 3`, with an empty place for the diamond until one is picked. Marie: "Yes. Root 2 times root 2 is exactly 2." for `√2`, and for the others "Yes. That diamond is a whole number wide."
- LU-25: Level 5: the guitar's whole string. Each card is a jump of so many frets and says what it divides the string by: `2^(5/12)`, "about 1.33". The player picks two jumps, at the harder end three, into places over the string ("1st", "2nd", "3rd"). Only the result makes them, one after the other, so that where they land is found by adding and not by looking. The part of the string from the mark on is lit in gold from the start, since that is what is to be left. Then the part that is left sounds, and the lens shows the frets round the mark: "1 fret short". They land halfway when the exponents add up to 1, or at a quarter of the string when to 2. Cards are 1 to 11 frets, all different. Some come close: every round has a set that lands one fret short and one that lands one fret past, like 6 and 7 frets. The paper writes the jumps as they are made, `2^(5/12) × 2^(7/12)`, the goal is what the string is divided by, 2 or 4, and the result puts the jumps as one between them: `= 2^(12/12) = 2`. Marie: "Yes. The parts of 12 add up to a whole.", "Not yet. That lands short of the middle." and "Not yet. That goes past the middle." At the twelfth fret half of the string is left, and at the twenty-fourth a quarter, though that is three quarters of the way along it. So for a quarter the banner is "Which jumps leave exactly a quarter?", the mark says "a quarter left", and the lines are "Not yet. That lands short of the mark." and "Not yet. That goes past the mark."
- LU-26: Fixed first rounds:

| Level | The slot | In the rack | Right |
|-------|----------|-------------|-------|
| 1 | 5 cm, diamond √2 | 3 3/5, 1, 1/2, 3, 3 1/2, 2 − √2, √2 − 1 | 2 − √2 and 3 |
| 2 | 5 cm, ¾ of a diamond | 2 − ½√2, 1 − ¼√2, 2, 1 1/2, 3 − √2, 4 | 2 − ½√2, 1 − ¼√2 and 2 |
| 3 | 4 cm, diamond √2 | 2 3/5, 1, 1 1/2, 3 − ½√2, 2 | It can't be done |
| 4 | 5 cm | Squares 1, √2, 2; pieces 3, 3 1/2, 2, 2 1/5 | √2, which is 2 wide, and 3 |
| 5 | Half the string, two jumps | 3, 4, 5, 6, 7 frets | 5 and 7 |

- LU-27: Harder as it goes: first the exact set has two pieces, then three (at level 4 the diamond is one of them); first the nearest of plain pieces is nearly a tenth out (0.035 cm or more), then a few hundredths at most (under 0.03 cm). At level 5: two jumps to the middle, then three, then three to a quarter. The fixed first rounds aren't held to this.

## 5. Words
- LU-30: Learn how uses a walk across a square, never pieces:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Two kinds of number | A square's side, 1, and its diagonal, √2 | "The side is 1. Straight across is √2, which no fraction can be." |
| 2 | Add a fraction | √2 + 1/3 on a number line in sixths, still between the ticks | "Add any fraction to √2 and it still isn't one." |
| 3 | Take it away again | √2 − √2 = 0 | "Only another √2, taken away, gets rid of it." |

- LU-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | Two baskets: 1/3, 7, 0.25 and √2, π | "Fractions are *rational* numbers. √2 and π are *irrational*." |
| 2 | Closed | 1/3 + 1/4 = 7/12, 1/3 × 1/4 = 1/12 | "Add or multiply two rationals and you get a rational. They are *closed*." |
| 3 | Mixed | √2 + 1/3, and √3 × √3 = 3 | "A rational plus an irrational is irrational. Two irrationals can go either way." |

  No rack has a piece of 1/3 or 1/4, no square has the side √3, and no card is the twelfth fret (TS-35).
- LU-32: **For real?** Heading: "Are guitars really irrational?"

| Picture | Heading | Words |
|---------|---------|-------|
| A guitar neck, its frets getting closer | Every fret is a share | "Each fret divides the string by the same number, a twelfth root of 2." |
| The twelfth fret, halfway | One lands exactly | "The twelfth is exactly halfway along the string." |
| A ruler beside the other frets | The rest never do | "No fret before it lands on an exact fraction of the string." |

  Last line: "So makers cut as close as they can. No ruler has a mark for it."

## 6. On the screen
- LU-40: Wide: the neck over the whole width with the slot on it, the rack under it, the paper and Submit at the right of the rack. Upright: neck, rack, paper. A piece is drawn to the slot's own scale in the rack too, so lengths can be compared by eye; so the slot is as long as the rack of that round lets it be, and the pieces share out the rows by their lengths, each row in the rack's order. Beside the slot, or over it, are the guitar's strings, and there the lens, the squares and "Can't be done" have their room. Where there is none, in the lowest upright windows, the lens is over the rack. The lowest windows, 568 x 320 and those like it, leave this out: the second line of the banner where a notch narrows it, the plates `0` and `5` at the ends (the ruler has both), what a share of √2 is about over the slot (LU-02), at level 5 "5 frets" on a card, which the exponent `5/12` says as well, and there the lens where the mark lies too far right for it: what it would find then stands right beside the mark's plate.
- LU-43: **Beside an open tool every length can be read**, or every jump at level 5, and at level 4 every square. The lengths are only on the rack, so the bench makes way (HS-20a). Where the neck has room for the panel it lies there, over the guitar, and nothing moves. Else, where what is left beside it is big enough, all of the bench is there, smaller, and is still played with. Where it isn't, only the list of them is there: each on a piece of its own color, all the same size, for they are there to be copied and not to be compared by eye, and one that is in the slot has a small tag, "in". Taking one up, by a drag, a tap or its key, puts the tool away and the bench is back with it. What is in the tool stays. The paper stays in view, lower in the lowest windows.
- LU-41: By keys and by ear: each piece is a button that says its length and whether it is in the slot. The result says the exact sum in words, as the paper has it ("root 2 times root 2, plus 3", "2 times root 2, plus 2"), and how far out it is. A diamond's button at level 4 says its square's side and not how wide it is (LU-24). A piece that goes back says "That would stick out too far.", and a jump too many "Every jump is picked."
- LU-42: Sounds: wood on wood as a piece goes in, a note for each jump at level 5, higher the nearer the bridge. They are the town's own notes (TG-41), a scale of five, so each is the nearest one at or under its true pitch, and only the twelfth fret's octave is exact. Notes at every fret's true pitch would be sounds of the shop's own, which are not in this build (`w09-hollow-shops.md` §6).

## Sources
Fret spacing: Liutaio Mottola, "The Myth of the 'Rule of 18'" and "Scale length".
