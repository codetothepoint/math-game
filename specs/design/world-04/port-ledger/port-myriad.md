# Port Myriad: the look, the layout and the people (paper design)

Status: **accepted to build (owner, Dec 25)**: built in milestone W4, with four more stalls in W6 (`specs/build-plan.md`). Tessera's second town. On the pictures: "I think this looks great! ... Other than that, this town is looking nice! Go ahead and build it". The other thing was Warehouse Floor's sign, which the roof cut off at the bottom. The owner, Dec 25: "I am leaning toward starting Port Googol (which does need a different name, btw). The numbers are big, but they aren't googol big." "Another town would have a different look and feel, but would be internally consistent with a theme (or a thread) that is shared with all the towns of this World. It would be nice to see how that manifests in a second town." On the name: "Napier's Landing has a nice ring to it. Maybe Napier's Landing is a location in Port Myriad". What the pictures show is accepted as a whole; a detail he hasn't ruled on by itself is still his to change.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`. The folder keeps the town's id, `port-ledger`.

Pictures, in `reference/`: `arriving.png` (what a player sees on landing), `layout.png` (the middle of the town, with names), `thread.png` (Octus Valley and Port Myriad side by side), `warehouse-floor.png` and `loading-dock.png` (each stall in the middle of a round), `warehouse-floor-round.png` and `loading-dock-round.png` (a round step by step). `six-stalls.png` is the whole town with all six stalls in it. They are drawn with the game's own model kit, people and AST-3R. The town is seen from every side (AD-10), so what they don't show is built too: backs with windows and doors, and each stall's name and the gate's on both sides.

## 1. What it is
The river port where cargo is counted, stacked and shipped. **A myriad is ten thousand**, a hundred hundreds: the size of the numbers this town works with, and Greek like Tessera. **Napier's Landing** is the place in it where the river boats tie up, named after John Napier, who made a set of rods for multiplying big numbers.

It opened small: the Landing and two stalls, **Warehouse Floor** (`specs/stalls/w04-warehouse-floor.md`) and **Loading Dock** (`specs/stalls/w04-loading-dock.md`). The other four came after he had played those (owner, Dec 26: "Let's talk about the rest of the stalls in this port town. We need to flesh it out", then "Let's kick off a build of all of these"): **Counting House**, **Ledger Office**, **Weigh Station** and **Harbor Board** (`specs/stalls/w04-port-shops.md`). Their buildings, places and keepers, as §3 to §5 have them, are built and are proposals.

## 2. How it differs from Octus Valley
Both have what `../look.md` §2.1 gives the towns of Tessera, though Port Myriad has no tiled monument. What is its own:

| | Octus Valley | Port Myriad |
|---|---|---|
| Its trade | Cutting up and sharing out | Gathering and stacking |
| The ground | Green, with sandy lanes that curve | Pale stone, square and straight, with the green behind it |
| Water | A river at the edge of town | A harbor along one whole side |
| Buildings | Small shops, each with one round or funny thing on its roof | Long sheds with wide roofs, a stone hall and a tower, and cranes over them |
| Shapes | Circles, slices, arches | Squares, rows, stacks |
| Seen from | The land, looking north-west | The water, looking north-east, as the boat comes in |
| Sound | Shop bells, market chatter | Ship bells, crane chains, water under the boards |

**Its four colors**, added to the world's twelve: harbor teal `#2F9C93` (the gate, railings, slabs), signal yellow `#FBC84A` (cranes, strips), hull red `#D95B45` (bollards, the steamer, brick in sun) and sail cream `#FFF6E0` (signs, single tiles). They are also the four colors of the tile band (`../look.md` §2.1).

