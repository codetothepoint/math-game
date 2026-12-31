// A result on the track (specs/stalls/w04-festival-planner.md FV-17): each runner goes as far as its leg is, one after another.
import { box, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { comma } from '../shop/tens.ts'
import { scaleOf } from './along.ts'
import { picture, SIZE } from './pictures.ts'
import type { BoardAt, Plan } from './plan.ts'
import type { Layers } from './show-stage.ts'
import { part, smooth, type Script } from './timing.ts'
import { strongOf, tintOf } from './ticket.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const beat = (t: number): number => Math.round(t * 24) / 24
/** A heap of straw past the finish, its foot at 0, 0, about 90 wide. */
const heap = (hit: number): string =>
  path('M-46 0Q-48 -26 -26 -30Q-20 -52 2 -48Q22 -54 28 -32Q48 -28 46 0Z', {
    fill: '#f3c64c',
    w: 3.8,
  }) +
  path('M-30 -8l12 -9M-8 -12l10 -8M14 -8l12 -6M-20 -26l9 -7M4 -32l10 -6M22 -22l9 -3', {
    ink: '#c9931f',
    w: 3.4,
  }) +
  (hit > 0 && hit < 1
    ? Array.from({ length: 9 }, (_, i) =>
        path(
          `M${n(-30 + i * 8 + (i - 4) * 9 * hit)} ${n(-40 - (30 + ((i * 17) % 26)) * 4 * hit * (1 - hit))}l7 -4`,
          { ink: '#d9a22c', w: 4 },
        ),
      ).join('')
    : '')
/** A snail, who does get there. */
const snail = (t: number): string =>
  path(`M-24 0Q-26 -7 -14 -8H12Q20 -10 21 ${n(-20 + Math.sin(t * 5))}Q29 -20 27 -7Q25 0 14 0Z`, {
    fill: '#f0cf9a',
    w: 3,
  }) +
  oval(-4, -15, 14, 13, { fill: '#e8628f', w: 3.2 }) +
  path('M-4 -15m-7 0a7 6.6 0 1 1 7 6.6a4 4 0 1 1 1 -7', { ink: '#9c2f5a', w: 2.8 }) +
  path('M21 -19l-2 -9M26 -19l3 -8', { w: 2.4 }) +
  oval(19, -29, 2, 2, { w: 1.4, fill: '#2b2230' }) +
  oval(29.4, -28, 2, 2, { w: 1.4, fill: '#2b2230' })

export function raceShow(
  s: Script,
  p: Plan,
  boards: readonly BoardAt[],
  t: number,
  to: Layers,
): void {
  const { dp } = p
  const [at] = boards
  if (!at) return
  const sc = scaleOf(s, at, 0, dp)
  const { in: r } = at
  const [cap, sum] = [s.j.boards[0]?.cap ?? 0, s.v.sums[0] ?? 0]
  const e = s.ends[0]
  const k0 = e ? part(t, e) : 0
  const over = t >= s.why.at + s.why.for
  const laid = part(t, s.curtain)
  const strip = 20 * dp
  const y = r.y + r.h - strip
  const ground = y - 4 * dp
  const least = Math.min(...s.turns.map((q) => q.n)) * sc.z
  const k = Math.max(
    0.33 * dp,
    Math.min((ground - r.y - 2 * dp) / (SIZE.h + 14), (Math.max(least, 50 * dp) * 1.2) / SIZE.w),
  )
  // Where the finish is once it is known how long everything is.
  let line = ''
  for (let i = 0; r.y + (11 + i * 8) * dp <= y; i++)
    line += `M${n(sc.end - (i % 2 ? 8 : 0) * dp)} ${n(r.y + (3 + i * 8) * dp)}h${n(8 * dp)}v${n(8 * dp)}h${n(-8 * dp)}Z`
  to.back.put(
    'finish',
    0,
    0,
    box(sc.end - 8 * dp, r.y + 3 * dp, 16 * dp, y - r.y - 3 * dp, 0, {
      fill: '#fffaf0',
      ink: '#4a2318',
      w: 2.4 * dp,
    }) + path(line, { fill: '#33303a', w: 0 }),
    1,
    0,
    laid,
  )
  const last = s.turns.at(-1)
  for (const q of s.turns) {
    const f = q.i === null ? null : p.faces[q.i]
    if (!f) continue
    const id = String(q.i)
    const lane: Rect = { x: sc.x + q.from * sc.z, y, w: q.n * sc.z, h: strip }
    const u = part(t, q)
    const label = `${comma(q.n)} m`
    const fits = widthOf(label, 14 * dp, 700) < lane.w - 4 * dp
    const done = smooth(u) * lane.w
    to.back.put(
      `lane${id}`,
      0,
      0,
      box(lane.x, lane.y, lane.w, strip, 4 * dp, { fill: '#f3b98c', ink: '#4a2318', w: 2.4 * dp }) +
        (done > 1
          ? box(
              lane.x + 1.2 * dp,
              lane.y + 1.2 * dp,
              Math.max(0, done - 2.4 * dp),
              strip - 2.4 * dp,
              3 * dp,
              { fill: tintOf(q.i), w: 0 },
            )
          : '') +
        word(
          lane.x + lane.w / 2,
          lane.y + strip / 2 + 5 * dp,
          14 * dp,
          fits ? label : comma(q.n),
          u > 0 ? strongDark(q.i) : '#6e3c17',
        ),
      1,
      0,
      laid,
    )
    const running = u > 0 && u < 1
    // The one before stays where it handed over; the next stands ready a little further on.
    const x = lane.x + (u <= 0 ? 10 * dp * (q === s.turns[0] ? 0.4 : 1) : done)
    const late = q === last ? k0 : 0
    const puffed = q === last && sum < cap
    const past = q === last && sum > cap ? smooth(Math.min(1, late * 3)) : 0
    const hop =
      s.v.right && s.joy && t > s.joy.at && !over ? Math.abs(Math.sin(t * 9 + q.from)) * 12 * dp : 0
    const mood =
      t < q.at + q.for
        ? undefined
        : k0 > 0
          ? s.v.right
            ? 'glad'
            : q === last
              ? 'sad'
              : undefined
          : undefined
    to.mid.put(
      `run${id}`,
      x +
        past * 12 * dp +
        (s.v.right && q === last
          ? smooth(Math.min(1, late * 2)) * Math.max(24 * dp, r.h * 0.2)
          : 0),
      ground - hop + (puffed ? Math.sin(t * 14) * 1.4 * dp * (over ? 0 : late > 0 ? 1 : 0) : 0),
      picture(f.who, { t: running ? beat(t - q.at) : 0, go: running ? 1 : 0, mood }),
      k,
      past * 14,
      laid,
    )
  }
  if (sum > cap && k0 > 0) {
    const x = Math.min(sc.x + sum * sc.z + 14 * dp, at.all.x + at.all.w - 26 * dp)
    to.front.put(
      'heap',
      x,
      ground + 4 * dp,
      heap(over ? 1 : Math.min(1, k0 * 1.8)),
      Math.min(0.95 * dp, (ground - r.y) / 74),
      0,
      Math.min(1, k0 * 9),
    )
  }
  if (sum < cap && k0 > 0) {
    const from = sc.x + sum * sc.z
    const u = smooth(k0)
    const size = Math.min(1.1 * dp, Math.max(0.62 * dp, ((cap - sum) * sc.z) / 60))
    to.front.put(
      'snail',
      from + (sc.end - from) * (0.35 + 0.62 * u),
      ground + 3 * dp,
      snail(over ? 0 : beat(t)),
      size,
      0,
      Math.min(1, k0 * 6),
    )
  }
}
const strongDark = (i: number | null): string => (strongOf(i) === '#b58a00' ? '#6f5400' : '#33203a')
