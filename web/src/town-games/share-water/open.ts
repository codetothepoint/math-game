// Share the water up close (specs/games/w09-growth.md GG-901 to GG-907): a hillside of gates, and the gardens at its foot.
import type { StallGame } from '../../stalls/types.ts'
import { redrawn } from '../fair.ts'
import { makeSign } from '../signs.ts'
import { type Key, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { ALL, type To, type Way } from './hills.ts'
import { type At, type Lie, lieOf, runnel, sheetFor } from './lay.ts'
import { bee, card, flowers, garden, gate, groove, hillside, RUNS, stream, tank } from './pieces.ts'
import * as rules from './water.ts'

/** How near to a gate a finger may be, and how far it goes to lean one over, in the drawing's units. */
const [NEAR, LEAN] = [36, 13]
/** Seconds from the last gate's turn until the water is down and the bees come. */
const DOWN = 1.3
/** And for how long those fly about. */
const FLY = 14
const LEANS: Readonly<Record<Way, number>> = { l: -1, s: 0, r: 1 }
const SAYS: Readonly<Record<Way, string>> = { l: 'all to the left', s: 'shares', r: 'all to the right' } // prettier-ignore

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet = { w: 844, h: 390 }
  let lie: Lie = lieOf(rules.hillOf(now), sheet.w, sheet.h)

  const stage = makeStage(box, host, {
    name: 'Share the water',
    wide: [844, 390],
    tall: [390, 844],
    letsGo: true,
    fit(w, h, safe) {
      const s = sheetFor(w, h, safe)
      sheet = s
      return s.fit
    },
    layout: () => {
      lay()
    },
  })
  if (!host.calm) stage.group(undefined, RUNS)
  const ground = stage.group()
  const water = stage.group()
  const plots = stage.group()
  const wheels = stage.group()
  const bees = stage.group()
  const more = makeSign(stage, 'Next garden', 'Next garden', () => {
    now = rules.next(now)
    host.write(rules.write(now))
    host.play('patter')
    fresh()
    lay()
    stage.say(`Another hillside, with ${some(now.gates.length, 'gate')}. ${now.gates.map((_, i) => `${nameOf(i)}.`).join(' ')} ${gardens()}`) // prettier-ignore
  }, { fill: '#7ccf6b' }) // prettier-ignore

  // ── the water as it is seen, which catches up from the gate that turned down to the gardens (GG-902) ──
  let leans: number[] = []
  let streams: [left: number, right: number][] = []
  let tanks: number[] = []
  let looks: { up: number; bloom: number; wet: number }[] = []
  let out = false // the bees are
  let flown = 0 // for how long
  const lookOf = (i: number): { up: number; bloom: number; wet: number } => {
    const [have, need] = [rules.has(now)[i] ?? 0, rules.hillOf(now).needs[i] ?? 0]
    return have === need
      ? { up: 1, bloom: 1, wet: 0 }
      : have < need
        ? { up: 0.1 + (0.3 * have) / need, bloom: 0, wet: 0 }
        : { up: 0.4, bloom: 0, wet: 1 } // too much is no better than too little
  }
  /** Everything as it will be. */
  function fresh(): void {
    const h = rules.hillOf(now)
    leans = now.gates.map((g) => LEANS[g])
    const { gates } = rules.flow(h, now.gates.map(rules.left))
    streams = now.gates.map((g, i) => [(gates[i] ?? 0) * rules.left(g), (gates[i] ?? 0) * (1 - rules.left(g))]) // prettier-ignore
    tanks = rules.has(now)
    looks = h.needs.map((_, i) => lookOf(i))
    out = rules.isDone(now)
  }
  /** What comes to a gate or a garden now. */
  const into = (to: To): number =>
    rules
      .hillOf(now)
      .forks.flatMap(({ to: ends }, i) =>
        ends.map((t, side) => (t === to ? (streams[i]?.[side as 0 | 1] ?? 0) : 0)),
      )
      .reduce((sum, n) => sum + n, 0)
  const GARDENS: readonly To[] = ['A', 'B', 'C', 'D']
  /** True while anything is still on its way. */
  function settle(dt: number): boolean {
    if (host.calm) {
      const [o] = [out]
      fresh()
      out = o
      return false
    }
    let moving = false
    const go = (a: number, b: number, speed: number): number => {
      if (Math.abs(b - a) < 0.004) return b
      moving = true
      return near(a, b, dt, speed)
    }
    now.gates.forEach((g, i) => {
      leans[i] = go(leans[i] ?? 0, LEANS[g], 14)
      const all = i ? into(i) : ALL
      const l = (1 - (leans[i] ?? 0)) / 2
      streams[i] = [go(streams[i]?.[0] ?? 0, all * l, 13), go(streams[i]?.[1] ?? 0, all * (1 - l), 13)] // prettier-ignore
    })
    tanks = tanks.map((t, i) => go(t, into(GARDENS[i] ?? 'A'), 6))
    looks = looks.map((q, i) => {
      const to = lookOf(i)
      return { up: go(q.up, to.up, 4), bloom: go(q.bloom, to.bloom, 5), wet: go(q.wet, to.wet, 4) } // prettier-ignore
    })
    return moving
  }

  // ── what stays where it is ──
  const keys: Key[] = []
  function lay(): void {
    const h = rules.hillOf(now)
    lie = lieOf(h, sheet.w, sheet.h)
    const v = stage.view()
    ground.innerHTML =
      hillside(v, lie) +
      // the channel comes in from over the window
      [`M${String(lie.gates[0]?.[0])} ${String(v.top - 20)}V${String(lie.gates[0]?.[1])}`, ...lines()]
        .map((d) => groove(d, lie.r))
        .join('') // prettier-ignore
    const { next } = lie
    more.at(next.x, next.y, next.w, next.h)
    while (keys.length < now.gates.length) {
      const i = keys.length
      const key = stage.key('', () => {
        turn(i)
      })
      key.node.addEventListener('keydown', (e: KeyboardEvent) => {
        const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        if (!by || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
        e.preventDefault()
        const way = rules.WAYS[rules.WAYS.indexOf(now.gates[i] ?? 's') + by]
        if (way && !stage.taken()) put(i, way)
      })
      keys.push(key)
    }
    keys.forEach((k, i) => {
      const at = lie.gates[i]
      k.node.hidden = !at
      if (at) k.at(at[0] - lie.r, at[1] - lie.r, 2 * lie.r, 2 * lie.r)
    })
    label()
    draw(0)
  }
  const lines = (): string[] =>
    rules
      .hillOf(now)
      .forks.flatMap(({ to }, i) => to.map((t, side) => runnel(lie, i, side as 0 | 1, t)))

  const redo = redrawn()
  function draw(t: number): void {
    const { needs } = rules.hillOf(now)
    const { r, k } = lie
    const have = rules.has(now)
    redo(
      water,
      stream(`M${String(lie.gates[0]?.[0])} ${String(stage.view().top - 20)}V${String(lie.gates[0]?.[1])}`, 8, r) + // prettier-ignore
        lines()
          .map((d, i) => stream(d, streams[i >> 1]?.[(i % 2) as 0 | 1] ?? 0, r))
          .join(''),
    )
    redo(
      plots,
      lie.plots
        .map((p, i) => {
          const [need, q] = [needs[i] ?? 0, looks[i] ?? lookOf(i)]
          const right = have[i] === need
          const got = right && Math.abs((tanks[i] ?? 0) - need) < 0.12 ? 1 : 0
          return (
            garden(p.bed, i, q.up, q.bloom, q.wet, k) +
            tank(p.tank, tanks[i] ?? 0, need, got, k) +
            card(p.card, p.two, rules.share(have[i] ?? 0), rules.share(need), got > 0, k)
          )
        })
        .join(''),
    )
    // until the first move the top gate stirs, as if it wanted to be turned
    const stirs = host.calm || played ? 0 : Math.max(0, Math.sin(t * 2.2)) * Math.sin(t * 13) * 0.13
    redo(
      wheels,
      lie.gates
        .map((at, i) =>
          gate(at, r, (leans[i] ?? 0) + (i ? 0 : stirs), i ? into(i) : ALL, grip?.gate === i),
        )
        .join(''),
    )
    redo(bees, out ? swarm(host.calm ? 0.6 : flown) : '')
  }
  /** GG-904: bees, going from one garden to the next. */
  function swarm(t: number): string {
    const all = lie.plots.length
    return Array.from({ length: all + 1 }, (_, i) => {
      const along = (((t * 0.16 + i / (all + 1)) % 1) * 2 + 2) % 2
      const back = along > 1
      const u = (back ? 2 - along : along) * (all - 1)
      const [a, b] = [lie.plots[Math.floor(u)], lie.plots[Math.min(all - 1, Math.floor(u) + 1)]]
      if (!a || !b) return ''
      const f = u % 1
      const x = (1 - f) * (a.bed.x + a.bed.w / 2) + f * (b.bed.x + b.bed.w / 2)
      const y = flowers(a.bed, lie.k) + Math.sin(t * 3 + i * 2) * 7 - Math.sin(f * Math.PI) * 12
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${back ? '-1' : '1'} 1)">${bee(Math.sin(t * 40 + i))}</g>`
    }).join('')
  }

  // ── names, for a keyboard and a screen reader (GG-906) ──
  const some = (n: number, what: string): string => `${String(n)} ${what}${n === 1 ? '' : 's'}`
  function nameOf(i: number): string {
    const { forks } = rules.hillOf(now)
    const row = forks[i]?.row ?? 0
    const rows = 1 + Math.max(...forks.map((f) => f.row))
    const beside = forks.flatMap((f, j) => (f.row === row ? [j] : []))
    const down = rows === 2 ? ['top', 'lower'] : ['top', 'middle', 'bottom']
    const over = beside.length === 1 ? [''] : beside.length === 2 ? [' left', ' right'] : [' left', ' middle', ' right'] // prettier-ignore
    return `Gate ${String(i + 1)}, ${down[row] ?? ''}${over[beside.indexOf(i)] ?? ''}: ${SAYS[now.gates[i] ?? 's']}` // prettier-ignore
  }
  const gardens = (which = rules.has(now).map((_, i) => i)): string =>
    which
      .map((i) => {
        const [have, need] = [rules.has(now)[i] ?? 0, rules.hillOf(now).needs[i] ?? 0]
        return `Garden ${String(i + 1)} has ${rules.share(have)}${have === need ? ', just enough.' : ` and needs ${rules.share(need)}.`}` // prettier-ignore
      })
      .join(' ')
  function label(): void {
    const done = rules.isDone(now)
    keys.forEach((k, i) => {
      if (!lie.gates[i]) return
      k.name(nameOf(i))
      k.node.setAttribute('aria-disabled', String(done))
    })
    more.show(done && out)
  }

  // ── moves ──
  const turn = (i: number): void => {
    change(i, rules.turn(now, i))
  }
  const put = (i: number, way: Way): void => {
    change(i, rules.set(now, i, way))
  }
  /** It counts at once (TG-26). */
  function change(i: number, to: rules.Water): void {
    if (to === now) {
      host.play('tick')
      return
    }
    const before = rules.has(now)
    now = to
    played = true
    host.write(rules.write(now))
    host.play('creak')
    const have = rules.has(now)
    const other = have.flatMap((n, j) => (n === before[j] ? [] : [j]))
    const gate = `${nameOf(i)}.`
    if (rules.isDone(now)) {
      stage.say(`${gate} ${gardens(other)} Every garden has just enough, and they all bloom.`)
      stage.react(
        [
          { at: 0.25, sound: () => host.play('stream') },
          { at: DOWN, sound: () => host.play('bloom') },
          { at: DOWN + 0.5, sound: () => host.play('star') },
        ],
        () => {
          out = true
          flown = 0
          if (host.calm) fresh()
          label()
          draw(0)
        },
      )
    } else {
      const { needs } = rules.hillOf(now)
      const over = (all: readonly number[], j: number): boolean => (all[j] ?? 0) > (needs[j] ?? 0)
      // a garden that has become a puddle gets its duck
      host.play(other.some((j) => over(have, j) && !over(before, j)) ? 'quack' : 'drip')
      stage.say(other.length ? `${gate} ${gardens(other)}` : `${gate} No water comes to it just now.`) // prettier-ignore
    }
    label()
    stage.wake()
  }

  // ── by hand ──
  let grip: { gate: number; moved: boolean } | null = null
  const nearest = (p: Point): number => {
    const far = (at: At): number => Math.hypot(at[0] - p.x, at[1] - p.y)
    const all = lie.gates.map(far)
    const best = Math.min(...all)
    return best < NEAR ? all.indexOf(best) : -1
  }
  stage.finger({
    down(p) {
      if (more.hit(p)) return
      const i = nearest(p)
      grip = i < 0 ? null : { gate: i, moved: false }
    },
    move(p, start) {
      if (!grip || rules.isDone(now)) return
      grip.moved = true
      const dx = p.x - start.x // the way the finger goes, wherever on the gate it began
      const way: Way = dx < -LEAN ? 'l' : dx > LEAN ? 'r' : 's'
      if (way !== now.gates[grip.gate]) put(grip.gate, way)
    },
    up(_, far) {
      const held = grip
      grip = null
      if (held && !far && !held.moved) turn(held.gate)
    },
    cancel() {
      grip = null
    },
  })

  fresh()
  if (rules.isDone(now)) host.begun()
  stage.say(gardens())
  let held = false
  stage.frame((dt, t) => {
    const moving = settle(dt)
    // they fly about for a while, and then each stays at a flower
    if (out && flown < FLY) flown += dt
    draw(t)
    const was = held
    held = grip !== null
    return moving || was !== held || (!host.calm && (!played || (out && flown < FLY)))
  })
  const game = stage.game({
    rest() {
      stage.hurry()
      grip = null
      fresh()
      label()
      draw(0)
    },
  })
  return game
}
