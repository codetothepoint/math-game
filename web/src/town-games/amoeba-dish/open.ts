// The amoeba dish up close (specs/games/w09-growth.md GG-101 to GG-108). We look down into the cabinet in the
// Culture Room's wall, with its door open.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { amoeba, cabinet, dial, dropper } from '../hollow.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  again,
  count,
  made,
  move,
  NEW,
  next as nextDish,
  read,
  ROOM,
  shortest,
  undo,
  write,
} from './dish.ts'

interface Layout {
  readonly size: readonly [number, number]
  /** Where the cabinet's back wall ends and its shelf begins, and where its door does, or the shelf's front edge. */
  readonly back: number
  readonly ends: { readonly door?: number; readonly front?: number }
  readonly dish: Point & { readonly r: number }
  readonly card: Point
  readonly slate: Point
  readonly note: Point
  /** Where the dropper lies, and how it is turned. */
  readonly lies: Point & { readonly turn: number }
  readonly dial: Point & { readonly r: number }
}
const WIDE: Layout = {
  size: [1120, 700],
  back: 84,
  ends: { door: 684 },
  dish: { x: 350, y: 390, r: 282 },
  card: { x: 822, y: 172 },
  slate: { x: 1012, y: 172 },
  note: { x: 350, y: 673 },
  lies: { x: 612, y: 132, turn: 8 },
  dial: { x: 58, y: 146, r: 50 },
}
const TALL: Layout = {
  size: [680, 1100],
  back: 236,
  ends: { front: 834 },
  dish: { x: 340, y: 520, r: 288 },
  card: { x: 178, y: 140 },
  slate: { x: 502, y: 140 },
  note: { x: 340, y: 816 },
  lies: { x: 622, y: 384, turn: 6 },
  dial: { x: 58, y: 772, r: 50 },
}
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
/** Seconds that the dropper takes over one, and that they dance. */
const [LIFTS, DANCE] = [0.62, 4.2]
/** For so many seconds a made number can't be tapped away, so that quick tapping doesn't hide it (TG-26). */
const SEEN = 1.1

interface Cell {
  readonly g: SVGGElement
  readonly face: number
  x: number
  y: number
  s: number
  /** Seconds since it came apart from another. */
  born: number
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let dish = was ?? NEW
  let played = was !== null
  let l: Layout = WIDE

  const stage = makeStage(box, host, {
    name: 'Amoeba dish',
    wide: WIDE.size,
    tall: TALL.size,
    over: 30,
    layout(v) {
      l = v.tall ? TALL : WIDE
      const { x, y, r } = l.dish
      ground.innerHTML =
        cabinet(v, l.back, l.ends) +
        dial(l.dial.x, l.dial.y, l.dial.r) +
        // the clip that holds the dropper
        `<g transform="translate(${String(l.lies.x)} ${String(l.lies.y)}) rotate(${String(l.lies.turn)})">` +
        rect(-28, -86, 56, 20, 8, { fill: '#aab4bf', w: 4 }) +
        '</g>'
      glass.innerHTML =
        oval(x, y + 12, r + 4, r + 4, { fill: '#d3c096', w: 0 }) +
        oval(x, y, r, r, { fill: '#cfe6e6', w: 6 }) +
        oval(x, y, r - 20, r - 20, { fill: '#fbeccb', ink: '#8db9bd', w: 5 })
      shine.innerHTML = path(
        `M${String(x - r * 0.82)} ${String(y - r * 0.36)}A${String(r * 0.9)} ${String(r * 0.9)} 0 0 1 ${String(x - r * 0.3)} ${String(y - r * 0.84)}`,
        { ink: '#ffffff', w: 9 },
      )
      if (v.tall) {
        split.at(20, 848, 312, 94)
        lift.at(348, 848, 312, 94)
        back.at(20, 966, 176, 80)
        over.at(214, 966, 200, 80)
        other.at(432, 966, 228, 80)
      } else {
        split.at(724, 282, 376, 90)
        lift.at(724, 387, 376, 90)
        back.at(724, 500, 176, 76)
        over.at(914, 500, 186, 76)
        other.at(724, 606, 376, 76)
      }
      dishKey.at(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4)
      write2()
      settle()
    },
  })
  const ground = stage.group()
  const glass = stage.group()
  const life = stage.group()
  const shine = stage.group()
  const papers = stage.group()
  const note = stage.group()
  const tool = stage.group(undefined, dropper())
  const guest = stage.group() // the one that is being lifted out

