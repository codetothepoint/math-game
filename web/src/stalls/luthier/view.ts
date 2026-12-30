// The Luthier up close (specs/stalls/w09-luthier.md): a slot in a guitar's neck with a pearl diamond in it, a rack of pieces that go
// in after it, a lens that looks at the end of it; and at level 5 the whole string, and jumps along it. What a finger and a key do
// is here; what is drawn is slot.ts and string.ts.
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import { card, lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { goalOf, judge, paper, reachOf } from './fit.ts'
import { CM, worth, type Length } from './lengths.ts'
import { art } from './lessons.ts'
import { sheet } from './line.ts'
import { drawList } from './list.ts'
import { FINGER, laidOut, planOf, type Laid, type Plan, type SlotPlan, type Where } from './plan.ts'
import { PICTURES } from './real.ts'
import { ROUNDS, widthOf, type LuthierRound, type TrayRound } from './rounds.ts'
import {
  clamp,
  LAYERS,
  SIGNED,
  pieceHome,
  squareHome,
  type Bounce,
  type Held,
  type Layer,
  type Scene,
  type Show,
  type Spot,
  type What,
} from './scene.ts'
import { drawSlot } from './slot.ts'
import { stepsOf } from './steps.ts'
import { drawFrets } from './string.ts'
import { cameTo, goalLine, LESSONS, lineFor, NAME, OPENING, REAL, secondOf, told } from './words.ts'
import {
  again,
  fresh,
  hasCant,
  place,
  ready,
  restore,
  sayCant,
  takeOut,
  tap,
  turn,
  turnsIn,
  type Work,
} from './work.ts'

/** Seven pieces or cards at most, and four squares. */
const [PIECES, SQUARES] = [7, 4]
/** How far over the finger what is held is, in dp, so that the finger doesn't hide it. */
const LIFT = 34
const wide1 = (r: Rect): Rect => {
  const [w, h] = [Math.max(r.w, FINGER + 2), Math.max(r.h, FINGER + 2)]
  return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h }
}
const away = (r: Rect, q: Point): number =>
  Math.hypot(Math.max(r.x - q.x, 0, q.x - r.x - r.w), Math.max(r.y - q.y, 0, q.y - r.y - r.h))

