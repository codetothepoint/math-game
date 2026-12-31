// The thirsty pots up close (specs/games/w04-hearthbake.md HG-1401 to HG-1406). A move counts the moment it is made (TG-26); the
// jug that flies over and the water that runs only show it.
import type { StallGame } from '../../stalls/types.ts'
import { boards, grass } from '../scene.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { ease, lerp, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { plant } from './plants.ts'
import { after, move, NEW, type Place, type Pots, read, SHELF, write } from './pots.ts'

// Everything stands on its middle, at the bottom. A cup is as much in a jug as in the pot: lower where it is wider.
const JUG = { half: 42, cup: 27 } as const
const POT = { half: 68, cup: (27 * 42) / 68 } as const
interface Set {
  readonly size: readonly [number, number]
  readonly shelf: { readonly x: number; readonly y: number; readonly w: number }
  readonly barrel: Point
  readonly drain: Point
  readonly jugs: readonly [Point, Point]
  readonly pot: Point
  readonly ground: number
}
const WIDE: Set = {
  size: [980, 600],
  shelf: { x: 490, y: 150, w: 560 },
  barrel: { x: 115, y: 540 },
  jugs: [
    { x: 330, y: 540 },
    { x: 470, y: 540 },
  ],
  drain: { x: 890, y: 548 },
  pot: { x: 680, y: 540 },
  ground: 500,
}
const TALL: Set = {
  size: [560, 960],
  shelf: { x: 280, y: 150, w: 520 },
  barrel: { x: 112, y: 560 },
  pot: { x: 380, y: 560 },
  jugs: [
    { x: 100, y: 880 },
    { x: 240, y: 880 },
  ],
  drain: { x: 445, y: 884 },
  ground: 520,
}
const WATER = '#5fb8e2'
const LIGHT = '#a6dcf4'
const GLASS = '#f1fbfe'

const BARREL =
  path('M-84 -196Q-104 -98 -84 0H84Q104 -98 84 -196Z', { fill: '#c98e4e' }) +
  path('M-46 -194Q-58 -98 -46 -2M0 -194V-2M46 -194Q58 -98 46 -2', { ink: '#a06a34', w: 4 }) +
  path('M-92 -148Q0 -132 92 -148M-92 -48Q0 -32 92 -48', { ink: '#6d7f92', w: 13 }) +
  oval(0, -196, 84, 24, { fill: '#a5642f' }) +
  oval(0, -192, 70, 16, { fill: WATER, w: 4 }) +
  path('M-30 -196q14 6 30 0t30 0', { ink: LIGHT, w: 5 }) +
  // a rain pipe over it, and a tap at the side
  path('M84 -76h28v14', { w: 18 }) +
  path('M84 -76h28v14', { ink: '#d9b24a', w: 10 }) +
  path('M94 -92h14', { w: 8 })
