# Stall build spec: Vine Wall (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.average-rate-of-change` (F.IF.B.6). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/vine-wall-*.png`.

## 1. The job
Lise watches a vine climb a wall. A camera took a photo of it now and then, never at even times. **When did it grow fastest?** The player pins the two photos it happened between.

**The decision** (TS-10) is what to compare: not how much it grew, but how much for each day it took.

## 2. One round
- VW-01: Five photos hang on a board in the order they were taken. Each has the vine beside a ruler, its height in teal (`36 cm`) and its day in blue (`day 7`). The gaps between the photos are all the same, whatever the time between them, and that is what misleads.
- VW-02: Tapping a photo pins it, with a red pin and a gold frame. Tapping a pinned one takes its pin out. With two pinned, tapping a third moves the pin that was put in first. A drag does the same: from one photo to another it pins both, with a gold string from pin to pin, and a pin that is dragged moves to the photo it is let go on or near. Let go anywhere else, everything is as it was. Submit is live with two pinned.
- VW-03: The paper writes the average as it stands: how much it grew over how long it took, `(36 − 20) cm / (7 − 3) days`, the later photo first, and after the equals sign "how many cm a day?". It never works it out. A number that isn't there yet has an empty box. With one photo pinned it stands in the earlier place. Where the round has a goal, the goal is there instead, dashed (HS-03): at level 3 `= 4 cm a day`, at level 5 `> 25 cm`. The word "goal" stands beside it. Where snails eat the vine the line says "how much it changed".
- VW-04: Any two photos can be pinned, neighbors or not. What is judged is their average.

## 3. What happens
The photos slide apart to their real days along a graph, the vines stand at their days, and a string joins the tips of each neighboring pair with its cm a day. The player's two are joined by the gold string that was between their pins, straight across whatever lies between. A right one's two tips come into flower.

| Result | What the player sees | Lise says |
|--------|----------------------|-----------|
| Right | Their string is the steepest, in gold with its number big | "Yes. That is its fastest stretch." Where the biggest jump was another: "Yes. The biggest jump just took longer." |
| They picked the biggest jump between neighbors, or two photos further apart with as big a one | Their string with its number, and a steeper one beside it | "Not yet. That jump was big, but it took days." |
| Anything else | The same | "Not yet. Look for a steeper string." |

- VW-09: Level 2 asks for something else, so the same three have words of their own:

| Asked | Right | Right, and the jump was another | The jump that misleads | Anything else |
|-------|-------|------|------|------|
| Slowest | "Yes. That is its slowest stretch." | "Yes. The smallest jump was just quicker." | The smallest: "Not yet. That jump was small, but it was quick." | "Not yet. Look for a flatter string." |
| Shrank fastest | "Yes. That is when it shrank fastest." | "Yes. The biggest drop just took longer." | The biggest drop: "Not yet. That drop was big, but it took days." | "Not yet. Look for a steeper way down." |

- VW-10: After a miss every string has its number, so the player can see which is steepest and why. The paper has what theirs came to, `= 4 cm a day`. At level 3 a small gold ring marks how high the player's later photo would have had to be for the average asked for, `4 a day`. There is no string to it, because that could run right through the tip that is the answer.
- VW-11: An average that doesn't come out in whole numbers is written to one decimal, with ≈ where that rounds it: 3.5, but ≈ 4.3.

## 4. Levels
| Level | The banner | What is new |
|-------|------------|-------------|
| 1 | "When did the vine grow fastest?" | Growth for each day |
| 2 | "When did the vine grow slowest?" or "When did the vine shrink fastest?" | The least; and in the second, snails eat it, so an average is below zero |
| 3 | "Which photos average exactly 4 cm a day?" | An average over a longer stretch, across photos in between |
| 4 | "Where is this curve steepest?" or "Where is this curve flattest?" | A curve with no numbers on it: read the squares |
| 5 | "When does it first beat 25 a day?" | A rule in place of photos |

