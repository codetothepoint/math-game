// Who comes to the fair (specs/stalls/w04-paddock-builder.md PB-04, PB-15): six kinds of animals, each standing, trotting, lying
// down to chew, kicking up its heels or with its chin on a rail. Every one faces right, stands with its feet on 0, 0 and is about 62
// high; `HEADS` has the faces.
import { oval, path } from '../../town-games/draw.ts'
import type { Beast } from './rounds.ts'
import { HEADS, type Mood } from './heads.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`
/** The other way round. */
export const turned = (inner: string): string => `<g transform="scale(-1 1)">${inner}</g>`

export interface Pose {
  readonly how?: 'stand' | 'lie' | 'kick'
  readonly mood?: Mood
  /** Where it is in its trot, a whole step from 0 to 1. */
  readonly step?: number
  /** How far its jaw is down as it chews, from 0 to 1. */
  readonly jaw?: number
  /** The color of its neckerchief, which its patch of grass takes as well. */
  readonly scarf?: string
  /** What hangs from its mouth. */
  readonly bite?: string
}

interface Coat {
  readonly fill: string
  /** The legs further off. */
  readonly far: string
  readonly hoof: string
  /** How thick a leg is, and how long. */
  readonly leg: readonly [w: number, h: number]
  /** The body when it stands, its foot at y = 0, and when it lies. */
  readonly body: string
  readonly lying: string
  /** What is on the body: over it, inside its edge. */
  readonly marks: string
  readonly lyingMarks: string
  readonly tail: readonly [stand: string, lie: string]
  /** Where the four legs are: the two near ones, then the two far ones. */
  readonly legs: readonly number[]
  /** The head's middle when it stands and when it lies, and its size. */
  readonly head: readonly [x: number, y: number, k: number]
  readonly rest: readonly [x: number, y: number]
  /** The neckerchief's own place under the head. */
  readonly neck: readonly [x: number, y: number]
}
const wool = (points: readonly (readonly [number, number, number])[], fill: string): string =>
  points.map(([x, y, r]) => oval(x, y, r, r, { fill, w: 6 })).join('') +
  points.map(([x, y, r]) => oval(x, y, r, r, { fill, w: 0 })).join('')
const curls = (d: string): string => path(d, { ink: '#cfc3ae', w: 2.6 })
const FLEECE = [
  [-20, -28, 10],
  [-13, -38, 10],
  [0, -41, 11],
  [12, -36, 10],
  [15, -25, 9.4],
  [6, -18, 9.4],
  [-8, -17, 9.6],
  [-18, -19, 8.6],
  [-2, -29, 14],
] as const
const FLAT = [
  [-24, -14, 10],
  [-17, -24, 10.4],
  [-3, -28, 11.4],
  [10, -23, 10.6],
  [15, -12, 9.6],
  [2, -9.4, 9],
  [-12, -9.4, 9],
  [-3, -17, 13],
] as const

