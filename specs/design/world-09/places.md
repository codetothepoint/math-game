# World 9's places: its map, and the shapes of its towns (plan)

Status: **design accepted as a whole (owner, Dec 27, 2026)**, as `look.md` says. The map (§1, §2) is as built (`specs/build-plan.md` W7), and Halflife Hollow is built with it; the other four towns' shapes (§3) are planned and not built. The numbers may move as long as the rules hold (`specs/towns-and-stalls.md` §3, `specs/art-direction.md`). Picture: `reference/world-map.png`, the design the owner accepted. As built, the spaceport is by the lake's west shore, every stop has a platform, and the four towns that are not built are paper models.

## 1. The map
Seen from the south, from above, with a wide window in mind (TS-23, GF-30). x runs east and z runs south; the middle of the lake is about (0, 1). The towns and their names are about 45 across.

| Place | Where (x, z) | Its land | Its line on the map |
|-------|--------------|----------|---------------------|
| The lake | (0.2, 1.2), 17 by 11 | A basin with three old waterlines round it, stepping down to where the water stands today | |
| The court | (0.2, 0.7), in the lake | 8 by 8 with a corner missing (`look.md` §5) | |
| Spaceport | (-12.1, 7.1), on the plain by the lake's west shore | A round stone floor with small lights let into it. The ship's ramp points east, to the way up to its stop | |
| **Balance Bluff** | (-15.6, -5.4), in the north-west | A flat headland, 1.9 high | Equations |
| **Vertex Falls** | (0.6, -8.6), in the north, under the falls | Green ground at the foot of the northern cliff, which is 3.5 high | Quadratics |
| **Domain Mesa** | (15.9, -5), in the north-east | A flat-topped table of rock, 1.7 high | Functions |
| **Halflife Hollow** | (9.7, 10.7), in the south-east | A round hollow, about 10 across and 1.85 deep | Growth and decay |
| **Outlier Butte** | (-20.6, 11.6), far in the south-west | A lone rock, 2.95 high, the highest of the towns | Data and evidence |

Each town stands in the land its name says (TS-23).

**A town that can be gone into** stands in full color with a pin over it: today that is Halflife Hollow. In small it has the town's own road, wound the same way and closing in by the same share, with the eight stalls at their places along it and what each one has built into it (`growth/halflife-hollow.md` §2, §3), the glasshouse, the pond, the seed beds and the round flower bed. It is drawn deeper for its size than the town is, so that its walls show. **The other four** are pale paper models of what `look.md` §4 says, on land in full color. Tapping one opens its card, which says it isn't built yet (GF-07).

**The channels.** One from each town to the lake, on arches, its far end over the water. Vertex Falls' and Halflife Hollow's run, with their mended bays in gold. Balance Bluff's lacks one bay, Domain Mesa's two and Outlier Butte's three; scaffolding and cut stones wait beside each. A pier between two missing bays stands on its own leg (AD-13). The Hollow's starts at a spring on a mesa further east and lets part of its water go into the Hollow as it passes, from a short arm of its own. The two that run stand higher than the others, so that the road goes through under them.

**Beyond the towns** is wilderness, past every edge of the screen: low mesas, balancing rocks, a dry stream bed, scrub, and to the north the upland that the river comes down. Trees are thick by running water and few elsewhere.

**Roads** go round the lake and out to every town, and join the spaceport and every stop. They are drawn as TS-56 says: one road runs round the lake from the spaceport's floor to the Hollow's stop and another back along the south shore, and every other road leaves one of those two or that floor with rounded corners, paler than the sand and with an edging along both sides that is never drawn across a way. The dry stream bed is darker than the sand, so that nobody takes it for a road. They pass through the channels by a gap or under a whole arch, and under the ropes only where a car goes by high enough for AST-3R. **No way up is steeper than 1 in 12** (TS-43), so a ramp goes round a town's rock and not straight up it:
- Balance Bluff's begins in front at the east, rises along the front, round the west end and along the back, and runs onto the north end of the platform.
- Domain Mesa's begins in front, goes round the east end and along the back, and runs onto the north end of the platform.
- Both are ledges on banks cut through the same layers as the rock. Where such a road comes level with the top, the rock's upper layers are cut off flush beside it, and its paving covers the edge of the top one. The bank goes on under the platform, back to the rock.
- The Hollow's own road winds down, with one slope all the way.
- At Vertex Falls a short road goes to the platform, and another to the fountain's court.
- Outlier Butte is too small and too steep for a ramp. It has a glass lift at its east side, with a gold weight that comes down as the cabin goes up.

Of these, the ones that open a town from the one before it (`specs/towns-and-stalls.md` TS-05, TS-07) go round the lake from Balance Bluff to Vertex Falls, Domain Mesa and Halflife Hollow, and along the south shore to Outlier Butte **(proposal)**. They are in `specs/worlds/world-09.yaml`.

**How much of it shows.** In a wide window all of it does. In a phone held upright it opens on the part round AST-3R and is moved about, as Tessera's is (`specs/design/world-04/places.md` §1).

## 2. The ride
Cable cars. **(proposal)** One rope goes round the lake, with a stop at the spaceport, by the Hollow, at Domain Mesa, at Vertex Falls and at Balance Bluff. It runs either way, and a ride goes the shorter way round. A second rope goes from the other end of the spaceport's platform out to Outlier Butte. Going there from any other town, AST-3R changes cars at the spaceport.

