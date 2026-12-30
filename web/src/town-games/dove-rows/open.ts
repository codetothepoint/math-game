// The dove rows up close (specs/games/w04-cogsworth.md CG-301 to CG-306): the dovecote's holes in their rows, and the flocks that wait
// beside it, or under it where the window is tall.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, line, path } from '../draw.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type Step, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { farm } from '../wheel.ts'
import { dove, flying, type Mood, owl, SCARVES } from './dove.ts'
import {
  type Evening,
  fits,
  gaps,
  isFull,
  LATER,
  NEW,
  next,
  type Place,
  put,
  read,
  sleeper,
  write,
} from './rows.ts'

const n = (v: number): string => v.toFixed(1)
/** How far a flock's first dove may be from a hole, in holes, for the flock to go there. */
const REACH = 2.6
const star = (x: number, y: number, r: number): string =>
  path(
    line(
      Array.from({ length: 10 }, (_, i) => {
        const [a, d] = [(i * Math.PI) / 5, i % 2 ? r * 0.5 : r]
        return [x + Math.sin(a) * d, y - Math.cos(a) * d] as const
      }),
    ),
    { fill: '#ffe79a', ink: '#ffe79a', w: 3 },
  )
/** How far across the sky each star is. */
const STARS = [0.05, 0.13, 0.21, 0.8, 0.88, 0.95] as const

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Evening = was ?? NEW
  /** The wall: the corner where its holes begin, how wide and high a hole's place is, how big a dove in it. */
  let wall = { x: 0, y: 0, w: 64, h: 90, size: 0.86 }
  /** Outside: how far apart the doves of a flock are. */
  let gap = 36
  let view: View | null = null

  const stage = makeStage(box, host, {
    name: 'Dove rows',
    wide: [1100, 484],
    tall: [640, 1006],
    over: 24,
    // in a square one too there is more room for the flocks under the house than beside it
    upright: (w, h) => w < h * 1.15,
    letsGo: true,
    layout(v) {
      view = v
      if (v.tall) sign.at(210, 890, 220, 80)
      else sign.at(884, 400, 206, 74)
      lay()
    },
  })
  const back = stage.group()
  const inside = stage.group()
  const lit = stage.group()
  const birds = stage.group()
  const night = stage.group()
  const air = stage.group()
  const sign = makeSign(
    stage,
    'Next evening',
    'Next evening',
    () => {
      now = next(Math.random, now)
      keep()
      host.play('flap')
      dark = 0
      lay()
      stage.say(`Another evening. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )

  const sizeOf = (i: number): number => now.house.flocks[i] ?? 0
  const colorOf = (i: number): (typeof SCARVES)[number] => SCARVES[i % SCARVES.length] ?? SCARVES[0]
  /** Where the feet of whoever is in a hole are. */
  const foot = (hole: number): Point => ({
    x: wall.x + ((hole % now.house.cols) + 0.5) * wall.w,
    y: wall.y + (Math.floor(hole / now.house.cols) + 1) * wall.h - 13,
  })
  /** A hole's place, as wide and high as it is to a finger. */
  const place = (hole: number): Point => ({
    x: foot(hole).x - wall.w / 2,
    y: foot(hole).y + 13 - wall.h,
  })
  /** The hole that a finger is in, if it is in one. */
  function holeAt(p: Point): number | null {
    const { rows, cols } = now.house
    const [col, row] = [Math.floor((p.x - wall.x) / wall.w), Math.floor((p.y - wall.y) / wall.h)]
    return col < 0 || row < 0 || col >= cols || row >= rows ? null : row * cols + col
  }
  /** Where a flock waits: the feet of its first dove. */
  function outside(i: number): Point {
    if (!view) return { x: 0, y: 0 }
    const many = now.house.flocks.length
    if (view.tall)
      return {
        x: (i % 2 ? 356 : 16) + gap / 2,
        y: wall.y + wall.h * now.house.rows + 96 + Math.floor(i / 2) * 90,
      }
    const half = Math.ceil(many / 2)
    const [left, k] = [i < half, i < half ? i : i - half]
    const step = Math.min(92, 332 / Math.max(1, half - 1))
    const y = 144 + k * step
    return left
      ? { x: Math.max(view.left + 16, -64) + gap / 2, y }
      : { x: Math.min(view.right - 16, 1164) - (sizeOf(i) - 0.5) * gap, y }
  }

  // ── what stays where it is, for this window and this evening ──
  function lay(): void {
    if (!view) return
    const { rows, cols } = now.house
    const w = view.tall ? Math.min(64, 570 / cols) : cols > 9 ? 60 : 64
    const h = view.tall ? 96 : Math.min(108, 376 / rows)
    wall = {
      x: (view.tall ? 320 : 550) - (w * cols) / 2,
      y: view.tall ? 128 + (4 - rows) * 66 : 92 + (376 - h * rows) / 2,
      ...{ w, h, size: Math.min(0.9, h / 106, w / 66) },
    }
    gap = view.tall ? 44 : Math.min(40, (wall.x - 48 - Math.max(view.left + 16, -64)) / 6)
    back.innerHTML = farm(view, view.tall ? 560 : 330) + house(view)
    night.innerHTML =
      rect(view.left - 10, view.top - 10, view.right - view.left + 20, view.bottom - view.top + 20, 0, { fill: 'rgba(28,38,95,.42)', w: 0 }) + // prettier-ignore
      STARS.map((k, i) =>
        star(
          (view?.left ?? 0) + ((view?.right ?? 0) - (view?.left ?? 0)) * k,
          (view?.top ?? 0) + (view?.tall ? 118 : 74) + ((i * 37) % 60),
          i % 2 ? 8 : 13,
        ),
      ).join('')
    birds.innerHTML = ''
    flocks = now.house.flocks.map(() => ({
      g: stage.group(birds),
      has: '',
      shake: 0,
      from: null,
      t: 1,
      pop: 0,
    }))
    owls()
    draw()
  }
  function house(v: View): string {
    const { rows, cols } = now.house
    const [x, y, w, h] = [wall.x - 15, wall.y - 14, wall.w * cols + 30, wall.h * rows + 22]
    const mid = x + w / 2
    const peak = v.tall ? y - 118 : Math.max(y - 100, v.top - 24)
    const [a, b] = [x - (v.tall ? 16 : 26), x + w + (v.tall ? 16 : 26)]
    const arch = (hole: number): string => {
      const { x, y } = foot(hole)
      return `M${n(x - wall.w * 0.44)} ${n(y)}${way()}`
    }
    return (
      rect(mid - 32, y + h, 64, Math.max(20, v.bottom - y - h + 20), 0, {
        fill: '#d9b184',
        ink: '#a8784a',
        w: 5,
      }) +
      rect(x, y, w, h, 6, { fill: '#fffaf0', w: 6 }) +
      path(
        `M${n(a)} ${n(y + 6)}Q${n(mid - w * 0.2)} ${n(y - 32)} ${n(mid)} ${n(peak)}Q${n(mid + w * 0.2)} ${n(y - 32)} ${n(b)} ${n(y + 6)}Z`,
        { fill: '#dc6148', w: 6 },
      ) +
      rect(x - 10, y + h - 4, w + 20, 18, 8, { fill: '#c98d4c', w: 5 }) +
      path(Array.from({ length: rows * cols }, (_, i) => arch(i)).join(''), {
        fill: '#5a3a2c',
        w: 4.5,
      })
    )
  }
  /** The way into a hole, on from its left foot. */
  function way(): string {
    const [w, h] = [wall.w * 0.44, Math.min(wall.h - 20, 82)]
    return `v${n(-h + w)}a${n(w)} ${n(w)} 0 0 1 ${n(2 * w)} 0v${n(h - w)}Z`
  }
  const owls = (): void => {
    inside.innerHTML = now.house.owls
      .map((o) => {
        const { x, y } = foot(o)
        return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(wall.size)})">${owl(dark > 0.99)}</g>`
      })
      .join('')
  }

  // ── the flocks ──
  interface Flock {
    readonly g: SVGGElement
    has: string
    /** It flutters. */
    shake: number
    /** Let go of in the air, it flies to where it belongs, from there. */
    from: Point | null
    t: number
    pop: number
  }
  let flocks: Flock[] = []
  /** `home` is where it was lifted from. */
  let held: { i: number; p: Point; grab: number; home: Place } | null = null
  let picked: number | null = null
  /** How far night has fallen. */
  let dark = isFull(now) ? 1 : 0
  const perch = (long: number, i: number, w: number): string =>
    path(`M0 3H${n(long)}`, { w }) + path(`M0 3H${n(long)}`, { ink: colorOf(i)[0], w: w * 0.55 })
  /** A flock as it waits, sleeps or flies: its first dove's feet at 0. */
  function flock(i: number, mood: Mood | 'flies', beat = 0): string {
    const [size, c] = [sizeOf(i), colorOf(i)[0]]
    const waits = mood === 'waits' || mood === 'glad'
    const [step, k] = waits ? [gap, gap / 61] : [wall.w, wall.size]
    return (
      Array.from({ length: size }, (_, j) => {
        const up = mood === 'flies' ? Math.sin(beat + j * 1.7) : 0
        return `<g transform="translate(${n(j * step)} ${n(up * 4)}) scale(${k.toFixed(2)})">${mood === 'flies' ? flying(up, c) : dove(mood, c)}</g>`
      }).join('') +
      (mood === 'flies'
        ? ''
        : `<g transform="translate(${n(-step * 0.4)} ${waits ? 2 : 4})">${perch(step * (size - 0.2), i, waits ? 13 : 12)}</g>`)
    )
  }
  const set = (f: Flock, inner: string, key: string): void => {
    if (f.has !== key) f.g.innerHTML = inner
    f.has = key
  }
  function draw(): void {
    flocks.forEach((f, i) => {
      const at = now.at[i] ?? null
      const mood: Mood = at === null ? (picked === i ? 'glad' : 'waits') : dark > (i + 1) / (flocks.length + 1) ? 'sleeps' : 'sits' // prettier-ignore
      set(f, flock(i, mood), mood)
      f.g.setAttribute('visibility', held?.i === i || f.from ? 'hidden' : 'visible')
    })
    light()
    night.setAttribute('opacity', ease(dark).toFixed(2))
    sign.show(isFull(now) && !stage.reacting())
    label()
    move()
  }
  /** The holes a held flock would take; and with one picked, all those where there is room for it. */
  function light(): void {
    const some: number[] = []
    if (held) {
      const goal = goalOf(held)
      if (goal !== null) for (let k = 0; k < sizeOf(held.i); k++) some.push(goal + k)
    } else if (picked !== null) {
      const size = sizeOf(picked)
      for (const g of gaps(now)) if (g.many >= size) for (let k = 0; k < g.many; k++) some.push(g.from + k) // prettier-ignore
    }
    const key = `${held ? 'h' : 'p'}${some.join()}${n(wall.x)}`
    if (key === lamps) return
    lamps = key
    lit.innerHTML = some.length
      ? path(some.map((h) => `M${n(foot(h).x - wall.w * 0.44)} ${n(foot(h).y)}${way()}`).join(''), {
          fill: held ? '#8fd0f0' : '#b98a6c',
          w: 4.5,
        })
      : ''
  }
  let lamps = ''
  /** Where each is, this very moment. */
  function move(t = 0): void {
    flocks.forEach((f, i) => {
      const at = now.at[i] ?? null
      const p = at === null ? outside(i) : foot(at)
      const hop = picked === i && !host.calm ? Math.abs(Math.sin(t * 6)) * 9 : 0
      const x = p.x + Math.sin(f.shake * 38) * f.shake * 9
      f.g.setAttribute('transform', `translate(${n(x)} ${n(p.y - hop - Math.sin(f.pop * Math.PI) * 12)})`) // prettier-ignore
    })
  }
  function label(): void {
    keys.forEach((k, i) => {
      const size = sizeOf(i)
      k.on(dark === 0)
      k.node.hidden = !size
      if (!size) return
      const at = now.at[i] ?? null
      const { x, y } = at === null ? outside(i) : place(at)
      if (at === null) k.at(x - gap / 2, y - 58, gap * size, 68)
      else k.at(x, y, wall.w * size, wall.h)
      const where =
        at === null ? 'waiting' : `in row ${String(Math.floor(at / now.house.cols) + 1)}`
      k.name(`${String(size)} doves in ${colorOf(i)[1]} scarves, ${where}`)
      k.pressed(picked === i)
    })
    const free = gaps(now)
    room.forEach((k, j) => {
      const g = free[j]
      const size = picked === null ? 0 : sizeOf(picked)
      k.node.hidden = !g || picked === null
      if (!g) return
      k.at(place(g.from).x, place(g.from).y, wall.w * g.many, wall.h)
      k.name(
        `Row ${String(Math.floor(g.from / now.house.cols) + 1)}, ${String(g.many)} free ${g.many === 1 ? 'hole' : 'holes'} side by side${size > g.many ? ': too few' : ''}`,
      )
    })
  }
  const tells = (): string => {
    const { rows, owls, flocks: all } = now.house
    const free = Array.from({ length: rows }, (_, r) =>
      gaps(now)
        .filter((g) => Math.floor(g.from / now.house.cols) === r)
        .map((g) => String(g.many))
        .join(' and '),
    )
    const out = all.filter((_, i) => now.at[i] === null)
    return `${out.length ? (out.length === 1 ? `A flock of ${out.join('')} waits. ` : `Flocks of ${out.join(', ')} wait. `) : ''}Free holes side by side: ${free.map((f, r) => `row ${String(r + 1)}, ${f || 'none'}`).join('; ')}.${owls.length ? ` ${String(owls.length)} ${owls.length === 1 ? 'owl is' : 'owls are'} asleep.` : ''}`
  }

  // ── moves ──
  let saved = write(now)
  function keep(): void {
    const text = write(now)
    if (text !== saved) host.write(text)
    saved = text
  }
  /** The nearest place in the row at `y` where the whole flock goes, for its first dove at `x`. */
  function target(i: number, x: number, y: number): number | null {
    const { rows, cols } = now.house
    const row = Math.floor((y - wall.y) / wall.h)
    const from = (x - wall.x) / wall.w - 0.5
    if (row < 0 || row >= rows) return null
    let best: number | null = null
    let least = REACH
    for (let c = 0; c < cols; c++)
      if (Math.abs(c - from) < least && fits(now, i, row * cols + c)) {
        best = row * cols + c
        least = Math.abs(c - from)
      }
    return best
  }
  /** Where a tap in a free hole puts a whole flock: its middle there, or as near as the holes beside it let it be. */
  function round(i: number, p: Point): Place {
    const [hole, size] = [holeAt(p), sizeOf(i)]
    const free = gaps(now).find((g) => hole !== null && hole >= g.from && hole < g.from + g.many)
    if (hole === null || !free || free.many < size) return null
    const first = hole - Math.floor((size - 1) / 2)
    return Math.max(free.from, Math.min(free.from + free.many - size, first))
  }
  /** Held, the flock is a little over the finger: where its first dove's feet are. */
  const inHand = (h: NonNullable<typeof held>): Point => ({
    x: h.p.x - h.grab * wall.w,
    y: h.p.y + 2,
  })
  const goalOf = (h: NonNullable<typeof held>): number | null =>
    target(h.i, inHand(h).x, inHand(h).y - wall.h * 0.36)
  /** In it goes, or it flutters and goes back out. `before` is where it slept, if it did. */
  function settle(i: number, to: Place, from: Point | null, before = now.at[i] ?? null): void {
    const f = flocks[i]
    now = put(now, i, to)
    keep()
    if (f && !host.calm) {
      if (to === null) {
        f.shake = 1
        f.from = from
        f.t = 0
      } else f.pop = 1
    }
    host.play(to === null ? 'flap' : 'coo')
    if (isFull(now)) return fall()
    stage.say(
      to !== null
        ? `${String(sizeOf(i))} doves sleep in row ${String(Math.floor(to / now.house.cols) + 1)}. ${tells()}`
        : before === null
          ? `They don’t fit there. ${tells()}`
          : `${String(sizeOf(i))} doves are out again. ${tells()}`,
    )
    draw()
    stage.wake()
  }
  /** CG-303: night falls. */
  function fall(): void {
    picked = held = null
    stage.say(
      `Everybody is in, and no hole is empty. Night falls, and the doves tuck in their heads.${now.house.owls.length ? ' An owl opens its eyes.' : ''}`,
    )
    const steps: Step[] = [
      {
        at: 0.35,
        for: 1.7,
        show: (t) => {
          dark = Math.max(0.001, t)
          draw()
        },
        sound: () => host.play('coo'),
      },
      { at: 1.2, sound: () => host.play('coo') },
      {
        at: 2.1,
        show: () => {
          owls()
        },
        sound: () => host.play('star'),
      },
      { at: 2.3 },
    ]
    stage.react(steps, () => {
      dark = 1
      owls()
      draw()
    })
    draw()
  }

  // ── by hand ──
  let lift: { i: number; grab: number } | null = null
  /** Which flock is under a finger, and which of its doves, counted from the first. */
  function under(p: Point): { i: number; grab: number } | null {
    const hole = holeAt(p)
    if (hole !== null) {
      // whoever sleeps is touched in their own holes and nowhere else
      const i = sleeper(now, hole)
      const at = now.at[i] ?? null
      if (at === null) return null
      const along = (p.x - foot(at).x) / wall.w
      return { i, grab: Math.max(0, Math.min(sizeOf(i) - 1, along)) }
    }
    const more = Math.max(0, (48 * stage.view().dp - 62) / 2)
    for (let i = flocks.length - 1; i >= 0; i--) {
      if ((now.at[i] ?? null) !== null) continue
      const a = outside(i)
      const [size, along] = [sizeOf(i), (p.x - a.x) / gap]
      if (along > -0.7 && along < size - 0.3 && p.y > a.y - 56 - more && p.y < a.y + 12 + more)
        return { i, grab: Math.max(0, Math.min(size - 1, along)) }
    }
    return null
  }
  const choose = (i: number | null): void => {
    picked = picked === i ? null : i
    host.play('tick')
    if (picked !== null) {
      host.begun()
      stage.say(`${String(sizeOf(picked))} doves. Choose a row for them. ${tells()}`)
    }
    draw()
    stage.wake()
  }
  stage.finger({
    down(p) {
      if (sign.hit(p) || isFull(now)) return
      lift = under(p)
      if (lift || picked === null) return
      const i = picked
      picked = null
      settle(i, round(i, p), null)
    },
    move(p) {
      if (!lift) return
      if (!held) {
        host.begun()
        host.play('pop')
        picked = null
        held = { ...lift, p, home: now.at[lift.i] ?? null }
        now = put(now, lift.i, null)
        draw()
      }
      held.p = p
      light()
    },
    up(_, far) {
      const [h, l] = [held, lift]
      held = lift = null
      if (h) return settle(h.i, goalOf(h), inHand(h), h.home)
      if (!l || far) return
      const at = now.at[l.i] ?? null
      if (at !== null) settle(l.i, null, foot(at))
      else choose(l.i)
    },
    cancel() {
      const h = held
      held = lift = null
      if (!h) return
      // nobody let go of it: it is where it was
      now = put(now, h.i, h.home)
      const f = flocks[h.i]
      if (f && h.home === null && !host.calm) {
        f.from = inHand(h)
        f.t = 0
      }
      draw()
    },
  })
  const keys = Array.from({ length: LATER.flocks[1] }, (_, i) =>
    stage.key('', () => {
      const at = now.at[i] ?? null
      if (at !== null) settle(i, null, foot(at))
      else choose(i)
    }),
  )
  /** For whoever has no finger on it: every stretch of free holes, to be filled from its left end. */
  const room = Array.from({ length: 16 }, (_, j) =>
    stage.key('', () => {
      const [g, i] = [gaps(now)[j], picked]
      if (!g || i === null) return
      picked = null
      settle(i, fits(now, i, g.from) ? g.from : null, null)
    }),
  )

  if (isFull(now)) host.begun()
  stage.frame((dt, t) => {
    let busy = false
    const wings: string[] = []
    const fly = (i: number, p: Point): void => {
      wings.push(`<g transform="translate(${n(p.x)} ${n(p.y)})">${flock(i, 'flies', host.calm ? 0 : t * 22)}</g>`) // prettier-ignore
    }
    flocks.forEach((f, i) => {
      const calm = host.calm
      f.shake = calm ? 0 : Math.max(0, f.shake - dt * 1.8)
      f.pop = calm ? 0 : Math.max(0, f.pop - dt * 3.4)
      busy ||= f.shake > 0 || f.pop > 0
      if (f.from) {
        f.t = calm ? 1 : near(f.t, 1.02, dt, 9)
        if (f.t >= 1) {
          f.from = null
          draw()
        } else {
          const to = outside(i)
          fly(i, {
            x: f.from.x + (to.x - f.from.x) * f.t,
            y: f.from.y + (to.y - f.from.y) * f.t,
          })
        }
        busy = true
      }
    })
    if (held) fly(held.i, inHand(held))
    if (wings.length || air.firstChild) air.innerHTML = wings.join('')
    move(t)
    // till one is taken along, the first flock hops now and then (TG-25)
    if (!host.calm && now === NEW && !held && picked === null) {
      const f = flocks[0]
      if (f && t % 3 < 0.7) f.pop = Math.max(f.pop, 1 - (t % 3) / 0.7)
      return true
    }
    return busy || !!held || (picked !== null && !host.calm)
  })

  return stage.game({
    rest() {
      stage.hurry()
    },
  })
}
