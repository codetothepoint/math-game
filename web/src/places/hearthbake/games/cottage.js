import { arch } from '../../../drawing/kit.js'
// What the two cottages that are pranks have in common (HG-18, HG-19): where things on one of them are, as ../../town/parts.js
// builds it, and a front door over its painted one, which opens.
const STEP = 0.5, // coming out or going in, in seconds
  WIDE = -1.9
/** Where the door's middle is, along the front. */
export const DOOR = 0.75

export function cottageAt({ x, z, ry, s }) {
  const c = Math.cos(ry),
    n = Math.sin(ry)
  /** From along the front and out from it, to the town. */
  const at = (u, v) => [x + (u * c + v * n) * s, z + (v * c - u * n) * s],
    middle = at(0, -1.6)
  return {
    at,
    ry,
    box: { x: middle[0], z: middle[1], a: ry, w: 2 * s, d: 1.8 * s, h: 4.1 * s },
    /** An empty part that stands where the cottage does, for its door and its lights. */
    frame(add, town) {
      const g = add(() => undefined)
      g.position.set(x, town.height(x, z), z)
      g.rotation.y = ry
      g.scale.setScalar(s)
      return g
    },
  }
}

/** The door. act is given to what moves it, so that it is shut again however that ends: see shut. */
export function doorOn(home, house, add) {
  const hole = add((k) => k.face(arch(0.74, 1.46, 9, 0, 0), 0, '#3a2118')),
    leaf = add((k) => {
      k.slab(arch(0.8, 1.5, 9, 0.4, 0), 0, 0.07, { c: '#8a5a34', ink: '#3a1d10' })
      k.ball(0.68, 0.75, 0.1, 0.05, { c: '#fbc84a', ink: '#7d4a0c', n: 6, m: 4, w: 0.6 })
    })
  hole.position.set(DOOR, 0, 0.085)
  leaf.position.set(DOOR - 0.4, 0, 0.09)
  house.add(hole, leaf)
  hole.visible = false
  const swing = (act, to, then) => {
    const from = leaf.rotation.y
    hole.visible = true
    act.over(
      0.25,
      (t) => (leaf.rotation.y = from + (to - from) * t),
      () => {
        hole.visible = to !== 0
        then?.()
      },
    )
  }
  const walk = (act, w, from, to, then) => {
    w.walking = true
    act.over(
      STEP,
      (t) => {
        w.x = from[0] + (to[0] - from[0]) * t
        w.z = from[1] + (to[1] - from[1]) * t
      },
      () => {
        w.walking = false
        then()
      },
    )
  }
  const inside = home.at(DOOR, 0.16)
  return {
    /** Somebody comes out on the step: then(who). */
    out(act, spec, far, then) {
      swing(act, WIDE)
      const w = act.someone(spec, { x: inside[0], y: house.position.y, z: inside[1], phi: home.ry })
      w.mood = 'glad'
      walk(act, w, inside, home.at(DOOR, far), () => then(w))
      return w
    },
    /** And goes in again. */
    back(act, w, then) {
      w.wave = false
      w.phi = home.ry + Math.PI
      walk(act, w, [w.x, w.z], inside, () => {
        w.gone()
        swing(act, 0, then)
      })
    },
    /** It gives a little at a knock from inside. */
    rattle(act) {
      act.over(0.12, (t) => (leaf.position.z = 0.09 + Math.sin(t * Math.PI) * 0.045))
    },
    shut() {
      hole.visible = false
      leaf.rotation.y = 0
      leaf.position.z = 0.09
    },
  }
}
