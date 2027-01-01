// What comes of letting the sun in (specs/stalls/w04-stained-glass.md §3): the window folds shut and opens, and then the sun throws
// its picture on the floor, or the panes that don't match get their letters.
import type { Effect } from '../../sound/clips.ts'
import { box, path } from '../../town-games/draw.ts'
import { ease, type Step } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { at, fade, fitted, n, text } from '../rope-and-tailor/ink.ts'
import { edgeOf, panesOf, small } from './glass.ts'
import { chameleon, GREEN, HALVES, lit, type Skin } from './lizard.ts'
import { foldsOf, N, type Fold } from './panes.ts'
import { cellAt, clamp, foot, rect, right, type Glazing, type Plan } from './plan.ts'
import { apart, linesOf, windowOf, type Job, type Work } from './rounds.ts'
import { badge, rackOf, whyNot } from './tray.ts'
import { across, bar, foldBy, hinged, windowSvg } from './window.ts'
import { LABELS, MARKED, symmetry } from './words.ts'

export interface Show {
  /** How far each line is folded: 1 is shut. */
  fold: [number, number]
  /** The panes that don't meet their match, as it is shut. */
  flash: number
  sun: number
  /** How far the chameleon has come, and how much of it is in colors. */
  walk: number
  coat: number
  /** How many lines of symmetry there are to be seen. */
  lines: number
  marks: number
  why: number
}
export const still = (): Show => ({
  ...{ fold: [0, 0], flash: 0, sun: 0, walk: 0, coat: 0, lines: 0, marks: 0, why: 0 },
})

/** The steps of a result, and its sounds. */
export function result(
  j: Job,
  w: Work,
  s: Show,
  stale: () => void,
  play: (e: Effect, step?: number) => void,
): Step[] {
  const bad = apart(j, w)
  const good = bad.length === 0
  const many = linesOf(j, w).length
  const steps: Step[] = []
  const go = (
    from: number,
    long: number,
    show: (t: number) => void,
    sound?: () => void,
  ): number => {
    steps.push({
      at: from,
      for: long,
      show: (t) => {
        show(t)
        stale()
      },
      ...(sound ? { sound } : {}),
    })
    return from + long
  }
  let t = 0.15
  for (let i = 0; i < many; i++) {
    t = go(
      t,
      0.85,
      (k) => (s.fold[i] = ease(k)),
      () => {
        play('creak')
      },
    )
    steps.push({
      at: t,
      sound: () => {
        play('clack')
      },
    })
    t += 0.12
  }
  if (!good)
    t = go(
      t,
      0.6,
      (k) => (s.flash = k < 1 ? Math.sin(k * Math.PI) : 0),
      () => {
        play('wobble')
      },
    )
  else t += 0.25
  t = go(
    t,
    0.6,
    (k) => {
      for (let i = 0; i < many; i++) s.fold[i] = 1 - ease(k)
    },
    () => {
      play('creak')
    },
  )
  if (good) {
    t = go(
      t + 0.1,
      1,
      (k) => (s.sun = ease(k)),
      () => {
        play('shine')
      },
    )
    go(t - 0.4, 0.4, (k) => (s.why = k))
    t = go(
      t - 0.3,
      0.9,
      (k) => (s.walk = k),
      () => {
        play('patter')
      },
    )
    const all = foldsOf(j.full).length
    for (let i = 0; i < all; i++) {
      const k0 = i
      t = go(
        t + 0.08,
        0.32,
        (k) => (s.lines = Math.max(s.lines, k0 + k)),
        () => {
          play('stone', k0 * 2)
        },
      )
    }
    t = go(
      t + 0.05,
      0.8,
      (k) => (s.coat = k),
      () => {
        play('bloom', 2)
      },
    )
    steps.push({
      at: t,
      sound: () => {
        play('star')
      },
    })
    return steps
  }
  const few = Math.min(bad.length, MARKED)
  for (let i = 0; i < few; i++) {
    const [a, b] = [i / few, (i + 1) / few]
    t = go(
      t,
      0.2,
      (k) => (s.marks = a + (b - a) * k),
      () => {
        play('tick')
      },
    )
  }
  go(
    t,
    0.4,
    (k) => (s.why = k),
    () => {
      play('card')
    },
  )
  go(t + 0.1, 0.6, (k) => (s.walk = k))
  go(
    t + 0.7,
    0.5,
    (k) => (s.coat = k),
    () => {
      play('boing')
    },
  )
  return steps
}

