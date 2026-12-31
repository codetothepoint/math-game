# Stall design: Culture Room (World 9, Halflife Hollow)

Status: **design accepted as a whole (owner, Dec 27, 2026)**, and built. It is the first game of World 9 (`specs/build-plan.md` W7). §9 to §11 have the rounds, the words and the views it is built from, and §12 what is still open. The owner picked a lab as the first game of World 9 to work out ("Run a lab", Dec 26) and said of the whole design "Let's definitely stick with this design". Once he had played it he found its goal unclear and its screen too full of words, and it was drawn again with him: the goal on top, the equation the biggest thing beside the graph, each number in a color of its own, and what the cells are for on a page of its own (CR-61). Of that he said "I like where we landed with the culture activity" (Dec 27). A detail he hasn't ruled on by itself is still his to change, and **(proposal)** marks what he should look at.

Teaches `w09.f.graph-exponential` (F.IF.C.7.e): graph an exponential function and read its start and its ends. The town and the keeper are `specs/design/world-09/growth/halflife-hollow.md`. How any stall plays is `specs/towns-and-stalls.md` (**TS-nn**).

Pictures, in `specs/design/world-09/growth/reference/`: `culture-room-round.png` (three marks made, and the flask where it has to be), `culture-room-results.png` (the three endings) and `culture-room-equation.png` (the equation up close).

## 1. The job
**Grow 50 million cells into 800 million by 8:00.**

The flask holds 50 million cells in every milliliter. Once they start, they double every 30 minutes. At 8:00 there have to be 800 million.

**The decision** (TS-10) is when they start: where the curve has to begin so that it passes through what is needed, on time. Just enough is a real need, because past that the food in the flask runs low.

What the cells are for, mending old walls, is on the page behind **For real?** (CR-61) and nowhere else on the screen: "An explainer providing context for why we're doing this activity is all we need" **(owner, Dec 27)**.

