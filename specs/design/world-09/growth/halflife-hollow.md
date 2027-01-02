# Halflife Hollow: the look, the layout and the people (paper design)

Status: **design accepted as a whole (owner, Dec 27, 2026)**, as `../look.md` says. It is the first town of World 9 and is built, with all eight of its stalls to play: the Culture Room (`specs/build-plan.md` W7) and the other seven (W10, `specs/stalls/w09-hollow-shops.md`). What the picture doesn't show, or shows otherwise than this text, is marked **(proposal)**: how much more land there is, the walk along the rim, the way across, the cable car's stop, the backs of the buildings, and who keeps what. The owner chose the lab as the first town and game of World 9 to draw ("Run a lab", Dec 26). The folder has the town's id, `growth`.

Pictures, in `reference/`: `town.png` (the town from its usual view), `culture-room-round.png`, `culture-room-results.png` and `culture-room-equation.png` (its first stall, `specs/stalls/w09-culture-room.md`). They are drawn with the game's own model kit and AST-3R. `town.png` is the drawing he accepted, from before the town was built on more land (§3).

It follows `specs/art-direction.md`, `specs/towns-and-stalls.md` §3.3 and `../look.md`.

## 1. What it is
The lab town. It lies on a road that winds down into a sheltered hollow, and it grows what the rest of the world is mended with. Everything in it grows or fades by the same share each time: a culture, hot glass, savings, a rumor, the carbon in an old beam, the frets of a guitar.

Eight stalls: Fine Print, Savings Office, Culture Room, Timber Lab, Rumor Mill, Seed Bank, Glass Studio and Luthier (`specs/worlds/world-09.yaml`).

## 2. How it looks
Old stone with new glass in it. The Culture Room has an arcade several hundred years old, with clear glass set into its arches and lab benches behind. The glasshouse in the middle has half its panes back, the new ones in gold frames. The ground is green, because the Hollow's channel runs again. Walls of layered rock hold the road up on the way down, the same layers as everywhere in Equilibria.

Each building has one true thing about its trade built into it:

| Stall | What it has |
|-------|-------------|
| Culture Room | Five round dishes along the edge of its roof (§4), and a cabinet for its cultures in the first arch of its arcade (§3.1) |
| Timber Lab | A slice of an old trunk in its gable, beams stacked outside, and an open bay for trying out floors (§3.1) |
| Luthier | A guitar neck as tall as the shop |
| Fine Print | A bill that hangs from the roof down to the street, with the small print at the end |
| Savings Office | A little bank with four columns |
| Rumor Mill | On its roof, two rows of blocks (§4) |
| Seed Bank | A steel vault door, in a mound of rock with grass on it |
| Glass Studio | Small, of brick, with a tall chimney that has a puff of smoke over it, and one big window with the round kiln glowing in it. Beside it a row of stones with finished pieces on them (§4) |

**From behind (proposal)** (AD-10). Every building has windows and a plain back door, a pipe or a bin, new stone in gold where the wall was mended, and its name again. The Luthier has boards drying, and the Seed Bank a low stone front let into its mound. The Glass Studio stands close to the wall behind it, so its name there is up in its gable.

## 3. Where things stand
One unit is a little over a metre. x runs east, z runs south, and (0, 0) is the middle of the Hollow, where its road would end if it ever did. The usual view looks north.

**The road** is the town's shape: a spiral that closes in by the same share for every bit of turning. Number the places along it from 0. Each next place is 75 degrees further round, and a little nearer the middle, by the same share each time. Place 0 is 32 from the middle, and **four places further along is always half as far**: 32, then 16, then 8. It is 3.5 wide at the top and 2.4 at the bottom, with an edging that no other way has (TS-50). It starts on the rim at place -1.1, in the north-west, and is down at 7.2. From there it goes on in the same curve as a path, level and narrower, round behind the glasshouse. Only its two ends leave the spiral, each in one bend: the first yards, before place -0.95, come straight out of the end of the cable car's platform, and the last, after 9.7, turn in to the glasshouse's doorstep.

