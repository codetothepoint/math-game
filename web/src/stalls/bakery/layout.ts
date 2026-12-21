// specs/design/canvas.md §3 and §4 (CV-05 to CV-13), specs/stalls/w04-bakery.md BK-74 to BK-76:
// how one window shows the Bakery's plate, where the tray goes, and where world pixels land on
// the screen. Pure: no DOM. Sizes in dp are CSS pixels (specs/platform/target-screens.md); s and
// the device rectangles are in device pixels, as canvas.md §4 states them.

export interface Rect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface Insets {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
}

/** The window as the browser reports it: CSS pixels, the device pixel ratio, safe-area insets. */
export interface WindowShape {
  readonly width: number
  readonly height: number
  readonly dpr: number
  readonly insets: Insets
}

/** CV-01, CV-02 and bakery-art §5: the plate and its core, in world pixels. */
export const PLATE: Rect = { x: 0, y: 0, w: 480, h: 232 }
export const CORE: Rect = { x: 232, y: 8, w: 216, h: 216 }
/** CV-03: the core's upper rows are the stage. */
export const STAGE_ROWS = 152
/** tier-adventure §3.3: tray pieces 56 dp, controls 48 dp; CV-06's 4 dp gaps. */
export const PIECE_DP = 56
export const GAP_DP = 4
export const CONTROL_DP = 48
/** CV-06: one tray row under this window height (dp). */
export const ONE_ROW_BELOW_DP = 480
/** CV-12: the corners kept clear of scene content. */
export const KEEP_OUT_TOP_DP = 56
export const KEEP_OUT_SIDE_DP = 120
export const KEEP_OUT_RIGHT_ONE_ROW_DP = 112
/** BK-74: narrower than this (width ÷ height) shows only the turn-sideways message. */
export const MIN_ASPECT = 0.9
/** CV-11: the plate's darkest colour (measured from plate.png). */
export const BAR_COLOUR = '#1b0e11'

export interface Layout {
  /** The scene's region of the window in dp: the window less the top bar and side insets. */
  readonly scene: Rect
  readonly dpr: number
  /** CV-06. */
  readonly rows: 1 | 2
  /** CV-06: tray height T in dp, the bottom inset counted once inside it. */
  readonly trayHeight: number
  readonly bottomInset: number
  /** CV-09: device pixels per world pixel. */
  readonly s: number
  /** CV-10: the part of the world the scene region shows, in world pixels. */
  readonly view: Rect
  /** BK-74. */
  readonly turnSideways: boolean
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi)
}

/** CV-06: T = rows × 56 + (rows + 1) × 4 + the bottom inset. */
export function trayHeight(rows: 1 | 2, bottomInset: number): number {
  return rows * PIECE_DP + (rows + 1) * GAP_DP + bottomInset
}

/** CV-06: one row on windows under 480 dp tall, two otherwise. */
export function trayRows(windowHeightDp: number): 1 | 2 {
  return windowHeightDp < ONE_ROW_BELOW_DP ? 1 : 2
}

/** CV-06: a run of n pieces is n × 56 + (n + 1) × 4 dp. */
export function runWidth(n: number): number {
  return n <= 0 ? 0 : n * PIECE_DP + (n + 1) * GAP_DP
}

/**
 * CV-10: one axis of the view. `anchor` is where centring (or the stage-on-tray rule) puts the
 * view's start; it then slides back inside the plate. QUESTION: where the view is longer than
 * the plate (CV-11, never on the targets) built: it slides only as far as keeps the whole plate
 * inside it, so the anchor is kept where it can be and bars fill the rest.
 */
export function placeAxis(anchor: number, view: number, plate: number): number {
  const lo = Math.min(0, plate - view)
  const hi = Math.max(0, plate - view)
  return clamp(anchor, lo, hi)
}

