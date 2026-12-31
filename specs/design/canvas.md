# Canvas: one scene for every screen shape

> **Under review in parts (Dec 22, 24 and 25, 2026).** For stalls that answer on the equation board (`specs/equation-building.md` EQ-22), the board takes the tray's place: CV-05's tray of objects and CV-06's tray widths are replaced by the board along the bottom, and captions become an opening line that stays until Submit and the keeper's short speech bubble (`specs/stalls/w04-bakery.md` BK-63, BK-77). CV-06's row rule (one row under 480 dp tall) and CV-12's corner for the commit button still apply to the board; an equation too long for the board scrolls instead of growing it (EQ-24). CV-05's 56 dp is for cards; written pieces have their own sizes (EQ-23). A lesson (`specs/towns-and-stalls.md` TS-34) covers the whole window, over every layer of §5. The plate, core, stage and scaling rules stand. Dec 25: no screen asks the player to turn the device (`specs/game-flow.md` GF-30), so §6.1's landscape-only question is answered for stalls whose scene is drawn in code, as the Bakery's build v2 is: a phone held upright is laid out as BK-74 says, and a drawn scene simply continues past the plate, so CV-11's bars don't come up. CV-05's and CV-12's "menu and Leave" in the top left corner are now the top bar (GF-20): the chevron left, Learn how in the middle, the menu button right.

Status: **proposal** — Dec 20, 2026 (owner's ask, Dec 20: "The scene should be designed for a tablet and should easily scale properly to my pixel 10 fold"). Applies to every stall scene. Platform-neutral: art sizes are in **world pixels** (the art's own pixel grid) and interface sizes in **dp** (density-independent units; in the web build, CSS pixels). The target devices and worked numbers are in `specs/platform/target-screens.md`.

## 1. Shapes it has to fit
Landscape width ÷ height of the target screens: **2.19** (a folding phone, folded), **1.60**, **1.50** and **1.33** (tablets), **1.04** and **0.96** (a folding phone, unfolded, held either way). From more than twice as wide as tall to just under square, so one fixed frame can't fill them all.

## 2. The scene: a wide plate around a square core
- CV-01: A stall's background is one **plate** of **480 × 232** world pixels, which covers the widest and tallest views on the targets (452 wide on the folded phone, 218 tall on the unfolded one held upright; `specs/platform/target-screens.md`). Retro Diffusion paints up to 512 a side, so a plate is one generation.
- CV-02: Inside the plate, a **core** of **216 × 216** world pixels. Each plate declares where its core sits; it need not be centred.
- CV-03: The core's upper 152 rows are the **stage**: everything the player has to see is there, the keeper, the place where the result shows and anything the result does (for the Bakery: the oven mouth, the peel, the oven ledge). The lower 64 rows are the **tray band**: painted scenery (the front of the table) that the tray may cover.
- CV-04: Everything outside the core is atmosphere. Nothing there is needed to play.

## 3. The tray and the interface: screen space, full size
- CV-05: Everything the player taps to act is drawn in **screen space** so it keeps its real size: the **tray** along the bottom, spanning the safe width of the window (in the Bakery: the sack or egg basket, the measure or measures in play, the board of slots, the commit button; the recipe card and the bowl stay in the scene), the menu and Leave in the top left corner, captions top right. Tap targets follow `specs/mechanics/tier-adventure.md` §3.3 (48 dp; 56 dp for tray pieces). Read-aloud taps on things in the scene (the recipe card, the chalkboard) are the one exception: their hit areas are enlarged to at least 48 dp around the painted object.
- CV-06: **Tray height** T = rows × 56 dp + (rows + 1) × 4 dp + the bottom safe inset. The tray has **one row** when the window is under 480 dp tall (a folded phone) and **two rows** otherwise. A tray of n pieces is n × 56 + (n + 1) × 4 dp wide. The widest Bakery tray is 13 pieces (12 slots and the egg basket, level 3), 784 dp; each stall states its own worst case and checks it against the narrowest one-row window (`specs/platform/target-screens.md`). On one-row windows the commit button moves to the top right corner, under the captions (CV-12).
- CV-07: The tray's ground is the plate's own tray band (the painted table), shown through under a thin frame; the tray's pieces are drawn in the scene's style with their own art made at screen resolution (`world-04/hearthbake/bakery-art.md` §7).
- CV-08: Close-up moments (the glass jug and egg tray in the Bakery's "why" step) appear as a framed panel in screen space over the stage, then go away. They are not painted into the plate.

## 4. How a window shows the scene
Let W × H be the app's window in device pixels after the top system bar and the side insets, and T the tray height in device pixels (dp × the device pixel ratio, read at run time). The bottom inset is counted once, inside T (CV-06), not taken off H.
- CV-09: **s = min(W ÷ 216, (H − T) ÷ 152)**: the core's width and the whole stage always fit, with the stage above the tray.
- CV-10: The view is W ÷ s by H ÷ s world pixels. Horizontally it is centred on the core. Vertically the stage's bottom row sits on the tray's top edge. Then the view slides back inside the plate where it would run off an edge.
- CV-11: Where the view is wider or taller than the plate, bars in the scene's darkest colour fill the rest. On the targets that never happens. It would with a tablet held upright (about 0.63), which the canvas isn't laid out for: there the stall's own spec says what shows (§6).
- CV-12: The scene's content keeps clear of the top 56 dp of the window at the left and right 120 dp, where the menu and captions sit; on one-row windows the right corner's keep-out runs down to 112 dp, for the commit button under the captions. Checked at run time against s. On the targets that is the top 28 rows or fewer (55 rows or fewer for the right corner of the folded phone), and corners 59 world pixels wide or fewer (59 folded, 28 to 31 elsewhere).
- CV-13: Pixels stay crisp: the visible part of the plate (not the whole plate) is enlarged by whole numbers with nearest neighbour to the first whole multiple at or above s, then smoothly reduced to s. At a whole-number s the first step alone is used.

## 5. Layers, back to front
1. The plate (one image).
2. World-pixel sprites behind the table line (the keeper), then in front of it (loaves, dough, steam, flour puffs).
3. Close-up panels (CV-08).
4. The tray and interface (§3).

## 6. Open choices (the owner's)
The canvas is made for landscape, with the unfolded folding phone either way (GF-30). What a stall drawn on it does in an upright window is for that stall's spec to say.

1. The tray along the bottom on every screen, with no left-handed mirror yet? §3.3 puts it on the left edge on tablets and offers a mirror; its target strip along the top becomes the recipe card in the scene.
2. Bars, or a tiled edge, where a plate doesn't fill the view?
3. On one-row windows (the folded phone), the commit button in the top right corner (CV-06)? §3.3 puts "Lock it in" bottom right, in the right thumb's reach; a one-row tray has no room for it there.
