// The sliding picture up close (specs/games/w04-hearthbake.md HG-1601 to HG-1605).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, path } from '../draw.ts'
import { ease, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { alive, LIVELY, NAMES, PICTURES, type Shape, SIZE } from './pictures.ts'
import { gapOf, isWhole, mix, pictureOf, push, read, side, type Slide, write } from './slide.ts'

const EDGE = 34 // the stone round the picture
const ROWS = {
  3: ['top', 'middle', 'bottom'],
  4: ['top', 'second', 'third', 'bottom'],
} as const
const COLUMNS = {
  3: ['left', 'middle', 'right'],
  4: ['left', 'second', 'third', 'right'],
} as const

const shape = (s: Shape): string =>
  path(s.d, { ...(s.fill && { fill: s.fill }), ...(s.ink && { ink: s.ink }), w: s.w })

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Slide = was ?? { ...mix(0), still: true }
  if (!was) host.write(write(now)) // the same mix is there the next time
  let played = was !== null && !was.still
  /** Seconds since the picture came alive; past the end, it rests. */
  let lively = LIVELY

  const stage = makeStage(box, host, {
    name: 'Sliding picture',
    wide: [SIZE + 2 * EDGE, SIZE + 2 * EDGE],
    tall: [SIZE + 2 * EDGE, SIZE + 2 * EDGE],
    layout(v) {
      // the square's paving, all round
      const slabs: string[] = []
      for (let y = Math.floor(v.top / 96) - 1; y * 96 < v.bottom; y++)
        for (let x = Math.floor(v.left / 150) - 1; x * 150 < v.right; x++)
          slabs.push(
            rect(x * 150 + (y % 2 ? 75 : 0), y * 96, 144, 90, 12, {
              fill: ['#f6dba6', '#fbe5b8', '#f2d298'][Math.abs(x * 5 + y * 3) % 3] ?? '#f6dba6',
              w: 0,
            }),
          )
      paving.innerHTML =
        rect(v.left, v.top, v.right - v.left, v.bottom - v.top, 0, { fill: '#e0bd7f', w: 0 }) +
        slabs.join('')
      lay()
    },
  })
  const paving = stage.group()
  stage.group(
    undefined,
    rect(0, 0, SIZE + 2 * EDGE, SIZE + 2 * EDGE, 26, { fill: '#c9a26a', w: 6 }) +
      rect(EDGE - 8, EDGE - 8, SIZE + 16, SIZE + 16, 12, { fill: '#8d6a42', w: 5 }),
  )
  const board = stage.group()
  board.setAttribute('transform', `translate(${String(EDGE)} ${String(EDGE)})`)
  const defs = stage.group(board)
  const whole = stage.group(board)
  whole.setAttribute('clip-path', 'url(#all)')
  const bed = stage.group(board)

  interface Tile {
    readonly node: SVGGElement
    x: number
    y: number
  }
  let tiles: Tile[] = []
  const keys: ReturnType<typeof stage.key>[] = []
  let n = side(now.tiles)
  const long = (): number => SIZE / n
  const spot = (place: number): Point => ({
    x: (place % n) * long(),
    y: Math.floor(place / n) * long(),
  })

  /** Cuts the picture that shows into its tiles. */
  function cut(): void {
    n = side(now.tiles)
    const picture = PICTURES[pictureOf(now)] ?? []
    defs.innerHTML =
      `<defs><g id="picture">${picture.map(shape).join('')}</g><clipPath id="tile">` +
      `<rect x="2" y="2" width="${String(long() - 4)}" height="${String(long() - 4)}" rx="9"/></clipPath>` +
      `<clipPath id="all"><rect width="${String(SIZE)}" height="${String(SIZE)}" rx="10"/></clipPath></defs>`
    whole.innerHTML = picture
      .map((s) => `<g${s.part ? ` data-part="${s.part}"` : ''}>${shape(s)}</g>`)
      .join('')
    bed.innerHTML = ''
    tiles = now.tiles.map((_, tile) => {
      const { x, y } = spot(tile)
      const node = stage.group(
        bed,
        `<g clip-path="url(#tile)"><use href="#picture" x="${String(-x)}" y="${String(-y)}"/></g>` +
          rect(2, 2, long() - 4, long() - 4, 9, { w: 5 }) +
          path(`M12 ${String(long() - 16)}V20Q12 12 20 12H${String(long() - 16)}`, {
            ink: '#ffffff',
            w: 4,
            more: 'opacity=".55"',
          }),
      )
      return { node, ...spot(now.tiles.indexOf(tile)) }
    })
    for (const k of keys.splice(n * n)) k.node.remove()
    while (keys.length < n * n) {
      const place = keys.length
      keys.push(
        stage.key('', () => {
          tap(place)
        }),
      )
    }
    lay()
    label()
  }
  function lay(): void {
    keys.forEach((k, place) => {
      const { x, y } = spot(place)
      k.at(EDGE + x, EDGE + y, long(), long())
    })
  }
  const where = (place: number): string =>
    `${ROWS[n as 3 | 4][Math.floor(place / n)] ?? ''} row, ${COLUMNS[n as 3 | 4][place % n] ?? ''}`
  function label(): void {
    const done = isWhole(now.tiles)
    // Mended, one key is enough: the one a keyboard is on, or it would be left on a dead one.
    const on = Math.max(
      0,
      keys.findIndex((k) => k.node === stage.scope.root.activeElement),
    )
    now.tiles.forEach((tile, place) => {
      const gap = tile === n * n - 1
      keys[place]?.name(
        done
          ? `The picture is mended: ${NAMES[pictureOf(now)] ?? ''}. Mix the next one`
          : `${where(place)}: ${gap ? 'the gap' : `tile ${String(tile + 1)}`}`,
      )
      keys[place]?.on(done ? place === on : true)
    })
  }

  // ── moves ──
  function tap(place: number): void {
    if (isWhole(now.tiles)) return next()
    if (!slide(place)) {
      host.play('tick')
      if (place !== gapOf(now.tiles)) shaken = { tile: now.tiles[place] ?? 0, by: 1 }
    }
  }
  /** Slides that tile, and any between it and the gap (HG-1601). */
  function slide(place: number): boolean {
    const after = push(now.tiles, place)
    if (!after) return false
    played = true
    const moved = now.tiles[place] ?? 0
    now = isWhole(after)
      ? { tiles: after, mended: now.mended + 1 }
      : { tiles: after, mended: now.mended }
    host.write(write(now))
    host.play('slide')
    label()
    if (isWhole(now.tiles)) mendedNow()
    else stage.say(`Tile ${String(moved + 1)}: ${where(now.tiles.indexOf(moved))}.`)
    stage.wake()
    return true
  }
  /** HG-1604: the last tile drops in, and the picture comes alive. */
  function mendedNow(): void {
    stage.say(`Mended: ${NAMES[pictureOf(now)] ?? ''}.`)
    const last = tiles[n * n - 1]
    stage.react([
      {
        at: 0.25,
        for: 0.35,
        show(t) {
          dropped = t
          if (last) put(last, 1.5 - 0.5 * ease(t))
        },
      },
      {
        at: 0.6,
        sound: () => {
          host.play('clack')
        },
      },
      {
        at: 0.75,
        show() {
          lively = 0
          come = true
        },
        sound: () => {
          host.play('star')
        },
      },
      { at: 0.8, for: LIVELY },
    ])
  }
  function next(): void {
    now = mix(now.mended)
    host.write(write(now))
    lively = LIVELY
    dropped = 0
    come = false
    // The tiles start where they were, whole, and slide to where they were mixed to.
    cut()
    tiles.forEach((t, tile) => Object.assign(t, spot(tile)))
    host.play('mix')
    stage.say(`The next picture has ${String(n * n - 1)} tiles.`)
    stage.wake()
  }
  let dropped = isWhole(now.tiles) ? 1 : 0
  let come = isWhole(now.tiles) // the whole picture shows, in place of its tiles
  let shaken = { tile: 0, by: 0 }
  function put(t: Tile, scale = 1): void {
    const half = long() / 2
    t.node.setAttribute(
      'transform',
      `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})${scale === 1 ? '' : ` translate(${String(half)} ${String(half)}) scale(${scale.toFixed(3)}) translate(${String(-half)} ${String(-half)})`}`,
    )
  }

  // ── by hand ──
  let hand: { place: number; by: number } | null = null
  const placeAt = (p: Point): number | null => {
    const [x, y] = [Math.floor((p.x - EDGE) / long()), Math.floor((p.y - EDGE) / long())]
    return x >= 0 && y >= 0 && x < n && y < n ? y * n + x : null
  }
  /** Which way a tile goes to the gap: a step along, a step down, or none. */
  function way(place: number): Point {
    const gap = gapOf(now.tiles)
    if (Math.floor(place / n) === Math.floor(gap / n)) return { x: Math.sign(gap - place), y: 0 }
    if (place % n === gap % n) return { x: 0, y: Math.sign(gap - place) }
    return { x: 0, y: 0 }
  }
  stage.finger({
    down(p) {
      const place = placeAt(p)
      hand = place === null ? null : { place, by: 0 }
    },
    move(p, start) {
      if (!hand || isWhole(now.tiles)) return
      const w = way(hand.place)
      hand.by = Math.max(0, Math.min(1, ((p.x - start.x) * w.x + (p.y - start.y) * w.y) / long()))
      if (hand.by > 0) host.begun()
    },
    up(_, far) {
      const mine = hand
      hand = null
      if (!mine) return
      if (!far) tap(mine.place)
      else if (mine.by > 0.3) slide(mine.place)
      else if (mine.by > 0) host.play('tick')
    },
    cancel() {
      hand = null
    },
  })

  if (isWhole(now.tiles)) host.begun() // nothing to fix
  cut()
  stage.frame((dt, t) => {
    let busy = hand !== null
    const done = isWhole(now.tiles)
    const ahead = hand && hand.by > 0 ? push(now.tiles, hand.place) : null
    const call = !played && !host.calm
    now.tiles.forEach((tile, place) => {
      const one = tiles[tile]
      if (!one) return
      const to: { x: number; y: number } = { ...spot(place) }
      if (ahead) {
        const then = spot(ahead.indexOf(tile))
        if (tile !== n * n - 1) {
          to.x += (then.x - to.x) * (hand?.by ?? 0)
          to.y += (then.y - to.y) * (hand?.by ?? 0)
        }
      }
      const speed = hand ? 40 : 18
      const at = host.calm
        ? to
        : { x: near(one.x, to.x, dt, speed), y: near(one.y, to.y, dt, speed) }
      if (at.x !== to.x || at.y !== to.y) busy = true
      one.x = Math.abs(at.x - to.x) < 0.2 ? to.x : at.x
      one.y = Math.abs(at.y - to.y) < 0.2 ? to.y : at.y
      if (tile === n * n - 1) {
        one.node.setAttribute('visibility', done && dropped > 0 ? 'visible' : 'hidden')
        if (!stage.reacting()) put(one)
        return
      }
      put(one)
      // one that can't slide shakes its head; until something is done, one that can leans a little (TG-25)
      const w = way(place)
      const lean =
        call &&
        Math.abs(w.x) + Math.abs(w.y) > 0 &&
        Math.abs(place - gapOf(now.tiles)) in { 1: 0, [n]: 0 }
          ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.4) > 0.6 ? 7 : 0)
          : 0
      const shake =
        shaken.tile === tile && !host.calm ? Math.sin(shaken.by * 25) * shaken.by * 5 : 0
      if (lean || shake)
        one.node.setAttribute(
          'transform',
          `translate(${(one.x + w.x * lean + shake).toFixed(1)} ${(one.y + w.y * lean).toFixed(1)})`,
        )
    })
    shaken.by = Math.max(0, shaken.by - dt * 3)
    // mended, it is one picture, and for a moment it moves
    const show = done && come
    whole.setAttribute('visibility', show ? 'visible' : 'hidden')
    bed.setAttribute('opacity', show ? '0' : '1')
    if (show) {
      lively = Math.min(LIVELY, lively + dt)
      for (const g of whole.querySelectorAll('[data-part]')) {
        const part = g.getAttribute('data-part') as NonNullable<Shape['part']>
        g.setAttribute('transform', alive(part, host.calm ? LIVELY : lively))
      }
    }
    return busy || call || shaken.by > 0 || lively < LIVELY
  })

  return stage.game({
    rest() {
      stage.hurry()
      lively = LIVELY
      come = isWhole(now.tiles)
      stage.wake()
    },
  })
}
