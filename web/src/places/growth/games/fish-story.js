import { big, gasp, hearers, story, WHALE } from '../../../town-games/fish-story/story.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { ripple } from '../../town/copies.js'
import { gap } from '../../town/parts.js'
import { PITCH } from '../../hearthbake/figures.js'
import { BASIN, CHANNEL, WATERFALL } from '../garden.js'
import { beside as byRoad } from '../land.js'
import { CREAM, ORANGE, picture } from './fish-picture.js'
import { C } from '../../world-09/look.js'
// The tiny fish in the basin, and what becomes of it when people hear of it (specs/games/w09-growth.md GG-801 to GG-806).
export { read }
const [BX, BZ] = byRoad(BASIN.i, BASIN.dr)
/** Where the fish comes up: in front of where the channel's water comes down. */
export const at = { x: BX - 0.35, z: BZ + 0.45 }
export const box = { x: BX, z: BZ, a: 0, w: 1.6, d: 1.3, h: 0.5 }
const WATER = 0.14,
  LEAP = { far: 0.5, high: 1, secs: 0.95 },
  HEARD = 4.6, // as far as a beep is heard (TG-32)
  TOWN = 99,
  SHOPS = 24, // how near a shop is whose keeper hears of it
  FAR = 15, // who is further off than this hears it on the way, and goes straight to the basin
  ROOM = 1.15, // how far they stand from each other
  WIDE = 3.4, // and how far to the side, as the view sees it, those who picture it at the same time
  RINGS = [2.65, 3.3, 4], // and from the basin's middle
  KIYOSHI = 'kiyoshi',
  // everybody else, for a tap on them
  OTHERS = [
    ...['lise', 'percy', 'sofya', 'jagadish', 'wangari'],
    ...['culture', 'luthier', 'print', 'savings', 'timber', 'rumor', 'seeds', 'studio'],
  ],
  TAU = Math.PI * 2

/** No longer than a hand, its nose toward +z. */
function fish(k) {
  const o = { c: ORANGE, ink: C.clayI, w: 0.55 }
  k.soft(0, 0, 0.03, 0.055, 0.085, 0.15, 0.92, {
    ...{ ...o, n: 10, m: 8 },
    at: (_, __, z) => (Math.abs(z - 0.1) < 0.28 ? CREAM : ORANGE),
  })
  k.push().ry(-Math.PI / 2)
  const gold = { c: C.gold2, ink: C.clayI, w: 0.5 }
  k.slab([[-0.1, 0], [-0.22, 0.1], [-0.19, 0], [-0.22, -0.1]], -0.012, 0.012, gold) // prettier-ignore
  k.slab([[-0.03, 0.075], [0.07, 0.075], [-0.02, 0.135]], -0.01, 0.01, gold) // prettier-ignore
  k.pop()
  for (const s of [-1, 1]) k.ball(s * 0.04, 0.025, 0.125, 0.017, { c: C.ink, n: 6, m: 4, flat: 1 })
}

