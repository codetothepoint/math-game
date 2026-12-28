// The Savings Office's lessons (specs/stalls/w09-savings-office.md SO-30, SO-31): a photocopier that makes a picture bigger, never
// money, and then what growing the growth is called and how it is written (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { chipOf, MEANS } from '../shop/hollow.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, path, put, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import { GOLD, INK } from '../shop/world-09.ts'
import { LESSON_MATH } from './words.ts'

const BACK = '#e3edea'
type P = readonly [x: number, y: number]
/** An arrow that bends over `by`. */
function arrow(from: P, by: P, to: P, ink: string, w = 3.4): string {
  const turn = Math.atan2(to[1] - by[1], to[0] - by[0])
  const tip = (d: number): string =>
    `${f(to[0] - Math.cos(turn + d) * 11)} ${f(to[1] - Math.sin(turn + d) * 11)}`
  return path(
    `M${f(from[0])} ${f(from[1])}Q${f(by[0])} ${f(by[1])} ${f(to[0])} ${f(to[1])}M${tip(0.5)}L${f(to[0])} ${f(to[1])}L${tip(-0.5)}`,
    { ink, w },
  )
}
/** The picture that is copied: a hill, a sun and a bird, 100 by 76. It is the same one, bigger. */
const VIEW =
  box(0, 0, 100, 76, 3, { fill: '#bfe0ea' }) +
  dot(76, 20, 9, { fill: '#f4bd4e' }) +
  path('M0 58Q22 26 46 50Q66 30 100 54V73q0 3 -3 3H3q-3 0 -3 -3z', { fill: '#6fae8d' }) +
  path('M0 66Q40 52 100 68V73q0 3 -3 3H3q-3 0 -3 -3z', { fill: '#3f8a72' }) +
  path('M24 24q5 -6 9 0q4 -6 9 0', { ink: INK, w: 2.4 })
/** It hangs from x on a foot at y. `lit`: how much of its width, from the right, is what came new. */
function picture(x: number, y: number, w: number, lit = 0): string {
  const k = w / 100
  return (
    put(x, y - 76 * k, k, VIEW) +
    (lit > 0
      ? box(x + w - lit, y - 76 * k, lit, 76 * k, 1, { fill: 'rgba(240,178,60,.62)' })
      : '') +
    box(x, y - 76 * k, w, 76 * k, 3, { ink: INK, w: 2.8 })
  )
}
/** How wide it is, on a ruler under it. */
const ruler = (x: number, y: number, w: number, words: string, size: number, ink = INK): string =>
  path(`M${f(x)} ${f(y - 5)}v10M${f(x + w)} ${f(y - 5)}v10M${f(x)} ${f(y)}h${f(w)}`, {
    ink,
    w: 2.6,
  }) + text(x + w / 2, y + size * 0.95, size, words, { fill: ink })
/** The copier, about 90 wide, standing on y with its middle at x. */
const copier = (x: number, y: number, k: number, words: string): string =>
  put(
    x,
    y,
    k,
    box(-42, -52, 84, 52, 6, { fill: '#f7f1e4', ink: INK, w: 2.8 }) +
      box(-46, -64, 92, 14, 5, { fill: '#4f7388', ink: INK, w: 2.8 }) +
      box(20, -60, 14, 5, 2, { fill: '#8fd0d8' }) +
      path('M-32 -8H32', { ink: INK, w: 4 }) +
      box(-34, -44, 68, 27, 8, { fill: MEANS.every, ink: INK, w: 2.2 }) +
      text(0, -30.5, 19, words, { fill: '#fff' }),
  )

