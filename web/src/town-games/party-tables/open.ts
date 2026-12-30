// The party tables up close (specs/games/w04-cogsworth.md CG-801 to CG-805): the Hall's lawn from above, mown in squares, the tables on
// it, and at its edge the guests and how many chairs there are.
import { at as put, face, goose, turned, villager } from '../../stalls/town-hall-errands/folk.ts'
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { grass } from '../scene.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  at,
  type Cell,
  type Chair,
  chairs,
  fresh,
  guests,
  isSeated,
  LAWNS,
  onOther,
  PARTIES,
  type Party,
  push,
  read,
  SIDES,
  together,
  write,
} from './tables.ts'

/** Where the first square of the lawn is, how big one is, and where the rest goes. */
const WIDE = {
  size: [1100, 480],
  x: 278,
  y: 48,
  s: 97,
  cards: [[14, 36, 204, 64], [14, 110, 204, 64]], // prettier-ignore
  crowd: { x: 40, y: 250, cols: 4, dx: 52, dy: 70, k: 1.08 },
  next: [18, 396, 196, 74],
} as const
const TALL = {
  size: [640, 1010],
  x: 55,
  y: 326,
  s: 106,
  cards: [[28, 26, 276, 78], [336, 26, 276, 78]], // prettier-ignore
  crowd: { x: 56, y: 186, cols: 7, dx: 56, dy: 70, k: 1 },
  next: [205, 160, 230, 88],
} as const
const [CLOTH, CHECK] = ['#fff4dc', '#ef8f82']
const WOOD = '#6e3c17'
/** How far a chair is from the middle of its table, in squares. */
const OUT = 0.66
/** How far along its side one goes that shares its square, and how big whoever sits there still is. */
const ASIDE = 0.19
const SMALL = 0.73
const n = (v: number): string => v.toFixed(1)

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Party = was ?? fresh(0, 'wide')
  /** How the lawn of the other shape was left. */
  let other: Party | null = null
  let shape: typeof WIDE | typeof TALL = WIDE
  let touched = was !== null

  const stage = makeStage(box, host, {
    name: 'Party tables',
    wide: WIDE.size,
    tall: TALL.size,
    over: 26,
    letsGo: true,
    layout(v) {
      shape = v.tall ? TALL : WIDE
      const lawn = v.tall ? 'tall' : 'wide'
      if (now.lawn !== lawn) {
        const there = other?.party === now.party && !isSeated(now) ? other : onOther(now)
        other = now
        now = there
        held = picked = null
      }
      back.innerHTML = ground(v)
      const [x, y, w, h] = shape.next
      sign.at(x, y, w, h)
      draw()
    },
  })
  const back = stage.group()
  const under = stage.group()
  const cloths = stage.group()
  const seats = stage.group()
  const side = stage.group()
  const air = stage.group()
  const sign = makeSign(
    stage,
    'Next party',
    'Next party',
    () => {
      now = fresh(now.party + 1, now.lawn)
      host.write(write(now))
      host.play('cloth')
      lunch = 0
      draw()
      stage.say(`Another party. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )

  /** The corner of a square. */
  const corner = ([x, y]: Cell): Point => ({ x: shape.x + x * shape.s, y: shape.y + y * shape.s })
  const middle = (c: Cell): Point => ({
    x: corner(c).x + shape.s / 2,
    y: corner(c).y + shape.s / 2,
  })

  /** The grass, the lawn mown in squares, and the river east of it where there is room to see it. */
  function ground(v: View): string {
    const { cols, rows } = LAWNS[now.lawn]
    const { x, y, s } = shape
    const bank = x + cols * s + 86
    return (
      grass(v, v.top - 60) +
      (v.right > bank
        ? path(
            `M${n(v.right + 20)} ${n(v.top - 20)}H${n(bank + 16)}Q${n(bank - 14)} ${n(y + rows * s * 0.3)} ${n(bank + 10)} ${n(y + rows * s * 0.6)}T${n(bank)} ${n(v.bottom + 20)}H${n(v.right + 20)}Z`,
            { fill: '#a9dcf2', ink: '#e8d6a6', w: 14 },
          )
        : '') +
      rect(x - 44, y - 44, cols * s + 88, rows * s + 88, 28, {
        fill: '#c4e8a6',
        ink: '#8cc472',
        w: 5,
      }) + // prettier-ignore
      Array.from({ length: cols * rows }, (_, i) => {
        const [a, b] = [i % cols, Math.floor(i / cols)]
        return rect(x + a * s + 4, y + b * s + 4, s - 8, s - 8, 14, {
          fill: (a + b) % 2 ? '#b2dc91' : '#bbe39c',
          w: 0,
        })
      }).join('')
    )
  }

  // ── what is drawn ──
  /** One cloth over all the tables that stand side to side, in squares from 0, 0. */
  function cloth(cells: readonly Cell[]): string {
    const { s } = shape
    let [fill, check, edge, seam, mid] = ['', '', '', '', '']
    for (const [x, y] of cells) {
      const [px, py] = [x * s, y * s]
      const [t, r, b, l] = SIDES.map(([u, v]) => (at(cells, x + u, y + v) < 0 ? 9 : 0)) as [number, number, number, number] // prettier-ignore
      const [w, h] = [s - l - r, s - t - b]
      fill += rect(px + l, py + t, w, h, 0, { fill: CLOTH, w: 0 })
      const thin = { fill: CHECK, w: 0, more: 'opacity=".38"' }
      for (let i = 0; i < 4; i++)
        check +=
          rect(px + l, py + 12 + (i * s) / 4, w, 8, 0, thin) +
          rect(px + 12 + (i * s) / 4, py + t, 8, h, 0, thin)
      if (l) edge += `M${n(px + l)} ${n(py + t)}v${n(h)}`
      if (r) edge += `M${n(px + s - r)} ${n(py + t)}v${n(h)}`
      if (t) edge += `M${n(px + l)} ${n(py + t)}h${n(w)}`
      if (b) edge += `M${n(px + l)} ${n(py + s - b)}h${n(w)}`
      if (!r) seam += `M${n(px + s)} ${n(py + 14)}V${n(py + s - 14)}`
      if (!b) seam += `M${n(px + 14)} ${n(py + s)}H${n(px + s - 14)}`
      const [cx, cy] = [px + s / 2, py + s / 2]
      mid += lunch
        ? oval(cx, cy, 26, 26, { fill: '#c98546', w: 4 }) +
          oval(cx, cy, 19, 19, { fill: '#f6b04a', w: 3 }) +
          path(`M${n(cx - 13)} ${n(cy - 13)}l26 26M${n(cx + 13)} ${n(cy - 13)}l-26 26`, { ink: '#c98546', w: 5 }) // prettier-ignore
        : Array.from({ length: 5 }, (_, i) => {
            const a = i * 1.2566
            return oval(cx + Math.sin(a) * 10, cy - Math.cos(a) * 10, 7.5, 7.5, { fill: '#8fc7e8', w: 3 }) // prettier-ignore
          }).join('') + oval(cx, cy, 5.5, 5.5, { fill: '#fbc231', w: 2.6 })
    }
    return fill + check + path(seam, { ink: '#d6b98c', w: 3, more: 'stroke-dasharray="6 9"' }) + path(edge, { w: 6 }) + mid // prettier-ignore
  }
  const seat = (tables: readonly Cell[], { table, side, along }: Chair): Point => {
    const [u, v] = SIDES[side] ?? [0, 0]
    const [p, q] = SIDES[(side + 1) % 4] ?? [0, 0]
    const m = middle(tables[table] ?? [0, 0])
    return {
      x: m.x + (u * OUT + p * along * ASIDE) * shape.s,
      y: m.y + (v * OUT + q * along * ASIDE) * shape.s,
    }
  }
  const chair = (x: number, y: number, i: number): string =>
    put(x, y, rect(-21, -13, 42, 34, 9, { fill: '#d08a48', ink: WOOD, w: 4 }) + rect(-23, -19, 46, 13, 6, { fill: '#e4a765', ink: WOOD, w: 4 }), 1, i * 90) // prettier-ignore
  const kid = (i: number): boolean => i % 4 === 2
  const card = (
    [x, y, w, h]: readonly [number, number, number, number],
    name: string,
    count: number,
    fill: string,
  ): string =>
    // prettier-ignore
    rect(x, y + 5, w, h, 14, { fill: 'rgba(60,50,30,.25)', w: 0 }) +
    rect(x, y, w, h, 14, { fill, ink: '#8a5426', w: 4 }) +
    `<text x="${n(x + 16)}" y="${n(y + h / 2 + 11)}" font-size="31" fill="#4a2318">${name}</text>` +
    word(x + w - 38, y + h / 2 + 16, 46, String(count), '#1463a8')

  let held: { i: number; p: Point; off: Point; over: Cell | null } | null = null
  let picked: number | null = null
  let lunch = isSeated(now) ? 1 : 0
  /** Whoever sits, in the order they came, and how long ago that began. */
  let sitting: SVGGElement[] = []
  let since = 9
  let last = ''
  function draw(): void {
    const { s } = shape
    const rest = now.tables.filter((_, i) => i !== held?.i)
    const free = chairs(rest)
    const all = !held && together(now.tables)
    const come = guests(now)
    const sit = all ? Math.min(come, free.length) : 0
    const spare = all ? free.length - sit : 0
    under.innerHTML =
      rest.map((c) => rect(corner(c).x + 8, corner(c).y + 16, s - 12, s - 14, 12, { fill: 'rgba(40,80,30,.22)', w: 0 })).join('') + // prettier-ignore
      free.map((c) => chairOf(rest, c)).join('')
    cloths.innerHTML = `<g transform="translate(${n(shape.x)} ${n(shape.y)})">${cloth(rest)}</g>`
    seats.innerHTML = ''
    sitting = free.slice(0, sit + spare).map((c, i) => {
      const { x, y } = seat(rest, c)
      const g = stage.group(seats)
      g.setAttribute('transform', `translate(${n(x)} ${n(y)}) scale(${String(c.shares ? SMALL : 1)})`) // prettier-ignore
      const who = lunch ? 'glad' : 'calm'
      const bird = put(0, 30, goose(true, 'glad', false), 0.84)
      return stage.group(
        g,
        i < sit ? put(0, -2, face(i, who, kid(i)), 1.72) : c.side === 1 ? turned(bird) : bird,
      )
    })
    // they sit down once, and not again at each push that leaves them where they are
    const how = `${String(sit)},${String(spare)}`
    if (how !== last && sit) since = 0
    last = how
    const { crowd } = shape
    side.innerHTML =
      card(shape.cards[0], 'Guests', come, '#fffaf0') +
      card(
        shape.cards[1],
        'Chairs',
        free.length + (held ? 4 : 0),
        isSeated(now) && !held ? '#c9f0b8' : '#e5f1fb',
      ) + // prettier-ignore
      Array.from({ length: come - sit }, (_, k) =>
        put(
          crowd.x + (k % crowd.cols) * crowd.dx,
          crowd.y + Math.floor(k / crowd.cols) * crowd.dy,
          villager(sit + k, {
            kid: kid(sit + k),
            mood: all ? 'sad' : 'calm',
            pose: all ? 'fork' : 'stand',
          }),
          crowd.k,
        ),
      ).join('')
    sign.show(isSeated(now) && !held && !stage.reacting())
    drag()
    label()
  }
  const chairOf = (tables: readonly Cell[], c: Chair): string => {
    const { x, y } = seat(tables, c)
    return chair(x, y, c.side)
  }
  /** What is over the lawn: the table in hand and where it would stand, or what a tap could do now. */
  function drag(): void {
    const { s } = shape
    const square = (c: Cell, ink: string, fill: string, more = ''): string =>
      rect(corner(c).x + 5, corner(c).y + 5, s - 10, s - 10, 13, { fill, ink, w: 5, more })
    if (held) {
      const [x, y] = [held.p.x - held.off.x, held.p.y - held.off.y]
      air.innerHTML =
        (held.over ? square(held.over, '#1463a8', 'rgba(255,255,255,.5)', 'stroke-dasharray="12 10"') : '') + // prettier-ignore
        rect(x + 10, y + 26, s - 12, s - 12, 12, { fill: 'rgba(40,80,30,.25)', w: 0 }) +
        put(x, y - 8, SIDES.map(([u, v], i) => chair(s / 2 + u * s * OUT, s / 2 + v * s * OUT, i)).join('') + cloth([[0, 0]])) // prettier-ignore
      return
    }
    const [a, b] = now.tables
    if (picked !== null && now.tables[picked])
      air.innerHTML =
        squares()
          .filter((c) => at(now.tables, ...c) < 0)
          .map((c) =>
            rect(corner(c).x + 6, corner(c).y + 6, s - 12, s - 12, 13, {
              fill: 'rgba(255,255,255,.34)',
              w: 0,
            }),
          ) // prettier-ignore
          .join('') + square(now.tables[picked] ?? [0, 0], '#1463a8', 'none')
    else if (!touched && now.party === 0 && a && b) {
      // the first thing to do (TG-25): this one goes over there
      const [p, q] = [middle(a), middle(b)]
      const long = Math.hypot(q.x - p.x, q.y - p.y) - s * 1.85
      const way = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
      air.innerHTML = put(
        p.x,
        p.y,
        `<g transform="translate(${n(s * 0.95)} 0)">${path(`M0 -13H${n(long - 34)}V-31L${n(long)} 0L${n(long - 34)} 31V13H0Z`, { fill: '#2f7ec4', ink: '#0d4475', w: 5 })}</g>`,
        1,
        way,
      )
    } else air.innerHTML = ''
  }
  const squares = (): Cell[] => {
    const { cols, rows } = LAWNS[now.lawn]
    return Array.from({ length: cols * rows }, (_, i): Cell => [i % cols, Math.floor(i / cols)])
  }
  const named = ([x, y]: Cell): string => `row ${String(y + 1)}, square ${String(x + 1)}`
  const beside = ([x, y]: Cell): number[] =>
    SIDES.flatMap(([u, v]) => {
      const i = at(now.tables, x + u, y + v)
      return i < 0 || i === picked ? [] : [i + 1]
    })
  function label(): void {
    const over = isSeated(now)
    tableKeys.forEach((k, i) => {
      const t = now.tables[i]
      k.on(!over)
      k.node.hidden = !t
      if (!t) return
      k.at(corner(t).x, corner(t).y, shape.s, shape.s)
      const by = beside(t)
      k.name(`Table ${String(i + 1)}, ${named(t)}${by.length ? `, joined to ${by.join(' and ')}` : ''}`) // prettier-ignore
      k.pressed(picked === i)
    })
    const all = squares()
    squareKeys.forEach((k, i) => {
      const c = all[i]
      k.node.hidden = !c || picked === null || at(now.tables, ...c) >= 0
      if (!c) return
      k.at(corner(c).x, corner(c).y, shape.s, shape.s)
      const by = beside(c)
      const name = named(c)
      k.name(`${name.charAt(0).toUpperCase()}${name.slice(1)}${by.length ? `, beside table ${by.join(' and ')}` : ''}`) // prettier-ignore
    })
  }
  const tells = (): string =>
    `${String(guests(now))} guests, ${String(now.tables.length)} tables, ${String(chairs(now.tables).length)} chairs. The tables ${together(now.tables) ? 'stand all together' : 'don’t stand all together'}.`

  // ── moves ──
  /** The square a held table is over, or the nearest one on the lawn; null if another stands there. */
  function squareUnder(h: { i: number; p: Point; off: Point }): Cell | null {
    const { cols, rows } = LAWNS[now.lawn]
    const on = (v: number, from: number, many: number): number =>
      Math.max(0, Math.min(many - 1, Math.round((v - from) / shape.s)))
    const c: Cell = [on(h.p.x - h.off.x, shape.x, cols), on(h.p.y - h.off.y, shape.y, rows)]
    const there = at(now.tables, ...c)
    return there < 0 || there === h.i ? c : null
  }
  function stand(i: number, to: Cell | null): void {
    const next = to ? push(now, i, to) : now
    const moved = next !== now
    now = next
    if (moved) host.write(write(now))
    if (isSeated(now)) return seated()
    host.play(moved ? 'thump' : 'tick')
    draw()
    stage.wake()
    if (!moved) return
    const [have, need] = [chairs(now.tables).length, guests(now)]
    stage.say(
      `${tells()}${together(now.tables) ? (have > need ? ` A goose sits down on each spare chair: ${String(have - need)}.` : ` ${String(need - have)} have no chair, and stand there with a fork.`) : ''}`,
    )
  }
  /** CG-802: they come and sit, and there is lunch. */
  function seated(): void {
    lunch = 0
    host.play('thump')
    stage.say('Everybody has a chair, and no chair is empty. Lunch is on the table.')
    stage.react(
      [
        { at: 0.1, sound: () => host.play('patter') },
        {
          at: 1.1,
          show: () => {
            lunch = 1
            draw()
          },
          sound: () => host.play('star'),
        },
        { at: 1.5 },
      ],
      () => {
        lunch = 1
        draw()
      },
    )
    draw()
  }
  const choose = (i: number): void => {
    picked = picked === i ? null : i
    host.play('tick')
    if (picked !== null) {
      host.begun()
      stage.say(`Table ${String(i + 1)}. Choose a square for it.`)
    }
    draw()
  }

  // ── by hand ──
  let lift: number | null = null
  const cellAt = (p: Point): Cell => [
    Math.floor((p.x - shape.x) / shape.s),
    Math.floor((p.y - shape.y) / shape.s),
  ]
  stage.finger({
    down(p) {
      if (sign.hit(p) || isSeated(now)) return
      const c = cellAt(p)
      const i = at(now.tables, ...c)
      if (i >= 0) lift = i
      else if (picked !== null) {
        const from = picked
        picked = null
        touched = true
        stand(from, c)
      }
    },
    move(p, from) {
      if (lift === null) return
      if (!held) {
        const a = corner(now.tables[lift] ?? [0, 0])
        held = { i: lift, p, off: { x: from.x - a.x, y: from.y - a.y }, over: null }
        picked = null
        touched = true
        host.begun()
        host.play('lift')
        draw()
      }
      held.p = p
      held.over = squareUnder(held)
      drag()
    },
    up(_, far) {
      const [h, i] = [held, lift]
      held = lift = null
      if (h) stand(h.i, h.over)
      else if (i !== null && !far) choose(i)
    },
    cancel() {
      held = lift = null
      draw()
    },
  })
  const tableKeys = Array.from({ length: Math.max(...PARTIES.map(([t]) => t)) }, (_, i) =>
    stage.key('', () => {
      choose(i)
    }),
  )
  const squareKeys = Array.from({ length: 32 }, (_, i) =>
    stage.key('', () => {
      const [c, from] = [squares()[i], picked]
      if (!c || from === null) return
      picked = null
      touched = true
      stand(from, c)
      tableKeys[from]?.node.focus()
    }),
  )

  if (isSeated(now)) host.begun()
  stage.frame((dt, t) => {
    since = host.calm ? 9 : since + dt
    const joy = isSeated(now) && lunch > 0 && !host.calm
    if (since < 1.6 || joy)
      sitting.forEach((g, i) => {
        const u = ease(Math.max(0.001, Math.min(1, (since - i * 0.05) / 0.3)))
        const up = joy ? Math.abs(Math.sin(t * 5 + i * 0.6)) * 7 : 0
        g.setAttribute('transform', `translate(0 ${n(-up)}) scale(${u.toFixed(3)})`)
      })
    if (!touched && now.party === 0 && !host.calm)
      air.setAttribute('opacity', (0.72 + 0.28 * Math.sin(t * 4)).toFixed(2))
    else air.setAttribute('opacity', '1')
    return joy || since < 1.6 || (!touched && !host.calm)
  })

  return stage.game({
    rest() {
      stage.hurry()
    },
  })
}
