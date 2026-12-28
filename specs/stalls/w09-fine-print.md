# Stall build spec: Fine Print (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.a.interpret-expressions` (A.SSE.A.1). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/fine-print-*.png`.

## 1. The job
Cesar helps people read their bills. A neighbor's windows are being mended, and the bill is more than they can pay. **Cut it to exactly what they have** by crossing something off.

**The decision** (TS-10) is what each part of the expression is worth: a part inside the parentheses is paid at every window, a part outside them once.

## 2. One round
- FP-01: The paper has the bill as an expression, `40 + 3 × (25 + 12)`, each number in its color with what it is under it: visit, windows, glass, labor. Under it stands the goal (HS-03).
- FP-02: The scene is the house with its broken windows, a van and the neighbor. The same parts hang there as price tags: visit on the van, glass and labor at every window. So the player can count them.
- FP-03: Tapping a part on the paper, or its tag in the scene, crosses it off in both places, everywhere it is charged. Tapping it again brings it back. How many can be crossed off at once is the round's (one at level 1). With that many off, tapping another brings the first one back. Submit is live with the full number off.
- FP-04: The number of windows can't be crossed off, and doesn't look as if it could: it has no chip.
- FP-05: The shop never works out what a part comes to, nor how much has to go.

## 3. What happens
The tags that were crossed off fall away and the bill adds itself up, a window at a time.

| Result | What the player sees | Cesar says |
|--------|----------------------|------------|
| Right | The bill lands on the goal in gold. The windows are mended, and what was crossed off the neighbor does without: they fit the glass themselves, fetch it, or do without paint | "Yes. That part was charged at every window." Where it was paid once: "Yes. That part was charged only once." |
| Too much gone | The true total, and the goal under it | "Not yet. That takes off too much." |
| Too little gone | The same | "Not yet. That doesn't take off enough." |

- FP-10: **Why.** Beside the total the paper writes what the crossed-off part came to: `3 × 12 = 36 off`.

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "Cut Wangari's bill from $151 to $115." | One part off |
| 2 | "Cut Percy's bill from $244 to $165." | Two parts off, and two kinds of window |
| 3 | "Make every bill $15 less." or "Make every window $15 less." | The number of windows is a letter |
| 4 | "Cut Sofya's bill from $180 to $126." | A discount or a tax multiplies the whole bill |
| 5 | "Cut Kiyoshi's bill from $214 to $170." | A late fee that grows every month |

The second line is "Which one part should come off?", or "Which two parts should come off?" where it is two. Names are the town's own people (`specs/design/world-09/growth/halflife-hollow.md` §5), at random.

- FP-20: **Level 1.** One visit, and two parts at each of 2 to 5 windows. Prices are whole dollars from 5 to 60. The three parts come to three different amounts, at least $4 apart. The right one is each of the three about as often. In about half the rounds a price on the bill is within $5 of what has to go and is still not it.
- FP-21: **Level 2.** `20 + 3 × (15 + 10) + 2 × (30 + 5)`: big windows and small ones, each kind with parts of its own, five parts in all. Exactly one pair comes to what has to go, and no single part does.
- FP-22: **Level 3.** `40 + 15 + n × (25 + 15)`, with two parts paid once and two paid at each window, and the same price once inside the parentheses and once outside. "Make every bill $15 less" is the one outside: however many windows, the bill drops by the same. "Make every window $15 less" is the one inside. The result shows three houses, with 2, 5 and 9 windows, and how much less each pays. The goal on the paper is `$15 less, any n` or `$15 less for each window`. Each is asked about as often. Cesar: "Yes. It is the same for every house.", "Yes. More windows save more.", "Not yet. That saves more with more windows.", "Not yet. That saves the same for every house." or, for a part of another price, "Not yet. That is another amount."
- FP-23: **Level 4.** `0.8 × (50 + 4 × (30 + 15))` or `1.1 × (…)`: the multiplier is a part too, called "discount" or "tax", and crossing it off leaves the whole bill. Exactly one part gives the goal, and all totals come out in whole dollars. Crossing a discount off makes a bill bigger, so it is never right, and a tax sometimes is. Cesar: "Yes. The tax was on everything." where it was the tax; else the lines of §3.
- FP-24: **Level 5.** `40 + 100 × 1.2^2 + 2 × 15`: a visit, a repair with a late fee that grows for so many months, and storage paid each month. The parts are the visit, the repair (which takes its late fee with it), the late fee alone (which leaves the repair) and the storage. Exactly one gives the goal, and everything comes out in whole dollars. The late fee's chip is `1.2^2`, "late fee". Cesar: "Yes. The late fee grew on itself." where it was the late fee. FP-10 there writes `100 × 1.2^2 − 100 = 44 off`.
- FP-25: Fixed first rounds:

