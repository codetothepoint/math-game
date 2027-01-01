# World 4 and Octus Valley — the look (paper design)

> **Under review in part (Dec 24 and 25, 2026).** The owner likes a clean, bright cartoon look for the Bakery, and for Octus Valley outdoors as a 3D town (`specs/art-direction.md` AD-09, AD-10); whether the rest of World 4 follows it is open there. How a town is laid out is `specs/towns-and-stalls.md` TS-43 to TS-47. The music lines here (§1's "music theme", §2's and §3's **Music**) are replaced by five tunes the player picks from, which play everywhere (TS-49). Until then this file's place, era, palette and motifs stand as the proposal they were. §4's "numbers the player must read are always in the game's numeral face" has one exception, the writing on the equation board (`specs/equation-building.md` EQ-27).

Status: **proposal** — Dec 20, 2026. Colours, motifs, light and sound for World 4 and its first town, Octus Valley, drawn up before any art is generated. Follows the owner's art rules (`specs/art-direction.md` AD-01 to AD-08): every world and town unique, common themes inside each, no single game-wide genre, no magic. Nothing here is decided until the owner says so; open choices are in §7. Sketch: `sketches/palette-board.svg`, `sketches/hearthbake-street.svg`.

## 1. How the layers share a look
| Layer | Sets | World 4 / Octus Valley |
|-------|------|----------------------|
| **World** | Place and era, climate, light, how people travel, a 12-colour palette, the ambient sound and a music theme, and the thread its towns share (§2.1) | A river valley around 1900, the age of steam |
| **Town** | Its trade: a signature material, shapes, signage, 4 colours of its own added to the world's 12, a sound, a variation on the world's theme | Octus Valley: bakers and market stalls. Flour, brick ovens, chalkboards |
| **Stall** | One room or yard inside the town's look, with its own keeper and props | The Bakery (`hearthbake/bakery.md`) |
| **Universe thread** | What stays the same in every world: spaceships, spaceport, star chart, interface chrome, the numeral face, the discovery motif | One small palette of its own (§5) |

A scene in Octus Valley uses at most 16 colours for places and props (12 world + 4 town), plus the shared character set below for people, which keeps the art pixel-friendly and the generator brief short.

**Character set (every world, proposal).** Skin and hair are not part of any world or town palette, so keepers and customers can look like anyone: `#F1D0B0`, `#E0B48A`, `#B9825A`, `#8A5A3C`, `#5C3A26`, with hair from these plus `w4-soot` and `w4-paper`. Clothes use the scene's 16.

## 2. World 4: Tessera
**Place and era.** A broad green valley with a slow river down the middle, around 1900. Paddle steamers, a narrow-gauge railway on the far bank, red-brick towns with timber wharves, gas and oil lamps, telegraph wires, steam from every chimney. Real, working, a little sooty. Everything that happens has a cause you can see: steam pushes, water floats, ovens bake.

**Light.** Late-afternoon sun from the upper left, warm and low, with long shadows to the lower right. River haze softens the distance. Three depth layers: pale hazy hills, the town in mid-ground, objects up close with full contrast.

**Palette (12)**

| Token | Hex | Role |
|-------|-----|------|
| `w4-soot` | `#2A2320` | Outlines, cast iron, deepest shadow. The darkest colour in the world (not black) |
| `w4-iron` | `#4D4440` | Iron in light, rails, the shadow side of brick |
| `w4-river-deep` | `#2E5B66` | Deep water, slate roofs, evening shade |
| `w4-river` | `#5F929A` | River surface, far hills, window glass |
| `w4-haze` | `#CFDDD3` | Sky, steam, distance. The lightest outdoor colour |
| `w4-pine` | `#3D5A3B` | Trees, hedges, painted shutters |
| `w4-meadow` | `#8CA25E` | Grass and sunlit fields |
| `w4-timber` | `#7B5235` | Beams, doors, crates, wagons, wharves |
| `w4-brick` | `#A9482E` | Brick walls and chimneys, the Bakery's awning stripe |
| `w4-dust` | `#CDAE7E` | Roads, sandstone, wheat, rope, sacks |
| `w4-paper` | `#ECDDBA` | Signboards, paper, light stone |
| `w4-brass` | `#E0A33A` | Sunlight, brass fittings, lamplight. The world's warm highlight |

Checked pairs (contrast ratio): soot on paper 11.5, soot on dust 7.3, paper on timber 5.0, soot on brass 7.0. Lettering painted on signs stays at 4.5 or better.

**Motifs shared by every World 4 town**
- **Shapes:** round arches (doorways, bridges, windows); chimneys with plumes of steam; rivets and spoked wheels.
- **Materials:** red brick, timber, cast iron, canvas, rope, brass.
- **The river:** visible from every town, through a window or on the horizon. On the world map its two branches meet below the spaceport and run to the sea (`places.md` §1).
- **Signage:** hand-painted wooden boards, dark lettering on paper-coloured panels. In-world lettering may be decorative; numbers the player must read are always in the game's numeral face.
- **Travel (the ride between towns):** a paddle steamer on the river, with the railway as a second route where the map needs one.
- **Sound:** a distant steam whistle, water lapping on pilings, cart wheels on cobbles, the town clock on the hour.
- **Music:** one theme for Tessera, for fiddle, concertina and upright piano. Each town re-voices it.

### 2.1 The thread through Tessera's towns: equal pieces (proposal, Dec 26)
The owner, Dec 25: another town "would have a different look and feel, but would be internally consistent with a theme (or a thread) that is shared with all the towns of this World." A tessera is one tile of a mosaic, and that is the thread: **everything in Tessera is made of equal pieces.** What changes from town to town is what the pieces are and what is done with them.

| Town | Its pieces | What it does with them |
|------|------------|------------------------|
| Octus Valley | Slices, scoops, panes, cents | Cuts one whole into equal pieces |
| Port Myriad | Tiles, crates | Gathers equal pieces into big wholes: ten, a hundred, a thousand |
| Evenwheel | The teeth of a gear | Repeats them |
| Fourfair | The marks on a tape | Lays them end to end to measure |
| Eulerwick | The degrees of a turn | Sweeps through them |

A player sees it because the towns have these, each in its own way:
- **A floor at its heart**, laid in the town's own count: Octus Valley's round one in 16 equal parts, Port Myriad's square one in 100 slabs, Evenwheel's four that are cogs, 30, 24, 20 and 18 teeth, Fourfair's round one with 36 stones, a yard of inches, and Eulerwick's, which is a compass, 36 stones of ten degrees.
- **A tiled monument** in three of them, to someone who gave the world the town's math. Evenwheel's is a wall of a hundred tiles sieved for its primes, to Eratosthenes. Fourfair's is a map in four colors, to Francis Guthrie. Octus Valley's is the wall with the sliding picture in it (`places.md` §2.1), to al-Kashi, who wrote on decimals.
- **A roof or two that shows the work** done under it: the pizza in slices, the quilt, the roof of 23 tiles by 14.
- **A chalk sign by each stall's door** with its job in its own notation (§3).
- **The tile band:** a narrow edging of small square tiles in teal, cream, red and yellow, in that order, round the floor. Port Myriad has it round its flower beds as well; Octus Valley's floor would get it when it is next worked on.
- **The river**, the same blue, with the same steamer on it.

None of it is explained in the game (`specs/art-direction.md` AD-12). The pieces are always truly equal and truly as many as this says.

## 3. Octus Valley: the market town of fractions
**Its trade.** Bakers, cooks and shopkeepers: the busiest town in the world. Everything here gets measured out, cut up and shared, which is why fractions and decimals live here.

**Light.** Outside: World 4's afternoon sun. Inside every Octus Valley stall: two lights, cool daylight from a window on the left and a warm working fire or lamp on the right (oven, stove, lamp over the scale). The split warm and cool interior is the town's signature.

**Palette: 4 colours added to the world's 12**

| Token | Hex | Role |
|-------|-----|------|
| `hb-flour` | `#FBF6EA` | Flour, chalk lines, aprons, steam indoors. The brightest colour in the town |
| `hb-crust` | `#C07633` | Bread crust, wicker baskets, wood in firelight |
| `hb-ember` | `#DC5A24` | Oven fire, hot brick, the glow under an arch. Used only for heat |
| `hb-slate` | `#2F3D3A` | Chalkboards, shop shutters |

Checked pair: flour chalk on slate 10.5.

**Motifs**
- **Signature material:** flour. A light dusting on sills, aprons and steps, motes in every shaft of light.
- **Shapes:** arches and domes (oven mouths, round loaves, bread bins); striped awnings, flour with each shop's own stripe colour from the world palette (the Bakery's is brick); scalloped shelf paper; round enamel tins.
- **Equal parts everywhere:** windows with 4 or 6 panes, floors tiled in halves, pies in the shop window cut into slices, eggs in trays of 12, a market clock split into quarters. Never labelled; there to be noticed.
- **Signage is notation:** every stall has a chalkboard A-frame by its door with that stall's job written in its own notation, in chalk: "3/4 cup", "3/4 lb", "$1.25". Decimals in a town around 1900 come through money (dollars and cents), since scales of the period read pounds and ounces. The town's signs teach the subject.
- **Sound:** a shop bell on every door, each a different pitch; market chatter; pigeons; iron oven doors; a bread cart on cobbles.
- **Heat and smell:** shown as heat shimmer over ovens and curls of steam, never as glowing particles.
- **Music:** Tessera's theme on parlour piano and concertina, a little quicker than elsewhere.

