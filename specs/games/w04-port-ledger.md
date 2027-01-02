# Port Myriad's Town Games

Status: **v3** — Jan 2, 2027: a second prank (9). v2 Jan 1, 2027: a prank (8). v1 Dec 27, 2026: the three puzzles and four surprises around Port Myriad (World 4). The rules every one of them follows are in `specs/town-games.md` (TG-nn). Where each stands is `specs/design/world-04/port-ledger/port-myriad.md` §3.1. Platform-neutral. The file has the town's id, `port-ledger`.

The first seven are the owner's choice, Dec 27: each was put to him in a line or two, and he played Dock ropes and Leftovers for the cat as sketches. Of the last three, with three more for Halflife Hollow, he said "As long as these are well placed and in the context of the actual surroundings, I love all of these!" What a game's first paragraph says is what he chose. The numbers, limits and small behaviors after it are proposals, except where a mark says otherwise. The names are working names.

| | Game | Kind | Where | Echoes |
|---|------|------|-------|--------|
| 1 | Dock ropes | puzzle | The dock's stone floor, on the way from the crane to Harbor Board | Warehouse Floor, strongly: a rectangle holds its rows times its columns |
| 2 | Leftovers for the cat | puzzle | Where the fishing boat ties up, at the south end | Loading Dock, strongly: sharing evenly, and what is left over |
| 3 | Free the cat | puzzle | The yard where the harbor crane sets its crates down | None. The hidden idea is that every slide can be undone |
| 4 | Crate octopus | touch | The water off the dock, by a stack of eight crates | None. Eight arms, eight crates |
| 5 | Ringing buoys | touch | The river, out past the dock | None. Threes and fours meet for the first time at twelve |
| 6 | Napier's rooster | touch | Napier's Landing, on a crate by the water | None. It is out of an old story about John Napier, whom the Landing is named after |
| 7 | Fussy gulls | touch | The north corner of the dock, by a free bollard | Loading Dock: twelve go into rows in many ways, and one is always left over |
| 8 | Lost count | prank | The thousand crates outside Counting House | Counting House, strongly: ones, tens, hundreds, a thousand |
| 9 | Pen pals | prank | A mailbox by the two houses behind Counting House | None. One, three, nine, twenty-seven |

Each puzzle's opening line (TG-27) is with its name in `specs/worlds/world-04.yaml`. Words shown to the player say "dock", never "quay" (the owner, Dec 27, asked what a quay is).

## 1. Dock ropes
A floor of 6 by 6 stone slabs has numbers painted on it. Rope it off into rectangles, so that each holds exactly one number and that many slabs. "The rope game is great! I really like it. It's a keeper." **(owner, Dec 27)**
- PG-101: Every floor has exactly one answer. Its rectangles hold from 2 to 12 slabs, and there are from 6 to 10 of them. The numbers are painted on one slab of each, anywhere in it.
- PG-102: Dragging from one slab to another ropes off the rectangle between them; so does tapping one slab and then the one at the opposite corner. A new rope takes away any it would cross or cover. A tap inside a roped space, with no corner chosen, takes its rope away. A tap twice on the same slab chooses nothing, and a drag that comes back to where it began does nothing.
- PG-103: While a rope is being laid, a tag on it says how many rows, how many columns and how many slabs that makes, as in "3 × 4 = 12", and stays a moment after. With a corner chosen, it says so as far as the slab the keyboard is on. A space that holds one number, and that many slabs, turns green; any other stays the color of rope.
- PG-104: When every slab is in a green space, crates are set down on them, one to a slab, a space at a time, and a ship's bell rings. The next floor comes after that at a tap.
- PG-105: Two buttons are always there. **Clear** takes up every rope, and **New floor** has another floor painted. A floor is never the same twice in a row.
- PG-106: With a keyboard, the arrow keys move a mark over the slabs and pressing a key chooses a corner, or takes a rope away. For a screen reader without arrow keys, every slab is a button of its own that says its row, its column, its number and whether it is roped.
- PG-107: Kept: the numbers, and the ropes.

## 2. Leftovers for the cat
Gulls share a crate of fish evenly, and the cat gets what is left over. It wants an exact number, and the player picks how many gulls come. "Keep it tough" **(owner, Dec 27)**: it is as hard as the sketch he played, with no easier crates to start on and no hint.
- PG-201: A crate holds from 12 to 40 fish, the cat wants from 1 to 5, and from 2 to 9 gulls can come. Of those eight numbers of gulls, one or two leave the cat what it wants, and two gulls never do. The first crate is his sketch's: 23 fish, and a cat that wants 3.
- PG-202: The crate has its number of fish painted on it, and the cat's wish is a number in a bubble over its head. The gulls stand in a row on the dock's wall and can be counted. One button brings a gull and another sends one away; with nine or two there, the button does no more than ruffle feathers.
- PG-203: **Share** deals the fish out, a round at a time, one to each gull, until there are too few for another round. Those go to the cat's dish. A slate then says how it came out, as in "5 each, 3 left". Tapping the crate shares too.
- PG-204: With just what it wanted, the cat eats and purrs, the gulls fly off with theirs, and the next crate comes after a moment, or at a tap; it is what is kept from then on. With any other number the cat looks away, and as soon as the player brings or sends a gull, or taps the crate again, the fish go back in the crate to be shared again. Nothing says how near it was but the fish themselves.
- PG-205: **New crate** brings another crate at any time. The same crate never comes twice in a row.
- PG-206: Kept: the fish, the wish and the gulls.

