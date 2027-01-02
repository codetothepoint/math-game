# Octus Valley's Town Games

Status: **v3** — Jan 2, 2027: a fourth prank (20). v2 Jan 1, 2027: three pranks (17 to 19). v1 Dec 25, 2026: the sixteen games, toys and surprises around Octus Valley (World 4). The rules every one of them follows are in `specs/town-games.md` (TG-nn). Where each stands is `specs/design/world-04/places.md` §2.1. Platform-neutral.

The games are the owner's: he saw their design on Dec 25 and asked for "all of them". What each one is and does in its first paragraph is from that design. The numbers, limits and small behaviors after it are proposals. The games' names are working names, as the town's is (`specs/worlds/README.md`).

| | Game | Kind | Where | Echoes |
|---|------|------|-------|--------|
| 1 | Ringing stones | touch | The square's own floor, round the fountain | Bakery, lightly: 16 equal parts of a whole, never labelled |
| 2 | Duck shuffle | touch | The river, by the ducks' house on the bank | None |
| 3 | Orange pyramid | touch | The end of the Produce Scale's stand | None in the math. It hints at square numbers |
| 4 | One-sided belt | touch | The watermill's yard | None |
| 5 | Counting flowers | touch | A stone-edged flower bed on the green | None |
| 6 | Cart 1729 | touch | Beside the Fabric Shop, where its cloth is delivered | None |
| 7 | Pigeon pizza | toy | One of the Pizza Counter's outdoor tables | Pizza Counter, strongly: who really got more |
| 8 | Drawing machine | toy | The foot of the clock tower, by the clockmaker's spare cogs | Bakery, strongly: equal fractions |
| 9 | Penny frog | toy | The fountain's edge | Coin Counter, strongly: pennies are hundredths, dimes are tenths |
| 10 | Bottle band | toy | A bench beside the Juice Stand | Juice Stand, lightly: partly full jugs |
| 11 | Pea drop | toy | Emmy's garden behind the Produce Scale, by the pea poles | None. It hints at chance |
| 12 | Cake tower | puzzle | The Bakery's table, out in front | The Bakery in looks only. The hidden idea is doubling |
| 13 | Quilt animals | puzzle | The Fabric Shop's cutting table, by the cloths drying on the line | Fabric Shop, strongly: parts that add up to one whole |
| 14 | Thirsty pots | puzzle | The garden shed by the vegetable beds, under its rain pipe | Juice Stand, fairly: pouring to hit an exact amount, in whole cups |
| 15 | Silly seesaw | puzzle | The playground on the green | Produce Scale, lightly: comparing weights, with no decimals |
| 16 | Sliding picture | puzzle | The tiled wall on the square | None |
| 17 | Bubble trouble | prank | The fountain, and the washtub by the drying lines | Bakery, lightly: a sixteenth, an eighth, a quarter, a half, the whole |
| 18 | Copycat door | prank | The blue cottage in the south-west | None. Twice as many |
| 19 | Winking cottage | prank | The red cottage in the south | None. Three lights count from one to seven |
| 20 | The pizza thief | prank | A small table in front of the Pizza Counter's counter, beside Hypatia | Pizza Counter: eight slices, and less pizza each time |

Each toy's and puzzle's opening line (TG-27) is with its name in `specs/worlds/world-04.yaml`.

Bulk Bins and Price Tags have none: no game was found that honestly fits (TG-05).

## The scale (TG-42)
Every note is from the C major pentatonic scale: C, D, E, G, A. "C4" is middle C.

## Tiny touches

### 1. Ringing stones
The square's round floor is cut in 16 equal stones around the fountain. Roll AST-3R over them and each one rings, so a lap plays a tune.
- HG-101: A stone rings when AST-3R's middle comes onto it from another stone or from off the floor, and when it is tapped. A tapped stone rings at once and AST-3R also rolls to it, since the stones are the square's floor (an exception to TG-14), ringing the ones it crosses and the tapped one again as it arrives. Standing on one rings nothing more.
- HG-102: Counting clockwise as seen from above, from the stone just clockwise of north, the stones ring C4 D4 E4 G4 A4 G4 E4 D4, then the same eight an octave higher. So a lap is a tune and its echo, it is as good backwards, and a stone and the one straight across the fountain ring the same note an octave apart.
- HG-103: A ringing stone dips a little, a ripple runs out across it in its own color, and a note floats up. Stones an octave apart share a color. Nobody else makes them ring.
- HG-104: AST-3R rings them whenever it crosses the square, so for these the tune only dips to about half, not to almost nothing (TG-43). Kept: only that one has been rung (TG-30).