The second line is "Pick the two photos it happened between." at levels 1 and 2, "Pick any two." at 3, "Pick the two dots it happens between." at 4 and "Pick a day. Nobody took photos this time." at 5.

- VW-20: **Rounds at 1 to 3.** Days from 0 to at most 12, heights from 4 to 40 cm in whole centimeters, and neighbors' averages all whole numbers. At level 1 one pair of neighbors is faster than every other by at least 1 cm a day. It is the biggest jump in about a third of the rounds and the shortest time in about a third, never both at once, so neither gives it away; and it is each of the four pairs about as often. The same holds at levels 2 and 4, where for the slowest and the flattest it is the smallest jump and the longest time, and for shrinking only the falls count. The second biggest jump is right in well under half as well. So is **centimeters less days**: a child who takes the time off instead of dividing by it (`16 − 4` against `6 − 1`) picks what is right in less than 45% of the rounds of any of these levels, and of any of its three steps (VW-27). It always finds the biggest jump, so where the right one isn't that, there is another that comes out as high by it, or higher.
- VW-21: At level 2 a round of shrinking has two or three stretches where the vine gets shorter, so being below zero isn't enough. Averages below zero are written with a minus: `−3 cm a day`. "Slowest" is only asked where it always grew.
- VW-22: At level 3 the average asked for is 2, 3, 4, 5 or 6. No two neighbors have it. One or two pairs do, and any of them is right. Lise: "Yes. On average, exactly." and "Not yet. Yours is too steep." or "Not yet. Yours is too flat."
- VW-23: At level 4 one smooth curve runs over unnumbered squares, always upward, at most 16 along and 12 up. The squares go on over the whole sheet, and are as big as the curve lets them be. On it are five dots, not evenly spaced. Each has its letter by it, clear of the curve and of every string there can be between two dots, so it never moves and nothing runs through it. The one that is right differs from the next by at least a fifth: the steeper of the two is at least 6/5 of the other. Picking the two dots that are nearest each other is right in about a third of the rounds at most, and squares up less squares along in less than 45% of the level and of each step (VW-20). For that, in the first step the steepest is the shortest way in half the rounds, and the flattest the smallest climb in half; over the level each is about four in ten at most. The result writes the squares: "3 up, 1 along". Lise: "Yes. That is the steepest part." or "Yes. That is the flattest part."; a miss is "Not yet. Look for a steeper string." or "Not yet. Look for a flatter string."
- VW-24: At level 5 the paper has a rule, `height = 5 × 2^days`, `days² + 3` or `2 × days² + 5`, and the board has eight blank photos, each a day long: "day 3 to 4". The player picks the first in which it grows more than so many cm, which is never the very first day and at most 200. No day comes out at exactly that many. The paper writes the subtraction with the days put in, `5 × 2^4 − 5 × 2^3` or `(4² + 3) − (3² + 3)`, under "how much it grows that day", and works out nothing. (A doubling grows each day by as much as it is tall that morning, so there reading the height is reading the growth. With squares it isn't, and at every step two rounds of three or more have squares, so that the first day it is *taller* than the number asked for is right in less than 45% of them.) The result draws every day's growth as a bar up to the player's pick, against a line at the number asked for; one that is far too tall is broken off, with its number over it. The paper has the two heights, `80 − 40 cm`, and what they come to: `= 40 > 25 cm`, or for a day it grew less, in red, `= 20 cm` and "you need more than 25". Lise: "Yes. Every day before that was slower.", "Not yet. That day it grew less." or "Not yet. It beat that on an earlier day."
- VW-25: Fixed first rounds:

| Level | The round | Right |
|-------|-----------|-------|
| 1 | Day 0: 10, day 2: 14, day 3: 20, day 7: 36, day 9: 40 | Days 2 and 3, 6 a day (not 3 to 7, which is 16 cm) |
| 2 | Slowest: day 0: 5, day 1: 8, day 4: 23, day 8: 31, day 10: 39 | Days 4 and 8, 2 a day (not 0 to 1, the smallest jump) |
| 3 | 4 a day: day 0: 6, day 2: 8, day 4: 22, day 5: 25, day 8: 34 | Days 0 and 4 |
| 4 | Steepest: 1 up and 3 along, 4 up and 5 along, 3 up and 2 along, 1 up and 3 along | The third pair (not the second, the biggest climb over the longest way) |
| 5 | 5 × 2^days, more than 25 cm a day | Day 3 to 4: it grows 5, 10, 20 and then 40 |

- VW-26: At levels 3 and 5 the number in the banner is the round's own.
- VW-27: Harder as it goes: at 1 and 2 first the two best averages are 3 or more apart, then 2, then 1. The slowest by 3 or more is always the smallest jump or the longest time, because a round where it is neither needs more than 12 days; at 2 and 1 it is neither in half of them, which makes up for it. At 3 first one photo lies between, then two or more, then any number with another pair within half a centimeter a day of what is asked. At 4 the difference goes from a half and more, to a third, down to a fifth. At 5 first a doubling or the days squared, then twice the square, then both with bigger numbers.
- VW-28: **The curve doesn't say something else than the squares.** The place where the whole curve is steepest (or flattest) lies between the two dots that are right, by a tenth over any other two, so that looking and counting agree.
- VW-29: At level 4 the paper has the dots' letters and no numbers, "squares up, C to D" over "squares along, C to D", and after the equals sign "how steep?", because reading the squares is the player's. The result puts the squares in, and after the sign how far it goes up for one along: `= 1.5 up for 1 along`.

## 5. Words
- VW-30: Learn how uses a snail on a path, never a vine:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | How far, and how long | A snail's path with marks: 12 cm in 3 minutes | "It went 12 cm in 3 minutes. That is 4 cm each minute." |
| 2 | Share it out | 12 split into 3 equal parts | "Divide how much it changed by how long it took. 12 ÷ 3 = 4." |
| 3 | Longer isn't faster | 12 cm in 3 minutes beside 14 cm in 7 | "14 cm sounds like more. But over 7 minutes it is only 2 a minute." |
| 4 | See it | Both as strings on a graph | "On a graph the faster one is the steeper one." |

- VW-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Its name | The fraction, with names | "This is the *average* *rate* *of* *change*: the change in one thing over the change in another." |
| 2 | It is a slope | A line through two points of a curve | "It is the *slope* of the straight line through two points of the graph." |
| 3 | What it hides | A curve that wiggles over one string | "An average doesn't say what happened in between. It could stop, race, or even go back." |

  No two photos of a round have 12 cm in 3 days or 14 in 7, up or down (TS-35).
- VW-32: **For real?** Heading: "Can a plant grow that fast?"

| Picture | Heading | Words |
|---------|---------|-------|
| Kudzu over a fence and a shed | This vine can | "Kudzu can grow a foot in a single day." |
| A camera on a stand before a plant | Cameras can see it | "Film crews take one picture, wait, and take the next." |
| A strip of film with a sprout on it | Then play it fast | "Weeks of growing go by in a few seconds." |

  Last line: "A foot is about 30 cm. So that is 30 cm a day."

## 6. On the screen
- VW-40: Wide: the board with five photos in a row. Upright: three over two, the row's order kept, each with its day clear. Where the board is too low for two rows that can be read, they stay in one. The graph of the result takes the board's place.
- VW-41: By keys and by ear: each photo is a button that says "day 3, 20 cm" and whether it is pinned; at level 4 "dot B, 3 squares along and 2 up from dot A"; at level 5 "day 3 to 4". The result says every stretch's average, and at level 5 what it grew on each day up to the player's. A minus is said as "minus".
- VW-42: Sounds: a soft tap as a pin goes in and a string pulled tight at the second, a pop as one comes out, the photos sliding to their days, a note as each string is joined, higher when it is steeper, and at level 5 one for each day.

## Sources
Kudzu: Florida Museum, "Five facts: kudzu in Florida". Filming plants: PetaPixel, Jan 21, 2022, on the BBC's *The Green Planet*.