/** SW §3: a white and red edge, and the letter. */
function marks(
  g: Glazing,
  bad: readonly (readonly number[])[],
  k: number,
  letters: boolean,
): string {
  let edges = ''
  let names = ''
  const shown = k * bad.length
  bad.forEach((set, i) => {
    const on = Math.min(1, Math.max(0, shown - i))
    if (on <= 0) return
    for (const c of set) {
      const q = cellAt(g, c)
      const d = edgeOf('r', q.x, q.y, q.w, q.w * 0.07)
      edges += fade(
        on,
        path(d, { ink: '#fff', w: g.k * 0.15 }) + path(d, { ink: '#d3352b', w: g.k * 0.08 }),
      )
      if (letters) names += fade(on, badge(q.x + q.w / 2, q.y + q.h / 2, g.k * 0.25, i))
    }
  })
  return edges + names
}
const noteOf = (j: Job): string => (j.start === null ? '' : LABELS.one)
/** SW-16: the sets that get a letter, which are those on the card. */
function lettered(p: Plan, j: Job, w: Work): number[][] {
  const bad = apart(j, w)
  return bad.length
    ? bad.slice(0, rackOf(cardOf(p), bad.length, linesOf(j, w), p.small, noteOf(j)).shown)
    : bad
}
const turnOf = (f: Fold): number => (f === 135 ? -45 : f)
/** The window while it folds, and after. It is the same text from frame to frame: `foldOver` moves what moves. */
export function glazed(p: Plan, j: Job, w: Work, s: Show): string {
  const g = p.pane
  const bad = lettered(p, j, w)
  const inner =
    windowSvg(g, windowOf(j, w), s.sun > 0.5 ? 1 : 0) +
    (bad.length && s.flash > 0 ? fade(Math.ceil(s.flash * 4) / 4, marks(g, bad, 1, false)) : '')
  return linesOf(j, w).reduce(
    (all, f, i) => ((s.fold[i] ?? 0) > 0 ? hinged(g, turnOf(f), all, i) : all),
    inner,
  )
}
export function foldOver(on: Element, p: Plan, j: Job, w: Work, s: Show): void {
  linesOf(j, w).forEach((f, i) => {
    for (const half of on.querySelectorAll(`[data-fold="${String(i)}"]`))
      half.setAttribute('transform', foldBy(p.pane, turnOf(f), s.fold[i] ?? 0))
  })
}
/** What lies over it: the line that it folds along, then the lines of symmetry, or the letters. */
export function overIt(p: Plan, j: Job, w: Work, s: Show): string {
  const g = p.pane
  const bad = lettered(p, j, w)
  const lines = linesOf(j, w)
  // Of two lines, the one that isn't folded along goes as the other begins.
  const hinge = lines
    .map((f, i) => fade(lines.length > 1 ? 1 - s.fold[i ? 0 : 1] : 1, bar(g, turnOf(f), false)))
    .join('')
  if (bad.length) return hinge + marks(g, bad, s.marks, true)
  const own = foldsOf(j.full)
  return (
    // They take the place of the one that it was folded along.
    fade(1 - Math.min(1, s.lines * 2), hinge) +
    own.map((f, i) => (s.lines > i ? across(g, turnOf(f), Math.min(1, s.lines - i)) : '')).join('')
  )
}

