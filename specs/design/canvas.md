# Canvas: one scene for every screen shape

Status: **proposal** — Dec 20, 2026 (owner's ask, Dec 20: "The scene should be designed for a tablet and should easily scale properly to my pixel 10 fold"). Applies to every stall scene. Platform-neutral: sizes are in **world pixels** (the art's own pixel grid) and **dp** (density-independent units, 160 to the inch). The devices these shapes come from, with their pixel sizes and densities, are in `specs/platform/target-screens.md`.

## 1. Shapes it has to fit
Landscape width ÷ height, from the targets in `specs/platform/target-screens.md`: **2.19** (a folding phone, folded), **1.60**, **1.50** and **1.33** (tablets), **1.04** and **0.96** (a folding phone, unfolded, held either way). From more than twice as wide as tall to just under square, so one fixed frame can't fill them all.

## 2. The scene: a wide plate around a square core
- CV-01: A stall's background is one **plate** of **480 × 232** world pixels. 480 covers the widest target (216 × 2.19 = 473); 232 covers the unfolded fold held upright (216 ÷ 0.96 = 224).
- CV-02: Inside the plate, a **core** of **216 × 216** world pixels is always on screen. Each plate declares where its core sits; it need not be centred.
- CV-03: The core has two parts. The **stage** is its upper 152 rows: everything the player has to see sits there, the keeper and the place where the result shows (for the Bakery, the oven mouth and the table top), clear of the top 28 rows at each side corner (28 rows is at least 55 dp on every target, room for a 48 dp button) where the interface sits (CV-05). The **tray band** is its lower 64 rows: painted scenery (for the Bakery, the front of the table) that the tray covers in play.
- CV-04: Everything outside the core is atmosphere. Nothing there is needed to play, and nothing the player taps is painted into the plate.

## 3. Interactive pieces and interface: screen space, at full size
- CV-05: Everything the player touches is drawn in **screen space**, not in world pixels, so it keeps its real size on every screen: the **tray** along the bottom (in the Bakery, the sack, the measure in play and the board of slots), the menu and Leave in the top left corner, captions top right, and the commit button bottom right. Tap targets follow `specs/mechanics/tier-adventure.md` §3.3 (48 dp, 56 dp for tray pieces) and sit inside the platform's safe insets (the gesture bar, rounded corners, cut-outs).
- CV-06: The tray is drawn in the scene's style (wood, flour, the stall's materials) so it reads as part of the room, at screen resolution. Its height is at most the tray band's height on screen, which is at least 64 × s world pixels converted to dp (at least 125 dp on the targets in the platform file; a two-row board of 56 dp pieces needs about 120 dp).
- CV-07: Things that only show, like loaves on the window rack, the dough on the peel, or the keeper, are world-pixel sprites placed on the plate (§5).

## 4. How a screen shows the scene
- CV-08: Scale so the core just fits: **s = shorter screen side ÷ 216**. The view is screen width ÷ s by screen height ÷ s world pixels, centred on the core and slid back inside the plate where it would run off an edge.
- CV-09: That covers any landscape shape from 0.93 to 2.22. Shapes outside that range get bars in the scene's darkest colour. A tablet held upright (about 0.63) is outside it; that conflicts with `specs/mechanics/tier-adventure.md` §3.3 ("landscape or portrait on tablets"), an open choice (§7).
- CV-10: Pixels stay crisp: the visible part of the plate (not the whole plate) is enlarged by whole numbers with nearest neighbour to the first whole multiple at or above s, then smoothly reduced to s. At a whole-number s the first step alone is used. A slight softening from the second step suits a digitised painting.

| Shape | s (on the target in the platform file) | View (world px) |
|-------|-----------------------------------------|-----------------|
| 2.19 | 5.00 | 473 × 216 |
| 1.60 | 7.41 | 346 × 216 |
| 1.50 | 7.41 | 324 × 216 |
| 1.33 | 7.11 | 288 × 216 |
| 1.04 | 9.61 | 224 × 216 |
| 0.96 | 9.61 | 216 × 224 |

## 5. Layers, back to front
1. The plate (one image).
2. World-pixel sprites behind the table line (the keeper), then in front of it (loaves, dough, steam, flour puffs).
3. The tray and interface in screen space (§3).

## 6. Why these numbers
Retro Diffusion paints at most 512 pixels a side, so a plate comes out of one generation. 216 is the largest square that fits the plate's height with a little to spare for the upright fold.

## 7. Open choices (the owner's)
1. Landscape only on phones and tablets (unfolded fold either way), replacing tier-adventure §3.3's "landscape or portrait on tablets"? Supporting tablets held upright would need a second, taller plate per stall.
2. Bars, or a tiled edge, for shapes outside 0.93 to 2.22?
