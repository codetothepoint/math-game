// The Fabric Shop up close (specs/stalls/w04-fabric-shop.md): a strip of cloth to snip at its chalk lines, and a wall of banners
// that were made from strips just like it.
import { box, INK, line as points, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, near, type Finger, type Key, type Step } from '../../town-games/stage.ts'
import { richText, widthOf } from '../bakery/view/writing.js'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { GIVEN, mixed, move, plaque, sign, sum, sumWide, table, TERM, wall } from '../shop/look.ts'
import { listed, said, saidMixed } from '../shop/say.ts'
import { art } from './lessons.ts'
import { inOrder, judge, pieces, ROUNDS, type Strip } from './rounds.ts'
import { cardWords, LESSONS, NAME, OPENING, RESULT } from './words.ts'

/** Cloths, each with its dots or stripes and its edge. */
const CLOTHS = [
  ['#f58fa5', '#fff1f4', '#8a2f48'],
  ['#fbd05a', '#e8892f', '#7d4a0c'],
  ['#7cc7e8', '#ffffff', '#1f4a6b'],
  ['#8fd08a', '#fdf6c9', '#2f6a2f'],
  ['#f2905a', '#ffe3c4', '#7a360b'],
  ['#b590e4', '#f6ecff', '#4a2a78'],
] as const
type Cloth = (typeof CLOTHS)[number]

function plan(at: Layout, parts: number) {
  const { play, corner, shape, view } = at
  const wide = shape === 'wide'
  const cols = shape === 'tall' ? 2 : 3
  const [h, lead] = wide ? [84, 78] : [104, 92]
  const under = 306
  // Held sideways the strip is over Submit, and its sum beside it.
  const top = wide
    ? Math.min(corner.y - 10, play.y + play.h - 98) - h - lead
    : play.y + play.h - under - Math.min(60, (play.h - under - 330) / 3)
  // Room for every cut the strip can have, and a finger's width to each part (SH-31).
  const gap = shape === 'tall' ? 8 : 16
  const u = (Math.min(play.w - (wide ? 40 : 6), 760) - gap * (parts - 1)) / parts
  const y = top + lead
  const room = top - play.y - 14
  const high = Math.min(150, room / (6 / cols))
  const cell = play.w / cols
  return {
    top,
    /** The strip's middle, its part and its height. */
    x: play.x + play.w / 2,
    y,
    u,
    gap,
    h,
    sumY: y + h + 50,
    sumX: wide ? play.x + (play.w - corner.w) / 2 : play.x + play.w / 2,
    sumW: wide ? play.w - corner.w - 10 : play.w - 20,
    cell: (i: number): Rect => ({
      x: play.x + (i % cols) * cell,
      y: play.y + 10 + Math.floor(i / cols) * high + (room - high * (6 / cols)) / 2,
      w: cell,
      h: high,
    }),
    rows: 6 / cols,
    high,
    board: {
      x: play.x - (wide ? 0 : 24),
      y: top,
      w: view.right - play.x + 40,
      h: wide ? view.bottom + 30 - top : play.y + play.h - top + 6,
    },
  }
}

function room(at: Layout): string {
  const { view, shape } = at
  const p = plan(at, 4)
  const floor = shape === 'wide' ? view.bottom - 64 : p.board.y + p.board.h
  const lines = Array.from({ length: p.rows }, (_, j) => {
    const { y } = p.cell(j * (6 / p.rows))
    return path(
      `M${String(at.play.x - 20)} ${String(y - 6)}Q${String(at.play.x + at.play.w / 2)} ${String(y + 12)} ${String(view.right + 10)} ${String(y - 6)}`,
      { ink: '#8a6a45', w: 5 },
    )
  }).join('')
  return (
    wall(view, floor, {
      wall: '#cdb6ee',
      stripe: '#dccbf6',
      panel: '#fff1dc',
      groove: '#e0c79c',
      floor: '#b98a5a',
    }) + lines
  )
}

