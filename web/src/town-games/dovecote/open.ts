// The dovecote up close (specs/games/w04-cogsworth.md CG-301 to CG-305): its round wall laid out flat, twelve doors in a row, or two
// rows of six where the window is too narrow for a finger to each.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type Step, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { farm } from '../wheel.ts'
import {
  another,
  type Cote,
  DOORS,
  home,
  NEW,
  next,
  press as pressed,
  read,
  type Set12,
  write,
} from './doors.ts'
import { dove, flying, type Mood } from './dove.ts'

interface Layout {
  readonly size: readonly [number, number]
  /** How many doors to a row, how wide a door's place is, and where the first row's wire hangs. */
  readonly row: number
  readonly wide: number
  readonly wire: number
}
const WIDE: Layout = { size: [1068, 520], row: 12, wide: 88, wire: 176 }
const TALL: Layout = { size: [660, 908], row: 6, wide: 108, wire: 208 }
/** From one row's wire to the next, and from the wire down to each thing. */
const [ROWS, DOOR, PERCH, PLATE] = [292, 126, 148, 184]
const [DOOR_W, DOOR_H] = [62, 100]
const round = (v: number): string => v.toFixed(1)
/** The way in, its foot at 0. */
const hole = (grow = 0): string => {
  const [w, h] = [DOOR_W / 2 + grow, DOOR_H + grow]
  return `M${round(-w)} ${round(grow)}V${round(-h + w)}A${round(w)} ${round(w)} 0 0 1 ${round(w)} ${round(-h + w)}V${round(grow)}Z`
}
const list = (some: readonly number[]): string =>
  some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${String(some.at(-1))}`
const numbers = (s: Set12): number[] => s.flatMap((on, i) => (on ? [i + 1] : []))

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let cote: Cote = was ?? NEW
  /** What shows: while the doves fly in, the round they did. */
  let shown = cote
  let played = was !== null
  let l: Layout = WIDE

  const stage = makeStage(box, host, {
    name: 'Dovecote',
    wide: WIDE.size,
    tall: TALL.size,
    over: 16,
    upright: (w, h) => w < h * 1.3,
    layout(v) {
      l = v.tall ? TALL : WIDE
      const rows = DOORS / l.row
      const foot = l.wire + (rows - 1) * ROWS + PLATE + 34
      ground.innerHTML = farm(v, foot - (v.tall ? 110 : 120)) + house(v, foot)
      if (v.tall) other.at(330 - 130, foot + 48, 260, 76)
      else other.at(534 - 120, foot + 40, 240, 70)
      places()
    },
  })
  const ground = stage.group()
  const walls = stage.group()
  const inside = stage.group()
  const leaves = stage.group()
  const perches = stage.group()
  const birds = stage.group()
  const nests = stage.group() // an egg lies in front of whoever laid it
  const other = makeSign(stage, 'New doves', 'New doves', () => {
    cote = shown = another(Math.random, cote)
    host.write(write(cote))
    host.play('flap')
    played = true
    arrive()
    stage.say(`Other doves. ${tells()}`)
  })

  /** Under a door: the middle of its place, at the height of its row's wire. */
  const place = (i: number): Point => ({
    x: l.size[0] / 2 + ((i % l.row) - (l.row - 1) / 2) * l.wide,
    y: l.wire + Math.floor(i / l.row) * ROWS,
  })

  /** The white wall with its roof over it, and what it stands on. */
  function house(v: View, foot: number): string {
    const [mid, half] = [l.size[0] / 2, (l.row * l.wide) / 2 + (v.tall ? 2 : 4)]
    const eave = l.wire - 104
    const peak = v.tall ? eave - 230 : Math.min(eave - 120, v.top - 20)
    const out = half + 26
    /** Half as wide as the roof is, and how high up, so far along its edge from the eave to the peak. */
    const edge = (t: number): [number, number] => [
      out * (1 - t) ** 2 + half * 0.9 * t * (1 - t),
      (eave + 14) * (1 - t) ** 2 + (eave - 30) * 2 * t * (1 - t) + peak * t * t,
    ]
    return (
      rect(mid - 34, foot + 16, 68, Math.max(20, v.bottom - foot + 10), 0, { fill: '#d9b184', ink: '#a8784a', w: 5 }) + // prettier-ignore
      rect(mid - half, eave + 16, half * 2, foot - eave - 16, 4, { fill: '#fffaf0', w: 6 }) +
      Array.from({ length: l.row - 1 }, (_, i) => {
        const x = mid + (i + 1 - l.row / 2) * l.wide
        return path(`M${round(x)} ${round(eave + 12)}V${round(foot - 6)}`, { ink: '#e6dcc6', w: 4 })
      }).join('') +
      rect(mid - half - 14, foot - 6, half * 2 + 28, 26, 8, { fill: '#c98d4c', w: 6 }) +
      path(
        `M${round(mid - out)} ${round(eave + 14)}Q${round(mid - half * 0.45)} ${round(eave - 30)} ${round(mid)} ${round(peak)}Q${round(mid + half * 0.45)} ${round(eave - 30)} ${round(mid + out)} ${round(eave + 14)}Q${round(mid)} ${round(eave + 40)} ${round(mid - out)} ${round(eave + 14)}Z`,
        { fill: '#dc6148', w: 6 },
      ) +
      (v.tall ? [0.2, 0.36, 0.52, 0.68, 0.84] : [0.3, 0.5, 0.68])
        .map((t) => {
          const [w, y] = edge(t)
          return path(`M${round(mid - w * 0.96)} ${round(y)}Q${round(mid)} ${round(y + 9 + w * 0.05)} ${round(mid + w * 0.96)} ${round(y)}`, { ink: '#b0432e', w: 5 }) // prettier-ignore
        })
        .join('')
    )
  }

  // ── what each door has ──
  interface Door {
    readonly dark: SVGGElement
    readonly leaf: SVGGElement
    readonly perch: SVGGElement
    readonly bird: SVGGElement
    readonly nest: SVGGElement
    readonly key: ReturnType<typeof stage.key>
    /** How far it is open, and how far it has got. */
    to: number
    t: number
    dip: number
    /** Seconds until it swings: one after another. */
    wait: number
    mood: Mood | 'flies' | 'none' | null
    hop: number
  }
  const doors: Door[] = Array.from({ length: DOORS }, (_, i) => ({
    dark: stage.group(
      inside,
      path(hole(7), { fill: '#e6bd84', w: 5 }) +
        path(hole(), { fill: '#5a3a2c', w: 4 }) +
        path('M-29 -3Q-20 -20 -8 -12Q2 -22 12 -13Q24 -20 29 -3Z', {
          fill: '#f0c95e',
          ink: '#8a5c17',
          w: 3,
        }),
    ),
    leaf: stage.group(
      leaves,
      path(hole(), { fill: '#6fb8a4', w: 5 }) +
        path(`M-10 -4V-92M10 -4V-92`, { ink: '#4b9582', w: 4 }) +
        oval(19, -40, 4.5, 4.5, { fill: '#f7d06a', w: 3 }),
    ),
    perch: stage.group(
      perches,
      rect(-35, -8, 70, 17, 8, { fill: '#e2ac6c', w: 5 }) +
        rect(-9, 9, 18, 10, 0, { fill: '#a5743f', w: 4 }) +
        rect(-24, 17, 48, 38, 12, { fill: '#fff3d6', w: 5 }) +
        word(0, 47, 32, String(i + 1), '#4a2318'),
    ),
    bird: stage.group(birds),
    nest: stage.group(nests),
    key: stage.key('', () => {
      push(i + 1)
    }),
    ...{ to: 0, t: 0, dip: 0, wait: 0, mood: null, hop: 0 },
  }))
  const egg = (d: Door, yes: boolean): void => {
    d.nest.innerHTML = yes
      ? oval(0, -21, 13, 17, { fill: '#f9dfb8', w: 4 }) +
        path('M-29 -1Q-26 -14 -16 -9Q-8 -15 0 -9Q9 -15 17 -9Q26 -14 29 -1Z', { fill: '#f0c95e', ink: '#8a5c17', w: 3 }) // prettier-ignore
      : ''
  }
  const move = (g: Element, x: number, y: number, more = ''): void => {
    g.setAttribute('transform', `translate(${round(x)} ${round(y)}) ${more}`)
  }
  function look(d: Door, mood: NonNullable<Door['mood']>, up = 0): void {
    if (d.mood === mood && mood !== 'flies') return
    d.mood = mood
    d.bird.innerHTML = mood === 'none' ? '' : mood === 'flies' ? flying(up) : dove(mood)
  }
  /** Everything that stays where it is, for this window. */
  function places(): void {
    if (!doors.length) return
    const rows = DOORS / l.row
    const half = (l.row * l.wide) / 2 - 8
    walls.innerHTML = Array.from({ length: rows }, (_, r) => {
      const [x, y] = [l.size[0] / 2, l.wire + r * ROWS]
      // hooks at the ends and halves, and the wire a little slack between them
      const hooks = [-1, 0, 1].map((e) => path(`M${round(x + e * half)} ${round(y - 14)}v14`, { w: 6 })).join('') // prettier-ignore
      return hooks + path(`M${round(x - half)} ${round(y)}q${round(half / 2)} 7 ${round(half)} 0t${round(half)} 0`, { ink: '#5b6677', w: 5 }) // prettier-ignore
    }).join('')
    doors.forEach((d, i) => {
      const { x, y } = place(i)
      move(d.dark, x, y + DOOR)
      move(d.nest, x, y + DOOR)
      d.key.at(x - l.wide / 2 + 2, y - 60, l.wide - 4, PLATE + 90)
    })
    draw()
    birdsTo()
  }
  function birdsTo(): void {
    doors.forEach((d, i) => {
      const { x, y } = place(i)
      if (!stage.reacting()) move(d.bird, x, y + 3)
    })
  }
  function draw(): void {
    doors.forEach((d, i) => {
      const { x, y } = place(i)
      // it swings on its left side
      const w = 1 - 0.84 * d.t
      move(
        d.leaf,
        x - (DOOR_W / 2) * (1 - w) - d.t * 5,
        y + DOOR,
        `scale(${w.toFixed(3)} 1) skewY(${round(-d.t * 8)})`,
      )
      move(d.perch, x, y + PERCH + d.dip * 8, `rotate(${round(d.dip * 5)})`)
    })
  }
  function label(): void {
    doors.forEach((d, i) => {
      d.key.name(
        `Perch ${String(i + 1)}. Its door is ${shown.open[i] ? 'open' : 'shut'}${shown.doves[i] ? ', and a dove waits there' : ''}`,
      )
    })
  }
  const tells = (): string => {
    const now = numbers(shown.open)
    return `Doves wait at ${list(numbers(shown.doves))}. ${now.length ? `Open: ${list(now)}.` : 'Every door is shut.'}`
  }
  /** The birds as they are when nothing is happening: glad where their door is open. */
  function moods(): void {
    doors.forEach((d, i) => {
      look(d, !shown.doves[i] ? 'none' : shown.open[i] ? 'glad' : 'waits')
    })
  }
  /** Every door as the rules have it, at once or in a moment. */
  function settle(): void {
    doors.forEach((d, i) => {
      d.to = shown.open[i] ? 1 : 0
    })
    moods()
    label()
    stage.wake()
  }
  /** Doves come down out of the sky onto the wire. */
  function arrive(): void {
    for (const d of doors) {
      egg(d, false)
      d.wait = 0
    }
    settle()
    const some = doors.flatMap((d, i) => (shown.doves[i] ? [{ d, i }] : []))
    stage.react(
      some.map(({ d, i }, k) => ({
        at: k * 0.09,
        for: 0.7,
        show: (t: number) => {
          const { x, y } = place(i)
          const u = ease(t)
          look(d, 'flies', Math.sin(t * 26))
          move(d.bird, x + (1 - u) * 160, y + 3 - (1 - u) * 330)
        },
      })),
      () => {
        moods()
        birdsTo()
      },
    )
  }

  // ── moves ──
  function push(n: number): void {
    const d = doors[n - 1]
    if (!d) return
    played = true
    const open = pressed(cote.open, n)
    cote = shown = { ...cote, open }
    d.dip = 1
    host.play('peg')
    const swing = numbers(
      pressed(
        cote.open.map(() => false),
        n,
      ),
    )
    swing.forEach((k, j) => {
      const it = doors[k - 1]
      if (it) it.wait = host.calm ? 0 : j * 0.07
    })
    host.play('creak')
    settle()
    if (home(cote)) return done()
    host.write(write(cote))
    stage.say(
      `${swing.length > 1 ? `Doors ${list(swing)} swing` : `Door ${String(n)} swings`}. ${tells()}`,
    )
  }
  /** CG-302: in they fly, and each lays an egg. */
  function done(): void {
    const out = shown
    cote = next(Math.random, cote)
    host.write(write(cote))
    const some = doors.flatMap((d, i) => (out.doves[i] ? [{ d, i }] : []))
    stage.say(
      `Just the right doors! The doves fly in, coo, and each lays an egg. Then others come, to wait at ${list(numbers(cote.doves))}. Every door is shut.`,
    )
    const [first, gap] = [0.75, 0.13]
    const inAt = first + some.length * gap + 0.55
    const steps: Step[] = some.flatMap(({ d, i }, k) => [
      {
        at: first + k * gap,
        for: 0.55,
        show: (t: number) => {
          const { x, y } = place(i)
          const u = ease(t)
          if (t < 1) {
            look(d, 'flies', Math.sin(t * 20))
            move(d.bird, x, y + 3 + u * (DOOR - 12) - Math.sin(u * Math.PI) * 46, `scale(${round(1 - u * 0.26)})`) // prettier-ignore
          } else {
            look(d, 'sits')
            move(d.bird, x, y + DOOR - 2, 'scale(.74)')
          }
        },
        sound: () => {
          if (k % 2 === 0) host.play('flap')
        },
      },
      {
        at: inAt + 0.45 + k * 0.1,
        for: 0.5,
        // up it gets, and there is an egg under it
        show: (t: number) => {
          const { x, y } = place(i)
          if (t > 0.3) egg(d, true)
          look(d, t < 1 ? 'sits' : 'glad')
          move(d.bird, x - ease(t) * 1, y + DOOR - 2 - Math.sin(t * Math.PI) * 14 - ease(t) * 30, 'scale(.7)') // prettier-ignore
        },
        sound: () => {
          host.play('pop')
        },
      },
    ])
    steps.push(
      { at: inAt, sound: () => host.play('coo') },
      { at: inAt + 0.5 + some.length * 0.1, sound: () => host.play('coo') },
      { at: inAt + 0.9 + some.length * 0.1, sound: () => host.play('star') },
      { at: inAt + 2.6 + some.length * 0.1 },
    )
    stage.react(
      steps,
      () => {
        shown = cote
        host.play('flap')
        arrive()
      },
      0.6,
    )
  }

  // ── by hand ──
  let down: Point | null = null
  stage.finger({
    down(p) {
      down = p
    },
    up(p) {
      if (!down) return
      down = null
      if (other.hit(p)) return
      const i = doors.findIndex((_, k) => {
        const { x, y } = place(k)
        return Math.abs(p.x - x) < l.wide / 2 && p.y > y - 6 && p.y < y + PLATE + 34
      })
      if (i >= 0) return push(i + 1)
      const bird = doors.findIndex((_, k) => {
        const { x, y } = place(k)
        return shown.doves[k] && Math.abs(p.x - x) < 40 && p.y > y - 90 && p.y <= y
      })
      const d = doors[bird]
      if (d) {
        d.hop = 1
        host.play('coo')
        stage.say(tells())
        stage.wake()
      } else host.play('tick')
    },
    cancel() {
      down = null
    },
  })

  doors.forEach((d, i) => {
    d.t = shown.open[i] ? 1 : 0
  })
  settle()
  stage.frame((dt, t) => {
    let busy = false
    const call = !played && !host.calm
    doors.forEach((d, i) => {
      d.wait = Math.max(0, d.wait - dt)
      if (d.wait <= 0) d.t = host.calm ? d.to : near(d.t, d.to, dt, 11)
      if (Math.abs(d.t - d.to) < 0.004) d.t = d.to
      d.dip = host.calm ? 0 : Math.max(0, d.dip - dt * 3.2)
      d.hop = host.calm ? 0 : Math.max(0, d.hop - dt * 2.4)
      busy ||= d.t !== d.to || d.dip > 0 || d.hop > 0
      // a ripple along the perches, until someone presses one (TG-25)
      if (call) d.dip = Math.max(0, Math.sin(t * 3.4 - i * 0.42)) ** 8 * 0.8
    })
    draw()
    if (!stage.reacting() && !host.calm)
      doors.forEach((d, i) => {
        if (!shown.doves[i]) return
        const { x, y } = place(i)
        const glad = shown.open[i] ? Math.abs(Math.sin(t * 5 + i)) * 6 : 0
        const lean = shown.open[i] ? 0 : Math.sin(t * 1.4 + i * 1.7) * 5
        move(d.bird, x, y + 3 - glad - Math.sin(d.hop * Math.PI) * 20, `rotate(${round(lean)})`)
      })
    return busy || !host.calm
  })

  return stage.game({
    rest() {
      down = null
      stage.hurry()
      stage.hurry()
    },
  })
}
