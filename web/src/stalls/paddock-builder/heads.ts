// The faces of the animals of specs/stalls/w04-paddock-builder.md: each looks right and a little at whoever plays, its middle at 0, 0.
import { INK, oval, path } from '../../town-games/draw.ts'
import type { Beast } from './rounds.ts'

export type Mood = 'calm' | 'glad' | 'sad' | 'doze' | 'sly'
export interface Face {
  readonly mood: Mood
  readonly jaw: number
  readonly bite?: string
}
export interface Head {
  /** Under the body, over it, and the face itself. */
  readonly behind: string
  readonly neck: string
  readonly face: string
}
const n = (v: number): string => String(Math.round(v * 10) / 10)

/** One eye. `iris`: what is round the pupil; `bar`: a goat's pupil lies flat. */
function eye(x: number, y: number, r: number, mood: Mood, iris = '', bar = false): string {
  if (mood === 'glad')
    return path(`M${n(x - r)} ${n(y + r * 0.5)}q${n(r)} ${n(-r * 1.7)} ${n(r * 2)} 0`, { w: 2.6 })
  if (mood === 'doze')
    return path(`M${n(x - r)} ${n(y)}q${n(r)} ${n(r * 1.1)} ${n(r * 2)} 0`, { w: 2.6 })
  const [dx, dy] = mood === 'sad' ? [-r * 0.1, r * 0.25] : [r * 0.22, 0]
  return (
    oval(x, y, r, r * 1.14, { fill: iris || '#fff', w: 2.4 }) +
    (bar
      ? `<rect x="${n(x + dx - r * 0.62)}" y="${n(y + dy - r * 0.28)}" width="${n(r * 1.24)}" height="${n(r * 0.62)}" rx="1" fill="${INK}"/>`
      : oval(x + dx, y + dy, r * 0.56, r * 0.7, { fill: INK, w: 0 }) +
        oval(x + dx - r * 0.18, y + dy - r * 0.3, r * 0.2, r * 0.22, { fill: '#fff', w: 0 })) +
    (mood === 'sly' ? path(`M${n(x - r * 1.1)} ${n(y - r * 0.4)}h${n(r * 2.2)}`, { w: 3 }) : '')
  )
}
const brows = (a: number, b: number, y: number, mood: Mood): string =>
  mood === 'sad'
    ? path(`M${n(a - 4)} ${n(y + 1.4)}l6 -3.4M${n(b + 4)} ${n(y + 1.4)}l-6 -3.4`, { w: 2.4 })
    : ''
/** A mouth, its middle at x, y and 2r wide. */
function mouth(x: number, y: number, r: number, { mood, jaw }: Face, w = 2.3): string {
  if (mood === 'sad')
    return path(`M${n(x - r * 0.8)} ${n(y + 1.6)}q${n(r * 0.8)} ${n(-r * 0.8)} ${n(r * 1.6)} 0`, {
      w,
    })
  if (mood === 'glad')
    return path(
      `M${n(x - r)} ${n(y - 0.6)}q${n(r)} ${n(r * 0.5)} ${n(r * 2)} 0q${n(-r * 0.2)} ${n(r * 1.3)} ${n(-r)} ${n(r * 1.3)}t${n(-r)} ${n(-r * 1.3)}Z`,
      { fill: '#9c2f3e', w: 2 },
    )
  return path(`M${n(x - r)} ${n(y)}q${n(r)} ${n(r * (0.7 - jaw * 1.1))} ${n(r * 2)} 0`, { w })
}
/** A tuft of grass in the corner of a mouth. */
export const TUFT =
  path('M-1 0Q7 -3 13 1M-1 0Q6 1 9 8M-1 0Q4 3 3 10', { w: 4.6 }) +
  path('M-1 0Q7 -3 13 1M-1 0Q6 1 9 8M-1 0Q4 3 3 10', { ink: '#6cc24a', w: 2 })
