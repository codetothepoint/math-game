// The pig pens up close (specs/games/w04-fairgrounds.md FF-301 to FF-305): the show ring, its pigs, and three ropes whose posts slide
// along the rail.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { oval } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { makeStage, near, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './pens.ts'
import { ARROW, behind, COLORS, flat, pig, post, ring, rope, type Spot, thought } from './pieces.ts'

/** How near a post, or a rope, a finger may be to take hold of it, in dp. */
const POST = 46
const ROPE = 24
/** How far one press of a key, or a tap on an arrow, slides a post, in the ring's measure. */
const STEP = 3
/** A tap this soon after one on an arrow, and as near to it (in dp), is on that arrow again, though the post has come under the finger. */
const AGAIN = 1200
const SAME = 20
/** How far from a post's middle its arrows begin. */
const DISC = 25
const ENDS = [0, 1] as const
/** Which of a rope's ends it is, for a screen reader. */
const endName = (rope: number, end: 0 | 1): string => `${COLORS[rope]?.[2] ?? ''} rope’s ${end ? 'second' : 'first'} post` // prettier-ignore

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.waiting()
  let played = was !== null
  /** A ring that is done stays so until the next one is asked for; one whose post is still in hand isn't yet. */
  let done = rules.isDone(now)
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  /** The ring's corner, and its units to one of the drawing's. */
  let at = { x: 0, y: 0, k: 6 }
  let count = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Pig pens',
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
  const under = stage.group()
  const ropes = stage.group()
  const herd = stage.group()
  const posts = stage.group()
  const thoughts = stage.group()
  const side = stage.group()
  const hisako = makeOnlooker(stage, host, CAST.hisako)
  const sign = makeSign(
    stage,
    'More pigs',
    'More pigs',
    () => {
      held = null
      down = false
      now = rules.next(now)
      done = false
      dance = 0
      keep()
      host.play('patter')
      hisako.mood('calm')
      lay()
      stage.say(`Another ring. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const dp = (): number => stage.view().dp
  const upright = (): boolean => sheet.shape === 'tall'
  const spot = ([x, y]: rules.P2): Spot =>
    upright()
      ? [at.x + (rules.RING.h - y) * at.k, at.y + x * at.k]
      : [at.x + x * at.k, at.y + y * at.k]
  const unspot = (p: Point): rules.P2 =>
    upright()
      ? [(p.y - at.y) / at.k, rules.RING.h - (p.x - at.x) / at.k]
      : [(p.x - at.x) / at.k, (p.y - at.y) / at.k]

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const edge = 30
    if (shape === 'wide') {
      const k = Math.min((w - 122 - 196 - 2 * edge) / 100, (h - 62 - 2 * edge) / 56)
      const spare = w - 122 - 196 - 2 * edge - 100 * k
      at = { x: 122 + edge + spare / 2, y: 58 + edge + (h - 62 - 2 * edge - 56 * k) / 2, k }
      count = { x: w - 186, y: 64, w: 186, h: 126 }
      sign.at(w - 186, h - 80, 186, 74)
      hisako.at(44, h - 12, 1.6, 0.5)
    } else if (shape === 'roomy') {
      const k = Math.min((w - 2 * edge) / 100, (h - 250) / 56)
      at = { x: (w - 100 * k) / 2, y: edge + 22, k }
      const y = at.y + 56 * k + edge + 14
      const mid = (y + h) / 2
      const left = at.x - edge + 10
      count = { x: left + 168, y: mid - 50, w: 330, h: 100 }
      sign.at(Math.min(left + 516, w - 244), mid - 46, 240, 92)
      hisako.at(left + 62, h - 10, Math.min(2, (h - y) / 86), 0.5)
    } else {
      const k = Math.min((w - 2 * edge) / 56, (h - 256) / 100)
      at = { x: (w - 56 * k) / 2, y: edge + 6, k }
      const y = at.y + 100 * k + edge + 16
      const high = Math.min(98, (h - y - 26) / 2)
      const mid = (y + h) / 2
      count = { x: 200, y: mid - high - 7, w: w - 212, h: high }
      sign.at(200, mid + 8, w - 212, high)
      hisako.at(98, h - 12, Math.min(2.2, (h - y) / 86), 0.5)
    }
    const { x, y, k } = at
    const [rw, rh] = upright() ? [56 * k, 100 * k] : [100 * k, 56 * k]
    const outline = Array.from({ length: 84 }, (_, i) => spot(rules.rail((i / 84) * rules.ROUND)))
    const tracks = [[14, 24], [30, 30], [52, 35], [70, 24], [86, 28], [44, 7], [60, 50], [24, 47]].map(([a = 0, b = 0]) => spot([a, b])) // prettier-ignore
    // the corners that the rail's round ends leave free: a bale in each, clear of the rail
    const round = rules.RING.h * k * 0.5
    const big = shape === 'wide' ? 0.8 : 1
    const c = Math.max(-4, round - 34 * big - (round + 28) / Math.SQRT2)
    const bales: [number, number, number][] = [
      [x + c, y + c, big],
      [x + rw - c, y + c, big],
      [x + c, y + rh - c, big],
      [x + rw - c, y + rh - c, big],
    ]
    back.innerHTML = behind(view, shape === 'wide' ? 26 : null) + ring(outline, bales, tracks)
    seen = rules.aside(now)
    label()
    draw()
  }

  // ── the drawing ──
  let held: { rope: number; end: 0 | 1 | null; dx: number; dy: number } | null = null
  /** A finger is on this ring, and it isn't done. One that came down on the sign isn't: the ring it asked for stays when it comes up. */
  let down = false
  let picked: { rope: number; end: 0 | 1 } | null = null
  /** How far into the dance they are, and how far the first post slides to show how. */
  let dance = done ? 1 : 0
  let nudge = 0
  /** The post that does it: one with nothing in its way. */
  const show = rules.freest(now)
  /** Where each pig stands just now. */
  let seen: readonly rules.P2[] = rules.aside(now)
  let hopped = { pig: -1, t: 0 }
  /** A post that was sent somewhere slides there: how far it still has to go. */
  let glide = { rope: 0, end: 0 as 0 | 1, by: 0 }
  const shown = (): rules.Pens => {
    const { rope, end, by } = nudge ? { ...show, by: nudge } : glide
    return by ? rules.slide(now, rope, end, (now.ropes[rope]?.[end] ?? 0) + by) : now
  }
  interface Posted {
    readonly rope: number
    readonly end: 0 | 1
    readonly p: Spot
    /** Which way the rail runs there. */
    readonly turn: number
    /** Whether it has an arrow back, and one on. */
    readonly has: readonly [back: boolean, on: boolean]
    /** The middles of its arrows. */
    readonly arrows: readonly Spot[]
  }
  /** The posts, each with its arrows along the rail (FF-301). */
  function postsOf(ropesNow: readonly rules.Rope[]): Posted[] {
    const all = ropesNow.flatMap((r, rope) => ENDS.map((end) => ({ rope, end, d: r[end], p: spot(rules.rail(r[end])) }))) // prettier-ignore
    return all.map(({ rope, end, d, p }) => {
      const [u, v] = spot(rules.rail(d + 0.5))
      const turn = Math.atan2(v - p[1], u - p[0])
      // an arrow that would touch the next post, or its arrow, isn't there
      const free = (way: 1 | -1): boolean =>
        !all.some((q) => {
          const on = (((q.d - d) * way) % rules.ROUND + rules.ROUND) % rules.ROUND // prettier-ignore
          const far = Math.hypot(q.p[0] - p[0], q.p[1] - p[1])
          return (q.rope !== rope || q.end !== end) && on < rules.ROUND / 2 && far < 2 * ARROW + 4
        })
      const has = [free(-1), free(1)] as const
      const middle = (way: number): Spot => [p[0] + Math.cos(turn) * 40 * way, p[1] + Math.sin(turn) * 40 * way] // prettier-ignore
      return { rope, end, p, turn, has, arrows: [...(has[0] ? [middle(-1)] : []), ...(has[1] ? [middle(1)] : [])] } // prettier-ignore
    })
  }
  const put = redrawn()
  function draw(t = 0): void {
    if (!view) return
    const ropesNow = shown().ropes
    const states = rules.statesOf(shown())
    const size = (at.k * 10) / 62
    const order = seen.map((p, i) => ({ i, p: spot(p) })).sort((a, b) => a.p[1] - b.p[1]) // prettier-ignore
    const posted = postsOf(ropesNow)
    const low: string[] = []
    const up: string[] = []
    const clouds: string[] = []
    for (const { i, p } of order) {
      const mood = states[i] ?? 'shared'
      const moves = dance > 0 && dance < 1 && !host.calm
      const beat = moves ? dance * 5 + i * 0.37 : 0
      const jump = moves ? Math.abs(Math.sin(beat * Math.PI)) * 24 * size : hopped.pig === i ? Math.sin(hopped.t * Math.PI) * 16 * size : 0 // prettier-ignore
      const way = (i % 2 ? -1 : 1) * (moves && Math.floor(beat) % 2 ? -1 : 1)
      const lean = moves ? Math.sin(beat * Math.PI * 2) * 7 : 0
      const y = p[1] + (mood === 'under' ? 4 : 29) * size
      const all =
        mood === 'under'
          ? oval(p[0], y + 14 * size, 42 * size, 9 * size, { fill: 'rgba(110,70,25,.28)', w: 0 }) +
            `<g data-pig="${String(i)}" transform="translate(${n(p[0])} ${n(y)}) scale(${n(way * size * 100)}e-2 ${n(size * 100)}e-2)">${flat(i)}</g>` // prettier-ignore
          : oval(p[0], y, 30 * size, 9 * size, { fill: 'rgba(110,70,25,.28)', w: 0 }) +
            `<g data-pig="${String(i)}" transform="translate(${n(p[0])} ${n(y - jump)}) rotate(${n(lean)}) scale(${n(way * size * 100)}e-2 ${n(size * 100)}e-2)">${pig(i, mood, moves ? t * 0.6 + i * 0.2 : i * 0.2)}</g>` // prettier-ignore
      ;(mood === 'under' ? low : up).push(all)
      if (!(done && dance > 0.1)) {
        const s = Math.max(0.9 * size, 0.82 * dp())
        const top = y - (mood === 'under' ? 18 : 60) * size - 10 * s
        // over its head, or where no post and no arrow is in the way: over its back, lower down, or beside it
        const head = p[0] + way * 20 * size
        const tries: Spot[] = [
          [head, top],
          [p[0] - way * 14 * size, top],
          [p[0] - way * 24 * size, top + 14 * size],
          [p[0] + way * 65 * size, top + 26 * size],
          [p[0] - way * 54 * size, top + 26 * size],
          [p[0] + way * 62 * size, top + 46 * size],
          [p[0] - way * 60 * size, top + 46 * size],
        ]
        const clear = ([x, y]: Spot): number =>
          Math.min(
            ...posted.map((q) => Math.hypot(Math.max(0, Math.abs(q.p[0] - x) - 22 * s), Math.max(0, Math.abs(q.p[1] + 4 - y + 13 * s) - 16 * s)) - 31), // prettier-ignore
            ...posted.flatMap((q) => q.arrows.map((a) => Math.hypot(Math.max(0, Math.abs(a[0] - x) - 22 * s), Math.max(0, Math.abs(a[1] - y + 13 * s) - 16 * s)) - 17)), // prettier-ignore
          )
        const [cx, cy] = tries.find((c) => clear(c) >= 0) ?? tries.reduce((a, b) => (clear(b) > clear(a) ? b : a)) // prettier-ignore
        const over = mood === 'under' ? rules.nearestRope(shown(), i) : 0
        clouds.push(`<g data-thought="${mood}" transform="translate(${n(cx)} ${n(cy)}) scale(${n(s * 100)}e-2)">${thought(mood, over, Math.abs(cx - p[0]) > 40 * size ? Math.sign(p[0] - cx) : 0)}</g>`) // prettier-ignore
      }
    }
    put(under, low.join(''))
    put(herd, up.join(''))
    put(thoughts, clouds.join(''))
    const lines = ropesNow.map(([a, b]) => [spot(rules.rail(a)), spot(rules.rail(b))] as const)
    put(ropes, lines.map(([a, b], i) => rope(a, b, i)).join(''))
    put(
      posts,
      posted
        .map(({ rope, end, p, turn, has }) => {
          const mine = (held?.rope === rope && (held.end === end || held.end === null)) || (picked?.rope === rope && picked.end === end) // prettier-ignore
          // while one waits for the rail to be tapped only that one has arrows, and in a ring that is done none has
          const bare = done || (picked !== null && !mine)
          return `<g data-post="" transform="translate(${n(p[0])} ${n(p[1])})">${post(rope, (turn * 180) / Math.PI, mine, bare ? [false, false] : has)}</g>` // prettier-ignore
        })
        .join(''),
    )
    const { x, y, w, h } = count
    const many = `${String(rules.alone(now))} of ${String(states.length)}`
    put(
      side,
      card(x, y, w, h) +
        (w < 240
          ? text(x + w / 2, y + 45, 22, 'Alone in a pen:') + text(x + w / 2, y + 97, 40, many)
          : text(x + w / 2, y + h * 0.4, Math.min(30, w / 11), 'Alone in a pen:') +
            text(x + w / 2, y + h * 0.8, 36, many)),
    )
  }

  // ── names ──
  const list = (of: rules.State): string => rules.statesOf(now).flatMap((s, i) => (s === of ? [String(i + 1)] : [])).join(', ') // prettier-ignore
  const tells = (): string => {
    const [shared, flat] = [list('shared'), list('under')]
    return `Alone in a pen: ${String(rules.alone(now))} of ${String(rules.pigsOf(now).length)}.${shared ? ` Sharing: pigs ${shared}.` : ''}${flat ? ` Under a rope: pigs ${flat}.` : ''}` // prettier-ignore
  }
  const keys = now.ropes.map((_, i) => ENDS.map((e) => stage.key('', () => pick(i, e))))
  const onward = stage.key('Slide it on round the rail', () => nudged(STEP))
  const backward = stage.key('Slide it back round the rail', () => nudged(-STEP))
  function label(): void {
    now.ropes.forEach((r, i) => {
      ENDS.forEach((e) => {
        const k = keys[i]?.[e]
        const [x, y] = spot(rules.rail(r[e]))
        k?.at(x - 25, y - 25, 50, 50)
        k?.on(!done)
        k?.pressed(picked?.rope === i && picked.end === e)
        const part = Math.round((r[e] / rules.ROUND) * 60)
        k?.name(`The ${endName(i, e)}, ${String(part)} minutes round the rail`)
      })
    })
    for (const [k, far] of [
      [onward, 40 / at.k],
      [backward, -40 / at.k],
    ] as const) {
      k.node.hidden = !picked
      k.on(!!picked)
      if (!picked) continue
      const [x, y] = spot(rules.rail((now.ropes[picked.rope]?.[picked.end] ?? 0) + far))
      k.at(x - 25, y - 25, 50, 50)
    }
    sign.show(done && !stage.reacting())
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  /** A post was let go: what is so now counts. */
  function settle(before: rules.Pens): void {
    if (rules.write(before) !== rules.write(now)) {
      played = true
      host.begun()
    }
    keep()
    host.play('peg')
    if (rules.isDone(now)) finish()
    else stage.say(tells())
    label()
    draw()
    stage.wake()
  }
  function pick(rope: number, end: 0 | 1): void {
    const same = picked?.rope === rope && picked.end === end
    picked = same ? null : { rope, end }
    nudge = 0
    played = true
    host.play('tick')
    if (picked) stage.say(`The ${endName(rope, end)}. Slide it on or back, or tap the rail.`)
    label()
    draw()
  }
  /** Sends a post to a place on the rail: it slides there. */
  function send(rope: number, end: 0 | 1, to: number): void {
    const before = now
    const from = now.ropes[rope]?.[end] ?? 0
    now = rules.slide(now, rope, end, to)
    const by = from - (now.ropes[rope]?.[end] ?? 0)
    // the short way round
    glide = { rope, end, by: host.calm ? 0 : by - Math.round(by / rules.ROUND) * rules.ROUND }
    settle(before)
  }
  function step(rope: number, end: 0 | 1, by: number): void {
    send(rope, end, (now.ropes[rope]?.[end] ?? 0) + by)
  }
  function nudged(by: number): void {
    if (picked && !done) step(picked.rope, picked.end, by)
  }
  /** FF-303: every pig is alone, and they dance. */
  function finish(): void {
    held = null
    down = false
    done = true
    picked = null
    hisako.mood('glad', true)
    stage.say('Every pig has a pen to itself. They dance.')
    stage.react(
      [
        {
          at: 0.1,
          for: 2.6,
          show(t) {
            dance = Math.max(0.001, t)
          },
          sound: () => host.play('dance'),
        },
        { at: 0.5, sound: () => host.play('star') },
      ],
      () => {
        dance = 1
        label()
        draw()
      },
    )
  }

  // ── by hand ──
  let before = now
  /** What a finger takes hold of: the nearest post, or else the rope it is on. */
  function grab(p: Point): NonNullable<typeof held> | null {
    let best: NonNullable<typeof held> | null = null
    let least = POST * dp()
    now.ropes.forEach((r, rope) => {
      ENDS.forEach((end) => {
        const [x, y] = spot(rules.rail(r[end]))
        const d = Math.hypot(p.x - x, p.y - y)
        if (d < least) [best, least] = [{ rope, end, dx: p.x - x, dy: p.y - y }, d]
      })
    })
    if (best) return best
    const q = unspot(p)
    least = (ROPE * dp()) / at.k
    const [x, y] = rules.rail(rules.nearest(q))
    const inside = Math.hypot(q[0] - 50, q[1] - 28) < Math.hypot(x - 50, y - 28)
    if (inside)
      now.ropes.forEach((r, rope) => {
        const d = Math.abs(rules.off(r, q))
        if (d < least) [best, least] = [{ rope, end: null, dx: 0, dy: 0 }, d]
      })
    return best
  }
  /** What a tap is on: a post, or one of its arrows, which counts for more than is drawn of it where nothing else is meant there. */
  function onPost(p: Point): { rope: number; end: 0 | 1; way: 1 | -1 | 0 } | null {
    let best: ReturnType<typeof onPost> = null
    let least = Infinity
    for (const { rope, end, p: at, turn, has } of postsOf(now.ropes)) {
      const mine = picked?.rope === rope && picked.end === end
      const [x, y] = [p.x - at[0], p.y - at[1]]
      const [u, v] = [x * Math.cos(turn) + y * Math.sin(turn), y * Math.cos(turn) - x * Math.sin(turn)] // prettier-ignore
      const d = Math.hypot(u, v)
      if (d >= least || Math.abs(v) > Math.max(DISC, 24 * dp())) continue
      const way = Math.abs(u) <= DISC ? 0 : u > 0 ? 1 : -1
      // once a post is picked the rail is there to be tapped, right up to its arrows
      if (way && (Math.abs(u) > (picked ? ARROW + 3 : DISC + 40 * dp()) || !has[way > 0 ? 1 : 0] || (picked && !mine))) continue // prettier-ignore
      ;[best, least] = [{ rope, end, way }, d]
    }
    return best
  }
  /** The arrow that was tapped last, where, and when. */
  let last: { rope: number; end: 0 | 1; way: 1 | -1; p: Point; t: number } | null = null
  function press(rope: number, end: 0 | 1, way: 1 | -1, p: Point): void {
    last = { rope, end, way, p, t: performance.now() }
    step(rope, end, way * STEP)
  }
  /** A tap: again on the arrow it was just on, on an arrow, on a post, or on the rail for the one that is picked. */
  function tapped(p: Point, near: NonNullable<typeof held> | null): void {
    const was = last
    last = null
    if (
      was &&
      performance.now() - was.t < AGAIN &&
      Math.hypot(p.x - was.p.x, p.y - was.p.y) < SAME * dp()
    ) {
      // prettier-ignore
      const it = postsOf(now.ropes).find((q) => q.rope === was.rope && q.end === was.end)
      if (it?.has[was.way > 0 ? 1 : 0]) return press(was.rope, was.end, was.way, was.p)
      last = was
      host.play('tick')
      return
    }
    const on = onPost(p)
    if (on?.way) return press(on.rope, on.end, on.way, p)
    if (on) return pick(on.rope, on.end)
    if (picked) {
      const { rope, end } = picked
      picked = null
      return send(rope, end, rules.nearest(unspot(p)))
    }
    if (near && near.end !== null) return pick(near.rope, near.end)
    const q = unspot(p)
    const found = seen.findIndex(([x, y]) => Math.hypot(x - q[0], y - q[1]) < 7)
    if (found >= 0) hopped = { pig: found, t: host.calm ? 0 : 1 }
    host.play(found >= 0 ? 'squeak' : 'tick')
    draw()
  }
  function move(p: Point): void {
    if (!held) return
    const was = rules.alone(now)
    const to = unspot({ x: p.x - held.dx, y: p.y - held.dy })
    now = held.end === null ? rules.carry(now, held.rope, to) : rules.slide(now, held.rope, held.end, rules.nearest(to)) // prettier-ignore
    if (rules.alone(now) > was) host.play('pop')
    draw()
  }
  stage.finger({
    atOnce: true,
    down(p) {
      down = false
      if (sign.hit(p) || done) return
      down = true
      before = now
      held = grab(p)
      nudge = 0
      if (held) host.play('lift')
      draw()
    },
    move(p) {
      glide.by = 0
      move(p)
    },
    up(p, far) {
      if (far) move(p)
      const h = held
      held = null
      if (!down) return
      down = false
      if (h && far) {
        picked = last = null
        glide.by = 0
        return settle(before)
      }
      now = before
      tapped(p, h)
    },
    cancel() {
      if (held) now = before
      held = null
      down = false
      draw()
    },
  })

  if (done) {
    host.begun()
    hisako.mood('glad')
  }
  label()
  stage.frame((dt, t) => {
    hopped.t = Math.max(0, hopped.t - dt * 2.4)
    const shows = !played && !held && !picked && !host.calm
    const u = t % 3
    nudge = shows && u < 1.6 ? (1 - Math.cos((u / 1.6) * Math.PI * 2)) * (rules.NUDGE / 2) : 0
    glide.by = Math.abs(glide.by) < 0.06 ? 0 : near(glide.by, 0, dt, 11)
    // a pig steps aside, or back again
    let steps = false
    seen = rules.aside(shown()).map(([x, y], i): rules.P2 => {
      const [u, v] = seen[i] ?? [x, y]
      if (host.calm || Math.hypot(x - u, y - v) < 0.02) return [x, y]
      steps = true
      return [near(u, x, dt, 14), near(v, y, dt, 14)]
    })
    draw(t)
    return steps || shows || glide.by !== 0 || held !== null || hopped.t > 0 || stage.reacting()
  })
  return stage.game({
    rest() {
      stage.hurry()
      picked = null
      label()
    },
  })
}
