# Fourfair: the look, the layout and the people (paper design)

Status: **draft v2** — Dec 31, 2026, as built. Tessera's fourth town. The owner, Dec 30, after playing a rough build of its games on a page with a plan of the town: "Okay! Please proceed with this full build." The flattened tetrahedron was in `../places.md` §4, and the plan had the four tents, the lanes and where each small game stands. Everything else here is a **proposal**, his to change once he has walked it.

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

**The town's shape** (TS-50) is a tetrahedron, flattened: three tents stand round the fourth, and six lanes join each to every other. Three lanes run round the outside and three come in to the middle, and none crosses another. Each ends in a round apron of sand before its tent. The six have an edging no other way has: a cream band with a mark at every half unit along its true length, and a longer red one at every third, like the feet and yards on a tape. Lanes, aprons and roads are laid as one shape, with every corner between two of them rounded (TS-56), and where a road comes in the band runs out to nothing. The fair's own grass is mown in stripes, as far as about 30 to 36 from the middle.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The middle floor | (0, 0), radius 5.2, with sand round it to 7.5 | 36 stones round, as a yard has 36 inches, twelve to each of its three feet, with the tile band (`../look.md` §2.1) round it. The bandstand stands on its north-west side, about (-2.7, -1.4) |
| **Festival Planner** | the tent behind the bandstand, its front (-4, -8.7), facing south-east | Butter yellow and cream, round, with a second, smaller roof on top. The tallest, 9 to its point. A clock shows inside its flap |
| **Science Fair** | in the north, its front (0, -25.2), facing south | Ribbon blue and cream, long, with glass along its ridge and seven seedlings in a row outside, and a wooden ruler as tall as the tent beside its flap, with eight true parts to each number |
| **Paddock Builder** | in the south-west, its front (-25, 8.9), facing south-east | Fair red and cream, wide and low, open along its front, with hay bales. Behind it, about (-36, 2), a paddock of 6 by 4 with goats in it, who potter about |
| **Rope and Tailor** | in the south-east, its front (21, 8), facing south | Teal and cream, with two points and two tent poles that stick out of them, a rope strung between them with washing on it, and a spool as tall as a person each side of the flap |
| The tiled map | north-east of the middle, about (12.6, -13.2), facing south, a little to the east, so that it can be read from the usual view | The town's monument (§4), with a bed of flowers and a bench, and the same map on its back. The sign painter's trestle stands beside it |
| The giant vegetables | on a long table beside the Science Fair, about (12.4, -25) | A carrot, a cucumber and a leek longer than AST-3R, and on the grass beside them, about (17.6, -23), a pumpkin as high as a person |
| The show ring | west of Paddock Builder, about (-33.4, 18.4) | A round rail in red and white, sand inside, three pigs |
| The mirror tent | on the outer lane in the south, its front about (-1, 19) | Purple and pale gold, open to the lane |
| The high striker | east of the middle floor, about (10.5, -4.8), clear of the lane, and beside, not behind, the poles of Rope and Tailor as the usual view has them | Turned to the usual view |
| The prize table | on the outer lane in the east, about (21, -8.6), facing the lane | Under an awning |
| **The landing** | a stage on the river's east bank, about (-43, -6.4) | Level with the way to it and with the steamer's deck (TS-43, TS-55). An arch over the way, with canvas in the tents' colors, says "Fourfair" on both sides |
| The river | along the west | The great river, about 9 wide here, with green country beyond |
| Homes | four caravans with round roofs, at the edges, well clear | Not stalls. The people of the fair live in them. The one in the south-east, (15, 25.2), is the acrobats', and a small stage (§6) |
| Roads out | north-west over the river by a bridge, and south-east | To Evenwheel and to Eulerwick. A signpost stands where each leaves the town |

**Room** (TS-45). Festival Planner is 17 to 30 from each of the others, door to door, and the outer three are 39 to 46 from one another: about five to fourteen seconds as AST-3R rolls. At least five units are clear between any two tents.