| Level | The bill | From, to | Right |
|-------|----------|----------|-------|
| 1 | 40 visit + 3 × (25 glass + 12 labor), Wangari | 151, 115 | Labor: 36 |
| 2 | 20 visit + 3 × (25 glass + 15 labor) + 2 × (35 glass + 17 paint), Percy | 244, 165 | Big windows' labor and small ones' paint: 45 + 34 |
| 3 | 40 visit + 15 cleanup + n × (25 glass + 15 labor) | $15 less on every bill | Cleanup |
| 4 | 1.2 tax × (30 visit + 3 × (25 glass + 15 labor)), Sofya | 180, 126 | Labor: 1.2 × 45 = 54 |
| 5 | 40 visit + 100 repair × 1.2^2 + 2 months × 15 storage, Kiyoshi | 214, 170 | The late fee: 44 |

- FP-26: Harder as it goes: first no other part is close, then the near misses of FP-20; more windows and bigger prices last.

## 5. Words
- FP-30: Learn how uses a school trip, never windows:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Two kinds of cost | A bus, and four children each with a ticket and a lunch | "The bus is paid once. Tickets and lunches are paid for each child." |
| 2 | Write it down | `90 + 4 × (8 + 6)` with names under it | "4 × means four of everything inside the parentheses." |
| 3 | Take a part away | The lunch gone from all four | "Without lunch, 6 goes away four times. That is 24 less, not 6." |

- FP-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | The expression with its two terms bracketed | "Parts that are added are *terms*. Parts that are multiplied are *factors*." |
| 2 | A number in front | `n × 14` and `14n` | "In 14n the 14 is a *coefficient*: how much each one adds." |
| 3 | See it as one thing | The parentheses as a box | "You can treat (8 + 6) as one number, the price of one child. That is seeing the *structure*." |

  No round has a part of 90, or 4 × (8 + 6) (TS-35).
- FP-32: **For real?** Heading: "Do real bills hide things?"

| Picture | Heading | Words |
|---------|---------|-------|
| A ticket with a small price, and a long receipt | A small price up front | "Some sites showed a low price, then added fees at the end." |
| A ticket with one big total | Now there is a rule | "In the US, tickets and short stays must show the full total first." |
| A magnifying glass over one line of a bill | You can still ask | "A bill has to add up. Ask what each line is for." |

  Last line: "Find what is charged every time. That is where it adds up."

## 6. On the screen
- FP-40: Wide: the street on the left, the bill at the right. The house shows every window up to five; at level 2 the small ones are attic windows. With a long bill the expression goes on two lines, broken before a plus. At level 3 the house stands behind two others, and one "n windows" sign hangs on it.
- FP-41: By keys and by ear: each part is a button: "labor, 12 dollars at each of 3 windows, on the bill" or "crossed off". The result says the total and the goal.
- FP-42: Sounds: a pen stroke as something is crossed off, a soft tick for each amount as the bill adds up.

## Sources
Full prices up front: Federal Trade Commission, "Rule on Unfair or Deceptive Fees: Frequently Asked Questions".
