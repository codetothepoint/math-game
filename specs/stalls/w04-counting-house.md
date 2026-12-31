# Stall build spec: Counting House (World 4, Port Myriad)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nbt.place-value-ten-times` (4.NBT.A.1). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**) and `w04-port-shops.md` (**PT-nn**). The owner said yes to the idea in words: load exactly 3,420 crates in the fewest crane lifts, by ones, tens, hundreds or thousands, and then the hundreds hook breaks (owner, Dec 26). The rest is a proposal.

## 1. The job
A ship waits at the quay for a certain number of crates. Zu's crane has four hooks. One lifts a single crate, one a row of ten, one a layer of a hundred and one a block of a thousand. The tide is going out, so every lift counts.

**The decision** (TS-10) is which loads make the number in the fewest lifts. When every hook works the digits say it: 2,034 is 2 blocks, 3 rows and 4 crates. When one is broken, ten smaller loads have to stand in for each big one, and 3,420 is 3 blocks and 42 rows.

## 2. One round
- CH-01: The ship lies along the quay with a hold for each size, biggest first. The crane stands over it with a hook for each hold, and the four loads stand on the quay, each with what it is worth on a tag. Where there is room each load is right under its own hold, so that it goes straight up into its own place. What the ship wants is on its flag. The small loads are drawn from nearer by than the big ones, on the quay and in the hold, so that one crate is still a crate and not a dot. The holds are pale inside, so that every row in them can be counted. Where a window has height to spare the ship gets taller, and two blocks stand on each other at their full size.
- CH-02: **Hold a load and the crane keeps lifting**; let go and it stops. One tap is one lift, and dragging a load to the ship is one lift too. On the ship each size has its number and, beside it, a red button that says **−1**. Tapping or holding there, or anywhere on that hold, takes that size off again the same way. The button is grey where there is nothing to take off.
  - Each lift is seen: a hook swings the load over and it drops into its hold with a bounce. The number on the ship counts at the moment a load leaves, so that letting go is stopping.
  - Holding is slow at first and then faster, and waits a beat after every full ten, starting again gently: 42 take about six seconds, and a hand can stop at 40, 41 or 42. A hold can be counted by its tens: each full ten sounds a note higher than the last.
  - After four taps in a row on one load, a sign over it says "Hold to keep lifting", until the player has held one.
- CH-03: In its hold each size is laid out in tens, and a full ten has the shape of one of the next size up: ten crates end to end are a row, ten rows side by side are a layer, and ten layers are a block. They fill the floor from the front. So 42 rows show as four layers and two rows more.
- CH-04: The crane's board writes what is aboard as math, `3 × 1,000 + 42 × 10`, and beside it how many lifts that took. It gives no total, and says nothing about whether the lifts are the fewest.
- CH-05: A broken hook hangs bent with a knot in its rope and a bird on it. Its loads are under a sheet, and its hold is boarded up, with a board on it that names what can't be lifted: "no hundreds", "no tens" or "no thousands", or in the smallest windows the number on that load's tag, "no 100". Whoever tries it anyway sees the hook swing and the sheet shake, and nothing is lifted.
- CH-06: The ship has room for 9 blocks and for 99 of every other size. Where there is no more room the load shakes and stays.
- CH-07: Submit is live once anything is aboard.

## 3. What happens
The crane rolls away along the quay and the ship's bell rings. Where the number is right it gets its green tick at once (PT-04), and where the lifts are the fewest they get theirs.

| Result | What the player sees | Zu says |
|--------|----------------------|-----------|
| **Right**: the number, in the fewest lifts | The tide is still in. The ship floats level and steams off, blowing smoke rings, with a gull on the bow | "Yes. All aboard, in the fewest lifts." |
| **The number, but in more lifts** | The number has its tick, and beside it how many lifts there were swells and turns red. Then the water runs out: the ship sits tilted in the mud, a crab waves at it and a cross fish lies in a puddle | "Not yet. Too many lifts, so the tide went out." |
| **Too few** | The ship pops up so high that its propeller spins in the air and splashes about. It goes nowhere | "Not yet. The ship wants more crates." |
| **Too many** | The ship sinks to its rail, with what is in it still to be seen under the water, and crates float away, one with a gull riding on it | "Not yet. That's too many crates." |

