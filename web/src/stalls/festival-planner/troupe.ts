// The acts of Festival Planner, as they are on their tickets and as they play their moment on the stage
// (specs/stalls/w04-festival-planner.md §3). Each has its feet on 0, 0 and is about 110 wide and 115 high.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { goose } from '../clock-tower/folk.ts'
import { at, critter, handAt, head } from './critter.ts'

/** `t` counts seconds, and `go` is how much of their turn they are in: 0 is how they are on the ticket. */
export interface Turn {
  readonly t: number
  readonly go: number
  /** How it came out for them, once it is over. */
  readonly mood?: 'glad' | 'sad' | undefined
}
type Act = (turn: Turn) => string
const n = (v: number): string => String(Math.round(v * 10) / 10)
const GOLD = '#fbc231'
const wave = (t: number, speed = 9): number => Math.sin(t * speed)
const hopOf = (t: number, go: number, high = 12): number => Math.abs(wave(t, 8)) * high * go

export const note = (x: number, y: number, fill: string, k = 1): string =>
  at(
    x,
    y,
    path('M0 0V-20L14 -24V-5', { w: 4.4 }) +
      oval(-4, 1, 5.4, 4.2, { fill, w: 2.6 }) +
      oval(10, -4, 5.4, 4.2, { fill, w: 2.6 }),
    k,
  )
/** Notes that go up and away, one after another. */
const notes = ({ t, go }: Turn, x: number, y: number): string =>
  go < 0.05
    ? ''
    : [0, 1, 2]
        .map((i) => {
          const u = (t * 0.9 + i / 3) % 1
          return `<g opacity="${n(Math.min(1, (1 - u) * 2) * go)}">${note(x + Math.sin(u * 6 + i) * 9 + i * 7, y - u * 44, ['#e4573d', '#4b8fdc', '#5da05a'][i] ?? '', 0.8)}</g>`
        })
        .join('')

/** Net that stands out all round, its middle at 0, y. */
const tutu = (y: number, fill: string, edge: string, w = 40): string =>
  path(
    `M${n(-w * 0.55)} ${n(y - 6)}Q${n(-w)} ${n(y - 2)} ${n(-w)} ${n(y + 6)}q5 7 11 2q5 7 11 2q6 7 ${n(w - 22)} 3q6 3 ${n(w - 22)} -3q5 4 11 -2q7 4 11 -2Q${n(w)} ${n(y - 2)} ${n(w * 0.55)} ${n(y - 6)}Z`,
    { fill, w: 3.4 },
  ) +
  path(`M${n(-w * 0.4)} ${n(y - 1)}l-6 8M0 ${n(y - 1)}v8M${n(w * 0.4)} ${n(y - 1)}l6 8`, {
    ink: edge,
    w: 2.6,
  })