### 2. Duck shuffle
Tap the three ducks and they dive, then pop up in a new order. There are only six orders. Once all six have been seen, the smallest duck comes up in a sailor hat.
- HG-201: The three are told apart at a glance: a big white one, a middle brown one, a small yellow one. They swim in a line up and down their stretch of the river.
- HG-202: A tap on any duck sends all three under. They come up one after another in a line again, in an order never seen yet if there is one, chosen at random; otherwise in any order but the last. So the sixth order comes after at most five taps. The order they first swim in counts as seen.
- HG-203: The hat goes on the first time they come up with all six seen, and stays on for good. Tapping while they are under does nothing more than bubbles.
- HG-204: Kept: the orders seen, and the one they swim in.

### 3. Orange pyramid
Tap the stack of oranges and all 14 tumble. Emmy sighs and stacks them again in squares of 9, 4 and 1.
- HG-301: The stack stands on a low crate at the end of Emmy's row of crates, with room to roll all round: 3 by 3, then 2 by 2, then 1, each layer in the hollows of the one below.
- HG-302: The oranges roll and bounce, each its own way, never into the lane, the crate or anything standing near, and come to rest. They roll out of AST-3R's way, and one with no room to goes back to the stack. A tap while they are loose makes one of them hop. After a moment they are stacked again, a layer at a time from the bottom, however many people are about.
- HG-303: Kept: only that they have been tumbled (TG-30).

### 4. One-sided belt
A ladybug walks the mill's twisted drive belt. After one lap it is on the other side, and it never crossed an edge.
- HG-401: The belt runs over two wheels, one above the other on a post in the watermill's yard, waiting for its machine, with a half twist in it: a Möbius strip, as real drive belts were made so that they wear evenly. It stands still. Each wheel has two rims with a gap between them, so there is room for a ladybug on the belt's inner side too.
- HG-402: A tap sets the ladybug walking exactly one lap along the middle of the belt, leaving a line of chalk dots. It ends where it started and on the other side, and it can be seen on either side from the town's first view. A second lap brings it home and closes the chalk line, which is now on "both" sides. The next two laps wipe the line again as they go.
- HG-403: Kept: which of those four laps the ladybug has finished, and so its side and its chalk.

### 5. Counting flowers
Each tap opens the next flower, with 3, 5, 8, 13, then 21 petals.
- HG-501: Five buds stand in a row in a bed edged with stones, from small to tall. From the third on, each has as many petals as the two before it together. They look like real flowers with those counts: an iris, a buttercup, a delphinium, a ragwort and an aster.
- HG-502: A tap never waits: the next flower opens while the last one still does. The fifth is an aster, and when it opens AST-3R's ears shoot up and its tail light shines. One more tap and the row sneezes: the petals blow away and the buds close.
- HG-503: Kept: how many are open.
- HG-504: Each opens with a note, C5 D5 E5 G5 A5 from the first to the fifth, and for these the tune dips to about half, as for the stones (TG-43).

### 6. Cart 1729
Tap the number on the delivery cart and Ramanujan beams.
- HG-601: The cart stands beside his shop, between it and the lane, with 1729 painted on both its long sides. It carries two solid cubes built of small blocks: one 12 blocks along each edge, and one single block. A tap unpacks and repacks them into a 10-cube and a 9-cube: the same 1729 blocks. The next tap puts them back.
- HG-602: The grid on the cubes shows the blocks true to size, so the counts are really there for someone who counts.
- HG-603: Kept: which way it is packed.

## Toys

