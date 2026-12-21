// specs/design/canvas.md §3, §4 (CV-06, CV-09 to CV-13) and BK-74, BK-75, against the worked
// numbers in specs/platform/target-screens.md.
import { describe, expect, it } from 'vitest'
import {
  actionsBox,
  bars,
  CARD_FACE_H_EM,
  CARD_FACE_W_EM,
  CARD_MIN_DP,
  cardFace,
  captionBox,
  CHALK_LINE_EM,
  CHALK_MIN_DP,
  coverProblems,
  crispPlan,
  hitArea,
  inView,
  keepOutProblems,
  keepOutWorld,
  layoutFor,
  panelRect,
  placeAxis,
  rectToScreen,
  runWidth,
  slateText,
  toScreen,
  toWorld,
  trayFits,
  trayHeight,
  trayRows,
  trayWidth,
  type WindowShape,
} from '../../src/stalls/bakery/layout.ts'
import { LEVELS, POOL, SLOTS } from '../../src/stalls/bakery/logic/index.ts'
import {
  CARD_PAPER,
  CHALK,
  KEEPER_AREA,
  RACK,
  RESULT_AREA,
  SCENE_CONTENT,
} from '../../src/stalls/bakery/places.ts'

// target-screens.md: a 24 dp status bar already off the window height, a 24 dp gesture inset at
// the bottom (counted inside the tray height).
const insets = { top: 0, right: 0, bottom: 24, left: 0 }
const FOLD_DPR = 2.55 // 408 ppi ÷ 160
const OPEN_DPR = 373 / 160
const shape = (width: number, height: number, dpr: number): WindowShape => ({
  width,
  height,
  dpr,
  insets,
})

const TARGETS = {
  folded: shape(927, 400, FOLD_DPR),
  openWide: shape(2152 / OPEN_DPR, 867, OPEN_DPR),
  openUpright: shape(2076 / OPEN_DPR, 900, OPEN_DPR),
  tablet1610: shape(1280, 776, 2),
  tablet32: shape(1200, 776, 2),
  tablet43: shape(1024, 744, 2),
} as const

// [rows, tray dp, s, view w, view h, view rows above the tray] from the worked-numbers table.
const WORKED: Record<keyof typeof TARGETS, [number, number, number, number, number, number]> = {
  folded: [1, 88, 5.23, 452, 195, 152],
  openWide: [2, 148, 9.96, 216, 203, 168],
  openUpright: [2, 148, 9.61, 216, 218, 182],
  tablet1610: [2, 148, 8.26, 310, 188, 152],
  tablet32: [2, 148, 8.26, 290, 188, 152],
  tablet43: [2, 148, 7.84, 261, 190, 152],
}

