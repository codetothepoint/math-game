// What comes of the beds a player dug (specs/stalls/w04-garden-plots.md §3, GP-10, GP-16, GP-17, GP-19): the seedlings jump into
// them, whoever finds a hole empty comes up in it, whoever finds none sits down, and then the bed is counted row by row.
import { box, word } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, sign } from '../shop/look.ts'
import { bee } from './critters.ts'
import { bedBox, holeAt, holesIn, plot, strings, strip, tag, type Grid } from './garden.ts'
import type { Plan } from './plan.ts'
import { at, crowd, standIn, waiting } from './plants.ts'
import { holes, over } from './rounds.ts'
import {
  board,
  card,
  cardsOn,
  clamp01,
  doneTick,
  drawn,
  fit,
  growing,
  math,
  molesIn,
  shelfBoard,
  smallBed,
  tick,
} from './scene.ts'
import { byFence, crossings, FLY, leaves, type T } from './crossing.ts'
import { BAD, counted, GOOD, reasonOf } from './reason.ts'
import { layers, score, troupe, type Given, type Showing } from './show.ts'
import { times } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)

export function showBeds(given: Given): Showing {
  const { garden: g, work, end, seed, plan } = given
  const t: T = {
    fill: [],
    after: [],
    tick: [],
    deal: [],
    open: 0,
    bees: 0,
    turn: 0,
    close: 0,
    rows: 0,
    lines: [],
    fence: 0,
    row: 0,
  }
  const about = reasonOf(g, work, end)
  const { shelf, first, bedOf, deals, heroes, heroBed, numberOf, toFence, written } = about
  const { seats, going, dealing, turning } = crossings(given, about, t)
  // Every plot in four layers, the strip in four, and then what comes over all of them.
  const [SOIL, STRIP, SHELF, MOVE, HERO, COUNTS, WHY, TOP] = [
    0, 12, 16, 17, 18, 20, 21, 22,
  ] as const
  const { put, all } = layers(given, 23)
  const movers = troupe(given, all[MOVE])

  // ── in time ──
  const { steps, step, sound } = score(given)
  let now = 0.05
  const hops = (from: number, lasts: number, n: number): void => {
    const many = Math.min(9, n)
    for (let k = 0; k < many; k++)
      sound(from + lasts * (leaves((k * n) / many, n) + FLY * 0.8), [k % 3 === 2 ? 'peg' : 'hop'])
  }
  /** Those that come up, or those that sit down. */
  const miss = (d: number, set: (k: number) => void): void => {
    const lasts = g.trays.length > 1 ? 0.75 : 0.95
    step(now, lasts, set, [d > 0 ? 'pop' : 'patter'])
    if (d > 1) sound(now + 0.22, ['pop'])
    sound(now + 0.5, [d > 0 ? 'hiccup' : 'thump'])
    now += lasts + 0.1
  }
  if (shelf)
    deals.forEach((b, j) => {
      const lasts = j === 0 ? 1.5 : 1.05
      step(now, lasts, (k) => (t.deal[j] = k), ['dig'])
      if (j === 0) hops(now, lasts, first)
      else sound(now + 0.25, ['hop'], ['patter'])
      now += lasts
      const d = over(first, b)
      if (d === 0) {
        step(now, 0.3, (k) => (t.tick[j] = k), ['peg'])
        now += 0.25
      } else miss(d, (k) => (t.after[0] = k))
    })
  else
    g.trays.forEach((n, i) => {
      const lasts = (0.85 + n * 0.042) * ([1, 0.78, 0.6][g.trays.length - 1] ?? 1)
      step(now, lasts, (k) => (t.fill[i] = k))
      hops(now, lasts, n)
      now += lasts
      const d = work.fence === i ? 0 : over(n, bedOf(i))
      if (d !== 0) miss(d, (k) => (t.after[i] = k))
      else if (
        g.trays.length > 1 &&
        !(i === 1 && (end.kind === 'turned' || end.kind === 'twice'))
      ) {
        step(now, 0.3, (k) => (t.tick[i] = k), ['peg'])
        now += 0.15
      }
    })
  if (end.kind === 'turned' || end.kind === 'twice') {
    step(now + 0.1, 1.1, (k) => (t.turn = k), ['creak'])
    sound(now + 1.15, ['thump'], ['wobble'])
    now += 1.4
  }
  if (end.right) {
    now += 0.1
    step(now, 0.7, (k) => (t.open = k), ['bloom', 4], ['bell'])
    step(now + 0.2, 2.6, (k) => (t.bees = k), ['dance'])
    now += 1.05
  } else now += 0.1
  step(now, 0.6, (k) => (t.close = k), ['slide'])
  now += 0.6
  if (end.kind !== 'all' && end.kind !== 'another') {
    const most = Math.max(...heroes.map((i) => heroBed(i).rows))
    step(now, most * 0.17, (k) => (t.rows = k * most))
    for (let r = 0; r < most; r++) sound(now + r * 0.17, ['stone', Math.min(9, r)])
    now += most * 0.17 + 0.1
  }
  written.forEach((_, i) => {
    const last = toFence !== null && i === written.length - 1
    if (last) {
      step(now, 0.6, (k) => (t.fence = k), ['slide'])
      step(now + 0.6, 0.7, (k) => (t.row = k), ['hop'], ['patter'])
      now += 1.35
    }
    step(now, 0.3, (k) => (t.lines[i] = k), ['write'])
    now += end.kind === 'all' ? 0.22 : 0.34
  })

  // ── drawing ──
  const val = (a: readonly number[], i: number): number => a[i] ?? 0
  const whyGrids = (q: Plan): Grid[] => counted(q.why.area, heroes.map(heroBed), q.off)
  /** The board shrinks to its lines, and leaves the rest of its place to those with nowhere to go. */
  function boardIn(q: Plan): { r: Rect; size: number; rest: Rect } {
    const { board: b } = q.why
    const most = Math.min(
      q.shape === 'wide' ? 52 : 46,
      (b.h - (end.kind === 'left' ? 104 : end.kind === 'another' ? 96 : 0)) /
        (written.length * 1.5 + 0.6),
    )
    const size = Math.min(most, ...written.map(([s]) => fit(s, b.w - 34, 999)))
    const h = size * (written.length * 1.42 + 0.7)
    const under = b.y + h + 16
    const y =
      end.kind === 'left' || end.kind === 'another' || q.shape === 'tall'
        ? b.y
        : b.y + Math.min(60, (b.h - h) * 0.3)
    return {
      r: { ...b, y, h },
      size,
      rest: { x: b.x, y: under, w: b.w, h: Math.max(20, b.y + b.h - under) },
    }
  }

  function drawShelf(q: Plan, seen: number): void {
    put(
      SHELF,
      [shelf, t.deal.length, ...t.tick, ...Object.values(q.shelf)],
      () => {
        if (!shelf) return ''
        const cards = cardsOn(q.shelf)
        const j = t.deal.length - 1
        return (
          shelfBoard(q.shelf) +
          work.shelf
            .map((b, i) => {
              const r = cards[i]
              return r
                ? card(r, b, 0, i === j, val(t.tick, i) >= 1) +
                    tick(r.x + r.w - 6, r.y + 6, 14 * Math.max(1, q.dp * 0.8), val(t.tick, i))
                : ''
            })
            .join('')
        )
      },
      seen,
    )
  }
  function drawStrip(q: Plan): void {
    const r = q.strip
    if (!r) {
      put(STRIP, [], () => '')
      return
    }
    if (shelf) {
      const { sign, row } = byFence(q, first)
      put(
        STRIP,
        [...Object.values(r), t.open],
        () =>
          strip(r) +
          smallBed(row) +
          growing(row, first, t.open) +
          math(sign, times({ rows: 1, cols: first })) +
          doneTick(q, sign),
      )
      return
    }
    // The tray that belongs here takes the place of whichever was here.
    const mine = toFence !== null && t.fence > 0
    if (mine) {
      for (const k of [1, 2, 3]) put(STRIP + k, [], () => '', 0)
      const { sign, row } = byFence(q, toFence)
      const from = boardIn(q).r
      const e = ease(t.fence)
      const s = {
        x: lerp(from.x, sign.x, e),
        y: lerp(from.y + from.h, sign.y, e),
        w: lerp(sign.w * 1.6, sign.w, e),
        h: lerp(sign.h * 1.6, sign.h, e),
      }
      put(
        STRIP,
        [e, t.row, ...Object.values(r)],
        () =>
          strip(r) +
          (t.fence >= 1
            ? smallBed(row) +
              holesIn(row, 1, toFence, (i) => i < Math.floor(t.row * toFence)) +
              growing(row, Math.floor(t.row * toFence))
            : '') +
          board(s, toFence, true),
      )
      return
    }
    put(STRIP, ['', ...Object.values(r)], () => strip(r))
    if (work.fence !== null)
      going(q, work.fence).still.forEach(([key, svg], k) => {
        if (k !== 2) put(STRIP + 1 + (k > 2 ? 2 : k), [key, ...Object.values(r)], svg)
      })
  }
  /** The bed the reason is about, on its way from its plot to where it is counted. */
  function drawHero(q: Plan): void {
    const z = ease(t.close)
    const grids = z > 0 ? whyGrids(q) : []
    const area = Object.values(q.why.area)
    for (const k of [0, 1]) {
      const [i, p] = [heroes[k], grids[k]]
      const from = i === undefined ? undefined : q.spots[i]?.plot
      if (i === undefined || !p || !from) {
        put(HERO + k, [], () => '', 0)
        continue
      }
      const b = heroBed(i)
      put(
        HERO + k,
        [t.open, ...area],
        () => {
          if (end.kind === 'another') return outline(p)
          const n = numberOf(i)
          return (
            bedBox(p, b.rows, b.cols) +
            holesIn(p, b.rows, b.cols, () => true) +
            growing(p, Math.min(n, holes(b)), t.open) +
            drawn(molesIn(p, n, b, 1, seed)) +
            strings(p, b, q.size, q.off)
          )
        },
        end.kind === 'another' ? z : 1,
      )
      // It is drawn where it ends, and moved there from its plot.
      const c = lerp(from.c, p.c, z) / p.c
      all[HERO + k]?.setAttribute(
        'transform',
        `translate(${f(lerp(from.x, p.x, z) - p.x * c)} ${f(lerp(from.y, p.y, z) - p.y * c)}) scale(${c.toFixed(4)})`,
      )
    }
    // How many so far, at the end of each row.
    put(COUNTS, [t.rows, ...area], () =>
      grids
        .map((p, k) => {
          let s = ''
          // GP-10: red is for a bed that is off, whatever else went wrong.
          const ink = holes(p) === numberOf(heroes[k] ?? 0) ? GOOD : BAD
          for (let r = 0; r < Math.min(p.rows, Math.ceil(t.rows)); r++) {
            const [, y] = holeAt(p, r, 0)
            const size = Math.min(q.size * 1.12, p.c * 0.72)
            const last = r === p.rows - 1
            s += at(
              p.x + p.cols * p.c + size * 1.15 + 6,
              y,
              clamp01(t.rows - r),
              tag(0, 0, String((r + 1) * p.cols), size, last ? ink : GIVEN),
            )
          }
          return k < heroes.length ? s : ''
        })
        .join(''),
    )
  }
  /** GP-19: the shape of the bed that isn't on the shelf. */
  const outline = (p: Grid): string => {
    const [w, h] = [p.cols * p.c, p.rows * p.c]
    const size = Math.min(h * 0.6, 62, w * 0.3)
    return (
      box(p.x, p.y, w, h, 8, {
        fill: 'rgba(164,106,62,.55)',
        ink: '#fff3da',
        w: 6,
        more: 'stroke-dasharray="16 13"',
      }) + word(p.x + w / 2, p.y + h / 2 + size * 0.36, size, '? × ?', '#fffdf4')
    )
  }
  function drawWhy(q: Plan): void {
    if (t.close <= 0) {
      put(WHY, [], () => '')
      return
    }
    const { r, size, rest } = boardIn(q)
    put(
      WHY,
      [...t.lines, t.close, ...Object.values(r)],
      () => {
        let s =
          box(r.x + 4, r.y + 6, r.w, r.h, 16, { fill: 'rgba(40,30,20,.24)', w: 0 }) +
          box(r.x, r.y, r.w, r.h, 16, { fill: '#fffaf0', ink: '#8a5426', w: 4.5 })
        written.forEach(([text, ink], i) => {
          const k = val(t.lines, i)
          if (k > 0)
            s += `<g opacity="${f(k)}">${sign(r.x + r.w / 2, r.y + size * (1.06 + i * 1.42), text, size, ink)}</g>`
        })
        if (end.kind === 'left') {
          const b = heroBed(end.hero)
          const many = numberOf(end.hero) - holes(b)
          const st = seats(rest, many)
          s += st.seats
            .map((o) => at(rest.x + o.x, rest.y + o.y, st.k, waiting(holes(b) + o.i)))
            .join('')
        }
        if (end.kind === 'another') {
          const st = standIn(first, rest.w, rest.h, seed + 77)
          s += `<g transform="translate(${f(rest.x)} ${f(rest.y)})">${crowd(st, 0, 'wow')}</g>`
        }
        return s
      },
      ease(t.close),
    )
  }
  function drawTop(q: Plan): void {
    const b = t.bees
    if (b <= 0) {
      put(TOP, [], () => '')
      return
    }
    const p = whyGrids(q)[0]
    put(TOP, [b], () =>
      !p
        ? ''
        : [0, 1, 2, 3]
            .map((k) => {
              // In from the side, round about, and down on a flower.
              const at0 = clamp01(b * 1.25 - k * 0.08)
              const e = ease(at0)
              const [fx, fy] = holeAt(
                p,
                p.rows > 1 ? 1 + (k % (p.rows - 1)) : 0,
                (k * 2 + 1 + (k >> 1)) % p.cols,
              )
              const wild = (1 - e) * 1.2
              const x =
                lerp(q.play.x + q.play.w + 60, fx + p.c * 0.1, e) +
                Math.sin(at0 * 17 + k) * 70 * wild
              const y =
                lerp(q.play.y + 40 + k * 60, fy - p.c * 0.55, e) +
                Math.cos(at0 * 21 + k * 2) * 46 * wild
              return at0 <= 0
                ? ''
                : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(-p.c / 56)} ${f(p.c / 56)})">${bee(at0 < 1 ? b * 160 : 0)}</g>`
            })
            .join(''),
    )
  }

  return {
    steps,
    draw() {
      const q = plan()
      const seen = 1 - ease(clamp01(t.close * 1.5))
      const its = shelf ? [dealing(q)] : g.trays.map((_, i) => going(q, i))
      const where = q.spots.flatMap((s) => Object.values(s.plot))
      q.spots.forEach((s, i) => {
        if (!shelf && work.fence === i) return
        const parts = its[i]?.still ?? []
        // The bed that has got up leaves its plot behind.
        const left = !shelf && i === 1 && t.turn > 0
        parts.forEach(([key, svg], k) => {
          put(
            SOIL + i * 4 + k,
            [...where, key, left],
            () =>
              left
                ? k > 0
                  ? ''
                  : plot(s.plot, i) +
                    board(s.block.sign, numberOf(1)) +
                    math(s.block.math, times(bedOf(1)))
                : (k > 0 ? '' : plot(s.plot, i)) + svg(),
            seen,
          )
        })
      })
      drawStrip(q)
      drawShelf(q, seen)
      movers(
        seen > 0
          ? [
              ...its.flatMap(({ move }, i) =>
                move.map((o) => ({ ...o, id: `${String(i)} ${o.id}` })),
              ),
              ...turning(q),
            ]
          : [],
      )
      all[MOVE]?.setAttribute('opacity', seen.toFixed(2))
      drawHero(q)
      drawWhy(q)
      drawTop(q)
    },
  }
}