## 2. One round
- CR-01: **The glass.** A dark glass has a graph on it: the hours along the bottom, millions of cells per milliliter up the side. Up the side are 0, half of what is needed, and what is needed, in gold, and over them stands what they are, "million" and "cells" in two rows. On the lowest glass there is room for "million" alone, or for neither, and there the goal has it. A dashed gold line runs across from it, an upright gold one stands at 8:00, and where they meet is a gold dot. From an eighth more than is needed on up, the glass is hatched: "too many: they run out of food", or only "too many" where there is no room for more.
- CR-02: **The flask.** Under the glass is a brass rail with a notch every half hour, up to 8:00. The player slides the flask along it, or taps a notch. Where the flask stands is when its cells start, and that time is on a dark sign under it. From the flask to 8:00 the rail is filled with a red bar that says how long that is, "120 minutes before 8:00", or as much of that as fits.
- CR-03: **Marks.** Tapping the glass puts a mark there, with its number, so the player can plot the night backwards from what is needed: 800, 400, 200. Marks are notes. A dotted line joins them, and the gold dot is its last point. They can be moved or rubbed out, there can be any number of them or none, and nothing judges them. A round starts with none. While the night runs they stay, faint, so the player sees whether the curve goes through them.
- CR-04: **The equation** is on a card of its own beside the glass, and it is what the player makes true: `50 × 2^(120/30) = 800`.
  - **Each number has a color of its own**, on a chip, and has it wherever it is: what is there at the start is green (on the goal, on the flask's tag and here), the minutes before 8:00 are red (on the rail and here), the minutes to double are blue, and what is needed is gold. The red one changes as the flask moves. Every number has its name in its color beside it: "million to start", "minutes before 8:00", "minutes to double". In a small window the exponent's names go where there is no room for them, and in the lowest "million to start" too; the rail and what is known about the flask (CR-50) have them too.
  - **The exponent is a fraction in round brackets**, so that it is plain that all of it is the exponent, and "the base of the parenthesis are clearly raised above the halfway point up the "2"" **(owner, Dec 27)**. So the brackets end over the middle of the "2", by a tenth of its size at least, at every level and in every window.
  - **What is needed is right after the equals sign from the start**: "That's a given" **(owner, Dec 27)**. Until the player has it right it is an outline in dashes with "goal" beside it, and then it turns solid gold (TS-58).
  - **After a miss** what the rule comes to takes its place, in red on white, "= 200", with "you need 800" under it. After a flask that started too early the rule and the flask no longer agree, so what the flask came to is there too: "= 1,600", and under it "the food ran low: 1,280" and "you need 800". Where they don't both fit, the first gets shorter, "food ran low: 1,280" and then without the "about" of a number that is rounded, and where not even that fits only "you need 800" is left: the graph has the 1,280. When Again is pressed the goal is back.
  - How big it is written, and which names it has, is settled once for a round, by the widest rule that round can come to, so nothing on the card jumps while the flask moves or when the result comes in.
- CR-05: Everything can change until **Submit**, which is live from the start, because the flask always stands somewhere.
- CR-06: The first round is worked out as: each half hour back is half as many, so 800, 400, 200, 100, 50. That is four doublings, two hours, so they start at 6:00. Going further back, the curve comes closer and closer to zero and never arrives.

## 3. What happens
The night runs. A reading lands on the glass every half hour, up to 8:00.

| Result | First round, for example | What the player sees | Words |
|--------|--------------------------|----------------------|-------|
| **On time** | Started at 6:00: 800 | The curve ends in the gold dot and turns gold, with ×2 over each doubling. On the equation 800 turns from dashes to solid gold | "Yes. 800 million, right on time." |
| **Too late** | Started at 7:00: 200 | The curve ends under the gold line. The equation says "= 200", "you need 800" | "Not yet. Too few: they needed longer to grow." |
| **Too early** | Started at 5:30: 1,280 | Past the gold line the readings fall behind the doubling, which goes on as a dotted line. The equation says "= 1,600", "the food ran low: 1,280" | "Not yet. Too many: they had too long, and ran out of food." |

- CR-10: **How it grows.** It doubles steadily up to 800 million. From there the rate falls evenly as the food runs low, to nothing at 1,600 million: at n million it is the full rate times `(1,600 − n) / 800`. So past 800, each half hour makes `n / (1,600 − n)` four times what it was. 60 minutes make 200, 120 make 800, and 150 make 1,280 where steady doubling would make 1,600. However early the player starts, the curve stays on the glass. **(proposal, the formula)**
- CR-11: **After a miss** the player can put the same round right. The last try stays on the glass, faint, with its flask, so they can see how far to move. Only a first try at a round counts toward levels, stars and proficiency, because after a miss the glass shows how far off it was. **(proposal; the Bakery lets a repeat count, BK-141)**
- CR-12: **What it mends.** What is mended out in the world follows how well the player does and not how many rounds they play, as `specs/design/world-09/look.md` §6 has it. In the stall itself nothing shows it. **(proposal)**

**Why another round.** The player calls it, then watches the last dot come in.

## 4. Levels
| Level | What is new | What it asks |
|-------|-------------|--------------|
| 1 | Halving back from what is needed | When to start |
| 2 | The cells start at 5:00, so the time is given | How much to start with: where the curve meets the axis (CR-23). For 800 at 8:00 it is six halvings, 12.5 million |
| 3 | Nobody wrote down the doubling time | Read it off yesterday's curve first |
| 4 | Two cultures at different speeds, both due at the same time | When to start each |
| 5 | A culture that takes a while to wake up before it grows | When to start, with the wait counted in |

- CR-20: Level 1 needs only doubling and halving, so anyone who comes to World 9 can play it at once (TS-53), though the curriculum puts Savings Office and Coaster Yard before this stall. Level 2 turns on the curve's intercept and level 3 on reading a curve. Levels 4 and 5 can still be done by halving alone, and at no level does the decision turn on the curve's low end, which the skill also names. That is open (§12).
- CR-21: Every round's numbers come out exactly, in halvings. Where the answer is a time it is on a notch, and where it is an amount it is one the flask can be set to.
- CR-22: Levels, first rounds, climbing and falling are as TS-11 to TS-13, TS-28 and TS-29 say.
- CR-23: **Setting the amount (level 2).** The glass begins at 5:00, so that its upright edge is the moment they start, and the flask stands there and doesn't move. Beside the glass is a second brass rail, upright, with a notch for each amount, and each is half the one above: 100, 50, 25, 12.5, 6.25. Over it is what the amounts are, "million cells". The player slides a drop along it. The goal says when they start (CR-45). The notches are the same way apart, because on the graph itself the lowest amounts are too close together to tell apart with a finger. The flask's dot on the graph, its tag and the equation's first number follow it, and "million at 5:00" is that number's name. **(proposal)**

## 5. On the screen
Wide first (GF-30), as the picture shows it:
- **Along the top**, between the chevron and **Learn how**, is the goal on a card of its own, with Ynés's face in a ring at its left and **For real?** at its right end.
- **The glass** takes the left two thirds, with the rail under it. Beside the flask, on a small tag, is what is known about it (CR-50).
- **The equation** has the rest, with Submit under it.
- Nothing else is in the room: each thing more is one more to read that the player doesn't need.
- Upright, the glass is under the goal, and the equation and Submit are under the glass (CR-56).
- Whatever can be done by a drag can be done by taps and from a keyboard (GF-31).

## 6. Is the science true?
A stall's result has a real cause (AD-04), so this is what it rests on.
- At the San Jerónimo monastery in Granada, researchers grew the stone's own bacteria to about 820 million cells per milliliter, at the very end of full-speed growth, and put them back on crumbling stone. They left calcium carbonate, which is what limestone is, and the stone was still firmer two years later. That is where 800 million and "too many" come from, and what the page behind **For real?** says (CR-61).
- *Bacillus subtilis* is a harmless soil bacterium used in teaching labs. It doubles in about 30 minutes at 37 °C, which is where that number comes from. In one study it healed cracks in mortar by about two thirds to three quarters in four weeks, given fresh every day.
- **Simplified:** those two are joined into one culture. Cells from the cold start to double at once; the time real ones take to wake up comes in at level 5.
- What becomes of a wall after a miss is neither shown nor said, because no test of it was found.

## 7. The keeper
**Ynés** runs the Culture Room. She is named for Ynés Mexía, the Mexican American botanist who made her first collecting trip at 55. Percy works with her.

## 8. Hidden in it (AD-12)
The dishes over the door double from 1 to 16. Going backwards the curve never reaches zero: that is its end behavior, and the player sees it without being told.

## 9. Rounds and levels in full
Everything here is a **(proposal)** made for the first build, for the owner to change once he has played it.

- CR-30: **What varies.** What is needed, N, is one of 320, 400, 480, 640, 800, 960, 1,200 and 1,600 million, and it is also where full-speed growth ends (CR-10 with N for 800 and 2N for 1,600). On time is anything within an eighth of N, so 700 to 900 for 800. The flask holds N halved a whole number of times. The rail's notches are 15, 20 or 30 minutes apart, and the cells double in one, two or three of them. They are due at a different hour each time, from 6:00 to 10:00.
- CR-31: **One right answer.** One notch or one halving off is always a miss. Neither does another way of thinking get there: taking the same number off each time never lands on the right notch or amount.
- CR-32: The rail has seven to ten notches, and the last is when the cells are due. The answer is never the first notch, nor the one before the last. At level 2 the rail begins when they start, so there it is the flask's notch that is the first.
- CR-33: **Fixed first rounds** (TS-29). In all of them the cells are due at 8:00, 800 million are needed, and a notch is 30 minutes.

| Level | The round | Right |
|-------|-----------|-------|
| 1 | 50 million, doubles every 30 minutes. A hand shows the flask's first move. A teaching round: it counts toward nothing | Start at 6:00 |
| 2 | They start at 5:00. Doubles every 30 minutes | 12.5 million |
| 3 | 100 million. Yesterday's curve reads 60, 85, 120, 170 and 240, half an hour apart, so it doubles in 60 minutes | Start at 5:00 |
| 4 | A: 50 million, doubles every 30 minutes. B: 100 million, every 60 | A at 6:00, B at 5:00 |
| 5 | 50 million, doubles every 30 minutes, after 60 minutes to wake up | Start at 5:00 |

- CR-34: **Harder as it goes** within a level: more halvings (two, then three, then four), then a culture that takes two or three notches to double, then notches of 15 or 20 minutes. The round after a level's first is one of the easiest, whatever came of the first. From there each right one in a row brings the next step of these, and a miss goes back to the easiest.
- CR-35: **Level 2** (CR-23). Five amounts to choose from, each half the one above, with at least one on either side of the right one.
- CR-36: **Level 3.** Yesterday's readings are on the glass from the start, in pale blue, each with its number, joined by a thin line and called "same cells, yesterday", because that is what makes them worth reading. Those words keep off the upright gold line where they have another place. The numbers are all there, never touch each other, and stand on top of whatever the player plots, so they can be read wherever the marks are. Where there is room they also keep clear of the marks that halve back from what is needed. Where the notches are closer together than the numbers are wide, one stands higher, on a thin line of its own. They are to the nearest 5, two doublings of them (three where it doubles in one notch), none is today's amount, and they end well under what is needed. When the night runs they go faint and lose their numbers. The equation has a `?` for the minutes to double, `100 × 2^(180/?)`, until the result, which fills it in.
- CR-37: **Level 4.** Two flasks, each with its own letter, color and line pattern, on a rail each, with its own red bar. Both grow on the one glass, and the round is right when both are. The equation is about the one last touched and says so in its upper left corner, "flask A" or "flask B" on that flask's color, the dark sign under the rails is at its time and has its letter in a disc of its color, so that it is never taken for the other's, and a mark belongs to it too, in its color. When only one of the two was right, the equation is the other's after the result, and Again starts with that one. After Again the last try's curves each show what they came to, and the marks' numbers make way for those.
- CR-38: **Level 5.** What is known about the flask says how long its cells take to wake up. The curve stays level for that long and then grows, and the equation takes the wait off, in a purple of its own: `50 × 2^((180 − 60)/30)`, with "minutes to wake up" over it. A flask that starts too late to wake up before the cells are due hasn't grown at all. The rule is no rule for it, so after the night its equals sign is struck through, `50 × 2^((30 − 60)/30) ≠ 800`, and "still asleep: 50" is under it.
- CR-39: **After a miss**, Again brings the same round back with the last try faint on the glass and the flask where it was left. It counts for nothing (CR-11). A new round starts with the flask on the first notch, which is too early in every round; at level 2, with the largest amount.
- CR-40: **Marks.** A mark stands on a notch's line before the last, one to a notch for each flask, at a height that snaps to N halved a whole number of times when it is near one and to a sixteenth of N otherwise. Low down, where one halving is too close to the next for a finger, each is a fixed way further down for the finger, on past the bottom line, so 25 and 12.5 can be reached by dragging on down. A tap on the glass sets it or moves it there, a tap on the mark rubs it out, and a drag moves it. Its number is beside it, where that has a clear place (CR-47; one of yesterday's dots that the mark touches counts as the same place), and over the finger while it is held.

