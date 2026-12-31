# Stall build spec: Savings Office (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.a.exponential-expression-forms` (A.SSE.B.3.c). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/savings-office-*.png`.

## 1. The job
Sameera runs a little bank. Somebody wants their $100 to become $144 in two years. **Find the one yearly rate that gets it there.**

**The decision** (TS-10) is how one long growth splits into equal shorter ones: not by sharing out the gain, because the second year grows the first year's gain too.

## 2. One round
- SO-01: The scene is a row of stacks of money: now, after 1 year, after 2 years. Between them the rate stands on an arrow, the same on each. The last stack is a dashed gold frame as high as the goal.
- SO-02: **The slider** under it sets the rate, by dragging its knob or tapping a notch. Its numbers are over it, where the finger doesn't hide them, and the one it is on is on a coral pill. The first stack after now grows with it as it moves, the new money in coral on top (`+$22`) and what it has in all over it (`$122`). Every later stack but the goal's is a question mark: working those out is the player's. The amounts of the first stack and of the last are there in every window, but where a miss is so far off that what is left of its last stack is too low for one, and then the paper has it: where the widest has no room in its stack the stacks are wider and nearer each other, with the arrows under them (SO-40). At level 3 the year is a blue bar under the stacks, in as many parts as it is split into.
- SO-03: The paper writes `100 × 1.22^2`, with "to start", "1 + 22%" and "years" at its parts, and the goal after the equals sign (HS-03). It keeps one size while the knob moves, small enough for the longest number that there can be: one that grew where the number is short would show which rate comes out even (HS-15).
- SO-04: Submit is live from the start of the player's first move on.

## 3. What happens
The stacks grow, one after another, to the end: each goes over from the one before and gets its new money there, with what it has in all over it. Where the last one goes far past the line, the view draws back until all of it fits.

| Result | What the player sees | Sameera says |
|--------|----------------------|--------------|
| Right | The last stack stops exactly on the gold line | "Yes. The same rate each time, right on the line." |
| Too high | The stack goes past. What it goes past by lifts off the top, with its amount: "$36.63 over" | "Not yet. Each year grows the new money too." |
| Too low | It stops short, with the gap marked: "$9.44 short" | "Not yet. It stops short of the line." |

At level 3, where the times are parts of one year, too high is "Not yet. Each part grows the new money too."

- SO-10: **Why.** Where the player shared the gain out evenly (22% for 44 in two years), the last stack shows it: as many times the same new money as there are times (`+$22`, `+$22`), and what lifts off is named for what it is: "+$4.84: 22% of the $22". Where the even share lies between two notches, either of them is that same idea, but what lifts off isn't quite all of it, so the words say only what is so: "35% of the $35 is $12.25". For three times or more it is "Growing the growth adds ≈ $37.63", and where three years shrink "The later years lost ≈ $81.79 less". By how much it is off and why each have a place of their own, in every window.
- SO-11: Amounts are worked out exactly and written to the cent. The goal always is a whole number of cents. What a miss comes to can lie between two (`1,000 × 1.11^3`): then it is written to the nearest, with ≈ for the equals sign. At level 3 the paper has at most four places.

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "Grow $100 into $144 in 2 years." | One rate, twice |
| 2 | "Grow $1,000 into $1,331 in 3 years." | Three times |
| 3 | "Grow 100% into 144% in a year." | A year split into parts: from what the year comes to, to the rate of a part |
| 4 | "Which offer pays the most in a year?" | Offers on different clocks |
| 5 | "This van's price drops from $10,000 to $6,400." | Shrinking |

Each of the two lines has at most eight words. The second: "Pick one yearly rate for both years." or "Pick one yearly rate for all three years."; at 3 "Pick one rate for each 6 months.", "Pick one rate for each 4 months." or "Pick one rate for each 3 months.", in the same words as the slider's "growth each 6 months"; at 4 "First set how often each pays a year."; at 5 "Pick one yearly loss for both years." or "Pick one yearly loss for all three years.", which is where the number of years is.

