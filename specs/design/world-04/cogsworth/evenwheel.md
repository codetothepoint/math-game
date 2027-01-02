# Evenwheel: the look, the layout and the people (paper design)

Status: **draft v2.2** — Dec 28, 2026: §3 to §6 say where things stand as built. Tessera's third town, built overnight at the owner's word (Dec 27: "Yes, start both", to a whole new town of four shops "on a ring of turning cogs, plus its own puzzles and Easter eggs"). The ring of four cogs is in `../places.md` §3. Everything else here is a **proposal**, his to change once he has walked it.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`. The folder has the town's id, `cogsworth`.

## 1. What it is
The workshop town, where things go round, grow and repeat. Four great cogs of stone lie flat in the ground, tooth in tooth, and the town stands round them. If one ever turned, the next would turn the other way, and that only works all the way round because there is an **even** number of them: hence the name.

Four stalls: **Clock Tower**, **Harvest Festival**, **Garden Plots**, **Feed Barn** (`specs/stalls/w04-wheel-shops.md`).

## 2. How it differs from its neighbors
Everything `../look.md` §2.1 gives the towns of Tessera, it has. What is its own:

| | Octus Valley | Port Myriad | Evenwheel |
|---|---|---|---|
| Its trade | Cutting up and sharing out | Gathering and stacking | Repeating and planning |
| The ground | Green, with sandy lanes that curve | Pale stone, square and straight | Four round cogs of warm stone, lawns and flower beds between their spokes |
| Buildings | Small shops, one round or funny thing on each roof | Long sheds, a hall, a tower | A tall tower with its works on the outside, a red barn, a brick town hall, a potting shed |
| Shapes | Circles, slices, arches | Squares, rows, stacks | Teeth, spokes, rows of planting |
| Water | A river at the edge of town | A harbor along one side | The great river, past the gardens |
| Seen from | The land, looking north-west | The water, looking north-east | The gardens, looking north-west |
| Sound | Shop bells, market chatter | Ship bells, crane chains | Ticking, chimes, hens |

**Its four colors**, added to the world's twelve: gear brass `#E8B23C`, clock green `#3E8E7A` (copper roofs that have gone green), barn red `#C8452F` and seed-packet cream `#FFF3D6`. The tile band (`../look.md` §2.1) runs round each cog's hub.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is the middle of the ring, where all four cogs face each other. The usual view looks north-west.

**The four cogs.** Each is a flat ring of paving with teeth round its outside, spokes, and a round hub: a paved way to roll on, about 2.4 wide, with lawns or beds between the spokes. The teeth are true: all are the same size, 0.6 of a unit from one cog's to the next in radius, so a cog with more of them is bigger, and where two cogs touch a tooth of one lies in a gap of the other, at all four places. The ground between the teeth is paved in a darker stone and level, so wheels roll from one cog to the next without noticing.

| Cog | Teeth | Radius | Middle (x, z) | Spokes | Its hub |
|-----|-------|--------|---------------|--------|---------|
| Clock | 30 | 9 | (-8.55, -7.77) | 6 | A clock face in the paving: 12 stones round, 60 small marks |
| Hall | 24 | 7.2 | (7.57, -6.15) | 4 | A flagpole with the town's flag, and a string of bunting to a post on the lawn beside each spoke |
| Garden | 20 | 6 | (5.15, 6.83) | 5 | A round bed (the busy bee, §6) |
| Barn | 18 | 5.4 | (-6.24, 6.45) | 3 | A round pool in its exact middle, with a pump beside it (§6) |

The middles are worked out from the teeth (`web/src/places/cogsworth/land.js`): four circles that touch in a ring can be pushed into many shapes, and in this one the teeth fit at all four places. The stone is in two tones, a paler and a warmer one, and they go round the ring by turns.

