# World 9, Equilibria: the look (paper design)

Status: **design accepted (owner, Dec 27, 2026)**, and its first piece is built: the map, Halflife Hollow and the Culture Room (`specs/build-plan.md` W7), and then the town's other seven shops (W10). On the pictures and the plan this comes from: "I love it! Again, this turned out better than I thought. Let's definitely stick with this design". So the design is accepted as a whole; a detail he hasn't ruled on by itself is still his to change, and a line marked **(proposal)** is one he should look at again before it is built. The names are his choice (`specs/worlds/README.md`). What each stall is about is `specs/worlds/world-09.yaml`, where things stand is `places.md`, the first town is `growth/halflife-hollow.md`, and its first stall is `specs/stalls/w09-culture-room.md`.

Picture: `reference/world-map.png`. It shows the world part mended: two of its five channels run.

It follows `specs/art-direction.md`. World 9 is Algebra 1, ninth grade.

## 1. The idea
A wide canyon land where everything rests on something else: rocks on rocks, a lake that holds its level, a town around a set of scales. It has come out of balance. Five old channels feed the lake. They are broken, so the water is low. Each town mends its own channel as its stalls are played, and the lake comes back up.

**Balance and mending** have one job each. Balance is what the land looks like, always. Mending is what the player does to it. Algebra needs both: keep two sides level, and find the piece that is missing. When all five channels run, the lake gains as much as it loses and stays where it is, which is what an equilibrium is.

Mending is work that people do, with stone, water and time (AD-04). What a player has to do for each piece of a channel isn't set (§6).

## 2. The thread through its towns
**Every town keeps something level, and mends what is out.** Each has these, in its own way:
- **A channel** on arches that runs from the town to the lake, with its broken bays, the scaffolding, and cut stones waiting beside them.
- **New stone in gold** wherever something old has been mended: a bay, a wall, a pane in a glasshouse. Mended pottery is done so in *kintsugi*, and people who restore old buildings have the same rule: a repair must fit in, and still be told apart from the original.
- **The layers.** Every cliff is cut through the same layers, at the same heights, because it was all one plateau once. A layer can be followed with the eye from Balance Bluff to Outlier Butte.
- **A stop of the cable cars** (`places.md` §2).

None of it is explained in the game (AD-12).

## 3. How it looks
**Place and time.** Canyon country in the present day: phones, drones, a roller coaster and a recording studio stand among arches that are centuries old. History is in the ground and the stone, never in costume.

**Light.** Late sun from the upper left, low and warm, with long plum-colored shadows and a soft edge of dusk round the picture.

**The land.** Bare stone and pale grass, wide and dry. Where a channel runs again there is green beside it: grass first, then trees. So a player sees from the map how far each town has come.

**Older than Tessera, same family** (constitution §3, AD-07, AD-09). It uses the same model kit, flat colors and outlines. What makes it older:

| | Tessera | Equilibria |
|---|---|---|
| Outline | 0.042 units | 0.030 units, about a third thinner |
| Outline color | Near black | Dark plum on people and things, wine red on rock |
| Colors | Bright and clean | Softer, earthy, with one strong gold |
| Trees | Round and full | Smaller, in dusty greens: olive, slim cypress, low scrub. Thick where water runs and few elsewhere |
| People | Short, with big faces | Taller, about five and a half heads high, with small calm faces |
| Buildings | One funny thing on each roof | One true thing about its trade, built into it |

This is one world's look and no style ladder (`specs/art-direction.md` §4).

**Colors**

| Where | Colors |
|-------|--------|
| Layers, bottom to top, over and over | plum `#96728A`, cream `#ECD8B6`, brick `#B5644F`, ochre `#DFB074`, rose `#DC9F84`, cream, clay red `#C9775C`, ochre, rose, cream, brick, grey `#B9A3A6` |
| Ground | sand `#E7CFA2` and `#DCC190`; sage `#A8B98A` and `#95AA7C` where water runs; roads `#EFE0C2` |
| Water | `#4F9FB4`, `#6FB8C6`, foam `#CFEAEA` |
| Old stone | `#EADFCE`, `#DCCDB8`, warm `#F3E8D6` |
| Roofs | clay `#C4705A`, slate `#4C7186`, plum `#7A5F86` |
| New stone, and what is weighed, measured or just right (a pan, a rail, a curve that lands) | gold `#E9AE3C`, `#F4C75E` |
| Glass | `#BFE0E0`, `#A4CFD4`, `#D9EEEA` |
| Trees | cypress `#4F8272`, olive `#86A67C` |
| Outlines | things `#33294A`, stone `#5C4A5E`, rock `#5A3346` |

AST-3R, its ship and the top bar are the same here as in every world.

## 4. Its towns
Each has a look of its own (AD-03). Only Halflife Hollow has been drawn up close; the other four are small models on the map, and this is what those models settle.

| Town | Its trade | What you see first | Built of |
|------|-----------|--------------------|----------|
| **Balance Bluff** | Weighing and pricing | A golden balance as tall as three houses, a crate on one pan and a stone on the other, and rocks standing on rocks | Pale stone houses with gabled roofs in clay and slate |
| **Vertex Falls** | Arches and fountains | A river thrown off the cliff into a raised pool, and striped arches higher than the houses | Long halls with round roofs and arcades, on green ground |
| **Domain Mesa** | Railways and machines | A turntable with eight tracks, and a shed at the end of each | Engine sheds with wide doors, and a glass signal box |
| **Halflife Hollow** | Growing things in a lab | A road that winds down to a glasshouse | Old stone and arcades with new glass set into them (`growth/halflife-hollow.md`) |
| **Outlier Butte** | Measuring and finding out | A lone rock with a mast on top, its wind cups turning | A white field station with tilted roofs and a dome |

## 5. What is hidden in it (AD-12)
The game never says any of this.
- **The court in the lake** is al-Khwarizmi's picture for `x² + 10x = 39`. A square of 3 by 3 has two strips of 3 by 5 along it, which makes 39. The corner of 5 by 5 is missing; with it the court is 8 by 8. That last piece goes in when all five channels run **(proposal)**. (Vertex Falls' stall Missing Corner is the same job.)
- **The river at Vertex Falls** leaves the cliff level and falls in a parabola, as thrown water does. So are the town's arches parabolas.
- **The cars of the cable** that crosses the lake balance each other: one goes up as the other comes down.
- **Outlier Butte is an outlier**, a long way from the rest, and its layers show that it once belonged.
- **The towns' shapes** are in `places.md` §3.

## 6. Open choices
1. What mends a bay of a channel. **(proposal)** It follows how well the player does at the town's stalls (`specs/towns-and-stalls.md` §7), never how many rounds they have played (constitution §4). Nothing counts it for the player (TS-28), and a bay once mended stays mended, as a road stays open (TS-05). In Explore nothing is saved, so nothing is mended there (GF-06).
2. Where the water of the channels at Balance Bluff, Domain Mesa and Outlier Butte comes from. The map shows a source for the other two: the falls, and a spring on a mesa in the east that feeds the Hollow on its way to the lake.
3. The sounds of the place. None are designed.
4. Each of the other four towns' own look up close, and their people.

## Sources
- A repair must be told apart from the original: Venice Charter (1964), article 12.
- `x² + 10x = 39`: MacTutor History of Mathematics, University of St Andrews, "Al-Khwarizmi".