const ACT: Readonly<Record<string, Act>> = {
  goose({ t, go, mood }) {
    const s = wave(t) * go
    return at(
      s * 7,
      -hopOf(t, go, 10),
      goose({
        mood: go > 0.05 || mood === 'glad' ? 'glad' : mood === 'sad' ? 'wide' : 'proud',
        up: 0.35 + 0.5 * Math.abs(s),
        step: s,
      }) + at(-4, -28, tutu(0, '#ff9fc0', '#d65f8a', 42), 1, -6),
      0.94,
    )
  },
  band(turn) {
    const { t, go, mood } = turn
    const puff = 1 + 0.07 * Math.abs(wave(t, 12)) * go
    // The horn goes round it and over its head.
    const pipe = 'M-26 -34Q-34 -8 0 -12Q34 -14 32 -44Q32 -76 26 -92'
    return (
      at(
        0,
        -hopOf(t, go, 5),
        at(
          26,
          -112,
          path('M-26 -16Q0 -26 26 -16L9 20H-9Z', { fill: GOLD, w: 3.8 }) +
            oval(0, -17, 26, 9, { fill: '#e09a12', w: 3.4 }) +
            oval(0, -15, 15, 4.6, { fill: '#8a5a08', w: 0 }),
          puff,
          12,
        ) +
          critter('dog', {
            mood: mood === 'sad' ? 'sad' : go > 0.05 ? 'shut' : 'glad',
            shirt: '#d9402f',
            arms: [48, 66],
            feet: [Math.max(0, wave(t, 8)) * 7 * go, Math.max(0, -wave(t, 8)) * 7 * go],
            hat:
              path('M-16 -20L-17 -39H17L16 -20Q0 -26 -16 -20Z', { fill: '#d9402f', w: 3.4 }) +
              path('M-16 -24Q0 -30 16 -24', { ink: GOLD, w: 4 }) +
              oval(0, -42, 4.6, 5.6, { fill: '#fffaf0', w: 2.8 }),
          }) +
          path(pipe, { w: 15 }) +
          path(pipe, { ink: GOLD, w: 8.4 }) +
          path('M-26 -36Q-30 -62 -12 -64', { w: 9 }) +
          path('M-26 -36Q-30 -62 -12 -64', { ink: GOLD, w: 3.8 }),
        0.84,
      ) + notes(turn, 30, -104)
    )
  },
  juggle({ t, go, mood }) {
    const u = go > 0.05 ? t * 1.1 : 0.12
    const balls = ['#e4573d', GOLD, '#4b8fdc', '#ff8fb5']
      .map((fill, i) => {
        const a = ((u + i / 4) % 1) * Math.PI
        return (
          oval(-Math.cos(a) * 42, -66 - Math.sin(a) * 58, 9, 9, { fill, w: 3.2 }) +
          oval(-Math.cos(a) * 42 - 3, -69 - Math.sin(a) * 58, 2.4, 2, { fill: '#fff', w: 0 })
        )
      })
      .join('')
    return at(
      0,
      0,
      critter('frog', {
        mood: mood ?? 'glad',
        arms: [104 + wave(t, 14) * 14 * go, 104 - wave(t, 14) * 14 * go],
        tilt: wave(t, 7) * 6 * go,
        shirt: '#8d63c9',
      }) + balls,
      0.88,
    )
  },
  pie({ t, go, mood }) {
    const dip = go > 0.05 ? Math.max(0, wave(t, 7)) : 0
    const pie =
      path('M-30 -4H30L22 13H-22Z', { fill: '#dfe6ec', w: 3.4 }) +
      path('M-32 -5Q-30 -25 0 -25T32 -5Z', { fill: '#eba94e', w: 3.4 }) +
      path('M-15 -19l3 9M0 -22v10M15 -19l-3 9', { ink: '#a65f1e', w: 3 })
    const crumbs = [0, 1, 2, 3, 4]
      .map((i) =>
        oval(
          Math.cos(i * 1.4) * (30 + dip * 18),
          -34 - Math.abs(Math.sin(i * 2.2)) * 26 * dip,
          3,
          3,
          { fill: '#c2572b', w: 0 },
        ),
      )
      .join('')
    return (
      critter('bear', {
        mood: mood ?? (dip > 0.3 ? 'shut' : 'glad'),
        arms: [58, 58],
        nod: dip * 24,
        open: go > 0.05 ? 1 - dip : 0,
        belt: path('M-15 -58L0 -36L15 -58Q0 -64 -15 -58Z', { fill: '#fffaf0', w: 3 }),
        hat:
          go > 0.05 || mood
            ? path('M-16 8Q-20 18 -8 20Q0 27 8 20Q20 18 16 8Q8 14 0 13T-16 8Z', {
                fill: '#fff6e6',
                w: 2.6,
              }) +
              oval(-9, 14, 3, 3, { fill: '#b03a5b', w: 0 }) +
              oval(6, 17, 2.6, 2.6, { fill: '#b03a5b', w: 0 })
            : '',
      }) +
      (dip > 0.1 ? crumbs : '') +
      at(0, -20, pie, 1.06)
    )
  },
  pigs({ t, go, mood }) {
    const s = wave(t, 8) * go
    const a = 128 + s * 26
    const { x, y } = handAt(1, a)
    return at(
      0,
      -hopOf(t, go, 4),
      at(
        x,
        y,
        path('M-15 16L15 -20', { w: 8 }) +
          path('M-15 16L15 -20', { ink: '#fffaf0', w: 3 }) +
          oval(16, -21, 6.6, 6.6, { fill: GOLD, w: 3 }),
        1,
        s * 40,
      ) +
        critter('pig', {
          mood: mood ?? 'glad',
          shirt: '#2f6fc0',
          arms: [30 - s * 16, a],
          feet: [Math.max(0, s) * 14, Math.max(0, -s) * 14],
          belt: path('M-16 -57L18 -16M16 -57L-18 -16', { ink: '#fffaf0', w: 4 }),
          hat:
            path('M-15 -21L-18 -44Q0 -50 18 -44L15 -21Q0 -27 -15 -21Z', {
              fill: '#2f6fc0',
              w: 3.6,
            }) +
            path('M-15 -25Q0 -31 15 -25', { ink: GOLD, w: 5 }) +
            oval(0, -37, 4.6, 4.6, { fill: GOLD, w: 2.6 }) +
            path('M-4 -47Q-9 -60 3 -62Q10 -56 4 -47Z', { fill: '#e4573d', w: 3 }),
        }),
      // With its plume it is as high as the others.
      0.81,
    )
  },
  goats(turn) {
    const { t, go, mood } = turn
    const one = (i: number, x: number, k: number, y = 0): string => {
      const open = go > 0.05 ? 0.35 + 0.6 * Math.abs(Math.sin(t * 5 + i * 1.3)) : 0.65
      const shirt = ['#8d63c9', '#e4573d', '#2f9c93'][i] ?? null
      return at(
        x,
        y,
        critter('goat', {
          mood: mood ?? 'shut',
          open: mood ? 0 : open,
          tilt: Math.sin(t * 5 + i * 1.3) * 7 * go,
          arms: [46, 46],
          shirt,
        }) +
          path('M-20 -41L0 -36L20 -41V-19L0 -14L-20 -19Z', { fill: '#fffdf4', w: 3.2 }) +
          path('M0 -36V-14M-14 -33l8 2M-14 -27l8 2M6 -31l8 -2M6 -25l8 -2', {
            ink: '#8a7a9a',
            w: 2.4,
          }),
        k,
      )
    }
    return one(0, -34, 0.66, -4) + one(2, 34, 0.66, -4) + one(1, 0, 0.72) + notes(turn, 34, -88)
  },
  puppets({ t, go, mood }) {
    const s = Math.sin(t * 7)
    const up = (k: number): number => (go > 0.05 ? k * 7 : 0)
    const doll = (b: 'mouse' | 'cat', x: number, k: number, shirt: string): string =>
      at(
        x,
        -58 + up(k),
        path('M-14 0Q-16 -20 0 -22T14 0V14H-14Z', { fill: shirt, w: 4 }) +
          path('M-12 -10L-22 -18M12 -10L22 -18', { w: 11 }) +
          path('M-12 -10L-22 -18M12 -10L22 -18', { ink: shirt, w: 5 }) +
          at(0, -38, head(b, mood ?? 'glad', go > 0.05 && k > 0 ? 0.8 : 0), 0.82),
        0.74,
        k * 7 * go,
      )
    let stripes = ''
    for (let i = 0; i < 6; i += 2) stripes += `M${n(-44 + i * 14.7)} -58h14.7V-2h-14.7Z`
    return (
      path('M-44 -112H44V-52H-44Z', { fill: '#3b3358', w: 0 }) +
      oval(-30, -96, 1.8, 1.8, { fill: '#ffe07a', w: 0 }) +
      oval(4, -103, 1.8, 1.8, { fill: '#ffe07a', w: 0 }) +
      oval(32, -92, 1.8, 1.8, { fill: '#ffe07a', w: 0 }) +
      doll('mouse', -19, s, '#4b8fdc') +
      doll('cat', 20, -s, '#e8628f') +
      path('M-44 -112Q-40 -84 -42 -58M44 -112Q40 -84 42 -58', { w: 12 }) +
      path('M-44 -112Q-40 -84 -42 -58M44 -112Q40 -84 42 -58', { ink: '#d9402f', w: 6 }) +
      path('M-44 -58H44V-2H-44Z', { fill: '#fff3d6', w: 0 }) +
      path(stripes, { fill: '#e4573d', w: 0 }) +
      path('M-44 -58H44V-2H-44Z', { w: 3.8 }) +
      box(-50, -64, 100, 11, 4, { fill: GOLD, w: 3.4 }) +
      path(
        'M-50 -112H50L44 -96q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0q-6 6 -11 0Z',
        { fill: '#d9402f', w: 3.6 },
      )
    )
  },
  cat({ t, go, mood }) {
    const breath = Math.sin(t * 3) * 0.05 * go
    const z = (i: number): string => {
      const u = go > 0.05 ? (t * 0.5 + i / 3) % 1 : ([0.15, 0.45, 0.78][i] ?? 0)
      return `<g opacity="${n(Math.min(1, (1.05 - u) * 2.4))}">${word(24 + u * 24 + Math.sin(u * 7) * 4, -66 - u * 42, 15 + u * 13, 'z', '#3a62a8')}</g>`
    }
    return (
      path('M-52 -4Q-58 -22 -42 -23H42Q58 -22 52 -4Q0 6 -52 -4Z', { fill: '#d9402f', w: 3.8 }) +
      path('M-44 -16H44', { ink: '#f58a76', w: 4 }) +
      oval(-54, -13, 4.6, 4.6, { fill: GOLD, w: 2.8 }) +
      oval(54, -13, 4.6, 4.6, { fill: GOLD, w: 2.8 }) +
      `<g transform="translate(0 -20) scale(1 ${(1 + breath).toFixed(3)})">` +
      path('M-34 2Q-44 -34 0 -38Q46 -36 44 2Z', { fill: '#f59a45', w: 3.8 }) +
      path('M12 -36l-3 11M24 -32l-5 10M34 -23l-8 7', { ink: '#cc6d1f', w: 4 }) +
      '</g>' +
      path('M42 -23Q50 -14 34 -15Q8 -12 0 -18', { w: 13 }) +
      path('M42 -23Q50 -14 34 -15Q8 -12 0 -18', { ink: '#f59a45', w: 6 }) +
      at(-22, -42, head('cat', mood === 'glad' ? 'glad' : 'shut'), 0.9, -9 + breath * 40) +
      [0, 1, 2].map(z).join('')
    )
  },
  mouse({ t, go, mood }) {
    const shake = go > 0.05 ? Math.sin(t * 34) * 1.4 : 0
    const up = go > 0.05 ? 0.5 + 0.5 * Math.min(1, Math.max(-1, Math.sin(t * 4) * 1.8)) : 1
    const y = -58 - up * 48
    const plate = (x: number): string =>
      box(x - 7, y - 26, 14, 52, 6, { fill: '#5b6478', w: 3.6 }) +
      box(x - 3, y - 19, 4, 38, 2, { fill: '#8f9ab0', w: 0 })
    const arms = 92 + up * 66
    return at(
      shake,
      0,
      path(`M-54 ${n(y)}H54`, { w: 9 }) +
        path(`M-54 ${n(y)}H54`, { ink: '#c5cedb', w: 3.6 }) +
        plate(-46) +
        plate(46) +
        critter('mouse', {
          mood: mood ?? (go > 0.05 && up < 0.9 ? 'shut' : 'glad'),
          arms: [arms, arms],
          belt:
            path('M-24 -31Q0 -23 24 -31V-18Q0 -10 -24 -18Z', { fill: '#3b3358', w: 3 }) +
            box(-6, -29, 12, 11, 2, { fill: GOLD, w: 2.6 }),
          shirt: '#e4573d',
        }) +
        (go > 0.05 && up < 0.9
          ? path('M-40 -98l-6 -5M38 -100l7 -5', { ink: '#4b9fd8', w: 5 })
          : ''),
      0.88,
    )
  },
  cow({ t, go, mood }) {
    // She turns on one toe: what is seen of her gets narrow and wide again.
    const spin = go > 0.05 ? Math.cos(t * 6) : 1
    const k = Math.sign(spin || 1) * Math.max(0.28, Math.abs(spin))
    return (
      `<g transform="translate(0 ${n(-hopOf(t, go, 5))}) scale(${(k * 0.94).toFixed(3)} .94)">` +
      critter('cow', {
        mood: mood ?? 'glad',
        arms: [152, 152],
        feet: [0, 13],
        tilt: 5,
        belt:
          path('M-19 -57Q0 -66 19 -57Q26 -44 25 -34H-25Q-26 -44 -19 -57Z', {
            fill: '#ffb3cd',
            w: 3.4,
          }) + tutu(-30, '#ffc7da', '#e07fa4', 46),
      }) +
      '</g>'
    )
  },
  // ── what is pinned there at level 5 ──
  tea({ t, go }) {
    const puff = (x: number, i: number): string => {
      const u = go > 0.05 ? (t * 0.7 + i / 2) % 1 : 0.4
      return `<g opacity="${n(1 - u * 0.7)}">${path(`M${n(x)} ${n(-72 - u * 16)}q7 -7 0 -14t0 -14`, { ink: '#fff', w: 6 }) + path(`M${n(x)} ${n(-72 - u * 16)}q7 -7 0 -14t0 -14`, { ink: '#9fb8c9', w: 2.6 })}</g>`
    }
    return (
      puff(28, 0) +
      puff(-22, 1) +
      path('M-52 -34Q-66 -30 -64 -48', { w: 11 }) +
      path('M-52 -34Q-66 -30 -64 -48', { ink: '#5bb0a4', w: 5 }) +
      path('M-52 -26Q-52 -56 -24 -57T4 -26Q4 -4 -24 -4T-52 -26Z', { fill: '#5bb0a4', w: 3.8 }) +
      path('M-40 -52Q-24 -64 -8 -52Z', { fill: '#7ccabf', w: 3.4 }) +
      oval(-24, -62, 5, 5, { fill: GOLD, w: 3 }) +
      path('M2 -38Q18 -38 12 -50', { w: 12 }) +
      path('M2 -38Q18 -38 12 -50', { ink: '#5bb0a4', w: 5.6 }) +
      oval(-32, -30, 5, 5, { fill: '#fff6e0', w: 0 }) +
      oval(-17, -23, 5, 5, { fill: '#fff6e0', w: 0 }) +
      oval(32, -4, 29, 6, { fill: '#fffaf0', w: 3.4 }) +
      path('M12 -30H52Q52 -6 32 -6T12 -30Z', { fill: '#fffaf0', w: 3.8 }) +
      path('M52 -26q12 0 10 8t-14 6', { w: 4 }) +
      path('M14 -22H50', { ink: '#e8628f', w: 4 })
    )
  },
  snack({ t, go }) {
    const lift = go > 0.05 ? Math.abs(Math.sin(t * 5)) * 6 : 0
    return (
      oval(0, -5, 54, 8, { fill: '#dff0fa', w: 3.6 }) +
      path('M-44 -10L-10 -10L-27 -44Z', { fill: '#f7d79b', w: 3.8 }) +
      path('M-39 -16H-15M-36 -22H-18', { ink: '#5da05a', w: 5 }) +
      at(
        22,
        -lift,
        oval(0, -32, 22, 21, { fill: '#e4483a', w: 3.8 }) +
          path('M0 -50Q0 -62 7 -66', { w: 4.4 }) +
          path('M3 -58Q16 -68 22 -58Q12 -50 3 -58Z', { fill: '#6cb35b', w: 3 }) +
          path('M-13 -38q2 -7 8 -8', { ink: '#ffb0a4', w: 4.4 }),
      )
    )
  },
  nap({ t, go }) {
    const u = go > 0.05 ? Math.sin(t * 2.4) * 3 : 0
    return (
      path(
        'M-52 -8Q-58 -46 -44 -42Q0 -50 44 -42Q58 -46 52 -8Q58 2 44 -2Q0 6 -44 -2Q-58 2 -52 -8Z',
        { fill: '#a9c9f3', w: 3.8 },
      ) +
      path('M-38 -32Q0 -38 38 -32', { ink: '#dcebff', w: 5 }) +
      at(
        0,
        -76 + u,
        path('M8 -25A26 26 0 1 0 25 12A21 21 0 0 1 8 -25Z', { fill: '#ffd84f', w: 3.8 }) +
          path('M-14 2q4 5 8 0', { w: 3 }) +
          path('M-8 11q5 4 9 0', { w: 2.6 }),
      ) +
      word(34, -66 + u, 18, 'z', '#3a62a8') +
      word(46, -84 + u, 24, 'z', '#3a62a8')
    )
  },
}
export const actOf = (who: string): Act | null => ACT[who] ?? null

