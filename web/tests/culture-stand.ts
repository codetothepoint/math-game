// What the Culture Room's two test files share (specs/stalls/w09-culture-room.md): its first rounds, what is right in one, worked
// out here and not as the game does it, and every way one can be set.
import { fit } from '../src/stalls/culture-room/plan.ts'
import type { Setting } from '../src/stalls/culture-room/growth.ts'
import { ROUNDS, type Night } from '../src/stalls/culture-room/rounds.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { roundOf } from '../src/stalls/shop/state.ts'
import type { Edges, View } from '../src/town-games/stage.ts'
import type { Stand } from './shop-stand.ts'

export type Size = readonly [w: number, h: number]

/** Phones and other windows, down to the smallest. */
export const PHONES: readonly Size[] = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 664],
  [393, 740],
  [360, 740],
  [344, 882],
  [400, 860],
  [412, 915],
  [480, 480],
  [600, 500],
  [720, 720],
  [740, 760],
  [830, 830],
  [568, 320],
  [640, 360],
  [667, 375],
  [740, 360],
  [799, 370],
  [800, 360],
  [927, 400],
  [1200, 560],
  [2100, 980],
]
/** With the two others that the owner plays in, or looks at. */
export const ALL: readonly Size[] = [...PHONES, [891, 924], [1180, 820]]

/** The same phones with a notch and a bar for going home: on their side, the lowest too, and held up. */
export const SIDE: Edges = { top: 0, right: 47, bottom: 21, left: 47 }
export const UP: Edges = { top: 47, right: 0, bottom: 34, left: 0 }
export const NOTCHED: readonly (readonly [Size, Edges])[] = [
  [[568, 320], SIDE],
  [[667, 375], SIDE],
  [[844, 390], SIDE],
  [[932, 430], SIDE],
  [[375, 667], UP],
  [[390, 844], UP],
]

export function first(level: Level): Night {
  const n = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!n) throw new Error('no first round')
  return n
}
/** The first of a level's rounds of that kind. */
export function roundWith(level: Level, is: (n: Night) => boolean): Night {
  const n = ROUNDS.pool(level).find(is)
  if (!n) throw new Error(`no such round at level ${String(level)}`)
  return n
}
/** Halving back from what is needed, a step at a time. */
export function answer(n: Night): Setting {
  const { ladder } = n
  if (ladder) {
    let v = n.need
    for (let k = n.dueAt; k > 0; k -= n.cultures[0]?.double ?? 1) v /= 2
    const rungs = Array.from({ length: ladder.rungs }, (_, k) => n.need / 2 ** (ladder.first + k))
    return { at: [0], rung: rungs.indexOf(v) }
  }
  return {
    at: n.cultures.map((c) => {
      let at = n.dueAt
      for (let v = n.need; v > n.need / 2 ** c.halvings; v /= 2) at -= c.double
      return at - c.wait
    }),
    rung: 0,
  }
}
export function settings(n: Night): Setting[] {
  if (n.ladder) return Array.from({ length: n.ladder.rungs }, (_, rung) => ({ at: [0], rung }))
  const notches = Array.from({ length: n.dueAt + 1 }, (_, k) => k)
  return n.cultures.length === 1
    ? notches.map((k) => ({ at: [k], rung: 0 }))
    : notches.flatMap((a) => notches.map((b) => ({ at: [a, b], rung: 0 })))
}
export const NONE: Edges = { top: 0, right: 0, bottom: 0, left: 0 }
/** As the stage works it out (web/src/town-games/stage.ts). */
export function viewOf([w, h]: Size, safe: Edges = NONE): View {
  const [a, b] = fit(w, h, safe)
  const k = Math.min((w - safe.left - safe.right) / a, (h - safe.top - safe.bottom) / b)
  return {
    left: -safe.left / k,
    top: -safe.top / k,
    right: (w - safe.left) / k,
    bottom: (h - safe.top) / k,
    dp: 1 / k,
    tall: h > w,
    safe,
  }
}

// ── the equation (CR-04) ──
/** The equation's own layer: the only one with a × on it. */
export function sumOf(g: Stand): Element {
  const art = g.root.getElementById('art')
  const found = [...(art?.children ?? [])].find((c) =>
    [...c.querySelectorAll('text')].some((t) => t.textContent === '×'),
  )
  if (!found) throw new Error('no equation')
  return found
}
const NAMES = /^goal$|^you need$|^(million|minutes|still asleep|(the )?food ran|ran low)/
const textsOf = (g: Stand): string[] =>
  [...sumOf(g).querySelectorAll('text')].map((t) => t.textContent)
/** Its numbers and signs as they stand, and the words round them. */
export const rule = (g: Stand): string =>
  textsOf(g)
    // After a miss what is needed is there once more, small, which isn't the equation's.
    .filter((t, i, all) => !NAMES.test(t) && all[i - 1] !== 'you need')
    .join('|')
export const named = (g: Stand): string[] => textsOf(g).filter((t) => NAMES.test(t))
/** The signs that are drawn and not written. */
export const signs = (g: Stand): { readonly about: boolean; readonly not: boolean } => {
  const paths = [...sumOf(g).querySelectorAll('path')].map((p) => p.getAttribute('d') ?? '')
  return {
    about: paths.some((d) => /^M\S+ \S+q[^M]+t[^M]+M\S+ \S+q[^M]+t/.test(d)),
    not: paths.some((d) => /^M\S+ \S+l[\d.]+ -[\d.]+$/.test(d)),
  }
}

/** What stands after the sign: whether it is still an outline in dashes (TS-58), and on what. */
export const outcome = (g: Stand): { words: string; dashed: boolean; fill: string | null } => {
  const found = [...sumOf(g).querySelectorAll('text')].filter(
    (t) => t.previousElementSibling?.tagName === 'rect',
  )
  const size = (t: Element): number => Number(t.getAttribute('font-size'))
  const [, last] = found.filter((t) => size(t) === size(found[0] ?? t))
  const on = last?.previousElementSibling
  return {
    words: last?.textContent ?? '',
    dashed: !!on?.hasAttribute('stroke-dasharray'),
    fill: on?.getAttribute('fill') ?? null,
  }
}
