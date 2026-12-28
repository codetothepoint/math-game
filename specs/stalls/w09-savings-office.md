# Stall build spec: Savings Office (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.a.exponential-expression-forms` (A.SSE.B.3.c). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/savings-office-*.png`.

## 1. The job
Sameera runs a little bank. Somebody wants their $100 to become $144 in two years. **Find the one yearly rate that gets it there.**

**The decision** (TS-10) is how one long growth splits into equal shorter ones: not by sharing out the gain, because the second year grows the first year's gain too.

## 2. One round
- SO-01: The scene is a row of stacks of money: now, after 1 year, after 2 years. Between them the rate stands on an arrow, the same on each. The last stack is a dashed gold frame as high as the goal.
- SO-02: **The slider** under it sets the rate, by dragging its knob or tapping a notch. The first stack after now grows with it as it moves, the new money in coral on top (`+$22`). Every later stack but the goal's is a question mark: working those out is the player's.
- SO-03: The paper writes `100 × 1.22^2`, with "to start", "1 + 22%" and "years" at its parts, and the goal after the equals sign (HS-03).
- SO-04: Submit is live from the start of the player's first move on.

## 3. What happens
The stacks grow, one after another, to the end.

| Result | What the player sees | Sameera says |
|--------|----------------------|--------------|
| Right | The last stack stops exactly on the gold line | "Yes. The same rate each time, right on the line." |
| Too high | The stack goes past. What it goes past by lifts off the top, with its amount | "Not yet. Each year grows the new money too." |
| Too low | It stops short, with the gap marked | "Not yet. It stops short of the line." |

- SO-10: **Why.** Where the player shared the gain out evenly (22% for 44 in two years), what lifts off is named for what it is: "+$4.84: 22% of the $22".
- SO-11: Amounts are exact, to the cent.

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "Grow $100 into $144 in 2 years." | One rate, twice |
| 2 | "Grow $1,000 into $1,331 in 3 years." | Three times |
| 3 | "Grow 44% a year, paid every six months." | A year split into parts: from the year's rate to a shorter one's |
| 4 | "Which offer pays the most in a year?" | Offers on different clocks |
| 5 | "This $10,000 van drops to $6,400 in 2 years." | Shrinking |

The second line: "Pick one yearly rate for both years." (or "for all three years."), at 3 "Pick the rate for each half." (or "each quarter."), at 4 "Put them on the same clock first.", at 5 "It loses the same share each year. Pick it."

- SO-20: **Levels 1 and 2.** The rate is one whose power is exact to the cent. Level 1: 10 to 60%, starting from $50 to $1,000. Level 2: 10, 20, 25, 30, 40 or 50%. The gain shared out evenly is always at least a whole notch away from the answer and always on the slider or between two of its notches, and there is always at least one notch beyond it. The slider has 11 to 17 notches, 1, 2 or 5 apart, and starts and ends somewhere else each round, so the answer is at no usual place on it. It starts at its low end.
- SO-21: Harder as it goes: first the easy squares (10, 20, 30, 40, 50%), then 12, 15, 25 and 60%, then starting amounts that aren't a 1 with zeros.
- SO-22: **Level 3.** The year is one bar that splits into 2 halves, 3 terms of four months or 4 quarters. The start is always 1 dollar's worth, "100%", so only the rates are left: `1.21 = 1.10^2`. The paper writes `(1 + 0.10)^2 = 1.21`, with "times a year" at the exponent. Asked are 21, 44, 69, 96 and 125% for halves, 33.1 and 72.8% for four months, 46.41% for quarters.
- SO-23: **Level 4.** Three cards on the desk, each with a rate and a clock: "1% every month", "3% every quarter", "12.5% every year". On each is a dial that says how many times a year it is paid: 1, 2, 3, 4, 6 or 12. The dial is the exponent: turned, it writes `1.01^12` and the year's growth it makes, `≈ 12.7% a year`. Then the player puts a gold ribbon on the best one. Submit is live when all three dials have been set and the ribbon is on. The round is right when every dial is right and so is the ribbon. The best is each of the clocks about as often, and all three yearly growths differ as they are written, to one decimal.
  - "Yes. On one clock you can see it."
  - A wrong dial: that card's calendar shows its payments through the year, and "Not yet. Count how often it pays in a year."
  - Right dials, wrong ribbon: "Not yet. Look at the yearly numbers."
- SO-24: **Level 5.** The stacks shrink: what is lost each year is a dashed coral piece on top. The multiplier is less than one, and the paper says how: `10,000 × 0.80^2`, "1 − 20%". Rates 10, 20, 25, 30, 40 and 50%, for 2 or 3 years; vans, bikes, phones and boats. Sameera: "Yes. The same share each time, right on the line.", "Not yet. It loses less when there is less left." where it dropped too little, and "Not yet. It drops below the line." where too much.
- SO-25: Fixed first rounds:

| Level | The round | Right |
|-------|-----------|-------|
| 1 | $100 into $144 in 2 years; the slider from 10 to 30%, 2 apart | 20% (not 22%) |
| 2 | $1,000 into $1,331 in 3 years; from 5 to 17%, 1 apart | 10% (not 11%) |
| 3 | 44% a year in two halves; from 10 to 30%, 2 apart | 20% |
| 4 | 1% every month, 3% every quarter, 12.5% every year | 12, 4 and 1; the month's, 12.7% |
| 5 | $10,000 to $6,400 in 2 years; from 10 to 30%, 2 apart | 20% (not 18%) |

## 5. Words
- SO-30: Learn how uses a photocopier that makes a picture bigger, never money:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Bigger by a share | A picture 100 wide, then 110 | "10% bigger means times 1.1. A picture 100 wide comes out 110 wide." |
| 2 | Do it again | 110, then 121, the last 1 lit | "Again: 110 × 1.1 = 121. The new part grew too, so it isn't 120." |
| 3 | Write it short | `100 × 1.1^2 = 121` | "Two times the same number is a power. The small 2 counts the copies." |
| 4 | Go backward | 121 back to 100 | "To find the rate, ask which number times itself makes 1.21." |

- SO-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Its name | A stack with interest on interest | "Growing the growth too is called *compound* growth." |
| 2 | Change the clock | `1.01^12` and `(1.01^12)^t` | "1.01 each month is 1.01^12 each year. Same growth, *another* *form*." |
| 3 | Go the other way | `1.21^(1/2) = 1.1` | "A half as an exponent undoes a square. 1.21^(1/2) is 1.1." |

  No round starts from 100 and ends at 121 (TS-35).
- SO-32: **For real?** Heading: "Does it matter how often?"

| Picture | Heading | Words |
|---------|---------|-------|
| A bank card and a calendar | Card debt grows daily | "Many cards add interest every day, on yesterday's interest too." |
| A small stack and a bigger one, twelve steps apart | 2% a month isn't 24% | "Twelve months of 2% make about 27% in a year." |
| A scale with two offers | So compare by the year | "Put every offer on the same clock before you choose." |

  Last line: "No savings account pays 20%. Big rates just make it easy to see."

## 6. On the screen
- SO-40: Wide: the stacks on the left with the slider under them, the paper at the right. Upright the same, one over the other. At level 4 the three cards lie side by side, upright one under another.
- SO-41: By keys and by ear: the slider moves with left and right and says "22 percent, 122 dollars after a year". A dial is a slider too. The result says each stack.
- SO-42: Sounds: a tick for each notch, a coin note for each stack, higher as it grows.

## Sources
Daily card interest: Consumer Financial Protection Bureau, "What is a credit card interest rate? What does APR mean?".
