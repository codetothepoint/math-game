// What is closed in a town (specs/towns-and-stalls.md TS-53, TS-63): a road out of it into the fog, and a shop that waits on another.
// The town player (../town/play.js) makes this once, and nothing of it where nothing is closed.
import * as THREE from 'three'
import { gap } from '../town/parts.js'
import { makeClosure } from './closure.js'
import { makeFog } from './fog.js'
import { SIGN, makeDoorCard, makeShopSign } from './shop-sign.js'
import { makeSight } from './sight.js'

/** How much bigger the fog, and the bar and its board, are than on a world's map. */
const FOG = 2.1,
  ROAD = 1.5
/** In seconds: until the player sees the town again, until the bar goes up once the last lantern is lit, and how long it and the fog take. */
const LOOK = 0.6,
  LIT = 1.1,
  RISE = 0.7,
  LIFTS = 2.5
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (k) => k * k * (3 - 2 * k)

/** What a closed road stands on, with room to spare for nobody: the bar over its whole width, and the board beside it. */
export function roadSolids({ bar: [x, z, ex, ez], board: [bx, bz, turn] }, lanterns) {
  const across = Math.max(2.9, lanterns * 0.78 + 0.7) * ROAD
  return {
    bar: {
      x: (x + ex) / 2,
      z: (z + ez) / 2,
      w: Math.hypot(ex - x, ez - z) / 2,
      d: 0.24 * ROAD,
      a: -Math.atan2(ez - z, ex - x),
    },
    board: { x: bx, z: bz, w: across / 2, d: 0.16 * ROAD, a: turn },
  }
}

/**
 * Where a closed shop's board stands: beside the way to its door, on open ground, turned to the usual view and seen from there.
 * stall: the shop, as ../town/parts.js has it. yaw: the usual view. open(x, z): whether wheels could go there. hidden(x, y, z): whether
 * something is before it in the usual view. keep: where people stand. Gives { x, z, a }.
 */
export function signSpot(stall, { yaw, open, hidden, height, keep = [] }) {
  const [sx, sz] = stall.stand,
    away = [sx - stall.door[0], sz - stall.door[1]],
    l = Math.hypot(...away) || 1,
    [ox, oz] = away.map((v) => v / l),
    // most of the way round to the usual view, and a little to the shop's own front, so that it still belongs to it
    a = yaw + clamp(near0(Math.atan2(ox, oz) - yaw), -0.3, 0.3),
    [c, n] = [Math.cos(a), Math.sin(a)],
    way = [0, 0.8, 1.6, 2.4].map((d) => [sx + ox * d, sz + oz * d])
  let best = null,
    least = Infinity
  for (const side of [1.7, 2, 2.3, 2.7, 3.1, 3.6, 4.2, 4.8, 5.6])
    for (const s of [1, -1])
      for (const out of [0, -0.4, 0.4, -0.8, 0.8, 1.3, 1.8, 2.4, -1.4, -2, -2.6]) {
        const x = sx + oz * side * s + ox * out,
          z = sz - ox * side * s + oz * out,
          box = { x, z, w: SIGN.w, d: SIGN.d, a },
          at = (u) => [x + u * c, z - u * n]
        if (![-0.8, -0.4, 0, 0.4, 0.8].every((u) => open(...at(u)))) continue
        if (way.some((p) => gap(box, ...p) < 0.8) || keep.some((p) => gap(box, ...p) < 0.75))
          continue
        let cost = side * 0.7 + Math.abs(out) * 0.4
        if (cost >= least) continue
        for (let u = -0.96; u < 1; u += 0.16)
          // close together, so that a lamp's post is seen
          for (const up of [0.5, 1, 1.5, 2, 2.5]) {
            const [px, pz] = at(u)
            if (hidden(px, height(x, z) + up, pz)) cost += 0.35
          }
        // the door, AST-3R before it and whoever stands there are beside it on the screen, not behind it or before it
        for (const [i, [px, pz]] of [stall.door, [sx, sz], ...keep].entries()) {
          const across = Math.abs((x - px) * Math.cos(yaw) - (z - pz) * Math.sin(yaw)),
            before = (px - x) * Math.sin(yaw) + (pz - z) * Math.cos(yaw)
          if (Math.abs(before) < 6)
            cost += Math.max(0, (i > 1 ? 1.4 : 1.8) - across) * (i > 1 ? 1 : 2)
        }
        if (cost < least) [best, least] = [{ x, z, a }, cost]
      }
  // nowhere is good: beside the door, whatever is there
  return best ?? { x: sx + oz * 2, z: sz - ox * 2, a }
}

/**
 * country: what is round the town. roads: what the town has for each road that can be closed (makeTown's closed). stallOf: its doors and the stall behind each. yaw:
 * the usual view. pitch: how it looks down. open: as for signSpot. onChange(what, label): what a road or a shop is called for a screen reader now, or null
 * for a road that is open. onFree(): ground that was taken is free. onStill(): a bar is up.
 */
