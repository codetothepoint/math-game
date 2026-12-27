# Stall design: Loading Dock (World 4, Port Myriad)

Status: **a rough playable version is built** (§10 says what is in it). The owner and a player tried the first version on Dec 26, 2026, and the player got lost once some crates were loaded and others were left. "If this is about long division, I feel like we really need to clarify that we're breaking the problem down into smaller manageable problems." So the stall was reworked around that one idea, and nobody has played it as it is here. Every rule is a proposal, his to accept, change or drop, and none carries a mark. It teaches `w04.nbt.divide-by-one-digit`: up to four digits divided by one, with what is left over (4.NBT.B.6).

The town, the dock and the keeper are in `specs/design/world-04/port-ledger/port-myriad.md`. How a player sets a number is `specs/counter-wheels.md` (**CW-nn**). **TS-nn**, **GF-nn**, **EQ-nn** and **BK-nn** are as in `w04-warehouse-floor.md` (**WF-nn**), the stall beside this one.

Pictures, drawn from the running game: `specs/design/world-04/port-ledger/reference/loading-dock.png` (mid-round) and `loading-dock-round.png` (one round, step by step).

## 1. The job
Mary runs the dock. A boat has brought 137 crates, four trucks are backed up to the platform, and every truck has to get the same. The crane has one hook for each truck and gives them all the same number at once. The player sets the number and pulls the lever.

**One idea: every good lift breaks the big problem into a done part and a smaller new problem.** Give 30 each, and 137 splits into 120, done, and 17, the next problem. Give 4 each, and 17 splits into 16, done, and 1. One crate can't go round four trucks, so loading is finished, by itself. 30 + 4 = 34. The docket, the platform, the wheels and Mary all say this one thing, each in its own way. From level 4 the player does that last small problem too, and writes the 34 on the trucks.

**The decision** (TS-10) is how many every truck gets this time. There is no best way that the player has to find: 10 and 10 and 10 is as good as 30, and a bold first lift only makes the next problem smaller at once.

**How it differs from the others.** The Bakery is one answer, worked out and then sent. Warehouse Floor is its sister: there a floor is cut into easy parts that are all in view, and here a number is, one part at a time, each part gone from it before the next. The answer isn't guessed at the end. It is on the trucks, and from level 4 the player reads it off them (LD-20).

## 2. One round
- LD-01: **The boat.** The crates stand in the middle of the platform in stacks of a hundred, rows of ten and single ones, with a sign beside them that says how many. The trucks are empty. On the docket the job stands at the top, `137 ÷ 4`, and under it, framed, the problem to solve now: `137 ÷ 4 [  ] each`. The round is live at once (TS-31).
- LD-02: **A good lift.** The hooks go down together, each with the number on the wheels. The moment the crates are down, everything tells the same split:
  - On the docket the number parts into 120 and 17 with two short strokes, as in a number bond. The 120 goes to its own line, `120 ÷ 4 = 30` with a check mark, and steps back. The new problem, `17 ÷ 4 [  ] each`, comes up under it in the frame. It takes 1 second. The first split of level 2's first round takes 1.8, because it is the first that is the player's own.
  - On the platform the crates that stay slide together into a tidy pile of their own in the middle, and the sign turns over to `17`. It is a fresh, smaller job, and not something forgotten.
  - Each truck's plate counts up to 30, and Mary says what is next (LD-04).
  - The wheels go back to 0, and the ones that are too big for the new problem are shut (LD-05).

  From the lever to where the wheels are free takes 0.8 to 1 second, with two trucks or nine. The docket plays on while the player already turns the next number, and only the empty hooks are still on their way home: pulled then, the lever sends them back for the next lift from where they are. A stack or a row is opened by itself when its crates are needed loose.