describe('canvas §4 on the target screens', () => {
  for (const [name, s] of Object.entries(TARGETS) as [keyof typeof TARGETS, WindowShape][]) {
    it(`${name}: rows, tray height, s and the view match the worked numbers`, () => {
      const l = layoutFor(s)
      const [rows, t, scale, vw, vh, above] = WORKED[name]
      expect(l.rows).toBe(rows)
      expect(l.trayHeight).toBe(t)
      expect(l.s).toBeCloseTo(scale, 2)
      expect(Math.round(l.view.w)).toBe(vw)
      expect(Math.round(l.view.h)).toBe(vh)
      expect(Math.round(((l.scene.h - l.trayHeight) * l.dpr) / l.s)).toBe(above)
      expect(l.turnSideways).toBe(false)
    })

    it(`${name}: the view stays inside the plate, so there are no bars (CV-10, CV-11)`, () => {
      const l = layoutFor(s)
      expect(l.view.x).toBeGreaterThanOrEqual(0)
      expect(l.view.y).toBeGreaterThanOrEqual(0)
      expect(l.view.x + l.view.w).toBeLessThanOrEqual(480 + 1e-9)
      expect(l.view.y + l.view.h).toBeLessThanOrEqual(232 + 1e-9)
      expect(bars(l)).toEqual([])
    })

    it(`${name}: the whole stage shows above the tray (CV-09)`, () => {
      const l = layoutFor(s)
      const stageTop = toScreen(l, 0, 8).y
      const stageBottom = toScreen(l, 0, 160).y
      expect(stageTop).toBeGreaterThanOrEqual(-1e-9)
      expect(stageBottom).toBeLessThanOrEqual(l.scene.h - l.trayHeight + 1e-6)
      const left = toScreen(l, 232, 0).x
      const right = toScreen(l, 448, 0).x
      expect(left).toBeGreaterThanOrEqual(-1e-9)
      expect(right).toBeLessThanOrEqual(l.scene.w + 1e-6)
    })

    it(`${name}: scene content keeps clear of the corners (CV-12)`, () => {
      const l = layoutFor(s)
      expect(keepOutProblems(l, SCENE_CONTENT)).toEqual([])
      const [leftCorner, rightCorner] = keepOutWorld(l)
      expect(leftCorner?.w).toBeLessThanOrEqual(59)
      expect(leftCorner?.h).toBeLessThanOrEqual(28)
      expect(rightCorner?.h).toBeLessThanOrEqual(l.rows === 1 ? 55 : 28)
    })

    it(`${name}: every round's tray fits without sideways scrolling (CV-06)`, () => {
      const l = layoutFor(s)
      for (const level of LEVELS) {
        for (const p of POOL[level]) {
          const tools = 1 + (p.unit === 'dozen' ? 0 : p.measures.length)
          expect(trayFits(l, { tools, slots: SLOTS[level] }), `${String(level)}`).toBe(true)
        }
      }
    })
  }

  it('folded: the right corner is x 421 to 480, y 8 to 63 (bakery-art §5)', () => {
    const l = layoutFor(TARGETS.folded)
    const [, right] = keepOutWorld(l)
    expect(right?.x).toBeCloseTo(421.5, 0)
    expect((right?.x ?? 0) + (right?.w ?? 0)).toBeCloseTo(480, 5)
    expect(right?.y).toBeCloseTo(8, 5)
    expect((right?.y ?? 0) + (right?.h ?? 0)).toBeCloseTo(62.6, 0)
    // Its view slides back inside the plate: centred on the core it would start at 114.
    expect(l.view.x).toBeCloseTo(480 - l.view.w, 6)
  })

  it('folded: bars appear once the status bar passes about 42 dp (target-screens.md)', () => {
    // The worked numbers assume 24 dp; 42 dp takes 18 more off the window's height.
    const short = layoutFor({ ...TARGETS.folded, height: 400 - 20 })
    expect(short.view.w).toBeGreaterThan(480)
    expect(bars(short).length).toBeGreaterThan(0)
    expect(layoutFor({ ...TARGETS.folded, height: 400 - 17 }).view.w).toBeLessThan(480)
  })
})

describe('canvas §3, CV-06: the tray', () => {
  it('one row under 480 dp tall, two otherwise', () => {
    expect(trayRows(479.9)).toBe(1)
    expect(trayRows(480)).toBe(2)
    expect(trayHeight(1, 24)).toBe(88)
    expect(trayHeight(2, 24)).toBe(148)
    expect(trayHeight(1, 0)).toBe(64)
  })

  it('the widest Bakery tray is 13 pieces, 784 dp', () => {
    expect(runWidth(13)).toBe(784)
    expect(trayWidth(1, { tools: 1, slots: 12 })).toBe(784)
    // Two rows: the slots split evenly, the buttons at the right end.
    expect(trayWidth(2, { tools: 1, slots: 12 })).toBe(runWidth(7) + 152 + 4)
  })

  it('a window too narrow for the tray is reported', () => {
    const narrow = layoutFor(shape(700, 400, 2))
    expect(trayFits(narrow, { tools: 1, slots: 12 })).toBe(false)
  })
})