**The town's shape** (TS-50) is that ring: every stall's cog touches the next one's on each side, and never the one across. The four cogs are its lanes, and their teeth are the edging no other way has.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| Clock Tower | its front's middle (-15.1, -19.6), turned toward the clock cog's middle | The tallest thing in the town: brick, with a copper roof, an open belfry with a bell, and a big clock face as low on its front as the sign over the door lets it be. The camera looks down, so only what is low on a tall thing is on the screen from near by: from the door, and from the grass and the way before it, the whole face is. Over the face its cogs turn on the outside of the wall, meshing, each other one the other way, and a shaft goes down from them to the clock. A low workshop leans on its east side |
| Town Hall | its front wall (9.9, -18.6), facing south; the portico comes 1.7 forward | Red brick with a white portico, a level way in, a balcony with bunting, a clockless gable with a sheaf of wheat. The door is wide |
| Garden Plots | a potting shed, its front (20.9, 5.3), facing south, and its beds south and east of it | A low green wooden shed with glass in its roof, far enough out that it hides no cog. Three beds of twelve: 1 by 12 along the fence, 2 by 6, 3 by 4; and thirteen cabbages in one long row |
| Feed Barn | its front (-16, 7.2), facing east | A big red barn with a white-edged gambrel roof and a hayloft door; beside it, to the south, a shed a third as long. Its wide doors are always open, and George deals with everyone right in front of them, so it is a stall out in the open: AST-3R stops there and rolls no further |
| The paddock | south-west of the barn, x -35 to -14.8, z 15.4 to 24.6 | Fenced all round, with a fence across it at x = -23.6 and the stile's gap in that. The horse and the pony are on the west side of it, with a trough each |
| The sieve wall | behind the ring between the tower and the Hall, (-3, -18.9), facing south and a little east | The town's tiled monument (§4), with a bed of flowers before it, open grass before that, and a bench beside it. It is the number wall (§6) |
| The festival's tables | on the Hall's lawn by the river, x 22 to 31.5, z -14.2 to -8.5 | Six, five of them pushed together, beside a string of bunting (§6). South of them, as far as the potting shed, is open lawn with two trees |
| The middle | (0, 0), a small round place among lawns | The cog bench (§6) stands there, with room on every side |
| The river | along the east, its west bank from x = 32 at the landing to about 37 | The great river, about 9 wide here, with green country beyond |
| **The landing** | a stage from the bank at (32, 14) to (34.6, 14) | Level with the way to it and with the steamer's deck (TS-43, TS-55). A board says "Evenwheel" on both sides |
| Homes | four, at the edges, well clear: (-30.3, -14.6), (4, 25.6), (18.2, 26), (28.6, -22) | Not stalls. The first, by the road to Octus Valley and nearest the tower, is a low house of honey-colored wood, 6 wide, with a copper roof gone green, carved eaves and red shutters: a cuckoo clock to live in (§6) |
| Roads out | west between the barn and the tower, and north-east past the Hall, over the river by a bridge at z = -41 | To Octus Valley and to Fourfair. A signpost stands where each leaves the town |

**Ways** (TS-56). From each cog a way opens to its stall's door, in one curve; one from the garden cog past the beds to the landing; and the two roads out. Each comes to a cog between two teeth and opens out into its paving.

**Room** (TS-45). Neighboring stalls are 24 to 36 apart, from door to door, seven to eleven seconds as AST-3R rolls. At least five units are clear between any two buildings, and more than three between the sieve wall and either of its neighbors. Between the cogs and the buildings there is grass, with trees and beds that leave every front in sight.

**All level.** There is no slope in the town at all, up to the river's edge, and no step anywhere (TS-43).

**Around it** (TS-46): woods to the north and west, the paddock and orchard rows to the south-west, vegetable rows by the river, wheat and pasture further out, low hills behind.

**On the map** (`../places.md` §1) the town is a small model of itself, its four cogs in front of the tower and the barn. The steamer comes to it up the great river, from where its own river joins it, to a stage on the west bank below the bridge.

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **Only an even ring turns.** Go round it calling the cogs left, right, left, right: with four it comes out, with five it wouldn't.
- **Teeth.** 30, 24, 20 and 18. The clock cog and the hall cog are back where they were, tooth for tooth, after 4 turns of one and 5 of the other, because both counts go into 120.
- **The sieve wall.** A wall of a hundred tiles, 1 to 100 in ten rows of ten, to **Eratosthenes**, who sieved out the primes. Every second number is teal, then of those left every third red, every fifth yellow, every seventh blue. What is still cream is prime, and there are 25. One stands apart in gold. The tiles have their numbers, small, and nothing says what the colors mean. Its back has the sieves one by one, in the same colors and without numbers: five rows of twenty tiles, 1 to 20 from the left. In each of the first four, one sieve colors what it takes out (4, 6, 8 and on in teal; 6, 9, 12 and on in red; 10, 15, 20 in yellow; 14 in blue), and the last row is the first twenty of the front: what no row above it colors is cream there too, and prime.
- **The barn and its shed** are 9 and 3 long, and the horse's trough is three of the pony's.
- **The beds** are the ways of planting twelve, and thirteen has only one.
- **The tower's cogs** have 40, 20 and 10 teeth. While the big one goes round once, the small one goes round four times.
- **The Hall's tables** stand on the lawn for the festival: five pushed together, with ten chairs round them, and one apart with four. The two chairs in the corner of the five are moved apart, each along its own table. Pushed into the gap the sixth would leave ten chairs as before.
- **The clock's cog** has a clock's face in its middle and no hands. Whoever stands on it is one.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Feed Barn | George | George Washington Carver, agricultural scientist | A lanky Black man with a gray moustache, a straw hat, a brown vest and always a flower in his lapel. Talks to every animal |
| Garden Plots | Janaki | Janaki Ammal, botanist | A small Indian woman in a yellow dress and a green apron, hair in a long braid, dirt on her hands |
| Clock Tower | Elsie | Elsie MacGill, aeronautical engineer | A white woman with red-brown hair to her chin, blue overalls and a cane. Runs the works. Hears a loose cog from across the street |
| Harvest Festival | Maryam | Maryam Mirzakhani, mathematician | An Iranian woman with short dark hair, a teal vest and her chain of office. The mayor. Plans on the floor, on sheets of paper as big as a bed |
| Out and about | Christiaan | Christiaan Huygens, who built the first pendulum clock | A tall white man with long brown hair, wheeling a grandfather clock on a cart, to have it looked at |
| | Evelyn | Evelyn Boyd Granville, mathematician | A Black girl with puffs who jumps round each cog from tooth to tooth, in one small arc from each to the next, her shadow on the ground under her. Under reduce motion she walks it |
| | Abbas | Abbas ibn Firnas, inventor | An old man from al-Andalus with a white beard, in a wheelchair, who likes the middle of the ring |
| | Fe | Fe del Mundo, doctor | A Filipino woman in a pink dress, pushing a pram |
| | Yuan | Yuan Longping, who bred better rice | A Chinese man with a straw hat who looks after everybody's rows |
| | Norbert | Norbert Rillieux, engineer | A Creole man with a short beard and a green waistcoat, in and out of the tower |
| The cuckoo house | Vera | Vera Rubin, astronomer, who was up at night | White hair in a braid, a lilac nightshirt with stripes and a long purple nightcap with a bobble. Seen only at the window (§6) |

