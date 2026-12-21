# Bakery art brief, rounds 1 and 2 (Retro Diffusion)

Status: **round 2 done, proposal** — Dec 21, 2026. Owner, Dec 20: "The artwork should appear like hand painted artwork that has been digitized for a modern retro-style mobile app. The draft art was only meant for concepting." Budget: up to $2 (owner). Spent: **$0.60** at list price ($0.30 per round), drawn from the Retro Diffusion plan's usage. Canvas rules: `../../canvas.md`. Look and palette: `../look.md`. Stall design: `bakery.md`.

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

Core for `plate-c2.png` (CV-02): x 232 to 448, y 8 to 224. Its stage (y 8 to 160) holds Ada, sprite left edge at x 256, cut at the table's back edge (y 158), and the oven mouth and ledge (about y 80 to 158), where the result plays. The table top and front (y 160 and below) are the tray band, under the tray in play. Every target shape shows the whole stage (`round-2/mock-views.png`). The door, the window and the shelves fall outside the core on most shapes; they are scenery (CV-04). The narrowest shapes cut off the left part of the chalkboard, so chalked equalities sit on its right side and are also read out in the caption. CV-12's top-right keep-out (x 421 to 480, y 8 to 63 on the folded phone) is soot and plain brick above the oven arch. Two scene sprites from §7 sit in the stage: the recipe card on its spike, pinned to the wall left of Ada (about x 234 to 256, y 104 to 134, clear of the chalkboard), and the mixing bowl at the table's back edge in front of Ada, its rim and upper half above y 160 so it shows above the tray. Ada sits 6 pixels right of round 1's place so her floured puff stays clear of the chalkboard's right side, where chalked equalities go.

## 6. What's still open
1. **The oven fire is burning while baking.** A real bread oven had the fire raked out before the loaves went in. A listed liberty (`bakery.md` §12.9); a glowing ember bed reads better on a small screen.
2. **Ada's lighting** is flat front light; in the room the fire is on the right. Fix: a light overlay in the game, or an edit (about $0.12) once an image can be sent to the generator.
3. **Colours** are close to the World 4 palette but not locked to it. Locking with an input palette can flatten shading (`../look.md` §7.6).
4. **Hair and period.** Round puffs read more like the late 20th century than 1900, when a baker would more likely have her hair pinned up or under a wrap at work. Kept as the owner asked; noted for the owner's period-accuracy check.

## 7. Next round (proposal)
1. Scene sprites in world pixels (`rd_lite__painterly`, $0.05 each): the peel, dough on the peel, the five loaf results (proper, a bit flat, pancake, a bit tight, brick), the three cake results for the egg rounds (proper, crumbly, sunken), steam, a flour puff, the recipe card on its spike (its fraction is set over it in the numeral face) the mixing bowl (it animates as scoops tip in) and the cooling rack on the window sill. 15 images, $0.75.
2. Tray art at screen resolution (`rd_lite__painterly`, $0.05 each): the flour sack, the egg basket, the measures (1/2, 1/3, 1/4, 1/8), an egg, and the slot. 8 images, $0.40. They are made at 160 × 160, above the largest a 56 dp piece is drawn on the targets (143 device pixels on the folded phone, 131 unfolded, 112 on tablets), so they are only ever reduced. No tray-wood image: the tray's ground is the plate's own painted table (`../../canvas.md` CV-07). The commit button is interface, not world art (`bakery.md` §3), so it is not in this list.

Round 3 comes to $1.15; with rounds 1 and 2 ($0.60) that is $1.75, under the $2 budget.
