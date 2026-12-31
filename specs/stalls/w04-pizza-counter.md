# Stall build spec: Pizza Counter (World 4, Octus Valley)

Status: **draft v1** — Dec 26, 2026. Teaches `w04.nf.compare-unlike-fractions` (4.NF.A.2). What it shares with the other shops, and how its rules are marked, is `w04-octus-shops.md` (**SH-nn**).

It replaces the first idea, two customers arguing over who got the bigger slice. The owner, Dec 25: "I don't quite understand the pizza game as it is currently spec'ed." There the player only judged. Here they feed people, and the only rule is one anybody knows: **the hungrier you are, the more pizza you get.**

## 1. The job
It is the end of lunch at Hypatia's counter. What is left is parts of pizzas: 3/4 of one, 5/8 of another, all from pizzas the same size. The customers are in line, and their tummies growl: "grr", "Grrr", "GRRRR". The hungriest gets the most.

**The decision** (TS-10) is which pizza is more. The slices come in different sizes, so counting them isn't enough.

## 2. One round
- PZ-01: The customers stand along the counter from the least hungry to the hungriest, left to right, with a growl over each that is bigger the hungrier they are. Between their places the counter has `<`. Twins growl the same and have `=` between them: they want exactly the same amount. A string over the counter joins the two of them, with a small sign on it: "twins".
- PZ-02: The pizzas wait below, in any order, each with its fraction. From level 2 the slices lie where people left them, not side by side, so that how much there is can't just be seen.
- PZ-03: The player drags a pizza to a customer's place, or taps it and then the place. One dropped on a taken place swaps with what is there. Its fraction is written in that place: `3/8 < 1/2 < 3/4`.
- PZ-04: **The cutter.** Each pizza has a cutter button, a picture of a pizza wheel with "Cut" under it. Every press is seen: the cutter rolls once round that pizza, the new cuts appear behind it, and the fraction follows when it is done: `3/4`, then `6/8`. Each press goes on to the next size: quarters into eighths, then twelfths, then twenty-fourths, then back to how they were (the cheese runs together again). Several pizzas can be under the cutter at once, and a press before it is done goes straight on to the next size. There is never more or less pizza, only more slices. Any two pizzas on the counter can be cut to slices of one size. Cutting is never needed and never judged.
- PZ-05: Submit is live when every place has a pizza.

## 3. What happens
- PZ-10: Everybody eats. Each pizza's slices slide together, so how much there was shows at last.

| Result | What the player sees | Hypatia says |
|--------|----------------------|--------------|
| **Right** | The growls stop and everybody is glad | "Everybody's happy." |
| **Not yet** | Whoever is hungrier than a neighbor and didn't get more still growls, louder. The neighbor with too much is stuffed, and says "oof" | "Not yet. Someone's still hungry." |
| **Not yet, twins** | The twin with less looks at the other's plate. This is what Hypatia says whenever twins got different amounts, whoever else is hungry | "Not yet. Twins want the same." |

- PZ-11: **Why.** The pizzas come back, and the cutter rolls round every one that isn't yet in slices of the same size as the rest. It starts from how the player left them, so no cut of theirs is lost, and where they match already it does nothing. A sign where they had waited says "Cut again, so every slice is the same size" (it is still as much pizza as it was), and the counter writes them in order with their true signs: `15/24 < 16/24`. Nothing is ever cut without the cutter being seen to do it.

## 4. Levels
| Level | Customers | Pizzas | What is new | First round |
|-------|-----------|--------|-------------|-------------|
| 1 | 2 | Same size slices (3/8, 5/8), or the same number of slices (3/4, 3/8), side by side | The job | 1/4 and 3/4 |
| 2 | 3 | One under half, one exactly half (2/4, 3/6, 4/8), one over | A half to measure by. Slices lie about | 3/8, 1/2, 3/4 |
| 3 | 2 | One's slices are parts of the other's (3/4, 5/8), a quarter apart at most | Cutting helps | 3/4 and 5/8 |
| 4 | 3 | Twins with the same amount cut differently (1/2, 4/8), and one more | `=` | 1/2, 4/8, 3/4 |
| 5 | 3 | Halves to twelfths, each no more than a sixth from the next | Everything, close together | 5/8, 2/3, 3/4 |

- PZ-15: No round ever has two pizzas of the same amount except the twins', and nobody gets a whole pizza.

## 5. Words
- PZ-20: Opening line: **"Give the hungriest customer the most pizza"**. With twins in the line: **"Twins get the same. Hungrier customers get more"**.
- PZ-21: **Learn how** uses chocolate bars, which are never on this counter:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | More cuts, smaller pieces | Two bars the same size, one cut in 5 and one in 10, a piece of each lit | "Both bars are the same size. {1/5} is bigger than {1/10}." |
| 2 | Same size pieces? Count them | 2/5 and 4/5 | "The pieces match, so just count. {2/5} is less than {4/5}." |
| 3 | Make the pieces match | 3/5 cut again into 6/10, beside 7/10 | "Cut each fifth in two. {3/5} is the same as {6/10}. Now you can see that {7/10} is more." |
| 4 | Is it more than half? | A line at the half of a bar in fifths and one in tenths: 2/5 and 6/10 | "{2/5} is less than half. {6/10} is more than half. No cutting needed." |

- PZ-22: **Learn more:**

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The signs | 3/10 < 2/5 | "< means is *less* *than*. > means is *greater* *than*. The small end points at the smaller number." |
| 2 | A common denominator | 2/5 = 4/10, beside 3/10 | "When both have the same bottom number, that is a *common* *denominator*." |
| 3 | Same amount, new name | 1/5 = 2/10 = 4/20 | "These are *equivalent* *fractions*. Different names, same amount." |

- PZ-23: The lessons use fifths, tenths and twentieths. No round does.

## 6. Hidden in it (AD-12)
Three ways a mathematician compares fractions are three levels of the shop: against a half, by cutting to a common size, and by noticing which has more of the same.
