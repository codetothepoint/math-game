# Stall build spec: Timber Lab (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.exponential-forms` (F.IF.C.8.b). What it shares with the town's other shops, its calculator among it, is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/timber-lab-*.png`.

## 1. The job
Emmett tests sprays that keep mold off wood. Four boards have mold, and each got a different spray. **Line them up by how much mold they'll have on a day to come.**

**The decision** (TS-10) is what a rule does over time: whether it grows or fades, by what share each day, and from how much. Today's boards mislead, and so does the multiplier by itself.

## 2. One round
- TL-01: Each board shows today's mold, one spot for each in the count and none of them behind its "today" tag. Mold grows by new spots coming up and fades by some of them going; the others stay where they are. Under it is its rule: `320 × 0.5^3`, the start in teal, the multiplier in coral, the days in blue.
- TL-02: Over the boards is a shelf with four places, from "least mold" to "most mold". The player drags a board to a place, or taps the board and then the place. Dropped on a place that is taken, the two boards change places. A board can go back down.
- TL-03: Submit is live with all four on the shelf. The calculator (HS-20) can be opened at any time.

## 3. What happens
The days go by, and on every board the mold grows or fades to its count on that day, which then stands under it.

| Result | What the player sees | Emmett says |
|--------|----------------------|-------------|
| Right | The counts climb from left to right | "Yes. Least to most, all the way along." Where the one worst board today ends up first: "Yes. The worst board today ends up cleanest." (never at level 5, where all are the same today) |
| Two neighbors the wrong way round | The two are marked, with their counts | "Not yet. Two boards should trade places." |
| Anything else | Every board that is less than the one before it is marked | "Not yet. Some counts go down along the shelf." |

- TL-10: **Why.** Under each count stands what its rule does in words: "loses 50% a day", "doubles every day".

## 4. Levels
| Level | What is new |
|-------|-------------|
| 1 | Four rules, three days ahead |
| 2 | Some rules in words: "loses 10% a day" beside `× 1.2` |
| 3 | Further ahead, where a small daily share has time to matter |
| 4 | Different clocks: halves every 3 days, doubles every 6 |
| 5 | The same rule in disguise: `1.1^(2 × days)` against `1.2^days` |

The banner is "Line them up by mold on day 3." with the round's own day, and the second line "Least first. The pictures show today."

- TL-20: **In every round** the order asked for is neither the order of today's boards nor its reverse, nor the order of the multipliers. The boards don't lie in the right order under the shelf either. The counts on that day are at least a tenth and a whole spot apart, each from the next, except at level 5. At most 400 spots on a board at any time, and at least 3.
- TL-20a: **No giveaway** (HS-15). At levels 1 to 4 the board with the most today, and the one with the least, each end up in any one place in less than 45% of the rounds, and the biggest multiplier in less than half. Each of these ways to line them up works in less than 40% of a level's rounds: by one day's count, by adding the same number of spots every time, those that fade first and then by today's count, the share taken for the multiplier. At levels 1 to 4 at least one board grows and one fades.
- TL-21: Level 1: multipliers 0.5, 0.8, 0.9, 1.1, 1.2, 1.5, 2 and 3, two to four days.
- TL-22: Level 2: two of the four rules are in words, on the same label, and no chip says the multiplier: "200, loses 10% a day". In about a third of the rounds a tenth is left on one ("loses 90% a day") while another loses a tenth; those are always for day 2, since after that nothing is left to see. No board says "gains 50%", which the lesson works out. The days and the other multipliers are level 1's.
- TL-23: Level 3: 8 to 20 days, multipliers from 0.9 to 1.15.
- TL-24: Level 4: the rule in words with its power under it, `240 × 0.5^(12/3)`: "halves every 3 days". The day is one at which every exponent is whole. In about a third of the rounds one board is an old beam: dots of carbon in place of mold, which halves every 5,730 years, so it hardly changes at all. Its power is written `0.5^(12 days / 5,730 years)`, and its tag says "old beam". Carbon isn't mold, so in these rounds the banner is "Line them up by spots on day 12.", the second line "Fewest first. The pictures show today.", and the shelf goes from "fewest spots" to "most spots".
- TL-25: Level 5: all four start with the same count, so only the rules differ. Each is one of `b^days`, `b^(2 × days)` ("twice a day") and `b^(days/2)` ("every 2 days"), and at least one of them looks as if it did less than it does: its multiplier is nearer to 1 than another's that grows (or fades) as it does, and yet it does more. All four may grow, or all fade. The day is an even one, from 2 to 10. On the day asked for they are at least 2 spots and a hundredth apart.
- TL-26: Fixed first rounds, the boards as they lie from the left:

