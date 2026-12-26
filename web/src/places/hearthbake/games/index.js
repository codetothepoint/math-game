import { Kit } from '../../../drawing/kit.js'
import { height } from '../town.js'
import * as cakeTower from './cake-tower.js'
import * as drawingMachine from './drawing-machine.js'
import * as pigeonPizza from './pigeon-pizza.js'
import * as ringingStones from './ringing-stones.js'
// The town's games as they stand in the town (specs/town-games.md; where: specs/design/world-04/places.md §2.1). Each file has
//   at      where it is
//   solids  what nobody can walk through (TG-12)
//   box     what a tap on it hits, and stand, where AST-3R stops beside it (TG-11): a toy or a puzzle
//   still   its parts that never move, drawn in one with everyone else's (TG-16)
//   make    its moving parts: step, and stir for the small thing it does by itself now and then (TG-10)
export const PROPS = {
  'ringing-stones': ringingStones,
  'pigeon-pizza': pigeonPizza,
  'drawing-machine': drawingMachine,
  'cake-tower': cakeTower,
}
const NEAR = 8.5, // how near AST-3R has to be for one to stir
  FIRST = 5,
  REST = [9, 16]

/**
 * Sets out the games that are built. Called before anyone works out where they can walk.
 * env: scene, render (the kit's), town, calm, play(sound, step), list: [{ id, name, kind }], state(id)
 */
export function setOut({ scene, render, town, calm, play, list, state }) {
  const all = new Map(),
    all3D = new Kit()
  all3D.ground = height
  const add = (f) => {
      const k = new Kit()
      f(k)
      const g = render.build(k, { cast: false, receive: false })
      town.root.add(g)
      return g
    },
    drop = (g) => {
      g.removeFromParent()
      g.traverse((o) => o.geometry?.dispose())
    }
  for (const { id, name, kind } of list) {
    const prop = PROPS[id]
    if (!prop) throw new Error(`${id} has no place in the town`)
    const { at, stand, box } = prop
    at.y = height(at.x, at.z)
    if (prop.still) all3D.at(at.x, at.y, at.z, prop.still)
    town.solids.push(...(prop.solids ?? []))
    all.set(id, {
      id,
      name,
      kind,
      at,
      ...(stand && {
        stand,
        box: { ...box, y: at.y },
        door: [at.x, at.z],
        face: Math.atan2(at.x - stand[0], at.z - stand[1]),
      }),
      live: prop.make({ scene, add, drop, calm, play }),
    })
  }
  const still = render.build(all3D)
  town.root.add(still)
  const show = (id) => all.get(id)?.live.show?.(state(id))
  for (const id of all.keys()) show(id)
  let wait = FIRST,
    lastOne = null
  return {
    get: (id) => all.get(id),
    list: [...all.values()],
    /** The floor's own game takes a tap on the floor. */
    tapped: (x, z) => !!all.get('ringing-stones')?.live.tapped(x, z),
    /** The game was played: the town shows it as it was left (TG-23). */
    show,
    step(now, dt, me) {
      for (const g of all.values()) g.live.step(now, dt, me)
      if (calm || (wait -= dt) > 0) return
      wait = REST[0] + Math.random() * (REST[1] - REST[0])
      const near = [...all.values()].filter(
        (g) => g.live.stir && g.id !== lastOne && Math.hypot(g.at.x - me.x, g.at.z - me.z) < NEAR,
      )
      const one = near[Math.floor(Math.random() * near.length)]
      lastOne = one?.id ?? null
      one?.live.stir()
    },
    dispose() {
      for (const g of all.values()) g.live.dispose?.()
    },
  }
}
