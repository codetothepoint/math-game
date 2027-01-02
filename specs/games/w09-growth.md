# Halflife Hollow's Town Games

Status: **v4** — Jan 2, 2027: a third puzzle (9). v3 Jan 1, 2027: a prank (8). v2 Dec 30, 2026 (new homes for the two puzzles, which play as they did). The two puzzles, the pond and the four surprises around Halflife Hollow (World 9). The rules every one of them follows are in `specs/town-games.md` (TG-nn). Where each stands is `specs/design/world-09/growth/halflife-hollow.md` §3.1. Platform-neutral. The file has the town's id, `growth`.

The first seven are the owner's choice, Dec 27: each was put to him in a line or two, and he played Amoeba dish and Ring the bell as sketches. Of the last three, with three more for Port Myriad, he said "As long as these are well placed and in the context of the actual surroundings, I love all of these!" What a game's first paragraph says is what he chose. The numbers, limits and small behaviors after it are proposals, except where a mark says otherwise. The names are working names. After playing them in the town he liked both puzzles and asked for better places for them (Dec 29). He played both in the places they have now as sketches: "both excellent" **(owner, Dec 30)**.

| | Game | Kind | Where | Echoes |
|---|------|------|-------|--------|
| 1 | Amoeba dish | puzzle | A cool cabinet let into the Culture Room's front wall | Culture Room, strongly: a culture that doubles, and where it has to start |
| 2 | Ring the bell | puzzle | The Timber Lab's open bay, where it tries out sports floors | Timber Lab: what is left after each halving |
| 3 | Doubling pond | touch | The pond by the Timber Lab, the one that is half green | Culture Room: twice as much every day |
| 4 | Echo mouse | touch | The foot of the long wall of rock behind the glasshouse, which sends sounds back | Timber Lab: half as much each time |
| 5 | The almost frog | touch | The grass beside the pond | Timber Lab: half of what is left, for ever |
| 6 | Folding paper | touch | A table outside Fine Print | None. The hidden idea is how soon doubling gets out of hand |
| 7 | Glowing mushrooms | touch | The damp shade of the channel's last arches, near the basin | Timber Lab: half of them, then half again |
| 8 | The fish story | prank | The round basin the channel falls into, and everybody near it | Rumor Mill, strongly: each one tells two more |
| 9 | Share the water | puzzle | A small hillside of terraces under the rim, near the basin, which the channel waters | None. Half, a quarter, an eighth |

Each puzzle's opening line (TG-27) is with its name in `specs/worlds/world-09.yaml`.

## 1. Amoeba dish
A dish with one amoeba in it. Splitting doubles them all, and a dropper lifts one out. Make exactly the number on the card. Going over is fine, and any way there wins. The fewest moves earn a little dance. "Yes, love it" **(owner, Dec 27)** It stood on an open table before: "I'm not sure why it's just sitting on an open table outside though. Anyway we can make this puzzle feel less exposed? But I really like this game." **(owner, Dec 29)** So it is where a lab keeps such a dish: in a cabinet, behind a door with a round window. Amoebas like it cool and dim, not warm, so this is a cooled cabinet at 18 °C with a soft lamp (Sources).
- GG-101: A dish starts with 1. **Split them all** makes two of every amoeba at once. The **dropper** lifts out one. A card has the number wanted, from 5 to 44, as in "Make 11 amoebas", and a slate says how many there are.
- GG-102: A dish holds up to 48. With more than 24 in it, a split only makes them all bulge and sink back: there's no room. The dropper never takes the last one.
- GG-103: Every number can be made, in 4 to 11 moves at best; 8 takes only three, so the card never asks for it. The first card is his sketch's, 11. A number is never the same twice in a row.
- GG-104: As soon as the count is the number wanted, the card turns green and the amoebas cheer. If no way there is shorter, they dance. If one is, a slip of paper by the dish says "There's a shorter way, too", and that is all: how many moves the player made, or the best way takes, is never counted or shown (TG-03).
- GG-105: The buttons are **Split them all**, **Lift one out**, **Undo**, **Start over** (the same number, from 1) and **New number**. After a win a tap brings the next number, once the win has been seen for a second. Only Undo and Start over do what they always do.
- GG-106: Tapping the dish anywhere splits, and tapping the dropper lifts one out. The dropper can be dragged to the one it is to take, and an amoeba can be dragged out of the dish. A tap never waits for the last one to finish, but for that second after a win (TG-26).
- GG-107: Kept: the number wanted, how many there are, and the moves made since the dish had one (the last few hundred of them).
- GG-108: Up close the cabinet's door is open and the view looks down into it: the dish on a wire shelf, the lamp and the lit wall behind it, the dropper in a clip, and a dial that says 18 °C. The card and the slate hang on the inside of the door, or on the back wall where the window is tall. The dial and the lamp do nothing.