| Stall | Place along the road | Side of the road | Its front (x, z) |
|-------|----------------------|------------------|------------------|
| Luthier | 0 | Inner | (-24.4, 14.1) |
| Fine Print | 0.72 | Inner | (-2.5, 24.0) |
| Savings Office | 2 | Outer | (27.2, 0.0) |
| Culture Room | 3 | Outer, on a terrace with a ramp up to it | (6.8, -25.5) |
| Timber Lab | 4 | Outer | (-18.0, -10.4) |
| Rumor Mill | 5.1 | Inner | (-6.5, 8.5) |
| Seed Bank | 6 | Inner | (5.3, 7.7) |
| Glass Studio | 7 | Outer | (11.9, -3.2) |

Place 1 has seed beds instead of a stall, and the round flower bed across the road. Every path of the town (TS-03) lies along the one road. Every front is turned at least partly toward the usual view (TS-52), and nothing tall stands right in front of one.

**More land than in the picture (proposal).** The drawing has place 0 at 26. At that size the Rumor Mill and the Seed Bank touch the glasshouse, and Fine Print stands on the edge of a wall. With 32 there are at least 2.5 between any two buildings (TS-45). By the road, two neighbouring stalls are never more than about ten seconds apart.

- **The way down is the ramp.** From the rim to the floor is 4.7, by the same amount for every place, so the road is nearly level at the top and steepest at the bottom: 1 in 15 along its middle, and never more than 1 in 12 for wheels on its inner side. There is no step anywhere, and a level way from the road to each door (TS-43).
- **Every way meets what it leads to** (owner, Dec 27: "the roads do need to be redrawn in the town so the lines connect properly"). Ways are drawn as TS-56 says. The Rumor Mill and the Seed Bank stand too near the road for a curve, and the Culture Room's ramp is short, so those three run straight. Where a way opens into the road, the road's edging is open too and runs out to a point on either side, so the line along the way goes on as the line along the road. A doorstep lies on top of the way to it.
- **The walls** between one turn and the next are a spiral too, one long wall of layered rock. Where people pass along the top of one it has a low stone curb.
- **The Culture Room's terrace** is 1.75 below the rim. At its east end that is level with the green, so it runs out into it; at the door it is only 0.13 above the road. The ramp there is 3.8 wide and rises about 1 in 20.
- **The walk along the rim (proposal).** A second way to the terrace, for whoever has come by cable car: from the road's first yards down along the wall to the terrace's west end, 2.6 wide and about 1 in 13. The way to it leaves the road at place -0.87, a few yards from the cable car, level on the rim, and turns in one bend to where the walk goes down, between the wall and the curb. By the road it takes a little over half a minute from the cable car to the Culture Room, and by the walk less than half as long.
- **The way across (proposal).** Between the Rumor Mill and the Glass Studio, behind the Seed Bank, from place 5.65 to 6.6, between the curb and the Seed Bank's back door. The land there falls as the road does, so the way needs no ramp of its own: it keeps at least 6 from the middle, where that comes to 1 in 12.
- **The glasshouse** is 8 across, its middle at (-0.2, -2.5), a little north of the town's, which leaves room at its door. Its door faces south.
- **The channel** comes in from a spring on a mesa in the north-east, on arches, two of its bays in new stone. It ends over the green at place 2.6 and drops into a round basin beside the road, near the Culture Room. The water leaves the channel's end the way it was going, as wide as it ran there, in one smooth curve, and the basin lies straight ahead of it (owner, Dec 27: "so the water fall lines up properly"); on the map the end of every running channel does the same. It gets lower toward the Hollow, and on the rim most of it is too low to go under. One bay there is high enough for anyone, on level ground, so that the channel cuts nobody's way round the rim.
- **The cable car (proposal)** stops at the rim in the north-west, where the road starts. It hangs over a slot in the ground, so that its floor, the platform and the road are all level, and a gold plate joins the first two. AST-3R rolls straight out onto the platform and turns to look down the road. The line runs on both ways, over two masts each, past the edge of the picture, wherever the view is moved. A board there says "Halflife Hollow" on both sides.
- **Around it** (TS-46): sand, low mesas, balancing rocks, a dry river bed in the south and a few olive trees. Most of the green is inside the Hollow, thickest by the glasshouse. People can go over the rim and all the way round it, as far as 43 from the middle.

