// Somebody of the town beside a town game up close: the same puppet as in the town and in its stalls (AD-08), standing in front of
// the drawing. They only look on.
import { People } from '../places/hearthbake/people.js'
import type { Look } from '../places/hearthbake/people.js'
import type { Stage } from './stage.ts'
import type { GameHost } from './types.ts'

export interface Onlooker {
  /** Their feet, their size (a grown-up is about 106 of their own units tall), the way they face, and from where on something hides
   *  them, for one who stands behind a table. */
  at(x: number, y: number, k: number, phi?: number, cut?: number): void
  show(yes: boolean): void
  /** One who walks: how far into a step they are, 0 to 1, or null where they stand still. Seen from the next `at` on. */
  step(t: number | null): void
  mood(m: 'calm' | 'glad' | 'sigh', wave?: boolean): void
}
/** How much is drawn each way from their feet, in their own units. */
const AROUND = { left: 56, right: 60, up: 132, down: 10 } as const

export function makeOnlooker(stage: Stage, host: GameHost, look: Look | undefined): Onlooker {
  const { root } = stage.scope
  const canvas = root.ownerDocument.createElement('canvas')
  canvas.id = 'keeper'
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none' })
  stage.art.after(canvas)
  const pen = canvas.getContext('2d')
  let [x, y, k, phi, cut] = [0, 0, 1, 0, Infinity]
  let seen = true
  let step: number | null = null
  let [mood, wave, blink]: ['calm' | 'glad' | 'sigh', boolean, boolean] = ['calm', false, false]
  function draw(): void {
    if (!pen || !look) return
    const v = stage.view()
    const dots = Math.min(3, root.ownerDocument.defaultView?.devicePixelRatio ?? 1)
    const s = (k / v.dp) * dots
    const high = Math.min(AROUND.up + AROUND.down, (cut - y) / k + AROUND.up)
    const [w, h] = [(AROUND.left + AROUND.right) * s, Math.max(1, high * s)]
    canvas.width = Math.round(w)
    canvas.height = Math.round(h)
    canvas.style.width = `${(w / dots).toFixed(1)}px`
    canvas.style.height = `${(h / dots).toFixed(1)}px`
    canvas.style.left = `${((x - AROUND.left * k - v.left) / v.dp).toFixed(1)}px`
    canvas.style.top = `${((y - AROUND.up * k - v.top) / v.dp).toFixed(1)}px`
    if (!seen) return
    pen.setTransform(s, 0, 0, s, AROUND.left * s, AROUND.up * s)
    People.draw(pen, look, { t: 0, fine: 0.75, phi, step, mood, wave, blink })
  }
  const blinks = (): void => {
    if (host.calm) return
    stage.scope.setTimeout(
      () => {
        blink = true
        draw()
        stage.scope.setTimeout(() => {
          blink = false
          draw()
        }, 130)
        blinks()
      },
      2600 + Math.random() * 3000,
    )
  }
  blinks()
  return {
    at(...to) {
      ;[x, y, k, phi = 0, cut = Infinity] = to
      draw()
    },
    step(t) {
      step = t
    },
    show(yes) {
      if (yes === seen) return
      seen = yes
      draw()
    },
    mood(m, w = false) {
      if (m === mood && w === wave) return
      ;[mood, wave] = [m, w]
      draw()
    },
  }
}
