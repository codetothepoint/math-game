// Fine Print's lessons (specs/stalls/w09-fine-print.md FP-30, FP-31): a school trip, with a bus that is paid once and a ticket and a
// lunch for each child, in amounts that no bill has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { chipWide } from '../shop/board.ts'
import { chipOf, MEANS, type Means } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, path, put, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import { INK, PAPER } from '../shop/world-09.ts'
import { BLANK, clear, stroke } from './chips.ts'

const HALO = '#e3edea'
const [BUS, FOUR, TICKET, LUNCH] = [
  chipOf('90', 'once'),
  chipOf('4', 'times'),
  chipOf('8', 'much'),
  chipOf('6', 'every'),
] as const
const COST: Script = [
  BUS,
  ' + ',
  FOUR,
  ' × (',
  { gap: 0.14 },
  TICKET,
  ' + ',
  LUNCH,
  { gap: 0.12 },
  ')',
]
/** Where in it the times sign, the ticket, the lunch and the end are. */
const [TIMES, SEAT, MEAL, END] = [3, 5, 7, 9]

/** A child of about 76 high, feet at 0, 0. */
const KIDS = [
  {
    skin: '#9a6246',
    line: '#3d1c24',
    hair: '#2a2030',
    top: '#e0a94a',
    leg: '#46506e',
    puffs: true,
  },
  {
    skin: '#efcdb2',
    line: '#7b4c48',
    hair: '#caa56a',
    top: '#5f8f8a',
    leg: '#54486a',
    puffs: false,
  },
  {
    skin: '#6f4534',
    line: '#2c1420',
    hair: '#2a1c28',
    top: '#c4705a',
    leg: '#3f5570',
    puffs: false,
  },
  {
    skin: '#d9ac84',
    line: '#6b3f38',
    hair: '#4c7186',
    top: '#9db98d',
    leg: '#4b4458',
    puffs: false,
  },
] as const
function kid(i: number, x: number, y: number, k: number): string {
  const c = KIDS[i % KIDS.length] ?? KIDS[0]
  // The last one wears a scarf, which goes round the face.
  const scarf = i % KIDS.length === 3
  return put(
    x,
    y,
    k,
    path('M-6 -4V-26M6 -4V-26', { ink: INK, w: 12 }) +
      path('M-6 -4V-26M6 -4V-26', { ink: c.leg, w: 8 }) +
      path('M-13 -1h11M2 -1h11', { ink: INK, w: 5 }) +
      path('M-13 -24L-14 -42Q-13 -51 0 -51T14 -42L13 -24z', { fill: c.top, ink: INK, w: 2.4 }) +
      path('M-14 -42L-19 -28M14 -42L19 -28', { ink: INK, w: 9 }) +
      path('M-14 -42L-19 -28M14 -42L19 -28', { ink: c.skin, w: 5 }) +
      (c.puffs
        ? dot(-13, -72, 7, { fill: c.hair, ink: INK, w: 2 }) +
          dot(13, -72, 7, { fill: c.hair, ink: INK, w: 2 })
        : '') +
      (scarf
        ? path('M-15 -52Q-17 -80 0 -80T15 -52Q0 -44 -15 -52z', { fill: c.hair, ink: INK, w: 2.2 }) +
          dot(0, -62, 10.5, { fill: c.skin, ink: c.line, w: 1.6 })
        : dot(0, -62, 13.5, { fill: c.skin, ink: c.line, w: 2 }) +
          path('M-13.6 -62Q-14 -77 0 -77T13.6 -62Q8 -70 -2 -70T-13.6 -62z', {
            fill: c.hair,
            ink: INK,
            w: 2,
          })) +
      dot(-4.4, -61, 1.7, { fill: INK }) +
      dot(4.4, -61, 1.7, { fill: INK }) +
      path('M-3.6 -55.6q3.6 3 7.2 0', { ink: c.line, w: 1.7 }),
  )
}
/** 150 wide and 76 high, its wheels on 0. */
const bus = (x: number, y: number, k: number): string => {
  let panes = ''
  for (let i = 0; i < 4; i++)
    panes += box(-66 + i * 27, -60, 21, 21, 3, { fill: '#cfe6ea', ink: INK, w: 2 })
  const wheel = (cx: number): string =>
    dot(cx, -9, 11, { fill: '#4b4458', ink: INK, w: 2.4 }) +
    dot(cx, -9, 4, { fill: '#cfc6d6', ink: INK, w: 1.8 })
  return put(
    x,
    y,
    k,
    path('M-76 -10V-62Q-76 -72 -66 -72H56Q66 -72 69 -62L76 -36V-10z', {
      fill: '#e9ae3c',
      ink: INK,
      w: 2.8,
    }) +
      path('M-74 -30H74', { ink: INK, w: 2 }) +
      panes +
      path('M46 -60H57Q60 -60 61 -57L66 -39H46z', { fill: '#cfe6ea', ink: INK, w: 2 }) +
      wheel(-44) +
      wheel(44),
  )
}
/** What something costs, with its name. */
const costWide = (name: string, amount: string, size: number): number =>
  wide(name, size) + chipWide(amount, size) + size * 1.3
