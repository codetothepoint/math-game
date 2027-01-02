import { Kit } from '../../drawing/kit.js'
// A town's own games, set out in it (specs/town-games.md). Each has a file in the town's own games folder, which has
//   at      where it is
//   solids  what nobody can walk through (TG-12)
//   box     what a tap on it hits
//   stand   where AST-3R stops beside it (TG-11): a toy, a puzzle, or a touch that leans in (TG-20)
//   near    how near AST-3R has to be for it to stir by itself, where that is further than usual: one out on the water
//   high    how high it is, for one so far up that AST-3R can be near it with it off the screen: then it doesn't stir by itself
//   read    makes something of what the game keeps, or null (a tiny touch; the others read theirs themselves)
//   still   its parts that never move, drawn in one with everyone else's (TG-16)
//   make    its moving parts: step, and stir for the small thing it does by itself now and then (TG-10). A tiny touch also has
//           touch, which sets it off and answers what a screen reader says, and boxes where what a tap hits moves about.
//           what it puts on AST-3R's head or back it draws with onAster in place of add
//           A prank's (TG-32 to TG-39) also has ready, called once the townspeople are here, where it makes its act (./pranks.js), and
//           claims, which takes a tap on another of the town's games while it needs it, and answers whether it did
const NEAR = 8.5, // how near AST-3R has to be for one to stir
  FIRST = 5,
  REST = [9, 16]

/**
 * What sets out a town's games. props: their files, by id. kit: what makes the kit they are drawn with, for a world with ink of its
 * own.
 *
 * What it gives sets out the games that are built. Called before anyone works out where they can walk.
 * env: scene, render (the kit's), town, calm, play(sound, step), list: [{ id, name, kind }], state(id), keep(id, text),
 * setAside(id, text): what can't be read (TG-31),
 * person(id, mood, seconds, wait) and player(mood, seconds, lamp): how somebody in town, and AST-3R, take it; soot(seconds): AST-3R
 * is covered in it for so long; inView(x, y, z): whether a place is on the screen
 */
export const gamesFrom = (props, { kit: newKit = () => new Kit() } = {}) =>
  function setOut({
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
    soot = () => undefined,
    crew = null,
    inView = () => true,
  }) {
    const all = new Map(),
      all3D = newKit(),
      parts = render.parts(),
      kit = (f, i) => {
        const k = newKit()
        f(k, i)
        return k
      },
      add = (f) => parts.add(kit(f)),
      many = (f, n) => parts.many(Array.from({ length: n }, (_, i) => kit(f, i)))
    all3D.ground = town.height
    town.root.add(parts.root)
    // what AST-3R wears is drawn after the shape that shows through walls, or that would lie over it (./play.js)
    let worn = null
    const onAster = (f) => (worn ??= render.parts()).add(kit(f))
    for (const { id, name, kind, dare = null } of list) {
      const prop = props[id]
      if (!prop) throw new Error(`${id} has no place in the town`)
      const { at, stand, box, near = NEAR, high } = prop
      at.y = town.height(at.x, at.z)
      if (prop.still) all3D.at(at.x, at.y, at.z, prop.still)
      town.solids.push(...(prop.solids ?? []))
      all.set(id, {
        id,
        name,
        kind,
        at,
        near,
        high,
        ...(box && { box: { ...box, y: at.y } }),
        ...(stand && {
          stand,
          door: [at.x, at.z],
          face: Math.atan2(at.x - stand[0], at.z - stand[1]),
        }),
        live: prop.make({
          ...{
            scene,
            render,
            town,
            add,
            many,
            onAster,
            calm,
            play,
            person,
            player,
            soot,
            crew,
            dare,
          },
          keep: (text) => keep(id, text),
        }),
      })
    }
    const still = render.build(all3D)
    town.root.add(still)
    parts.join()
    if (worn) {
      worn.join()
      town.slim.add(worn.root)
    }
    const show = (id) => {
      const text = state(id),
        lost = text !== null && props[id].read?.(text) === null
      if (lost) setAside(id, text)
      const g = all.get(id)
      if (!g) return
      g.live.show?.(lost ? null : text)
    }
    for (const id of all.keys()) show(id)
    parts.sync()
    let wait = FIRST,
      lastOne = null
    return {
      get: (id) => all.get(id),
      list: [...all.values()],
      /** A game that is part of the floor takes a tap on the floor. asleep: it only says that it is its own (TG-09). */
      tapped: (x, z, asleep = false) =>
        [...all.values()].some((g) => g.live.tapped?.(x, z, asleep)),
      /** The townspeople are here. */
      ready() {
        for (const g of all.values()) g.live.ready?.()
      },
      /** A prank has its own use for a tap on that one just now. */
      claims: (id) => [...all.values()].some((g) => g.live.claims?.(id)),
      /** The game was played: the town shows it as it was left (TG-23). */
      show,
      /** me: AST-3R, or someone far away where the games are asleep. there: AST-3R itself, for what only shows it. */
      step(now, dt, me, there = me) {
        for (const g of all.values()) g.live.step(now, dt, me, there)
        parts.sync()
        worn?.sync()
        if (calm || (wait -= dt) > 0) return
        wait = REST[0] + Math.random() * (REST[1] - REST[0])
        const close = [...all.values()].filter(
          (g) =>
            g.live.stir &&
            g.id !== lastOne &&
            Math.hypot(g.at.x - me.x, g.at.z - me.z) < g.near &&
            (g.high === undefined || inView(g.at.x, g.high, g.at.z)),
        )
        const one = close[Math.floor(Math.random() * close.length)]
        lastOne = one?.id ?? null
        one?.live.stir()
      },
      dispose() {
        for (const g of all.values()) g.live.dispose?.()
        parts.dispose()
        worn?.dispose()
      },
    }
  }
