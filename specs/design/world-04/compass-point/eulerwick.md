# Eulerwick: the look, the layout and the people (paper design)

Status: **draft v1** — Jan 1, 2027. Tessera's fifth and last town. The owner played a rough build of its games on a page with a plan of the town (Dec 30), and asked for the whole build. Then, Dec 31: "Seven shops! This will be a big town. Let's make sure it doesn't feel cramped. The map may be larger than others, but it should still have plenty of breathing room." The plan he saw had the seven shops, the lanes and where each small game stands, and the layout here is that plan with more land. Everything else here is a **proposal**, his to change once he has walked it.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`. The folder has the town's id, `compass-point`.

## 1. What it is
The town on the bluff above the sea, where the lighthouse is. Everybody here turns something: a lamp, a compass, a kite on the wind, a road round a corner. Seven stalls: **Lighthouse**, **Surveyor's Tent**, **Slide Repair**, **Skate Ramp**, **Road Crew**, **Kite Shop**, **Stained Glass** (`specs/stalls/w04-point-shops.md`).

## 2. How it differs from its neighbors
Everything `../look.md` §2.1 says every town of Tessera has, it has. What is its own:

| | Evenwheel | Fourfair | Eulerwick |
|---|---|---|---|
| Its trade | Repeating and planning | Measuring, and making things fit | Turning, and pointing the way |
| The ground | Four round cogs of warm stone | Mown grass with sandy lanes | Short sea grass on white chalk, with lanes of pale crushed shell, edged with round white stones |
| Buildings | A tower, a barn, a brick hall, a shed | Four great striped tents | Whitewashed walls, slate-blue roofs and brass, each of its own outline |
| Shapes | Teeth, spokes, rows | Stripes, scallops, rings | Arcs, fans, points, sails |
| Water | The great river, past the gardens | The great river along the west | The open sea, from the north-east round to the south |
| Seen from | The gardens, looking north-west | The far side of the fair, looking north-west | The land side, looking north-east, with the sea behind |
| Sound | Ticking, chimes, hens | A crowd, a brass band, goats | Wind, gulls, a foghorn |

**Its four colors**, added to the world's twelve: whitewash `#FFFDF6`, sea blue `#4FA9D0`, slate `#5B7796` and coral `#F0785A`.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is the middle of the round floor. **The usual view looks north-east**, so that the top of the screen is north-east, where the lighthouse is, and the sea is at the top right and the right, as on the plan the owner saw.

**The town's shape** (TS-50) is an octahedron, flattened: a triangle of shops inside a triangle of shops, with twelve lanes, four at every one of the six doors. Each has a lane to every other but one: Lighthouse has none to Kite Shop, Surveyor's Tent none to Road Crew, and Skate Ramp none to Stained Glass. No two lanes cross. Each lane is one smooth curve (TS-56). They lie as one shape with the aprons of shell before each door, edged with round white stones at every step, and no other way has that edging. **Slide Repair** is the seventh, at the playground in the park, on a short way of its own off the lane between the Lighthouse and the Surveyor's Tent, so the six doors keep four lanes each.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The middle floor | (0, 0), radius 5.6 | A compass: 36 stones round, ten degrees each, in two tones, a coral point to the true north and N, E, S and W at its rim, with the tile band (`../look.md` §2.1) round it. In its middle, on a round plinth, a brass octahedron with panes of colored glass, twice as tall as AST-3R, which throws spots of color on the floor |
| **Lighthouse** | door (21.6, -23.7), facing south-west | On the headland. White with coral bands, 15 high, with a brass gallery and a lamp that turns. A low keeper's house is joined to it |
| **Stained Glass** | door (-6.1, -17.1), facing south-west | A small whitewashed hall with a steep slate roof and a tall pointed window of colored glass, the same on both its halves, over the door |
| **Road Crew** | door (15.6, 7.1), facing south-west | A long low yard shed with an orange and cream front, a steam roller beside it, a rack of signposts |
| **Kite Shop** | door (-15.7, 16.3), facing south-west | A narrow house of three floors, teal, with a loft door and a pole, and kites of every shape on strings from its roof, out on the wind and clear of the middle floor |
| **Surveyor's Tent** | door (-32.5, -10.6), facing south-west | Honey-colored canvas, square, with a brass theodolite on its tripod beside it and a weathervane on its pole |
| **Skate Ramp** | door (7.8, 32.5), facing south-west | A half pipe of planks with coral ends and a small ticket booth, whose door it is |
| **Slide Repair** | counter (-27.9, -35.7), facing south-west | The playground: a round of sand, 7 across from the middle, with the tall broken blue slide, a pair of swings and a rocking gull, and the repair cart with its awning |
| The paper table | (-12.2, 3.4) | On the green between the Kite Shop and the middle, under a striped parasol |
| The lamplighter's cart | (-24.3, 7.3) | Beside the lane from the Surveyor's Tent to the Kite Shop, half way |
| The cave | (36.1, -10) | In a knoll of chalk on the headland, its mouth toward the usual view |
| The lawn of the cat | (10.3, -10.6) | Before the lighthouse, within its light |
| The beach | along the east and south-east, about x 35 to 50, z 2 to 60 | 1.2 lower than the town, under a low white chalk cliff. The rock pool (46.4, 24.3), the crab (42.6, 19.1) and an old boat are on it |
| **The landing** | a stage from the beach into the sea, from (39.2, 33.6) to (52.4, 33.6) | Level with the way to it and with the steamer's deck (TS-43, TS-55). An arch over the way says "Eulerwick" on both sides |
| The way down | from Skate Ramp's apron to the beach | One smooth curve, 1 in 14 or less, as wide as a lane, with a low wall on its sea side. AST-3R uses it every time it comes or goes |
| Homes | five cottages, whitewashed, with slate roofs, at the edges, well clear | Not stalls |
| The signpost to the sea | (10.5, -4.2) | In the corner of the lawn where two lanes part, at the edge of the middle floor's shell. It points east |
| The ice cream cart | (17.7, -1.5) | On the green beside Road Crew |
| Roads out | north-west, and south | To Fourfair and to Port Myriad. A signpost stands where each leaves the town |

