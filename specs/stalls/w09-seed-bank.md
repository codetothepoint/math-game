# Stall build spec: Seed Bank (World 9, Halflife Hollow)

Status: **draft v1** — Dec 28, 2026. Teaches `w09.f.interpret-parameters` (F.LE.B.5). What it shares with the town's other shops is `w09-hollow-shops.md` (**HS-nn**). Pictures: `specs/design/world-09/growth/reference/seed-bank-*.png`.

## 1. The job
Chien keeps seeds, and every so often a patch has to be grown to keep a kind alive. A rule on the jar says how the patch should grow. **Grow the patch the rule describes.**

**The decision** (TS-10) is what each number in the rule stands for: how many there are at the start, and what happens to them every season.

## 2. One round
- SB-01: **The rule is the goal** at levels 1 to 4, and reads as one from the first second **(owner, Dec 29: "Maybe highlighting the rule as the goal would make it a bit more clear")**. The banner says "Follow this rule:", and after it stands the rule with what it gives, `plants = 3 × 2^seasons` or `plants = 3 + 2 × seasons`, whole in one gold frame in dashes with "goal" beside it (TS-58). The seasons are in blue and both numbers in the same plain ink, because which of them is the start is the decision. Once the round is over the rule on the paper has the start in teal and the number that repeats in coral. **The start isn't always written first**: from level 2 on many rules that add are the other way round, `2 × seasons + 3`, and from level 3 on some that multiply too, `2^seasons × 3`. The first number is the start in 40 to 65 of a hundred rounds at each of levels 2 to 4 (HS-15), which at level 2, where only adding is turned, takes three in four of those. A level's first round is in the usual order, a rule that takes away is (nothing starts with a minus), and so is the label of level 5, where the question is which number is off.
- SB-02: **First, plant.** A bed with eight holes. Tapping a hole plants beans up to it, and tapping the last planted one takes it out. A finger that slides along the bed plants up to where it is.
- SB-03: **Then, every season.** Four cards, each with a picture and few words: "Each plant turns into 2", "Each plant turns into 3", "The whole patch gets 2 more", "The whole patch gets 3 more". Tapping one picks it, and so does carrying it to the player's patch on the paper. The one that is picked has a gold edge and a tick in the blue of the steps' numbers, never in the green that says something is right. What is new is drawn a lighter green, on a card and in a bed.
- SB-04: The paper shows the goal (SB-05) and the player's patch: how many at the start, and an empty bed for each of the two or three seasons to come (SB-20). They stay empty until Submit, and have a dashed edge once Submit is live. Submit is live with something planted and a card picked.
- SB-05: **The goal is right over the patch** on the paper, in the same frame as on the banner and with nothing more in it, `plants = 3 × 2^seasons`, and beside "Your patch" where the paper is low. The patch has no rule of its own there until Submit, because to turn a card into a number in a rule is the player's work.

## 3. What happens
Three seasons go by, or two (SB-20), bed under bed over the whole scene, each with a coral tag for what the season did (`×2`). The sum on the paper grows with them. What comes up does so out of what was there before: one plant becomes two, new ones join the patch, or a mouse runs in and some are gone. At the end of a miss the player's beds make room, and what the rule asks for stands beside them, with a tick between two that are the same and ≠ between two that aren't; the number that wants another look is lit from behind, in the rule that the player's patch follows (SB-06). At level 5 no number is lit, because which one is off is what the player has to find: there the first season that isn't alike is ringed in the scene. When it is right there is no second row to show.

| Result | What the player sees | Chien says |
|--------|----------------------|------------|
| Right | Every bed is as the rule says, the last one in gold | "Yes. It grew just as the rule says." |
| The start is off | The first beds differ already | "Not yet. The rule's start is another number." |
| What happens each season is off | The first beds match and the next ones don't | "Not yet. The start is right. Look at the seasons." |
| Both | | "Not yet. Look at what each number does." |

At level 3 one miss has a line of its own (SB-23), and level 5 has its own two (SB-25).

