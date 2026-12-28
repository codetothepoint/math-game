// Clock Tower's lessons: a kangaroo on a numbered path (specs/stalls/w04-clock-tower.md CL-21, CL-22), at a start and a rule that no
// round has.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM, WARM } from '../shop/look.ts'
import { hop } from './card.ts'
import { BRASS, VIOLET } from './gear.ts'

const f = (v: number): string => v.toFixed(1)
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : `<g opacity="${Math.min(1, k).toFixed(2)}">${inner}</g>`

/** She faces right, about 100 high, her feet on 0, 0. In the air her legs are behind her. */
export function kangaroo(air = 0): string {
  const fur = '#d98a4e'
  const pale = '#f8dcb4'
  const legs = air > 0.1
  return (
    // The tail, long enough to sit on.
    path(
      legs
        ? 'M-14 -26Q-40 -22 -62 -34Q-66 -40 -58 -41Q-38 -36 -16 -42Z'
        : 'M-14 -26Q-34 -16 -52 -2Q-62 2 -62 -5Q-44 -22 -18 -42Z',
      { fill: fur, w: 3.8 },
    ) +
    (legs
      ? path('M-10 -28Q-30 -18 -36 -6L-46 4L-34 6L-26 -4Q-12 -10 4 -20Z', { fill: fur, w: 3.8 })
      : path('M-16 -28Q-22 -10 -10 -4H18Q24 -1 18 0H-16Q-24 -2 -22 -12Z', { fill: fur, w: 3.8 })) +
    path('M-20 -24Q-24 -46 -4 -58Q8 -66 14 -58Q18 -42 14 -26Q8 -10 -6 -11Q-18 -12 -20 -24Z', {
      fill: fur,
      w: 3.8,
    }) +
    path('M14 -52Q17 -38 12 -26Q8 -16 -1 -16Q-4 -32 6 -46Z', { fill: pale, w: 0 }) +
    // Somebody comes along.
    oval(6, -33, 7, 6.6, { fill: '#e7a164', w: 2.8 }) +
    path('M1 -38L-2 -46L5 -40M9 -39L13 -46L13 -37', { fill: '#e7a164', w: 2.6 }) +
    oval(8.6, -34, 1.2, 1.6, { fill: INK, w: 0 }) +
    path('M-7 -27Q3 -22 14 -29Q14 -14 2 -14Q-7 -15 -7 -27Z', { fill: pale, w: 3 }) +
    path(air > 0.1 ? 'M12 -50Q24 -50 30 -58' : 'M12 -50Q24 -46 27 -38', { ink: INK, w: 9.4 }) +
    path(air > 0.1 ? 'M12 -50Q24 -50 30 -58' : 'M12 -50Q24 -46 27 -38', { ink: fur, w: 3.6 }) +
    path('M2 -60Q4 -78 14 -82Q30 -88 36 -76Q48 -74 48 -68Q46 -60 32 -61Q22 -60 14 -52Z', {
      fill: fur,
      w: 3.8,
    }) +
    path('M12 -80Q2 -98 6 -108Q18 -102 20 -83ZM20 -83Q18 -102 26 -110Q34 -100 28 -83Z', {
      fill: fur,
      w: 3.6,
    }) +
    path('M11 -87Q7 -96 9 -100M24 -88Q23 -98 26 -102', { ink: WARM, w: 3.4 }) +
    oval(45.5, -71, 3.6, 3, { fill: INK, w: 0 }) +
    oval(28, -75, 2.9, 3.8, { fill: INK, w: 0 }) +
    path('M34 -65Q39 -62 44 -65', { w: 2.4 }) +
    oval(26, -67, 3.6, 2.4, { fill: '#f0a08a', w: 0 })
  )
}