### 7. Pigeon pizza
Swipe to cut a pizza, or tap two spots on the crust. Pigeons grab the slices, and the one with the most gets too full to fly and waddles off.
- HG-701: A round pizza on a checked cloth, a dinner bell, and four pigeons waiting around it.
- HG-702: A cut is a straight line right across. A swipe that comes to the pizza becomes the whole line it lies on, and two taps on the crust make the line between them. A cut that would be shorter than half the pizza's radius is not made. So that a fair share is easy to make by hand, a cut is straightened, in this order: one that passes within 6% of the radius from the middle goes through it; then one within 4 degrees of standing at 45, 90 or 135 degrees to a cut already made takes that angle (the nearest one, and of two equally near, the later cut's), turning about its own point nearest the middle. A cut that comes out within 4 degrees and 6% of the radius of one already made is not made again: the knife just taps. With a keyboard, the arrow keys move a mark around the crust, 15 degrees at a time, and pressing a key sets one end of the cut and then the other. A button of its own moves the mark on too, for a screen reader without arrow keys, and the mark's place is said as on a clock.
- HG-703: Up to four cuts. The slices drift apart a little so that each can be seen. Four cuts can make 11 pieces at most, and every number of pieces the cuts really make is what is served.
- HG-704: Ringing the bell calls the pigeons, whole pizza or not. They take turns in a random order, a slice at a time and each time the biggest one left, until it is gone. A pigeon that gets none looks at the player, and is given a crumb by another.
- HG-705: Each pigeon grows with what it has eaten. The one with the most is too full to fly and waddles off; the others fly. If two or three share the most, they all waddle. If all four have the same, they dance. A pigeon "has the most", or the same as it, when its share is within 2% of a whole pizza of the biggest one.
- HG-706: The areas are worked out from the cuts, not guessed: a slice's share is its true part of the pizza, and all the shares add up to one whole.
- HG-707: Then a new pizza slides in. No cut can be made while the pigeons are eating. Kept: the cuts.

### 8. Drawing machine
Pick two cogs and turn the crank, and a pen draws a star. A 6 in a 16 and a 9 in a 24 draw the very same star, because the fractions are equal. Nobody says so.
- HG-801: A small cog rolls around inside a ring, with a pen on it four fifths of the way from its middle to its edge. Rings have 16, 24 or 30 teeth, small cogs 6, 8, 9, 10, 12 or 15. All teeth are the same size, so every small cog fits every ring. An arm makes every star the same size on the slate, whichever ring it came from.
- HG-802: The star is the true curve. For a small cog of *c* teeth in a ring of *r*, with *c/r* in lowest terms *p/q*, it has *q* points and closes after the cog has gone around the ring *p* times.
- HG-803: The tooth counts are stamped on the cogs, and the two in use hang one above the other on the machine: the small one over the big one, with "teeth" under them.
- HG-804: Turning the crank draws as far as it is turned; turning it back rolls the pen back along its line. A tap on the right half of the crank turns it by itself to the end of the star, a tap on its left half turns it back to the start, and another tap stops it; the arrow keys turn it a little either way. Every star starts with the pen at the top of the slate, on the ring's side. So changing a cog in the middle of a star rubs out what was drawn of it and starts again from there.
- HG-805: A finished star stays on the slate in the color of its chalk, and the next one takes the next color of six. A star the slate already has is drawn right over the first, line on line, and the whole slate gives a ring. A sponge wipes it. The slate holds the last six.
- HG-806: Kept: the cogs in use, how far the crank has turned, and the finished stars.

### 9. Penny frog
Toss in pennies and a clockwork frog swallows them. After ten it coughs up a dime. After ten dimes, out comes a dollar.
- HG-901: The frog sits on the fountain's edge with a glass belly that shows its pennies in two rows of five. Beside it a dish holds the dimes, in two rows of five as well, and a place for a dollar.
- HG-902: A purse by the frog never runs out. A tap on it, or a penny dragged from it to the frog's mouth, tosses one penny. The tenth fills the belly: the frog hiccups, the ten pennies drop away inside, and one dime rings into the dish.
- HG-903: The tenth dime does the same: the frog bows, the dimes slide away and a silver dollar stands up in its place. The next dollar takes the place of the last. Pennies tossed quickly all count, and none is lost in the middle of a hiccup.
- HG-904: Amounts are only ever shown as the coins themselves (TG-03).
- HG-905: Kept: the pennies, the dimes, and whether a dollar has come.