/** Next show's donkey, who is early and has a watch. `look` is how far its watch is up. */
export function donkey(t: number, look: number): string {
  const { x, y } = handAt(-1, 40 + 70 * look)
  return (
    critter('donkey', {
      mood: look > 0.5 ? 'sad' : 'calm',
      arms: [40 + 70 * look, 24],
      shirt: '#3f8f5a',
      feet: [0, Math.max(0, Math.sin(t * 13)) * 6 * look],
      tilt: -7 * look,
      hat:
        path('M-22 -23H22M-14 -25V-46H14V-25Z', { fill: '#3b3358', w: 4 }) +
        path('M-13 -30H13', { ink: '#e4573d', w: 6 }),
    }) +
    (look > 0.1
      ? oval(x, y, 10, 10, { fill: '#fffaf0', w: 3.4 }) +
        path(`M${n(x)} ${n(y - 6)}V${n(y)}H${n(x + 4)}`, { w: 2.6 })
      : '')
  )
}
/** A cricket, for a stage with nobody on it, about 34 high. */
export function cricket(t: number, go: number): string {
  const s = Math.sin(t * 40) * go
  const leg = (d: string): string => path(d, { w: 4 })
  return (
    leg('M-8 -10L-20 -26L-26 0M4 -8L2 0M12 -9L15 0') +
    path('M-24 -12Q-8 -26 16 -18Q24 -12 16 -7Q-6 -2 -24 -12Z', { fill: '#7cb648', w: 3.2 }) +
    `<g transform="rotate(${n(-6 + s * 9)} 10 -18)">${path('M12 -18Q-8 -30 -28 -18Q-10 -12 12 -18Z', { fill: '#a9d86c', w: 2.8 })}</g>` +
    oval(19, -18, 9, 9, { fill: '#8cc653', w: 3.2 }) +
    oval(22, -20, 3.2, 3.6, { fill: '#fff', w: 2 }) +
    oval(23, -20, 1.4, 1.7, { fill: INK, w: 0 }) +
    path('M20 -26Q22 -40 32 -42M16 -27Q14 -40 22 -46', { w: 2.4 })
  )
}
