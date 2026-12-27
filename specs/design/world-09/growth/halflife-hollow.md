# Halflife Hollow: the look, the layout and the people (paper design)

Status: **design accepted as a whole (owner, Dec 27, 2026)**, as `../look.md` says. It is the first town of World 9 to be built, with one stall to play, the Culture Room (`specs/build-plan.md` W7). The owner chose the lab as the first town and game of World 9 to draw ("Run a lab", Dec 26). The folder has the town's id, `growth`.

Pictures, in `reference/`: `town.png` (the town from its usual view), `culture-room-round.png` and `culture-room-results.png` (its first stall, `specs/stalls/w09-culture-room.md`). They are drawn with the game's own model kit and AST-3R.

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`.

## 1. What it is
The lab town. It lies on a road that winds down into a sheltered hollow, and it grows what the rest of the world is mended with. Everything in it grows or fades by the same share each time: a culture, a vine, savings, a rumor, the carbon in an old beam, the frets of a guitar.

Eight stalls: Fine Print, Savings Office, Culture Room, Timber Lab, Rumor Mill, Seed Bank, Vine Wall and Luthier (`specs/worlds/world-09.yaml`).

## 2. How it looks
Old stone with new glass in it. The Culture Room has an arcade several hundred years old, with clear glass set into its arches and lab benches behind. The glasshouse in the middle has half its panes back, the new ones in gold frames. The ground is green, because the Hollow's channel runs again. Walls of layered rock hold the road up on the way down, the same layers as everywhere in Equilibria.

Each building has one true thing about its trade built into it:

| Stall | What it has |
|-------|-------------|
| Culture Room | Five round dishes along the edge of its roof (§4) |
| Timber Lab | A slice of an old trunk in its gable, and beams stacked outside |
| Luthier | A guitar neck as tall as the shop |
| Fine Print | A bill that hangs from the roof down to the street, with the small print at the end |
| Savings Office | A little bank with four columns |
| Rumor Mill | On its roof, two rows of blocks (§4) |
| Seed Bank | A steel vault door, in a mound of rock with grass on it |
| Vine Wall | A trellis with a vine, and a measuring rule beside it |

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is the middle of the Hollow. The usual view looks north.

**The road** is the town's shape: a spiral that closes in by the same share for every bit of turning. Number the places along it from 0. Each next place is 75 degrees further round, and a little nearer the middle, by the same share each time. Place 0 is 26 from the middle, and **four places further along is always half as far**: 26, then 13, then 6.5. It is about 3.5 wide at the top and 2.4 at the bottom.

| Stall | Place along the road | Side of the road |
|-------|----------------------|------------------|
| Luthier | 0 | Inner |
| Fine Print | a third of the way to 1 | Inner |
| Savings Office | 2 | Outer |
| Culture Room | 3 | Outer, on a terrace with a ramp up to it |
| Timber Lab | 4 | Outer |
| Rumor Mill | 5 | Inner |
| Seed Bank | 6 | Inner |
| Vine Wall | 7 | Outer |

Place 1 has seed beds instead of a stall. Every path of the town (TS-03) lies along the one road.

- **The way down is the ramp.** From the rim to the floor is 4.7, spread evenly over the places, so the road is nearly level at the top and steepest at the bottom, about 1 in 15 along its middle. No step anywhere, and a level way from the road to each door (TS-43).
- **The glasshouse** is in the middle, 8 across. Its door faces south.
- **The channel** comes in from the north-east on arches, two of its bays in new stone, and drops into a round basin beside the road, near the Culture Room.
- **Around it** (TS-46): sand, low mesas, balancing rocks and a few olive trees. Most of the green is inside the Hollow.

**To put right as it is built:**
- The ramp up to the Culture Room's terrace is drawn at about 1 in 7. It is the main way in, so it has to be 1 in 12 or less (TS-43): longer, or the terrace lower.
- The Vine Wall and the Rumor Mill are close, and a path joins them, but the only way between is along the road, past the Seed Bank. A short ramp straight across would serve.
- It is drawn from the south only. A town's view turns all the way round (TS-52), so the backs of its buildings need designing (AD-10).
- The Culture Room's roof runs off the top of the picture. The usual view needs more room there.
- Where the cable car stops, and how the town's road meets it (`../places.md` §2).

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **The dishes over the Culture Room** have 1, 2, 4, 8 and 16 colonies.
- **The pond** by the Timber Lab is exactly half covered in weed that doubles every day. So tomorrow it is full, and the day before yesterday there was hardly any to see: an eighth of it.
- **The seed beds** by the road have 1, 2, 4 and 8 sprouts.
- **The guitar neck** has its frets where a real one has them. Each is nearer the bridge by the same share, and the twelfth, in gold, is exactly halfway along the string.
- **The Rumor Mill's roof** has two rows of four blocks. One grows by the same amount each time and the other doubles.
- **The round flower bed**: each plant is turned about 137.5 degrees from the one before, which is how a sunflower packs its seeds. Nobody planted the spirals that show in it.
- **The road's spiral** looks the same however close you come to it, and never quite reaches the middle. The glasshouse stands there instead.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says. No two people in a world share a name.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Culture Room | **Ynés** | Ynés Mexía, Mexican American botanist, who made her first collecting trip at 55 | A brown-skinned woman of about sixty, silver hair in a bun, round glasses, a white lab coat over sea green |
| Culture Room, helping | Percy | Percy Julian, chemist | A Black man with short hair, a white coat over gold, headphones round his neck |
| Out and about, or keepers of the other stalls (not settled which) | Sameera | Sameera Moussa, nuclear physicist | Wears a blue headscarf, rust overalls and boots |
| | Sofya | Sofya Kovalevskaya, mathematician | Auburn braid. Uses a light sports wheelchair |
| | Emmett | Emmett Chappelle, biochemist | A bearded Black man with locs and a green shirt |
| | Chien | Chien-Shiung Wu, physicist | Long black hair, a clay red top, a dark skirt |
| | Otis | Otis Boykin, engineer | An old Black man with white hair. Walks with a cane |
| | Marie | Marie Maynard Daly, biochemist | A young Black woman with a round puff of hair and a light blue shirt |
| | Cesar | César Lattes, physicist | A bearded man in a straw hat |
| | Lise | Lise Meitner, physicist | Long fair hair, a green top |