/** A piece of cloth `w` by `h` from its top left corner, its two ends plain or cut. */
function cloth([base, dots, edge]: Cloth, w: number, h: number, seed = 0): string {
  let spots = ''
  const step = 30
  for (let i = 0; i * step < w - 10; i++)
    for (let j = 0; j < 3; j++) {
      const [x, y] = [14 + i * step + (j % 2) * 15, h * (0.2 + 0.3 * j)]
      if (x < w - 8) spots += oval(x, y, 4.5, 4.5, { fill: dots, w: 0 })
    }
  return (
    box(0, 0, w, h, 5, { fill: base, w: 0 }) +
    (seed % 2
      ? path(
          `M4 ${String(h * 0.5)}H${String(w - 4)}M4 ${String(h * 0.22)}H${String(w - 4)}M4 ${String(h * 0.78)}H${String(w - 4)}`,
          { ink: dots, w: 6 },
        )
      : spots) +
    box(0, 0, w, h, 5, { ink: edge, w: 4 })
  )
}
/** A banner of flags on its string, hung in a cell: how long each flag is, in parts, and its sum under it. */
function banner(
  c: Rect,
  all: readonly number[],
  yard: number,
  look: Cloth,
  t = 0,
  lit = false,
): string {
  const total = all.reduce((a, b) => a + b, 0)
  const wide = Math.min(c.w - 46, 330)
  const u = (wide - (all.length - 1) * 5) / total
  const x0 = c.x + (c.w - wide) / 2
  const h = Math.min(50, c.h * 0.36)
  let x = x0
  let flags = ''
  all.forEach((n, i) => {
    const w = n * u
    const sway = Math.sin(t * 5 + i * 0.9) * (t > 0 ? 5 : 0)
    flags +=
      path(
        points([
          [x, c.y],
          [x + w, c.y],
          [x + w + sway, c.y + h],
          [x + w / 2 + sway, c.y + h * 0.72],
          [x + sway, c.y + h],
        ]),
        { fill: look[0], ink: look[2], w: 3.5 },
      ) +
      path(`M${String(x + 6)} ${String(c.y + 9)}h${String(Math.max(1, w - 12))}`, {
        ink: look[1],
        w: 5,
      })
    x += w + 5
  })
  const most = Math.min(25, (c.h - h - 12) / 2.15)
  const size = Math.min(most, (most * (c.w - 10)) / sumWide(all, yard, most))
  const s = sum(
    c.x + c.w / 2 - sumWide(all, yard, size) / 2,
    c.y + h + 5 + size * 1.05,
    all,
    yard,
    size,
    GIVEN,
  )
  return (
    (lit
      ? box(c.x + 5, c.y - 12, c.w - 10, c.h - 4, 16, {
          fill: 'rgba(255,255,255,.75)',
          ink: '#e4572e',
          w: 6,
        })
      : '') +
    path(`M${String(x0 - 12)} ${String(c.y)}H${String(x0 + wide + 12)}`, { ink: '#6e4a2a', w: 5 }) +
    flags +
    s.svg
  )
}
const SCISSORS =
  path('M-8 -6L36 14M-8 14L36 -6', { ink: '#3b4a57', w: 10 }) +
  path('M-8 -6L36 14M-8 14L36 -6', { ink: '#dfe7ee', w: 5 }) +
  oval(-20, -11, 12, 9, { ink: '#e0564a', w: 7 }) +
  oval(-20, 19, 12, 9, { ink: '#e0564a', w: 7 }) +
  oval(13, 4, 3, 3, { fill: '#3b4a57', w: 0 })

function read(work: unknown, s: Strip): number[] | null {
  if (typeof work !== 'object' || work === null) return null
  const { cuts } = work as { cuts?: unknown }
  if (!Array.isArray(cuts) || new Set(cuts).size !== cuts.length) return null
  return cuts.every((c) => Number.isInteger(c) && c > 0 && c < s.parts) ? (cuts as number[]) : null
}

