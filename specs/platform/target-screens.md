# Target screens

> **Under review in part (Dec 22, 2026).** The tray widths here ("the widest one-row Bakery tray is 784 dp") describe Bakery build v1. Build v2 replaces the tray with the equation board (`specs/equation-building.md` EQ-22 to EQ-24, `specs/stalls/w04-bakery.md` BK-76); the window and scale figures stand.

Status: **proposal** — Dec 20, 2026. The devices the scene canvas (`specs/design/canvas.md`) is checked against. The owner's own device is a Pixel 10 Pro Fold. Platform detail lives here so the design specs stay platform-neutral (constitution §11).

Which comes first is GF-30's rule (`specs/game-flow.md`): design for a wide window on a bigger screen (the open Fold held wide, a tablet held sideways), then the folded phone held sideways, then every upright one.

## Devices
| Device | Pixels (landscape where it applies) | Shape | Physical density |
|--------|-------------------------------------|-------|------------------|
| Pixel 10 Pro Fold, folded (outer, 6.4") | 2364 × 1080 | 2.19 | 408 ppi |
| Pixel 10 Pro Fold, unfolded (inner, 8"), held wide | 2152 × 2076 | 1.04 | 373 ppi |
| Pixel 10 Pro Fold, unfolded, held upright | 2076 × 2152 | 0.96 | 373 ppi |
| Tablet 16:10, typical | 2560 × 1600 | 1.60 | about 2 px per dp |
| Tablet 3:2, typical | 2400 × 1600 | 1.50 | about 2 px per dp |
| Tablet 4:3 (iPad), typical | 2048 × 1536 | 1.33 | 2 px per dp (264 ppi) |

The Fold's figures are Google's published specs (outer 1080 × 2364 at 408 ppi; inner 2076 × 2152 at 373 ppi). The tablet rows are typical examples, not exact models.

## How dp is measured
In the web build a dp is a CSS pixel: device pixels per dp is the browser's device pixel ratio, read at run time. It follows the system's display-size setting, so it can differ from physical ppi ÷ 160. The worked numbers below assume ppi ÷ 160 for the Fold (2.55 folded, 2.33 unfolded) and 2.0 for tablets, a 24 dp status bar at the top (taken off the window height) and a 24 dp gesture inset at the bottom (counted once, inside the tray height); the app recomputes all of it at run time (`canvas.md` CV-09).

## Worked numbers (`canvas.md` §3, §4)
| Screen | Window height | Tray rows | Tray height | s | View (world px) | View rows above the tray |
|--------|---------------|-----------|-------------|---|-----------------|---------------------------|
| Fold, folded | 400 dp | 1 | 88 dp | 5.23 | 452 × 195 | 152 |
| Fold, unfolded, wide | 867 dp | 2 | 148 dp | 9.96 | 216 × 203 | 168 |
| Fold, unfolded, upright | 900 dp | 2 | 148 dp | 9.61 | 216 × 218 | 182 |
| Tablet 16:10 | 776 dp | 2 | 148 dp | 8.26 | 310 × 188 | 152 |
| Tablet 3:2 | 776 dp | 2 | 148 dp | 8.26 | 290 × 188 | 152 |
| Tablet 4:3 | 744 dp | 2 | 148 dp | 7.84 | 261 × 190 | 152 |

The folded phone is 927 dp wide. The widest one-row Bakery tray is 784 dp (13 pieces, `canvas.md` CV-06), leaving 143 dp for side insets such as a camera cutout.

Margin on the folded phone: its view is 452 of the plate's 480 world pixels wide. It would run past the plate (and get bars, CV-11) if the status bar were over about 42 dp, or if the device pixel ratio rose to about 2.96 or more through a larger display-size setting. The app checks this at run time; the Fold's real landscape status-bar height is still to be measured on the device.