/** Level with each other in the middle of the page: a picture, the copier, and the picture that comes out. */
function copying(
  a: { x: number; y: number; w: number; h: number },
  size: number,
  { from, to, foot, k }: { from: number; to: number; foot: number; k: (i: number) => number },
  high: number,
): { svg: string; x1: number; u: number } {
  const mid = Math.min(110, a.w * 0.26)
  const u = Math.min((a.w - mid - 34) / (from + to), (high - size * 1.8) / (to * 0.76), 1.7)
  const all = (from + to) * u + mid + 20
  const x0 = a.x + (a.w - all) / 2
  const xc = x0 + from * u + 10 + mid / 2
  const x1 = xc + mid / 2 + 10
  return {
    svg:
      picture(x0, foot, from * u) +
      ruler(x0, foot + 14, from * u, String(from), size) +
      copier(xc, foot, mid / 94, '× 1.1') +
      see(k(0), picture(x1, foot, to * u, (to - from) * u * k(1))) +
      see(k(0), ruler(x1, foot + 14, to * u, String(to), size)),
    x1,
    u,
  }
}
const chips: Readonly<Record<string, ReturnType<typeof chipOf>>> = {
  '100': chipOf('100', 'much'),
  '1.1': chipOf('1.1', 'every'),
  '121': chipOf('121', 'goal'),
}
/** `100 × 1.1^2 = 121` as it is drawn: its numbers on chips, what `^` raises raised. */
function line(math: string): Script {
  return math.split(' ').flatMap((t, i): Script => {
    const gap = i > 0 ? [{ gap: 0.3 }] : []
    const [base = '', up] = t.split('^')
    const own = chips[base] ?? base
    return up ? [...gap, own, { up: [chipOf(up, 'times')] }] : [...gap, own]
  })
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(15, Math.min(25, a.w * 0.052, a.h * 0.08))
  const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
  const name = (x: number, y: number, words: string, k = 1, fill = INK, big = 1): string =>
    see(k, text(x, y, size * big, words, { fill, halo: BACK }))
  const middle = (it: Script, y: number, most: number, w = a.w - 16): string => {
    const s = fitScript([it], { w }, most, 15)
    return script(it, cx - scriptSize(it, s).w / 2, y, s)
  }

  if (book === 0 && page === 0) {
    const high = Math.min(a.h * 0.8, a.w * 0.62)
    const foot = cy + high * 0.28
    const it = copying(a, size, { from: 100, to: 110, foot, k: (i) => step(i) }, high)
    const [x, y] = [it.x1 + 105 * it.u, foot - 110 * 0.76 * it.u]
    return it.svg + name(x - size * 0.4, y - size * 0.9, '+10', step(1), '#8a5a12', 1.05)
  }
  if (book === 0 && page === 1) {
    const high = Math.min(a.h * 0.5, a.w * 0.55)
    const foot = a.y + a.h * 0.5
    const it = copying(a, size, { from: 110, to: 121, foot, k: (i) => (i ? 0 : step(0)) }, high)
    // Under it all of the 121, part by part, with most of the 100 left out: the last 1 is what the new 10 brought.
    const short = Math.min(130, a.w * 0.27)
    const u = Math.min((a.w - 24 - short) / 21, 13)
    const [x0, h] = [cx - (short + 21 * u) / 2, size * 1.8]
    const y = Math.min(a.y + a.h - h - size * 2.4, foot + size * 4.4)
    const part = (from: number, w: number, fill: string, words: string, k: number): string =>
      see(
        k,
        box(x0 + from, y, w, h, 2, { fill, ink: INK, w: 2.2 }) +
          (words ? text(x0 + from + w / 2, y + h / 2, size, words, { fill: '#fff' }) : ''),
      )
    const gap = x0 + short * 0.8
    const end = x0 + short + 20.5 * u
    const k = step(4, 420)
    return (
      it.svg +
      part(0, short, MEANS.much, '', step(1, 420)) +
      see(
        step(1, 420),
        text(x0 + short * 0.38, y + h / 2, size, '100', { fill: '#fff' }) +
          path(`M${f(gap)} ${f(y - 4)}l6 ${f(h / 3 + 2)}l-9 ${f(h / 3)}l6 ${f(h / 3 + 6)}`, {
            ink: BACK,
            w: 7,
          }),
      ) +
      part(short, 10 * u, MEANS.every, '10', step(2, 420)) +
      part(short + 10 * u, 10 * u, MEANS.every, '10', step(3, 420)) +
      part(short + 20 * u, u, GOLD, '', k) +
      see(k, path(`M${f(end)} ${f(y + h + 8)}v${f(size * 0.5)}`, { ink: '#8a5a12', w: 3 })) +
      name(end, y + h + size * 1.45, '1', k, '#8a5a12', 1.3)
    )
  }
  if (book === 0 && page === 2) {
    // The three pictures one after another, each step the same.
    const gap = a.w * 0.12
    const u = Math.min((a.w - 2 * gap - 16) / 331, (a.h * 0.42) / 92)
    const x0 = cx - (331 * u + 2 * gap) / 2
    const foot = cy - size * 0.2
    let x = x0
    let s = ''
    const tops: P[] = []
    ;[100, 110, 121].forEach((w) => {
      s += picture(x, foot, w * u) + text(x + (w * u) / 2, foot + size, size, String(w))
      tops.push([x + (w * u) / 2, foot - 76 * (w / 100) * u - 5])
      x += w * u + gap
    })
    for (const i of [0, 1]) {
      const [p, q]: [P, P] = [tops[i] ?? [0, 0], tops[i + 1] ?? [0, 0]]
      const by: P = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - size * 2.3]
      s +=
        see(step(i), arrow(p, by, [q[0] - 4, q[1]], MEANS.every)) +
        name(by[0], by[1] + size * 0.35, '× 1.1', step(i), MEANS.every)
    }
    return s + see(step(2), middle(line(LESSON_MATH.short), foot + size * 4.6, size * 1.75))
  }
  if (book === 0) {
    const gap = Math.min(150, a.w * 0.32)
    const u = Math.min((a.w - gap - 16) / 221, (a.h * 0.42) / 92)
    const x0 = cx - (221 * u + gap) / 2
    const foot = cy - size * 0.6
    const x1 = x0 + 100 * u + gap
    const y = foot - 38 * u
    const mystery = { chip: '?', fill: '#fff', ink: MEANS.every, open: true }
    const rate = chipOf('1.1', 'every')
    const ask = (it: Script[0]): Script => [
      it,
      { gap: 0.3 },
      '×',
      { gap: 0.3 },
      it,
      { gap: 0.3 },
      '=',
      { gap: 0.3 },
      '1.21',
    ]
    const at = foot + size * 4.2
    const k = step(3, 700)
    return (
      picture(x0, foot, 100 * u) +
      text(x0 + 50 * u, foot + size, size, '100') +
      picture(x1, foot, 121 * u) +
      text(x1 + 60.5 * u, foot + size, size, '121') +
      see(step(0), arrow([x0 + 100 * u + 12, y], [cx, y - 1], [x1 - 10, y], INK)) +
      name((x0 + 100 * u + x1) / 2, y - size * 1.1, '× 1.21', step(0), INK) +
      see(step(1) * (1 - k), middle(ask(mystery), at, size * 1.6)) +
      see(k, middle(ask(rate), at, size * 1.6))
    )
  }
  if (page === 0) {
    // Nine, then twelve, then sixteen: a third more each time, and the last one is a third of the new three.
    const col = Math.min(a.w / 3.3, 150)
    const s = Math.min(col * 0.25, (a.h - size * 6.5) / 6, 32)
    const foot = cy + s * 3 + size * 1.2
    let out = path(`M${f(cx - col * 1.5)} ${f(foot)}H${f(cx + col * 1.5)}`, { ink: INK, w: 3 })
    ;[9, 12, 16].forEach((n, i) => {
      const x = cx + (i - 1) * col
      let blocks = ''
      for (let b = 0; b < n; b++)
        blocks += box(x + ((b % 3) - 1.5) * s, foot - (Math.floor(b / 3) + 1) * s, s, s, 3, {
          fill: b < 9 ? MEANS.much : b === 15 ? GOLD : MEANS.every,
          ink: INK,
          w: 1.8,
        })
      out += see(step(i), blocks + text(x, foot + size * 0.95, size * 1.1, String(n)))
    })
    const last: P = [cx + col - s, foot - 5.5 * s]
    const k = step(3)
    const word = wide('compound', size * 1.15)
    const wx = Math.max(a.x + word / 2 + 6, cx - col * 0.55)
    const wy = last[1] - size * 1.6
    return (
      out +
      see(k, dot(last[0], last[1], s * 0.95, { ink: TERM, w: 4 })) +
      see(k, arrow([wx + word / 2 + 6, wy], [last[0], wy], [last[0], last[1] - s * 1.05], TERM)) +
      name(wx, wy, 'compound', k, TERM, 1.15)
    )
  }
  if (page === 1) {
    // A year of months, each one times 1.02.
    const w = Math.min(a.w - 20, 380)
    const h = Math.min(a.h * 0.44, w * 0.52)
    const [x0, y0] = [cx - w / 2, cy - h / 2 - size * 2.9]
    const top = h * 0.14
    let s =
      box(x0, y0, w, h, 8, { fill: '#fff', ink: INK, w: 2.6 }) +
      path(
        `M${f(x0 + 1.5)} ${f(y0 + top)}V${f(y0 + 8)}q0 -6 6 -6H${f(x0 + w - 7.5)}q6 0 6 6V${f(y0 + top)}z`,
        { fill: MEANS.times },
      )
    const [cw, ch] = [(w - 10) / 4, (h - top - 9) / 3]
    const words = Math.max(12.5, Math.min(18, cw * 0.23))
    for (let m = 0; m < 12; m++) {
      const [x, y] = [x0 + 5 + cw * ((m % 4) + 0.5), y0 + top + 4 + ch * (Math.floor(m / 4) + 0.5)]
      s +=
        box(x - cw / 2 + 2, y - ch / 2 + 2, cw - 4, ch - 4, 4, { fill: '#f6f1e6' }) +
        see(step(m, 90), text(x, y, words, '× 1.02', { fill: MEANS.every }))
    }
    const [one, all] = LESSON_MATH.clock.map((q): Script => {
      const parts = /^\(?([\d.]+)\^(\d+)(?:\)\^(\w))?$/.exec(q)
      const [, base = '', up = '', t1] = parts ?? []
      const inner = [chipOf(base, 'every'), { up: [chipOf(up, 'times')] }]
      return t1 ? ['(', { gap: 0.1 }, ...inner, { gap: 0.1 }, ')', { up: [t1] }] : inner
    })
    const y1 = y0 + h + size * 2.9
    const big = size * 1.45
    const row = (it: Script | undefined, y: number, words: string, k: number): string => {
      if (!it) return ''
      const its = scriptSize(it, big).w
      const both = its + 14 + wide(words, size)
      return see(
        k,
        script(it, cx - both / 2, y, big) +
          text(cx - both / 2 + its + 14, y, size, words, { at: 'start' }),
      )
    }
    return s + row(one, y1, 'one year', step(2)) + row(all, y1 + big * 2, 't years', step(3))
  }
  // A square whose area is 1.21 is 1.1 along each side.
  const side = Math.min(a.w * 0.46, a.h * 0.44)
  const [x, y] = [cx - side / 2, cy - side / 2 - size * 1.9]
  const half = { up: [{ over: ['1'], under: ['2'] }], round: true } as const
  const [base = ''] = LESSON_MATH.back.split('^')
  const answer = LESSON_MATH.back.split('= ')[1] ?? ''
  return (
    box(x, y, side, side, 3, { fill: '#8fd0d8', ink: INK, w: 3 }) +
    text(cx, y + side / 2, size * 1.6, base) +
    see(
      step(0),
      text(x - 12, y + side / 2, size * 1.2, answer, { at: 'end', fill: MEANS.every }) +
        text(cx, y + side + size * 1.05, size * 1.2, answer, { fill: MEANS.every }) +
        path(`M${f(x)} ${f(y)}V${f(y + side)}H${f(x + side)}`, { ink: MEANS.every, w: 5 }),
    ) +
    see(
      step(2),
      middle(
        [base, half, { gap: 0.35 }, '=', { gap: 0.35 }, chipOf(answer, 'every')],
        y + side + size * 4.6,
        size * 1.9,
      ),
    )
  )
}