function make(shop: Shop): ShopGame<Strip> {
  const { stage } = shop
  const [tableG, wallG, stripG, sumG, handG] = Array.from({ length: 5 }, () => stage.group()) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  let strip: Strip | null = null
  let cuts: number[] = []
  let look: Cloth = CLOTHS[0]
  let first = 0
  let lines: Key[] = []
  /** How many gaps each part has moved from where the whole strip lies, which follows the cuts. */
  let slid: number[] = []
  let swiping: { x: number; y: number } | null = null
  let end: ReturnType<typeof judge> | null = null
  // What the result shows: how far the flags have flown to the wall, how much they wave, what hops, and the count along the strip.
  let flown = 0
  let waving = 0
  let hop = 0
  let sorted = 0
  let counted = -1
  const p = () => plan(shop.at(), strip?.parts ?? 4)
  const now = (): number[] => pieces(strip?.parts ?? 1, cuts)
  const goal = (): number[] => {
    const n = strip?.parts ?? 1
    return Array.from({ length: n }, (_, i) => {
      const before = cuts.filter((c) => c <= i).length
      return before - cuts.length / 2
    })
  }
  const left = (): number => p().x - ((strip?.parts ?? 1) * p().u) / 2
  /** Where the chalk line after part `c` is now. */
  const lineAt = (c: number): number =>
    left() + c * p().u + (((slid[c - 1] ?? 0) + (slid[c] ?? 0)) / 2) * p().gap

  function drawTable(): void {
    const { view, shape } = shop.at()
    const at = p()
    const s = strip
    if (!s) return
    const b = at.board
    tableG.innerHTML = table(
      b,
      shape === 'wide' ? 0 : view.bottom + 20,
      '#fbe3bd',
      '#8f6cc4',
      '#5a3f2a',
    )
    // The strip's length on its tag, and what the card asks for.
    const x = left() - 6
    const tagW = 120
    let html =
      path(
        points([
          [x, b.y + 42],
          [x + 22, b.y + 12],
          [x + tagW, b.y + 12],
          [x + tagW, b.y + 72],
          [x + 22, b.y + 72],
        ]),
        { fill: '#fffaf0', ink: '#8a5426', w: 4 },
      ) +
      oval(x + 18, b.y + 42, 5, 5, { fill: '#8a5426', w: 0 }) +
      mixed(x + 70, b.y + 41, s.parts, s.yard, 27)
    if (s.card) {
      const text = cardWords(s.card, s.yard)
      const size = 25
      const plainWide = widthOf(text.replace(/\{.*\}/, '00'), size, 700) * 1.02 + 34
      const w = Math.min(at.board.w - tagW - 60, plainWide)
      const cx = x + tagW + 26
      const rich = richText(text, cx + 17, 0, w, size)
      const swing =
        hop > 0 && hop < 1 && end?.verdict === 'card' ? Math.sin(hop * 18) * 7 * (1 - hop * 0.6) : 0
      html += `<g transform="rotate(${swing.toFixed(1)} ${(cx + w / 2).toFixed(0)} ${(b.y + 12).toFixed(0)})">${plaque(cx, b.y + 10, w, 60, '#fff6c9', '#b98a16')}${move(0, b.y + 40 - rich.h / 2, rich.svg.replaceAll('font-weight="500"', 'font-weight="700"'))}${hop >= 1 && end?.verdict === 'card' ? box(cx - 5, b.y + 5, w + 10, 70, 14, { ink: TERM, w: 6 }) : ''}${oval(cx + w / 2, b.y + 12, 7, 7, { fill: '#e0564a', ink: '#7b1a14', w: 3 })}</g>`
    }
    tagG.innerHTML = html
  }
  const tagG = stage.group()
  function drawWall(): void {
    const at = p()
    const s = strip
    if (!s) return
    const t = waving
    wallG.innerHTML = s.wall
      .map((w, i) =>
        banner(
          at.cell(i),
          w,
          s.yard,
          CLOTHS[(first + 1 + i) % CLOTHS.length] ?? look,
          t,
          end?.twin === i && flown >= 1,
        ),
      )
      .join('')
    if (end && end.verdict !== 'card' && flown > 0) {
      const to = at.cell(s.wall.length)
      const mine = now()
      const flags = sorted > 0 ? inOrder(mine) : mine
      const from: Rect = { x: at.x - to.w / 2, y: at.y, w: to.w, h: to.h }
      const k = ease(Math.min(1, flown))
      const c: Rect = {
        x: lerp(from.x, to.x, k),
        y: lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * 40,
        w: to.w,
        h: to.h,
      }
      wallG.innerHTML += banner(c, flags, s.yard, look, t, end.verdict === 'taken' && flown >= 1)
    }
  }
  function drawStrip(): void {
    const at = p()
    const s = strip
    if (!s) return
    const x0 = left()
    const all = now()
    const away = end !== null && end.verdict !== 'card' && flown > 0 && counted < 0
    let at0 = 0
    let html = ''
    all.forEach((n, i) => {
      const x = x0 + at0 * at.u + (slid[at0] ?? 0) * at.gap
      // FB-10: what the card turned away hops, and stays up with a ring round it.
      const turned = end?.hop.includes(i) === true
      const up = !turned ? 0 : hop < 1 ? -Math.abs(Math.sin(hop * Math.PI * 3)) * 26 : -12
      let chalk = ''
      for (let j = 1; j < n; j++) chalk += `M${(j * at.u).toFixed(1)} 5v${String(at.h - 10)}`
      html += move(
        x,
        at.y + up,
        path(`M8 ${String(at.h + 5)}h${(n * at.u - 8).toFixed(1)}`, {
          ink: 'rgba(80,50,30,.25)',
          w: 9,
        }) +
          cloth(look, n * at.u, at.h, first) +
          path(chalk, { ink: '#fffdf4', w: 5, more: 'stroke-dasharray="9 9"' }) +
          (all.length > 1 && counted < 0
            ? box((n * at.u) / 2 - 27, at.h / 2 - 35, 54, 70, 12, {
                fill: 'rgba(255,253,244,.92)',
                w: 0,
              }) + fracOn((n * at.u) / 2, at.h / 2, n, s.yard)
            : '') +
          (turned && hop >= 1 ? box(-3, -3, n * at.u + 6, at.h + 6, 8, { ink: TERM, w: 6 }) : ''),
      )
      at0 += n
    })
    if (counted >= 0) {
      // FB-10: the sum counts up along the strip.
      for (let c = 1; c <= Math.min(s.parts, counted); c++)
        html +=
          oval(
            x0 + (c - 0.5) * at.u,
            at.y + at.h / 2,
            Math.min(24, at.u * 0.42),
            Math.min(24, at.u * 0.42),
            { fill: '#fffdf4', ink: INK, w: 3 },
          ) + sign(x0 + (c - 0.5) * at.u, at.y + at.h / 2, String(c), Math.min(27, at.u * 0.5))
    }
    stripG.innerHTML = html
    stripG.setAttribute('opacity', away ? '0' : '1')
    lines.forEach((key, i) => {
      const c = i + 1
      const cut = cuts.includes(c)
      const wide = Math.max(at.u * 0.8, 40)
      key.at(lineAt(c) - wide / 2, at.y - 6, wide, at.h + 12)
      const after = said(c, s.yard)
      key.name(cut ? NAME.pin(after) : NAME.snip(after))
      key.pressed(cut)
      key.on(shop.live())
    })
  }
  function fracOn(x: number, y: number, n: number, d: number): string {
    return sum(x - sumWide([n], d, 27) / 2, y, [n], d, 27).svg
  }
  function drawSum(): void {
    const at = p()
    const s = strip
    if (!s) return
    const all = now()
    const wide = (z: number): number => sumWide(all, s.yard, z) + z * 3.4
    // At the end Again is beside Next, and in a short window that is where the sum was.
    const { shape, view } = shop.at()
    const again = end && shape === 'wide' ? 130 * view.dp : 0
    const z = Math.min(40, (40 * (at.sumW - again)) / wide(40))
    const x = at.sumX - again / 2 - wide(z) / 2
    const written = all.length > 1 ? sum(x + z * 3.4, at.sumY, all, s.yard, z).svg : ''
    sumG.innerHTML =
      all.length > 1 || counted >= 0
        ? mixed(x + z * 1.1, at.sumY, s.parts, s.yard, z) +
          sign(x + z * 2.65, at.sumY, '=', z) +
          written
        : ''
  }
  function draw(): void {
    drawTable()
    drawWall()
    drawStrip()
    drawSum()
  }

  function snip(c: number, only = false): void {
    if (!shop.live() || !strip) return
    const cut = cuts.includes(c)
    if (cut && only) return
    cuts = cut ? cuts.filter((x) => x !== c) : [...cuts, c].sort((a, b) => a - b)
    shop.play(cut ? 'cloth' : 'snap')
    if (shop.calm) slid = goal()
    drawStrip()
    drawSum()
    shop.changed()
    const { yard } = strip
    const all = now()
    shop.say(all.length > 1 ? NAME.pieces(listed(all.map((n) => said(n, yard)))) : NAME.whole)
  }
  /** The chalk line nearest a finger on the strip. */
  function lineNear(x: number, y: number): number | null {
    const at = p()
    const n = strip?.parts ?? 1
    if (y < at.y - 24 || y > at.y + at.h + 24) return null
    let best: number | null = null
    let least = Math.max(at.u * 0.6, 26 * shop.at().view.dp)
    for (let c = 1; c < n; c++) {
      const d = Math.abs(x - lineAt(c))
      if (d < least) [best, least] = [c, d]
    }
    return best
  }
  function showHand(): void {
    handG.innerHTML = swiping ? move(swiping.x, swiping.y, SCISSORS, ' rotate(-70)') : ''
  }
  const finger: Finger = {
    down(pt) {
      swiping = { x: pt.x, y: pt.y }
    },
    move(pt) {
      const was = swiping
      if (!was) return
      const at = p()
      const [y0, y1] = [Math.min(was.y, pt.y), Math.max(was.y, pt.y)]
      // Across a chalk line while it runs down or up the cloth.
      if (y1 > at.y && y0 < at.y + at.h && y1 - y0 > Math.abs(pt.x - was.x) * 0.5) {
        const c = lineNear((was.x + pt.x) / 2, Math.min(at.y + at.h, Math.max(at.y, pt.y)))
        if (c !== null && !cuts.includes(c)) snip(c, true)
      }
      swiping = { x: pt.x, y: pt.y }
      showHand()
    },
    up(pt, far) {
      swiping = null
      showHand()
      if (far) return
      const c = lineNear(pt.x, pt.y)
      if (c !== null) snip(c)
    },
    cancel() {
      swiping = null
      showHand()
    },
  }

  return {
    begin(next, work) {
      strip = next
      const random = shop.looks()
      first = Math.floor(random() * CLOTHS.length)
      look = CLOTHS[first] ?? CLOTHS[0]
      cuts = read(work, next) ?? []
      slid = goal()
      swiping = end = null
      flown = waving = hop = sorted = 0
      counted = -1
      for (const key of lines) key.node.remove()
      lines = Array.from({ length: next.parts - 1 }, (_, i) =>
        stage.key('', () => {
          snip(i + 1)
        }),
      )
    },
    work: () => ({ cuts }),
    ready: () => cuts.length > 0,
    submit(): Judged {
      const s = strip
      if (!s) throw new Error('no round')
      const mine = now()
      const found = judge(s, mine)
      end = found
      slid = goal()
      swiping = null
      showHand()
      const steps: Step[] = []
      let t = 0.15
      if (found.verdict === 'card') {
        steps.push({
          at: t,
          for: 1.1,
          sound: () => {
            shop.play('wobble')
          },
          show: (k) => {
            hop = shop.calm ? 1 : k
            drawTable()
            drawStrip()
            drawSum()
          },
        })
        return { right: false, line: RESULT.card, steps }
      }

      steps.push({
        at: t,
        for: 0.75,
        sound: () => {
          shop.play('flap')
        },
        show: (k) => {
          flown = Math.max(0.001, k)
          drawWall()
          drawStrip()
        },
      })
      t += 0.8
      steps.push({
        at: t,
        for: 1.5,
        sound: () => {
          shop.play(found.verdict === 'right' ? 'star' : 'peg')
        },
        show: (k) => {
          if (found.verdict === 'taken' && k > 0.35) sorted = 1
          waving = found.verdict === 'right' && k < 1 && !shop.calm ? 0.01 + k * 1.5 : 0
          drawWall()
        },
      })
      t += 1.6
      // FB-10: back into one strip, and counted along.
      steps.push(
        {
          at: t,
          for: 0.4,
          sound: () => {
            shop.play('slide')
          },
          show: (k) => {
            counted = 0
            const from = goal()
            slid = from.map((v) => v * (1 - ease(k)))
            drawStrip()
            drawSum()
          },
        },
        ...Array.from({ length: s.parts }, (_, i): Step => ({
          at: t + 0.45 + i * 0.16,
          sound: () => {
            shop.play('tick')
          },
          show: () => {
            counted = i + 1
            drawStrip()
          },
        })),
      )
      return { right: found.verdict === 'right', line: RESULT[found.verdict], steps }
    },
    finger,
    layout: draw,
    frame(dt) {
      if (end) return false
      const to = goal()
      let more = false
      slid = slid.map((v, i) => {
        const next = near(v, to[i] ?? 0, dt, 18)
        if (Math.abs(next - (to[i] ?? 0)) > 0.01) more = true
        return Math.abs(next - (to[i] ?? 0)) > 0.01 ? next : (to[i] ?? 0)
      })
      if (more || slid.some((v, i) => v !== to[i])) drawStrip()
      return more
    },
    hint() {
      if (cuts.length > 0 || swiping) return null
      const at = p()
      const x = lineAt(1)
      return [
        { x, y: at.y - 26 },
        { x, y: at.y + at.h - 6 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
    told: () => {
      const s = strip
      if (!s) return ''
      const up = s.wall.map((w) => listed(w.map((n) => said(n, s.yard)))).join('; ')
      const card = s.card ? ` ${NAME.card(cardWords(s.card, s.yard).replace(/[{}]/g, ''))}.` : ''
      return `${NAME.strip(saidMixed(s.parts, s.yard))}.${card} ${up ? NAME.wall(up) : NAME.bare}.`
    },
  }
}

export const FABRIC: Kind<Strip> = {
  name: 'Fabric Shop',
  keeper: ['fabric', 'Ramanujan'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
