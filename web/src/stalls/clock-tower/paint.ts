// All of Clock Tower's scene (specs/stalls/w04-clock-tower.md §2 and §3), in layers that are only drawn again when something in
// them is different.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Point, type Stage } from '../../town-games/stage.ts'
import { confetti, GIVEN, MADE, TERM } from '../shop/look.ts'
import { at, board, minutes, tick } from './card.ts'
import { bent, dial, flag, hand, hub, OUT, rung, spot, sweep, turns, type Hue } from './face.ts'
import { feathers } from './folk.ts'
import { BLUE, cog, BRASS, DULL, VIOLET } from './gear.ts'
import { house, ledge } from './loft.ts'
import { nestBack, nestFront, nestTag, owl, type State } from './owl.ts'
import { between, mix, nestAt, type Clock, type Plan } from './plan.ts'
import { onFace, partsAt, type Cog, type Job } from './rounds.ts'
import type { Show } from './show.ts'
import { folk } from './stagehand.ts'
import { HUES, meetCard, nestCard } from './strips.ts'
import { about, label, START, THEN } from './words.ts'

const n = (v: number): string => v.toFixed(1)
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const fade = (k: number, inner: string): string =>
  k <= 0 || !inner ? '' : k >= 1 ? inner : `<g opacity="${k.toFixed(2)}">${inner}</g>`

export interface Look {
  readonly job: Job
  /** Where the hand points, or which minute has the owl or the flag: 0 for none. */
  readonly at: number
  readonly cog: number | null
  readonly on: Cog | null
  /** Where the hand is drawn. */
  readonly seen: number
  readonly show: Show
  readonly ended: boolean
  readonly land: number
  readonly clock: number
  readonly held: { readonly what: string; readonly at: Point; readonly i: number } | null
}
/** The player's own hand is in the player's ink. */
const MINE: Hue = { body: '#2f86d1', dark: MADE, light: '#a9d0fb' }
const GOLDEN: Hue = { body: '#f7c948', dark: '#b97a14', light: '#ffeaa0' }
/** Something that has just been put down gives a little. */
const settles = (t: number): number =>
  t >= 0.35 ? 1 : 1 + 0.18 * Math.sin((t / 0.35) * Math.PI * 2) * (1 - t / 0.35)

const NIGHT =
  oval(0, 0, 34, 34, { fill: '#fff0b8', ink: '#e8c55a', w: 4 }) +
  oval(-10, -8, 6, 6, { fill: '#f3dc94', w: 0 }) +
  oval(9, 10, 8, 8, { fill: '#f3dc94', w: 0 }) +
  oval(12, -14, 4, 4, { fill: '#f3dc94', w: 0 })