## 3. Free the cat
A ginger cat went to sleep in the crate yard, and now it is boxed in. Slide the crates about until it can get out. "I definitely like the "free the cat" idea." **(owner, Dec 27)**
- PG-301: The yard is 6 by 6, with a fence round it and one gap in the fence, at the end of the third row. Crates are two or three squares long and one wide. They stand on runners, so each slides only along its own length, any way it is free to go.
- PG-302: The cat never moves while it is boxed in. As soon as empty squares join it to the gap, side by side and not from corner to corner, it gets up, stretches, walks out that way and on until it is out of sight. No one has to steer it.
- PG-303: A crate follows a finger that drags it, as far as it can go, and settles on the nearest square. A tap on one end of a crate pushes it one square that way, or, if it can't go that way and can go the other, the other way. One that can't move at all only knocks. With a keyboard: pick a crate, then the arrow keys; pressing it moves it on one square, and it turns back where it can go no further, so every place can be reached with that one key. The cat has a key as well, which says where it is and where the gap is.
- PG-304: Every slide can be undone by the slide back. So from wherever the crates are, the way they started can be reached again, and the cat can be freed from there: no yard can ever get stuck.
- PG-305: There are 30 yards, on six steps of five. Counting any one slide of a crate, however long, as one, the shortest way out takes 3 or 4 slides on the first step, and two more on each step after it, up to 13 or 14. The yards of a step come in a random order, never the same twice in a row. Two cats freed on a step bring the next step; the last goes on for good.
- PG-306: **Start over** puts the crates of this yard back where they were. **New yard** brings another one of the same step. How many slides the player made is never counted or shown (TG-03).
- PG-307: Kept: the yard, where its crates are, the step, and how many cats have been freed on it. Once a cat is free, what is kept is the yard that comes next, and it shows as soon as the cat is out of sight, or at a tap.

## 4. Crate octopus
Tap the water and an octopus arm steals a crate. After eight taps the octopus is juggling all eight. **(owner, Dec 27: "Let's also add the Easter eggs")**
- PG-401: Eight crates stand at the edge of the dock, two by two by two. The water beside them can be tapped, and so can the crates.
- PG-402: A tap brings an arm up out of the water. It curls round the topmost crate and takes it under. A tap never waits: the next arm comes while the last one is still going down.
- PG-403: The eighth crate brings up the octopus itself, red and pleased, with an eye on whoever is watching. Its eight arms pass the eight crates round and round over its head, as long as nobody taps. The crates go round in a ring, each arm to the next, and none is ever dropped. It takes a moment to come up; a tap before it is there brings it up at once, and the next counts when it has been seen.
- PG-404: One more tap and it puts them all back in their stack, bows, and sinks. Then it can all be done again.
- PG-405: Kept: how many crates it has.

## 5. Ringing buoys
Two buoys float in the river. Tap them, and one rings every third beat and the other every fourth. When at last they ring together, a whale comes up. **(owner, Dec 27)**
- PG-501: The nearer buoy is red, with three white bands and a low bell. The farther one is teal, with four white bands and a higher one.
- PG-502: A tap on either rocks both and starts a count of twelve beats, a little over two to a second. One bell rings on 3, 6, 9 and 12, the other on 4, 8 and 12. A buoy leans and sends a ring over the water each time.
- PG-503: On the twelfth beat both ring, and a big blue whale comes up beyond them, breathes out as high as a house, looks at the dock, and goes down again after a few seconds. A tap in the meantime only rocks the buoys.
- PG-504: Kept: that it has been found.

## 6. Napier's rooster
Pet the black rooster at Napier's Landing, and AST-3R comes away sooty. **(owner, Dec 27)** An old story has it that John Napier found a thief in his house with a black rooster. He told his servants that it would crow when the guilty one stroked it in a dark room, and blackened it with soot. Only the thief came out with clean hands, having been afraid to touch it. It is a story, not history: the town doesn't tell it, and nothing says that it happened.
- PG-601: A tap on the rooster sends AST-3R to it if it isn't there already, and AST-3R pets it. The rooster stretches and crows, and soot flies up.
- PG-602: AST-3R has smudges on its head and front for a while, wherever it goes. Then they wear off.
- PG-603: Kept: that it has been found. The smudges aren't.

## 7. Fussy gulls
Clap, and the gulls land in perfect rows. The one left over sulks on a post. **(owner, Dec 27)**
- PG-701: Thirteen gulls stand about at the corner of the dock, no two facing the same way.
- PG-702: A tap makes AST-3R clap. They all fly up and come down in rows with no gaps, all facing the river: 3 rows of 4, then at the next clap 2 of 6, 4 of 3 and 6 of 2, and round again. Thirteen is in none of those, so one never has a place. A tap while they fly has them down at once and is no clap (TG-26).
- PG-703: That one lands on the bollard beside them and hangs its head. It is a different one each time.
- PG-704: Kept: the rows they are in.

