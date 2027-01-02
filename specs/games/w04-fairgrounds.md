# Fourfair's Town Games

Status: **v2** — Jan 1, 2027: a prank and a puzzle (8 and 9). v1 Dec 31, 2026. Three puzzles and four surprises around Fourfair (World 4). The owner chose them on Dec 30 ("These ideas are great! Let's add them to the plan as-is") and played all seven in a rough build that evening: Four colors "is great! No notes"; Pig pens "is excellent!... It's simple, elegant, and the objective is clear. No notes"; Three sticks "is great. I really like this one. We just need to ensure the mechanics of dragging the sticks is easy"; "The easter eggs are all great!" So what each one is and how it plays is his decision, and only the numbers and small behaviors are proposals. The rules every one of them follows are in `specs/town-games.md` (TG-nn). Where each stands is `specs/design/world-04/fairgrounds/fourfair.md` §6. Platform-neutral. The file has the town's id. The names are working names.

| | Game | Kind | Where | Echoes |
|---|------|------|-------|--------|
| 1 | Four colors | puzzle | The sign painter's table, by the tiled map | None. It is the four color theorem, and the town's own four tents |
| 2 | Three sticks | puzzle | The giant vegetables' table, by the Science Fair | Rope and Tailor, lightly: laying lengths end to end |
| 3 | Pig pens | puzzle | The show ring, by Paddock Builder | Paddock Builder, lightly: fencing a place off. The hidden idea is that three cuts make seven pieces at most |
| 4 | Inchworm | touch | On the giant pumpkin beside that table | Science Fair: measuring, an inch at a time |
| 5 | Funhouse mirrors | touch | The mirror tent, on the lane between Paddock Builder and Rope and Tailor | None. Twice, half, and upside down |
| 6 | High striker | touch | The middle of the fair, by the bandstand | None. A quarter, a half, three quarters, and all the way |
| 7 | Ribbon goose | touch | The prize table, on the lane between the Science Fair and Rope and Tailor | None |
| 8 | How many in there? | prank | The acrobats' wagon: the caravan nearest the middle, with a striped curtain for a door | None. One, three, six, ten |
| 9 | Goat in the garden | puzzle | A lawn with a rose bed, by Paddock Builder | Paddock Builder, lightly: measuring out a place for an animal. The hidden idea is that a circle is everything one lead can reach |

What each number and thing on a puzzle's screen is called is said with it (TG-29). Festival Planner has none that echoes it: no game was found that honestly fits (TG-05).

Turning the window in the middle of a drag lets go of what the finger holds, as a cancelled touch does.

## 1. Four colors
The fair seen from above: a field of tents whose canvas roofs touch, each with its slopes up to a cap in the middle, a striped hem, and a pole with a small flag. Paint them so that no two that touch are the same.

Opening line (TG-27): "Paint every tent. Touching ones can't match".
- FF-101: Four pots of paint stand at the side, red, blue, yellow and green, each with a mark of its own, a heart, a square, a triangle and a diamond, which its tents have as well, so that nobody needs to tell the colors apart. The pot in use stands on a white card. Tap a pot and then tents; or drag from a pot, or from anywhere else on the field, to a tent: the brush in use goes with the finger, and paints the tent it is let go over. The tent under it gets a light round its edge, and keeps the color it has till then. The brush that shows how, before the first touch, dabs at one tent, all of it over that tent alone, and leaves its top in sight. A tent tapped with its own color goes back to bare canvas.
- FF-102: Where two that touch match, the seam between them is a zigzag with a "!" on it, until one changes. Tents that meet only at a corner don't touch. A card has the rule on it from the start, "Tents that touch can't match", so that it is still there when the opening line has gone, and counts "Painted: 3 of 6 tents". While any match the rule is red, and under the count is "Oops, two match", or "Oops, some match" where more than one seam has a zigzag.
- FF-103: From the second field on, some tents have their color already, and a small lock beside its mark: they stay as they are, and shake if they are tapped.
- FF-104: When all are painted and no two match, the flag on every pole goes up high and waves, and **More tents** comes up. There are six fields, of 6 to 12 tents, and after the last the first comes round again. The first can be done with three colors or four; every other needs all four.
- FF-105: Every field can be done with what is painted on it already, and from anywhere, because any other tent can always be changed.
- FF-106: Kept: which field, and its paint.