### 10. Bottle band
Drag the juice up or down in eight bottles, then tap them to play. Fuller bottles sound lower.
- HG-1001: The bottles stand in one row, or on two shelves of four, one above the other, where the window is too narrow for eight to be 48 dp wide with room for the mouse. Each bottle has eight marks and its juice stops at one of them, from one eighth full to full. From fullest to emptiest they sound C4 D4 E4 G4 A4 C5 D5 E5. (A bottle that is tapped does sound lower the fuller it is.)
- HG-1002: A drag on the juice moves it; a tap plays the bottle. With taps alone: a small tap above the bottle fills it by one mark and a cork below lets one out.
- HG-1003: A wind-up mouse stands at the end of the row. A tap sends it along the row (one shelf and then the other), tapping each bottle in turn, around and around at a steady pace, until it is tapped again. Juice can be moved while it runs.
- HG-1004: The bottles start as a rising row, fullest at the left. Kept: the mark each bottle is filled to. The mouse has stopped when the player comes back.

### 11. Pea drop
Tip a sack and the peas bounce down through pegs into jars. Every pea goes its own way, yet the pile makes the same hill every time.
- HG-1101: Eight rows of pegs over nine jars. At each row a pea goes left or right with the same chance, really at random.
- HG-1102: A tap drops one pea, and holding the sack pours them. A key press repeated, or one held, does the same.
- HG-1103: When any jar is full (36 peas), the sack stops, the peas still in the air land, a chalk line is drawn over the tops of the piles, and a hen eats the peas. The line stays behind the next pile, so the player sees the hill come back. A tap hurries the hen only once the line is drawn, so that quick tapping doesn't take the line away (TG-26).
- HG-1104: Kept: the peas in each jar, and the last chalk line.

## Puzzles

### 12. Cake tower
Move the cake to another stand, one layer at a time, never a big layer on a small one.
- HG-1201: Three cake stands. The cake starts with three layers. Finished, the cherry lands on top and a pigeon steals it. Then a new, bigger layer is slid under it, up to five; after five it is three again.
- HG-1202: It is finished when every layer is on one stand other than the one it started from.
- HG-1203: Only a top layer lifts. Let go over a stand where it can't go, or over nothing, it wobbles and goes back; anywhere above a stand is over it. With taps: tap a stand to lift its top layer, tap another to put it down, tap the same one to put it back.
- HG-1204: From every position of the layers the cake can be finished. At best it takes 7 moves with three layers, 15 with four and 31 with five.
- HG-1205: Kept: the layers, and the stand they started from.

### 13. Quilt animals
Seven scraps from one quilt square make a cat, a duck or a boat. Make up your own, sew on two button eyes, and it's an animal too.
- HG-1301: The scraps are the seven tangram pieces: two that are each a quarter of the square, three an eighth, two a sixteenth.
- HG-1302: A drag moves a scrap. A tap picks one: it rises a little and stays picked until another is, and two buttons show at the edge of the cloth, **Turn** (an eighth of a turn) and, for the slanted one (the parallelogram), **Flip**. A tap on the picked scrap turns it too, and a tap on the cloth moves it there. Let go or put down with a corner near a corner of another scrap or of the outline (closer than half the shortest side of the smallest scrap), it moves so that the two meet exactly. With a keyboard: pick, move, turn and flip.
- HG-1303: A pattern is an outline in chalk on the cloth, as big as the scraps make it. A small card pinned beside the cloth shows which one it is, and tapping it brings the next: the square, a cat, a duck, a boat, a house, a fish, and none at all. The scraps stay where they are when it changes. Every pattern is made of exactly these seven scraps, which a test proves by laying them out.
- HG-1304: A pattern is finished when every scrap lies inside its outline and none lies over another. Any way of doing that counts, not only the one it was designed with. Stitches run around the edge, two button eyes drop on, and it moves as its animal would.
- HG-1305: Two buttons lie by the cloth. Dragged, or tapped and then put down with a tap, on any scraps at any time, they are eyes, and go where their scrap goes: they wobble, and whatever has been made sways and looks at the player.
- HG-1306: Kept: where every scrap and button is, and the pattern.

