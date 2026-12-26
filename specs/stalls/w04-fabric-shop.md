# Stall build spec: Fabric Shop (World 4, Octus Valley)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nf.decompose-fractions` (4.NF.B.3.a and b). What it shares with the other shops is `w04-octus-shops.md` (**SH-nn**).

## 1. The job
Ramanujan is making banners for the town. Each one is a strip of cloth cut into flags, and he never makes the same one twice. On the table is 5/6 of a yard, chalked into sixths. On the wall hang the banners he has already made from strips just like it.

**The decision** (TS-10) is how to break the strip up in a way that isn't on the wall yet: `5/6 = 2/6 + 3/6` is up, so what about `1/6 + 4/6`?

## 2. One round
- FB-01: The strip lies on the table with a chalk line at every part, and a tag with its length (`5/6`). The wall shows the banners already made from this length, each with its sum.
- FB-02: Tapping a chalk line, or swiping across it, snips the cloth there and the two sides come apart. Tapping a cut pins it back together. Each piece shows its own length.
- FB-03: The sum is written under the strip as it is cut: `5/6 = 2/6 + 3/6`. All the cloth is always in it, so nothing is ever wasted.
- FB-04: From level 3 an **order card** is pinned to the table: "3 flags", "No flag longer than 2/6" or "One flag is a whole yard".
- FB-05: Submit is live after the first snip.

## 3. What happens
Which flag comes first doesn't matter: a banner turned round is the same banner.

| Result | What the player sees | Ramanujan says |
|--------|----------------------|----------------|
| **A new way** | The flags are strung up and join the wall, and the whole row waves | "That's a new one." |
| **Not yet, it's on the wall** | The new banner flies up beside its twin, and its flags change places until the two match | "Not yet. We have that one." |
| **Not yet, not what the card says** | The card swings, and the flags that don't fit it hop | "Not yet. Look at the card." |

- FB-10: **Why.** The flags slide back together into one strip, and the sum counts up part by part to the length it came from. When it is the card that turned it away, the flags it turned away stay up with a ring around them, and so does the card.

## 4. Levels
| Level | Strip | Card | On the wall | What is new | First round |
|-------|-------|------|-------------|-------------|-------------|
| 1 | 3 or 4 parts | none | 0 or 1 | Snipping | 3/4, nothing on the wall |
| 2 | 4 or 5 parts | none | 2 or 3 | Some ways are taken | 4/6, with 2/6 + 2/6 and 1/6 + 3/6 up |
| 3 | 5 to 7 parts | how many flags | 1 or 2 | A card | 5/8, "3 flags", 1/8 + 1/8 + 3/8 up |
| 4 | Longer than a yard (1 2/4, 1 2/5), 7 parts at most | "One flag is a whole yard" or none longer than something | 0 to 2 | A whole yard is 4/4 | 1 2/4, "One flag is a whole yard", nothing up |
| 5 | 5 parts, or 6 or 7 with a card | none, or either kind | every way that fits the card but one | Find the last way there is | 5/6, five of the six ways up |

- FB-15: There is always at least one way left, and never more than six banners on the wall. A strip left in one piece is not a way. The sums on the wall are short enough to read on a phone. On one narrower than 400 dp the chalk lines of a strip of 7 can be less than a finger apart (44 dp), and the nearest to the finger is the one cut.

## 5. Words
- FB-20: Opening line: **"Cut the cloth a brand new way"**.
- FB-21: **Learn how** uses a paper chain of ninths, never a strip in this shop:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | One part at a time | A strip in 9 parts, 4 of them colored, one by one | "Every part is {1/9}. Four of them make {4/9}." |
| 2 | Break it up | The same 4/9 in two pieces: 1/9 and 3/9 | "{4/9} = {1/9} + {3/9}. It is still {4/9}." |
| 3 | Another way | 1/9 + 3/9, then 2/9 + 2/9 | "There are more ways. Only the top numbers split. The bottom number stays." |

- FB-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Unit fractions | 1/9 four times | "{1/9} is a *unit* *fraction*: one part. Every fraction is made of them." |
| 2 | Longer than one | 11/9 as 9/9 and 2/9 | "{9/9} is one whole, so {11/9} is 1 and {2/9}. That is a *mixed* *number*." |
| 3 | How many ways? | A stack of slips each for 2 to 6 parts, one slip to a way: 2, 3, 5, 7, 11. Not how they are cut, which is the player's to find | "If one piece counts too, 2 parts have 2 ways, 3 have 3, 4 have 5 and 5 have 7. A man named Ramanujan found a rule that comes very close for all the rest." |

- FB-23: Ninths are only in the lessons.

## 6. Hidden in it (AD-12)
The ways to break up a strip are the *partitions* of its number of parts, and the real Srinivasa Ramanujan is known for them. A strip of 5 can be cut 6 ways, one of 6 can be cut 10 ways. (Leaving it whole is the way the shop doesn't count.)