## 2. Ring the bell
A ball bounces half as high every time. Pick how high to drop it, so that the bounce the card asks for just taps the bell. "As long as the text indicating height and rebound rate are clear, this is a perfectly fine puzzle" **(owner, Dec 27)** It stood in the grass before: "it does feel out of context. It's just sitting there next to the Timber Lab. Any way we can redesign this so it fits into the world better? What real-world thing does this puzzle resemble?" **(owner, Dec 29)** It is how sports floors and balls are tried: a ball is dropped from a set height, and someone measures how high it comes back. A tennis ball comes back a little over half as high from hard ground, and a good gym floor gives back at least nine tenths of what concrete does, so on a wooden floor half is about right (Sources). The ball is a tennis ball, and what it is dropped on is a stretch of varnished maple gym floor with a court's lines on it.
- GG-201: A post in centimeters, red and white by turns, stands where the ball is dropped. The ball hangs from an arm that slides up and down it. It hops away from there along the floor, and the bell hangs where the bounce on the card reaches its top. The bell's height is written right beside it, as in "Bell: 20 cm". A sign with a picture of the ball on it says "Each bounce is half as high". How high the ball will be dropped from is written beside it. All three are large enough to read at a glance, in every window.
- GG-202: The card says which bounce: the 2nd, the 3rd or the 4th. The bell hangs from 8 to 48 cm up, always so that one height on the post is right, from 64 to 200. The first is his sketch's: the 3rd bounce, and a bell at 20 cm.
- GG-203: The ball is dragged up and down the post, or moved by two buttons, 4 cm at a time and always to a multiple of 4, from 8 to 200. It starts at 60.
- GG-204: **Let it go** drops it, and so does a tap on the ball. The top of each bounce, up to the one asked for, leaves a dashed mark where it was, and its height is written on the floor in front of it. On the bounce asked for, if it comes up to the bell exactly, it taps it, and the bell rings.
- GG-205: From any other height that bounce goes over the bell or stays under it, and rings nothing. The ball rolls away along the floor and is back in its arm to be tried again, and the marks stay until it is moved or dropped. Nothing says how near it was but the marks and their heights. One that misses by less than can be seen is drawn a little further off, and those after it are half of that.
- GG-206: After it has rung, a tap brings the next bell, once that has been seen for a second. A tap while the ball is on its way hurries it, and it still rings (TG-26). **New bell** does whenever the ball is still. The same bell never hangs twice in a row.
- GG-207: Kept: the bell, the bounce, and how high the ball is.

## 3. Doubling pond
The pond that is half green. Each tap is a day. The weed doubles until the pond is full, and then the ducks eat it back. "The pond with the doubling weeds is a good one too." **(owner, Dec 27)**
- GG-301: The pond has room for 32 patches of weed. As the town is found it has 16, exactly half of it.
- GG-302: A tap is a day. The first one fills the other half at once, as doubling does. Nothing else shows that a day has gone by: only the weed grows.
- GG-303: When the pond is full, the next tap brings three ducks, who eat it all back but for one patch. From there each tap doubles it: 1, 2, 4, 8, 16, 32.
- GG-304: A tap never waits for the last one to finish (TG-26).
- GG-305: Kept: how much weed there is.

## 4. Echo mouse
AST-3R beeps, and the echo comes back half as loud, again and again, until a tiny mouse beeps back. **(owner, Dec 27: "Let's also add the Easter eggs")**
- GG-401: There is a little arched door at the foot of the rock, with crumbs in front of it. The rock over it can be tapped too.
- GG-402: A tap makes AST-3R turn to it and beep. The beep comes back four times, each half as loud as the one before, with a ring in the air that is half as big.
- GG-403: Then it is quiet for a moment, and a mouse looks out of the hole and beeps back, with a ring of its own, no bigger than the last.
- GG-404: Kept: that it has been found.

