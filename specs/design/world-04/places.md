# World 4's places: its map, Octus Valley, and the shapes of its towns (plan)

Status: **proposal** — Dec 25, 2026. Where things stand on World 4's map and in Octus Valley, taken from the sample town the owner walked ("This looks amazing and is so far beyond what I imagined") as it was laid out again after his notes on room, edges and outskirts (`specs/towns-and-stalls.md` TS-44 to TS-46). He hasn't ruled on the new layout yet. The rules are in `specs/towns-and-stalls.md` §3 and `specs/art-direction.md` AD-09 to AD-12; the numbers here are a plan to build from, and may move as long as the rules hold. §2 is the town as built. §3 and §4, added later the same day, are layouts **planned and not built**: the owner asked for them in the specs and is still reading their design.

Reference pictures, in `hearthbake/reference/`: `town.png` and `ramp.png` (Octus Valley), `ast-3r.png` (AST-3R curious, puzzled and delighted), `bakery-room.png` (the Bakery's room and Ada; its top bar is an older one, replaced by GF-20).

## 1. World 4's map
Seen from above at the fixed angle, all on one screen or a short drag. The river winds down the middle from north to south, and the land between and beyond the towns is **wilderness**, out past every edge of the screen: woods, flower meadows, rocky hills and ponds with reeds. (Owner, Dec 25, on the striped fields it had: "The fields also look a bit silly. Because this is beyond the towns, perhaps these areas could be wilderness zones.")

**The roads** make one ring through the towns and over two bridges, north and south, with a short way in to each town. A road is one unbroken shape: it bends in curves, rises to a bridge or a landing stage in one easy slope of the same width, and joins another road in rounded corners. (Owner, Dec 25: "the roads don't connect smoothly from the raised roads down to the curved roads.")

| Place | Where | Its line on the map |
|-------|-------|---------------------|
| Spaceport | South-west, on the west bank | |
| Octus Valley | The middle of the west bank, upriver of the spaceport, with its landing stage on its east side, as in §2 | Fractions and decimals |
| Port Myriad | South-east, on the east bank | Big numbers |
| Eulerwick | The middle of the east bank | Geometry and angles |
| Evenwheel | North-west, on the west bank | Operations and patterns |
| Fourfair | North-east, on the east bank | Measurement |

**The ride** is a paddle steamer: AST-3R rolls down the ship's ramp and up the road to a landing stage, straight aboard, and off again at the town's own landing stage. The stages are level with the steamer's deck, which reaches out to them just ahead of the paddle wheels, so nobody needs a step (TS-43). The spaceport and Octus Valley are on the same bank; the steamer goes up the river between their two stages. About eight seconds, less with a tap (GF-25).

## 2. Octus Valley
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is just north of the middle of the square. The usual view looks north-west from above, so north is up and to the right on the screen; the player can turn it all the way round (TS-52).

How it grew: a farm road from the south-west met the river at its one good crossing. The square is where that road, the river road and the mill lane meet.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The square | centre (0, 1), about 7 across the round floor | A fountain in the middle; the floor is cut in 16 equal parts, never labelled |
| The Rise | north of z = -5 | Ground 0.4 higher than the square, held by a low stone wall that runs out to nothing at both ends |
| Steps up the Rise | x -1.2 to 2.5, at z = -5 | |
| **The ramp** up the Rise | x 3.3 to 7, from z = 0 to -5 | Beside the steps, as wide as they are, in the middle of the way from the square to the Bakery. 1 in 12 |
| Bakery | building (8.4, -11.7), door (10, -9.5) | On the Rise. Level doorway, no step |
| Pizza Counter | building (-5.1, -11.8), door (-6.3, -9.6) | On the Rise |
| Clock tower | (-11.9, -9.6) | On the Rise; not a stall |
| Fabric Shop | building (-14.3, 2.9), door (-12.1, 1.6) | West of the square |
| Produce Scale | stand (-6.8, 14.3), counter side (-5.4, 14.5) | On the farm road |
| Juice Stand | stand (10.4, 13.9), counter side (9.2, 13.4) | On the riverside lane |
| River | runs north to south, its west bank about x = 20 at the bridge and x = 15 up by the watermill, about 4.6 wide | A steamer, a landing stage, reeds |
| Bridge | crosses at z = 3.2 | Rises 0.36 over about 4 units at each end |
| Cottages | six, on the lanes around the edge | Not stalls |
| Watermill | on the river's west bank behind the Bakery, about (13, -18) | Set along the river, its wall at the water's edge, so that the whole wheel hangs over the river, clear of the bank. Its lane ends at (9, -16) |
| Windmill | beyond the mill lane, to the north | |

**Roads out** (TS-26): the farm road south-west, the pasture lane west, the mill lane north, and the river road east over the bridge.
**The paths** are drawn as one shape with the square: curved, with round ends and rounded corners where they meet.
**The outskirts** (TS-46): wheat and vegetable fields, orchards, hedged pasture with sheep, a pond, woods, barns and low hills, out to about 60 units.
**The other stalls** (Bulk Bins, Coin Counter, Price Tags) have no building yet. Each gets one when it is designed, at its place in §3; until then the town doesn't show them.
**A new game** puts AST-3R in the square at about (2.7, 3.4), facing the ramp and the Bakery.

### 2.1 Where the town games stand
The games are `specs/games/w04-hearthbake.md`. A toy or a puzzle also has the spot where AST-3R stops. Each keeps clear of today's lanes and solid things (TG-12). The lanes planned in §3 are drawn to leave them room.

| | Game | About where (x, z) | Notes |
|---|------|--------------------|-------|
| 1 | Ringing stones | (0, 1) | The square's own floor, around the fountain |
| 2 | Duck shuffle | the river at about z = -3.4 | Up and down a short stretch between the bridge and the drawing machine, where nothing on the far bank hides them |
| 3 | Orange pyramid | (-4.7, 8.9) | On a low crate on the grass up from Emmy's stand, with room for all 14 to roll |
| 4 | One-sided belt | (16, -10.6) | On a post by the river, below the watermill, in sight of the lane |
| 5 | Counting flowers | (1.5, 9.5) | On the green south of the square |
| 6 | Cart 1729 | (-7.4, 5) | On the grass down the lane from the Fabric Shop |
| 7 | Pigeon pizza | (-2.4, -5.9) | On the Rise, a table out in front of the Pizza Counter |
| 8 | Drawing machine | (16.6, -6.4) | On the grass between the Bakery and the river, in sight of the watermill |
| 9 | Penny frog | (0, 2.4) | On the rim of the fountain, south side, with its purse and dish on a ledge in front |
| 10 | Bottle band | (11.3, 8.6) | On a bench beside the riverside lane, just up from the Juice Stand |
| 11 | Pea drop | (-7.6, 22.7) | At the end of the farm road, facing it |
| 12 | Cake tower | (8.2, -6) | On the Rise, a table in front of the Bakery |
| 13 | Quilt animals | (-6.5, -2.5) | On the grass between the square and the Rise, a table with the cloth over it. By the Fabric Shop something hides every spot that is big enough from some side of town |
| 14 | Thirsty pots | (9.2, 17.2) | On the grass just below the Juice Stand: the barrel, a bench and a shelf |
| 15 | Silly seesaw | (3.5, 15) | On the grass between the Produce Scale and the Juice Stand, clear of where the oranges roll |
| 16 | Sliding picture | (-5, 0.25) | Flat in the square's paving, on its west side: rolled over like the rest of the floor |

## 3. Octus Valley as a cube (planned, not built)
**(proposal)** Octus Valley's shape (TS-50) is a cube, flattened: eight stalls for its eight corners, twelve lanes for its twelve edges, no two lanes crossing. Hold a lamp over a wire cube and its shadow is a square inside a square; that shadow is the town. None of the five stalls standing today moves.

- **The inner square:** Bakery, Coin Counter, Juice Stand, Fabric Shop, in that order around the square.
- **The outer square:** Pizza Counter, Price Tags, Produce Scale, Bulk Bins, in that order around the town.
- **The four lanes between them:** Bakery to Pizza Counter, Coin Counter to Price Tags, Juice Stand to Produce Scale, Fabric Shop to Bulk Bins.

**The three stalls to come:** Coin Counter at about (13, 2.6), on the open patch between the square and the river, small because it is the tightest spot in town; Price Tags at about (29, -1), across the bridge, in place of the green-roofed cottage; Bulk Bins at about (-21, -5.5), in place of the pink cottage.

**The lanes.** Points a lane passes through between its two stalls, as (x, z). Six are there today, two are partly there and four are new. It is a first sketch: a lane starts at its stall's door or behind the building, and bends round what already stands, or a tree, a garden bed or a barn makes way for it, as long as no two lanes cross.

| Lane | Passes | Length |
|------|--------|--------|
| Bakery, Pizza Counter | (1.6, -8) | 17 |
| Bakery, Coin Counter | (12.2, -6.9), (14.6, -4.6), (15.2, -1) | 14 |
| Coin Counter, Juice Stand | (14.2, 7), (12.6, 10.4) | 13 |
| Juice Stand, Fabric Shop | (7.6, 9.6), (4, 6.6), (-1.5, 5.6), (-7, 3.8) | 25 |
| Fabric Shop, Bakery | (-7, 0.6), (-2.5, -2.4), (2.5, -1.4), then up the ramp: (5.2, -2.5), (6, -6) | 27 |
| Coin Counter, Price Tags | over the bridge: (17.6, 3.2), (22, 3.2), (27, 2.3) | 18 |
| Juice Stand, Produce Scale | (6.4, 13.4), (3, 12.6), (0, 12.7), (-2.6, 13.6) | 15 |
| Fabric Shop, Bulk Bins | (-12.2, -2.4), (-15.5, -5) | 14 |
| Pizza Counter, Bulk Bins | (-8.6, -12.6), (-14, -13), (-18.6, -10) | 20 |
| Produce Scale, Bulk Bins | (-9, 17.5), (-16, 15), (-21, 9), (-22.4, 1) | 35 |
| Pizza Counter, Price Tags | round the back of the Pizza Counter, south of the mill and over the river: (-3, -14.8), (1, -14.4), (5, -15.6), (8.6, -15.6), (10.4, -14.2), (13.5, -14), (18, -12.6), (22.5, -9.5), (26, -5) | 45 |
| Price Tags, Produce Scale | over the river by the steamer's landing: (32, 4), (30, 13), (25.6, 18.6), (20, 19.5), (12, 20), (3, 20.2), (-3, 18.4) | 56 |

**What is true of it:**
- One loop passes every stall once and comes home: Pizza Counter, Bakery, Coin Counter, Price Tags, Produce Scale, Juice Stand, Fabric Shop, Bulk Bins. All six paths between Octus Valley's stalls (TS-03) lie along that loop.
- Nobody can roll down all twelve lanes without repeating one, because three lanes meet at every stall.
- The twelve lanes come in three sets of four, one for each direction of the cube. Each set stands for one detail of a stall's building: a round door, a weathervane, a flag. Every stall has its own mix of the three, and rolling along any lane changes exactly one of them.

| | Round door | Weathervane | Flag |
|---|---|---|---|
| Bakery | | | |
| Pizza Counter | | | yes |
| Coin Counter | | yes | |
| Price Tags | | yes | yes |
| Fabric Shop | yes | | |
| Bulk Bins | yes | | yes |
| Juice Stand | yes | yes | |
| Produce Scale | yes | yes | yes |

**What a player would notice:** a wire cube hanging under a lamp in the square, whose shadow on the ground is the map of the town. And the **lantern walk**: a lantern lights at each stall AST-3R passes; all eight without passing one twice and home again, and the whole town glows. It can be done starting at any stall, and passing one twice only puts out the lanterns since it was first passed, so it can't be failed (TG-04).

**Where the shape gives way:**
- The square stays open to cross, though a pure cube has no lanes meeting there. The straight lane from the square to the Produce Scale becomes a grass track, and the cube's own lanes have an edging the others don't.
- One lane takes about 13 seconds to roll, a little over TS-45's ten, and one about 10.
- The river is crossed twice more, by a bridge below the mill and by the steamer's landing. By the steamer's landing that is a flat raft AST-3R rolls onto, because a bridge high enough for the steamer would need very long ramps. A lane that uses the raft is a lane like any other: it is always there and never waits long.
- Everything on it keeps to TS-43: no steps, and ramps no steeper than today's.

## 4. The other four towns' shapes (planned, not built)
**(proposal)** Each has a shape of its own (TS-50), chosen for its number of stalls and its subject. Only the shapes are set here; each town's plan is made when the town is designed.

**Port Myriad: the seven bridges of Königsberg.** Its six stalls share four pieces of land joined by seven bridges, as that city's were.

| Land | Stalls | Bridges to the others |
|------|--------|-----------------------|
| The island | Counting House, Harbor Board | two to the west bank, two to the east bank, one to the point |
| The west bank | Weigh Station | two to the island, one to the point |
| The east bank | Warehouse Floor, Loading Dock | two to the island, one to the point |
| The point | Ledger Office | one to each of the other three |

- **To play:** cross every bridge exactly once. Nobody can, because an odd number of bridges meets each piece of land. When the steamer comes and one bridge lifts, whichever one it is, it can be done.
- **The catch:** seven bridges without a step need long ramps, so the water has to be wide.
- **What opens first** is the east bank, with Napier's Landing and its two stalls, and no bridges yet (`port-ledger/port-myriad.md` §3). The other land and all the bridges lie downriver of it, so the steamer comes in without passing one.

**Evenwheel: a ring of four cogs.** Its four stalls stand on four round plazas, each with a lane to the next: Feed Barn, Garden Plots, Clock Tower, Town Hall Errands, and back.
- **To play:** turn one plaza's cog and its neighbours turn the other way, all the way round. A ring with a fifth cog jams. Only a ring with an even number of cogs can turn.

**Fourfair: a tetrahedron, flattened.** Three of its four stalls stand around the fourth and every stall has a lane to every other, six in all, which suits the crossroads town. It is the most places that can all be joined to each other with no lanes crossing.
- **To play:** paint the four tents so that no two joined by a lane match. It takes all four colors.
- **The catch:** the middle stall gets crowded.

**Eulerwick: an octahedron, flattened.** Six stalls, a triangle inside a triangle, with twelve lanes: each stall has a lane to every other but one. The three pairs with none are Lighthouse and Kite Shop, Surveyor's Tent and Road Crew, Skate Ramp and Glass Studio.
- **To play:** help the lamplighter walk every lane once and end at home. Here it always works, because four lanes meet at every stall. It is the walk Octus Valley can't do.
- **The catch:** twelve lanes for six stalls is a lot on a small bluff.

Every path inside these towns lies along one of its lanes, or inside one piece of land or across a bridge in Port Myriad. The tetrahedron, the cube and the octahedron are three of the five perfect solids. **(proposal)** The twelve worlds fit the twelve corners of a fourth, the icosahedron, which the star chart could use one day.
