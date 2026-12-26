# Stall design: Loading Dock (World 4, Port Myriad)

Status: **a rough playable version is built** for the owner to try — Dec 26, 2026 (§10 says what is in it). He has seen it in pictures and has not played it yet, so every rule here is still a proposal, his to accept, change or drop, and none carries a mark. It teaches `w04.nbt.divide-by-one-digit`: up to four digits divided by one, with what is left over (4.NBT.B.6).

The town, the dock and the keeper are in `specs/design/world-04/port-ledger/port-myriad.md`. How a player sets a number is `specs/counter-wheels.md` (**CW-nn**). **TS-nn**, **GF-nn**, **EQ-nn** and **BK-nn** are as in `w04-warehouse-floor.md`, the stall beside this one.

Pictures: `specs/design/world-04/port-ledger/reference/loading-dock.png` (mid-round) and `loading-dock-round.png` (one round, step by step).

## 1. The job
Mary runs the dock. A boat has brought 137 crates, four trucks are backed up to the platform, and every truck has to get the same. The crane has one hook for each truck and gives them all the same number at once. The player chooses the number and pulls the lever.

**The decision** (TS-10) is how many every truck gets this time. Too few and it takes too many lifts; too many and there aren't enough crates to go round. The crane burns a lump of coal for each lift, and there is only so much coal.

**How it differs from the others.** The Bakery and Warehouse Floor are each one answer, worked out and then sent. This is a run of quick judgements, and the player sees each one happen before making the next: how many are left, how much can I still give? A bold first lift is worth something. The answer isn't typed in at the end. It is on the trucks.

## 2. One round
1. **The boat.** LD-01: The crates are on the platform, stacked in hundreds, tens and ones, and the trucks are empty. The docket reads `137 ÷ 4`. The round is live at once (TS-31).
2. **Set and lift.** LD-02: The player sets the counter wheels to what each truck gets and pulls the lever. The hooks go down together, each with that many. The docket's open line, `4 × __`, follows the wheels as they turn, and the lift finishes it: `4 × 30 = 120, 17 left`. Then a new line opens and the wheels go back to 0. They can be turned for the next lift from that moment, while the hooks are still on their way home. A tap on a wheel in the last 0.4 seconds before that counts as soon as they are free. An earlier one makes the wheel give a little, with a soft click, and changes nothing. A stack or a row is opened by itself when its crates are needed loose. What the lift comes to is written when the crates are down, not before.
   - LD-03: **Too many.** If there aren't enough, the crane tries all the same: the hooks fill one after another and the last ones run short. They hang there a moment (0.9 seconds), so that it can be seen. Mary says "Not enough for that.", everything goes back, and the docket's line is struck through: `4 × 40 = 160`. The coal is burnt, and the wheels go back to 0, free again once the crates are back on the platform.
   - LD-04: **Coal.** The bin starts with a number of lumps that is the same for every round of a level (§3), so that it says nothing about the answer. It is always enough for one lift for each digit, with some to spare. One pull burns one lump. When the bin is empty the lever stays up.
   - LD-05: The lever is live when the lift is what the wheels are setting (LD-11), they aren't all 0, there is coal and the hooks are home. Pulled as they come home, it goes off when they are. It is worked by a tap or a pull, or with the space bar, from a wheel too. A pull works it on the way down. Let go before that, it swings back up and nothing is lifted.
   - LD-06: A lift can't be taken back. The next one can always add to it.
3. **Submit.** LD-07: Gives the trucks the word to go. Live after the first lift that went through, whatever is left on the platform, while no number is waiting on the wheels. A number set and not lifted is an unfinished line on the docket, and a player who presses Submit then most likely meant to lift it: nothing is sent, and the lever wiggles and its name is read out ("Lift 4 each"). Turned back to 0, Submit is live again. In the teaching round it waits for more (LD-16). From level 4 it also waits for the total (LD-11).
   - LD-08: If the coal runs out before any lift went through, Submit is live with nothing more to write, and the round comes out short (§4). Whenever it is short with no coal left, Mary says that, because more lifts weren't there to be had.
