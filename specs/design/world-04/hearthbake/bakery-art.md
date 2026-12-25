# Bakery art brief, rounds 1 to 3 (Retro Diffusion)

> **Look under review (Dec 22, 2026).** After playing build v1 the owner finds this painted look "teetering on the uncanny valley" and wants something "more cartoonish and cute" (`specs/art-direction.md` AD-09). The tray pieces (round 3) are no longer used (`specs/stalls/w04-bakery.md` v2). Dec 24: the owner likes the flat, bright cartoon look of the Bakery mockup, which is now the direction (AD-09). The painted pieces below stay as the record of what the live v1 build uses. No new art is generated until he settles how the final art is made (`specs/art-direction.md` §4).

Status: **round 3 done, proposal** — Dec 21, 2026. Owner, Dec 20: "The artwork should appear like hand painted artwork that has been digitized for a modern retro-style mobile app. The draft art was only meant for concepting." Budget: up to $2 (owner). Spent: **$1.85** at list price ($0.30, $0.30 and $1.25 by round), drawn from the Retro Diffusion plan's usage. Canvas rules: `../../canvas.md`. Look and palette: `../look.md`. Stall design: `bakery.md`.

World 4 is assumed to be a river valley around 1900 (`../look.md` §7.1, still the owner's open choice).

## 1. Brief
- **Look:** a hand-painted scene, digitised: visible brushwork, soft edges, little or no outlining, chunky enough to read as a retro game on a phone.
- **Setting:** a working bakery around 1900. No magic, nothing anachronistic in view.
- **Colour:** the World 4 and Hearthbake palette as the target (`../look.md`), not as a hard limit for now. Cool daylight from a window on the left, warm fire on the right (the Hearthbake interior rule).
- **Pieces:** a background plate with no characters and no loose props; the keeper and anything that changes in play as separate world-pixel sprites, and everything the player taps to act on the tray in screen space (`../../canvas.md` CV-05 to CV-07); the recipe card and the bowl stay painted in the scene, the card with an enlarged read-aloud hit area. The chalkboard is blank: equalities are chalked by the game, not painted.

## 2. Style and why
| Piece | Style | Size | Cost each | Why |
|-------|-------|------|-----------|-----|
| Background plate | `rd_lite__painterly` | 480 × 232 | $0.05 | Painterly is the brush-like style with minimal outlines. Lite is the cheapest; it held up on a busy room, so Core ($0.10) wasn't needed |
| Ada | `rd_lite__painterly`, background removed | 96 × 128 | $0.05 | Same style as the plate, so they sit together |

## 3. Prompts (round 1)
**Plate, first try (a1, a2):** Interior of a small working bakery around 1900, seen straight on from behind a long wooden work table that runs across the whole bottom of the picture. Far left: a wooden shop door with a small brass bell, then a six-pane window with a red and cream striped awning outside and two round loaves cooling on the sill, cool daylight slanting across the room. Centre: cream plaster wall above a red brick lower wall, wooden shelves with burlap flour sacks, an empty row of iron hooks, a blank black chalkboard in a wooden frame. Right: a large domed red brick bread oven with an arched mouth glowing orange with embers, a long wooden bread peel leaning against it, split firewood stacked beside it. The work table top is empty and dusted with flour. Warm firelight from the right, cool window light from the left, flour dust floating in the light. Hand-painted look, muted earthy colours: soot brown, red brick, warm timber, cream, brass gold, dark slate.

**Plate, second try (b1, b2):** the same, with the window "looking out onto a sunny street, with the edge of a red and cream striped canvas awning hanging outside above the glass", and the oven "a big brick bread oven built into the wall, with an arched cast-iron door swung open on a glowing bed of orange embers". The first try drew a free-standing dome, closer to a pizza oven than a bread oven of the period.

**Keeper, then named Hollis (1, 2):** A head baker from around 1900 standing facing the viewer, shown from the waist up, hands resting together in front: soft round white cotton baker's cap, white cotton apron tied over a pale grey-green work shirt with sleeves rolled above the elbows, forearms dusted with flour, a linen towel with a red stripe over one shoulder, a yellow pencil tucked behind one ear, warm tan skin, short brown hair, a kind but slightly dry expression. On a plain white background.

## 4. Results (`art/round-1/`)
| File | Verdict |
|------|---------|
| `plate-b2.png` | Round 1 pick, replaced by `round-2/plate-c2.png`. Bread oven built into the wall, door, window, sacks, empty hooks, blank chalkboard, peel, firewood; a big clear table to play on |
| `plate-b1.png` | Close second; oven sits higher and further right |
| `plate-a1.png`, `plate-a2.png` | Free-standing dome ovens (pizza-oven look) |
| `hollis-2.png` | Was the pick; replaced by Ada in round 2. Its cap was a pleated toque |
| `hollis-1.png` | Cap is puffed up like a chef's toque |
| `mock-views.png`, `mock-scene.png` | `plate-b2` with the round-1 keeper placed, and the same scene cut to the six target shapes by `../../canvas.md` §4, left to right: 2.19, 1.60, 1.50, 1.33, 1.04, 0.96. The brown band at the bottom of each is where the tray sits |

## 5. Round 2 (`art/round-2/`)
Owner, Dec 21: "I'm fine with how the artwork it turning out, but please correct the issues you pointed out in the bakery (like the awning on the inside). Let's also make Hollis a Black woman and change the name to Ada. She needs two puffs in her hair with flower dusting one of the puffs." And of the pencil: "Do we really need that there?" (dropped).

The fixes were planned as image edits ($0.12 each) on the round-1 picks. This session can't send an image to the generator, so the plate was painted again from text with the round-1 issues written out of the prompt, and Ada is a new sprite. Same style and sizes as round 1.

**Plate (c1, c2):** Interior of a small working bakery around 1900, seen straight on from behind a long wooden work table that runs across the whole bottom of the picture. Far left: a wooden shop door with a small brass bell, then a plain six-pane window looking out onto a sunny street, its wooden sill bare. Centre: cream plaster wall above a red brick lower wall, wooden shelves with closed burlap flour sacks, an empty row of iron hooks, a blank black chalkboard in a wooden frame. Right: a big brick bread oven built into the wall, with an arched cast-iron door swung open on a glowing bed of orange embers, a plain brick ledge in front of the oven mouth, split firewood stacked in a low pile beside it. The work table top is bare, only dusted with flour. Warm firelight from the right, cool window light from the left, flour dust floating in the light. Hand-painted look, muted earthy colours: soot brown, red brick, warm timber, cream, brass gold, dark slate.

**Ada (1 to 4):** A Black woman, the head baker of a small bakery around 1900, standing facing the viewer, shown from the waist up, hands resting together in front. Dark brown skin, a warm confident half smile. Her hair is in two round puffs high on her head, the left puff dusted white with flour. White cotton apron tied over a long-sleeved pale grey-green work blouse with the sleeves rolled above the elbows, forearms dusted with flour, a linen towel with a red stripe over one shoulder. On a plain white background.

| File | Verdict |
|------|---------|
| `plate-c2.png` | **Pick.** No awning indoors, bare sill, no peel, no loose sack, bare table; bread oven in the wall with a ledge in front of the mouth; door, window, sacks on shelves, empty hooks, blank chalkboard, firewood |
| `plate-c1.png` | Loaves on a back shelf (they change in play) and a smaller table |
| `ada-1.png` | **Pick.** Clearest flour on the left puff; towel and floury forearms read well |
| `ada-4.png` | Close second |
| `ada-2.png`, `ada-3.png` | Flour on the puff is faint or missing |
| `mock-scene.png`, `mock-views.png` | `plate-c2` with `ada-1` placed, and the scene cut to the six target shapes by `../../canvas.md` §4, left to right: 2.19, 1.60, 1.50, 1.33, 1.04, 0.96. The brown band at the bottom of each is where the tray sits |

Core for `plate-c2.png` (CV-02): x 232 to 448, y 8 to 224. Its stage (y 8 to 160) holds Ada, sprite left edge at x 256, cut at the table's back edge (y 158), and the oven mouth and ledge (about y 80 to 158), where the result plays. The table top and front (y 160 and below) are the tray band, under the tray in play. Every target shape shows the whole stage (`round-2/mock-views.png`). The door, the window and the shelves fall outside the core on most shapes; they are scenery (CV-04). The narrowest shapes cut off the left part of the chalkboard, so chalked equalities sit on its right side and are also read out in the caption. CV-12's top-right keep-out (x 421 to 480, y 8 to 63 on the folded phone) is soot and plain brick above the oven arch. Two scene sprites from §7 sit in the stage: the recipe card on its spike, standing on the table's back edge left of Ada (x 233 to 255, y 123 to 157, clear of the chalkboard), and the mixing bowl at the table's back edge in front of Ada, its rim and upper half above y 160 so it shows above the tray. Ada sits 6 pixels right of round 1's place so her floured puff stays clear of the chalkboard's right side, where chalked equalities go.

## 6. What's still open
1. **The oven fire is burning while baking.** A real bread oven had the fire raked out before the loaves went in. A listed liberty (`bakery.md` §12.9); a glowing ember bed reads better on a small screen.
2. **Ada's lighting** is flat front light; in the room the fire is on the right. Fix: a light overlay in the game, or an edit (about $0.12) once an image can be sent to the generator.
3. **Colours** are close to the World 4 palette but not locked to it. Locking with an input palette can flatten shading (`../look.md` §7.6).
4. **Hair and period.** Round puffs read more like the late 20th century than 1900, when a baker would more likely have her hair pinned up or under a wrap at work. Kept as the owner asked; noted for the owner's period-accuracy check.

## 7. Round 3 (`art/round-3/`)
Owner, Dec 21: "I actually really like how the bakery turned out. For Ada, I prefer the version on the left. Please proceed with the next round of artwork." Ada stays `round-2/ada-1.png`.

All `rd_lite__painterly`, one image per prompt at $0.05 (25 images with the two cake retries, $1.25), background removed except the slot. Every prompt ends "On a plain white background." (steam and the flour puff: "On a plain dark green background.", so the white survives background removal).

| File | Size | Prompt (subject) |
|------|------|------------------|
| `peel.png` | 96 × 32 | A long flat wooden baker's bread peel lying horizontally, the wide flat paddle on the right, the long thin round handle reaching to the left, worn pale timber dusted with flour, seen from the side |
| `dough.png` | 48 × 32 | A soft round ball of pale raw bread dough dusted with flour, slightly flattened at its base, seen from the front |
| `loaf-proper.png` | 48 × 32 | A round crusty loaf of bread, well risen, golden brown domed crust with a deep cross-shaped score on top, a light dusting of flour |
| `loaf-flat.png` | 48 × 32 | A round loaf of bread that rose too little: low, wide and slightly slumped, pale golden crust spreading out at the base |
| `loaf-pancake.png` | 48 × 32 | A pale flat sheet of baked bread dough that spread out wide and thin like a big pancake, barely risen |
| `loaf-tight.png` | 48 × 32 | A small round loaf of bread with a deep crack split open across its top, it rose too little, firm dark golden crust |
| `loaf-brick.png` | 48 × 32 | A small, very dense, dark brown loaf of bread shaped like a brick, squat and hard with sharp corners, an almost burnt dark crust |
| `cake-proper.png` | 48 × 32 | A round golden sponge cake, evenly risen with a gently domed top, light brown crust, plain with no icing |
| `cake-crumbly.png` | 48 × 32 | A round sponge cake that came out dry and crumbly: pale, cracked across the top, broken edges with crumbs falling off |
| `cake-sunken.png` | 48 × 32 | A single round sponge cake seen straight from the side, its flat top sagging down into a shallow slump in the middle so the two side edges stand higher than the centre, damp dark golden crust, a solid cake with no hole and no ring shape (third try: `cake-sunken-1.png` read as a cake with a slice cut out, `cake-sunken-2.png` as a ring cake) |
| `steam.png` | 32 × 48 | A soft curling wisp of white steam rising upward, thin and wavy at the bottom, spreading wider and fading at the top |
| `flour-puff.png` | 32 × 32 | A small soft round cloud of white flour dust puffing outward, wispy at the edges |
| `recipe-card.png` | 32 × 40 | A small plain cream paper recipe card stuck on a thin upright iron spike with a round iron base, completely blank |
| `bowl.png` | 56 × 40 | A large brown glazed earthenware mixing crock, opaque and plain, a single cream band just below the rim, a wooden spoon resting in it (the band was painted out by hand afterwards, because R-04 gives the bowl no marks; the spoon's clipped tip was trimmed) |
| `cooling-rack.png` | 64 × 32 | A small empty iron wire cooling rack for bread, low and rectangular with short legs |
| `tray-sack.png` | 160 × 160 | An open burlap flour sack with its top rolled down, heaped with soft white flour |
| `tray-egg-basket.png` | 160 × 160 | A deep woven wicker egg basket with a tall arched handle, a linen cloth tucked over the top hiding what is inside |
| `tray-cup-half.png`, `tray-cup-third.png`, `tray-cup-quarter.png` | 160 × 160 | A large, medium-sized and small old dented tin measuring cup with a riveted side handle, plain with no markings (filling about 85%, 70% and 55% of the canvas) |
| `tray-scoop-eighth.png` | 160 × 160 | A small brass measuring scoop with a short straight handle, round deep bowl, plain with no markings |
| `tray-egg.png` | 160 × 160 | A single brown hen's egg standing upright |
| `tray-slot.png` | 160 × 160 | Seen from straight above: an empty shallow square hollow carved into a pale floury wooden board (no background removal) |

Clean-ups by hand, no spend: green fringe left by background removal on `steam.png` and `flour-puff.png` turned neutral grey or cleared; white flecks inside `cooling-rack.png`'s wire cleared.

Verdict: all usable as first art. Measures carry no fractions; the game sets the stamped fraction over each in the numeral face. The three tin cups came out alike in shape, so their sizes on the tray come from the game's scale, not the art. `sheet-scene.png` and `sheet-tray.png` show every piece on the table's timber colour.

Mock-ups: `mock-scene.png` (the plate with Ada, the card on its spike, the bowl at the table's back edge, a proper loaf with steam on the oven ledge) and `mock-views.png` (the six target shapes, as in round 2). `mock-play-folded.png` is the folded Fold at half resolution in play: a level-2 round (3/4 cup with the 1/8) with the one-row tray of sack, scoop and 10 slots, 6 filled, over the plate's own table; Leave top left; the recipe caption and the commit button top right, inside CV-12's 120 dp corner (`../../canvas.md` CV-06, CV-12). The card shows the stacked fraction set by the game. On the folded phone its numerals are only about 10 dp tall, so on one-row windows the caption carries the amount in full and the card is a picture of it. The interface is drawn plainly; its tokens are open.

## 8. Next (proposal, not started)
- Hand the pieces to the build: load the plate, Ada and the sprites in the PWA harness for one playable round.
- Still open from §6: Ada's lighting, palette lock, the hair-and-period note.
- No more spend is planned; $0.15 of the $2 is left.