## 10. Words
- CR-45: **The goal** is on the card along the top, in one sentence with its numbers on their chips: "Grow 50 million cells into 800 million by 8:00." At level 2: "Reach 800 million cells by 8:00, starting at 5:00." At level 4: "Grow A and B into 800 million cells each by 8:00." Under it, smaller, is what the player has to settle, which is this stall's opening line (SH-01): **"When should they start?"** At level 2: **"How much should go in the flask?"** At level 4: **"When should each flask start?"** Unlike other stalls' it doesn't fade when the player starts, because the goal is what they look back at **(proposal)**. In the lowest windows beside a notch, where not both fit, only the goal is written and the question is said. The result takes the place of both.
- CR-46: What Ynés says after a result is a few words with the reason in them:

| Result | Words |
|--------|-------|
| On time | "Yes. 800 million, right on time." with the round's own number |
| Too late, or too little | "Not yet. Too few: they needed longer to grow." At level 2: "Not yet. Too few: there had to be more to start with." |
| Too early, or too much | "Not yet. Too many: they had too long, and ran out of food." At level 2: "Not yet. Too many: there were too many to start with." |
| Level 4, both on time | "Yes. Both are ready, right on time." |
| Level 4, B late or early | "Not yet. A is ready. B needed longer to grow." "Not yet. A is ready. B had too long, and ran out of food." |
| Level 4, A late or early | "Not yet. B is ready. A needed longer to grow." "Not yet. B is ready. A had too long, and ran out of food." |
| Level 4, both the same way | "Not yet. Both needed longer to grow." "Not yet. Both had too long, and ran out of food." |
| Level 4, one each way | "Not yet. A needed longer to grow, and B had too long." "Not yet. A had too long, and B needed longer to grow." |