**All level**, but for the bandstand, which is 0.3 high and has a ramp of 1 in 12 to the south, as wide as a cart needs, that ends on the round floor. A hare with a fiddle and a badger with a horn play on it, and AST-3R may roll up and stand beside them (TS-43).

**Nothing stands there only to be tried in vain.** The owner asked after Evenwheel's props that do nothing (Dec 29). So whatever at the fair looks as if it could be used is one of the games of §6, or is part of a tent, or answers a tap in some small way of its own. Everything else is plainly a plant, a bench, a lamp, a signpost, a fence or a string of flags. There is no carousel, no big wheel and no candy stand.
- **Part of a tent**, so that a tap there goes to its flap as one on the tent does: the giant ruler, the seven seedlings, the two spools, the hay and the tub of posts before Paddock Builder, and the board with chalk on it before each.
- **Small answers**, with no words, that count for nothing and are kept nowhere (`specs/town-games.md` TG-03, TG-06). Each goes off at once, wherever AST-3R is, which turns to look, and a screen reader is told what happened. Under reduce motion each shows only how it comes out (TG-50).
  - The goats, by turns: one gets up on the hay in the paddock in a few hops, stands there while the others look, and jumps down again, sooner if it is tapped; then all six look up at AST-3R and bleat.
  - The hare and the badger play a flourish, leaning back, and its notes fly out of the horn from under the roof.
  - On the tiled map four pieces that all touch each other light up, one after another, on both its sides.
  - In a caravan somebody is at home: a light comes on in the door's window, and smoke out of the chimney. The fourth, the acrobats', is a prank instead (§6).

**Around it** (TS-46): a field of parked wagons and grazing horses to the south, woods to the north, wheat and pasture to the east, green country over the river, low hills behind, and far off in the south-east the lighthouse of Eulerwick, no bigger than a finger.

**On the map** (`../places.md` §1) the town is a small model of itself: the four tents in their colors round their lanes, with the bandstand in the middle.

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **Four that all touch.** Every tent has a lane to every other, so no two may match, and three colors would not do. The most places that can all be joined so on flat ground, with no lanes crossing, is four.
- **Six lanes.** Four people who all shake hands shake six times.
- **The tiled map**, to **Francis Guthrie**, who noticed in 1852, coloring the counties of England, that four colors seemed always to be enough. It has 36 pieces in four colors, no two that touch the same, and somewhere in it four that all touch each other. It took until 1976, and a computer, to prove that he was right.
- **The edging** counts by threes, feet to the yard, and the middle floor has a yard's inches round it.
- **The high striker** is cut in quarters.
- **The acrobats** are 1, 3, 6 and 10: the triangle numbers, standing up.
- **The strings of flags** between the lamps have 12 flags each, and run red, yellow, teal, blue. The fair's lamps are taller than another town's, so that the flags hang clear of every head.
- **The paddock** behind Paddock Builder is 6 by 4: 24 squares, with 20 yards of fence, and six goats.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Paddock Builder | Wangari | Wangari Maathai, biologist, who had tens of millions of trees planted | A Kenyan woman with a tall yellow and green headwrap, a red checked shirt and rubber boots. Carries fence posts as if they weighed nothing |
| Rope and Tailor | Rayhan | Abu Rayhan al-Biruni, who measured the Earth | A big, broad Uzbek man with a black beard, an embroidered round cap, a waistcoat full of pins and a tape round his neck. Sews the tiniest stitches at the fair |
| Science Fair | Percy | Percy Lavon Julian, chemist | A slim Black man with glasses, a white coat, a bow tie with leaves on it and a clipboard. Cannot help cheering for all of them |
| Festival Planner | Hedy | Hedy Lamarr, inventor and film star | An old white woman with silver hair, a red ringmaster's coat, a top hat and a cane. Has never once started late |
| Out and about | Garrett | Garrett Morgan, inventor | A Black man in a painter's smock with four brushes in its pocket: the fair's sign painter, at his table by the tiled map |
| | Eunice | Eunice Foote, scientist, who found that carbon dioxide holds heat | A white woman in a green dress, in a wheelchair, who has a jar of jam in the contest and goes to look at it, again and again |
| | Satyendra | Satyendra Nath Bose, physicist | An old Indian man with white hair and round glasses, who walks with a cane and listens to the band |
| | Luther | Luther Burbank, plant breeder | A small white man with a very large straw hat, who grew the pumpkin and doesn't leave it for long |
| | Hisako | Hisako Koyama, astronomer | A Japanese girl with a balloon, who goes from tent to tent, and to the acrobats' wagon, and dares the player |
| | Susan | Susan La Flesche Picotte, doctor | An Omaha woman with a long braid and a blue coat, pushing a pram |
| The acrobats' wagon | Blaise, Gladys, Pingala, Ingrid, Jia, Karaji, Argelia, Tadashi, Florence, Theano | Blaise Pascal, Gladys West, Pingala, Ingrid Daubechies, Jia Xian, al-Karaji, Argelia Velez-Rodriguez, Tadashi Nakayama, Florence Nightingale and Theano, mathematicians all. Pascal, Pingala, Jia and al-Karaji each wrote down the triangle of numbers that the acrobats' 1, 3, 6 and 10 are in | Ten acrobats in stripes, seen only when they come out (`specs/games/w04-fairgrounds.md` FF-802). Their names are only in what a screen reader says |