/** CV-06, CV-09, CV-10, BK-74: the whole layout for one window shape. */
export function layoutFor(shape: WindowShape): Layout {
  const { insets, dpr } = shape
  const scene: Rect = {
    x: insets.left,
    y: insets.top,
    w: Math.max(0, shape.width - insets.left - insets.right),
    h: Math.max(0, shape.height - insets.top),
  }
  const rows = trayRows(scene.h)
  const t = trayHeight(rows, insets.bottom)
  const wd = scene.w * dpr
  const hd = scene.h * dpr
  const td = t * dpr
  const s = Math.max(0.01, Math.min(wd / CORE.w, (hd - td) / STAGE_ROWS))
  const vw = wd / s
  const vh = hd / s
  const anchorX = CORE.x + CORE.w / 2 - vw / 2
  // The stage's bottom row (CORE.y + STAGE_ROWS) sits on the tray's top edge.
  const anchorY = CORE.y + STAGE_ROWS - (hd - td) / s
  const view: Rect = {
    x: placeAxis(anchorX, vw, PLATE.w),
    y: placeAxis(anchorY, vh, PLATE.h),
    w: vw,
    h: vh,
  }
  return {
    scene,
    dpr,
    rows,
    trayHeight: t,
    bottomInset: insets.bottom,
    s,
    view,
    turnSideways: scene.h > 0 && scene.w / scene.h < MIN_ASPECT,
  }
}

/** World pixels to dp on the window. */
export function toScreen(l: Layout, wx: number, wy: number): { x: number; y: number } {
  const k = l.s / l.dpr
  return { x: l.scene.x + (wx - l.view.x) * k, y: l.scene.y + (wy - l.view.y) * k }
}

export function rectToScreen(l: Layout, r: Rect): Rect {
  const p = toScreen(l, r.x, r.y)
  const k = l.s / l.dpr
  return { x: p.x, y: p.y, w: r.w * k, h: r.h * k }
}

/** dp on the window to world pixels. */
export function toWorld(l: Layout, x: number, y: number): { x: number; y: number } {
  const k = l.dpr / l.s
  return { x: l.view.x + (x - l.scene.x) * k, y: l.view.y + (y - l.scene.y) * k }
}

/** The plate's rectangle in device pixels on the canvas (which covers the whole window). */
export function plateOnCanvas(l: Layout): Rect {
  return {
    x: (l.scene.x + (PLATE.x - l.view.x) * (l.s / l.dpr)) * l.dpr,
    y: (l.scene.y + (PLATE.y - l.view.y) * (l.s / l.dpr)) * l.dpr,
    w: PLATE.w * l.s,
    h: PLATE.h * l.s,
  }
}

/**
 * CV-11: the parts of the scene region (device pixels) the plate does not cover, to be filled
 * with the darkest colour. Empty on every target screen.
 */
export function bars(l: Layout): Rect[] {
  const region: Rect = {
    x: l.scene.x * l.dpr,
    y: l.scene.y * l.dpr,
    w: l.scene.w * l.dpr,
    h: l.scene.h * l.dpr,
  }
  const p = plateOnCanvas(l)
  const out: Rect[] = []
  const eps = 1e-6
  const top = p.y - region.y
  const bottom = region.y + region.h - (p.y + p.h)
  const left = p.x - region.x
  const right = region.x + region.w - (p.x + p.w)
  const midY = Math.max(region.y, p.y)
  const midH = Math.min(region.y + region.h, p.y + p.h) - midY
  if (top > eps) out.push({ x: region.x, y: region.y, w: region.w, h: Math.min(top, region.h) })
  if (bottom > eps)
    out.push({
      x: region.x,
      y: Math.max(region.y, p.y + p.h),
      w: region.w,
      h: Math.min(bottom, region.h),
    })
  if (left > eps && midH > 0)
    out.push({ x: region.x, y: midY, w: Math.min(left, region.w), h: midH })
  if (right > eps && midH > 0)
    out.push({ x: Math.max(region.x, p.x + p.w), y: midY, w: Math.min(right, region.w), h: midH })
  return out
}

/** CV-12: the corners kept clear, in dp. */
export function keepOutScreen(l: Layout): Rect[] {
  const { scene } = l
  const side = Math.min(KEEP_OUT_SIDE_DP, scene.w)
  const rightTall = l.rows === 1 ? KEEP_OUT_RIGHT_ONE_ROW_DP : KEEP_OUT_TOP_DP
  return [
    { x: scene.x, y: scene.y, w: side, h: KEEP_OUT_TOP_DP },
    { x: scene.x + scene.w - side, y: scene.y, w: side, h: rightTall },
  ]
}

