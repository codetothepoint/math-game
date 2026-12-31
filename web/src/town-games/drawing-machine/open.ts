// The drawing machine up close (specs/games/w04-hearthbake.md HG-801 to HG-806).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, line, oval, path, word } from '../draw.ts'
import { bricks, grass } from '../scene.ts'
import { makeStage, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  again,
  COGS,
  crank,
  fit,
  type Machine,
  middleOf,
  NEW,
  onSlate,
  pen,
  read,
  RINGS,
  spin,
  type Star,
  starOf,
  wipe,
  write,
} from './machine.ts'

/** Units to a tooth of radius: the same for every cog, so every small one fits every ring (HG-801). */
const TOOTH = 4.3
const STAR = 236
const CELL = 90 // a finger's width in the smallest window a phone has (TG-24)
const CHALK = ['#ffd9e2', '#ffe27a', '#8fe0d2', '#b9d3ff', '#ffb98a', '#d9f29a'] as const
const COLOUR: Readonly<Record<number, string>> = {
  6: '#e98a5b',
  8: '#8c7ae6',
  9: '#45bdb1',
  10: '#ef6f8a',
  12: '#7cb955',
  15: '#5b9fc9',
}
const WIDE = {
  size: [1070, 620],
  slate: { x: 316, y: 310 },
  deck: { x: 790, y: 160 },
  sum: { x: 990, y: 150 },
  grid: { x: 652, y: 334 },
  crank: { x: 996, y: 404 },
  sponge: { x: 996, y: 545 },
} as const
const TALL = {
  size: [620, 1060],
  slate: { x: 310, y: 310 },
  deck: { x: 160, y: 778 },
  sum: { x: 160, y: 978 },
  grid: { x: 340, y: 634 },
  crank: { x: 392, y: 984 },
  sponge: { x: 540, y: 984 },
} as const

/** A wheel of so many teeth; `out` 1 for teeth that stick out, -1 for a ring's, which stick in. */
function teeth(n: number, out: 1 | -1, unit = TOOTH): string {
  const points: [number, number][] = []
  for (let i = 0; i < n; i++)
    for (const [turn, up] of [
      [-0.3, -1],
      [-0.16, 1],
      [0.16, 1],
      [0.3, -1],
    ] as const) {
      // A small cog's tooth points up at the start, into the ring's gap there.
      const a = (2 * Math.PI * (i + turn + (out < 0 ? 0.5 : 0))) / n
      const r = n * unit + out * up * unit * 0.95
      points.push([r * Math.sin(a), -r * Math.cos(a)])
    }
  return line(points)
}
const small = (n: number, unit = TOOTH): string =>
  path(teeth(n, 1, unit), { fill: COLOUR[n] ?? '#ccc', w: 4 })
