// Level 4's result (specs/stalls/w04-garden-plots.md GP-18): the planter plants the trays it was given, row by row, and then the
// trays hang on a string along the multiples of its row.
import { path } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, sign } from '../shop/look.ts'
import { bee } from './critters.ts'
import { bedBox, holesIn, plot, tag, type Grid } from './garden.ts'
import type { Plan } from './plan.ts'
import { machine } from './planter.ts'
import { at } from './plants.ts'
import { board, clamp01, fit, growing, molesIn, tick, trayAt, type Sprite } from './scene.ts'
import { layers, score, troupe, type Given, type Showing } from './show.ts'

const GOOD = '#17703a'
const BAD = '#c23b14'
const f = (v: number): string => String(Math.round(v * 10) / 10)
/** Under a bed: its number. Over it: the planter as it comes. */
const FOOT = 50
const HEAD = 62

/** Where so many trays are planted, in as many lines as leave the squares biggest. */
export function field(open: Rect, trays: readonly number[], row: number): Grid[] {
  const rows = (n: number): number => Math.ceil(n / row)
  let best: Grid[] = []
  for (let lines = 1; lines <= trays.length; lines++) {
    const each = Math.ceil(trays.length / lines)
    const [w, h] = [open.w / each, open.h / lines]
    const c = Math.min(58, (w - 34) / row, (h - FOOT - HEAD) / Math.max(...trays.map(rows)))
    if (c <= (best[0]?.c ?? 0)) continue
    best = trays.map((n, i) => {
      const line = Math.floor(i / each)
      const here = Math.min(each, trays.length - line * each)
      const mid = open.x + open.w / 2 + ((i % each) - (here - 1) / 2) * w
      return { rows: rows(n), cols: row, c, x: mid - (row * c) / 2, y: open.y + line * h + HEAD }
    })
  }
  return best
}

export interface Hung {
  readonly i: number
  readonly n: number
  readonly x: number
  readonly r: Rect
}
export interface Line {
  readonly y: number
  readonly marks: readonly (readonly [n: number, x: number])[]
  readonly hung: readonly Hung[]
}
/** The string with the row's multiples on it, and each tray under its own number, as low as it has to hang to be clear. */
export function lineOf(
  open: Rect,
  trays: readonly (readonly [i: number, n: number])[],
  row: number,
): Line {
  const most = Math.ceil(Math.max(...trays.map(([, n]) => n)) / row)
  const y = open.y + 58
  let hung: Hung[] = []
  let xOf = (n: number): number => n
  for (let deep = 1; deep <= trays.length; deep++) {
    const h = Math.min(190, (open.y + open.h - y - 22) / deep - 10)
    const w = Math.min(150, h * 1.04)
    // Every tray has its own number over it, the first and the last as well.
    const [l, r] = [open.x + 14 + w / 2, open.x + open.w - 18 - w / 2]
    xOf = (n) => l + ((n / row - 1) / Math.max(1, most - 1)) * (r - l)
    const levels: number[][] = Array.from({ length: deep }, () => [])
    hung = []
    for (const [i, n] of trays) {
      const x = Math.max(open.x + w / 2, xOf(n))
      const level = levels.findIndex((all) => all.every((o) => Math.abs(o - x) > w + 8))
      if (level < 0) break
      levels[level]?.push(x)
      hung.push({ i, n, x, r: { x: x - w / 2, y: y + 24 + level * (h + 10), w, h } })
    }
    if (hung.length === trays.length) break
  }
  return {
    y,
    marks: Array.from({ length: most }, (_, k) => [(k + 1) * row, xOf((k + 1) * row)] as const),
    hung,
  }
}