/** CV-12: the same corners in world pixels. */
export function keepOutWorld(l: Layout): Rect[] {
  return keepOutScreen(l).map((r) => {
    const a = toWorld(l, r.x, r.y)
    const b = toWorld(l, r.x + r.w, r.y + r.h)
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }
  })
}

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/** CV-12 at run time: the names of scene content that reach into a kept-clear corner. */
export function keepOutProblems(
  l: Layout,
  content: readonly { readonly name: string; readonly rect: Rect }[],
): string[] {
  const corners = keepOutWorld(l)
  return content.filter((c) => corners.some((k) => intersects(k, c.rect))).map((c) => c.name)
}

/** CV-13: how the visible part of the plate is drawn. */
export interface CrispPlan {
  /** The whole-number enlargement, the first at or above s. */
  readonly k: number
  /** True when s is a whole number: the enlargement alone is used, with no smooth reduction. */
  readonly singleStep: boolean
  /** The visible part of the plate, in whole world pixels. */
  readonly src: Rect
  /** Where it lands on the canvas, in device pixels. */
  readonly dest: Rect
}

export function crispPlan(l: Layout): CrispPlan {
  const near = Math.round(l.s)
  const singleStep = Math.abs(l.s - near) < 1e-9 && near >= 1
  const k = singleStep ? near : Math.max(1, Math.ceil(l.s))
  const x0 = Math.max(PLATE.x, Math.floor(l.view.x))
  const y0 = Math.max(PLATE.y, Math.floor(l.view.y))
  const x1 = Math.min(PLATE.x + PLATE.w, Math.ceil(l.view.x + l.view.w))
  const y1 = Math.min(PLATE.y + PLATE.h, Math.ceil(l.view.y + l.view.h))
  const src: Rect = { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) }
  const dest: Rect = {
    x: l.scene.x * l.dpr + (src.x - l.view.x) * l.s,
    y: l.scene.y * l.dpr + (src.y - l.view.y) * l.s,
    w: src.w * l.s,
    h: src.h * l.s,
  }
  return { k, singleStep, src, dest }
}

/** The tray's pieces for a round (BK-30, BK-31): the source, the measures shown, the slots. */
export interface TrayCounts {
  /** The source and the measures on the tray (level 3: the basket alone). */
  readonly tools: number
  readonly slots: number
}

/** dp kept at a two-row tray's right end for Into the bowl, Use the jug and Next batch. */
export const TRAY_BUTTONS_DP = 152

/**
 * CV-06, BK-76: the tray's width in dp. One row: every piece in a line. Two rows: the tools in
 * two rows, the slots split evenly over two rows (the top row takes the odd one), and the
 * buttons at the right end.
 */
export function trayWidth(rows: 1 | 2, c: TrayCounts): number {
  if (rows === 1) return runWidth(c.tools + c.slots)
  const cols = Math.ceil(c.tools / 2) + Math.ceil(c.slots / 2)
  return runWidth(cols) + TRAY_BUTTONS_DP + GAP_DP
}

/** No sideways scrolling: the tray fits the scene's width. */
export function trayFits(l: Layout, c: TrayCounts): boolean {
  return trayWidth(l.rows, c) <= l.scene.w + 1e-9
}

/** CV-08: where the close-up panel sits, in world pixels, between the slate and the oven ledge. */
export const PANEL_WORLD: Rect = { x: 282, y: 14, w: 80, h: 140 }
export const PANEL_MIN_DP = { w: 150, h: 180 }

/** CV-08: the panel's place on the window in dp, at least PANEL_MIN_DP, inside the stage. */
export function panelRect(l: Layout): Rect {
  const r = rectToScreen(l, PANEL_WORLD)
  const w = Math.max(r.w, PANEL_MIN_DP.w)
  const stageBottom = l.scene.y + l.scene.h - l.trayHeight
  const top = Math.max(l.scene.y + KEEP_OUT_TOP_DP, r.y)
  const h = Math.max(
    Math.min(r.h, stageBottom - top - GAP_DP),
    Math.min(PANEL_MIN_DP.h, stageBottom - top),
  )
  const cx = r.x + r.w / 2
  const x = clamp(cx - w / 2, l.scene.x, l.scene.x + l.scene.w - w)
  return { x, y: top, w, h: Math.max(0, h) }
}

