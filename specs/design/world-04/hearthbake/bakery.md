# Bakery (Hearthbake, World 4) — paper design

Status: **proposal** — Dec 20, 2026. The first stall to be designed end to end (owner, Dec 20: "I like this! This will work"). Nothing here is decided until the owner says so; the open choices are in §12. Sketches: `../sketches/bakery-room.svg`, `scoop-and-pour.svg`, `oven-results.svg`, `keeper-hollis.svg`. Look and palette: `../look.md`.

| | |
|---|---|
| Stall id | `bakery` (`specs/worlds/world-04.yaml`) |
| Skill | `w04.nf.fraction-equivalence`, "Why equivalent fractions work" (4.NF.A.1) |
| Open on arrival | Yes. Its only prerequisite, `w03.nf.equivalent-fractions`, is in World 3 |
| Leads to | Pizza Counter and Coin Counter, both in Hearthbake, so it opens walks inside the town, not a road |
| The decision | How many scoops (or eggs, or rows) make the amount the recipe asks for |

## 1. The idea
The player is the new pair of hands in a busy bakery. Every round is one batch of bread. The recipe asks for an amount in one fraction; the only measure to hand is a different size. The player lines up the measures on the board, tips them into the bowl, and the oven shows what that did. The math is the count: 3/4 cup with a 1/8 scoop is 6 scoops because 3/4 = 6/8. Nothing else on screen gives the count away (TS-10).

Why bread works for this skill: real bakers measure, real recipes fail in visible ways when the measure is off, and the failure is funny rather than shaming. Too little flour and the dough spreads into a flat pale puddle. Too much and it bakes into a small hard brick. Both are true to life, so there is no magic in the result (AD-04).

## 2. The keeper: Hollis, the head baker
Sketch: `keeper-hollis.svg`.
- **Who:** Hollis runs the ovens and has been up since four. Brisk, warm, a little dry. Talks in jobs, never in questions. Has a pencil behind one ear for the recipe cards.
- **Look (period, about 1900):** white cotton apron over a rolled-sleeve shirt, a soft white cotton baker's cap (not a tall chef's toque, which belongs to restaurant kitchens), forearms dusted with flour, a linen towel over one shoulder. Sturdy, not cartoonish.
- **Habits that become animation:** dusts hands together (flour puff) before speaking; taps the recipe card with the pencil; knocks on a brick loaf with two knuckles; leans on the oven peel while waiting.
- **Voice:** short, practical, kind. No exclamation marks (`specs/mechanics/tier-adventure.md` §3.6). Every line is read aloud with captions.

## 3. The room
Sketch: `bakery-room.svg`. Landscape, one screen, no scrolling. Left to right:

| Zone | What's there | Role in play |
|------|-------------|--------------|
| Door and window | Shop door with a brass bell; window onto the street, striped awning outside, loaves cooling on the sill rack | Exit (always live); finished loaves pile up here as a record of the visit |
| Back wall, left | Shelves of sacks (flour, rye, sugar) stencilled with their weights; the measuring cups hang on hooks | The source: tap the sack to fill the scoop |
| Back wall, centre | The chalk slate: "3/4 = 6/8" and the other equalities this player has found | Notation, kept as a reminder (TS-09) |
| Work table (centre, the play area) | Recipe card on a spike at the left end, the scoop board (a row of slots), the mixing bowl at the right end | The decision happens here |
| Brick oven (right) | Domed brick oven, iron door, ember glow under the arch, a wooden peel leaning on it | The result happens here |
| Hollis | Stands behind the table, between the board and the oven | Gives the job, reacts, teaches |

Layout rules: the table fills the lower half and is at least 60% of the width; the **Into the bowl** button sits bottom right in the thumb zone; every tap target is at least 48 by 48. The bowl is an opaque crock, so the player cannot pour and watch a line: the count is committed before anything is poured.

