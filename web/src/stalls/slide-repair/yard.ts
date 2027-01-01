// The slide and what it stands on (specs/stalls/w04-slide-repair.md SR-01): the tower, the blue half-pipe with its cracked ends, the
// pieces that go into it, and the sand that whoever comes off it lands in.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { go, type Ground } from './ground.ts'
import { at, INK, n, pt, RED } from './pen.ts'
import { norm, type Corner } from './rounds.ts'

export type Tint = readonly [fill: string, dark: string, ...rest: string[]]
export const PIPE: Tint = ['#3f8fdc', '#2566ab']
export const WHOLE: Tint = ['#f59a3c', '#c96d12']

/** A pipe along some places, its light side up. */
export function pipe(way: readonly Point[], thick: number, [fill, dark]: Tint): string {
  const d = `M${way.map(pt).join('L')}`
  const light = `M${way.map((p) => `${n(p.x)} ${n(p.y - thick * 0.14)}`).join('L')}`
  return (
    path(d, { w: thick, ink: INK }) +
    path(d, { w: thick - 7, ink: dark }) +
    path(light, { w: (thick - 7) * 0.68, ink: fill }) +
    path(`M${way.map((p) => `${n(p.x)} ${n(p.y - thick * 0.24)}`).join('L')}`, {
      w: thick * 0.09,
      ink: 'rgba(255,255,255,.6)',
    })
  )
}
/** A ring of bolts round a pipe, where two parts of it meet. `turn` winds them. */
export function ring(p: Point, dir: number, thick: number, turn = 0, ink = '#dfe5ec'): string {
  const h = thick * 0.66
  const w = thick * 0.34
  return at(
    p.x,
    p.y,
    box(-w / 2, -h, w, h * 2, w * 0.3, { fill: ink, w: 3 }) +
      [-0.52, 0.52]
        .map((k) =>
          at(
            0,
            h * k,
            path(`M${n(-w * 0.3)} 0H${n(w * 0.3)}`, { w: 2.6, ink: '#4a5564' }),
            1,
            turn * 360,
          ),
        )
        .join(''),
    1,
    -dir,
  )
}
/** The torn end of a pipe that goes off the way `dir`. */
function torn(p: Point, dir: number, thick: number): string {
  const h = thick / 2
  return at(
    p.x,
    p.y,
    path(
      `M${n(-h)} ${n(-h + 1.7)}H${n(h * 0.5)}L${n(h)} ${n(-h * 0.5)}L${n(h * 0.5)} ${n(-h * 0.16)}L${n(h * 1.1)} ${n(h * 0.2)}L${n(h * 0.5)} ${n(h * 0.5)}L${n(h * 0.86)} ${n(h - 1.7)}H${n(-h)}`,
      { fill: PIPE[0], ink: INK, w: 3.4 },
    ) +
      path(`M${n(-h)} ${n(-h + 4)}V${n(h - 4)}`, { ink: PIPE[0], w: 5 }) +
      // Its dark side is the lower one, whichever way it goes.
      path(
        Math.cos((dir * Math.PI) / 180) >= 0
          ? `M${n(-h * 1.1)} ${n(h * 0.62)}H${n(h * 0.5)}`
          : `M${n(-h * 1.1)} ${n(-h * 0.62)}H${n(h * 0.5)}`,
        { ink: PIPE[1], w: h * 0.36 },
      ),
    1,
    -dir,
  )
}
const DASH = 'stroke-dasharray="7 8"'
export const dashes = (from: Point, to: Point, w = 3.6, ink = RED): string =>
  path(`M${pt(from)}L${pt(to)}`, { ink: '#fff', w: w + 2.6, more: DASH }) +
  path(`M${pt(from)}L${pt(to)}`, { ink, w, more: DASH })

/** SR-11: the side a piece misses. It may lie on a piece of its own red, so it is in dashes on a white band. */
export const missing = (from: Point, to: Point): string =>
  path(`M${pt(from)}L${pt(to)}`, { ink: '#8a2312', w: 12.4 }) +
  path(`M${pt(from)}L${pt(to)}`, { ink: '#fff', w: 9.4 }) +
  path(`M${pt(from)}L${pt(to)}`, { ink: RED, w: 5, more: DASH })