/** CV-05: a read-aloud hit area grown to at least 48 dp around the painted object. */
export function hitArea(r: Rect, min = CONTROL_DP): Rect {
  const w = Math.max(r.w, min)
  const h = Math.max(r.h, min)
  return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h }
}

/** The overlap of two rectangles, or null. */
export function intersection(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  const w = Math.min(a.x + a.w, b.x + b.w) - x
  const h = Math.min(a.y + a.h, b.y + b.h) - y
  return w > 0 && h > 0 ? { x, y, w, h } : null
}

/** True when a world rectangle is wholly inside the view (BK-45: the rack "in view"). */
export function inView(l: Layout, r: Rect): boolean {
  const v = l.view
  const eps = 1e-9
  return (
    r.x >= v.x - eps &&
    r.x + r.w <= v.x + v.w + eps &&
    r.y >= v.y - eps &&
    r.y + r.h <= v.y + v.h + eps
  )
}

// ---- BK-77: the recipe card's fraction. ----

/** BK-77: the recipe card's fraction is at least 14 dp (tier-adventure §3.2, ticks). */
export const CARD_MIN_DP = 14
/** The fraction's size as a share of the paper's height, where that is above the floor. */
export const CARD_FONT_SHARE = 0.34
/** The card's face (a stacked fraction and its unit, "5/6 dozen") is about this many ems. */
export const CARD_FACE_W_EM = 3.2
export const CARD_FACE_H_EM = 2.4

export interface CardFace {
  /** Where the face sits, in dp: the paper, or a backing grown past it around its centre. */
  readonly rect: Rect
  /** The fraction's size in dp, never under 14. */
  readonly fontDp: number
  /** The face is larger than the paper, so it carries its own backing. */
  readonly grown: boolean
}

/**
 * BK-77: the recipe card's fraction, set over the paper (`paper`, world pixels) at screen
 * resolution, at least 14 dp on every screen; where the paper is too small for that, the face's
 * backing grows past it, centred on it.
 */
export function cardFace(l: Layout, paper: Rect): CardFace {
  const p = rectToScreen(l, paper)
  const fontDp = Math.max(CARD_MIN_DP, p.h * CARD_FONT_SHARE)
  const w = Math.max(p.w, fontDp * CARD_FACE_W_EM)
  const h = Math.max(p.h, fontDp * CARD_FACE_H_EM)
  const eps = 1e-9
  return {
    rect: { x: p.x + p.w / 2 - w / 2, y: p.y + p.h / 2 - h / 2, w, h },
    fontDp,
    grown: w > p.w + eps || h > p.h + eps,
  }
}

// ---- BK-73: the slate's lines. ----

/** BK-73, tier-adventure §3.2: the chalk is at least the caption size, 13 dp. */
export const CHALK_MIN_DP = 13
/** One stacked line (numerator, bar, denominator) is this many ems tall, with its spacing. */
export const CHALK_LINE_EM = 2.4
/** The widest line ("5/6 = 10/12") is about this many ems wide. */
export const CHALK_LINE_W_EM = 4
/** BK-70: the slate keeps four lines. */
export const CHALK_MAX_LINES = 4

export interface SlateText {
  /** The part of the chalkboard in view, in dp: the lines sit here, right-aligned. */
  readonly rect: Rect
  /** The chalk's size in dp, never under 13. */
  readonly fontDp: number
  /** How many of the latest lines fit at that size (up to four). */
  readonly lines: number
}

/**
 * BK-73: the slate's lines sit on the part of the chalkboard in view, right-aligned, in chalk of
 * at least 13 dp; where four lines don't fit at that size, the latest lines that do.
 */