- **A car** is a clay or slate cabin, open above a low wall, so AST-3R can be seen in it. The one to Outlier Butte is plum. It hangs from the rope, turns where the rope turns, swings a little as it sets off and slows down, and hangs still while AST-3R gets in or out.
- **A stop** is a platform like the one inside Halflife Hollow (`growth/halflife-hollow.md` §3): a long one of pale stone with rounded corners and joints across it, gold along the edge where the car stands, a low rail on both sides of the way aboard, and a bench. The car's floor is level with it and close beside it, so nobody needs a step (TS-43).
- **Its road runs straight onto it.** "The platforms just off the gondolas in World 9 don't connect well with the roads ... It should also connect smoothly with the connected road(s)." **(owner, Dec 30)** So a platform lies low, 0.06 above the plain and 0.08 above the top of its rock. A road comes in square on in the middle of an end, opens out along it (TS-56), and rises to its height over its own last yard, by 1 in 12 or less. There is no ramp to be seen, and no line, gap or step where the two meet. Outlier Butte's has no road: it goes on round to the door of the lift.
- **Between stops** the rope rises to tall masts, which stand beside it with an arm over it, so a car goes by them and through nothing: no land, arch, building or tree.

| Stop | Where the car stands (x, z) | How it is reached |
|------|-----------------------------|-------------------|
| Spaceport | (-10, 2.3); for Outlier Butte about (-12.2, 2.2), at the end of the same platform | The way off the ship runs onto its south-east end |
| Halflife Hollow | (5.7, 5.9), on the Hollow's north-west rim | The road round the lake runs onto one end and the south shore's onto the other, close to where the Hollow's own road begins |
| Domain Mesa | (9.6, -4), at the mesa's west end | The mesa's own road, onto its north end |
| Vertex Falls | (-4.2, -7.2), west of the channel | A short road from the one round the lake, onto the platform's east end. The platform is on the lake's side, where a car doesn't hide it |
| Balance Bluff | (-10.1, -4.2), at the bluff's east end | The bluff's own road, onto its north end |
| Outlier Butte | (-17.5, 10.1), at the butte's north-east side | From the lift, whose door opens onto it |

**Over the water two cars balance each other.** The rope hangs lowest in the middle of the lake. The next car on either side of AST-3R's is half that stretch away, so all the way across, one goes down as another comes up. Six cars are on the round rope, the rest of them far apart.

A car waits at the stop where AST-3R is (TS-55). From the spaceport to the Hollow takes about six seconds, less with a tap (GF-25), and a tap brings any way under four. The longest, to Outlier Butte with a change of cars at the spaceport, takes about eleven without one. When AST-3R comes back from a town, the map opens with AST-3R on that town's platform and its car beside it.

## 3. The shapes of its towns
Each is a shape worth knowing (TS-50), and no two are the same. **(proposal, all of them, the Hollow's aside, which is drawn.)** Every path between two stalls of a town (TS-03) lies along one of its lanes. Where it says that a path passes a stall, that stall stands on the same street or side, between the two.

A shape says which stalls are joined, and in what order. It is never a plan of the ground (TS-45, TS-50): lanes curve with the land (TS-56) and stalls stand at different distances, on Balance Bluff as much as anywhere, and its streets never look like a grid.

**Balance Bluff: three streets by three.** Nine stalls where the streets cross, north at the top:

| | | |
|---|---|---|
| Weigh House, 2 | Tool Room, 7 | Repair Office, 6 |
| Toll Gate, 9 | Drone Field, 5 | Rope Walk, 1 |
| Corner Cafe, 4 | Band Van, 3 | Ferry Office, 8 |

- The number is how many windows a stall's front has. Along every street, either way, and from corner to corner, they add up to 15. It is the oldest square of its kind known, the *Lo Shu*, from China, and with one to nine there is no other, apart from turning it or seeing it in a mirror.
- One path passes a stall: Repair Office to Ferry Office, by the Rope Walk.
- Nobody can pass every stall once and come home without retracing a street. Nine is odd, and on a grid like this only an even number of corners allows it.

**Vertex Falls: a square turned inside a square.** Four stalls at the corners of the outer square and four halfway along its sides, which are the corners of the inner one.
- **The outer corners**, in order: Tile Yard, Lamp Line, Fireworks Barge, Arch Works.
- **Between them**, in the same order: Offcuts, Paving Crew, Missing Corner, Fountain Works (which is between Arch Works and Tile Yard).
- The inner square is exactly half the outer one, however big the town is.
- Every lane can be walked once, ending at home: two lanes meet at each outer stall and four at each inner one, and those are even numbers.
- Two paths pass a stall: Fireworks Barge to Arch Works by Missing Corner, and Fireworks Barge to Lamp Line by the Paving Crew.
- On the map, the falls and their pool are at the north side, and the Fireworks Barge lies on the water.

**Domain Mesa: a wheel.** The Signal Box stands by the turntable in the middle. Eight tracks go out from it, one to each other stall, and a lane goes round past all eight. In that order: Drum Machine, Arcade Works, Sound Desk, Taxi Meter, Coaster Yard, Ticket Gate, Meeting Point, Reverse Gear.
- Turn the table three tracks at a time and it comes to all eight before it comes home. Turn it two at a time and it comes to only four. Half a turn, twice, brings it home: a machine that undoes itself.
- Every path but one goes out from the Signal Box. The other, Drum Machine to Arcade Works, is one stretch of the lane.
- The rails lie level with the ground, with nothing for a wheel to catch in.

**Halflife Hollow: a spiral** (`growth/halflife-hollow.md` §3).

**Outlier Butte: five in a ring, and one alone.** Pitch Room, Weather Station, Hidden Cause, Newsroom and Gauge Room in a ring, each with a lane to the next. Relay Picks, where one odd lap can matter most, stands by itself, on a plain way without the lanes' edging (TS-50).
- Take any three of the five in the ring. There are never lanes joining all three, and there is always a lane between some two. Five is the most that can be so. With six, whichever are joined, three will all be joined or three will all be apart: given enough data, some pattern always turns up.
