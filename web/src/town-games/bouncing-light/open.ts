// Bouncing light up close (specs/games/w04-compass-point.md CO-201 to CO-206): the hollow before the cave, a lamp, and mirrors to set in
// its light.
import { CAST } from '../../places/compass-point/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, INK } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { CRITTERS } from './critters.ts'
import * as rules from './light.ts'
import { cave, crystal, hollow, knoll, lantern, light, mirror, rock, slot, splash, type Spot, tray } from './pieces.ts' // prettier-ignore

/** How far off a mirror, or the hollow's edge, a finger may be, in dp. */
const NEARBY = 12
const MOST = Math.max(...rules.BOARDS.map((b) => b.mirrors))
const ALL = rules.WIDE * rules.DEEP
/** A mirror that leans like \ , and one that leans like /. */
const LEAN = { back: 45, forth: -45 } as const

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  let at = { x: 0, y: 0, k: 60 }
  let places: Spot[] = []
  let size = 64
  let count = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Bouncing light',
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
  const stones = stage.group()
  const beams = stage.group()
  const glass = stage.group()
  const den = stage.group()
  const side = stage.group()
  const hasan = makeOnlooker(stage, host, CAST.hasan)
  const sign = makeSign(
    stage,
    'More caves',
    'More caves',
    () => {
      now = rules.next(now)
      picked = -1
      out = 0
      keep()
      host.play('stone')
      hasan.mood('calm')
      lay()
      stage.say(`Another cave. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const air = stage.group()
  const dp = (): number => stage.view().dp
  const upright = (): boolean => sheet.shape === 'tall'
  const who = () => CRITTERS[now.board % CRITTERS.length] ?? (CRITTERS[0] as (typeof CRITTERS)[number]) // prettier-ignore
  /** The middle of a place. In a tall window the hollow is turned over its corner, so that a mirror leans as it did. */
  const spot = ([x, y]: rules.P2): Spot =>
    upright()
      ? [at.x + (y + 0.5) * at.k, at.y + (x + 0.5) * at.k]
      : [at.x + (x + 0.5) * at.k, at.y + (y + 0.5) * at.k]
  const unspot = (p: Point): rules.P2 => {
    const [a, b] = [Math.floor((p.x - at.x) / at.k), Math.floor((p.y - at.y) / at.k)]
    return upright() ? [b, a] : [a, b]
  }

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const b = rules.boardOf(now)
    const [across, down] = shape === 'tall' ? [rules.DEEP, rules.WIDE] : [rules.WIDE, rules.DEEP]
    const edge = 21
    // the lamp has a place of its own, on one side of the hollow
    const on = shape === 'tall' ? { L: 'T', T: 'L', R: 'B', B: 'R' }[b.side] : b.side
    const lamp = 0.74
    const fit = (x0: number, x1: number, y0: number, y1: number): void => {
      const beside = on === 'L' || on === 'R' ? lamp : 0
      const over = on === 'T' || on === 'B' ? lamp : 0
      const k = Math.min((x1 - x0 - 2 * edge) / (across + beside), (y1 - y0 - 2 * edge) / (down + over)) // prettier-ignore
      const [bw, bh] = [(across + beside) * k, (down + over) * k]
      at = {
        k,
        x: (x0 + x1 - bw) / 2 + (on === 'L' ? lamp * k : 0),
        y: (y0 + y1 - bh) / 2 + (on === 'T' ? lamp * k : 0),
      }
    }
    const many = b.mirrors
    let box: readonly [number, number, number, number]
    let label: readonly [number, number, number]
    let foot: number
    if (shape === 'wide') {
      size = 64
      fit(158, w - 156, 58, h - 2)
      const rows = Math.ceil(many / 2)
      box = [0, 64, 152, 44 + rows * (size + 8)]
      label = [76, 94, 22]
      places = Array.from({ length: many }, (_, i) => [i === many - 1 && many % 2 ? 76 : 40 + (i % 2) * 72, 64 + 38 + size / 2 + Math.floor(i / 2) * (size + 8)]) // prettier-ignore
      count = { x: w - 150, y: 64, w: 150, h: 112 }
      sign.at(w - 150, h - 78, 150, 70)
      hasan.at(w - 74, h - 88, 1.3, -0.5)
      foot = h - 40
    } else if (shape === 'roomy') {
      size = 88
      const low = Math.max(238, h - ((w - 2 * edge) / (across + (on === 'L' || on === 'R' ? lamp : 0))) * (down + (on === 'T' || on === 'B' ? lamp : 0)) - 2 * edge - 12) // prettier-ignore
      fit(4, w - 4, 2, h - low)
      const y = h - low + (low - 226) / 2
      const wide = 26 + many * (size + 8)
      box = [12, y + 50, wide, 134]
      label = [12 + wide / 2, y + 81, 26]
      places = Array.from({ length: many }, (_, i) => [
        12 + 17 + size / 2 + i * (size + 8),
        y + 134,
      ])
      const x = Math.max(w - 250, 12 + wide + 120)
      count = { x, y: y + 16, w: w - 10 - x, h: 104 }
      sign.at(x, y + 136, w - 10 - x, 76)
      hasan.at((12 + wide + x) / 2, y + 206, Math.min(1.6, (x - wide) / 96), 0.3)
      foot = h - low + 20
    } else {
      size = 92
      fit(4, w - 4, 2, h - 264)
      const y = h - 250
      const wide = 26 + many * (size + 8)
      box = [10, y, Math.max(wide, 226), 128]
      label = [10 + Math.max(wide, 226) / 2, y + 30, 25]
      places = Array.from({ length: many }, (_, i) => [10 + Math.max(0, (226 - wide) / 2) + 17 + size / 2 + i * (size + 8), y + 80]) // prettier-ignore
      count = { x: 10, y: y + 146, w: 292, h: 96 }
      sign.at(312, y + 148, 200, 92)
      hasan.at(576, h - 8, 1.56, -0.4)
      foot = h - 300
    }
    const top = shape === 'wide' ? 30 : Math.max(-10, view.top + 62)
    back.innerHTML =
      knoll(view, top, foot) +
      hollow(at.x, at.y, across, down, at.k) +
      tray(...box) +
      text(label[0], label[1], label[2], 'Mirrors')
    label2()
    draw()
  }

  // ── the drawing ──
  const put = redrawn()
  /** What the finger has: a mirror, where it is, and whether it came from the hollow. */
  let held: { i: number; back: boolean; p: Point; dx: number; dy: number } | null = null
  let picked = -1
  /** How far out of the cave they are. */
  let out = rules.isDone(now) ? 1 : 0
  let flow = 0
  let blink = 0
  let poke = { what: '', t: 0 }
  /** Each mirror's lean as it is seen: it swings round to where it is. */
  let leans: number[] = []
  let ghost: { p: Spot; t: number } | null = null
  /** The place under what is held, if it can stand there. */
  const over = (p: Point, i: number): rules.P2 | null => {
    const m = NEARBY * dp()
    const clamp = (v: number, a: number, b: number): number => (v < a && v > a - m ? a : v > b && v < b + m ? b : v) // prettier-ignore
    const [w, h] = upright() ? [rules.DEEP, rules.WIDE] : [rules.WIDE, rules.DEEP]
    const [x, y] = unspot({ x: clamp(p.x, at.x + 1, at.x + w * at.k - 1), y: clamp(p.y, at.y + 1, at.y + h * at.k - 1) }) // prettier-ignore
    return rules.isFree(now, x, y, i) ? [x, y] : null
  }
  /** As it would be if what is held were let go: the light plays over it at once. */
  const seen = (): rules.Play => {
    if (!held) return now
    const to = over(held.p, held.i)
    return to ? rules.place(now, held.i, { x: to[0], y: to[1], back: held.back }) : rules.takeBack(now, held.i) // prettier-ignore
  }
  const shaken = (what: string): number =>
    poke.what === what ? Math.sin(poke.t * 40) * poke.t * 5 : 0
  function draw(): void {
    if (!view) return
    const b = rules.boardOf(now)
    const { k } = at
    const shown = seen()
    const ray = rules.beam(shown)
    const done = rules.isDone(now)
    const way = ray.path.map(spot)
    const lamp = rules.lampOf(b)
    const dark = poke.what === 'lamp' && poke.t > 0.4
    const turn = upright() ? [90, 0, 270, 180][lamp.way] : [0, 90, 180, 270][lamp.way]
    const [lx, ly] = spot(lamp.p)
    // it stands on the rim, a little nearer than a whole place away
    const [fx, fy] = spot([Math.max(0, Math.min(rules.WIDE - 1, lamp.p[0])), Math.max(0, Math.min(rules.DEEP - 1, lamp.p[1]))]) // prettier-ignore
    const post: Spot = [fx + (lx - fx) * 1.02, fy + (ly - fy) * 1.02]
    put(
      stones,
      b.rocks.map((r, i) => rock(spot(r)[0] + shaken(`rock${String(i)}`), spot(r)[1], k, i + now.board)).join(''), // prettier-ignore
    )
    put(
      beams,
      (dark ? '' : light([post, ...way.slice(1)], k, flow) + (ray.stops === 'cave' ? '' : splash(...(way.at(-1) as Spot), k))) + // prettier-ignore
        b.crystals
          .map((c, i) =>
            crystal(
              ...spot(c),
              k,
              !dark && ray.lit.includes(i),
              flow * 0.3 + (poke.what === `gem${String(i)}` ? poke.t * 2 : 0),
            ),
          )
          .join('') + // prettier-ignore
        lantern(...post, k * 1.02, turn ?? 0, !dark),
    )
    const to = held ? over(held.p, held.i) : null
    put(
      glass,
      (to ? rect(spot(to)[0] - k / 2 + 3, spot(to)[1] - k / 2 + 3, k - 6, k - 6, k * 0.17, { ink: '#8ff07a', w: 6 }) : '') + // prettier-ignore
        // once one is picked from the tray, where it can go is lit
        (picked >= 0 && !held
          ? Array.from({ length: ALL }, (_, j): rules.P2 => [j % rules.WIDE, Math.floor(j / rules.WIDE)])
              .filter(([x, y]) => rules.isFree(now, x, y))
              .map((q) => rect(spot(q)[0] - k / 2 + 7, spot(q)[1] - k / 2 + 7, k - 14, k - 14, k * 0.15, { ink: 'rgba(255,255,255,.6)', w: 3.5, more: 'stroke-dasharray="7 9"' })) // prettier-ignore
              .join('')
          : '') +
        now.mirrors.map((m, i) => (m && held?.i !== i ? mirror(...spot([m.x, m.y]), k, leans[i] ?? 0, { turns: !done }) : '')).join(''), // prettier-ignore
    )
    const lit = ray.stops === 'cave' && !dark
    const good = lit && rules.isDone(shown)
    const [cx, cy] = spot(b.cave)
    const u = Math.min(1, out)
    const up = host.calm || u >= 1 ? 0 : Math.sin(u * Math.PI) * 34 + (u > 0.55 ? Math.abs(Math.sin((u - 0.55) * 14)) * 9 : 0) // prettier-ignore
    const grow = (0.5 + 0.95 * ease(u)) * (k / 82)
    const sway = host.calm || u < 1 ? 0 : Math.sin(flow * 2.2) * 3
    put(
      den,
      cave(cx, cy, k, who(), { lit: u > 0 ? 1 : good ? 0.45 : 0, blink: lit && !done ? 0.55 : blink, shake: shaken('cave'), look: [Math.sin(flow * 0.7) > 0.4 ? 1 : Math.sin(flow * 0.7) < -0.4 ? -1 : 0, 0] }) + // prettier-ignore
        (u > 0
          ? `<g data-critter="" transform="translate(${n(cx)} ${n(cy + k * 0.45 - up * (k / 82))}) rotate(${n(sway)}) scale(${grow.toFixed(3)})">${who().art}</g>` // prettier-ignore
          : ''),
    )
    beside(shown)
    put(
      air,
      held
        ? mirror(held.p.x + held.dx, held.p.y + held.dy, k * 1.06, held.back ? LEAN.back : LEAN.forth, { up: true }) // prettier-ignore
        : ghost
          ? `<g opacity="${n(ghost.t)}">${mirror(...ghost.p, k * 1.02, LEAN.back, { up: true })}</g>`
          : '',
    )
  }
  function beside(shown: rules.Play): void {
    const b = rules.boardOf(now)
    const done = rules.isDone(now)
    const { x, y, w, h } = count
    const gems = b.crystals.length
    const lit = rules.beam(shown).lit.length
    const slim = w < 200
    const name = who().name
    // a long name goes in two lines
    const cut = name.length * 14 > w - 18 ? name.lastIndexOf(' ') : -1
    const words = done
      ? cut > 1
        ? [name.slice(0, cut), `${name.slice(cut + 1)}!`]
        : [`${name}!`]
      : gems
        ? [gems > 1 ? 'Crystals lit:' : 'Crystal lit:', `${String(lit)} of ${String(gems)}`]
        : ['Who is in', 'the cave?']
    const s = words.map((t) => Math.min(slim ? 25 : 29, (w - 18) / (t.length * 0.56))) // prettier-ignore
    const all = s.reduce((a, c) => a + c * 1.2, 0)
    let foot = y + (h - all) / 2 + 3
    put(
      side,
      places
        .map(
          ([px, py], i) =>
            slot(px, py, size, now.mirrors[i] !== null || held?.i === i || (!!ghost && i === 0)) +
            (now.mirrors[i] === null && held?.i !== i && !(ghost && i === 0)
              ? mirror(px, py, size * 0.94, LEAN.back, { ring: picked === i })
              : ''),
        ) // prettier-ignore
        .join('') +
        card(x, y, w, h) +
        words
          .map((t, i) => {
            foot += (s[i] ?? 20) * 1.2
            return text(x + w / 2, foot - (s[i] ?? 20) * 0.3, s[i] ?? 20, t, done ? '#2f7a43' : INK)
          })
          .join(''),
    )
  }

  // ── names ──
  const where = (x: number, y: number): string => `row ${String(y + 1)}, place ${String(x + 1)}`
  const tells = (): string => {
    const b = rules.boardOf(now)
    const ray = rules.beam(now)
    const [x = 0, y = 0] = (ray.path.at(-1) ?? []).map((v) => Math.max(0, Math.round(v)))
    const end = ray.stops === 'cave' ? 'goes into the cave' : ray.stops === 'rock' ? `stops at a rock by ${where(Math.min(x, 8), Math.min(y, 4))}` : ray.stops === 'edge' ? `goes to the edge at ${where(Math.min(x, 8), Math.min(y, 4))}` : 'goes round and round' // prettier-ignore
    const gems = b.crystals.length
    return `The cave is in ${where(...b.cave)}. The light ${end}.${gems ? ` Crystals lit: ${String(ray.lit.length)} of ${String(gems)}.` : ''}` // prettier-ignore
  }
  const slots = Array.from({ length: MOST }, (_, i) => stage.key('', () => slotted(i)))
  const mirrors = Array.from({ length: MOST }, (_, i) => stage.key('', () => turned(i)))
  const cells = Array.from({ length: ALL }, (_, j) =>
    stage.key('', () => dropped(j % rules.WIDE, Math.floor(j / rules.WIDE))),
  )
  function label2(): void {
    const done = rules.isDone(now)
    slots.forEach((k, i) => {
      const p = places[i]
      k.node.hidden = !p
      k.on(!!p && !done)
      if (!p) return
      k.at(p[0] - size / 2, p[1] - size / 2, size, size)
      const m = now.mirrors[i]
      k.name(
        m ? `Put mirror ${String(i + 1)} back in the tray` : `Mirror ${String(i + 1)}, in the tray`,
      )
      k.pressed(picked === i)
    })
    mirrors.forEach((k, i) => {
      const m = now.mirrors[i]
      k.node.hidden = !m
      k.on(!!m && !done)
      if (!m) return
      const [x, y] = spot([m.x, m.y])
      k.at(x - at.k / 2, y - at.k / 2, at.k, at.k)
      k.name(`Turn mirror ${String(i + 1)}, in ${where(m.x, m.y)}. It leans ${m.back ? 'left' : 'right'}`) // prettier-ignore
    })
    cells.forEach((k, j) => {
      const [x, y] = [j % rules.WIDE, Math.floor(j / rules.WIDE)]
      const can = picked >= 0 && !done && rules.isFree(now, x, y)
      k.node.hidden = !can
      k.on(can)
      if (!can) return
      const [px, py] = spot([x, y])
      k.at(px - at.k / 2, py - at.k / 2, at.k, at.k)
      k.name(`Put it in ${where(x, y)}`)
    })
    sign.show(done && !stage.reacting())
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  /** Something was set, turned or taken away: it counts at once. */
  function settle(sound: Parameters<GameHost['play']>[0]): void {
    const changed = rules.write(now) !== saved
    played = true
    ghost = null
    if (changed) host.begun()
    keep()
    host.play(sound)
    if (rules.isDone(now)) finish()
    else if (changed) stage.say(tells())
    label2()
    draw()
    stage.wake()
  }
  /** A place in the tray: takes the mirror that waits there in hand, or calls back the one that is out. */
  function slotted(i: number): void {
    if (rules.isDone(now)) return
    if (now.mirrors[i]) {
      now = rules.takeBack(now, i)
      picked = -1
      return settle('clack')
    }
    picked = picked === i ? -1 : i
    played = true
    ghost = null
    host.play('tick')
    if (picked >= 0) stage.say(`Mirror ${String(i + 1)}. Pick a place for it.`)
    label2()
    draw()
  }
  function dropped(x: number, y: number): void {
    if (picked < 0) return
    const i = picked
    now = rules.place(now, i, { x, y, back: true })
    leans[i] = LEAN.back
    picked = -1
    settle('clack')
  }
  function turned(i: number): void {
    if (rules.isDone(now)) return
    now = rules.turn(now, i)
    picked = -1
    settle('clack')
  }
  /** CO-203: the cave is light, and whoever is in it comes out. */
  function finish(): void {
    hasan.mood('glad', true)
    picked = -1
    stage.say(
      `The cave is lit. ${who().name} ${who().name.startsWith('Three') ? 'come' : 'comes'} out!`,
    )
    stage.react(
      [
        { at: 0.1, sound: () => host.play('shine') },
        { at: 0.45, for: 0.95, show: (t) => (out = Math.max(0.001, t)), sound: () => host.play('pop') }, // prettier-ignore
        { at: 1, sound: () => host.play('star') },
      ],
      () => {
        out = 1
        label2()
        draw()
      },
    )
  }
  /** A tap on what only answers: a rock, a crystal, the lamp, the cave. */
  function poked(p: Point): void {
    const b = rules.boardOf(now)
    const [x, y] = unspot(p)
    const is = (q: rules.P2): boolean => q[0] === x && q[1] === y
    const [r, c] = [b.rocks.findIndex(is), b.crystals.findIndex(is)]
    const [lx, ly] = spot(rules.lampOf(b).p)
    const [what, sound] = (
      r >= 0
        ? [`rock${String(r)}`, 'stone']
        : c >= 0
          ? [`gem${String(c)}`, 'ding']
          : is(b.cave)
            ? ['cave', 'squeak']
            : Math.hypot(p.x - lx, p.y - ly) < at.k * 0.6
              ? ['lamp', 'tick']
              : ['', 'tick']
    ) as [string, Parameters<GameHost['play']>[0]]
    poke = { what, t: what && !host.calm ? 1 : 0 }
    if (what === 'cave') blink = 1
    host.play(sound)
    draw()
    stage.wake()
  }

  // ── by hand ──
  let grip: { i: number; from: 'tray' | 'hollow' } | null = null
  const inTray = (p: Point): number =>
    places.findIndex(([x, y]) => Math.abs(p.x - x) < size / 2 + 5 && Math.abs(p.y - y) < size / 2 + 5) // prettier-ignore
  const mirrorAt = (p: Point): number => {
    let [best, least] = [-1, at.k / 2 + NEARBY * dp()]
    now.mirrors.forEach((m, i) => {
      if (!m) return
      const [x, y] = spot([m.x, m.y])
      const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y))
      if (d < least) [best, least] = [i, d]
    })
    return best
  }
  let from: Point = { x: 0, y: 0 }
  stage.finger({
    atOnce: true,
    down(p) {
      grip = null
      from = p
      if (sign.hit(p) || rules.isDone(now)) return
      const t = inTray(p)
      if (t >= 0) {
        grip = { i: t, from: 'tray' }
        return
      }
      const m = mirrorAt(p)
      grip = { i: m, from: 'hollow' }
    },
    move(p, start) {
      if (!grip || grip.i < 0 || (!held && Math.hypot(p.x - start.x, p.y - start.y) < 3 * dp())) return // prettier-ignore
      if (!held) {
        // an empty place in the tray has nothing to drag
        if (grip.from === 'tray' && now.mirrors[grip.i]) return
        const m = now.mirrors[grip.i]
        const c = m ? spot([m.x, m.y]) : (places[grip.i] ?? [0, 0])
        held = { i: grip.i, back: m?.back ?? true, p, dx: (c[0] - start.x) * 0.5, dy: (c[1] - start.y) * 0.5 } // prettier-ignore
        picked = -1
        ghost = null
        played = true
        host.begun()
        host.play('lift')
        label2()
      }
      held.p = p
      draw()
    },
    up(p, far) {
      const g = grip
      grip = null
      const h = held
      held = null
      if (!g) return
      if (h || (far && g.i >= 0 && !(g.from === 'tray' && now.mirrors[g.i]))) {
        const back = h?.back ?? now.mirrors[g.i]?.back ?? true
        if (!h && !far) return void draw()
        const to = over(p, g.i)
        const [was] = [now.mirrors[g.i]]
        // on a rock, or on another mirror, it goes back where it was; off the hollow it goes to the tray
        const [x, y] = unspot(p)
        const inside = x >= 0 && y >= 0 && x < rules.WIDE && y < rules.DEEP
        if (to) {
          now = rules.place(now, g.i, { x: to[0], y: to[1], back })
          leans[g.i] = back ? LEAN.back : LEAN.forth
        } else if (!inside || !was) now = rules.takeBack(now, g.i)
        return settle(to ? 'clack' : 'back')
      }
      if (far) return void draw()
      if (g.from === 'tray') return slotted(g.i)
      const [x, y] = unspot(p)
      if (picked >= 0 && rules.isFree(now, x, y)) return dropped(x, y)
      const m = mirrorAt(from)
      const on = now.mirrors[m]
      if (on?.x === x && on.y === y) return turned(m)
      if (x >= 0 && y >= 0 && x < rules.WIDE && y < rules.DEEP && !rules.isFree(now, x, y)) return poked(p) // prettier-ignore
      if (m >= 0) return turned(m)
      poked(p)
    },
    cancel() {
      grip = held = null
      label2()
      draw()
    },
  })

  if (rules.isDone(now)) {
    host.begun()
    hasan.mood('glad')
  }
  let wait = 2.4
  stage.frame((dt, t) => {
    if (!host.calm) flow += dt
    poke.t = Math.max(0, poke.t - dt * 2.2)
    if (!poke.t) poke.what = ''
    wait -= dt
    if (wait < 0 && !host.calm) {
      blink = 1
      wait = 2 + (Math.sin(t * 7) + 1) * 1.6
    }
    blink = Math.max(0, blink - dt * 6)
    let turning = false
    now.mirrors.forEach((m, i) => {
      if (!m) return
      const to = m.back ? LEAN.back : LEAN.forth
      const is = host.calm ? to : near(leans[i] ?? to, to, dt, 16)
      turning ||= Math.abs(is - to) > 0.1
      leans[i] = Math.abs(is - to) > 0.1 ? is : to
    })
    // the first mirror goes by itself to a place in the light, until something is done (TG-25)
    if (!played && !host.calm) {
      const u = (t % 3.6) / 3.6
      const [a, b] = [places[0] ?? [0, 0], spot(inLight())]
      const go = ease(Math.max(0, Math.min(1, (u - 0.12) / 0.42)))
      ghost = u < 0.1 || u > 0.86 ? null : { p: [a[0] + (b[0] - a[0]) * go, a[1] + (b[1] - a[1]) * go - Math.sin(go * Math.PI) * 24], t: Math.min(1, (0.86 - u) * 8) } // prettier-ignore
    } else ghost = null
    draw()
    return turning || poke.t > 0 || !!held || stage.reacting() || !host.calm
  })
  /** A free place that the light goes over, two or three along. */
  function inLight(): rules.P2 {
    const { p, way } = rules.lampOf(rules.boardOf(now))
    const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][way] as [number, number] // prettier-ignore
    for (const i of [3, 2, 4, 1]) {
      const q: rules.P2 = [p[0] + dx * i, p[1] + dy * i]
      if (rules.isFree(now, ...q)) return q
    }
    return p
  }
  return stage.game({
    rest() {
      stage.hurry()
    },
  })
}
