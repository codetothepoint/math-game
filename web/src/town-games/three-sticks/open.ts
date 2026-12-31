// Three sticks up close (specs/games/w04-fairgrounds.md FF-201 to FF-206): a giant vegetable on its table, the ground before it, and
// three measuring sticks. What a finger holds goes with it from the first movement, and goes where it is nearest to.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path } from '../draw.ts'
import { card, n, redrawn, rosette, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  behind,
  hollow,
  mouse,
  place,
  rack,
  stick,
  tag,
  TAG,
  vegetable,
  VEGETABLES,
} from './pieces.ts'
import * as rules from './sticks.ts'

/** How far off a stick a finger may take hold of it, and how near to a place one goes there wherever it is let go, in dp. */
const TAKES = 24
const GOES = 32
/** The least a stick is to a finger: how high it is drawn, and how wide the short one counts, in dp. */
const HIGH = 52.5
const WIDE = 56
const ALL = [0, 1, 2] as const
const NAMES = rules.STICKS.map((s) => rules.saidLength(s))
const nameOf = (i: number): string => NAMES[i] ?? ''

/** Where everything is in a window. */
interface Set {
  /** The start's line, and a foot. */
  readonly x: number
  readonly k: number
  /** The middle of the vegetable, and how high it is each way. */
  readonly veg: number
  readonly r: number
  /** The edge of the table, and the top of the ground. */
  readonly table: number
  readonly ground: number
  /** The first row's top, from one row to the next, and how high a stick is. */
  readonly row: number
  readonly step: number
  readonly h: number
  readonly rack: readonly [x: number, y: number, w: number, h: number]
  readonly homes: readonly [Point, Point, Point]
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  const nowhere = { x: 0, y: 0 }
  let set: Set = { x: 0, k: 60, veg: 0, r: 30, table: 0, ground: 0, row: 0, step: 60, h: 60, rack: [0, 0, 1, 1], homes: [nowhere, nowhere, nowhere] } // prettier-ignore