- CH-10: **Why.** The ship stays in view, further out, with everything in its holds. A card beside it has a column for each size, and in them the number the ship wants and the number it got in all, whatever loads made it, place under place, with every place that is off marked. Under that is the math with its total: `3 × 1,000 + 42 × 10 = 3,420`. Then what there is to learn from it:
  - In the fewest lifts: the digits added up, `2 + 4 + 3 = 9 lifts`. Where a hook was broken, what stood in for its loads, `2 hundreds = 20 tens`, with one load drawn as its ten smaller ones.
  - In more lifts: first `15 lifts. 6 would do.` Then the ten that one bigger load could have carried is ringed in its hold and drawn on the card with an arrow to the one it makes, `10 tens = 1 hundred`.
  - Too few or too many: by how much, `20 short` or `1,000 too many`.
  - After a list, what was traded up: `14 tens = 1 hundred and 4 tens`. After a yellow boat, its own number in the columns too, one place to the right of the ship's, and `10 × 132 = 1,320`.

  In the smallest windows the card has only the numbers and the words, and they are never smaller than SH-31 says.

## 4. Levels
| Level | The ship wants | What is new | First round |
|-------|----------------|-------------|-------------|
| 1 | Three digits, none of them 0 | A digit says how many of its size | 243 |
| 2 | Four digits, with one or two zeros | A size that isn't needed at all | 2,034 |
| 3 | Four digits, and one hook is broken: tens, hundreds or thousands | Ten smaller ones for one bigger | 1,230, no hundreds |
| 4 | A list instead of a number: "3 hundreds, 14 tens, 5 ones" | The digits aren't handed over: tens have to be traded up | 3 hundreds, 14 tens, 5 ones |
| 5 | Ten times what a small yellow boat took. Sometimes one hook is broken | A digit moves one place, and is worth ten times as much | Ten times 132 |

- CH-15: Every number is under 10,000, and no round needs more than 60 lifts or more than 50 of one size. Levels 1 and 2 need at most 16. A broken hook is always one that the number would have used, and at level 3 something else has to be lifted at least ten times for it. Fewer than one round in three there takes more than thirty of one size: a long hold is fun, but not every time.
- CH-16: At level 4 the list has three sizes, at least one of them with ten or more, in an order that isn't always biggest first, and the number it makes is under 5,000. The ship's flag shows the list, and only the result writes the number.
- CH-17: At level 5 a small yellow boat lies beside the ship with what it took on its side, "132 crates", and its loads in it, and the ship's flag says "10 times" and under it, smaller, "the yellow boat". Only the result writes the big number.
- CH-18: Everyone's ones hook always works, so every number can be made.

## 5. Words
- CH-20: Opening line: **"Load the exact number in the fewest lifts"**. At level 5: **"Ten times the yellow boat, in fewest lifts"**.
- CH-24: What else is written in the room: "crates" under the number on the flag and after the one on the yellow boat, "10 times" over "the yellow boat" on the flag of level 5, "no hundreds" on the boards over a hold (CH-05), "Nothing aboard" on the board, "9 lifts", "−1", "Hold to keep lifting", and on the card "Ship wants", "It got, in all" and "Yellow boat".
- CH-21: **Learn how** uses marbles: ten to a bag, ten bags to a box.

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Ten of these, one of those | Ten marbles, a bag, ten bags, a box | "10 marbles fill a bag. 10 bags fill a box. Each one is ten times the last." |
| 2 | The digits tell you | 236 as boxes, bags and marbles | "236 marbles are 2 boxes, 3 bags and 6 more. That's the fewest things to carry." |
| 3 | No boxes? Use bags | Each box opens into ten bags | "2 boxes hold 20 bags. So 236 is also 23 bags and 6 more." |

- CH-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Place value | 236 with each digit over what it's worth | "Where a digit stands says what it's worth. In 236 the 2 is worth 200. That's its *place* *value*." |
| 2 | Ten times as much | 3, 30 and 300 as marbles, a bag and a box each time | "Move a digit one place to the left and it's worth ten times as much. 30 is ten times 3." |
| 3 | Taken apart | 236 = 200 + 30 + 6 | "Writing 236 as 200 + 30 + 6 is called *expanded* *form*." |

- CH-23: 236 is never a round, and neither is 2,360.

## 6. Hidden in it (AD-12)
Zu Chongzhi worked out numbers with **counting rods**, laid in columns of ones, tens and hundreds, sixteen centuries ago. The board over his door is one of those: its rods say 10,000, a myriad. Taking the biggest load that still fits, again and again, always gives the fewest lifts here because each load is ten of the one before. It is a *greedy* method, and with other sizes it can fail.
