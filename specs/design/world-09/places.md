# World 9's places: its map, and the shapes of its towns (plan)

Status: **design accepted as a whole (owner, Dec 27, 2026)**, as `look.md` says. The map and Halflife Hollow are to be built first (`specs/build-plan.md` W7); the other four towns' shapes are planned and not built. The numbers are a plan to build from and may move as long as the rules hold (`specs/towns-and-stalls.md` §3, `specs/art-direction.md`). Picture: `reference/world-map.png`.

## 1. The map
Seen from the south, from above, with a wide window in mind (TS-23, GF-30). x runs east and z runs south; the middle of the lake is about (0, 1). It is about 45 across.

| Place | Where (x, z) | Its land | Its line on the map |
|-------|--------------|----------|---------------------|
| The lake | (0.2, 1.2), 17 by 11 | A basin with three old waterlines round it, stepping down to where the water stands today | |
| The court | (0.2, 0.9), in the lake | 8 by 8 with a corner missing (`look.md` §5) | |
| Spaceport | (-5.2, 11.6), south of the lake | A round stone floor on the plain | |
| **Balance Bluff** | (-15.6, -5.4), in the north-west | A flat headland, 2.4 high | Equations |
| **Vertex Falls** | (0.5, -9), in the north, under the falls | Green ground at the foot of the northern cliff, which is 3.5 high | Quadratics |
| **Domain Mesa** | (15.8, -5), in the north-east | A flat-topped table of rock, 2 high | Functions |
| **Halflife Hollow** | (9.4, 10.6), in the south-east | A round hollow, 10 across and 2 deep | Growth and decay |
| **Outlier Butte** | (-20.6, 11.4), far in the south-west | A lone rock, 3 high, the highest of the towns | Data and evidence |

Each town stands in the land its name says (TS-23).

**The channels.** One from each town to the lake, on arches, its far end over the water. In the picture Vertex Falls' and Halflife Hollow's run, with their mended bays in gold. Balance Bluff's lacks one bay, Domain Mesa's two and Outlier Butte's three. The Hollow's starts at a spring on a mesa further east and drops part of its water into the Hollow as it passes.

**Beyond the towns** is wilderness, past every edge of the screen: low mesas, balancing rocks, a dry river bed, scrub.

**Roads** go round the lake and out to every town, with a ramp up to Balance Bluff and to Domain Mesa and the Hollow's own road down. They are the ground the towns stand on, and not the roads of TS-05, which come from the curriculum: nine of them, from `specs/worlds/world-09.yaml`.

## 2. The ride
**(proposal)** Cable cars. The line goes round the lake, with a stop at Balance Bluff, at Vertex Falls, at Domain Mesa, by the Hollow and on the west shore, and a branch from there to Outlier Butte. On the stretch over the water two cars balance each other. AST-3R can board at any town and get off at any other, and the car waits at the stop where AST-3R is (TS-55). A car stops with its floor level with the platform, so that nobody needs a step (TS-43).

**Still to put right in the drawing before anything is built** (TS-43):
- The stops are masts without platforms. Each needs one, level with the car, with a level way or a ramp to it.
- The stop by the Hollow stands about nine units from its middle, nearer Domain Mesa, and no road reaches it. It should be at the Hollow's rim.
- The west shore's stop is about seven units from the spaceport. It needs a way from there, or the spaceport a stop of its own.
- Outlier Butte has a road to its foot and only the cable up. It needs a ramp or a lift as well.

And one for AD-13: where two bays next to each other are missing, at Domain Mesa's channel and Outlier Butte's, the top of the pier between them hangs in the air. It needs its leg, or to lie on the ground.

## 3. The shapes of its towns
Each is a shape worth knowing (TS-50), and no two are the same. **(proposal, all of them, the Hollow's aside, which is drawn.)** Every path between two stalls of a town (TS-03) lies along one of its lanes. Where it says that a path passes a stall, that stall stands on the same street or side, between the two.

A shape says which stalls are joined, and in what order. It is never a plan of the ground (TS-45, TS-50): lanes curve with the land and stalls stand at different distances, on Balance Bluff as much as anywhere, and nothing meets at right angles.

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