describe('canvas §4: mapping and drawing', () => {
  it('world and screen positions map back and forth', () => {
    const l = layoutFor(TARGETS.folded)
    const p = toScreen(l, 300, 100)
    const w = toWorld(l, p.x, p.y)
    expect(w.x).toBeCloseTo(300, 9)
    expect(w.y).toBeCloseTo(100, 9)
    const r = rectToScreen(l, { x: 300, y: 100, w: 10, h: 20 })
    expect(r.w).toBeCloseTo((10 * l.s) / l.dpr, 9)
    expect(r.h).toBeCloseTo((20 * l.s) / l.dpr, 9)
  })

  it('CV-10: the view slides back inside the plate; a longer view keeps the plate inside it', () => {
    expect(placeAxis(-10, 100, 480)).toBe(0)
    expect(placeAxis(400, 100, 480)).toBe(380)
    expect(placeAxis(50, 100, 480)).toBe(50)
    expect(placeAxis(40, 600, 480)).toBe(0)
    expect(placeAxis(-200, 600, 480)).toBe(-120)
    expect(placeAxis(-60, 600, 480)).toBe(-60)
  })

  it('CV-11: a tablet held upright gets bars and the turn-sideways message (BK-74)', () => {
    const l = layoutFor(shape(800, 1256, 2))
    expect(l.turnSideways).toBe(true)
    expect(l.view.h).toBeGreaterThan(232)
    const b = bars(l)
    expect(b.length).toBeGreaterThan(0)
    for (const r of b) {
      expect(r.w).toBeGreaterThan(0)
      expect(r.h).toBeGreaterThan(0)
    }
  })

  it('BK-74: the turn-sideways message below width ÷ height 0.9 only', () => {
    expect(layoutFor(shape(899, 1000, 2)).turnSideways).toBe(true)
    expect(layoutFor(shape(900, 1000, 2)).turnSideways).toBe(false)
    expect(layoutFor(TARGETS.openUpright).turnSideways).toBe(false) // 0.96
  })

  it('CV-13: the folded phone enlarges by 6 with nearest neighbour, then reduces to 5.23', () => {
    const l = layoutFor(TARGETS.folded)
    const plan = crispPlan(l)
    expect(plan.k).toBe(6)
    expect(plan.singleStep).toBe(false)
    expect(plan.src).toEqual({ x: 28, y: 8, w: 452, h: 195 })
    expect(plan.dest.w).toBeCloseTo(452 * l.s, 6)
    expect(plan.dest.x).toBeLessThanOrEqual(0)
    expect(plan.dest.x + plan.dest.w).toBeGreaterThanOrEqual(927 * l.dpr - 1e-6)
  })

  it('CV-13: at a whole-number s the enlargement alone is used', () => {
    const l = layoutFor({ width: 2000, height: 908, dpr: 1, insets })
    expect(l.s).toBe(5)
    const plan = crispPlan(l)
    expect(plan.singleStep).toBe(true)
    expect(plan.k).toBe(5)
  })

  it('CV-13: the first whole number at or above s', () => {
    for (const [name, s] of Object.entries(TARGETS)) {
      const l = layoutFor(s)
      expect(crispPlan(l).k, name).toBe(Math.ceil(l.s))
    }
  })

  it('CV-05: read-aloud hit areas are at least 48 dp, centred on the object', () => {
    const l = layoutFor(TARGETS.folded)
    const paper = rectToScreen(l, CARD_PAPER)
    const hit = hitArea(paper)
    expect(hit.w).toBeGreaterThanOrEqual(48)
    expect(hit.h).toBeGreaterThanOrEqual(48)
    expect(hit.x + hit.w / 2).toBeCloseTo(paper.x + paper.w / 2, 9)
    expect(hitArea({ x: 0, y: 0, w: 100, h: 60 })).toEqual({ x: 0, y: 0, w: 100, h: 60 })
  })

  it('CV-08: the close-up panel sits inside the stage, below the top corners', () => {
    for (const [name, s] of Object.entries(TARGETS)) {
      const l = layoutFor(s)
      const p = panelRect(l)
      expect(p.y, name).toBeGreaterThanOrEqual(56)
      expect(p.y + p.h, name).toBeLessThanOrEqual(l.scene.h - l.trayHeight + 1e-6)
      expect(p.x, name).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w, name).toBeLessThanOrEqual(l.scene.w + 1e-6)
      expect(p.w, name).toBeGreaterThanOrEqual(150)
    }
  })
})