function cost(
  x: number,
  y: number,
  size: number,
  [name, amount, means]: readonly [string, string, Means],
  k = 1,
  gone = 0,
): string {
  const w = costWide(name, amount, size)
  const h = size * 1.8
  const c = chipOf(amount, means)
  const [left, right] = [x - w / 2 + size * 0.5, x + w / 2 - size * 0.32 - size * 0.4]
  return (
    see(
      k * (1 - gone),
      box(x - w / 2, y - h / 2, w, h, size * 0.5, { fill: PAPER, ink: INK, w: 2 }) +
        text(x - w / 2 + size * 0.5, y, size, name, { at: 'start' }) +
        script([c], x + w / 2 - size * 0.32 - chipWide(amount, size), y, size),
    ) +
    (gone > 0
      ? see(
          gone,
          box(x - w / 2, y - h / 2, w, h, size * 0.5, { fill: BLANK, ink: '#a99db0', w: 2 }),
        ) +
        stroke(x - w / 2 - 3, y - h * 0.46, w + 6, h * 0.92, gone, size * 0.16) +
        see(
          gone,
          clear(
            text(left, y, size, name, { fill: '#5d4d6b', at: 'start' }) +
              text(right, y, size, amount, { fill: MEANS[means], at: 'end' }),
            size,
          ),
        )
      : '')
  )
}
const middle = (line: Script, x: number, y: number, size: number): string =>
  script(line, x - scriptSize(line, size).w / 2, y, size)
/** Where each part of a line starts and ends. */
function places(line: Script, x: number, size: number): (readonly [number, number])[] {
  let at = x - scriptSize(line, size).w / 2
  return line.map((m) => {
    const from = at
    at += scriptSize([m], size).w
    return [from, at] as const
  })
}
/** A bracket under (or over) a stretch, with its name. */
const bracket = (
  [l, r]: readonly [number, number],
  y: number,
  size: number,
  name: string,
  up = false,
): string => {
  const s = up ? -1 : 1
  return (
    path(`M${f(l)} ${f(y)}v${f(s * size * 0.36)}H${f(r)}v${f(-s * size * 0.36)}`, {
      ink: TERM,
      w: 3.6,
    }) + text((l + r) / 2, y + s * size * 1.15, size, name, { fill: TERM, halo: HALO })
  )
}

