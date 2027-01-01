// Lamplighter up close (specs/games/w04-compass-point.md CO-101 to CO-107): Lewis on his evening walk, every lane once.
import { CAST } from '../../places/compass-point/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { INK, oval } from '../draw.ts'
import { card, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './lanes.ts'
import { along, type Lie, lieOf, nearest, RIVER, type Room } from './lay.ts'
import { MAPS } from './maps.ts'
import { bridge, bush, cart, cottage, green, lamp, lanes, litLane, pier, river, shop, type Spot, steps, tree } from './pieces.ts' // prettier-ignore

/** How near a corner, a lane or Lewis a finger may be, in dp. */
const CORNER = 34
const LANE = 22
const BODY = 40
/** Seconds to walk a lane of 200 units. */
const PACE = 0.5
/** From here on a lane counts as walked, and he goes on to its end. */
const MOST = Math.max(...MAPS.map((m) => m.corners.length))

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  let lie: Lie | null = null
  let count: Room = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Lamplighter',
    wide: [980, 474],
    tall: [640, 1300],
    letsGo: true,
    fit(w, h, safe) {
      const s = sheetFor(w, h, safe)
      sheet = s.sheet
      return s.fit
    },
    layout(v) {
      view = v
      lay()
    },
  })
  const back = stage.group()
  const lit = stage.group()
  const rings = stage.group()
  const stands = stage.group()
  const air = stage.group()
  const side = stage.group()
  const lewis = makeOnlooker(stage, host, CAST.lewis)
  const more = makeSign(
    stage,
    'More lanes',
    'More lanes',
    () => {
      now = rules.next(now)
      walk = null
      glow = 0
      keep()
      host.play('patter')
      lewis.mood('calm')
      lay()
      stage.say(`Other lanes. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const undo = makeSign(stage, 'Back a lane', 'Back a lane', () => goBack(), { fill: '#bfe0f5' })
  const lift = makeSign(stage, 'Other start', 'Pick another start', () => goBack(), {
    fill: '#bfe0f5',
  })
  const dp = (): number => stage.view().dp

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    let all: Room
    let wagon: [number, number, number]
    if (shape === 'wide') {
      all = { x: 104, y: 60, w: w - 104 - 198, h: h - 66 }
      count = { x: w - 186, y: 64, w: 186, h: 200 }
      wagon = [56, h - 14, 0.84]
      for (const s of [more, undo, lift]) s.at(w - 186, h - 82, 186, 72)
    } else if (shape === 'roomy') {
      all = { x: 6, y: 4, w: w - 12, h: h - 180 }
      const y = h - 166
      count = { x: w / 2 - 190, y: y + 6, w: 330, h: 150 }
      wagon = [w / 2 - 300, h - 16, 1.12]
      for (const s of [more, undo, lift]) s.at(w - 244, y + 30, 236, 92)
    } else {
      all = { x: 4, y: 4, w: w - 8, h: h - 246 }
      const y = h - 232
      count = { x: 196, y: y - 4, w: w - 204, h: 120 }
      wagon = [96, h - 22, 1.28]
      for (const s of [more, undo, lift]) s.at(196, y + 134, w - 204, 86)
    }
    const map = rules.mapOf(now)
    lie = lieOf(map, shape, all, [count, { x: wagon[0] - 80 * wagon[2], y: wagon[1] - 120 * wagon[2], w: 160 * wagon[2], h: 120 * wagon[2] }]) // prettier-ignore
    back.innerHTML =
      green(view) +
      lie.water.map((l) => river(l, RIVER)).join('') +
      lie.shops.map((s, i) => steps(lie?.corners[i] ?? [0, 0], s.at, lie?.lines ?? [])).join('') + // prettier-ignore
      lanes(
        lie.lines,
        lie.corners,
        lie.r,
        lie.lamps.filter((p) => !lie?.piers.includes(p)),
      ) +
      lie.piers.map((p) => pier(...p)).join('') +
      lie.bridges.map(bridge).join('') +
      cart(...wagon)
    label()
    draw()
  }

  // ── Lewis on his way ──
  /** The lane he is on just now, from the corner that he left, and how far along it. `to`: where he is going by himself. */
  let walk: { lane: number; from: number; t: number; to: 0 | 1 | null } | null = null
  let stride = 0
  let phi = 0.35
  /** How far into its joy a finished map is. */
  let glow = rules.isDone(now) ? 1 : 0
  let wobble = { corner: -1, t: 0 }
  let tip = 0
  const from = (lane: number, corner: number): readonly Spot[] => {
    const line = lie?.lines[lane] ?? []
    return rules.mapOf(now).lanes[lane]?.from === corner ? line : [...line].reverse()
  }
  const spot = (): Spot | null => {
    if (walk) return along(from(walk.lane, walk.from), walk.t)
    const at = rules.where(now)
    return at === null ? null : (lie?.corners[at] ?? null)
  }

  const put = redrawn()
  function draw(): void {
    if (!view || !lie) return
    const map = rules.mapOf(now)
    const at = rules.where(now)
    const on = walk
    // while he is on a lane only as much of it is lit as he has walked
    const bay = (l: number): Spot | null => lie?.lamps.find((p, i) => i === l && !lie?.piers.includes(p)) ?? null // prettier-ignore
    const settled = now.way.filter((l) => l !== on?.lane)
    const part = (lane: number, corner: number, t: number): string => {
      const line = from(lane, corner)
      return litLane([...line.slice(0, Math.floor(t * (line.length - 1)) + 1), along(line, t)], t >= 0.5 ? bay(lane) : null) // prettier-ignore
    }
    put(lit, settled.map((l) => litLane(lie?.lines[l] ?? [], bay(l))).join('') + (on && on.t > 0.02 ? part(on.lane, on.from, on.t) : '')) // prettier-ignore
    const isLit = (l: number): boolean => on?.lane === l ? on.t >= 0.5 : now.way.includes(l) // prettier-ignore
    const been = rules.corners(now)
    const busy = on !== null
    const ahead = busy || rules.isDone(now) ? [] : rules.open(now).map((l) => rules.over(map, l, at ?? 0)) // prettier-ignore
    const beat = host.calm || played ? 0.5 : 0.5 + 0.5 * Math.sin(pulse * 4)
    put(
      rings,
      lie.corners
        .map(([x, y], i) => {
          const r = lie?.r ?? 24
          const on = ahead.includes(i) || (at === null && !busy)
          const shake = wobble.corner === i ? Math.sin(wobble.t * 30) * wobble.t * 5 : 0
          return (
            oval(x + shake, y, r - 7, r - 7, { fill: been.includes(i) ? '#ffe9ab' : '#ddd3c2', w: 0 }) + // prettier-ignore
            (on ? oval(x + shake, y, r - 1 + beat * 4, r - 1 + beat * 4, { ink: '#24504f', w: 10 }) + oval(x + shake, y, r - 1 + beat * 4, r - 1 + beat * 4, { ink: '#ffffff', w: 5.5 }) : '') // prettier-ignore
          )
        })
        .join('') +
        // what to do first: a small flame that goes along a lane
        (tip > 0 && !played && at !== null && !busy
          ? (() => {
              const lane = rules.open(now)[0] ?? 0
              const [x, y] = along(from(lane, at), 0.16 + 0.74 * ease(Math.min(1, tip)))
              return oval(x, y, 17, 17, { fill: 'rgba(255,240,170,.5)', w: 0 }) + oval(x, y, 9, 9, { fill: '#ffcf52', w: 4 }) // prettier-ignore
            })()
          : ''),
    )
    const things: [number, string][] = [
      ...lie.lamps.map(([x, y], i): [number, string] => [
        y,
        lamp(x, y, isLit(i), sheet.shape === 'wide' ? 0.8 : 0.92),
      ]),
      ...lie.cottages.map(({ at: [x, y], by, turned }): [number, string] => [y, cottage(x, y, glow > 0.3 || by.every(isLit), 1, turned)]), // prettier-ignore
      ...lie.plants.map(([x, y, tall]): [number, string] => [y, tall ? tree(x, y) : bush(x, y)]),
      ...(map.shops ?? []).map((id, i): [number, string] => {
        const s = lie?.shops[i]
        return s ? [s.at[1], shop(id, ...s.at, been.includes(i) || glow > 0.3, s.k)] : [0, '']
      }),
    ]
    put(stands, things.sort((a, b) => a[0] - b[0]).map(([, s]) => s).join('')) // prettier-ignore
    put(air, flies())
    beside()
    person()
  }
  /** Fireflies over a finished map. */
  const flies = (): string =>
    glow > 0 && lie && !rules.open(now).length
      ? lie.corners
          .flatMap(([x, y], i) =>
            [0, 1, 2].map((j) => {
              const a = pulse * (0.7 + j * 0.2) + i * 2 + j * 2.1
              const up = host.calm ? 1 : Math.min(1, glow * 1.5)
              return oval(x + Math.cos(a) * (34 + j * 9), y - 18 - up * (16 + j * 12) + Math.sin(a * 1.3) * 12, 4, 4, { fill: '#fff6a8', ink: 'rgba(255,240,140,.45)', w: 7 }) // prettier-ignore
            }),
          )
          .join('')
      : ''
  let pulse = 0
  /** Where he is seen: he catches up with the finger that leads him. */
  let seen: Spot | null = null
  function person(): void {
    const p = spot()
    lewis.show(p !== null)
    if (!p) return void (seen = null)
    seen = seen && walk?.to === null ? seen : p
    const hop = glow > 0 && glow < 1 && !host.calm ? Math.abs(Math.sin(glow * Math.PI * 3)) * 12 : 0
    lewis.step(walk && !host.calm ? stride % 1 : null)
    lewis.at(seen[0], seen[1] + 6 - hop, lie?.man ?? 1, phi)
  }
  function beside(): void {
    const { x, y, w, h } = count
    const all = rules.mapOf(now).lanes.length
    const many = `${String(now.way.length)} of ${String(all)}`
    const done = rules.isDone(now)
    const stuck = rules.isStuck(now) && !walk
    const waits = now.start === null
    const slim = w < 220
    // the count, the rule, and what there is to do where that isn't to walk on
    const does = waits ? ['Tap a circle for', 'Lewis to start'] : stuck ? ['No new lane here.', 'Go back a lane'] : [] // prettier-ignore
    const rows: [words: string, size: number, ink: string][] = [
      ...((slim ? [['Lamps lit:', 24, INK], [many, 36, INK]] : [[`Lamps lit: ${many}`, 32, INK]]) as [string, number, string][]), // prettier-ignore
      done ? ['Every lamp is lit!', slim ? 19 : 25, '#2f7a43'] : ['Each lane only once', slim ? 17 : 23, INK], // prettier-ignore
      ...(w > 400 && does.length ? [does.join(' ')] : does).map((t): [string, number, string] => [t, slim ? 18 : 23, '#a8431f']), // prettier-ignore
    ]
    const gap = slim ? 9 : 8
    const high = slim && !does.length ? 150 : h
    let foot = y + 4 + (high - rows.reduce((s, [, size]) => s + size + gap, -gap)) / 2
    put(
      side,
      card(x, y, w, high) +
        rows
          .map(([t, size, ink]) => {
            foot += size + gap
            return text(x + w / 2, foot - gap - size * 0.14, size, t, ink)
          })
          .join(''),
    )
  }

  // ── names ──
  const nameOf = (i: number): string => {
    const id = rules.mapOf(now).shops?.[i]
    return id ? { light: 'The Lighthouse', glass: 'Stained Glass', roads: 'Road Crew', kites: 'The Kite Shop', tent: 'The Surveyor’s Tent', ramp: 'The Skate Ramp' }[id] ?? '' : `Circle ${String(i + 1)}` // prettier-ignore
  }
  const tells = (): string => {
    const at = rules.where(now)
    const lit = `Lamps lit: ${String(now.way.length)} of ${String(rules.mapOf(now).lanes.length)}.`
    if (at === null) return `${lit} Pick a circle to start from.`
    const to = rules.open(now).map((l) => nameOf(rules.over(rules.mapOf(now), l, at) ?? 0))
    return `Lewis is at ${nameOf(at)}. ${lit} ${to.length ? `Lanes go to ${to.join(', ')}.` : rules.isDone(now) ? '' : 'There is no new lane here. Go back a lane.'}`.trim() // prettier-ignore
  }
  const keys = Array.from({ length: MOST }, (_, i) => stage.key('', () => tapped(i)))
  function label(): void {
    const at = rules.where(now)
    const map = rules.mapOf(now)
    keys.forEach((k, i) => {
      const c = lie?.corners[i]
      k.node.hidden = !c
      k.on(!!c && !rules.isDone(now))
      if (!c) return
      k.at(c[0] - 26, c[1] - 26, 52, 52)
      const many = at === null ? 0 : rules.open(now).filter((l) => rules.over(map, l, at) === i).length // prettier-ignore
      k.name(`${nameOf(i)}${at === i ? ', Lewis is here' : many ? `, ${many > 1 ? `${String(many)} lanes` : 'a lane'} from here` : ''}`) // prettier-ignore
      k.pressed(at === i)
    })
    const done = rules.isDone(now)
    more.show(done && !stage.reacting())
    undo.show(!done && now.way.length > 0)
    lift.show(!done && !now.way.length && rules.canBack(now))
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  /** He is going to walk, or has walked, a lane: it counts at once (TG-26). `t`: how far along it he is already. */
  function take(lane: number, t: number): void {
    const at = rules.where(now) ?? 0
    now = rules.go(now, lane)
    walk = host.calm || t >= 1 ? null : { lane, from: at, t, to: 1 }
    played = true
    host.begun()
    keep()
    host.play('hop')
    if (rules.isDone(now)) finish()
    else {
      if (rules.isStuck(now)) lewis.mood('sigh')
      else lewis.mood('calm')
      stage.say(tells())
    }
    label()
    draw()
    stage.wake()
  }
  function goBack(): void {
    if (!rules.canBack(now)) return
    const lane = now.way.at(-1)
    now = rules.back(now)
    const at = rules.where(now)
    walk = lane === undefined || at === null || host.calm ? null : { lane, from: at, t: walk?.lane === lane ? walk.t : 1, to: 0 } // prettier-ignore
    played = true
    host.begun()
    keep()
    host.play('patter')
    lewis.mood('calm')
    stage.say(tells())
    label()
    draw()
    stage.wake()
  }
  /** A tap on a corner: he sets out from it, goes there by a lane, or back to it. */
  function tapped(i: number, lane?: number): void {
    if (rules.isDone(now)) return
    // he is where the last tap sent him at once, and goes on from there
    walk = null
    const at = rules.where(now)
    if (at === null) {
      now = rules.setOut(now, i)
      played = true
      host.begun()
      keep()
      host.play('hop')
      stage.say(tells())
      label()
      draw()
      return
    }
    const map = rules.mapOf(now)
    const on = lane ?? rules.open(now).find((l) => rules.over(map, l, at) === i)
    if (on !== undefined && rules.open(now).includes(on)) return take(on, 0)
    const last = now.way.at(-1)
    if (last !== undefined && rules.over(map, last, at) === i) return goBack()
    wobble = { corner: i, t: host.calm ? 0 : 1 }
    host.play('tick')
    stage.say(i === at ? tells() : `No new lane goes from here to ${nameOf(i)}.`)
    draw()
    stage.wake()
  }
  /** CO-105: all the lamps burn, and the cottages put their lights on. */
  function finish(): void {
    lewis.mood('glad', true)
    stage.say('Every lamp is lit, and no lane was walked twice. The windows light up.')
    stage.react(
      [
        { at: 0.5, for: 1.5, show: (t) => (glow = Math.max(0.001, t)), sound: () => host.play('shine') }, // prettier-ignore
        { at: 0.8, sound: () => host.play('star') },
      ],
      () => {
        walk = null
        glow = 1
        label()
        draw()
      },
    )
  }

  // ── by hand ──
  /** What a finger does: nothing yet, or leads him along. */
  let grip: { start: Point; leads: boolean } | null = null
  const cornerAt = (p: Point, more: number): number => {
    let [best, least] = [-1, more * dp()]
    lie?.corners.forEach(([x, y], i) => {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < least) [best, least] = [i, d]
    })
    return best
  }
  const laneAt = (p: Point, of: readonly number[]): number | undefined => {
    let [best, least]: [number | undefined, number] = [undefined, LANE * dp()]
    for (const l of of) {
      const d = Math.min(nearest(lie?.lines[l] ?? [], p.x, p.y).d, Math.hypot(p.x - (lie?.lamps[l]?.[0] ?? 0), p.y - (lie?.lamps[l]?.[1] ?? 0) + 30)) // prettier-ignore
      if (d < least) [best, least] = [l, d]
    }
    return best
  }
  /** The finger leads him: on along the lane that it is over, or back by the one he came. */
  function lead(p: Point): void {
    const at = rules.where(now)
    if (at === null || rules.isDone(now)) return
    const here = walk?.from ?? at
    const last = now.way.at(-1)
    let best: { lane: number; d: number; t: number; back: boolean } | null = null
    for (const lane of [...rules.open(now), ...(last === undefined ? [] : [last])]) {
      const { d, t } = nearest(from(lane, here), p.x, p.y)
      const back = lane === last
      if (t < (back ? 0.2 : 0.015)) continue
      // he keeps to the lane he is on till the finger is clearly nearer to another
      const far = d - (lane === walk?.lane ? 12 * dp() : 0)
      if (!best || far < best.d - 0.5) best = { lane, d: far, t, back }
    }
    if (!best) {
      if (walk) walk.t = 0
      return
    }
    if (best.back) {
      // back the way he came: that lane is his to walk again, from its other end
      now = rules.back(now)
      walk = { lane: best.lane, from: rules.where(now) ?? 0, t: 1 - best.t, to: null }
      label()
    } else walk = { lane: best.lane, from: here, t: best.t, to: null }
    if (walk.t > 0.93) take(walk.lane, 1)
    else if (!played) {
      played = true
      host.begun()
    }
  }
  stage.finger({
    atOnce: true,
    down(p) {
      grip = null
      if (more.hit(p) || undo.hit(p) || lift.hit(p)) return
      if (rules.isDone(now)) return
      const me = spot()
      const mine = !!me && (Math.hypot(p.x - me[0], p.y - me[1]) < BODY * dp() || (Math.abs(p.x - me[0]) < 30 * dp() && p.y < me[1] && p.y > me[1] - 90)) // prettier-ignore
      // a lane that goes from here takes the finger too, and so does where he could start
      const leads = mine || laneAt(p, rules.open(now)) !== undefined
      grip = { start: p, leads }
    },
    move(p, start) {
      if (!grip) return
      if (rules.where(now) === null) {
        const c = cornerAt(start, CORNER)
        if (c < 0 || Math.hypot(p.x - start.x, p.y - start.y) < 6 * dp()) return
        tapped(c)
        grip.leads = true
      }
      // the first hair's breadth is no lead: a tap can have that much in it
      if (!grip.leads || (!walk && Math.hypot(p.x - start.x, p.y - start.y) < 4 * dp())) return
      if (walk?.to !== null && walk) walk = null
      lead(p)
      draw()
    },
    up(p, far) {
      const g = grip
      grip = null
      if (!g) return
      if (walk && walk.to === null) {
        // let go past the middle he goes on to its end, before it he comes back; a flick is as good as the way there
        if (far && walk.t < 0.5) lead(p)
        if (!walk) return void draw()
        const { lane, t } = walk
        if (t >= 0.5) return take(lane, t)
        walk.to = 0
        keep()
        label()
        stage.say(tells())
        return stage.wake()
      }
      if (far && g.leads) {
        // no movement was told in between
        lead(p)
        const on = walk as { lane: number; t: number; to: 0 | 1 | null } | null
        if (on?.to === null) {
          if (on.t >= 0.5) take(on.lane, on.t)
          else {
            on.to = 0
            keep()
            label()
          }
        }
        return stage.wake()
      }
      if (far) return void draw()
      const c = cornerAt(p, CORNER)
      if (c >= 0) return tapped(c)
      // a shop is its circle's
      const door = lie?.shops.findIndex(({ box: q }) => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) ?? -1 // prettier-ignore
      const at = rules.where(now)
      const lane = laneAt(p, [...rules.open(now), ...now.way.slice(-1)])
      if (lane !== undefined && at !== null) return tapped(rules.over(rules.mapOf(now), lane, at) ?? 0, now.way.at(-1) === lane ? undefined : lane) // prettier-ignore
      if (door >= 0) return tapped(door)
      host.play('tick')
    },
    cancel() {
      grip = null
      const before = rules.read(saved)
      if (before) now = before
      walk = null
      label()
      draw()
    },
  })

  if (rules.isDone(now)) {
    host.begun()
    lewis.mood('glad')
  } else if (rules.isStuck(now)) lewis.mood('sigh')
  stage.frame((dt) => {
    pulse += dt
    wobble.t = Math.max(0, wobble.t - dt * 2.4)
    if (!played) tip = tip > 1.5 ? -0.25 : tip + dt * 0.9
    if (walk) {
      const line = from(walk.lane, walk.from)
      const [a, b] = [along(line, walk.t), along(line, walk.t + 0.03)]
      if (walk.to !== null) {
        const long = Math.max(140, line.length * Math.hypot((line[1]?.[0] ?? 0) - (line[0]?.[0] ?? 0), (line[1]?.[1] ?? 0) - (line[0]?.[1] ?? 0))) // prettier-ignore
        walk.t += ((walk.to ? 1 : -1) * dt) / (PACE * Math.sqrt(long / 200))
      }
      stride += dt * 2.2
      const way = walk.to === 0 ? -1 : 1
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.1) phi = Math.atan2((b[0] - a[0]) * way, (b[1] - a[1]) * way) // prettier-ignore
      if (walk.to !== null && (walk.t >= 1 || walk.t <= 0)) {
        walk = null
        phi = 0.35
      }
    }
    const p = spot()
    if (p && seen && walk?.to === null)
      seen = [near(seen[0], p[0], dt, 26), near(seen[1], p[1], dt, 26)]
    draw()
    const going = walk !== null || wobble.t > 0 || stage.reacting()
    return going || (!host.calm && (!played || glow > 0))
  })
  return stage.game({
    rest() {
      stage.hurry()
      walk = null
      label()
      draw()
    },
  })
}
