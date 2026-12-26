import { NEW, read, STANDS } from '../../../town-games/cake-tower/cake.ts'
// The cake tower on its table (HG-1201). It is as the player left it: the same layers on the same stands.
export const at = { x: 8.2, z: -6 },
  stand = [9.6, -5.8],
  top = 1.5
const TURN = Math.PI / 4, // the row runs across the town's first view
  HIGH = 0.6,
  APART = 0.62,
  LAYER = 0.115,
  WIDE = [0.13, 0.175, 0.22, 0.262, 0.3],
  SPONGE = ['#f6a6b8', '#f4c56a', '#a06a44', '#9fd6c4', '#c9a4e8'],
  ICING = ['#fff6ee', '#ff9db4', '#fff3e2', '#fff8d8', '#fdf0ff']

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 1.05, d: 0.42 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 1.05, d: 0.45, h: 1.45 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' }
  k.push().ry(TURN)
  for (const x of [-0.88, 0.88])
    for (const z of [-0.26, 0.26]) k.box(x, 0, z, 0.09, HIGH - 0.06, 0.09, wood)
  k.box(0, HIGH - 0.07, 0, 2.06, 0.07, 0.78, { c: '#d39351', tc: '#f0c48b', ink: '#5e3112' })
  k.box(0, HIGH, 0, 1.7, 0.012, 0.5, { c: '#4fb0a6', tc: '#7fd0c6', ink: '#174b48', w: 0.5 })
  for (let i = 0; i < STANDS; i++)
    k.lathe(
      (i - 1) * APART,
      HIGH + 0.01,
      0,
      [
        [0.13, 0],
        [0.05, 0.05],
        [0.045, 0.14],
        [0.29, 0.17],
        [0.3, 0.2],
      ],
      16,
      { c: '#fffaf0', ink: '#8a6a45', bands: ['#e9d9c0', '#fffaf0', '#e9d9c0', '#fffaf0'] },
    )
  k.pop()
}

export function make({ add, drop, calm }) {
  let cake = null,
    t = 9
  function show(text) {
    const { on } = (text && read(text)) || NEW,
      high = [0, 0, 0]
    if (cake) drop(cake)
    cake = add((k) => {
      for (let i = on.length - 1; i >= 0; i--) {
        const s = on[i],
          y = HIGH + 0.21 + high[s] * LAYER
        k.push().move((s - 1) * APART, y, 0)
        k.cyl(0, 0, 0, WIDE[i], WIDE[i], LAYER * 0.62, 16, {
          c: SPONGE[i],
          ink: '#5e3112',
          w: 0.7,
        })
        k.lathe(
          0,
          LAYER * 0.55,
          0,
          [
            [WIDE[i] + 0.015, 0],
            [WIDE[i] + 0.012, LAYER * 0.32],
            [WIDE[i] - 0.03, LAYER * 0.45],
          ],
          16,
          { c: ICING[i], ink: '#8a5a45', w: 0.7 },
        )
        high[s]++
        if (i === 0) k.ball(0, LAYER + 0.045, 0, 0.05, { c: '#dd3b4b', ink: '#6b1a14', w: 0.6 })
        k.pop()
      }
    })
    cake.position.set(at.x, at.y, at.z)
    cake.rotation.set(0, TURN, 0)
  }
  show(null)
  return {
    show,
    stir() {
      t = 0
    },
    step(now, dt) {
      if (calm || t > 1) return
      t = Math.min(1.01, t + dt)
      cake.rotation.z = t > 1 ? 0 : Math.sin(t * 22) * 0.035 * (1 - t)
    },
  }
}