### 14. Thirsty pots
Fill a flowerpot exactly to its line with two jugs. Hit it and the plant blooms. Overfill it and the plant sneezes on you.
- HG-1401: A rain barrel, a drain, two glass jugs, and a pot with a line on it. Each jug has its size stamped on it ("3 cups", "5 cups") and no marks between, and the pot has a tag with how much fills it to its line ("4 cups"). The water in all three can be seen. A new pot comes with both jugs empty.
- HG-1402: The moves: fill a jug at the barrel; empty it down the drain; pour one jug into the other until the first is empty or the second is full; pour all of a jug into the pot. Drag a jug onto what it should pour into, or tap the jug and then the place.
- HG-1403: Water in the pot adds up. On the line, the plant blooms. Over it, the plant sneezes the water out and the pot is empty again. A pot that has bloomed goes to the shelf after a moment, or at a tap, and the next pot comes.
- HG-1404: Pots come at random and never run out: jugs of 3 and 5, 2 and 5, 3 and 4, or 4 and 7 cups, and a line at a whole number of cups, no higher than both jugs together hold, that no more than 7 moves can reach. The same jugs and line never come twice in a row. The first three pots all have jugs of 3 and 5, with the line at 3, then 2, then 4.
- HG-1405: From every position of every pot the line can be reached.
- HG-1406: The last five pots to bloom stand on the shelf. There are six plants, and the next pot always has the one that isn't there. Kept: the jugs, the line, the water in all three, the shelf, and how many of the first three pots have bloomed.

### 15. Silly seesaw
Something heavy sits on one end. Balance it with a hen, a cat, a pumpkin and a goat.
- HG-1501: The four weigh 1, 2, 4 and 8. A load weighs from 1 to 15, and looks different every time (a trunk, a snowman, a tuba, a sleepy cow); how it looks doesn't give its weight.
- HG-1502: A drag or a tap puts one of the four on the empty end or takes it off. The seesaw tilts further the bigger the difference.
- HG-1503: When the four's end goes down by 4 or more, the load flies up, turns over and lands again. Nothing is hurt, and nothing is lost.
- HG-1504: Balanced, everyone bounces in time, and after a while the next load comes. Loads come at random, never the same weight twice in a row, and the first three weigh 3 or less, 7 or less, and anything.
- HG-1505: Every load has exactly one answer.
- HG-1506: Kept: the load, who is on, and how many of the first three loads have been balanced. A load is kept from the moment it comes, so leaving doesn't change it.

### 16. Sliding picture
Slide 8 tiles to mend a mosaic, and later 15.
- HG-1601: Three by three with one tile out. A tile next to the gap slides in when it is tapped or pushed. Tapping a tile in line with the gap slides the whole row.
- HG-1602: The game mixes a picture by sliding, from the finished picture, so it can always be put right. (Half of all ways to lay the tiles never can.) It never undoes its own last slide, and never leaves the picture finished.
- HG-1603: The first picture is mixed with 6 slides, and each one after it with 4 more. After four pictures of eight tiles come pictures of fifteen, mixed with 12 slides and then 6 more each time, up to 60.
- HG-1604: Finished, the last tile drops in and the picture comes alive for a moment. The next one is mixed when the player taps it. The pictures are AST-3R's face, the duck in its hat, an aster, and Ada's loaf, in turn.
- HG-1605: Kept: the picture, its tiles, and how many have been mended. A mix is kept from the moment it is made.
- HG-1606: In the town it is the middle of a tiled wall on the square, a monument to al-Kashi: *The Key to Arithmetic* (1427) set out how to reckon with decimal fractions, which this town's stalls live by, and how to measure arches and domes. The wall says only "al-Kashi 1427". It has two faces and the picture is on both, as the player left it, so it can be seen and opened from either side (TG-13). **(owner, Dec 25: "a tiled wall that serves as a monument to something"; whose, and how it looks, is a proposal)**

## Pranks
What holds for all of them is `specs/town-games.md` §3.1.

