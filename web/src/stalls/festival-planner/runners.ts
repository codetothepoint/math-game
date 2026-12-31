// The races of Festival Planner's relay, as they are on their tickets and as they go along the track
// (specs/stalls/w04-festival-planner.md FV-17). Each has its feet on 0, 0 and is about 110 wide and 115 high.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { goose } from '../clock-tower/folk.ts'
import { at, critter, flipped, handAt } from './critter.ts'
import type { Turn } from './troupe.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
type Racer = (turn: Turn) => string
const bib = (fill: string): string =>
  box(-11, -51, 22, 19, 3, { fill: '#fffdf4', w: 2.8 }) + path('M-5 -42h10', { ink: fill, w: 4.6 })
const dust = (x: number, k: number): string =>
  k < 0.05
    ? ''
    : `<g opacity="${n(k * 0.9)}">${oval(x, -7, 9, 6, { fill: '#fff3da', ink: '#c9a878', w: 2.4 })}${oval(x - 14, -11, 6, 4.6, { fill: '#fff3da', ink: '#c9a878', w: 2.2 })}</g>`
const pump = (t: number, go: number, high: number): readonly [number, number] => {
  const s = Math.sin(t * 15) * go
  return [Math.max(0, s) * high, Math.max(0, -s) * high]
}
const band = (fill: string): string =>
  path('M-27 -11Q0 -22 27 -11', { ink: INK, w: 10 }) +
  path('M-27 -11Q0 -22 27 -11', { ink: fill, w: 5 })