/** Where the picture falls on the floor: its corner, and how wide, how slanted and how deep a pane is. */
interface Patch {
  readonly x: number
  readonly y: number
  readonly p: number
  readonly slant: number
  readonly deep: number
}
/** SW-15: the sign, and the floor under it or beside it. */
export function parts(p: Plan): { sign: Rect; patch: Patch } {
  const a = p.why
  const beside = a.w > a.h * 1.3
  const sign = beside
    ? rect(a.x, a.y + Math.max(0, a.h - 150) / 2, a.w * 0.44, Math.min(a.h, 150))
    : rect(a.x, a.y, a.w, p.way === 'stack' ? 168 : Math.min(96, a.h * 0.36))
  const floor = beside
    ? rect(right(sign) + 6, a.y, a.w - sign.w - 6, a.h)
    : rect(a.x, foot(sign) + 10, a.w, a.h - sign.h - 10)
  const size = Math.min(floor.w / 7.5, floor.h / 3.9)
  const [slant, deep] = [size * 0.25, size * 0.6]
  return {
    sign,
    patch: {
      x: floor.x + (floor.w - 7.5 * size) / 2,
      // On the floor, and not on the wall.
      y:
        p.way === 'stack'
          ? Math.max(floor.y, p.floor + 18) +
            (foot(a) - Math.max(floor.y, p.floor + 18) - 6 * deep) * 0.5
          : floor.y + (floor.h - 6 * deep) * 0.55,
      ...{ p: size, slant, deep },
    },
  }
}
const corner = ({ x, y, p, slant, deep }: Patch, u: number, v: number): string =>
  `${n(x + u * p + v * slant)} ${n(y + v * deep)}`
