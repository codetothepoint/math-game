# Port Myriad: the look, the layout and the people (paper design)

Status: **accepted to build (owner, Dec 25)**, being built in milestone W4 (`specs/build-plan.md`). Tessera's second town. On the pictures: "I think this looks great! ... Other than that, this town is looking nice! Go ahead and build it". The other thing was Warehouse Floor's sign, which the roof cut off at the bottom. The owner, Dec 25: "I am leaning toward starting Port Googol (which does need a different name, btw). The numbers are big, but they aren't googol big." "Another town would have a different look and feel, but would be internally consistent with a theme (or a thread) that is shared with all the towns of this World. It would be nice to see how that manifests in a second town." On the name: "Napier's Landing has a nice ring to it. Maybe Napier's Landing is a location in Port Myriad". What the pictures show is accepted as a whole; a detail he hasn't ruled on by itself is still his to change.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`. The folder keeps the town's id, `port-ledger`.

Pictures, in `reference/`: `arriving.png` (what a player sees on landing), `layout.png` (the opening town, with names), `thread.png` (Octus Valley and Port Myriad side by side), `warehouse-floor.png` and `loading-dock.png` (each stall in the middle of a round), `warehouse-floor-round.png` and `loading-dock-round.png` (a round step by step). They are drawn with the game's own model kit, people and AST-3R. The town is seen from every side (AD-10), so what they don't show is built too: backs with windows and doors, and each stall's name and the gate's on both sides.

## 1. What it is
The river port where cargo is counted, stacked and shipped. **A myriad is ten thousand**, a hundred hundreds: the size of the numbers this town works with, and Greek like Tessera. **Napier's Landing** is the place in it where the river boats tie up, named after John Napier, who made a set of rods for multiplying big numbers.

It opens small: the Landing and two stalls, **Warehouse Floor** (`specs/stalls/w04-warehouse-floor.md`) and **Loading Dock** (`specs/stalls/w04-loading-dock.md`). The other four stalls have no building until they are designed (GF-07).

## 2. How it differs from Octus Valley
Both have what `../look.md` §2.1 says every town of Tessera has. What is its own:

| | Octus Valley | Port Myriad |
|---|---|---|
| Its trade | Cutting up and sharing out | Gathering and stacking |
| The ground | Green, with sandy lanes that curve | Pale stone, square and straight, with the green behind it |
| Water | A river at the edge of town | A harbor along one whole side |
| Buildings | Small shops, each with one round or funny thing on its roof | Two long sheds with wide roofs, and cranes over them |
| Shapes | Circles, slices, arches | Squares, rows, stacks |
| Seen from | The land, looking north-west | The water, looking north-east, as the boat comes in |
| Sound | Shop bells, market chatter | Ship bells, crane chains, water under the boards |

**Its four colors**, added to the world's twelve: harbor teal `#2F9C93` (the gate, railings, slabs), signal yellow `#FBC84A` (cranes, strips), hull red `#D95B45` (bollards, the steamer, brick in sun) and sail cream `#FFF6E0` (signs, single tiles). They are also the four colors of the tile band (`../look.md` §2.1).

**Light** is Tessera's, from the upper left of the usual view.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is on the edge of the quay, level with the middle of the Landing. The usual view looks north-east, so that the water is at the lower left, and both stalls face it.

| Thing | Where (x, z) | Notes |
|-------|--------------|-------|
| The harbor | west of x = 0 | The river, about 29 wide here. The steamer comes from the north, lies at the Landing for most of a minute with a plank down, and steams on to the south. The other bank is green country |
| The quay | x 0 to 12.4, z -20 to 20 | Pale stone in big squares, straight along the water |
| **Napier's Landing** | the landing stage, x -4.6 to 0, z -4.3 to 4.3 | Level with the steamer's deck and with the quay, so nobody needs a step (TS-43). A gate with its name stands at x = 0.75, and what comes through it is the floor |
| The floor | x 1.7 to 9.7, z -4 to 4 | The town's square. Ten slabs by ten (§4) |
| Napier's rods | x = 11, z -4 to 4 | Ten tiled posts in a row behind the floor (§4), each with its digit on its back |
| Warehouse Floor | building x 14.2 to 21.6, z -19.5 to -8.9; door (14.2, -14.2) | Faces the water. Level doorway. Its sign hangs in front of the eaves on two brackets, whole and clear of the roof (owner, Dec 25; AD-12) |
| Loading Dock | platform x 15 to 21.4, z 9 to 19, 0.55 high; the way in is at the top of its ramp, (15.9, 8.4), where Mary stands | Four trucks backed up to it, under one crane beam with a hook over each. The crates on the hooks hang where they hide neither Mary nor who comes to her |
| **The ramp** up to the platform | x 15.1 to 18.6, z 2.4 to 9 | On the way from the floor, with room for a cart and AST-3R side by side. About 1 in 12, with a rail down each side. The steps are at the far end |
| Cargo you can count | along the quay, z 7 to 17 | One crate, a row of ten, a layer of a hundred, a block of a thousand |
| The harbor crane | (2.6, -14.6) | Unloads a barge at (-4.6, -14.6), a sling of four crates at a time. Nobody can go under it |
| The road out | from the quay east, z -6.6 to -3 | To the ring road (`../places.md` §1) |
| Homes | four, behind the stalls | Not stalls |