const COATS: Readonly<Record<Beast, Coat>> = {
  goat: {
    fill: '#fffdf6',
    far: '#ddd3c1',
    hoof: '#5b4a44',
    leg: [5.6, 21],
    body: 'M-25 -37C-20 -44 -4 -42 8 -45C19 -46 23 -36 21 -28C18 -18 4 -16 -8 -16.5C-22 -17 -29 -24 -25 -37Z',
    lying:
      'M-29 -13C-29 -27 -16 -30 -2 -29C10 -31 21 -26 22 -14C22 -5 16 -3 4 -3H-20C-26 -3 -29 -6 -29 -13Z',
    marks: 'M-21 -44Q-25 -26 -13 -24Q-3 -25 -3 -45Z',
    lyingMarks: 'M-22 -32Q-24 -13 -12 -12Q-2 -13 -2 -32Z',
    tail: [
      'M-23 -36Q-34 -42 -31 -51Q-23 -48 -19 -40Z',
      'M-26 -20Q-37 -24 -36 -33Q-27 -32 -21 -24Z',
    ],
    legs: [-18, 13, -10, 19],
    head: [22, -51, 1],
    rest: [21, -34],
    neck: [16, -36],
  },
  sheep: {
    fill: '#fff7e6',
    far: '#3a3038',
    hoof: '#241c24',
    leg: [5.4, 15],
    body: '',
    lying: '',
    marks: '',
    lyingMarks: '',
    tail: ['', ''],
    legs: [-14, 8, -7, 14],
    head: [21, -38, 1],
    rest: [21, -26],
    neck: [17, -24],
  },
  pig: {
    fill: '#ffb7c2',
    far: '#e98d9d',
    hoof: '#b5566a',
    leg: [8.4, 13],
    body: 'M-28 -27C-28 -42 -14 -46 0 -45C16 -45 25 -38 25 -26C25 -13 14 -9 -2 -9C-18 -9 -28 -13 -28 -27Z',
    lying:
      'M-31 -15C-31 -29 -16 -32 -2 -32C14 -32 25 -27 25 -15C25 -5 17 -3 2 -3H-18C-27 -3 -31 -7 -31 -15Z',
    marks: '',
    lyingMarks: '',
    tail: [
      'M-27 -30C-36 -28 -38 -38 -32 -38S-31 -29 -39 -33',
      'M-30 -20C-39 -18 -41 -28 -35 -28S-34 -19 -42 -23',
    ],
    legs: [-17, 11, -9, 18],
    head: [22, -33, 1],
    rest: [22, -24],
    neck: [13, -20],
  },
  cow: {
    fill: '#fffdf6',
    far: '#ddd6ce',
    hoof: '#4a3b3f',
    leg: [7.4, 19],
    body: 'M-31 -38C-28 -47 -10 -45 6 -46C20 -47 26 -40 25 -29C24 -17 12 -15 -4 -15C-22 -14 -32 -20 -31 -38Z',
    lying:
      'M-34 -15C-35 -31 -18 -33 -2 -33C16 -34 27 -28 27 -15C27 -5 20 -3 4 -3H-22C-31 -3 -34 -7 -34 -15Z',
    marks:
      'M-34 -46H-18Q-14 -32 -24 -28Q-33 -28 -34 -46ZM-6 -48H12Q13 -35 4 -33Q-6 -33 -6 -48ZM-10 -20Q0 -26 6 -13H-10Z',
    lyingMarks:
      'M-38 -34H-20Q-16 -20 -26 -15Q-36 -15 -38 -34ZM-7 -36H12Q13 -22 4 -20Q-7 -20 -7 -36Z',
    tail: ['M-30 -38Q-40 -34 -38 -20', 'M-33 -17Q-42 -13 -43 -5'],
    legs: [-22, 12, -13, 19],
    head: [25, -47, 1],
    rest: [25, -34],
    neck: [18, -32],
  },
  pony: {
    fill: '#c9803f',
    far: '#99592a',
    hoof: '#3d2a26',
    leg: [7.8, 20],
    body: 'M-28 -37C-27 -48 -14 -46 0 -43C10 -43 27 -46 28 -34C29 -22 15 -17 -2 -17C-18 -16 -29 -22 -28 -37Z',
    lying:
      'M-31 -15C-31 -30 -17 -31 -3 -30C12 -32 28 -29 28 -15C28 -5 18 -3 4 -3H-20C-28 -3 -31 -7 -31 -15Z',
    marks: '',
    lyingMarks: '',
    tail: [
      'M-26 -41C-38 -44 -42 -26 -40 -8Q-32 -6 -29 -14Q-27 -26 -22 -32Z',
      'M-29 -21C-40 -24 -46 -14 -46 -3Q-36 -1 -32 -5Q-29 -12 -25 -14Z',
    ],
    legs: [-20, 13, -12, 19],
    head: [23, -51, 1],
    rest: [22, -36],
    neck: [16, -34],
  },
  goose: {
    fill: '#fffdf6',
    far: '#e0791f',
    hoof: '#f2922e',
    leg: [4, 11],
    body: 'M-31 -33C-24 -31 -16 -36 -4 -35C12 -36 24 -33 22 -21C20 -10 5 -8 -5 -9C-19 -10 -27 -19 -31 -33Z',
    lying:
      'M-33 -25C-26 -21 -18 -26 -6 -26C11 -27 23 -24 22 -13C21 -4 8 -3 -6 -3C-22 -3 -29 -11 -33 -25Z',
    marks: '',
    lyingMarks: '',
    tail: ['', ''],
    legs: [-6, 5],
    head: [15, -55, 1],
    rest: [14, -45],
    neck: [11, -36],
  },
}

