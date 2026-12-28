import * as THREE from 'three'
import { fold, FOLDS, read, SHEET, thick, write } from '../../../town-games/folding-paper/paper.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { C } from '../../world-09/look.js'
// A table outside Fine Print with one of its sheets on it, and what comes of folding that (specs/games/w09-growth.md GG-601 to
// GG-604).
export { read }
export const at = { x: 1.75, z: 24.35 }
const TOP = 0.6,
  SIZE = [0.62, 0.46],
  CLOUD = 4.35, // over the table, where the last fold goes through
  FROM = 7, // the fold from which there is a cloud to be seen
  RISE = 0.5,
  FALL = 2.2
export const solids = [{ x: at.x, z: at.z, a: 0, w: 0.5, d: 0.38 }]
export const box = { ...solids[0], h: TOP + 0.12 }
const scale = new THREE.Vector3()

export function still(k) {
  const wood = { c: C.wood, ink: C.woodI }
  k.box(0, TOP - 0.06, 0, 1, 0.06, 0.76, { ...wood, tc: '#c9a077' })
  for (const u of [-0.42, 0.42])
    for (const v of [-0.3, 0.3]) k.box(u, 0, v, 0.07, TOP - 0.06, 0.07, { ...wood, w: 0.8 })
  // more paper under it
  k.box(0, 0.08, 0, 0.86, 0.04, 0.6, { ...wood, c: C.wood2, w: 0.7 })
  k.box(0.05, 0.12, 0, 0.5, 0.16, 0.38, { c: C.white, ink: C.stoneI, w: 0.7 })
  for (let i = 1; i < 4; i++)
    k.seg([-0.2, 0.12 + i * 0.04, 0.192], [0.3, 0.12 + i * 0.04, 0.192], C.stone3, 0.5)
}
/** The sheet folded n times: its height, and a line for every few layers. */
function stack(k, n) {
  const high = thick(n),
    [w, d] = SIZE
  k.box(0, 0, 0, w, high, d, { c: '#fffdf6', ink: C.stoneI, w: 0.8 })
  if (n) {
    const lines = Math.min(2 ** n, 30)
    for (let i = 1; i < lines; i++) {
      const y = (high * i) / lines
      for (const s of [-1, 1]) {
        k.seg([(-w / 2) * 0.98, y, (s * d) / 2], [(w / 2) * 0.98, y, (s * d) / 2], C.stone3, 0.4)
        k.seg([(s * w) / 2, y, (-d / 2) * 0.98], [(s * w) / 2, y, (d / 2) * 0.98], C.stone3, 0.4)
      }
    }
  }
  // small print on top
  for (let i = 0; i < 5; i++)
    k.seg(
      [-w * 0.36, high + 0.003, -d * 0.3 + i * d * 0.14],
      [w * (0.36 - i * 0.09), high + 0.003, -d * 0.3 + i * d * 0.14],
      '#8c8299',
      0.45,
    )
}

export function make({ many, add, calm, play, keep, player }) {
  const stacks = many((k, n) => stack(k, n), FOLDS + 1),
    puffs = many(
      (k, i) =>
        k.ball(0, 0, 0, 1, {
          c: i % 3 ? '#ffffff' : '#f1ecf6',
          ink: '#a79bb8',
          n: 8,
          m: 5,
          sy: 0.72,
          w: 0.7,
        }),
      10,
    ),
    sheet = add((k) => {
      const [w, d] = SIZE
      k.box(0, 0, 0, w, SHEET, d, { c: '#fffdf6', ink: C.stoneI, w: 0.8 })
    })
  let n = 0,
    t = 99,
    lift = 99
  sheet.rotation.order = 'YXZ'
  return {
    boxes: () => [
      { ...box, y: at.y },
      { x: at.x, z: at.z, a: 0, w: SIZE[0] / 2, d: SIZE[1] / 2, y: at.y + TOP, h: thick(n) + 0.1 },
    ],
    show(text) {
      n = (text && read(text)) || 0
      t = 99
    },
    touch() {
      if (n === 0 && t < FALL) {
        t = 99
        return ''
      }
      n = fold(n)
      keep(write(n))
      t = calm ? 99 : 0
      if (!n) {
        play('cloth')
        player('glad', 2.4)
        return 'It all comes unfolded, and one sheet of paper floats down to the table.'
      }
      play('card')
      if (n === FOLDS) {
        play('pop')
        player('puzzled', 2.6)
        return 'Folded once more, twice as thick again: it goes up past the roof and through a cloud.'
      }
      player('curious', 1.2)
      return `The paper is folded once more, and is twice as thick. That is ${String(2 ** n)} layers.`
    },
    stir() {
      if (t < FALL) return
      lift = 0
      play('card')
    },
    step(now, dt) {
      const before = t
      t += dt
      lift += dt
      const falls = n === 0 && t < FALL
      for (let i = 0; i <= FOLDS; i++) {
        if (i !== n || falls) {
          stacks.put(i, null)
          continue
        }
        const u = clamp(t / RISE),
          // from half as thick to as thick as it is, and a little over
          s = n && u < 1 ? 0.5 + 0.5 * ease(u) + Math.sin(u * Math.PI) * 0.06 : 1,
          // the taller it is, the less it takes to be seen to sway
          sway = 0.12 / (1 + thick(n) * 6),
          tip = !calm && lift < 0.5 ? Math.sin((lift / 0.5) * Math.PI) * sway : 0
        stacks.put(i, put(at.x, at.y + TOP, at.z, 0, 1, tip).scale(scale.set(1, s, 1)))
      }
      // one sheet, rocking down from where the top was
      sheet.visible = falls
      if (falls) {
        const u = t / FALL,
          sway = Math.sin(t * 5) * (1 - u)
        sheet.position.set(
          at.x + sway * 0.5,
          at.y + TOP + (thick(FOLDS) - 0.4) * (1 - u) ** 1.3,
          at.z + Math.sin(t * 3.1) * 0.25 * (1 - u),
        )
        sheet.rotation.set(Math.cos(t * 5) * 0.2 * (1 - u), sway * 0.3, sway * -0.45)
      }
      if (before < FALL && t >= FALL && n === 0 && before < 90) play('card')
      const cloud = n >= FROM ? (n === FROM && t < 1 && !calm ? ease(t) : 1) : 0
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * Math.PI,
          far = i % 2 ? 0.62 : 0.8,
          drift = calm ? 0 : Math.sin(now * 0.5 + i) * 0.03
        puffs.put(
          i,
          cloud
            ? put(
                at.x + Math.cos(a) * (far + drift) * 1.15,
                at.y + TOP + CLOUD + (i % 3) * 0.07,
                at.z + Math.sin(a) * (far + drift) * 0.9,
                0,
                (0.3 + (i % 3) * 0.05) * cloud,
              )
            : null,
        )
      }
    },
  }
}