  const dishKey = stage.key('', () => {
    if (made(dish)) next()
    else divide()
  })
  const split = makeSign(stage, 'Split them all', 'Split them all', divide, { fill: '#bfe3d6' })
  const lift = makeSign(stage, 'Lift one out', 'Lift one out', () => {
    takeOut()
  })
  const back = makeSign(stage, 'Undo', 'Undo the last move', () => {
    if (dish.past.length < 2) return void host.play('tick')
    change(undo(dish), 'squeak')
    stage.say(`Back to ${amount()}.`)
  })
  const over = makeSign(stage, 'Start over', 'Start over with one', () => {
    if (dish.past.length < 2 && count(dish) === 1) return void host.play('tick')
    change(again(dish), 'squeak')
    stage.say(`One amoeba again. The card says ${String(dish.want)}.`)
  })
  const other = makeSign(stage, 'New number', 'Another number', next)

  // ── drawing ──
  const cells: Cell[] = []
  let made3 = 0 // how many have been drawn in all, so that each has a face of its own
  const size = (n: number): number => Math.min(3.4, (l.dish.r / 28) * (1.42 / Math.sqrt(n + 1.6)))
  const seat = (i: number, n: number): Point => {
    const r = n === 1 ? 0 : (l.dish.r - 52) * Math.sqrt((i + 0.5) / n)
    const a = i * GOLDEN + 0.5
    return { x: l.dish.x + Math.cos(a) * r, y: l.dish.y + Math.sin(a) * r }
  }
  function cell(p: Point, s: number, born: number): Cell {
    const face = made3++
    const g = stage.group(life, amoeba(face, made(dish) ? 'glad' : 'ok'))
    return { g, face, x: p.x, y: p.y, s, born }
  }
  function faces(): void {
    for (const c of cells) c.g.innerHTML = amoeba(c.face, made(dish) ? 'glad' : 'ok')
  }
  /** As many as there are, each new one out of another. */
  function fit(): void {
    const n = count(dish)
    while (cells.length > n) cells.pop()?.g.remove()
    const [old, parents] = [cells.length, [...cells]]
    while (cells.length < n) {
      const from = parents[cells.length - old] ?? parents[0]
      cells.push(cell(from ?? l.dish, from?.s ?? size(n), old ? 0 : 9))
    }
    faces()
    if (host.calm) settle()
  }
  /** Each where it is going. */
  function settle(): void {
    const n = cells.length
    cells.forEach((c, i) => {
      Object.assign(c, seat(i, n), { s: size(n), born: 9 })
    })
    draw(0)
  }
  function write2(): void {
    const { card: c, slate: s } = l
    const ok = made(dish)
    papers.innerHTML =
      `<g transform="rotate(-2 ${String(c.x)} ${String(c.y)})">` +
      rect(c.x - 84, c.y - 66, 168, 148, 8, { fill: ok ? '#c9ebbd' : '#fffaf0' }) +
      rect(c.x - 26, c.y - 82, 52, 26, 6, { fill: '#aab4bf', w: 4 }) +
      word(c.x, c.y - 30, 28, 'Make', '#6b5a4a') +
      word(c.x, c.y + 36, 74, String(dish.want), '#2f3d52') +
      word(c.x, c.y + 68, 28, 'amoebas', '#6b5a4a') +
      '</g>' +
      path(
        `M${String(s.x - 40)} ${String(s.y - 66)}L${String(s.x)} ${String(s.y - 90)}L${String(s.x + 40)} ${String(s.y - 66)}`,
        { w: 4 },
      ) +
      oval(s.x, s.y - 91, 7, 7, { fill: '#aab4bf', w: 4 }) +
      rect(s.x - 90, s.y - 68, 180, 152, 12, { fill: '#a5744f' }) +
      rect(s.x - 76, s.y - 54, 152, 124, 6, { fill: '#2f4a58', w: 4 }) +
      word(s.x, s.y - 24, 26, 'In the dish', '#cfe6e6') +
      word(s.x, s.y + 56, 84, String(count(dish)), '#fffaf0')
    note.innerHTML =
      ok && !shortest(dish)
        ? rect(l.note.x - 204, l.note.y - 25, 408, 50, 14, { fill: '#fffaf0' }) +
          word(l.note.x, l.note.y + 10, 30, 'There’s a shorter way, too')
        : ''
    label()
  }
  const amount = (n = count(dish)): string => `${String(n)} ${n === 1 ? 'amoeba' : 'amoebas'}`
  function label(): void {
    dishKey.name(
      `A dish with ${amount()}. The card says ${String(dish.want)}. ${made(dish) ? 'Made. Another number' : 'Split them all'}`,
    )
  }

