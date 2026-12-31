# Stall build spec: Fine Print (World 9, Halflife Hollow)

Status: **draft v2** — Dec 29, 2026, after the owner played it: "This game is good, but it needs a reality check to make it feel tangible". Teaches `w09.a.interpret-expressions` (A.SSE.A.1). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/fine-print-*.png`.

## 1. The job
Cesar helps people read their quotes. A neighbor's windows are broken, and mending them costs more than they can pay. **Cut the bill to exactly what they have** by crossing off an extra.

**Only an extra comes off (owner, Dec 29).** "We can't cut 'labor'. No work is done for free. Instead of cutting labor, we should cut some add-on. In the case of broken glass, the add-on might be UV filter coating, or double-paned." So the glass and the labor are on every bill, and stay. What can be crossed off is only what a real customer can say no to: something done to the glass that it works without, something they can do themselves, being quick, or paying later.

**The decision** (TS-10) is what each part of the expression is worth: a part inside the parentheses is paid at every window, a part outside them once.

## 2. One round
- FP-01: The paper has the bill as an expression, `450 + 40 + 3 × (35 + 20)`, each number with what it is under it: glass and labor, haul-away, windows, UV filter, screen. Where the paper is narrow a name goes on two lines or three, so that the numbers stay big enough to read. Under it stands the goal (HS-03).
- FP-02: The scene is the house with its broken windows, a van and the neighbor. The same parts hang there as price tags: glass and labor and what is paid once at the van, an extra for the windows at every window. Glass and labor hangs where it is charged too: at the window at level 3 (FP-22), and at the house at level 5 (FP-40). So the player can count them.
- FP-03: Tapping an extra on the paper, or its tag in the scene, crosses it off in both places, everywhere it is charged. A stroke across it does the same: a red pen shows under the finger, and the part it goes over the most lights up, everywhere it is. What is crossed off goes pale, and its price stays readable in front of the stroke, because after a miss it is what to think about. Doing either again brings it back. How many can be crossed off at once is the round's (one at level 1). With that many off, tapping another brings the first one back. Submit is live with the full number off.
- FP-04: **What stays doesn't look as if it could go.** Glass and labor, the number of windows and a discount are plain numbers on the paper and have no chip; the tag of glass and labor has its price in plain ink. A tap or a stroke on one of them does nothing but a soft sound, and a screen reader hears that it stays. The number of windows or years has not even the sound.
- FP-05: The shop never works out what a part comes to, nor how much has to go.
- FP-06: **The extras**, and nothing else is one:

| Paid | Extras | Without it |
|------|--------|-----------|
| At every window | UV filter, double pane, tint, screen | The new glass keeps the rain out just as well |
| Once | haul-away, cleanup | The neighbor takes the old glass away, or sweeps up |
| Times the whole bill (level 4) | rush, on everything | It is done next week |
| Times what is owed, every year (level 5) | pay in 2 years, or in 3 | They pay now |
| Every year (level 5) | cleaning | They wash the windows themselves |

- FP-07: Prices are like real ones: new glass with its labor is $130 to $200 a window and under $1,000 in all, and an extra $5 to $60. A double pane is a second sheet of glass, so it is the dearest of the extras at the windows of its bill, and $20 at least. Nobody whose bill it is is a child.

## 3. What happens
The tags that were crossed off fall away and the bill adds itself up, a window at a time, on a strip at the foot of the scene: each amount lights its tag and makes a bar longer, in that amount's color, towards a flag that says "goal" where the goal is. The flag flies over the bar, to the right of its pole, or to the left where it would be over what is written at the end. The bar of glass and labor would leave no room for the rest, so it is cut short, with a break in it that says so, and everything after it is to one scale. It is added first wherever it stands on the paper. A multiplier of the whole bill makes all of the bar longer or shorter at once. At the end the strip has the total, and a tick, or by how much it is off: "$4 under", "$14 over".

| Result | What the player sees | Cesar says |
|--------|----------------------|------------|
| Right | The bill lands on the goal in gold. The windows are mended, without the extra | "Yes. That extra was charged at every window." Where it was paid once: "Yes. That extra was charged only once." The others are in §4. |
| Too much gone | The true total, and the goal under it | "Not yet. That takes off too much." |
| Too little gone | The same | "Not yet. That doesn't take off enough." |

After a miss a dashed line stands round the crossed-off part wherever it was charged, because where it was charged is what to look at.

- FP-10: **Why.** At its top the paper writes what the crossed-off part came to: `3 × 20 = 60 off`. Something paid once is only `40 off`. Two parts are `3 × 15 + 2 × 17 = 79 off`, or `3 × (25 + 15) = 120 off` where both are paid at the same windows. A multiplier of the whole bill is written in front of the rest (`1.2 × 3 × 15 = 54 off`), and rush crossed off itself is what the bill was and what it is without: `1.2 × 600 − 600 = 120 off`. At level 3 it is `15 off, any n` or `n × 15 off`.

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "Cut Wangari's bill from $655 to $595." | One extra off |
| 2 | "Cut Percy's bill from $884 to $805." | Two extras off, and two kinds of window |
| 3 | "Make any house's bill $15 less." or "Make every window $15 less." | The number of windows is a letter |
| 4 | "Cut Sofya's bill from $720 to $666." | A discount or a rush multiplies the whole bill |
| 5 | "Cut Emmett's bill from $542 to $410." | Paying later, which grows every year |

The second line is "Which one extra should come off?", or "Which two extras should come off?" where it is two. Names are the town's own people (`specs/design/world-09/growth/halflife-hollow.md` §5), all but Cesar and the boy Kiyoshi, at random.

- FP-20: **Level 1.** `450 + 40 + 3 × (35 + 20)`: glass and labor for all the windows in one number, one extra paid once, and two at each of 2 to 5 windows. Prices of extras are whole dollars from 5 to 60; glass and labor is a multiple of 10. The three extras come to three different amounts, at least $4 apart. The right one is each of the three about as often. In about half the rounds the price of an extra is within $5 of what has to go and is still not it.
- FP-21: **Level 2.** `660 + 20 + 3 × (25 + 15) + 2 × (25 + 17)`: big windows and small ones, each kind with extras of its own, five extras in all, no two with the same name. There are four or five windows in all, two or three of each kind, so that every one has room for its tags. Exactly one pair comes to what has to go, and no single extra does; nothing else is less than $4 from it. Each of the ten pairs is right about as often. Cesar: "Yes. Both were charged at each of their windows." or, with what is paid once, "Yes. One was charged once, the other at each of its windows."
- FP-22: **Level 3.** `40 + 15 + n × (150 + 25 + 15)`, with two extras paid once and two paid at each window, and the same price once inside the parentheses and once outside. Glass and labor is inside here, because it is paid for as many windows as there are. The other two prices of extras are at least $4 from it and from each other. "Make any house's bill $15 less." is the one outside: however many windows, the bill drops by the same. "Make every window $15 less." is the one inside. The result shows three houses, with 2, 5 and 9 windows, and how much less each pays. In each house the crossed-off part is marked where it was charged: at every window, or once on the roof. The goal on the paper is `$15 less, any n` or `$15 less for each window`, with "goal" and no equals sign before it, because it is not what the bill comes to. After a miss what it really saves stands there in the same words (HS-03), and the goal under it. "goal" and "you need" stand beside them in every window: the letters get smaller first. Each is asked about as often, and the price that is there twice is as often the first as the second on either side. So picking a part by its price alone is right half of the time and no more: which of the two is the question. Cesar: "Yes. It is the same for every house.", "Yes. More windows save more.", "Not yet. That saves more with more windows.", "Not yet. That saves the same for every house." or, for an extra of another price, "Not yet. That is another amount."
- FP-23: **Level 4.** `0.8 × (300 + 50 + 2 × (30 + 15))` or `1.2 × (…)`. A discount is 0.5, 0.7, 0.8 or 0.9; it is Cesar's to give and not the neighbor's to refuse, so it stays. A rush is 1.1 or 1.2, for having it done tomorrow; it is an extra too, and crossing it off leaves the whole bill as it is without it. Both are called what they are on: "rush, on everything" and "discount, on everything", on the paper and on the tag. Only on the paper of a small, low window, where its letters would be much smaller for that, is it "rush" or "discount", and the tag still has all of it. Other prices are multiples of 5, and glass and labor of 10. Exactly one extra gives the goal, nothing else is less than $4 from it, and all totals come out in whole dollars. In more than half the rounds the player who leaves the multiplier out finds another extra that looks at least as right. Cesar: "Yes. The rush was on everything." where it was the rush; else the lines of §3.
- FP-24: **Level 5.** `40 + 300 × 1.2^2 + 2 × 35`: an extra paid once, glass and labor that is paid for only after so many years, and a cleaning plan paid each year. The extras are the one paid once, paying later alone (which leaves the glass and labor) and the cleaning. Exactly one gives the goal, nothing else is less than $4 from it, and everything comes out in whole dollars. Glass and labor is $300 to $600. There are two years or three, the same number for both. What is owed is multiplied by 1.1, 1.2 or 1.3 a year for two years, and by 1.2 for three. That is what credit costs: cards in the US charged about 21% a year in 2026. The chip is `1.2^2`, "pay in 2 years", with the round's own number of years. Cesar: "Yes. What is owed grew every year." where it was paying later, "Yes. That extra was charged only once." and, for the cleaning, "Yes. That extra was charged every year." FP-10 there writes `300 × 1.2^2 − 300 = 132 off`.
- FP-25: Fixed first rounds:

| Level | The bill | From, to | Right |
|-------|----------|----------|-------|
| 1 | 450 glass and labor + 40 haul-away + 3 × (35 UV filter + 20 screen), Wangari | 655, 595 | Screen: 60 |
| 2 | 660 glass and labor + 20 cleanup + 3 × (25 UV filter + 15 screen) + 2 × (25 double pane + 17 tint), Percy | 884, 805 | Big windows' screen and small ones' tint: 45 + 34 |
| 3 | 40 haul-away + 15 cleanup + n × (150 glass and labor + 25 UV filter + 15 screen), Jagadish | $15 less on any house's bill | Cleanup |
| 4 | 1.2 rush × (450 glass and labor + 30 haul-away + 3 × (25 UV filter + 15 screen)), Sofya | 720, 666 | Screen: 1.2 × 45 = 54 |
| 5 | 40 haul-away + 300 glass and labor × 1.2^2 + 2 years × 35 cleaning, Emmett | 542, 410 | Paying later: 132 |

- FP-26: Harder as it goes (HS-14), in three steps of 72 rounds each: first nothing else is within $5 of what has to go, neither its price nor what it comes to; then something is, or at level 4 looks right without the multiplier; last there are more windows (4 or 5 where it was 2 or 3, at level 2 five in all where it was four; or up to three years) and bigger prices, with something close in about half (two thirds at level 4). What is close is always an extra, since only an extra can be picked. No rule about the bill instead of the math, such as the biggest price, the smallest, the closest to what has to go, anything but the closest, or the biggest that isn't more than what has to go, is right in more than 45 of 100 rounds of a level (HS-15). There are two exceptions: at level 3 the price that has to go is right in half, and at level 1 the cheaper of the two at the windows is right in up to 48, because there what is close and not it is mostly dearer than what is.
- FP-27: A round that was left in the middle before the bills had extras is put away, and the level goes on with a new one. The level, the stars and which levels were met stay.

## 5. Words
- FP-30: Learn how uses a school trip, never windows:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Two kinds of cost | A bus, and four children each with a ticket and a lunch | "The bus is paid once. Tickets and lunches are paid for each child." |
| 2 | Write it down | `90 + 4 × (8 + 6)` with names under it | "4 × means four of everything inside the parentheses." |
| 3 | Take a part away | The lunch gone from all four | "They bring their own lunch, so 6 goes away four times. That is 24 less, not 6." |

- FP-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | The expression with its two terms bracketed | "Parts that are added are *terms*. Parts that are multiplied are *factors*." |
| 2 | A number in front | `n × 14` and `14n` | "In 14n the 14 is a *coefficient*: how much each one adds." |
| 3 | See it as one thing | The parentheses as a box | "You can treat (8 + 6) as one number, the price of one child. That is seeing the *structure*." |

  No round has a part of 90, or 4 × (8 + 6), or a price of 14 where the number of windows is a letter (TS-35).
- FP-32: **For real?** Heading: "Do real bills hide things?"

| Picture | Heading | Words |
|---------|---------|-------|
| A ticket with a small price, and a long receipt | A small price up front | "Some sites showed a low price, then added fees at the end." |
| A ticket with one big total | Now there is a rule | "In the US, concert tickets must show the full price first." |
| A magnifying glass over one line of a bill | Extras are up to you | "Ask what each line is for, and which ones you can leave out." |

  Simpler than it is: the rule is for tickets to all live events and for short stays, and what the government charges and shipping may be left out of the price that is shown.

  Last line: "Find what is charged every time. That is where it adds up."

## 6. On the screen
- FP-40: Wide: the street on the left, the bill at the right, a little wider than in the other shops. The house shows every window up to five, in two rows where they don't fit in one; at level 2 the small ones are in the roof. The van is beside the house, or in front of it where the scene is narrow. With a long bill the expression goes on two lines, broken before a plus that is not inside the parentheses of a kind of window. At level 3 one window has the tags, others beside it are faint, and an arrow over all of them says "n windows". At level 4 a dashed line goes round the van and the house, with the tag of the discount or the rush hanging on it. At level 5 the house has as many windows as that much glass and labor is for (FP-07); glass and labor and paying later hang at it, and beside it is a shed with a ladder and a bucket, and a page of the calendar for each year of cleaning.
- FP-43: In the smallest windows, and where a low and narrow scene has five windows and one of the extras is the double pane, a tag has only its price, in its color: the paper has its name. The van and the neighbor go. On the lowest phone of all, 320 high with a notch, the bills of levels 2 and 3 take the whole paper, and what is over them, FP-10's line too, is only heard. Every extra on the paper takes a finger's 48 dp (44 on a phone 320 high), whatever the window; a tag in the scene takes the nearest finger within 22 dp, and is never the only way.
- FP-41: By keys and by ear: each extra is a button: "screen, 20 dollars at each of 3 windows, on the bill" or "crossed off" at its end. What stays is read with the job: "Glass and labor, 450 dollars, stays." The result says what was crossed off, FP-10's line, the total and the goal, or how much less each of the three houses pays.
- FP-42: Sounds: a pen stroke as something is crossed off, a flutter as the tags fall, a soft tick for each amount as the bill adds up, one longer sound where a multiplier changes all of it, a bell or a thump at the end, and a shine as the windows are mended. At level 3 a note for each house: the same three times where all pay the same less, and rising where more windows save more.

## Sources
Full prices up front: Federal Trade Commission, "Rule on Unfair or Deceptive Fees: Frequently Asked Questions". What new window glass costs with its labor, $130 and up a window: This Old House, "Window Glass Replacement Cost" (read Dec 2026). What credit costs, 21.19% a year on all card accounts in August 2026: Federal Reserve, G.19 Consumer Credit, Dec 7, 2026.