export function make({ add, town, calm, play, keep, player, crew, dare }) {
  const tiny = add(fish),
    rings = [add(ripple), add(ripple)]
  let leap = 99, // seconds since it hopped
    came = 99, // since it was back in
    way = 1,
    part = 'none', // then 'seen', 'told', 'coming', 'here' and 'end'
    act,
    me = null,
    told = [], // who heard it from whom, a round at a time
    late = [], // those who came from far off
    basin = [], // places there that are still free
    taken = [], // and those that aren't
    crowd = [], // and who is there in the end
    asked = false,
    minds = new Set(), // who has the whale in mind on the way
    thinks = false
  // AST-3R isn't as tall as people are, and its thought is as much nearer
  const aster = {
    spec: { size: 0.72 },
    get x() {
      return me.x
    },
    get y() {
      return me.y
    },
    get z() {
      return me.z
    },
  }
  /** In a small window there is less room over their heads. */
  const small = () => Math.min(1, Math.max(0.75, Math.min(innerWidth, innerHeight) / 640))
  const think = (who, size, secs) => act.think(who, picture(size, small()), secs)
  const hop = () => {
    leap = 0
    way = -way
    play('fish')
  }
  const clear = ([x, z], like) =>
    Math.abs(crew.height(x, z) - like) < 0.9 &&
    !town.blocked(x, z, 0.5) &&
    town.solids.every((s) => gap(s, x, z) > 0.55)
  const face = (w, p) => (w.face = Math.atan2(p.x - w.x, p.z - w.z))
  const apart = ([a, b], [x, z]) => Math.hypot(a - x, b - z)
  /** They take part from where they stand (TG-37). */
  const keeps = (w) => !!town.stalls[w.id]

  /* ---- it is told ---- */
  /**
   * Where they stand to hear it, from AST-3R as the view sees it: to the right, and toward the player. The one who is told first is
   * behind it, the next two on either side, and the last four further out and in front, so that there is room over every head.
   */
  const PLACES = [
    [[0, -2]],
    [
      [-3.2, -1.1],
      [3.2, -1.1],
    ],
    [
      [-1.9, 1.9],
      [1.9, 1.9],
      [-5.7, 0.4],
      [5.7, 0.4],
    ],
  ]
  /** How far to the side a place is from the nearest of some others, as the view sees it, up to as far as it has to be. */
  const aside = ([x, z], others) => {
    const [c, s] = [Math.cos(crew.yaw()), Math.sin(crew.yaw())]
    return Math.min(WIDE, ...others.map(([a, b]) => Math.abs((a - x) * c - (b - z) * s)))
  }
  /** The open place nearest to that one, and with room beside the others of its round if there is such a place. */
  const placeBy = (o, [u, v], taken, others, wide = WIDE) => {
    const yaw = crew.yaw(),
      [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    for (let r = 0; r < 4; r += 0.7)
      for (let i = 0; i < (r ? 8 : 1); i++) {
        const [a, b] = [u + Math.cos((i / 8) * TAU) * r, v + Math.sin((i / 8) * TAU) * r],
          p = [o.x + a * c + b * s, o.z - a * s + b * c]
        if (
          clear(p, o.y) &&
          Math.hypot(a, b) > ROOM &&
          taken.every((q) => apart(p, q) > ROOM) &&
          aside(p, others) >= wide
        ) {
          taken.push(p)
          others.push(p)
          return p
        }
      }
    return wide ? placeBy(o, [u, v], taken, others, 0) : null
  }
  /** What the water and its channel hide, as the view sees it: places on the ground, behind what is so high over them. */
  const behind = () => {
    const [c, s] = [Math.cos(crew.yaw()), Math.sin(crew.yaw())],
      { from, to } = CHANNEL,
      l = Math.hypot(from[0] - to[0], from[2] - to[2]),
      lip = WATERFALL.from[1] - at.y
    return Array.from({ length: 26 }, (_, i) => {
      // down the fall from its lip, and then up along the channel
      const t = i / 10,
        [x, z] =
          t < 1
            ? [BX + (to[0] - BX) * t, BZ + (to[2] - BZ) * t]
            : [to[0] + ((from[0] - to[0]) / l) * (t - 1) * 5, to[2] + ((from[2] - to[2]) / l) * (t - 1) * 5] // prettier-ignore
      const back = (Math.min(1, t) * lip) / Math.tan(PITCH)
      return [x - s * back, z - c * back]
    })
  }
  /** Places round the basin for so many, none of them in front of it as the view sees it, nor one right behind another. */
  const round = (n) => {
    const yaw = crew.yaw(),
      y = crew.height(at.x, at.z),
      [c, s] = [Math.cos(yaw), Math.sin(yaw)],
      hidden = behind(),
      some = []
    for (const r of RINGS)
      for (let i = 0; i <= 40; i++) {
        const a = yaw + 0.7 + (i / 40) * (TAU - 1.4),
          p = [BX + Math.sin(a) * r, BZ + Math.cos(a) * r],
          fits = ([x, z]) => {
            const [u, v] = [(x - p[0]) * c - (z - p[1]) * s, (x - p[0]) * s + (z - p[1]) * c]
            return Math.hypot(u, v) > ROOM && Math.hypot(u, v * 0.45) > 0.85
          }
        // from their feet to their heads
        const seen = [0, 1, 2].every((up) =>
          hidden.every((q) => apart(q, [p[0] - s * up, p[1] - c * up]) > 0.75),
        )
        if (clear(p, y) && seen && fits([me.x, me.z]) && some.every(fits)) some.push(p)
      }
    // the nearest to it, and from all round
    return some.slice(0, Math.max(n, 7))
  }
  /** The place nearest to somebody, which is then theirs. */
  const nearest = (places, w) => {
    places.sort((p, q) => apart(p, [w.x, w.z]) - apart(q, [w.x, w.z]))
    return places.shift() ?? null
  }
  const there = (w) => !w.path.length && !w.moving
  /** Goes on once they have all stopped walking, or after so long. */
  const once = (some, secs, then) => {
    let t = 0
    act.each((dt) => {
      t += dt
      if (t < 0.5 || (t < secs && !some.every(there))) return true
      then()
      return false
    })
  }
  const please = (w) => {
    w.mood = 'glad'
    w.moodT = 60
  }
  const tell = (first) => {
    if (part !== 'seen' || !act.take(first)) return false
    part = 'told'
    act.start()
    const about = act.near(me.x, me.z, TOWN)
    told = story(
      first,
      hearers(about, act.near(me.x, me.z, SHOPS, { keepers: true }).filter(keeps)),
    )
    for (const { who } of told.flat()) act.take(who)
    think(aster, 1, 2.4)
    const o = { x: me.x, y: me.y, z: me.z },
      near = [],
      sides = told.map(() => []) // where those of each round stand
    late = told
      .flat()
      .map(({ who }) => who)
      .filter((w) => w !== first && !keeps(w) && apart([w.x, w.z], [o.x, o.z]) > FAR)
    told.forEach((some, n) => {
      const here = some.filter(({ who }) => !keeps(who) && !late.includes(who)),
        places = PLACES[n]
          .slice(0, here.length)
          .map((p) => placeBy(o, p, near, sides[n]))
          .filter(Boolean)
      for (const { who, by } of here) {
        const to = nearest(places, who)
        if (to) act.send(who, to, () => face(who, by ?? o), { v: 3.3 })
      }
    })
    basin = round(told.flat().length + 1)
    // those from far off first, where there is room over their heads
    told.forEach((some, n) => {
      for (const { who } of some) if (late.includes(who)) come(who, sides[n])
    })
    pass(0)
    return true
  }
  /** What a round has in mind, for whoever can't see the bubbles. */
  const pictured = (now, n) => {
    const names = now.map(({ who }) => who.spec.name),
      last = names.pop(),
      all = names.length ? `${names.join(', ')} and ${last} picture` : `${last} pictures`
    if (big(n) >= WHALE) return `${all} a whale.`
    return `${all} the fish twice as big${n ? ' again' : ''}.`
  }
  /** One round tells the next (GG-803). */
  const pass = (n) => {
    const now = told[n]
    if (!now) return all()
    const here = now.map(({ who }) => who).filter((w) => !late.includes(w))
    once(here, 7, () => {
      for (const { who } of told[n - 1] ?? []) {
        const one = now.find(({ by, who: w }) => by === who && here.includes(w))
        if (one) face(who, one.who)
        think(who, big(n - 1), 1.1)
      }
      act.after(n ? 0.9 : 0.2, () => {
        play('pop')
        act.tell(pictured(now, n))
        for (const { who, by } of now) {
          if (here.includes(who)) face(who, by ?? me)
          please(who)
          think(who, big(n), 2.3)
          act.hop(who)
        }
        act.after(1.9, () => pass(n + 1))
      })
    })
  }
  /** Somebody goes to the basin to see. */
  const come = (w, others) => {
    const lone = (p) => Math.min(9, ...taken.map((q) => apart(p, q)))
    if (others) basin.sort((p, q) => aside(q, others) - aside(p, others) || lone(q) - lone(p))
    const to = others ? basin.shift() : nearest(basin, w)
    if (!to) return act.give(w)
    others?.push(to)
    taken.push(to)
    act.send(w, to, () => arrive(w), { v: 3.6 })
  }
  const arrive = (w) => {
    face(w, at)
    if (!minds.delete(w)) return
    if (asked) return void think(w, WHALE, 0.7)
    asked = true
    act.say(w, 'Where’s the whale?', 2.2)
  }
  /** They all say it, and come down to see (GG-804). */
  const all = () => {
    const size = big(told.length - 1),
      everyone = told.flat().map(({ who }) => who)
    play('hello')
    everyone.forEach((w, i) =>
      act.after((i % 4) * 0.12, () => {
        act.say(w, gasp(size), 1.7)
        act.hop(w)
      }),
    )
    act.after(1.7, () => {
      part = 'coming'
      const walkers = everyone.filter((w) => !keeps(w)),
        kid = crew.person(KIYOSHI)
      for (const w of walkers)
        if (!late.includes(w)) come(w)
        else if (size >= WHALE && !close(w)) {
          minds.add(w)
          think(w, size, 12)
        }
      if (kid && act.take(kid)) {
        walkers.push(kid)
        come(kid)
      }
      once(walkers, 15, () => {
        // whoever isn't there by now is done without
        crowd = walkers.filter(close)
        for (const w of walkers) if (!close(w)) act.give(w)
        part = 'here'
        let t = 0
        act.each((dt) => {
          if (part !== 'here') return false
          // it waits a little for AST-3R
          if ((t += dt) < 8 && apart([me.x, me.z], [BX, BZ]) > 9) return true
          look()
          return false
        })
      })
    })
  }
  const close = (w) => apart([w.x, w.z], [BX, BZ]) < RINGS[2] + 0.6

  /* ---- and there it is ---- */
  const look = () => {
    part = 'end'
    for (const w of crowd) {
      face(w, at)
      // whoever had to stop short of their place still has it in mind
      if (minds.delete(w)) think(w, WHALE, 0.6)
    }
    act.after(2.3, () => {
      hop()
      act.noise('plip', [at.x, at.y + 0.9, at.z])
    })
    act.after(4, () => {
      // they look at each other, and laugh (GG-805)
      const by = (w) => Math.atan2(w.x - BX, w.z - BZ),
        row = [...crowd].sort((a, b) => by(a) - by(b))
      row.forEach((w, i) => row.length > 1 && face(w, row[i % 2 ? i - 1 : Math.min(i + 1, row.length - 1)])) // prettier-ignore
    })
    act.after(4.7, () => {
      play('laugh')
      player('glad', 6)
      for (const w of crowd) {
        please(w)
        act.hop(w)
      }
      for (const [i, w] of crowd.entries())
        if (i < 2) act.after(i * 0.35, () => act.noise('Ha ha!', [w.x, w.y + 2.1, w.z], true))
    })
    // whoever told it on first, of those who are there
    const tellers = told.slice(0, -1).flat(),
      teller = tellers.map(({ who }) => who).find((w) => crowd.includes(w)) ?? told[0][0].who
    act.after(6.2, () => {
      for (const w of crowd) face(w, teller === w ? at : teller)
      act.say(teller, 'It WAS bigger when I\u00a0told\u00a0it.', 3.2)
    })
    act.after(9.6, () => {
      for (const w of crowd) face(w, at)
      hop()
      const kid = crowd.find((w) => w.id === KIYOSHI) ?? crowd.find((w) => w !== teller) ?? teller
      act.say(kid, 'Hello, little fish!', 2.8)
      for (const w of crowd) w.waveT = 1.6
      keep(FOUND) // the story is told: whoever leaves now has heard all of it
    })
    act.after(12.6, () => act.stop())
  }

  return {
    ready() {
      act = crew.act({
        id: 'fish-story',
        child: KIYOSHI,
        dare,
        answer: () =>
          ({
            seen: 'Now tell someone. Anyone!',
            told: 'Ooh, they’re telling it on!',
            coming: 'Everybody’s coming to see!',
          })[part],
        end() {
          part = 'none'
          told = []
          late = []
          taken = []
          crowd = []
          minds.clear()
          asked = thinks = false
        },
      })
      for (const id of OTHERS) crew.asked(id, tell)
      crew.beeped(({ x, z }) => {
        if (part !== 'seen') return false
        const [one] = act.near(x, z, HEARD, { keepers: true, most: 1 })
        if (one) return tell(one)
        const kid = crew.person(KIYOSHI)
        if (!kid || Math.hypot(kid.x - x, kid.z - z) > HEARD) return false
        act.say(kid, 'I know! Tell somebody else!')
        return true
      })
    },
    touch(who) {
      me = who
      if (part === 'end' || leap < LEAP.secs) return ''
      hop()
      if (part === 'here') {
        look()
      } else if (part === 'none' || part === 'seen') {
        part = 'seen'
        act.start()
        player('curious', 2)
      }
      return 'A tiny orange fish hops out of the basin, and in again.'
    },
    stir() {
      if (leap > LEAP.secs && part !== 'end') hop()
    },
    boxes: () => [{ ...box, y: at.y }],
    step(_, dt, who) {
      me = who
      leap += dt
      came += dt
      // what it thinks, once Kiyoshi has said what to do with it
      if (part === 'seen' && !thinks && leap > 0.7 && !crew.said().includes(dare)) {
        thinks = true
        think(aster, 1, Infinity) // until it is told, or the prank is over
      }
      const t = leap / LEAP.secs
      tiny.visible = t < 1
      if (t < 1) {
        const u = calm ? 0.5 : t
        tiny.position.set(at.x + (u - 0.5) * 2 * LEAP.far * way, at.y + WATER + Math.sin(u * Math.PI) * LEAP.high * (calm ? 0.4 : 1), at.z) // prettier-ignore
        // it turns as it goes, and comes down nose first
        tiny.rotation.set(calm ? 0 : -Math.cos(u * Math.PI) * 1.1, (way * Math.PI) / 2, 0, 'YXZ')
      } else if (leap - dt < LEAP.secs) {
        came = 0
        play('drip')
      }
      rings.forEach((ring, i) => {
        const s = (i ? came : leap) / 0.8
        ring.visible = s < 1
        ring.position.set(at.x + (i ? 1 : -1) * LEAP.far * way, at.y + WATER + 0.01, at.z)
        ring.scale.setScalar(calm ? 0.2 : 0.06 + 0.26 * Math.min(1, s))
      })
    },
  }
}
