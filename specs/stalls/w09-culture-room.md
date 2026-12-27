# Stall design: Culture Room (World 9, Halflife Hollow)

Status: **design v1, accepted as a whole (owner, Dec 27, 2026)**. It is the first game of World 9 to be built (`specs/build-plan.md` W7). §9 to §11 have the rounds, the words and the views it is built from, and §12 what is still open. The owner picked a lab as the first game of World 9 to work out ("Run a lab", Dec 26), saw it in the middle of a round and at its three endings, and said of the whole design "Let's definitely stick with this design". A detail he hasn't ruled on by itself is still his to change, and **(proposal)** marks what he should look at again before it is built.

Teaches `w09.f.graph-exponential` (F.IF.C.7.e): graph an exponential function and read its start and its ends. The town and the keeper are `specs/design/world-09/growth/halflife-hollow.md`. How any stall plays is `specs/towns-and-stalls.md` (**TS-nn**).

Pictures, in `specs/design/world-09/growth/reference/`: `culture-room-round.png` (two marks made, the flask still in the wrong place) and `culture-room-results.png` (the three endings).

## 1. The job
**Have the culture ready when the stone crew arrives.**

The lab grows bacteria that make limestone and seal cracks in old walls. The crew comes at 8:00 and needs 800 million cells in every milliliter. The flask holds 50 million, asleep in the cold. Once it is warm, it doubles every 30 minutes.

**The decision** (TS-10) is when to switch on the warm shaker: where the curve has to start so that it passes through what is needed, on time. Just enough is a real need, because past that the food in the flask runs low.

## 2. One round
- CR-01: **The glass.** A glass wall has a graph on it: the night's hours along the bottom, millions of cells per milliliter up the side. A gold bracket stands at 8:00, from 700 to 900, with a gold dot at the 800 that the order asks for. Above 900 the glass is hatched: "food runs low up here".
- CR-02: **The flask.** Under the glass is a brass rail with a notch every half hour. The player slides the flask along it, or taps a notch. Where the flask stands is when the shaker switches on, and the shaker's clock shows that time. So does a small sign under the flask, and while a finger holds the flask, a sign at the top of its line on the graph.
- CR-03: **Marks.** Tapping the glass puts a mark there, with its number, so the player can plot the night backwards from the bracket: 800, 400, 200. Marks are notes. A dotted line joins them, and the bracket's dot is its last point. They can be moved or rubbed out, there can be any number of them or none, and nothing judges them. While the night runs they stay, faint, so the player sees whether the curve goes through them.
- CR-04: **The writing.** The lab book writes the rule as it stands while the flask moves: `50 × 2^(60/30)`, written as people write it, with the fraction raised. "Minutes growing" is in the player's ink and "minutes to double" in the book's, and the book says so beside the rule where the page has room. Whether it has, and how big the rule is written, is settled once for a round, by the widest rule that round can come to, so nothing on the page jumps while the flask moves or when the result comes in. What it comes to at 8:00 is left blank, since that is the player's to work out. After a flask that started too early it says both what the rule comes to and what the flask came to, because past the bracket they are no longer the same: "= 1,600", and beside it "food ran low: 1,280".
- CR-05: Everything can change until **Submit**, which is live from the start, because the flask always stands somewhere.
- CR-06: The first round is worked out as: each half hour back is half as many, so 800, 400, 200, 100, 50. That is four doublings, two hours, so the shaker starts at 6:00. Going further back, the curve comes closer and closer to zero and never arrives.

## 3. What happens
The night runs. A reading lands on the glass every half hour, up to 8:00. Then the crew uses whatever is in the flask.

| Result | First round, for example | What the player sees | Words |
|--------|--------------------------|----------------------|-------|
| **On time** | Started at 6:00: 800 | The last reading lands in the bracket. The crack fills with new stone, tinted gold | "Yes. Ready on time, and the crack is sealed." |
| **Too late** | Started at 7:00: 200 | A thin culture, a few cells under the lens. The crack stays open **(proposal**, §6**)** | "Not yet. Too thin: it needed longer to grow." |
| **Too early** | Started at 5:30: 1,280 | Past the bracket the readings fall behind the doubling, which goes on as a dotted line. The crack seals in patches **(proposal**, §6**)** | "Not yet. Overgrown: it had too long, and the food ran short." |