## 8. Lost count
A thousand crates came this morning and stand before Counting House, and Zu is counting them. Beep, and the count is gone. Euphemia's dare: "Psst! Beep while Zu is counting. Just once." **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- PG-801: When AST-3R is near, within about nine units of Zu or five and a half of the crates, Zu counts out loud, a number about every second and a half, in figures: "643", "644". It starts somewhere from 641 to 658. Away from there Zu counts under their breath, and nothing shows. Zu never gets to seven hundred alone: after 699 they aren't sure of the last few, and go on from 690. A screen reader is told the first number Zu says, and not each one after it.
- PG-802: AST-3R's beep (TG-32) from where Zu can be heard, or a tap on the crates, makes them lose it. The first time: "Six hundred and… bother!", and the count goes on from the last ten. The second time it goes on from the last hundred: "Six hundred. Again." In the second after either, while Zu is only just saying so, another does nothing more.
- PG-803: The third time Zu laughs: "You count, then! Ring in the hundreds." A brass bell stands on a post by the crates all along, as a dock has one. From now each beep, or tap on the bell or the crates, rings it and is a hundred more: "700!", "800!", "900!", and the crates light up by the layer, a hundred to each: six as Zu hands over, and one more with every ring. Up to three people who are near come to look. Until it is rung the bell rocks a little now and then, and after a while Zu asks once more: "Go on, ring it!"
- PG-804: The fourth ring is "One THOUSAND!" Zu and everyone near cheer, and Zu says "Best helper I've had all day." Then the lights go out from the top down and Zu starts on the next thousand: "1", "2", "3". A while later Zu is well into that one, and it can all be done again. Until then a beep is only a beep.
- PG-805: On its own, before Zu asks for it and while they cheer, the bell only rings when it is tapped.
- PG-806: Nobody and nothing is ever counted but crates (constitution §13).

## 9. Pen pals
Post one letter, and three friends write back. Answer those, and nine more come. The gulls bring the mail. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- PG-901: A red mailbox stands on the grass by the house with the golden roof, with a letter sticking out of its slot that wags now and then, and a gull with a small blue cap on top. It has no dare (TG-33). A tap on it sends AST-3R there, and it pushes the letter in. The gull takes it out at the back and flies off over the water with it.
- PG-902: In a few seconds three gulls come, each with a letter, and each leaves it on a windowsill of that house. At each of those windows a light goes on and somebody looks out: "A letter! For us?" Nothing is written on them but a heart, a fish or a star.
- PG-903: The next tap answers them: three gulls go, and nine come. Then nine go and twenty-seven come, so many that the sky is full of them: every windowsill of that house and the next has letters, and the doorsteps, a roof and the grass round the mailbox, and one lands on AST-3R's head. What came before goes as the answers do, so there are never more than the last lot. A tap while the gulls are on their way counts when they are there, and hurries them (TG-26).
- PG-904: With twenty-seven, those who live there come out (Ruby and Alonzo at the nearer house, Youyou at the other), and up to two people who are near come too. Each takes a letter, and laughs, and holds it up: "It says hello!" "Mine too!" Ruby reads a letter to AST-3R: "Dear Aster, thank you for writing. Love, everybody." All this while the gulls sit on the nearest roof, caps and all, in three rows of nine, quite out of breath. Then everybody goes on with their day, the letters go one by one, and the gulls fly home over the water. One of them is back on the mailbox, and a letter is in the slot again.
- PG-905: Left alone for a minute and a half, the letters are taken in and the slot has its one again.
- PG-906: The gulls are the mail's own. Those of Fussy gulls (§6) take no part, and nobody is swooped at.

## Proofs
Each of these is a test of the game's rules with no screen (TG-04, TG-62):
1. Ropes: over many floors, each has exactly one answer, 6 to 10 numbers from 2 to 12 that add up to 36, and its own answer is accepted. From any ropes at all, clearing them leaves the floor as it came.
2. Leftovers: over many crates, the numbers are within PG-201, one or two flocks are right, two gulls never are, and each gull's share times the gulls, and the cat's, add up to the crate.
3. The cat: every yard has the shortest way out that its step says, found by trying every slide from every place its crates can get to, and every slide has its way back. None is open as it starts.
4. Octopus: nine taps from any count come back to it, and the crates drawn are always eight: in the stack, under the water or in the air.
5. Buoys: the first beat both ring on is the twelfth.
6. Gulls: every clap puts twelve in rows, each in a spot of its own, and leaves one.
7. Lost count: from every starting number, and with beeps at any moment, the first goes to the ten below or stays on it, the second to the hundred, and the bell reaches exactly 1,000 in four.
8. Pen pals: one letter, then three, nine and twenty-seven come, each time three for each that went; each has a place of its own to lie; and from every step there is a way on.
