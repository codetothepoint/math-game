// Bulk Bins up close (specs/stalls/w04-bulk-bins.md): a long trough marked in pounds with a gate in it, a chute full of oats, and
// everybody who is waiting for theirs.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind as ShopKind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import {
  confetti,
  frac,
  fracWide,
  GIVEN,
  MADE,
  mixed,
  move,
  plaque,
  sign,
  wall,
} from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { ANIMALS, mouse, sack, type Animal } from './animals.ts'
import { art } from './lessons.ts'
import { helpings, judge, ROUNDS, served, total, type Order, type Verdict } from './rounds.ts'
import { LABEL, LESSONS, NAME, OPENING, RESULT } from './words.ts'

/** Each customer's own colour, in their sack and in the trough (BB-10). */
const COLOURS = [
  '#e8628f',
  '#3f9fd8',
  '#f2a93b',
  '#6fbb63',
  '#a37be0',
  '#e8734a',
  '#2fb0a0',
  '#d9c12f',
  '#c98ad6',
] as const
/**
 * BB-03: a finger that has rested on a mark this long meant it. One that leaves it this soon before it lifts, and by no more than
 * this many dp, only slipped.
 */
const RESTED = 0.22
const SLIP = 0.12
const ROLL = 8
/** Where the marks are closer than this many dp, a slow finger moves the gate slower than itself, as if they were this far apart. */
const APART = 9
/** A finger is slow up to the first of these speeds, in dp a second, and quick from the second. */
const SLOW = [90, 260] as const
/** How wide its own words are, in letters' sizes. */
const LONG = { pound: 2.8, pounds: 3.25 } as const
const s1 = (v: number): string => v.toFixed(1)

function plan(at: Layout, round: Order) {
  const { play, corner, shape, view } = at
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  const n = helpings(round).length
  const finger = 49 * view.dp
  const board: Rect = {
    x: play.x + play.w * (tall ? 0.02 : 0.12),
    y: play.y + 8,
    w: play.w * (tall ? 0.96 : 0.76),
    h: tall ? 108 : 84,
  }
  // From the bottom: the pounds' numbers, the trough, and room over it for the flag.
  const troughH = Math.max(tall ? 100 : 76, finger)
  const foot = wide ? Math.min(play.y + play.h - 12, corner.y - 2) : play.y + play.h - 40
  const trough: Rect = {
    x: play.x + (tall ? 30 : 46),
    y: foot - 46 - troughH,
    w: play.w - (tall ? 60 : 92),
    h: troughH,
  }
  /** The gate's flag, big enough to read in a small window. */
  const note = Math.max(22, 14.8 * view.dp)
  const flag = { w: Math.max(84, note * 3.4), h: Math.max(58, note * 2.3) }
  const strip = flag.h + 4
  const crowd: Rect = {
    x: play.x,
    y: board.y + board.h + 8,
    w: play.w,
    h: trough.y - strip - board.y - board.h - 12,
  }
  // In as many rows as make them biggest.
  const size = (r: number): number =>
    Math.min(1.6, crowd.w / Math.ceil(n / r) / 104, crowd.h / r / 128)
  const rows = [1, 2, 3].reduce((best, r) => (size(r) > size(best) + 0.04 ? r : best))
  const most = Math.ceil(n / rows)
  const k = size(rows)
  const spot = (i: number): Point => {
    const row = Math.floor(i / most)
    const count = row === rows - 1 ? n - most * row : most
    const gap = Math.min(crowd.w / most, 104 * k * 1.25)
    return {
      x: crowd.x + crowd.w / 2 + ((i % most) - (count - 1) / 2) * gap,
      y: crowd.y + crowd.h - 6 - (rows - 1 - row) * (crowd.h / rows),
    }
  }
  const marks = round.pounds * round.d
  const to = (p: number): number => trough.x + (trough.w * p) / marks
  return { note, flag, board, trough, crowd, spot, k, marks, to, strip, tall, wide }
}

