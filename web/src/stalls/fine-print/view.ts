// Fine Print up close (specs/stalls/w09-fine-print.md): a street with a house to mend and a price tag wherever something is paid, the
// bill as a line of math, a red pen that crosses an extra off in both, and a bill that adds itself up again.
import { ease, near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import { card, lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Layout, Person, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { answerOf, outcomeOf, partsOf, paperOf, stays, type Ink, type Outcome } from './bill.ts'
import { stroke } from './chips.ts'
import {
  everything,
  frame,
  house,
  howMany,
  inScene,
  lot,
  page,
  pane,
  pen,
  shadow,
  street,
  string,
  strip,
  tag,
  van,
} from './draw.ts'
import { art } from './lessons.ts'
import { lotsOf, planOf, streetOf, type Hung, type Plan, type Street } from './plan.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS, type Bill, type ExtraId, type PartId } from './rounds.ts'
import { sheet, sheetOf, type Sheet } from './sheet.ts'
import {
  cameTo,
  goalOf,
  LABEL,
  LESSONS,
  lineFor,
  NAME,
  REAL,
  SECOND,
  secondOf,
  told,
} from './words.ts'
import { again, ready, restore, tap, type Work } from './work.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** A finger this far beside a tag is still on it, in dp. */
const REACH = 22
/** A bill has at most five extras. */
const PARTS = 5

interface Show {
  readonly it: Outcome
  /** The crossed-off tags have fallen, the strip has come up, and so many amounts are in. */
  fall: number
  up: number
  at: number
  met: number
  why: number
  mend: number
  /** Level 3: from the one house to the three, and how much less each pays. */
  turn: number
  less: number
}
interface Drag {
  readonly from: Point
  to: Point
  far: boolean
  /** What it would cross off, or bring back. */
  on: ExtraId | null
}

const room = (at: Layout): string =>
  wall(at, '#f1e1d8', '#e6d0c6') + street(planOf(at.view, at.shape))

function make(shop: Shop): ShopGame<Bill> {
  const { stage } = shop
  const G = (): SVGGElement => stage.group()
  const on = { still: G(), panes: G(), tags: G(), strip: G(), frame: G(), paper: G(), top: G() }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let bill: Bill | null = null
  let work: Work | null = null
  let drag: Drag | null = null
  let show: Show | null = null
  /** How far each extra is crossed off, on its way there. */
  let struck = new Map<ExtraId, number>()
  let stale = true
  let plan: Plan | null = null
  let place: Street | null = null
  let page1: Sheet | null = null

  const b = (): Bill => {
    if (!bill) throw new Error('no round')
    return bill
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape))
  const st = (): Street => (place ??= streetOf(p(), b()))
  const sh = (): Sheet => (page1 ??= sheetOf(p(), b()))
  const off = (part: PartId): boolean => !stays(part) && w().off.includes(part)
  const gone = (part: PartId): number => (stays(part) ? 0 : (struck.get(part) ?? 0))

  // ── drawing ──
  function drawStill(): void {
    const s = st()
    const three = show !== null && show.it.houses.length > 0 ? ease(show.turn) : 0
    let out = house(p(), s)
    if (s.sign) out += howMany(s.sign)
    if (s.van) out += van(s.van.x, s.van.y, s.van.k)
    if (s.neighbor) out += shadow(s.neighbor.x, s.neighbor.y, s.neighbor.k)
    paint(on.still, inScene(p(), three < 1 ? wash(1 - three, out) : ''))
    paint(on.frame, frame(p()))
  }
  const wash = (k: number, inner: string): string =>
    k >= 1 ? inner : k <= 0 ? '' : `<g opacity="${k.toFixed(2)}">${inner}</g>`
  function drawPanes(): void {
    const s = st()
    const many = s.panes.length
    const step = show?.it.steps[Math.floor(show.at)]
    const three = show !== null && show.it.houses.length > 0 ? ease(show.turn) : 0
    let out = ''
    s.panes.forEach((q, i) => {
      if (q.kin === 'year') {
        const now =
          step &&
          show &&
          show.met === 0 &&
          show.up >= 1 &&
          (step.place === 'year'
            ? step.at === q.at
            : step.place === 'house' && step.at === q.at + 1)
        out += page(q, now === true)
      } else out += pane(q, clamp((show?.mend ?? 0) * many - i, 0, 1), shop.calm)
    })
    paint(on.panes, inScene(p(), wash(1 - three, out)))
  }
  /** How brightly a tag is lit: a finger is on its part, or it is being added now. */
  function litOf(t: Hung): number {
    if (!show) return drag?.on === t.part ? 1 : 0
    if (show.met > 0 || show.up < 1) return 0
    const i = Math.floor(show.at)
    const step = show.it.steps[i]
    if (!step) return 0
    const late = step.part === 'pay later'
    const mine = step.part === t.part && (late || step.place !== t.place || step.at === t.at)
    return mine ? 1 - Math.abs(2 * clamp(show.at - i, 0, 1) - 1) ** 3 : 0
  }
  function drawTags(): void {
    const s = st()
    const three = show !== null && show.it.houses.length > 0 ? ease(show.turn) : 0
    let out = ''
    const whole = s.tags.find((t) => t.place === 'whole')
    if (s.all && whole) out += everything(s.all, gone(whole.part))
    if (s.van) {
      // They hang over the van, one under the other.
      const mine = s.tags.filter((t) => t.place === 'van')
      const { x, y, k } = s.van
      mine.forEach((t, i) => {
        const [from, to] = [t.box.y + t.box.h, mine[i + 1]?.box.y ?? y + 8 * k]
        const at = t.box.x + t.box.w / 2
        if (from < y + 6) out += string(clamp(at, x + 20 * k, x + 80 * k), from, to)
      })
    }
    for (const t of s.tags) {
      // Those of a part that is paid many times go one after the other.
      const k = clamp(gone(t.part) * 1.5 - 0.5 * (t.at / PARTS), 0, 1)
      const miss = show && !show.it.right && off(t.part) && show.met > 0 ? show.met : 0
      out += tag(t, k, litOf(t), miss)
      if (show && off(t.part) && show.fall > 0 && show.fall < 1 && !shop.calm) {
        const f = clamp(show.fall * 1.4 - 0.4 * (t.at / PARTS), 0, 1)
        const turn = (t.at % 2 ? -1 : 1) * 26 * f
        const [x, y] = [t.box.x + t.box.w / 2, t.box.y + t.box.h / 2]
        out += `<g opacity="${(1 - f * f).toFixed(2)}" transform="translate(${x.toFixed(1)} ${(y + 90 * f * f).toFixed(1)}) rotate(${turn.toFixed(1)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})">${tag(t, 1, 0)}</g>`
      }
    }
    out = wash(1 - three, out)
    if (three > 0 && show) out += houses(show, three)
    paint(on.tags, inScene(p(), out))
  }
  const inks = (): Map<string, Ink> =>
    new Map(paperOf(b()).tokens.flatMap((t) => (t.part ? [[t.part, t.ink] as const] : [])))
  function houses(s: Show, three: number): string {
    const { it } = s
    const [part] = w().off
    const ink = inks().get(part ?? '') ?? 'plum'
    const price = LABEL.price(b(), part)
    const each = it.houses[0]?.less !== it.houses[1]?.less
    return lotsOf(
      p(),
      it.houses.map((h) => h.windows),
    )
      .map((l, i) => {
        const h = it.houses[i]
        if (!h) return ''
        const seen = clamp(three * 1.6 - i * 0.3, 0, 1)
        return lot(
          l,
          h,
          { seen, less: clamp(s.less - i, 0, 1), right: s.met > 0 ? it.right : null },
          { ink, each, price },
        )
      })
      .join('')
  }
  function drawStrip(): void {
    const { ask, whole } = b()
    if (!show || show.up <= 0 || ask.kind !== 'total') {
      paint(on.strip, '')
      return
    }
    const r = p().strip
    const k = shop.calm ? 1 : ease(show.up)
    const y = r.y + (1 - k) * (r.h + 12)
    paint(
      on.strip,
      inScene(
        p(),
        strip(
          { ...r, y },
          {
            steps: show.it.steps,
            inks: inks(),
            times: (whole?.tenths ?? 10) / 10,
            goal: ask.to,
            at: show.at,
            met: show.met,
          },
        ),
      ),
    )
  }
  function drawPaper(): void {
    paint(
      on.paper,
      card(p().paper) +
        sheet(sh(), b(), {
          struck: gone,
          held: drag?.on ?? null,
          empty: w().off.length === 0,
          end: show ? { it: show.it, met: ease(show.met), why: ease(show.why) } : null,
        }),
    )
  }
  function drawTop(): void {
    const d = drag
    if (!d?.far) {
      paint(on.top, '')
      return
    }
    const { from, to } = d
    paint(
      on.top,
      stroke(from.x, to.y, to.x - from.x, from.y - to.y, 1, 4.5) +
        pen(to.x, to.y, to.x > shop.at().view.right - 60 ? -1 : 1),
    )
  }
  function draw(): void {
    if (!bill || !work) return
    stale = false
    drawStill()
    drawPanes()
    drawTags()
    drawStrip()
    drawPaper()
    drawTop()
  }
  function people(): void {
    const s = st()
    const { who } = b()
    const away = show !== null && show.it.houses.length > 0 && show.turn > 0
    const glad = show !== null && show.it.right && show.met > 0
    const one: readonly Person[] =
      s.neighbor && !away
        ? [
            {
              who,
              ...s.neighbor,
              phi: glad ? 0 : Math.PI / 4,
              ...(glad ? { mood: 'glad' as const, wave: true } : {}),
            },
          ]
        : []
    shop.people(one)
  }

  // ── what the player does (FP-03) ──
  function cross(part: ExtraId): void {
    const was = w()
    work = tap(b(), was, part)
    shop.play(work.off.includes(part) ? 'chalk' : 'back')
    stale = true
    nameKeys()
    shop.changed()
  }
  /** FP-04: what stays has only a soft sound, and says so to be heard. */
  function press(part: PartId | null): void {
    if (part === null) return
    if (!stays(part)) {
      cross(part)
      return
    }
    shop.play('hover')
    shop.say(NAME.stays(b(), part))
  }
  const extra = (part: PartId | null): ExtraId | null => (part && !stays(part) ? part : null)
  /** What is under a finger: a price on the paper, or the nearest tag in the scene. */
  function under(q: Point): PartId | null {
    const on = (t: Rect): boolean =>
      q.x >= t.x && q.x <= t.x + t.w && q.y >= t.y && q.y <= t.y + t.h
    const price = sh().chips.find((c) => on(c.take)) ?? sh().fixed.find((c) => on(c.box))
    if (price) return price.part
    const { scene } = p()
    if (q.x < scene.x || q.x > scene.x + scene.w || q.y < scene.y || q.y > scene.y + scene.h)
      return null
    let best: { part: PartId; d: number } | null = null
    for (const { part, box: r } of st().tags) {
      const dx = Math.max(r.x - q.x, 0, q.x - r.x - r.w)
      const dy = Math.max(r.y - q.y, 0, q.y - r.y - r.h)
      const d = Math.hypot(dx, dy)
      if (d <= REACH * shop.at().view.dp && (!best || d < best.d)) best = { part, d }
    }
    return best?.part ?? null
  }
  /** What a stroke of the pen goes over the most of. */
  function along(from: Point, to: Point): PartId | null {
    const count = new Map<PartId, number>()
    const N = 24
    const boxes = [...sh().chips, ...sh().fixed, ...st().tags].map((c) => ({
      part: c.part,
      r: c.box,
    }))
    for (let i = 0; i <= N; i++) {
      const [x, y] = [from.x + ((to.x - from.x) * i) / N, from.y + ((to.y - from.y) * i) / N]
      for (const { part, r } of boxes)
        if (x > r.x - 5 && x < r.x + r.w + 5 && y > r.y - 7 && y < r.y + r.h + 7)
          count.set(part, (count.get(part) ?? 0) + 1)
    }
    let best: PartId | null = null
    for (const [part, n] of count) if (n > (best ? (count.get(best) ?? 0) : 0)) best = part
    return best
  }
  const finger: Finger = {
    down(q) {
      if (!bill) return
      drag = { from: q, to: q, far: false, on: extra(under(q)) }
      stale = true
    },
    move(q) {
      const d = drag
      if (!d) return
      if (!d.far) shop.play('lift')
      const now = extra(along(d.from, q))
      if (now && now !== d.on) shop.play('hover')
      Object.assign(d, { to: q, far: true, on: now })
      stale = true
    },
    up(q, far) {
      const d = drag
      drag = null
      stale = true
      if (!d) return
      press(far ? along(d.from, q) : under(q))
    },
    cancel() {
      drag = null
      stale = true
    },
  }

  // ── the keyboard and the screen reader (FP-41) ──
  const keys = Array.from({ length: PARTS }, (_, i) =>
    stage.key('', () => {
      const part = bill ? partsOf(bill)[i] : undefined
      if (part && shop.live()) cross(part)
    }),
  )
  function nameKeys(): void {
    if (!bill) return
    const r = bill
    const parts = partsOf(r)
    keys.forEach((key, i) => {
      const part = parts[i]
      key.node.hidden = part === undefined
      if (part) key.name(NAME.button(r, part, w().off))
    })
  }
  function placeKeys(): void {
    const { chips } = sh()
    partsOf(b()).forEach((part, i) => {
      const t = chips.find((c) => c.part === part)?.take
      if (t) keys[i]?.at(t.x, t.y, t.w, t.h)
    })
  }

  // ── the result (§3) ──
  function steps(s: Show): Step[] {
    const out: Step[] = []
    const add = (at: number, lasts: number, set: (t: number) => void, sound?: () => void): void => {
      out.push({
        at,
        for: lasts,
        show: (k) => {
          set(k)
          stale = true
        },
        ...(sound ? { sound } : {}),
      })
    }
    const { it } = s
    add(
      0.05,
      0.75,
      (k) => (s.fall = Math.max(s.fall, k)),
      () => {
        shop.play('flap')
      },
    )
    let t = 0.8
    if (it.houses.length) {
      add(
        t,
        0.7,
        (k) => {
          s.turn = Math.max(1e-3, k)
          people()
        },
        () => {
          shop.play('slide')
        },
      )
      t += 0.95
      it.houses.forEach((_, i) => {
        add(
          t,
          0.6,
          (k) => (s.less = Math.max(s.less, i + k)),
          () => {
            shop.play('stone', it.houses[0]?.less === it.houses[1]?.less ? 4 : 2 + 3 * i)
          },
        )
        t += 0.75
      })
    } else {
      add(
        t - 0.25,
        0.35,
        (k) => (s.up = k),
        () => {
          shop.play('slide')
        },
      )
      t += 0.25
      const n = it.steps.length
      const each = clamp(2.6 / Math.max(1, n), 0.2, 0.5)
      it.steps.forEach((q, i) => {
        // The multiplier of the whole bill changes everything at once, so it takes its time.
        const lasts = q.place === 'whole' ? 0.8 : each
        add(
          t,
          lasts,
          (k) => (s.at = Math.max(s.at, i + k)),
          () => {
            shop.play(q.place === 'whole' ? 'fill' : 'tick')
          },
        )
        t += lasts
      })
      t += 0.2
    }
    add(
      t,
      0.45,
      (k) => {
        const first = s.met === 0
        s.met = Math.max(1e-3, k)
        if (first) people()
      },
      () => {
        shop.play(it.right ? 'bell' : 'thump')
      },
    )
    t += 0.45
    if (it.right && !it.houses.length) {
      add(
        t,
        0.8,
        (k) => (s.mend = k),
        () => {
          shop.play('shine')
        },
      )
      t += 0.25
    }
    add(
      t,
      0.5,
      (k) => (s.why = Math.max(1e-3, k)),
      () => {
        shop.play('write')
      },
    )
    return out
  }

  return {
    begin(next, kept) {
      bill = next
      work = restore(next, kept)
      drag = null
      show = null
      struck = new Map(work.off.map((q) => [q, 1]))
      plan = place = page1 = null
      stale = true
      nameKeys()
    },
    work: () => work,
    ready: () => bill !== null && work !== null && ready(bill, work),
    opening: () => secondOf(b()),
    goal: () => goalOf(b()),
    told: () => told(b()),
    submit(): Judged {
      const [r, set] = [b(), w()]
      drag = null
      struck = new Map(set.off.map((q) => [q, 1]))
      const it = outcomeOf(r, set.off)
      show = { it, fall: 0, up: 0, at: 0, met: 0, why: 0, mend: 0, turn: 0, less: 0 }
      return { right: it.right, line: lineFor(r, set), steps: steps(show), told: cameTo(r, set) }
    },
    again: () => (bill && work ? again(bill, work) : null),
    finger,
    layout() {
      drag = null
      plan = place = page1 = null
      if (!bill) return
      people()
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!bill || !work) return false
      let going = false
      for (const part of partsOf(bill)) {
        const aim = off(part) ? 1 : 0
        const was = struck.get(part) ?? 0
        const next =
          shop.calm || Math.abs(aim - was) < 0.01 ? aim : near(was, aim, dt, aim ? 11 : 16)
        if (next === was) continue
        struck.set(part, next)
        going = true
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      if (!bill || !work || !isFirstEver(bill) || drag || work.off.length) return null
      const [part] = answerOf(bill)
      const c = sh().chips.find((q) => q.part === part)?.box
      if (!c) return null
      const to = { x: c.x + c.w / 2, y: c.y + c.h * 0.8 }
      return [{ x: to.x - 34, y: to.y + 44 }, to]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const FINE_PRINT: Kind<Bill> = {
  ...TOWN,
  name: 'Fine Print',
  keeper: ['cesar', 'Cesar'],
  place: planOf,
  opening: SECOND.one,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pages.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room,
  make,
}
