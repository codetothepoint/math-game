// The number wall up close (specs/games/w04-cogsworth.md CG-1001 to CG-1010): the town's sieve wall from right in front of it, the
// lights that lie on it, and the tile that is raised under a finger. A tile's place here is 100 wide and high.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, INK, line, oval, path, word } from '../draw.ts'
import { fill, grass } from '../scene.ts'
import { ease, type Edges, type Fit, makeStage, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { skyline } from '../wheel.ts'
import {
  cellOf,
  inkOf,
  isAlone,
  isPrime,
  MOST,
  multiples,
  nearest,
  ONE,
  read,
  said,
  tone,
  tune,
  when,
  WIDE,
  write,
} from './wall.ts'

const n1 = (v: number): string => v.toFixed(1)
const TILE = 100
const SIDE = TILE * WIDE
/** Kept clear round the tiles, and for the buttons in the corners, in dp. */
const [EDGE, BAR] = [9, 60]
/** The tiles are as big as they go: between the two buttons, or under them. */
export function fitTo(w: number, h: number, safe: Edges): Fit {
  const [across, down] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const between = Math.min(across - 2 * BAR, down - 2 * EDGE)
  const under = Math.min(across - 2 * EDGE, down - BAR - EDGE)
  return between >= under ? [SIDE, SIDE, BAR, EDGE, EDGE] : [SIDE, SIDE, EDGE, BAR, EDGE]
}
const middle = (n: number): Point => {
  const [column, row] = cellOf(n)
  return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE }
}

// ── the tiles ──
const LINE = '#4a2e1c'
const number = (n: number, size: number, fill: string, edge = ''): string => {
  const s = n === MOST ? Math.min(size, 44) : size // the only one with three digits
  const text = word(0, s * 0.35, s, String(n), fill)
  return (
    (edge && `<g stroke="${edge}" stroke-width="11" stroke-linejoin="round">${text}</g>`) + text
  )
}
const glaze = path('M-31 -14Q-32 -31 -14 -31H6', { ink: 'rgba(255,255,255,.55)', w: 7 })
/** A tile as it is on the wall, its middle at 0. */
const tile = (n: number): string =>
  rect(-45, -45, 90, 90, 13, { fill: tone(n), ink: LINE, w: 5 }) +
  (n === 1 ? rect(-36, -36, 72, 72, 8, { ink: '#f7d774', w: 4 }) : glaze) +
  number(n, 45, inkOf(n))
/** The same one with light on it: a rim, and the number bright. */
const lit = (n: number, glows: boolean): string =>
  (glows
    ? rect(-62, -62, 124, 124, 30, { fill: 'rgba(255,226,110,.42)', w: 0 }) +
      rect(-55, -55, 110, 110, 24, { fill: 'rgba(255,236,150,.5)', w: 0 })
    : '') +
  rect(-46, -46, 92, 92, 16, { fill: '#ffe06a', ink: INK, w: 13 }) +
  rect(-46, -46, 92, 92, 16, { ink: '#fff3a6', w: 7 }) +
  rect(-37, -37, 74, 74, 9, { fill: tone(n), w: 0 }) +
  path('M-28 -14Q-29 -29 -14 -29H8', { ink: 'rgba(255,255,255,.75)', w: 7 }) +
  number(n, 50, '#ffffff', INK)
const star = (r: number, points: number, deep: number): string =>
  line(
    Array.from({ length: points * 2 }, (_, i) => {
      const [a, d] = [(i * Math.PI) / points, i % 2 ? r * deep : r]
      return [Math.sin(a) * d, -Math.cos(a) * d] as const
    }),
  )
const SPARKS = 7
const spark = path(star(18, 4, 0.38), { fill: '#fff7c4', ink: INK, w: 4 })
const sun = path(star(84, 12, 0.78), { fill: '#ffd84d', ink: INK, w: 6 })

