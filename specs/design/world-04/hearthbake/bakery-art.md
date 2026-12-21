# Bakery art brief and round 1 (Retro Diffusion)

Status: **round 1 done, proposal** — Dec 20, 2026. Owner, Dec 20: "The artwork should appear like hand painted artwork that has been digitized for a modern retro-style mobile app. The draft art was only meant for concepting." Budget for round 1: up to $2 (owner). Spent: **$0.30**. Canvas rules: `../../canvas.md`. Look and palette: `../look.md`. Stall design: `bakery.md`.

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
| Hollis | `rd_lite__painterly`, background removed | 96 × 128 | $0.05 | Same style as the plate, so they sit together |

## 3. Prompts (round 1)
**Plate, first try (a1, a2):** Interior of a small working bakery around 1900, seen straight on from behind a long wooden work table that runs across the whole bottom of the picture. Far left: a wooden shop door with a small brass bell, then a six-pane window with a red and cream striped awning outside and two round loaves cooling on the sill, cool daylight slanting across the room. Centre: cream plaster wall above a red brick lower wall, wooden shelves with burlap flour sacks, an empty row of iron hooks, a blank black chalkboard in a wooden frame. Right: a large domed red brick bread oven with an arched mouth glowing orange with embers, a long wooden bread peel leaning against it, split firewood stacked beside it. The work table top is empty and dusted with flour. Warm firelight from the right, cool window light from the left, flour dust floating in the light. Hand-painted look, muted earthy colours: soot brown, red brick, warm timber, cream, brass gold, dark slate.

**Plate, second try (b1, b2):** the same, with the window "looking out onto a sunny street, with the edge of a red and cream striped canvas awning hanging outside above the glass", and the oven "a big brick bread oven built into the wall, with an arched cast-iron door swung open on a glowing bed of orange embers". The first try drew a free-standing dome, closer to a pizza oven than a bread oven of the period.

**Hollis (1, 2):** A head baker from around 1900 standing facing the viewer, shown from the waist up, hands resting together in front: soft round white cotton baker's cap, white cotton apron tied over a pale grey-green work shirt with sleeves rolled above the elbows, forearms dusted with flour, a linen towel with a red stripe over one shoulder, a yellow pencil tucked behind one ear, warm tan skin, short brown hair, a kind but slightly dry expression. On a plain white background.

## 4. Results (`art/round-1/`)
| File | Verdict |
|------|---------|
| `plate-b2.png` | **Pick.** Bread oven built into the wall, door, window, sacks, empty hooks, blank chalkboard, peel, firewood; a big clear table to play on |
| `plate-b1.png` | Close second; oven sits higher and further right |
| `plate-a1.png`, `plate-a2.png` | Free-standing dome ovens (pizza-oven look) |
| `hollis-2.png` | **Pick, with an edit.** The better of the two, but its cap is still a pleated toque (§5.3) |
| `hollis-1.png` | Cap is puffed up like a chef's toque |
| `mock-views.png`, `mock-scene.png` | `plate-b2` with Hollis placed, and the same scene cut to the six target shapes by `../../canvas.md` §4, left to right: 2.19, 1.60, 1.50, 1.33, 1.04, 0.96. The brown band at the bottom of each is where the tray sits |

Core for `plate-b2.png` (CV-02): x 232 to 448, y 8 to 224. Its stage (y 8 to 160) holds Hollis, at x 262 cut at the table's back edge (y 158), and the oven mouth and ledge (about y 80 to 158), where the result plays. The table top and front (y 160 and below) are the tray band, under the tray in play. Every target shape shows the whole stage (`mock-views.png`). The door, the window and its rack, the hooks and the back counter fall outside the core on most shapes; they are scenery (CV-04). The narrowest shapes cut off the left part of the chalkboard, so chalked equalities sit on its right side and are also read out in the caption.

## 5. What's off, and the fix for each
1. **Things painted into the plate that should not be there.** The awning is inside the room, over the window. Loaves sit on the sill rack (which changes in play), a peel leans by the oven (Hollis uses it), a board lies on the work table, and an open sack stands on the back counter (it would compete with the real sack on the tray). Fix: one image edit on `plate-b2` that removes all five and keeps everything else, about $0.12. Loaves and peel then come back as sprites.
2. **The oven fire is burning while baking.** A real bread oven had the fire raked out before the loaves went in. This is already a listed liberty (`bakery.md` §12.9); a glowing ember bed reads better on a small screen.
3. **Hollis's cap** on the pick is still a pleated chef's toque, which `bakery.md` §2 rules out. Fix (required): an edit to a soft, low cotton cap, about $0.12.
4. **Hollis's lighting** is flat front light; in the room the fire is on the right. Fix: an edit to add warm light on the right side, about $0.12, or let the game add a light overlay.
5. **Colours** are close to the World 4 palette but not locked to it. Locking with an input palette can flatten shading; try it on one edit before deciding (`../look.md` §7.6).


## 6. Next round (proposal)
1. Edits on the picks: the plate (item 1 in §5) and Hollis's cap (item 3), about $0.24.
2. Scene sprites in world pixels (`rd_lite__painterly`, $0.05 each): the peel, dough on the peel, the five loaf results (proper, a bit flat, pancake, a bit tight, brick), the three cake results for the egg rounds (proper, crumbly, sunken), steam, a flour puff, and the recipe card on its spike (its fraction is set over it in the numeral face). 13 images, $0.65.
3. Tray art at screen resolution (`rd_lite__painterly`, $0.05 each): the flour sack, the egg basket, the measures (1/2, 1/3, 1/4, 1/8), an egg, the slot, the tray's wood and the commit button. 10 images, $0.50. Made at 160 × 160, above the largest a 56 dp piece is drawn on the targets (143 device pixels on the folded phone, 131 unfolded, 112 on tablets), so it is only ever reduced.

Round 2 comes to $1.39 (edits $0.24, sprites $0.65, tray art $0.50); with round 1 ($0.30) that is $1.69, under the $2 budget.
