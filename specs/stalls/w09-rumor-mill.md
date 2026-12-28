# Stall build spec: Rumor Mill (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.linear-vs-exponential-growth` (F.LE.A.1 to 3). What it shares with the town's other shops, its calculator among it, is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/rumor-mill-*.png`.

## 1. The job
Otis gets the word out. Four events are coming, each on its own day. Some word goes out by flyer, which reaches the same number more people every day, and some by an online post, which everyone who sees it passes on. **Send each event the way that reaches more people by its day.**

**The decision** (TS-10) is adding the same amount against multiplying by the same amount, and when the second passes the first.

## 2. One round
- RM-01: Two big cards: **Flyers**, with a press, "reach 200 more people every day" and `people = 200 × days`; **A post**, with a phone and people passing it on, "starts with 10 people, doubles every day" and `people = 10 × 2^days`. Each has room for all four events.
- RM-02: Four event tickets, each with its name, a picture and "in 6 days". The player drags each to a card, or taps the ticket and then the card. It can be moved or taken back.
- RM-03: Submit is live with all four sent. The calculator (HS-20) can be opened at any time.

## 3. What happens
Both lines draw themselves day by day on one graph, and each event lights up on its day, on the line it was sent by.

| Result | What the player sees | Otis says |
|--------|----------------------|-----------|
| Right | Every event is on the higher line | "Yes. Everybody heard in time." |
| A late event went by flyer | It lights up on the lower line, with both numbers | "Not yet. By then the post had passed the flyers." |
| An early event went by post | The same | "Not yet. That soon, the post was still small." |
| Both kinds | The same | "Not yet. Some went the slower way." |

- RM-10: **Why.** The paper lists the events with how many people each reached, a tick at those that couldn't have reached more, and at the others what the other way would have reached.
- RM-11: The graph's upright axis ends a little above the flyers' last number; where the post leaves the top, an arrow and its number say how far it went.

## 4. Levels
| Level | What is new |
|-------|-------------|
| 1 | Both rules given |
| 2 | The flyers have a head start: `500 + 200 × days` |
| 3 | No rules: only the first three days' counts. Which one adds, and which multiplies? |
| 4 | A huge press, thousands a day. The post still passes it |
| 5 | The player sets the date: the first day the post is ahead |

The banner is "Reach the most people before each event.", and the second line "By flyer, or by online post?". At level 5 it is "When does the post first get ahead?" and "Pick the first day it reaches more."

- RM-20: The day the post gets ahead is worked out exactly, and never is one day a tie. The four days are all different, from 2 to at most 20. At least one event belongs to each way, and one, two or three of them to the post about as often. One of the four is the last day the flyers are ahead or the first the post is, in every round but the easiest. Tickets lie in no order of days.
- RM-21: Level 1: 50 to 600 people a day; the post starts with 2, 5, 10 or 20 and doubles, or triples. Level 2 the same with 200 to 2,000 to start with.
- RM-22: At level 3 the cards are "Way A" and "Way B" with a picture of a crowd, and a small table: day 1, day 2, day 3. Which of them multiplies changes from round to round. Often both begin alike, as 100, 200 and then 300 or 400, so the third day matters. Otis says here "Yes. You saw which one multiplies.", "Not yet. The one that multiplies was ahead by then.", "Not yet. The one that adds was still ahead." and, for both kinds, the line of §3.
- RM-23: Level 4: 1,000 to 20,000 people a day.
- RM-24: Level 5: one event, "Save the date", and a day slider from 1 to 14 or 20. The answer is never on its first two notches or its last. The rules are those of levels 1, 2 and 4. The result shows both numbers on the day and on the day before. Otis: "Yes. The first day it is ahead, and it stays ahead.", "Not yet. The flyers are still ahead that day." and "Not yet. It was ahead before that."
- RM-25: Fixed first rounds:

| Level | The rules | Days | By post |
|-------|-----------|------|---------|
| 1 | 200 × days; 10 × 2^days | 3, 6, 8, 10 | 8 and 10 |
| 2 | 500 + 200 × days; 10 × 2^days | 4, 7, 8, 11 | 8 and 11 |
| 3 | A: 100, 200, 300. B: 15, 30, 60 | 4, 6, 7, 9 | By B: 7 and 9 |
| 4 | 10,000 × days; 10 × 2^days | 9, 13, 14, 17 | 14 and 17 |
| 5 | 1,000 + 500 × days; 5 × 2^days | 1 to 14 | Day 11 |

- RM-26: Harder as it goes: first the events are far from the crossing, then next to it.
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

  No round has 30 a day or a post that starts with 4 (TS-35).
- RM-32: **For real?** Heading: "Does word really spread like that?"

| Picture | Heading | Words |
|---------|---------|-------|
| A person with a bucket of ice over their head | Dare three friends | "In 2014 the Ice Bucket Challenge asked each person to dare three more." |
| A phone with many little screens | It took off | "Facebook counted 2.4 million videos by August 17, and 17 million by September 1." |
| A crowd where every hand holds a phone | Then it ran out | "It can't go on like that. Sooner or later everyone has been asked." |

  Last line: "Rumors, colds and chain letters all start out this way."

## 6. On the screen
- RM-40: Wide: the two cards on the left, the tickets at the right over Submit. Upright: the cards one over the other, the tickets under them. The graph takes the cards' place.
- RM-41: By keys and by ear: a ticket is a button that says its event, its day and where it is; pressing it moves it on to the next way. The result says for each event how many it reached, and the other way's number.
- RM-42: Sounds: paper as a ticket is put down, a soft note for each event as it lights up.

## Sources
Ice Bucket Challenge: Facebook newsroom, Aug 18, 2014; the counts to September 1: Wikipedia, "Ice Bucket Challenge".
