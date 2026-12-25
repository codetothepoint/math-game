# Bakery (Octus Valley, World 4) — paper design

> **Superseded in parts (Dec 22, 24 and 25, 2026, owner's playtests).** How the player answers is now the equation board (`specs/equation-building.md`) and build v2 of `specs/stalls/w04-bakery.md`. Superseded here: the tray, the sack tap, the board of measures and **Into the bowl** (§3 layout rules, §4 steps 2 and 3, R-03's tap rules, R-04's tray wording); every line read aloud or spoken (§2 Voice, §5 "read aloud on tap", §11's speech); and "Every line is read aloud with captions". What few words there are, are printed. Also superseded, since the owner played the v2 mockup (Dec 24): Ada's spoken job (§4 step 1) and "Jobs" copy (§11), now one opening line (BK-60); the teaching on the first visit (§5's "What is taught" lines), now an optional lesson (BK-62, BK-133 to BK-135), with the card's drawing and the slate kept (BK-132, BK-70); Ada's result lines in §7, now a few words each (BK-43, BK-44); "Not-yet lines name what to look at" (§11), now what the bread did (TS-32); waiting for the why step before the next batch (§4 step 6), BK-36; the batch being rolls, biscuits or a cake (§1, §4 step 1), now a loaf, or a cake for eggs, BK-24; the sound list and music in §10 where BK-100 and BK-103 change them; §9's "Fill scoop" and "Undo", since the scooping now comes after Submit (BK-41, BK-110); and "Never in a decorative face" (§11) for the board's chalk writing (EQ-27). Build v2 also changes these rules, each marked there as the owner's decision or a proposal, and each replacing the design's text for that rule: level 1's board arrives with as many slots as the count (against R-03's fixed slot count, §1's "Nothing else on screen gives the count away" and R-04's "The count the player commits is the decision": at that level the decision is which measure) and, after its first round, a second measure on the bench (against §3's "only the measure in play"), BK-25 and BK-26; a fixed first round at each level (against §6's "Each round is generated at random"), BK-27; mixed measures allowed on one board (against §6's "One measure per round"), BK-46, and the slate line for them, BK-70; the first round ever counting toward nothing, neither a star nor the climb or fall (against §8), BK-25, BK-82. Otherwise the story, the rounds and their pool, the results, the why step, the slate and the meter still stand. The look (§2 "Sturdy, not cartoonish", and Ada's clothes there) gives way to the cartoon direction the owner likes: `specs/art-direction.md` AD-09. Dec 25: the Leave button (§4 step 6) is now the back chevron (BK-79), the star meter (§8) is counted but has no place on screen yet (BK-86), the egg level (§6) waits for its drawings (BK-28), and the town's music (§10) is the player's own pick of tune (BK-103).

Status: **proposal** — Dec 20, 2026. The first stall to be designed end to end (owner, Dec 19: "I like this! This will work"). Nothing here is decided until the owner says so; the open choices are in §12. Sketches (rough; where a sketch and this text differ, the text wins): `../sketches/bakery-room.svg`, `scoop-and-pour.svg`, `oven-results.svg`, `keeper-ada.svg`. Look and palette: `../look.md`.

| | |
|---|---|
| Stall id | `bakery` (`specs/worlds/world-04.yaml`) |
| Skill | `w04.nf.fraction-equivalence`, "Why equivalent fractions work" (4.NF.A.1) |
| Open on arrival | Yes. Its only prerequisite, `w03.nf.equivalent-fractions`, is in World 3 |
| Leads to | Pizza Counter and Coin Counter, both in Octus Valley, so it opens paths inside the town, not a road |
| The decision | How many measures (scoops, cups or eggs) make the amount the recipe asks for |

## 1. The idea
The player is the new pair of hands in a busy bakery. Every round is one small batch (rolls, biscuits, a cake). The recipe asks for an amount in one fraction; the only measure to hand is a different size. The player lines up the measures on the board, tips them into the bowl, and the oven shows what that did. The math is the count: 3/4 cup with a 1/8 scoop is 6 scoops because 3/4 = 6/8. Nothing else on screen gives the count away (TS-10).

Why bread works for this skill: real bakers measure, real recipes fail in visible ways when the measure is off, and the failure is funny rather than shaming. Too little flour and the dough spreads into a flat pale puddle. Too much and it bakes into a small hard brick. Both are true to life, so there is no magic in the result (AD-04).