- SO-20: **Levels 1 and 2.** The rate is one whose power is exact to the cent. Level 1: 15, 20, 25, 30, 40, 50 or 60%, starting from $50 to $1,000. Level 2: 10, 20, 25, 30, 40 or 50%.
- SO-20a: **Every slider**, at levels 1, 2, 3 and 5, has 11 to 17 notches, 1, 2 or 5 apart, and starts at its low end. The gain (or the loss) shared out evenly is always at least a whole notch away from the answer, so that neither notch beside it is right, and always on the slider or between two of its notches, with at least one notch beyond it. That is why two years never ask for 10 or 12%: their even shares are 10.5 and 12.72.
- SO-20b: **No giveaway** (HS-15). Every slider starts and ends somewhere else, and the answer lies low, in the middle and high on it about as often, as far as its even share leaves room; it is never at an end. But for a level's first round there is always another notch as plain as the answer, a ten beside a ten. Sharing evenly and then going back to the next five that the slider has finds it in less than 45% of a level's rounds, and to the next ten in less than half. (With 15, 20 or 25% twice it always does, so with the bigger rates it mostly doesn't.)
- SO-21: Harder as it goes: first the easy squares (20, 30, 40, 50%, and 10% at level 2), then 15, 25 and 60%, then starting amounts that aren't a 1 with zeros. (25% three times is only ever exact from one of those.)
- SO-22: **Level 3.** The year is one bar that splits into 2 halves, 3 terms of four months or 4 quarters. The start is always 1 dollar's worth, "100%", so only the rates are left: `1.44 = 1.20^2`. What is asked for is what it becomes, on the banner in gold after the 100% in teal, in the scene, and on the paper: the paper writes `(1 + 20%)^2 = 1.44`, with "times a year" at the exponent, and small under the goal "1.44 = 144%", so that all three are plainly one number. After a miss "= 148.84%" stands beside what it came to, and "you need 1.44 = 144%" under it. The percent is there in every window: where the paper is narrow the numbers are smaller. The banner never says "44% a year, paid every six months": that is how banks state a rate that is only divided by its clock, and 22% would be right for it. Asked are 132.25, 144, 156.25, 169, 196, 225 and 256% for halves, 133.1 and 172.8% for four months, 146.41% for quarters: first some of the halves, then others and 172.8%, then the bigger halves with 133.1, 172.8 and 146.41%. 121% isn't asked: it is the lesson's (SO-30), and its even share, 10.5%, is too near.
- SO-23: **Level 4.** Three cards on the desk, each with a rate and a clock: "1% every month", "3% every quarter", "12.5% every year". On each is a dial that says how many times a year it is paid: 1, 2, 3, 4, 6 or 12. It is a knob with the six numbers round it, from low on the left to high on the right: a finger turns it, or taps a number. The dial is the exponent: on the paper, where the three stand one under another, it writes `1.01^12` and the year's growth it makes, `≈ 12.7%`, under "In one year". The cards have letters, A to C, that the paper has too. Then the player puts a gold ribbon on the best one: it lies on the desk beside "for the best offer", and is dragged onto a card or goes to one that is tapped. A tap on the ribbon picks it up: it lifts and glows, the three cards glow, and the next tap on a card, anywhere on it, gives it. A second tap on the ribbon puts it down where it was, and a finger that goes round a dial still turns it. Submit is live when all three dials have been set and the ribbon is on. The round is right when every dial is right and so is the ribbon. Dials and ribbon can be set in any order. The three clocks are always different ones. The best is each of the clocks about as often, and as often the one that pays most often as the one that pays least often and the one between; it lies at each place on the desk as often; and all three yearly growths differ as they are written, to one decimal. Multiplying the rate by its clock ("1% × 12 is 12%") picks the best one in less than half of the rounds. First come months, quarters, halves and years, then also two and four months, then those with offers within 2% of each other where there are such.
  - Played out, each card has a calendar in place of its dial, and the year goes by with a coin in every month that it pays in. Under it is what the dial said. A right one has a tick right beside that number, at its left, and none at the calendar or the corner of the card, where it would seem to say that the offer is the best. One that isn't right is in red on white with a ring round it, and never has a cross (SH-05); the coins over it are what to count, and no number says how many there are (HS-11).
  - "Yes. On one clock you can see it." The card and its yearly number turn gold.
  - A wrong dial: on the paper its exponent is in red on white too, its yearly number goes pale, and "Not yet. Count how often it pays in a year."
  - Right dials, wrong ribbon: the yearly numbers are ringed, all three, and "Not yet. Look at the yearly numbers."
- SO-24: **Level 5.** The stacks shrink: what is lost each year is a dashed coral piece on top. The multiplier is less than one, and the paper says how: `10,000 × 0.80^2`, "1 − 20%". Rates 20, 25, 30, 40 and 50%, for 2 or 3 years; vans, bikes, phones and boats, with prices and goals in whole dollars ($562.50 is the one with cents: 25% twice off $1,000). Two years come first, then 25% and three years, then prices that aren't a 1 with zeros. Sameera: "Yes. The same share each time, right on the line.", "Not yet. It is still worth too much." where it dropped too little, and "Not yet. It lost too much." where too much.
- SO-25: Fixed first rounds:

| Level | The round | Right |
|-------|-----------|-------|
| 1 | $100 into $144 in 2 years; the slider from 10 to 30%, 2 apart | 20% (not 22%) |
| 2 | $1,000 into $1,331 in 3 years; from 5 to 17%, 1 apart | 10% (not 11%) |
| 3 | 144% in a year in two halves; from 10 to 30%, 2 apart | 20% |
| 4 | 1% every month, 3% every quarter, 12.5% every year | 12, 4 and 1; the month's, 12.7% |
| 5 | $10,000 to $6,400 in 2 years; from 10 to 30%, 2 apart | 20% (not 18%) |

## 5. Words
- SO-30: Learn how uses a photocopier that makes a picture bigger, never money:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Bigger by a share | A picture 100 wide, then 110 | "10% bigger means times 1.1. A picture 100 wide comes out 110 wide." |
| 2 | Do it again | 110, then 121, and under it 100, 10, 10 and 1, the last 1 lit | "Again: 110 × 1.1 = 121. The new part grew too, so it isn't 120." |
| 3 | Write it short | `100 × 1.1^2 = 121` | "Multiplying by the same number twice is a power. The small 2 counts how many times." |
| 4 | Go backward | What takes 100 to 121 at once, then `? × ? = 1.21` | "To find the rate, ask which number times itself makes 1.21." |

- SO-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Its name | Blocks, 9, then 12, then 16, a third more each time, and the one that the new three brought ringed | "Growing the growth too is called *compound* growth." |
| 2 | Change the clock | A year of twelve months, each × 1.02, then `1.02^12` and `(1.02^12)^t` | "Times 1.02 each month is times 1.02^12 each year. Same growth, *another* *form*." |
| 3 | Go the other way | A square of 1.21 with sides of 1.1, then `1.21^(1/2) = 1.1` | "A half as an exponent undoes a square. 1.21^(1/2) is 1.1." |

  No round starts from 100 and ends at 121, none goes from $100 by 10%, none asks for 121%, and no offer is 2% every month (TS-35).
- SO-32: **For real?** Heading: "Does it matter how often?"

| Picture | Heading | Words |
|---------|---------|-------|
| A bank card and a calendar | Card debt grows daily | "Many cards add interest every day, on yesterday's interest too." |
| A small stack and a bigger one, twelve steps apart | 2% a month isn't 24% | "Twelve months of 2% make about 27% in a year." |
| A scale with two offers | So compare by the year | "Put every offer on the same clock before you choose." |

  Last line: "Most savings accounts pay far less than 20%. Big rates just make it easy to see."

## 6. On the screen
- SO-40: Wide: the stacks on the left with the slider under them, the paper at the right. Upright the same, one over the other. At level 4 the three cards lie side by side, and one under another where the window is high enough for dials as big that way. Where there is no room between the stacks, or in them for their amounts, the rates stand in a row under them, and why it went past stands in place of the slider's name. The narrowest scene there is, on the lowest phone with a notch, names every other one of four quarters. Sameera's china pig stands on the money there is now, and at level 5 the van itself, where there is room (HS-06).
- SO-41: By keys and by ear: the slider moves with left and right and says "22 percent, 122 dollars after a year". A dial is a slider too, and the ribbon a button on each card. The result says each stack.
- SO-42: Sounds: a tick for each notch, a coin and a note for each stack, higher as it grows and lower as it shrinks. A dial clicks, the ribbon is cloth, and each month that something is paid in has a coin.

## Sources
Daily card interest: Consumer Financial Protection Bureau, "What is a credit card interest rate? What does APR mean?". What savings accounts pay: Federal Deposit Insurance Corporation, "National Rates and Rate Caps", whose average for savings accounts is under 1% a year.