function make(shop: Shop): ShopGame<LuthierRound> {
  const { stage } = shop
  const layers = new Map(LAYERS.map((name) => [name, stage.group()]))
  const drawn = new Map<Layer, string>()
  function paint(layer: Layer, html: string): void {
    const g = layers.get(layer)
    if (!g || drawn.get(layer) === html) return
    drawn.set(layer, html)
    g.innerHTML = html
  }

  let round: LuthierRound | null = null
  let work: Work | null = null
  let held: Held | null = null
  let show: Show | null = null
  let laid: Laid | null = null
  const pieces: Spot[] = Array.from({ length: PIECES }, () => ({ x: 0, y: 0, turn: 0 }))
  const squares: Spot[] = Array.from({ length: SQUARES }, () => ({ x: 0, y: 0, turn: 0 }))
  let bounce: Bounce | null = null
  let stale = true
  let clock = 0

  const r = (): LuthierRound => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  const its = (): Laid =>
    (laid ??= laidOut(shop.at().view, shop.at().shape, r(), shop.tool.open() && !show))
  const p = (): Plan => its().plan
  const at = (): Where => its().where
  const many = (): number => {
    const it = r()
    return it.kind === 'frets' ? it.cards.length : it.rack.length
  }
  /** What there is while something is held: it is out of the slot as long as it is in the air. */
  function now(): Work {
    const h = held
    if (!h?.moved || h.what === 'cant') return w()
    if (h.what === 'piece') return takeOut(w(), h.i)
    const it = w()
    return it.kind === 'tray' && it.square === h.i ? { ...it, square: null } : it
  }

  const bench = () => ({ round: r(), where: at() })
  function snap(): void {
    for (let i = 0; i < PIECES; i++) {
      const home = pieceHome(bench(), i, w())
      Object.assign(pieces[i] ?? {}, { x: home.x, y: home.y })
    }
    for (let i = 0; i < SQUARES; i++) Object.assign(squares[i] ?? {}, squareHome(bench(), i, w()))
  }

  // ── the paper ──
  function drawPaper(): void {
    const it = r()
    const set = now()
    const s = show
    const end = s?.end ?? null
    const known = s ? s.why : 0
    const cant = set.kind === 'slot' && set.cant
    const at1 = p().paper
    const gone = end?.right === true && known > 0
    const came = end?.came ?? null
    paint(
      'paper',
      card(at1) +
        sheet(at1, {
          marks: gone && end ? end.marks : paper(it, set),
          next: it.kind !== 'frets' && set.placed.length === 0,
          goal: String(goalOf(it)),
          why: known,
          right: end?.right ?? false,
          came: came && !end?.right ? { text: came.text, about: !came.exact } : null,
          cameMarks: end?.kind === 'slot' && !end.right ? end.cameMarks : null,
          rooted: end?.kind === 'slot' && !end.right && reachOf(it, set).r !== 0 && !cant,
          added: end?.kind === 'frets' && known > 0 ? end.added : null,
          never: cant && !(end && !end.right && known > 0.5),
        }),
    )
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    const a = at()
    const scene: Scene = {
      round,
      work,
      now: now(),
      where: a,
      whole: p().whole,
      held,
      show,
      bounce,
      pieces,
      squares,
      calm: shop.calm,
      clock,
      paint,
    }
    if (a.kind === 'reads') drawList(scene, a)
    else if (a.kind === 'frets') {
      for (const layer of ['pearl', 'flags'] as const) paint(layer, '')
      drawFrets(scene, a)
    } else drawSlot(scene, a)
    drawPaper()
  }

  // ── what the player does ──
  function change(next: Work): void {
    work = next
    stale = true
    nameKeys()
    placeKeys()
    shop.changed()
  }
  const wood = (i: number): void => {
    const it = r()
    // Longer pieces knock lower: they are all wood, and each has many versions.
    if (it.kind === 'frets') shop.play('card')
    else shop.play((it.rack[i]?.a ?? 0) > 2 * CM ? 'clack' : 'blocks')
  }
  /** `hops`: it was tapped, so it leaves its place and comes back, but for reduce motion. */
  function goesBack(what: What, i: number, hops: boolean): void {
    shop.play('back')
    stage.say(r().kind === 'frets' ? NAME.full : NAME.tooLong)
    bounce = { what, i, t: 0, hops: hops && !shop.calm }
    stale = true
  }
  /** LU-43: beside an open tool there may be nothing to put it into. Then that goes first. */
  function makeRoom(): void {
    if (at().kind === 'reads') shop.tool.close()
  }
  function tapPiece(i: number): void {
    makeRoom()
    const before = w()
    const next = tap(r(), before, i)
    if (next === before) {
      // Every jump is picked, or it has no room.
      goesBack('piece', i, true)
      return
    }
    if (next.placed.includes(i)) wood(i)
    else shop.play('back')
    change(next)
  }
  function tapSquare(i: number): void {
    makeRoom()
    const before = w()
    const next = turn(r(), before, i)
    if (next === before) {
      goesBack('square', i, true)
      return
    }
    shop.play(next.kind === 'tray' && next.square === i ? 'coin' : 'back')
    change(next)
  }
  function tapCant(): void {
    shop.play('button')
    change(sayCant(r(), w()))
  }
  /** What a finger takes at a point: the nearest thing whose own place, as big as a finger, is under it. */
  function under(q: Point): { what: Held['what']; i: number } | null {
    const a = at()
    const it = r()
    const set = w()
    let best: { what: Held['what']; i: number; d: number } | null = null
    const look = (what: Held['what'], i: number, b: Rect, own: Rect, more = 0): void => {
      if (away(b, q) > 0) return
      // Of two that share a place, the one whose own wood is nearer; and of those, the shorter one.
      const d = away(own, q) + Math.abs(q.x - own.x - own.w / 2) * 0.02 + more
      if (!best || d < best.d) best = { what, i, d }
    }
    for (let i = 0; i < many(); i++) {
      const home = pieceHome(bench(), i, set)
      const cell = a.kind === 'slot' ? a.cells[i]?.whole : undefined
      const free = !set.placed.includes(i)
      look('piece', i, wide1(free && cell ? cell : home), home)
      // The plate with its length is over it.
      if (!free && a.kind === 'slot' && home.w < FINGER)
        look('piece', i, { ...wide1(home), y: a.flags - 34, h: a.ph + 44 }, home, 6)
    }
    if (it.kind === 'tray' && a.kind === 'slot' && a.tray)
      it.squares.forEach((sq, i) => {
        const cell = a.tray?.cells[i]
        if (set.kind === 'tray' && set.square === i) {
          const wide = worth(widthOf(sq)) * a.u
          const box = { x: a.x0, y: a.band.y, w: wide, h: a.ruler - a.band.y }
          look('square', i, wide1(box), box, 1)
        } else if (cell) look('square', i, wide1(cell.whole), cell.whole)
      })
    if (a.kind === 'slot' && a.cant) look('cant', 0, wide1(a.cant), a.cant)
    return best
  }
  /** LU-03: whether what is held would go in if it were let go here: with the finger anywhere over the guitar, never over the rack. */
  function overNeck(h: Held): boolean {
    const a = at()
    if (a.kind === 'reads') return false
    const { neck, rack } = a
    return h.at.y < Math.min(neck.y + neck.h + 6, rack.y) && h.at.y > neck.y - 40
  }
  function follow(h: Held): void {
    if (h.what === 'cant') return
    const { dp } = shop.at().view
    const spot = (h.what === 'piece' ? pieces : squares)[h.i]
    if (!spot) return
    const { whole } = p()
    const a = at()
    if (a.kind === 'reads') return
    const [ww, hh] =
      h.what === 'square'
        ? [0, 0]
        : a.kind === 'frets'
          ? [a.w, a.h]
          : [worth((r() as { rack: readonly Length[] }).rack[h.i] ?? { a: 0, r: 0 }) * a.u, a.ph]
    const lift = h.moved ? LIFT * dp : 0
    spot.x = clamp(
      h.at.x + h.dx,
      whole.x + 4 - (h.what === 'square' ? -10 : 0),
      whole.x + whole.w - ww - 4,
    )
    spot.y = clamp(h.at.y + h.dy - lift, whole.y + 6, whole.y + whole.h - hh - 4)
    if (h.what === 'square') {
      const { neck } = a
      // It turns as it comes over the slot.
      spot.turn =
        a.kind === 'slot' && turnsIn(r(), now(), h.i) && spot.y < neck.y + neck.h && spot.x < a.x1
          ? 0.45
          : 0
    }
  }
  function middleOf(i: number): { dx: number; dy: number } {
    const { w: long, h: high } = pieceHome(bench(), i, w())
    return { dx: -long / 2, dy: -high / 2 }
  }
  const finger: Finger = {
    down(q) {
      if (!round) return
      const it = under(q)
      if (!it) return
      const spot = it.what === 'piece' ? pieces[it.i] : it.what === 'square' ? squares[it.i] : null
      const a = at()
      // What is shorter than a finger is taken by its middle, and a diamond as well.
      let [dx, dy] = spot ? [spot.x - q.x, spot.y - q.y] : [0, 0]
      if (it.what === 'piece' && a.kind === 'slot') {
        const long = pieceHome(bench(), it.i, w()).w
        dx = clamp(dx, -long, 0)
        dy = -a.ph / 2
      } else if (it.what === 'piece' && a.kind === 'frets') {
        dy = -a.h / 2
      } else if (it.what === 'square') [dx, dy] = [0, 0]
      held = { ...it, dx, dy, at: q, moved: false }
      shop.play('lift')
      shop.begun()
      stale = true
    },
    move(q) {
      let h = held
      if (!h) return
      h.at = q
      if (at().kind === 'reads') {
        makeRoom()
        // It is another size now, and is held by its middle.
        held = h = h.what === 'piece' ? { ...h, ...middleOf(h.i) } : { ...h, dx: 0, dy: 0 }
      }
      if (!h.moved && h.what !== 'cant') shop.play('hover')
      h.moved = true
      if (h.what !== 'cant') follow(h)
      stale = true
    },
    up(q, far) {
      const h = held
      if (!h) return
      h.at = q
      const over = overNeck(h)
      const set = now()
      const same = w()
      held = null
      stale = true
      if (h.what === 'cant') {
        const a = at()
        if (a.kind === 'slot' && a.cant && away(wide1(a.cant), q) <= 0) tapCant()
        return
      }
      if (!far) {
        if (h.what === 'piece') tapPiece(h.i)
        else tapSquare(h.i)
        return
      }
      if (h.what === 'piece') {
        if (!over) {
          shop.play('back')
          if (set !== same) change(set)
          return
        }
        const next = place(r(), set, h.i)
        if (next === set) {
          goesBack('piece', h.i, false)
          return
        }
        wood(h.i)
        change(next)
        return
      }
      if (over && (at().kind === 'frets' || turnsIn(r(), set, h.i))) {
        shop.play('coin')
        change(turn(r(), set, h.i))
        return
      }
      if (over) {
        goesBack('square', h.i, false)
        return
      }
      shop.play('back')
      if (set !== same) change(set)
    },
    cancel() {
      held = null
      stale = true
    },
  }

  // ── the keyboard and the screen reader (LU-41) ──
  const squareKeys: readonly Key[] = Array.from({ length: SQUARES }, (_, i) =>
    stage.key('', () => {
      if (shop.live()) tapSquare(i)
    }),
  )
  const pieceKeys: readonly Key[] = Array.from({ length: PIECES }, (_, i) =>
    stage.key('', () => {
      if (shop.live()) tapPiece(i)
    }),
  )
  const cantKey = stage.key(NAME.cant, () => {
    if (shop.live()) tapCant()
  })
  function nameKeys(): void {
    if (!round || !work) return
    const it = round
    const set = work
    pieceKeys.forEach((key, i) => {
      key.node.hidden = i >= many()
      if (i >= many()) return
      key.name(it.kind === 'frets' ? NAME.card(it, set, i) : NAME.piece(it, set, i))
      key.pressed(set.placed.includes(i))
    })
    squareKeys.forEach((key, i) => {
      const there = it.kind === 'tray' && i < it.squares.length
      key.node.hidden = !there
      if (!there) return
      key.name(NAME.square(it, set, i))
      key.pressed(set.kind === 'tray' && set.square === i)
    })
    cantKey.node.hidden = !hasCant(it)
    cantKey.pressed(set.kind === 'slot' && set.cant)
  }
  function placeKeys(): void {
    if (!round) return
    const a = at()
    const set = w()
    for (let i = 0; i < many(); i++) {
      const home = pieceHome(bench(), i, set)
      const cell = a.kind === 'slot' && !set.placed.includes(i) ? a.cells[i]?.whole : home
      const b = cell ?? home
      pieceKeys[i]?.at(b.x, b.y, b.w, b.h)
    }
    if (round.kind === 'tray' && a.kind === 'slot') placeSquares(round, a, set)
    if (a.kind === 'slot' && a.cant) cantKey.at(a.cant.x, a.cant.y, a.cant.w, a.cant.h)
  }
  function placeSquares(it: TrayRound, a: SlotPlan, set: Work): void {
    it.squares.forEach((q, i) => {
      const cell = a.tray?.cells[i]?.whole
      if (set.kind === 'tray' && set.square === i)
        squareKeys[i]?.at(a.x0, a.y - a.ph / 2, worth(widthOf(q)) * a.u, a.ph)
      else if (cell) squareKeys[i]?.at(cell.x, cell.y, cell.w, cell.h)
    })
  }

  return {
    begin(next, kept) {
      round = next
      work = kept ? restore(next, kept) : fresh(next)
      held = null
      show = null
      bounce = null
      const seen = laid !== null
      laid = null
      stale = true
      nameKeys()
      if (seen) {
        at()
        snap()
        placeKeys()
      }
    },
    work: () => work,
    ready: () => ready(r(), w()),
    opening: () => secondOf(r()),
    goal: () => goalLine(r()),
    told: () => told(r()),
    submit(): Judged {
      const it = r()
      const set = w()
      held = null
      bounce = null
      snap()
      const end = judge(it, set)
      const s: Show = { end, cover: 0, lens: 0, zoom: 0, told: 0, why: 0, roots: 0, made: 0 }
      show = s
      const steps = stepsOf(shop, it, s, () => (stale = true))
      return { right: end.right, line: lineFor(it, set), steps, told: cameTo(it, set) }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    makeWay() {
      if (!round || show) return
      laid = null
      placeKeys()
      stale = true
    },
    room: () => (round ? its().room : null),
    layout() {
      held = null
      laid = null
      if (!round) return
      at()
      snap()
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round || !work || !laid) return false
      let going = false
      const set = now()
      const glide = (spot: Spot, key: 'x' | 'y' | 'turn', to: number): void => {
        const next = shop.calm
          ? to
          : Math.abs(to - spot[key]) < 0.005
            ? to
            : near(spot[key], to, dt, 14)
        going ||= next !== spot[key]
        spot[key] = next
      }
      for (let i = 0; i < many(); i++) {
        const spot = pieces[i]
        if (!spot || (held?.what === 'piece' && held.i === i && held.moved)) continue
        const home = pieceHome(bench(), i, set)
        glide(spot, 'x', home.x)
        glide(spot, 'y', home.y)
      }
      if (round.kind === 'tray')
        for (let i = 0; i < round.squares.length; i++) {
          const spot = squares[i]
          if (!spot || (held?.what === 'square' && held.i === i && held.moved)) continue
          const home = squareHome(bench(), i, set)
          glide(spot, 'x', home.x)
          glide(spot, 'y', home.y)
          glide(spot, 'turn', home.turn)
        }
      if (bounce) {
        bounce.t += dt
        going = true
        if (bounce.t >= SIGNED) bounce = null
      }
      if (show && show.end.kind === 'frets' && show.why < 1) {
        clock += dt
        stale = true
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      const it = round
      if (it?.id !== ROUNDS.fixed[1] || held || !work || work.placed.length) return null
      const a = at()
      if (a.kind !== 'slot' || it.kind !== 'slot') return null
      // The piece that takes the root away.
      const i = it.rack.findIndex((q) => q.r < 0)
      const cell = a.cells[i]?.piece
      if (!cell) return null
      return [
        { x: cell.x + cell.w / 2, y: cell.y + cell.h * 0.6 },
        {
          x: a.x0 + (worth(it.pearl) + worth(it.rack[i] ?? it.pearl) / 2) * a.u,
          y: a.y + a.ph * 0.2,
        },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}
const room = (at: Layout): string => wall(at, '#ecdfcb', '#dcc9ae')

export const LUTHIER: Kind<LuthierRound> = {
  ...TOWN,
  name: 'Luthier',
  keeper: ['marie', 'Marie'],
  place: planOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pictures.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room,
  make,
}
