// The Glass Studio up close (specs/stalls/w09-glass-studio.md): draw how a hot piece of glass cools, and see whether it comes out
// whole and in time.
import { ease, lerp, near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import { lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { put, wide } from '../shop/pen.ts'
import { paper, planArt, readout, ruleCard } from './draw.ts'
import { graphOf, type Graph } from './graph.ts'
import { art } from './lessons.ts'
import { glass, PAINTS, sparkles, type Paint } from './pieces.ts'
import { pillsOf, strayOf, type Pill } from './pills.ts'
import { planOf, type Plan as Frame } from './plan.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS } from './rounds.ts'
import {
  isRight,
  judge,
  lastOf,
  moved,
  NOTCH,
  STEP,
  type Plan,
  type Round,
  type Spot,
  type Verdict,
} from './rules.ts'
import { heatNow, hopOf, hourNow, runOf, still, type Show } from './run.ts'
import {
  kilnArt,
  plaque,
  room as roomArt,
  shelfArt,
  slotAt,
  SLOTS,
  standAt,
  studioOf,
  type Done,
  type Studio,
} from './studio.ts'
import { again, fresh, restore, type Work } from './work.ts'
import {
  BUTTON,
  cameTo,
  goalOf,
  LESSONS,
  lineOf,
  NAME,
  OPENING,
  openingOf,
  REAL,
  told,
} from './words.ts'

/** As near to a dot as this a finger takes it, in dp: the nearest, where it is near two. */
const TAKE = 60
const KEEPER = ['griffith', 'Griffith'] as const
const NAMED = 12

/** Only the narrowest of the lowest windows has no room for the studio at all (GL-40). */
const seen = (studio: Rect): boolean => studio.w > 40
function room(at: Layout): string {
  const { studio } = planOf(at.view, at.shape)
  return wall(at, '#dfeae4', '#c6d6d0') + (seen(studio) ? roomArt(studioOf(studio)) : '')
}

function make(shop: Shop): ShopGame<Round> {
  const { stage } = shop
  const G = (): SVGGElement => stage.group()
  const on = { kiln: G(), shelf: G(), paper: G(), rule: G(), plan: G(), fly: G(), read: G() }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let round: Round | null = null
  let work: Work | null = null
  let verdict: Verdict | null = null
  let show: Show | null = null
  /** GL-08: what has come out whole since the player came in. */
  const shelf: Done[] = []
  let shelved = false
  /** How the keeper takes it, once all of it has been shown. */
  let mood: 'calm' | 'glad' | 'sigh' = 'calm'
  let paints: readonly Paint[] = []
  let held: {
    readonly i: number
    readonly dx: number
    readonly dy: number
    moved: boolean
  } | null = null
  /** How far the glass has come out of the blowpipe. */
  let grown = 1
  /** GL-05: the very first plan that anyone sees, until it is touched. */
  let first = false
  let firstTo: Spot | null = null
  let pills: readonly Pill[] = []
  let stale = true

  const r = (): Round => {
    if (!round) throw new Error('no round')
    return round
  }
  const plan = (): Plan => (work ?? fresh(r())).plan
  let frame1: Frame | null = null
  let studio1: Studio | null = null
  let graph1: Graph | null = null
  const frame = (): Frame => (frame1 ??= planOf(shop.at().view, shop.at().shape))
  const studio = (): Studio => (studio1 ??= studioOf(frame().studio))
  const graph = (): Graph => (graph1 ??= graphOf(frame().graph, frame().notch, r()))
  /** GL-23: at level 5 the curve is seen only once the glass has gone down it. */
  const curved = (): number => {
    const { gas, end } = r()
    if (!gas) return 0
    if (!gas.ruled) return end
    if (!show || show.now === null) return 0
    // After a miss before the gas went off it stays as it was: nobody knows yet.
    return show.now > lastOf(plan()).h ? show.now : 0
  }

  // ── the pills ──
  const HAND = { w: 43, h: 58 } as const
  const handAt = (s: Spot, to: Spot): readonly Rect[] => {
    const g = graph()
    return [0, 0.25, 0.5, 0.75, 1].map((k) => ({
      x: lerp(g.x(s.h), g.x(to.h), k) - 21,
      y: lerp(g.y(s.t), g.y(to.t), k) - 5,
      ...HAND,
    }))
  }
  function replan(): void {
    stale = true
    const [g, now] = [graph(), plan()]
    const curve = curved() > 0
    const all = now.map((_, i) => i)
    const rates =
      show && verdict?.kind === 'cracked' && show.bad !== null
        ? [verdict.at]
        : show && (show.stamp > 0 || show.late > 0)
          ? all
          : []
    const [s] = now
    if (!first || !s || show) {
      pills = pillsOf(g, r(), now, { rates, curve })
      return
    }
    // Of the ways the hand could go, the one that leaves the pills nearest to their stretches.
    const ways: readonly Spot[] = [
      { h: s.h + 3, t: s.t },
      { h: s.h + 2, t: s.t },
    ]
    const tried = ways.map((to) => {
      const more = handAt(s, to)
      const set = pillsOf(g, r(), now, { more, curve })
      return { to, set, stray: strayOf(g, set, more) }
    })
    const best = tried.reduce((a, b) => (b.stray + 12 < a.stray ? b : a))
    firstTo = best.to
    pills = best.set
  }

  // ── drawing ──
  function keeper(): void {
    const { maker } = studio()
    shop.people(
      maker
        ? [
            {
              ...{ who: KEEPER[0], x: maker.x, y: maker.y, k: maker.k, mood },
              phi: mood === 'glad' ? 0 : -Math.PI / 4,
              ...(mood === 'glad' ? { wave: true } : {}),
            },
          ]
        : [],
    )
  }
  function drawKiln(): void {
    if (!seen(frame().studio)) {
      paint(on.kiln, '')
      return
    }
    const [now, s, v] = [r(), studio(), show]
    const hour = v ? hourNow(v) : 0
    const t = v ? heatNow(now, plan(), v) : 900
    const { maker, all } = s
    const pieces = now.pieces.map((piece, i) => ({
      piece,
      paint: paintOf(i),
      there: !v || hopOf(v, i, now.pieces.length) <= 0,
      breaks:
        verdict?.kind === 'alone' ||
        (verdict?.kind === 'cracked' && verdict.broke.some(({ who }) => who === i)),
    }))
    paint(
      on.kiln,
      kilnArt(s, {
        ...{ pieces, t, hour, next: (v?.cooled ?? 0) >= 1, grown },
        ...{ shake: v?.shake ?? 0, lines: v?.lines ?? 0, apart: v?.apart ?? 0, door: v?.door ?? 0 },
        // The burner is out once the gas is off, or when there is nothing left to keep warm.
        fire: now.gas ? hour < lastOf(plan()).h : !v || t > 100,
      }) +
        s.plaques.map(plaque).join('') +
        (maker ? plaque({ x: maker.x, y: all.y + all.h - 11, size: NAMED, words: KEEPER[1] }) : ''),
    )
  }
  const paintOf = (i: number): Paint => {
    const it = paints[i] ?? PAINTS[0]
    if (!it) throw new Error('no paint')
    return it
  }
  /** On their way from the kiln to the shelf, one after the other, and then the light on them. */
  function drawFly(): void {
    const [now, s, v] = [r(), studio(), show]
    const to = seen(s.all) ? s.shelf : null
    const n = now.pieces.length
    if (!v || !to) {
      paint(on.fly, '')
      return
    }
    let html = ''
    if (v.hop > 0 && v.hop < 1)
      now.pieces.forEach((piece, i) => {
        const h = hopOf(v, i, n)
        if (h <= 0) return
        const [a, b] = [
          standAt(s, now.pieces, i),
          slotAt(to, Math.min(shelf.length, SLOTS - n) + i),
        ]
        const k = ease(h)
        const [x, y] = [lerp(a.x, b.x, k), lerp(a.y, b.y, k) - Math.sin(Math.PI * h) * 34]
        const it = glass(piece, 100, paintOf(i), 3)
        html += put(x, y, lerp(a.k, to.k, k), it, Math.sin(Math.PI * 2 * h) * 9)
      })
    else if (v.shine > 0 && v.shine < 1)
      now.pieces.forEach((_, i) => {
        const b = slotAt(to, shelf.length - 1 - i)
        html += sparkles(b.x, b.y - 42 * to.k, 52 * to.k, v.shine)
      })
    paint(on.fly, html)
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    const [now, g, v] = [r(), graph(), show]
    drawKiln()
    paint(on.shelf, seen(frame().studio) ? shelfArt(studio(), shelf) : '')
    paint(
      on.paper,
      paper(
        g,
        now,
        now.pieces.map((_, i) => paintOf(i)),
      ),
    )
    paint(on.rule, ruleCard(g, now, plan()))
    paint(
      on.plan,
      planArt(
        g,
        now,
        plan(),
        {
          ...{ now: v && v.cooled <= 0 ? v.now : null, bad: v?.bad ?? null, fell: v?.fell ?? null },
          ...{ stamp: v?.stamp ?? 0, late: v?.late ?? 0, held: held?.i ?? null, live: !v },
          curve: curved(),
        },
        pills,
      ),
    )
    drawFly()
    const s = held ? plan()[held.i] : undefined
    paint(on.read, s && held?.moved ? readout(g, s, frame().whole, pills) : '')
  }

  // ── what the player does ──
  /** Puts a dot there, or as near as it goes. */
  function take(i: number, to: Spot): boolean {
    const was = plan()
    const next = moved(r(), was, i, to)
    if (next === was) return false
    work = { round: r().id, plan: next }
    shop.play('hover')
    replan()
    return true
  }
  const pulled = (q: Point): void => {
    const h = held
    if (!h) return
    const g = graph()
    if (take(h.i, { h: g.hourAt(q.x + h.dx), t: g.heatAt(q.y + h.dy) })) h.moved = true
    stale = true
  }
  /** The dot is let go where it is. */
  function drop(): void {
    const h = held
    held = null
    stale = true
    if (!h?.moved) return
    nameKeys()
    shop.play('peg')
    shop.changed()
  }
  const finger: Finger = {
    down(q) {
      if (!round || !shop.live()) return
      const g = graph()
      const [best] = plan()
        .map((s, i) => ({ i, dx: g.x(s.h) - q.x, dy: g.y(s.t) - q.y }))
        .toSorted((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
      if (!best || Math.hypot(best.dx, best.dy) > TAKE * shop.at().view.dp) return
      held = { ...best, moved: false }
      shop.play('lift')
      touched()
    },
    move: pulled,
    up(q) {
      // A pull shorter than the stage calls one still counts.
      pulled(q)
      drop()
    },
    cancel: drop,
  }
  function touched(): void {
    shop.begun()
    if (!first) return
    first = false
    replan()
  }

  // ── the keyboard and the screen reader (GL-41) ──
  const keys: readonly Key[] = [0, 1, 2].map((i) => {
    const key = stage.key('', () => undefined)
    key.node.addEventListener('keydown', (e) => {
      const by = (
        {
          ArrowLeft: [-STEP, 0],
          ArrowRight: [STEP, 0],
          ArrowUp: [0, NOTCH],
          ArrowDown: [0, -NOTCH],
        } as const
      )[e.key]
      const s = round ? plan()[i] : undefined
      if (!by || !s || !shop.live()) return
      e.preventDefault()
      touched()
      if (take(i, { h: s.h + by[0], t: s.t + by[1] })) {
        nameKeys()
        shop.changed()
      }
      shop.say(NAME.moved(plan(), i))
      stage.wake()
    })
    return key
  })
  function nameKeys(): void {
    if (!round || !frame1) return
    const [now, g] = [plan(), graph()]
    keys.forEach((key, i) => {
      const s = now[i]
      key.node.hidden = !s || show !== null
      if (!s) return
      key.name(NAME.dot(r(), now, i))
      const half = 24 * shop.at().view.dp
      key.at(g.x(s.h) - half, g.y(s.t) - half, 2 * half, 2 * half)
    })
  }

  /** Whether Again's button has no room for so many words. */
  const narrow = (words: string): boolean =>
    wide(words, 12) + 17 > frame().buttons.again.w / shop.at().view.dp

  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      verdict = null
      show = null
      held = null
      shelved = false
      mood = 'calm'
      grown = 0
      graph1 = null
      first = isFirstEver(next) && kept === null
      firstTo = null
      // The same piece has the same colors whenever its round comes back.
      const from = Math.floor(shop.looks()() * PAINTS.length)
      paints = next.pieces.flatMap((_, i) => PAINTS[(from + i) % PAINTS.length] ?? [])
      stale = true
    },
    work: () => work ?? fresh(r()),
    // Whatever the plan is, it can be tried.
    ready: () => true,
    opening: () => openingOf(r()),
    goal: () => [goalOf(r())],
    told: () => told(r(), plan()),
    called: () =>
      round
        ? {
            submit: show ? BUTTON.cooling : BUTTON.cool(round),
            next: BUTTON.next(round),
          }
        : {},
    submit(): Judged {
      const [now, tried] = [r(), plan()]
      held = null
      first = false
      const v = judge(now, tried)
      verdict = v
      const s = (show = still())
      const steps = runOf(now, tried, v, s, {
        changed: () => {
          stale = true
        },
        told: replan,
        shelved() {
          if (shelved) return
          shelved = true
          while (shelf.length + now.pieces.length > SLOTS) shelf.shift()
          now.pieces.forEach((piece, i) => shelf.push({ piece, paint: paintOf(i) }))
        },
        play: shop.play,
      })
      replan()
      nameKeys()
      const end = Math.max(...steps.map((q) => q.at + (q.for ?? 0)))
      const cracked = v.kind === 'cracked' || v.kind === 'alone'
      const right = isRight(now, tried)
      return {
        right,
        line: lineOf(now, tried, v),
        steps: [
          ...steps,
          {
            at: end,
            show: () => {
              mood = right ? 'glad' : cracked ? 'sigh' : 'calm'
              keeper()
            },
          },
        ],
        told: cameTo(now, tried, v),
        ...(cracked ? { again: BUTTON.melt[narrow(BUTTON.melt[0]) ? 1 : 0] } : {}),
      }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    layout() {
      held = null
      frame1 = studio1 = graph1 = null
      if (!round || !work) return
      keeper()
      nameKeys()
      replan()
      draw()
    },
    frame(dt) {
      if (!round || !work) return false
      if (grown < 1) {
        grown = shop.calm ? 1 : near(grown, 1, dt, 9)
        if (grown > 0.995) grown = 1
        stale = true
      }
      if (stale) draw()
      return grown < 1
    },
    hint() {
      const [s] = round ? plan() : []
      if (!round || !s || !first || !firstTo) return null
      const g = graph()
      return [
        { x: g.x(s.h), y: g.y(s.t) },
        { x: g.x(firstTo.h), y: g.y(firstTo.t) },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const GLASS_STUDIO: Kind<Round> = {
  ...TOWN,
  name: 'Glass Studio',
  keeper: KEEPER,
  place: planOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.title,
    panels: REAL.panels.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.foot],
  },
  room,
  make,
}
