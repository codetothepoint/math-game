// Harbor Board up close (specs/stalls/w04-harbor-board.md): a line of ships waiting to leave, one of them with no number yet, and a can
// of paint for each of its digits.
import { box, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import { seededRandom } from '../shared/random.ts'
import type { Judged, Kind, Layout, Shop, ShopGame } from '../shop/kind.ts'
import { confetti, GIVEN, MADE, move, plaque, sign, TERM } from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { comma } from '../shop/tens.ts'
import {
  AFLOAT,
  arrowSign,
  blob,
  burst,
  can,
  COLOR,
  crab,
  dug,
  foam,
  harbor,
  megaphone,
  pelican,
  splash,
  steam,
  tick,
  whale,
} from './harbor.ts'
import { art } from './lessons.ts'
import { markWide, marks, plan, sceneOf, type Plan, wideOf } from './plan.ts'
import { CAST } from '../../places/port-ledger/cast.js'
import { answer, call, numbers, result, ROUNDS, squares, type Calls, type Line } from './rounds.ts'
import {
  BARE,
  BOW,
  broken,
  CREW,
  fitted,
  HORN,
  KINDS,
  PAINTS,
  ship as drawShip,
  STERN,
  type Looks,
  type Mood,
} from './ships.ts'
import { inWords, LESSONS, NAME, OPENING, OPENING_TWO, RESULT, SIGN } from './words.ts'
import { reason } from './why.ts'

const s1 = (v: number): string => v.toFixed(1)
/** How far over a ship on the sand lies, in degrees. */
const TILT = 11
/** How long a painted digit takes to dry, in seconds. */
const DRY = 0.5
/** How far over the finger the paint in it is, in dp. */
const LIFT = 44

function room(at: Layout): string {
  const { view } = at
  const s = sceneOf(at)
  return harbor(view, s, Math.max(0.8, Math.min(1.3, view.dp / 1.2)))
}

interface Work {
  /** Which can's paint is in each square, from the way out. */
  readonly on: readonly (number | null)[]
}
function read(work: unknown, n: number): (number | null)[] {
  const none = Array.from({ length: n }, () => null)
  if (typeof work !== 'object' || work === null) return none
  const { on } = work as Record<keyof Work, unknown>
  if (!Array.isArray(on) || on.length !== n) return none
  const all = on as unknown[]
  const used = all.filter((v) => v !== null)
  const good = used.every((v) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < n)
  return good && new Set(used).size === used.length ? (all as (number | null)[]) : none
}

/** Something that can be pressed or dragged: a can, or a square on a new ship. */
type Thing = { readonly can: number } | { readonly square: number }
const same = (a: Thing | null, b: Thing | null): boolean =>
  a !== null &&
  b !== null &&
  ('can' in a ? 'can' in b && a.can === b.can : 'square' in b && a.square === b.square)

/** What the result shows, each from 0 to 1. */
interface Show {
  /** Every ship that is called: Grace calls it, it toots, and it goes. */
  call: number[]
  go: number[]
  /** The one called too early starts up; they meet; the new one ends on the sand; somebody comes to look; the others get by. */
  run: number
  hit: number
  fling: number
  pet: number
  clear: number
  whale: number
  why: number
}
const still = (): Show => ({
  call: [],
  go: [],
  run: 0,
  hit: 0,
  fling: 0,
  pet: 0,
  clear: 0,
  whale: 0,
  why: 0,
})

function make(shop: Shop): ShopGame<Line> {
  const { stage } = shop
  stage.group(stage.art, AFLOAT)
  const [backG, fleetG, sandG, cansG, handG, voiceG, whyG, topG] = Array.from({ length: 8 }, () =>
    stage.group(),
  ) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  /** What is in each group, so that what hasn't changed isn't built again on every frame. */
  const drawn = new Map<Element, string>()
  const put = (g: Element, inner: string): void => {
    if (drawn.get(g) === inner) return
    drawn.set(g, inner)
    g.innerHTML = inner
  }
  let round: Line | null = null
  let looks: Looks[] = []
  let on: (number | null)[] = []
  /** Taken by a tap, waiting for where it goes (HB-02). */
  let picked: Thing | null = null
  let held: { what: Thing; at: Point; moved: boolean; over: number | null } | null = null
  /** How long ago each square was painted, in seconds. */
  let wet: number[] = []
  let ships: {
    g: SVGGElement
    hold: SVGGElement
    body: SVGGElement
    over: SVGGElement
    drawn: string
    waves: string
  }[] = []
  let ended = false
  let calls: Calls = { out: [], miss: null }
  let all: number[] = []
  let show = still()
  let clock = 0
  let since = 0
  let stale = false
  /** One more each time that what is on the ships may have changed, so that they aren't drawn again without need. */
  let version = 0
  let plans = 0

  const line = (): Line => {
    if (!round) throw new Error('no line yet')
    return round
  }
  // The plan is the same until the window or the round changes.
  let kept: { at: Layout; of: Line; plan: Plan } | null = null
  const p = (): Plan => {
    const [at, of] = [shop.at(), line()]
    if (kept?.at !== at || kept.of !== of) {
      kept = { at, of, plan: plan(at, of) }
      plans += 1
    }
    return kept.plan
  }
  const digit = (c: number): number => line().cans[c] ?? 0
  const digits = (): number[] => on.map((c) => (c === null ? 0 : digit(c)))
  const news = (): number[] => line().ships.flatMap((s, i) => (s.kind === 'new' ? [i] : []))

  const keyOf = (what: Thing) =>
    stage.key('', () => {
      tap(what)
    })
  const squareKeys = Array.from({ length: 6 }, (_, square) => keyOf({ square }))
  const canKeys = Array.from({ length: 6 }, (_, c) => keyOf({ can: c }))

  // ── drawing the ships ──
  /** What is written on a ship's side: its number, or its squares. */
  function side(i: number): string {
    const { slots, sq, font, squares: list } = p()
    const s = line().ships[i]
    const at = slots[i]
    if (!s || !at) return ''
    const mid = ((BOW - STERN) * at.hull) / 2
    const y = -at.hull * 0.42
    if (s.kind === 'given') {
      if (s.inWords) return ''
      const text = comma(s.n)
      const w = wideOf(text, font) + font * 0.42
      return (
        box(mid - w / 2, y - font * 0.66, w, font * 1.32, font * 0.2, {
          fill: '#fffaf0',
          ink: looks[i]?.paint.ink ?? GIVEN,
          w: 3.4,
        }) + sign(mid, y, text, font, GIVEN)
      )
    }
    const parts = [...marks(s)]
    let x = mid - parts.reduce((w, c) => w + markWide(c, sq.w, font), 0) / 2
    let out = ''
    let at0 = list.findIndex((q) => q.ship === i)
    // What was painted before the player came is on one plate.
    const old = [...parts.join('').replace(/[?,]+.*$/, '')].length * markWide('0', sq.w, font)
    if (old > 0)
      out += box(x - font * 0.1, y - font * 0.66, old + font * 0.2, font * 1.32, font * 0.2, {
        fill: '#fffaf0',
        ink: '#8a7046',
        w: 3.2,
      })
    for (const c of parts) {
      const w = markWide(c, sq.w, font)
      const cx = x + w / 2
      x += w
      if (c === ',') out += sign(cx, y + font * 0.08, ',', font * 1.3, GIVEN)
      else if (c === '?') out += square(at0++, cx, y)
      else out += sign(cx, y, c, font, GIVEN)
    }
    return out
  }
  function square(q: number, x: number, y: number): string {
    const { sq } = p()
    const c = on[q] ?? null
    const t = wet[q] ?? DRY
    const over = held?.moved === true && held.over === q
    const lit = over || same(picked, { square: q })
    const waits = !ended && c === null && ((picked && 'can' in picked) || held?.moved === true)
    const lifted = held?.moved === true && same(held.what, { square: q })
    const [w, h] = [sq.w * 0.96, sq.h]
    let s = box(x - w / 2, y - h / 2, w, h, Math.min(8, w * 0.18), {
      fill: lit ? '#d9efff' : '#fffdf6',
      ink: lit || waits ? '#1f7ad0' : c === null ? '#a48a5e' : '#8a7046',
      w: lit ? 6 : waits ? 4.6 : 3.2,
      more: c === null && !lit ? `stroke-dasharray="${s1(w * 0.2)} ${s1(w * 0.16)}"` : '',
    })
    if (c !== null) {
      const d = digit(c)
      // It lands big and wet, and settles.
      const k = t >= DRY ? 1 : 1 + 0.55 * Math.cos((t / DRY) * 9) * Math.exp(-(t / DRY) * 4)
      s +=
        `<g opacity="${lifted ? '.25' : '1'}">` +
        sign(x, y, String(d), sq.font * k, COLOR[d]) +
        '</g>' +
        (t < DRY ? move(x, y, splash(d, sq.h, t / DRY)) : '')
    }
    return s
  }
  function paintShip(i: number, mood: Mood, dip = 0): void {
    const v = ships[i]
    const b = p().slots[i]
    const l = looks[i]
    const s = line().ships[i]
    if (!v || !b || !l || !s) return
    const flag = s.kind === 'given' && s.inWords ? inWords(s.n) : null
    // What a ship came with stays as it is while the others are painted.
    const key = [plans, s.kind === 'new' ? version : '', mood, dip.toFixed(2)].join()
    if (v.drawn === key) return
    v.drawn = key
    v.body.innerHTML = drawShip(b, l, side(i), {
      mood,
      dip,
      words: flag === null ? null : { lines: broken(flag), ...p().flag },
    })
  }

  // ── where they are ──
  interface Pose {
    x: number
    y: number
    turn: number
    k: number
    /** Out of the water, so it has no waves round it. */
    dry: boolean
  }
  /** From its place in the line to the way out and off: along the row, or up the steps. `t` from 0 to 1. */
  function away(i: number, t: number): Point {
    const { slots, row } = p()
    const me = slots[i]
    if (!me) return { x: 0, y: 0 }
    const out = { x: shop.at().view.left - me.w * 0.62, y: slots[0]?.y ?? me.y }
    if (row) return { x: lerp(me.x, out.x, t), y: me.y }
    // Its bow goes where the bows of those in front were.
    const way: Point[] = [me]
    for (let j = i - 1; j >= 0; j--) {
      const s = slots[j]
      if (s) way.push({ x: s.x + (me.w - s.w) / 2, y: s.y })
    }
    way.push(out)
    const far = way.map((q, j) => {
      const b = way[j - 1]
      return b ? Math.hypot(q.x - b.x, q.y - b.y) : 0
    })
    let left = t * far.reduce((a, b) => a + b, 0)
    for (let j = 1; j < way.length; j++) {
      const [a, b, d] = [way[j - 1], way[j], far[j] ?? 0]
      if (!a || !b) break
      if (left <= d) return { x: lerp(a.x, b.x, left / d), y: lerp(a.y, b.y, left / d) }
      left -= d
    }
    return out
  }
  /** Where the one called too early meets the one in front of it. */
  function contact(): Point {
    const { slots, row } = p()
    const { called = 0, bumped = 0 } = calls.miss ?? {}
    const [a, b] = [slots[called], slots[bumped]]
    if (!a || !b) return { x: 0, y: 0 }
    if (row) return { x: b.x + b.w / 2 + a.w / 2 - a.hull * 0.08, y: a.y }
    return { x: lerp(a.x, b.x, 0.45), y: lerp(a.y, b.y, 0.15) }
  }
  function pose(i: number): Pose {
    const { slots, aground, row } = p()
    const me = slots[i]
    if (!me) return { x: 0, y: 0, turn: 0, k: 1, dry: false }
    const at: Pose = { x: me.x, y: me.y, turn: 0, k: 1, dry: false }
    if (!ended) return at
    const toot = show.call[i] ?? 0
    if (toot > 0 && toot < 1) at.turn = Math.sin(toot * 16) * 1.6 * (1 - toot)
    const go = show.go[i] ?? 0
    if (go > 0)
      return { ...at, ...away(i, go * go), turn: go < 1 ? 2.4 * Math.sin(go * Math.PI) : 0 }
    const { miss } = calls
    if (!miss) return at
    const { hit, run, fling } = show
    const jolt = hit > 0 && hit < 1 ? Math.exp(-hit * 5) : 0
    if (i === miss.called) {
      const c = contact()
      // Back a little, and then at it.
      const back = Math.sin(Math.min(1, run / 0.4) * Math.PI) * (row ? 16 : 10)
      const t = ease(Math.max(0, (run - 0.35) / 0.65)) ** 2
      const off = hit > 0 ? (1 - Math.exp(-hit * 6)) * 0.35 : 0
      at.x = lerp(me.x, c.x, t * (1 - off)) + (run < 0.4 ? back : 0)
      at.y = lerp(me.y, c.y, t * (1 - off))
      at.turn = jolt * Math.sin(hit * 40) * 7
    } else if (i === miss.bumped) {
      at.x -= jolt * (14 + 10 * Math.sin(hit * 44))
      at.turn = jolt * Math.sin(hit * 38 + 1) * 8
    }
    if (i === miss.aground) {
      const t = ease(fling)
      const k = Math.min(1, aground.w / me.w)
      const up = Math.sin(t * Math.PI) * me.hull * 1.5
      // It goes once round on the way, and rocks before it lies still.
      const rock =
        fling >= 1 ? 1 - Math.cos(show.pet * 14) * Math.exp(-show.pet * 5) * (1 - show.pet) : 1
      at.x = lerp(at.x, aground.x, t)
      at.y = lerp(at.y, aground.y, t) - up
      at.turn = fling > 0 ? lerp(at.turn, -360 + TILT * (fling >= 1 ? rock : 1), t) : at.turn
      at.k = lerp(1, k, t)
      at.dry = fling > 0
    } else if (show.clear > 0) {
      // Everybody else gets out behind each other.
      const from = { x: at.x, y: at.y }
      const t = Math.min(1, Math.max(0, show.clear * 1.3 - 0.3 * (i / ships.length)))
      const to = away(i, t * t)
      const free = Math.max(0, 1 - t * 4)
      at.x = to.x + (from.x - me.x) * free
      at.y = to.y + (from.y - me.y) * free
      at.turn = 0
    }
    return at
  }
  function moodOf(i: number): Mood {
    const { miss } = calls
    if (!ended) return 'ok'
    if (miss && show.hit > 0 && (i === miss.called || i === miss.bumped)) return 'wow'
    return (show.call[i] ?? 0) > 0 ? 'glad' : 'ok'
  }
  /** Each ship where it is, with the waves round it and the steam from its horn. */
  function placeShips(repaint = true): void {
    const { slots } = p()
    ships.forEach((v, i) => {
      const me = slots[i]
      if (!me) return
      const go = show.go[i] ?? 0
      const last = calls.miss === null && i === calls.out.at(-1)
      if (repaint) paintShip(i, moodOf(i), last && go > 0 && go < 1 ? Math.sin(go * Math.PI) : 0)
      const at = pose(i)
      // Lying in the harbor, they go up and down a little.
      const bob = ended || shop.calm ? 0 : Math.sin(clock * 1.7 + i * 1.9)
      v.g.setAttribute('transform', `translate(${s1(at.x)} ${s1(at.y + bob * 1.6)})`)
      if (at.dry) v.hold.removeAttribute('clip-path')
      else v.hold.setAttribute('clip-path', 'url(#afloat)')
      v.body.setAttribute(
        'transform',
        `rotate(${(at.turn + bob * 0.5).toFixed(2)}) scale(${at.k.toFixed(3)})`,
      )
      const toot = show.call[i] ?? 0
      const l = looks[i]
      const s = line().ships[i]
      const horn = l && !(s?.kind === 'given' && s.inWords) ? HORN[l.kind] : ([0, -96] as const)
      const waves = at.dry ? '' : move(0, 2, foam(me.w * 1.02))
      const puff = move(
        me.hull * 0.08 + horn[0] * me.k,
        -me.hull * 0.98 + horn[1] * me.k,
        steam(toot, Math.max(1.1, me.k * 1.4)),
      )
      if (v.waves !== waves + puff) v.over.innerHTML = v.waves = waves + puff
      const far = at.x + me.w < shop.at().view.left + 2 && ended
      v.g.setAttribute('visibility', far ? 'hidden' : 'visible')
    })
  }

  // ── the paint ──
  function drawCans(): void {
    const { cans } = p()
    if (ended) {
      put(cansG, '')
      return
    }
    const all = line().cans.map((d, c) => {
      const what = { can: c }
      const away = held?.moved === true && same(held.what, what)
      const lit = same(picked, what)
      const x = cans.x + c * cans.pitch
      return (
        box(x - cans.w * 0.52, cans.y - 5, cans.w * 1.04, 12, 6, {
          fill: 'rgba(90,60,30,.25)',
          w: 0,
        }) + (away ? '' : move(x, cans.y - (lit ? 16 : 0), can(d, cans.w, !on.includes(c), lit)))
      )
    })
    put(cansG, all.join(''))
  }
  /** What is in the hand, over everything. */
  function drawHand(): void {
    if (!held?.moved) {
      put(handG, '')
      return
    }
    const { cans, sq, dp } = p()
    const { what, at, over } = held
    // Over the finger, so that both the square and the paint can be seen.
    const y = at.y - LIFT * dp
    if ('can' in what) {
      // Small enough to leave most of the square in sight.
      const w = Math.min(cans.w, 60 * dp)
      put(handG, can(digit(what.can), w, true, true))
      // It tips once there is something to paint.
      handG.setAttribute(
        'transform',
        `translate(${s1(at.x)} ${s1(y + w * 0.4)}) rotate(${over === null ? '-6' : '-28'})`,
      )
    } else {
      const c = on[what.square] ?? null
      put(handG, c === null ? '' : blob(digit(c), Math.max(sq.h, LIFT * dp)))
      handG.setAttribute('transform', `translate(${s1(at.x)} ${s1(y)})`)
    }
  }

  // ── what a result shows ──
  /** How far down the ticks come. */
  let under = 0
  /** Grace calls a number, and what got out in its turn has a tick (PT-04). */
  function drawVoice(): void {
    const { voice, ticks, dp } = p()
    const order = [...calls.out, ...(calls.miss ? [calls.miss.called] : [])]
    const now = order.findLast((i) => (show.call[i] ?? 0) > 0)
    if (!ended || now === undefined || show.why > 0) {
      put(voiceG, '')
      return
    }
    const n = all[now] ?? 0
    const { x, y, w, h } = voice.bubble
    const wide = shop.at().shape === 'wide'
    let size = Math.min(26, 19 * dp)
    // It breaks where the number does, in letters small enough for that.
    const text = inWords(n)
    const tooWide = (): boolean => broken(text).some((t) => widthOf(t, size, 700) > w - 30)
    while (tooWide() && size > 14 * dp) size -= 1
    let rows = fitted(text, w - 30, size)
    while (rows.length * size * 1.2 + 18 > h && size > 14 * dp) rows = fitted(text, w - 30, --size)
    const bw = Math.min(w, Math.max(...rows.map((r) => widthOf(r, size, 700))) + 32)
    const bh = rows.length * size * 1.2 + 18
    const bx = wide ? x + (w - bw) / 2 : x
    const by = wide ? y : y + (h - bh) / 2
    let s =
      move(voice.x, voice.y, megaphone(show.call[now] ?? 0), ` scale(${voice.k.toFixed(2)})`) +
      box(bx, by, bw, bh, 16, { fill: '#fffdf4', w: 4 }) +
      path(
        wide
          ? `M${s1(bx + bw / 2 - 16)} ${s1(by + bh - 2)}l12 24l18 -24`
          : `M${s1(bx + 2)} ${s1(by + bh / 2 - 12)}l-22 18l22 9`,
        { fill: '#fffdf4', w: 4 },
      ) +
      rows
        .map((r, i) => sign(bx + bw / 2, by + 9 + size * 1.2 * (i + 0.5), r, size, GIVEN))
        .join('')
    // The board of who is out.
    const f = Math.max(14 * dp, Math.min(30, (ticks.w / Math.max(3, all.length)) * 0.17))
    let [cx, cy] = [ticks.x, ticks.y]
    under = calls.out.length > 0 ? cy + f * 1.72 + 4 : 0
    for (const i of calls.out) {
      const t = Math.min(1, Math.max(0, ((show.go[i] ?? 0) - 0.3) / 0.3))
      if (t <= 0) continue
      const text = comma(all[i] ?? 0)
      const cw = wideOf(text, f) + f * 2.3
      const ch = f * 1.72
      if (cx + cw > ticks.x + ticks.w && cx > ticks.x)
        [cx, cy, under] = [ticks.x, cy + ch + 6, cy + ch * 2 + 10]
      const k = 1 + 0.18 * Math.sin(t * Math.PI)
      s += move(
        cx + cw / 2,
        cy + ch / 2,
        box(-cw / 2, -ch / 2, cw, ch, ch * 0.3, { fill: '#fffaf0', ink: '#8a5426', w: 3.4 }) +
          sign(-f * 0.75, 0, text, f, line().ships[i]?.kind === 'new' ? MADE : GIVEN) +
          tick(cw / 2 - f * 0.95, 0, f * 0.62),
        ` scale(${k.toFixed(3)})`,
      )
      cx += cw + 8
    }
    put(voiceG, s)
  }
  /** Where two ships meet, with the two numbers that don't go in that order. */
  function drawTop(): void {
    /** How high a ship's cabin, or the captain over its flag of words, comes. */
    const top = (i: number): number => {
      const [me, s] = [p().slots[i], line().ships[i]]
      if (!me || !s) return 0
      const flag = s.kind === 'given' && s.inWords ? broken(inWords(s.n)).length : 0
      const { size, foot } = p().flag
      return flag
        ? me.hull * foot + size * (flag * 1.12 + 0.6) + 44 * me.k
        : me.hull * 0.98 + 84 * me.k
    }
    const { miss } = calls
    const { slots, dp, aground, scene, row } = p()
    let s = ''
    if (miss && show.hit > 0 && show.fling < 1) {
      const [a, b] = [slots[miss.called], slots[miss.bumped]]
      if (a && b) {
        const c = contact()
        // Its bow against the other's stern; on the steps, against the other's side.
        const bow = c.x - a.w / 2
        const x = row
          ? bow + a.hull * 0.1
          : Math.max(bow + a.hull * 0.5, b.x - b.w / 2 + b.hull * 0.35)
        const y = c.y - a.hull * (row ? 0.75 : 1.02)
        const t = Math.min(1, show.hit * 5)
        const gone = 1 - Math.min(1, show.fling * 3)
        const f = Math.max(20 * dp, 32)
        const [l, r] = [comma(all[miss.bumped] ?? 0), comma(all[miss.called] ?? 0)]
        const w = wideOf(l, f) + wideOf(r, f) + f * 3
        const { play } = shop.at()
        const end = play.x + play.w - w / 2 - 4
        const tx = row ? Math.max(play.x + w / 2, Math.min(end, x)) : end
        const { sign: post } = p()
        const low = tx - w / 2 < post.x + post.w ? post.y + post.h * 0.72 : 0
        const ty = Math.max(
          Math.max(play.y, under, low) + f * 1.04,
          row ? b.y - Math.max(top(miss.called), top(miss.bumped)) - f * 1.1 : b.y - b.hull * 1.75,
        )
        const isNew = (i: number): string => (line().ships[i]?.kind === 'new' ? MADE : GIVEN)
        s +=
          `<g opacity="${gone.toFixed(2)}">` +
          move(x, y, burst(a.hull * 0.58, t)) +
          move(
            tx,
            ty,
            plaque(-w / 2, -f, w, f * 2) +
              sign(
                -f * 1 - wideOf(l, f) / 2 + (wideOf(l, f) - wideOf(r, f)) / 2,
                0,
                l,
                f,
                isNew(miss.bumped),
              ) +
              box(
                (wideOf(l, f) - wideOf(r, f)) / 2 - f * 0.68,
                -f * 0.68,
                f * 1.36,
                f * 1.36,
                f * 0.68,
                {
                  fill: '#fde3d8',
                  ink: TERM,
                  w: 4,
                },
              ) +
              sign((wideOf(l, f) - wideOf(r, f)) / 2, 0, '>', f, TERM) +
              sign(
                f * 1 + wideOf(r, f) / 2 + (wideOf(l, f) - wideOf(r, f)) / 2,
                0,
                r,
                f,
                isNew(miss.called),
              ),
            ` scale(${(0.5 + 0.5 * t).toFixed(2)})`,
          ) +
          '</g>'
      }
    }
    if (miss && show.pet > 0) {
      const me = slots[miss.aground]
      if (me) {
        const k = Math.min(1, aground.w / me.w)
        const t = ease(show.pet)
        const a = (TILT * Math.PI) / 180
        const z = Math.max(0.62, me.hull / 118) * k
        // Up from the deck, as it lies.
        const on = (x: number, y: number): Point => ({
          x: aground.x + (x * Math.cos(a) - y * Math.sin(a)) * k,
          y: aground.y + (x * Math.sin(a) + y * Math.cos(a)) * k,
        })
        if (result(calls) === 'big') {
          const seat = on(-me.w * 0.3, -me.hull * 1.05)
          const far = { x: seat.x + 260 * (1 - t), y: seat.y - 230 * (1 - t) ** 1.4 }
          s += move(
            far.x,
            far.y,
            pelican(show.pet < 1 ? Math.abs(Math.sin(show.pet * 20)) : 0),
            ` scale(${(z * 1.05).toFixed(2)})`,
          )
        } else {
          const bow = on(-me.w / 2 + me.hull * 0.36, -me.hull * 0.6)
          const end = { x: bow.x - me.hull * 0.35, y: aground.y + 16 }
          const at = {
            x: lerp(end.x - 40, bow.x - me.hull * 0.12, t),
            y: lerp(end.y + 6, bow.y - 6, t),
          }
          s +=
            `<path d="M${s1(bow.x)} ${s1(bow.y)}Q${s1(bow.x - 8)} ${s1((bow.y + end.y) / 2 + 12)} ${s1(end.x)} ${s1(end.y)}" fill="none" stroke="#4a5560" stroke-width="6" stroke-dasharray="3 9" stroke-linecap="round"/>` +
            move(
              at.x,
              at.y,
              crab(show.pet < 1 ? show.pet * 2 : 0),
              ` rotate(${s1(-24 * t)}) scale(${(z * 0.95).toFixed(2)})`,
            )
        }
      }
    }
    if (show.whale > 0) {
      const t = ease(Math.min(1, show.whale * 1.8))
      const sway = show.whale < 1 ? Math.sin(show.whale * 16) * 13 : 7
      const y = row ? (slots[0]?.y ?? 0) - 4 : scene.sand.y - 16
      const x = scene.sand.x + scene.sand.w * (row ? 0.6 : 0.5)
      const z = row ? Math.max(1, Math.min(1.4, (scene.quay - scene.horizon) / 190)) : 1.6
      s += move(x, y, whale(t, sway), ` scale(${z.toFixed(2)})`)
      s += move(x, y, foam(150 * z))
      if (show.whale < 1) {
        const { play } = shop.at()
        s += move(
          play.x + play.w / 2,
          play.y + play.h,
          [0, 0.37]
            .map((d) => confetti(show.whale * 1.4 + d, play.w * 0.94, play.h * 0.94))
            .join(''),
        )
      }
    }
    put(topG, s)
  }
  /** HB-11. */
  function drawWhy(): void {
    if (show.why <= 0) {
      put(whyG, '')
      return
    }
    const l = line()
    const { board, dp } = p()
    const at = news()[0] ?? 0
    // One new ship stands between its two neighbors. Two are seen in the whole line.
    const seen = news().length > 1 ? l.ships.map((_, i) => i) : [at - 1, at, at + 1]
    let q = 0
    const text = l.ships.map((s) => {
      if (s.kind === 'given') return comma(s.n)
      return [...marks(s)].map((c) => (c === '?' ? String(digits()[q++] ?? 0) : c)).join('')
    })
    put(
      whyG,
      reason(
        board,
        seen.map((i) => {
          const s = l.ships[i]
          return {
            text: text[i] ?? '',
            n: all[i] ?? 0,
            mine: s?.kind === 'new',
            words: s?.kind === 'given' && s.inWords ? inWords(s.n) : null,
            paint: looks[i]?.paint ?? BARE,
          }
        }),
        dp,
      ),
    )
    whyG.setAttribute('opacity', Math.min(1, show.why * 1.5).toFixed(2))
  }

  function placeKeys(): void {
    const { squares: list, slots, sq, cans } = p()
    const live = shop.live() && !ended
    const of = news().length
    const taken = picked
    squareKeys.forEach((key, q) => {
      const at = list[q]
      const s = at ? slots[at.ship] : undefined
      key.node.hidden = !at || !s || ended
      if (!at || !s) return
      key.at(s.x + at.x - sq.w / 2, s.y + at.y - sq.h / 2, sq.w, sq.h)
      key.on(live)
      const which = news().indexOf(at.ship)
      const c = on[q] ?? null
      key.name(
        taken === null
          ? NAME.square(at.zeros, which, of, c === null ? null : digit(c))
          : 'can' in taken
            ? NAME.paint(at.zeros, which, of, digit(taken.can))
            : same(taken, { square: q })
              ? NAME.leave(at.zeros)
              : NAME.swap(at.zeros, which, of),
      )
    })
    canKeys.forEach((key, c) => {
      key.node.hidden = c >= on.length || ended
      if (c >= on.length) return
      key.at(cans.x + c * cans.pitch - cans.w / 2, cans.y - cans.w, cans.w, cans.w)
      key.on(live)
      const d = digit(c)
      key.name(on.includes(c) ? NAME.off(d) : same(taken, { can: c }) ? NAME.down(d) : NAME.can(d))
    })
  }
  function draw(): void {
    if (!round) return
    version += 1
    placeKeys()
    drawCans()
    drawHand()
    const { sign: at, light } = { ...p(), ...p().scene }
    put(
      backG,
      box(light.x, at.y - 5, at.x - light.x + at.h, 10, 4, { fill: '#5a2620', w: 0 }) +
        arrowSign(at.x, at.y, at.w, at.h, SIGN, at.size),
    )
    placeShips()
    drawEnd()
  }
  function drawEnd(): void {
    const { scene, row } = p()
    const buried = row ? 0.5 : 0.66
    put(
      sandG,
      ended && calls.miss && show.fling >= 1
        ? dug(
            scene.sand.x + scene.sand.w * 0.5,
            scene.sand.y + scene.sand.h * buried,
            scene.sand.w * 0.98,
            scene.quay - scene.sand.y - scene.sand.h * buried - 1,
          )
        : '',
    )
    drawVoice()
    drawTop()
    drawWhy()
  }

  // ── painting ──
  const spell = (): string => {
    const { squares: list } = p()
    return news()
      .map((i, which) => {
        const s = line().ships[i]
        const start = s?.kind === 'new' ? [...s.start] : []
        const own = list.flatMap((q, j) =>
          q.ship === i ? [on[j] === null || on[j] === undefined ? '?' : String(digit(on[j]))] : [],
        )
        return NAME.painted(which, news().length, [...start, ...own])
      })
      .join(' ')
  }
  function set(next: (number | null)[], sound: 'sponge' | 'back'): void {
    next.forEach((c, q) => {
      if (c !== null && c !== on[q]) wet[q] = shop.calm ? DRY : 0
    })
    on = next
    picked = null
    shop.play(sound)
    if (sound === 'sponge') shop.play('write')
    draw()
    shop.changed()
    shop.say(spell())
  }
  /** What was in the square goes back to its can, and where the paint came from it is gone. */
  function paint(c: number, q: number): void {
    set(
      on.map((was, i) => (i === q ? c : was === c ? null : was)),
      'sponge',
    )
  }
  const swap = (a: number, b: number): void => {
    set(
      on.map((was, i) => (i === a ? (on[b] ?? null) : i === b ? (on[a] ?? null) : was)),
      'sponge',
    )
  }
  const takeOff = (c: number): void => {
    set(
      on.map((was) => (was === c ? null : was)),
      'back',
    )
  }
  const zerosOf = (q: number): number => p().squares[q]?.zeros ?? 0
  /** By taps, in either order: a can and then a square, or a square and then a can (HB-02). */
  function tap(what: Thing): void {
    if (!shop.live() || !round) return
    const was = picked
    if (same(was, what)) {
      picked = null
      shop.play('back')
      shop.say(NAME.dropped)
    } else if ('can' in what && on.includes(what.can)) {
      takeOff(what.can)
      return
    } else if ('can' in what && was && 'square' in was) {
      paint(what.can, was.square)
      return
    } else if ('square' in what && was && 'can' in was) {
      paint(was.can, what.square)
      return
    } else if (
      'square' in what &&
      was &&
      'square' in was &&
      (on[was.square] ?? on[what.square] ?? null) !== null
    ) {
      swap(was.square, what.square)
      return
    } else {
      picked = what
      shop.play('lift')
      shop.begun()
      shop.say('can' in what ? NAME.held(digit(what.can)) : NAME.chosen(zerosOf(what.square)))
    }
    draw()
  }
  /** How far a point is outside a box. */
  const off = (q: Point, x: number, y: number, w: number, h: number): number =>
    Math.hypot(Math.max(0, Math.abs(q.x - x) - w / 2), Math.max(0, Math.abs(q.y - y) - h / 2))
  /** What the finger is on: the nearest can or square, a little way off as well (SH-31). */
  function thing(q: Point): Thing | null {
    const { squares: list, slots, sq, cans, dp } = p()
    let best: { what: Thing; far: number; mid: number } | null = null
    const offer = (what: Thing, x: number, y: number, w: number, h: number): void => {
      const [far, mid] = [off(q, x, y, w, h), Math.hypot(q.x - x, q.y - y)]
      if (far > 24 * dp) return
      if (!best || far < best.far - 0.01 || (far < best.far + 0.01 && mid < best.mid))
        best = { what, far, mid }
    }
    list.forEach((s, i) => {
      const at = slots[s.ship]
      if (at) offer({ square: i }, at.x + s.x, at.y + s.y, sq.w, sq.h)
    })
    line().cans.forEach((_, c) => {
      offer({ can: c }, cans.x + c * cans.pitch, cans.y - cans.w * 0.5, cans.w, cans.w)
    })
    return best === null ? null : (best as { what: Thing }).what
  }
  /** The square something in the hand would go to: the nearest on the ship it is held over. */
  function over(finger: Point, what: Thing): number | null {
    const { squares: list, slots, dp, scene } = p()
    if (finger.y > scene.quay) return null
    // A can hangs over the finger, and either of the two may be what they aim with: between them does for both.
    const q = { x: finger.x, y: finger.y - ('can' in what ? (LIFT / 2) * dp : 0) }
    let best: { i: number; far: number } | null = null
    list.forEach((s, i) => {
      const at = slots[s.ship]
      if (!at) return
      const out = off(q, at.x, at.y - at.hull * 0.75, at.w, at.hull * 1.5)
      if (out > 30 * dp) return
      const far = Math.hypot(q.x - at.x - s.x, (q.y - at.y - s.y) * 0.5)
      if (!best || far < best.far) best = { i, far }
    })
    return best === null ? null : (best as { i: number }).i
  }
  const finger: Finger = {
    down(q) {
      held = null
      if (!shop.live() || !round) return
      const what = thing(q)
      if (what) held = { what, at: q, moved: false, over: null }
    },
    move(q) {
      if (!held) return
      const { what } = held
      // An empty can and an empty square have nothing to carry.
      if ('can' in what ? on.includes(what.can) : (on[what.square] ?? null) === null) return
      const { moved, over: was } = held
      if (!moved) {
        held.moved = true
        picked = null
        shop.play('lift')
        shop.begun()
      }
      held.at = q
      const next = over(q, what)
      if (next !== null && next !== was) shop.play('hover')
      held.over = next
      // On the way only the hand moves.
      if (moved && next === was) drawHand()
      else draw()
    },
    up(q, far) {
      const now = held
      held = null
      if (!now) return
      if (!now.moved) {
        if (!far) tap(now.what)
        return
      }
      const { what, over: to } = now
      if ('can' in what) {
        if (to !== null) paint(what.can, to)
        else {
          shop.play('back')
          draw()
        }
        return
      }
      const c = on[what.square] ?? null
      if (to !== null && to !== what.square) swap(what.square, to)
      else if (to === null && c !== null && q.y > p().scene.quay - 30 * p().dp) takeOff(c)
      else {
        shop.play('back')
        draw()
      }
    },
    cancel() {
      held = null
      if (round) draw()
    },
  }

  // ── the result ──
  function submit(): Judged {
    all = numbers(line(), digits())
    calls = call(line(), all)
    ended = true
    show = still()
    picked = null
    const how = result(calls)
    const steps: Step[] = []
    const step = (at: number, long: number, to: (t: number) => void, sound?: () => void): void => {
      steps.push({
        at,
        for: long,
        show: (t) => {
          to(t)
          stale = true
        },
        ...(sound ? { sound } : {}),
      })
    }
    draw()
    let t = 0.25
    const speak = (i: number): void => {
      step(
        t,
        0.75,
        (v) => (show.call[i] = v),
        () => {
          shop.play('bottle', (i * 2) % 8)
        },
      )
    }
    for (const i of calls.out) {
      speak(i)
      step(
        t + 0.55,
        1.15,
        (v) => (show.go[i] = v),
        () => {
          shop.play('stream')
        },
      )
      t += 1.15
    }
    const { miss } = calls
    if (miss) {
      t += 0.1
      speak(miss.called)
      step(
        t + 0.6,
        0.6,
        (v) => (show.run = v),
        () => {
          shop.play('patter')
        },
      )
      t += 1.2
      // They stay where they met for long enough to read the two numbers.
      step(
        t,
        1.5,
        (v) => (show.hit = v),
        () => {
          shop.play('thump')
        },
      )
      t += 1.5
      step(
        t,
        0.8,
        (v) => (show.fling = v),
        () => {
          shop.play('fling')
        },
      )
      t += 0.8
      step(
        t,
        0.9,
        (v) => (show.pet = v),
        () => {
          shop.play('tumble')
          shop.play(how === 'big' ? 'flap' : 'patter')
        },
      )
      step(
        t + 0.3,
        1,
        (v) => (show.clear = v),
        () => {
          shop.play('stream')
        },
      )
      t += 1.15
    } else {
      t += 0.35
      step(
        t,
        1.5,
        (v) => (show.whale = v),
        () => {
          shop.play('splash')
          shop.play('star')
        },
      )
      t += 1.1
    }
    step(t, 0.5, (v) => (show.why = v))
    return {
      right: miss === null,
      line: RESULT[how],
      steps,
      told: miss
        ? `${calls.out.length > 0 ? `${NAME.out(calls.out.map((i) => all[i] ?? 0))} ` : ''}${NAME.early(all[miss.called] ?? 0, all[miss.bumped] ?? 0)}`
        : NAME.out(calls.out.map((i) => all[i] ?? 0)),
    }
  }

  return {
    begin(next, work) {
      round = next
      on = read(work, squares(next))
      wet = on.map(() => DRY)
      picked = held = null
      ended = false
      calls = { out: [], miss: null }
      show = still()
      all = []
      const random = seededRandom(Math.floor(shop.looks()() * 2 ** 31))
      const [kinds, crew, paints] = [
        shuffled(KINDS, random),
        shuffled(CREW, random),
        shuffled(PAINTS, random),
      ]
      looks = next.ships.map((s, i) => ({
        kind: kinds[i % kinds.length] ?? 'tug',
        who: crew[i % crew.length] ?? 'cat',
        paint: s.kind === 'new' ? BARE : (paints[i % paints.length] ?? BARE),
      }))
      fleetG.innerHTML = ''
      ships = next.ships.map(() => {
        const g = stage.group(fleetG)
        const hold = stage.group(g)
        return { g, hold, body: stage.group(hold), over: stage.group(g), drawn: '', waves: '' }
      })
    },
    work: (): Work => ({ on: [...on] }),
    ready: () => on.length > 0 && on.every((c) => c !== null),
    submit,
    finger,
    layout: draw,
    frame(dt) {
      if (!round) return false
      if (ended) {
        // Several things move at once: they are drawn together.
        if (stale) {
          stale = false
          placeShips()
          drawEnd()
        }
        return false
      }
      clock += dt
      since += dt
      let drying = false
      wet = wet.map((t) => {
        if (t < DRY) drying = true
        return Math.min(DRY, t + dt)
      })
      if (drying) version += 1
      // They bob slowly enough for fewer pictures a second than the paint needs.
      if (drying || since > 0.038) {
        since = 0
        placeShips(drying)
      }
      return !shop.calm || drying
    },
    hint() {
      const { cans, squares: list, slots } = p()
      const first = list[0]
      const s = first ? slots[first.ship] : undefined
      const c = line().cans.indexOf(answer(line())[0] ?? 0)
      if (!first || !s || c < 0) return null
      return [
        { x: cans.x + c * cans.pitch, y: cans.y - cans.w * 0.4 },
        { x: s.x + first.x, y: s.y + first.y },
      ]
    },
    opening: () =>
      (round?.ships.filter((s) => s.kind === 'new').length ?? 1) > 1 ? OPENING_TWO : OPENING,
    told: () => {
      const l = line()
      return NAME.line(
        l.ships.map((s) => (s.kind === 'new' ? null : s.n)),
        l.cans,
      )
    },
    rest() {
      held = null
      if (round) draw()
    },
  }
}

export const HARBOR: Kind<Line> = {
  name: 'Harbor Board',
  keeper: ['grace', 'Grace'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
