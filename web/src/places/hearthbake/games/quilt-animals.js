import {
  CLOTH,
  loops,
  NEW,
  PATTERNS,
  read,
  SCRAPS,
  shapeOf,
} from '../../../town-games/quilt-animals/quilt.ts'
// The quilt on its table, with the scraps where the player left them (specs/games/w04-hearthbake.md HG-1306).
export const at = { x: -6.5, z: -2.5 },
  stand = [-5.55, -1.55]
const TURN = Math.PI / 4,
  HIGH = 0.52,
  WIDE = 1.24,
  U = WIDE / (CLOTH + 1),
  LOOKS = ['#e4574c', '#4a9fdc', '#fbc84a', '#79bb45', '#e87fb4', '#3fb59a', '#f0883a']

export const solids = [{ x: at.x, z: at.z, a: TURN, w: WIDE / 2 + 0.06, d: WIDE / 2 + 0.06 }]
export const box = { x: at.x, z: at.z, a: TURN, w: WIDE / 2 + 0.1, d: WIDE / 2 + 0.1, h: 0.75 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' },
    h = WIDE / 2
  k.push().ry(TURN)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) k.box(x * (h - 0.1), 0, z * (h - 0.1), 0.09, HIGH - 0.05, 0.09, wood)
  k.box(0, HIGH - 0.06, 0, WIDE - 0.02, 0.05, WIDE - 0.02, wood)
  // the cloth hangs over all four sides
  k.box(0, HIGH - 0.13, 0, WIDE + 0.03, 0.14, WIDE + 0.03, {
    c: '#4a6a99',
    tc: '#5577a8',
    ink: '#24344f',
  })
  const e = h - 0.045
  k.path(
    [
      [-e, HIGH + 0.013, -e],
      [e, HIGH + 0.013, -e],
      [e, HIGH + 0.013, e],
      [-e, HIGH + 0.013, e],
    ],
    '#a9c2e4',
    0.45,
    true,
  )
  k.pop()
}

export function make({ add, calm }) {
  const top = add(() => undefined),
    // the slanted one has another face
    scraps = SCRAPS.map((kind, i) =>
      (kind === 'slanted' ? [false, true] : [false]).map((flip) =>
        add((k) => {
          // so small that a line all round would be most of it: a light seam does instead
          const shape = shapeOf(kind, { x: 0, y: 0, turn: 0, flip }).map(([x, y]) => [x * U, y * U])
          k.floor(shape, 0.006, '#fff6dd')
          k.floor(
            shape.map(([x, y]) => [x * 0.86, y * 0.86]),
            0.012,
            LOOKS[i],
          )
        }),
      ),
    ),
    // the pattern in chalk, which is also where the stitches run round a finished one
    chalk = PATTERNS.map((p) =>
      add((k) => {
        for (const loop of loops(p))
          k.path(
            loop.map(([x, y]) => [(x - CLOTH / 2) * U, 0.022, (y - CLOTH / 2) * U]),
            '#fff6dd',
            0.4,
            true,
          )
      }),
    ),
    buttons = ['#2f6f96', '#e4574c'].map((c) =>
      add((k) => {
        k.cyl(0, 0, 0, 0.032, 0.032, 0.014, 12, { c: '#ffffff', flat: 1 })
        k.cyl(0, 0.013, 0, 0.02, 0.02, 0.006, 10, { c, flat: 1 })
      }),
    )
  top.position.set(at.x, at.y + HIGH + 0.012, at.z)
  top.rotation.y = TURN
  for (const g of [...scraps.flat(), ...chalk, ...buttons]) top.add(g)
  const X = (v) => (v - CLOTH / 2) * U
  let t = 9
  return {
    show(text) {
      const q = (text && read(text)) || NEW
      scraps.forEach((faces, i) => {
        const l = q.lies[i]
        faces.forEach((g, face) => {
          g.visible = faces.length === 1 || !!face === l.flip
          g.position.set(X(l.x), i * 0.001, X(l.y))
          g.rotation.y = (-l.turn * Math.PI) / 4
        })
      })
      chalk.forEach((g, i) => {
        g.visible = i === q.pattern
      })
      buttons.forEach((g, i) => g.position.set(X(q.buttons[i][0]), 0.026, X(q.buttons[i][1])))
    },
    stir() {
      t = 0
    },
    // the buttons give a little hop
    step(now, dt) {
      if (calm || t > 0.9) return
      t += dt
      const u = Math.min(1, t / 0.9)
      buttons.forEach((g, i) => {
        g.position.y = 0.026 + Math.max(0, Math.sin((u * 2 - i * 0.4) * Math.PI)) * 0.1 * (1 - u)
      })
    },
  }
}