4. **The result** (§4), then **why** (LD-12).
5. **Next.** LD-09: **Next load** and **Load it again**, as BK-36 and BK-141 have them. A press that began before the result showed, or in its first moment, does nothing (WF-11), on either button. New trucks back in and new crates are set down as the round opens, and the player can start while they do.

- LD-10: **It is always fair.** All the trucks always have the same, because the crane can only do that. So a load is either finished or stopped too soon, with enough still there to give every truck another.
- LD-11: **How many each.** At levels 1 to 3 the docket adds the lifts up itself after Submit, right or short: `each truck: 30 + 4 = 34`. From level 4 the player writes that sum: the docket's last line has a place for it, `each truck: __`, and tapping it gives it the wheels (CW-24). Tapping the open lift line gives them back. If the sum isn't what is on the trucks, the crates on one truck light in tens and ones as Mary points them out, and it is a miss (§4).
- LD-12: **Why.** After a right or a short result the docket turns to a clean page and writes one line at a time, while the crates on the trucks and platform light to match: what each truck has (LD-11), then the whole load, `4 × 34 + 1 = 137`. It ends in the usual writing: `137 ÷ 4 = 34 R 1`. With nothing left over it is `4 × 13 = 52` and `52 ÷ 4 = 13`. After a short one it shows only what was shared and what is still there: `4 × 30 + 17 = 137`. After a missed total one truck's crates light in tens and ones, and no sum is written.

## 3. Levels
LD-13: The number of trucks is always seen: that many trucks and that many hooks.

| Level | Crates and trucks | Wheels | Coal | What is new | First round, fixed (TS-29) |
|-------|-------------------|--------|------------|-------------|----------------------------|
| 1 | 2 digits, 2 to 5 trucks, nothing left over | 2 | 5 | The crane | 52 ÷ 4 = 13, with the first lift already set to 10 |
| 2 | 40 to 99, 3 to 9 trucks | 2 | 4 | Some are left over | 75 ÷ 6 = 12 R 3 |
| 3 | 3 digits, 2 to 9 trucks | 3 | 4 | Hundreds, and one more digit for the same coal | 137 ÷ 4 = 34 R 1 |
| 4 | 3 digits, 2 to 9 trucks, one in three with a 0 inside the answer | 3 | 4 | The player writes how many each (LD-11). What to do with the leftovers (LD-15) | 415 ÷ 4 = 103 R 3 |
| 5 | 4 digits, 2 to 9 trucks | 4 | 5 | Thousands. Half the rounds are level 4's | 1,326 ÷ 6 = 221 |

- LD-14: Rounds are drawn at random and never run out. Each number of trucks a level has is about as likely as the next, but where it leaves few loads to choose from. Every truck always ends up with more than 10, so that place value always helps, and a 0 in that number appears only from level 4, because it takes one lift fewer. A round never repeats the one before it, and the lessons' numbers (LD-32) are never drawn. From level 2 on, about two rounds in three leave something over.
- LD-15: **The leftovers.** From level 4, when some are left, three signs come up on the platform after the trucks are loaded: **Next boat** (keep them), **One more trip** (a truck comes back for them) and **Open and share** (what is inside is dealt out). The job said at the start which kind of cargo it is, in a line on the docket: "The mail must all go today", "Same again on the next boat", "Oranges for the drivers". One fits, and the other two play out as something silly: the boat sails off with one lonely letter, a day late. It counts for nothing either way, because the division is the decision (TS-10) and this is what the answer means.
- LD-16: The first round ever is a teaching round and counts toward nothing, like BK-25. A small hand shows the lever being pulled, and goes when the player starts. After that first lift it shows a wheel being turned, until the player turns one, because the rest of the round starts there. In this round alone Submit stays grey until fewer crates are left than there are trucks, or the coal is gone, so that a first round isn't sent off after the one lift that was shown. As it counts toward nothing, that gives nothing away.
- LD-17: Level 1 needs only World 3's skills (3.OA.A.2, 3.OA.C.7, and 3.NBT.A.3 for giving ten each), so the stall can be open from the first visit (TS-53), before or after Warehouse Floor.