## 2. The keeper: Ada, the head baker
Sketch: `keeper-ada.svg`.
- **Who:** Ada runs the ovens and has been up since four. Brisk, warm, a little dry. Gives jobs, never quiz questions.
- **Look (period, about 1900):** a Black woman with her hair in two round puffs, one of them dusted with flour (owner, Dec 21: "make Hollis a Black woman and change the name to Ada. She needs two puffs in her hair with flower dusting one of the puffs"; read as flour). White cotton apron over a rolled-sleeve blouse, forearms dusted with flour, a red-striped linen towel over one shoulder. No cap, so the puffs show, and no pencil (owner, Dec 21). Sturdy, not cartoonish. Casting follows the owner's rule in `../../README.md`.
- **Habits that become animation:** dusts hands together (flour puff) before speaking; taps the recipe card with a floury finger; knocks on a brick loaf with two knuckles; rests both floury hands on the table while waiting.
- **Voice:** short, practical, kind. No exclamation marks (`specs/mechanics/tier-adventure.md` §3.6). Every line is read aloud with captions.

## 3. The room
Sketch: `bakery-room.svg`. Landscape, one screen, no scrolling. Left to right:

| Zone | What's there | Role in play |
|------|-------------|--------------|
| Door and window | Shop door with a brass bell; window onto the street (the striped awning is on the shop front, seen from the street, not indoors); a small cooling rack on the sill, drawn as a sprite (`bakery-art.md` §7) | Scenery; the exit is the Leave button in the interface, always live (`../../canvas.md` CV-05). The rack holds at most 3 loaves; customers outside buy them, so it never grows into a tally |
| Back wall, left | Shelves of sacks (flour, rye, sugar) stencilled with their names; a row of hooks, bare but for the measures not in use | Scenery. The source and the measures in play are on the tray (`../../canvas.md` CV-05): the open sack and, in levels 1 to 4, only the measure in play, which is the job's premise ("all we've got is the eighth"). |
| Back wall, centre | The chalk slate: "3/4 = 6/8" and the other equalities this player has found | Notation, kept as a reminder (TS-09) |
| Work table (centre, the play area) | The recipe card on its spike, standing on the table's back edge at Ada's left; the mixing bowl at the table's back edge in front of Ada, its rim in the stage; the rest of the table is covered by the tray in play | The decision happens here. The card and the bowl are scene sprites placed in the stage (`bakery-art.md` §5, §7); the card is a read-aloud object with an enlarged hit area. The sack, the measure, the board and the button are drawn on the tray in screen space so they keep their size on every screen (`../../canvas.md` CV-05) |
| Brick oven (right) | Brick bread oven built into the wall, arched mouth with an iron door, ember glow inside; the peel is a sprite, brought out to load and unload the oven (round 1 of the art replaced the free-standing dome, which read as a pizza oven; `bakery-art.md`) | The result happens here |
| Ada | Stands behind the table, between the board and the oven | Gives the job, reacts, teaches |

Layout rules: the table runs the full width along the bottom of the screen; the scoop board has the level's number of slots (R-03), each slot at least 56 by 56 (a slot is a tap target for undo; tier-adventure §3.3), in one row on a one-row tray and split evenly over two rows otherwise (`../../canvas.md` CV-06); the **Into the bowl** button sits at the tray's right end on a two-row tray and in the top right corner on a one-row tray, and stays disabled until at least one measure is on the board. The bowl is an opaque crock with no marks, so the player cannot pour and watch a line: the count is committed before anything is poured. The button and other chrome are interface, not world art; their tokens are open while `specs/art-direction.md` §4 is settled, so the sketches draw them plainly.

