# Fourfair: the look, the layout and the people (paper design)

Status: **draft v1** — Dec 31, 2026. Tessera's fourth town. The owner, Dec 30, after playing a rough build of its games on a page with a plan of the town: "Okay! Please proceed with this full build." The flattened tetrahedron was in `../places.md` §4, and the plan had the four tents, the lanes and where each small game stands. Everything else here is a **proposal**, his to change once he has walked it.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`. The folder has the town's id, `fairgrounds`.

## 1. What it is
The county fair, where everything gets measured: the longest carrot, the tallest seedling, how far, how heavy, how long till the balloon goes up. Four big striped tents, and a lane from every one of them to every other. To paint four tents that are all joined to each other so that no two joined ones match takes four colors, and the four tents have four: hence the name.

Four stalls: **Paddock Builder**, **Rope and Tailor**, **Science Fair**, **Festival Planner** (`specs/stalls/w04-fair-shops.md`).

## 2. How it differs from its neighbors
Everything `../look.md` §2.1 says every town of Tessera has, it has. What is its own:

| | Port Myriad | Evenwheel | Fourfair |
|---|---|---|---|
| Its trade | Gathering and stacking | Repeating and planning | Measuring, and making things fit |
| The ground | Pale stone, square and straight | Four round cogs of warm stone | Mown grass in two greens, with sandy lanes edged like a measuring tape |
| Buildings | Long sheds, a hall, a tower | A tower, a barn, a brick hall, a shed | Four great tents, each with its own stripes, its own roof and its own flag |
| Shapes | Squares, rows, stacks | Teeth, spokes, rows | Stripes, scallops, pennants, rings |
| Water | A harbor along one side | The great river, past the gardens | The great river along the west |
| Seen from | The water, looking north-east | The gardens, looking north-west | The far side of the fair, looking north-west |
| Sound | Ship bells, crane chains | Ticking, chimes, hens | A crowd, a brass band, goats |

**Its four colors**, added to the world's twelve: fair red `#E4573D`, ribbon blue `#3F7FCB`, butter yellow `#FBC231` and canvas cream `#FFF6E0`; with Tessera's teal they are the tents' own.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is the middle of the round floor in the middle of the fair. The usual view looks north-west.

**The town's shape** (TS-50) is a tetrahedron, flattened: three tents stand round the fourth, and six lanes join each to every other. Three lanes run round the outside and three come in to the middle, and none crosses another. Each ends in a round apron of sand before its tent. The six have an edging no other way has: a cream band with a mark at every step, and a longer one at every third, like the feet and yards on a tape.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The middle floor | (0, 0), radius 4.5 | 36 stones round, as a yard has 36 inches, with the tile band (`../look.md` §2.1) round it. The bandstand stands on its north-west side |
| **Festival Planner** | the tent behind the bandstand, its front about (-3.5, -7.5), facing south-east | Butter yellow and cream, round, with a second, smaller roof on top. The tallest |
| **Science Fair** | in the north, its front about (0, -25), facing south | Ribbon blue and cream, long, with glass along its ridge and a row of seedlings outside, and a wooden ruler as tall as the tent beside its flap |
| **Paddock Builder** | in the south-west, its front about (-23, 10), facing south-east | Fair red and cream, wide and low, open along one side, with hay bales. Behind it a paddock of 6 by 4 with goats in it |
| **Rope and Tailor** | in the south-east, its front about (21, 8), facing south | Teal and cream, with two tent poles that stick out, a rope strung between them with washing on it, and a spool as tall as a person each side of the flap |
| The tiled map | north-east of the middle, about (13, -14), facing south-west | The town's monument (§4), with a bed of flowers and a bench |
| The giant vegetables | on a long table beside the Science Fair, about (12, -25) | A carrot, a cucumber and a leek longer than AST-3R, and on the grass beside them a pumpkin as high as a person |
| The show ring | west of Paddock Builder, about (-32, 16) | A round rail, sand inside, three pigs |
| The mirror tent | on the outer lane in the south, about (0, 20) | Purple, open to the lane |
| The high striker | by the middle floor, about (7, 3) | |
| The prize table | on the outer lane in the east, about (22, -10) | Under an awning |
| **The landing** | a stage on the river's east bank, about (-40, -6) | Level with the way to it and with the steamer's deck (TS-43, TS-55). An arch over the way says "Fourfair" on both sides |
| The river | along the west | The great river, about 9 wide here, with green country beyond |
| Homes | four caravans with round roofs, at the edges, well clear | Not stalls. The people of the fair live in them |
| Roads out | north-west over the river by a bridge, and south-east | To Evenwheel and to Eulerwick. A signpost stands where each leaves the town |