### 3.1 Who is in Octus Valley (proposal, from the sample town, Dec 25)
Where everything stands is in `places.md`.

Named as TS-42 says, cast as AD-08 says. Only the Bakery's keeper is the owner's (`hearthbake/bakery.md` §2).

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Bakery | Ada | Ada Lovelace, mathematician | Takes bread round to the other stalls |
| Pizza Counter | Hypatia | Hypatia of Alexandria, mathematician and astronomer | |
| Fabric Shop | Ramanujan | Srinivasa Ramanujan, mathematician | Uses a wheelchair |
| Juice Stand | Zhenyi | Wang Zhenyi, astronomer and mathematician | |
| Produce Scale | Emmy | Emmy Noether, mathematician | |
| Coin Counter | Marjorie | Marjorie Lee Browne, mathematician | |
| Price Tags | Jamshid | Jamshid al-Kashi, mathematician and astronomer | The tiled wall on the square honors him too |
| Bulk Bins | David | David Blackwell, mathematician | |
| Out and about | Benjamin | Benjamin Banneker, astronomer and surveyor | Pushes a flour cart |
| | Isambard | Isambard Kingdom Brunel, engineer | Pushes a pram |
| | Sophie | Sophie Germain, mathematician | A child (called Mae in the sample town, for someone living, so renamed by TS-42) |
| | Katherine | Katherine Johnson, mathematician | Uses a wheelchair |
| | Omar | Omar Khayyam, mathematician and astronomer | Walks with a cane |