## 4. One round, step by step
1. **Job.** Each round is one small batch: a tray of rolls, a pan of biscuits, a cake. (The big daily bread is weighed on the scale; small batches go by the cup.) Ada: "Tray of rolls next. Three quarters of a cup of flour. The quarter cup's gone next door with the cake order, so all we've got is the little eighth." The recipe card shows **3/4 cup flour**; the small brass scoop is stamped **1/8** (it holds two tablespoons, which is an eighth of a cup).
2. **Build.** The player taps the open flour sack at the left end of the tray. The scoop dips, comes up heaped, and a knife levels it (a real habit of the period: level measures were popularised by Fannie Farmer's cookbook, 1896). The full scoop lands in the next slot on the board. Tapping a full scoop tips it back into the sack (free undo).
3. **Commit.** The player taps **Into the bowl**. All the scoops tip in, one after another, with a puff of flour; Ada stirs; the dough goes onto the peel and into the oven.
4. **Result.** The oven door opens on a short time-lapse of the loaf. Exact: it rises. Off: it doesn't, in a way that shows which direction and by how much (§7).
5. **Why.** Ada takes a glass measuring jug (2 cups) off its hook beside the bowl, shown in a close-up panel (`../../canvas.md` CV-08): one jug is marked in eighths (it serves the 1/2, 1/4 and 1/8 measures), another in thirds. The player's measures are shown stacking into it, one by one, against the recipe's line (the stacking and the glowing line are interface overlays on a real object, not something happening in the room). Egg rounds use the egg tray instead (§5). On an exact round Ada chalks the equality on the slate, for example **3/4 = 6/8**.
6. **Next.** Ada has the next batch ready. The player can leave with the Leave button at any point, including mid-pour (TS-08).

## 5. Notation moments
Taught in full on the first visit, then kept on the objects (TS-09). Each is read aloud on tap.

| When | Object | What is taught |
|------|--------|----------------|
| First round | Recipe card, **3/4 cup** | "Three quarters, also said three fourths. The bottom number says the cup is split into 4 equal parts. The top number says take 3 of them." The card shows a small cup drawn in four parts, three shaded. After the first visit the drawing folds away; tapping the fraction brings it back. |
| First round | Scoop handle, **1/8** | "This scoop holds one eighth. Eight of them fill the cup." |
| First exact result | The slate, **3/4 = 6/8** | "Six eighths is the same amount of flour as three quarters. Same flour, smaller scoops." The equals sign between two fractions is the new notation: different numbers, same amount. |
| First egg round (level 3) | Recipe card, **3/4 dozen** | "A dozen is 12. Three quarters of a dozen." The card's drawing is a bar split into 4 parts, never 12 eggs. Eggs come from a deep unmarked basket that never shows how many are left, onto the board, then into the opaque bowl, like flour. In the "why" step the eggs are laid into the 12-hollow tray (3 rows of 4, so a row is 1/3 dozen and a column is 1/4 dozen) against the recipe's line, and the slate writes **3/4 = 9/12**. |
| First old-card round (level 4) | One of Ada's old cards, **6/8 cup** | "I wrote these when the eighth was the only scoop we had, so they count in eighths. The quarter cup is back now. 6/8 is 3/4." (The line names whichever measure is in play; only that one is on the tray.) The slate gets the equality the other way round: **6/8 = 3/4**. |

The slate shows the latest four equalities the player has made, in chalk, newest at the bottom; an older line is rubbed out to make room (a few facts, never a growing list or a total). While a round is in play, any line whose value equals the job's amount is rubbed to a smudge, so the slate never answers the round in front of the player; it is chalked back in at the result.

## 6. Rounds and challenge levels
In this file, "level" always means challenge level, not a stall. Each round is generated at random inside the current challenge level (TS-11). The level rises the longer the player stays and the better they do (TS-12); one proposal for how is in §8. Rounds never run out (TS-13).

Denominators come from real measures, so the numbers are never arbitrary: cups split into halves, thirds, quarters and eighths; eggs come by the dozen (twelfths, with thirds and quarters through the tray's rows and columns). 4.NF.A.1 also lists fifths, sixths, tenths and hundredths: tenths and hundredths are the Coin Counter's job, sixths appear only as dozens (5/6 dozen), and fifths are an open choice (§12). Amounts stay at a cup or less; mixed numbers (1 1/4 cups) belong to the Juice Stand's skill. Level names are internal; the player never sees a level ladder. The lists below are the whole pool for each level: equivalence with real kitchen measures is a small set of facts, so the meter (§8) asks for a run of exact rounds across levels rather than many rounds of one; widening the pool is an open choice (§12).

| Level | Name | Rounds look like | Answers |
|-------|------|------------------|---------|
| 1 | **The whole cup** | A whole cup or a unit fraction, with a measure a half or a quarter its size: 1 cup with 1/2, 1 cup with 1/4, 1/2 with 1/4, 1/4 with 1/8 | 2 to 4 |
| 2 | **Eighths** | Bigger counts with the 1/8 scoop: 1/2, 3/4 or 1 cup. Thirds come through eggs (2/3 dozen) and as the measure that won't fit at level 5, since in this set of measures only the 1/3 cup divides a third | 4 to 8 |
| 3 | **Eggs by the dozen** | Cake batches: "1/4 dozen eggs", "1/2 dozen", "2/3 dozen", "3/4 dozen", "5/6 dozen". The player sets out single eggs on the board, then tips them into the bowl | 3 to 10 |
| 4 | **Ada's old cards** | The other direction: the old card counts in eighths and the measure on the tray is bigger. 6/8 cup with the 1/4 cup; 4/8 with the 1/4; 4/8 with the 1/2; 8/8 with the 1/4 | 1 to 4 |
| 5 | **Pick the scoop** | Amounts 1/4, 1/2, 3/4 or 2/3 cup. The tray holds two or three measures from 1/2, 1/3, 1/4 and 1/8. Quarter amounts never have their own size on the tray: 1/2 cup with the 1/3, 1/4 and 1/8 (the 1/4 or 1/8 works, the 1/3 doesn't); 3/4 cup with the 1/2, 1/3 and 1/8 (only the 1/8 works). 2/3 cup comes with the 1/3 and the 1/4 or 1/8, so the smallest measure on the tray is not always the one that works. One measure per round: picking another tips the board back. The player picks a measure and sets the count | 2 to 6 |

Rules for the generator:
- R-01: Every round has at least one exact answer with the measures shown. A level-5 tray always includes at least one measure that cannot make the amount, so the choice matters.
- R-02: The same amount and measure never come up twice in a row.
- R-03: The board shows the level's largest answer plus 2 slots: 6 at levels 1 and 4, 10 at level 2, 12 at level 3, 8 at level 5. The count is the same for every round of a level, so it says nothing about the round's answer, and it keeps the folded phone's one-row tray narrow enough (`../../canvas.md` CV-06). The player can fill only as many slots as the board has or the 2-cup jug holds, whichever is fewer (the jug holds 4 of the 1/2, 6 of the 1/3, 8 of the 1/4, 16 of the 1/8; the egg tray holds 12 eggs); a tap past the jug's limit does nothing and Ada says "That's all the jug holds." A tap on a full board does nothing and Ada says nothing. The board never shows the jug's limit in advance, so it can't be read as a half-way mark, and the jug in the "why" step never overflows.
- R-04: The count the player commits is the decision. The game never shows a running total in the target's unit while they build: the board, the bowl and the egg basket carry no marks.
- R-05: In levels 1 to 4 the measure's bottom number never equals the amount's bottom number as written (no 3/8 with the 1/8, no 2/3 with the 1/3), so the count is never just the top number. At level 5 a quarter amount never has its own size on the tray; a 2/3 amount does, because with real kitchen measures only the 1/3 cup divides a third. Neither "pick the smallest" nor "pick the matching bottom number" works on every level-5 round; what works every time is knowing which sizes go evenly into the amount, which is the point.
- R-06: Level 5 asks two things, which measure and how many. That is an exception to one decision per job (TS-10), proposed because choosing a measure that divides the amount is itself equivalence; it is an open choice (§12).

**Secret goal (proposal): Fewest scoops.** On a level-5 round, made the amount with the fewest measures possible (1/2 cup with two 1/4 cups instead of four 1/8 scoops). Revealed on the folded-card moment, never announced in advance. The curriculum's existing secret goal for this skill, `same-edge` ("Made an equivalent fraction without moving the shaded edge"), belongs to the old shading engine and has no player action here; adopting this design means replacing it with `fewest-scoops` in `specs/curriculum/worlds/world-04.yaml` and in `specs/mechanics/recipes/world-04.yaml`, which also names it (an open choice, §12).

## 7. Results
A miss shows up in the bread, never as a red X. The result is picked by how far the amount put in is from the recipe's amount, as a share of the recipe's amount (r = amount put in ÷ amount asked for), so a bigger miss always looks bigger and the player learns which way to adjust:

| r | Result |
|---|--------|
| exactly 1 | Proper loaf |
| from 3/4 up to (not including) 1 | A bit flat |
| below 3/4 | Pancake |
| above 1, up to 5/4 | A bit tight |
| above 5/4 | The brick |

For 3/4 cup with the 1/8 scoop: 5 scoops is a bit flat, 4 a pancake, 7 a bit tight, 8 a brick (`oven-results.svg`). For 1 cup with the 1/2 scoop, 1 scoop (r = 1/2) is a pancake.

| Result | When | What the player sees and hears | Ada |
|--------|------|-------------------------------|--------|
| **Proper loaf** | Exact | Dough doubles in the oven, crust browns, steam curls when the door opens; the loaf crackles as it cools (real bread does this). It slides onto the oven ledge; on wide screens it then goes on to the window rack and sometimes a customer outside points at it (scenery, `../../canvas.md` CV-04) | "That's a proper loaf." / "Listen to it crackle. That's bread done right." |
| **A bit flat** | Slightly short | The loaf rises a little, then slumps and spreads at the edges; pale top | "Not yet. A touch wet. Look at the glass jug." |
| **Pancake loaf** | Well short | Wet dough spreads across the whole peel and bakes into a pale flat sheet; a soft "pfff" | "Not yet. That's a pancake. It wanted more flour." Eggs: "Not yet. It wanted more eggs. Look at the tray." |
| **A bit tight** | Slightly over | Rises less, top cracks open | "Not yet. A touch dry. Look at the glass jug." |
| **The brick** | Well over | A small, dark, dense loaf; it drops onto the oven ledge with a heavy thunk; Ada knocks on it twice | "Not yet. You could build a wall with that one. Fewer scoops." Eggs: "Not yet. Too many eggs. Look at the tray." |
| **Can't be done** (level 5 only) | The player picks a measure that can't make the amount, whatever the count | The bread follows the bands above. In the glass jug, the stack steps over the line or stops short of it, and no count lands on it | Instead of the usual line: "That cup won't land on {the amount, read aloud}. Look at the other measures on the tray." |

Eggs (level 3) and old cards (level 4) follow the same bands; eggs show in a cake: too few eggs makes a crumbly, cracked cake; too many makes a damp cake with a sunken middle. A slight miss shows the proper cake in motion (a bit dry: it rises less and a crack opens; a bit damp: it settles a little as it cools); a big miss ends on the crumbly or sunken cake, so a bigger miss still looks bigger.

The glass-jug step (§4.5) runs after every result, exact or not. It is the model the skill asks for ("using models", 4.NF.A.1): the same line, reached by 6 small scoops or 3 bigger ones. Because a tap past the jug's limit is refused (R-03), every commit fits in the jug.

## 8. Meter and threshold (proposal)
TS-15 leaves star requirements open; the owner asked that each stall set its own. This is one proposal for the Bakery, for the owner to accept, change or drop. Nothing here is shown to the player as a counter, streak or timer.

| Star | Proposal |
|------|----------|
| ★ | First proper loaf (any exact round) |
| ★★ (opens the paths to Pizza Counter and Coin Counter) | Five proper loaves in a row at level 3 or above |
| ★★★ | Needs ★★. On a later day (a different calendar day from the last visit), after the player has reached level 4, the first three rounds of the visit are proper loaves at the level they restart at (the understanding held up over time, constitution §4) |

Stars are earned in order. Revisit: after ★★★, a visit on a later day whose first three rounds are not all proper drops the meter to ★★ until a later day's visit earns it back; paths, once open, never close (TS-05).

Challenge level (proposal): start at 1; move up a level after three proper loaves in a row at the current level, up to level 5; move down one after three misses in a row, never below 1. The climb and fall counts start over when the level changes; the ★★ run carries across level changes, so five proper loaves in a row at level 3 or above can span levels 3, 4 and 5. This is how "the longer the player stays and the better they do" (TS-12) works here. A returning player starts one level below where they left off, never below 1.

Hint as a tool (tier-adventure §3.6): after two misses in a row Ada offers "The glass jug's here if you want it." If taken, for that one round only, the jug shows the recipe's line with the measure's marks before committing. A hinted round still makes a proper loaf. It does not count toward the climb, the fall, ★★ or ★★★, and it does not break a ★★ run; it clears the miss count, so the offer comes back only after two fresh misses (constitution §4, "without hints").

## 9. Motion beats
Short, physical and funny. Under reduced motion each beat shows its end at once (BK-111).

| Moment | Motion |
|--------|--------|
| Enter | Door swings in, bell jiggles; dust motes drift in the light from the window; heat shimmer over the oven mouth (ambient, loops) |
| Greeting | Ada looks up from kneading, dusts hands, small flour puff |
| Fill scoop | Scoop dips into the sack, comes up heaped, knife swipes it level, scoop drops into its slot with a small settle |
| Undo | Tapped scoop tips back into the sack |
| Into the bowl | Scoops tip in one by one, left to right, each with a puff; spoon stirs three turns; dough plops onto the peel |
| Oven | Peel slides in, door shuts; a time-lapse in the oven mouth shows the dough rising, or spreading, or not moving |
| Proper loaf | Door opens on a burst of steam, golden loaf slides out, crust crackles, loaf sits on the oven ledge, then (on screens wide enough to show the window) hops onto the window rack; when the rack has 3, a customer at the window takes the oldest |
| Pancake | Sheet of pale dough droops off both ends of the peel |
| Brick | Small dark loaf drops onto the oven ledge with a thunk; the ledge shakes a little dust loose; Ada knocks on it |
| Glass jug | Ada lifts the jug off its hook and a close-up panel shows it (`../../canvas.md` CV-08); overlay scoops stack into it one at a time; an overlay marks the recipe's line; Ada chalks the slate (on exact rounds). Egg rounds lay the eggs into the tray instead |
| Leave | Leave pressed: the shop bell, then a short walk-out onto the street |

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
| Music | Quiet; a small parlour piano or concertina tune that belongs to Octus Valley (`../look.md` §4). Ducks under speech |

## 11. Copy, read-aloud and access
- Jobs, not questions: "Line up enough scoops to make three quarters of a cup." Never "How many eighths are in 3/4?"
- Not-yet lines name what to look at; never "wrong", "incorrect", "try again", or exclamation marks.
- Every fraction is read aloud on tap, both ways where they differ ("three quarters", "three fourths").
- Fractions on objects are set in the numeral face, stacked with a horizontal bar (3 over 4) on cards and the slate, and inline (3/4) only in captions. Never in a decorative face.
- Results are never colour-only: flat, domed and brick loaves differ in shape and sound.

## 12. Open choices (the owner's)
1. **Keeper.** Decided by the owner, Dec 21: Ada (§2). Still open: whether a second person works in the bakery (an apprentice the player helps), in keeping with the casting rule (`../../README.md`).
2. **Era.** The room assumes World 4 is a river valley around 1900 (`../look.md`). If the world changes, the bakery's tools change with it.
3. **Fifths.** Leave fifths out of the Bakery (no real kitchen measure uses them), or add a level that needs them, for example butter cut from a block marked in fifths?
4. **Two ingredients in one batch.** Dropped from the rounds above because it makes two decisions in one round (TS-10). Keep it out, or allow it as a late level?
5. **Meter and threshold** in §8: accept, change, or leave for later.
6. **Hint rule.** Should a hinted loaf count toward stars at all?
7. **The slate.** Keep the chalk list of equalities found, or keep only the latest one?
8. **Secret goal.** Replace the curriculum's `same-edge` goal for this skill with `fewest-scoops` (§6)?
9. **Known period liberties.** Fannie Farmer's 1896 cookbook describes measuring cups divided in quarters and thirds, levelled with a knife. This design adds a small brass 1/8 scoop (two tablespoons), a glass jug marked in eighths, and cup measures in a working bakery (for small batches only; big bread is weighed), batches of a cup or less (real batches are bigger, but this keeps the fractions at grade-4 size), and a live ember glow while baking (wood ovens had the fire raked out before loading). Keep these, or stay closer to the source?
10. **Level 5's two choices.** Keep level 5 as the one place a round asks two things (which measure, how many), or have the count fill itself once a measure is picked (R-06)?
11. **Pool size.** The rounds above are the whole pool, which is small. Widen it, for example with butter by the pound and ounce (16 ounces to the pound, real in 1900, though sixteenths go past the grade-4 list), or keep it small and rely on the run across levels?
12. **Paths inside the town.** ★★ opening the paths to the Pizza Counter and Coin Counter assumes in-town paths open the same way roads do, which the spec update still lists as open.