- CR-47: **Why.** Every reading that is a whole number of doublings from the start shows its number, up to what is needed, and the last one shows it whatever it is. When it is right, arcs marked ×2 run over the curve from the start to the gold dot, or only the ×2 beside it where the notches are too close together for arcs: always at the last doubling, and at the ones before it as far as the curve is high enough over the bottom line. So at least one ×2 shows in every window. At level 4 the numbers, in each curve's color, do this without arcs. Of what the two came to, the higher number is always the upper one, each in its curve's color, and a number that both came to is written once, in white. The equation has what the rule comes to (CR-04). A number that doesn't come out in two decimals is written to the nearest 10, or to the nearest 1 under 100, and the equation has ≈ before it in place of =. A number never lies on another or on the gold dot, nor at level 4 on a curve, and none is ever nearer another dot than its own. One at the upright edge that would be stands on that edge's line, over its dot. One that has no clear place is left out, never put somewhere else. What a flask came to is never left out: where another dot is as near, a thin line joins it to its own. A miss never shows where the flask should have gone.
- CR-48: **Learn how** uses a spot of mold on bread:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Twice as much | A spot of 3 squares, then 6, 12 and 24, an hour apart, on a small graph | "This mold doubles every hour: 3, 6, 12, 24. Each step is bigger than the last." |
| 2 | Go backward | The same graph from the right, each value half the last | "To go back an hour, take half. Before 24 there were 12, and before 12 there were 6." |
| 3 | Count the halvings | Arrows from 24 back to 3, numbered 1, 2, 3 | "From 24 back to 3 is three halvings. So it takes three hours." |
| 4 | Read it off a curve | A curve through 14, 20, 28 and 40, with 20 and 40 marked | "Find a number and its double. 20 to 40 takes two hours, so it doubles every two hours." |