export function showRows(given: Given): Showing {
  const { garden: g, work, end, seed, plan } = given
  const { row } = g
  const loaded = g.trays.map((_, i) => i).filter((i) => work.on[i])
  const numbers = loaded.map((i) => g.trays[i] ?? row)
  const behind = end.kind === 'behind' ? end.hero : null
  /** After a miss only the trays the player has to do with hang there: the others stay to be found out. */
  const shown = g.trays
    .map((n, i): [number, number] => [i, n])
    .filter(([i]) => end.right || work.on[i] || i === behind)
  const most = Math.ceil(Math.max(...shown.map(([, n]) => n)) / row)
  const t = {
    bed: [] as number[],
    after: [] as number[],
    tick: [] as number[],
    open: 0,
    bees: 0,
    wave: 0,
    close: 0,
    marks: 0,
    hang: 0,
    hero: 0,
  }
  // Each tray's rows are a layer of their own.
  const [FIELD, ROWS, DRIVE, MOLES, LINE, HUNG, MATH, BEHIND, TOP] = [
    0, 1, 6, 7, 8, 9, 10, 11, 12,
  ] as const
  const { put, all } = layers(given, 13)
  const moles = troupe(given, all[MOLES])
  const wavers = troupe(given, all[BEHIND])
  const val = (a: readonly number[], i: number): number => a[i] ?? 0

  // ── in time ──
  const { steps, step, sound } = score(given)
  let now = 0.05
  const quick = Math.min(1, 3.4 / loaded.length)
  numbers.forEach((n, j) => {
    const rows = Math.ceil(n / row)
    const lasts = (0.4 + rows * 0.13) * quick
    step(now, lasts, (k) => (t.bed[j] = k), [j === 0 ? 'windup' : 'cog'])
    for (let r = 0; r < rows; r += 2)
      sound(now + lasts * ((r + 1) / (rows + 1)), [r % 4 ? 'dig' : 'thump'])
    now += lasts
    if (n % row) {
      step(now, 0.9, (k) => (t.after[j] = k), ['pop'])
      sound(now + 0.25, ['pop'], ['hiccup'])
      now += 0.75
    } else {
      step(now, 0.3, (k) => (t.tick[j] = k), ['peg'])
      now += 0.12
    }
  })
  if (end.right) {
    now += 0.25
    step(now, 0.7, (k) => (t.open = k), ['bloom', 4], ['bell'])
    step(now + 0.1, 1.6, (k) => (t.bees = k), ['dance'])
    now += 1.7
  } else if (behind !== null) {
    step(now + 0.1, 2, (k) => (t.wave = k), ['boing'])
    sound(now + 0.8, ['boing'])
    sound(now + 1.4, ['bounce'])
    now += 2.15
  } else now += 0.3
  step(now, 0.5, (k) => (t.close = k), ['slide'])
  now += 0.45
  step(now, most * 0.13, (k) => (t.marks = k * most))
  for (let m = 0; m < most; m++) sound(now + m * 0.13, ['stone', Math.min(9, m)])
  now += most * 0.13 + 0.05
  step(now, 0.6, (k) => (t.hang = k), ['card'])
  now += 0.6
  step(now, 0.35, (k) => (t.hero = k), ['write'])

  // ── drawing ──
  /** How many rows of a bed are planted, and where the planter is. */
  const rowsIn = (p: Grid, v: number): number => clamp01((v - 0.14) / 0.8) * p.rows
  /** A tray with its number on its front, as it stood by the planter. */
  const tray = (r: Rect, i: number, look?: 'glad'): string => {
    const n = g.trays[i] ?? 0
    const h = Math.min(r.h * 0.3, 52)
    const w = Math.min(r.w * 0.8, h * 2.5)
    return (
      trayAt({ ...r, h: r.h - h + 9 }, n, seed + i, look ? { look } : {}) +
      board({ x: r.x + (r.w - w) / 2, y: r.y + r.h - h, w, h }, n)
    )
  }
  /** GP-18: the one that was left behind, up on its toes, with both arms in the air. */
  function waver(q: Plan, line: Line): Sprite[] {
    if (behind === null || t.wave <= 0) return []
    const { open } = q
    const [w, h] = [Math.min(230, open.w * 0.4), Math.min(190, open.h * 0.5)]
    const e = clamp01(t.wave * 5)
    const jump =
      Math.abs(Math.sin(t.wave * Math.PI * 4)) * (1 - ease(clamp01((t.wave - 0.8) * 5))) * 34
    const big: Rect = {
      x: open.x + open.w / 2 - w / 2,
      y: open.y + open.h - h - 34 - jump + (1 - ease(e)) * 200,
      w,
      h,
    }
    const its = line.hung.find((o) => o.i === behind)?.r
    const to = its ? { ...its, h: its.h - 33 } : big
    const z = ease(t.hang)
    const r: Rect = {
      x: lerp(big.x, to.x, z),
      y: lerp(big.y, to.y, z),
      w: lerp(big.w, to.w, z),
      h: lerp(big.h, to.h, z),
    }
    const foot = r.y + r.h - 6
    const s = Math.sin(t.wave * Math.PI * 9) * 16
    const [l, rr, y] = [r.x + 4, r.x + r.w - 4, r.y + r.h * 0.45]
    const limb = (d: string): string =>
      path(d, { ink: '#12544c', w: 12 }) + path(d, { ink: '#6fd3c3', w: 5.6 })
    const legs = `M${f(r.x + r.w * 0.3)} ${f(foot - 10)}V${f(foot + 24)}h10M${f(r.x + r.w * 0.7)} ${f(foot - 10)}V${f(foot + 24)}h10`
    const arms = `M${f(l)} ${f(y)}Q${f(l - 34)} ${f(y - 10)} ${f(l - 26 + s)} ${f(y - 62)}M${f(rr)} ${f(y)}Q${f(rr + 34)} ${f(y - 10)} ${f(rr + 26 + s)} ${f(y - 62)}`
    const hand = (x: number): string =>
      path(`M${f(x)} ${f(y - 66)}h.1`, { ink: '#12544c', w: 26 }) +
      path(`M${f(x)} ${f(y - 66)}h.1`, { ink: '#fffdf4', w: 18 })
    const there = t.hang >= 1
    return [
      ...(t.hang > 0
        ? []
        : [
            {
              id: 'limbs',
              look: [f(s), f(foot)].join(),
              svg: () => limb(legs + arms) + hand(l - 26 + s) + hand(rr + 26 + s),
              at: '',
            },
          ]),
      {
        id: 'tray',
        look: there ? 'there' : 'glad',
        svg: () => tray(there ? r : { ...big, x: 0, y: 0 }, behind, 'glad'),
        at: there
          ? ''
          : `translate(${f(r.x)} ${f(r.y)}) scale(${(r.w / big.w).toFixed(3)} ${(r.h / big.h).toFixed(3)})`,
      },
    ]
  }
  function drawLine(q: Plan, line: Line): void {
    if (t.close <= 0) {
      put(LINE, [], () => '')
      put(HUNG, [], () => '')
      put(MATH, [], () => '')
      return
    }
    const { open } = q
    const { y, marks, hung } = line
    const size = Math.max(q.least * 1.1, Math.min(30, (open.w / marks.length) * 0.42))
    // Between which two marks the tray that has gaps hangs.
    const lost = end.kind === 'gaps' ? hung.find((o) => o.i === end.hero) : undefined
    put(
      LINE,
      [t.marks, t.hero, ...Object.values(open)],
      () => {
        const [a, b] = [open.x + 2, open.x + open.w - 4]
        const cord = `M${f(a)} ${f(y - 8)}Q${f((a + b) / 2)} ${f(y + 8)} ${f(b)} ${f(y - 8)}`
        const post = (x: number): string =>
          path(`M${f(x)} ${f(y - 24)}V${f(y + 30)}`, { ink: '#6e3c17', w: 13 }) +
          path(`M${f(x)} ${f(y - 22)}V${f(y + 28)}`, { ink: '#e8b368', w: 6 })
        let s = path(cord, { ink: '#6e3c17', w: 7 }) + path(cord, { ink: '#fff3da', w: 3 })
        s += post(a) + post(b)
        if (lost && t.hero > 0) {
          const under = Math.floor(lost.n / row)
          const [x0, x1] = [marks[under - 1]?.[1] ?? a, marks[under]?.[1] ?? b]
          s += `<g opacity="${f(t.hero)}">${path(`M${f(x0)} ${f(y)}H${f(x1)}`, { ink: BAD, w: 9 })}</g>`
        }
        for (const [k, [n, x]] of marks.entries()) {
          const pop = clamp01(t.marks - k)
          if (pop > 0)
            s +=
              path(`M${f(x)} ${f(y - 14)}V${f(y + 9)}`, { ink: '#6e3c17', w: 9 }) +
              path(`M${f(x)} ${f(y - 12)}V${f(y + 7)}`, { ink: '#ffc93c', w: 4 }) +
              at(x, y - 32, pop, tag(0, 0, String(n), size, GIVEN))
        }
        return s
      },
      ease(t.close),
    )
    const drop = ease(t.hang)
    put(
      HUNG,
      [t.hang > 0, ...Object.values(open)],
      () => {
        const cords = hung
          .map(({ x, r }) => `M${f(x)} ${f(y)}L${f(r.x + r.w / 2)} ${f(r.y + 6)}`)
          .join('')
        return t.hang <= 0
          ? ''
          : path(cords, { ink: '#6e3c17', w: 6 }) +
              path(cords, { ink: '#fff3da', w: 2.6 }) +
              hung
                .filter((o) => o.i !== behind)
                .map(({ i, r }) => tray({ ...r, h: r.h - 33 }, i))
                .join('')
      },
      drop,
    )
    all[HUNG]?.setAttribute('transform', `translate(0 ${f((drop - 1) * 40)})`)
    put(MATH, [t.hero, ...Object.values(open)], () =>
      t.hero <= 0
        ? ''
        : hung
            .map(({ i, n, r }) => {
              const whole = n % row === 0
              const low = n - (n % row)
              const text = whole
                ? `${String(n / row)} × ${String(row)}`
                : i === end.hero
                  ? `${String(low)} < ${String(n)} < ${String(low + row)}`
                  : ''
              if (!text) return ''
              const ts = Math.min(27, fit(text, r.w + 12, 40))
              const w = text.length * ts * 0.56 + 12
              const [tx, ty] = [r.x + r.w / 2, r.y + r.h - 12]
              return (
                `<g opacity="${f(t.hero)}">` +
                path(`M${f(tx - w / 2)} ${f(ty)}H${f(tx + w / 2)}`, {
                  ink: 'rgba(255,253,244,.92)',
                  w: ts * 1.15,
                }) +
                sign(tx, ty, text, ts, whole ? GOOD : BAD) +
                '</g>' +
                (whole && work.on[i] ? tick(r.x + r.w - 6, r.y + 8, 15, t.hero) : '')
              )
            })
            .join(''),
    )
  }

  return {
    steps,
    draw() {
      const q = plan()
      const beds = field(q.open, numbers, row)
      const where = Object.values(q.open)
      const seen = 1 - ease(clamp01(t.close * 1.6))
      const dim = seen * (behind === null ? 1 : 1 - 0.55 * clamp01(t.wave * 5))
      const line = lineOf(q.open, shown, row)
      put(
        FIELD,
        [...where],
        () =>
          beds
            .map((p, j) => {
              const w = Math.max(78, Math.min(120, p.c * row * 0.7))
              return (
                plot(p, j) +
                board(
                  { x: p.x + (p.c * row - w) / 2, y: p.y + p.rows * p.c + 13, w, h: 40 },
                  numbers[j] ?? 0,
                )
              )
            })
            .join(''),
        dim,
      )
      const done = beds.map((p, j) => Math.floor(rowsIn(p, val(t.bed, j)) + 0.001))
      beds.forEach((p, j) => {
        const n = numbers[j] ?? 0
        const rows = done[j] ?? 0
        const here = Math.min(n, rows * row)
        const holes = val(t.after, j) > 0 ? rows * row : here
        const pop = val(t.tick, j)
        put(
          ROWS + j,
          [...where, rows, holes, pop, t.open],
          () =>
            rows > 0
              ? bedBox(p, rows, row) +
                holesIn(p, rows, row, (i) => i < holes) +
                growing(p, here, t.open) +
                tick(p.x + p.c * row, p.y - 4, 17, pop)
              : '',
          dim,
        )
      })
      const j = Math.max(0, t.bed.length - 1)
      const p = beds[j]
      const v = val(t.bed, j)
      const last = j === beds.length - 1 && v >= 1
      put(
        DRIVE,
        [...where, j, v, last],
        () => {
          if (!p || last) return ''
          const from = beds[j - 1]
          const e = ease(clamp01(v / 0.14))
          const [x1, y1] = [p.x + (p.c * row) / 2, p.y + 0.5 * p.c]
          const [x0, y0] = from
            ? [from.x + (from.c * row) / 2, from.y + (from.rows - 0.5) * from.c]
            : [x1, y1 - 90]
          const r = rowsIn(p, v)
          const y =
            v < 0.14
              ? lerp(y0, y1, e) - Math.sin(e * Math.PI) * 50
              : y1 + Math.min(p.rows - 1, r) * p.c
          return at(lerp(x0, x1, e), y, 1, machine(row, p.c, r % 1, r * 0.5, true))
        },
        dim,
      )
      moles(
        beds.flatMap((p, j) => {
          const up = dim > 0 ? val(t.after, j) : 0
          return up > 0
            ? molesIn(p, numbers[j] ?? 0, p, up, seed).map((o) => ({
                ...o,
                id: `${String(j)} ${o.id}`,
              }))
            : []
        }),
      )
      all[MOLES]?.setAttribute('opacity', dim.toFixed(2))
      drawLine(q, line)
      wavers(waver(q, line))
      put(
        TOP,
        [t.bees],
        () =>
          t.bees <= 0
            ? ''
            : [0, 1, 2, 3, 4]
                .map((k) => {
                  const e = clamp01(t.bees * 1.2 - k * 0.06)
                  const x = lerp(
                    q.open.x + q.open.w + 50,
                    q.open.x + q.open.w * (0.1 + k * 0.19),
                    ease(e),
                  )
                  const y = q.open.y + 60 + k * 34 + Math.sin(e * 14 + k) * 44
                  return `<g transform="translate(${f(x)} ${f(y)}) scale(-1.3 1.3)">${bee(t.bees * 120)}</g>`
                })
                .join(''),
        seen,
      )
    },
  }
}
