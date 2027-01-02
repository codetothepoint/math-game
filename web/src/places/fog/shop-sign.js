// What says that a shop is closed, and what opens it (specs/towns-and-stalls.md TS-53): a big chalkboard out front with a lock on top,
// and a card on the door. The board says it on both sides, as it is seen from behind when the view is turned.
import * as THREE from 'three'
import { Kit, rrect } from '../../drawing/kit.js'
import { lettering } from './closure.js'

const WOOD = { c: '#a5642f', ink: '#5e3112' },
  SLATE = '#2f4d4a',
  RED = '#d8453a',
  BRASS = { c: '#fbc84a', ink: '#7d4a0c' },
  STEEL = { c: '#8d9ca4', ink: '#174b48' }
/** How wide and high the board is, and how far each of its two sides leans. */
const WIDE = 2.16,
  HIGH = 2.42,
  LEAN = 0.15,
  FOOT = 0.1,
  BAND = 0.66
/** The ground that it takes up, as half its width and half its depth. */
export const SIGN = { w: WIDE / 2, d: 0.46, high: HIGH + 0.75 }

/** The name of a shop in one line or two, as evenly as it can be parted. */
export function inLines(name) {
  const words = name.split(' ')
  let best = [name],
    least = name.length > 8 ? name.length : 0
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')],
      long = Math.max(...two.map((t) => t.length))
    if (long < least) [best, least] = [two, long]
  }
  return best
}

/** The board that closes a shop until the one of this name is done well at. Its front is its own +z. */
export function makeShopSign(R, name) {
  const root = new THREE.Group(),
    k = new Kit(),
    sides = [],
    mid = HIGH / 2 + FOOT,
    words = inLines(name)
  for (const s of [0, 1]) {
    const turn = new THREE.Group(),
      face = new THREE.Group()
    k.push()
      .ry(s * Math.PI)
      .move(0, 0, 0.4)
      .rx(-LEAN)
    for (const x of [-1, 1]) k.box(x * (WIDE / 2 - 0.12), 0, -0.03, 0.15, 0.5, 0.1, WOOD)
    k.slab(rrect(WIDE, HIGH, 0.1, 3, 0, mid), -0.04, 0.05, WOOD)
    k.face(rrect(WIDE - 0.22, HIGH - 0.22, 0.05, 2, 0, mid), 0.054, SLATE)
    // the band is another shape than anything on an open shop's board, and not only another color
    k.slab(rrect(WIDE + 0.12, BAND, 0.08, 3, 0, FOOT + HIGH - BAND / 2), 0.05, 0.1, {
      c: RED,
      ink: '#5d1610',
    })
    k.pop()
    const closed = lettering([{ text: 'CLOSED' }], WIDE - 0.1, BAND - 0.08, { color: '#fffdf6' }),
      tall = HIGH - BAND - 0.24,
      first = lettering(
        [
          { text: 'First:', tall: 0.25, y: 0.17, tint: '#ffe08a' },
          ...words.map((text, i) => ({
            text,
            tall: words.length > 1 ? 0.33 : 0.4,
            y: words.length > 1 ? 0.47 + i * 0.33 : 0.62,
          })),
        ],
        WIDE - 0.24,
        tall,
        { color: '#fffaf0', font: 'Kalam' },
      )
    closed.position.set(0, FOOT + HIGH - BAND / 2, 0.11)
    first.position.set(0, FOOT + 0.13 + tall / 2, 0.06)
    turn.rotation.y = s * Math.PI
    face.position.z = 0.4
    face.rotation.x = -LEAN
    face.add(closed, first)
    turn.add(face)
    root.add(turn)
    sides.push(closed, first)
  }
  // a lock on top, for whoever doesn't read yet
  const top = (HIGH + FOOT) * Math.cos(LEAN)
  k.push().move(0, top - 0.04, 0)
  k.slab(rrect(0.62, 0.48, 0.1, 3, 0, 0.24), -0.13, 0.13, BRASS)
  const bow = [[-0.17, 0.46], [-0.17, 0.62], [-0.1, 0.74], [0, 0.78], [0.1, 0.74], [0.17, 0.62], [0.17, 0.46]] // prettier-ignore
  for (let i = 1; i < bow.length; i++) k.rod([...bow[i - 1], 0], [...bow[i], 0], 0.055, 6, STEEL)
  for (const s of [0, 1]) {
    k.push().ry(s * Math.PI)
    k.face(rrect(0.13, 0.13, 0.06, 4, 0, 0.29), 0.134, BRASS.ink)
    k.face(rrect(0.06, 0.18, 0.02, 1, 0, 0.19), 0.134, BRASS.ink)
    k.pop()
  }
  k.pop()
  root.add(R.build(k))
  return { root, paint: () => sides.forEach((m) => m.paint()) }
}

/** A card that hangs on a door, w wide, in the middle of it. It swings with it. */
export function makeDoorCard(R, w) {
  const root = new THREE.Group(),
    k = new Kit(),
    h = w * 0.46
  for (const s of [-1, 1]) k.seg([0, h * 1.15, 0.02], [s * w * 0.36, h / 2, 0.02], '#5d1610', 0.6)
  k.slab(rrect(w, h, 0.07, 3), 0, 0.04, { c: '#fffdf6', ink: '#5d1610', w: 0.8 })
  const words = lettering([{ text: 'Closed' }], w - 0.06, h - 0.04, { color: '#b8322a' })
  words.position.z = 0.05
  root.add(R.build(k, { cast: false }), words)
  return { root, paint: () => words.paint() }
}
