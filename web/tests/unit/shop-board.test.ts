// Words with numbers in them that have a color of their own (web/src/stalls/shop/board.ts; specs/stalls/w09-culture-room.md
// CR-04, CR-45): how they are set in rows, and drawn.
import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  CHIP,
  chip,
  chipWide,
  evenRows,
  rowAt,
  rowsOf,
  spoken,
  widest,
  type Bit,
  type Chip,
  type Row,
} from '../../src/stalls/shop/board.ts'
import { inkOf, wideOf } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)

const red: Chip = { chip: '50', fill: '#a00', ink: '#fff' }
const gold: Chip = { chip: '1,600', fill: '#fc0', ink: '#000' }
const GOAL: readonly Bit[] = ['Grow ', red, ' million cells into ', gold, ' million by 8:00.']
const words = (row: Row): string =>
  row.tokens
    .map((t, i) => (t.space && i ? ' ' : '') + (typeof t.it === 'string' ? t.it : `[${t.it.chip}]`))
    .join('')
const SIZE = 16
const drawn = (row: Row, x: number, y: number): SVGSVGElement => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.innerHTML = rowAt(row, x, y, SIZE, { ink: '#123', edge: '#456' })
  return svg
}

describe('rows of words and chips', () => {
  it('are one where there is room, as wide as what is in it', () => {
    const [row, ...more] = rowsOf(GOAL, 1e4, SIZE)
    if (!row) throw new Error('no row')
    expect(more).toEqual([])
    expect(words(row)).toBe('Grow [50] million cells into [1,600] million by 8:00.')
    const letters = wideOf('Grow million cells into million by 8:00.', SIZE)
    // The two chips, and the space before each.
    const chips = chipWide('50', SIZE) + chipWide('1,600', SIZE) + 2 * wideOf(' ', SIZE)
    expect(row.w).toBeCloseTo(letters + chips, 5)
    expect(widest([row])).toBe(row.w)
    expect(widest([])).toBe(0)
  })

  it('are never wider than they may be, and keep every word, in order', () => {
    for (let width = 90; width < 420; width += 11) {
      for (const rows of [rowsOf(GOAL, width, SIZE), evenRows(GOAL, width, SIZE)]) {
        expect(widest(rows), String(width)).toBeLessThanOrEqual(width)
        expect(rows.map(words).join(' ')).toBe(
          'Grow [50] million cells into [1,600] million by 8:00.',
        )
      }
    }
  })

  it('break only at a space: a number keeps the comma or the point after it', () => {
    const bits: readonly Bit[] = ['about ', red, ', or ', gold, '.']
    for (let width = 40; width < 220; width += 7) {
      const rows = rowsOf(bits, width, SIZE).map(words)
      expect(rows.join(' ')).toBe('about [50], or [1,600].')
      for (const row of rows) expect(row).not.toMatch(/^[,.]/)
    }
    // One word that is wider than there is room for has a row of its own.
    expect(rowsOf(['a wonderfully b'], 30, SIZE).map(words)).toEqual(['a', 'wonderfully', 'b'])
  })

  it('evenRows makes no more rows than it has to, and leaves no word by itself', () => {
    for (let width = 90; width < 420; width += 11)
      expect(evenRows(GOAL, width, SIZE)).toHaveLength(rowsOf(GOAL, width, SIZE).length)
    // So wide that only the last word doesn't fit.
    const width = (rowsOf(GOAL, 1e4, SIZE)[0]?.w ?? 0) - 2
    expect(rowsOf(GOAL, width, SIZE).map(words)[1]).toBe('8:00.')
    const [a, b] = evenRows(GOAL, width, SIZE)
    expect(Math.abs((a?.w ?? 0) - (b?.w ?? 0))).toBeLessThan(width / 3)
  })
})

describe('a row as it is drawn', () => {
  it('has each number on its own chip in its own color, and nothing on anything else', () => {
    const [row] = rowsOf(GOAL, 1e4, SIZE)
    if (!row) throw new Error('no row')
    const all = inkOf(drawn(row, 20, 40))
    expect(all.map((t) => [t.words, t.on?.fill ?? null, t.fill])).toEqual([
      ['Grow', null, '#123'],
      ['50', '#a00', '#fff'],
      ['million cells into', null, '#123'],
      ['1,600', '#fc0', '#000'],
      ['million by 8:00.', null, '#123'],
    ])
    let x = 20
    for (const t of all) {
      const [left, , w] = t.on?.spot ?? t.spot
      expect(left, t.words).toBeGreaterThanOrEqual(x - 0.1)
      expect(left - x, t.words).toBeLessThan(wideOf(' ', SIZE) + 0.1)
      x = left + w
      expect(t.size).toBe(SIZE)
      // All of it stands on one line, with its middle where it was asked for.
      expect(t.spot[1] + t.spot[3] / 2).toBeCloseTo(40, 0)
    }
    expect(x).toBeCloseTo(20 + row.w, 0)
  })

  it('has a chip as big as its number needs', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.innerHTML = chip(10, 50, 20, gold, '#456')
    const [it] = inkOf(svg)
    const [x, y, w, h] = it?.on?.spot ?? [0, 0, 0, 0]
    expect([x, y + h / 2, h]).toEqual([10, 50, 20 * CHIP])
    expect(w).toBeCloseTo(chipWide('1,600', 20), 0)
    expect(w).toBeGreaterThan(wideOf('1,600', 20) + 12)
    expect(svg.querySelector('rect')?.getAttribute('stroke')).toBe('#456')
  })
})

it('HS-04: an exponent is smaller than its row and over it, and never too small to read', () => {
  const up: Chip = { ...red, chip: 'seasons', up: true }
  for (const size of [14, 16, 20, 30]) {
    const [row] = rowsOf(['3 × 2', up], 1e4, size)
    if (!row) throw new Error('no row')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.innerHTML = rowAt(row, 0, 100, size, { ink: '#123', edge: '#456' })
    const it = inkOf(svg).find((t) => t.words === 'seasons')
    expect(it?.size).toBeCloseTo(Math.max(12.5, size * 0.72), 1)
    const [x = 0, y = 0, w = 0, h = 0] = it?.on?.spot ?? []
    expect(y + h).toBeLessThan(100)
    expect(x + w).toBeCloseTo(row.w, 0)
  }
})

it('is read out as one sentence', () => {
  expect(spoken(GOAL)).toBe('Grow 50 million cells into 1,600 million by 8:00.')
  expect(spoken(['about ', red, '.'])).toBe('about 50.')
  expect(spoken([])).toBe('')
})