- LD-03: **Too many.** If there aren't enough, the crane tries all the same: the hooks fill one after another and the last ones run short. They swing there for 0.6 seconds, so that it can be seen, Mary shrugs, "Not enough for that.", and everything goes back. The same problem stands, nothing is struck out or written, and nothing is lost. The wheels are free 1.8 seconds at most after the lever. They stay at the number that was too many, because the player sees it there and one tap makes it smaller; at 0 they would have to remember it and start over. The lever waits until it is another number, so the one thing to do next is to turn a wheel.
- LD-04: **It feels good.** As the crates land the trucks bounce and give one short, soft toot together, and Mary puts her thumb up: "Good. Now share 17." The number is the new problem's. Her words stay until the player's next touch and block nothing. Nobody has to wonder whether it was right.
- LD-05: **A smaller problem, a smaller machine.** A wheel is closed by a little shutter when not even one of what it counts goes round. For 137 ÷ 4 the hundreds are shut, because one each would take 400. For 17 ÷ 4 the tens are too, and only the ones are open. This is how long division goes, place by place, and it shows where to look next. Any number on the open wheels may be set. The shutters roll as the problem changes, never while a finger is on that wheel. It is this stall's exception to CW-05 and CW-06: the shutters do say something about the answer, how many digits it has left, and that is meant, because finding the place to start in is not what the player should get lost in.
- LD-06: **The lever** is the one big thing to press, beside the wheels, with its word on it: **Lift**. It is grey until there is something to lift: a number on the wheels, and not the one that has just run short. Then it turns green and glows, and a ring goes round it once, so that the eye goes there. It works by a tap or a pull, or with the space bar, from a wheel too. A pull works it on the way down. Let go before that, it swings back up and nothing is lifted.
- LD-07: **It ends by itself.** Loading is finished exactly when fewer crates are left than there are trucks. From level 4 the plates are written first (LD-20), and then it ends the same way. With some left Mary says "Only 1 left. That can't go round." (the true number), and they stay on the platform with their sign, `1 left`. With none left it is "Fair and square." and the platform is bare, with no sign. The trucks toot, one after another in four notes that rise, the docket puts it all together (LD-12), and the trucks roll away full. Nothing has to be submitted to end the loading, and there is no way to fail.
- LD-09: **Next.** From the start of the end, **Next load** and a plainer **Load it again** stand where the wheels and the lever were, as BK-36 and BK-141 have them. They work while the trucks still toot. A press that began before they showed, or in their first moment (0.4 seconds), was meant for the lever or **Send** and does nothing (WF-11). New trucks back in and new crates are set down as the round opens, and the player can start while they do.
- LD-10: **It is always fair.** All the trucks always have the same, because the crane can only do that. A lift can't be taken back, and needn't be: the next one adds to it.
- LD-19: **A tap while the crane works isn't lost.** Each tap and swipe on a wheel, digit key and pull of the lever is kept, and all of them are done in their order the moment the wheels are free. A soft click says so, and a wheel gives a little. So a player who already knows the next lift can set it and pull while this one is on its way. What was meant for a wheel that is shut by then is dropped. What is tapped before a lift is seen to run short isn't taken, and makes no click.
- LD-22: **There is always one next thing**: a wheel to turn, the lever to pull, **Send** to press (LD-20), or Next load. Where nothing has been done for 8 seconds, it glows gently, on and off: the lever if it can be pulled, else the largest open wheel, or the one that made it too many. From level 4 so does Next load once there is nothing else left to do. In the first round ever the small hand does this (LD-16).
- LD-23: **A bit more joy.** A load done with no more pulls than the answer has digits other than 0, and no sum that was off, ends with Mary jumping and bits of colored paper from the crane's beam. Nothing is said about it.

### The docket
- LD-11: **A list of small problems**, all in division. The job is at the top. Under it, joined to it by thin branches, is a line for each part: the done ones with a check mark, then the one to solve now in a frame, with a box for the wheels' number, which follows them as they turn, and the word **each** after it (`17 ÷ 4 [4] each`), and at level 1 the one that waits (LD-13), paler. What the branches join always adds up to the job. Everything written is true at every moment (CW-22); so the line in the frame has no = sign, because its number is only what the player tries. A done line has one: `16 ÷ 4 = 4`. There is room for the job and three lines more, and for a fourth wherever the writing stays easy to read: at three digits, so that 100, 20 and 4 keep a line each. Where there would be more, the oldest two done ones become one true line: `40 ÷ 4 = 10` twice is `80 ÷ 4 = 20`.
- LD-12: **All together.** 1.4 seconds into the end the answers of the done lines come down and are added up, `30 + 4 = 34`, and a second later the sum goes up to the job at the top: `137 ÷ 4 = 34 R 1`, or `52 ÷ 4 = 13` with nothing left. The crates left on the platform light as the R is written. Where one line did it all there is nothing to add. From level 4 there is nothing left to add by then (LD-20), so the job gets its answer 1 second into the end.

## 3. Levels
LD-13: The number of trucks is always seen: that many trucks and that many hooks. How many wheels there are goes by the level.

