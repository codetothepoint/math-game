# Target screens

Status: **proposal** — Dec 20, 2026. The devices the scene canvas (`specs/design/canvas.md`) is sized for. The owner's own device is a Pixel 10 Pro Fold. Platform detail lives here so the design specs stay platform-neutral (constitution §11).

| Device | Pixels (landscape where it applies) | Shape | Density | s (`canvas.md` CV-08) | Tray band height |
|--------|-------------------------------------|-------|---------|-----------------------|------------------|
| Pixel 10 Pro Fold, folded (outer, 6.4") | 2364 × 1080 | 2.19 | 408 ppi | 5.00 | 320 px = 125 dp |
| Pixel 10 Pro Fold, unfolded (inner, 8"), held wide | 2152 × 2076 | 1.04 | 373 ppi | 9.61 | 615 px = 264 dp |
| Pixel 10 Pro Fold, unfolded, held upright | 2076 × 2152 | 0.96 | 373 ppi | 9.61 | 615 px = 264 dp |
| Tablet 16:10, for example 2560 × 1600 at about 280 ppi | 2560 × 1600 | 1.60 | ~280 ppi | 7.41 | 474 px ≈ 270 dp |
| Tablet 3:2, for example 2400 × 1600 | 2400 × 1600 | 1.50 | varies | 7.41 | 474 px |
| Tablet 4:3 (iPad), for example 2048 × 1536 at 264 ppi | 2048 × 1536 | 1.33 | 264 ppi | 7.11 | 455 px ≈ 276 dp |

The Fold's figures are Google's published specs (outer 1080 × 2364, 408 ppi; inner 2076 × 2152, 373 ppi). The tablet rows are typical examples, not exact models. dp = px × 160 ÷ ppi. The tray band is 64 world pixels × s; the smallest, on the folded Fold, still holds a two-row board of 56 dp pieces (about 120 dp).