export const art: LessonArt = (book, page, whole, t, calm) => {
  // On a high page it stays together, in the middle.
  const h = Math.min(whole.h, whole.w * 1.02)
  const a: Rect = { x: whole.x, y: whole.y + (whole.h - h) / 2, w: whole.w, h }
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.max(14, Math.min(24, a.w * 0.045, a.h * 0.075))
  const big = fitScript([COST], { w: a.w * 0.94 }, Math.min(46, a.h * 0.17), 16)
  const col = Math.min(a.w / 4, a.h * 0.42)
  const kidAt = (i: number): number => cx + (i - 1.5) * col
  const tags = Math.min(size, (size * (col - 6)) / costWide('ticket', '8', size), 17)

  /** Four children, and under each what is paid for them. */
  const four = (
    top: number,
    high: number,
    seen: (i: number) => number,
    gone: (i: number) => number,
  ): string => {
    const k = Math.min((high - tags * 4.6) / 86, col / 52)
    const feet = top + (high - 86 * k - tags * 4.6) / 2 + 84 * k
    let s = ''
    for (let i = 0; i < 4; i++) {
      const x = kidAt(i)
      s +=
        kid(i, x, feet, k) +
        cost(x, feet + tags * 1.5, tags, ['ticket', '8', 'much'], seen(i)) +
        cost(x, feet + tags * 3.6, tags, ['lunch', '6', 'every'], seen(i), gone(i))
    }
    return s
  }

  if (book === 0 && page === 0) {
    const k = Math.min((a.h * 0.36) / 76, a.w / 300)
    const y = a.y + a.h * 0.04 + 76 * k
    const w = 152 * k
    const all = w + 14 + costWide('bus', '90', size)
    const x = cx - all / 2 + w / 2
    return (
      bus(x, y, k) +
      cost(
        cx + all / 2 - costWide('bus', '90', size) / 2,
        y - 40 * k,
        size,
        ['bus', '90', 'once'],
        step(0),
      ) +
      path(`M${f(a.x + 14)} ${f(y + 3)}H${f(a.x + a.w - 14)}`, { ink: '#a9bfba', w: 3 }) +
      four(
        y + 14,
        a.y + a.h - y - 20,
        (i) => step(1 + i * 0.6),
        () => 0,
      )
    )
  }
  if (book === 0 && page === 1) {
    const y = a.y + a.h * 0.2
    const at = places(COST, cx, big)
    const name = (i: number, words: string, means: Means): string => {
      const [l, r] = at[i] ?? [0, 0]
      return text((l + r) / 2, y + big * 1.12, Math.max(14, big * 0.5), words, {
        fill: MEANS[means],
      })
    }
    // Four of what is in the parentheses, one for each child.
    const mini: Script = [TICKET, ' + ', LUNCH]
    const each = Math.min(a.w / 4.05, 130)
    const ms = fitScript([mini], { w: each - 20 }, size * 1.15, 13)
    let s =
      middle(COST, cx, y, big) +
      name(0, 'bus', 'once') +
      name(2, 'children', 'times') +
      name(SEAT, 'ticket', 'much') +
      name(MEAL, 'lunch', 'every')
    const top = y + big * 1.9
    const mw = scriptSize(mini, ms).w + 14
    const k = Math.min((a.y + a.h - top - ms * 3) / 86, each / 56, 1.5)
    const feet = (top + a.y + a.h) / 2 - ms * 1.3 + 42 * k
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * each
      s += see(
        step(0.4 + i * 0.7),
        kid(i, x, feet, k) +
          box(x - mw / 2, feet + ms * 0.5, mw, ms * 2, ms * 0.6, {
            fill: PAPER,
            ink: INK,
            w: 2.2,
          }) +
          middle(mini, x, feet + ms * 1.5, ms),
      )
    }
    return s
  }
  if (book === 0) {
    const end = Math.min(big * 0.8, 30)
    const words: Script = [FOUR, ' × ', LUNCH, ' = 24 less']
    const last = fitScript([words], { w: a.w * 0.9 }, end, 16)
    return (
      four(
        a.y + a.h * 0.04,
        a.h * 0.72,
        () => 1,
        (i) => step(i * 0.6),
      ) + see(step(3), middle(words, cx, a.y + a.h * 0.89, last))
    )
  }
  if (page === 0) {
    const y = a.y + a.h * 0.47
    const at = places(COST, cx, big)
    const from = (i: number): number => at[i]?.[0] ?? 0
    const to = (i: number): number => at[i]?.[1] ?? 0
    // The parentheses belong to the second factor.
    const inner = from(TIMES) + scriptSize([' × '], big).w
    const under = y + big * 0.95
    const over = y - big * 0.95
    const n = Math.min(size, 20)
    return (
      middle(COST, cx, y, big) +
      see(step(0), bracket([from(0), to(0)], under, n, 'term')) +
      see(step(0.8), bracket([from(2), to(END)], under, n, 'term')) +
      see(step(2), bracket([from(2) - 4, to(2) + 4], over, n, 'factor', true)) +
      see(step(2.8), bracket([inner, to(END)], over, n, 'factor', true))
    )
  }
  if (page === 1) {
    const s1 = Math.min(a.h * 0.17, a.w * 0.1, 46)
    const y = a.y + a.h * 0.17
    const left: Script = [chipOf('n', 'times'), ' × ', chipOf('14', 'every'), '  =  ']
    const short: Script = [chipOf('14', 'every'), { gap: 0.06 }, chipOf('n', 'times')]
    const w = scriptSize(left, s1).w
    const all = w + scriptSize(short, s1).w
    const x = cx - all / 2
    const cw = chipWide('14', s1)
    const mid = x + w + cw / 2
    // One more child, 14 more.
    const u = Math.min(a.w / 7.2, 74)
    const h = Math.min(u * 0.44, a.h * 0.1)
    const top = a.y + a.h * 0.56
    let rows = ''
    for (let n = 1; n <= 3; n++) {
      const ry = top + (n - 1) * h * 1.35
      const x0 = cx - u * 1.9
      rows += see(
        step(0.9 + n * 0.7),
        text(x0 - 12, ry + h / 2, Math.max(14, h * 0.62), `n = ${String(n)}`, {
          fill: MEANS.times,
          at: 'end',
        }) +
          Array.from(
            { length: n },
            (_, i) =>
              box(x0 + i * u, ry, u - 4, h, 5, { fill: MEANS.every, ink: INK, w: 2 }) +
              text(x0 + i * u + u / 2 - 2, ry + h / 2, Math.max(13, h * 0.58), '14', {
                fill: '#fff',
              }),
          ).join('') +
          text(x0 + n * u + 8, ry + h / 2, Math.max(14, h * 0.66), String(14 * n), { at: 'start' }),
      )
    }
    return (
      script(left, x, y, s1) +
      see(step(0), script(short, x + w, y, s1)) +
      see(
        step(1),
        path(`M${f(mid)} ${f(y + s1 * 0.8)}v${f(s1 * 0.5)}`, { ink: TERM, w: 3.4 }) +
          text(
            Math.min(mid, a.x + a.w - wide('coefficient', size * 1.1) / 2 - 6),
            y + s1 * 1.3 + size * 0.8,
            size * 1.1,
            'coefficient',
            {
              fill: TERM,
              halo: HALO,
            },
          ),
      ) +
      rows
    )
  }
  // The parentheses as a box, which can be shut: then it is one number.
  const y0 = a.y + a.h * 0.26
  const y1 = a.y + a.h * 0.74
  const at = places(COST, cx, big)
  const [l, r] = [(at[TIMES]?.[0] ?? 0) + scriptSize([' × '], big).w, at[END]?.[1] ?? 0]
  const lid: Rect = { x: l - 1, y: y0 - big * 0.95, w: r - l + 6, h: big * 1.9 }
  const start = at[0]?.[0] ?? 0
  const shut: Script = [BUS, ' + ', FOUR, ' × ']
  const w1 = scriptSize(shut, big).w
  const bx = start + w1 + 2
  const down = step(1.2)
  return (
    see(step(0), box(lid.x, lid.y, lid.w, lid.h, 10, { fill: '#ffe9ae', ink: TERM, w: 3.4 })) +
    middle(COST, cx, y0, big) +
    see(
      down,
      path(`M${f((l + r) / 2)} ${f(lid.y + lid.h + 8)}V${f(y1 - big * 1.35)}m-8 -9l8 9l8 -9`, {
        ink: TERM,
        w: 3.6,
      }),
    ) +
    see(
      down,
      script(shut, start, y1, big) +
        box(bx, y1 - big * 0.95, lid.w, lid.h, 10, { fill: '#ffe9ae', ink: TERM, w: 3.4 }) +
        text(bx + lid.w / 2, y1, big * 1.1, '14') +
        text(bx + lid.w / 2, y1 + big * 0.95 + size * 0.85, size, 'one child', { fill: TERM }),
    )
  )
}
