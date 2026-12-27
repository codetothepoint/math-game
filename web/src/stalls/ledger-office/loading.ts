// The ship as it is loaded (specs/stalls/w04-ledger-office.md §3): each shelf's crates come down the chute and onto the deck, the
// captain counts them against the slip, and what becomes of it is seen at once.
import { box, oval, path } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { words } from '../shop/look.ts'
import { comma, type Size } from '../shop/tens.ts'
import {
  at as put,
  captain,
  DECK,
  HOLD,
  hull,
  parrot,
  pile,
  sea,
  shipBack,
  toot,
} from './harbor.ts'
import { SHIP, tick, wide } from './paper.ts'
import { worth, type Verdict } from './rack.ts'
import { digits } from './rounds.ts'
import { LABEL } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
const clamp = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v))

export interface Loading {
  readonly goes: readonly number[]
  readonly want: number
  readonly ended: Verdict | null
  /** How far it is: the picture coming in, the loads aboard, what comes of it, the tick, and the picture going again. */
  readonly show: Readonly<Record<'door' | 'aboard' | 'act' | 'sent' | 'away', number>>
}
/** Something of the picture that is drawn once and then only moves, or is drawn again when it has changed. */
export interface Layer {
  readonly html: string
  readonly where: string
}
const move = (x: number, y: number, kx = 1, ky = kx, turn = 0): string =>
  `translate(${s1(x)} ${s1(y)}) rotate(${s1(turn)}) scale(${kx.toFixed(3)} ${ky.toFixed(3)})`
/** The picture in front of the rack, in a frame w wide and h high, from the back to the front. Always as many layers. */
export function loading(
  r: Rect,
  { goes, want, ended, show }: Loading,
  dp: number,
): readonly Layer[] {
  const many = goes.length
  const went = goes.reduce((sum, g, i) => sum + g * worth(many, i), 0)
  const k = Math.min(r.w / 478, r.h / 268)
  const [cx, wy] = [r.w * 0.5, r.h - Math.max(46 * k, r.h * 0.17)]
  const t = show.act
  const bad = ended === 'over'
  const short = ended === 'short'
  // The boat bobs as things land in it, and tips up when there is too much.
  const lands = show.aboard < 1 ? Math.sin(show.aboard * 40) * 1.2 : 0
  const tip = bad ? 13 * ease(clamp(t * 2.2, 0, 1)) + Math.sin(t * 16) * 2.5 * (1 - t) : lands
  const loads = goes.map((g, i) => pile((many - 1 - i) as Size, g)).filter((q) => q.w > 0)
  const lost = short ? digits(want - went, many) : []
  const hole = lost.findIndex((d) => d > 0)
  const gap =
    short && hole >= 0 ? pile((many - 1 - hole) as Size, Math.min(9, lost[hole] ?? 1)) : null
  const free = HOLD.w - (gap ? 50 : 0)
  const total = loads.reduce((sum, q) => sum + q.w + 7, 0)
  const fit = Math.min(1.15, free / Math.max(1, total))
  let x = HOLD.x
  const cargo: Layer[] = []
  const each = 1 / Math.max(1, loads.length)
  loads.forEach((q, i) => {
    const u = clamp((show.aboard - i * each) / each, 0, 1)
    if (u > 0) {
      // Down the chute, off its end, and down on the deck with a bump.
      const [sx, sy] = [-250, DECK - 178]
      const [ex, ey] = [-128, DECK - 118]
      const [px, py] =
        u < 0.42
          ? [lerp(sx, ex, u / 0.42), lerp(sy, ey, u / 0.42)]
          : [
              lerp(ex, x, clamp((u - 0.42) / 0.36, 0, 1)),
              lerp(ey, DECK, clamp((u - 0.42) / 0.36, 0, 1) ** 2),
            ]
      const bump = u > 0.78 && u < 1 ? Math.sin(((u - 0.78) / 0.22) * Math.PI) * 0.16 : 0
      cargo.push({
        html: q.svg,
        where: move(px, py, fit * (1 + bump * 0.5), fit * (1 - bump)),
      })
    }
    x += (q.w + 7) * fit
  })
  let more = ''
  if (gap && t > 0) {
    const [w, h] = [clamp(gap.w * fit, 44, 60), clamp(gap.h * fit, 30, 62)]
    const land = ease(clamp(t * 2.4, 0, 1))
    const looks = t < 0.42 ? 1 : Math.sin((t - 0.42) * 15)
    more =
      box(x, DECK - h, w, h, 5, {
        fill: 'rgba(255,255,255,.6)',
        ink: '#c23b14',
        w: 3.5,
        more: 'stroke-dasharray="8 7"',
      }) +
      put(
        x + w / 2 + (1 - land) * 150,
        DECK - 2 - (1 - land) * 130,
        parrot(t >= 1 ? 1 : looks, land < 1 ? Math.abs(Math.sin(t * 40)) : 0),
        1.12,
      )
  }
  const slid = bad ? ease(clamp((t - 0.12) * 2, 0, 1)) : 0
  const glad = !bad && !short && t > 0
  const who = put(
    lerp(112, 165, slid),
    lerp(DECK, DECK + 1, slid) - (glad ? Math.abs(Math.sin(t * Math.PI * 3)) * 9 * (1 - t) : 0),
    captain(t <= 0 ? 'calm' : glad ? 'glad' : 'oh', t > 0 && !short ? 1 : 0, slid > 0.5),
    1.12,
    bad ? -4 : 0,
  )
  const hullAt = move(
    cx + (bad ? -16 * k * ease(clamp(t * 2, 0, 1)) : 0),
    wy + (bad ? -10 * k * ease(clamp(t * 2, 0, 1)) : Math.sin(show.aboard * 6) * 1.5),
    k,
    k,
    tip,
  )
  const aboard = (html: string, where = ''): Layer => ({ html, where: `${hullAt} ${where}` })
  const splash =
    bad && t > 0.1 && t < 0.7
      ? put(
          cx + 186 * k,
          wy + 6,
          [0, 1, 2, 3, 4]
            .map((i) => {
              const a = (t - 0.1) / 0.6
              return oval(
                (i - 2) * 22 * (0.5 + a),
                -Math.sin(a * Math.PI) * (60 - Math.abs(i - 2) * 16),
                7 * (1 - a * 0.5),
                9 * (1 - a * 0.5),
                { fill: '#d5eefa', ink: '#2a6f93', w: 3 },
              )
            })
            .join(''),
          k,
        )
      : ''
  const chute = put(
    cx,
    wy,
    path(`M-300 ${s1(DECK - 206)}L-116 ${s1(DECK - 114)}`, { ink: '#5c3a16', w: 19 }) +
      path(`M-300 ${s1(DECK - 206)}L-116 ${s1(DECK - 114)}`, { ink: '#e0a33a', w: 11 }),
    k,
  )
  const still = (html: string): Layer => ({ html, where: '' })
  const wave = ((show.act + show.aboard) * 88) % 88
  return [
    still(
      box(0, 0, r.w, r.h, 8 * dp, { fill: '#c7ecfb', w: 0 }) +
        oval(r.w * 0.2, wy + 8, r.w * 0.34, r.h * 0.16, { fill: '#a5d89a', w: 0 }) +
        oval(r.w * 0.82, wy + 8, r.w * 0.3, r.h * 0.11, { fill: '#b7e2a6', w: 0 }) +
        oval(r.w * 0.3, r.h * 0.2, 34 * k, 13 * k, { fill: '#fff', w: 0 }) +
        oval(r.w * 0.36, r.h * 0.17, 26 * k, 15 * k, { fill: '#fff', w: 0 }),
    ),
    still(show.act > 0 || show.aboard >= 1 ? '' : chute),
    aboard(shipBack()),
    ...[0, 1, 2, 3].map((i) => {
      const c = cargo[i]
      return c ? aboard(c.html, c.where) : still('')
    }),
    aboard(more + who),
    aboard(hull()),
    aboard(glad ? toot(clamp(t * 0.8 + 0.08, 0, 0.72)) : ''),
    { html: sea(cx / k + 110, (r.h - wy) / k + 10), where: move(cx - wave * k, wy, k) },
    still(splash),
    still(board(r, goes, want, dp, show)),
    still(
      box(1.5 * dp, 1.5 * dp, r.w - 3 * dp, r.h - 3 * dp, 8 * dp, { ink: '#6e3c17', w: 4.5 * dp }),
    ),
  ]
}
/** How far to the side the picture still is, or is again. */
export const aside = ({ door, away }: Loading['show'], w: number): number =>
  (1 - ease(door)) * w + ease(away) * w