const DRAIN =
  oval(0, 0, 74, 30, { fill: '#8d9bad' }) +
  oval(0, -3, 60, 22, { fill: '#5a6675', w: 4 }) +
  path('M-34 -14V8M-12 -20V16M12 -20V16M34 -14V8', { ink: '#aebaca', w: 8 })

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Pots = was ?? NEW
  /** The pot that shows: the last one, until it has gone to its shelf. */
  let seen: Pots = now
  let played = was !== null
  let set = WIDE

  const stage = makeStage(box, host, {
    name: 'Thirsty pots',
    wide: WIDE.size,
    tall: TALL.size,
    layout(v) {
      set = v.tall ? TALL : WIDE
      const w = v.right - v.left + 20
      // the garden shed's wall, its gutter and the pipe down to the barrel, on the grass
      const [px, gutter] = [set.barrel.x - 30, v.top + (v.tall ? 150 : 66)]
      room.innerHTML =
        boards(v, set.ground, '#cbe3d6', '#b3d3c3') +
        grass(v, set.ground) +
        rect(v.left - 10, set.ground, w, 12, 0, { fill: '#94c882', w: 0 }) +
        path(`M${String(px)} ${String(gutter)}V${String(set.barrel.y - 200)}`, { w: 34 }) +
        path(`M${String(px)} ${String(gutter)}V${String(set.barrel.y - 200)}`, {
          w: 24,
          ink: '#a9b9c6',
        }) +
        rect(v.left - 10, v.top - 10, w, gutter - v.top - 14, 0, { fill: '#e0b98a', w: 0 }) +
        rect(v.left - 10, gutter - 26, w, 30, 0, { fill: '#a9b9c6' })
      const s = set.shelf
      rack.innerHTML =
        path(
          `M${String(s.x - s.w / 2 + 40)} ${String(s.y + 14)}v34M${String(s.x + s.w / 2 - 40)} ${String(s.y + 14)}v34`,
          { w: 9 },
        ) + rect(s.x - s.w / 2, s.y, s.w, 18, 6, { fill: '#c98e4e' })
      place(barrel, set.barrel)
      place(drain, set.drain)
      jugs.forEach((j, i) => {
        j.at = home(i as 0 | 1)
      })
      keys.barrel.at(set.barrel.x - 92, set.barrel.y - 220, 200, 226)
      keys.drain.at(set.drain.x - 76, set.drain.y - 50, 152, 90)
      keys.pot.at(set.pot.x - 80, set.pot.y - 300, 160, 305)
      grow()
      stand()
    },
  })
  const place = (g: Element, p: Point, more = ''): void => {
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${more}`)
  }
  const home = (i: 0 | 1): Point => set.jugs[i]
  const room = stage.group()
  const rack = stage.group()
  const shelf = stage.group()
  const barrel = stage.group(undefined, BARREL)
  const drain = stage.group(undefined, DRAIN)
  const pot = stage.group()
  const flow = stage.group()
  const jugs = ([0, 1] as const).map(() => ({
    node: stage.group(),
    at: { x: 0, y: 0 } as Point,
    /** The cups that show in it. */
    level: 0,
    lift: 0,
    /** On its way: from 0, over what it pours into, to 1, home again. */
    trip: null as { to: Place; t: number; from: Point; cups: number } | null,
  }))
  const spray = stage.group()

  const s1 = (v: number): string => v.toFixed(1)
  const unit = (n: number): string => (n === 1 ? 'cup' : 'cups')
  const cups = (n: number): string => `${String(n)} ${unit(n)}`
  /** What the numbers on the jugs and the tag count, as big as can be read in every window. */
  const small = (): number => Math.max(20, 13.3 * stage.view().dp)

  const tallOf = (cups: number): number => cups * JUG.cup + 22
  /** The plants on their shelf: one that is blooming still isn't there yet. */
  function stand(): void {
    shelf.innerHTML = seen.shelf
      .map((kind, i) => {
        const x = set.shelf.x + (i - (SHELF - 1) / 2) * (set.shelf.w / (SHELF + 0.4))
        return `<g transform="translate(${x.toFixed(1)} ${String(set.shelf.y)}) scale(.62)">${plant(kind, 1)}${path('M-38 -34H38L28 0H-28Z', { fill: '#d9825a', w: 7 })}</g>`
      })
      .join('')
  }
  let up = 0
  let sway = 0
  let level = 0 // the cups that show in the pot
  let slid = 0 // how far the pot has gone up to its shelf
  function grow(): void {
    const line = seen.line * POT.cup
    const high = Math.max(118, line + 34)
    const w = POT.half
    const size = small()
    const half = size * 1.04 + 7
    const surface = Math.min(level, seen.line * 1.25) * POT.cup
    pot.innerHTML =
      `<g transform="translate(0 ${(-high + 14).toFixed(1)})">${plant(seen.plant, up, sway)}</g>` +
      path(
        `M${String(-w)} ${String(-high)}V-12Q${String(-w)} 0 ${String(12 - w)} 0H${String(w - 12)}Q${String(w)} 0 ${String(w)} -12V${String(-high)}Z`,
        { fill: GLASS },
      ) +
      (surface > 0.5
        ? path(
            `M${String(3 - w)} ${(-surface - 3).toFixed(1)}H${String(w - 3)}V-12Q${String(w - 3)} -3 ${String(w - 12)} -3H${String(12 - w)}Q${String(3 - w)} -3 ${String(3 - w)} -12Z`,
            { fill: WATER, w: 0 },
          ) +
          path(`M${String(4 - w)} ${(-surface - 3).toFixed(1)}H${String(w - 4)}`, {
            ink: LIGHT,
            w: 5,
          })
        : '') +
      // the line to hit
      path(`M${String(-w - 12)} ${String(-line - 3)}H${String(w + 12)}`, {
        ink: '#e4574c',
        w: 6,
        more: 'stroke-dasharray="13 10"',
      }) +
      rect(-w - 8, -high - 12, 2 * w + 16, 22, 9, { fill: '#d9825a' }) +
      path(`M${String(w + 8)} ${String(-high)}l${s1(half + 4)} 20`, { w: 3 }) +
      `<g transform="translate(${s1(w + 18 + half)} ${String(-high + 38)})">` +
      path(`M${s1(-half)} -12L0 -28L${s1(half)} -12V${s1(26 + size)}H${s1(-half)}Z`, {
        fill: '#fff6dd',
        w: 5,
      }) +
      oval(0, -14, 3.5, 3.5, { fill: '#2b2230', w: 0 }) +
      word(0, 15, Math.max(28, size), String(seen.line)) +
      word(0, 17 + size * 0.86, size, unit(seen.line)) +
      '</g>'
    const s = { x: set.shelf.x, y: set.shelf.y }
    const u = ease(slid)
    place(
      pot,
      { x: lerp(set.pot.x, s.x, u), y: lerp(set.pot.y, s.y, u) },
      `scale(${lerp(1, 0.3, u).toFixed(3)})`,
    )
    pot.setAttribute('opacity', (1 - Math.max(0, slid - 0.7) / 0.3).toFixed(2))
  }

  // ── names ──
  const keys = {
    jugs: [stage.key('', () => tap('jug', 0)), stage.key('', () => tap('jug', 1))] as const,
    barrel: stage.key('Rain barrel', () => tap('barrel')),
    drain: stage.key('Drain', () => tap('drain')),
    pot: stage.key('', () => tap('pot')),
  }
  function label(): void {
    ;([0, 1] as const).forEach((i) => {
      keys.jugs[i].name(
        `Jug of ${String(now.jugs[i])}, ${now.water[i] ? `${cups(now.water[i])} in it` : 'empty'}`,
      )
      keys.jugs[i].pressed(picked === i)
    })
    keys.pot.name(`Pot, ${String(now.pot)} of ${cups(now.line)}`)
  }

  // ── moves ──
  let picked: 0 | 1 | null = null
  function pick(jug: 0 | 1 | null): void {
    picked = jug
    if (jug !== null) {
      host.begun()
      host.play('clack')
    }
    label()
    stage.wake()
  }
  function tap(what: Place, jug?: 0 | 1): void {
    if (what === 'jug' && jug !== undefined) {
      if (picked === null) {
        pick(jug)
        stage.say(`Holding the jug of ${String(now.jugs[jug])}.`)
      } else if (picked === jug) pick(null)
      else go(picked, 'jug')
    } else if (picked === null) {
      // nothing in hand: the jugs give a hop, to be picked
      host.play('tick')
      jugs.forEach((j) => (j.lift = Math.max(j.lift, 0.6)))
      stage.wake()
    } else go(picked, what)
  }
  function go(jug: 0 | 1, to: Place, from: Point = jugs[jug]?.at ?? home(jug)): void {
    const before = now
    const { pots, came } = move(now, jug, to)
    const j = jugs[jug]
    pick(null)
    if (!j) return
    if (came === 'nothing') {
      j.lift = 1
      host.play('clack')
      stage.say(to === 'barrel' ? 'It is full already.' : 'No water moves.')
      return
    }
    played = true
    const moved = Math.abs(pots.water[jug] - before.water[jug])
    j.trip = { to, t: 0, from, cups: moved }
    host.play(to === 'barrel' ? 'fill' : 'stream')
    if (came === 'bloom') {
      now = after(pots)
      seen = pots
      bloom()
    } else {
      now = seen = pots
      if (came === 'sneeze') sneeze(before.pot + moved)
      else
        stage.say(
          to === 'pot'
            ? `${String(now.pot)} of ${cups(now.line)} in the pot.`
            : ([0, 1] as const)
                .map((i) => `Jug of ${String(now.jugs[i])}: ${cups(now.water[i])}`)
                .join('. ') + '.',
        )
    }
    host.write(write(now))
    label()
    stage.wake()
  }
  /** HG-1403: on the line, the plant blooms, and goes to its shelf. */
  function bloom(): void {
    stage.say(
      `On the line: the plant blooms. The next pot wants ${cups(now.line)}. Jugs of ${now.jugs.join(' and ')}, both empty.`,
    )
    stage.react(
      [
        {
          at: 0.75,
          for: 0.7,
          show(t) {
            up = t * (1 + 0.12 * Math.sin(t * Math.PI))
          },
          sound: () => {
            host.play('bloom', 4)
          },
        },
        {
          at: 1.05,
          sound: () => {
            host.play('star')
          },
        },
        {
          at: 1.45,
          for: 1.1,
          show(t) {
            sway = Math.sin(t * 4 * Math.PI) * (1 - t)
          },
        },
        {
          at: 2.7,
          for: 0.6,
          show(t) {
            slid = t
          },
        },
      ],
      () => {
        seen = now
        up = sway = slid = level = 0
        for (const j of jugs) {
          j.level = 0
          j.trip = null
        }
        stand()
        grow()
        label()
      },
    )
  }
  /** Over it, the plant sneezes it all out again, at whoever is looking. */
  let wet = 0
  function sneeze(much: number): void {
    stage.say(`Too much: the plant sneezes. The pot is empty again. It wants ${cups(now.line)}.`)
    over = much
    stage.react([
      {
        at: 0.9,
        for: 0.5,
        show(t) {
          sway = -t * 2.4
        },
      },
      {
        at: 1.4,
        for: 0.2,
        show(t) {
          sway = lerp(-2.4, 3, t)
          over = lerp(much, 0, t)
          if (t >= 1) {
            over = 0
            wet = 1
          }
        },
        sound: () => {
          host.play('sneeze')
        },
      },
      {
        at: 1.6,
        for: 0.6,
        show(t) {
          sway = 3 * (1 - t) * Math.cos(t * 9)
        },
      },
    ])
  }
  let over = 0

  // ── by hand ──
  let hand: { jug: 0 | 1; at: Point | null } | null = null
  const jugAt = (p: Point): 0 | 1 | null => {
    const i = ([0, 1] as const).find((k) => {
      const h = home(k)
      return Math.abs(p.x - h.x) < 68 && p.y > h.y - tallOf(now.jugs[k]) - 40 && p.y < h.y + 24
    })
    return i ?? null
  }
  function placeAt(p: Point): { what: Place; jug?: 0 | 1 } | null {
    const jug = jugAt(p)
    if (jug !== null) return { what: 'jug', jug }
    if (
      Math.abs(p.x - set.barrel.x - 8) < 116 &&
      p.y > set.barrel.y - 236 &&
      p.y < set.barrel.y + 14
    )
      return { what: 'barrel' }
    if (Math.abs(p.x - set.pot.x) < 104 && p.y > set.pot.y - 330 && p.y < set.pot.y + 14)
      return { what: 'pot' }
    if (Math.hypot(p.x - set.drain.x, (p.y - set.drain.y) * 1.5) < 96) return { what: 'drain' }
    return null
  }
  stage.finger({
    down(p) {
      const jug = jugAt(p)
      hand = jug === null ? null : { jug, at: null }
    },
    move(p, start) {
      if (!hand) return
      host.begun()
      const h = home(hand.jug)
      hand.at = { x: h.x + p.x - start.x, y: h.y + p.y - start.y - 26 }
      if (picked !== null) pick(null)
    },
    up(p, far) {
      const mine = hand
      hand = null
      const on = placeAt(p)
      if (!far) {
        if (on) tap(on.what, on.jug)
        else if (picked !== null) pick(null)
        else host.play('tick')
      } else if (mine?.at) {
        const j = jugs[mine.jug]
        if (j) j.at = mine.at
        // held over something: what is under the jug counts as well as what is under the finger
        const under = on ?? placeAt({ x: mine.at.x, y: mine.at.y - 30 })
        if (under && under.jug !== mine.jug) go(mine.jug, under.what, mine.at)
        else host.play('clack')
      }
    },
    cancel() {
      hand = null
    },
  })

  /** Where a jug goes to pour, and how far it tips over. */
  function over_(jug: 0 | 1, to: Place): { at: Point; tip: number } {
    const high = tallOf(seen.jugs[jug])
    if (to === 'barrel')
      return { at: { x: set.barrel.x + 112, y: set.barrel.y - 58 + high }, tip: 0 }
    if (to === 'drain') return { at: { x: set.drain.x - 70, y: set.drain.y - 70 }, tip: 100 }
    if (to === 'pot') {
      const top = Math.max(118, seen.line * POT.cup + 34)
      return { at: { x: set.pot.x - 96, y: set.pot.y - top - 46 }, tip: 96 }
    }
    const other = home(jug === 0 ? 1 : 0)
    const side = jug === 0 ? 1 : -1
    return {
      at: { x: other.x - side * 66, y: other.y - tallOf(seen.jugs[jug === 0 ? 1 : 0]) - 40 },
      tip: side * 100,
    }
  }
  function drawJug(i: 0 | 1, tip: number): void {
    const j = jugs[i]
    if (!j) return
    const size = seen.jugs[i]
    const [w, h] = [JUG.half, tallOf(size)]
    const label = small()
    const [half, plate] = [label * 1.04 + 5, 33 + label]
    const full = j.level * JUG.cup
    // tipped, the water lies along the lower side
    const lean = Math.abs(tip) > 20
    j.node.innerHTML =
      path(
        `M${String(w - 2)} ${String(-h + 26)}q34 0 30 ${String(Math.min(34, h * 0.22))}q0 ${String(Math.min(34, h * 0.22))} -30 ${String(Math.min(26, h * 0.18))}`,
        { w: 16 },
      ) +
      path(
        `M${String(w - 2)} ${String(-h + 26)}q34 0 30 ${String(Math.min(34, h * 0.22))}q0 ${String(Math.min(34, h * 0.22))} -30 ${String(Math.min(26, h * 0.18))}`,
        { ink: GLASS, w: 7 },
      ) +
      path(
        `M${String(-w)} ${String(-h)}V-12Q${String(-w)} 0 ${String(12 - w)} 0H${String(w - 12)}Q${String(w)} 0 ${String(w)} -12V${String(-h)}Z`,
        { fill: GLASS },
      ) +
      (full > 0.5
        ? path(
            `M${String(3 - w)} ${(-full - 3).toFixed(1)}H${String(w - 3)}V-12Q${String(w - 3)} -3 ${String(w - 12)} -3H${String(12 - w)}Q${String(3 - w)} -3 ${String(3 - w)} -12Z`,
            { fill: WATER, w: 0 },
          ) +
          (lean
            ? ''
            : path(`M${String(4 - w)} ${(-full - 3).toFixed(1)}H${String(w - 4)}`, {
                ink: LIGHT,
                w: 5,
              }))
        : '') +
      path(`M${String(-w - 8)} ${String(-h)}H${String(w + 4)}`, { w: 9 }) +
      `<g transform="translate(0 ${String(-Math.min(h / 2, 58))})">` +
      rect(-half, -plate / 2, half * 2, plate, 12, { fill: '#fff6dd', w: 4 }) +
      word(0, -plate / 2 + 25, Math.max(28, label), String(size)) +
      word(0, -plate / 2 + 27 + label * 0.8, label, unit(size)) +
      '</g>'
    const high = seen === now ? 1 : 1
    place(
      j.node,
      j.at,
      `translate(0 ${(-h / 2).toFixed(1)}) rotate(${tip.toFixed(1)}) scale(${String(high)}) translate(0 ${(h / 2).toFixed(1)})`,
    )
    keys.jugs[i].at(home(i).x - 62, home(i).y - h - 8, 124, h + 16)
  }

  stage.frame((dt, t) => {
    const calm = host.calm
    let busy = hand !== null
    let stream = ''
    ;([0, 1] as const).forEach((i) => {
      const j = jugs[i]
      if (!j) return
      const h = home(i)
      let tip = 0
      const aim = seen.water[i]
      if (j.trip) {
        const trip = j.trip
        trip.t += dt / 1.05
        if (calm || trip.t >= 1) {
          j.trip = null
          j.at = h
          j.level = aim
        } else {
          busy = true
          const u = trip.t
          const { at, tip: far } = over_(i, trip.to)
          const [there, back] = [ease(Math.min(1, u / 0.3)), ease(Math.max(0, (u - 0.72) / 0.28))]
          const x = lerp(lerp(trip.from.x, at.x, there), h.x, back)
          const y = lerp(lerp(trip.from.y, at.y, there), h.y, back)
          j.at = { x, y: y - Math.sin(Math.PI * there) * 30 * (1 - back) }
          tip =
            far *
            ease(Math.max(0, Math.min(1, (u - 0.24) / 0.12))) *
            (1 - ease(Math.max(0, Math.min(1, (u - 0.66) / 0.1))))
          if (u > 0.34 && u < 0.7) {
            const part = (u - 0.34) / 0.36
            j.level = lerp(aim + (trip.to === 'barrel' ? -trip.cups : trip.cups), aim, part)
            const [sx, sy, ey] = lands(i, trip.to)
            stream =
              path(`M${sx.toFixed(1)} ${sy.toFixed(1)}V${ey.toFixed(1)}`, { ink: WATER, w: 13 }) +
              path(`M${(sx - 2).toFixed(1)} ${sy.toFixed(1)}V${ey.toFixed(1)}`, {
                ink: LIGHT,
                w: 4,
              })
          } else if (u >= 0.7) j.level = aim
        }
      } else {
        const lifted = picked === i ? 24 : 0
        const to = hand?.jug === i && hand.at ? hand.at : { x: h.x, y: h.y - lifted }
        const speed = hand?.jug === i ? 60 : 14
        j.at = calm ? to : { x: near(j.at.x, to.x, dt, speed), y: near(j.at.y, to.y, dt, speed) }
        if (Math.hypot(j.at.x - to.x, j.at.y - to.y) > 0.3) busy = true
        // the one that is being poured into waits for its water
        const mate = jugs[i === 0 ? 1 : 0]?.trip
        if (mate?.to === 'jug') {
          const part = Math.max(0, Math.min(1, (mate.t - 0.34) / 0.36))
          j.level = lerp(aim - mate.cups, aim, part)
        } else j.level = calm ? aim : near(j.level, aim, dt, 14)
        if (j.level !== aim) busy = true
      }
      j.lift = Math.max(0, j.lift - dt * 1.6)
      if (j.lift > 0) busy = true
      const hint =
        !played && !calm && i === 1
          ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.4) > 0.55 ? 0.35 : 0)
          : 0
      if (!calm && !j.trip) tip += Math.sin(j.lift * 20) * j.lift * 6
      const rest = j.at
      j.at = {
        x: rest.x,
        y: rest.y - (calm ? 0 : Math.abs(Math.sin(j.lift * 9)) * j.lift * 16) - hint * 40,
      }
      drawJug(i, tip)
      j.at = rest
    })
    flow.innerHTML = stream
    const pour = jugs.find((j) => j.trip?.to === 'pot')?.trip
    const aim = over > 0 ? over : seen.pot
    level = pour
      ? pour.t > 0.34
        ? lerp(level, aim, Math.min(1, (pour.t - 0.34) / 0.36))
        : level
      : calm
        ? aim
        : near(level, aim, dt, 14)
    if (level !== aim) busy = true
    grow()
    wet = Math.max(0, wet - dt * 0.7)
    if (wet > 0) busy = true
    spray.innerHTML =
      wet > 0
        ? Array.from({ length: 14 }, (_, i) => {
            const v = stage.view()
            const [x, y] = [
              lerp(v.left, v.right, ((i * 0.381966) % 1) * 0.92 + 0.04),
              lerp(v.top, v.bottom, ((i * 0.7548) % 1) * 0.8 + 0.06) +
                (1 - wet) * (50 + (i % 4) * 30),
            ]
            const r = 9 + (i % 4) * 6
            return path(
              `M${x.toFixed(1)} ${(y - r * 1.8).toFixed(1)}q${String(r)} ${String(r * 1.2)} ${String(r)} ${String(r * 1.8)}a${String(r)} ${String(r)} 0 1 1 ${String(-2 * r)} 0q0 ${String(-r * 0.6)} ${String(r)} ${String(-r * 1.8)}Z`,
              {
                fill: LIGHT,
                w: 4,
                more: `opacity="${Math.min(1, wet * 2).toFixed(2)}"`,
              },
            )
          }).join('')
        : ''
    return busy || (!played && !calm)
  })
  /** Where a stream starts and ends. */
  function lands(jug: 0 | 1, to: Place): [number, number, number] {
    const j = jugs[jug]?.at ?? home(jug)
    const high = tallOf(seen.jugs[jug])
    if (to === 'barrel')
      return [set.barrel.x + 112, set.barrel.y - 58, j.y - (jugs[jug]?.level ?? 0) * JUG.cup - 6]
    const side = to === 'jug' && jug === 1 ? -1 : 1
    const [x, y] = [j.x + side * (high / 2 + 6), j.y - high / 2 + JUG.half - 4]
    if (to === 'drain') return [x, y, set.drain.y - 4]
    if (to === 'pot') return [x, y, set.pot.y - Math.max(8, level * POT.cup)]
    const other = jug === 0 ? 1 : 0
    return [x, y, home(other).y - (jugs[other]?.level ?? 0) * JUG.cup - 6]
  }
  label()
  return stage.game({
    rest() {
      stage.hurry()
      picked = null
      for (const j of jugs) j.trip = null
      label()
    },
  })
}