**Light** is Tessera's, from the upper left of the usual view.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is on the edge of the quay, level with the middle of the Landing. The usual view looks north-east, so that the water is at the lower left, and the stalls face it, all but Weigh Station, which faces the road.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The harbor | west of x = 0 | The river, about 29 wide here. The steamer waits at the Landing in line with the gate, its foredeck at the stage and a plank down (TS-55). The other bank is green country |
| The quay | x 0 to 12.4, z -36 to 36 | Pale stone in big squares, straight along the water. Bollards all along it, and at each end a bench that looks out over the river and a rowing boat |
| **Napier's Landing** | the landing stage, x -4.6 to 0, z -4.3 to 4.3 | Level with the steamer's deck and with the quay, so nobody needs a step (TS-43). A gate with its name stands at x = 0.75, and what comes through it is the floor |
| The floor | x 1.7 to 9.7, z -4 to 4 | The town's square. Ten slabs by ten (§4) |
| Benches and flowers | behind the floor, x 10.8 to 12.1, z -4.6 to -1.35 and 1.35 to 4.6 | Two raised beds of pale stone with the tile band round them, each with flowers and two clipped trees, and a bench in front that looks over the floor to the river, with room next to it for a wheelchair. Between them is the level way from the floor into town, 2.7 wide, in line with the gate |
| Warehouse Floor | building x 14.2 to 21.6, z -19.5 to -8.9; door (14.2, -14.2) | Faces the water. Level doorway. Its sign hangs in front of the eaves on two brackets, whole and clear of the roof (owner, Dec 25; AD-12) |
| Loading Dock | platform x 15 to 21.4, z 9 to 19, 0.55 high; the way in is at the top of its ramp, (15.9, 8.4), where Mary stands | Four trucks backed up to it, under one crane beam with a hook over each. The crates on the hooks hang where they hide neither Mary nor who comes to her |
| **The ramp** up to the platform | x 15.1 to 18.6, z 2.4 to 9 | On the way from the floor, with room for a cart and AST-3R side by side. About 1 in 12, with a rail down each side. The steps are at the far end |
| Cargo you can count | along the quay, z 7 to 17 | One crate, a row of ten, a layer of a hundred, a block of a thousand |
| A thousand more | (8.4, 23.2), before Counting House | Another block of a thousand, which came this morning and hasn't been counted yet (§3.1, Lost count). It stands clear of the way to the door and of the row along the quay |
| The harbor crane | (2.6, -14.6) | Unloads a barge at (-4.6, -14.6), a sling of four crates at a time. Nobody can go under it |
| The road out | from the quay east, z -6.6 to -3 | To the ring road (`../places.md` §1) |
| **Counting House** | on the quay's south end, facing the water: building x 14.4 to 21, z 25.3 to 34.7; door (15.75, 30) | A low stone hall under a golden roof, like a bank, past the cargo it counts. Six pillars stand in front of its door, on a porch level with the quay, with the widest space between the middle two. In the gable, front and back, is a counting board (§4) |
| **Harbor Board** | on the quay's north end, facing the water: a round room about 5.5 across with a tower on it, its middle at (17.2, -29); door (14.2, -29) | A signal tower in red and white bands, with a lamp turning on top, a big board of numbers on its front and a string of signal flags (§4). The highest thing in the port |
| **Weigh Station** | on the north side of the road out, facing it: building x 26.8 to 37.2, z -14.8 to -10.2; door (29.8, -9.4) | A long low shed under a wavy blue roof, with a garage and an orange turret that has a big dial over the door. The scale is a plate in the road in front of it, x 29.4 to 34.6, level with the road, with a cable in the ground to the dial, and its needle goes up a mark for each one who is on it. A paved yard joins them, with the tow truck at its east end |
| **Ledger Office** | east of the yard, behind Loading Dock's ramp, facing the water but not squarely: 4.6 wide and 5.2 deep; door about (30, 4.9) | A narrow, tall wooden office, green with white trim, and its roof is an open book (§4) |
| Homes | four, behind the stalls and well clear of them | Not stalls |

### 3.1 The small games
What each is, is in `specs/games/w04-port-ledger.md`. The owner, Dec 27, on where these go: "As long as these are well placed and in the context of the actual surroundings, I love all of these!" So each is part of something the port has anyway. The places are proposals.

