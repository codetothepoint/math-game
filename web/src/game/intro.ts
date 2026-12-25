// The intro (specs/game-flow.md GF-02): the icon's small light alone in the dark, other lights joining it as stars, and
// then the dark opening from it, because it is AST-3R's tail light. No words. A tap or a key skips it from half a second in.
import type { Scope } from '../drawing/scope.js'
import type { StarChart } from '../places/star-chart/star-chart.js'

export const NIGHT = '#0d1328'
const SKIP_FROM = 500
const OPENS_AT = 1650

const cap = (v: number): number => Math.max(0, Math.min(1, v))
const ease = (t: number): number => t * t * (3 - 2 * t)

export interface IntroEnd {
  readonly skipped: boolean
}

/** Plays over `canvas` and ends once `chart`'s picture is all there is to see. The light waits for it if it is slow. */
export function playIntro(
  scope: Scope,
  canvas: HTMLCanvasElement,
  chart: Promise<StarChart>,
  play: (effect: 'jug' | 'proper', step?: number) => void,
): Promise<IntroEnd> {
  const c = canvas.getContext('2d')
  if (!c) return chart.then(() => ({ skipped: true }))
  let W = 0
  let H = 0
  const size = (): void => {
    const d = Math.min(2, window.devicePixelRatio || 1)
    W = window.innerWidth
    H = window.innerHeight
    canvas.width = W * d
    canvas.height = H * d
    c.setTransform(d, 0, 0, d, 0, 0)
  }
  size()
  const over = new AbortController()
  window.addEventListener('resize', size, { signal: over.signal })

  const t0 = performance.now()
  let ready: StarChart | null = null
  let reveal = 0
  let skipped = false
  const skip = (): void => {
    if (performance.now() - t0 > SKIP_FROM) skipped = true
  }
  canvas.addEventListener('pointerdown', skip)
  window.addEventListener('keydown', skip, { signal: over.signal })

  // The same scatter every time: a small repeatable source.
  let seed = 4242
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stars = Array.from({ length: 22 }, (_, i) => ({
    x: random(),
    y: random(),
    r: 1.1 + random() * 1.9,
    at: 620 + i * 36 + random() * 50,
  }))
  let rung = 0

  return new Promise<IntroEnd>((done, failed) => {
    chart.then(
      (s) => {
        ready = s
        s.pause(false)
        s.closeUp()
      },
      (e: unknown) => {
        over.abort()
        failed(e instanceof Error ? e : new Error(String(e)))
      },
    )
    const dot = (x: number, y: number, r: number, colour: string, alpha: number): void => {
      c.globalAlpha = alpha
      c.fillStyle = colour
      c.beginPath()
      c.arc(x, y, r, 0, 7)
      c.fill()
    }
    const frame = (): void => {
      if (over.signal.aborted) return
      const t = performance.now() - t0
      const middle = { x: W / 2, y: H * 0.42 }
      c.clearRect(0, 0, W, H)
      if (!reveal && ready && (skipped || t > OPENS_AT)) {
        reveal = performance.now()
        const chartNow = ready
        chartNow.hero.setMood('curious')
        void chartNow.pullOut(skipped ? 500 : 1700)
        scope.setTimeout(
          () => {
            chartNow.hero.setMood('glad')
            play('proper')
          },
          skipped ? 0 : 900,
        )
      }
      const u = reveal ? (performance.now() - reveal) / (skipped ? 300 : 950) : 0
      const far = Math.hypot(W, H)
      // The dark opens from the light in flat rings.
      for (const [delay, alpha] of [
        [0, 0.42],
        [0.1, 0.62],
        [0.22, 1],
      ] as const) {
        const r = reveal ? ease(cap(u * 1.25 - delay)) * far * 1.02 : 0
        c.globalAlpha = alpha
        c.fillStyle = NIGHT
        c.beginPath()
        c.rect(0, 0, W, H)
        if (r > 0) {
          c.moveTo(middle.x + r, middle.y)
          c.arc(middle.x, middle.y, r, 0, Math.PI * 2, true)
        }
        c.fill()
      }
      // The light starts where the icon's was, on the phone's own opening picture, and comes to the middle with a wink.
      const k = ease(cap((t - 60) / 420))
      const x = middle.x
      const y = (H / 2 - 52) * (1 - k) + middle.y * k
      const on = t > 430 && t < 560 ? 0.12 : 1
      const fade = 1 - cap(u * 2.2)
      if (fade > 0) {
        const s = (1 + (reveal ? u * 1.5 : 0)) * (on > 0.5 ? 1 : 0.6)
        for (const [r, a] of [
          [34, 0.14],
          [22, 0.24],
          [13, 0.4],
        ] as const)
          dot(x, y, r * s, '#ffd97a', a * on * fade)
        dot(x, y, 6.5 * s, '#fff6cf', on * fade)
      }
      for (const [i, s] of stars.entries()) {
        const a = cap((t - s.at) / 160)
        if (a <= 0) continue
        if (i % 6 === 0 && i / 6 >= rung) {
          play('jug', [2, 4, 5, 7][rung])
          rung++
        }
        dot(
          s.x * W,
          s.y * H * 0.96,
          s.r * (1 + Math.sin(a * Math.PI) * 0.9),
          i % 3 ? '#fff1d0' : '#cfe6ff',
          a * fade,
        )
      }
      c.globalAlpha = 1
      if (reveal && u >= 1.05) {
        over.abort()
        done({ skipped })
      } else scope.requestAnimationFrame(frame)
    }
    frame()
  })
}