function room(at: Layout): string {
  const { view, shape } = at
  return wall(view, view.bottom - (shape === 'wide' ? 66 : 120), {
    wall: '#f3d9a0',
    stripe: '#f8e4b8',
    panel: '#b5533f',
    groove: '#8f3c2c',
    floor: '#a9714a',
  })
}

function make(shop: Shop): ShopGame<Order> {
  const { stage } = shop
  const [boardG, crowdG, troughG, partyG, gateG] = Array.from({ length: 5 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  // What changes from one moment to the next is drawn apart from what doesn't, and nothing is drawn again as it was.
  const part = (into: SVGGElement): SVGGElement => {
    const g = stage.group()
    into.append(g)
    return g
  }
  const [bodyG, fillG, marksG, whyG, chuteG] = Array.from({ length: 5 }, () => part(troughG)) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const crowd: SVGGElement[] = []
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }
  let round: Order | null = null
  /** Where the gate is, in marks from the start. */
  let at = 0
  let who: Animal[] = []
  /**
   * The finger on the gate: where it is and how far along the marks that has brought the gate, how fast it goes, how long it has
   * been on this mark, and the mark it last rested on.
   */
  let held: {
    x: number
    to: number
    last: number
    /** Where on the trough it came down: a tap brings the gate there. */
    tap: number | null
    speed: number
    gone: number
    still: number
    rest: { at: number; x: number } | null
  } | null = null
  let end: Verdict | null = null
  // What the result shows: the oats running in, how many are served, the gate lifting, and why.
  let run = 0
  let done = 0
  let why = 0
  let party = 0
  let cheer = 0

  const p = () => {
    if (!round) throw new Error('no round')
    return plan(shop.at(), round)
  }
  const keyOn = stage.key(NAME.on, () => nudge(1))
  const keyBack = stage.key(NAME.back, () => nudge(-1))
  const keyOnPound = stage.key(NAME.onPound, () => nudge(round?.d ?? 1))
  const keyBackPound = stage.key(NAME.backPound, () => nudge(-(round?.d ?? 1)))

  /** BB-01: the order, with where the gate is in its blank. */
  function drawBoard(): void {
    const now = round
    if (!now) return
    const { board: b, tall } = p()
    const y = b.y + b.h / 2
    // Every piece with its width, so that the whole of it can be fitted to the board.
    type Piece = readonly [wide: number, draw: (x: number, size: number) => string]
    const text = (t: string, w: number, k = 1.25, ink = GIVEN): Piece => [
      w,
      (x, size) => sign(x, y, t, size * k, ink),
    ]
    const pieces: Piece[] = []
    now.kinds.forEach((kind, i) => {
      if (i) pieces.push(text('+', 0.95, 1.05))
      pieces.push(text(String(kind.count), 0.8, 1.35), text('×', 0.8, 1.1), [
        fracWide(kind.n, now.d, 1),
        (x, size) => frac(x, y, [kind.n, now.d], size),
      ])
    })
    pieces.push(text('=', 1, 1))
    const value = (v: number, ink: string): Piece => {
      const [whole, rest] = [Math.floor(v / now.d), v % now.d]
      const wide = whole && rest ? 2.3 : 1.5
      return [
        wide,
        (x, size) =>
          whole === 0 && rest === 0
            ? sign(x, y, '0', size * 1.35, ink)
            : mixed(x, y, v, now.d, size, ink),
      ]
    }
    // BB-10: both ways, where there is more than one way.
    if (why > 0 && end === 'right' && total(now) >= now.d) {
      pieces.push([
        fracWide(total(now), now.d, 1),
        (x, size) => frac(x, y, [total(now), now.d], size, MADE),
      ])
      pieces.push(text('=', 1, 1), value(at, MADE))
    } else if (at > 0 && (why === 0 || end === 'right')) pieces.push(value(at, MADE))
    else
      pieces.push([
        1.9,
        (x, size) =>
          box(x - size * 0.8, y - size * 0.85, size * 1.6, size * 1.7, 10, {
            ink: '#b98a4a',
            w: 3.5,
            more: 'stroke-dasharray="8 8"',
          }),
      ])
    const all = pieces.reduce((sum, [w]) => sum + w, 0)
    const size = Math.min(tall ? 42 : 34, (b.w - 40) / all, b.h * 0.4)
    let x = b.x + (b.w - all * size) / 2
    let html =
      path(
        `M${s1(b.x + 40)} ${s1(b.y - 30)}V${s1(b.y + 4)}M${s1(b.x + b.w - 40)} ${s1(b.y - 30)}V${s1(b.y + 4)}`,
        { ink: '#8a5426', w: 5 },
      ) + plaque(b.x, b.y, b.w, b.h)
    for (const [w, draw] of pieces) {
      html += draw(x + (w * size) / 2, size)
      x += w * size
    }
    boardG.innerHTML = html
  }

  function drawCrowd(): void {
    const now = round
    if (!now) return
    const { spot, k } = p()
    const want = helpings(now)
    const got = served(now, at)
    while (crowd.length < want.length) crowd.push(part(crowdG))
    crowd.forEach((g, i) => {
      if (i >= want.length) paint(g, '')
    })
    now.kinds
      .flatMap((kind, j) => Array.from({ length: kind.count }, () => who[j]))
      .forEach((animal, i) => {
        const g = crowd[i]
        if (!g) return
        const n = want[i] ?? 1
        const q = spot(i)
        const t = Math.max(0, Math.min(1, done - i))
        const fill = ((got[i] ?? 0) / n) * t
        const mood = t < 1 ? 'calm' : (got[i] ?? 0) === n ? 'glad' : 'sad'
        const hop =
          mood === 'glad' && done < want.length
            ? Math.sin(Math.min(1, done - i - 1) * Math.PI) * 9
            : cheer > 0 && cheer < 1
              ? Math.abs(Math.sin(cheer * Math.PI * 5 + i * 0.9)) * 16
              : 0
        // In a small window the sack is bigger beside its animal, so that its number can be read.
        const size = Math.max(17, (14.8 * shop.at().view.dp) / k)
        const f = Math.max(1, Math.min(1.5, (size * 1.75 + 9) / 44))
        g.setAttribute('transform', `translate(${s1(q.x)} ${s1(q.y - hop)}) scale(${k.toFixed(3)})`)
        paint(
          g,
          (animal?.draw(mood) ?? '') +
            move(
              0,
              (f - 1) * 26,
              sack(fill, COLOURS[i % COLOURS.length] ?? '#e8628f'),
              ` scale(${f.toFixed(3)})`,
            ) +
            // What each of them wants is written on the sack, and again once they have it.
            (fill > 0.35 && why === 0
              ? ''
              : frac(
                  0,
                  (f - 1) * 26 - 21 * f,
                  [n, now.d],
                  Math.min(size, (44 * f - 9) / 1.75),
                  fill > 0.35 ? '#2b1a10' : '#5a3a14',
                )),
        )
      })
  }

  function oats(x: number, y: number, w: number, h: number): string {
    if (w < 1) return ''
    let top = `M${s1(x)} ${s1(y + h)}V${s1(y + 7)}`
    const n = Math.max(1, Math.round(w / 16))
    for (let i = 0; i < n; i++) top += `q${s1(w / n / 2)} ${i % 2 ? '-7' : '-9'} ${s1(w / n)} 0`
    let grains = ''
    for (let gx = 9, i = 0; gx < w - 6; gx += 13, i++)
      grains += `M${s1(x + gx)} ${s1(y + 15 + ((i * 17) % Math.max(8, h - 24)))}l4 3`
    return (
      path(`${top}V${s1(y + h)}Z`, { fill: '#edc77e', ink: '#a8782f', w: 3 }) +
      path(grains, { ink: '#c1914a', w: 4 })
    )
  }
  /** The strip the numbers are on. What they count hangs from its start (BB-02). */
  function ruler(x: number, y: number, w: number): string {
    const paper = { fill: '#fffaf0', ink: '#5a2f14', w: 4 }
    const size = Math.max(19, 13.2 * shop.at().view.dp)
    const [foot, wide] = [y + 34, size * LONG.pounds + 20]
    return (
      box(x, foot - 14, wide, size + 21, 8, paper) +
      box(x, y, w, 34, 8, paper) +
      box(x + 2, foot - 10, wide - 4, 14, 0, { fill: paper.fill, w: 0 }) +
      sign(x + wide / 2, foot + size * 0.42, LABEL.pounds, size, INK)
    )
  }
  function drawTrough(): void {
    const now = round
    if (!now) return
    const { trough: r, marks, to, tall } = p()
    const { dp } = shop.at().view
    const foot = r.y + r.h
    // The hopper at the start of it, and the trough on its legs.
    const mouth = r.x - 2
    let html =
      path(`M${s1(r.x + 26)} ${s1(foot)}v52M${s1(r.x + r.w - 26)} ${s1(foot)}v52`, {
        ink: '#5a2f14',
        w: 13,
      }) +
      box(r.x - 9, r.y - 2, r.w + 18, r.h + 9, 9, { fill: '#9a5f33', ink: '#5a2f14' }) +
      box(r.x, r.y, r.w, r.h, 3, { fill: '#5f3a1f', w: 0 }) +
      ruler(r.x - 16, foot + 7, r.w + 32)
    paint(bodyG, html)
    html = ''
    const list = helpings(now)
    const got = served(now, at)
    if (end) {
      let from = 0
      let taken = 0
      list.forEach((n, i) => {
        const t = Math.max(0, Math.min(1, done - i))
        const colour = COLOURS[i % COLOURS.length] ?? ''
        const g = got[i] ?? 0
        if (t > 0) {
          if (g > 0)
            html += box(to(from), r.y + 3, to(from + g) - to(from), r.h - 6, 5, {
              fill: colour,
              ink: '#4a2810',
              w: 3,
            })
          // What was missing is only an outline.
          if (g < n && why > 0)
            html += box(to(from + g) + 2, r.y + 5, to(from + n) - to(from + g) - 4, r.h - 10, 5, {
              ink: colour,
              w: 4,
              more: `stroke-dasharray="8 8" opacity="${why.toFixed(2)}"`,
            })
          taken = Math.max(taken, from + g * t)
        }
        from += n
      })
      const x0 = to(taken)
      const x1 = to(at * run)
      html += oats(x0, r.y + 6, x1 - x0, r.h - 6)
      if (run < 1) {
        // Falling from the chute.
        html += path(`M${s1(mouth + 16)} ${s1(r.y - 24)}V${s1(foot - 8)}`, {
          ink: '#edc77e',
          w: 15,
        })
      }
    }
    paint(fillG, html)
    let small = ''
    let big = ''
    let names = ''
    for (let i = 0; i <= marks; i++) {
      const x = to(i)
      if (i % now.d === 0) {
        big += `M${s1(x)} ${s1(foot - 26)}V${s1(foot + 5)}`
        names += sign(x, foot + 24, String(i / now.d), Math.max(tall ? 26 : 23, 13.2 * dp))
      } else small += `M${s1(x)} ${s1(foot - 13)}V${s1(foot + 1)}`
    }
    paint(
      marksG,
      path(small, { ink: 'rgba(255,244,214,.85)', w: Math.min(3, (r.w / marks) * 0.3) }) +
        path(big, { ink: '#fff4d6', w: 4.5 }) +
        names,
    )
    whyG.setAttribute('opacity', why.toFixed(2))
    paint(whyG, why > 0 ? totals(now) + gap(now) : '')
    // The chute, over the start. It makes way for the totals.
    const c = r.y - 28
    paint(
      chuteG,
      why > 0
        ? ''
        : path(
            `M${s1(mouth - 26)} ${s1(c - 28)}H${s1(mouth + 46)}L${s1(mouth + 27)} ${s1(c)}V${s1(c + 11)}H${s1(mouth + 3)}V${s1(c)}Z`,
            { fill: '#a9b8c6', ink: '#40505f' },
          ) + path(`M${s1(mouth - 15)} ${s1(c - 19)}h48`, { ink: '#dfe7ee', w: 5 }),
    )
  }
  /** Where the gate's flag hangs. */
  function flagAt(): Rect {
    const { trough: r, to, flag } = p()
    const { play } = shop.at()
    const x = to(at)
    // Beside the gate where there are mice before it.
    const want =
      end === 'over' ? Math.max(x - 8, round ? (to(total(round)) + x) / 2 + 20 : 0) : x - flag.w / 2
    return {
      x: Math.max(play.x + 6, Math.min(play.x + play.w - 6 - flag.w, want)),
      y: r.y - flag.h - 6,
      w: flag.w,
      h: flag.h,
    }
  }
  /**
   * BB-10: the total so far over the end of each helping, or of every second or third one where they are close together. The last isn't
   * written after a miss.
   */
  function totals(now: Order): string {
    const { trough: r, to, note } = p()
    const size = Math.max(19, note * 0.95)
    let sum = 0
    const ends = helpings(now).map((n) => (sum += n))
    const last = ends.length - 1
    const wide = (v: number): number => fracWide(v, now.d, size) * 0.78
    const clear = (a: number, b: number): boolean => to(b) - to(a) > (wide(a) + wide(b)) / 2 + 3
    let shown: number[] = []
    for (let step = 1; step <= ends.length; step++) {
      shown = ends.filter((_, i) => (i + 1) % step === 0)
      if (shown.every((v, i) => i === 0 || clear(shown[i - 1] ?? 0, v))) break
    }
    // The last one always has its room, so the one before gives way to it.
    const top = ends[last] ?? 0
    shown = [...shown.filter((v) => v !== top && clear(v, top)), top]
    const f = flagAt()
    const html = shown
      .filter((v) => {
        if (end === 'right') return true
        return v !== top && (to(v) + wide(v) / 2 < f.x || to(v) - wide(v) / 2 > f.x + f.w)
      })
      .map(
        (v) =>
          frac(to(v), r.y - 33, [v, now.d], size, v === top ? '#c23b14' : GIVEN) +
          path(`M${s1(to(v))} ${s1(r.y - 4)}v-5`, { w: 3 }),
      )
      .join('')
    return html
  }
  /** BB-10: how much was short, or left, beside where it was: one mark of it is too thin to see on a phone. */
  function gap(now: Order): string {
    if (end === 'right') return ''
    const { trough: r, to, note } = p()
    const size = Math.min(note, 27)
    const off = Math.abs(at - total(now))
    const left = (off >= now.d && off % now.d ? 2.3 : 1.4) + (now.d > 9 ? 0.6 : 0)
    const rows = [off > now.d ? LABEL.pounds : LABEL.pound, end === 'short' ? 'short' : 'left']
    const small = Math.max(size * 0.78, 13.2 * shop.at().view.dp)
    const wide = small * (off > now.d ? LONG.pounds : LONG.pound)
    const w = size * left + wide + 20
    const h = Math.min(r.h - 6, Math.max(size * 2.2, small * 2 + 10))
    const [a, b] = [to(Math.min(at, total(now))), to(Math.max(at, total(now)))]
    // In the gap where there is room for it, or beside it.
    const x =
      b - a > w + 16
        ? (a + b - w) / 2
        : b + 12 + w < r.x + r.w - 4
          ? b + 12
          : a - 12 - w > r.x + 4
            ? a - 12 - w
            : Math.max(r.x + 4, Math.min(r.x + r.w - 4 - w, (a + b - w) / 2))
    const y = r.y + r.h / 2 - 1
    return (
      box(x, y - h / 2, w, h, 10, { fill: '#fffaf0', ink: '#6e1a12', w: 4 }) +
      mixed(x + 8 + (size * left) / 2, y, off, now.d, size, '#c23b14') +
      rows
        .map((t, i) => sign(x + w - 9 - wide / 2, y + (i - 0.5) * small * 0.98, t, small, GIVEN))
        .join('')
    )
  }
  function drawGate(): void {
    const now = round
    if (!now) return
    const { trough: r, to, note } = p()
    const x = to(at)
    // Open, it lifts; afterwards it stands where it was, if that wasn't right.
    const gone = end === 'right' && why > 0
    if (gone) {
      gateG.innerHTML = ''
      return
    }
    const { x: fx, y: fy, w: fw, h: fh } = flagAt()
    // Once it is over the gate is only a line, so that what is beside it can be seen.
    const thin = why > 0
    gateG.innerHTML =
      box(x - (thin ? 2 : 7), r.y - 12, thin ? 4 : 14, r.h + 16, thin ? 2 : 5, {
        fill: '#e0564a',
        ink: '#6e1a12',
        w: thin ? 2 : 4,
      }) +
      path(`M${s1(x)} ${s1(r.y - 10)}L${s1(x - 9)} ${s1(r.y - 20)}H${s1(x + 9)}Z`, {
        fill: '#6e1a12',
        ink: '#6e1a12',
        w: 3,
      }) +
      box(fx, fy, fw, fh, 12, { fill: held ? '#fff1c4' : '#fffaf0', ink: '#6e1a12', w: 4.5 }) +
      (at === 0
        ? sign(fx + fw / 2, fy + fh / 2, '0', 30, MADE)
        : mixed(fx + fw / 2, fy + fh / 2, at, now.d, note, MADE)) +
      (thin
        ? ''
        : oval(x, r.y + r.h * 0.5, 12, 17, { fill: '#ff8a7e', ink: '#6e1a12', w: 4 }) +
          path(
            `M${s1(x - 3)} ${s1(r.y + r.h * 0.5 - 7)}v14M${s1(x + 3)} ${s1(r.y + r.h * 0.5 - 7)}v14`,
            {
              ink: '#6e1a12',
              w: 2.5,
            },
          ))
  }
  /**
   * SH-33: a keyboard and a screen reader move the gate with four keys that nobody sees, because a button that goes one mark at a
   * time would count the answer out (BB-03). They are along the trough and over it.
   */
  function placeKeys(): void {
    const { trough: r, marks, strip } = p()
    const half = r.w / 2
    keyBack.at(r.x, r.y - strip, half, strip - 6)
    keyOn.at(r.x + half, r.y - strip, half, strip - 6)
    keyBackPound.at(r.x, r.y, half, r.h)
    keyOnPound.at(r.x + half, r.y, half, r.h)
    const live = shop.live()
    for (const k of [keyBack, keyBackPound]) k.on(live && at > 0)
    for (const k of [keyOn, keyOnPound]) k.on(live && at < marks)
    for (const k of [keyBack, keyOn, keyBackPound, keyOnPound]) k.node.hidden = end !== null
  }
  function drawParty(): void {
    const now = round
    if (!now || (party <= 0 && (cheer <= 0 || cheer >= 1))) {
      partyG.innerHTML = ''
      return
    }
    const { trough: r, to, crowd } = p()
    if (party <= 0) {
      partyG.innerHTML = move(
        crowd.x + crowd.w / 2,
        r.y,
        confetti(cheer * 2, crowd.w * 0.96, crowd.h + 60) +
          confetti(cheer * 2 + 0.5, crowd.w * 0.8, crowd.h + 40),
        '',
      )
      return
    }
    const [x0, x1] = [to(total(now)), to(at)]
    // They stand on what is left, and leave the flag beside the gate in view.
    const from = Math.min(x0 + 18, (x0 + x1) / 2)
    const last = Math.max(from, Math.min(x1 - 34, flagAt().x - 26))
    const mid = (from + last) / 2
    const w = Math.max(x1 - x0, 90)
    const many = Math.max(1, Math.min(5, Math.floor((x1 - x0) / 36)))
    const big = Math.min(0.75, Math.max(0.35, (x1 - x0) / 60))
    const inside = (x: number): number => Math.max(r.x + 24, Math.min(r.x + r.w - 12, x))
    let html = ''
    for (let i = 0; i < many; i++) {
      const x = inside(
        mid + (i - (many - 1) / 2) * Math.min(44, (last - from) / Math.max(1, many - 1)),
      )
      const rise = ease(Math.min(1, party * 4 - i * 0.3 < 0 ? 0 : party * 4 - i * 0.3))
      html += move(
        x,
        r.y + 12 + (1 - rise) * 40,
        mouse(shop.calm ? 0.2 : party * 2.4, i),
        ` scale(${(0.4 + rise * big).toFixed(2)})`,
      )
    }
    html += move(inside(mid), r.y - 4, confetti(party, Math.max(140, w), 130))
    partyG.innerHTML = html
  }
  function draw(): void {
    drawBoard()
    drawCrowd()
    drawTrough()
    drawGate()
    placeKeys()
    drawParty()
    shop.people([])
  }

  /** The gate goes to a mark: whoever moves it hears it click. */
  function put(next: number, tell = true): boolean {
    if (!shop.live() || !round) return false
    const to = Math.max(0, Math.min(p().marks, Math.round(next)))
    if (to === at) return false
    at = to
    shop.play('tick')
    drawBoard()
    drawGate()
    placeKeys()
    drawTrough()
    shop.changed()
    if (tell) shop.say(NAME.gate(at, round.d))
    return true
  }
  const nudge = (by: number): boolean => put(at + by)
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  const markAt = (x: number): number => {
    const { trough: r, marks } = p()
    return ((x - r.x) / r.w) * marks
  }
  /** The gate goes along with a finger, and the mark it leaves is kept if the finger had rested there (BB-03). */
  function drag(x: number): void {
    if (!held) return
    const { trough: r, marks } = p()
    const { dp } = shop.at().view
    const [was, by] = [at, x - held.x]
    const fine = Math.min(1, r.w / marks / dp / APART)
    const quick = Math.min(1, Math.max(0, (held.speed - SLOW[0]) / (SLOW[1] - SLOW[0])))
    held.to += (by / r.w) * marks * lerp(fine, 1, quick)
    // Past an end it follows the finger, and never further, so that it turns back when the finger does.
    held.to = Math.max(Math.min(0, markAt(x)), Math.min(Math.max(marks, markAt(x)), held.to))
    held.gone += Math.abs(by) / dp
    const from = held.x
    held.x = x
    if (put(held.to, false)) {
      if (held.still > RESTED) held.rest = { at: was, x: from }
      held.still = 0
    }
    // Further than a slip, it is on its way somewhere else.
    if (held.rest && Math.abs(x - held.rest.x) >= ROLL * dp) held.rest = null
  }
  const finger: Finger = {
    down(q) {
      held = null
      if (!shop.live() || !round) return
      const { trough: r, to, strip } = p()
      const hold = { x: q.x, last: at, speed: 0, gone: 0, still: 0, rest: null }
      // The gate and its flag are taken where they are; elsewhere on the trough it comes to the finger.
      const x = to(at)
      const flag = q.y > r.y - strip - 8 && q.y < r.y + r.h + 40 && Math.abs(q.x - x) < 50
      if (flag)
        // A tap beside it on the trough still brings it there (BB-03).
        held = { ...hold, to: at, tap: q.y > r.y - 4 ? markAt(q.x) : null }
      else if (within({ ...r, h: r.h + 40 }, q, 14)) {
        held = { ...hold, to: markAt(q.x), tap: null }
        put(markAt(q.x), false)
      } else return
      drawGate()
      stage.wake()
    },
    move(q) {
      if (round) drag(q.x)
    },
    up(_, far) {
      const was = held
      held = null
      if (was && round) {
        if (was.tap !== null && !far) put(was.tap, false)
        // A finger rolls a little as it lifts: the gate stays on the mark it had rested on.
        else if (was.rest && was.still < SLIP) put(was.rest.at, false)
        drawGate()
        if (at !== was.last) shop.say(NAME.gate(at, round.d))
      }
    },
    cancel() {
      held = null
      if (round) drawGate()
    },
  }

  return {
    begin(next, work) {
      round = next
      const was = (work as { at?: unknown } | null | undefined)?.at
      at =
        typeof was === 'number' && Number.isInteger(was) && was >= 0 && was <= next.pounds * next.d
          ? was
          : 0
      who = shuffled(ANIMALS, shop.looks()).slice(0, next.kinds.length)
      held = end = null
      run = done = why = party = cheer = 0
    },
    told: () =>
      round
        ? `${NAME.order(
            round,
            who.map((a) => a.name),
          )}${at > 0 ? ` ${NAME.gate(at, round.d)}` : ''}`
        : '',
    work: () => ({ at }),
    ready: () => at > 0,
    submit(): Judged {
      const now = round
      if (!now) throw new Error('no round')
      const verdict = judge(now, at)
      end = verdict
      held = null
      placeKeys()
      const list = helpings(now)
      const got = served(now, at)
      const steps: Step[] = [
        {
          at: 0.05,
          for: 1.1,
          sound: () => {
            shop.play('patter')
          },
          show: (t) => {
            run = ease(t)
            drawTrough()
          },
        },
      ]
      const each = Math.min(0.55, 4 / list.length)
      let t = 1.25
      list.forEach((n, i) => {
        steps.push({
          at: t,
          for: each,
          sound: () => {
            const g = got[i] ?? 0
            shop.play(g === n ? 'dig' : g > 0 ? 'wobble' : 'thump')
          },
          show: (k) => {
            done = Math.max(done, i + k)
            drawCrowd()
            drawTrough()
          },
        })
        t += each
      })
      if (verdict === 'over') {
        steps.push({
          at: t + 0.1,
          for: 2.4,
          sound: () => {
            shop.play('dance')
          },
          show: (k) => {
            party = Math.max(0.01, k)
            drawParty()
          },
        })
        t += 1.3
      }
      steps.push({
        at: t + 0.1,
        for: 0.7,
        sound: () => {
          shop.play(verdict === 'right' ? 'bell' : 'clack')
        },
        show: (k) => {
          why = Math.max(0.01, k)
          drawCrowd()
          drawTrough()
          drawGate()
          drawBoard()
        },
      })
      if (verdict === 'right')
        steps.push({
          at: t + 0.35,
          for: 2,
          sound: () => {
            shop.play('dance')
          },
          show: (k) => {
            cheer = k
            drawCrowd()
            drawParty()
          },
        })
      const full = got.filter((g, i) => g === list[i]).length
      return {
        right: verdict === 'right',
        line: RESULT[verdict],
        steps,
        told: [
          NAME.full(full, list.length),
          ...(verdict === 'over' ? [NAME.over(at - total(now), now.d)] : []),
          ...(verdict === 'short' ? [NAME.short(total(now) - at, now.d)] : []),
          ...(verdict === 'right' ? [NAME.makes(at, now.d)] : []),
        ].join(' '),
      }
    },
    finger,
    layout() {
      held = null
      draw()
    },
    frame(dt) {
      if (held) {
        held.still += dt
        held.speed = lerp(held.speed, held.gone / Math.max(dt, 0.004), 0.5)
        held.gone = 0
      }
      return held !== null
    },
    hint() {
      const now = round
      if (!now || at > 0 || held) return null
      const { trough: r, to } = p()
      const y = r.y + r.h * 0.5
      return [
        { x: to(0) + 6, y },
        { x: to(total(now)), y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const BINS: ShopKind<Order> = {
  name: 'Bulk Bins',
  keeper: ['bulk', 'David'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