## 4. The other World 4 towns (a first pass, so the world stays consistent)
Each takes the world's 12 colours and adds 4 of its own, chosen when that town is designed: each of the other four's are in its own file.

| Town | Signature material | Shapes and signs | Sound |
|------|--------------------|------------------|-------|
| Port Myriad (`port-ledger/port-myriad.md`) | Tiles, crates, ledger paper | Cranes, stacks in tens, squares and straight lines | Crane chains, ship bells |
| Evenwheel (`cogsworth/evenwheel.md`) | Brass gears, garden soil | Gear wheels, clock faces, seed packets | Ticking, chimes |
| Fourfair (`fairgrounds/fourfair.md`) | Canvas and bunting | Tents, ribbons, measuring tapes, show boards | Crowd, brass band |
| Eulerwick (`compass-point/eulerwick.md`) | Whitewash and brass instruments | The lighthouse, survey tripods, protractor scales | Wind, gulls, foghorn |

## 5. The universe thread (proposal)
Spaceships, the spaceport and the star chart appear in every world, so they keep one design and three colours of their own, outside every world's palette: hull white `#F3F5F7`, signal teal `#1E9C98`, night `#13212C`. Clean curves, no rivets. They read as visitors in every setting, which is the point. How they look is an open question in `specs/art-direction.md` §4; this is one proposal.

## 6. How a later world differs (example)
World 7 might be a modern container port at night instead of a steam-age valley. Its palette swaps warm brick and brass for wet concrete, steel blue, sodium orange and white LED light; its materials are steel and painted containers; its signs are printed and lit; its sounds are ship horns, crane beepers and rain. Its towns still each have a trade and a signature material. What does not change: the universe thread, the interface chrome, the numeral face and the discovery motif. Sophistication scales with the player (constitution §3): World 4 is warm and hand-made; later worlds get cleaner and denser as the math does.

## 7. Open choices (the owner's)
0. **The thread** (§2.1): equal pieces, and whether Octus Valley gets the tile band.
1. **World 4's setting.** A river valley around 1900, or another place and era? The older spec's Canyon Camp is the alternative already written down.
2. (Settled: World 4's name, §2.)
3. **Palette.** Accept the 12 + 4 above, or adjust. One clash to settle: `hb-ember` (`#DC5A24`) sits close to the old interface accent orange `#FF6A1A` (`specs/mechanics/tier-adventure.md` §3.1, contrast 1.3 to 1), and that spec says world colours never double as interface colours. Either the interface accent changes or the ember shifts. The same audit finds `w4-brass` (`#E0A33A`, on the scoop the player handles) almost identical to the old `attention` yellow `#D9A400` (1.0 to 1) and close to `star` `#F5B700` (1.2 to 1); the brass, or those interface tokens, have to move too.
4. **Universe thread.** One shared design for spaceships and spaceport (§5), or a version per world?
5. **Period names in the data.** "Pizza Counter" (`specs/worlds/world-04.yaml`) doesn't fit a river town around 1900, when pizza was rare outside Italian neighbourhoods; the sketches call it a Pie Shop. Rename it? The same goes for decimal pounds at the Produce Scale.
6. **Generator use.** Give Retro Diffusion this palette as a hard limit, or only as part of the written brief? To be tested on one Bakery scene before deciding.
