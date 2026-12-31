// Pea drop up close (specs/games/w04-hearthbake.md HG-1101 to HG-1104). A pea's whole way is settled as it leaves the sack
// (TG-26), and what is drawn follows it down.
import type { StallGame } from '../../stalls/types.ts'
import { fence, grass, sky, trees } from '../scene.ts'
import { box as rect, line as poly, oval, path } from '../draw.ts'
import { ease, lerp, makeStage, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { add, FULL, JARS, jarOf, NEW, type Peas, read, ROWS, way, write } from './peas.ts'

const PITCH = 64
const W = JARS * PITCH + 24
const MID = W / 2
const R = 9.5
const MOUTH = 150
const PEGS = 196
const ROW = 41
const JAR = { top: 536, foot: 800 } as const
const WIDE = { size: [800, 840] as const }
const HOP = 0.115 // seconds from one row to the next
const POUR = 0.1 // between two peas while the sack is held
const HOLD = 0.3
const CHALK = 0.9
const jarX = (j: number): number => MID + (j - (JARS - 1) / 2) * PITCH
/** Where the nth pea in a jar lies: three to a layer, the layers side by side by turns. */
const lie = (j: number, n: number): Point => {
  const layer = Math.floor(n / 3)
  return {
    x: jarX(j) + ((n % 3) - 1) * R * 1.85 + (layer % 2 ? 3 : -3),
    y: JAR.foot - 8 - R - layer * R * 1.86,
  }
}
/** How high a pile of so many reaches. */
const topOf = (n: number): number =>
  n ? JAR.foot - 8 - 2 * R - Math.floor((n - 1) / 3) * R * 1.86 : JAR.foot - 8
const pea = (x: number, y: number, i = 0): string =>
  oval(x, y, R, R, { fill: ['#86c84e', '#97d35c', '#79bb45'][i % 3] ?? '#86c84e', w: 3 }) +
  oval(x - 3, y - 3.5, 2.6, 2, { fill: '#d5f2ad', w: 0 })
const SACK =
  path('M-64 -86C-96 -30 -88 34 -34 46L-16 60H16L34 46C88 34 96 -30 64 -86Z', { fill: '#d9b27c' }) +
  path('M-52 -84Q0 -60 52 -84L66 -112Q0 -92 -66 -112Z', { fill: '#c99c62' }) +
  path('M-60 -20Q-58 16 -34 28M50 -40V-6', { ink: '#b98a50', w: 5 }) +
  oval(0, -20, 25, 21, { fill: '#f6e6c4', w: 4 }) +
  oval(0, -20, 9, 9, { fill: '#86c84e', w: 3 })
const hen = (down: number, step: number): string =>
  path(`M-10 34L${String(-14 - step * 8)} 62h-12M12 34L${String(16 + step * 8)} 62h12`, {
    ink: '#e09a35',
    w: 6,
  }) +
  path('M-52 -10C-84 -30 -84 -58 -66 -66C-60 -48 -44 -40 -30 -38Z', { fill: '#a5552f' }) +
  path('M-58 -14C-58 -46 -10 -30 14 -44C44 -34 52 34 0 40C-40 42 -58 20 -58 -14Z', {
    fill: '#c96a3c',
  }) +
  path('M-34 -6Q-14 26 12 2Q-10 -14 -34 -6Z', { fill: '#a5552f', w: 4 }) +
  `<g transform="translate(${String(24 + down * 12)} ${String(-46 + down * 66)}) rotate(${String(down * 62)})">` +
  path('M-12 -22q-2 -16 8 -12q4 -12 12 0q12 -4 6 12Z', { fill: '#d8353f', w: 4 }) +
  path('M-20 22C-26 -10 -22 -26 0 -26S26 -8 14 14Z', { fill: '#c96a3c' }) +
  path('M18 -6L40 2L18 10Z', { fill: '#f4b63f', w: 4 }) +
  oval(6, -8, 4.5, 5, { fill: '#2b2230', w: 0 }) +
  oval(14, 16, 6, 9, { fill: '#d8353f', w: 3 }) +
  '</g>'

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let peas: Peas = was ?? NEW
  let played = was !== null
  /** What is drawn: the peas that have landed, and the line behind them. */
  let landed = [...peas.jars]
  let line = peas.line
  /** The pile that is over: it is drawn until the hen has been. */
  let full: readonly number[] | null = null

  const stage = makeStage(box, host, {
    name: 'Pea drop',
    wide: WIDE.size,
    tall: [W, 940],
    over: 120, // the whole sack
    layout(v) {
      const w = v.right - v.left + 20
      // Emmy's garden: the fence behind, peas up their poles, and the earth in front
      const poles = Array.from({ length: Math.ceil(w / 170) }, (_, i) => {
        const x = v.left + 40 + i * 170
        return (
          path(`M${String(x)} ${String(JAR.foot)}V${String(JAR.foot - 420)}`, {
            ink: '#c79a72',
            w: 10,
          }) +
          Array.from({ length: 6 }, (_, k) =>
            oval(x + (k % 2 ? 24 : -24), JAR.foot - 50 - k * 66, 44, 36, {
              fill: k % 2 ? '#a4d794' : '#b3e09c',
              w: 0,
            }),
          ).join('')
        )
      }).join('')
      room.innerHTML =
        sky(v, JAR.foot - 40) +
        trees(v, JAR.foot - 60, 1.3) +
        grass(v, JAR.foot - 70) +
        fence(v, JAR.foot - 20) +
        poles +
        // the jars' glass, pale, so that a pea shows in it
        rect(0, JAR.top - 6, W, JAR.foot - JAR.top + 12, 6, {
          fill: '#f2fbfc',
          w: 0,
          more: 'opacity=".82"',
        }) +
        rect(v.left - 10, JAR.foot + 6, w, v.bottom - JAR.foot + 20, 0, { fill: '#c98e4e' }) +
        rect(v.left - 10, JAR.foot + 8, w, 16, 0, { fill: '#dfa968', w: 0 })
      // beside the jars where there is room for the hen, and in front of them where there isn't
      home =
        v.right > W + 170
          ? { x: W + 96, y: JAR.foot - 62, size: 1.15 }
          : { x: Math.min(v.right - 86, W - 60), y: JAR.foot + 84, size: 0.86 }
      stand()
      sackKey.at(MID - 100, MOUTH - 130, 200, 200)
      henKey.at(home.x - 60, home.y - 70, 120, 130)
    },
  })
  let home = { x: 0, y: 0, size: 1 }
  const put = (g: Element, x: number, y: number, more = ''): void => {
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) ${more}`)
  }
  // In a wide window the board stands left of the middle, and the hen beside it.
  const room = stage.group()
  stage.group(
    undefined,
    rect(6, PEGS - 34, W - 12, JAR.top - PEGS + 26, 26, { fill: '#f7e3bd' }) +
      Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: r + 1 }, (_, i) =>
          oval(MID + (i - r / 2) * PITCH, PEGS + r * ROW, 8, 8, { fill: '#e2714f', w: 4 }),
        ).join(''),
      ).join(''),
  )
  const behind = stage.group() // the last pile's line, behind the next pile
  const piles = stage.group()
  const air = stage.group()
  stage.group(
    undefined,
    Array.from({ length: JARS }, (_, j) => {
      const [x, w] = [jarX(j), PITCH / 2 - 3]
      return (
        path(
          `M${String(x - w)} ${String(JAR.top)}V${String(JAR.foot - 6)}q0 8 8 8h${String(2 * w - 16)}q8 0 8 -8V${String(JAR.top)}`,
          { w: 5 },
        ) + path(`M${String(x - w + 9)} ${String(JAR.top + 26)}v70`, { ink: '#ffffff', w: 5 })
      )
    }).join(''),
  )
  const chalk = stage.group()
  const sack = stage.group(undefined, SACK)
  const bird = stage.group()

  const heap = Array.from({ length: JARS }, () => stage.group(piles))
  function fillJar(j: number): void {
    const g = heap[j]
    if (g)
      g.innerHTML = Array.from({ length: landed[j] ?? 0 }, (_, n) => {
        const p = lie(j, n)
        return pea(p.x, p.y, n + j)
      }).join('')
  }
  /** The chalk line over the tops of a pile, as much of it as is drawn yet. */
  function draw(of: readonly number[] | null, part = 1, on = chalk): void {
    chalk.innerHTML = behind.innerHTML = ''
    if (!of) return
    const w = PITCH / 2
    const points = of.flatMap((n, j) => {
      const y = topOf(n) - 5
      return [[jarX(j) - w, y] as const, [jarX(j) + w, y] as const]
    })
    const long = points.slice(1).reduce((sum, p, i) => {
      const q = points[i] ?? p
      return sum + Math.hypot(p[0] - q[0], p[1] - q[1])
    }, 0)
    on.innerHTML = path(poly(points, false), {
      ink: '#fffdf6',
      w: 7,
      more: `stroke-dasharray="${(long * part).toFixed(0)} ${long.toFixed(0)}" opacity=".95"`,
    })
  }
  let [henX, henDown, henStep] = [0, 0, 0]
  let walking = false
  function stand(): void {
    if (!walking) henX = home.x
    bird.innerHTML = hen(henDown, henStep)
    put(
      bird,
      henX,
      walking ? Math.max(home.y, JAR.foot - 40) : home.y,
      `scale(-${home.size.toFixed(2)} ${home.size.toFixed(2)})`,
    )
  }

  // ── the peas in the air ──
  interface Falling {
    readonly node: SVGGElement
    readonly stops: readonly Point[]
    readonly jar: number
    t: number
    leg: number
  }
  const falling: Falling[] = []
  let shake = 0
  let hold = -1 // seconds held, or less than none
  let next = 0
  let pouring = false // the finger that is down came down on the sack
  let cluck = 0
  let count = 0
  function drop(): void {
    if (full) {
      // The sack has stopped (HG-1103).
      shake = 1
      host.play('tick')
      hold = -1
      return
    }
    played = true
    const turns = way()
    const jar = jarOf(turns)
    const { peas: after, pile } = add(peas, jar)
    peas = after
    full = pile
    host.write(write(peas))
    host.play('pea')
    count++
    shake = Math.max(shake, 0.4)
    const stops: Point[] = [{ x: MID, y: MOUTH + 6 }]
    turns.reduce((x, right, r) => {
      stops.push({ x, y: PEGS + r * ROW - 8 - R })
      return x + (right ? PITCH / 2 : -PITCH / 2)
    }, MID)
    // Those still falling into the same jar land first.
    const nth = (landed[jar] ?? 0) + falling.filter((f) => f.jar === jar).length
    stops.push({ x: jarX(jar), y: JAR.top - 14 }, lie(jar, nth))
    if (host.calm) {
      landed[jar] = (landed[jar] ?? 0) + 1
      fillJar(jar)
      settled(jar)
      return
    }
    falling.push({ node: stage.group(air, pea(0, 0, nth + jar)), stops, jar, t: 0, leg: 0 })
    stage.wake()
  }
  /** The last pea in the air has landed. */
  function settled(jar: number): void {
    if (falling.length > 0) return
    if (full) finish(full)
    else {
      const n = landed.reduce((a, b) => a + b, 0)
      const most = landed.indexOf(Math.max(...landed))
      stage.say(
        count === 1
          ? `The pea lands in jar ${String(jar + 1)}. ${String(n)} in all.`
          : `${String(count)} peas land. The highest pile is in jar ${String(most + 1)} of ${String(JARS)}.`,
      )
      count = 0
    }
  }

  /** HG-1103: a chalk line over the pile, and the hen eats it. */
  function finish(pile: readonly number[]): void {
    hold = -1
    const [from, to] = [jarX(JARS - 1) + 70, jarX(0) - 40]
    const eaten = (x: number): void => {
      for (let j = 0; j < JARS; j++)
        if (landed[j] && jarX(j) > x) {
          landed[j] = 0
          fillJar(j)
        }
    }
    stage.say(
      `Jar ${String(pile.indexOf(FULL) + 1)} is full. A chalk line goes over the tops of the piles, and a hen eats the peas.`,
    )
    stage.react(
      [
        {
          at: 0.3,
          for: CHALK,
          show(t) {
            draw(pile, t)
          },
          sound: () => {
            host.play('chalk')
          },
        },
        {
          at: 1.7,
          sound: () => {
            host.play('cluck')
          },
        },
        {
          at: 1.7,
          for: 0.6,
          show(t) {
            walking = true
            henX = lerp(home.x, from, ease(t))
            henStep = Math.sin(t * 25)
            stand()
          },
        },
        {
          at: 2.3,
          for: 2.2,
          show(t) {
            henX = lerp(from, to, t)
            henStep = Math.sin(t * 60)
            henDown = Math.max(0, Math.sin(t * JARS * 2 * Math.PI))
            eaten(henX - 30)
            stand()
          },
        },
        ...Array.from({ length: 5 }, (_, i) => ({
          at: 2.4 + i * 0.44,
          sound: () => {
            host.play('peck')
          },
        })),
        {
          at: 4.6,
          sound: () => {
            host.play('cluck')
          },
        },
        {
          at: 4.6,
          for: 0.9,
          show(t) {
            henDown = 0
            henX = lerp(to, home.x, ease(t))
            henStep = Math.sin(t * 40)
            stand()
          },
        },
      ],
      () => {
        full = null
        line = pile
        landed = [...peas.jars]
        count = 0
        for (let j = 0; j < JARS; j++) fillJar(j)
        draw(line, 1, behind)
        walking = false
        henStep = henDown = 0
        stand()
        stage.say('The jars are empty again. The chalk line stays.')
      },
      CHALK + 0.3, // the line is drawn whole, however quickly the sack was tapped
    )
  }

  const sackKey = stage.key('Drop a pea', drop)
  // Enter held down drops one after another by itself; the space bar has to be told (HG-1102).
  sackKey.node.addEventListener('keydown', (e) => {
    if (!e.repeat) return
    if (full) e.preventDefault()
    else if (e.key === ' ') drop()
  })
  const henKey = stage.key('Tap the hen', () => {
    poke()
  })
  function poke(): void {
    cluck = 1
    host.play('cluck')
    stage.say(`Peas in the jars, from the left: ${landed.join(', ')}.`)
  }
  for (let j = 0; j < JARS; j++) fillJar(j)
  draw(line, 1, behind)
  stage.finger({
    down(p) {
      // The sack is big to touch: everything over the jars drops a pea.
      if (p.y > JAR.top - 20) return
      pouring = true
      hold = next = 0
      drop()
    },
    up(_, far) {
      const sacks = pouring
      hold = -1
      pouring = false
      if (!sacks && !far) poke()
    },
    cancel() {
      hold = -1
      pouring = false
    },
    also(p) {
      if (p.y < JAR.top - 20) drop()
    },
  })
  stage.frame((dt, t) => {
    if (hold >= 0) {
      hold += dt
      if (hold > HOLD && (next -= dt) <= 0) {
        next = POUR
        drop()
      }
    }
    for (const f of [...falling]) {
      const legs = f.stops.length - 1
      const last = f.leg === legs - 1
      f.t += dt / (last ? 0.22 : HOP)
      while (f.t >= 1 && f.leg < legs) {
        f.t -= 1
        f.leg++
        if (f.leg === 3 || f.leg === 7) host.play('peg')
      }
      if (f.leg >= legs) {
        f.node.remove()
        falling.splice(falling.indexOf(f), 1)
        landed[f.jar] = (landed[f.jar] ?? 0) + 1
        fillJar(f.jar)
        host.play('peg')
        settled(f.jar)
        continue
      }
      const [a, b] = [f.stops[f.leg], f.stops[f.leg + 1]]
      if (!a || !b) continue
      const u = Math.min(1, f.t)
      // off a peg it hops up a little, and falls faster and faster
      const up = f.leg === 0 || f.leg >= legs - 1 ? 0 : 11
      put(f.node, lerp(a.x, b.x, u), lerp(a.y, b.y, u * u) - 4 * up * u * (1 - u))
    }
    shake = Math.max(0, shake - dt * 2)
    cluck = Math.max(0, cluck - dt * 1.8)
    const call = !played && !host.calm && Math.sin(t * 1.4) > 0.55 ? Math.sin(t * 9) * 5 : 0
    const tip = host.calm ? 0 : Math.sin(shake * 24) * shake * 6 + call
    put(
      sack,
      MID,
      MOUTH - 58,
      `rotate(${tip.toFixed(2)} 0 -90) translate(0 60) scale(.84) translate(0 -60)`,
    )
    if (!walking) {
      const nod = host.calm ? (cluck > 0 ? 0.6 : 0) : Math.max(0, Math.sin(cluck * 14))
      if (nod !== henDown) {
        henDown = nod
        stand()
      }
    }
    return hold >= 0 || falling.length > 0 || shake > 0 || cluck > 0 || (!played && !host.calm)
  })

  return stage.game({
    rest() {
      hold = -1
      count = 0
      for (const f of falling.splice(0)) {
        f.node.remove()
        landed[f.jar] = (landed[f.jar] ?? 0) + 1
        fillJar(f.jar)
      }
      if (full && !stage.reacting()) finish(full)
      stage.hurry()
    },
  })
}
