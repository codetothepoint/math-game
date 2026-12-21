# Canvas: one scene for tablets and the Pixel Fold

Status: **proposal** — Dec 20, 2026 (owner's ask, Dec 20: "The scene should be designed for a tablet and should easily scale properly to my pixel 10 fold"). Applies to every stall scene. Platform-neutral: sizes are in **world pixels**, the art's own pixel grid; how a platform maps them to its screen is in `specs/platform/`.

## 1. The screens it has to fit
| Screen | Pixels (landscape where it applies) | Shape (width ÷ height) |
|--------|-------------------------------------|------------------------|
| Pixel 10 Pro Fold, folded (outer, 6.4") | 2364 × 1080 | 2.19 |
| Pixel 10 Pro Fold, unfolded (inner, 8"), held wide | 2152 × 2076 | 1.04 |
| Pixel 10 Pro Fold, unfolded, held upright | 2076 × 2152 | 0.96 |
| Tablet, 16:10 (most Android tablets) | e.g. 2560 × 1600 | 1.60 |
| Tablet, 3:2 | e.g. 2400 × 1600 | 1.50 |
| Tablet, 4:3 (iPad) | e.g. 2048 × 1536 | 1.33 |

Fold figures are Google's published specs (outer 1080 × 2364, inner 2076 × 2152). The shapes run from just under square to more than twice as wide as tall, so one fixed frame can't fill them all.

## 2. The scene: a wide plate around a square core
- CV-01: A stall's background is one **plate** of **480 × 232** world pixels: wide enough for the folded Fold (2.22 to 1), tall enough for the unfolded Fold held upright.
- CV-02: Inside the plate, a **core** of **216 × 216** world pixels holds everything the player needs: the keeper, every interactive object, and the place where the result shows (for the Bakery, the oven mouth). Each plate declares where its core sits; it need not be centred.
- CV-03: Interactive objects keep an 8-pixel margin inside the core (an inner 200 × 200), clear of rounded corners and camera cut-outs.
- CV-04: Everything outside the core is atmosphere: the room carries on, and nothing there is needed to play.
- CV-05: Interface chrome (the menu button, Into the bowl, captions) is drawn in screen space inside the platform's safe insets, not painted into the plate.

## 3. How a screen shows it
- CV-06: Scale so the core just fits: **s = shorter screen side ÷ 216**. The view is then screen width ÷ s by screen height ÷ s world pixels, centred on the core and slid back inside the plate where it would run off an edge.
- CV-07: That works for any screen from 0.93 to 2.22 wide-to-tall. Narrower or wider shapes get bars in the scene's darkest colour.
- CV-08: Pixels stay crisp: the plate is first enlarged by whole numbers (nearest neighbour) to the first whole multiple at or above s, then smoothly reduced to s. At a whole-number s the first step alone is used. The art is a digitised painting, so a slight softening from the second step is in keeping with it.

| Screen | s | View (world px) | Shows |
|--------|---|-----------------|-------|
| Fold, folded | 5.00 | 473 × 216 | Nearly the whole plate |
| Fold, unfolded, wide | 9.61 | 224 × 216 | The core and a little more |
| Fold, unfolded, upright | 9.61 | 216 × 224 | The core, a little taller |
| Tablet 16:10 | 7.41 | 346 × 216 | Core plus most of the room |
| Tablet 3:2 | 7.41 | 324 × 216 | Core plus much of the room |
| Tablet 4:3 | 7.11 | 288 × 216 | Core plus some of the room |

## 4. Layers
1. The plate (static background, one image).
2. Props and the keeper as separate sprites at the same world-pixel scale, placed by the stall's data and drawn in front of or behind the plate's table line.
3. Effects (steam, flour puffs, heat shimmer) as small animated sprites.
4. Interface chrome in screen space (CV-05).

## 5. Why these numbers
Retro Diffusion paints at most 512 pixels a side, so a plate comes out of one generation in one piece. 232 is the smallest height that covers the Fold held upright (216 ÷ 0.96 = 224) plus a little room; 480 covers the folded Fold (216 × 2.19 = 473). 216 is the largest square that fits the plate's height with margin.

## 6. Open choices (the owner's)
1. Landscape only on phones and tablets, with the unfolded Fold allowed either way, as above?
2. Bars versus a tiled edge for screens outside 0.93 to 2.22 (§3).