export function makeClosed({
  R,
  scene,
  town,
  country,
  env,
  roads,
  stallOf,
  yaw,
  pitch,
  open,
  calm,
  onChange,
  onFree,
  onStill,
}) {
  // prettier-ignore
  const { height } = town,
    shut = new Map(),
    ways = new Map(),
    solids = []
  /** It stands between the player and AST-3R, which shows through it as through a wall (AD-10). */
  const show = (root) => {
    root.traverse((o) => {
      if (o.isMesh && !o.material.transparent) o.renderOrder = -2
    })
    scene.add(root)
  }
  const scrap = (root) => {
    root.removeFromParent()
    root.traverse((o) => {
      o.geometry?.dispose()
      // what is see-through is its own; the rest is drawn with what draws the whole town
      if (!o.material?.transparent) return
      o.material.uniforms.map?.value.dispose()
      o.material.dispose()
    })
  }
  const free = (...those) => {
    for (const s of those) {
      solids.splice(solids.indexOf(s), 1)
      town.solids.splice(town.solids.indexOf(s), 1)
    }
    onFree()
  }

  /* the roads */
  const closed = (env.roads?.() ?? []).filter(({ to }) => roads?.[to])
  let fog = null
  if (closed.length) {
    fog = makeFog(
      closed.map(({ to }) => ({ id: to, line: roads[to].fog })),
      { size: FOG, grain: 0.7, calm },
    )
    scene.add(fog.mesh)
  }
  for (const { to, takes, lit } of closed) {
    const place = roads[to],
      on = roadSolids(place, takes),
      c = makeClosure(R, {
        ...place,
        lanterns: takes,
        size: ROAD,
        back: 0.1,
        line: 0.045,
        fine: true,
        lift: height,
        calm,
      }),
      name = env.townName?.(to) ?? to
    c.light(lit, true)
    show(c.root)
    fog.set(to, 0)
    solids.push(on.bar, on.board)
    const box = (s, h) => ({ ...s, y: height(s.x, s.z), h })
    ways.set(to, {
      to,
      c,
      on,
      since: null, // for how long it has been opening
      at: { x: c.middle[0], z: c.middle[2] },
      boxes: [box({ ...on.board, d: 0.4 }, 2.2 * ROAD), box({ ...on.bar, d: 0.4 }, 0.8 * ROAD)],
      lit,
      label: () => `The road to ${name}: too foggy. Lanterns lit: ${ways.get(to).lit} of ${takes}`,
    })
  }

  /* the shops */
  const at = ([x, z]) => ({ x, y: height(x, z), z })
  for (const [door, stall] of Object.entries(stallOf)) {
    const first = env.waitsOn?.(stall),
      s = town.stalls[door]
    if (!first || !s) continue
    const spot = signSpot(s, {
        ...{ yaw, open, height },
        hidden: makeSight([town.root, country], { ...at(s.stand), yaw, pitch }),
        keep: [town.serve[door], town.keepers[door]].filter((p) => p),
      }),
      sign = makeShopSign(R, env.nameOf(first)),
      on = { ...spot, w: SIGN.w, d: SIGN.d },
      y = height(spot.x, spot.z),
      d = town.doors[door],
      card = d && s.dw ? makeDoorCard(R, Math.min(1, s.dw * 0.74)) : null
    sign.root.position.set(spot.x, y, spot.z)
    sign.root.rotation.y = spot.a
    show(sign.root)
    if (card) {
      // before whatever stands out of the door: a knob, a wheel
      const thick = new THREE.Box3()
      d.g.traverse((o) => {
        if (!o.geometry) return
        o.geometry.computeBoundingBox()
        thick.union(o.geometry.boundingBox)
      })
      card.root.position.set(s.dw / 2, s.dh * 0.5, clamp(thick.max.z, 0.1, 0.5) + 0.01)
      d.g.add(card.root)
    }
    solids.push(on)
    shut.set(door, {
      ...{ door, stall, sign, card, on },
      at: { x: spot.x, z: spot.z },
      box: { ...on, y, h: SIGN.high },
      label: () => `${env.nameOf(stall)}, closed until you do well at ${env.nameOf(first)}`,
    })
  }
  town.solids.push(...solids)

  /** That road is open: the bar, the board and the fog are no more. */
  function away(w) {
    ways.delete(w.to)
    fog.set(w.to, 1)
    scrap(w.c.root)
    free(w.on.bar, w.on.board)
    onChange(w, null)
  }
  return {
    /** Whether anything stands in the way that the floors don't know of yet. */
    any: solids.length > 0,
    ways,
    shut,
    /** The lettering again, once its fonts are here. */
    paint() {
      for (const { c } of ways.values()) c.paint()
      for (const { sign, card } of shut.values()) for (const p of [sign, card]) p?.paint()
    },
    /** AST-3R is back out of a stall: what is done well there may have opened something. */
    renew() {
      const now = env.roads?.() ?? []
      for (const w of [...ways.values()]) {
        const r = now.find(({ to }) => to === w.to)
        if (w.since != null) continue
        if (r) {
          if (r.lit === w.lit) continue
          w.lit = r.lit
          if (calm) w.c.light(r.lit)
          else w.next = { lit: r.lit, wait: LOOK }
          onChange(w, w.label())
        } else if (calm) away(w)
        else w.since = -LOOK
      }
      for (const s of [...shut.values()]) {
        if (env.waitsOn?.(s.stall)) continue
        shut.delete(s.door)
        scrap(s.sign.root)
        if (s.card) scrap(s.card.root)
        free(s.on)
        onChange(s, env.nameOf(s.stall))
      }
    },
    step(t, dt) {
      if (!ways.size) return
      fog.step(t)
      for (const w of [...ways.values()]) {
        if (w.next && (w.next.wait -= dt) <= 0) {
          w.c.light(w.next.lit)
          w.next = null
        }
        if (w.since != null) {
          w.since += dt
          const k = w.since
          if (k > 0) w.c.light(w.c.lanterns)
          w.c.raise(ease(clamp((k - LIT) / RISE, 0, 1)))
          if (k >= LIT + RISE && k - dt < LIT + RISE) onStill()
          fog.set(w.to, clamp((k - LIT - RISE) / LIFTS, 0, 1))
          if (k >= LIT + RISE + LIFTS) {
            away(w)
            continue
          }
        }
        w.c.step(t, dt)
      }
    },
    dispose: () => fog?.dispose(),
  }
}