| Level | Crates and trucks | Wheels | What is new | First round, fixed (TS-29) |
|-------|-------------------|--------|-------------|----------------------------|
| 1 | 2 digits, 2 to 5 trucks, nothing left over | 2 | **The split is already made.** The crates stand in two piles with a sign each, the tens of the answer and its ones, and both small problems are on the docket | 52 ÷ 4 = 13, as 40 and 12, with the first lift already set to 10 |
| 2 | 40 to 99, 3 to 9 trucks | 2 | The player makes the split. Some are left over | 75 ÷ 6 = 12 R 3 |
| 3 | 3 digits, 2 to 9 trucks | 3 | Hundreds | 137 ÷ 4 = 34 R 1 |
| 4 | 3 digits, 2 to 9 trucks, about one in three with a 0 in the answer, as in 103 or 120 | 3 | The player writes the plates (LD-20). What to do with the leftovers (LD-15) | 415 ÷ 4 = 103 R 3 |
| 5 | 4 digits, 2 to 9 trucks, about one in three with a 0 in the answer. Half the loads are level 4's | 4 | Thousands | 1,326 ÷ 6 = 221 |

At level 1 the first pile is the problem to solve now, and the crane takes from it alone. The other pile, its sign and its line are paler and wait. Given 5 each, the 40 splits again, into 20 and 20. A number that fits the whole load and not the first pile, as the answer itself does, is no mistake: the crane runs short as in LD-03, Mary says "First share 40.", and it doesn't count (LD-08). When the first pile is all gone, its line gets its check mark, and the 12 slides into the middle and is next.
- LD-14: Rounds are drawn at random and never run out. Each number of trucks a level has is about as likely as the next, but where it leaves few loads to choose from. Every truck always ends up with more than 10, and with a number of at least two digits other than 0, so that there is always something to split. A 0 in that number appears only from level 4. A round never repeats the one before it, and the lessons' numbers (LD-32) are never drawn. From level 2 on, about two rounds in three leave something over.
- LD-15: **The leftovers.** From level 4, when some are left, there is one thing more to see to once the trucks have rolled off. What is in the crates is seen only now: the ones left on the platform grow, and each has its picture on its lid, letters, bricks or oranges. Mary says what they are for, and three signs come up in the empty yard, each with a picture and its words: **Next boat** (they wait here for a night), **One more trip** (one truck comes back for them) and **Open and share** (what is inside is dealt out, the same to every truck's place: there are as many in a crate as there were trucks, so each gets as many as there were crates). One fits what Mary said. The other two play out as something silly, Mary says what came of it, and then the crates are back and that sign is gone, as everything goes back after a lift that ran short (LD-03). So nobody is ever stuck: another sign can be tried, or **Next load** pressed, which is there all the while. After the one that fits, the signs go down and Next load is the one next thing. Each plays for 2.5 seconds at most. It counts for nothing either way, because the division is the decision (TS-10) and this is what the answer means. A different cargo comes each time.

| Cargo | Mary says first | Fits | Next boat | One more trip | Open and share |
|-------|-----------------|------|-----------|---------------|----------------|
| Letters | "The mail must all go today." | One more trip | "Now the mail is late." | "All the mail is on its way." | "Now it is all mixed up." |
| Bricks | "Nobody needs these bricks today." | Next boat | "They can wait here." | "A long drive for so few." | "Nobody eats bricks for lunch." |
| Oranges | "The oranges are for the drivers." | Open and share | "They went soft." | "One driver got them all." | "The same for everyone." |

- LD-16: **The first round ever** is a teaching round and counts toward nothing, like BK-25. A small hand shows one act at a time, with no words: the lever being pulled, with 10 already set; the ones wheel, for 12 ÷ 4; and the lever again, once a number is set. It shows each of them soon after it is time for it, goes at the player's first touch, and comes back whenever nothing has been done for 6 seconds. In level 4's first round it comes for the plates (LD-20) in the same way: the largest wheel being turned, then **Send**. That gives no number away, so the round counts.
- LD-17: Level 1 needs only World 3's skills (3.OA.A.2, 3.OA.C.7, and 3.NBT.A.3 for giving ten each), so the stall can be open from the first visit (TS-53), before or after Warehouse Floor.
- LD-20: **The plates.** From level 4 the player writes how many each truck got. Until then every truck that has crates wears a plate with a blank on it, so that it can be seen from the first lift on that something is still to be written there. When no more can go round, everything turns to that one last small problem, at once:
  - The answers of the docket's done lines come down and are added up, `100 + 3 =`, with a box after them in the frame where the live problem was. That is once the last split has been told, or at once if the player turns a wheel before. The sign on the platform says what is left, `3 left`, from the same moment.
  - The wheels stand at 0 with every shutter up, because this number is about the whole answer and says nothing of its digits. The number on them is written in the box **and on every truck's plate** as they turn, in the player's ink, and the plates have the same orange frame as the box. So what is being written, and for whom, is seen and needn't be read.
  - Where the lever was there is a green button with a truck on it: **Send**. It is grey until there is a number, and wakes as the lever does (LD-06). It works by a tap, or with the space bar. Of what was tapped while the crane worked (LD-19), the wheels' turns are kept and are for this number, and what was meant for the lever is dropped.
  - Mary says "Now write what each truck got."

  If it is what is on the trucks, the plates turn to the job's ink and the end begins (LD-07). If it isn't, nothing leaves and nothing is taken away: Mary points, "Not yet. Count a truck.", and the first truck shows how. Its crates light one kind after another, the largest first, each coming forward bigger in a frame like its wheel's while the other trucks step back, and with each kind the wheel that counts it lights too, so the two stacks go with the first wheel and the three single crates with the last. A kind it has none of lights only its wheel. It goes over them again until the player touches a wheel. The wheels stay at the number that was off, and Send waits until it is another one, as the lever does (LD-03). The player can try as often as they like.

  Where one lift gave every truck all it got there is nothing to add, and the plates are written with it.

**Climb, fall, coming back, stars and hint** are the Bakery's (BK-80 to BK-87), with these two differences.
- LD-08: **What counts.** A round is right at first try when it took at most two pulls more than the answer has digits other than 0, those that ran short counted too (but not LD-13's): 137 ÷ 4 in four pulls or fewer. With more it is a miss, and from level 4 so is a number for the plates that was off (LD-20). The player is never told, and sees the same end either way. Load it again counts as BK-141 has it.
- LD-18: **Hint.** After two misses in a row Mary offers "Want to see the fours?" (the round's number) with a **Show them** button. A board comes down with what lifts of 1, 2, 5, 10, 20 and 50 each would take: 4, 8, 20, 40, 80, 200. From level 3 it goes on to 100, 200 and 500, and at level 5 to 1,000, 2,000 and 5,000, stopping where there aren't that many crates.
- LD-21: The secret goal `remainder-tray` (`specs/curriculum/worlds/world-04.yaml`): three rounds running with leftovers, right at first try (LD-08), and none loaded again.

## 4. What Mary says

| When | Mary says | And does |
|------|-----------|----------|
| A good lift, and there is more to share | "Good. Now share 17." | Thumb up |
| Too many | "Not enough for that." | Shrugs |
| Too many only for the pile that comes first (LD-13) | "First share 40." | Turns to it |
| The end, with some left | "Only 1 left. That can't go round." | Thumb up |
| The end, with none left | "Fair and square." | Thumb up |
| No more can go round (level 4 up) | "Now write what each truck got." | Turns to the trucks |
| The plates are off (level 4 up) | "Not yet. Count a truck." | Points |
| The leftovers (level 4 up) | LD-15 | Thumb up where it fits, a shrug where it is silly |

## 5. Words
- LD-30: The opening line is **"Help Mary load every truck the same"**. It fades at the first touch. Beyond it, §4 and LD-15 have every line there is, and TS-53's pointer: "Warehouse Floor is good for this. It's across the square." (§10).
- LD-31: **Learn how** (TS-33 to TS-35) says the same idea with marbles, so that it never works a round:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Share it out | 65 marbles, fifty and fifteen, and 5 empty bags. 65 ÷ 5 | "65 marbles for 5 bags. Every bag gets the same." |
| 2 | Break it up | The fifty go, ten into each bag, and 15 are left by themselves. 50 ÷ 5 = 10 | "Give 10 to each bag. That is 50." |
| 3 | What is left | The 15 go, 3 into each bag. 10 + 3 = 13 | "Now it is a smaller problem: 15 for 5 bags. 3 each." |
| 4 | When some are left | 92 marbles, 8 jars: 10 each, then 1 each, and 4 on the table. 92 ÷ 8 = 11 R 4 | "92 marbles, 8 jars. 11 each. Only 4 are left, and that can't go round." |

- LD-32: The lessons' numbers, 65 ÷ 5 and 92 ÷ 8, are never a round.
- LD-33: **Learn more** (TS-36):

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Names for the numbers | 92 ÷ 8 = 11 R 4, labelled | "92 is the **dividend**. 8 is the **divisor**. 11 is the **quotient**. The 4 left over is the **remainder**." |
| 2 | Backwards is multiplying | 8 jars of 11, and 4 beside them | "8 × 11 = 88, and 4 more makes 92. That is how you check a division." |
| 3 | Written the long way | 65 ÷ 5 as long division, with 50 and 15 joined to the lines they are in | "First 50, and 15 are left. Then 15. It is the same breaking up, written down." |
| 4 | Sometimes it's written like this | 65 ÷ 5, 65/5, the long division sign, and 5 × ? = 65 | "You may see any of these. They all ask the same thing." |

## 6. On the screen
- LD-40: **Landscape first.** The stall is designed for a window that is wider than it is tall, and all the better on a big one; upright it works as well.
  - Wider than tall (by a fifth or more), the bench is a column at the right: the docket on top, and the wheels with the lever beside them at the foot. All of it grows with the window, and the dock has the rest. On a short window the docket stands beside the menu button, where it is taller.
  - Else the bench is at the bottom, with the docket, the wheels and the lever in one row, and on a narrow window the docket in a row of its own over them.
  - The lever takes what width the wheels leave, so with two wheels it is bigger still. The platform, the crane and the trucks are always all in view.
  - On a small window everything over the bench is drawn smaller, down to 320 by 568 dp and to half a folded phone's screen (412 by 450), and below that it may run past its place but still plays. The wheels, the lever and the buttons keep a finger's size there (CW-08, GF-31), and the docket keeps its four lines.
  - What Mary says and the opening line never cover the crates or their signs. On a wide, short window they go up between the chevron and Learn how where there is room, else beside her head. Where there is none, her words go over the empty hooks, and the opening line over the trucks, which are still empty.
  - Four wheels (level 5) are as narrow as CW-08 lets them be where that is what it takes, and the lever keeps at least 72 dp beside them. On a wide window the column is as much wider as that needs. On a phone narrower than 350 dp they and the lever don't fit side by side: there the wheels have the row to themselves, and the lever stands above them, beside the docket. Whatever the layout, the wheels, the lever, **Send** and the buttons of the end keep to the same places through a round.
  - The leftovers' signs (LD-15) have the yard, where the trucks were, side by side, each a finger's size or more with its picture and its words.
- LD-41: Up to nine trucks have to fit. The more there are the narrower they are drawn, never in two rows, because the crane's beam is one line. On a narrow truck the rows of ten stand along its bed, so that a crate stays big enough to see.
- LD-42: On a truck, crates are drawn one by one up to 100, then as stacks of a hundred with the loose ones beside them. A thousand is a block, ten stacks one behind another, with its side and its top showing them (the port's own, PT-05). They are as big as leaves room for the most that number of trucks could get of a boat with as many digits, so their size says no more about this load than the docket does. A crate is as big in a stack as in the rows beside it, so a hundred always looks ten times a ten. Only a boat of a thousand or more is too much for that: there the blocks and the stacks are seen from further away than the rows and the single crates, on the platform and on the trucks, so that a single crate can still be seen and counted (3.5 dp or more; on the smallest phones, and where many trucks have to fit on a small one, as big as goes). They keep those sizes all round. Where a hundred comes to a truck that has only rows and single ones, those draw in to that size before it hangs over them. From its first crates on, a truck wears a plate over its windscreen with its count in figures (from level 4 a blank until the player writes it, LD-20), clear of the crates and the badge and written at 11 dp or more with nine trucks, or 9 dp for four figures on a window under 600 dp wide. It goes from 30 to 34 at once as the crates land, never through 31, 32 and 33, which would not be true, and is a little bigger for a moment. An empty truck has none.
- LD-43: Each of the nine trucks has a color and a shape of badge on its hood, so nothing depends on color. The first four colors are the four teeth of the shed's roof.
- LD-45: **The piles and their signs.** Each pile stands beside a sign on a stake that says how many it is, only the number. The pile to solve now has its sign framed as its line on the docket is. A sign changes in the same moment as the plates, so that all the signs and all the plates always add up to the boat's crates. The piles stand in the middle of the room there is beside Mary. On the platform a crate stays as big through the whole round, so that a smaller problem looks smaller; only once there are no more stacks it may grow.
- LD-44: A screen reader hears the crates, the trucks and the piles, and what each lift does: "Good. 30 each. Now share 17 between 4 trucks." Of one too many it hears why: "4 × 40 is 160, and there are 137." A shut wheel says so. From the keyboard, the focus stays where it is while the crane works. Then it goes from the lever, or from a wheel that is shut, to the wheel to turn next, and the arrow keys go past the shut ones. When the plates are to be written it goes to the largest wheel; a screen reader hears the sum to do and never the answer ("100 + 3 on each truck", also where a round is opened again in the middle), and of one that was off it hears what is on a truck kind by kind: "1 stack, no rows, 3 single crates." At the end it goes to Next load, and from there to the new round. The leftovers' signs are buttons after it. Under reduce motion the hooks, the trucks, the shutters and the docket show their ends at once, the hand and the glow keep still, a truck that is counted lights whole, the leftovers' scenes show their ends, and a lift that ran short is held as long as it is with motion.

## 7. Sound
Soft, varied and unhurried (TS-38). Most often: a wheel's click and a crate set down (6 versions or more each). Then the crane's chain (6), the lever (4), the trucks' one short toot (4), a shutter (3), and their tune in four notes that rises (3). Nothing is spoken. The music is the game's (TS-39).

## 8. State and tests
- LD-50: What is kept is what WF-50 lists, with the last load in place of the last bay, and in place of lines and parts the round's good lifts, how many pulls ran short, the number that did last for this very problem, the number on the wheels, and from level 4 how many numbers for the plates were off, and the last of them. The leftovers aren't kept: the round is over by then. A lift is kept the moment the lever is pulled, so a round left in the middle of one comes back with it done, and taps still waiting (LD-19) aren't kept. Of a round an older game left unfinished the good lifts count, and the rest is dropped. A round with fewer left than there are trucks ends by itself as it is opened, or from level 4 opens at its plates.
- LD-51: At least these are tested: every number on the docket, the signs and the plates is true and adds up to the boat's crates at every moment of thousands of random games, and each of them can be finished; it ends exactly when fewer are left than there are trucks; a wheel is shut exactly where not even one goes round; the parts of level 1; the lines put together; what counts as right at first try, one either side; Load it again; too many changes nothing; how long a lift and a split take; what is tapped while the crane works, on a wheel that will be shut too; what an older game kept; no lesson numbers are ever drawn; every line passes the copy rules; a round by taps alone, by keyboard alone and under reduce motion; in every window of LD-40, with 2 to 9 trucks, that no words cover a crate or a sign, that signs, plates and lines can be read and stay in their place, and that a stack is as big as ten rows; a window made small in the middle of a round, and big again. From level 4: that no plate, line or name read out gives the answer before the player has written it; the plates' number too small, too big and right, and the same one twice; a load done by one lift; the lighting, crate by crate, against the wheels; that each cargo has exactly one sign that fits, that all of them can be tried and none blocks Next load, and that what is dealt out is all there is; every load of four digits set out on every window with nothing out of its place; and saved games of levels 1 to 3 read as before.

## 9. Open choices
The owner's:
- Whether the split tells the idea now, and whether level 1's two piles are the right way in. Only playing tells (§10).
- LD-05: the shutters. They make the next step plain, and they do give away how many digits are left to find.
- LD-03: the wheels staying at a number that was too many.
- LD-08: how many pulls still count as right at first try.
- LD-23: whether the paper bits are enough, or too much.
- LD-13: the ranges.
- LD-15: the leftovers counting for nothing, and whether they are fun after each load or get in the way. LD-20: the player writing the plates, and from which level.
- Mary, and how she looks.

## 10. The rough playable version
What the owner and a player try next, to find out whether it is clear and fun:
- **In it:** all five levels with their fixed first rounds, the plates, the leftovers with three cargoes, the docket that splits, the piles and their signs, the wheels with their shutters, the big lever, the crane with two to nine trucks, the end and its joy, **Next load** and **Load it again**, **Learn how**, the small hand and the glow, saving, and everything in §6.
- **Not in it yet:** the hint, **Learn more**, the pointer to Warehouse Floor (LD-30), stars and the secret goal (what they count is not kept yet either), and sounds of its own: it uses the nearest of the game's sounds.