**Room** (TS-45). It is the largest town of the world, and the emptiest for its size. From any shop's door the shops it has a short lane to are 25 to 35 away; in Octus Valley the nearest is 13 to 25, and in Fourfair 17 to 30. At least twelve units are clear between any two buildings, and at least two and a half between a building and any lane that isn't its own. The green between the lanes stays open grass, with a tree, a bench or one small game to each field, never two (the signpost to the sea, in a corner between two lanes, goes with those, and Road Crew stands across the middle of its field, with a tree at the one end and the ice cream cart at the other). **Long walks don't drag:** on a way of more than twelve units AST-3R gets up to twice its usual speed, and slows down before it arrives, so that the next shop is five or six seconds away and the farthest twelve. From the landing it is ten seconds to Skate Ramp, the nearest, and 22 to Slide Repair, the farthest.

**All level** but for the way down to the beach. There is no step anywhere.

**The bluff.** The cliff is white chalk, 1.2 over the beach, two over the sea at the headland, and about five where the knoll of the cave stands at its edge, drawn in a few flat bands with grass hanging over its edge. A low rail of white posts and rope runs along it wherever AST-3R could come near. The wind blows out to sea: the trees lean with it, and the flags and the kites stream that way. Three gulls ride it along the cliff, and two sit on the posts of the landing and look at whoever comes.

**Nothing stands there only to be tried in vain** (as `../fairgrounds/fourfair.md` §3). What looks usable is a game of §6, or part of a shop, so that a tap goes to its door (the theodolite, the steam roller, the signposts, the kites, the slide), or answers a tap in some small way of its own:
- The brass octahedron turns once round, and its spots of color go round the floor.
- The steamer's bell, on its post on the landing, the swings (one swings by itself and squeaks), the rocking gull, and the telescope on the headland, which shows a whale's tail out at sea.

**Around it** (TS-46): the open sea from the north-east round to the south, with a buoy, a few sails, a row of small rocks with seals, and far out an island with a house on it; heath with gorse and grazing sheep to the north, hedged fields to the west, a pine wood to the south-west.

**On the map** (`../places.md` §1) the town is a small model of itself: the lighthouse on its white cliff, the six roofs round their lanes, the slide.

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **The walk.** Because four lanes meet at every door, all twelve can be walked once each, home again, from any door. **Leonhard Euler**, for whom the town is named, showed in 1736 that this is when it can be done. The lamplighter does it every evening.
- **The octahedron** of brass in the middle is the town: six points, twelve edges, and eight faces, which are the town's eight fields, the outside one being the eighth. Points and faces less edges are 2, as they always are (Euler again).
- **The compass** under it has 36 stones of ten degrees.
- **The lighthouse** has eight bands, an eighth of a turn for each of its eight windows.
- **The kites** over the Kite Shop are one of each: a square, a rhombus, a kite, a trapezoid, a right triangle, an isosceles one.
- **Stained Glass's** front is the same on both its halves, to the last pane. So is the Lighthouse's, and no other shop's.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Lighthouse | Hasan | al-Hasan Ibn al-Haytham, who explained how light travels and how we see | A tall Arab man with a grey beard, a sea-blue turban, a thick cream jersey and yellow rubber boots. Talks to every boat as if it could hear him |
| Surveyor's Tent | Radhanath | Radhanath Sikdar, who worked out how high Mount Everest is | A Bengali man with round glasses and a neat moustache, a khaki vest full of pegs and a coil of string on his shoulder |
| Slide Repair | Caroline | Caroline Herschel, astronomer, who found eight comets | A very small old white woman with a grey bun, blue overalls and a tool belt, who stands on a box. Tests every slide herself |
| Skate Ramp | Beatrice | Beatrice Tinsley, astronomer | A big cheerful white woman with a red braid, knee pads and a green helmet, older than anyone else on the ramp |
| Road Crew | Elijah | Elijah McCoy, engineer and inventor | A Black man with a white beard, an orange vest and a leather cap. Never in a hurry |
| Kite Shop | Gertrude | Gertrude Blanch, mathematician | A dark-haired white woman who uses a wheelchair, with a teal shawl and a reel of string in her lap |
| Stained Glass | Vivienne | Vivienne Malone-Mayes, mathematician | A Black woman with a high bun, tinted goggles pushed up on her forehead, and a leather apron over a violet dress |
| Out and about | Lewis | Lewis Latimer, who made better lamps | A Black man with a long lighter's pole: the lamplighter |
| | Margherita | Margherita Beloch, who found what folding paper can do | An old Italian woman with white curls, at the paper table with her scissors |
| | Chandra | Subrahmanyan Chandrasekhar, physicist | An Indian boy with a yellow helmet and a skateboard under his arm |
| | Mileva | Mileva Marić, physicist | A white woman in a long grey coat, who walks with a cane and looks at the sea |
| | Inge | Inge Lehmann, who found the Earth's inner core | A white girl with two fair braids and a bucket, on the beach |
| | Thabit | Thabit ibn Qurra, mathematician | A Syrian man in a brown coat, pushing a pram |
| | Tadataka | Inō Tadataka, who walked round all of Japan to draw its first true map | An old Japanese visitor off the steamer, in a straw hat and a striped jacket, with a walking stick |
| | Hertha | Hertha Ayrton, engineer and mathematician, who found how the sea makes ripples in the sand | A white visitor off the steamer, with dark curls, blue glasses and a yellow shawl |

