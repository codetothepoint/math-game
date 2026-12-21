// specs/stalls/w04-bakery.md BK-75: where the sprites sit on the plate, in world pixels (top-left
// corners, from bakery-art §5 and its mock-ups). Pure data.
import type { Rect } from './layout.ts'

export const ADA: Rect = { x: 256, y: 30, w: 96, h: 128 }
export const CARD: Rect = { x: 228, y: 118, w: 32, h: 40 }
/** The card's paper, inside the sprite (measured from recipe-card.png): the fraction goes here. */
export const CARD_PAPER: Rect = { x: 233, y: 121, w: 22, h: 20 }
export const BOWL: Rect = { x: 276, y: 136, w: 56, h: 40 }
/** Dough, loaves and cakes on the oven ledge. */
export const LEDGE: Rect = { x: 366, y: 125, w: 48, h: 32 }
/** The dough in the oven mouth (BK-75: about 372, 96). */
export const OVEN_MOUTH: Rect = { x: 372, y: 96, w: 48, h: 32 }
export const PEEL: Rect = { x: 330, y: 128, w: 96, h: 32 }
/** The dough sits on the peel's paddle this far from the peel's corner. */
export const ON_PEEL = { dx: 36, dy: -12 } as const
/** Steam rises from above the loaf on the ledge. */
export const STEAM: Rect = { x: 374, y: 80, w: 32, h: 48 }
/** Flour puffs: over the bowl, and Ada's greeting by her hands. */
export const PUFF_BOWL: Rect = { x: 288, y: 118, w: 32, h: 32 }
export const PUFF_ADA: Rect = { x: 300, y: 108, w: 32, h: 32 }
export const RACK: Rect = { x: 58, y: 108, w: 64, h: 32 }
/**
 * BK-45: the rack's three places, loaves drawn at half size.
 * QUESTION: the rack (64 wide) cannot hold three 48-wide loaves side by side; built: half-size
 * loaves, overlapping a little.
 */
export const RACK_PLACES: readonly Rect[] = [
  { x: 68, y: 100, w: 24, h: 16 },
  { x: 81, y: 100, w: 24, h: 16 },
  { x: 94, y: 100, w: 24, h: 16 },
]
/**
 * BK-73: the chalkboard's inner area on the plate, x 202–277, y 42–94 (measured from plate.png).
 * The slate's lines sit on the part of it in view, right-aligned (layout.ts `slateText`).
 * QUESTION: BK-75's table gives the text area as x 236–277, the part the narrowest shapes keep;
 * built: the whole inner area cut to the view, which is that part on the narrowest shapes.
 */
export const CHALK: Rect = { x: 202, y: 42, w: 76, h: 53 }

/** BK-76, CV-03: what captions and controls never cover: the keeper, world x 256–352, y 30–158. */
export const KEEPER_AREA: Rect = { x: 256, y: 30, w: 96, h: 128 }
/** BK-76, CV-03: the result: the oven mouth and its ledge, world x 330–430, y 78–160. */
export const RESULT_AREA: Rect = { x: 330, y: 78, w: 100, h: 82 }

/** CV-12: what has to stay clear of the corners. */
export const SCENE_CONTENT: readonly { readonly name: string; readonly rect: Rect }[] = [
  { name: 'ada', rect: ADA },
  { name: 'card', rect: CARD },
  { name: 'bowl', rect: BOWL },
  { name: 'ledge', rect: LEDGE },
  { name: 'oven-mouth', rect: OVEN_MOUTH },
  { name: 'peel', rect: PEEL },
  { name: 'steam', rect: STEAM },
  { name: 'slate', rect: CHALK },
]