const ringOf = (n: number, unit = TOOTH): string => {
  const r = n * unit + unit * 2.6
  const round = `M${String(-r)} 0A${String(r)} ${String(r)} 0 1 0 ${String(r)} 0A${String(r)} ${String(r)} 0 1 0 ${String(-r)} 0Z`
  return path(round + teeth(n, -1, unit), { fill: '#e9b95a', w: 4, more: 'fill-rule="evenodd"' })
}
/** Every star as a line, with how much of it has been drawn by each point of the way. */
function trace(ring: number, cog: number): { d: string; upTo(part: number): number } {
  const { laps } = starOf(ring, cog)
  const n = 72 * laps
  const points = Array.from({ length: n + 1 }, (_, i) => onSlate(ring, cog, (i / n) * laps))
  const far = [0]
  points.forEach(([x, y], i) => {
    const q = points[i - 1]
    if (q) far.push((far[i - 1] ?? 0) + Math.hypot(x - q[0], y - q[1]))
  })
  const all = far[n] ?? 1
  return {
    d: line(
      points.map(([x, y]) => [x * STAR, y * STAR]),
      false,
    ),
    upTo(part) {
      const k = Math.min(n, Math.max(0, part * n))
      const i = Math.floor(k)
      const a = far[i] ?? all
      return (a + ((far[i + 1] ?? all) - a) * (k - i)) / all
    },
  }
}
/** The pair of cogs that draws a star, for drawing one that was finished earlier. */
const pairOf = (star: Star): [number, number] => {
  for (const r of RINGS)
    for (const c of COGS) {
      const s = starOf(r, c)
      if (s.points === star.points && s.laps === star.laps) return [r, c]
    }
  return [24, 9]
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let m: Machine = was ?? NEW
  let set: typeof WIDE | typeof TALL = WIDE
  let played = was !== null
  let auto: -1 | 0 | 1 = 0 // the crank turning by itself, on or back
  let turned = m.turn * starOf(m.ring, m.cog).laps // the crank's own angle, in turns
  let flash = 0
  let knock = 0
  let saving = 0
  let written = write(m)
  const save = (): void => {
    const text = write(m)
    if (text !== written) host.write(text)
    written = text
  }

  const at = (p: Point): string => `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`
  const stage = makeStage(box, host, {
    name: 'Drawing machine',
    wide: WIDE.size,
    tall: TALL.size,
    layout(v) {
      set = v.tall ? TALL : WIDE
      const [w, h] = set.size
      wall.innerHTML =
        // a bench on the grass, at the foot of the clock tower
        grass(v, v.top - 10) +
        bricks(v, -62) +
        rect(-26, -30, w + 52, h + 60, 18, { fill: '#eed0a0' }) +
        Array.from({ length: Math.floor(h / 74) }, (_, i) =>
          path(`M-22 ${String(44 + i * 74)}H${String(w + 22)}`, { ink: '#dfbb85', w: 4 }),
        ).join('') +
        rect(set.slate.x - 296, set.slate.y - 296, 592, 592, 30, { fill: '#9a6a3c', w: 6 }) +
        rect(set.slate.x - 268, set.slate.y - 268, 536, 536, 16, { fill: '#35504d' })
      slate.setAttribute('transform', at(set.slate))
      deck.setAttribute('transform', at(set.deck))
      sum.setAttribute('transform', at(set.sum))
      handle.setAttribute('transform', at(set.crank))
      sponge.setAttribute('transform', at(set.sponge))
      choices.setAttribute('transform', at(set.grid))
      ;[...COGS, ...RINGS].forEach((_, i) => {
        const [x, y] = [set.grid.x + (i % 3) * CELL, set.grid.y + Math.floor(i / 3) * CELL]
        picks[i]?.at(x + 2, y + 2, CELL - 4, CELL - 4)
      })
      backKey.at(set.crank.x - 66, set.crank.y - 66, 66, 132)
      turnKey.at(set.crank.x, set.crank.y - 66, 66, 132)
      wipeKey.at(set.sponge.x - 50, set.sponge.y - 38, 100, 76)
      dress()
      draw()
    },
  })
  const wall = stage.group()
  const slate = stage.group()
  const done = stage.group(slate)
  const fresh = stage.group(slate)
  const choices = stage.group()
  const sum = stage.group()
  const handle = stage.group()
  const sponge = stage.group(
    undefined,
    rect(-44, -24, 88, 54, 14, { fill: '#f7c04a' }) +
      [
        [-26, -6, 6],
        [-4, 8, 5],
        [18, -8, 7],
        [28, 12, 4],
        [-20, 16, 4],
      ]
        .map(([x = 0, y = 0, r = 0]) => oval(x, y, r, r * 0.8, { fill: '#dc9d2c', w: 0 }))
        .join(''),
  )
  const deck = stage.group()
  const ring = stage.group(deck)
  const cog = stage.group(deck)
  const arm = stage.group()

  let way = trace(m.ring, m.cog)
  /** Redraws what only changes with a choice or a finished star. */
  function dress(): void {
    way = trace(m.ring, m.cog)
    ring.innerHTML =
      oval(0, 0, m.ring * TOOTH, m.ring * TOOTH, { fill: '#6b4a2b', w: 0 }) + ringOf(m.ring)
    cog.innerHTML =
      small(m.cog) +
      oval(0, 0, 6, 6, { fill: '#ffd35c', w: 3 }) +
      word(0, m.cog * TOOTH * 0.42 + 8, Math.min(26, 10 + m.cog * 1.4), String(m.cog))
    // What the numbers count, as big as can be read in every window.
    const teethSize = Math.min(32, Math.max(23, 13.3 * stage.view().dp))
    sum.innerHTML =
      rect(-56, -73, 112, 157, 18, { fill: '#fff8e4' }) +
      word(0, -23, 46, String(m.cog)) +
      path('M-34 -10H34', { w: 7 }) +
      word(0, 37, 46, String(m.ring)) +
      word(0, 70, teethSize, 'teeth')
    done.innerHTML = m.stars
      .map((s, i) =>
        path(trace(...pairOf(s)).d, {
          ink: CHALK[s.chalk] ?? '#fff',
          w: 4.5,
          more: `opacity="${i === m.stars.length - 1 ? '1' : '.62'}"`,
        }),
      )
      .join('')
    fresh.innerHTML = path(way.d, {
      ink: CHALK[m.chalk] ?? '#fff',
      w: 6,
      more: 'pathLength="1" stroke-dasharray="0 2"',
    })
    choices.innerHTML = [...COGS, ...RINGS]
      .map((n, i) => {
        const mine = i < COGS.length ? n === m.cog : n === m.ring
        const [x, y] = [(i % 3) * CELL + CELL / 2, Math.floor(i / 3) * CELL + CELL / 2]
        const unit = i < COGS.length ? 1.25 + 4 / n : 0.95
        return (
          rect(x - 38, y - 38, 76, 76, 16, {
            fill: mine ? '#ffd35c' : '#fff8e4',
            w: mine ? 6 : 4,
            ink: mine ? undefined : '#b98c4e',
          } as Parameters<typeof rect>[5]) +
          `<g transform="translate(${String(x)} ${String(y)})">${i < COGS.length ? small(n, unit) : ringOf(n, unit)}</g>` +
          word(x, y + 9, 25, String(n), i < COGS.length ? '#fff' : '#2b2230').replace(
            '<text',
            i < COGS.length
              ? '<text stroke="#2b2230" stroke-width="5" stroke-linejoin="round" paint-order="stroke"'
              : '<text',
          )
        )
      })
      .join('')
    ;[...COGS, ...RINGS].forEach((n, i) => {
      picks[i]?.pressed(i < COGS.length ? n === m.cog : n === m.ring)
    })
  }
  function draw(): void {
    const { laps } = starOf(m.ring, m.cog)
    const lap = m.turn * laps
    const [cx, cy] = middleOf(m.ring, m.cog, lap)
    const angle = (spin(m.ring, m.cog, lap) * 180) / Math.PI
    cog.setAttribute(
      'transform',
      `translate(${(cx * TOOTH).toFixed(2)} ${(cy * TOOTH).toFixed(2)}) rotate(${angle.toFixed(2)})`,
    )
    fresh.firstElementChild?.setAttribute('stroke-dasharray', `${way.upTo(m.laid).toFixed(4)} 2`)
    // The arm holds the pen on the cog at one end and the chalk on the slate at the other.
    const [px, py] = pen(m.ring, m.cog, lap)
    const [sx, sy] = onSlate(m.ring, m.cog, lap)
    const a = { x: set.deck.x + px * TOOTH, y: set.deck.y + py * TOOTH }
    const b = { x: set.slate.x + sx * STAR, y: set.slate.y + sy * STAR }
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const bend = Math.sqrt(Math.max(0, 400 ** 2 - (far / 2) ** 2)) * 0.5
    // Its elbow keeps off the cogs to choose from.
    const side = set === WIDE ? -bend : bend
    const elbow = {
      x: (a.x + b.x) / 2 + ((b.y - a.y) / far) * side,
      y: (a.y + b.y) / 2 - ((b.x - a.x) / far) * side,
    }
    const rod = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${elbow.x.toFixed(1)} ${elbow.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    arm.innerHTML =
      path(rod, { w: 15 }) +
      path(rod, { w: 7, ink: '#c9d3df' }) +
      oval(elbow.x, elbow.y, 11, 11, { fill: '#8fa0c0', w: 4 }) +
      oval(a.x, a.y, 8, 8, { fill: '#fff', w: 4 }) +
      oval(b.x, b.y, 10, 10, { fill: CHALK[m.chalk] ?? '#fff', w: 4 })
    const t = turned * 360
    handle.innerHTML =
      oval(0, 0, 58, 58, { fill: '#c98e4e' }) +
      oval(0, 0, 46, 46, { fill: '#dfa968', w: 0 }) +
      `<g transform="rotate(${(t % 360).toFixed(1)})">${path('M0 0V-44', { w: 20 })}${path('M0 0V-44', { w: 11, ink: '#8fa0c0' })}${oval(0, -46, 19, 19, { fill: '#e0564a' })}${oval(-5, -51, 5, 4, { fill: '#ffb3aa', w: 0 })}</g>` +
      oval(0, 0, 10, 10, { fill: '#ffd35c', w: 4 })
    const glow = host.calm ? 0 : flash
    slate.setAttribute('opacity', String(1 - 0.25 * Math.abs(Math.sin(glow * 12)) * glow))
  }

  let clicks = 0
  function go(laps: number): void {
    if (!laps) return
    played = true
    host.begun()
    const same = again(m)
    const before = m
    const next = crank(m, laps)
    // The crank stops where the pen does: at the start of the star, or as it closes.
    turned += next.stars !== m.stars ? laps : (next.turn - m.turn) * starOf(m.ring, m.cog).laps
    m = next
    const click = Math.floor(turned * 8)
    if (click !== clicks) host.play('tick')
    clicks = click
    if (m.stars === before.stars) {
      if (saving <= 0) saving = 0.4
      return
    }
    // The star has closed (HG-805).
    auto = 0
    flash = 1
    host.play(same ? 'shine' : 'star')
    save()
    dress()
    const { points } = starOf(m.ring, m.cog)
    stage.say(
      same
        ? 'The very same star, line on line. The whole slate rings.'
        : `A star with ${String(points)} points.`,
    )
  }
  function choose(i: number): void {
    const next = i < COGS.length ? { cog: COGS[i] ?? 9 } : { ring: RINGS[i - COGS.length] ?? 24 }
    const now = fit(m, next)
    host.play(now === m ? 'hover' : 'cog')
    if (now === m) return
    m = now
    auto = 0
    turned = 0
    clicks = 0
    dress()
    save()
    stage.say(`${String(m.cog)} in ${String(m.ring)}.`)
  }
  function clean(): void {
    m = wipe(m)
    auto = 0
    host.play('sponge')
    dress()
    save()
    stage.say('The slate is clean.')
  }
  /** HG-804: by itself, on to the end of the star or back to its start; again, and it stops. */
  function toggle(way: -1 | 1): void {
    auto = auto ? 0 : m.turn > 0 ? way : 1
    played = true
    stage.say(auto ? (auto > 0 ? 'The machine draws.' : 'The pen rolls back.') : 'It stops.')
  }
  const picks = [...COGS, ...RINGS].map((n, i) =>
    stage.key(
      i < COGS.length ? `Small cog, ${String(n)} teeth` : `Ring, ${String(n)} teeth`,
      () => {
        choose(i)
      },
    ),
  )
  const backKey = stage.key('Turn the crank back', () => {
    toggle(-1)
  })
  const turnKey = stage.key('Turn the crank', () => {
    toggle(1)
  })
  for (const { node } of [backKey, turnKey])
    node.addEventListener('keydown', (e) => {
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
      if (!way) return
      e.preventDefault()
      e.stopPropagation()
      auto = 0
      go(way / 8)
      stage.wake()
    })
  const wipeKey = stage.key('Wipe the slate', clean)

  // ── a finger on the crank goes round with it ──
  let grip: number | null = null
  const around = (p: Point): number => Math.atan2(p.y - set.crank.y, p.x - set.crank.x)
  /** The cog under a finger: the nearest one, if the finger is on it or within half a finger of its middle. */
  const cell = (p: Point): number => {
    const reach = Math.max(CELL / 2, 24 * stage.view().dp)
    const at = (v: number, from: number): number =>
      Math.min(2, Math.max(0, Math.floor((v - from) / CELL)))
    const [i, j] = [at(p.x, set.grid.x), at(p.y, set.grid.y)]
    const [x, y] = [set.grid.x + (i + 0.5) * CELL, set.grid.y + (j + 0.5) * CELL]
    return Math.abs(p.x - x) <= reach && Math.abs(p.y - y) <= reach ? j * 3 + i : -1
  }
  stage.finger({
    down(p) {
      grip = Math.hypot(p.x - set.crank.x, p.y - set.crank.y) < 92 ? around(p) : null
    },
    move(p) {
      if (grip === null) return
      auto = 0
      const now = around(p)
      const by = Math.atan2(Math.sin(now - grip), Math.cos(now - grip))
      grip = now
      go(by / (2 * Math.PI))
    },
    up(p, far) {
      const held = grip !== null
      grip = null
      if (far) return
      if (held) toggle(p.x < set.crank.x ? -1 : 1)
      else if (cell(p) >= 0) choose(cell(p))
      else if (Math.abs(p.x - set.sponge.x) < 60 && Math.abs(p.y - set.sponge.y) < 50) clean()
      else {
        // TG-04: a knock on the slate or anything else rattles the cogs.
        knock = 1
        host.play('cog')
      }
    },
    cancel() {
      grip = null
    },
  })
  stage.frame((dt, t) => {
    if (auto) go(auto * dt * (0.35 + starOf(m.ring, m.cog).laps * 0.16))
    if (auto < 0 && m.turn === 0) auto = 0
    knock = Math.max(0, knock - dt * 2.2)
    deck.setAttribute(
      'transform',
      `${at(set.deck)} rotate(${(host.calm ? 0 : Math.sin(knock * 30) * knock * 5).toFixed(2)})`,
    )
    flash = Math.max(0, flash - dt * 1.1)
    if (saving > 0 && (saving -= dt) <= 0) save()
    draw()
    // TG-25: the crank rocks a little until it has been turned.
    if (!played && !host.calm && !grip)
      handle.setAttribute(
        'transform',
        `${at(set.crank)} rotate(${(14 * Math.max(0, Math.sin(t * 2.4)) ** 3).toFixed(1)})`,
      )
    else handle.setAttribute('transform', at(set.crank))
    return auto !== 0 || flash > 0 || knock > 0 || saving > 0 || (!played && !host.calm)
  })

  return stage.game({
    rest() {
      auto = 0
      save()
    },
  })
}