const RUN: Readonly<Record<string, Racer>> = {
  sack({ t, go, mood }) {
    const up = Math.abs(Math.sin(t * 8)) * 20 * go
    return (
      dust(-30, go * (1 - up / 20)) +
      at(
        0,
        -up,
        critter('pig', { mood: mood ?? 'glad', arms: [40, 40] }) +
          // A sack held up by its rim: wide and baggy at its foot, with two tied corners and folds that come from the hands.
          path(
            'M-27 -46Q-38 -26 -36 -10Q-44 -8 -42 1Q-36 6 -30 1Q0 7 30 1Q36 6 42 1Q44 -8 36 -10Q38 -26 27 -46Q0 -36 -27 -46Z',
            { fill: '#dcb67e', w: 3.8 },
          ) +
          path('M-17 -30l5 4M12 -31l5 4M-26 -20l4 3M20 -20l5 4M-16 -7l5 3M13 -6l5 3M22 -33l4 3', {
            ink: '#c0914f',
            w: 2.4,
          }) +
          path(
            'M-24 -39Q-20 -26 -25 -14M24 -39Q20 -26 25 -14M-8 -36Q-7 -31 -9 -27M9 -36Q8 -31 10 -27M-34 -10Q-29 -6 -31 0M34 -10Q29 -6 31 0',
            {
              ink: '#94692f',
              w: 3,
            },
          ) +
          path('M-29 -50Q0 -40 29 -50L27 -41Q0 -31 -27 -41Z', { fill: '#f0d3a2', w: 3.4 }) +
          at(
            2,
            -17,
            path('M-9 -8L8 -9L9 8L-8 9Z', { fill: '#4b8fdc', w: 2.8 }) +
              path('M-12 -4h5M-12 4h5M7 -5h5M7 4h5', { w: 2.2 }),
          ) +
          oval(-29, -46, 7, 7, { fill: '#fbaebc', w: 3 }) +
          oval(29, -46, 7, 7, { fill: '#fbaebc', w: 3 }),
        0.94,
      )
    )
  },
  run({ t, go, mood }) {
    const s = Math.sin(t * 15) * go
    const still = go < 0.05
    return (
      dust(-32, go) +
      at(
        0,
        -Math.abs(s) * 6,
        critter('dog', {
          mood: mood ?? 'glad',
          shirt: '#e4573d',
          arms: still ? [66, 58] : [50 + s * 34, 50 - s * 34],
          feet: still ? [12, 0] : pump(t, go, 19),
          hat: band('#fffaf0'),
          belt: bib('#e4573d'),
        }),
        0.94,
        still ? 6 : 9 * go,
      )
    )
  },
  egg({ t, go, mood }) {
    const s = Math.sin(t * 11) * go
    const { x, y } = handAt(1, 84)
    return at(
      -7,
      0,
      critter('hen', {
        mood: mood ?? (go > 0.05 ? 'wide' : 'calm'),
        arms: [52 - s * 14, 84],
        feet: pump(t, go, 8),
        shirt: null,
      }) +
        path(`M${n(x)} ${n(y)}h19`, { w: 8 }) +
        path(`M${n(x)} ${n(y)}h19`, { ink: '#cfd8e2', w: 3 }) +
        oval(x + 24, y, 10, 5, { fill: '#cfd8e2', w: 3 }) +
        at(
          x + 24,
          y - 3,
          oval(0, -12, 9, 12, { fill: '#fffaf0', w: 3.2 }) +
            path('M-3 -18q1 -2 3 -2', { ink: '#e3d3b8', w: 2.4 }),
          1,
          s * 15,
        ),
      0.94,
    )
  },
  back({ t, go, mood }) {
    const s = Math.sin(t * 12) * go
    return (
      dust(-34, go * 0.8) +
      at(
        4,
        -Math.abs(s) * 5,
        flipped(
          goose({
            mood: mood === 'glad' ? 'glad' : go > 0.05 ? 'wide' : 'proud',
            up: 0.15 + 0.2 * Math.abs(s),
            step: s,
          }),
        ),
        0.96,
      )
    )
  },
  hop({ t, go, mood }) {
    const up = Math.abs(Math.sin(t * 7)) * 26 * go
    return (
      dust(-24, go * (1 - up / 26)) +
      at(
        0,
        -up,
        critter('rabbit', {
          mood: mood ?? 'glad',
          shirt: '#2f9c93',
          arms: go > 0.05 ? [60 + up * 2, 60 + up * 2] : [70, 70],
          feet: go > 0.05 ? [up * 0.3, up * 0.3] : [10, 10],
          belt: bib('#2f9c93'),
        }),
        0.8,
      )
    )
  },
  piggy({ t, go, mood }) {
    const s = Math.sin(t * 12) * go
    return at(
      0,
      -Math.abs(s) * 4,
      at(
        0,
        -92,
        critter('mouse', {
          mood: mood ?? 'glad',
          arms: [120 + s * 20, 120 - s * 20],
          shirt: '#fbc231',
        }),
        0.52,
      ) +
        critter('bear', {
          mood: mood === 'glad' ? 'glad' : go > 0.05 ? 'shut' : 'calm',
          arms: [138, 138],
          feet: pump(t, go, 14),
          shirt: '#4b8fdc',
        }) +
        oval(-12, -108, 6, 5, { fill: '#f2a3ae', w: 3 }) +
        oval(12, -108, 6, 5, { fill: '#f2a3ae', w: 3 }),
      0.76,
    )
  },
  stilts({ t, go, mood }) {
    const s = Math.sin(t * 8) * go
    const pole = (x: number, up: number): string =>
      path(`M${n(x)} -92V${n(-3 - up)}`, { w: 11 }) +
      path(`M${n(x)} -92V${n(-3 - up)}`, { ink: '#e0a85e', w: 5 }) +
      box(x - 9, -43 - up, 18, 9, 3, { fill: '#c98546', w: 3 })
    return at(
      0,
      0,
      at(
        0,
        -40,
        critter('goat', {
          mood: mood ?? 'wide',
          arms: [22, 22],
          feet: [Math.max(0, s) * 9, Math.max(0, -s) * 9],
          shirt: '#e8628f',
        }),
      ) +
        pole(-24, Math.max(0, s) * 13) +
        pole(24, Math.max(0, -s) * 13),
      0.74,
      s * 4,
    )
  },
  skip({ t, go, mood }) {
    const a = t * 11
    const under = go > 0.05 ? Math.cos(a) : -1
    const up = go > 0.05 ? Math.max(0, under) * 15 : 0
    const y = -46 + under * 52
    const rope = `M-42 -46Q-50 ${n(y)} 0 ${n(y)}T42 -46`
    const cord = path(rope, { w: 7 }) + path(rope, { ink: '#e4573d', w: 3 })
    return (
      (under < 0 ? cord : '') +
      at(
        0,
        -up,
        critter('sheep', {
          mood: mood ?? 'glad',
          arms: [76, 76],
          shirt: '#8d63c9',
          feet: [up * 0.4, up * 0.4],
        }),
        0.94,
      ) +
      (under < 0 ? '' : cord)
    )
  },
  walk({ t, go, mood }) {
    const s = Math.sin(t * 5) * go
    const { x, y } = handAt(1, 60)
    return at(
      0,
      0,
      critter('tortoise', {
        mood: mood ?? 'calm',
        arms: [26 - s * 14, 60],
        feet: [Math.max(0, s) * 7, Math.max(0, -s) * 7],
        tilt: s * 4,
        hat: path('M-24 -17Q0 -26 24 -17M-16 -20Q-16 -36 0 -36T16 -20Z', {
          fill: '#4b8fdc',
          w: 3.6,
        }),
      }) +
        path(`M${n(x - 5)} ${n(y - 5)}Q${n(x + 7)} ${n(y - 12)} ${n(x + 7)} ${n(y + 2)}V-3`, {
          w: 8,
        }) +
        path(`M${n(x - 5)} ${n(y - 5)}Q${n(x + 7)} ${n(y - 12)} ${n(x + 7)} ${n(y + 2)}V-3`, {
          ink: '#c98546',
          w: 3,
        }),
      0.94,
    )
  },
}
export const racerOf = (who: string): Racer | null => RUN[who] ?? null
