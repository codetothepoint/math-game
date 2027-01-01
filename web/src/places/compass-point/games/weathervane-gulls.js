import { GULLS, next, read, write, WRONG } from '../../../town-games/weathervane-gulls/gulls.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { body, wing } from '../gulls.js'
import { SPOTS } from '../land.js'
import { makeClock } from './moment.js'
// The gulls on the weathervane of the Surveyor's Tent (specs/games/w04-compass-point.md CO-701 to CO-703): four sit on its arrow, three who
// look into the wind and one who looks the wrong way. The wind swings them all round together; the next time it blows that one off.
export { read }
const S = SPOTS.vane
export const at = { x: S.x, z: S.z },
  high = S.y
const SIZE = 0.66,
  GAP = 0.47,
  PERCH = 0.24, // from the arrow to the middle of a bird
  ROUND = 2.5,
  OFF = 5.6,
  STREAKS = 6
/** How the arrow hangs in the wind by itself. */
const idle = (t) => -0.55 + Math.sin(t * 0.5) * 0.3 + Math.sin(t * 1.3) * 0.1

export function make({ add, many, calm, play, keep, player, town }) {
  const birds = Array.from({ length: GULLS }, () => {
      const b = add((k) => {
          for (const s of [-1, 1]) k.rod([s * 0.06, -0.15, 0], [s * 0.06, -0.34, 0.02], 0.018, 4, { c: '#f28a35', ink: '#6b3206', w: 0.45 }) // prettier-ignore
          body(k)
        }),
        w = [1, -1].map((s) => add(wing(s)))
      b.add(...w)
      b.rotation.order = 'YXZ'
      return { b, w }
    }),
    wind = many((k) => {
      // a streak of it, pointed at both ends, with a curl
      k.path([[-0.75, 0, 0], [-0.3, 0.03, 0], [0.2, 0, 0], [0.55, 0.03, 0], [0.72, 0.14, 0], [0.6, 0.22, 0], [0.5, 0.15, 0]], '#ffffff', 1.4) // prettier-ignore
    }, STREAKS)
  const { vane } = town
  if (vane) vane.free = false
  const clock = makeClock(calm)
  let what = 0, // what the wind does next
    doing = -1,
    stir = 9,
    heard = 0
  const lasts = () => (doing === 1 ? OFF : ROUND)
  const busy = () => doing >= 0 && clock.t < lasts()
  return {
    boxes: () => [{ x: S.x, z: S.z, a: 0, w: 1, d: 1, y: S.y - 0.4, h: 1 }],
    show(text) {
      what = (text && read(text)) || 0
      doing = -1
      clock.end()
    },
    touch() {
      if (busy()) {
        clock.end()
        return ''
      }
      doing = what
      what = next(what)
      keep(write(what))
      // or still: half round, or with one of them in the air
      clock.start(doing === 1 ? 0.55 + (OFF - 1.15) / 2 : 0.9)
      heard = 0
      play('flap')
      player('curious', 3)
      return doing
        ? 'The wind blows harder. The gull that looks the wrong way is blown off the weathervane, flaps all round the tent, and sits down again, the wrong way round.'
        : 'The wind swings the weathervane round, with four gulls on it. Three look into the wind, and one looks the wrong way.'
    },
    // the one that is wrong looks over its shoulder
    stir() {
      if (busy()) return
      stir = 0
      play('gull')
    },
    step(now, dt) {
      clock.step(dt)
      const { t } = clock
      stir += dt
      const on = busy(),
        off = on && doing === 1,
        // once round, and a little further and back
        u = on ? clamp(t / (off ? 1.9 : 1.8)) : 1,
        spin = on ? 2 * Math.PI * (ease(u) + Math.sin(u * Math.PI * 2) * 0.05 * (1 - u)) : 0,
        a = (calm ? -0.55 : idle(now)) + spin,
        hard = on ? Math.sin(clamp(t / 1.9) * Math.PI) : 0
      if (vane) vane.node.rotation.y = a
      const gust = off ? clamp((t - 0.55) / (OFF - 1.15)) : 0
      if (off && heard === 0 && gust > 0) {
        heard = 1
        play('gull')
      }
      if (off && heard === 1 && t > OFF - 0.7) {
        heard = 2
        play('hop')
      }
      birds.forEach(({ b, w }, i) => {
        const along = (i - (GULLS - 1) / 2) * GAP,
          [x, z] = [S.x + Math.cos(a) * along, S.z - Math.sin(a) * along],
          // the arrow points along +x, and they look that way
          into = a + Math.PI / 2 + (i === WRONG ? Math.PI : 0),
          nod = calm ? 0 : Math.max(0, Math.sin(now * 1.1 + i * 2) - 0.9) * 2.4,
          bounce = on && !off ? Math.abs(Math.sin(t * 9 + i)) * 0.06 * hard : 0
        let flap = hard * (0.45 + Math.sin(t * 26 + i * 2) * 0.55) * (off ? 0.5 : 1),
          open = 0.3 + 0.7 * clamp(hard * 1.6)
        b.scale.setScalar(SIZE)
        if (i === WRONG && gust > 0 && gust < 1) {
          // off it goes with the wind, head over heels at first, and round the tent home
          const r = Math.sin(gust * Math.PI) * 3,
            p = -0.8 + gust * 2 * Math.PI,
            mix = clamp(Math.min(gust, 1 - gust) * 6),
            px = x + (S.x + Math.sin(p) * r - x) * mix,
            pz = z + (S.z + Math.cos(p) * r - z) * mix,
            roll = gust < 0.3 ? (1 - gust / 0.3) * 9 : 0
          b.position.set(px, S.y + PERCH + Math.sin(gust * Math.PI) * 0.7 - Math.sin(gust * 2 * Math.PI) * 0.5, pz) // prettier-ignore
          b.rotation.set(roll * 0.6, mix > 0.95 ? p + Math.PI / 2 : into + (gust > 0.5 ? 0 : roll), roll * 0.5) // prettier-ignore
          flap = Math.sin(t * 22) * 0.9
          open = 1
        } else {
          const look = i === WRONG && stir < 1.6 && !calm ? Math.sin((stir / 1.6) * Math.PI) * 0.9 : off && i !== WRONG && t > 0.7 ? Math.sin(t * 2.4 + i) * 0.5 : 0 // prettier-ignore
          b.position.set(x, S.y + PERCH + bounce, z)
          b.rotation.set(nod, into + look, 0)
        }
        w.forEach((o, j) => {
          const s = j ? -1 : 1
          o.position.set(s * 0.1, 0.06, 0.02)
          o.rotation.set(0, open < 0.6 ? s * 1.15 : 0, s * (open < 0.6 ? -0.25 : 0.1 + flap))
          o.scale.set(open < 0.6 ? 0.55 : open, 1, 1)
        })
      })
      for (let i = 0; i < STREAKS; i++) {
        const s = (t - i * 0.14) / 1.1,
          side = ((i * 0.618) % 1) * 2.6 - 1.3
        // the wind blows out to sea
        wind.put(i, on && s > 0 && s < 1 ? put(S.x + (s - 0.5) * 7 + side * 0.7, S.y + 0.1 + ((i * 0.37) % 1) * 1.1 - 0.3, S.z - (s - 0.5) * 2.4 + side, 0.33, Math.sin(s * Math.PI) * 1.1) : null) // prettier-ignore
      }
    },
    dispose() {
      if (vane) vane.free = true
    },
  }
}