### 17. Bubble trouble
Sophie dares the player: "Psst! Bet you can't fill the whole square with bubbles." Soap is soaking in a washtub by the drying lines. Each splash doubles the foam. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- HG-1701: A pink bar of soap lies on the rim of the washtub and hops a little now and then. A tap on it or the tub sends AST-3R there, and it carries the soap on its head until it has been used, or until HG-1706.
- HG-1702: While AST-3R has the soap, a tap on the fountain is this prank's: it goes there and tosses the soap in. Until then, and again once the foam is gone, a tap on the fountain is the Penny frog's as ever. Asked by a tap on her before the soap is found, Sophie says "Where would you find some soap?", and with it, "Soap! Now, where does it go?"
- HG-1703: The square's floor is sixteen stones round. The soap makes foam on one of them. From then a tap on the fountain or the foam is a splash, and each doubles it: 2, 4, 8, all 16. The foam stands no higher than AST-3R's wheels. Nobody is under it, and everybody can go through it as if it weren't there.
- HG-1704: Sophie comes at the first foam. From four on, people who are out and about come to look, stop at the edge of the floor, and get a beard of bubbles each, which they like. At eight Sophie says "Half the square!"
- HG-1705: At sixteen she cheers. Then Hypatia comes over from the Pizza Counter: "Who else wants a bubble bath?" AST-3R beeps, is scrubbed in suds and comes out shining: "There. Squeaky clean." If AST-3R has rolled off by then, Hypatia only says "Look at all these bubbles!" The foam sinks away, the beards with it, the soap is back on the tub, and Hypatia is back at the counter.
- HG-1706: Left alone for a minute and a half, or if AST-3R goes into a stall, the foam sinks by itself, the soap is back on the tub, and everybody goes on with their day.

### 18. Copycat door
Knock on the blue cottage, and somebody inside knocks back twice as many times. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- HG-1801: A tap on the cottage sends AST-3R up a short curved path to its door, and it knocks once. More taps soon after are more knocks. When there has been none for most of a second, the answer comes: twice as many, a little louder. The knocks are light and on wood, and each is drawn in the air.
- HG-1802: Five knocks or more, or a fourth go, and the knocking inside goes on and on, faster and faster, and stops. The door opens, and an old man in striped pajamas comes out on the step, laughing: "Ha ha! You win. My knuckles are tired." He waves and goes in again.
- HG-1803: The garden's fence has a gate that stands open where the path goes through, wide enough for wheels, and there is no step at the door (TS-43).
- HG-1804: A tap while it is answering isn't lost: AST-3R waits with its head on one side.

### 19. Winking cottage
Tap the red cottage and a light comes on. Tap again and another one does. **(owner, Jan 1, 2027: "I like them all" of the ideas this takes the place of; the numbers, words and small behaviors are proposals)**
- HG-1901: It has three windows that can be lit: the one by the door, the one in its side wall (both side walls have it), and the small one under the roof. A tap anywhere on the cottage is the next of seven steps, and the lights are then the ones that make that number, if the first is worth one, the second two, and the third four. So it goes: door, side, door and side, roof, roof and door, roof and side, all three. Nothing says so.
- HG-1902: A lit window is warm yellow, and somebody's shadow goes by behind it as it comes on.
- HG-1903: With all three lit, somebody waves in each of them. Then the door opens and a small girl looks out: "That's all of us! Good night, Aster!" She goes in, and the lights go out one after another.
- HG-1904: AST-3R needn't be near. Left alone for a minute, the lights go out.