## 6. Small games
Four puzzles, four surprises and two pranks: `specs/games/w04-fairgrounds.md`.

| | Game | Where (x, z) | What it belongs to |
|---|------|--------------|--------------------|
| 1 | Four colors | (8.2, -10.4) | Garrett's table: a model of six tents on a trestle, with four pots of paint on a plank, beside the tiled map. He stands to its left or behind it, so that it can be seen |
| 2 | Three sticks | (12.4, -25.1) | The giant vegetables' table, with the three sticks leaning on its front, toward the lane. A tap on the vegetables is one on the puzzle |
| 3 | Pig pens | (-33.4, 18.4) | The show ring, with three ropes across it and its pigs in their pens. AST-3R stops at its rail, toward the lane |
| 4 | Inchworm | (17.6, -23.3) | The pumpkin, and the grower's little bench beside it, about (19.8, -22.6) |
| 5 | Funhouse mirrors | (-1, 19) | The mirror tent. The three stand 0.6 before its front, 2.15 apart, since its back can't be seen from the usual view |
| 6 | High striker | (10.5, -4.8) | The middle of the fair, with the mouse to the left of it, and the goat and the child to the right |
| 7 | Ribbon goose | (21, -8.6) | The prize table: the goose before its left end, the dog asleep by its right. Eunice looks at her jam from beyond its left end, where the goose isn't hidden. The goose goes off down the lane to the south, and comes back the same way |
| 8 | How many in there? | (15, 25.2) | The caravan nearest the middle, whose door looks at the usual view, with the mat beside it, about (19.7, 24), 1.9 to its edge. Nothing stands before either |
| 9 | Goat in the garden | (-14, -0.2) | A lawn between the two lanes east of Paddock Builder, 10 squares by 6 of 0.46 each, with its long side across the usual view and a low border of pale stones. AST-3R stops before it, toward the viewer. The goat on it is a seventh one, white with a tan back |
| 10 | Pump up the pumpkin | the bellows at (20.57, -23.02); AST-3R stops at (21.2, -23.55), to the right of it | The pumpkin, which is drawn by itself so that it can swell and float. The bellows stands at the right end of the grower's bench, and the measuring pole at (16.15, -21.85), to the left of the pumpkin in the usual view, its arm 4 feet up. A foot here is 0.38: the pumpkin is 1.52 to its shoulders, and as it grows it widens half as much as it gets higher, so that it gets rounder. Luther measures from (15.65, -21.15), and those who come to see stand before it, about (20.6, -20.3) and (21.8, -21), where they hide neither it nor the pump |

With all ten the fair has about 651,000 triangles, just under a tenth more than without, which is the most it may have (about 600 are left), so the next game here has to make room for itself, as the tenth did with pigs that have a few sides less; and 17 more things to draw, about 225 in all, where 285 is the most (TG-16). The ten acrobats add two each while they are out.