| Game | Where (x, z) | What it belongs to |
|------|--------------|--------------------|
| Dock ropes | painted on the dock, 3 by 3, its middle at (7.4, -27); AST-3R stops at (5.35, -27) | Room marked out for cargo, on the way from the crane to Harbor Board. It lies flat, and anyone can roll over it. Two teal posts stand at its far corners, one with the rope |
| Leftovers for the cat | (3, 29); AST-3R stops at (1.2, 29) | The yellow rowing boat's catch: a crate of fish, a rail with gulls on it, and a black and white cat with a red dish |
| Free the cat | (6.3, -10.7); AST-3R stops at (4.25, -10.7) | The fenced yard where the harbor crane sets down what it unloads. The way from the gate to Warehouse Floor goes past it |
| Crate octopus | the water at (-2.5, 21.4), and eight crates on the edge at (1.05, 21.4) | The end of the row of cargo that can be counted |
| Ringing buoys | (-7.4, 12.4) and (-9.8, 15.6); the whale comes up at (-14, 10.8) | The river. They mark the way in to the Landing, clear of it |
| Napier's rooster | (-2.3, 3.5) | Napier's Landing, on a crate at its south edge |
| Fussy gulls | (2.75, -34.1), and the bollard at (0.6, -34) | The dock's quiet north corner, by the bench |
| Lost count | the thousand crates at (8.4, 23.2), a brass bell on a wooden post at (9.6, 26.1), and Zu where they always stand, (13.3, 28.1) | Counting House, and what it is there to count. The bell is the dock's own. Whoever comes to look stops to the left of the crates or below the bell, never in front of either |
| Pen pals | a red mailbox at (26.2, 18); AST-3R stops at (25.45, 17.25) | The house with the golden roof, (29.4, 18.4), and the pink one, (27, 30.6). The mailbox is like the one before Ledger Office, and stands to the left of the nearer door, so that the windows, the roof and the way out of the door are seen past it. The gulls come from the harbor, over Loading Dock |

**Room.** Everybody can go as far as x = 44 and 38 to the north and south. None of the later stalls is more than about ten seconds' roll from the floor. Warehouse Floor and Loading Dock are about seven apart, with the floor between them, and the way from the gate to Warehouse Floor is open. The way to Loading Dock goes between the two benches, wide enough for a cart, and about three units are clear from the south bed to the ramp's rail. Each thing on the quay belongs where it is: cargo by the water, benches where the floor can be looked over, the crane over the barge. (Owner, Dec 25, on Octus Valley: "add yet more breathing room and ensure each small puzzle is better integrated into the town".)

**Not a grid** (TS-45). The quay's edge, the floor and the sheds are square because that is how a port is built. The town isn't: the stalls stand at different distances from the water, no street runs between them, and past the stone the land, the water's edge and the woods curve as anywhere in the valley.

**Around it** (TS-46): river banks with reeds, woods and wild meadow. No striped fields.

Each of the other four stands in the open with at least five units clear on every side that has another building, a level way to its door, and a back that is finished (AD-10). The Landing and the way from it to the floor stay clear, because AST-3R boards the steamer there.

**As it grows.** The town's shape, if the owner accepts it, is the seven bridges of Königsberg (`../places.md` §3). What opens first is that shape's east bank, whole and finished. The island, the west bank and the point lie downriver, to the south, with all seven bridges on that side, so that the harbor in front of the Landing stays open and the steamer reaches it without waiting for a bridge. A bridge lifts only when a tall boat goes on past the town. Until a piece of land has a stall there is no bridge to it, and it is only green country across the water. If he prefers another shape, the town stands as it is. The four later stalls were built before he had ruled on it, so they stand on the bank that is there, with a longer quay: none of them is in the water's way, nothing is built past z = 45, and if the seven bridges are built each can move to its own piece of land.