### 20. The pizza thief
A pizza cools on a small table beside the Pizza Counter's counter, cut into eight. Take a slice whenever Hypatia looks the other way. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- HG-2001: The pizza steams. Hypatia looks it over, then turns to her oven and hums, a note drawn in the air, then looks again, a few seconds of each, for as long as AST-3R is about. So it is plain which it is. It has no dare: a warm pizza asks for it (TG-33).
- HG-2002: A tap on the pizza sends AST-3R there. While Hypatia hums, it takes a slice, rolls back a little with it on its head, and "Munch!" it is gone. While she looks, AST-3R only looks up at the sky, and she says "Mm-hm?" Nothing is lost by that. While she is away from her counter for another prank, AST-3R only looks at the sky too.
- HG-2003: When she looks again she counts: "Five, six, seven… seven?" She looks puzzled, pushes the slices together and cuts the pizza afresh, so that there are eight again, each a little smaller: "There. Eight." So each pizza is seven eighths of the one before, and is drawn so. The second time she says "Is my pizza shrinking?", and the third time nothing at all: she lays her own slice on top, the way she likes it, with a bright red pepper: "And this one's mine."
- HG-2004: The fourth slice is that one. It was never meant for AST-3R, and nobody has put anything in anybody's food (constitution §13). AST-3R takes it, the lamp on its tail goes red, "TOOT!" goes its steam, and it spins once. Hypatia laughs: "Oh! That was mine. I like it HOT!" She pours it a cup of milk, and AST-3R cools down and beeps. If it has rolled off by then, the cup waits on the table and it cools down all the same. Then she brings out a big new pizza: "Next time, just ask. Who's hungry?" Up to three people who are near come, and everyone has a slice, AST-3R too. So nobody has gone without, and Hypatia has had the best of it (TG-34).
- HG-2005: Left alone for a minute and a half, or left for a stall, there is a whole pizza on the table again and Hypatia is back at her work. Her counter can be gone into all the while.
- HG-2006: It is on a table of its own, clear of the Pigeon pizza's (§7).

## Proofs
Each of these is a test of the game's rules with no screen (TG-04, TG-62):
1. Stones: 16 notes; the stone across is the same note an octave apart; a lap backwards is a lap of the same notes.
2. Ducks: all six orders are seen after at most five taps, from any start.
3. Oranges: 9 + 4 + 1 = 14, and none overlaps another in the stack.
4. Belt: one lap changes the side, two bring it back.
5. Flowers: 3, 5, 8, 13, 21, each from the third on the sum of the two before.
6. Cart: 12³ + 1³ = 10³ + 9³ = 1729.
7. Pizza: for thousands of random sets of cuts, the slices' shares add up to one whole and are never more than 11; two cuts at a right angle through the middle make four that are the same.
8. Machine: for every pair of cogs the curve closes after *p* laps with *q* points; pairs with equal fractions give the same curve, and no others do.
9. Frog: 100 pennies make a dollar, and no toss is lost however quickly it follows.
10. Bottles: eight marks, eight rising notes, fuller always lower.
11. Peas: over 10,000 drops the jars fill as 1, 8, 28, 56, 70, 56, 28, 8, 1 parts in 256, within chance.
12. Cake: every position of three, four and five layers can be finished; 7, 15 and 31 at best from the start.
13. Quilt: the scraps' parts add up to one whole; each pattern is laid out by the seven scraps with no overlap and no gap.
14. Pots: from every position of every pot, the line can be reached, and at best in no more than 7 moves from empty.
15. Seesaw: each load from 1 to 15 has exactly one set of the four that balances it.
16. Picture: every mix can be solved, checked by its parity, and none starts finished.
17. Bubbles: five splashes fill the sixteen stones, each but the first doubling what there is, and no order of taps on the soap, the fountain and Sophie leaves no way on.
18. Door: every answer is twice the knocks; the door opens at five knocks or at the fourth go, never before.
19. Cottage: seven taps show seven different sets of lights, no light is ever lit at none, and the eighth starts again.
20. Pizza thief: after every slice taken there are eight again, together seven eighths of what there was; none can be taken while she looks; the fourth is the pepper's; and from every step there is a way on.

## Build order
In batches that each go live (`specs/build-plan.md` W3), the first four being those suggested to him first **(proposal)**:
1. Ringing stones, Pigeon pizza, Drawing machine, Cake tower
2. Duck shuffle, Orange pyramid, Counting flowers, Cart 1729, One-sided belt
3. Penny frog, Bottle band, Pea drop
4. Quilt animals, Thirsty pots, Silly seesaw, Sliding picture

## Not decided
- Whether finding things feeds an achievement (TG-03).
- A game for Bulk Bins and one for Price Tags.