/** The sun through the window, and its picture on the floor. How strong it is, is up to the group that it is in. */
export function sunshine(p: Plan, j: Job, s: Show): string {
  if (s.sun <= 0) return ''
  const g = p.pane
  const { patch } = parts(p)
  let glow = ''
  for (const [out, k] of [
    [46, 0.3],
    [30, 0.45],
    [14, 0.8],
  ] as const) {
    const e = g.stone + out
    glow += box(g.x - e, g.y - e, g.size + 2 * e, g.size + 2 * e, e * 0.9, {
      fill: '#ffe58a',
      w: 0,
      more: `opacity="${String(k)}"`,
    })
  }
  const u = 20
  const beam =
    p.way === 'tall'
      ? `M${n(g.x)} ${n(g.y + g.size)}H${n(g.x + g.size)}L${corner(patch, 6, 0)}L${corner(patch, 6, 6)}L${corner(patch, 0, 6)}Z`
      : `M${n(g.x + g.size)} ${n(g.y)}L${corner(patch, 6, 0)}L${corner(patch, 6, 6)}L${corner(patch, 0, 6)}L${n(g.x + g.size)} ${n(g.y + g.size)}Z`
  return (
    glow +
    path(beam, { fill: '#fff0b0', w: 0, more: 'opacity=".55"' }) +
    `<g transform="matrix(${(patch.p / u).toFixed(3)} 0 ${(patch.slant / u).toFixed(3)} ${(patch.deep / u).toFixed(3)} ${n(patch.x)} ${n(patch.y)})">` +
    box(-5, -5, 6 * u + 10, 6 * u + 10, 6, { fill: '#fff6cf', w: 0 }) +
    panesOf(j.full, 0, 0, u, N, 0.5) +
    '</g>'
  )
}
/** SW-15: what the picture is, and how often it folds. */
export function sign(p: Plan, j: Job, s: Show): string {
  if (s.why <= 0) return ''
  const { sign: r } = parts(p)
  const own = foldsOf(j.full)
  const tall = r.h > r.w * 0.62
  const pad = 12
  const words = symmetry(own.length)
  // A small window with its lines in it, and the words beside it or over it.
  const q = tall ? Math.min((r.h - 80) / 6, 13) : Math.min((r.h - 24) / 6, 10)
  const mini = q * 6
  const room = tall ? r.w - 2 * pad : r.w - 2 * pad - mini - 10
  const name = fitted(j.name, 25, room, 14)
  const low = fitted(words, 18, room, 13)
  const mx = tall ? r.x + (r.w - mini) / 2 : r.x + pad + 2
  const my = tall ? foot(r) - mini - 11 : r.y + (r.h - mini) / 2
  const [cx, cy] = [mx + mini / 2, my + mini / 2]
  let lines = ''
  own.forEach((f, i) => {
    if (s.lines <= i) return
    const a = (turnOf(f) * Math.PI) / 180
    const far = (mini / 2) * (f % 90 ? 1.34 : 1) + 3
    const d = `M${n(cx - Math.sin(a) * far)} ${n(cy + Math.cos(a) * far)}L${n(cx + Math.sin(a) * far)} ${n(cy - Math.cos(a) * far)}`
    lines += path(d, { ink: '#fff', w: 5 }) + path(d, { w: 2.6 })
  })
  const tx = tall ? r.x + r.w / 2 : mx + mini + 12 + room / 2
  const mid = tall ? r.y + 26 : r.y + r.h / 2 - low * 0.68
  return fade(
    s.why,
    box(r.x + 2, r.y + 5, r.w - 2, r.h, 14, { fill: 'rgba(80,40,20,.25)', w: 0 }) +
      box(r.x, r.y, r.w, r.h, 13, { fill: '#fffaf0', ink: '#7a4519', w: 3.4 }) +
      small(j.full, mx, my, q, 6) +
      lines +
      text(tx, mid, name, j.name) +
      text(tx, mid + name * 0.62 + low * 0.78, low, words, '#1463a8'),
  )
}
/** The room for that card, with some kept for the chameleon: over it on a phone held upright, and else under it. */
function cardOf({ way, why, card, lizard: one }: Plan): Rect {
  const room = one ? (way === 'stack' ? 20 + 80 * one.k : way === 'side' ? 54 : 46) : 0
  return way === 'tall'
    ? rect(why.x, why.y + room, why.w, why.h - room)
    : rect(card.x, why.y, card.w, why.h - room)
}
/** SW-16. */
export function missed(p: Plan, j: Job, w: Work, s: Show): string {
  if (s.why <= 0) return ''
  const made = windowOf(j, w)
  const a = cardOf(p)
  return fade(
    s.why,
    whyNot(
      a,
      apart(j, w).map((set) => set.map((k) => made[k] ?? '.')),
      linesOf(j, w),
      p.small,
      noteOf(j),
    ),
  )
}
/** The chameleon, wherever it has got to. `eye`: where it looks while the round is played. */
export function lizard(
  p: Plan,
  j: Job,
  s: Show,
  good: boolean,
  { eye, skin = GREEN }: { readonly eye: readonly [number, number]; readonly skin?: Skin },
): string {
  const from = p.lizard
  const { patch } = parts(p)
  const a = p.why
  const start = from ?? { x: p.w + 80, y: foot(a), k: 0.5 }
  const t = ease(s.walk)
  const walks = s.walk > 0 && s.walk < 1
  const go = (
    to: { readonly x: number; readonly y: number; readonly k: number },
    inner: string,
  ): string =>
    at(
      start.x + (to.x - start.x) * t,
      start.y + (to.y - start.y) * t,
      inner,
      start.k + (to.k - start.k) * t,
    )
  if (good && s.walk > 0) {
    // Into the lower corner of the light.
    const k = clamp(patch.p * 0.0165, 0.45, 1.3)
    const x = Math.min(right(a) - 72 * k, patch.x + patch.p * 7.4 - 40 * k)
    return go(
      { x, y: Math.min(foot(a) - 2, patch.y + patch.deep * 6 + 12 * k), k },
      chameleon({
        skin: s.coat > 0 ? lit(j.full, s.coat) : skin,
        eye: walks ? [-0.9, 0] : [-0.5, -0.7],
        step: walks ? s.walk * 4 : 0,
        glad: !walks,
      }),
    )
  }
  if (!from) return ''
  const odd = !good && s.coat > 0
  const puffed = odd ? Math.sin(s.coat * Math.PI) * 0.12 : 0
  // After a miss it stands over the buttons, where those have its place.
  const to =
    p.way === 'side'
      ? { x: p.card.x + p.card.w * 0.5, y: foot(a) + 1, k: 0.62 }
      : p.way === 'stack'
        ? from
        : { x: from.x, y: a.y + 42, k: 0.58 }
  return go(
    { ...to, k: to.k * (1 + puffed) },
    chameleon(
      odd
        ? { skin: s.coat > 0.35 ? HALVES : skin, eye: [-0.9, 0.5], both: [0.7, -0.8] }
        : { skin, eye: walks ? [-0.9, 0] : eye, step: walks ? s.walk * 3 : 0 },
    ),
  )
}
