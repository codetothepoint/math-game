// Four colors up close (specs/games/w04-fairgrounds.md FF-101 to FF-106): Garrett's model of the fair on its trestle, from above, and
// his four pots of paint.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, INK, path } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './field.ts'
import {
  behind,
  brush,
  inside,
  lock,
  mark,
  PAINTS,
  pole,
  pot,
  roofOf,
  type Spot,
  tent,
  zigzag,
} from './tents.ts'

/** How near a field's edge, or a pot, a finger may be, in dp. */
const NEARBY = 30
const MOST = Math.max(...rules.FIELDS.map((f) => f.poles.length))
/** From the wet end of the brush in the air to the end of its handle. */
const BRUSH = [Math.sin(0.42) * 120, -Math.cos(0.42) * 120] as const
const nameOf = (color: number): string => PAINTS[color]?.[3] ?? ''

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let color = 0
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  /** The field's corner, and its units to one of the drawing's. */
  let field = { x: 0, y: 0, k: 6 }
  let pots: Point[] = []
  let count = { x: 0, y: 0, w: 0, h: 0 }

  const stage = makeStage(box, host, {
    name: 'Four colors',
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
  const roofs = stage.group()
  const over = stage.group()
  const side = stage.group()
  const garrett = makeOnlooker(stage, host, CAST.garrett)
  const sign = makeSign(
    stage,
    'More tents',
    'More tents',
    () => {
      now = rules.next(now)
      keep()
      up = 0
      host.play('cloth')
      garrett.mood('calm')
      lay()
      stage.say(`Another field. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const air = stage.group()

  const upright = (): boolean => sheet.shape === 'tall'
  /** From the field to the drawing: in a tall window it lies on its side. */
  const spot = ([x, y]: rules.P2): Spot =>
    upright()
      ? [field.x + (60 - y) * field.k, field.y + x * field.k]
      : [field.x + x * field.k, field.y + y * field.k]
  const unspot = (p: Point): rules.P2 =>
    upright()
      ? [(p.y - field.y) / field.k, 60 - (p.x - field.x) / field.k]
      : [(p.x - field.x) / field.k, (p.y - field.y) / field.k]
  const dp = (): number => stage.view().dp

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const edge = 14
    if (shape === 'wide') {
      // the frame and the pots' board end together, clear of the window's edge
      const [top, low] = [62, h - 9]
      const k = Math.min((w - 118 - 206 - 2 * edge) / 100, (low - 12 - top - 2 * edge) / 60)
      const spare = (w - 118 - 206 - 2 * edge - 100 * k) / 2
      field = { x: 118 + spare + edge, y: top + edge + (low - 12 - top - 2 * edge - 60 * k) / 2, k }
      pots = [0, 1, 2, 3].map((i) => ({ x: 54 + spare / 2, y: top + 98 + i * 94.5 }))
      const x = field.x + 100 * k + edge + 16
      count = { x, y: top + 2, w: w - x, h: 168 }
      sign.at(x, h - 78, w - x, 68)
      garrett.at(x + (w - x) / 2, h - 88, 1.22, -0.5)
    } else if (shape === 'roomy') {
      const k = Math.min((w - 2 * edge) / 100, (h - 250 - 2 * edge) / 60)
      field = { x: (w - 100 * k) / 2, y: 20 + edge, k }
      // what is under it goes from its left edge to its right
      const [left, right] = [field.x - edge, field.x + 100 * k + edge]
      const y = field.y + 60 * k + edge + 126
      const mid = y + (h - y) / 2 - 60
      pots = [0, 1, 2, 3].map((i) => ({ x: left + 58 + i * 94, y: mid + 40 }))
      const x = left + 58 + 3 * 94 + 56
      const card = Math.min(430, right - x - 122)
      count = { x: right - card, y: mid - 86, w: card, h: 116 }
      sign.at(right - card, mid + 44, card, 66)
      garrett.at((x + right - card) / 2, h - 6, 1.6, 0.4)
    } else {
      const k = Math.min((w - 2 * edge) / 60, (h - 393 - 2 * edge) / 100)
      field = { x: (w - 60 * k) / 2, y: 12 + edge, k }
      const y = field.y + 100 * k + edge
      pots = [0, 1, 2, 3].map((i) => ({ x: 80 + i * 160, y: y + 126 }))
      count = { x: 160, y: h - 216, w: 456, h: 118 }
      sign.at(160, h - 88, 456, 82)
      garrett.at(76, h - 6, 1.6, 0.4)
    }
    const [fw, fh] = upright() ? [60, 100] : [100, 60]
    const { x, y, k } = field
    back.innerHTML =
      behind(view, shape === 'wide' ? 34 : 4) +
      plank() +
      rect(x - edge, y - edge + 12, fw * k + 2 * edge, fh * k + 2 * edge, 16, {
        fill: '#8a5426',
        w: 5.5,
      }) + // prettier-ignore
      rect(x - edge, y - edge, fw * k + 2 * edge, fh * k + 2 * edge, 16, {
        fill: '#d99a55',
        w: 5.5,
      }) + // prettier-ignore
      rect(x - 2, y - 2, fw * k + 4, fh * k + 4, 8, { fill: '#7fbf62', ink: '#a5692f', w: 4 })
    draw()
  }

  /** The board that the pots stand on. */
  function plank(): string {
    const [a, b] = [pots[0], pots[3]]
    if (!a || !b) return ''
    const [w, h] = [b.x - a.x + 112, b.y - a.y + 112]
    return (
      rect(a.x - 56, a.y - 90, w, h, 16, { fill: '#8a5426', w: 5 }) +
      rect(a.x - 56, a.y - 98, w, h, 16, { fill: '#e2b074', w: 5 })
    )
  }

  // ── the tents and the pots ──
  const put = redrawn()
  /** How far the flags have gone up. */
  let up = rules.isDone(now) ? 1 : 0
  let shake = { tent: -1, t: 0 }
  let pop = { tent: -1, t: 0 }
  let lit = -1
  let nodes: SVGGElement[] = []
  const centre = (i: number): Spot => spot(rules.fieldOf(now).poles[i] ?? [50, 30])
  function draw(): void {
    if (!view) return
    const all = rules.roofs(rules.fieldOf(now).poles)
    roofs.innerHTML = ''
    nodes = all.map((roof, i) => {
      const c = centre(i)
      const corners = roof.map(spot).map(([x, y]): Spot => [x - c[0], y - c[1]])
      return stage.group(roofs, tent(corners, now.paint[i] ?? null))
    })
    lamp()
    beside()
    label()
    move(0)
  }
  /** What is on the tents: poles, marks, flags, and the seams that match. */
  function tops(t: number): void {
    const size = Math.min(1.25, field.k / 6.4)
    put(
      over,
      now.paint
        .map((c, i) => {
          const [x, y] = [centre(i)[0] + off(i), centre(i)[1]]
          const flag = ease(Math.max(0, Math.min(1, up * 2.2 - (i / now.paint.length) * 1.2)))
          const kept = rules.isKept(now, i)
          return (
            `<g transform="translate(${n(x)} ${n(y)}) scale(${size.toFixed(2)})">${pole(flag, up > 0 && !host.calm ? Math.sin(t * 5 + i) : 0)}</g>` +
            (c === null ? '' : mark(c, x - (kept ? 17 * size : 0), y + 39 * size, size * 1.12)) +
            (kept ? lock(x + 17 * size, y + 39 * size, size) : '')
          )
        })
        .join('') +
        rules
          .clashes(now)
          .map((e) => zigzag(spot(e.a), spot(e.b), Math.max(1, 25 * dp()) / 25))
          .join(''),
    )
  }
  const off = (i: number): number => (shake.tent === i ? Math.sin(shake.t * 40) * shake.t * 9 : 0)
  function lamp(): void {
    const roof = held && lit >= 0 ? rules.roofs(rules.fieldOf(now).poles)[lit] : undefined
    const [x, y] = centre(lit)
    // only its edge lights up: the canvas keeps the color it has
    const edge = roofOf((roof ?? []).map(spot).map(([a, b]): Spot => [a - x, b - y]))
    glow.innerHTML = roof
      ? `<g transform="translate(${n(x)} ${n(y)})">${path(edge, { w: 17 })}${path(edge, { ink: '#ffffff', w: 8 })}</g>` // prettier-ignore
      : ''
  }
  function move(t: number): void {
    nodes.forEach((g, i) => {
      const [x, y] = centre(i)
      const k = pop.tent === i ? 1 + Math.sin(pop.t * Math.PI) * 0.06 : 1
      g.setAttribute('transform', `translate(${n(x + off(i))} ${n(y)}) scale(${k.toFixed(3)})`)
    })
    tops(t)
  }
  function beside(): void {
    const clashes = rules.clashes(now).length
    const bad = clashes > 0
    const { x, y, w, h } = count
    const many = `${String(rules.painted(now))} of ${String(now.paint.length)} tents`
    // the rule stays here when the opening line has gone; a narrow card has it in two lines
    const slim = w < 260
    const rule = slim ? ['Tents that touch', 'can’t match'] : ['Tents that touch can’t match']
    const paint = slim ? ['Painted:', many] : [`Painted: ${many}`]
    const [small, big] = slim ? [20, 25] : [Math.min(30, (w - 30) / 15), Math.min(30, (w - 30) / 15)] // prettier-ignore
    const lines = [
      ...rule.map((words) => [words, small, bad ? '#c22f20' : INK] as const),
      ...paint.map((words) => [words, big, INK] as const),
      ...(bad
        ? [
            [
              clashes > 1 ? 'Oops, some match' : 'Oops, two match',
              slim ? 20 : big,
              '#c22f20',
            ] as const,
          ]
        : []),
    ]
    const gap = slim ? 9 : 0
    const tall = lines.reduce((sum, [, size]) => sum + size * 1.16, gap)
    let foot = y + (h - tall) / 2 + 3
    const pick = pots[color]
    put(
      side,
      card(x, y, w, h) +
        lines
          .map(([words, size, ink], i) => {
            foot += size * 1.16 + (i === rule.length ? gap : 0)
            return text(x + w / 2, foot - size * 0.3, size, words, ink)
          })
          .join('') +
        (pick ? rect(pick.x - 48, pick.y - 88, 96, 97, 18, { fill: '#fffdf6', w: 5 }) : '') +
        pots
          .map(
            (p, i) =>
              `<g transform="translate(${n(p.x)} ${n(p.y)})">${pot(i, i === color && !held && ghost === null)}</g>`,
          ) // prettier-ignore
          .join(''),
    )
  }

  // ── names ──
  const touching = (i: number): string => {
    const all = rules.seamsOf(now).flatMap((s) => (s.i === i ? [s.j] : s.j === i ? [s.i] : []))
    return all
      .sort((a, b) => a - b)
      .map((j) => `${String(j + 1)}, ${hue(j)}`)
      .join('; ')
  }
  const hue = (i: number): string => {
    const c = now.paint[i] ?? null
    return c === null ? 'bare' : nameOf(c).toLowerCase()
  }
  const potKeys = PAINTS.map(([, , , name, sort], i) => stage.key(`${name} paint, marked with a ${sort}`, () => choose(i))) // prettier-ignore
  const tentKeys = Array.from({ length: MOST }, (_, i) => stage.key('', () => tapped(i)))
  function label(): void {
    potKeys.forEach((k, i) => {
      const p = pots[i]
      if (p) k.at(p.x - 46, p.y - 86, 92, 94)
      k.pressed(i === color)
    })
    tentKeys.forEach((k, i) => {
      const here = i < now.paint.length
      k.node.hidden = !here
      k.on(here && !rules.isDone(now))
      if (!here) return
      const [x, y] = centre(i)
      k.at(x - 44, y - 44, 88, 88)
      k.name(`Tent ${String(i + 1)}, ${hue(i)}${rules.isKept(now, i) ? ', locked: it stays' : ''}. It touches ${touching(i)}`) // prettier-ignore
    })
    sign.show(rules.isDone(now) && !stage.reacting())
  }
  const tells = (): string => {
    const two = rules.clashes(now)[0]
    return `Painted: ${String(rules.painted(now))} of ${String(now.paint.length)}.${two ? ` Tents ${String(two.i + 1)} and ${String(two.j + 1)} touch and match.` : ''}` // prettier-ignore
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  function choose(i: number): void {
    color = i
    played = true
    ghost = null
    host.play('clack')
    stage.say(`${nameOf(i)}.`)
    beside()
    label()
  }
  const tapped = (i: number): void => paint(i, rules.tap(now, i, color))
  function paint(i: number, to: rules.Fair): void {
    if (rules.isDone(now)) return
    played = true
    ghost = null
    if (rules.isKept(now, i)) {
      // it is locked: it stays as it is, and shakes
      shake = { tent: i, t: host.calm ? 0 : 1 }
      host.play('wobble')
      stage.say(`Tent ${String(i + 1)} stays ${hue(i)}.`)
      return stage.wake()
    }
    if (rules.write(to) === rules.write(now)) {
      host.play('tick')
      return draw()
    }
    now = to
    keep()
    host.begun()
    pop = { tent: i, t: host.calm ? 0 : 1 }
    const bad = rules.clashes(now).some((s) => s.i === i || s.j === i)
    host.play(bad ? 'boing' : 'cloth')
    garrett.mood(bad ? 'sigh' : 'calm')
    if (rules.isDone(now)) finish()
    else stage.say(`Tent ${String(i + 1)} is ${hue(i)}. ${tells()}`)
    draw()
    stage.wake()
  }
  /** FF-104: flags up on every pole. */
  function finish(): void {
    garrett.mood('glad', true)
    stage.say('Every tent is painted, and no two that touch match. The flags go up.')
    stage.react(
      [
        {
          at: 0.25,
          for: 1.3,
          show(t) {
            up = t
          },
          sound: () => host.play('flap'),
        },
        { at: 1.1, sound: () => host.play('star') },
        { at: 1.7 },
      ],
      () => {
        up = 1
        draw()
      },
    )
  }

  // ── by hand ──
  let held: { p: Point; from: number } | null = null
  let grip: number | null = null
  const potAt = (p: Point): number =>
    pots.findIndex((q) => Math.abs(p.x - q.x) < 50 && p.y > q.y - 94 && p.y < q.y + 12)
  /** The tent under a finger, or the nearest one to a finger that is just off the field. */
  function tentAt(p: Point, more = 0): number {
    const [x, y] = unspot(p)
    const m = (more * dp()) / field.k
    if (x < -m || y < -m || x > 100 + m || y > 60 + m) return -1
    return rules.tentAt(now, [Math.max(0, Math.min(100, x)), Math.max(0, Math.min(60, y))])
  }
  stage.finger({
    atOnce: true,
    down(p) {
      grip = null
      if (sign.hit(p)) return
      if (rules.isDone(now)) return
      const at = potAt(p)
      if (at >= 0) {
        choose(at)
        grip = -1
      } else grip = tentAt(p, 8) >= 0 ? tentAt(p, 8) : -2
    },
    move(p) {
      if (grip === null) return
      if (!held) {
        held = { p, from: grip }
        ghost = null
        beside()
      }
      held.p = p
      const at = tentAt(p, NEARBY)
      if (at !== lit) {
        lit = at
        lamp()
      }
    },
    up(p, far) {
      const from = grip
      grip = null
      held = null
      lit = -1
      lamp()
      beside()
      if (from === null) return
      const at = tentAt(p, far ? NEARBY : 8)
      if (from >= 0 && (!far || at === from)) return tapped(from)
      if (!far) return void (from === -2 && host.play('tick'))
      if (at < 0) return host.play('tick')
      paint(at, rules.brush(now, at, color))
    },
    cancel() {
      grip = held = null
      lit = -1
      lamp()
      beside()
    },
  })
  const glow = stage.group()
  roofs.after(glow)

  /** Where the brush that shows how touches a bare tent: all of it over that tent alone, as far as can be from the seams and the pole. */
  function resting(): Spot {
    const { poles } = rules.fieldOf(now)
    let [best, most]: [Spot, number] = [centre(0), -Infinity]
    rules.roofs(poles).forEach((roof, i) => {
      if (now.paint[i] !== null) return
      const c = centre(i)
      const corners = roof.map(spot)
      for (let dx = -120; dx <= 120; dx += 8)
        for (let dy = -120; dy <= 140; dy += 8) {
          const tip: Spot = [c[0] + dx, c[1] + dy]
          const spine = [0, 0.25, 0.5, 0.75, 1].map((t): Spot => [tip[0] + BRUSH[0] * t, tip[1] + BRUSH[1] * t]) // prettier-ignore
          const room = Math.min(
            ...spine.map((p) => Math.min(inside(corners, p), Math.hypot(p[0] - c[0] - 8, p[1] - c[1] + 12) - 26)),
          ) // prettier-ignore
          if (room > most) [best, most] = [tip, room]
        }
    })
    return best
  }
  let rest: Spot = [0, 0]
  let restIn = ''
  /** The brush that shows what to do, until something is done (TG-25). */
  let ghost: Point | null = null
  let played = was !== null
  if (rules.isDone(now)) {
    host.begun()
    garrett.mood('glad')
  }
  let still = ''
  stage.frame((dt, t) => {
    shake.t = near(shake.t, 0, dt, 4)
    pop.t = Math.max(0, pop.t - dt * 3.6)
    const goes = !played && !held && !host.calm
    if (goes) {
      const where = JSON.stringify(field) + sheet.shape
      if (where !== restIn) [rest, restIn] = [resting(), where]
      const from = pots[color] ?? { x: 0, y: 0 }
      const [x, y] = rest
      // it dabs at one tent, clear of its seams, its top and its flag, and is soon away again
      const u = (t % 4) / 4
      const there = ease(Math.max(0, Math.min(1, (u - 0.2) / 0.22)))
      const home = ease(Math.max(0, Math.min(1, (u - 0.54) / 0.2)))
      const k = there * (1 - home)
      const dab = u > 0.42 && u < 0.54 ? Math.sin((u - 0.42) * 105) * 9 : 0
      const was = ghost
      ghost = u < 0.17 || u > 0.76 ? null : { x: from.x + 14 + (x - 14 - from.x) * k + dab, y: from.y - 70 + (y - from.y + 70) * k - Math.sin(k * Math.PI) * 30 } // prettier-ignore
      if (!was !== !ghost) beside()
    }
    const at = held?.p ?? ghost
    const inner = at
      ? `<g transform="translate(${n(at.x)} ${n(at.y)}) rotate(24) scale(1.25)">${brush(color)}</g>`
      : ''
    if (inner !== still) air.innerHTML = still = inner
    const busy = shake.t > 0.01 || pop.t > 0 || stage.reacting()
    move(t)
    return busy || !!held || goes || (up > 0 && !host.calm)
  })
  return stage.game({
    rest() {
      stage.hurry()
    },
  })
}