Tadataka and Hertha stay round the middle floor and look at everything there, so that somebody is always near the signpost to the sea (CO-802).

## 6. Small games
Four puzzles, four surprises and two pranks: `specs/games/w04-compass-point.md`.

| | Game | Where (x, z) | What it belongs to, and what of it is seen from the town |
|---|------|--------------|--------------------|
| 1 | Lamplighter | (-24.3, 7.3) | Lewis's cart: two big wheels, a striped awning in sea blue and cream, and in it a can of oil and a coil of rope. Seven lanterns hang from a rail along its front. As many burn as he has lit of his map, the last only once it is done, and now and then a breath of wind goes along them |
| 2 | Bouncing light | (36.1, -10) | The cave in the knoll, and two eyes in the dark of it that blink, and sometimes come nearer. A red lamp on a post stands at one side of its mouth, and two mirrors on brass feet before it. Once the light has been brought in, the cave is yellow inside |
| 3 | Fold and snip | (-12.2, 3.4) | Margherita's round table, with a pink and cream parasol on a pole through its middle and a pink stool. On it are a pile of colored paper, a cat and a star snipped out, scissors, and a jar of brushes. A paper butterfly sits at its edge, and now and then flies once round the parasol |
| 4 | Cat and the light | (10.3, -10.6) | The lawn before the lighthouse, an open round of grass, 3 across from the middle. The cat sits half a step west of the middle of it |
| 5 | Square crab | on the beach, (42.6, 19.1) | A square of smooth sand, 2.1 to a side and straight to the usual view, with a pebble outside each corner. The sand inside is its own: nobody rolls there |
| 6 | Cartwheeling starfish | on the beach, (46.4, 24.3) | The rock pool, whose water is level and covers the sand all over its floor. From it a strip between two rows of six shells goes along the beach, in the usual view to the right and a little down, 2.6 long. That is the starfish's own as well |
| 7 | Weathervane gulls | on the Surveyor's Tent, (-30.4, -13.5) | Its weathervane, a red arrow on a brass pole, with N, E, S and W under it. The four sit in a row along the arrow |
| 8 | Which way to the sea? | (10.5, -4.2) | The signpost to the sea: a white post with coral bands, like those at the roads out, which turns on a foot of chalk by a brass ring with four knobs. AST-3R pushes it from (9.2, -4.7), on the lawn. Its arm is sea blue with waves and "Sea" on both sides, higher than anybody's head. On its foot, in a brass holder, a blue flag is rolled up |
| 9 | Right turns only | (17.7, -1.5) | The ice cream cart, pink and cream: three tubs under a striped awning, a big cone on its roof, and one red wheel with a white cloth tied round it. Beside it stands its sign, on a square blue board: a white arrow straight on, and one to the right |
| 10 | The sneaky gnome | by the door of the cottage in the north, (4.4, -48) | The cottage and its garden. His way goes round its west side, behind it and behind the garden's fence, close to both, where AST-3R has no room to go, and then over the lawn to (16.8, -35.3). There a stump stands by a tree, west of the lighthouse, with a blue teapot and a small cake on it and four red toadstools round it. Only he and his friends come and go. AST-3R stops at (14.4, -35.8), where it hides none of them |

The cart and the table are in sight from at least half of the way round, and the cave, which is let into its knoll, from where its mouth looks (TG-17). The signpost and the ice cream cart are in sight from the usual view and well to either side of it. All ten together add 7 in a hundred to the town's triangles and 6 draw calls, and with them the whole town takes no more than 295 (TG-16).