## 6. Small games
Four puzzles, six surprises and two pranks: `specs/games/w04-cogsworth.md`.

| | Game | Where (x, z) | What it belongs to |
|---|------|--------------|--------------------|
| 1 | Cog bench | (0, 0); AST-3R stops at (0, 1.75) | The brass model of the town's cogs in the middle of the ring, on a table 2 by 1.4. Cogs that aren't on a peg hang on four hooks along its south side |
| 2 | Busy bee | (5.15, 6.83); AST-3R stops at (5.1, 8.8) | The round bed in the garden cog's hub: one straw hive, seven flowers and the lanes between them, and the bee over it, which now and then goes all the way round. As many of the seven are open as fits in proportion to how many of those up close the bee has been to, and at least one once it has been anywhere |
| 3 | Dove rows | (-12.6, 14.8); AST-3R stops at (-12.6, 13.1) | The barn's dovecote on its post, by the paddock: white, long and flat, with three rows of eight holes on both sides and a red roof, its front to the usual view. The doves that are in up close are in here, others wait on the roof, and now and then one looks out |
| 4 | Mouse and clock | the tower's face, 5.4 up, and a hole at the foot of the right corner of its front; the whole of the face, and the mouse on top of it, can be seen from (-17, -15.9), left of the door | The tower. The bell swings when it strikes |
| 5 | Counting sheep | the stile at (-23.6, 17.6), seen from (-23.6, 14.4); nine sheep on the grass east of it | The stile in the fence across the paddock, so that the sheep hop from one half of it to the other |
| 6 | Cabbage caterpillar | the cabbage row, from its west end at (16, 10.4) | The cabbage row in the beds. Ten tender leaves stand up out of it, which is what it eats |
| 7 | Musical cats | (16, -13.6) | Five painted chairs and a gramophone put out for the festival, beside the Hall |
| 8 | Party tables | the tables on the Hall's lawn, about (25, -11.4); AST-3R stops at (24.5, -13.5), at the edge of the way | The festival's tables. A goose has a chair at the one that stands apart |
| 9 | Pump | the pool at (-6.24, 6.45), the exact middle of the barn's cog; the pump stands beside it, on the side away from the usual view and a little to the left, its spout over the rim | The barn cog's pool, about 2 across, with room in it for sixteen ducklings, whose square lies along the screen in the usual view. They come from the south-west |
| 10 | Number wall | the front of the sieve wall at (-3, -18.9); AST-3R stops at (-2.55, -16.9), before its bed of flowers | The sieve wall. Now and then the multiples of a number glint on it, one after another |
| 11 | Thirteen o'clock | before the tower; asked for by name, AST-3R stops at (-14.7, -14.3). Those who come stop at (-10.4, -18), (-10.4, -14.9), (-17.4, -14) and (-18.6, -12.2), Evelyn on a tooth of the clock's cog at (-13.1, -15.6), and Elsie comes forward to (-13.3, -17.3), all clear of the way to the door | The clock, and whoever is about. It adds nothing to the town |
| 12 | Cuckoo house | the house at (-30.3, -14.6), its front to the usual view, turned by 0.6; it goes off from wherever AST-3R is | The house itself. Three of its windows are in a row, two left of the door and one right of it, and the fourth is under the roof, over a box of flowers. What is said is shown beside the house, or over its roof on a screen that is higher than wide, so that no window is ever under it |

All together are about 60,400 triangles and six draw calls, on the town's 608,000 and 267. The number wall's lights are painted on one clear pane before it: two triangles, and one more draw call, only while something on it is lit.