## 2. Three sticks
A giant carrot, a cucumber, a leek, and three measuring sticks with no marks on them: 1 foot, 3 feet and 9 feet. Lay them end to end, or turn one back, to come out exactly at the tip.

Opening line: "Lay sticks to reach the tip exactly".
- FF-201: The vegetable lies along the top with its name on it, "Giant carrot", or on a tag tied to it where it is too short for that. From its two ends a line goes down over the ground, each with its name on it, "start" and "tip"; the start's is thick. A mouse stands beyond the tip and points at it, and hides nothing. The grower stands behind the table, seen down to the hands, clear of the buttons, where the vegetable leaves room. Until the first stick lies there, "Lay the sticks here" is written on the empty sand, between the start and the tip in one line or two, or past the tip where that is too narrow, and never across a line. The three sticks lie on a rack at the bottom, "1 foot", "3 feet" and "9 feet", each drawn as long as it says, at the same scale as the vegetable.
- FF-202: **Easy to move.** A stick is dragged, from anywhere on it or within 24 dp of it, with the finger where it took hold. The sticks are at least 52 dp high, and the 1 foot one never less than 56 dp wide to a finger. As one is lifted, its places light up as dashed outlines on the ground: one going **on** from where the last stick ends, and one going **back** from there, where that doesn't pass the start. Each says which on a tag at its edge, "forward" or "back", which what is held never hides. Let go anywhere above the rack, on the ground or the vegetable, or a little over the rack's edge, and it slides into the outline that is nearest. Let go on the rack, and it goes back to its place there.
- FF-203: Laid sticks go one under another, each beginning where the one before it ends, so that one that goes back lies under the one it takes from. Each has an arrow for the way it goes, and a short one has its name beside it. One on the ground is dragged in the same way, to another place or off to the rack. One with others after it keeps the place where it lay all the while it is held, with its outline, the same way round: let go nearest to that, it lies there again and nothing has changed. Those after it close up only while another place is nearer, or once it is on the rack, and one that would then pass the start turns round. A tap on a stick on the rack lays it going on; a tap on one on the ground turns it round, where that doesn't pass the start, and takes it back to the rack where it does.
- FF-204: A dotted line goes up from where the last stick ends to the top of the ground. When it is the tip's, it goes on up to it, the vegetable gets a ribbon, or its tag does where the vegetable is so short that the ribbon would hide it, the sum is written once, `9 − 3 + 1 = 7 feet`, or only `9 feet` where one stick does it, and **Next one** comes up.
- FF-205: There are thirteen lengths, 1 to 13 feet, and every one can be reached. The first five are 4, 2, 8, 7 and 5; then come 10, 12, 6, 11, 13, 3, 9 and 1, and the first again. Any stick can always be taken back, so from anywhere it can be done.
- FF-206: Kept: which vegetable, and the sticks on the ground.

## 3. Pig pens
A show ring with a rail round it, pigs who all want to be alone, and three straight ropes. Slide the ropes' ends along the rail until every pig has a pen to itself.

Opening line: "Move the ropes. One pig in each pen".
- FF-301: Each rope runs straight across from one post on the rail to another, in a color of its own, twisted as a rope is, and may cross the others. Every post has an arrow each way along the rail, but none that would touch the next post or its arrow. A tap on an arrow slides its post a step that way, and more taps in the same place slide it on, though the post has come under the finger. The post in hand has a white ring round it, under its arrows. When the pigs come in no rope lies across one, every post has room for both its arrows, and most of the pigs share. Up close the ring is long, with round ends, so that it fills a wide window. Drag a post along the rail; it takes the finger anywhere near it, and slides past other posts. A rope dragged by its middle takes both its posts along. Or tap a post, and then the place on the rail where it should go, however near: it slides there. Until then the arrows of the others are gone, a tap on it lets it be, and a tap on another post takes that one instead. A pig under a rope lies flat on its belly, with its legs out and its tongue as well, until it is gone. Any other steps aside from the ropes near it, on its own side of them, so that it has some room.
- FF-302: A pig that shares its pen has a grumble over its head, one with a rope on it has a bubble with a bit of that rope in it, in its color, and one that is alone a heart. None of these covers a post or its arrows. A card counts "Alone in a pen: 2 of 5".
- FF-303: When every pig is alone, the arrows go, the pigs dance, and **More pigs** comes up. Then there is one pig more than before, and after seven there are four again, each time in other places and with the ropes laid in another way. There are 48 rings, twelve each of 4, 5, 6 and 7 pigs, and none comes again until all have been. With seven there is one way to lay the ropes, give or take a nudge: three straight cuts never make more than seven pieces.
- FF-304: Every ring can be done, and from anywhere, because a post can always be moved on.
- FF-305: Kept: which ring, and where the posts are. Whoever has kept none, as in every new look round in Explore, starts with four pigs, in one of the twelve rings of four, picked by lot. Each time the town is set out it is another one than the last time, as long as the game stays open. It is the one that is seen from the town.

