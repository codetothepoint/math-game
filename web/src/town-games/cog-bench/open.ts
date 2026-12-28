// The cog bench up close (specs/games/w04-cogsworth.md CG-101 to CG-105). The bench is seen from the front and a good way above, so
// its cogs lie flat and the dancer stands up on hers.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, line, oval, path } from '../draw.ts'
import { ease, makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { ring, skyline } from '../wheel.ts'
import {
  BENCHES,
  benchOf,
  type Cog,
  cogs,
  ENDS,
  inTheWay,
  LOOSE,
  mesh,
  move,
  nextBench,
  NEW,
  type Now,
  outcome,
  outline,
  read,
  TOOTH,
  works,
  write,
} from './cogs.ts'
import { dancer, type Pose } from './dancer.ts'

/** How long a tooth's length is drawn, how flat a cog lies, and how thick it is. */
const [U, FLAT, THICK] = [6.4, 0.8, 11]
const [TABLE_W, TABLE_H] = [672, 380]
const TOP = 72 // the table's far edge, under room for the dancer's head
const TAU = Math.PI * 2
interface Look {
  readonly top: string
  readonly side: string
  readonly face: string
}
const COPPER: Look = { top: '#f0a05e', side: '#b8662a', face: '#f8bd86' }
const BRASS: Look = { top: '#f7c948', side: '#bf8a17', face: '#ffe08a' }
const STEEL: Look = { top: '#8fb4cc', side: '#54788f', face: '#b7d3e3' }
const PINK: Look = { top: '#ff9dbd', side: '#c9527c', face: '#ffc4d7' }
const LOOKS = [COPPER, COPPER, BRASS, BRASS] as const
const round = (v: number): string => v.toFixed(1)

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Now = was ?? NEW
  let played = was !== null
  /** She has danced: a tap brings the next bench (CG-104). */
  let danced = false
  let tray: readonly Point[] = []
  let trayBox = [0, 0, 1, 1] as readonly [number, number, number, number]

  const stage = makeStage(box, host, {
    name: 'Cog bench',
    wide: [1036, 494],
    tall: [TABLE_W, 750],
    over: 14,
    upright: (w, h) => w < h * 1.4,
    layout(v) {
      const y = v.tall ? 60 : 54
      ground.innerHTML = skyline(v, y, v.tall ? 0.95 : 0.6) + ring(v, y)
      // big ones over small ones beside the table, or all in a row under it
      trayBox = v.tall ? [0, 538, 672, 186] : [690, 86, 346, 384]
      const [x, top] = trayBox
      tray = v.tall
        ? [
            { x: x + 278, y: top + 92 },
            { x: x + 394, y: top + 92 },
            { x: x + 112, y: top + 92 },
            { x: x + 560, y: top + 92 },
          ]
        : [
            { x: x + 266, y: top + 98 },
            { x: x + 80, y: top + 280 },
            { x: x + 112, y: top + 102 },
            { x: x + 232, y: top + 278 },
          ]
      board.innerHTML = tableArt() + trayArt()
      if (built) lay()
    },
  })
  let built = false
  const ground = stage.group()
  const board = stage.group()
  const pegs = stage.group()
  const flat = stage.group() // the cogs, the ones further back first
  const marks = stage.group()
  const crank = stage.group()
  const doll = stage.group()
  const puffs = stage.group()
  const air = stage.group() // what is in hand

  function tableArt(): string {
    const [x, y, w, h] = [0, TOP, TABLE_W, TABLE_H]
    const leg = (lx: number): string =>
      rect(lx, y + h, 44, 90, 8, { fill: '#8f5a2c' }) + rect(lx, y + h, 44, 24, 0, { fill: '#6f4320', w: 0 }) // prettier-ignore
    return (
      oval(x + w / 2, y + h + 82, w * 0.52, 20, { fill: '#8a9a6a', w: 0, more: 'opacity=".35"' }) +
      leg(x + 46) +
      leg(x + w - 90) +
      rect(x, y + 14, w, h + 24, 34, { fill: '#9c6231', w: 6 }) +
      rect(x, y, w, h, 34, { fill: '#c98d4c', w: 6 }) +
      rect(x + 16, y + 14, w - 32, h - 30, 24, { fill: '#e6bd84', ink: '#b67c3e', w: 4 }) +
      path(
        [0.27, 0.5, 0.74]
          .map((t) => `M${round(x + 40)} ${round(y + h * t)}h${round(w - 80)}`)
          .join(''),
        { ink: '#d9aa6c', w: 4 },
      )
    )
  }
  function trayArt(): string {
    const [x, y, w, h] = trayBox
    return (
      rect(x, y + 12, w, h, 26, { fill: '#7d5136', w: 6 }) +
      rect(x, y, w, h, 26, { fill: '#a8734a', w: 6 }) +
      rect(x + 14, y + 12, w - 28, h - 28, 16, { fill: '#8a5a38', ink: '#6a4129', w: 4 })
    )
  }

  // ── where things are ──
  const bench = () => benchOf(now.bench)
  let [ox, oy] = [0, 0]
  const onTable = ([x, y]: readonly [number, number]): Point => ({
    x: ox + x * U,
    y: oy + y * U * FLAT,
  })
  /** Puts the bench's cogs in the middle of the table. */
  function middle(): void {
    const b = bench()
    const all = [...b.pegs, b.crank, b.dancer]
    const ends = (i: 0 | 1): [number, number] => [
      Math.min(...all.map((p) => p[i])),
      Math.max(...all.map((p) => p[i])),
    ]
    const [[x0, x1], [y0, y1]] = [ends(0), ends(1)]
    ox = TABLE_W / 2 - ((x0 + x1) / 2) * U
    oy = TOP + TABLE_H / 2 + 4 - ((y0 + y1) / 2) * U * FLAT
  }

  // ── a cog ──
  interface Piece {
    readonly id: Cog['id'] | `loose${number}`
    readonly teeth: number
    readonly node: SVGGElement
    readonly spin: readonly SVGGElement[]
    at: Point
    to: Point
    /** How far it has turned, and how far that is ahead of what the works say, in whole teeth. */
    turn: number
    ahead: number
    lift: number
    shake: number
  }
  function cogPiece(parent: Element, id: Piece['id'], teeth: number, look: Look): Piece {
    const node = stage.group(parent)
    const edge = line(outline(teeth, U))
    const r = (teeth - TOOTH.deep) * U
    const [out, inside] = [r - 13, r * 0.36]
    const holes = teeth > 10 ? 5 : 4
    const hole = Array.from({ length: holes }, (_, i) => {
      const [a, b] = [((i + 0.17) * TAU) / holes, ((i + 0.83) * TAU) / holes]
      const at = (d: number, t: number): string =>
        `${round(Math.cos(t) * d)} ${round(Math.sin(t) * d)}`
      return `M${at(inside, a)}L${at(out, a)}A${round(out)} ${round(out)} 0 0 1 ${at(out, b)}L${at(inside, b)}Z`
    }).join('')
    const layer = (dy: number, svg: string): string =>
      `<g transform="translate(0 ${String(dy)}) scale(1 ${String(FLAT)})"><g data-spin="">${svg}</g></g>`
    node.innerHTML =
      layer(THICK, path(edge, { fill: look.side, w: 6 })) +
      layer(THICK / 2, path(edge, { fill: look.side, w: 0 })) +
      layer(
        0,
        path(edge, { fill: look.top, w: 5 }) +
          oval(0, 0, r - 5, r - 5, { fill: look.face, w: 0 }) +
          path(hole, { fill: look.side, w: 4 }) +
          oval(0, 0, r * 0.24, r * 0.24, { fill: look.top, w: 4 }),
      )
    return {
      ...{ id, teeth, node, spin: [...node.querySelectorAll<SVGGElement>('[data-spin]')] },
      ...{ at: { x: 0, y: 0 }, to: { x: 0, y: 0 }, turn: 0, ahead: 0, lift: 0, shake: 0 },
    }
  }
  const ends = {
    crank: cogPiece(flat, 'crank', ENDS, STEEL),
    dancer: cogPiece(flat, 'dancer', ENDS, PINK),
  }
  const loose = LOOSE.map((teeth, i) => cogPiece(flat, `loose${i}`, teeth, LOOKS[i] ?? BRASS))
  const all = [ends.crank, ends.dancer, ...loose]

  // ── the crank, the dancer and the arrows ──
  /** An arrow that lies on a cog and shows which way: 1 is the way clocks go. */
  function arrow(at: Point, way: 1 | -1, colour: string): string {
    const r = (ENDS - 4) * U
    const p = (deg: number, d = r): string => {
      const a = (deg * Math.PI) / 180
      return `${round(at.x + Math.cos(a) * d)} ${round(at.y + Math.sin(a) * d * FLAT)}`
    }
    const [from, to] = way > 0 ? [18, 142] : [162, 38]
    const arc = `M${p(from)}A${round(r)} ${round(r * FLAT)} 0 0 ${way > 0 ? '1' : '0'} ${p(to)}`
    const tip = to + way * 34
    const head = `M${p(to, r + 19)}L${p(tip)}L${p(to, r - 19)}Z`
    return (
      path(arc, { w: 25 }) + path(head, { fill: colour, w: 6 }) + path(arc, { ink: colour, w: 15 })
    )
  }
  let crankTurn = 0
  const ARM = (ENDS - 3.4) * U
  function drawCrank(): void {
    const { at } = ends.crank
    const knob = {
      x: at.x + Math.cos(crankTurn - 0.9) * ARM,
      y: at.y + Math.sin(crankTurn - 0.9) * ARM * FLAT,
    }
    crank.innerHTML =
      path(`M${round(at.x)} ${round(at.y - 14)}L${round(knob.x)} ${round(knob.y - 14)}`, {
        w: 27,
      }) +
      path(`M${round(at.x)} ${round(at.y - 14)}L${round(knob.x)} ${round(knob.y - 14)}`, {
        ink: '#3f5f74',
        w: 17,
      }) + // prettier-ignore
      oval(at.x, at.y - 14, 15, 13, { fill: '#cfe3ee', w: 5 }) +
      rect(knob.x - 13, knob.y - 48, 26, 38, 10, { fill: '#c23b2e', w: 5 }) +
      oval(knob.x, knob.y - 50, 23, 20, { fill: '#ef5f4c', w: 5 }) +
      oval(knob.x - 7, knob.y - 57, 6, 4, { fill: '#ffb3a4', w: 0 })
  }
  let pose: Pose = 'waits'
  let beat = 0
  function drawDoll(): void {
    const { at } = ends.dancer
    doll.innerHTML = dancer(ends.dancer.turn, pose, beat)
    doll.setAttribute('transform', `translate(${round(at.x)} ${round(at.y - 6)})`)
  }
  function drawMarks(): void {
    const b = bench()
    marks.innerHTML = arrow(ends.crank.at, 1, '#ffffff') + arrow(ends.dancer.at, b.way, '#fff27a')
  }
  function drawPegs(): void {
    const b = bench()
    const showing = held !== null || picked !== null
    pegs.innerHTML = b.pegs
      .map((p, i) => {
        const { x, y } = onTable(p)
        const on = showing && now.on[i] === null
        return (
          oval(x, y + 4, on ? 34 : 24, (on ? 34 : 24) * FLAT, {
            fill: on ? '#fff3c4' : '#d3a465',
            ink: on ? '#e0a33a' : '#b67c3e',
            w: on ? 6 : 4,
          }) +
          rect(x - 8, y - 20, 16, 26, 7, { fill: '#8fa3b0', w: 4 }) +
          oval(x, y - 20, 8, 6, { fill: '#dbe7ee', w: 4 })
        )
      })
      .join('')
  }

  // ── keys ──
  const crankKey = stage.key('', () => {
    turnOnce()
  })
  const cogKeys = LOOSE.map((_, i) =>
    stage.key('', () => {
      pick(picked === i ? null : i)
    }),
  )
  const most = Math.max(...BENCHES.map((b) => b.pegs.length))
  const pegKeys = Array.from({ length: most }, (_, i) =>
    stage.key('', () => {
      tapPeg(i)
    }),
  )
  const trayKey = stage.key('', () => {
    if (picked !== null) put(picked, null)
    else rattle()
  })
  const nextKey = stage.key('The next bench', onward)
  const size = (i: number): string => (i < 2 ? 'small' : 'large')
  const nameOf = (c: Cog): string =>
    c.id === 'crank'
      ? 'the crank’s cog'
      : c.id === 'dancer'
        ? 'the dancer’s cog'
        : `the cog on peg ${String(c.id + 1)}`
  /** What a cog of this size on that peg would do, for whoever can't see it. */
  function would(peg: number, which: number): string {
    const block = inTheWay(now, which, peg)
    if (block) return `a ${size(which)} one won’t fit, ${nameOf(block)} is in the way`
    return `a ${size(which)} one meets ${meets(peg, move(now, which, peg)).join(' and ') || 'nothing'}`
  }
  /** What the cog on this peg is tooth in tooth with. */
  function meets(peg: number, of = now): string[] {
    const there = cogs(benchOf(of.bench), of.on)
    const mine = there.find((c) => c.id === peg)
    return there.filter((c) => mine && c !== mine && mesh(c, mine)).map(nameOf)
  }
  /** What the peg is good for: for the cog that is picked, or for one of each size that is still in the tray. */
  function offers(peg: number): string {
    const free = LOOSE.map((_, i) => i).filter((i) => !now.on.includes(i))
    const sizes = [free.find((i) => i < 2), free.find((i) => i >= 2)]
    const which = (picked === null ? sizes : [picked]).filter((i) => i !== undefined)
    const on = now.on[peg]
    const there = on === null || on === undefined ? 'empty' : `a ${size(on)} cog on it that meets ${meets(peg).join(' and ') || 'nothing'}` // prettier-ignore
    const more = which.filter((i) => i !== on).map((i) => would(peg, i))
    return more.length ? `${there}: ${more.join('; ')}` : there
  }
  function label(): void {
    const b = bench()
    crankKey.name('Turn the crank')
    LOOSE.forEach((_, i) => {
      const peg = now.on.indexOf(i)
      cogKeys[i]?.name(
        `A ${size(i)} cog, ${peg < 0 ? 'in the tray' : `on peg ${String(peg + 1)}`}. ${picked === i ? 'Picked' : 'Pick it'}`,
      )
      cogKeys[i]?.pressed(picked === i)
    })
    pegKeys.forEach((k, i) => {
      k.node.hidden = i >= b.pegs.length
      if (i >= b.pegs.length) return
      k.name(`Peg ${String(i + 1)}, ${offers(i)}`)
    })
    trayKey.name(picked === null ? 'The tray' : 'Put it back in the tray')
    nextKey.node.hidden = !danced
  }

  /** Where each loose cog belongs. */
  const homeOf = (i: number): Point => {
    const peg = now.on.indexOf(i)
    const p = peg < 0 ? undefined : bench().pegs[peg]
    return p ? onTable(p) : (tray[i] ?? { x: 0, y: 0 })
  }
  let went = works(now)
  /** Joins up what touches now, and keeps every cog as near as can be to how it lay. */
  function join(): void {
    went = works(now)
    for (const p of all) {
      const at = idOf(p)
      if (at === null) continue
      const step = TAU / p.teeth
      p.ahead = Math.round((p.turn - angle(at)) / step) * step
    }
  }
  const idOf = (p: Piece): Cog['id'] | null => {
    if (p.id === 'crank' || p.id === 'dancer') return p.id
    const peg = now.on.indexOf(loose.indexOf(p))
    return peg < 0 ? null : peg
  }
  const angle = (id: Cog['id']): number =>
    (went.turn.get(id) ?? 0) + (went.speed.get(id) ?? 0) * crankTurn
  function lay(): void {
    middle()
    const b = bench()
    ends.crank.at = ends.crank.to = onTable(b.crank)
    ends.dancer.at = ends.dancer.to = onTable(b.dancer)
    loose.forEach((p, i) => {
      p.to = homeOf(i)
      if (held?.i !== i) p.at = p.to
    })
    const reach = (p: Piece): [number, number] => [(p.teeth + 1) * U, (p.teeth + 1) * U * FLAT]
    const [rw, rh] = reach(ends.crank)
    crankKey.at(ends.crank.at.x - rw, ends.crank.at.y - rh, 2 * rw, 2 * rh)
    keysTo()
    b.pegs.forEach((p, i) => {
      const { x, y } = onTable(p)
      pegKeys[i]?.at(x - 38, y - 34, 76, 62)
    })
    trayKey.at(...trayBox)
    nextKey.at(TABLE_W / 2 - 120, TOP + TABLE_H - 60, 240, 90)
    sort()
    drawAll()
  }
  function keysTo(): void {
    loose.forEach((p, i) => {
      const [w, h] = [(p.teeth + 1) * U, (p.teeth + 1) * U * FLAT]
      cogKeys[i]?.at(p.to.x - w, p.to.y - h, 2 * w, 2 * h)
    })
  }
  /** What is further back is behind. */
  function sort(): void {
    for (const p of all.toSorted((a, b) => a.to.y - b.to.y))
      if (p.node.parentNode !== air) flat.append(p.node)
  }
  function drawAll(): void {
    drawPegs()
    drawMarks()
    drawCrank()
    drawDoll()
    for (const p of all) place(p)
  }
  function place(p: Piece): void {
    const jig = p.shake * (Math.sin(p.shake * 40) * 5)
    p.node.setAttribute(
      'transform',
      `translate(${round(p.at.x + jig)} ${round(p.at.y - p.lift * 26)})`,
    )
    for (const s of p.spin)
      s.setAttribute('transform', `rotate(${((p.turn * 360) / TAU).toFixed(2)})`)
  }
  function settle(): void {
    for (const p of all) {
      const id = idOf(p)
      if (id !== null) p.turn = angle(id) + p.ahead
    }
  }

  // ── moves ──
  let picked: number | null = null
  let held: { i: number; dx: number; dy: number; peg: number | null } | null = null
  let quiet = 0
  function pick(i: number | null): void {
    if (danced) return onward()
    picked = i
    host.play(i === null ? 'card' : 'peg')
    if (i !== null) {
      host.begun()
      played = true
      stage.say(`A ${size(i)} cog is picked. Choose a peg.`)
    }
    drawPegs()
    label()
  }
  function put(i: number, peg: number | null): void {
    picked = null
    const block = peg === null ? null : inTheWay(now, i, peg)
    if (block) {
      const it = loose[i]
      if (it) it.shake = 1
      const other = all.find((p) => idOf(p) === block.id)
      if (other) other.shake = 0.8
      host.play('clack')
      stage.say(`It won’t fit there: ${nameOf(block)} is in the way.`)
    } else {
      const before = now
      now = move(now, i, peg)
      if (write(before) !== write(now)) {
        played = true
        host.write(write(now))
        host.play(peg === null ? 'wobble' : 'clack')
        join()
        stage.say(
          peg === null
            ? 'It is back in the tray.'
            : `On peg ${String(peg + 1)}. It meets ${meets(peg).join(' and ') || 'nothing'}.`,
        )
      } else host.play('card')
    }
    loose.forEach((p, k) => {
      p.to = homeOf(k)
    })
    keysTo()
    sort()
    drawPegs()
    label()
    pose = 'waits'
    stage.wake()
  }
  function tapPeg(peg: number): void {
    if (danced) return onward()
    if (picked !== null) return put(picked, peg)
    const on = now.on[peg]
    if (on !== null && on !== undefined) return pick(on)
    host.play('peg')
    stage.say('An empty peg. Pick a cog first.')
  }
  function rattle(): void {
    for (const [i, p] of loose.entries()) if (!now.on.includes(i)) p.shake = 0.6
    host.play('wobble')
    stage.wake()
  }
  function onward(): void {
    if (!danced) return
    danced = false
    now = nextBench(now)
    host.write(write(now))
    host.play('mix')
    picked = null
    pose = 'waits'
    crankTurn = 0
    for (const p of all) p.turn = p.ahead = 0
    join()
    middle()
    lay()
    label()
    stage.say(`Another bench, with ${String(now.on.length)} pegs. ${tells()}`)
  }
  const tells = (): string =>
    `The crank turns the way clocks go, and her arrow points ${bench().way === 1 ? 'the same way' : 'the other way'}.`

  // ── turning ──
  let stirred = 0 // how far the crank has been dragged since it was last at rest
  let sounded = 0
  /** The crank goes on by so much, and all that it is joined to with it. */
  function advance(by: number): void {
    if (went.stuck) return
    crankTurn += by
    if (crankTurn - sounded > 0.55) {
      sounded = crankTurn
      host.play(went.speed.size > 1 ? 'cog' : 'tick')
    }
    settle()
  }
  function strain(): void {
    for (const p of all) {
      const id = idOf(p)
      if (id !== null && went.speed.has(id)) p.shake = Math.max(p.shake, 0.9)
    }
  }
  function puff(t: number): void {
    // out of the cog in the ring that is nearest to whoever turns it
    const from = went.speed
    const it = loose.filter((p) => from.has(idOf(p) ?? -1)).toSorted((a, b) => b.at.y - a.at.y)[0]
    const { x, y } = (it ?? ends.crank).at
    puffs.innerHTML =
      t >= 1 || t <= 0
        ? ''
        : Array.from({ length: 7 }, (_, i) => {
            const u = Math.max(0, Math.min(1, t * 1.5 - i * 0.07))
            const s = Math.sin(u * Math.PI)
            return u <= 0 || u >= 1
              ? ''
              : oval(
                  x + (i - 3) * (12 + u * 20),
                  y - 26 - u * (96 + (i % 3) * 22),
                  s * (20 + (i % 2) * 9),
                  s * (18 + (i % 2) * 8),
                  { fill: '#ffffff', ink: '#8fa3b0', w: 4 },
                )
          }).join('')
  }
  function jam(): void {
    host.begun()
    played = true
    pose = 'waits'
    const at = crankTurn
    stage.say('The cogs are joined in a ring, and nothing can turn. They strain and stop.')
    stage.react([
      { at: 0, for: 0.5, show: strain, sound: () => host.play('creak') },
      {
        at: 0,
        for: 0.7,
        show: (t) => {
          crankTurn = at + Math.sin(t * Math.PI * 5) * 0.05 * (1 - t)
        },
      },
      { at: 0.3, for: 1.5, show: puff, sound: () => host.play('steam') },
    ])
  }
  /** A tap on the crank: one turn of it, and what comes of it. */
  function turnOnce(): void {
    if (danced) return onward()
    host.begun()
    played = true
    picked = null
    drawPegs()
    label()
    const how = outcome(now)
    if (how === 'stuck') return jam()
    const from = crankTurn
    if (how === 'dances') return dance(from)
    if (how === 'still') {
      const n = went.speed.size - 1
      stage.say(
        n
          ? `${String(n)} ${n === 1 ? 'cog turns' : 'cogs turn'} with it, but not hers.`
          : 'It turns, and nothing else does.',
      )
    } else stage.say('She turns the other way from her arrow, and covers her eyes.')
    stage.react(
      [
        {
          at: 0,
          for: 1.7,
          show: (t) => {
            if (how === 'hides' && t > 0.12) pose = 'hides'
            goTo(from + ease(t) * TAU)
          },
        },
        ...(how === 'hides'
          ? [
              { at: 0.4, sound: () => host.play('sigh') },
              { at: 2.4, show: () => { pose = 'waits' } }, // prettier-ignore
            ]
          : []),
      ],
      () => {
        drawPegs()
        label()
      },
    )
  }
  const goTo = (to: number): void => {
    if (to > crankTurn) advance(to - crankTurn)
  }
  function dance(from: number): void {
    danced = true
    host.write(write(now))
    drawPegs()
    label()
    const joined = all.filter((p) => went.speed.has(idOf(p) ?? -1))
    stage.say(
      'She turns the way of her arrow, puts up her arms and dances! Press for another bench.',
    )
    const steps: Step[] = [
      {
        at: 0,
        for: 3.6,
        show: (t) => {
          if (t > 0.08) pose = 'dances'
          beat = t * 5
          goTo(from + (t < 0.15 ? (t * t) / 0.3 : t - 0.075) * TAU * 2.4)
        },
      },
      { at: 0.35, sound: () => host.play('dance') },
      { at: 2.1, sound: () => host.play('star') },
      // everything on the bench chimes
      ...joined.map((p, i) => ({
        at: 0.5 + i * 0.26,
        for: 0.5,
        show: (t: number) => {
          p.lift = Math.sin(t * Math.PI) * 0.5
        },
        sound: () => host.play('stone', Math.min(9, i + 2)),
      })),
    ]
    stage.react(
      steps,
      () => {
        quiet = 0
        chevron()
      },
      1.2,
    )
  }
  /** After the dance: that there is more. */
  function chevron(): void {
    const [x, y] = [TABLE_W / 2, TOP + TABLE_H - 22]
    puffs.innerHTML = danced
      ? rect(x - 62, y - 34, 124, 68, 34, { fill: '#6cc06a', w: 6 }) +
        path(`M${round(x - 22)} ${round(y)}h40m-17 -17l17 17l-17 17`, { ink: '#ffffff', w: 10 })
      : ''
  }

  // ── by hand ──
  let wind: { a: number; went: number } | null = null
  const cogAt = (p: Point): number | null => {
    const over = loose
      .map((c, i) => ({
        i,
        d: Math.hypot(p.x - c.at.x, (p.y - c.at.y) / FLAT) / ((c.teeth + TOOTH.out) * U),
        far: Math.hypot(p.x - c.at.x, (p.y - c.at.y) / FLAT),
      }))
      .filter(({ d, far }) => d < 1.04 || far < 30 * stage.view().dp)
      .toSorted((a, b) => a.d - b.d)
    return over[0]?.i ?? null
  }
  const pegAt = (p: Point, most: number): number | null => {
    const near = bench()
      .pegs.map((at, i) => {
        const { x, y } = onTable(at)
        return { i, d: Math.hypot(p.x - x, (p.y - y) / FLAT) }
      })
      .toSorted((a, b) => a.d - b.d)[0]
    return near && near.d < most ? near.i : null
  }
  const aroundCrank = (p: Point): number =>
    Math.atan2((p.y - ends.crank.at.y) / FLAT, p.x - ends.crank.at.x)
  const onCrank = (p: Point): boolean =>
    Math.hypot(p.x - ends.crank.at.x, (p.y + 16 - ends.crank.at.y) / FLAT) < (ENDS + 3) * U
  let grabbed: { i: number | null; crank: boolean; at: Point } | null = null
  stage.finger({
    down(p) {
      if (danced) {
        grabbed = null
        return
      }
      const i = cogAt(p)
      const turn = onCrank(p)
      grabbed = { i: turn ? null : i, crank: turn, at: p }
      if (turn) wind = { a: aroundCrank(p), went: 0 }
      else if (i !== null) {
        const c = loose[i]
        if (c) held = { i, dx: c.at.x - p.x, dy: c.at.y - p.y, peg: null }
        picked = picked === i ? i : picked
      }
    },
    move(p) {
      if (wind) {
        const a = aroundCrank(p)
        let by = a - wind.a
        by -= Math.round(by / TAU) * TAU
        wind.a = a
        host.begun()
        played = true
        if (went.stuck) {
          if (by > 0.02 && !stage.reacting()) jam()
          return
        }
        if (by < 0) {
          // it only goes one way (CG-102): pulled the other way it clicks
          if (by < -0.03 && quiet <= 0) {
            quiet = 0.14
            host.play('tick')
            ends.crank.shake = Math.max(ends.crank.shake, 0.35)
          }
          return
        }
        advance(Math.min(by, 0.6))
        stirred += by
        const how = outcome(now)
        if (how === 'hides') pose = 'hides'
        if (how === 'dances' && stirred > 1.4) {
          wind = null
          stirred = 0
          dance(crankTurn)
        }
        return
      }
      if (!held) return
      const c = loose[held.i]
      if (!c) return
      if (c.node.parentNode !== air) {
        host.begun()
        played = true
        picked = null
        air.append(c.node)
        host.play('peg')
        drawPegs()
        label()
      }
      c.at = { x: p.x + held.dx, y: p.y + held.dy - 14 }
      held.peg = pegAt({ x: c.at.x, y: c.at.y - 26 }, 74)
    },
    up(p, far) {
      const mine = grabbed
      grabbed = null
      // the finger that turned the crank until she danced doesn't also send her off
      if (danced) return mine ? undefined : onward()
      if (wind) {
        wind = null
        if (!far) return turnOnce()
        if (pose === 'hides') {
          stage.say('She turns the other way from her arrow, and covers her eyes.')
          host.play('sigh')
          stage.react([{ at: 0.9, show: () => { pose = 'waits' } }]) // prettier-ignore
        }
        return
      }
      const drag = held
      held = null
      if (drag && far) {
        const c = loose[drag.i]
        if (c) flat.append(c.node)
        return put(drag.i, drag.peg)
      }
      const [x, y, w, h] = trayBox
      const inTray = p.x > x && p.x < x + w && p.y > y && p.y < y + h
      // one picked off its peg goes back, whatever else lies there where the tray is tapped
      if (inTray && picked !== null && now.on.includes(picked)) return put(picked, null)
      const peg = pegAt(p, Math.max(46, 26 * stage.view().dp))
      if (picked !== null && peg !== null && now.on[peg] !== picked) return tapPeg(peg)
      if (mine?.i !== null && mine) return pick(picked === mine.i ? null : mine.i)
      if (peg !== null) return tapPeg(peg)
      if (inTray) {
        if (picked !== null) return put(picked, null)
        return rattle()
      }
      const her = ends.dancer.at
      if (Math.abs(p.x - her.x) < 60 && p.y < her.y + 60 && p.y > her.y - 170) {
        host.play('hop')
        ends.dancer.shake = 0.5
        return stage.say(tells())
      }
      if (picked !== null) return pick(null)
      host.play('tick')
    },
    cancel() {
      if (held) {
        const c = loose[held.i]
        if (c) flat.append(c.node)
      }
      held = wind = grabbed = null
      drawPegs()
    },
  })

  join()
  settle()
  built = true
  lay()
  label()
  stage.frame((dt, t) => {
    let busy = held !== null || wind !== null
    quiet = Math.max(0, quiet - dt)
    if (!wind) stirred = 0
    const call = !played && !host.calm
    loose.forEach((p, i) => {
      const mine = held?.i === i
      if (!mine) {
        const [x, y] = [near(p.at.x, p.to.x, dt, 16), near(p.at.y, p.to.y, dt, 16)]
        p.at = host.calm ? p.to : { x, y }
      }
      const up = picked === i || (mine && p.node.parentNode === air) ? 1 : 0
      // one after another they hop in the tray, to be picked up (TG-25)
      const hop = call ? Math.max(0, Math.sin(t * 2.2 - i * 0.7)) ** 6 * 0.55 : 0
      if (!stage.reacting()) p.lift = host.calm ? up : near(p.lift, Math.max(up, hop), dt, 18)
      busy ||= p.at.x !== p.to.x || p.at.y !== p.to.y || p.lift !== up
    })
    for (const p of all) {
      p.shake = host.calm ? 0 : Math.max(0, p.shake - dt * 2.2)
      busy ||= p.shake > 0
      place(p)
    }
    drawCrank()
    drawDoll()
    if (danced && !stage.reacting() && !host.calm) {
      beat += dt * 0.5
      puffs.setAttribute('transform', `translate(0 ${round(Math.abs(Math.sin(t * 2.4)) * -7)})`)
      return true
    }
    puffs.removeAttribute('transform')
    return busy || call
  })

  return stage.game({
    rest() {
      held = wind = grabbed = null
      picked = null
      stage.hurry()
      drawPegs()
      label()
    },
  })
}
