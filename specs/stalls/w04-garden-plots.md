# Stall build spec: Garden Plots (World 4, Evenwheel)

Status: **draft v1** — Dec 28, 2026. Teaches `w04.oa.factors-multiples-primes` (4.OA.B.4). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**) and `w04-wheel-shops.md` (**EW-nn**). All of it is a proposal.

## 1. The job
Janaki has trays of seedlings to plant out. A bed is a rectangle of holes in straight rows, and it has to have a hole for every seedling and no hole to spare.

**The decision** (TS-10) is which rectangles a number makes. Twelve makes 2 rows of 6 or 3 of 4. Thirteen makes none but one long row, and the only place for that is along the fence.

## 2. One round
- GP-01: A plot of brown soil, seen from above, with a faint grid. Beside it is the tray, with every seedling in it to be seen, not in rows that would give a bed away, and its number on a big label.
- GP-02: In the plot is a bed with one hole and boards round it. A spade in a round grip stands at its corner, with an arrow each way until the bed has been pulled: drag it, and the bed grows and shrinks a row or a column at a time, with a hole dug in every square. Tapping a square puts the corner there, and a drag can begin on any square. Two strings along its sides say how many holes that is each way, and beside the tray's number the shop writes the player's bed in their ink: `3 × 5`.
- GP-03: How many holes there are in all is never written before Submit (EW-02).
- GP-04: Submit is live once every tray has its place, and no bed is still one hole.

## 3. What happens
The seedlings jump out of the tray and into the holes, row by row, faster and faster.

| Result | What the player sees | Janaki says |
|--------|----------------------|-------------|
| **It fits** | The last one takes the last hole. They all bloom at once, and bees come | "Yes. Every seedling has a place." |
| **Holes to spare** | A mole comes up in every empty hole, in a small hat | "Not yet. Some holes are empty." |
| **Seedlings to spare** | The ones without a hole sit down on the grass with their suitcases | "Not yet. Some have no hole." |
| **The same bed twice** | The second bed turns round and lies down on the first | "Not yet. That is the same bed, turned." Where the two were dug the same way round it only lies down: "Not yet. That is the same bed." |

- GP-10: **Why.** The bed is counted by its rows: at the end of each stands how many so far, `4, 8, 12`, and beside it the math, `3 × 4 = 12`. After a miss it is the player's own bed that is counted, `3 × 5 = 15`, and then what was over: `15 − 12 = 3 empty`, or `12 − 8 = 4 left`. After the same bed twice it is `3 × 4 = 12` and `3 × 4 = 4 × 3`. Where two beds were right both are counted. The answer isn't given away, so Again is worth pressing.

## 4. Levels
| Level | The job | What is new | First round |
|-------|---------|-------------|-------------|
| 1 | One tray, one plot. The plot is too small for one long row | A bed for a number | 12 |
| 2 | Two trays of the same number, two plots: two different beds | A number has more than one | 24 |
| 3 | Three trays. One goes along the fence, in one long row; the other two get beds | Some numbers make no bed | 14, 13 and 15 |
| 4 | A planter that digs rows of one length. Five trays: load every one that fills its rows | Multiples | Rows of 4: 12, 18, 20, 26, 28 |
| 5 | One tray, and every bed there is for it | Finding them all, and knowing when that is | 12 |