/** A leg from the body down, its foot so far before or behind it and so far off the ground. */
function leg(x: number, c: Coat, far: boolean, swing: number, up: number): string {
  const [w, h] = c.leg
  const [fx, fy] = [x + swing, -2.4 - up]
  const d = `M${n(x)} ${n(-h - 3)}L${n(fx)} ${n(fy)}`
  return (
    path(d, { w: w + 5.4 }) +
    path(`M${n(x)} ${n(-h - 3)}L${n(fx)} ${n(fy - 3)}`, { ink: far ? c.far : c.fill, w }) +
    path(`M${n(fx - w * 0.16)} ${n(fy)}h${n(w * 0.32)}`, { ink: c.hoof, w: w * 0.95 })
  )
}
/** A goose has flat feet. */
const web = (x: number, swing: number, up: number): string =>
  path(`M${n(x)} -12L${n(x + swing)} ${n(-2 - up)}`, { w: 7.6 }) +
  path(`M${n(x + swing - 3)} ${n(-1.6 - up)}h10l-4 -3.4Z`, { fill: '#f2922e', w: 2.6 }) +
  path(`M${n(x)} -12L${n(x + swing)} ${n(-3 - up)}`, { ink: '#f2922e', w: 3.2 })

/** What it wears round its neck. */
const kerchief = ([x, y]: readonly [number, number], fill: string): string =>
  path(
    `M${n(x - 12)} ${n(y - 6)}Q${n(x)} ${n(y + 3)} ${n(x + 11)} ${n(y - 5)}L${n(x + 9)} ${n(y + 2)}Q${n(x + 4)} ${n(y + 6)} ${n(x + 1)} ${n(y + 15)}Q${n(x - 6)} ${n(y + 7)} ${n(x - 13)} ${n(y)}Z`,
    { fill, w: 2.6 },
  )