**Room.** The two stalls are about seven seconds' roll apart, with the floor between them, and the way from the gate to Warehouse Floor is open. The way to Loading Dock passes the south end of the rods, with more than three units clear there. Each thing on the quay belongs where it is: cargo by the water, the rods at the head of the floor they match, the crane over the barge. (Owner, Dec 25, on Octus Valley: "add yet more breathing room and ensure each small puzzle is better integrated into the town".)

**Not a grid** (TS-45). The quay's edge, the floor and the sheds are square because that is how a port is built. The town isn't: the two stalls stand at different distances from the water, neither in line with the other, no street runs between them, and past the stone the land, the water's edge and the woods curve as anywhere in the valley.

**Around it** (TS-46): river banks with reeds, woods and wild meadow. No striped fields.

**As it grows.** The town's shape, if the owner accepts it, is the seven bridges of Königsberg (`../places.md` §4). What opens first is that shape's east bank, whole and finished. The island, the west bank and the point lie downriver, to the south, with all seven bridges on that side, so that the harbor in front of the Landing stays open and the steamer reaches it without waiting for a bridge. A bridge lifts only when it steams on past the town. Until a piece of land has a stall there is no bridge to it, and it is only green country across the water. If he prefers another shape, the opening town stands as it is.

## 4. What is hidden in it (AD-12)
The town never says any of this (AD-12).
- **The floor is a myriad.** Ten slabs by ten is a hundred slabs. Each slab is ten small tiles by ten. That makes 10,000 tiles: one myriad.
- **Its pattern is a times table.** Take the columns as 0 to 9, north to south, and the rows as 1 to 10, from the rods toward the water. A slab's color goes by the last digit of its column times its row, with digits that make ten together (3 and 7, say) sharing a color. That is why the pattern mirrors itself.
- **The rods are Napier's.** Ten posts, 0 to 9, one at the head of each column of the floor. Down each runs its digit's times table, one to nine, the tens and the ones either side of a slanting line, as on the set Napier described in 1617. Put the 2 beside the 3 and any row multiplies 23. A step deep in Warehouse Floor's lesson shows how rods like these work (WF-33), without pointing at them.
- **Warehouse Floor's roof is a finished job.** Its front slope is 23 tiles by 14, in four colors: 20 by 10, 3 by 10, 20 by 4 and 3 by 4.
- **The cargo is place value.** 1, 10, 100, 1,000, each ten of the one before. Ten blocks would be a myriad.
- **Loading Dock's roof** has four teeth for its four trucks, each the color of its truck.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Warehouse Floor | Shakuntala | Shakuntala Devi, known for multiplying huge numbers in her head | An Indian woman who runs the warehouse. Hair in a high bun, marigold shirt, teal overalls. Takes her shoes off to try a new floor |
| Loading Dock | Mary | Mary Golda Ross, Cherokee mathematician and engineer | A Cherokee woman who runs the dock and the crane. Yellow cap, long black braid, orange work vest |
| Out and about | Elbert | Elbert Frank Cox, mathematician | A big, gentle Black man with a beard. Fetches crates from the quay on a cart and takes them up the ramp |
| | Seki | Seki Takakazu, mathematician | An old Japanese man who walks with a cane and watches the boats |
| | Euphemia | Euphemia Lofton Haynes, mathematician | A Black girl who uses a wheelchair and loves the floor |
| | Fazlur | Fazlur Rahman Khan, engineer of tall buildings | A Bangladeshi man with a mustache, in and out of the warehouse for what he is building |

People from Octus Valley may come over on the boat one day. Nobody is in two towns at once.

## 6. Small games for later
A town game belongs to the thing it is part of (`specs/town-games.md`). Three that this layout leaves room for, none designed: turning **Napier's rods** and lining two up; the **floor**, whose slabs could light in a times table's pattern as AST-3R rolls over them; the **seven bridges** walk (`../places.md` §4).