describe('BK-76: captions and the one-row controls never cover the keeper or the result', () => {
  const KEEPER_RIGHT = KEEPER_AREA.x + KEEPER_AREA.w // world x 352
  const RESULT_TOP = RESULT_AREA.y // world y 78

  it('the areas are the keeper (x 256-352, y 30-158) and the oven mouth and ledge', () => {
    expect(KEEPER_AREA).toEqual({ x: 256, y: 30, w: 96, h: 128 })
    expect(RESULT_AREA).toEqual({ x: 330, y: 78, w: 100, h: 82 })
  })

  it('folded: the caption sits left of the core, under the top-left controls', () => {
    const l = layoutFor(TARGETS.folded)
    const c = captionBox(l, KEEPER_RIGHT, RESULT_TOP)
    expect(c.side).toBe('left')
    expect(toScreen(l, 232, 0).x).toBeGreaterThanOrEqual(240) // the part left of the core
    expect(c.rect.x).toBe(4)
    expect(c.rect.y).toBe(56)
    expect(c.rect.x + c.rect.w).toBeLessThanOrEqual(toScreen(l, 232, 0).x)
    expect(c.rect.w).toBeGreaterThanOrEqual(240 - 8)
    expect(c.rect.y + c.rect.h).toBeLessThanOrEqual(l.scene.h - l.trayHeight)
  })

  it('where the left of the core is narrower than 240 dp, top right within x 352 and y 78', () => {
    for (const name of ['openWide', 'openUpright', 'tablet32', 'tablet43'] as const) {
      const l = layoutFor(TARGETS[name])
      expect(toScreen(l, 232, 0).x, name).toBeLessThan(240)
      const c = captionBox(l, KEEPER_RIGHT, RESULT_TOP)
      expect(c.side, name).toBe('right')
      expect(c.rect.x, name).toBeGreaterThanOrEqual(toScreen(l, 352, 0).x - 1e-9)
      expect(c.rect.y + c.rect.h, name).toBeLessThanOrEqual(toScreen(l, 0, 78).y + 1e-9)
      expect(c.rect.x + c.rect.w, name).toBeCloseTo(l.scene.w - 4, 9)
      expect(c.rect.w, name).toBeGreaterThanOrEqual(240) // room for a sentence
      expect(c.rect.h, name).toBeGreaterThanOrEqual(200)
    }
    // The 16:10 tablet has 255 dp left of the core, so its caption goes there.
    expect(captionBox(layoutFor(TARGETS.tablet1610), KEEPER_RIGHT, RESULT_TOP).side).toBe('left')
  })

  it('one-row Into the bowl and Next batch: a fixed place top right, under the 56 dp band', () => {
    const l = layoutFor(TARGETS.folded)
    const a = actionsBox(l)
    expect(a).toEqual({ x: 927 - 4 - 152, y: 56, w: 152, h: 48 })
    // Two-row trays: the tray's right end.
    const open = layoutFor(TARGETS.openWide)
    const b = actionsBox(open)
    expect(b.y).toBeGreaterThanOrEqual(open.scene.h - open.trayHeight)
    expect(b.x + b.w).toBeCloseTo(open.scene.w - 4, 9)
  })

  it('on every target the caption and controls clear the keeper and the result', () => {
    for (const [name, s] of Object.entries(TARGETS)) {
      const l = layoutFor(s)
      const ui = [
        { name: 'caption', rect: captionBox(l, KEEPER_RIGHT, RESULT_TOP).rect },
        { name: 'actions', rect: actionsBox(l) },
      ]
      expect(coverProblems(l, ui, [KEEPER_AREA, RESULT_AREA]), name).toEqual([])
    }
  })

  it('the run-time check names a rectangle that covers the keeper or the result', () => {
    const l = layoutFor(TARGETS.folded)
    const onAda = rectToScreen(l, { x: 300, y: 60, w: 10, h: 10 })
    const onLoaf = rectToScreen(l, { x: 380, y: 130, w: 10, h: 10 })
    const clear = rectToScreen(l, { x: 100, y: 60, w: 10, h: 10 })
    const ui = [
      { name: 'a', rect: onAda },
      { name: 'b', rect: onLoaf },
      { name: 'c', rect: clear },
      { name: 'empty', rect: { x: onAda.x, y: onAda.y, w: 0, h: 0 } },
    ]
    expect(coverProblems(l, ui, [KEEPER_AREA, RESULT_AREA])).toEqual(['a', 'b'])
  })
})