/** What the captain counts: how many were wanted, and how many are aboard so far. */
function board(
  r: Rect,
  goes: readonly number[],
  want: number,
  dp: number,
  show: Loading['show'],
): string {
  const many = goes.length
  const went = goes.reduce((sum, g, i) => sum + g * worth(many, i), 0)
  const t = clamp(show.aboard, 0, 1)
  const fs = clamp(r.h * 0.075, 15 * dp, 24 * dp)
  const on = goes.reduce((sum, g, i, list) => {
    const used = list.filter((v) => v > 0)
    const at = list.slice(0, i + 1).filter((v) => v > 0).length
    return sum + (g > 0 && t * used.length >= at - 0.2 ? g * worth(many, i) : 0)
  }, 0)
  const label = Math.max(wide(LABEL.wanted, fs), wide(LABEL.board, fs))
  const value = Math.max(wide(comma(want), fs), wide(comma(went), fs), fs * 2)
  const w = label + value + fs * 3
  const [x, y, h] = [r.w - w - 12 * dp, 12 * dp, fs * 3]
  const over = show.act > 0
  const right = went === want
  return (
    box(x, y, w, h, 9 * dp, { fill: '#fffaf0', ink: '#6e4a1c', w: 3 * dp }) +
    words(x + fs * 0.6, y + fs * 1.25, fs, LABEL.wanted, '#5c4a3a') +
    words(x + fs * 0.6, y + fs * 2.5, fs, LABEL.board, '#5c4a3a') +
    words(x + label + fs * 1.1, y + fs * 1.25, fs, comma(want), SHIP.ink) +
    words(
      x + label + fs * 1.1,
      y + fs * 2.5,
      fs,
      comma(on),
      over && !right ? '#c23b14' : '#33211a',
    ) +
    (right ? tick(x + w - fs * 0.95, y + h / 2, fs * 0.72, show.sent) : '')
  )
}