export function draughtsman(stage: Stage): (q: Plan, look: Look) => void {
  const drawn = new WeakMap<Element, string>()
  const put = (g: SVGGElement, svg: string): void => {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  const names = [
    'night',
    'case',
    'axle',
    'dial',
    'marks',
    'hands',
    'house',
    'folk',
    'rim',
    'card',
    'rack',
    'board',
    'held',
    'top',
  ] as const
  const layers = Object.fromEntries(
    names.map((name) => {
      const g = stage.group()
      g.setAttribute('data-part', name)
      return [name, g]
    }),
  ) as Record<(typeof names)[number], SVGGElement>
  let face = ''

  return (q, look) => {
    const { job, show, ended } = look
    const { view, play } = q
    // Level 4 keeps the clock near: its nests are to be seen. In an upright window it only makes room for the card.
    const z = job.kind === 'nests' ? ease(show.card) : show.back
    const c = z > 0 ? between(q.near, q.far, z) : q.near
    const wide = view.right - view.left + 20

    // ── the night the owl can't sleep in ──
    put(
      layers.night,
      job.kind === 'nests'
        ? box(view.left - 10, view.top - 10, wide, view.bottom - view.top + 20, 0, {
            fill: 'rgba(38,40,98,.62)',
            w: 0,
          }) + at(q.pane.x, q.pane.y, q.pane.r / 41, NIGHT)
        : '',
    )
    // ── the clock ──
    const foot = Math.max(
      c.y + c.r + 6,
      view.bottom - (q.shape === 'wide' ? 40 : view.bottom - play.y - play.h),
    )
    put(layers.case, clockCase(c, foot))
    put(layers.axle, job.kind === 'meet' ? '' : axle(c, look))
    const key = [q.near.r, q.least].join()
    if (face !== key) {
      face = key
      put(layers.dial, dial(q.near.r, q.least))
    }
    layers.dial.setAttribute(
      'transform',
      `translate(${n(c.x)} ${n(c.y)}) scale(${(c.r / q.near.r).toFixed(4)})`,
    )
    put(layers.marks, at(c.x, c.y, 1, marks(c.r, look)))
    put(layers.hands, at(c.x, c.y, 1, hands(c.r, look)))
    const ring = (i: 0 | 1): { swing: number; t: number; hue: Hue } => {
      const t = show.bell[i] ?? 1
      return {
        t,
        swing: t < 1 ? Math.sin(t * Math.PI * 4) * 26 * (1 - t) : 0,
        hue: job.kind === 'meet' ? (HUES[i] ?? GOLDEN) : GOLDEN,
      }
    }
    put(
      layers.house,
      at(
        c.ledge.x,
        c.ledge.y,
        c.k,
        house(
          show.doors,
          job.kind === 'meet' ? [ring(0), ring(1)] : [ring(0)],
          job.kind === 'nests',
        ) + ledge(),
      ),
    )
    put(layers.folk, at(c.ledge.x, c.ledge.y, c.k, folk(show, look.clock)))
    put(layers.rim, onRim(c, q, look))

    // ── beside it ──
    const big = mix(q.card, q.after, ease(show.card))
    put(
      layers.card,
      job.kind === 'nests'
        ? nestCard(big, job, show, look.at, q.least)
        : job.kind === 'meet'
          ? meetCard(big, job, show, q.least)
          : minutes(
              big,
              {
                want: job.want,
                smudged: job.smudged,
                wiped: job.want.map((_, i) => show.drop[i] ?? 0),
                rang: show.rang,
                drop: show.drop,
                parts: ended
                  ? partsAt(job, show.rang.length < job.want.length ? job.want : show.rang)
                  : -1,
                names: [label(job.cog), look.on ? label(look.on) : ''],
                note: about(job.want, job.cog),
                z: ease(show.card),
                why: show.why,
              },
              q.least,
            ),
    )
    put(layers.rack, fade(1 - show.card * 1.8, rack(q, look)))
    const b = mix(q.board, q.boardAfter, Math.max(z, show.card))
    put(
      layers.board,
      job.kind === 'meet'
        ? ''
        : board(
            b,
            job.kind === 'nests'
              ? [START(job.start), THEN(job.cog)]
              : [
                  look.at === 60 && !(ended && look.at) ? null : START(look.at),
                  look.on ? THEN(look.on) : null,
                ],
            job.kind !== 'ring' || job.rack.every((c) => c.by === 'add'),
            job.kind === 'nests' ? GIVEN : MADE,
            q.least,
          ),
    )
    put(layers.held, inHand(q, look))
    put(
      layers.top,
      show.cheer > 0.01 && show.cheer < 1
        ? at(
            play.x + play.w / 2,
            view.bottom,
            1,
            [0, 0.4]
              .map((d) => confetti(show.cheer * 1.3 + d, play.w * 0.96, view.bottom - play.y))
              .join(''),
          )
        : '',
    )
  }
}

/** What the face is let into. */
function clockCase({ x, y, r }: Clock, foot: number): string {
  const w = r * 0.8
  return (
    box(x - w - 12, foot - 24, w * 2 + 24, 30, 6, { fill: '#a8652f', w: 4.4 }) +
    path(`M${n(x - w)} ${n(foot - 16)}V${n(y - r * 0.9)}H${n(x + w)}V${n(foot - 16)}Z`, {
      fill: '#c98546',
      w: 4.4,
    }) +
    path(
      `M${n(x - w + 13)} ${n(foot - 30)}V${n(y - r * 0.8)}M${n(x + w - 13)} ${n(foot - 30)}V${n(y - r * 0.8)}`,
      {
        ink: '#e3a868',
        w: 5,
      },
    )
  )
}

/** The axle at the clock's foot, with a cog on it or a place for one (CL-03). */
function axle(c: Clock, { on, show, land, held, ended, job, cog: i }: Look): string {
  const { x, y, r } = c.axle
  const away = held?.what === 'axle'
  const [dx, dy] = [x - c.x, y - c.y]
  const far = Math.hypot(dx, dy)
  const [ux, uy] = [dx / far, dy / far]
  const from = c.r * 0.9
  const bar = `M${n(c.x + ux * from)} ${n(c.y + uy * from)}L${n(x)} ${n(y)}`
  const wait = !on || away
  // Level 4's isn't the player's: it is dull until it runs (CL-18).
  const metal =
    job.kind === 'ring' && i !== null ? undefined : job.kind === 'nests' && !ended ? DULL : BRASS
  return (
    path(bar, { ink: INK, w: r * 0.62 }) +
    path(bar, { ink: '#8fa3b5', w: r * 0.62 - 9 }) +
    (wait
      ? oval(x, y, r, r, {
          fill: 'rgba(255,250,240,.86)',
          ink: ended ? '#c9b48a' : MADE,
          w: 4,
          more: 'stroke-dasharray="10 9"',
        }) +
        oval(x, y, r * 0.24, r * 0.24, { fill: '#8fa3b5', w: 4 }) +
        oval(x, y, r * 0.08, r * 0.08, { fill: INK, w: 0 })
      : at(x, y, settles(land), cog(on, r, show.turn, metal ?? undefined)))
  )
}

function marks(r: number, { show, job, at: mine, ended, on, seen }: Look): string {
  let s = ''
  const { way } = show
  if (way) {
    const [from, by, gone] = way
    if (on?.by === 'times') {
      // As far as it is from the top, and as far again.
      const base = from % 60 || 60
      s += sweep(0, base, r, '#cfbcf5')
      for (let i = 1; i < on.n; i++)
        s += sweep(
          from + (i - 1) * base,
          base,
          r,
          i % 2 ? VIOLET.body : '#b9a0ec',
          clamp((gone * by) / base - (i - 1), 0, 1),
        )
    } else s += sweep(from, by, r, '#ffd766', gone)
  }
  // The mark the player's hand is at stands out.
  if (!ended && job.kind === 'ring' && mine !== 60)
    s += sweep(onFace(Math.round(seen)) - 0.34, 0.68, r, MINE.body)
  const two = job.kind === 'meet'
  show.marks.forEach((all, i) => {
    for (const v of all) {
      const both = two && (show.marks[1 - i] ?? []).includes(v)
      s += rung(
        v,
        r,
        two ? (HUES[i] ?? GOLDEN) : job.kind === 'ring' ? MINE : GOLDEN,
        1,
        both ? (i ? 0.05 : -0.045) : 0,
      )
    }
  })
  if (two && show.why > 0) {
    const [x, y] = spot(job.at, r * OUT.dot)
    s += fade(
      show.why,
      oval(x, y, r * 0.115, r * 0.115, { ink: '#fff', w: 11 }) +
        oval(x, y, r * 0.115, r * 0.115, { ink: TERM, w: 5.5 }),
    )
  }
  return s
}

function hands(r: number, { show, job, seen, ended, at: mine }: Look): string {
  const same = Math.abs((show.hands[0] ?? 0) - (show.hands[1] ?? 99)) < 0.5
  if (job.kind === 'meet')
    return (
      // Where both are at the same minute, the red one is seen on both sides of the blue one.
      show.hands.map((h, i) => hand(h, r, HUES[i] ?? BLUE, i || !same ? 1 : 2.1)).join('') +
      hub(r, mine ? String(mine) : '', '#a8620c')
    )
  const where = ended || job.kind === 'nests' ? (show.hands[0] ?? 60) : seen
  if (job.kind === 'nests')
    return hand(where, r, ended ? GOLDEN : DULL) + hub(r, String(onFace(Math.round(where))), GIVEN)
  // Back at 60 it hasn't been turned (CL-05).
  const turned = ended || mine !== 60
  return (
    hand(where, r, MINE, 1, !ended) +
    (turned ? '' : turns(60, r, MINE.dark)) +
    hub(r, turned ? String(ended ? onFace(Math.round(where)) : mine) : '', MADE)
  )
}

/** The nests with whoever is in them, and the flag. */
function onRim(c: Clock, q: Plan, { job, at: mine, show, ended, land, clock, held }: Look): string {
  if (job.kind === 'meet') {
    if (mine === 0 || (held?.what === 'flag' && mine === 0)) return ''
    const [x, y] = spot(mine, c.r * OUT.dot)
    return at(c.x + x, c.y + y, clamp(c.r / 210, 0.8, 1.25), flag(clock * 0))
  }
  if (job.kind !== 'nests') return ''
  const w = q.nest
  const size = Math.max(q.least, w * 0.34)
  const state: State = !ended
    ? 'tired'
    : show.shaken > 0.12
      ? 'bare'
      : show.shaken > 0
        ? 'tired'
        : 'asleep'
  const place = (v: number, inner: string): string => {
    const p = nestAt(c, v)
    const t = show.marks[0]?.at(-1) === v ? (show.bell[0] ?? 1) : 1
    return at(p.x + (t < 1 ? Math.sin(t * 24) * 4 * (1 - t) : 0), p.y, 1, inner)
  }
  const there = held?.what === 'owl' ? 0 : mine
  const leap = show.shaken < 1 ? Math.sin(show.shaken * Math.PI) * 30 : 0
  const k = (w / 72) * settles(land) * (ended ? 1.2 : 0.92)
  // The owl's own nest is in front of the others, and what they have on them in front of all.
  const order = job.nests.toSorted((a, b) => Number(a === there) - Number(b === there))
  return (
    order
      .map((v) =>
        place(
          v,
          nestBack(w) +
            (v === there ? at(0, w * 0.06 - leap, k, owl(state, clock)) : ended ? '' : unknown(w)) +
            nestFront(w),
        ),
      )
      .join('') +
    job.nests
      .map((v) => {
        const rang = (show.marks[0] ?? []).includes(v)
        return place(
          v,
          nestTag(w, v, size, rang ? GOLDEN : null) +
            (v === there ? at(0, -w * 0.6, 1.1, feathers(show.shaken, '#a78bd0', 11)) : '') +
            (ended && !rang
              ? fade(show.why, tick((v > 30 ? -1 : 1) * w * 0.44, w * 0.12, 11))
              : ''),
        )
      })
      .join('')
  )
}

/** CL-18: nobody has been in this nest yet. */
function unknown(w: number): string {
  const [x, y] = [(v: number): string => n(v * w), (v: number): string => n(v * w - w * 0.13)]
  const d = `M${x(-0.13)} ${y(-0.3)}C${x(-0.12)} ${y(-0.47)} ${x(0.14)} ${y(-0.47)} ${x(0.13)} ${y(-0.3)}C${x(0.12)} ${y(-0.2)} 0 ${y(-0.2)} 0 ${y(-0.1)}M0 ${y(0.03)}h.1`
  return path(d, { ink: INK, w: w * 0.19 }) + path(d, { ink: '#fff0b8', w: w * 0.09 })
}
/** How long the owl on its branch waits between two times that it shifts from foot to foot, and how long that takes. */
const [REST, SHIFT] = [3.4, 1.1]
const shuffle = (t: number, k: number): string => {
  const p = (t % REST) / SHIFT
  if (p >= 1) return '0 0'
  return `${n(Math.sin(p * Math.PI * 2) * 9 * k)} ${n(-Math.abs(Math.sin(p * Math.PI * 4)) * 4 * k)}`
}
/** An arrow from it towards the nests: they are over it in an upright window, and else beside it. */
function invited(cx: number, y: number, k: number, both: boolean): string {
  return (both ? [-1, 1] : [-1])
    .map((side) => {
      const x = (v: number): string => n(cx + side * v * k)
      const up = (v: number): string => n(y - v * k)
      return both
        ? bent(
            `M${x(46)} ${up(28)}Q${x(74)} ${up(38)} ${x(76)} ${up(72)}`,
            `M${x(65)} ${up(61)}L${x(76)} ${up(74)}L${x(86)} ${up(60)}`,
            MINE.dark,
            4.6 * k,
          )
        : bent(
            `M${x(46)} ${up(66)}Q${x(74)} ${up(92)} ${x(108)} ${up(56)}`,
            `M${x(106)} ${up(75)}L${x(110)} ${up(54)}L${x(90)} ${up(58)}`,
            MINE.dark,
            4.6 * k,
          )
    })
    .join('')
}
/** The cogs on their pegs, the owl's perch, or the flag in its stand. */
function rack(q: Plan, look: Look): string {
  const { job, cog: on, held, at: mine, clock } = look
  const { rack: r, least } = q
  if (job.kind === 'ring') {
    let s =
      box(r.x + 4, r.y + 7, r.w, r.h, 16, { fill: 'rgba(80,40,30,.2)', w: 0 }) +
      box(r.x, r.y, r.w, r.h, 16, { fill: '#e2ae72', ink: '#8a5426', w: 5 }) +
      path(`M${n(r.x + 18)} ${n(r.y + 9)}H${n(r.x + r.w - 18)}`, { ink: '#f5cf9c', w: 5 })
    q.slots.forEach((slot, i) => {
      const c = job.rack[i]
      if (!c) return
      const [x, y] = [slot.x + slot.w / 2, slot.y + slot.h / 2]
      const gone = on === i || (held?.what === 'cog' && held.i === i)
      s += gone
        ? oval(x, y, q.cog * 0.92, q.cog * 0.92, {
            fill: 'rgba(110,60,20,.13)',
            ink: '#b07a45',
            w: 3.4,
            more: 'stroke-dasharray="9 8"',
          }) + oval(x, y, q.cog * 0.12, q.cog * 0.12, { fill: '#8a5426', w: 0 })
        : at(x, y, 1, cog(c, q.cog))
    })
    return s
  }
  const [cx, foot] = [r.x + r.w / 2, r.y + r.h - 14]
  if (job.kind === 'nests') {
    // A branch on two hooks, with somebody who has been up for days.
    const k = clamp((r.h - 34) / 96, 0.7, 2.1)
    const y = foot - 12
    const w = Math.min(r.w * 0.4, 150)
    return (
      path(`M${n(cx - w)} ${n(y + 4)}Q${n(cx - w * 0.3)} ${n(y - 5)} ${n(cx + w)} ${n(y + 2)}`, {
        ink: INK,
        w: 21,
      }) +
      path(`M${n(cx - w)} ${n(y + 4)}Q${n(cx - w * 0.3)} ${n(y - 5)} ${n(cx + w)} ${n(y + 2)}`, {
        ink: '#a06a3c',
        w: 12.5,
      }) +
      path(
        `M${n(cx - w * 0.72)} ${n(y - 6)}q-14 -12 -26 -8q6 14 26 8ZM${n(cx + w * 0.78)} ${n(y - 6)}q8 -16 24 -14q-4 16 -24 14Z`,
        { fill: '#6fb45a', w: 3.4 },
      ) +
      (mine === 0 && held?.what !== 'owl'
        ? invited(cx, y, k, q.shape === 'tall') +
          `<g transform="translate(${shuffle(clock, k)})">${at(cx, y - 4, k * settles(look.land), owl('tired', clock))}</g>`
        : '')
    )
  }
  const k = clamp((r.h - 30) / 78, 0.8, 2)
  return (
    path(
      `M${n(cx - 44)} ${n(foot)}L${n(cx - 30)} ${n(foot - 26)}H${n(cx + 30)}L${n(cx + 44)} ${n(foot)}Z`,
      { fill: '#c98546', w: 4.4 },
    ) +
    (mine === 0 && held?.what !== 'flag'
      ? at(cx, foot - 22, k, flag())
      : oval(cx, foot - 25, 12, 5, { fill: '#6b3f1a', w: 3 })) +
    (least ? '' : '')
  )
}

function inHand(q: Plan, { held, job, on, at: mine }: Look): string {
  if (!held) return ''
  const { x, y } = held.at
  if (held.what === 'cog' && job.kind === 'ring') {
    const c = job.rack[held.i]
    return c ? at(x, y - 14, lerp(1, 1.12, 1), cog(c, q.cog)) : ''
  }
  if (held.what === 'axle' && on) return at(x, y - 14, 1, cog(on, q.cog))
  if (held.what === 'owl') return at(x, y + 20, q.nest / 66, owl('tired'))
  if (held.what === 'flag' && mine === 0) return at(x, y, 1.2, flag())
  return ''
}