**The view** goes down and up with AST-3R. Moved by hand (TS-54) it goes over the Hollow as if it had no walls, so it never jumps where one is passed over. With AST-3R at the Culture Room's door, the whole roof shows, on a phone held sideways too (a window 400 high). Whatever ground can be seen past a building is ground: a tap there sends AST-3R there, and only what is drawn counts as the building.

### 3.1 The small games
What each is, is in `specs/games/w09-growth.md`. The owner, Dec 27, on where these go: "As long as these are well placed and in the context of the actual surroundings, I love all of these!" So each is part of something the Hollow has anyway. The places are proposals.

| Game | Where (x, z) | What it belongs to |
|------|--------------|--------------------|
| Amoeba dish | in the Culture Room's front wall, in the first arch of the arcade, (2.5, -25.7); AST-3R stops in front of it, toward the view | The Culture Room's own cabinet. It is let into the wall under the arch, which stands a little forward over it: cream enamel with a teal rim round a big round window, a soft lamp inside, a wire shelf with the dish on it at a height anyone can reach, a steel handle, a dial, and the slats of its cooler at the foot. Beside it, on the terrace, is a small steel trolley with a dropper, a slate and two flasks |
| Ring the bell | in a bay against the Timber Lab's west wall, (-22.1, -9.3); AST-3R stops in front of it, on the grass | The Timber Lab's open bay, where it tries out its floors: a lean-to with a shingled roof that falls from the shop to its outer post, open in front and at the side. On its maple floor, with a court's lines, are a post with a scale of two meters, a tennis ball in an arm on it, and a little bell on a stand. More floors lean on the back wall, and a clipboard hangs there. Nothing tall grows in front of it |
| Doubling pond | the pond, (-9.9, -20) | The pond (§4) |
| The almost frog | the grass from (-3.6, -19.8) to the pond's east end | The pond. Its lily pad floats at that end |
| Echo mouse | the foot of the rock at (-3, -12.3) | The long wall behind the glasshouse. It is hollow and high there, which is where an echo comes from |
| Folding paper | (1.8, 24.4) | Fine Print, on a small table to the right of its door |
| Glowing mushrooms | (22.2, -21.8) | The shade of the channel's last arches, near the basin, where the ground is damp |
| The fish story | the channel's basin, (16.4, -18.3). The fish comes up in front of where the water lands, toward the view; people stand round the edge, on the grass and the near side of the road | The basin. Nothing was added to the town but the fish |
| Share the water | the lawn under the rim, east of the basin, (24.5, -17.1); AST-3R stops in front of it, toward the view | The channel. A pipe mended with gold brings some of its water out of the rock to a small hillside of three terraces, edged in stone, 3.9 wide and as high as AST-3R. It has six wooden gates and a bed of flowers for each garden at its foot. No tree stands right in front of it: one cypress went for it. The caps of the glowing mushrooms have fewer corners now, which can't be seen, and so the games together stay within TG-16 |