- CR-10: **How it grows.** It doubles steadily up to 800 million. From there the rate falls evenly as the food runs low, to nothing at 1,600 million: at n million it is the full rate times `(1,600 − n) / 800`. So past 800, each half hour makes `n / (1,600 − n)` four times what it was. 60 minutes make 200, 120 make 800, and 150 make 1,280 where steady doubling would make 1,600. However early the player starts, the curve stays on the glass. **(proposal, the formula)**
- CR-11: **After a miss** the player can put the same round right. The last try stays on the glass, faint, with its flask, so they can see how far to move. Only a first try at a round counts toward levels, stars and proficiency, because after a miss the glass shows how far off it was. **(proposal; the Bakery lets a repeat count, BK-141)**
- CR-12: **What it mends.** A culture that works seals the crack in its own round. What is mended out in the world follows how well the player does and not how many rounds they play, as `specs/design/world-09/look.md` §6 has it. **(proposal)**

**Why another round.** The player calls it, then watches the last dot come in.

## 4. Levels
| Level | What is new | What it asks |
|-------|-------------|--------------|
| 1 | Halving back from what is needed | When to start |
| 2 | The shaker is only free from 5:00, so the time is given | How much to start with: where the curve meets the axis (CR-23). For 800 at 8:00 it is six halvings, 12.5 million |
| 3 | Nobody wrote down the doubling time | Read it off yesterday's curve first |
| 4 | Two cultures at different speeds, both due at the same time | When to start each |
| 5 | A culture that takes a while to wake up before it grows | When to start, with the wait counted in |

- CR-20: Level 1 needs only doubling and halving, so anyone who comes to World 9 can play it at once (TS-53), though the curriculum puts Savings Office and Coaster Yard before this stall. Level 2 turns on the curve's intercept and level 3 on reading a curve. Levels 4 and 5 can still be done by halving alone, and at no level does the decision turn on the curve's low end, which the skill also names. That is open (§12).
- CR-21: Every round's numbers come out exactly, in halvings. Where the answer is a time it is on a notch, and where it is an amount it is one the flask can be set to.
- CR-22: Levels, first rounds, climbing and falling are as TS-11 to TS-13, TS-28 and TS-29 say.
- CR-23: **Setting the amount (level 2).** The glass begins at 5:00, so that its upright edge is the moment the shaker starts, and the flask stands there and doesn't move. Beside the glass is a second brass rail, upright, with a notch for each amount, and each is half the one above: 100, 50, 25, 12.5, 6.25. The player slides a drop along it. When the shaker is free is written on the flask's label (CR-50). The notches are the same way apart, because on the graph itself the lowest amounts are too close together to tell apart with a finger. The flask's dot on the graph and the lab book's first number follow it. **(proposal)**

## 5. On the screen
Wide first (GF-30), as the picture shows it:
- The glass takes the left two thirds, with the rail under it. To its right are an arched window with dawn over the Hollow, the order pinned to the wall, Ynés behind the bench, and the shaker with its clock.
- Along the bench: the lens with what the flask holds now and how fast it doubles, the lab book, the cracked stone, and Submit at the right end.
- A cell under the lens stands for what the flask holds at the start, which is 50 million in the first round, so 50, 200 and 800 can be compared by eye. At level 2 it stands for the smallest amount the flask can be set to.
- Upright, the glass is on top and the book and Submit are under it (CR-56).
- Whatever can be done by a drag can be done by taps and from a keyboard (GF-31).

