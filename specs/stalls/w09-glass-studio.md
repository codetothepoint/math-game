# Stall build spec: Glass Studio (World 9, Halflife Hollow)

Status: **draft v1** — Dec 31, 2026. Teaches `w09.f.average-rate-of-change` (F.IF.B.6). The owner played a sketch of levels 1, 3 and 4 on his phone (Dec 30): "I really like this glass cooling game. It's actually kind of challenging. Let keep this. Having the calculator will really help, too." So how it looks, what it says, how it plays and how hard it is are as he played them **(owner, Dec 30)**; levels 2 and 5, the keeper and what has no mark are proposals. What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/glass-studio-*.png`.

## 1. The job
A piece of hot glass stands in the kiln, and it has to cool. Too fast in any stretch, and it cracks. Too slow, and it isn't ready when the shop opens. **How should it cool?** The player draws the plan on a graph, presses **Cool it**, and watches the glass go down it.

**The decision** (TS-10) is how far the glass may drop in each stretch for the hours it takes, and where there is time to be saved. How far it drops says nothing by itself, and neither does how long it takes.

## 2. One round
- GL-01: **The goal is one plain sentence**, on the card at the top all through the round: "Cool the vase before the shop opens, without cracking it." With two pieces: "Cool the vase and the bowl before the shop opens, without cracking either." With the gas running out: "The gas runs out at hour 6½. Cool the vase enough by then that it won’t crack on its own." Under it is what to do, in the words the owner played it with, which are more than HS-01's eight:

| Dots | Pieces | What to do |
|------|--------|------------|
| One | One | "Drag the yellow dot to plan how it cools. Then press Cool it." |
| More | One | "Drag the yellow dots to plan how it cools. Then press Cool it." |
| More | Two | "Drag the yellow dots to plan how they cool. Then press Cool them." |

- GL-02: **The graph** has the hours in the kiln along the bottom, from 0 to at most 12, and the heat of the glass up the side, from 100° to 900°, both named, with a line for every hour and every 100° and a small tick at the half hours. **The limits lie on it**, as a band of color across it for each, warm where it is hot and cool below, with a dashed line between two. Each has its own words at its right end, where the plan can't go: "Above 700° it cracks if it cools faster than 50° an hour", the number biggest. The middle one of three says "800° to 700°", and the only one there is "All the way down". With two pieces the words are "each cracks", and each piece's number stands beside a small picture of it. Which piece decides isn't said. A band that is too low for its words is deeper where they stand. A sign over the graph, "Shop opens" with a door or "Gas runs out" with a flame, stands on a line down its hour. Along 100° it says "100°: cool enough to hold".
- GL-03: **The plan** is a thick line from a white dot at 900° that stays where it is, by way of yellow dots, the only things that can be dragged, to the last one. A dot in the middle goes both ways, by half hours and fifties of degrees, and stays at least half an hour from its neighbors and no hotter than the one before. The same heat is allowed: it is held there. The last one goes only along 100°, or where the gas goes off both ways, no later than the gas lasts. The nearest dot within 60 dp of a finger is the one that is taken, and keeps as far from the finger as it was. While it is held, its hour and heat stand large beside the finger, "hour 4, 700°", never under it.
- GL-04: **Each stretch wears a white pill** with its drop and its time, as they are now: "200° in 4 hours". **Never what that is an hour**, before the run: dividing is the player's part. A pill keeps off the dots, the limits' words and the other pills, and where it can't stand right by its stretch a short line joins them.
- GL-05: **A round opens with a plan on the graph**: straight down to the hour it is due, with its bends evenly along it. It looks sensible, and it cracks. (Where straight down happens to be slow enough, its first bend is 100° lower.) So the big button is live from the start. The first round there is has only its last dot, at hour 4, and a hand drags that once.
- GL-06: The big buttons say what they do (SH-36): **Cool it** or **Cool them**, "Cooling" while it does, **Next piece** or **Next two**. After a crack Again is **Melt it and try again**, or "Melt it" where the button is too narrow. The rest of the time it is Again. Beside "again", "try" is the owner's own here, and no other shop says it (BK-63).
- GL-07: **The studio** is beside the graph or over it: a brick kiln with a plaque that says so, a round window with the glass in it, glowing as hot as it is, a clock, the hour and the heat in numbers, and its burner, with flames in it for as long as it burns. Griffith stands beside it with his name at his feet, and on the goal's card is his face, as in every shop. Glass is orange at 900° and dull red at 500°, and has its own color from about 200° down.
- GL-08: **The shelf**, with a plaque that says "Finished", fills with what has come out whole, up to six pieces; then the oldest goes. It is empty again once the player has left. There are seven pieces, a cup, a vase, a bowl, a bottle, a pitcher, a paperweight and a plate, in six colors.

## 3. What happens
A glowing dot runs down the plan in 3 to 4 seconds. The clock ticks by the hour, the heat falls, and the glass goes from orange through red to its own color. A tap hurries it (SH-04).

- GL-10: **The line says what happened to the glass before anything else**, with the round's own numbers. That is this shop's exception to HS-11, and as the owner played it. It never says which plan is right.

| What | What the player sees | Griffith says |
|------|----------------------|---------------|
| It cracked in a stretch | The run stops an hour into the first stretch that was too steep, half an hour into one of under two hours, so that the dot, the clock and the heat all say the same. The stretch turns red and says what it came to an hour, the piece shakes, cracks run through it and it falls to bits | "It cracked here. It dropped 200° in 2 hours. That’s 100° an hour, and up here it can only take 50°." Lower it is "down here", in the middle band "here", and with one limit neither |
| One of two cracked | Only that piece breaks, and the other is seen whole | "The bowl cracked. It dropped 600° in 4 hours. That’s 150° an hour, and down here the bowl can only take 100°." For both: "Both cracked. They dropped …" and what each can take |
| Whole but late | The hours after the shop opened are shaded | "It came out whole, but at hour 9. The shop opened at 8." or "Both came out whole, but …" |
| Whole and in time | Every stretch turns green with what it comes to an hour. The kiln's door opens and the piece hops onto the shelf in a sparkle | "Whole, and ready at hour 7." or "Both whole, and ready at hour 10." If no plan could be faster: "Glass can’t cool any faster than that." or "They can’t cool any faster than that." |
| The gas ran out, and it cracked | The hour of the curve that was too much turns red | "It cracked on its own. In the first hour with no gas it dropped from 700° to 550°. That’s 150°, and it can only take 100°." |
| The gas ran out, and it held | As for whole and in time | "Whole. On its own it never dropped more than 100° in an hour." |

- GL-11: **What is judged.** A stretch that lies in more than one band is held to the lowest limit it touches. In every round the limits only grow on the way down, so glass that cracks does so at the start of a stretch, and the band there is the one that is named. What would have cracked later is still whole when the run stops.
- GL-12: Exactly at a limit is slow enough, and exactly at the opening hour is in time.
- GL-13: An amount an hour that doesn't come out whole is written "about 57°".
- GL-14: With no gas, each whole hour is judged from its own start: how many whole degrees it dropped, against the limit at the heat it had then. The first hour is always the biggest drop.
- GL-15: After a miss Again gives the plan back as it was (HS-12), so the player puts right what cracked. After a right one it opens as at first.

## 4. Levels
| Level | What is new | To spare |
|-------|-------------|----------|
| 1 | One piece and two limits, with one bend | An hour |
| 2 | Three limits and two bends, as real glass is cooled | An hour, then half of one |
| 3 | Two pieces in one kiln, each with limits of its own | An hour |
| 4 | The gas runs out, and what the glass does on its own is drawn | Up to an hour |
| 5 | The gas runs out, and only the rule of what it does is given | Up to an hour |

- GL-20: **Level 1.** The very first round is a cup that can take 100° an hour all the way down, with one dot to move. All others have two limits.
- GL-21: **Level 3.** One of the pieces decides up high and the other down low, so keeping to one of them always cracks the other.
- GL-22: **Level 4.** The last dot says "gas off" and can't be later than the gas lasts. From there the glass cools by itself: each hour it keeps the same part of its heat over 100°. That is drawn as a dashed curve, "cools on its own", with a dot at every hour and the heat at the first few. It moves with the dot. What an hour takes isn't written: reading two numbers and taking one from the other is the player's.
- GL-23: **Level 5.** Before the run nothing of the curve is drawn. In its place is a card by the limits with its rule under "Its heat after the gas goes off:", or in a low window "Heat after gas off:". The rule is `100 + 400 × (3/4)^hours`, with the exponent raised (HS-04). The colors are HS-02's: teal for how far over 100° the glass is when the gas goes off, coral for the part it keeps, blue for the hours. Its teal number is live and goes with the last dot. **Typed into the calculator as it is written, it comes to the true heat.** So the player works out how hot it is after an hour, and picks when and how hot to turn the gas off. A run that comes to the gas going off draws the curve and its heats, as at level 4, as far as the glass got. Again hides them.
- GL-24: The parts it keeps are 3/4, 1/2 and 3/5, and at level 5 also 2/3 and 4/5. The first hour from the hottest heat that is safe is always a whole number of degrees.
- GL-25: Fixed first rounds:

| Level | The round | A plan that wins |
|-------|-----------|------------------|
| 1 | Cup, 100 all the way; the shop opens at 9 | 100° at hour 8 |
| 2 | Vase, 50 above 800, 100 to 700, 200 below; opens at 7 | 800° at 2, 700° at 3, 100° at 6 |
| 3 | Vase, 50 above 700 and 200 below, with a bowl, 100 and 150; opens at 9 | 700° at 4, 100° at 8 |
| 4 | Vase, 50 above 700 and 100 below, keeps 3/4; gas until 6½ | 700° at 4, off at 6 and 500° |
| 5 | Bowl, 100 above and below 700, keeps 3/4; gas until 5 | 700° at 2, off at 4 and 500° |

- GL-26: **Harder as it goes** (HS-14), in three steps: first hours and rates that divide easily, then 25° and 40° an hour and lines at 600° or 800°, then stretches that end on a half hour. There are at least 16 rounds at every level.
- GL-27: **No giveaway** (HS-15). A test tries every plan there is on the grid for every round: that one can win, that the opening one can't, and that no plan is ready sooner than the round says. It also plays by rules that don't look at the limits: the bend where the band changes, at a fixed hour, at a fixed part of the way or so many hours before the end, the gas off at a fixed heat, only the end moved. None of these wins more than 45% of level 1 or 3, or a third of the others, straight down wins an eighth at most, and no one plan wins a quarter.
- GL-28: A round's id is all of it: "vase: 50 to 700, 200 to 100, by 8".

## 5. Words
- GL-30: Learn how:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | A big drop can still be a slow one. | Two stretches side by side, 200° in 1 hour and in 4 | "Both fell 200°. One took four times as long." |
| 2 | Degrees dropped ÷ hours it took = degrees an hour. | One stretch with its drop and its time marked, and 200° over 4 hours = 50° an hour | "That is how fast it cooled, on average." |
| 3 | Look at each stretch by itself. | A plan with one steep stretch, and a dashed line straight from its start to its end | "800° in 8 hours is 100° an hour over all. Yet one stretch in it is far steeper." |
| 4 | On its own it cools along a curve. | A curve from 740°, with what each of three hours takes, and its rule worked out for one hour | "It drops the most in its first hour. The less hot it is, the less it drops." |

- GL-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Its name | The change in heat over the change in hours | "This is the *average* *rate* *of* *change*: the change in one thing over the change in another." |
| 2 | It is a slope | A line through two points of a curve, down and across | "It is the *slope* of the straight line between two points of the graph." |
| 3 | What it hides | A curve, and one straight line from its start to its end | "An average doesn’t say what happened in between. A curve can be steeper at one end." |

- GL-32: **For real?** Heading: "Does glass really crack that way?"

| Picture | Heading | Words |
|---------|---------|-------|
| A bowl today, and in bits days later | The strain hides inside | "Glass that cools too fast hides strain inside, and it can crack at once or days later." |
| A warm kiln in a studio at night | So it cools overnight | "A studio lets its pieces cool overnight, or longer." |
| The chart for an inch of glass, as a line | Slow first, faster later | "A slab an inch thick may drop only 27 °F an hour at first, and 162 °F an hour near the end." |

  Last line: "From Bullseye Glass’s chart for cooling thick slabs. An inch takes about 14 hours."

- GL-33: **What is simpler here than it is.** The limits' numbers are ours, though their shape is the real chart's: slow at the top, then faster twice, with the changes near 800° and 700°. Real glass is first held at about 900° for some hours, which a round leaves out. Real strain can crack a piece long after it is cold; here it does so where it was too fast. And a kiln that is switched off cools toward the room and not toward 100°, by a part that hangs on how it is built.

## 6. On the screen
- GL-40: **Wide**: the studio at the left, a third of the window, and the graph at its right. The graph's paper is cut away at its bottom right corner for the big button and, under that, the tools (HS-20), so that the plan has the whole height; the limits' words go on over them. **Unfolded**: the studio over the whole width, and the graph under it, cut away in the same way. **Upright**: the same, with the big button and the tools in a row under the graph. After a result Next and Again have the places of the button and the tools. An open calculator (HS-20a) lies over the studio, and in the windows the owner plays in it leaves all of the graph, its pills and its limits in view, and every dot free to drag. In low windows held sideways the studio is only the kiln, and Submit is beside the tools. Where the goal and what to do don't both fit on the card, in the lowest windows and at levels 4 and 5 in upright ones of 360 and less, the goal has all of it. In the lowest, 568 by 320, a limit may be in fewer words ("it cracks if faster than", or under "Most it can drop an hour:" its number alone). In that window with a notch at both ends there is no studio, and nothing is written along the line at 100°.
- GL-41: **By keys and by ear**: each yellow dot is a button that the arrow keys move, by half hours and fifties: "The bend: hour 4, 700°. The arrow keys move it". After each step it says where the dot is and what the stretches at its sides are now. The goal is followed by every limit, the hour it is due, the rule or the part it keeps, and the plan. The result says every stretch and what it came to an hour, then what Griffith says.
- GL-42: Sounds: a lift as a dot is taken, a soft click at every step of it and a knock as it is let go; steam as it starts, a tick for every hour, a bell when the shop opens before it is done, a sigh as the gas runs out or it is late; a snap and falling bits for a crack; a stamp, the door, a hop and a shine for a whole one.
- GL-43: Under reduce motion nothing shakes or hops, and everything shows only its end (SH-34).

## Sources
- The chart: Bullseye Glass, "Annealing Thick Slabs": for an inch, four hours at 900 °F, then 27 °F an hour to 800, 49 to 700 and 162 to 70, about 14 hours in all. https://www.bullseyeglass.com/methods-ideas/annealing-thick-slabs.html
- Why it is cooled slowly, and that thicker glass needs longer: Rakow Research Library, The Corning Museum of Glass. https://libanswers.cmog.org/faq/144231
- A studio's eight to twelve hours: MIT Glass Lab. https://web.mit.edu/GLASSLAB/andrea/gwebBIG9.htm
- That strain can crack it soon or much later: Wikipedia, "Annealing (glass)". https://en.wikipedia.org/wiki/Annealing_(glass)
