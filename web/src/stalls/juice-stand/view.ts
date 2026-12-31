// The Juice Stand up close (specs/stalls/w04-juice-stand.md): a clay jug nobody can see into, a measuring cup to pour from, and a
// customer whose glass holds exactly the order.
import { People } from '../../places/hearthbake/people.js'
import { box, INK, oval, path, pigeon } from '../../town-games/draw.ts'
import { grass, roofs, sky, trees } from '../../town-games/scene.ts'
import { ease, lerp, near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Person, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { frac, fracWide, GIVEN, MADE, mixed, move, plaque, sign, table } from '../shop/look.ts'
import { listed, said, saidMixed } from '../shop/say.ts'
import { art } from './lessons.ts'
import { holds, judge, most, ROUNDS, type Order } from './rounds.ts'
import { LABEL, LESSONS, LET_OUT, NAME, OPENING, RESULT } from './words.ts'

const JUICE = ['#ff9a3d', '#e0405a'] as const
const MANGO = '#fbc531'
const MIX = '#f77f45'
const FOLK = [
  'walker1',
  'walker2',
  'walker3',
  'walker4',
  'walker5',
  'pizza',
  'produce',
  'fabric',
  'ada',
]
/** Between one part and the next while the jug is held (JC-02), in seconds. */
const GLUG = 0.46
/** How wide the names are, in letters' sizes. */
const LONG = {
  have: 4.25,
  pour: 4.15,
  let: 4.8,
  want: 4.55,
  whole: 2.4,
  cupsIn: 5.2,
  cupsWanted: 6,
} as const

function plan(at: Layout) {
  const { play, corner, shape, view } = at
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  const base = wide ? view.bottom - corner.h - 6 : play.y + play.h - 34
  const top = wide ? base - 46 : base - 60
  const w = wide ? Math.min(play.w, 1080) : play.w
  const x0 = play.x + (play.w - w) / 2
  const small = Math.max(21, 13.2 * view.dp)
  const slip = {
    // To the right of the clay jug, and drawn over the glass one, so that the order can be read while it pours.
    x: tall ? x0 + 4 : wide ? x0 + w - 550 : x0 + w / 2 - 270,
    y: play.y + 6,
    w: tall ? w - 8 : 540,
    h: 96 + small,
  }
  // Up on end there is room for a second counter behind the first, where the customer waits.
  const under = slip.y + slip.h
  const back = tall ? under + (base - under) * 0.44 : base
  // The clay jug, the glass one and the customer's glass, by their middles; how high each is.
  const high = tall ? Math.min(290, base - back - 50) : Math.min(290, base - under - 24)
  return {
    base,
    top,
    small,
    slip,
    clay: { x: x0 + w * (tall ? 0.28 : 0.22), h: high, w: Math.min(high * 0.9, w * 0.42) },
    glass: { x: x0 + w * (tall ? 0.72 : 0.53), h: high * 0.82, w: Math.min(high * 0.52, w * 0.25) },
    cup: {
      x: x0 + w * (tall ? 0.7 : 0.8),
      y: back,
      h: tall ? Math.min(210, back - under - 70) : high * 0.86,
      w: tall ? 112 : 104,
    },
    who: tall
      ? { x: x0 + w * 0.34, y: back - 40, k: Math.min(2.5, (back - under - 60) / 92) }
      : { x: x0 + w * 0.93, y: top, k: 2.1 },
    back: tall ? { x: play.x - 24, y: back - 40, w: view.right - play.x + 40, h: 78 } : null,
    board: {
      x: play.x - (wide ? 0 : 24),
      y: top,
      w: view.right - play.x + 40,
      h: (wide ? view.bottom + 30 : play.y + play.h + 6) - top,
    },
  }
}

function room(at: Layout): string {
  const { view, play } = at
  const p = plan(at)
  const y = (p.back ?? p.board).y - 40
  const [a, b, ink] = ['#ff9a3d', '#fff6e6', '#8a4a1c']
  const wide = 88
  let awning = ''
  const low = view.top + (play.y - view.top) * 0.86
  for (let x = Math.floor(view.left / wide) * wide, i = 0; x < view.right; x += wide, i++)
    awning += path(
      `M${String(x)} ${String(view.top - 10)}V${low.toFixed(1)}a${String(wide / 2)} 26 0 0 0 ${String(wide)} 0V${String(view.top - 10)}Z`,
      { fill: i % 2 ? b : a, ink, w: 4 },
    )
  return sky(view, y) + roofs(view, y) + trees(view, y + 8) + grass(view, y) + awning
}

/** A jug of glass, its base middle at 0, 0, with its marks and `parts` of juice in it. Tipped by `tip`, 0 to 1. */
function glassJug(
  w: number,
  h: number,
  jug: number,
  parts: number,
  colour: string,
  tip: number,
  small: number,
): string {
  const [x, u] = [w / 2, (h - 16) / jug]
  const turn = -62 * tip
  const body = `M${String(-x)} ${String(-h)}L${String(-x + 6)} -8Q${String(-x + 7)} 0 ${String(-x + 15)} 0H${String(x - 15)}Q${String(x - 7)} 0 ${String(x - 6)} -8L${String(x)} ${String(-h)}Z`
  let marks = ''
  // JC-01: the top one says how much the whole of it is.
  const named = small * LONG.whole
  const top = Math.min(w * 0.5, w - named - 24)
  for (let i = 1; i <= jug; i++)
    marks += `M${String(-x + 5)} ${(-6 - i * u).toFixed(1)}h${(i === jug ? top : w * 0.3).toFixed(1)}`
  // While it is tipped what is in it runs to the lip: how much is left shows when it stands again.
  const full = -6 - parts * u
  const level = parts > 0 ? lerp(full, -h * 0.52, tip) : 40
  return (
    `<g transform="rotate(${turn.toFixed(1)} ${String(-x)} ${String(-h)})">` +
    path(
      `M${String(x - 2)} ${String(-h * 0.82)}q${String(w * 0.42)} -4 ${String(w * 0.4)} ${String(h * 0.26)}t${String(-w * 0.42)} ${String(h * 0.26)}`,
      { ink: '#3b6f86', w: 15 },
    ) +
    path(
      `M${String(x - 2)} ${String(-h * 0.82)}q${String(w * 0.42)} -4 ${String(w * 0.4)} ${String(h * 0.26)}t${String(-w * 0.42)} ${String(h * 0.26)}`,
      { ink: '#e4f6fb', w: 7 },
    ) +
    path(body, { fill: '#eefafd', w: 0 }) +
    `<clipPath id="jug-in"><path d="${body}"/></clipPath><g clip-path="url(#jug-in)">` +
    `<g transform="rotate(${(-turn * 0.72).toFixed(1)} 0 ${level.toFixed(1)})">${box(-w * 2, level, w * 4, h * 2, 0, { fill: colour, w: 0 })}${path(`M${String(-w * 2)} ${level.toFixed(1)}h${String(w * 4)}`, { ink: 'rgba(255,255,255,.7)', w: 5 })}</g></g>` +
    path(marks, { ink: '#3b6f86', w: 4 }) +
    path(`M${String(x - 16)} ${String(-h * 0.78)}V${String(-h * 0.35)}`, { ink: '#ffffff', w: 6 }) +
    path(body, { ink: '#3b6f86', w: 5 }) +
    sign(
      -x + 11 + top + named / 2,
      -h + Math.max(10, 5 + small * 0.36),
      LABEL.whole,
      small,
      '#1f4152',
    ) +
    path(
      `M${String(-x - 12)} ${String(-h - 4)}Q${String(-x)} ${String(-h - 3)} ${String(-x + 8)} ${String(-h + 10)}`,
      { ink: '#3b6f86', w: 6 },
    ) +
    '</g>'
  )
}
/** The clay jug, its base middle at 0, 0: round, brown, and it gives nothing away. */
function clayJug(w: number, h: number, squash: number, tap: number | null, small: number): string {
  const x = w / 2
  const body = `M${String(-x * 0.42)} ${String(-h)}Q${String(-x * 0.4)} ${String(-h * 0.84)} ${String(-x * 0.86)} ${String(-h * 0.6)}Q${String(-x * 1.18)} ${String(-h * 0.24)} ${String(-x * 0.52)} 0H${String(x * 0.52)}Q${String(x * 1.18)} ${String(-h * 0.24)} ${String(x * 0.86)} ${String(-h * 0.6)}Q${String(x * 0.4)} ${String(-h * 0.84)} ${String(x * 0.42)} ${String(-h)}Z`
  const spout = (open: number): string => {
    const at = x * 0.8 + 26
    const bar = `M${at.toFixed(1)} -94v-24m-20 0h40`
    return (
      path(`M${String(x * 0.7)} -80h${String(x * 0.1 + 52)}`, { ink: '#6b4a1d', w: 30 }) +
      path(`M${String(x * 0.7)} -80h${String(x * 0.1 + 52)}`, { ink: '#e3b04b', w: 20 }) +
      path(`M${String(x * 0.8 + 46)} -80v20`, { ink: '#6b4a1d', w: 26 }) +
      path(`M${String(x * 0.8 + 46)} -80v20`, { ink: '#e3b04b', w: 16 }) +
      `<g transform="rotate(${(open * 80).toFixed(0)} ${at.toFixed(1)} -94)">${path(bar, { ink: '#6b4a1d', w: 17 })}${path(bar, { ink: '#e0564a', w: 9 })}</g>`
    )
  }
  return (
    (tap === null ? '' : spout(tap)) +
    `<g transform="scale(${(1 + squash * 0.05).toFixed(3)} ${(1 - squash * 0.05).toFixed(3)})">` +
    path(
      `M${String(x * 0.44)} ${String(-h * 0.9)}q${String(x * 0.7)} ${String(-h * 0.02)} ${String(x * 0.42)} ${String(h * 0.34)}`,
      { ink: '#6b2e16', w: 22 },
    ) +
    path(
      `M${String(x * 0.44)} ${String(-h * 0.9)}q${String(x * 0.7)} ${String(-h * 0.02)} ${String(x * 0.42)} ${String(h * 0.34)}`,
      { ink: '#c56f43', w: 12 },
    ) +
    path(body, { fill: '#c56f43', ink: '#6b2e16', w: 6 }) +
    path(
      `M${String(-x * 0.93)} ${String(-h * 0.42)}Q0 ${String(-h * 0.3)} ${String(x * 0.93)} ${String(-h * 0.42)}`,
      { ink: '#f3d9a4', w: 9 },
    ) +
    path(
      Array.from({ length: 7 }, (_, i) => {
        const px = -x * 0.78 + (i * x * 1.56) / 6
        const py = -h * 0.315 + Math.abs(i - 3) * -4
        return `M${(px - 9).toFixed(1)} ${(py + 7).toFixed(1)}l9 -12l9 12`
      }).join(''),
      { ink: '#7fc4b4', w: 6 },
    ) +
    path(
      `M${String(-x * 0.72)} ${String(-h * 0.56)}q${String(-x * 0.18)} ${String(h * 0.16)} ${String(-x * 0.1)} ${String(h * 0.26)}`,
      { ink: '#e79a6c', w: 9 },
    ) +
    oval(0, -h, x * 0.48, 12, { fill: '#3a1a0e', ink: '#6b2e16', w: 7 }) +
    sign(0, -h * 0.17, LABEL.jug, Math.max(small, w * 0.15), '#fff3da') +
    '</g>'
  )
}
function read(work: unknown, o: Order): number | null {
  if (typeof work !== 'object' || work === null) return null
  const { poured } = work as { poured?: unknown }
  return typeof poured === 'number' && Number.isInteger(poured) && poured >= 0 && poured <= most(o)
    ? poured
    : null
}

/** A full jug is said in its parts, as the slip writes it. */
const amount = (n: number, jug: number): string => (n === jug ? said(n, jug) : saidMixed(n, jug))

function make(shop: Shop): ShopGame<Order> {
  const { stage } = shop
  const [counterG, jugG, slipG, cupG, streamG, clayG] = Array.from({ length: 6 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let order: Order | null = null
  let poured = 0
  let who = 'walker1'
  let holding = false
  let wait = 0
  let once = false // a key pours one part, and the jug stands up again
  let tip = 0
  let squash = 0
  let touched: 'pour' | 'clay' | null = null
  let end: ReturnType<typeof judge> | null = null
  /** What the result shows: how full the customer's glass is, in parts, how the clay jug tips to it, and the why. */
  let filled = 0
  let serving = 0
  let why = 0
  let spilled = 0
  const p = () => plan(shop.at())
  const pourKey = stage.key('', () => {
    one()
  })
  const undoKey = stage.key('', undo)
  const colours = (o: Order): readonly (readonly [number, string])[] => {
    if (o.way === 'out') return [[holds(o, poured), JUICE[0]]]
    return [
      ...o.have.map((n, i): readonly [number, string] => [n, JUICE[i] ?? JUICE[0]]),
      [poured, MANGO],
    ]
  }

  function drawCounter(): void {
    const { shape, view } = shop.at()
    const at = p()
    counterG.innerHTML =
      (at.back ? table(at.back, at.board.y + 10, '#ffe7bf', '#ffb566', '#7a360b') : '') +
      table(at.board, shape === 'wide' ? 0 : view.bottom + 20, '#fbd9a4', '#ff9a3d', '#7a360b')
  }
  /** The order: what is in, the blank, and what there should be, each with what it is under it (JC-01). */
  function drawSlip(): void {
    const o = order
    if (!o) return
    const { slip: s, small } = p()
    const y = s.y + 47
    const widthOf = (n: number): number => (n > o.jug ? 74 : fracWide(n, o.jug, 37))
    const amount = (x: number, n: number, fill = GIVEN): string =>
      n === o.jug ? frac(x, y, [n, o.jug], 37, fill) : mixed(x, y, n, o.jug, 37, fill)
    const blank = 78
    const [there, yours, wanted] =
      o.way === 'in'
        ? (['have', 'pour', 'want'] as const)
        : (['cupsIn', 'let', 'cupsWanted'] as const)
    const have = o.have.reduce((w, n) => w + widthOf(n) + 44, -44)
    // No nearer to each other than their names have room for.
    const apart = (a: keyof typeof LONG, b: keyof typeof LONG, wide: number): number =>
      Math.max(44, (small * (LONG[a] + LONG[b])) / 2 + 14 - (wide + blank) / 2)
    const [g1, g2] = [apart(there, yours, have), apart(yours, wanted, widthOf(o.want))]
    const all = have + g1 + blank + g2 + widthOf(o.want)
    const left = s.x + (s.w - all) / 2
    const name = s.y + 89 + small * 0.5
    let x = left
    let html = ''
    o.have.forEach((n, i) => {
      if (i) html += sign(x - 22, y, '+', 38)
      const w = widthOf(n)
      html += amount(x + w / 2, n)
      x += w + 44
    })
    x = left + have
    if (o.have.length > 1)
      html += path(`M${left.toFixed(1)} ${String(s.y + 85)}v4H${x.toFixed(1)}v-4`, {
        ink: '#a58f7a',
        w: 3,
      })
    html += sign(left + have / 2, name, LABEL[there], small)
    html += sign(x + g1 / 2, y, o.way === 'in' ? '+' : '-', 37)
    x += g1
    html +=
      box(x + 2, s.y + 8, blank - 4, 78, 12, {
        fill: poured ? '#e3f1fb' : '#fff',
        ink: MADE,
        w: 3.5,
        more: poured ? '' : 'stroke-dasharray="8 7"',
      }) +
      (poured ? frac(x + blank / 2, y, [poured, o.jug], 37, MADE) : '') +
      sign(x + blank / 2, name, LABEL[yours], small, MADE)
    x += blank
    html += sign(x + g2 / 2, y, '=', 38)
    x += g2 + widthOf(o.want) / 2
    html += amount(x, o.want) + sign(x, name, LABEL[wanted], small)
    slipG.innerHTML =
      plaque(s.x, s.y, s.w, s.h) +
      oval(s.x + s.w / 2, s.y + 3, 7, 7, { fill: '#e0564a', ink: '#7b1a14', w: 3 }) +
      html
  }
  /** The customer's glass: it holds exactly the order. */
  function drawCup(): void {
    const o = order
    if (!o) return
    const { cup, slip } = p()
    const w = cup.w
    // JC-10: at the end what ran over stands on the glass, part by part, so both draw back until they fit under the slip.
    const over = Math.max(0, end?.off ?? 0)
    const all = Math.min(cup.h / o.want, (cup.y - slip.y - slip.h - 14) / (o.want + over))
    const u = lerp(cup.h / o.want, all, why)
    const h = u * o.want
    const [l, y] = [cup.x - w / 2, cup.y]
    const inside = Math.min(filled, o.want)
    let html = ''
    if (spilled > 0)
      html += path(
        `M${String(l + 6)} ${String(y - h - 8)}Q${String(l - 22)} ${String(y - h - 4)} ${String(l - 18)} ${String(y - h + h * spilled)}q-16 0 -30 13h${String(w + 96)}q-14 -13 -30 -13Q${String(l + w + 22)} ${String(y - h - 4)} ${String(l + w - 6)} ${String(y - h - 8)}Z`,
        { fill: MIX, ink: '#a5500c', w: 4 },
      )
    html += box(l, y - h, w, h, 10, { fill: '#f0fbff', w: 0 })
    if (why > 0) {
      // JC-10: what was there, what was poured, and what is missing, part by part.
      let at = 0
      for (const [n, colour] of colours(o)) {
        const top = Math.min(o.want, at + n)
        if (top > at) html += box(l, y - top * u, w, (top - at) * u, 0, { fill: colour, w: 0 })
        at += n
      }
      let marks = ''
      for (let i = 1; i < o.want; i++)
        marks += `M${String(l)} ${(y - i * u).toFixed(1)}h${String(w)}`
      html += path(marks, { ink: 'rgba(60,60,90,.5)', w: Math.min(2.5, u * 0.14) })
      const off = end?.off ?? 0
      const edge = Math.min(4.5, u * 0.18)
      const from = off < 0 ? o.want + off : o.want
      for (let i = 0; i < Math.abs(off); i++)
        html += box(
          l + 5,
          y - (from + i + 1) * u + edge,
          w - 10,
          u - 2 * edge,
          Math.min(6, u * 0.2),
          {
            fill: off > 0 ? MIX : 'rgba(255,255,255,.7)',
            ink: '#c23b14',
            w: edge,
            more: 'stroke-dasharray="9 7"',
          },
        )
    } else if (inside > 0) html += box(l, y - inside * u, w, inside * u, 6, { fill: MIX, w: 0 })
    html +=
      box(l, y - h, w, h, 10, { ink: '#3b6f86', w: 5 }) +
      path(`M${String(l + 14)} ${String(y - h + 18)}v${String(h * 0.45)}`, { ink: '#ffffff', w: 6 })
    if (end && end.off <= 0 && why > 0) {
      // As long as there is room for under what the slip says.
      const { slip } = p()
      const under = slip.x < cup.x + 50 && cup.x < slip.x + slip.w ? slip.y + slip.h + 8 : 0
      const up = Math.max(12, Math.min(66, y - h - 4 - under))
      const straw = `M${String(cup.x + 10)} ${String(y - h + 4)}l${(up * 0.24).toFixed(1)} ${(-up).toFixed(1)}l18 -8`
      html += path(straw, { ink: INK, w: 13 }) + path(straw, { ink: '#e0564a', w: 7 })
    }
    if (end?.verdict === 'right' && why > 0)
      html +=
        path(`M${String(cup.x - 26)} ${String(y - h - 34)}l12 40`, { ink: '#7a4a1c', w: 5 }) +
        path(
          `M${String(cup.x - 66)} ${String(y - h - 22)}q20 -44 62 -24q-8 4 -10 12q-10 -8 -18 4q-10 -6 -16 4q-8 -4 -18 4Z`,
          { fill: '#8d63c9', ink: '#4a2a78', w: 4 },
        )
    cupG.innerHTML = html
  }
  function drawClay(): void {
    const o = order
    if (!o) return
    const { clay, base } = p()
    const lean = serving
    const cup = p().cup
    const k = ease(Math.min(1, lean))
    // Smaller at the counter behind.
    const far = cup.y < base ? lerp(1, 0.66, k) : 1
    const x = lerp(clay.x, cup.x - clay.w * 0.36 * far, k)
    const y = lerp(base, cup.y - cup.h - 62 + clay.h * far, k)
    const turn = lean > 1 ? Math.min(1, lean - 1) * 62 : 0
    clayG.innerHTML = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${far.toFixed(3)}) rotate(${turn.toFixed(1)} ${String(clay.w * 0.2)} ${String(-clay.h)})">${clayJug(clay.w, clay.h, squash, o.way === 'out' ? (holding ? 1 : 0) : null, p().small)}</g>`
    if (lean > 1.5 && filled > 0 && filled < holds(o, poured)) {
      const top = cup.y - cup.h - 34
      const run = `M${(cup.x - 26).toFixed(1)} ${(top - 24).toFixed(1)}q27 4 29 50V${String(cup.y - 10)}`
      clayG.innerHTML =
        path(run, { ink: '#a5500c', w: 18 }) + path(run, { ink: MIX, w: 11 }) + clayG.innerHTML
    }
    // A pan for the birds catches what is let out.
    if (o.way === 'out') {
      const px = clay.x + clay.w * 0.4 + 46
      const birds = (dx: number, k: number): string =>
        move(px + dx, base - 82 * k + 6, pigeon(poured > 0 ? 'glad' : 'ok'), ` scale(${String(k)})`)
      clayG.innerHTML +=
        birds(128, 0.62) +
        path(`M${String(px - 54)} ${String(base - 20)}h108l-14 20h-80Z`, {
          fill: '#cfd8df',
          ink: '#44525e',
          w: 5,
        }) +
        (poured > 0
          ? path(`M${String(px - 44)} ${String(base - 17)}h88`, { ink: JUICE[0], w: 8 })
          : '')
    }
    undoKey.at(
      clay.x - clay.w / 2,
      base - clay.h,
      clay.w * 0.94,
      clay.h * (o.way === 'out' ? 0.7 : 1),
    )
    undoKey.name(o.way === 'out' ? NAME.back : NAME.undo)
    undoKey.on(shop.live() && poured > 0)
  }
  /** What to hold: the measuring cup, or the clay jug's tap. */
  function pourBox(): Rect {
    const { clay, glass, base } = p()
    return order?.way === 'out'
      ? { x: clay.x + clay.w * 0.36, y: base - 136, w: 118, h: 144 }
      : { x: glass.x - glass.w / 2 - 6, y: base - glass.h - 6, w: glass.w * 1.4, h: glass.h + 12 }
  }
  function drawJug(): void {
    const o = order
    if (!o) return
    const { clay, glass, base } = p()
    const running = tip > 0.6 && holding
    if (o.way === 'out') {
      const x = clay.x + clay.w * 0.4 + 46
      jugG.innerHTML = ''
      streamG.innerHTML = running
        ? path(`M${x.toFixed(1)} ${String(base - 52)}v34`, { ink: '#a5500c', w: 15 }) +
          path(`M${x.toFixed(1)} ${String(base - 52)}v34`, { ink: JUICE[0], w: 9 })
        : ''
    } else {
      const k = ease(tip)
      // Its lip goes over the clay jug's mouth.
      const lip: Point = {
        x: lerp(glass.x - glass.w / 2, clay.x + 8, k),
        y: lerp(base - glass.h, base - clay.h - 26, k),
      }
      jugG.innerHTML = move(
        lip.x + glass.w / 2,
        lip.y + glass.h,
        glassJug(glass.w, glass.h, o.jug, o.jug - poured, MANGO, k, p().small),
      )

      const fall = running && poured <= o.jug && (once || holding) && !dry()
      const [sx, sy] = [clay.x, base - clay.h - 24]
      streamG.innerHTML = fall
        ? path(`M${String(sx + 6)} ${String(sy)}q-7 8 -6 34`, { ink: '#a5760c', w: 17 }) +
          path(`M${String(sx + 6)} ${String(sy)}q-7 8 -6 34`, { ink: MANGO, w: 11 })
        : ''
    }
    const b = pourBox()
    pourKey.at(b.x, b.y, b.w, b.h)
    pourKey.name(o.way === 'out' ? NAME.let : NAME.pour)
    pourKey.on(shop.live() && poured < most(o))
  }
  const dry = (): boolean => !!order && poured >= most(order) && wait < GLUG - 0.2
  function drawPeople(t = 0): void {
    const at = p()
    const look = People.CAST[who]
    const high = look?.['chair'] ? 88 : 106 * Number(look?.['size'] ?? 1)
    const good = end?.verdict === 'right'
    const folk: Person[] = [
      {
        who,
        x: at.who.x,
        y: at.who.y + (high - 74) * at.who.k,
        k: at.who.k,
        phi: -0.5,
        mood: end && filled > 0 && (why > 0 || spilled > 0) ? (good ? 'glad' : 'sigh') : 'calm',
        t,
      },
    ]
    shop.people(folk)
  }
  function draw(): void {
    drawCounter()
    drawSlip()
    drawCup()
    drawClay()
    drawJug()
    drawPeople()
  }

  /** One part more, if there is one. */
  function pour(): boolean {
    const o = order
    if (!o || !shop.live()) return false
    if (poured >= most(o)) {
      shop.say(o.way === 'in' ? NAME.empty : NAME.dry)
      return false
    }
    poured++
    squash = 1
    shop.play('jug', Math.min(9, Math.round((9 * poured) / Math.max(4, o.jug))))
    drawSlip()
    drawClay()
    drawJug()
    shop.changed()
    const f = said(poured, o.jug)
    shop.say(o.way === 'in' ? NAME.poured(f) : NAME.out(f))
    return true
  }
  function one(): void {
    if (!pour()) return
    // The jug tips and stands up again.
    if (shop.calm) return
    holding = once = true
    wait = GLUG
    stage.wake()
  }
  function undo(): void {
    if (!shop.live() || poured === 0) return
    poured = 0
    squash = 1
    shop.play('splash')
    draw()
    shop.changed()
    shop.say(order?.way === 'out' ? NAME.noneOut : NAME.none)
  }
  const inside = (r: Rect, q: Point): boolean =>
    q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h
  const finger: Finger = {
    down(q) {
      const { clay, base } = p()
      const spare = 10
      const b = pourBox()
      if (inside({ x: b.x - spare, y: b.y - spare, w: b.w + spare * 2, h: b.h + spare * 2 }, q)) {
        touched = 'pour'
        holding = true
        once = false
        wait = GLUG
        if (!pour()) holding = false
      } else if (
        inside(
          { x: clay.x - clay.w * 0.6, y: base - clay.h - 14, w: clay.w * 1.2, h: clay.h + 20 },
          q,
        )
      )
        touched = 'clay'
      else touched = null
    },
    up(_, far) {
      if (touched === 'clay' && !far) undo()
      if (!once) holding = false
      touched = null
      drawClay()
    },
    cancel() {
      if (!once) holding = false
      touched = null
      drawClay()
    },
  }

  return {
    begin(next, work) {
      order = next
      const random = shop.looks()
      who = FOLK[Math.floor(random() * FOLK.length)] ?? 'walker1'
      poured = read(work, next) ?? 0
      holding = once = false
      tip = squash = filled = serving = why = spilled = 0
      touched = null
      end = null
    },
    opening: () => (order?.way === 'out' ? LET_OUT : OPENING),
    reads: () => {
      const { base, cup, glass } = p()
      return [cup, { ...glass, y: base }].map(({ x, y, w, h }) => ({
        x: x - w / 2,
        y: y - h,
        w,
        h,
      }))
    },
    told: () => {
      const o = order
      if (!o) return ''
      return NAME.order(
        listed(o.have.map((n) => saidMixed(n, o.jug))),
        amount(o.want, o.jug),
        o.way === 'out',
      )
    },
    work: () => ({ poured }),
    ready: () => poured > 0,
    submit(): Judged {
      const o = order
      if (!o) throw new Error('no round')
      const found = judge(o, poured)
      const got = holds(o, poured)
      end = found
      holding = once = false
      tip = squash = 0
      draw()
      const run = 0.9 + Math.min(1.6, got * 0.14)
      const steps: Step[] = [
        {
          at: 0.1,
          for: 0.5,
          sound: () => {
            shop.play('mix')
          },
          show: (t) => {
            squash = Math.sin(t * Math.PI * 4) * (1 - t)
            drawClay()
          },
        },
        {
          at: 0.65,
          for: 0.6,
          show: (t) => {
            serving = t
            drawClay()
          },
        },
        {
          at: 1.25,
          for: 0.35,
          show: (t) => {
            serving = 1 + t
            drawClay()
          },
        },
        {
          at: 1.5,
          for: run,
          sound: () => {
            shop.play('fill')
          },
          show: (t) => {
            filled = got * t
            drawCup()
            drawClay()
          },
        },
      ]
      let t = 1.5 + run
      if (found.off > 0) {
        steps.push({
          at: t - 0.15,
          for: 0.5,
          sound: () => {
            shop.play('splash')
          },
          show: (k) => {
            spilled = k
            drawCup()
            drawPeople()
          },
        })
        t += 0.5
      }
      steps.push(
        {
          at: t + 0.1,
          for: 0.5,
          show: (k) => {
            serving = k < 1 ? 2 - 2 * k : 0
            drawClay()
          },
        },
        {
          at: t + 0.65,
          for: 0.3,
          sound: () => {
            shop.play(found.verdict === 'right' ? 'star' : found.off < 0 ? 'glug' : 'wobble')
          },
          show: (k) => {
            why = Math.max(0.01, k)
            drawCup()
            drawPeople()
          },
        },
      )
      return {
        right: found.verdict === 'right',
        // When it was the player who had to let some out, too much is what they left in.
        line: RESULT[o.way === 'out' && found.verdict === 'over' ? 'stayed' : found.verdict],
        steps,
        told: NAME.got(amount(got, o.jug)),
      }
    },
    finger,
    layout: draw,
    frame(dt) {
      let more = false
      if (holding && order) {
        wait -= dt
        if (wait <= 0) {
          if (once || !pour()) {
            holding = once = false
            drawClay()
          } else wait += GLUG
        }
        more = true
      }
      const to = holding ? 1 : 0
      const was = tip
      tip = shop.calm ? to : near(tip, to, dt, 14)
      if (Math.abs(tip - to) < 0.01) tip = to
      if (tip !== was || more) drawJug()
      if (squash > 0 && !end) {
        squash = Math.max(0, squash - dt * 4)
        drawClay()
        more = true
      }
      return more || tip !== to
    },
    hint() {
      if (poured > 0 || holding) return null
      const b = pourBox()
      const x = b.x + b.w * 0.42
      return [
        { x, y: b.y + b.h * 0.2 },
        { x, y: b.y + b.h * 0.5 },
      ]
    },
    rest() {
      finger.cancel?.()
      holding = once = false
    },
  }
}

export const JUICES: Kind<Order> = {
  name: 'Juice Stand',
  keeper: ['juice', 'Zhenyi'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