## 6. Is the science true?
A stall's result has a real cause (AD-04), so this is what it rests on.
- *Bacillus subtilis* is a harmless soil bacterium used in teaching labs. It doubles in about 30 minutes at 37 °C. In one study it healed cracks in mortar by about two thirds to three quarters in four weeks, given fresh every day in a culture of about 100 million cells per milliliter with food added.
- At the San Jerónimo monastery in Granada, researchers grew the stone's own bacteria to about 820 million cells per milliliter, at the very end of full-speed growth, and put them back on crumbling stone. It was still firmer two years later. That is where 800 million and "not overgrown" come from.
- **Simplified:** those two are joined into one culture, and weeks of healing are shown at once. A culture from the cold starts to double at once; the time a real one takes to wake up comes in at level 5.
- **Two guesses (proposal):** that a thin culture leaves the crack open, and that one past its best seals in patches. No test of either was found, and the mortar study used a thinner culture than this stall's "too thin", over and over. Someone who does this work should be asked, and the endings changed if they say otherwise.

## 7. The keeper
**Ynés** runs the Culture Room. She is named for Ynés Mexía, the Mexican American botanist who made her first collecting trip at 55. Percy works with her.

## 8. Hidden in it (AD-12)
The dishes over the door double from 1 to 16. Going backwards the curve never reaches zero: that is its end behavior, and the player sees it without being told.

## 9. Rounds and levels in full
Everything here is a **(proposal)** made for the first build, for the owner to change once he has played it.

- CR-30: **What varies.** What the order needs, N, is one of 320, 400, 480, 640, 800, 960, 1,200 and 1,600 million, and it is also where full-speed growth ends (CR-10 with N for 800 and 2N for 1,600). The bracket is an eighth of N either way, so 700 to 900 for 800. The flask holds N halved a whole number of times. The rail's notches are 15, 20 or 30 minutes apart, and a culture doubles in one, two or three of them. The crew comes at a different hour each morning, from 6:00 to 10:00.
- CR-31: **One right answer.** One notch or one halving off always misses the bracket. Neither does another way of thinking get there: taking the same number off each time never lands on the right notch or amount.
- CR-32: The rail has nine to eleven notches, the crew's time second or third from its right end. The answer is never on its first notch, nor on the last before the crew. At level 2 the rail begins when the shaker is free, so there it is the flask's notch that is the first.
- CR-33: **Fixed first rounds** (TS-29). In all of them the crew comes at 8:00, the order is for 800 million, and a notch is 30 minutes.

| Level | The round | Right |
|-------|-----------|-------|
| 1 | 50 million, doubles every 30 minutes. Two marks are already made, 400 at 7:30 and 200 at 7:00, and a hand shows the flask's first move. A teaching round: it counts toward nothing | Start at 6:00 |
| 2 | The shaker is free from 5:00. Doubles every 30 minutes | 12.5 million |
| 3 | 100 million. Yesterday's curve reads 60, 85, 120, 170 and 240, half an hour apart, so it doubles in 60 minutes | Start at 5:00 |
| 4 | A: 50 million, doubles every 30 minutes. B: 100 million, every 60 | A at 6:00, B at 5:00 |
| 5 | 50 million, doubles every 30 minutes, after 60 minutes to wake up | Start at 5:00 |