## 4. What is hidden in it (AD-12)
The town never says any of this (AD-12).
- **The floor is a myriad.** Ten slabs by ten is a hundred slabs. Each slab is ten small tiles by ten. That makes 10,000 tiles: one myriad.
- **Its pattern is a times table.** Take the columns as 0 to 9, north to south, and the rows as 1 to 10, from the benches toward the water. A slab's color goes by the last digit of its column times its row, with digits that make ten together (3 and 7, say) sharing a color. That is why the pattern mirrors itself.
- **Warehouse Floor's roof is a finished job.** Its front slope is 23 tiles by 14, in four colors: 20 by 10, 3 by 10, 20 by 4 and 3 by 4.
- **The cargo is place value.** 1, 10, 100, 1,000, each ten of the one before. Ten blocks would be a myriad.
- **The board over Counting House's door** is a counting board of the kind Zu Chongzhi used, with a square for each of five places. One rod stands in the first and the rest are empty: 10,000, a myriad.
- **Ledger Office's roof** is an open book. Each page has eight rows of tiles, of different colors and lengths, and no row is as long as the one across from it. Both pages come to 50, as the two sides of a ledger must agree.
- **Harbor Board's numbers** are ones mathematicians are fond of, the smallest first, as the ships leave. 1,729 is the smallest that is two cubes added in two ways. 6,174 is where a certain game with digits always ends. 65,537 is a prime, and one more than 2 doubled over and over to the sixteenth power. 142,857 times 2, 3, 4, 5 or 6 has the same digits, going round.
- **Its flags** are the ones ships really use, and read from the top they spell MYRIAD. **Its tower** is ten equal bands.
- **Weigh Station's roof** is a wave, with its tops exactly halfway between its dips.
- **Loading Dock's roof** has four teeth for its four trucks, each the color of its truck.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Warehouse Floor | Shakuntala | Shakuntala Devi, known for multiplying huge numbers in her head | An Indian woman who runs the warehouse. Hair in a high bun, marigold shirt, teal overalls. Takes her shoes off to try a new floor |
| Loading Dock | Mary | Mary Golda Ross, Cherokee mathematician and engineer | A Cherokee woman who runs the dock and the crane. Yellow cap, long black braid, orange work vest |
| Counting House | Zu | Zu Chongzhi, mathematician and engineer, who worked with counting rods | A round, cheerful Chinese man in a blue jacket with a pencil behind his ear, who counts under his breath |
| Ledger Office | Dorothy | Dorothy Vaughan, mathematician, who ran the computing office at Langley | A Black woman with silver-rimmed glasses, hair in a neat roll and a mustard cardigan. Nothing gets past her |
| Weigh Station | Guillermo | Guillermo González Camarena, engineer | A Mexican man with a mustache, a green cap and greasy overalls, who drives the tow truck himself |
| Harbor Board | Grace | Grace Hopper, computer scientist and rear admiral | A small, old white woman in a navy coat with gold buttons and an officer's cap, with a very big megaphone. Walks with a cane |
| Out and about | Elbert | Elbert Frank Cox, mathematician | A big, gentle Black man with a beard. Fetches crates from the quay on a cart and takes them up the ramp |
| | Seki | Seki Takakazu, mathematician | An old Japanese man who walks with a cane and watches the boats, from both ends of the quay and the Landing |
| | Euphemia | Euphemia Lofton Haynes, mathematician | A Black girl who uses a wheelchair and loves the floor |
| | Fazlur | Fazlur Rahman Khan, engineer of tall buildings | A Bangladeshi man with a mustache, in and out of the warehouse for what he is building |
| | Ismail | Ismail al-Jazari, engineer, who built water clocks and pumps | A bald, bearded man from the upper Tigris in a green shirt and yellow vest, out for a walk from one end of the port to the other |
| | Hertha | Hertha Ayrton, engineer and mathematician | A white woman with a cloud of red-brown curls, round glasses and blue overalls, who looks in at every shop |

People from Octus Valley may come over on the boat one day. Nobody is in two towns at once.

## 6. More small games for later
A town game belongs to the thing it is part of (`specs/town-games.md`). The nine that are built are in §3.1. Two more that this layout leaves room for, none designed: the **floor**, whose slabs could light in a times table's pattern as AST-3R rolls over them; the **seven bridges** walk (`../places.md` §3).