const holds = (x: number, y: number, bite?: string): string =>
  bite ? `<g transform="translate(${n(x)} ${n(y)})">${bite}</g>` : ''

function goat(f: Face): Head {
  const horn = (d: string, rings: string): string =>
    path(d, { fill: '#c9ad82', w: 2.6 }) + path(rings, { ink: '#8f7449', w: 1.8 })
  return {
    behind:
      horn('M8 -11Q14 -26 5 -33Q3 -24 1 -13Z', 'M4 -20l7 1M5 -26l5 0') +
      path('M10 -6Q20 -13 27 -8Q23 0 12 1Z', { fill: '#f6b9b0', w: 2.6 }),
    neck:
      path('M-13 0Q-12 14 -14 24L7 26Q8 14 6 4Z', { fill: '#fffdf6', w: 0 }) +
      path('M-13 2Q-12 12 -15 17M6 14Q8 20 7 24', { w: 3.2 }),
    face:
      horn('M-6 -11Q-8 -27 -21 -31Q-19 -20 -13 -9Z', 'M-15 -18l7 -3M-18 -24l6 -4') +
      path('M-10 -6Q-23 -13 -29 -5Q-22 3 -11 1Z', { fill: '#fffdf6', w: 2.6 }) +
      path('M-13 -5Q-21 -9 -25 -5Q-20 -1 -13 -1Z', { fill: '#f6b9b0', w: 0 }) +
      path('M4 18Q3 27 6 33Q12 27 11 17Z', { fill: '#efe5d2', w: 2.4 }) +
      path(
        'M-12 -7C-11 -15 -3 -16 1 -16C8 -16 13 -12 13 -5C14 3 16 9 14 15C12 20 4 21 0 18C-6 13 -13 4 -12 -7Z',
        { fill: '#fffdf6', w: 3 },
      ) +
      path('M-10.4 -8C-9 -14 -4 -14.6 0 -14.5Q2 -7 -1 -2Q-6 5 -9.6 0Q-11 -4 -10.4 -8Z', {
        fill: '#d9a76a',
        w: 0,
      }) +
      path('M7 9.4q3.4 -2 6.6 .4q-1.6 3 -3.6 3q-2.4 0 -3 -3.4Z', { fill: '#5b4148', w: 0 }) +
      eye(-3.6, -4, 4.4, f.mood, '#ffd24a', true) +
      eye(8, -4.4, 4, f.mood, '#ffd24a', true) +
      brows(-4, 9, -11, f.mood) +
      mouth(8, 15, 3.6, f) +
      holds(11, 16, f.bite),
  }
}
function sheep(f: Face): Head {
  const cap = [
    [-8, -12, 6.6],
    [0, -15.4, 7],
    [8, -12, 6.4],
  ] as const
  return {
    behind: path('M9 -4Q20 -8 25 -1Q20 5 11 3Z', { fill: '#3a3038', w: 2.4 }),
    neck: '',
    face:
      path('M-9 -4Q-21 -8 -26 0Q-20 7 -10 4Z', { fill: '#4a3e48', w: 2.6 }) +
      path('M-12 -1Q-18 -3 -21 0Q-17 3 -12 2Z', { fill: '#d98f94', w: 0 }) +
      path(
        'M-11 -6C-11 -14 -4 -15 1 -15C9 -15 12 -10 12 -4C13 3 14 8 12 13C9 18 2 18 -2 15C-7 11 -11 4 -11 -6Z',
        { fill: '#4a3e48', w: 3 },
      ) +
      cap.map(([x, y, r]) => oval(x, y, r, r, { fill: '#fff7e6', w: 5.4 })).join('') +
      cap.map(([x, y, r]) => oval(x, y, r, r, { fill: '#fff7e6', w: 0 })).join('') +
      path('M-5 -15q3 -4 6 0', { ink: '#cfc3ae', w: 2.4 }) +
      (f.mood === 'glad' || f.mood === 'doze'
        ? `<g stroke="#fff">${eye(-3, -2, 4, f.mood).replace(INK, '#fff')}${eye(7.4, -2.2, 3.6, f.mood).replace(INK, '#fff')}</g>`
        : eye(-3, -2, 4.6, f.mood) + eye(7.6, -2.4, 4.2, f.mood)) +
      path('M4.6 8q3.4 -2 6.4 0q-1 2.6 -3.2 2.6t-3.2 -2.6Z', { fill: '#ee9aa2', w: 0 }) +
      mouth(7, 12.6, 3.2, f, 2.2).replace(INK, '#efe2da') +
      holds(10, 13, f.bite),
  }
}
function pig(f: Face): Head {
  return {
    behind: path('M7 -11L15 -22L18 -7Z', { fill: '#f58fa2', w: 2.6 }),
    neck: '',
    face:
      path('M-16 -1C-16 -11 -9 -15 1 -15C12 -15 18 -9 18 0C18 10 11 15 1 15C-10 15 -16 9 -16 -1Z', {
        fill: '#ffb7c2',
        w: 3,
      }) +
      path('M-12 -9Q-20 -17 -17 -24Q-8 -22 -3 -14Z', { fill: '#f58fa2', w: 2.6 }) +
      eye(-3, -4, 4, f.mood) +
      eye(11, -4.4, 3.6, f.mood) +
      brows(-4, 12, -10.4, f.mood) +
      oval(-9, 4, 3.4, 2.4, { fill: '#f58fa2', w: 0 }) +
      oval(8, 4, 8, 6, { fill: '#f58fa2', w: 2.6 }) +
      oval(5, 4, 1.7, 2.5, { fill: '#8a3247', w: 0 }) +
      oval(11, 4, 1.7, 2.5, { fill: '#8a3247', w: 0 }) +
      mouth(5, 11.6, 3.6, f) +
      holds(9, 12, f.bite),
  }
}
function cow(f: Face): Head {
  return {
    behind:
      path('M7 -13Q15 -16 15 -25Q8 -23 3 -15Z', { fill: '#f3e3bd', w: 2.4 }) +
      path('M11 -8Q22 -14 27 -7Q22 0 12 -1Z', { fill: '#4a3432', w: 2.4 }),
    neck: '',
    face:
      path('M-7 -13Q-15 -16 -16 -25Q-9 -24 -2 -15Z', { fill: '#f3e3bd', w: 2.4 }) +
      path('M-10 -8Q-22 -15 -28 -7Q-22 2 -11 0Z', { fill: '#4a3432', w: 2.6 }) +
      path('M-13 -6Q-20 -9 -23 -6.4Q-19 -3 -13 -3Z', { fill: '#f2a9ad', w: 0 }) +
      path(
        'M-12 -6C-12 -14 -5 -16 2 -16C10 -16 14 -12 14 -5C14 2 17 6 16 11C14 18 0 19 -5 14C-10 9 -12 2 -12 -6Z',
        { fill: '#fffdf6', w: 3 },
      ) +
      path('M-10.6 -7C-10 -13 -5 -14.6 -1 -14.6Q1 -6 -2 1Q-6 4 -9 0Q-10.6 -3 -10.6 -7Z', {
        fill: '#4a3432',
        w: 0,
      }) +
      path('M-3 6C1 2 13 2 16 7C18 14 12 18 5 17.4C-3 17 -6 11 -3 6Z', {
        fill: '#f7b6b8',
        w: 2.6,
      }) +
      oval(3, 9, 1.6, 2, { fill: '#8a3f4a', w: 0 }) +
      oval(11, 9, 1.6, 2, { fill: '#8a3f4a', w: 0 }) +
      eye(-3, -4, 4.4, f.mood) +
      eye(8.6, -4.6, 4, f.mood) +
      path('M-7 -8l-3 -2M12 -9l2.6 -2', { w: 2 }) +
      brows(-4, 9, -11, f.mood) +
      mouth(7, 13.6, 3.6, f, 2) +
      holds(11, 14, f.bite),
  }
}
function pony(f: Face): Head {
  return {
    behind:
      path('M5 -13L11 -26L15 -10Z', { fill: '#c9803f', w: 2.6 }) +
      path('M-10 -14C-23 -10 -20 10 -24 23Q-13 26 -8 18Q-3 8 -4 -6Z', { fill: '#fbe3a6', w: 2.8 }),
    neck:
      path('M-12 -4Q-12 12 -16 22L2 26Q6 14 5 4Z', { fill: '#c9803f', w: 0 }) +
      path('M-9 -13C-21 -8 -17 10 -21 22Q-12 23 -9 15Q-5 6 -5 -5Z', { fill: '#fbe3a6', w: 2.8 }),
    face:
      path('M-9 -11L-8 -27L2 -15Z', { fill: '#c9803f', w: 2.6 }) +
      path('M-7 -14L-6 -21L-2 -15Z', { fill: '#f2b48c', w: 0 }) +
      path(
        'M-11 -6C-11 -14 -4 -16 2 -16C10 -16 13 -11 13 -5C14 3 18 8 17 13C15 20 2 20 -2 15C-7 9 -11 2 -11 -6Z',
        { fill: '#c9803f', w: 3 },
      ) +
      path('M2 -14.4Q7 -14 7 -4Q8 3 10 5Q5 6 3 3Q0 -6 2 -14.4Z', { fill: '#fff3dc', w: 0 }) +
      path('M0 8C3 4 14 4 17 9C18.6 15 14 19 8 19C1 19 -3 13 0 8Z', { fill: '#f6cfa6', w: 2.6 }) +
      oval(6, 10.6, 1.4, 1.9, { fill: '#7a4a35', w: 0 }) +
      oval(13, 10.6, 1.4, 1.9, { fill: '#7a4a35', w: 0 }) +
      eye(-3.4, -3, 4.2, f.mood) +
      eye(9.4, -3.6, 3.8, f.mood) +
      brows(-4, 10, -9, f.mood) +
      path('M-6 -18Q4 -24 10 -17Q12 -11 7 -8Q5 -12 1 -10Q-1 -6 -6 -7Q-9 -12 -6 -18Z', {
        fill: '#fbe3a6',
        w: 2.6,
      }) +
      mouth(9, 14.8, 3.4, f, 2) +
      holds(12, 15, f.bite),
  }
}
function goose(f: Face): Head {
  const open = f.mood === 'glad' || f.mood === 'sad'
  return {
    behind: '',
    neck:
      path('M-8 0Q-8 14 -13 24L3 31Q8 28 7 4Z', { fill: '#fffdf6', w: 0 }) +
      path('M-8 1Q-8 14 -12 19.6M7 5L7.2 22', { w: 3.2 }),
    face:
      (open
        ? path('M9 -3L25 -7L15 1L24 6L9 6Z', { fill: '#f2922e', w: 2.6 })
        : path(`M9 -5Q21 -4 26 ${n(1.6 + f.jaw)}Q20 6 9 6Z`, { fill: '#f2922e', w: 2.6 }) +
          path(`M12 1.6L23 ${n(2 + f.jaw)}`, { ink: '#a8570f', w: 2 })) +
      oval(0, 0, 12, 11.4, { fill: '#fffdf6', w: 3 }) +
      eye(4, -2.4, 3.8, f.mood) +
      (f.mood === 'calm' || f.mood === 'sly' ? path('M-1.4 -8.4L8 -5.4', { w: 2.8 }) : '') +
      (f.mood === 'sad' ? path('M-1 -6.4l7 -3', { w: 2.4 }) : '') +
      oval(-1, 4, 2.8, 1.9, { fill: '#ffc9b8', w: 0 }) +
      holds(22, 3, f.bite),
  }
}

export const HEADS: Readonly<Record<Beast, (f: Face) => Head>> = {
  goat,
  sheep,
  pig,
  cow,
  pony,
  goose,
}
