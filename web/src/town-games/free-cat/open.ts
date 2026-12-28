// Free the cat up close (specs/games/w04-port-ledger.md PG-301 to PG-307). The yard is seen from above, its crates a little from the
// front.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, path } from '../draw.ts'
import { cat, GINGER, stone } from '../harbor.ts'
import { makeSign } from '../signs.ts'
import { ease, lerp, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  again,
  another,
  cat as catAt,
  type Crate,
  crates,
  GAP,
  NEW,
  next,
  read,
  room,
  SIDE,
  slide,
  wayOut,
  write,
  type Yard,
} from './yard.ts'

const CELL = 104
const FENCE = 34
const YARD = SIDE * CELL + 2 * FENCE
/** How far past the fence the cat goes at least, in squares. It is always on past the edge of the window. */
const OUT = 4.2
const LOOKS = [
  { top: '#efc286', side: '#cf9550' },
  { top: '#5cbab2', side: '#2f8a82' },
  { top: '#ea8472', side: '#bf4a37' },
  { top: '#ffdc80', side: '#dda83a' },
] as const

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let yard: Yard = was ?? NEW
  /** What shows: while a freed cat walks off, the yard it was in. */
  let shown = yard.now
  let played = was !== null

  const stage = makeStage(box, host, {
    name: 'Free the cat',
    wide: [YARD + 330, YARD],
    tall: [YARD + 44, YARD + 130],
    layout(v) {
      ground.innerHTML = stone(v, v.top - 10, 360)
      if (v.tall) {
        back.at(FENCE, YARD + 36, 290, 78)
        other.at(YARD - FENCE - 290, YARD + 36, 290, 78)
      } else {
        back.at(YARD + 96, YARD - 230, 230, 82)
        other.at(YARD + 96, YARD - 116, 230, 82)
      }
      lay()
    },
  })
  const ground = stage.group()
  const gapY = FENCE + GAP * CELL
  const wood = { fill: '#c98d4c', w: 5 } as const
  stage.group(
    undefined,
    rect(FENCE - 10, FENCE - 10, YARD - 2 * FENCE + 20, YARD - 2 * FENCE + 20, 8, {
      fill: '#efdfb8',
      ink: '#b99a66',
      w: 4,
    }) +
      rect(YARD - FENCE, gapY + 8, 60, CELL - 16, 6, { fill: '#efdfb8', w: 0 }) +
      path(
        Array.from({ length: SIDE - 1 }, (_, i) => {
          const d = String(FENCE + (i + 1) * CELL)
          return `M${d} ${String(FENCE)}V${String(YARD - FENCE)}M${String(FENCE)} ${d}H${String(YARD - FENCE)}`
        }).join(''),
        { ink: '#dcc795', w: 4 },
      ) +
      // the way out
      path(`M${String(YARD - 20)} ${String(gapY + CELL / 2)}h34m-14 -14l14 14l-14 14`, {
        ink: '#b99a66',
        w: 8,
      }),
  )
  const bed = stage.group()
  const rail = (x: number, y: number, w: number, h: number): string => rect(x, y, w, h, 7, wood)
  const post = (x: number, y: number): string =>
    rect(x - 15, y - 15, 30, 30, 7, { fill: '#fbc84a', w: 5 })
  stage.group(
    undefined,
    rail(6, 6, YARD - 12, 16) +
      rail(6, YARD - 22, YARD - 12, 16) +
      rail(6, 6, 16, YARD - 12) +
      rail(YARD - 22, 6, 16, gapY - 6) +
      rail(YARD - 22, gapY + CELL, 16, YARD - gapY - CELL - 6) +
      [
        [14, 14],
        [YARD - 14, 14],
        [14, YARD - 14],
        [YARD - 14, YARD - 14],
        [YARD - 14, gapY],
        [YARD - 14, gapY + CELL],
      ]
        .map(([x, y]) => post(x ?? 0, y ?? 0))
        .join(''),
  )
  const walker = stage.group() // the cat, over the fence as it goes through
  const puss = stage.group(walker)

  interface Piece {
    crate: Crate
    readonly node: SVGGElement
    readonly key: ReturnType<typeof stage.key>
    /** Where it is drawn, in squares. */
    at: number
    /** Which way pressing its key moves it. */
    way: 1 | -1
    knock: number
  }
  let pieces: Piece[] = []
  const catKey = stage.key('', () => {
    host.play('meow')
    where()
  })
  let mood = ''
  function look(how: Parameters<typeof cat>[1]): void {
    if (mood === how) return
    mood = how
    puss.innerHTML = `<g transform="translate(0 40) scale(.72)">${cat(GINGER, how)}</g>`
  }
  const middle = (x: number, y: number): Point => ({
    x: FENCE + (x + 0.5) * CELL,
    y: FENCE + (y + 0.5) * CELL,
  })
  const put = (g: Element, x: number, y: number, more = ''): void => {
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) ${more}`)
  }

  function build(): void {
    const on = pieces.some((p) => p.key.node === stage.scope.root.activeElement)
    for (const p of pieces) p.key.node.remove()
    bed.innerHTML = ''
    const next = { 2: 0, 3: 1 }
    pieces = crates(shown).map((crate) => {
      const { top, side } = LOOKS[next[crate.long as 2 | 3]++ % LOOKS.length] ?? LOOKS[0]
      const [w, h] = crate.tall
        ? [CELL - 12, crate.long * CELL - 12]
        : [crate.long * CELL - 12, CELL - 12]
      const slats = Array.from({ length: crate.long - 1 }, (_, i) => {
        const d = String((i + 1) * CELL - 6)
        return crate.tall ? `M4 ${d}H${String(w - 4)}` : `M${d} 4V${String(h - 20)}`
      }).join('')
      const node = stage.group(
        bed,
        rect(0, 0, w, h, 12, { fill: side, w: 6 }) +
          rect(0, 0, w, h - 16, 12, { fill: top, w: 5 }) +
          path(slats, { w: 4, ink: '#6b4a2a' }) +
          path(
            crate.tall
              ? `M16 14V${String(h - 34)}M${String(w - 16)} 14V${String(h - 34)}`
              : `M14 16H${String(w - 14)}M14 ${String(h - 32)}H${String(w - 14)}`,
            { w: 4, ink: '#6b4a2a', more: 'opacity=".35"' },
          ),
      )
      const piece: Piece = {
        crate,
        node,
        key: stage.key('', () => {
          press(piece)
        }),
        at: crate.from,
        way: 1,
        knock: 0,
      }
      piece.key.node.addEventListener(
        'keydown',
        (e) => {
          const by = piece.crate.tall
            ? { ArrowUp: -1, ArrowDown: 1 }[e.key]
            : { ArrowLeft: -1, ArrowRight: 1 }[e.key]
          if (!by) {
            if (e.key.startsWith('Arrow')) e.preventDefault()
            return
          }
          e.preventDefault()
          if (!stage.reacting()) move(piece, piece.crate.from + by)
        },
        { signal: stage.scope.signal },
      )
      return piece
    })
    const [x, y] = catAt(shown)
    const at = middle(x, y)
    put(walker, at.x, at.y)
    catKey.at(at.x - CELL / 2, at.y - CELL / 2, CELL, CELL)
    catKey.name(`The cat. ${spot()}`)
    walker.setAttribute('visibility', 'visible')
    look('ok')
    lay()
    label()
    if (on) pieces[0]?.key.node.focus() // or a keyboard would be left on a crate that is gone
  }
  const corner = (c: Crate, at: number): Point => ({
    x: FENCE + 6 + (c.tall ? c.line : at) * CELL,
    y: FENCE + 6 + (c.tall ? at : c.line) * CELL,
  })
  function lay(): void {
    for (const { crate: c, key } of pieces) {
      const { x, y } = corner(c, c.from)
      key.at(x, y, c.tall ? CELL - 12 : c.long * CELL - 12, c.tall ? c.long * CELL - 12 : CELL - 12)
    }
  }
  function label(): void {
    for (const { crate: c, key } of pieces) {
      const [a, b] = room(yard.now, c)
      const [less, more] = c.tall ? ['up', 'down'] : ['left', 'right']
      const ways = [
        ...(a < c.from ? [`${less} ${String(c.from - a)}`] : []),
        ...(b > c.from ? [`${more} ${String(b - c.from)}`] : []),
      ]
      key.name(
        `Crate ${c.id}, ${c.tall ? `column ${String(c.line + 1)}, rows` : `row ${String(c.line + 1)}, columns`} ` +
          `${String(c.from + 1)} to ${String(c.from + c.long)}: ` +
          (ways.length ? `can go ${ways.join(' or ')}` : 'can’t move'),
      )
    }
  }
  const back = makeSign(stage, 'Start over', 'Start this yard over', () => {
    if (yard.now === again(yard).now) return void host.play('tick')
    yard = again(yard)
    host.write(write(yard))
    host.play('mix')
    renew()
    stage.say('The crates are back where they were.')
  })
  const other = makeSign(stage, 'New yard', 'Another yard', () => {
    yard = another(Math.random, yard)
    host.write(write(yard))
    host.play('mix')
    shown = yard.now
    build()
    where()
  })
  function spot(of = shown): string {
    const [x, y] = catAt(of)
    return `It is in row ${String(y + 1)}, column ${String(x + 1)}, and the way out is at the right end of row ${String(GAP + 1)}.`
  }
  function where(): void {
    stage.say(`The cat: ${spot().replace('It', 'it')}`)
  }
  /** The same crates, each on its way to where the rules have it. */
  function renew(): void {
    shown = yard.now
    const all = crates(shown)
    for (const p of pieces) p.crate = all.find((c) => c.id === p.crate.id) ?? p.crate
    lay()
    label()
    stage.wake()
  }

  // ── moves ──
  function knock(p: Piece): void {
    p.knock = 1
    host.play('clack')
    stage.wake()
  }
  function move(p: Piece, to: number): void {
    const from = p.crate.from
    const after = slide(yard.now, p.crate, to)
    if (after === yard.now) {
      knock(p)
      return void stage.say('It can’t go that way.')
    }
    played = true
    yard = { ...yard, now: after }
    host.play('slide')
    renew()
    const way = wayOut(after)
    if (way) return free(way)
    host.write(write(yard))
    const by = p.crate.from - from
    const word = p.crate.tall ? (by < 0 ? 'up' : 'down') : by < 0 ? 'left' : 'right'
    stage.say(`Crate ${p.crate.id} goes ${word} ${String(Math.abs(by))}.`)
  }
  /** One square on, and back again from where it can go no further (PG-303). */
  function press(p: Piece): void {
    const [a, b] = room(yard.now, p.crate)
    if (a === b) {
      knock(p)
      return void stage.say('It can’t move.')
    }
    if (p.way > 0 ? p.crate.from === b : p.crate.from === a) p.way = p.way > 0 ? -1 : 1
    move(p, p.crate.from + p.way)
  }
  /** PG-302: it gets up, stretches, and is off. What is kept is the yard that comes after. */
  function free(way: readonly (readonly [number, number])[]): void {
    yard = next(Math.random, yard)
    host.write(write(yard))
    stage.say(
      `The cat is free! It stretches and walks out. Another yard, with another cat. ${spot(yard.now)}`,
    )
    const gone = (stage.view().right + CELL - FENCE) / CELL - 0.5
    const walk = [...way, [Math.max(SIDE - 1 + OUT, gone), GAP] as const]
    const legs = walk.slice(1).map(([x, y], i) => {
      const [u, v] = walk[i] ?? [x, y]
      return { from: middle(u, v), to: middle(x, y), long: Math.abs(x - u) + Math.abs(y - v) }
    })
    let at = 0.75
    const steps = legs.map((leg) => {
      const step = {
        at,
        for: leg.long * 0.17,
        show: (t: number) => {
          const [x, y] = [lerp(leg.from.x, leg.to.x, t), lerp(leg.from.y, leg.to.y, t)]
          const bob = Math.abs(Math.sin(t * leg.long * Math.PI)) * 9
          put(walker, x, y - bob, `rotate(${(Math.sin(t * leg.long * Math.PI) * 5).toFixed(1)})`)
        },
      }
      at += step.for
      return step
    })
    stage.react(
      [
        {
          at: 0.15,
          for: 0.55,
          show: (t) => {
            look('glad')
            const from = legs[0]?.from ?? { x: 0, y: 0 }
            const s = Math.sin(t * Math.PI) * 0.22
            put(walker, from.x, from.y, `scale(${(1 + s).toFixed(3)} ${(1 - s * 0.8).toFixed(3)})`)
          },
          sound: () => {
            host.play('meow')
          },
        },
        ...steps.map((s, i) => ({
          ...s,
          sound: () => {
            host.play(i === steps.length - 1 ? 'star' : 'patter')
          },
        })),
        { at: at + 0.5 },
      ],
      () => {
        shown = yard.now
        build()
        host.play('thump')
      },
    )
  }

  // ── by hand ──
  let hand: { p: Piece; by: number } | null = null
  const pieceAt = (p: Point): Piece | undefined => {
    const [x, y] = [Math.floor((p.x - FENCE) / CELL), Math.floor((p.y - FENCE) / CELL)]
    return pieces.find(({ crate: c }) => {
      const [along, line] = c.tall ? [y, x] : [x, y]
      return line === c.line && along >= c.from && along < c.from + c.long
    })
  }
  stage.finger({
    down(p) {
      const piece = pieceAt(p)
      hand = piece ? { p: piece, by: 0 } : null
    },
    move(p, start) {
      if (!hand) return
      const c = hand.p.crate
      const [a, b] = room(yard.now, c)
      const by = (c.tall ? p.y - start.y : p.x - start.x) / CELL
      hand.by = Math.max(a - c.from, Math.min(b - c.from, by))
      if (hand.by) {
        host.begun()
        played = true
      }
    },
    up(p, far) {
      const mine = hand
      hand = null
      if (!mine) {
        if (!back.hit(p) && !other.hit(p)) {
          const [x, y] = catAt(shown)
          const at = middle(x, y)
          if (Math.hypot(p.x - at.x, p.y - at.y) < CELL / 2) {
            host.play('meow')
            where()
          } else host.play('tick')
        }
        return
      }
      const c = mine.p.crate
      if (far) {
        const by = Math.round(mine.by)
        const [a, b] = room(yard.now, c)
        if (by) move(mine.p, c.from + by)
        else if (a === b) knock(mine.p)
        else host.play('tick')
        return
      }
      // the end that is tapped goes on ahead, or, if it can't, the other one does
      const { x, y } = corner(c, c.from + c.long / 2)
      const to = (c.tall ? p.y - y : p.x - x) > 0 ? 1 : -1
      const [a, b] = room(yard.now, c)
      if (a === b) return knock(mine.p)
      move(mine.p, c.from + (c.from + to < a || c.from + to > b ? -to : to))
    },
    cancel() {
      hand = null
    },
  })

  build()
  stage.frame((dt, t) => {
    let busy = hand !== null
    const call = !played && !host.calm
    for (const p of pieces) {
      const to = p.crate.from + (hand?.p === p ? hand.by : 0)
      p.at = host.calm ? to : near(p.at, to, dt, hand?.p === p ? 45 : 17)
      if (Math.abs(p.at - to) < 0.004) p.at = to
      busy ||= p.at !== to || p.knock > 0
      p.knock = Math.max(0, p.knock - dt * 4)
      let off = host.calm ? 0 : Math.sin(p.knock * 20) * p.knock * 0.05
      if (call) {
        // one that can slide leans that way now and then (TG-25)
        const [a, b] = room(yard.now, p.crate)
        if (a !== b && Math.sin(t * 1.4) > 0.6)
          off += Math.max(0, Math.sin(t * 7)) * 0.07 * (b > p.crate.from ? 1 : -1)
      }
      const { x, y } = corner(p.crate, p.at + off)
      put(p.node, x, y)
    }
    if (!stage.reacting() && !host.calm) {
      const u = ease(Math.abs(Math.sin(t * 0.8)))
      puss.setAttribute('transform', `rotate(${((u - 0.5) * 5).toFixed(2)})`)
      look(Math.sin(t * 1.9) > 0.985 ? 'asleep' : 'ok')
      return true
    }
    return busy || call
  })

  return stage.game({
    rest() {
      hand = null
      stage.hurry()
    },
  })
}