## 4. Inchworm
A green inchworm sits on the biggest pumpkin at the fair. Tap it and it measures.
- FF-401: It loops along over the pumpkin, down its side and across the grass to AST-3R, an inch of its own at every loop, and leaves a small mark at each, a longer one at every fourth. Then it goes right over AST-3R, who holds quite still, and back to its pumpkin by another way. If AST-3R isn't near, it goes over the grower's little bench beside the pumpkin instead, and if AST-3R rolls off from under it, it is home at once. (Its inch is as big as its loop, as an inchworm's would be on a pumpkin of this size.)
- FF-402: A tap while it is on its way hurries it. The marks fade after a while. Before it sets out it measures something else first, another each time: the pumpkin all the way round, the leg of the vegetables' table, the cucumber. AST-3R keeps no marks.
- FF-403: Kept: that it has been found.

## 5. Funhouse mirrors
Three mirrors stand in a row at the mouth of a tent that is open in front, one tall, one low and one round, each in a frame of its own. Tap one, and AST-3R comes to look.
- FF-501: In the first AST-3R is twice as tall, in the second half as tall, in the third upside down, as the inside of a spoon shows a face. Each is true to that, and left and right are as in any mirror; in the third they are the other way about as well. AST-3R looks, tips its head, and is pleased; at the next tap it goes on to the next.
- FF-502: AST-3R is in a mirror from as far off as the other side of the lane, and doesn't go out of it on the way. Whoever else passes in front is in them too, in the same way, one at a time in each.
- FF-503: Kept: that it has been found.

## 6. High striker
A tower with a bell on top, a pad at its foot, and a mallet. Tap it, and somebody has a go.
- FF-601: A mouse takes the mallet, and the puck goes a quarter of the way up. At the next tap a child, half way. Then a goat, three quarters. Then AST-3R, who has no mallet, only rolls onto the pad: up it goes and rings the bell, and the crowd throws paper. Then the mouse again. The tower is painted in four equal parts, and from the usual view no lamp or pole stands before it, its pad or whoever has a go. Each of the three waits beside it and walks up to the pad for its go.
- FF-602: If AST-3R is far away, a tap when it is AST-3R's turn brings it over first (TG-14). A tap meanwhile hurries it.
- FF-603: Kept: whose turn it is.
- FF-604: Under reduce motion a tap shows how the go came out, for a moment: the puck at its height, and whoever had it by the pad (TG-50).

## 7. Ribbon goose
Four prize winners on a table, each with a blue ribbon: a pumpkin, a pie, a jar of jam and an ear of corn. A goose stands beside it, looking the other way.
- FF-701: At each tap she takes one more ribbon in her beak, from beside its prize, so that she can be seen doing it, looks round, and puts it on. When she has all four, the next tap has her walk off down the lane, wearing the lot, with the small dog who minds the table, and has been asleep beside it, running behind her. After a while she is back, and so are the ribbons. She has the strip before the table to herself: nobody can stand or roll there.
- FF-702: Kept: how many she has.

## 8. How many in there?
Tap the acrobats' little wagon and one of them comes out through the curtain. Then two more, then three, then four, and they stand on each other's shoulders. Hisako's dare: "Psst! How many acrobats are in the wagon with the curtain?" **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**
- FF-801: The wagon is one of the four caravans, turned into a small stage: a red and white curtain in its doorway, a yellow pelmet over it, and a plank down to the grass. It has the same at its back, with open grass behind, where they go in again. It is a stage door, and nobody is shut in (constitution §13). Beside it lies a round mat with a star, blue with a red edge, which they have to themselves: nobody can stand or roll there. Now and then the curtain stirs.
- FF-802: The first tap brings out one acrobat, who bows. The next brings two, who stand side by side with the first one up on their shoulders. Then three, with those three on top; then four. So there are 1, 3, 6 and 10, always a triangle with its point up. They wear red stripes and yellow ones by turns, and no two look alike. They turn with the view, so that they make a triangle from wherever it is looked at. A tap while they are still on their way counts as soon as they are up.
- FF-803: Each time they are up they throw their arms out and somebody says "Ta-da!" From the second tap on, two people who are out and about come to look. With ten they clap, and so does whoever else is near, and AST-3R lifts its ears. An AST-3R who stands in the acrobats' way rolls to where it sees well.
- FF-804: The fifth tap is their bow. They hop down, whoever is on top first, and go off behind the wagon one after another, and in at the back. The last one pops out through the curtain in front: "That's everybody!" Left alone for a minute they do so by themselves. It is found once all ten have been out and gone again.

## 9. Goat in the garden
A goat wants its lunch. Put its peg in the right spot, so that it can reach every weed and none of the roses. **(owner, Jan 1, 2027: "I like them all" of the ideas this is one of; the numbers, words and small behaviors are proposals)**

Opening line (TG-27): "Reach every weed, but none of the roses".
- FF-901: The lawn is seen from above, 10 squares by 6, a foot to a square. The goat wears a red harness round its middle with a lead clipped to it, never anything round its neck, and the other end is on a wooden peg. Weeds and rose bushes stand on corners of the squares. The circle it can reach is pale on the grass, and a weed in it stands up bigger, with its flowers open. In a tall window the lawn lies on its side. Wangari looks on from beside it. In the town the lawn is as the player left it, and the goat grazes about within its lead, or lies there, fed.
- FF-902: The peg is dragged, from near it or from anywhere on the lawn, or a tap puts it there: always on the nearest corner where nothing grows. An arrow points each way it can go, and until the first touch it slides to the next corner and back. The goat follows, and stands clear of it. **Shorter** and **Longer** change the lead a foot at a time, from 1 to 6, and a card says "Lead: 3 feet", with one of the squares under that, or beside it, and "1 foot". A rose that is inside the circle has a "!" over it.
- FF-903: **Let it graze**: the goat trots to everything it can reach and eats it, one after another. Every weed and no rose, and it lies down pleased, "Yum! All the weeds, and no roses.", and **Next lawn** comes up. A rose eaten, it looks sorry: "Not the roses. Try another spot." A weed left: "Some weeds are out of reach." Then all is as it was before, to try again, and what was said stays on its card until something is tried.
- FF-904: Exactly on the circle is in reach. No weed or rose is nearer to being on it than a tenth of a foot without being on it, for any right answer.
- FF-905: There are eight lawns, each with fewer right answers than the one before or as many, the last with one, and after the last the first comes round again.
- FF-906: With a keyboard the arrow keys move the peg, the way they point on the screen and past whatever grows there, and the buttons do the rest. A screen reader is told where the peg is, how long the lead, and how many weeds and roses are in reach.
- FF-907: Kept: which lawn, where the peg is, how long the lead, and whether the goat has had its lunch.

## Proofs
Each of these is a test of the game's rules with no screen (TG-04, TG-62):
1. Four colors: for every field, what touches what is worked out from the tents' own edges, a way to finish from what is painted already is found by trying, and every field but the first has none with three colors.
2. Three sticks: every length from 1 to 13 is reached by some way of laying sticks that never passes the start, found by trying them all; and from any way of laying them, taking them back gets to none.
3. Pig pens: for every ring a way is found by trying, with room to spare for a finger; every ring starts as FF-301 says; no two are alike; round after round, asked for by touch as well as with a key, the pigs that are drawn are the ones that are kept, and another number than before; and three straight ropes across a round ring make seven pieces at most, counted.
4. How many in there?: after one to four taps there are 1, 3, 6 and 10, each row one shorter than the one below it, and nobody stands on nothing.
5. Goat in the garden: for every lawn all the right answers are found by trying every corner and every lead; there is one at least, never more than on the lawn before, and FF-904 holds.
6. High striker and Ribbon goose: after so many taps, whose turn it is and how many ribbons are left are as said here.