- CR-49: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Its name | The curve, `3 × 2^t` | "This is *exponential* *growth*. Every step multiplies by the same number." |
| 2 | Where it starts | The point on the upright axis | "Where the curve meets the upright axis is the *y-intercept*. It is how much there was at the start: 3." |
| 3 | The low end | The curve going left, close to the axis | "Go back and it halves and halves, but it never gets to zero. The line it comes close to is an *asymptote*." |

  No round has a culture of 3, 14, 24 or 28 million, or notches an hour apart (TS-35).

- CR-50: **What is known about the flask.** In every window, at every level, the player can read how much the flask holds and how fast it doubles, and, where it matters, how long it takes to wake up: "50 million to start", "doubles every 30 min". At level 2 it is "100 million at 5:00", at level 3 "doubles every ? min" until the result, and at level 5 "50 million to start", "wakes up in 60 min", "then doubles every 30 min". It is on a tag beside the flask that goes along with it, never over the numbers up the side. Where the glass has no room for that, it is in one or two rows under the times. At level 4 each flask has its own, with its letter, or in the lowest windows only the one last touched. The tags go when the night begins, and the equation has what they said.

## 11. How it lies in the window, and who can play it
- CR-55: **Wide** is §5. The glass is the last thing to get smaller. With less room the names round the exponent go first (CR-04), and **For real?** goes beside Learn how, or under it.
- CR-56: **Square and upright:** Learn how and **For real?** along the top, then the goal over the whole width, the glass with its rail under it, and the equation in one row. Submit is beside the equation where both fit, and else under it.
- CR-57: Everything the player reads is at least 14 dp tall, and no words touch others, in any window down to 320 by 568. The words on the hatching make way for whatever needs its place: a number, a mark or its line, the night's curve from the moment the night begins, and the last try's. Everything they take hold of is at least 44 dp across, a mark's reach included.
- CR-58: **By keys and by ear.** The flask is a slider: left and right go to the next notch, and it says its time and how long it grows ("6:30, 90 minutes to grow"), and at level 5 how long it is warm first ("5:00, 180 minutes warm, 120 minutes to grow"). At level 2 up and down change the amount. Each notch's mark is a slider too, that up and down change, Page Up and Page Down by halvings, and Delete rubs out. Pressing one does something as well, for a screen reader that can only press: the flask goes a notch earlier, the amount to the next one down, and a mark is halved, until after the lowest it is gone. The result is read out with what came of it when the cells were due, before the words of CR-46: "At 8:00 there were 800 million." At level 3 the minutes that nobody had written down (CR-36) come before that, "It doubled every 60 minutes."
- CR-59: **Sounds** are the ones the shops share: a tick as the flask passes a notch, a soft note for each reading as it lands, higher as the curve climbs, and the shared sounds for right and not yet. A mark is a touch of chalk.
- CR-60: **Saved**, as in the other shops: the level and how the player stands in it, and the round under way with its flasks, marks and last try. In Explore, nothing.
- CR-61: **For real?** (TS-57) opens a page about what this is for in the real world. "This use of cells to repair cracks will definitely need some context. It's really cool! And we should definitely keep it, but the reason is very obscure." **(owner, Dec 27)** Its heading is "Can bacteria really fix a wall?", and it has three pictures with a few words each, and a line that ties it to the round:

| Drawn | Heading | Words |
|-------|---------|-------|
| An old wall in the rain with a crack down it | Old stone wears away | "Rain and salt loosen it until it cracks and crumbles." |
| Cells, most of them in a crust of limestone | Some bacteria make stone | "They leave limestone behind, which binds the wall together." |
| The cloister of a monastery | It worked in Spain | "A monastery in Granada was still firm two years later." |

  Under them: "They grew about 820 million cells in each mL. That is why you need about 800." In a round that needs another number the second half is "This time you need 480.", because only 800 is close to what they really had **(proposal)**.

## 12. What is still open
- Someone who does this work should look at the page of CR-61 and at §6.
- A level whose decision is the curve's low end (CR-20).
- What it mends in the world (CR-12): nothing outside the stall changes yet.
- World 9's stalls may share rules as Octus Valley's do (`w04-octus-shops.md`); none are written. The frame round this stall is that one's (SH-01 to SH-33), apart from what this file says.

## Sources
- *B. subtilis*, doubling time and safety: iGEM Bonn 2016, "How to Bacillus subtilis".
- Healing cracks in mortar with *B. subtilis*: PubMed Central, PMC10185526 (the culture was thinned to 10⁸ per milliliter).
- San Jerónimo, Granada: Jroundi and others, *Nature Communications*, 2017 (PMC5561188).