**Room** (TS-45). Neighboring stalls are 20 to 38 apart, door to door, no more than about eleven seconds as AST-3R rolls. At least five units are clear between any two tents.

**All level**, but for the bandstand, which is 0.4 high and has a ramp of 1 in 12 on the side toward the lanes, as wide as a cart needs. The musicians use it, and AST-3R may roll up and stand on it (TS-43).

**Nothing stands there only to be tried in vain.** The owner asked after Evenwheel's props that do nothing (Dec 29). So whatever at the fair looks as if it could be used either is one of the games of §6 or answers a tap in some small way of its own. Everything else is plainly a tent, a plant, a bench, a lamp, a fence or a string of flags. There is no carousel, no big wheel and no candy stand.

**Around it** (TS-46): a field of parked wagons and grazing horses to the south, woods to the north, wheat and pasture to the east, low hills behind, and far off the lighthouse of Eulerwick, no bigger than a finger.

**On the map** (`../places.md` §1) the town is a small model of itself: the four tents in their colors round their lanes, with the bandstand in the middle.

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **Four that all touch.** Every tent has a lane to every other, so no two may match, and three colors would not do. The most places that can all be joined so on flat ground, with no lanes crossing, is four.
- **Six lanes.** Four people who all shake hands shake six times.
- **The tiled map**, to **Francis Guthrie**, who noticed in 1852, coloring the counties of England, that four colors seemed always to be enough. It has 36 pieces in four colors, no two that touch the same, and somewhere in it four that all touch each other. It took until 1976, and a computer, to prove that he was right.
- **The edging** counts by threes, feet to the yard, and the middle floor has a yard's inches round it.
- **The high striker** is cut in quarters.
- **The strings of flags** between the lamps have 12 flags each, and run red, yellow, teal, blue.
- **The paddock** behind Paddock Builder is 6 by 4: 24 squares, with 20 yards of fence, and six goats.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Paddock Builder | Wangari | Wangari Maathai, biologist, who had tens of millions of trees planted | A Kenyan woman with a tall yellow and green headwrap, a red checked shirt and rubber boots. Carries a fence post on her shoulder as if it weighed nothing |
| Rope and Tailor | Rayhan | Abu Rayhan al-Biruni, who measured the Earth | A big, broad Uzbek man with a black beard, an embroidered round cap, a waistcoat full of pins and a tape round his neck. Sews the tiniest stitches at the fair |
| Science Fair | Percy | Percy Lavon Julian, chemist | A slim Black man with glasses, a white coat, a bow tie with leaves on it and a clipboard. Cannot help cheering for all of them |
| Festival Planner | Hedy | Hedy Lamarr, inventor and film star | An old white woman with silver hair, a red ringmaster's coat, a top hat and a cane. Has never once started late |
| Out and about | Garrett | Garrett Morgan, inventor | A Black man in a painter's smock with four brushes in its pocket: the fair's sign painter, at his table by the tiled map |
| | Eunice | Eunice Foote, scientist, who found that carbon dioxide holds heat | A white woman in a green dress, in a wheelchair, who has a jar of jam in the contest and goes to look at it |
| | Satyendra | Satyendra Nath Bose, physicist | An old Indian man with white hair and round glasses, who walks with a cane and listens to the band |
| | Luther | Luther Burbank, plant breeder | A small white man with a very large straw hat, who grew the pumpkin and doesn't leave it for long |
| | Hisako | Hisako Koyama, astronomer | A Japanese girl with a balloon, who goes from tent to tent |
| | Susan | Susan La Flesche Picotte, doctor | An Omaha woman with a long braid and a blue coat, pushing a pram |

## 6. Small games
Three puzzles and four surprises: `specs/games/w04-fairgrounds.md`.

| | Game | Where (x, z) | What it belongs to |
|---|------|--------------|--------------------|
| 1 | Four colors | about (9.5, -11) | Garrett's table: a model of the fair's tents on a trestle with four pots of paint, beside the tiled map |
| 2 | Three sticks | about (12, -25) | The giant vegetables' table, with the three sticks leaning on it |
| 3 | Pig pens | about (-32, 16) | The show ring |
| 4 | Inchworm | beside that table, on the pumpkin | The pumpkin |
| 5 | Funhouse mirrors | about (0, 20) | The mirror tent |
| 6 | High striker | about (7, 3) | The middle of the fair |
| 7 | Ribbon goose | about (22, -10) | The prize table |