// ── the wall ──
const STONE = { fill: '#fdf0cf', ink: '#8a6844', w: 6 }
const BRASS = { fill: '#e8b23c', ink: '#7a5212', w: 5 }
const BAND = ['#2f9c93', '#fff6e0', '#d95b45', '#fbc84a']
const FLOWERS = ['#e0564a', '#ffd45e', '#7fa8ea', '#ff8fa8', '#ffffff', '#b79df0']
function wall(v: View): string {
  const ground = 1130
  const pillar = (x: number): string =>
    rect(x - 48, -100, 96, 1250, 0, STONE) +
    path(`M${n1(x - 16)} -70V1090M${n1(x + 16)} -70V1090`, { ink: '#e3cb9c', w: 6 })
  const net = [-2, -1, 0, 1, 2]
    .map((i) => {
      const k = Math.sqrt(1 - (i / 3) ** 2)
      return `M${n1(500 + i * 35)} ${n1(-250 - k * 64)}V${n1(-250 + k * 64)}M${n1(500 - k * 105)} ${n1(-250 + i * 22)}H${n1(500 + k * 105)}`
    })
    .join('')
  const low = v.bottom > 1010
  // the trees behind it look over its top
  const crowns = [[60, 190], [-80, 150], [250, 130], [780, 150], [985, 200], [1130, 140]] // prettier-ignore
  return (
    (v.top < -90
      ? crowns.map(([x = 0, r = 0], i) => oval(x, -130 - r * 0.45, r, r, { fill: i % 2 ? '#a4d794' : '#93cb8b', w: 0 }) + oval(x - r * 0.2, -130 - r * 0.8, r * 0.55, r * 0.5, { fill: '#b9e3a4', w: 0 })).join('') + // prettier-ignore
        path('M273 -145A227 227 0 0 1 727 -145Z', STONE) +
        oval(500, -250, 136, 84, BRASS) +
        oval(500, -250, 110, 67, { fill: '#fff8e6', ink: '#7a5212', w: 4 }) +
        path(net, { ink: '#c08a26', w: 4 }) +
        [-84, 1084].map((x) => oval(x, -196, 50, 50, BRASS)).join('')
      : '') +
    rect(-86, -122, 1172, 1230, 0, { fill: '#efc09a', ink: '#8a5a3c', w: 6 }) +
    pillar(-84) +
    pillar(1084) +
    rect(-160, -152, 1320, 54, 6, STONE) +
    // the tiles stand in a frame of dark wood
    rect(-14, -14, SIDE + 28, SIDE + 28, 12, { fill: '#7a5a3c', ink: LINE, w: 6 }) +
    Array.from({ length: MOST }, (_, i) => {
      const { x, y } = middle(i + 1)
      return `<g transform="translate(${String(x)} ${String(y)})">${tile(i + 1)}</g>`
    }).join('') +
    (low
      ? Array.from({ length: 20 }, (_, i) =>
          rect(i * 50 + 3, 1034, 44, 42, 4, { fill: BAND[i % 4] ?? '', ink: '#8a5a3c', w: 3 }),
        ).join('') +
        rect(-190, 1098, 1380, 72, 6, STONE) +
        rect(-230, 1166, 1460, 70, 6, { ...STONE, fill: '#f0d9a8' }) +
        bed(ground + 50)
      : '')
  )
}
/** The flowers before it, low enough to see every tile over. */
function bed(y: number): string {
  const [from, many] = [-150, 27]
  return (
    Array.from({ length: many }, (_, i) => {
      const [x, h] = [from + 24 + i * 48, 56 + ((i * 37) % 26)]
      return (
        path(`M${String(x)} ${String(y + 20)}V${String(y + 20 - h)}`, { ink: '#5a9c4c', w: 7 }) +
        path(
          `M${String(x)} ${String(y + 14)}q-20 -6 -22 -24q20 2 22 24q2 -20 22 -24q-2 20 -22 24`,
          { fill: '#8cc870', w: 0 },
        ) + // prettier-ignore
        oval(x, y + 20 - h, 17, 16, { fill: FLOWERS[i % 6] ?? '', ink: '#7a5a4a', w: 4 }) +
        oval(x, y + 20 - h, 5, 5, { fill: i % 6 === 1 ? '#c9762a' : '#ffd45e', w: 0 })
      )
    }).join('') + rect(from - 20, y + 10, 1340, 74, 8, { ...STONE, fill: '#f7e3b6' })
  )
}