export function slateText(l: Layout, board: Rect): SlateText {
  const seen = intersection(board, l.view)
  if (!seen) return { rect: { x: 0, y: 0, w: 0, h: 0 }, fontDp: CHALK_MIN_DP, lines: 0 }
  const rect = rectToScreen(l, seen)
  const fit = Math.min(rect.h / (CHALK_MAX_LINES * CHALK_LINE_EM), rect.w / CHALK_LINE_W_EM)
  const fontDp = Math.max(CHALK_MIN_DP, fit)
  const lines = Math.max(
    0,
    Math.min(CHALK_MAX_LINES, Math.floor(rect.h / (fontDp * CHALK_LINE_EM) + 1e-9)),
  )
  return { rect, fontDp, lines }
}

// ---- BK-76: captions and the one-row controls. ----

/** BK-76: the caption goes left of the core where that part of the window is this wide. */
export const CAPTION_LEFT_MIN_DP = 240
/** The caption's widest (26rem). */
export const CAPTION_MAX_W_DP = 416
/** One-row windows: Into the bowl and Next batch at this width, top right under the band. */
export const ACTIONS_W_DP = TRAY_BUTTONS_DP

export interface CaptionBox {
  readonly side: 'left' | 'right'
  /** The most the caption may fill, in dp; it sits at the top, against `side`. */
  readonly rect: Rect
}

/** The stage's bottom edge on the window (the tray's top), in dp. */
function stageBottom(l: Layout): number {
  return l.scene.y + l.scene.h - l.trayHeight
}

/**
 * BK-76: Into the bowl and Next batch. One-row trays: a fixed place in the top-right corner,
 * under the 56 dp band. Two-row trays: the tray's right end.
 */
export function actionsBox(l: Layout): Rect {
  const x = l.scene.x + l.scene.w - GAP_DP - ACTIONS_W_DP
  if (l.rows === 1) return { x, y: l.scene.y + KEEP_OUT_TOP_DP, w: ACTIONS_W_DP, h: CONTROL_DP }
  const top = stageBottom(l) + GAP_DP
  return { x, y: top, w: ACTIONS_W_DP, h: Math.max(0, l.trayHeight - l.bottomInset - 2 * GAP_DP) }
}

/**
 * BK-76: captions never cover the keeper or the result. Where the window left of the core is at
 * least 240 dp wide (the folded phone) the caption sits there, under the top-left controls;
 * otherwise top right, no further left than the keeper's right edge (`keeperRight`, world x 352)
 * and no lower than the oven mouth's top (`resultTop`, world y 78).
 * QUESTION: a one-row window too narrow for the left place puts the caption top right, where the
 * one-row controls also sit; built: the caption starts under them.
 */
export function captionBox(l: Layout, keeperRight: number, resultTop: number): CaptionBox {
  const leftW = toScreen(l, CORE.x, 0).x - l.scene.x
  if (leftW >= CAPTION_LEFT_MIN_DP) {
    const y = l.scene.y + KEEP_OUT_TOP_DP
    return {
      side: 'left',
      rect: {
        x: l.scene.x + GAP_DP,
        y,
        w: Math.min(CAPTION_MAX_W_DP, leftW - 2 * GAP_DP),
        h: Math.max(0, stageBottom(l) - y - GAP_DP),
      },
    }
  }
  const right = l.scene.x + l.scene.w - GAP_DP
  const left = Math.max(l.scene.x + GAP_DP, toScreen(l, keeperRight, 0).x)
  const w = Math.max(0, Math.min(CAPTION_MAX_W_DP, right - left))
  const y = l.rows === 1 ? actionsBox(l).y + CONTROL_DP + GAP_DP : l.scene.y + GAP_DP
  const bottom = Math.min(toScreen(l, 0, resultTop).y, stageBottom(l))
  return { side: 'right', rect: { x: right - w, y, w, h: Math.max(0, bottom - y) } }
}

/**
 * CV-12, CV-03 at run time (BK-76): the names of interface rectangles (dp) that cover the keeper
 * or the result area (world).
 */
export function coverProblems(
  l: Layout,
  ui: readonly { readonly name: string; readonly rect: Rect }[],
  keep: readonly Rect[],
): string[] {
  const kept = keep.map((r) => rectToScreen(l, r))
  return ui
    .filter((u) => u.rect.w > 0 && u.rect.h > 0 && kept.some((k) => intersects(k, u.rect)))
    .map((u) => u.name)
}