| Level | The boards | Day | From least to most |
|-------|------------|-----|--------------------|
| 1 | 200 × 0.9, 10 × 2, 320 × 0.5, 120 × 1.2 | 3 | 40, 80, 146, 207 |
| 2 | 300 loses 50% a day, 35 × 2, 200 loses 10% a day, 80 × 1.2 | 2 | 75, 115, 140, 162 |
| 3 | 40 × 1.1, 120 × 0.95, 160 × 0.9, 90 × 1.05 | 10 | 56, 72, 104, 147 |
| 4 | 320 halves every 3 days, 20 doubles every 6, 120 halves every 12, 90 of old carbon | 12 | 20, 60, 80, 90 |
| 5 | 100 each: 1.1 twice a day, 0.9 twice a day, 1.2 a day, 0.8 a day | 4 | 41, 43, 207, 214 |

- TL-27: A count that isn't whole is shown to the nearest spot.
- TL-28: Harder as it goes: first the counts end up far apart, then closer. The closest two are at least 40% apart, then 22% to 40%, then 10% to 22%; at level 5 at least 16%, then 6% to 16%, then 1% to 6%.

## 5. Words
- TL-30: Learn how uses bubbles in a glass and frogs in a pond, never mold:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | More than 1 grows | 20 frogs, then 30, then 45 | "Times 1.5 each day: 20, 30, 45. More than 1 makes it grow." |
| 2 | Less than 1 fades | 80 bubbles, then 60, then 45 | "Times 0.75 each day: 80, 60, 45. A quarter pops, so three quarters are left." |
| 3 | From words to a number | 1 − 0.25 = 0.75 and 1 + 0.5 = 1.5 | "Loses 25% means times 0.75. Gains 50% means times 1.5." |
| 4 | Start and share | 20 frogs and 80 bubbles meet at 45 | "Where it starts matters, and so does what happens each day." |

- TL-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | Two curves | "More than 1 is *growth*, less than 1 is *decay*." |
| 2 | Half-life | A bar halved, and halved again | "The time it takes to halve is the *half-life*. It is always the same." |
| 3 | The same thing twice | `1.3^(2t) = (1.3^2)^t = 1.69^t` | "Twice a day times 1.3 is once a day times 1.69." |

  No round has a multiplier of 0.75 or 1.3, or a start of 20 with 1.5 (TS-35).
- TL-32: **For real?** Heading: "Do people really grow mold?"

| Picture | Heading | Words |
|---------|---------|-------|
| Boards on a rack in a damp room | They do it on purpose | "Forest Service researchers treat boards, then put mold on them." |
| A bare board thick with mold beside a clean one | Then they wait | "In one study, bare boards were thick with mold after a week." |
| A beam, and a clock with years on it | Old wood keeps time | "Carbon in wood halves every 5,730 years. That tells its age." |

  Last line: "Real mold isn't this neat. But the best spray still wins over time."

## 6. On the screen
- TL-40: Wide: the shelf over the whole width, the boards not yet placed under it, Submit at the right. Upright: the shelf is two by two, numbered 1st to 4th, or four in a column with the rule beside each board, whichever leaves the boards bigger.
- TL-41: A board is only as big as it must be for its spots to be told apart, and its rule at least 14 dp.
- TL-42: By keys and by ear: each board is a button that says its count, its rule and where it is; pressing it takes it up, and pressing a place puts it there. The result reads every count from left to right.
- TL-43: Sounds: a wooden tap as a board is set down, a soft pop now and then as mold grows.

## Sources
Mold tests on boards: US Forest Service, Treesearch 22101. Carbon-14: University of Chicago News, "What is carbon-14 dating?".
