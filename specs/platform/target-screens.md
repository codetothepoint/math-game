# Target screens

Status: **proposal** — Dec 20, 2026. The devices the scene canvas (`specs/design/canvas.md`) is checked against. The owner's own device is a Pixel 10 Pro Fold. Platform detail lives here so the design specs stay platform-neutral (constitution §11).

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
In the web build a dp is a CSS pixel: device pixels per dp is the browser's device pixel ratio, read at run time. It follows the system's display-size setting, so it can differ from physical ppi ÷ 160. The worked numbers below assume ppi ÷ 160 for the Fold (2.55 folded, 2.33 unfolded) and 2.0 for tablets, a 24 dp status bar at the top and a 24 dp gesture inset at the bottom; the app recomputes all of it at run time (`canvas.md` CV-09).

## Worked numbers (`canvas.md` §3, §4)
| Screen | Window height | Tray rows | Tray height | s | View (world px) | Stage rows above the tray |
|--------|---------------|-----------|-------------|---|-----------------|---------------------------|
| Fold, folded | 400 dp | 1 | 88 dp | 5.23 | 452 × 195 | 152 |
| Fold, unfolded, wide | 867 dp | 2 | 148 dp | 9.96 | 216 × 203 | 168 |
| Fold, unfolded, upright | 900 dp | 2 | 148 dp | 9.61 | 216 × 218 | 182 |
| Tablet 16:10 | 776 dp | 2 | 148 dp | 8.26 | 310 × 188 | 152 |
| Tablet 3:2 | 776 dp | 2 | 148 dp | 8.26 | 290 × 188 | 152 |
| Tablet 4:3 | 744 dp | 2 | 148 dp | 7.84 | 261 × 190 | 152 |

The folded phone is 927 dp wide, enough for a one-row tray (about 840 dp with the 12 slots, the sack and the measure).
