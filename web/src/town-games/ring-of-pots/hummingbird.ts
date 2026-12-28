// The hummingbird that comes to the ring of pots (specs/games/w04-cogsworth.md CG-202), looking right, the tip of its bill at (46, 6).
import { INK, oval, path } from '../draw.ts'

/** beat: how far its wings have beaten. */
export function bird(beat: number): string {
  const up = Math.sin(beat * 7)
  const wing = (dx: number, c: string): string =>
    path(
      `M${(-2 + dx).toFixed(1)} -6Q${(-26 + dx).toFixed(1)} ${(-30 - up * 22).toFixed(1)} ${(-54 + dx).toFixed(1)} ${(-16 - up * 44).toFixed(1)}Q${(-30 + dx).toFixed(1)} ${(2 - up * 14).toFixed(1)} ${(-2 + dx).toFixed(1)} 6Z`,
      { fill: c, w: 4 },
    )
  return (
    wing(8, '#9fe0d4') +
    path('M-30 22L-58 52L-40 50L-34 62L-16 30Z', { fill: '#2f8a7e', w: 4 }) +
    path('M14 -14Q-14 -14 -32 24Q-10 40 10 20Q22 6 14 -14Z', { fill: '#35b09c', w: 4 }) +
    path('M14 2Q2 10 -8 30Q4 32 12 18Q19 10 14 2Z', { fill: '#fffaf0', w: 0 }) +
    path('M12 6Q18 16 6 20Q-2 12 4 2Z', { fill: '#ef4f6b', w: 3 }) +
    oval(10, -10, 15, 14, { fill: '#35b09c', w: 4 }) +
    path('M23 -10L50 4', { w: 5 }) +
    oval(14, -13, 4, 4.6, { fill: '#ffffff', w: 2 }) +
    oval(15, -13, 2.4, 3, { fill: INK, w: 0 }) +
    wing(-4, '#c4f0e6')
  )
}
