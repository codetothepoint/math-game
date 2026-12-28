# Stall build spec: Rumor Mill (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.linear-vs-exponential-growth` (F.LE.A.1 to 3). What it shares with the town's other shops, its calculator among it, is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/rumor-mill-*.png`.

## 1. The job
Otis gets the word out. Four events are coming, each on its own day. Some word goes out by flyer, which reaches the same number more people every day, and some by an online post, which everyone who sees it passes on. **Send each event the way that reaches more people by its day.**

**The decision** (TS-10) is adding the same amount against multiplying by the same amount, and when the second passes the first.

## 2. One round
- RM-01: Two big cards: **Flyers**, with a press, "reach 200 more people every day" and `people = 200 × days`; **A post**, with a phone and people passing it on, "starts with 10 people, doubles every day" and `people = 10 × 2^days`. Each has room for all four events.
- RM-02: Four event tickets, each with its name, a picture and "on day 6", with "day 6" on the same blue chip that the graph has under that day, and the table of level 3 over its days, so that nobody can count it otherwise. A ticket with less room has only the chip. The player drags each to a card, or taps the ticket and then the card. What is held is over the finger, and the card that would catch it glows. It can be moved or taken back: a ticket goes from a card to the other one or to the tray in the same two ways, and one that is let go over nothing goes back to where it was. A second finger puts it back too.
- RM-03: Submit is live with all four sent, or at level 5 once the slider has been moved. The calculator (HS-20) can be opened at any time.

## 3. What happens
The graph comes over the cards. Both lines draw themselves day by day on it, and each event lights up on its day, on the line it was sent by, while its row comes up on the paper. In all it takes about four seconds.

| Result | What the player sees | Otis says |
|--------|----------------------|-----------|
| Right | Every event is on the higher line | "Yes. Everybody heard in time." |
| A late event went by flyer | It lights up on the lower line, with both numbers | "Not yet. By then the post was ahead." |
| An early event went by post | The same | "Not yet. That soon, the post was still small." |
| Both kinds | The same | "Not yet. Some went the slower way." |

- RM-10: **Why.** The paper lists the events with how many people each reached, a tick at those that couldn't have reached more, and at the others an arrow up and what the other way would have reached. On the graph an arrow goes from what such an event did reach up to what it could have, with both numbers where they have room. When all of it is right the higher line is lit all along, and there is a ring where the two cross. No ring and no light after a miss.
- RM-11: The graph's upright axis ends a little above the flyers' last number, or above the post's on the first day it is ahead where that is more, so that the crossing is always in sight; where the post leaves the top it goes on out of sight, an event on a later day has an arrow at the top in place of a dot, and a number says how far the post had come on the last day.

- RM-12: **The two lines are told apart without their colors.** The flyers' (or Way A's) is white chalk in dashes with square points, the post's (or Way B's) green chalk in one stroke with round ones; neither is a color of HS-02's. Gold is only for what is better: the arrow of a miss, and the light behind the better line.
- RM-13: **Both lines have their names, in every window.** A name stands beside its own line, and the other line with its dots is at least half as far again from it; where there is no room for that, it stands where there is, with its line's point before it.
- RM-14: Every event's day is under the graph, "day 6" or, in a low graph, its number with "day" before them all. Days that are close together are in two rows, and those that are still too close stand a little to either side.

## 4. Levels
| Level | What is new |
|-------|-------------|
| 1 | Both rules given |
| 2 | The flyers have a head start: `500 + 200 × days` |
| 3 | No rules: only the first three days' counts. Which one adds, and which multiplies? |
| 4 | A huge press, thousands a day. The post still passes it |
| 5 | The player sets the date: the first day the post is ahead |

The banner is "Reach the most people before each event.", and the second line "By flyer, or by online post?". At level 5 it is "When does the post first get ahead?" and "Pick the first day it reaches more."

- RM-20: The day the post gets ahead is worked out exactly, and never is one day a tie, from day 1 to day 20. The four days are all different, from 2 to at most 20. At least one event belongs to each way, and one, two or three of them to the post about as often. One of the four is the last day the flyers are ahead or the first the post is, in every round but the easiest. Tickets lie in no order of days. No event's number is over three million, and the two ways are at least a twentieth apart on its day, so that the graph shows which is higher. How the four days are spaced doesn't say where the crossing is either: no rule about the days alone is right in more than two rounds of five.
- RM-21: Level 1: 50 to 600 people a day; the post starts with 2, 5, 10 or 20 and doubles, or triples. Level 2 the same with 200 to 2,000 to start with.
- RM-22: At level 3 the cards are "Way A" and "Way B" with a picture of a crowd, and a small table: day 1, day 2, day 3. The banner's second line is "By Way A, or by Way B?". Which of them multiplies changes from round to round. In about half the rounds both begin alike, each growing as many times over from day 1 to day 2 (100, 200 and 15, 30), so the third day matters; in the others the one that adds has a head start, or begins behind. The tickets count their days as the table does: "on day 4" is the day after its last. An event is never on a day that the table shows. On day 3 the one that adds is always ahead, because it has an event to win after that; when it stops being ahead is still to be worked out. Otis says here "Yes. You saw which one multiplies.", "Not yet. The one that multiplies was ahead.", "Not yet. The one that adds was still ahead." and, for both kinds, the line of §3.
- RM-23: Level 4: 1,000 to 20,000 people a day.
- RM-24: Level 5: one event, "Save the date", and a day slider from 1 to 14 or 20. The answer is never on its first two notches or its last. The rules are those of levels 1, 2 and 4, and no day of the slider comes to more than eight digits. Days count from day 1: the handful that the post starts with is there before the first flyer, and is nobody's lead. The result shows both numbers on the day and, but for day 1, on the day before. After a miss the lines are drawn no farther than the day that was picked; after a right one they go on to the slider's end. Otis: "Yes. From that day on it stays ahead.", "Not yet. The flyers are still ahead that day." and "Not yet. It was ahead before that."
- RM-25: Fixed first rounds:

| Level | The rules | Days | By post |
|-------|-----------|------|---------|
| 1 | 200 × days; 10 × 2^days | 3, 6, 8, 10 | 8 and 10 |
| 2 | 500 + 200 × days; 10 × 2^days | 4, 7, 8, 11 | 8 and 11 |
| 3 | A: 100, 200, 300. B: 15, 30, 60 | 4, 6, 7, 9 | By B: 7 and 9 |
| 4 | 10,000 × days; 10 × 2^days | 9, 13, 14, 17 | 14 and 17 |
| 5 | 1,000 + 500 × days; 5 × 2^days | 1 to 14 | Day 11 |

- RM-26: Harder as it goes: first no event is next to the crossing, then one is, then one on each side of it. At level 5 the rules are first those of level 1, then those of level 2, then those of level 4.
- RM-27: Events are ordinary ones of a small town: bake sale, movie night, big game, town fair, book swap, dance, open mic, bike race, plant sale, puppet show.

## 5. Words
- RM-30: Learn how uses two jars of beads:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Add the same | 30, 60, 90, 120 beads | "This jar gets 30 more each time: 30, 60, 90, 120." |
| 2 | Multiply by the same | 4, 8, 16, 32 beads | "This one doubles: 4, 8, 16, 32. Its steps get bigger and bigger." |
| 3 | Check the third number | 30, 60, 90 and 30, 60, 120 | "30, 60 could be either. The next number tells you which." |
| 4 | It always catches up | A line and a curve that crosses it | "However big the first steps, doubling passes adding in the end." |

- RM-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | A line and a curve | "Adding the same is *linear*. Multiplying by the same is *exponential*." |
| 2 | How to tell | Differences under one row, ratios under the other | "Linear has equal *differences*. Exponential has equal *ratios*." |
| 3 | A head start | `500 + 30t` and `4 × 2^t` | "A head start moves the crossing later. It never stops it." |

  No round has 30 a day or a post that starts with 4, and no table of level 3 begins with either (TS-35).
- RM-32: **For real?** Heading: "Does word really spread like that?"

| Picture | Heading | Words |
|---------|---------|-------|
| A person with a bucket of ice over their head | Dare three friends | "In 2014 the Ice Bucket Challenge asked each person to dare three more." |
| A phone, the 3 screens it dared, and the 9 that those dared | It took off | "Facebook counted 2.4 million videos by August 17, and 17 million by September 1." |
| A crowd where every hand holds a phone | Then it ran out | "It can't go on like that. Sooner or later everyone has been asked." |

  Last line: "Rumors, colds and chain letters all start out this way."

## 6. On the screen
- RM-40: Wide: the two cards on the left, the tickets at the right over Submit. Upright: the cards one over the other, the tickets under them. The graph takes the cards' place, and the list the tickets'. At level 5 the slider is under the cards, and the page of a calendar with the day on it is where the tickets are. In the smallest windows the pictures and then the words on the cards go, and the rule stays: "people =" on a row of its own, or only the equals sign, right after the card's name.
- RM-43: The calculator's button is beside Submit, over it, or on the tray, whichever has room. **Beside the open calculator both rules can be read, or both tables at level 3, and every event's day**, in every window but the lowest phone on its side with a notch (568 by 320), where it lies over the cards and is dragged or put away. The cards make way for it. Where there is room for their places as well (from 844 by 390 and 400 by 860 up, and on the unfolded phone), everything is still played with beside it. Where there isn't (844 by 390 with a notch, 800 by 360, 375 by 667 and the like), only the two rules or tables stand there, and all four events lie on the tray, each with the way it was sent over it where there is room to say so. In the smallest windows an event's picture stands there for its name. Taking a ticket up, by a drag, a tap or its key, puts the calculator away, and the cards are back to send it to; at level 5 the slider comes back with it, and a tap on the calendar does that too. What was typed stays in it. Where the button is on the tray it makes room for the rules while the calculator is open, which is closed by its cross then. In the smaller windows the calculator gives a little of its own width or height. It goes when the result comes.
- RM-41: By keys and by ear: a ticket is a button that says its event, its day and where it is; pressing it moves it on to the next way. The result says for each event how many it reached, and the other way's number.
- RM-42: Sounds: paper as a ticket is put down, and a picture on the card that does what it does, once; a tick for each day of the slider; a soft note for each event as it lights up, higher as the days go on; and then a bell or a soft thump.

## Sources
Ice Bucket Challenge: Facebook newsroom, Aug 18, 2014; the counts to September 1: Wikipedia, "Ice Bucket Challenge".
