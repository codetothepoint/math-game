// Clock Tower's goose and bear, where they are on the ledge and what they do there (specs/stalls/w04-clock-tower.md §3): worked
// out from how far a result has got.
import { lerp } from '../../town-games/stage.ts'
import { at } from './card.ts'
import { bear, feathers, goose, stars, type Folk } from './folk.ts'
import { LOFT } from './loft.ts'
import type { Show } from './show.ts'

/** Somebody at x along the ledge, `hop` over it, and `in` as far as they are still in the doorway. */
const stands = (
  x: number,
  hop: number,
  out: number,
  inner: string,
  flip = false,
  turn = 0,
): string =>
  `<g transform="translate(${x.toFixed(1)} ${(3 - hop - (1 - out) * 7).toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${((flip ? -1 : 1) * lerp(0.66, 0.92, out)).toFixed(3)} ${lerp(0.66, 0.92, out).toFixed(3)})">${inner}</g>`
const DOOR = LOFT.door

/** Whoever is out on the ledge, in the house's own units. */
export function folk(show: Show, t: number): string {
  const { play, out, beat, bow, bump } = show
  const [g, b] = out
  if (!play || g + b <= 0) return ''
  const step = beat % 1
  const which = Math.floor(beat) % 2 ? 1 : -1
  const hop = step > 0 ? Math.sin(step * Math.PI) * 13 : 0
  const slide = (from: number, to: number): number => lerp(from, to, step > 0 ? step : 1)
  if (play === 'nightcap') {
    const sway = Math.sin(beat * 5) * 2.4
    return stands(
      DOOR - b * 22,
      0,
      b,
      bear({ mood: 'sleepy', up: beat > 0 && beat < 3 ? 0.18 : 0 }, true),
      false,
      sway,
    )
  }
  if (play === 'peek')
    return stands(-DOOR, 0, g, goose({ mood: 'wide' })) + stands(DOOR, 0, b, bear({ mood: 'wide' }))
  if (play === 'goose')
    return stands(
      lerp(-DOOR, -24, g),
      g < 1 ? Math.abs(Math.sin(g * 9)) * 5 : 0,
      g,
      goose({ mood: g < 1 ? 'proud' : 'wide' }),
    )
  if (play === 'bear')
    return stands(
      lerp(DOOR, 24, b),
      b < 1 ? Math.abs(Math.sin(b * 9)) * 5 : 0,
      b,
      bear({ mood: b < 1 ? 'glad' : 'wide', up: b < 1 ? 0 : 0.12 }),
    )
  if (play === 'after')
    // They have danced it already, and are going in.
    return (
      stands(lerp(-DOOR + 44, -DOOR + 34, g), 0, g, goose({ mood: 'sleepy', bow: 0.3 }), true) +
      stands(lerp(DOOR - 24, DOOR - 10, b), 0, b, bear({ mood: 'sleepy', up: 0.75 * g }))
    )
  if (play === 'bump') {
    const hit = bump > 0
    const back = hit ? Math.min(1, bump * 4) : 0
    const [gx, bx] = [lerp(lerp(-DOOR, -12, g), -46, back), lerp(lerp(DOOR, 26, b), 46, back)]
    const run = (k: number): Folk => ({
      mood: hit ? 'dizzy' : 'wide',
      up: hit ? 0.25 : 0.5,
      step: k > 0 && k < 1 ? Math.sin(k * 20) : 0,
    })
    const reel = hit ? Math.sin(bump * 16) * (1 - bump) * 9 : 0
    const fall = Math.sin(back * Math.PI) * 14
    return (
      stands(gx, fall, g, goose(run(g)), false, -9 * back + reel) +
      stands(bx, fall, b, bear(run(b)), false, 9 * back - reel) +
      (hit
        ? at(gx + 24, -108, 0.72, stars(0, t * 0.6)) +
          at(bx, -118, 0.72, stars(0, 0.4 + t * 0.6)) +
          at(0, -52, 0.9, feathers(bump))
        : '')
    )
  }
  const mood = bow > 0 || beat > 0 || play === 'dance' ? 'glad' : 'proud'
  if (play === 'together') {
    // Arm in wing, round and round: each step they change places.
    const [l, r] = [-25, 25]
    const x = slide(which < 0 ? r : l, which < 0 ? l : r)
    const [gx, bx] = beat > 0 ? [x, -x] : [lerp(-DOOR, l, g), lerp(DOOR, r, b)]
    const up = beat > 0 ? 0.85 : 0
    const they = [
      stands(gx, hop, g, goose({ mood, up, step: which * Math.sin(step * Math.PI) }), gx > 0),
      stands(bx, hop * 0.8, b, bear({ mood, up, step: -which * Math.sin(step * Math.PI) })),
    ]
    return (which < 0 ? they.toReversed() : they).join('')
  }
  const side = beat > 0 ? slide(-which * 9, which * 9) : 0
  const up = bow > 0 ? 0.6 * (1 - bow) : beat > 0 ? 0.35 + 0.6 * Math.sin(step * Math.PI) : g * 0.35
  const foot = step > 0 ? which * Math.sin(step * Math.PI) : 0
  return (
    stands(lerp(-DOOR, -56, g) + side * (1 - bow), hop, g, goose({ mood, up, step: foot, bow })) +
    stands(lerp(DOOR, 58, b) + side * (1 - bow), hop, b, bear({ mood, up, step: foot, bow }))
  )
}