  const stage = makeStage(box, host, {
    name: 'Three sticks',
    wide: [980, 474],
    tall: [640, 1300],
    letsGo: true,
    fit(w, h, safe) {
      const s = sheetFor(w, h, safe)
      sheet = s.sheet
      return s.fit
    },
    layout(v) {
      view = v
      lay()
    },
  })
  const back = stage.group()
  const goods = stage.group()
  const shelf = stage.group()
  const places = stage.group()
  const nodes = ALL.map((i) => {
    const g = stage.group()
    g.dataset.stick = String(rules.longOf(i))
    return g
  })
  const lines = stage.group()
  const signs = stage.group()
  /** What is written on each stick: over the lines. */
  const names = ALL.map(() => stage.group())
  const words = stage.group()
  /** Which way each outline goes, in a word: over whatever is held. */
  const tags = stage.group()
  /** What is written on the empty sand, under the sticks and the lines. */
  const sand = stage.group()
  signs.before(sand)
  const luther = makeOnlooker(stage, host, CAST.luther)
  const sign = makeSign(
    stage,
    'Next one',
    'Next one',
    () => {
      now = rules.next(now)
      host.write((saved = rules.write(now)))
      won = 0
      host.play('patter')
      luther.mood('calm')
      lay()
      stage.say(`Another one. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const dp = (): number => stage.view().dp
  const wideOf = (i: number): number => rules.longOf(i) * set.k

  // ── what stays where it is, for this window and this vegetable ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const s = HIGH * view.dp
    if (shape === 'wide') {
      const k = (w - 62 - 46) / 13
      const high = Math.max(60, s)
      const row = 175
      const step = high + 3.5
      const y = row + 3 * step + 6
      const gap = (w - 24 - 13 * k) / 4
      const top = y + (h - 6 - y - high) / 2 + 1
      set = {
        ...{ x: 62, k, veg: 98, r: 32, table: 138, ground: 170, row, step, h: high },
        rack: [6, y, w - 12, h - 8 - y],
        homes: [
          { x: 12 + gap, y: top },
          { x: 12 + 2 * gap + 9 * k, y: top },
          { x: 12 + 3 * gap + 12 * k, y: top },
        ],
      }
      sign.at(w - 256, y + 6, 246, h - 20 - y)
      sums = { x: w - 256 - 420, y: y + 6, w: 400, h: h - 20 - y }
    } else if (shape === 'roomy') {
      const k = (w - 80 - 56) / 13
      const high = Math.max(76, s)
      const step = high + 8
      const table = h - 532 - 3 * (high - 76)
      const row = table + 54
      const y = row + 3 * step + 8
      const gap = (w - 24 - 13 * k) / 4
      set = {
        ...{ x: 80, k, veg: table - 52, r: 44, table, ground: table + 42, row, step, h: high },
        rack: [8, y, w - 16, high + 28],
        homes: [
          { x: 12 + gap, y: y + 13 },
          { x: 12 + 2 * gap + 9 * k, y: y + 13 },
          { x: 12 + 3 * gap + 12 * k, y: y + 13 },
        ],
      }
      const low = y + high + 46
      sign.at(w - 300, low, 290, h - 10 - low)
      sums = { x: w - 300 - 460, y: low, w: 440, h: h - 10 - low }
    } else {
      const k = (w - 76 - 54) / 13
      const high = s
      const step = high + 8
      const below = 46 + 14 + 3 * step + 12 + 2 * high + 40 + 16 + 104
      const table = h - below
      const row = table + 60
      const y = row + 3 * step + 10
      set = {
        ...{ x: 76, k, veg: table - 56, r: 46, table, ground: table + 46, row, step, h: high },
        rack: [10, y, w - 20, 2 * high + 40],
        homes: [
          { x: 60, y: y + 14 },
          { x: 60, y: y + 26 + high },
          { x: 60 + 3 * k + 120, y: y + 26 + high },
        ],
      }
      const low = y + 2 * high + 56
      sign.at(w - 262, low, 252, 96)
      sums = { x: 10, y: low, w: w - 288, h: 96 }
    }
    back.innerHTML = behind(view, set.table, set.ground, set.row + 3 * set.step + 3) // prettier-ignore
    ALL.forEach((i) => (at[i] = aim(i)))
    goodsOut()
    onlook()
    draw()
  }
  let sums = { x: 0, y: 0, w: 0, h: 0 }
  /** Whoever grew it stands behind the table, seen down to the hands, where the vegetable leaves room, or behind its thick end. */
  function onlook(): void {
    if (!view) return
    const { shape, w } = sheet
    const tip = tipAt()
    const right = w - tip
    const top = set.table - 26
    if (shape === 'wide') {
      // between the opening line and the menu button, hat and all
      const k = (top - view.top - 8 * view.dp) / 106
      const x = view.right - view.safe.right - 64 * view.dp - 52 * k
      luther.show(x - 52 * k > tip + 60)
      luther.at(x, top + 13 * k, k, -0.6, top)
      return
    }
    const k = shape === 'tall' ? Math.min(2.2, (top - 30) / 106) : Math.min(1.8, (top - 8) / 106)
    luther.show(true)
    if (right > 76 + 84 * k) luther.at(w - 52 * k, top + 13 * k, k, -0.6, top)
    else luther.at(set.x + 0.36 * (tip - set.x), set.veg - set.r + 27 * k, k, 0.5, set.veg - set.r * (kind() === 2 ? 0.56 : 0.86)) // prettier-ignore
  }

  const kind = (): number => now.veg % VEGETABLES.length
  const tipAt = (): number => set.x + rules.lengthOf(now) * set.k
  /** Where its ribbon goes, clear of its name, and how big it is. */
  let prize = nowhere
  const badge = (): number => (sheet.shape === 'wide' ? 0.95 : 1.25)
  /** The vegetable with its name on it, or on a tag tied to it where it is too short; and which line is which (FF-201). */
  function goodsOut(): void {
    const { x, veg, r, table, ground } = set
    const tip = tipAt()
    const long = tip - x
    const name = `Giant ${VEGETABLES[kind()] ?? ''}`
    const size = Math.max(17 * dp(), sheet.shape === 'wide' ? 20 : 25)
    const [w, h] = [name.length * size * 0.56 + 24, size * 1.45]
    // a carrot is too thin toward its tip, and a leek too leafy
    const fits = w + 20 < long * (kind() === 1 ? 0.9 : 0.72)
    const [nx, ny] = fits ? [x + 18, veg - h / 2] : [Math.max(x - 34, 8), veg - Math.min(r, long * 0.72) - h - 9] // prettier-ignore
    // on it, but for one so short that it would be hidden: there it is pinned to the end of the tag
    const small = long < 110 * badge()
    prize = small
      ? { x: nx + w + 17 * badge(), y: ny + h / 2 }
      : { x: fits ? Math.min(nx + w + 34, tip - 24) : x + long * 0.5, y: veg - 6 }
    const big = Math.min((ground - table) * 0.72, 27)
    const mark = (at: number, words: string, fill: string): string => {
      const wide = words.length * big * 0.58 + 14
      return (
        rect(at - wide / 2, table + 1, wide, ground - table - 2, 8, { fill, w: 4 }) +
        text(at, table + (ground - table) / 2 + big * 0.33, big, words, '#ffffff')
      )
    }
    // side by side where the vegetable is shorter than the two words
    const apart = Math.max(0, (8 * big * 0.58 + 28) / 2 + 5 - long) / 2
    goods.innerHTML = `<g data-vegetable="${n(long)}" transform="translate(${n(x)} ${n(veg)})">${vegetable(kind(), long, Math.min(r, long * 0.72))}</g>`
    signs.innerHTML =
      (fits ? '' : path(`M${n(x + 14)} ${n(ny + h - 2)}V${n(veg - Math.min(r, long * 0.72) * 0.7)}`, { ink: '#8a5a30', w: 4.5 })) + // prettier-ignore
      rect(nx, ny, w, h, 9, { fill: '#fffaf0', w: 4 }) +
      text(nx + w / 2, ny + h / 2 + size * 0.34, size, name) +
      mark(x - apart, 'start', '#7a3f1c') +
      mark(tip + apart, 'tip', '#2467ab')
  }
  /** Until the first stick lies on the sand, it says what it is for. */
  function empty(): void {
    const size = sheet.shape === 'wide' ? 36 : 38
    const [one, two] = [['Lay the sticks here'], ['Lay the', 'sticks here']] as const
    // clear of the tip's line: short of it if it goes there in a line or two, or else past it
    const tip = tipAt()
    const long = (rows: readonly string[]): number => Math.max(...rows.map((r) => r.length)) * size * 0.49 // prettier-ignore
    const short = [one, two].find((rows) => set.x + 24 + long(rows) + 16 < tip)
    const rows = short ?? (tip + 24 + long(one) < sheet.w - 8 ? one : two)
    const x = (short ? set.x : tip) + 24
    const y = set.row + set.step * 1.5 + size * (0.34 - (rows.length - 1) * 0.56)
    const says = (ink: string): string => rows.map((r, i) => text(x, y + i * size * 1.12, size, r, ink, 'start')).join('') // prettier-ignore
    // with some sand round every letter
    put(sand, now.laid.length ? '' : `<g stroke="#f3dca9" stroke-width="14" stroke-linejoin="round">${says('#f3dca9')}</g>${says('#8a5f2c')}`) // prettier-ignore
  }

  // ── where the sticks are ──
  let held: { i: number; at: Point } | null = null
  /** The one held is nearer to another place than to where it lay among the others: those after it have closed up. */
  let away = false
  /** What lies on the ground while one is in hand. */
  const others = (): rules.Row => (held && away ? rules.lift(now, held.i) : now)
  const isLast = (i: number): boolean => now.laid.at(-1)?.stick === i
  const rowAt = (j: number, from: number, to: number): Point => ({ x: set.x + Math.min(from, to) * set.k, y: set.row + j * set.step }) // prettier-ignore
  /** Where a stick belongs, if nobody holds it. */
  function aim(i: number, r = others()): Point {
    const j = r.laid.findIndex((l) => l.stick === i)
    const span = rules.spans(r.laid)[j]
    return span ? rowAt(j, span.from, span.to) : (set.homes[i] ?? nowhere)
  }
  const at: Point[] = ALL.map(() => nowhere)
  interface Goal {
    readonly p: Point
    /** Which way it goes there. */
    readonly way: 1 | -1
    /** It lay there, among the others, and lies there again as it did. */
    readonly old?: true
  }
  /** The places for a stick (FF-202, FF-203): on from where the last one ends, back from there, and where it lay among the others. */
  function goals(i: number): Goal[] {
    const rest = rules.lift(now, i)
    const end = rules.endOf(rest.laid)
    const ends = rules.ways(rest, i).map((way): Goal => ({
      p: rowAt(rest.laid.length, end, end + way * rules.longOf(i)),
      way,
    }))
    const lay = now.laid.find((l) => l.stick === i)
    return lay && !isLast(i) ? [{ p: aim(i, now), way: lay.way, old: true }, ...ends] : ends
  }
  /** Where the held stick goes if it is let go now; null: to the rack. */
  function goalOf(h: NonNullable<typeof held>): Goal | null {
    const all = goals(h.i)
    const far = (g: Goal): number => Math.hypot(g.p.x - h.at.x, g.p.y - h.at.y)
    const best = all.reduce((a, b) => (far(b) < far(a) ? b : a))
    const close = Math.max(Math.abs(best.p.x - h.at.x), Math.abs(best.p.y - h.at.y)) < GOES * dp()
    return close || h.at.y + set.h / 2 < set.rack[1] ? best : null
  }

  // ── the drawing ──
  const put = redrawn()
  /** The rack, and where a stick is missing from it. */
  function slots(): void {
    const out = ALL.filter((i) => rules.isLaid(now, i) || held?.i === i)
    put(
      shelf,
      rack(...set.rack) +
        out
          .map((i) =>
            hollow((set.homes[i] ?? nowhere).x, (set.homes[i] ?? nowhere).y, wideOf(i), set.h),
          )
          .join(''),
    )
  }
  let shown = ''
  function draw(): void {
    if (!view) return
    const r = others()
    ALL.forEach((i) => {
      const mine = held?.i === i
      const j = r.laid.findIndex((l) => l.stick === i)
      const on = !mine && j >= 0
      const way = on ? (r.laid[j]?.way ?? 1) : 0
      const span = rules.spans(r.laid)[j]
      const w = wideOf(i)
      // one laid on the ground has its name beside it, clear of its arrow and of the line to the tip
      const slim = (on && w < 280) || (w < 90 && (mine || sheet.shape === 'tall'))
      const beside = !slim ? 0 : on && span && Math.max(span.from, span.to) * set.k + 118 > 13 * set.k + 40 ? -1 : 1 // prettier-ignore
      const [wood, name] = stick(i, nameOf(i), w, set.h, way, beside, mine)
      const [node, over] = [nodes[i], names[i]]
      if (node && over) {
        put(node, wood)
        put(over, name)
      }
    })
    shown = ''
    slots()
    empty()
    mark()
    label()
    move()
  }
  /** The outlines that light up while one is in hand, or while it shows how. */
  function mark(): void {
    const i = held?.i ?? (hint > 0 ? 1 : null)
    const best = held ? goalOf(held) : null
    const same = (g: Goal): boolean => g.p.x === best?.p.x && g.p.y === best.p.y
    // its old place, till another is nearer, and then all of them: the others lie clear of those that show
    const all = i === null ? [] : goals(i).filter((g, _, [first]) => away || !first?.old || g.old)
    const key = `${String(i)}${String(away)}${all.map((g) => g.way).join()}${String(best?.p.x)},${String(best?.p.y)}${n(set.k)}`
    if (key === shown) return
    shown = key
    places.innerHTML = all
      .map(
        (g) =>
          `<g transform="translate(${n(g.p.x)} ${n(g.p.y)})">${place(wideOf(i ?? 0), set.h, g.way, same(g))}</g>`,
      ) // prettier-ignore
      .join('')
    tags.innerHTML = i === null ? '' : tagged(i, all, best)
  }
  /** "back" and "forward" on their outlines' upper edges, or on the lower one in the first row, side by side where a stick is short. */
  function tagged(i: number, all: readonly Goal[], best: Goal | null): string {
    const size = 15.5 * dp()
    const end = rules.endOf(rules.lift(now, i).laid) * set.k + set.x
    // clear of the line that goes up from where the last stick ends
    const gap = end > set.x ? 13 : 4
    const last = sheet.w + 4
    const [fw, bw] = [TAG.forward * size, TAG.back * size]
    const mid = (wideOf(i) - gap) / 2
    const fx = Math.min(end + gap + Math.max(0, mid - fw / 2), last - fw)
    const bx = Math.min(end - gap - bw - Math.max(0, mid - bw / 2), fx - 6 - bw)
    return all
      .filter((g) => !g.old)
      .map((g) => {
        const y = g.p.y + (g.p.y > set.row + 1 ? -2 : set.h - 3)
        return tag(g.way > 0 ? 'forward' : 'back', g.way > 0 ? fx : bx, y, size, g.way === best?.way) // prettier-ignore
      })
      .join('')
  }
  function move(): void {
    ALL.forEach((i) => {
      const p = held?.i === i ? held.at : (at[i] ?? nowhere)
      const up = i === 1 && !held ? hint : 0
      for (const g of [nodes[i], names[i]])
        g?.setAttribute('transform', `translate(${n(p.x)} ${n(p.y - up * set.h * 0.45)})`)
    })
    const r = others()
    const [end, tip] = [rules.endOf(r.laid) * set.k + set.x, tipAt()]
    const foot = set.row + 3 * set.step - 2
    const many = r.laid.length
    const done = rules.isDone(now)
    const low = set.row + many * set.step - 6
    // as far as the ground: what is over it stays clear
    const top = done ? set.veg : set.ground + 4
    put(
      lines,
      path(`M${n(set.x)} ${n(set.ground)}V${n(foot)}`, { ink: '#7a3f1c', w: 9 }) +
        path(`M${n(tip)} ${n(set.veg)}V${n(foot)}`, { ink: '#fffdf6', w: 9 }) +
        path(`M${n(tip)} ${n(set.veg)}V${n(foot)}`, {
          ink: '#2a74bd',
          w: 5,
          more: 'stroke-dasharray="14 9"',
        }) + // prettier-ignore
        (many
          ? path(`M${n(end)} ${n(low)}V${n(top)}`, { ink: '#fffdf6', w: 10 }) +
            path(`M${n(end)} ${n(low)}V${n(top)}`, {
              ink: done ? '#2f9e44' : '#d3372a',
              w: 6,
              more: 'stroke-dasharray="1 12"',
            }) + // prettier-ignore
            oval(end, low, 9, 9, { fill: done ? '#7ccf6b' : '#f58d74', w: 4 })
          : ''),
    )
    const size = sheet.shape === 'wide' ? 1 : 1.3
    const hop = done && !host.calm ? Math.abs(Math.sin(won * 9)) * (1 - won) * 16 : 0
    put(
      words,
      `<g transform="translate(${n(Math.min(tip + 33 * size, stage.view().right - 35 * size))} ${n(set.table - 12 - hop)}) scale(${String(size)})">${mouse(done)}</g>` + // prettier-ignore
        (done
          ? rosette(prize.x, prize.y, badge() * (0.4 + 0.6 * ease(Math.min(1, won * 2.5)))) + // prettier-ignore
          card(sums.x, sums.y, sums.w, sums.h) +
          text(sums.x + sums.w / 2, sums.y + sums.h * 0.64, Math.min(sums.h * 0.5, ((sums.w - 30) / rules.sum(now).length) * 1.85), rules.sum(now)) // prettier-ignore
          : ''),
    )
  }

  // ── names ──
  const reach = (): string => {
    const [end, tip] = [rules.endOf(now.laid), rules.lengthOf(now)]
    if (!now.laid.length) return 'No stick is on the ground.'
    return `The sticks reach ${rules.saidLength(end)}, ${end === tip ? 'right at the tip' : end < tip ? 'short of the tip' : 'past the tip'}.` // prettier-ignore
  }
  const tells = (): string => `A giant ${VEGETABLES[kind()] ?? ''}. ${reach()}`
  const keys = ALL.map((i) => stage.key('', () => tap(i)))
  function label(): void {
    ALL.forEach((i) => {
      const k = keys[i]
      const j = now.laid.findIndex((l) => l.stick === i)
      const p = aim(i, now)
      k?.at(p.x, p.y, wideOf(i), set.h)
      k?.on(!rules.isDone(now))
      const span = rules.spans(now.laid)[j]
      k?.name(`Stick of ${nameOf(i)}, ${span ? `on the ground, going ${span.to > span.from ? 'on' : 'back'} from ${rules.saidLength(span.from)} to ${rules.saidLength(span.to)}` : 'on the rack'}`) // prettier-ignore
    })
    sign.show(rules.isDone(now) && !stage.reacting())
  }

  // ── moves ──
  let saved = rules.write(now)
  function settle(to: rules.Row): void {
    const before = rules.write(now)
    now = to
    const text = rules.write(now)
    if (text !== saved) host.write(text)
    saved = text
    if (text !== before) {
      played = true
      host.begun()
      host.play('blocks')
    } else host.play('clack')
    if (rules.isDone(now)) finish()
    else {
      luther.mood('calm')
      stage.say(reach())
    }
    draw()
    stage.wake()
  }
  const tap = (i: number): void => {
    if (!rules.isDone(now)) settle(rules.tap(now, i))
  }
  /** How far the winner's joy has gone. */
  let won = rules.isDone(now) ? 1 : 0
  /** FF-204: right at the tip. */
  function finish(): void {
    luther.mood('glad', true)
    stage.say(`Right at the tip: ${rules.sum(now)}. The vegetable gets a ribbon.`)
    won = 0
    stage.react(
      [
        {
          at: 0.35,
          for: 1.3,
          show(t) {
            won = t
          },
          sound: () => host.play('star'),
        },
      ],
      () => {
        won = 1
        draw()
      },
    )
  }

  // ── by hand ──
  let grip: { i: number; dx: number; dy: number } | null = null
  /** The stick under a finger, or the nearest one that it is almost on. */
  function stickAt(p: Point): number {
    let [best, least] = [-1, TAKES * dp()]
    ALL.forEach((i) => {
      const q = at[i] ?? nowhere
      const [w, more] = [wideOf(i), Math.max(0, (WIDE * dp() - wideOf(i)) / 2)]
      const x = Math.max(q.x - more - p.x, 0, p.x - q.x - w - more)
      const y = Math.max(q.y - p.y, 0, p.y - q.y - set.h)
      const d = Math.hypot(x, y)
      if (d < least) [best, least] = [i, d]
    })
    return best
  }
  function take(p: Point): void {
    if (!grip) return
    if (!held) {
      held = { i: grip.i, at: nowhere }
      away = false
      hint = 0
      const [node, over] = [nodes[grip.i], names[grip.i]]
      if (node && over) words.before(node, over) // over the others and the lines
      host.play('lift')
      held.at = { x: p.x - grip.dx, y: p.y - grip.dy }
      draw()
    }
    held.at = { x: p.x - grip.dx, y: p.y - grip.dy }
    // a stick among the others leaves its place when another is nearer, and has it again when that is the nearest once more
    const from = aim(held.i, now)
    const among = rules.isLaid(now, held.i) && !isLast(held.i)
    const off = among ? !goalOf(held)?.old : Math.hypot(held.at.x - from.x, held.at.y - from.y) > 40 * dp() // prettier-ignore
    if (off !== away) {
      away = off
      draw()
    }
    mark()
    move()
  }
  function letGo(): void {
    if (held) at[held.i] = held.at
    const node = held && nodes[held.i]
    if (node) lines.before(node)
    held = grip = null
    away = false
  }
  stage.finger({
    atOnce: true,
    down(p) {
      if (sign.hit(p) || rules.isDone(now)) return
      const i = stickAt(p)
      const q = at[i]
      if (q) grip = { i, dx: p.x - q.x, dy: p.y - q.y }
      else host.play('tick')
    },
    move: take,
    up(p, far) {
      if (!grip) return
      const { i } = grip
      if (!far) {
        letGo()
        return tap(i)
      }
      take(p)
      const goal = held ? goalOf(held) : null
      letGo()
      settle(!goal ? rules.lift(now, i) : goal.old ? now : rules.lay(now, i, goal.way))
    },
    cancel() {
      letGo()
      draw()
    },
  })

  /** One stick lifts by itself till one is taken (TG-25). */
  let hint = 0
  if (rules.isDone(now)) {
    host.begun()
    luther.mood('glad')
  }
  stage.frame((dt, t) => {
    let busy = held !== null || stage.reacting()
    ALL.forEach((i) => {
      const [p, to] = [at[i] ?? nowhere, aim(i)]
      if (held?.i === i) return
      at[i] = host.calm ? to : { x: near(p.x, to.x, dt, 13), y: near(p.y, to.y, dt, 13) }
      if (at[i]?.x !== to.x || at[i]?.y !== to.y) busy = true
    })
    const shows = !played && !held && !host.calm && !now.laid.length
    hint = shows ? Math.max(0, Math.sin((t % 3.2) * 2.6)) * (t % 3.2 < 1.21 ? 1 : 0) : 0
    mark()
    move()
    return busy || shows
  })
  return stage.game({
    rest() {
      stage.hurry()
    },
  })
}