- GP-15: Trays have 8 to 36 seedlings, at level 4 up to 72. A plot at levels 1 to 3 is 10 by 7 at most, and every number that needs a bed has one that fits it. Fewer than one round in four at level 1 can be done with 2 rows.
- GP-16: **Level 2.** A bed and the same bed turned are one bed. Every number has two that fit.
- GP-17: **Level 3.** Along the fence runs a strip one row deep. Drag a tray to it, or tap the tray and then the strip; its plot goes back to grass, and a tray can be fetched back. The strip has room for one tray: another takes its place, and the first goes back to its plot with the bed it had. Exactly one of the three numbers is prime. A tray planted along the fence always fits, whatever its number: it is the prime one, left with a plot, that has no bed. It is the one the reason is about, whatever else is so, and the reason then shows that tray going to the fence, in place of any other: `13 = 1 × 13`. The two others are never both even.
- GP-18: **Level 4.** The planter stands with its row marked, `rows of 4`. Tapping a tray loads it, or takes it off again; it can be dragged as well. Two or three of the five fill whole rows. Each that was loaded is planted in rows of that length, one tray after another. One that doesn't fill its last row has moles in the gaps: "Not yet. A row has gaps." If all were right but one was left behind, that one gets up on its toes and waves: "Not yet. One more tray fills its rows." The reason lays the row's multiples along a string, `4, 8, 12, 16, 20`, with the trays hung at their numbers and the ones between two marks hanging in the gap. After a right result all five hang there, each that fills its rows with its math, `3 × 4`. After a miss only those that were loaded do, and the one that waved, for the others are still to be found out; the first that left gaps has the two marks beside it, `16 < 18 < 20`. "Yes. Every row is full."
- GP-19: **Level 5.** The one long row is planted along the fence already, `1 × 12`. The player digs a bed and presses **Plant it**: a picture of it goes on the shelf with its math, `3 × 4`, and the plot is clear for the next. A bed that has a hole too many or too few can be planted too: nothing says so yet. One that is on the shelf already, turned or not, turns over and lands back on its own picture. A tap on a picture takes it off the shelf. Submit is live from the first one on, and the player decides when that is all of them. The shelf has room for six pictures; when it is full, one has to come off before another can be planted. The plot is as wide as the longest bed that isn't one long row. Every number here has at least two beds, and has 12 to 40 seedlings. After Submit the seedlings go from one bed on the shelf to the next, each with its tick. If one doesn't fit, they stop at the first such bed, and it is played out. If one is missing it is "Not yet. There is another bed.", and the reason shows its outline, with `? × ?`. "Yes. Those are all the beds." and the pairs are written as a list, `1 × 12, 2 × 6, 3 × 4`.

## 5. Words
- GP-20: Opening line: **"Dig a bed that fits every seedling"**. At level 2: **"Dig two different beds for the same number"**. At level 3: **"One goes by the fence. Bed the others"**. At level 4: **"Load the trays that fill whole rows"**. At level 5: **"Find every bed for these seedlings"**.
- GP-21: **Learn how** uses buns on a baking sheet:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Rows that come out even | 10 buns in 2 rows of 5 | "10 buns make 2 rows of 5. No gaps, and none left." |
| 2 | Rows that don't | 10 buns on 3 rows of 4 | "3 rows of 4 has 12 places. 2 of them stay empty." |
| 3 | Only one long row | 7 buns in a row, and 7 in 2 rows with a gap | "7 buns never fill 2 rows, or 3, or more. They only make one long row." |

- GP-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Factors | 2 × 5 = 10 and 1 × 10 = 10 | "2 × 5 = 10, so 2 and 5 are *factors* of 10. So are 1 and 10. That's all of them." |
| 2 | Prime | 7 in one row | "7 has only two factors, 1 and 7. A number like that is *prime*." |
| 3 | Multiples | Rows of 5, one after another: 5, 10, 15, 20 | "Rows of 5 make 5, 10, 15, 20 and on. Those are the *multiples* of 5." |

- GP-23: No round has a tray of 7 or 10, or rows of 5.
- GP-24: **For real?** "Do gardeners really plant in rectangles?"

| Card | Drawn | Words |
|------|-------|-------|
| Seeds start in one | A seed tray, 6 by 12 | "A common seed tray has 72 cells: 6 rows of 12. None goes to waste." |
| Rows leave room | Beds with a hoe between the rows | "Straight rows leave a path to walk, water and weed." |
| Some bugs like long rows | A cicada at its hole | "Some cicadas stay underground for 13 years, or 17. Both numbers only make one long row." |

  Under them: "Nobody is sure why. It may keep them out of step with whoever eats them." (Source: *BBC Wildlife*, on periodical cicadas.)

## 6. Hidden in it (AD-12)
Trying every number of rows in turn, and stopping when they begin to repeat, is how to find every factor. The tiled wall in the town is the **sieve of Eratosthenes** (`specs/design/world-04/cogsworth/evenwheel.md` §4): the numbers left white on it are the ones that make only one long row. Janaki is named after Janaki Ammal, botanist, who bred sweeter sugarcane.