## 4. What is hidden in it (AD-12)
The town never says any of this.
- **The dishes over the Culture Room** have 1, 2, 4, 8 and 16 colonies.
- **The pond** by the Timber Lab is exactly half covered in weed that doubles every day. So tomorrow it is full, and the day before yesterday there was hardly any to see: an eighth of it. A tap on it brings tomorrow (`specs/games/w09-growth.md` §3).
- **The flat stones** in the grass beside the pond are each half as far from its lily pad as the one before.
- **The seed beds** by the road have 1, 2, 4 and 8 sprouts.
- **The guitar neck** has its frets where a real one has them. Each is nearer the bridge by the same share, and the twelfth, in gold, is exactly halfway along the string, which ends at the neck's foot.
- **The Rumor Mill's roof** has two rows of four blocks. One grows by the same amount each time (1, 2, 3, 4) and the other doubles (1, 2, 4, 8).
- **The Glass Studio's pieces** stand in the order they came out of the kiln, the first one still glowing. Each stone is as far above the lowest there could be as 3/4 of the one before, which is how glass cools on its own in the game.
- **Fine Print's bill** has each line shorter, and closer to the next, by the same share.
- **The round flower bed**: each plant is turned about 137.5 degrees from the one before, which is how a sunflower packs its seeds. Nobody planted the spirals that show in it.
- **The road's spiral** looks the same however close you come to it, and never quite reaches the middle. It comes as far as the glasshouse's door.

## 5. Who is here
Named as TS-42 says, cast as AD-08 says. No two people in a world share a name.

| Where | Name | Named after | Notes |
|-------|------|-------------|-------|
| Culture Room | **Ynés** | Ynés Mexía, Mexican American botanist, who made her first collecting trip at 55 | A brown-skinned woman of about sixty, silver hair in a bun, round glasses, a white lab coat over sea green |
| Luthier **(proposal)** | Marie | Marie Maynard Daly, biochemist | A young Black woman with a round puff of hair and a light blue shirt |
| Fine Print **(proposal)** | Cesar | César Lattes, physicist | A bearded man in a straw hat |
| Savings Office **(proposal)** | Sameera | Sameera Moussa, nuclear physicist | Wears a blue headscarf, rust overalls and boots |
| Timber Lab **(proposal)** | Emmett | Emmett Chappelle, biochemist | A bearded Black man with locs and a green shirt |
| Rumor Mill **(proposal)** | Otis | Otis Boykin, engineer | An old Black man with white hair. Walks with a cane |
| Seed Bank **(proposal)** | Chien | Chien-Shiung Wu, physicist | Long black hair over her shoulders, her neck seen between it, a clay red top, a dark skirt |
| Glass Studio **(proposal)** | Griffith | Alan Arnold Griffith, engineer, who worked out in 1920, on glass, why things break where they have the tiniest of cracks ([Wikipedia](https://en.wikipedia.org/wiki/Alan_Arnold_Griffith)) | A big, cheerful brown-skinned man with a full beard and his hair in a knot on top, goggles pushed up, sleeves rolled, a leather apron over rust, boots |
| Out and about | Percy | Percy Julian, chemist | Works with Ynés, and takes samples at the pond, the basin, the seed beds and the glasshouse. A Black man with short hair, a white coat over gold, headphones round his neck |
| | Sofya | Sofya Kovalevskaya, mathematician | Auburn braid. Uses a light sports wheelchair, and trains on the road, from the rim to the glasshouse and up again |
| | Jagadish **(proposal)** | Jagadish Chandra Bose, physicist and botanist, who built an instrument that shows plants growing | An older Bengali man with a grey beard, glasses and a brown coat. Goes from the sunflowers to the seed beds to the pond to the glasshouse, and looks for a long time |
| | Lise **(proposal)** | Lise Meitner, physicist | Long fair hair, a green top. Lives here, and is one of Fine Print's customers |
| | Wangari **(proposal)** | Wangari Maathai, biologist, who had tens of millions of trees planted | A Kenyan woman, hair in a bun, a gold top and a green skirt. Looks in at every stall |
| | Kiyoshi **(proposal)** | Kiyosi Itô, mathematician of how chance adds up over time | A Japanese boy in a blue shirt, never long in one place |
