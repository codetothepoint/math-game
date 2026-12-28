# Stall build spec: Timber Lab (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.exponential-forms` (F.IF.C.8.b). What it shares with the town's other shops, its calculator among it, is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/timber-lab-*.png`.

## 1. The job
Emmett tests sprays that keep mold off wood. Four boards have mold, and each got a different spray. **Line them up by how much mold they'll have on a day to come.**

**The decision** (TS-10) is what a rule does over time: whether it grows or fades, by what share each day, and from how much. Today's boards mislead, and so does the multiplier by itself.

## 2. One round
- TL-01: Each board shows today's mold, one spot for each in the count and none of them behind its "today" tag. The spots of a round's boards are all one size, so that more mold looks like more. Mold grows by new spots coming up and fades by some of them going; the others stay where they are. Under it is its rule: `320 × 0.5^3`, the start in teal, the multiplier in coral, the days in blue.
- TL-02: Over the boards is a shelf with four places, from "least mold" to "most mold". The player drags a board to a place, or taps the board and then the place, and where it can go is outlined in gold. Dropped on a place that is taken, the two boards change places. A board can go back down, to where it lay. Dropped near a place it goes there, and let go nowhere it goes back to where it was. A second finger puts it back too.
- TL-03: Submit is live with all four on the shelf. The calculator (HS-20) can be opened at any time. It opens clear of the big buttons, and Submit closes it.

## 3. What happens
The days go by, and on every board the mold grows or fades to its count on that day, which then stands with it on a card of its own. Then the counts are held up to each other from the left, with a < or a > between each two.

| Result | What the player sees | Emmett says |
|--------|----------------------|-------------|
| Right | The counts climb from left to right, and the cards turn gold | "Yes. Least to most, all the way along." Where the one worst board today ends up first: "Yes. The worst board today ends up cleanest." (never at level 5, where all are the same today) |
| Two neighbors the wrong way round | The two are marked in red, with their counts, and two arrows between them | "Not yet. Two boards should trade places." |
| Anything else | Every board that is less than the one before it is marked in red, with a > before it | "Not yet. Some counts go down along the shelf." |

- TL-10: **Why.** Under each count stands what its rule does in words: "loses 50% a day", "doubles every day".

## 4. Levels
| Level | What is new |
|-------|-------------|
| 1 | Four rules, two to four days ahead |
| 2 | Some rules in words: "loses 10% a day" beside `× 1.2` |
| 3 | Further ahead, where a small daily share has time to matter |
| 4 | Different clocks: halves every 3 days, doubles every 6 |
| 5 | The same rule in disguise: `1.1^(2 × days)` against `1.2^days` |

The banner's first line is "Line them up by mold on day 3." with the round's own day on a blue chip, and the second line "Least first. The pictures show today."

- TL-20: **In every round** the order asked for is neither the order of today's boards nor its reverse, nor the order of the multipliers. The boards don't lie in the right order under the shelf either. The counts on that day are at least a tenth and a whole spot apart, each from the next, except at level 5. At most 400 spots on a board at any time, and at least 3.
- TL-20a: **No giveaway** (HS-15). At levels 1 to 4 the board with the most today, and the one with the least, each end up in any one place in less than 45% of the rounds, and the biggest multiplier in less than half. Each of these ways to line them up works in less than 40% of a level's rounds: by one day's count, by adding the same number of spots every time, those that fade first and then by today's count, the share taken for the multiplier. At levels 1 to 4 at least one board grows and one fades.
- TL-20b: **No day is asked for so often that it can be counted on**, although most boards that can be made fit only the nearest. At levels 1 and 2 the three days come up about as often as each other, each in 30% to 37% of the rounds. At level 5 each of the five is asked for in at least one round of twelve and none in more than three of ten, the near ones more often than the far. At level 4 each of the seven days on which clocks come round together has at least one round of twelve, and none more than one of five. At level 3 all thirteen days from 8 to 20 come up, some much more often than others, and none in more than one round of five.
- TL-21: Level 1: multipliers 0.5, 0.8, 0.9, 1.1, 1.2, 1.5, 2 and 3, two to four days.
- TL-22: Level 2: two of the four rules are in words, on the same label, and no chip says the multiplier: 200 on its chip, and "loses 10% a day". In about a third of the rounds a tenth is left on one ("loses 90% a day") while another loses a tenth; those are always for day 2, since after that nothing is left to see. No board says "gains 50%", which the lesson works out. The days and the other multipliers are level 1's.
- TL-23: Level 3: 8 to 20 days, multipliers from 0.9 to 1.15.
- TL-24: Level 4: the rule in words with its power under it, `240 × 0.5^(12/3)`: "halves every 3 days". The day is one at which every exponent is whole. In about a third of the rounds one board is an old beam: dots of carbon-14 in place of mold, the one rare kind of carbon that fades: it halves every 5,730 years, so it hardly changes at all. To a screen reader they are "dots of rare carbon", and nowhere is it said of carbon itself that it halves. Its power is written `0.5^(12 days / 5,730 years)` where its label has room for it, and else its words say it all. Its tag says "old beam". Carbon isn't mold, so in these rounds the banner is "Line them up by spots on day 12.", the second line "Fewest first. The pictures show today.", and the shelf goes from "fewest spots" to "most spots".
- TL-25: Level 5: all four start with the same count, so only the rules differ. Each is one of `b^days`, `b^(2 × days)` ("twice a day") and `b^(days/2)` ("every 2 days"), and at least one of them looks as if it did less than it does: its multiplier is nearer to 1 than another's that grows (or fades) as it does, and yet it does more. All four may grow, or all fade. The day is an even one, from 2 to 10. On the day asked for they are at least 2 spots and a hundredth apart.
- TL-26: Fixed first rounds, the boards as they lie from the left:

| Level | The boards | Day | From least to most |
|-------|------------|-----|--------------------|
| 1 | 200 × 0.9, 10 × 2, 320 × 0.5, 120 × 1.2 | 3 | 40, 80, 146, 207 |
| 2 | 300 loses 50% a day, 35 × 2, 200 loses 10% a day, 80 × 1.2 | 2 | 75, 115, 140, 162 |
| 3 | 40 × 1.1, 120 × 0.95, 160 × 0.9, 90 × 1.05 | 10 | 56, 72, 104, 147 |
| 4 | 320 halves every 3 days, 20 doubles every 6, 120 halves every 12, 90 of rare carbon | 12 | 20, 60, 80, 90 |
| 5 | 100 each: 1.1 twice a day, 0.9 twice a day, 1.2 a day, 0.8 a day | 4 | 41, 43, 207, 214 |

- TL-27: A count that isn't whole is shown to the nearest spot.
- TL-28: Harder as it goes: first the counts end up far apart, then closer. The closest two are at least 40% apart, then 22% to 40%, then 10% to 22%; at level 5 at least 16%, then 6% to 16%, then 1% to 6%.

## 5. Words
- TL-30: Learn how uses bubbles in a glass and frogs in a pond, never mold:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | More than 1 grows | 20 frogs, then 30, then 45 | "Times 1.5 each day: 20, 30, 45. More than 1 makes it grow." |
| 2 | Less than 1 fades | 80 bubbles, then 60, then 45 | "Times 0.75 each day: 80, 60, 45. A quarter pops, so three quarters are left." |
| 3 | From words to a number | A bar with a quarter gone, 1 − 0.25 = 0.75, and one with a half more, 1 + 0.5 = 1.5 | "Loses 25% means times 0.75. Gains 50% means times 1.5." |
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
| A beam, and a clock with years on it | Old wood keeps time | "One rare kind of carbon in wood halves every 5,730 years. That tells its age." |

  Last line: "Real mold isn't this neat. But the best spray still wins over time."

## 6. On the screen
- TL-40: Wide: the shelf over the whole width, the boards not yet placed under it, the calculator and Submit at the right. The counts take the place of all of those, on the shelf itself, with Again and Next under them. In a low window the buttons have a column of their own at the right, from top to bottom, so that the calculator has room beside it. The unfolded phone: the shelf, the boards, and one row of buttons. Upright: the shelf stands, with the 1st place on top and the 4th at its foot, the boards lie beside it, and each count comes up beside its board, where they lay.
- TL-41: A board is only as big as it must be for its spots to be told apart, and its rule at least 14 dp, or 13 on the narrowest boards. A label says all it can in the room it has: words and power; or, where there is too little, the one of the two that says it all. A small board has no "today" tag, since the banner says so. Where a count's card has room, a bar shows it as well.
- TL-44: **Beside the open calculator every board's rule can be read**, in every window but the lowest phone on its side with a notch (568 by 320), where it lies over the boards and is dragged or put away. The boards glide out of its way, and their wood shrinks or goes. Where there is room for the shelf as well, from 800 by 360 and 400 by 860 up less what a notch takes, everything is still played with beside it; in a wide window the shelf stands then, as it does upright. Where there isn't (375 by 667, 667 by 375 and the like), only the four boards are there, each with its place if it has one and there is room to say so, and taking a board up puts the calculator away. What was typed stays in it. A label with too little room for all of a rule has its power there and not its words, because that is what is typed, in letters of at least 12 dp. In the very smallest windows the calculator itself gives a little of its width or its height.
- TL-42: By keys and by ear: each board is a button that says its count, its rule and where it is; pressing it takes it up, and pressing a place puts it there. The result reads every count from left to right.
- TL-43: Sounds: a wooden tap as a board is set down, a rattle where two trade; a tick for every day and a soft pop now and then as mold grows; notes that rise as the counts do, a thump for one that goes down, and a bell for a right one.

## Sources
Mold tests on boards: US Forest Service, Treesearch 22101. Carbon-14: University of Chicago News, "What is carbon-14 dating?".