## 5. The almost frog
Each hop covers half the distance left to its lily pad. It never quite lands, so it sighs and steps over. **(owner, Dec 27)**
- GG-501: A frog sits on a flat stone in the grass, some way from the pond, and looks at a lily pad at its edge.
- GG-502: A tap sends it off. Every hop takes it exactly half of the way that is left, and is half as high as the one before. A flat stone lies where each lands, half as far from the pad each time, and they get smaller with that, so that the halving can be seen when it is still.
- GG-503: After the sixth its nose is a hair's breadth from the pad. It looks at the gap, sighs, and steps over. It sits there, pleased with itself, until the next tap sends it back to where it began, in one great leap.
- GG-504: Kept: which side it is on.

## 6. Folding paper
Each tap folds a sheet of paper and doubles its thickness, until the stack pokes through the clouds. **(owner, Dec 27)**
- GG-601: One of Fine Print's sheets lies on a small table beside its door, flat, with more of them on the shelf below.
- GG-602: A tap folds it once more, and never waits for the last one (TG-26). It gets twice as thick, and stays wide enough to see, which no real paper would (TG-06: a cartoon's liberty, and the point of the joke).
- GG-603: From the seventh fold a small ring of cloud hangs over it. The ninth goes up through that, above Fine Print's roof. One more tap and it all comes unfolded, and floats down to the table as one sheet.
- GG-604: Kept: how often it is folded.

## 7. Glowing mushrooms
Half of them blink out, then half again, until the last one winks at you. **(owner, Dec 27)**
- GG-701: Sixteen mushrooms with glowing caps grow where the channel's shadow keeps the ground damp.
- GG-702: A tap starts them. Eight go out, then four, then two, then one, with the same time between: which ones, no one could say beforehand, only how many. It is how the glow of a real thing that decays goes down.
- GG-703: The last one stretches up over the others, opens its eyes, winks, and goes out too. Then they all come back, one after another.
- GG-704: Kept: that it has been found.

## 8. The fish story
A tiny fish lives in the basin. Tell somebody you saw it, and by the time the whole town has heard, it is a whale. Kiyoshi's dare: "Psst! Seen the fish in the basin? Go and tell someone." **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- GG-801: Now and then a small orange fish, no longer than a hand, hops out of the basin and in again, in front of where the water comes down. A tap on the basin makes it hop, and from then AST-3R has a thought over its head: a tiny fish. If Kiyoshi is saying something just then, the thought comes after it, and it stays for as long as there is somebody to tell (TG-36).
- GG-802: With that thought, a beep near somebody, or a tap on them, tells them. They come over to AST-3R to hear it, and think of a fish as well, twice as long. That is one. Kiyoshi knows already, and if nobody else is near says "I know! Tell somebody else!"
- GG-803: They tell the two who are nearest: two fish, twice as long again. Those two tell two each: four, and by now it is a whale with a spout. It is the same orange and has the same smile at every size. What people think is drawn in a bubble, with no words, and smaller on a phone. Where there is room, those who think of it at the same time stand well apart to the side as the view sees it, so that they can be counted. A screen reader is told each round in a sentence: "Lise and Percy picture the fish twice as big again." Nobody is told who knows already.
- GG-804: Then everybody says it at once, "A WHALE?" (or "THAT big?", where there were too few people for a whale), and comes to the basin to see, as many as there are, in a ring at its edge with room between them, and nobody in front of the fish or behind the falling water as the view sees it. Who comes from furthest still has the whale in mind on the way, and the first of them there asks "Where’s the whale?" Kiyoshi comes too. Whoever isn’t there after a quarter of a minute goes back to their day, and if AST-3R is off somewhere, they wait a few seconds for it.
- GG-805: It is quiet. The tiny fish hops out, and in again: "plip". They look at each other, and laugh. The one who told it first, of those who are there, says "It WAS bigger when I told it." The fish hops once more, they all wave at it, and Kiyoshi says "Hello, little fish!" Then they go on with their day.
- GG-806: The story is about a fish, never about somebody (constitution §13), and it is a jolly fish at every size. Everybody who is out and about hears it, wherever they are: those who are far off hear it on their way, and go straight to the basin. There are never seven of them, so those who keep a shop near by make up the number. They hear it where they stand, and stay there. Where there are still fewer, it doubles as far as there are people.

## 9. Share the water
Water runs down from the channel and forks, and forks again. Turn the gates so that every garden gets just its share. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**

Opening line (TG-27): "Give every garden just enough water".
- GG-901: A hillside of small terraces is seen from the front. Water comes in at the top and runs down through stone runnels, one to three rows of forks, to two to four gardens at the bottom. At each fork is a gate: a wooden wheel with pegs round it, and on it a spout that the water runs down. It points left, right or straight down, and sends the water all left, all right, or half to each side. Two runnels that meet run on together. How wide a stream is shows how much water is in it.
- GG-902: A tap on a gate turns it to the next of its three ways, and a drag leans it the way the finger goes. The water follows at once (TG-26), and the picture catches up, from that gate down. Until the first turn the top gate stirs a little by itself (TG-25).
- GG-903: Each garden has a glass tank beside it, marked in eighths from end to end, with a dashed line across it and a small flag beside that with "goal" on it. Full, it holds all of the water. The water in it stands at its share, and the card under it says both: "Has 1/4, needs 3/8", or "Has none", or "Has all". At the goal the line is solid gold, as everywhere in the Hollow. Too little, and the plants hang their heads; too much, and they hang them too, and stand in a puddle with a duck on it; just enough, and they stand up and flower.
- GG-904: When every garden has just its share they all bloom, the gates stay as they are, bees come, and **Next garden** comes up. There are eight hillsides, from one fork to six, and every one has at least one gate that must share. After the last the first comes round again.
- GG-905: All the water always goes to the gardens, so what is too much in one is too little in another. From any way the gates stand every other can be reached, so nothing can go wrong (TG-04).
- GG-906: With a keyboard each gate is a key by its place: "Gate 3, middle right: shares", and the arrow keys to the left and right lean it. A screen reader is told what each garden has and needs as the puzzle opens, and then as it changes, the ones that changed only.
- GG-907: Kept: which hillside, and how its gates stand. In the town the water runs as it was left: as many gardens, a stream to each as wide as its share, and flowers that stand up where it is right.

## Sources
- Amoebas are kept cool and dim: 15 to 20 °C under low light (Culture Collection of Algae and Protozoa, strain sheet for *Amoeba proteus* 1503/9); at room temperature, in the dark, and "very sensitive to higher temperatures" (OpenWetWare, Pelling lab, "Amoeba proteus Culture").
- How high a tennis ball comes back: 135 to 147 cm for a usual one, up to 151 for a fast one and from 122 for one made for high places (International Tennis Federation, *ITF Ball Approval Procedures* 2026). It is dropped from 254 cm, 100 inches, onto granite (ITF, *Ball Approval Tests*), so that is 48 to 59 in a hundred.
- A good indoor sports floor sends a ball back at least 90 in a hundred as high as concrete does (ASTM F2772, table 2; measured as in ASTM F2117). It is measured with balls of indoor sports; that a tennis ball does as well is our own estimate.

## Proofs
Each of these is a test of the game's rules with no screen (TG-04, TG-62):
1. Amoeba: for every number from 5 to 44, but 8, the fewest moves are 4 to 11, found by trying every way, and from every count a dish can have there is a way to every number.
2. The bell: over many bells, exactly one height the ball can have is right, and it is from 64 to 200. The bounce asked for comes up to the bell from there, and from no other.
3. The pond: six taps from one patch fill it, and the next leaves one. The patches never overlap, and all have the same area.
4. The echo, the frog and the mushrooms: each step is exactly half of the one before.
5. The paper: each fold is twice as thick, the ninth is above the roof, and the one after brings it back.
6. The fish story: with seven or more people, one, two and four are told, nobody twice, each by somebody who heard it the round before; to each round the fish is twice as long as to the last, and the third has a whale. With fewer, all of them are told, and it ends.
8. Share the water: for every hillside the shares add up to one whole whichever way the gates stand, a way to give each garden its goal is found by trying them all, none starts finished, and each needs a gate that shares.
