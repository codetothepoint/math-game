// The pig pens up close (specs/games/w04-fairgrounds.md FF-301 to FF-305): the show ring, its pigs, and three ropes whose posts slide
// along the rail.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { oval } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { makeStage, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './pens.ts'
import { behind, COLORS, pig, post, ring, rope, type Spot, thought } from './pieces.ts'

/** How near a post, or a rope, a finger may be to take hold of it, in dp. */
const POST = 46
const ROPE = 24
/** How far one press of a key slides a post, in the ring's measure. */
const STEP = 3
const ENDS = [0, 1] as const
/** Which of a rope's ends it is, for a screen reader. */
const endName = (rope: number, end: 0 | 1): string => `${COLORS[rope]?.[2] ?? ''} rope’s ${end ? 'second' : 'first'} post` // prettier-ignore

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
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
      const k = Math.min((w - 112 - 204 - 2 * edge) / 100, (h - 62 - 2 * edge) / 56)
      const spare = w - 112 - 204 - 2 * edge - 100 * k
      at = { x: 112 + edge + spare / 2, y: 58 + edge + (h - 62 - 2 * edge - 56 * k) / 2, k }
      count = { x: w - 200, y: 64, w: 200, h: 92 }
      sign.at(w - 188, h - 80, 188, 74)
      hisako.at(54, h - 12, 2.1, 0.5)
    } else if (shape === 'roomy') {
      const k = Math.min((w - 2 * edge) / 100, (h - 250) / 56)
      at = { x: (w - 100 * k) / 2, y: edge + 22, k }
      const y = at.y + 56 * k + edge + 14
      const mid = (y + h) / 2
      count = { x: 170, y: mid - 46, w: 290, h: 92 }
      sign.at(w - 290, mid - 46, 280, 92)
      hisako.at(90, h - 10, Math.min(2, (h - y) / 86), 0.5)
    } else {
      const k = Math.min((w - 2 * edge) / 56, (h - 240) / 100)
      at = { x: (w - 56 * k) / 2, y: edge + 6, k }
      const y = at.y + 100 * k + edge + 16
      const high = Math.min(92, (h - y - 26) / 2)
      const mid = (y + h) / 2
      count = { x: 200, y: mid - high - 7, w: w - 212, h: high }
      sign.at(200, mid + 8, w - 212, high)
      hisako.at(98, h - 12, Math.min(2.2, (h - y) / 86), 0.5)
    }
    const { x, y, k } = at
    const [rw, rh] = upright() ? [56 * k, 100 * k] : [100 * k, 56 * k]
    const outline = Array.from({ length: 84 }, (_, i) => spot(rules.rail((i / 84) * rules.ROUND)))
    const tracks = [[14, 24], [30, 30], [52, 35], [70, 24], [86, 28], [44, 7], [60, 50], [24, 47]].map(([a = 0, b = 0]) => spot([a, b])) // prettier-ignore
    const bales: [number, number, number][] = [
      [x + 8, y - 4, 1.05],
      [x + rw - 26, y + rh - 4, 1.1],
      [x + rw - 4, y + 34, 0.95],
      [x + 2, y + rh - 26, 0.95],
    ]
    back.innerHTML = behind(view, shape === 'wide' ? 26 : null) + ring(outline, bales, tracks)
    label()
    draw()
  }

  // ── the drawing ──
  let held: { rope: number; end: 0 | 1 | null; dx: number; dy: number } | null = null
  let picked: { rope: number; end: 0 | 1 } | null = null
  /** How far into the dance they are, and how far the first post slides to show how. */
  let dance = done ? 1 : 0
  let nudge = 0
  let hopped = { pig: -1, t: 0 }
  const shownRopes = (): readonly rules.Rope[] =>
    nudge ? now.ropes.map((r, i): rules.Rope => (i === 2 ? [r[0], r[1] + nudge] : r)) : now.ropes
  const put = redrawn()
  function draw(t = 0): void {
    if (!view) return
    const states = rules.statesOf(now)
    const size = (at.k * 11) / 62
    const order = rules.pigsOf(now).map((p, i) => ({ i, p: spot(p) })).sort((a, b) => a.p[1] - b.p[1]) // prettier-ignore
    const flat: string[] = []
    const up: string[] = []
    const clouds: string[] = []
    for (const { i, p } of order) {
      const mood = states[i] ?? 'shared'
      const moves = dance > 0 && dance < 1 && !host.calm
      const beat = moves ? dance * 5 + i * 0.37 : 0
      const jump = moves ? Math.abs(Math.sin(beat * Math.PI)) * 24 * size : hopped.pig === i ? Math.sin(hopped.t * Math.PI) * 16 * size : 0 // prettier-ignore
      const way = (i % 2 ? -1 : 1) * (moves && Math.floor(beat) % 2 ? -1 : 1)
      const lean = moves ? Math.sin(beat * Math.PI * 2) * 7 : 0
      const y = p[1] + 13 * size
      const all =
        oval(p[0], y, 30 * size, 9 * size, { fill: 'rgba(110,70,25,.28)', w: 0 }) +
        `<g transform="translate(${n(p[0])} ${n(y - jump)}) rotate(${n(lean)}) scale(${n(way * size * 100)}e-2 ${n(size * (mood === 'under' ? 0.62 : 1) * 100)}e-2)">${pig(i, mood, moves ? t * 0.6 + i * 0.2 : i * 0.2)}</g>` // prettier-ignore
      ;(mood === 'under' ? flat : up).push(all)
      if (!(done && dance > 0.1)) {
        const s = Math.max(0.9 * size, 0.82 * dp())
        clouds.push(`<g transform="translate(${n(p[0] + way * 20 * size)} ${n(y - (mood === 'under' ? 40 : 60) * size - 10 * s)}) scale(${n(s * 100)}e-2)">${thought(mood)}</g>`) // prettier-ignore
      }
    }
    put(under, flat.join(''))
    put(herd, up.join(''))
    put(thoughts, clouds.join(''))
    const lines = shownRopes().map(([a, b]) => [spot(rules.rail(a)), spot(rules.rail(b))] as const)
    put(ropes, lines.map(([a, b], i) => rope(a, b, i)).join(''))
    put(
      posts,
      shownRopes()
        .flatMap((r, i) =>
          ENDS.map((e) => {
            const [x, y] = spot(rules.rail(r[e]))
            const [u, v] = spot(rules.rail(r[e] + 0.5))
            const mine = (held?.rope === i && (held.end === e || held.end === null)) || (picked?.rope === i && picked.end === e) // prettier-ignore
            return `<g transform="translate(${n(x)} ${n(y)})">${post(i, (Math.atan2(v - y, u - x) * 180) / Math.PI, mine)}</g>` // prettier-ignore
          }),
        )
        .join(''),
    )
    const { x, y, w, h } = count
    const many = `${String(rules.alone(now))} of ${String(states.length)}`
    put(
      side,
      card(x, y, w, h) +
        (w < 240
          ? text(x + w / 2, y + h * 0.44, 27, 'Pigs alone:') +
            text(x + w / 2, y + h * 0.82, 34, many)
          : text(x + w / 2, y + h * 0.62, 34, `Pigs alone: ${many}`)),
    )
  }

  // ── names ──
  const list = (of: rules.State): string => rules.statesOf(now).flatMap((s, i) => (s === of ? [String(i + 1)] : [])).join(', ') // prettier-ignore
  const tells = (): string => {
    const [shared, flat] = [list('shared'), list('under')]
    return `Pigs alone: ${String(rules.alone(now))} of ${String(rules.pigsOf(now).length)}.${shared ? ` Not alone: pigs ${shared}.` : ''}${flat ? ` Under a rope: pigs ${flat}.` : ''}` // prettier-ignore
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
      [onward, 9],
      [backward, -9],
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
  function nudged(by: number): void {
    if (!picked || done) return
    const before = now
    const { rope, end } = picked
    now = rules.slide(now, rope, end, (now.ropes[rope]?.[end] ?? 0) + by)
    settle(before)
  }
  /** FF-303: every pig is alone, and they dance. */
  function finish(): void {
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
      if (sign.hit(p) || done) return
      before = now
      held = grab(p)
      nudge = 0
      if (held) host.play('lift')
      draw()
    },
    move,
    up(p, far) {
      if (far) move(p)
      const h = held
      held = null
      if (done) return
      if (h && far) {
        picked = null
        return settle(before)
      }
      now = before
      if (h && h.end !== null && !(picked && (picked.rope !== h.rope || picked.end !== h.end))) return pick(h.rope, h.end) // prettier-ignore
      if (picked) {
        const { rope, end } = picked
        picked = null
        now = rules.slide(now, rope, end, rules.nearest(unspot(p)))
        return settle(before)
      }
      const q = unspot(p)
      const near = rules.pigsOf(now).findIndex(([x, y]) => Math.hypot(x - q[0], y - q[1]) < 7)
      if (near >= 0) hopped = { pig: near, t: host.calm ? 0 : 1 }
      host.play(near >= 0 ? 'squeak' : 'tick')
      draw()
    },
    cancel() {
      if (held) now = before
      held = null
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
    nudge = shows && u < 1.6 ? (1 - Math.cos((u / 1.6) * Math.PI * 2)) * 7 : 0
    draw(t)
    return shows || held !== null || hopped.t > 0 || stage.reacting()
  })
  return stage.game({
    rest() {
      stage.hurry()
      picked = null
      label()
    },
  })
}