- CR-34: **Harder as it goes** within a level: more halvings (two, then three, then four), then a culture that takes two or three notches to double, then notches of 15 or 20 minutes. The round after a level's first is one of the easiest, whatever came of the first. From there each right one in a row brings the next step of these, and a miss goes back to the easiest.
- CR-35: **Level 2** (CR-23). Five amounts to choose from, each half the one above, with at least one on either side of the right one.
- CR-36: **Level 3.** Yesterday's readings are on the glass from the start, in pale blue, each with its number, joined by a thin line and called "Yesterday". The numbers are all there, never touch each other, and stand on top of whatever the player plots, so they can be read wherever the marks are. Where there is room they also keep clear of the marks that halve back from the bracket. Where the notches are closer together than the numbers are wide, one stands higher, on a thin line of its own. They are to the nearest 5, two doublings of them (three where it doubles in one notch), none is today's amount, and they end below the bracket. When the night runs they go faint and lose their numbers. The book writes the rule with a `?` for the minutes to double, `100 × 2^(180/?)`, until the result, which fills it in.
- CR-37: **Level 4.** Two flasks, each with its own letter, color and line pattern, on a rail each, with its time beside it. Both grow on the one glass, and each has a crack of its own with its own tick. The round is right when both are. The book, the lens and the shaker's clock are about the one last touched, and a mark belongs to it too, in its color. When only one of the two was right, the book writes the other's rule after the result, and Again starts with that one. After Again the last try's curves each show what they came to, and the marks' numbers make way for those.
- CR-38: **Level 5.** The flask's label says how long it takes to wake up. The curve stays level for that long and then grows, and the book takes the wait off: `50 × 2^((180 − 60)/30)`. The 180 is then "minutes warm", since it grows for only 120 of them. A flask that starts too late to wake up before the crew comes hasn't grown at all, so until the notch where it has woken the book writes `50 × 2^(0/30)`, with "minutes growing" beside it. So what the book writes is true wherever the flask stands.
- CR-39: **After a miss**, Again brings the same round back with the last try faint on the glass and the flask where it was left. It counts for nothing (CR-11). A new round starts with the flask at the crew's time, where nothing has grown yet; at level 2, with the largest amount.
- CR-40: **Marks.** A mark stands on a notch's line before the crew's, one to a notch for each flask, at a height that snaps to N halved a whole number of times when it is near one and to a sixteenth of N otherwise. Low down, where one halving is too close to the next for a finger, each is a fixed way further down for the finger, on past the bottom line, so 25 and 12.5 can be reached by dragging on down. A tap on the glass sets it or moves it there, a tap on the mark rubs it out, and a drag moves it. Its number is beside it, where that has a clear place (CR-47; one of yesterday's dots that the mark touches counts as the same place), and over the finger while it is held.

## 10. Words
- CR-45: Opening line: **"When should this flask start to grow?"** At level 2: **"How much should go in the flask?"** At level 4: **"When should each flask start to grow?"** It is up until the player starts.
- CR-46: What Ynés says after a result is a few words with the reason in them:

| Result | Words |
|--------|-------|
| On time | "Yes. Ready on time, and the crack is sealed." |
| Too late, or too little | "Not yet. Too thin: it needed longer to grow." At level 2: "Not yet. Too thin: it needed more to start with." |
| Too early, or too much | "Not yet. Overgrown: it had too long, and the food ran short." At level 2: "Not yet. Overgrown: it had too much to start with." |
| Level 4, both on time | "Yes. Both are ready on time, and the cracks are sealed." |
| Level 4, B late or early | "Not yet. A is ready. B needed longer to grow." "Not yet. A is ready. B had too long, and its food ran short." |
| Level 4, A late or early | "Not yet. B is ready. A needed longer to grow." "Not yet. B is ready. A had too long, and its food ran short." |
| Level 4, both the same way | "Not yet. Both needed longer to grow." "Not yet. Both had too long, and their food ran short." |
| Level 4, one each way | "Not yet. A needed longer to grow, and B had too long." "Not yet. A had too long, and B needed longer to grow." |

- CR-47: **Why.** Every reading that is a whole number of doublings from the start shows its number, up to the bracket, and the last one shows it whatever it is. When it is right, arcs marked ×2 run over the curve from the start to the bracket, or only the ×2 beside it where the notches are too close together for arcs: always at the last doubling, and at the ones before it as far as the curve is high enough over the bottom line. So at least one ×2 shows in every window. At level 4 the numbers, in each curve's color, do this without arcs. Of what the two came to, the higher number is always the upper one, each in its curve's color, and a number that both came to is written once, in white. The book fills in what the rule comes to (CR-04). A number that doesn't come out in two decimals is written to the nearest 10, or to the nearest 1 under 100, and the book writes ≈ before it. A number never lies on another or on the bracket, nor at level 4 on a curve, and none is ever nearer another dot than its own. One at the upright edge that would be stands on that edge's line, over its dot. One that has no clear place is left out, never put somewhere else. What a flask came to is never left out: where another dot is as near, a thin line joins it to its own. A miss never shows where the flask should have gone.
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

- CR-50: **What is known about the flask.** The order says what it "needs", "needs 800 million per mL", and what is written about the flask says that it is the flask's, so the two amounts can't be taken for each other. In every window, at every level, the player can read how much the flask holds and how fast it doubles, and, where it matters, how long it takes to wake up or when the shaker is free:

| Level | On the flask's label | In two lines on the order, where there is no room for a label |
|-------|----------------------|------------------------|
| 1 | "The flask, asleep: 50 million per mL. Once warm, doubles every 30 minutes" | "The flask: 50 million per mL", "doubles every 30 min" |
| 2 | "Shaker free from 5:00. In the flask: 100 million", and the same | "Shaker free from 5:00", "The flask: 100 million, doubles in 30 min" |
| 3 | As level 1, "every ? minutes" until the result | The same, "every ? min" until the result |
| 4 | To each flask, by its letter: "50 million per mL, doubles every 30 min" | To each flask: "50 million, doubles in 30 min" |
| 5 | "In the flask: 50 million. Wakes up in 60 min, then doubles every 30" | "The flask: 50 million, wakes up in 60 min,", "then doubles every 30 min" |

  Once the night has begun, the label says "Started with" in place of "The flask, asleep" and "In the flask", for it isn't asleep any more and there is more in it. A low label has "In the flask: 50 million" for its first line at every level but 4, under level 2's "Shaker free from 5:00". In the narrowest windows the order's card leaves out "The flask:" at levels 2 and 5, and says "Crew at" for "Stone crew at".

## 11. How it lies in the window, and who can play it
- CR-55: **Wide** is §5. The glass is the last thing to get smaller. In a low window the dawn and the lens go first. Under 800 dp across the bench has no room for the flask's label either: then the shaker goes too, and what the label says is on the order (CR-50), whose lines the glass gives a little of its width for.
- CR-56: **Square and upright:** the glass over the whole width with the rail under it, then the order and the book, then Ynés, the stone and Submit. The flask's label is a card beside the order where both fit. The lens makes way for it, and where even so there is no room, the label's lines are on the order. The lens and the shaker go in only where there is room to spare.
- CR-57: Everything the player reads is at least 14 dp tall, and no words touch others, in any window down to 320 by 568. "Food runs low up here" makes way for whatever needs its place: a number, a mark or its line, the night's curve from the moment the night begins, and the last try's. Everything they take hold of is at least 44 dp across, a mark's reach included.
- CR-58: **By keys and by ear.** The flask is a slider: left and right go to the next notch, and it says its time and how long it grows ("6:30, 90 minutes to grow"), and at level 5 how long it is warm first ("5:00, 180 minutes warm, 120 minutes to grow"). At level 2 up and down change the amount. Each notch's mark is a slider too, that up and down change, Page Up and Page Down by halvings, and Delete rubs out. Pressing one does something as well, for a screen reader that can only press: the flask goes a notch earlier, the amount to the next one down, and a mark is halved, until after the lowest it is gone. The result is read out with what came of it at the crew's time, before the words of CR-46.
- CR-59: **Sounds** are the ones the shops share: a tick as the flask passes a notch, a soft note for each reading as it lands, higher as the curve climbs, and the shared sounds for right and not yet. A mark is a touch of chalk.
- CR-60: **Saved**, as in the other shops: the level and how the player stands in it, and the round under way with its flasks, marks and last try. In Explore, nothing.

## 12. What is still open
- Someone who does this work should look at the two guesses in §6.
- A level whose decision is the curve's low end (CR-20).
- What it mends in the world (CR-12): nothing outside the stall changes yet.
- World 9's stalls may share rules as Octus Valley's do (`w04-octus-shops.md`); none are written. The frame round this stall is that one's (SH-01 to SH-33), apart from what this file says.

## Sources
- *B. subtilis*, doubling time and safety: iGEM Bonn 2016, "How to Bacillus subtilis".
- Healing cracks in mortar with *B. subtilis*: PubMed Central, PMC10185526 (the culture was thinned to 10⁸ per milliliter).
- San Jerónimo, Granada: Jroundi and others, *Nature Communications*, 2017 (PMC5561188).