interface Path {
  readonly x: number
  readonly u: number
  readonly y: number
  /** The last stone. */
  readonly to: number
}
const xOf = (p: Path, v: number): number => p.x + (v - 0.5) * p.u
/** Stones in a row from 1 on, the lit ones with their numbers big under them. */
function stones(p: Path, lit: readonly number[], size: number, hue = BRASS): string {
  let s = ''
  for (let v = 1; v <= p.to; v++) {
    const on = lit.includes(v)
    s += oval(xOf(p, v), p.y, p.u * 0.44, Math.min(p.u * 0.26, 13), {
      fill: on ? hue.body : '#e6ddcf',
      ink: on ? INK : '#b3a48f',
      w: on ? 3.6 : 2.6,
    })
    if (on) s += sign(xOf(p, v), p.y + size * 1.15, String(v), size)
  }
  return s
}
/** Where she is on the way through `stops`: `t` counts the jumps. */
function jumping(p: Path, stops: readonly number[], t: number, high: number, k: number): string {
  const i = clamp(Math.floor(t), 0, stops.length - 1)
  const [a, b] = [stops[i] ?? 0, stops[i + 1] ?? stops[i] ?? 0]
  const g = clamp(t - i, 0, 1)
  const air = b > a ? Math.sin(g * Math.PI) : 0
  const x = xOf(p, a + (b - a) * (g * g * (3 - 2 * g)))
  return `<g transform="translate(${f(x)} ${f(p.y - 5 - air * high)}) rotate(${f(-(0.5 - g) * air * 26)}) scale(${k.toFixed(3)})">${kangaroo(air)}</g>`
}
/** `high`: its pole reaches over the hop beside it. */
const flagAt = (x: number, y: number, high: number, wide: number): string =>
  path(`M${f(x)} ${f(y)}v${f(-high)}`, { w: 8 }) +
  path(`M${f(x)} ${f(y)}v${f(-high)}`, { ink: '#fffaf0', w: 3 }) +
  path(`M${f(x + 2)} ${f(y - high)}l${f(wide)} ${f(wide * 0.36)}l${f(-wide)} ${f(wide * 0.36)}Z`, {
    fill: '#e4573d',
    w: 3.4,
  })

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const run = (from: number, ms: number): number => (calm ? 9 : Math.max(0, (t - from) / ms))
  const size = clamp(Math.min(a.w * 0.055, a.h * 0.11), 17, 32)

  if (book === 0 && page < 2) {
    const stops = [2, 7, 12, 17]
    const p: Path = { x: a.x + 4, u: (a.w - 8) / 18.4, y: a.y + a.h * (page ? 0.6 : 0.72), to: 18 }
    const k = clamp(Math.min((a.h * 0.42) / 108, (p.u * 3.8) / 100), 0.5, 1.5)
    const high = Math.min(a.h * 0.2, p.u * 2)
    const gone = Math.min(run(350, 620), 3)
    const arcs = [0, 1, 2]
      .map((i) =>
        fade(
          clamp((gone - i) * 3 - 1.6, 0, 1),
          hop(
            xOf(p, stops[i] ?? 0) + 5,
            xOf(p, stops[i + 1] ?? 0) - 5,
            p.y - 16,
            Math.min(high * 0.95, a.h * 0.2),
            page ? '+5' : '5 more',
            size * (page ? 0.86 : 0.74),
            page ? TERM : '#5a4a3c',
          ),
        ),
      )
      .join('')
    if (page === 0) {
      const seen = stops.filter((_, i) => gone >= i)
      return stones(p, seen, size) + arcs + jumping(p, stops, gone, high * 1.5, k)
    }
    const text = 'Start at 2, add 5'
    const big = clamp((a.w * 0.62) / widthOf(text, 1, 700), 18, size * 1.35)
    const w = widthOf(text, big, 700) + big * 1.6
    const y = a.y + a.h - big * 1.15
    return (
      stones(p, stops, size) +
      arcs +
      fade(
        step(4, 480),
        path(
          `M${f(xOf(p, 17) + 6)} ${f(p.y - 18)}q${f(p.u * 0.7)} ${f(-high)} ${f(p.u * 1.5)} ${f(-high * 1.25)}`,
          { ink: TERM, w: 4, more: 'stroke-dasharray="7 8"' },
        ),
      ) +
      flagAt(xOf(p, 2), p.y - 2, high * 0.95 + 24 + size * 1.7, clamp(k * 40, 26, 54)) +
      fade(
        step(3),
        box(cx - w / 2, y - big * 0.86, w, big * 1.72, 12, {
          fill: '#fffaf0',
          ink: '#256b57',
          w: 4,
        }) + sign(cx, y, text, big, '#1463a8'),
      )
    )
  }
  if (book === 0) {
    const row = a.h / 2
    const u = Math.min((a.w - 30) / 9.4, 74)
    return (
      [
        { stops: [2, 4, 6], name: '+2', hue: BRASS },
        { stops: [2, 4, 8], name: '×2', hue: VIOLET },
      ] as const
    )
      .map(({ stops, name, hue }, i) => {
        const p: Path = { x: cx - u * 4.5, u, y: a.y + row * (i + 1) - size * 1.9, to: 9 }
        const high = Math.min(row * 0.34, u * 0.7)
        const arc = (j: number): string =>
          hop(
            xOf(p, stops[j] ?? 0) + 5,
            xOf(p, stops[j + 1] ?? 0) - 5,
            p.y - 14,
            high,
            name,
            size * 0.86,
            hue.dark,
          )
        const last = stops[2]
        return (
          stones(p, step(2) > 0.5 ? stops : stops.slice(0, 2), size, hue) +
          fade(step(0), arc(0)) +
          fade(step(2), arc(1)) +
          fade(
            step(3),
            oval(xOf(p, last), p.y + size * 1.15, size * 0.8, size * 0.72, { ink: TERM, w: 4.4 }),
          )
        )
      })
      .join('')
  }

  const terms = [2, 7, 12, 17]
  if (page < 2) {
    const cw = Math.min(a.w / 4.3, 150)
    const s = Math.min(cw * 0.62, a.h * 0.24)
    const x = (i: number): number => cx + (i - 1.5) * cw
    const y = a.y + a.h * (page ? 0.5 : 0.54)
    const word = clamp(size * 0.95, 17, 28)
    const tile = (i: number, fill: string, ink: string, k: number): string =>
      fade(
        k,
        box(x(i) - s * 0.68, y - s * 0.62, s * 1.36, s * 1.24, s * 0.24, { fill, ink, w: 4.4 }) +
          sign(x(i), y, String(terms[i]), s * 0.74, page ? '#fff' : INK),
      )
    if (page === 0)
      return (
        terms.map((_, i) => tile(i, '#fffaf0', '#8a5426', 1)).join('') +
        [0, 1, 2]
          .map((i) =>
            fade(
              step(2),
              hop(
                x(i) + 8,
                x(i + 1) - 8,
                y - s * 0.72,
                Math.min(a.h * 0.13, 40),
                '+5',
                size * 0.84,
                TERM,
              ),
            ),
          )
          .join('') +
        fade(
          step(3),
          sign(
            cx,
            y - s * 0.72 - Math.min(a.h * 0.13, 40) - size * 1.35,
            'the rule: add 5',
            word,
            TERM,
          ),
        ) +
        fade(
          step(0),
          path(
            terms.map((_, i) => `M${f(x(i))} ${f(y + s * 0.74)}V${f(y + s * 0.74 + 14)}`).join('') +
              `M${f(x(0))} ${f(y + s * 0.74 + 14)}H${f(x(3))}M${f(cx)} ${f(y + s * 0.74 + 14)}v12`,
            { ink: LIT, w: 4 },
          ) + sign(cx, y + s * 0.74 + 28 + word * 0.6, 'four terms', word, '#0f6d61'),
        )
      )
    return terms
      .map((v, i) => {
        const even = v % 2 === 0
        return (
          tile(i, even ? LIT : WARM, even ? '#0f6d61' : '#a8325e', 1) +
          fade(
            step(i),
            sign(
              x(i),
              y + s * 0.62 + word * 0.95,
              even ? 'even' : 'odd',
              word,
              even ? '#0f6d61' : '#a8325e',
            ),
          )
        )
      })
      .join('')
  }
  // Towers of blocks, each twice as high as the last.
  const all = [2, 4, 8, 16]
  const foot = a.y + a.h - size * 1.7
  const b = Math.min((foot - a.y - size * 0.9) / 16, a.w / 13)
  const w = Math.min(a.w / 4.6, 130)
  return (
    path(`M${f(cx - w * 2.05)} ${f(foot + 2)}H${f(cx + w * 2.05)}`, { ink: '#8a5426', w: 5 }) +
    all
      .map((v, i) => {
        const x = cx + (i - 1.5) * w
        const bw = Math.max(b * 1.5, 20)
        let s = ''
        for (let j = 0; j < v; j++) {
          const fresh = j >= v / 2 && i > 0
          s += box(x - bw / 2, foot - (j + 1) * b, bw, b, Math.min(3, b * 0.2), {
            fill: fresh ? VIOLET.body : VIOLET.light,
            ink: INK,
            w: Math.min(3, b * 0.22),
          })
        }
        const jump =
          i > 0
            ? fade(
                step(i + 1, 480),
                path(
                  `M${f(x - bw * 0.72)} ${f(foot - (v / 2) * b)}V${f(foot - v * b)}m-5 7l5 -7l5 7`,
                  { ink: TERM, w: 4 },
                ) +
                  sign(
                    x - bw * 0.72 - size * 0.86,
                    foot - v * b * 0.75,
                    `+${String(v / 2)}`,
                    size * 0.95,
                    TERM,
                  ),
              )
            : ''
        return fade(step(i, 420), s + sign(x, foot + size * 0.95, String(v), size)) + jump
      })
      .join('')
  )
}