/** The slide, without what goes into its corners. `mended`: which of them have a piece that fits; none yet where it is null. */
export function slide(
  g: Ground,
  corners: readonly Corner[],
  mended: readonly boolean[] | null,
): string {
  const { way, thick, miss } = g
  const pad = thick * 0.5
  let out = ''
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i], way[i + 1]] as [Point, Point]
    const dir = norm(
      corners[i]?.from === undefined ? (corners[i - 1]?.to ?? 0) : (corners[i]?.from ?? 0) + 180,
    )
    const back = miss + pad * 1.15
    // A piece is bolted to what comes down to it, and where it fits to what goes on from it too.
    const torn1 = i > 0 && mended?.[i - 1] !== true
    const torn2 = i + 2 < way.length && !mended
    const from = i === 0 ? a : go(a, dir, torn1 ? back : miss)
    const to = i + 2 === way.length ? b : go(b, dir + 180, torn2 ? back : miss)
    out += pipe([from, to], thick, PIPE)
    if (torn1) out += torn(from, dir + 180, thick)
    if (torn2) out += torn(to, dir, thick)
  }
  return out
}
/** SR-03: on over each gap, to where the sides meet. */
export const sides = (v: Point, c: Corner, far: number, near = 0): string =>
  [c.from, c.to].map((d) => dashes(go(v, d, near), go(v, d, far))).join('')
/** The ring where the red dot goes. */
export const target = (v: Point, r: number, lit: number): string =>
  oval(v.x, v.y, r + 4 + lit * 5, r + 4 + lit * 5, {
    fill: `rgba(255,255,255,${(0.35 + lit * 0.3).toFixed(2)})`,
    ink: '#fff',
    w: 5,
  }) +
  oval(v.x, v.y, r, r, { fill: 'rgba(255,255,255,.75)', ink: RED, w: 4.6 }) +
  oval(v.x, v.y, 4.2, 4.2, { fill: RED, w: 0 })
/** A piece in a corner, one of its ends along `a` and the other `deg` on from there. */
export const piece = (
  v: Point,
  a: number,
  deg: number,
  miss: number,
  thick: number,
  tint: Tint,
  turn = 0,
): string =>
  pipe([go(v, a, miss), v, go(v, a + deg, miss)], thick, tint) +
  ring(go(v, a, miss), a, thick, turn) +
  ring(go(v, a + deg, miss), a + deg, thick, turn)
/** One on a card, its first end flat to the right; `w` by `h` is all its room, from the middle of its foot. */
export function shown(deg: number, w: number, h: number, tint: Tint): string {
  const [x, y] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  // As long as its room lets it be, by its breadth and by its height.
  let thick = Math.max(11.5, Math.min(h * 0.34, 17))
  const long = Math.min(
    (w - thick - 6) / (1 + Math.max(0, -x)),
    (h - thick - 5) / Math.max(y, 0.01),
    w * 0.56,
  )
  thick = Math.max(9.5, Math.min(thick, long * 0.42))
  const left = Math.min(0, x * long)
  const c = { x: -(left + long) / 2, y: -thick / 2 - 3 - (h - thick - 5 - y * long) * 0.34 }
  return pipe([go(c, 0, long), c, go(c, deg, long)], thick, tint)
}

