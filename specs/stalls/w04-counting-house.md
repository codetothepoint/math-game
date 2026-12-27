# Stall build spec: Counting House (World 4, Port Myriad)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nbt.place-value-ten-times` (4.NBT.A.1). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**) and `w04-port-shops.md` (**PT-nn**). The owner said yes to the idea in words: load exactly 3,420 crates in the fewest crane lifts, by ones, tens, hundreds or thousands, and then the hundreds hook breaks (owner, Dec 26). The rest is a proposal.

## 1. The job
A ship waits at the quay for a certain number of crates. Zu's crane has four hooks. One lifts a single crate, one a row of ten, one a layer of a hundred and one a block of a thousand. The tide is going out, so every lift counts.

**The decision** (TS-10) is which loads make the number in the fewest lifts. When every hook works the digits say it: 2,034 is 2 blocks, 3 rows and 4 crates. When one is broken, ten smaller loads have to stand in for each big one, and 3,420 is 3 blocks and 42 rows.

## 2. One round
- CH-01: The loads stand on the quay, biggest first, each under its own hook with what it is worth on a tag. The ship lies beside the quay with a place in it for each size. What it wants is on its flag.
- CH-02: **Hold a load and the crane keeps lifting**, slowly at first and then faster; let go and it stops. One tap is one lift, and dragging a load to the ship is one lift too. Holding or tapping a size on the ship takes that size off again the same way.
- CH-03: On the ship each size is laid out in tens, and a full ten has the shape of one of the next size up: ten rows side by side are a layer. So 42 rows show as four layers' worth and two.
- CH-04: The crane's board writes what is aboard as math, `3 × 1,000 + 42 × 10`, and beside it how many lifts that took. It gives no total, and says nothing about whether the lifts are the fewest.
- CH-05: A broken hook hangs bent with a knot in its rope and a bird on it, and its loads are under a sheet.
- CH-06: The ship has room for 99 of a size.
- CH-07: Submit is live once anything is aboard.

## 3. What happens
The crane swings away and the ship blows its whistle and casts off.

| Result | What the player sees | Zu says |
|--------|----------------------|-----------|
| **Right**: the number, in the fewest lifts | The tide is still in. The ship floats level and steams off, blowing smoke rings, with a gull on the bow | "Yes. All aboard, in the fewest lifts." |
| **The number, but in more lifts** | The number gets its green tick (PT-04). Then the water has gone: the ship sits tilted in the mud, a crab waves at it and a fish looks in at the window | "Not yet. It's all aboard, but the tide went out." |
| **Too few** | The ship floats so high that its propeller spins in the air and splashes the quay. It goes nowhere | "Not yet. The ship wants more crates." |
| **Too many** | The ship sinks to its rail, and the crates it can't hold float away, one with a gull riding on it | "Not yet. That's too many crates." |

- CH-10: **Why.** A chart has a column for each size with what went aboard in it, and under it the number the ship wants and the number it got, place under place. The math is written out with its total: `3 × 1,000 + 42 × 10 = 3,420`. Where the lifts weren't the fewest, each full ten that one bigger load could have carried is ringed, with an arrow to the one it makes: `10 tens = 1 hundred`. Where a hook was broken, the chart shows each load it would have carried as its ten smaller ones.

## 4. Levels
| Level | The ship wants | What is new | First round |
|-------|----------------|-------------|-------------|
| 1 | Three digits, none of them 0 | A digit says how many of its size | 243 |
| 2 | Four digits, with one or two zeros | A size that isn't needed at all | 2,034 |
| 3 | Four digits, and one hook is broken: tens, hundreds or thousands | Ten smaller ones for one bigger | 1,230, no hundreds |
| 4 | A list instead of a number: "3 hundreds, 14 tens, 5 ones" | The digits aren't handed over: tens have to be traded up | 3 hundreds, 14 tens, 5 ones |
| 5 | Ten times what a small ship took. Sometimes one hook is broken | A digit moves one place, and is worth ten times as much | Ten times 132 |

- CH-15: Every number is under 10,000, and no round needs more than 60 lifts or more than 50 of one size. Levels 1 and 2 need at most 16.
- CH-16: At level 4 the list has at least one size with ten or more, in an order that isn't always biggest first, and the number it makes is under 5,000. The ship's flag shows the list, and only the result writes the number.
- CH-17: At level 5 the small ship lies beside the big one with its number on it and its loads in it, and the flag says "10 times as many". Only the result writes the big number.
- CH-18: Everyone's ones hook always works, so every number can be made.

## 5. Words
- CH-20: Opening line: **"Load the ship in as few lifts as you can"**. At level 5: **"Load ten times as many, in few lifts"**.
- CH-21: **Learn how** uses marbles: ten to a bag, ten bags to a box.

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Ten of these, one of those | Ten marbles, a bag, ten bags, a box | "10 marbles fill a bag. 10 bags fill a box. Each one is ten times the last." |
| 2 | The digits tell you | 236 as boxes, bags and marbles | "236 marbles are 2 boxes, 3 bags and 6 more. That's the fewest things to carry." |
| 3 | No boxes? Use bags | Each box opens into ten bags | "2 boxes hold 20 bags. So 236 is also 23 bags and 6 more." |

- CH-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Place value | 236 with each digit over what it's worth | "Where a digit stands says what it's worth. In 236 the 2 is worth 200. That's its *place value*." |
| 2 | Ten times as much | 3, 30 and 300 as marbles, a bag and a box each time | "Move a digit one place to the left and it's worth ten times as much. 30 is ten times 3." |
| 3 | Taken apart | 236 = 200 + 30 + 6 | "Writing 236 as 200 + 30 + 6 is called *expanded form*." |

- CH-23: 236 is never a round, and neither is 2,360.

## 6. Hidden in it (AD-12)
Zu Chongzhi worked out numbers with **counting rods**, laid in columns of ones, tens and hundreds, sixteen centuries ago. The board over his door is one of those: its rods say 10,000, a myriad. Taking the biggest load that still fits, again and again, always gives the fewest lifts here because each load is ten of the one before. It is a *greedy* method, and with other sizes it can fail.
