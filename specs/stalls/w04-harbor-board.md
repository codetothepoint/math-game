# Stall build spec: Harbor Board (World 4, Port Myriad)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nbt.read-write-compare-multidigit` (4.NBT.A.2). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**) and `w04-port-shops.md` (**PT-nn**). The owner said yes to the idea in words: you paint digits on a ship to make a number that fits between two others, and if you miss, it runs aground (owner, Dec 26). The rest is a proposal.

## 1. The job
The ships leave the harbor one at a time, smallest number first. They wait in line with their numbers on their sides, the smallest nearest the way out. A new ship is in the line and its number isn't painted yet. Grace has a few cans of paint, each with one digit.

**The decision** (TS-10) is which digit goes in which place, so that the number is more than the one in front and less than the one behind. With 4,318 in front and 4,902 behind, and the digits 0, 2, 4 and 7, it has to be 4,702 or 4,720.

## 2. One round
- HB-01: The way out is at the left, and the numbers go up from left to right, as on a number line. So the ship at the left goes first.
- HB-02: The new ship has an empty square for each digit, and there are just as many cans as squares. Drag a can to a square and its digit is painted there, or tap the can and then the square. A digit can be dragged to another square, where the two change places, or back to the cans.
- HB-03: The comma is on the ship from the start (PT-06).
- HB-04: Any order can be painted. A number that starts with 0 is read as what it is: 0,472 is four hundred seventy-two.
- HB-05: Submit is live once every square is painted.

## 3. What happens
Grace puts up her megaphone and calls the numbers from the smallest, in words: "four thousand, three hundred eighteen". Each ship toots when it hears its own and sails out to the left, past the lighthouse.

| Result | What the player sees | Grace says |
|--------|----------------------|-----------|
| **Right** | They go out one after another in a neat row. The last one dips its flag, and a whale puts its tail up and waves | "Yes. Out they go, smallest first." |
| **Too big**: a ship behind is called first | That one starts up, bumps the new ship from behind, and pushes it out of the line onto the sandbank. It lies on its side, and a pelican sits down on it | "Not yet. The ship behind was smaller." |
| **Too small**: the new ship is called before one in front of it | It starts up, bumps the one in front, swings round and runs onto the sandbank. A crab walks up the anchor chain | "Not yet. The ship in front was bigger." |

- HB-10: The ships that are called in their turn before that get out, and each has a green tick on Grace's board (PT-04).
- HB-11: **Why.** The new number is written between its two neighbors, one under another with the places lined up. From the left, the places that match are gray, and the first that differs is ringed. Beside it: `4,318 < 4,702 < 4,902`. After a miss the sign that doesn't hold is turned round and in a ring.

## 4. Levels
| Level | The line | What is new | First round |
|-------|----------|-------------|-------------|
| 1 | 3 ships, three digits | Which digit goes first | 415, ?, 760 with 2, 5, 8 |
| 2 | 4 ships, four digits. The new number shares its thousands with both neighbors | The next place decides | 3,150, 4,318, ?, 4,902 with 0, 2, 4, 7 |
| 3 | 4 ships, and one near the new one has fewer digits. There is a 0 among the cans | How many digits, and where the 0 goes | 987, ?, 1,204, 1,240 with 0, 1, 1, 9 |
| 4 | 4 ships. The neighbors' numbers are on their flags in words | Reading a number | "six thousand, fifty", ?, "six thousand, five hundred", 7,210 with 0, 1, 4, 6 |
| 5 | 4 ships of five or six digits. Two in a row are new, with their thousands painted already, and share the cans | Two numbers at once | 52,180, 52,???, 52,???, 52,900 with 0, 2, 3, 5, 6, 8 |

- HB-15: Every round has an answer, and most have more than one: any that fits is right. At levels 1 to 4 at least one order of the cans is too small and at least one is too big, and at most half of them fit. No order of the cans makes a number that is already in the line.
- HB-16: At level 5 the two new ships must be in order with each other too.
- HB-17: Numbers in words are written "four thousand, seven hundred two", with no "and".

## 5. Words
- HB-20: Opening line: **"Smallest goes first. Paint a number that fits"**.
- HB-21: **Learn how** uses the numbers on two houses in one long street:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Line up the places | 4,635 and 4,652, one under the other | "Which house comes first, 4,635 or 4,652? Start with the biggest place." |
| 2 | Find where they differ | The tens are ringed | "The thousands match and the hundreds match. The tens don't: 3 is less than 5." |
| 3 | Stop there | 4,635 < 4,652 | "So 4,635 comes first. The ones can't change that." |

- HB-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Reading it out | 4,635 split at its comma | "Read up to the comma, say *thousand*, then read the rest: four thousand, six hundred thirty-five." |
| 2 | Zeros hold a place | 4,006 in columns, beside 46 | "Four thousand, six is 4,006. Without the zeros it would say 46." |
| 3 | One more digit | 999 and 1,000 | "1,000 has one more digit than 999, so it's bigger, though every 9 is more than 1." |

- HB-23: 4,635, 4,652, 4,006 and 1,000 are never on a ship.

## 6. Hidden in it (AD-12)
Comparing two numbers from the left and stopping at the first place that differs is just how a dictionary puts words in order. The numbers on the harbor's own big board outside are ones that mathematicians are fond of, 1,729 and 6,174 among them. Grace is named after Grace Hopper, who was a rear admiral as well as a computer scientist, and taught computers to read words.