  // ── moves ──
  function change(to: typeof dish, sound: 'split' | 'drip' | 'squeak' | 'mix'): void {
    dish = to
    played = true
    host.write(write(dish))
    host.play(sound)
    dance = 0
    fit()
    write2()
    stage.wake()
  }
  function after(said: string): void {
    if (!made(dish)) return void stage.say(said)
    stage.react([{ at: SEEN }], undefined, SEEN)
    cheer = 1.4
    host.play('star')
    if (shortest(dish)) {
      dance = DANCE
      if (!host.calm) host.play('dance')
      stage.say(`${said} Just what the card says, and no way there is shorter. They dance.`)
    } else stage.say(`${said} Just what the card says. There’s a shorter way, too.`)
    stage.wake()
  }
  function divide(): void {
    if (made(dish)) return next()
    const to = move(dish, 'split')
    if (!to) {
      bulge = 1
      host.play('squeak')
      stage.wake()
      return void stage.say(`There is no room to split them all: a dish holds ${String(ROOM)}.`)
    }
    change(to, 'split')
    after(`They all split. ${amount()}.`)
  }
  function takeOut(which = cells.length - 1): void {
    if (made(dish)) return next()
    const to = move(dish, 'lift')
    if (!to) {
      bulge = 1
      host.play('squeak')
      stage.wake()
      return void stage.say('That is the only one left, and it stays.')
    }
    const [gone] = cells.splice(which, 1)
    if (gone) {
      guest.innerHTML = amoeba(gone.face, 'glad')
      lifted = { x: gone.x, y: gone.y, s: gone.s, t: 0 }
      gone.g.remove()
    }
    change(to, 'drip')
    after(`One is lifted out. ${amount()}.`)
  }
  function next(): void {
    change(nextDish(Math.random, dish.want), 'mix')
    stage.say(`One amoeba, and another card: ${String(dish.want)}.`)
  }