/** The tower with its ladder and deck; `s` is which way the slide goes from it. */
export function tower(g: Ground): string {
  const { tower: t, stand, k, face } = g
  const { y } = t
  const post = (x: number): string =>
    path(`M${n(x)} ${n(y)}V${n(stand)}`, { w: 11 * k }) +
    path(`M${n(x)} ${n(y)}V${n(stand)}`, { ink: '#e4573d', w: 11 * k - 6 })
  const [a, b] = [t.x + 9 * k, t.x + t.w - 9 * k]
  let rungs = ''
  for (let r = stand - 15 * k; r > y + 12 * k; r -= 17 * k) rungs += `M${n(a)} ${n(r)}H${n(b)}`
  const rail = face === 1 ? t.x + 3 * k : t.x + t.w - 3 * k
  return (
    oval((a + b) / 2, stand + 2, t.w * 0.72, 6 * k, { fill: 'rgba(140,95,40,.28)', w: 0 }) +
    path(rungs, { w: 6.4 * k }) +
    path(rungs, { ink: '#ffe2a6', w: 6.4 * k - 4 }) +
    post(a) +
    post(b) +
    // A rail behind whoever sits there.
    path(`M${n(rail)} ${n(y)}V${n(y - 46 * k)}`, { w: 9 * k }) +
    path(`M${n(rail)} ${n(y)}V${n(y - 46 * k)}`, { ink: '#e4573d', w: 9 * k - 5 }) +
    oval(rail, y - 48 * k, 6.4 * k, 6.4 * k, { fill: '#ffc93c', w: 3 }) +
    box(t.x - 4 * k, y, t.w + 8 * k, 11 * k, 4, { fill: '#ffc93c', w: 3.4 })
  )
}
/** The leg under where it runs out. */
export function leg(p: Point, g: Ground): string {
  const top = p.y + g.thick * 0.4
  if (g.stand - top < 6) return ''
  return (
    path(`M${n(p.x)} ${n(top)}V${n(g.stand)}`, { w: 10 * g.k }) +
    path(`M${n(p.x)} ${n(top)}V${n(g.stand)}`, { ink: '#e4573d', w: 10 * g.k - 5.6 })
  )
}
/** SR-18: the ground a slide that is pulled stands on: a line from where its foot goes to under the tower. */
export function earth(g: Ground): string {
  const y = g.stand
  const [l, r] = [Math.max(g.scene.x + 8, g.scene.x + g.scene.w * 0.05), g.tower.x + g.tower.w + 16]
  return (
    box(l, y, r - l, g.thick * 0.5 + 5, 0, { fill: '#f4d99a', w: 0 }) +
    path(`M${n(l)} ${n(y)}H${n(Math.min(r, g.scene.x + g.scene.w - 6))}`, {
      ink: '#8f5f1c',
      w: 4.4,
    })
  )
}
/** A soft shadow on the sand under all of it. */
export const shade = (g: Ground): string => {
  const xs = g.way.map((p) => p.x)
  const [l, r] = [Math.min(...xs), Math.max(...xs)]
  return oval((l + r) / 2, g.stand + 3, (r - l) / 2 + 8, 7 * g.k, {
    fill: 'rgba(140,95,40,.2)',
    w: 0,
  })
}
/** A heap of sand, `w` wide, its foot at 0, 0. */
export const heap = (w: number, h: number): string =>
  path(
    `M${n(-w / 2)} 0Q${n(-w * 0.34)} ${n(-h * 0.5)} ${n(-w * 0.2)} ${n(-h * 0.84)}Q0 ${n(-h * 1.16)} ${n(w * 0.2)} ${n(-h * 0.84)}Q${n(w * 0.36)} ${n(-h * 0.46)} ${n(w / 2)} 0Q0 ${n(h * 0.24)} ${n(-w / 2)} 0Z`,
    { fill: '#f6dc9c', ink: '#a9782c', w: 3.2 },
  ) +
  path(
    `M${n(-w * 0.18)} ${n(-h * 0.44)}h.1M${n(w * 0.06)} ${n(-h * 0.3)}h.1M${n(w * 0.2)} ${n(-h * 0.52)}h.1`,
    { ink: '#c9974a', w: 4 },
  )
/** Sand that flies up, `t` from 0 to 1. */
export const spray = (t: number, k: number): string =>
  t <= 0 || t >= 1
    ? ''
    : Array.from({ length: 11 }, (_, i) => {
        const a = ((18 + i * 14.4) * Math.PI) / 180
        const far = (34 + ((i * 37) % 23)) * k * t
        return oval(
          Math.cos(a) * far,
          -Math.sin(a) * far * 1.25 + 46 * k * t * t,
          (4.6 - t * 2.4) * k,
          (4 - t * 2) * k,
          { fill: '#f2d08a', ink: '#a9782c', w: 1.8 },
        )
      }).join('')