describe('BK-73: the slate on the part of the chalkboard in view', () => {
  it('chalk at least 13 dp; the latest lines that fit, up to four, inside the board in view', () => {
    const expected: Record<keyof typeof TARGETS, number> = {
      folded: 3,
      openWide: 4,
      openUpright: 4,
      tablet1610: 4,
      tablet32: 4,
      tablet43: 4,
    }
    for (const [name, s] of Object.entries(TARGETS) as [keyof typeof TARGETS, WindowShape][]) {
      const l = layoutFor(s)
      const t = slateText(l, CHALK)
      expect(t.fontDp, name).toBeGreaterThanOrEqual(CHALK_MIN_DP)
      expect(t.lines, name).toBe(expected[name])
      expect(t.lines * t.fontDp * CHALK_LINE_EM, name).toBeLessThanOrEqual(t.rect.h + 1e-9)
      // Inside the board and the view.
      const a = toWorld(l, t.rect.x, t.rect.y)
      const b = toWorld(l, t.rect.x + t.rect.w, t.rect.y + t.rect.h)
      expect(a.x, name).toBeGreaterThanOrEqual(Math.max(CHALK.x, l.view.x) - 1e-6)
      expect(b.x, name).toBeCloseTo(CHALK.x + CHALK.w, 6) // right-aligned to the board's edge
      expect(a.y, name).toBeCloseTo(CHALK.y, 6)
      expect(b.y, name).toBeCloseTo(CHALK.y + CHALK.h, 6)
    }
  })

  it('the narrowest shapes cut the board to its right part', () => {
    const l = layoutFor(TARGETS.openWide)
    expect(l.view.x).toBeCloseTo(232, 6)
    const t = slateText(l, CHALK)
    expect(toWorld(l, t.rect.x, 0).x).toBeCloseTo(232, 6)
    expect(CHALK).toEqual({ x: 202, y: 42, w: 76, h: 53 }) // x 202-277, y 42-94
  })

  it('a board too small for one line at 13 dp shows none rather than shrinking the chalk', () => {
    const l = layoutFor(shape(600, 300, 1))
    const t = slateText(l, CHALK)
    expect(t.fontDp).toBeGreaterThanOrEqual(CHALK_MIN_DP)
    expect(t.lines * t.fontDp * CHALK_LINE_EM).toBeLessThanOrEqual(t.rect.h + 1e-9)
  })
})

describe("BK-77: the recipe card's fraction", () => {
  // target-screens.md: a larger display size raises the folded Fold's device pixel ratio; at 2.8
  // the same 2364 × 1080 screen is fewer, larger dp (and the card's paper fewer dp).
  const FOLD_28 = shape(2364 / 2.8, 1080 / 2.8 - 24, 2.8)

  it('is at least 14 dp on every target screen, the folded Fold at 2.8 included', () => {
    const all: [string, WindowShape][] = [...Object.entries(TARGETS), ['folded at 2.8', FOLD_28]]
    for (const [name, s] of all) {
      const l = layoutFor(s)
      const f = cardFace(l, CARD_PAPER)
      const paper = rectToScreen(l, CARD_PAPER)
      expect(f.fontDp, name).toBeGreaterThanOrEqual(CARD_MIN_DP)
      // The backing holds the face at that size, and never shrinks below the paper.
      expect(f.rect.w, name).toBeGreaterThanOrEqual(f.fontDp * CARD_FACE_W_EM - 1e-9)
      expect(f.rect.h, name).toBeGreaterThanOrEqual(f.fontDp * CARD_FACE_H_EM - 1e-9)
      expect(f.rect.x, name).toBeLessThanOrEqual(paper.x + 1e-9)
      expect(f.rect.y, name).toBeLessThanOrEqual(paper.y + 1e-9)
      expect(f.rect.x + f.rect.w, name).toBeGreaterThanOrEqual(paper.x + paper.w - 1e-9)
      expect(f.rect.y + f.rect.h, name).toBeGreaterThanOrEqual(paper.y + paper.h - 1e-9)
      // Centred on the paper.
      expect(f.rect.x + f.rect.w / 2, name).toBeCloseTo(paper.x + paper.w / 2, 6)
      expect(f.rect.y + f.rect.h / 2, name).toBeCloseTo(paper.y + paper.h / 2, 6)
    }
    // On the folded Fold at 2.8 the paper alone is too small for 14 dp: the backing grows.
    const tight = layoutFor(FOLD_28)
    expect(rectToScreen(tight, CARD_PAPER).h * 0.34).toBeLessThan(CARD_MIN_DP)
    expect(cardFace(tight, CARD_PAPER).grown).toBe(true)
  })
})

describe('BK-45: the rack is in view', () => {
  it('on the folded phone only (CV-04 scenery)', () => {
    expect(inView(layoutFor(TARGETS.folded), RACK)).toBe(true)
    for (const name of ['openWide', 'openUpright', 'tablet1610', 'tablet32', 'tablet43'] as const)
      expect(inView(layoutFor(TARGETS[name]), RACK), name).toBe(false)
  })
})