- SB-10: **Why.** The rule written out: `3 × 2 × 2 × 2 = 24`, or `3 + 2 + 2 + 2 = 9`. After a miss it is the player's own that is written out, with what the rule comes to under it. What is written is always true: mice can't eat more than there is, so theirs ends at nothing (`13 − 10 − 3 = 0`), and where the player's patch doesn't come out whole it is `37 × 0.8 × 0.8 ≈ 24`, with "about" before the count of its bed.

- SB-06: **What becomes of the goal.** When the patch has followed the rule, its frame on the paper turns solid gold. After a miss it stays in dashes, since it isn't reached, and right under it stands the rule that the player's patch really follows, on white in a red frame with "yours" beside it. Both are written the same way round, so that they can be compared number by number; only a rule that takes away can't be turned. Where the mice have had all the plants before the end there is no such rule, and the sum alone says it.

## 4. Levels
| Level | What is new |
|-------|-------------|
| 1 | A start and what happens each season |
| 2 | The same two numbers in every arrangement: `3 × 2^s`, `2 × 3^s`, `3 + 2 × s`, `2 + 3 × s` |
| 3 | Old plants live on, so "each plant adds one" is a doubling |
| 4 | Losses and shares: mice eat a fifth, so the number is 0.8 |
| 5 | The patch went wrong: change the one number on the label that explains it |

The banner is "Follow this rule:" with the rule after it, and the second line "Plant the start. Pick what every season does." At level 5 it is "This label isn't true. Fix one number." and "Make it match what grew." There the goal is no rule but what grew, which fills the scene, so nothing on the banner or the label is framed as one.

- SB-20: Three seasons go by, or two where a third would take the rule past 100 plants or wouldn't come out whole. No bed the rule asks for has more than 100 plants. The player's own can have more: it is drawn full, with 100, and its count says how many there would be. Where any bed of a round has more than 30, all of them have small plants in rows of ten, so that more never looks like fewer. Rounds with multiplying and with adding come up about as often at every level; at level 4 three in five multiply.
- SB-21: Level 1: starts from 2 to 8, multipliers 2 to 4, amounts added 2 to 6. The start and the other number are never the same, at levels 1 to 3 and 5, so that it shows which was taken for which. The cards have the rule's number and one next to it (never 1), each as "turns into" and as "gets more". The four lie in any order.
- SB-22: Level 2: pairs of different numbers from 2 to 5. The four cards have both numbers both ways, so only the arrangement in the rule tells them apart.
- SB-23: Level 3: the cards say "Each plant stays and adds 1", "... adds 2", "The whole patch gets 1 more" and so on. For `3 × 2^s` it is "stays and adds 1", and for `3 + 2 × s` "The whole patch gets 2 more". "Stays and adds" the rule's own number is always one of the four. The usual four are that number and the one below it, both ways; in some rounds three are "stays and adds" and one is the whole patch's, or the number above it is there, so that the smallest isn't always right. A card that would grow the same as the right one is never there. Chien, where the player took the rule's own number (stays and adds 2 for times 2): "Not yet. The old plants are still there too."
- SB-24: Level 4: starts of 10 to 100, planted from two bags, ten beans and one bean at a time, in rows of ten, by a tap on a bag or by carrying it to the bed. Two more buttons take out ten or one. Cards: "Mice eat a fifth of them", "Mice eat 8 of them", "Mice leave a fifth", "A quarter more come up", "8 more come up" and the like: always one with the rule's share, one with the share turned round, and two with a number of plants, one of which is right for the first season only and the other for the second only. The share turned round is "leave" for "eat" and the other way about, and "eat" for "more"; half eaten and half left are the same, so 0.5 has "Half as many again come up". Every season comes out whole: 0.5, 0.8, 0.75, 0.9, 0.2, 0.25, 1.5, 1.25 and 1.2 with starts that allow it. 0.2 and 0.25 are there so that "Mice leave a fifth" is right at times (HS-15). For the same reason two rounds in five have the same four cards and a rule that adds or takes away one of the two numbers on them, `50 − 10 × seasons`, so a card with a share isn't always the one.
- SB-25: Level 5: what really grew in the scene, three or four beds with their counts, and the label on the paper, its two numbers in plain ink in boxes that can be pressed. Exactly one number on the label is off: the start or the one that repeats. Tapping it selects it, and an arrow up and one down change it, from 1 to 9; dragging it up or down does too. "Tap a number" stands over the arrows until one is picked. What was printed stays beside a changed number, crossed out. It is off by one or two, the start as often as the other. Both can be changed, and changed back; Submit is live once the label isn't as it was printed. The rule's kind is never wrong, and the numbers are the small whole ones of level 1. In harder rounds the first bed is covered with straw, so the start has to be worked back from the first season. While the straw is on all plants are the same green, so the start can't be counted off the beds after it; once it is off, what was new each season is lighter again. Chien: "Yes. Now the label is true.", "Not yet. Your label would grow like this." From Submit on the player's label grows its own row of beds beside the real one, right or not.
- SB-26: Fixed first rounds:

| Level | The rule | Right |
|-------|----------|-------|
| 1 | `3 × 2^seasons` | 3 beans, each plant turns into 2 |
| 2 | `2 + 3 × seasons` | 2 beans, the whole patch gets 3 more |
| 3 | `3 × 2^seasons` | 3 beans, each plant stays and adds 1 |
| 4 | `50 × 0.8^seasons`, two seasons | 50 beans, mice eat a fifth: 40, 32 |
| 5 | Label `4 × 2^seasons`; it grew 4, 12, 36 | The 2 becomes 3 |

- SB-27: Harder as it goes: smaller numbers first; at level 4 halves, then quarters, then fifths and tenths; at level 5 the first bed in sight, then covered. The same rule never comes twice running, however its cards lie.

## 5. Words
- SB-30: Learn how uses paper cranes, never plants:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Where it starts | 6 cranes on a shelf, `6 + 7 × days` | "Before any day goes by there are 6. That is the start, wherever it stands." |
| 2 | The same more each day | 6, 13, 20, and the rule under the shelf | "+ 7 × days means 7 more every day: 6, 13, 20." |
| 3 | The same times each day | 1, 10, 100 dots, and `1 × 10^days` under the shelf | "10 raised to the days means 10 times as many every day." |

- SB-31: Learn more:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | The words for it | Both rules with their numbers named | "The fixed numbers in a rule are its *parameters*." |
| 2 | In a line | `6 + 7d` on a graph | "In a line one is the *start* and the other the *slope*." |
| 3 | In a power | `1 × 10^d` on a graph | "In a power one is the start and the other the *growth* *factor*." |

  No round starts with 6 and adds 7, or multiplies by 10 (TS-35).
- SB-32: **For real?** Heading: "Do seeds really get saved?"

| Picture | Heading | Words |
|---------|---------|-------|
| Shelves of jars in a cold room | Kept cold and dry | "Seed banks keep seeds of thousands of kinds of plants." |
| A tray where most seeds have sprouted | They get old | "When too few still sprout, some are planted to make new ones." |
| A date palm beside a very old pot | Some wait a long time | "Six date palms grew from seeds about 2,000 years old." |

  Last line: "A real bean plant makes many more than two. This gardener keeps only a few."

## 6. On the screen
- SB-40: Wide: the bed over the cards on the left, the paper at the right. Upright: bed, cards two by two, paper. The two questions "How many at the start?" and "And then, every season?" stand over the bed and the cards, numbered 1 and 2, with "Tap to plant." or "Plant from the bags." where there is room. The rule says "plants =" on the banner and on the paper. In a narrow window it is only on the one that has room for it, and not at all in the lowest with a notch. In the lowest window a card has its words alone, the banner at levels 1 to 4 has the rule and not its second line (the numbered questions say the same), and at level 5 "The label" gives its room to "Tap a number".
- SB-41: By keys and by ear: the bed is a slider for how many are planted; a card is a button that says its words. The numbers on level 5's label are its "first" and "second" number, because which one is the start is the player's to say. The job is said as "The goal is a patch that follows this rule: plants equal 3 times 2 to the power of the seasons." The result reads both rows of numbers, and after a miss the rule that the player's patch follows.
- SB-42: Sounds: soft earth as a bean goes in, beans pouring from the bag of ten, a rustle for each season, or little feet where the mice eat, and over it a note that is higher the more there are.

## Sources
Regrowing seed: Crop Genebank Knowledge Base, regeneration guidelines. Old date palm seeds: Sallon and others, *Science Advances*, 2020 (PMC7002127).