/** One of them. */
export function beast(who: Beast, pose: Pose = {}): string {
  const { how = 'stand', mood = 'calm', step, jaw = 0, scarf, bite } = pose
  const c = COATS[who]
  const lie = how === 'lie'
  const kick = how === 'kick'
  const s = step === undefined ? null : step * Math.PI * 2
  const swing = (i: number): number =>
    kick ? (i % 2 ? 6 : -13) : s === null ? 0 : Math.sin(s + (i === 0 || i === 3 ? 0 : Math.PI)) * 7
  const up = (i: number): number =>
    kick
      ? i % 2
        ? 0
        : 12
      : s === null
        ? 0
        : Math.max(0, Math.cos(s + (i === 0 || i === 3 ? 0 : Math.PI))) * 4
  const legs = (which: readonly number[], far: boolean): string =>
    lie
      ? ''
      : which
          .map((i) => {
            const x = c.legs[i]
            if (x === undefined) return ''
            return who === 'goose' ? web(x, swing(i) * 0.7, up(i)) : leg(x, c, far, swing(i), up(i))
          })
          .join('')
  const skin = { fill: c.fill, w: 3.2 }
  const [front, back] = [lie ? c.lying : c.body, c.tail[lie ? 1 : 0]]
  const tail =
    who === 'pig'
      ? path(back, { w: 6.4 }) + path(back, { ink: '#f58fa2', w: 2.8 })
      : who === 'cow'
        ? path(back, { w: 6.6 }) +
          path(back, { ink: '#fffdf6', w: 2.6 }) +
          (lie
            ? oval(-43, -4, 4.4, 4, { fill: '#4a3432', w: 2.4 })
            : oval(-38, -17, 4, 5.4, { fill: '#4a3432', w: 2.4 }))
        : back
          ? path(back, { fill: who === 'pony' ? '#fbe3a6' : c.fill, w: 2.8 })
          : ''
  // What a lying one has folded under it.
  const folded = lie
    ? who === 'goose'
      ? ''
      : [
          [10, 13],
          [-20, 12],
        ]
          .map(
            ([x = 0, w = 0]) =>
              path(`M${n(x)} -4.4h${n(w)}`, { w: c.leg[0] + 5 }) +
              path(`M${n(x)} -4.4h${n(w - 3)}`, {
                ink: who === 'sheep' ? '#3a3038' : c.fill,
                w: c.leg[0],
              }) +
              path(`M${n(x + w)} -4.4h.6`, { ink: c.hoof, w: c.leg[0] * 0.9 }),
          )
          .join('')
    : ''
  const inside = lie ? c.lyingMarks : c.marks
  const id = `pb-${who}${lie ? 'l' : 's'}`
  const body =
    who === 'sheep'
      ? wool(lie ? FLAT : FLEECE, c.fill) +
        curls(
          lie
            ? 'M-22 -16q3 -5 7 -1M-10 -24q3 -5 7 -1M-3 -13q3 -5 7 -1M6 -22q3 -4 6 0'
            : 'M-19 -29q3 -5 7 -1M-8 -37q3 -5 7 -1M-9 -22q3 -5 7 -1M3 -30q3 -5 7 -1M4 -18q3 -4 6 0',
        )
      : path(front, { ...skin, w: 0 }) +
        (inside
          ? `<clipPath id="${id}"><path d="${front}"/></clipPath><g clip-path="url(#${id})">${path(inside, { fill: who === 'cow' ? '#4a3432' : '#d9a76a', w: 0 })}</g>`
          : '') +
        path(front, { w: 3.2 }) +
        (who === 'goose'
          ? path(
              lie
                ? 'M-21 -20Q-8 -25 4 -19Q0 -9 -10 -8Q-18 -9 -21 -20Z'
                : 'M-20 -29Q-7 -33 5 -27Q1 -15 -9 -14Q-17 -16 -20 -29Z',
              { fill: '#efe8dc', w: 2.6 },
            ) + path(lie ? 'M-12 -13q6 1 9 -3' : 'M-11 -19q6 1 9 -3', { ink: '#c9bfae', w: 2.4 })
          : '') +
        (who === 'pig' && !lie ? path('M-17 -39Q-8 -43 2 -42', { ink: '#ffdde2', w: 4 }) : '')
  const [hx, hy] = lie ? c.rest : [c.head[0], c.head[1]]
  const [nx, ny] = lie ? [hx + c.neck[0] - c.head[0], hy + c.neck[1] - c.head[1]] : c.neck
  const drop = kick ? 3 : 0
  const parts = HEADS[who]({ mood, jaw, ...(bite ? { bite } : {}) })
  const neck = at(hx, hy + drop, parts.neck)
  const all =
    legs([2, 3], true) +
    tail +
    at(hx, hy + drop, parts.behind) +
    legs([0, 1], false) +
    body +
    folded +
    neck +
    (scarf ? kerchief([nx, ny + drop], scarf) : '') +
    at(hx, hy + drop, parts.face)
  return kick ? `<g transform="rotate(16) translate(0 -5)">${all}</g>` : all
}
/** Only its head, its middle at 0, 0 and about 34 across. */
export function head(who: Beast, mood: Mood = 'calm', jaw = 0, bite?: string): string {
  const p = HEADS[who]({ mood, jaw, ...(bite ? { bite } : {}) })
  return p.behind + p.face
}
