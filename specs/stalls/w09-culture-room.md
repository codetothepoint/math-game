# Stall design: Culture Room (World 9, Halflife Hollow)

Status: **design v1, accepted as a whole (owner, Dec 27, 2026)**. It is the first game of World 9 to be built (`specs/build-plan.md` W7). §9 says what has to be designed first. The owner picked a lab as the first game of World 9 to work out ("Run a lab", Dec 26), saw it in the middle of a round and at its three endings, and said of the whole design "Let's definitely stick with this design". A detail he hasn't ruled on by itself is still his to change, and **(proposal)** marks what he should look at again before it is built.

Teaches `w09.f.graph-exponential` (F.IF.C.7.e): graph an exponential function and read its start and its ends. The town and the keeper are `specs/design/world-09/growth/halflife-hollow.md`. How any stall plays is `specs/towns-and-stalls.md` (**TS-nn**).

Pictures, in `specs/design/world-09/growth/reference/`: `culture-room-round.png` (two marks made, the flask still in the wrong place) and `culture-room-results.png` (the three endings).

## 1. The job
**Have the culture ready when the stone crew arrives.**

The lab grows bacteria that make limestone and seal cracks in old walls. The crew comes at 8:00 and needs 800 million cells in every milliliter. The flask holds 50 million, asleep in the cold. Once it is warm, it doubles every 30 minutes.

**The decision** (TS-10) is when to switch on the warm shaker: where the curve has to start so that it passes through what is needed, on time. Just enough is a real need, because past that the food in the flask runs low.

## 2. One round
- CR-01: **The glass.** A glass wall has a graph on it: the night's hours along the bottom, millions of cells per milliliter up the side. A gold bracket stands at 8:00, from 700 to 900, with a gold dot at the 800 that the order asks for. Above 900 the glass is hatched: "food runs low up here".
- CR-02: **The flask.** Under the glass is a brass rail with a notch every half hour. The player slides the flask along it, or taps a notch. Where the flask stands is when the shaker switches on, and the shaker's clock shows that time.
- CR-03: **Marks.** Tapping the glass puts a mark there, with its number, so the player can plot the night backwards from the bracket: 800, 400, 200. Marks are notes. A dotted line joins them, and the bracket's dot is its last point. They can be moved or rubbed out, there can be any number of them or none, and nothing judges them.
- CR-04: **The writing.** The lab book writes the rule as it stands while the flask moves: `50 × 2^(60/30)`, written as people write it, with the fraction raised. "Minutes growing" is in the player's ink and "minutes to double" in the book's. What it comes to at 8:00 is left blank, since that is the player's to work out.
- CR-05: Everything can change until **Submit**, which is live from the start, because the flask always stands somewhere.
- CR-06: The first round is worked out as: each half hour back is half as many, so 800, 400, 200, 100, 50. That is four doublings, two hours, so the shaker starts at 6:00. Going further back, the curve comes closer and closer to zero and never arrives.

## 3. What happens
The night runs. A reading lands on the glass every half hour, up to 8:00. Then the crew uses whatever is in the flask.

| Result | First round, for example | What the player sees | Words |
|--------|--------------------------|----------------------|-------|
| **On time** | Started at 6:00: 800 | The last reading lands in the bracket. The crack fills with new stone, tinted gold | "Ready. The crack is sealed." |
| **Too late** | Started at 7:00: 200 | A thin culture, a few cells under the lens. The crack stays open **(proposal**, §6**)** | "Too thin. The crack stays open." |
| **Too early** | Started at 5:30: 1,280 | Past the bracket the readings fall behind the doubling, which goes on as a dotted line. The crack seals in patches **(proposal**, §6**)** | "Overgrown. The food ran short, so it seals in patches." |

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

- CR-20: Level 1 needs only doubling and halving, so anyone who comes to World 9 can play it at once (TS-53), though the curriculum puts Savings Office and Coaster Yard before this stall. Level 2 turns on the curve's intercept and level 3 on reading a curve. Levels 4 and 5 can still be done by halving alone, and at no level does the decision turn on the curve's low end, which the skill also names. That is open (§9).
- CR-21: Every round's numbers come out exactly, in halvings. Where the answer is a time it is on a notch, and where it is an amount it is one the flask can be set to.
- CR-22: Levels, first rounds, climbing and falling are as TS-11 to TS-13, TS-28 and TS-29 say.
- CR-23: **Setting the amount (level 2).** The glass begins at 5:00, so that its upright edge is the moment the shaker starts, and the flask is fixed there. The player slides the flask's own dot up and down that edge, between amounts that are each half the one above: 100, 50, 25, 12.5, 6.25. The lab book's first number follows it. The lens is drawn at a scale that shows the smallest of them as one cell. **(proposal)**

## 5. On the screen
Wide first (GF-30), as the picture shows it:
- The glass takes the left two thirds, with the rail under it. To its right are an arched window with dawn over the Hollow, the order pinned to the wall, Ynés behind the bench, and the shaker with its clock.
- Along the bench: the lens with what the flask holds now and how fast it doubles, the lab book, the cracked stone, and Submit at the right end.
- At level 1 a cell under the lens stands for 50 million, so 50, 200 and 800 can be compared by eye.
- Upright, the glass is on top and the book and Submit are under it. That view isn't drawn yet.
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

## 9. What is not designed yet
This file doesn't say: the lesson (**Learn how** and **Learn more**, TS-33 to TS-37), the opening line's words, the fixed first round of levels 2 to 5 (TS-29) and how their rounds are drawn, the sounds, the upright view, what a screen reader hears, and what is saved. Also open: a level whose decision is the curve itself, its low end above all (CR-20). World 9's stalls may share rules as Octus Valley's do (`w04-octus-shops.md`); none are written.

## Sources
- *B. subtilis*, doubling time and safety: iGEM Bonn 2016, "How to Bacillus subtilis".
- Healing cracks in mortar with *B. subtilis*: PubMed Central, PMC10185526 (the culture was thinned to 10⁸ per milliliter).
- San Jerónimo, Granada: Jroundi and others, *Nature Communications*, 2017 (PMC5561188).