## 4. One round, step by step
1. **Job.** Hollis gives the batch: "Next batch is the white loaf. Three quarters of a cup of flour. The quarter cup's gone next door with the cake order, so all we've got is the eighth." The recipe card shows **3/4 cup flour**; the scoop's handle is stamped **1/8**.
2. **Build.** The player taps the flour sack. The scoop dips, comes up heaped, and a knife levels it (a real habit of the period: level measures were popularised by Fannie Farmer's cookbook, 1896). The full scoop lands in the next slot on the board. Tapping a full scoop tips it back into the sack (free undo).
3. **Commit.** The player taps **Into the bowl**. All the scoops tip in, one after another, with a puff of flour; Hollis stirs; the dough goes onto the peel and into the oven.
4. **Result.** The oven door opens on a short time-lapse of the loaf. Exact: it rises. Off: it doesn't, in a way that shows which direction and by how much (§7).
5. **Why.** The glass measuring cup comes down from its hook beside the bowl and the player's scoops stack into it, one by one, against the recipe's line. On an exact round the chalk writes **3/4 = 6/8** on the slate.
6. **Next.** Hollis has the next batch ready. The player can leave by the door at any point, including mid-pour (TS-08).

## 5. Notation moments
Taught in full on the first visit, then kept on the objects (TS-09). Each is read aloud on tap.

| When | Object | What is taught |
|------|--------|----------------|
| First round | Recipe card, **3/4 cup** | "Three quarters, also said three fourths. The bottom number says the cup is split into 4 equal parts. The top number says take 3 of them." The card shows a small cup drawn in four parts, three shaded. After the first visit the drawing folds away; tapping the fraction brings it back. |
| First round | Scoop handle, **1/8** | "This scoop holds one eighth. Eight of them fill the cup." |
| First exact result | The slate, **3/4 = 6/8** | "Six eighths is the same amount of flour as three quarters. Same flour, smaller scoops." The equals sign between two fractions is the new notation: different numbers, same amount. |
| First egg round (tier 3) | Recipe card, **3/4 dozen** | "A dozen is 12. Three quarters of a dozen." The egg tray has 12 hollows in 3 rows of 4, so a row is 1/3 dozen and a column is 1/4 dozen. |
| First old-book round (tier 4) | A yellowed recipe page, **6/8 cup** | "The old book writes it the long way. 6/8 is 3/4." The slate gets the equality the other way round: **6/8 = 3/4**. |

The slate keeps every distinct equality the player has made, in chalk, newest at the bottom (a record of facts found, not a count or score; it shows no total).

## 6. Rounds and challenge levels
Each round is generated at random inside the current challenge level (TS-11). The level rises the longer the player stays and the better they do (TS-12); one proposal for how is in §8. Rounds never run out (TS-13).

Denominators come from real measures, so the numbers are never arbitrary: cups split into halves, quarters and eighths; eggs come by the dozen (twelfths, and through the tray's rows, thirds, quarters and sixths). 4.NF.A.1 also lists fifths, tenths and hundredths: tenths and hundredths are the Coin Counter's job, and fifths are an open choice (§12).

| Level | Name | Rounds look like | Answers |
|-------|------|------------------|---------|
| 1 | **The whole cup** | A whole cup or a unit fraction with a scoop half or a quarter its size: 1 cup with 1/2, 1 cup with 1/4, 1/2 with 1/4, 1/4 with 1/8 | 2 to 4 |
| 2 | **Eighths** | Non-unit amounts with the 1/8 scoop, and one step past a cup: 3/4 with 1/8, 1/2 with 1/8, 1 cup with 1/8, 5/4 cup (a big batch) with 1/4 or 1/8 | 4 to 10 |
| 3 | **Eggs by the dozen** | "1/4 dozen eggs", "1/2 dozen", "2/3 dozen", "3/4 dozen", "5/6 dozen": the player sets out single eggs from the basket into the 12-hollow tray | 3 to 10 |
| 4 | **The old recipe book** | The other direction: the amount is written in the small unit and the measure is bigger. 6/8 cup with the 1/4 cup; 4/8 with the 1/2; 8/12 dozen taken as whole rows of 4 from the tray (a row of 4 is 1/3 dozen) | 1 to 4 |
| 5 | **Pick the scoop** | The hooks hold two or three measures (say 1/2, 1/4, 1/3). Some can make the amount exactly and some can't: 2/3 cup can be made with the 1/3 cup but not with the 1/4. The player picks a measure, then the count | varies |

Rules for the generator:
- R-01: Every round has at least one exact answer with the measures shown. A level-5 shelf always includes at least one measure that cannot make the amount, so the choice matters.
- R-02: The same amount and measure never come up twice in a row.
- R-03: The scoop board has 12 slots, enough for every answer above (the largest is 10).
- R-04: The count the player commits is the decision. The game never shows a running total in the target's unit while they build.

**Secret goal (proposal): Fewest scoops.** On a level-5 round, made the amount with the fewest measures possible (3/4 with three 1/4 cups instead of six 1/8 scoops). Revealed on the folded-card moment, never announced in advance. The curriculum's existing secret goal for this skill ("Made an equivalent fraction without moving the shaded edge") fits the glass-cup reveal: the recipe's line never moves while the marks change.

## 7. Results
A miss shows up in the bread, never as a red X. The size of the miss shows in the size of the result, so the player learns which way to adjust.

| Result | When | What the player sees and hears | Hollis |
|--------|------|-------------------------------|--------|
| **Proper loaf** | Exact | Dough doubles in the oven, crust browns, steam curls when the door opens; the loaf crackles as it cools (real bread does this). It goes to the window rack, and sometimes a customer outside points at it | "That's a proper loaf." / "Hear it crackle? That's bread done right." |
| **A bit flat** | Short by one measure | The loaf rises a little, then slumps and spreads at the edges; pale top | "Not yet. A touch wet. Look at the glass cup." |
| **Pancake loaf** | Short by two or more | Wet dough spreads across the whole peel and bakes into a pale flat sheet; a soft "pfff" | "Not yet. That's a pancake. It wanted more flour." |
| **A bit tight** | Over by one measure | Rises less, top cracks open | "Not yet. A touch dry. Look at the glass cup." |
| **The brick** | Over by two or more | A small, dark, dense loaf; it lands on the table with a heavy thunk; Hollis knocks on it twice | "Not yet. You could build a wall with that one. Fewer scoops." |
| **Can't be done** (level 5 only) | The player picks a measure that can't make the amount and commits anyway | The glass cup shows the stack stepping over the line or stopping short of it, with no count that lands on it | "That cup won't land on two thirds. Try another off the hook." |

Eggs (level 3) follow the same pattern: too few eggs makes a crumbly, cracked loaf; too many makes a damp loaf with a sunken middle.

The glass-cup step (§4.5) runs after every result, exact or not. It is the model the skill asks for ("using models", 4.NF.A.1): the same line, reached by 6 small scoops or 3 bigger ones.

## 8. Meter and threshold (proposal)
TS-15 leaves star requirements open; the owner asked that each stall set its own. This is one proposal for the Bakery, for the owner to accept, change or drop. Nothing here is shown to the player as a counter, streak or timer.

| Star | Proposal |
|------|----------|
| ★ | First proper loaf (any exact round) |
| ★★ (opens the walks to Pizza Counter and Coin Counter) | Five proper loaves in a row at level 3 or above, without the glass-cup hint before committing |
| ★★★ | On a later day, the first three rounds of the visit are proper loaves at level 4 or 5 (the understanding held up over time, constitution §4) |

Challenge level (proposal): start at 1; move up a level after three proper loaves in a row at the current level; move down one after three misses in a row. A returning player starts one level below where they left off.

Hint as a tool (tier-adventure §3.6): Hollis offers "Want the glass cup out?" after two misses in a row. Before committing, the glass cup then shows the recipe's line with the scoop's marks. A round finished with the hint still makes a proper loaf but does not count toward ★★ or ★★★ (constitution §4, "without hints").

## 9. Motion beats
Short, physical and funny. Everything collapses to a simple crossfade under reduced motion.

| Moment | Motion |
|--------|--------|
| Enter | Door swings in, bell jiggles; dust motes drift in the light from the window; heat shimmer over the oven mouth (ambient, loops) |
| Greeting | Hollis looks up from kneading, dusts hands, small flour puff |
| Fill scoop | Scoop dips into the sack, comes up heaped, knife swipes it level, scoop drops into its slot with a small settle |
| Undo | Tapped scoop tips back into the sack |
| Into the bowl | Scoops tip in one by one, left to right, each with a puff; spoon stirs three turns; dough plops onto the peel |
| Oven | Peel slides in, door shuts; a time-lapse in the oven mouth shows the dough rising, or spreading, or not moving |
| Proper loaf | Door opens on a burst of steam, golden loaf slides out, crust crackles, loaf hops onto the window rack |
| Pancake | Sheet of pale dough droops off both ends of the peel |
| Brick | Small dark loaf drops with a thunk; table shakes once; Hollis knocks on it |
| Glass cup | Cup lowers from its hook; ghost scoops stack into it one at a time; the recipe's line glows; chalk writes on the slate (on exact rounds) |
| Leave | Bell; door closes; a short walk-out onto the street |

## 10. Sound beats
| Moment | Sound |
|--------|-------|
| Door | Brass shop bell, two jingles |
| Ambient | Low fire crackle from the oven, muffled street through the window (cart wheels on cobbles, a distant steam whistle from the river) |
| Fill scoop | Soft dig into flour, a scrape as the knife levels it |
| Scoop into slot | Light wooden tock |
| Into the bowl | Flour whumps, spoon on crockery |
| Oven door | Iron latch and hinge |
| Proper loaf | Crust crackle; the counter bell rings once |
| Pancake | A soft deflating "pfff" |
| Brick | Heavy thunk, then two knocks |
| Chalk | Chalk on slate, squeak on the stroke of the fraction bar |
| Secret goal | The shared four-note discovery motif (tier-adventure §3.5) |
| Music | Quiet; a small parlour piano or concertina tune that belongs to Hearthbake (`../look.md` §4). Ducks under speech |

## 11. Copy, read-aloud and access
- Jobs, not questions: "Line up enough scoops to make three quarters of a cup." Never "How many eighths are in 3/4?"
- Not-yet lines name what to look at; never "wrong", "incorrect", "try again", or exclamation marks.
- Every fraction is read aloud on tap, both ways where they differ ("three quarters", "three fourths").
- Fractions on objects are set in the numeral face, stacked with a horizontal bar (3 over 4) on cards and the slate, and inline (3/4) only in captions. Never in a decorative face.
- Results are never colour-only: flat, domed and brick loaves differ in shape and sound.

## 12. Open choices (the owner's)
1. **Keeper.** Hollis as described, or another character (a family bakery, an apprentice the player helps)?
2. **Era.** The room assumes World 4 is a river valley around 1900 (`../look.md`). If the world changes, the bakery's tools change with it.
3. **Fifths.** Leave fifths out of the Bakery (no real kitchen measure uses them), or add a level that needs them, for example butter cut from a block marked in fifths?
4. **Two ingredients in one batch.** Dropped from the rounds above because it makes two decisions in one round (TS-10). Keep it out, or allow it as a late level?
5. **Meter and threshold** in §8: accept, change, or leave for later.
6. **Hint rule.** Should a hinted loaf count toward stars at all?
7. **The slate.** Keep the chalk list of equalities found, or keep only the latest one?
