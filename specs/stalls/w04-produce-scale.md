# Stall build spec: Produce Scale (World 4, Octus Valley)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nf.compare-decimals` (4.NF.C.7). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**).

## 1. The job
Emmy has something on one pan of her balance and doesn't know what it weighs. On the rack are brass weights marked in pounds: 0.7, 0.75, 0.08, 0.8. One of them balances it exactly. She has time to try two.

**The decision** (TS-10) is which weight to try next. If 0.7 is too light and 0.8 is too heavy, it has to be between them, and 0.75 is. Then 0.08 isn't worth a try at all, though 8 looks big.

## 2. One round
- PS-01: The thing to weigh is on the left pan: a strawberry, a potato, a mango, a kitten asleep in a basket. It is something that could weigh as much. The rack holds 3 to 7 weights in no order. All the weights look the same size, so only their numbers tell them apart.
- PS-02: Dragging a weight onto the right pan, or tapping it, tries it. The balance swings and settles, and the slate writes what it showed: `0.7 < mango` or `0.8 > mango`, with a small picture of the thing in place of its name. The bigger the difference, the further the beam leans.
- PS-03: **The slate has a line for each try and one for the answer.** When the try lines are full the player has to say. They can say sooner. A weight dropped on a try line, or on the pan, is a try, and it clears an answer that was there. Once the tries are used, a weight dropped anywhere on the slate is the answer. A weight goes on the answer line by dragging it there. A tap puts it there too, once the try lines are full or the answer line has been tapped. Tapping the answer gives it back. `mango = 0.75`.
- PS-04: A try that balances is the answer, and is written on the answer line by itself.
- PS-05: Two weights on the rack change places when one is dropped on the other, so that a player can put them in order. That is never needed, so it is the one move with no key for it (SH-33).
- PS-06: Submit is live when there is an answer.

## 3. What happens
| Result | What the player sees | Emmy says |
|--------|----------------------|-----------|
| **Right** | The answer goes on the pan and the beam comes to rest dead level, with a bell. Emmy ties a ribbon on it | "Perfectly balanced." |
| **Too light** | The thing sinks and the weight goes up in the air | "Not yet. That's too light." |
| **Too heavy** | The weight drops, and the thing is tossed up and lands again | "Not yet. That's too heavy." |

- PS-10: **Why.** The rack puts itself in order from lightest to heaviest and the thing takes its place among them, and the slate writes it with its neighbors on either side: `0.7 < 0.75 < 0.8`. At an end of the rack it has only one.

## 4. Levels
| Level | Weights | Numbers | Tries | What is new | First round |
|-------|---------|---------|-------|-------------|-------------|
| 1 | 3 | Tenths | 1 | The balance | 0.3, **0.8**, 0.5 |
| 2 | 5 | All with two places: 0.45, 0.54, 0.40 | 2 | Hundredths | 0.25, 0.52, **0.55**, 0.20, 0.70 |
| 3 | 5 | One place and two places together: 0.8, 0.75, 0.08 | 2 | A longer number isn't a bigger one | 0.8, 0.08, **0.75**, 0.9, 0.7 |
| 4 | 7 | The same, all near each other: 0.6, 0.06, 0.66, 0.61 | 2 | More of them | 0.3, 0.31, 0.03, 0.13, **0.33**, 0.4, 0.35 |
| 5 | 7 | Either side of 1: 1.2, 1.05, 0.95 | 2 | Over a pound | 1.2, **1.05**, 0.95, 1.15, 1.5, 0.5, 1.02 |

- PS-15: **The tries are always enough** for someone who tries the middle one each time: one for 3 weights, two for up to 7. No two weights are equal, and any of them can be the one. In a level's first round it is the one in bold.

## 5. Words
- PS-20: Opening line: **"Find the weight that balances"**.
- PS-21: **Learn how** uses jumps in a long-jump pit, in meters:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Tenths first | Jumps of 0.6 and 0.4 | "6 tenths is more than 4 tenths. 0.6 > 0.4." |
| 2 | Look at the same place | 0.6 and 0.58 on a ruler | "0.58 has only 5 tenths. 0.6 has 6. So 0.6 is longer, even with fewer numbers." |
| 3 | Fill in a zero | 0.6 gets its zero, 0.60, beside 0.58 | "0.6 is the same as 0.60. Now compare 60 and 58." |
| 4 | Try the middle | Three marks, the middle one lit | "Checking the one in the middle tells you which half to forget." |

- PS-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Greater and less | 0.58 < 0.6 < 0.64 | "0.6 is *between* 0.58 and 0.64: greater than one and less than the other." |
| 2 | There's always one between | From 0.5 to 0.6 made bigger | "Between 0.5 and 0.6 are 0.51, 0.52 and more. You can always look closer." |
| 3 | Half each time | 7, 3, 1 | "Try the middle and half are gone. With 20 tries you could find one weight in a million." |

- PS-23: 0.6 is never on a rack with 0.4, 0.58 or 0.64, nor with 0.5 and 0.51.

## 6. Hidden in it (AD-12)
Trying the middle one each time is *binary search*, and 3 and 7 are the most weights that one and two tries can always settle.
