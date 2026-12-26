import { Kit } from '../../../drawing/kit.js'
import { height } from '../town.js'
import * as bottleBand from './bottle-band.js'
import * as cakeTower from './cake-tower.js'
import * as cart1729 from './cart-1729.js'
import * as countingFlowers from './counting-flowers.js'
import * as drawingMachine from './drawing-machine.js'
import * as duckShuffle from './duck-shuffle.js'
import * as oneSidedBelt from './one-sided-belt.js'
import * as orangePyramid from './orange-pyramid.js'
import * as peaDrop from './pea-drop.js'
import * as pennyFrog from './penny-frog.js'
import * as pigeonPizza from './pigeon-pizza.js'
import * as quiltAnimals from './quilt-animals.js'
import * as ringingStones from './ringing-stones.js'
import * as sillySeesaw from './silly-seesaw.js'
import * as slidingPicture from './sliding-picture.js'
import * as thirstyPots from './thirsty-pots.js'
// The town's games as they stand in the town (specs/town-games.md; where: specs/design/world-04/places.md §2.1). Each file has
//   at      where it is
//   solids  what nobody can walk through (TG-12)
//   box     what a tap on it hits
//   stand   where AST-3R stops beside it (TG-11): a toy or a puzzle
//   read    makes something of what the game keeps, or null (a tiny touch; the others read theirs themselves)
//   still   its parts that never move, drawn in one with everyone else's (TG-16)
//   beside  how near AST-3R has to be for its opening line (TG-27), and front, how far to this side of its middle that
//           line is: a tiny touch, where they aren't the usual
//   make    its moving parts: step, and stir for the small thing it does by itself now and then (TG-10). A tiny touch also has
//           touch, which sets it off and answers what a screen reader says, and boxes where what a tap hits moves about
export const PROPS = {
  'ringing-stones': ringingStones,
  'duck-shuffle': duckShuffle,
  'orange-pyramid': orangePyramid,
  'one-sided-belt': oneSidedBelt,
  'counting-flowers': countingFlowers,
  'cart-1729': cart1729,
  'pigeon-pizza': pigeonPizza,
  'drawing-machine': drawingMachine,
  'penny-frog': pennyFrog,
  'bottle-band': bottleBand,
  'pea-drop': peaDrop,
  'cake-tower': cakeTower,
  'quilt-animals': quiltAnimals,
  'thirsty-pots': thirstyPots,
  'silly-seesaw': sillySeesaw,
  'sliding-picture': slidingPicture,
}
const NEAR = 8.5, // how near AST-3R has to be for one to stir
  FIRST = 5,
  REST = [9, 16],
  BESIDE = 4.5 // how near it has to be to read an opening line

/**
 * Sets out the games that are built. Called before anyone works out where they can walk.
 * env: scene, render (the kit's), town, calm, play(sound, step), list: [{ id, name, kind, opening }], state(id), keep(id, text),
 * setAside(id, text): what can't be read (TG-31),
 * person(id, mood, seconds, wait) and player(mood, seconds, lamp): how somebody in town, and AST-3R, take it
 */
export function setOut({
  scene,
  render,
  town,
  calm,
  play,
  list,
  state,
  keep,
  setAside,
  person,
  player,
}) {
  const all = new Map(),
    all3D = new Kit(),
    parts = render.parts(),
    kit = (f, i) => {
      const k = new Kit()
      f(k, i)
      return k
    },
    add = (f) => parts.add(kit(f)),
    many = (f, n) => parts.many(Array.from({ length: n }, (_, i) => kit(f, i)))
  all3D.ground = height
  town.root.add(parts.root)
  for (const { id, name, kind, opening } of list) {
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
      opening,
      at,
      front: prop.front ?? 0,
      ...(box && { box: { ...box, y: at.y } }),
      ...(stand && {
        stand,
        door: [at.x, at.z],
        face: Math.atan2(at.x - stand[0], at.z - stand[1]),
      }),
      live: prop.make({
        ...{ scene, town, add, many, calm, play, person, player },
        keep(text) {
          all.get(id).fresh = false
          keep(id, text)
        },
      }),
    })
  }
  const still = render.build(all3D)
  town.root.add(still)
  parts.join()
  const show = (id) => {
    const text = state(id),
      lost = text !== null && PROPS[id].read?.(text) === null
    if (lost) setAside(id, text)
    const g = all.get(id)
    if (!g) return
    g.live.show?.(lost ? null : text)
    // a tiny touch nobody has set off yet still has its opening line to say (TG-27)
    g.fresh = g.kind === 'touch' && (lost || text === null)
  }
  for (const id of all.keys()) show(id)
  parts.sync()
  let wait = FIRST,
    lastOne = null
  return {
    get: (id) => all.get(id),
    /** The tiny touch beside AST-3R that nobody has set off yet, the nearest one (TG-27). `last` has a little more room. */
    beside(me, last) {
      let [best, least] = [null, Infinity]
      for (const g of all.values()) {
        const far = Math.hypot(g.at.x - me.x, g.at.z - me.z) - (g === last ? 1 : 0)
        if (g.fresh && far < (PROPS[g.id].beside ?? BESIDE) && far < least) [best, least] = [g, far]
      }
      return best
    },
    list: [...all.values()],
    /** The floor's own game takes a tap on the floor. */
    tapped: (x, z) => !!all.get('ringing-stones')?.live.tapped(x, z),
    /** The game was played: the town shows it as it was left (TG-23). */
    show,
    step(now, dt, me) {
      for (const g of all.values()) g.live.step(now, dt, me)
      parts.sync()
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
      parts.dispose()
    },
  }
}