**Climb, fall, coming back, stars and hint** are the Bakery's (BK-80 to BK-87). A lift that was too many isn't a miss. Only the trucks' leaving is judged.
- LD-18: **Hint.** After two misses in a row Mary offers "Want to see the fours?" (the round's number) with a **Show them** button. A board comes down with what lifts of 1, 2, 5, 10, 20 and 50 each would take: 4, 8, 20, 40, 80, 200. From level 3 it goes on to 100, 200 and 500, and at level 5 to 1,000, 2,000 and 5,000, stopping where there aren't that many crates.

## 4. What happens

| Result | What the player sees | Mary says |
|--------|----------------------|-----------|
| **Right:** fewer are left than there are trucks | The trucks toot, one after another in four notes, with their count on each (LD-42). The docket says why (LD-12), up to `137 ÷ 4 = 34 R 1`, and then they roll away full. Anything left over stays on the platform, where it can be counted | "Fair and square." |
| **Short:** enough are left to give every truck more | Mary holds the trucks. The crates still on the platform hop up and down | "Not yet. There is more to share." With no coal left: "Out of coal. There was more to share." |
| **Too many, in a lift** (LD-03) | The last hook comes up short, and it all goes back | "Not enough for that." |
| **The total** (level 4 up): well shared, but the sum is off (LD-11) | One truck's crates light up in tens and ones | "Not yet. Count a truck." |

- LD-20: There is no "over": the crane never gives away crates that aren't there.
- LD-21: The secret goal `remainder-tray` (`specs/curriculum/worlds/world-04.yaml`): three rounds running with leftovers, right the first time.

## 5. Words
- LD-30: The opening line is **"Help Mary load every truck the same"**. It fades at the first touch. Beyond it, §3 and §4 have every line there is, and TS-53's pointer: "Warehouse Floor is good for this. It's across the square." (§10).
- LD-31: **Learn how** (TS-33 to TS-35) shares out marbles, so that it never works a round:

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Share it out | 65 marbles and 5 empty bags | "65 marbles, 5 bags. Every bag gets the same." |
| 2 | Give a lot at once | 10 marbles drop into each bag; 15 are left | "Give 10 to each bag. 5 × 10 = 50, so 15 are left." |
| 3 | Do it again | 3 more in each; none left | "Give 3 more to each. 5 × 3 = 15. Each bag has 13." |
| 4 | When some are left | 92 marbles, 8 jars: 10 each, then 1 each, and 4 on the table | "92 marbles, 8 jars. Each jar gets 11, and 4 are left. That isn't enough for one more each." |

- LD-32: The lessons' numbers, 65 ÷ 5 and 92 ÷ 8, are never a round.
- LD-33: **Learn more** (TS-36):

| Step | Heading | Drawn | Words |
|------|---------|-------|-------|
| 1 | Names for the numbers | 92 ÷ 8 = 11 R 4, labelled | "92 is the **dividend**. 8 is the **divisor**. 11 is the **quotient**. The 4 left over is the **remainder**." |
| 2 | Backwards is multiplying | 8 jars of 11, and 4 beside them | "8 × 11 = 88, and 4 more makes 92. That is how you check a division." |
| 3 | Written the long way | 65 ÷ 5 as long division, with 10 and 3 beside it | "5 goes into 60 ten times over, and into the last 15 three times. It is the same sharing, written down." |
| 4 | Sometimes it's written like this | 65 ÷ 5, 65/5, the long division sign, and 5 × ? = 65 | "You may see any of these. They all ask the same thing." |

## 6. On the screen
- LD-40: The bench is laid out as WF-40 has it, with the lever at the right of the wheels, before Submit. On a narrow window, and in the column of a wide, short one, the lever shares the wheels' row. In that column the docket stands beside the menu button, where it is taller, because it has a line for every lift. The platform, the crane and the trucks are always all in view.
  - On a small window everything over the bench is drawn smaller, down to 320 by 568 dp and to half a folded phone's screen (412 by 450), and below that it may run past its place but still plays. The wheels, the lever and the buttons keep their size there (CW-08, GF-31). The docket's row is lower, and its lines come closer and are written smaller, 8 dp at the least, so that all of them stay on the paper.
  - What Mary says and the opening line never cover the crates or the coal's bin. They go beside her head, over the crates, and the crates stand low enough for that, in one line or two. Where there is no room, her words go over the empty hooks, or over the wheels, which nobody can turn while she speaks, and the opening line over the trucks, which are still empty.
  - Four wheels and the lever (level 5) are about 373 dp wide, more than a phone 360 dp wide has. That level needs another layout for such a phone before it is built.
- LD-41: Up to nine trucks have to fit. The more there are the narrower they are drawn, never in two rows, because the crane's beam is one line. On a narrow truck the rows of ten stand along its bed, so that a crate stays big enough to see.
- LD-42: On a truck, crates are drawn one by one up to 100, then as stacks of a hundred and of a thousand with the loose ones beside them. They are as big as leaves room for the most that number of trucks could get at that level, so their size says nothing about this load. A crate is as big in a stack as in the rows beside it, so a hundred always looks ten times a ten. Where a hundred comes to a truck that has only rows and single ones, those draw in to that size before it hangs over them. On the platform they are as big as fits, and bigger once there are no more stacks. A truck has a small plate with its count in figures only once the round is right.
- LD-43: Each of the nine trucks has a color and a shape of badge on its hood, so nothing depends on color. The first four colors are the four teeth of the shed's roof. The pictures don't show the badges yet.
- LD-44: A screen reader hears the crates and trucks, each lift ("30 each, 17 left") and the coal. From the keyboard, the focus stays on the wheel or the lever while the crane works, then goes to the wheels, or to Submit when the coal is gone, and from Submit to Next load and on to the new round. Submit keeps the focus while a number waits on the wheels. Under reduce motion the hooks and trucks show their ends at once, and a lift that ran short is held as long as it is with motion. The lever that LD-07 has wiggle stays still then, with a thick ring round its ball for as long.

## 7. Sound
Soft, varied and unhurried (TS-38). Most often: a wheel's click and a crate set down (6 versions or more each). Then the crane's chain (6), the lever (4), a lump of coal (4), Submit (3), and the trucks' horns, a short tune in four notes that rises (3). Nothing is spoken. The music is the game's (TS-39).

## 8. State and tests
- LD-50: What is kept is what WF-50 lists, with the last load in place of the last bay, and the round's lifts and the number on the wheels in place of lines and parts. The lifts say how much coal is left. A lift is kept the moment the lever is pulled.
- LD-51: At least these are tested: for every round the levels can draw, one lift for each digit fits the coal with at least one lump over; the coal is the same for every round of a level; crates on trucks and platform always add up to the boat's; right exactly when fewer are left than there are trucks, one either side; too many puts everything back and burns one lump; coal running out before and after a lift that went through; the written total (LD-11); no lesson numbers are ever drawn; each leftover cargo has exactly one sign that fits; every line passes the copy rules; a round by taps alone and by keyboard alone; in every window of LD-40, that no words cover a crate, that a stack is as big as ten rows, and that the docket's lines stay on its paper; a window made small in the middle of a round, and big again.

## 9. Open choices
The owner's:
- LD-04: the coal. It is what makes a bold first lift worth making. Without it a player could give one crate at a time for ever. It is a limit and never a timer.
- LD-15: the leftovers choice counting for nothing.
- LD-13: the ranges and the coal.
- LD-07: Submit waiting for a number left on the wheels.
- Whether the lever and the falling hooks are fun, and whether a lift takes the right time (under two seconds, of which the last half second no longer holds up the wheels), which only playing tells (§10).
- Mary, and how she looks.

## 10. The rough playable version
What the owner and a player try first, to find out whether it is fun:
- **In it:** levels 1 to 3 with their fixed first rounds, counter wheels, the lever, the crane with two to nine trucks, coal, the docket with every lift, both results of §4 that those levels can have and a lift that is too many, the why step, **Next load** and **Load it again**, **Learn how**, the small hand, saving, and everything in §6. A climb from level 3 stays at level 3.
- **Not in it yet:** levels 4 and 5 (the written total, the three signs, thousands), the hint, **Learn more**, the pointer to Warehouse Floor (LD-30), stars and the secret goal (what they count is not kept yet either), and sounds of its own: it uses the nearest of the game's sounds.
