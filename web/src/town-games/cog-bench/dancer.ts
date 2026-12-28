// The dancer of the cog bench (specs/games/w04-cogsworth.md CG-102): a painted wooden doll who stands on her cog and turns with it.
import { oval, path } from '../draw.ts'

export type Pose = 'waits' | 'dances' | 'hides'
const SKIN = '#a8643c'
const HAIR = '#3b2430'
const f = (v: number): string => v.toFixed(1)

/** Her feet at 0, about 150 high. turn: how far round her cog is from where she faces the player, the way clocks go. step: 0 to 1 and round again, for her feet. */
export function dancer(turn: number, pose: Pose, step = 0): string {
  // seen from above, what faces the player and turns the way clocks go looks left next
  const [side, front] = [-Math.sin(turn), Math.cos(turn)]
  const up = pose === 'dances' ? Math.abs(Math.sin(step * Math.PI * 2)) * 7 : 0
  const y = (v: number): string => f(v - up)
  // each arm goes out to her own side, so it shortens as she turns, and is behind her for half of the way round
  const arm = (s: 1 | -1): { behind: boolean; svg: string } => {
    const [shoulder, out] = [s * front * 13, s * front]
    const to = {
      waits: [shoulder + out * 17 + side * 5, -66],
      dances: [out * 9 + side * 6, -158],
      hides: [side * 20 + out * 10, -121],
    }[pose] as [number, number]
    const elbow = {
      waits: [shoulder + out * 20, -84],
      dances: [out * 40 + side * 4, -124],
      hides: [shoulder + out * 20 + side * 14, -98],
    }[pose] as [number, number]
    const d = `M${f(shoulder)} ${y(-100)}Q${f(elbow[0])} ${y(elbow[1])} ${f(to[0])} ${y(to[1])}`
    return {
      behind: pose === 'hides' ? front < -0.2 : s * side > 0.15,
      svg:
        path(d, { w: 15 }) +
        path(d, { ink: SKIN, w: 8 }) +
        oval(to[0], to[1] - up, 6.5, 6.5, { fill: SKIN, w: 3 }),
    }
  }
  const arms = [arm(1), arm(-1)]
  const kick = pose === 'dances' ? Math.sin(step * Math.PI * 2) : 0
  const leg = (s: number, lift: number): string => {
    const [x, foot] = [s * 6 * front, s * (6 + lift * 20) * front]
    const d = `M${f(x)} ${y(-46)}L${f(foot)} ${y(-5 - lift * 16)}`
    return (
      path(d, { w: 13 }) +
      path(d, { ink: '#fff4ee', w: 7 }) +
      oval(foot + side * 2, -3 - up - lift * 16, 8, 5, { fill: '#e85d8a', w: 3 })
    )
  }
  // the frills of her skirt go round with her
  const frill = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 - turn
    return Math.cos(a) > 0.1
      ? path(
          `M${f(Math.sin(a) * 15)} ${y(-66)}L${f(Math.sin(a) * 38)} ${y(-41 + Math.cos(a) * 6)}`,
          { ink: '#d9477c', w: 3 },
        )
      : ''
  }).join('')
  const face = (x: number): number => x * front + side * 17
  const seen = front > -0.35
  const eye = (s: number): string => {
    const x = face(s * 9)
    return pose === 'dances'
      ? path(`M${f(x - 4)} ${y(-120)}q4 -6 8 0`, { w: 3 })
      : oval(x, -121 - up, 3.2, 4.4, { fill: '#2b2230', w: 0 })
  }
  return (
    oval(0, 0, 26, 9, { fill: '#5a2038', w: 0, more: 'opacity=".3"' }) +
    arms.map((a) => (a.behind ? a.svg : '')).join('') +
    leg(-1, Math.max(0, kick)) +
    leg(1, Math.max(0, -kick)) +
    path(
      `M-13 ${y(-72)}Q-36 ${y(-60)} -44 ${y(-42)}Q-30 ${y(-30)} -15 ${y(-36)}Q0 ${y(-27)} 15 ${y(-36)}Q30 ${y(-30)} 44 ${y(-42)}Q36 ${y(-60)} 13 ${y(-72)}Z`,
      { fill: '#ff8fb3', w: 4 },
    ) +
    frill +
    path(`M-14 ${y(-102)}Q0 ${y(-108)} 14 ${y(-102)}L11 ${y(-70)}Q0 ${y(-66)} -11 ${y(-70)}Z`, {
      fill: '#e85d8a',
      w: 4,
    }) +
    oval(0 - side * 14, -140 - up, 12, 11, { fill: HAIR, w: 4 }) +
    oval(0, -123 - up, 22, 21, { fill: seen ? SKIN : HAIR, w: 4 }) +
    (seen
      ? // her hair is a cap that slips round the back of her head as she turns to us
        path(
          `M-22 ${y(-122)}A22 21 0 0 1 22 ${y(-122)}Q${f(side * 14 + 10)} ${y(-138)} ${f(side * 14)} ${y(-137)}T-22 ${y(-122)}Z`,
          { fill: HAIR, w: 3 },
        ) +
        eye(-1) +
        eye(1) +
        oval(face(-14), -113 - up, 3.6, 2.6, { fill: '#e8806a', w: 0 }) +
        oval(face(14), -113 - up, 3.6, 2.6, { fill: '#e8806a', w: 0 }) +
        (pose === 'dances'
          ? path(`M${f(face(-5))} ${y(-113)}Q${f(face(0))} ${y(-105)} ${f(face(5))} ${y(-113)}`, {
              w: 3,
            })
          : path(`M${f(face(-3))} ${y(-110)}Q${f(face(0))} ${y(-108)} ${f(face(3))} ${y(-110)}`, {
              w: 3,
            }))
      : '') +
    arms.map((a) => (a.behind ? '' : a.svg)).join('')
  )
}