  // ── by hand ──
  let hand: { readonly i: number; p: Point } | null = null
  let pulls: Point | null = null // the dropper, on its way to the dish
  let start: Point | null = null
  const inside = (p: Point): boolean => Math.hypot(p.x - l.dish.x, p.y - l.dish.y) < l.dish.r
  /** The dropper lies along a line up from its tip. */
  const onTool = (p: Point): boolean => {
    const { x, y, turn } = l.lies
    const [a, up] = [(turn * Math.PI) / 180, 110]
    return Math.hypot(p.x - x - Math.sin(a) * up, p.y - y + Math.cos(a) * up) < 90
  }
  stage.finger({
    down(p) {
      start = p
      const i = cells.findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) < Math.max(22, c.s * 14))
      hand = i >= 0 && !made(dish) ? { i, p } : null
      pulls = null
    },
    move(p) {
      if (!hand && start && !made(dish) && onTool(start)) {
        pulls = p
        lifted = null
        host.begun()
        played = true
        return void stage.wake()
      }
      if (!hand) return
      hand.p = p
      host.begun()
      played = true
      stage.wake()
    },
    up(p, far) {
      const [mine, from, tool2] = [hand, start, pulls]
      hand = start = pulls = null
      if (mine && far) {
        const c = cells[mine.i]
        if (c && !inside(p)) {
          Object.assign(c, p)
          takeOut(mine.i)
        }
        return void stage.wake()
      }
      if (tool2 && far) {
        // let go over the dish, it takes the one that is nearest
        const away = cells.map((c) => Math.hypot(c.x - p.x, c.y - p.y))
        if (inside(p)) takeOut(away.indexOf(Math.min(...away)))
        return void stage.wake()
      }
      if (!from || far || [split, lift, back, over, other].some((s) => s.hit(p))) return
      if (made(dish)) next()
      else if (inside(p)) divide()
      else if (onTool(p)) takeOut()
      else host.play('tick')
    },
    cancel() {
      hand = start = pulls = null
    },
  })

  let [bulge, cheer, dance] = [0, 0, 0]
  let lifted: { x: number; y: number; s: number; t: number } | null = null
  function draw(t: number): void {
    const n = cells.length
    cells.forEach((c, i) => {
      const held = hand?.i === i ? hand.p : null
      const p = held ?? c
      const young = Math.max(0, 1 - c.born / 0.45)
      const slow = host.calm ? 0 : Math.sin(t * 1.7 + c.face * 1.3)
      // under reduce motion they are big for a moment, and then as they were
      const puff = 1 + (host.calm ? Number(bulge > 0) * 0.2 : Math.sin(bulge * Math.PI) * 0.28)
      let [dx, dy, turn] = [0, 0, slow * 7]
      if (!host.calm && cheer > 0) dy = -Math.abs(Math.sin(t * 9 + i)) * 11 * Math.min(1, cheer)
      if (!host.calm && dance > 0) {
        // round the dish, the inner ones one way and the outer ones the other
        const u = ease(Math.min(1, dance, DANCE - dance))
        const [rx, ry] = [c.x - l.dish.x, c.y - l.dish.y]
        const a = Math.sin((DANCE - dance) * 1.5) * 0.7 * u * (i < n / 2 ? 1 : -1)
        dx = rx * Math.cos(a) - ry * Math.sin(a) - rx
        dy += rx * Math.sin(a) + ry * Math.cos(a) - ry - Math.abs(Math.sin(t * 7 + i * 0.7)) * 9 * u
        turn = Math.sin(t * 7 + i) * 24 * u
      }
      const [sx, sy] = [c.s * puff * (1 + young * 0.35), c.s * puff * (1 - young * 0.25)]
      c.g.setAttribute(
        'transform',
        `translate(${(p.x + dx).toFixed(1)} ${(p.y + dy).toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`,
      )
    })
    const { x, y, turn } = l.lies
    let at = { x, y, turn }
    if (pulls) at = { x: pulls.x, y: pulls.y + 8, turn: turn / 2 }
    if (lifted) {
      // over to the one it takes, down, and up and away with it
      const v = Math.min(1, lifted.t / LIFTS)
      const u = ease(1 - v)
      at = {
        x: lifted.x + (x - lifted.x) * (1 - u),
        y: lifted.y - 8 + (y - lifted.y + 8) * (1 - u),
        turn: turn * (1 - u),
      }
      const small = lifted.s * (1 - v)
      guest.setAttribute(
        'transform',
        `translate(${at.x.toFixed(1)} ${(at.y - 20 * v).toFixed(1)}) scale(${Math.max(0.01, small).toFixed(3)})`,
      )
    }
    guest.setAttribute('visibility', lifted ? 'visible' : 'hidden')
    tool.setAttribute(
      'transform',
      `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${at.turn.toFixed(1)}) scale(.86)`,
    )
  }

  fit()
  settle()
  write2()
  if (made(dish)) host.begun() // there is nothing left to grow
  stage.frame((dt, t) => {
    const n = cells.length
    let busy = hand !== null || pulls !== null
    cells.forEach((c, i) => {
      const [to, s] = [seat(i, n), size(n)]
      c.born += dt
      if (host.calm) Object.assign(c, to, { s })
      else {
        c.x = near(c.x, to.x, dt, 7)
        c.y = near(c.y, to.y, dt, 7)
        c.s = near(c.s, s, dt, 9)
      }
      busy ||= Math.hypot(c.x - to.x, c.y - to.y) > 0.5
    })
    bulge = Math.max(0, bulge - dt * 2.2)
    cheer = Math.max(0, cheer - dt)
    dance = Math.max(0, dance - dt)
    if (lifted && (lifted.t += dt) > (host.calm ? 0 : LIFTS)) lifted = null
    // until something is done, the first one looks as if it is about to split (TG-25)
    if (!played && !host.calm && Math.sin(t * 1.5) > 0.5)
      bulge = Math.max(bulge, 0.5 + 0.2 * Math.sin(t * 9))
    draw(t)
    return !host.calm || busy || bulge > 0 || lifted !== null
  })

  return stage.game({
    rest() {
      hand = start = pulls = null
      lifted = null
      dance = cheer = 0
      stage.hurry()
      settle()
    },
  })
}
