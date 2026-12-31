// The rules of four colors (specs/games/w04-fairgrounds.md FF-101 to FF-106): a field of tents whose roofs touch, and their paint.
export type P2 = readonly [x: number, y: number]
/** Where the poles stand, on a field of 100 by 60, and what is painted already: tent → color. */
export interface Field {
  readonly poles: readonly P2[]
  readonly locked: Readonly<Record<number, number>>
}
export const SIZE: P2 = [100, 60]
export const COLORS = 4
/** The first can be done with three colors; every other needs all four (FF-104). */
export const FIELDS: readonly Field[] = [
  {
    poles: [[71, 36.5], [13.5, 45.5], [78.5, 12.5], [48.5, 17.5], [15, 17.5], [39.5, 37.5]], // prettier-ignore
    locked: {},
  },
  {
    poles: [[26, 42.5], [46, 30.5], [17, 22], [56, 10], [72, 34], [51, 48.5], [87.5, 20]], // prettier-ignore
    locked: { 6: 2 },
  },
  {
    poles: [[81, 18], [38, 48.5], [42.5, 32], [69.5, 36.5], [29.5, 12], [58, 13], [17.5, 45], [89, 43.5]], // prettier-ignore
    locked: { 5: 0, 7: 1 },
  },
  {
    poles: [[10.5, 37.5], [68, 29], [56.5, 46], [48.5, 32], [28, 21.5], [40.5, 47], [84, 42], [75.5, 9], [52.5, 11.5]], // prettier-ignore
    locked: { 0: 2, 6: 1, 8: 0 },
  },
  {
    poles: [[82, 49], [62, 12], [45.5, 34], [91.5, 31], [87.5, 14.5], [68.5, 32.5], [31, 14], [41.5, 49.5], [7.5, 19.5], [17, 39]], // prettier-ignore
    locked: { 1: 2, 3: 3, 7: 0 },
  },
  {
    poles: [[22, 42], [53.5, 51.5], [24.5, 26], [40, 23], [57, 33], [70.5, 14.5], [55, 9], [29, 8.5], [38.5, 35.5], [82.5, 33.5], [12.5, 21.5], [82.5, 44]], // prettier-ignore
    locked: { 0: 1, 5: 3, 7: 2 },
  },
]
export type Paint = readonly (number | null)[]
export interface Fair {
  readonly field: number
  /** Each tent's color, or null for bare canvas. */
  readonly paint: Paint
}
/** The stretch of roof that two tents share, from end to end. */
export interface Seam {
  readonly i: number
  readonly j: number
  readonly a: P2
  readonly b: P2
}
export const fieldOf = (f: Fair): Field => FIELDS[f.field] ?? (FIELDS[0] as Field)

/** Every tent's roof: all that is nearer to its pole than to any other. */
export function roofs(poles: readonly P2[]): P2[][] {
  const [w, h] = SIZE
  return poles.map((a, i) => {
    let roof: P2[] = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ]
    poles.forEach((b, j) => {
      if (i === j) return
      const past = ([x, y]: P2): number =>
        (x - (a[0] + b[0]) / 2) * (b[0] - a[0]) + (y - (a[1] + b[1]) / 2) * (b[1] - a[1])
      roof = roof.flatMap((p, k): P2[] => {
        const q = roof[(k + 1) % roof.length] as P2
        const [u, v] = [past(p), past(q)]
        const t = u / (u - v)
        return [
          ...(u <= 0 ? [p] : []),
          ...(u < 0 !== v < 0
            ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as const]
            : []),
        ]
      })
    })
    return roof
  })
}

/** Where roofs meet along an edge. Two that meet only at a corner don't touch (FF-102). */
export function seams(all: readonly (readonly P2[])[]): Seam[] {
  const close = (p: P2, q: P2): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01
  const found: Seam[] = []
  all.forEach((roof, i) => {
    roof.forEach((a, k) => {
      const b = roof[(k + 1) % roof.length] as P2
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) return
      all.forEach((other, j) => {
        if (j <= i) return
        // the other goes round it the opposite way
        if (other.some((c, m) => close(c, b) && close(other[(m + 1) % other.length] as P2, a)))
          found.push({ i, j, a, b })
      })
    })
  })
  return found
}
const SEAMS = FIELDS.map((f) => seams(roofs(f.poles)))
export const seamsOf = (f: Fair): readonly Seam[] => SEAMS[f.field] ?? []

export const fresh = (field: number): Fair => ({
  field,
  paint: (FIELDS[field]?.poles ?? []).map((_, i) => FIELDS[field]?.locked[i] ?? null),
})
export const NEW: Fair = fresh(0)
export const next = (f: Fair): Fair => fresh((f.field + 1) % FIELDS.length)
/** It has its color from the start, and keeps it (FF-103). */
export const isKept = (f: Fair, tent: number): boolean => fieldOf(f).locked[tent] !== undefined

/** The seams where both sides are the same color. */
export const clashes = (f: Fair): Seam[] =>
  seamsOf(f).filter(({ i, j }) => f.paint[i] !== null && f.paint[i] === f.paint[j])
export const painted = (f: Fair): number => f.paint.filter((c) => c !== null).length
export const isDone = (f: Fair): boolean => painted(f) === f.paint.length && !clashes(f).length

/** A tent gets a color, or goes back to bare canvas. */
export const brush = (f: Fair, tent: number, color: number | null): Fair =>
  isKept(f, tent) || f.paint[tent] === undefined
    ? f
    : { ...f, paint: f.paint.map((c, i) => (i === tent ? color : c)) }
/** A tap: its own color once more takes it off again (FF-101). */
export const tap = (f: Fair, tent: number, color: number): Fair =>
  brush(f, tent, f.paint[tent] === color ? null : color)

/** Which tent is at a place on the field; near its edge, the nearest one. */
export function tentAt(f: Fair, [x, y]: P2): number {
  let [best, least] = [-1, Infinity]
  fieldOf(f).poles.forEach((p, i) => {
    const d = Math.hypot(p[0] - x, p[1] - y)
    if (d < least) [best, least] = [i, d]
  })
  return best
}

/** Kept as `field:colors`, a dash for bare canvas (FF-106). */
export const write = (f: Fair): string =>
  `${String(f.field)}:${f.paint.map((c) => c ?? '-').join('')}`
export function read(text: string): Fair | null {
  const [, n, cs] = /^(\d):([-0-3]+)$/.exec(text) ?? []
  const start = fresh(Number(n))
  if (!cs || cs.length !== start.paint.length) return null
  const paint = [...cs].map((c) => (c === '-' ? null : Number(c)))
  return paint.every((c, i) => !isKept(start, i) || c === start.paint[i])
    ? { field: start.field, paint }
    : null
}