// ── the lights ──
/** How long a light takes to come on, how long all of them stay after the last, and how long they take to go, in seconds. */
const [POP, HOLD, FADE] = [0.34, 2.7, 0.9]
/** How big a lit tile is where few are lit, and where they stand side by side; and how much bigger still while it comes on. */
const [BIG, SNUG, MORE] = [1.13, 1.02, 0.26]
/** So many are few. */
const FEW = 25
const DUSK = 0.3
const clamp = (t: number): number => Math.max(0, Math.min(1, t))
interface Show {
  readonly n: number
  readonly times: readonly number[]
  readonly notes: ReturnType<typeof tune>
  /** When the last of them lights. */
  readonly last: number
  readonly nodes: readonly SVGGElement[]
  readonly was: string[]
  t: number
  /** How many notes have been played. */
  sung: number
}

/** Which tiles hop before anyone has touched the wall: one here and one there. */
const HOPS = [18, 65, 42, 7, 90, 33, 56, 21]

export function open(box: HTMLElement, host: GameHost): StallGame {
  const { calm } = host
  const kept = host.read()
  let saved = kept
  if (kept !== null && read(kept) === null) {
    host.setAside(kept)
    saved = null
  }
  const stage = makeStage(box, host, {
    name: 'Number wall',
    wide: [SIDE, SIDE],
    tall: [SIDE, SIDE],
    fit: fitTo,
    letsGo: true,
    layout(v) {
      const y = v.bottom > 1300 ? 1060 : 850
      back.innerHTML =
        fill(v, '#c6e6ac') +
        skyline(v, y, 1.75) +
        grass(v, y, '#c0e6a6') +
        (v.bottom > 1200 ? fill(v, '#cdeab2', 1190) + grass(v, 1240, '#c0e6a6') : '') +
        wall(v)
      dusk.innerHTML = rect(-11, -11, SIDE + 22, SIDE + 22, 10, { fill: '#241a4d', w: 0 })
      if (raised !== null) raise(raised, true)
    },
  })
  const back = stage.group()
  const dusk = stage.group()
  dusk.setAttribute('opacity', '0')
  const under = stage.group()
  const hopper = stage.group()
  const lights = stage.group()
  const air = stage.group()
  const hand = stage.group()

  let show: Show | null = null
  let raised: number | null = null
  let touched = false

  function light(n: number): void {
    if (show?.n === n && show.t < show.last) {
      host.play('stone', WIDE - 1)
      all(show)
      return
    }
    dark()
    const times = when(n)
    const last = Math.max(...times)
    show = {
      ...{ n, times, last, notes: tune(n), was: [], t: calm ? last : 0, sung: 0 },
      nodes: multiples(n).map((m) => stage.group(lights, lit(m, times.length <= FEW))),
    }
    // 1's own tile stands before its sun, and that before all the others
    if (n === 1 && show.nodes[0]) {
      under.innerHTML = sun
      lights.append(under, show.nodes[0])
    }
    if (isPrime(n)) air.innerHTML = Array.from({ length: SPARKS }, () => `<g>${spark}</g>`).join('')
    const text = write(n)
    if (text !== saved) host.write((saved = text))
    stage.say(said(n))
    if (isAlone(n)) host.play('bell')
    if (isPrime(n) || n === 1) host.play('star')
    if (calm) {
      host.play('stone', show.notes[0]?.note)
      show.sung = show.notes.length
    }
    draw(show)
    stage.wake()
  }
  /** It is still coming: the rest of it at once. */
  function all(s: Show): void {
    s.t = s.last
    s.sung = s.notes.length
    stage.wake()
  }
  /** The wall as it was. */
  function dark(): void {
    show = null
    lights.before(under)
    for (const g of [lights, under, air]) g.innerHTML = ''
    // the rings of light lie where they are drawn, not where 1's sun was
    for (const what of ['transform', 'opacity']) under.removeAttribute(what)
    dusk.setAttribute('opacity', '0')
  }
  function draw(s: Show): void {
    const { n, t, last } = s
    const big = s.times.length <= FEW ? BIG : SNUG
    const away = calm ? 0 : ease(clamp((t - last - HOLD) / FADE))
    // when all of them are there, they hop once together
    const hop = calm || isAlone(n) ? 0 : Math.sin(clamp((t - last - POP - 0.06) / 0.36) * Math.PI)
    dusk.setAttribute('opacity', (DUSK * (calm ? 1 : clamp(t / 0.25)) * (1 - away)).toFixed(2))
    multiples(n).forEach((m, i) => {
      const u = calm ? 1 : clamp((t - (s.times[i] ?? 0)) / POP)
      const { x, y } = middle(m)
      const size = u <= 0 ? 0 : big + Math.sin(u * Math.PI) * MORE + hop * 0.1 - away * (big - 0.95)
      // one alone swings from its upper edge, like a bell
      const swing = isAlone(n) && !calm ? Math.sin(t * 13) * Math.exp(-t * 1.7) * 17 : 0
      const look = `translate(${String(x)} ${n1(y - hop * 9)})${swing ? ` rotate(${n1(swing)} 0 -50)` : ''} scale(${size.toFixed(3)})|${u <= 0 ? '0' : (Math.min(1, u * 4) * (1 - away)).toFixed(2)}`
      if (s.was[i] === look) return
      s.was[i] = look
      const [move = '', seen = ''] = look.split('|')
      s.nodes[i]?.setAttribute('transform', move)
      s.nodes[i]?.setAttribute('opacity', seen)
    })
    more(s, away)
  }
  /** What 1, a prime, and a number that is alone do besides (CG-1005). */
  function more({ n, t }: Show, away: number): void {
    const { x, y } = middle(n)
    const out = calm ? 1 : 1 - (1 - clamp(t / 0.5)) ** 3
    const seen = (1 - away).toFixed(2)
    const turn = calm ? 0 : t
    if (n === 1) {
      under.setAttribute('transform', `translate(${String(x)} ${String(y)}) rotate(${n1(turn * 14)}) scale(${(out * (1 + (calm ? 0 : Math.sin(t * 5) * 0.03))).toFixed(3)})`) // prettier-ignore
      under.setAttribute('opacity', seen)
    }
    if (isPrime(n)) {
      const far = 72 + (calm ? 0 : Math.sin(out * Math.PI) * 60)
      ;[...air.children].forEach((g, i) => {
        const a = ((i + 0.5) / SPARKS) * 2 * Math.PI + turn * 0.7
        const size = out * (calm ? 1 : 0.86 + Math.sin(t * 6 + i * 2.4) * 0.24)
        g.setAttribute('transform', `translate(${n1(x + Math.sin(a) * far * out)} ${n1(y - Math.cos(a) * far * out)}) scale(${size.toFixed(2)})`) // prettier-ignore
      })
      air.setAttribute('opacity', seen)
    }
    if (isAlone(n) && !calm) {
      const rings = [0, 0.32, 0.64]
        .map((from) => (t - from) / 1.5)
        .filter((u) => u > 0 && u < 1)
        .map((u) => {
          const r = 50 + (1 - (1 - u) ** 2) * 420
          const look = (ink: string, w: number): string =>
            oval(x, y, r, r, { ink, w: w * (1 - u * 0.6), more: `opacity="${(0.9 * (1 - u)).toFixed(2)}"` }) // prettier-ignore
          return look('#fff0a0', 16) + look('#fffdf0', 6)
        })
      under.innerHTML = rings.join('')
    }
  }

  // ── the finger ──
  /** The tile that a finger is on, large and out from under it (CG-1006). */
  function raise(n: number | null, again = false): void {
    if (n === raised && !again) return
    if (n !== null && !again) {
      host.play('tick')
      touched = true
      hopper.innerHTML = ''
    }
    raised = n
    if (n === null) {
      hand.innerHTML = ''
      return
    }
    const v = stage.view()
    const { x, y } = middle(n)
    const size = Math.max(1.35, (70 * v.dp) / TILE)
    const half = 50 * size
    const gap = 50 + half + 12 * v.dp
    // over the finger; and where there is no room for that, beside it, toward the middle
    const top = v.top + v.safe.top * v.dp
    const across = Math.max(v.left + half + 8, Math.min(v.right - half - 8, x))
    const corner = BAR * v.dp + half
    const hidden = // by one of the two buttons
      y - gap < top + corner &&
      (across < v.left + v.safe.left * v.dp + corner ||
        across > v.right - v.safe.right * v.dp - corner)
    const over = y - gap - half - 8 > top && !hidden
    const to = over
      ? { x: across, y: y - gap }
      : {
          x: x + (x > SIDE / 2 ? -1 : 1) * (gap + 6 * v.dp),
          y: Math.max(top + half + 10, y),
        }
    const w = half * 0.55
    const neck = over
      ? line([[x - 40, y - 40], [x + 40, y - 40], [to.x + w, to.y + half - 8], [to.x - w, to.y + half - 8]]) // prettier-ignore
      : line([[x + Math.sign(to.x - x) * 40, y - 40], [x + Math.sign(to.x - x) * 40, y + 40], [to.x - Math.sign(to.x - x) * (half - 8), to.y + w], [to.x - Math.sign(to.x - x) * (half - 8), to.y - w]]) // prettier-ignore
    hand.innerHTML =
      path(neck, { fill: '#fffdf4', w: 5 }) +
      rect(x - 50, y - 50, 100, 100, 17, { ink: INK, w: 15 }) +
      rect(x - 50, y - 50, 100, 100, 17, { ink: '#fffdf4', w: 8 }) +
      `<g transform="translate(${n1(to.x)} ${n1(to.y)}) scale(${size.toFixed(3)})">${
        rect(-53, -53, 106, 106, 20, { fill: '#fffdf4', w: 5 }) +
        rect(-43, -43, 86, 86, 13, { fill: tone(n), ink: LINE, w: 3 }) +
        (n === 1 ? '' : glaze) +
        number(n, 52, tone(n) === ONE ? '#fffaf0' : inkOf(n))
      }</g>`
  }
  const tileAt = (p: Point): number | null => nearest(p.x / TILE, p.y / TILE)
  stage.finger({
    down(p) {
      raise(tileAt(p))
    },
    move(p) {
      raise(tileAt(p))
    },
    up() {
      // the one that is up, which a finger that hardly moved may no longer be right on
      const n = raised
      raise(null)
      if (n !== null) light(n)
    },
    cancel() {
      raise(null)
    },
  })

  // ── by key ──
  const keys = Array.from({ length: MOST }, (_, i) =>
    stage.key(String(i + 1), () => {
      touched = true
      hopper.innerHTML = ''
      light(i + 1)
    }),
  )
  keys.forEach((k, i) => {
    const { x, y } = middle(i + 1)
    k.at(x - 50, y - 50, TILE, TILE)
    k.node.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // held down, it lights once, not over and over
      if (e.repeat && e.key === 'Enter') e.preventDefault()
      const [column, row] = cellOf(i + 1)
      const [dx = 0, dy = 0] =
        { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? []
      if (!dx && !dy) return
      e.preventDefault()
      e.stopPropagation()
      const [c, r] = [column + dx, row + dy]
      if (c >= 0 && r >= 0 && c < WIDE && r < WIDE) keys[r * WIDE + c]?.node.focus()
    })
  })

  // ── until the first touch, a tile hops here and there (CG-1001) ──
  let waited = 0
  let hopping = -1
  function idle(dt: number): void {
    waited += dt
    const [turn, u] = [Math.floor(waited / 1.9), (waited % 1.9) / 0.62]
    if (u >= 1) {
      if (hopping >= 0) hopper.innerHTML = ''
      hopping = -1
      return
    }
    const n = HOPS[turn % HOPS.length] ?? 7
    if (hopping !== turn) hopper.innerHTML = rect(-45, -34, 90, 90, 14, { fill: 'rgba(43,34,48,.4)', w: 0 }) + tile(n) // prettier-ignore
    hopping = turn
    const { x, y } = middle(n)
    const up = Math.sin(u * Math.PI)
    hopper.setAttribute('transform', `translate(${String(x)} ${n1(y - up * 16)}) rotate(${n1(Math.sin(u * Math.PI * 2) * 6)}) scale(${(1 + up * 0.2).toFixed(3)})`) // prettier-ignore
  }

  stage.frame((dt) => {
    if (!touched && !calm) idle(dt)
    if (show) {
      show.t += dt
      for (let s = show.notes[show.sung]; s && s.at <= show.t; s = show.notes[++show.sung])
        host.play('stone', s.note)
      if (show.t >= show.last + HOLD + (calm ? 0 : FADE)) dark()
      else draw(show)
    }
    return show !== null || (!touched && !calm)
  })
  return stage.game({
    rest() {
      // behind the menu nothing waits half lit, and no sound is made
      if (show && show.t < show.last) all(show)
    },
  })
}
