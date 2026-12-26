// Bulk Bins up close (specs/stalls/w04-bulk-bins.md): a long trough marked in pounds with a gate in it, a chute full of oats, and
// everybody who is waiting for theirs.
import { box, oval, path } from '../../town-games/draw.ts'
import { ease, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind as ShopKind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { cap, frac, fracWide, GIVEN, MADE, mixed, move, plaque, sign, wall } from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { ANIMALS, confetti, mouse, sack, type Animal } from './animals.ts'
import { art } from './lessons.ts'
import { helpings, judge, ROUNDS, served, total, type Order, type Verdict } from './rounds.ts'
import { LESSONS, NAME, OPENING, RESULT } from './words.ts'

/** Each customer's own colour, in their sack and in the trough (BB-10). */
const COLOURS = [
  '#e8628f',
  '#3f9fd8',
  '#f2a93b',
  '#6fbb63',
  '#a37be0',
  '#e8734a',
  '#2fb0a0',
  '#d9c12f',
  '#c98ad6',
] as const
const HOLD = 0.4
const NEXT = 0.09
const s1 = (v: number): string => v.toFixed(1)

function plan(at: Layout, round: Order) {
  const { play, corner, shape, view } = at
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  const n = helpings(round).length
  const finger = 49 * view.dp
  const board: Rect = {
    x: play.x + play.w * (tall ? 0.02 : 0.12),
    y: play.y + 8,
    w: play.w * (tall ? 0.96 : 0.76),
    h: tall ? 108 : 84,
  }
  // From the bottom: the gate's two buttons, the pounds' numbers, the trough, and room over it for the flag.
  const keyH = Math.max(66, finger)
  const keyW = Math.max(92, finger * 1.35)
  const keysY = play.y + play.h - keyH - (wide ? 12 : 18)
  const troughH = tall ? 92 : 66
  const trough: Rect = {
    x: play.x + (tall ? 30 : 46),
    y: (wide ? Math.min(keysY, corner.y - 2) : keysY) - 46 - troughH,
    w: play.w - (tall ? 60 : 92),
    h: troughH,
  }
  const strip = 62
  const crowd: Rect = {
    x: play.x,
    y: board.y + board.h + 8,
    w: play.w,
    h: trough.y - strip - board.y - board.h - 12,
  }
  // In as many rows as make them biggest.
  const size = (r: number): number =>
    Math.min(1.6, crowd.w / Math.ceil(n / r) / 104, crowd.h / r / 128)
  const rows = [1, 2, 3].reduce((best, r) => (size(r) > size(best) + 0.04 ? r : best))
  const most = Math.ceil(n / rows)
  const k = size(rows)
  const spot = (i: number): Point => {
    const row = Math.floor(i / most)
    const count = row === rows - 1 ? n - most * row : most
    const gap = Math.min(crowd.w / most, 104 * k * 1.25)
    return {
      x: crowd.x + crowd.w / 2 + ((i % most) - (count - 1) / 2) * gap,
      y: crowd.y + crowd.h - 6 - (rows - 1 - row) * (crowd.h / rows),
    }
  }
  const middle = wide ? (play.x + corner.x) / 2 : play.x + play.w / 2
  const back: Rect = { x: middle - keyW - 60, y: keysY, w: keyW, h: keyH }
  const on: Rect = { x: middle + 60, y: keysY, w: keyW, h: keyH }
  const marks = round.pounds * round.d
  const to = (p: number): number => trough.x + (trough.w * p) / marks
  return { board, trough, crowd, spot, k, back, on, marks, to, strip, tall, wide }
}

function room(at: Layout): string {
  const { view, shape } = at
  return wall(view, view.bottom - (shape === 'wide' ? 66 : 120), {
    wall: '#f3d9a0',
    stripe: '#f8e4b8',
    panel: '#b5533f',
    groove: '#8f3c2c',
    floor: '#a9714a',
  })
}

function make(shop: Shop): ShopGame<Order> {
  const { stage } = shop
  const [boardG, crowdG, troughG, gateG, keysG, partyG] = Array.from({ length: 6 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Order | null = null
  /** Where the gate is, in marks from the start. */
  let at = 0
  let who: Animal[] = []
  let held: { x: number; from: number; last: number } | null = null
  let press: { by: number; wait: number; ran: boolean } | null = null
  let end: Verdict | null = null
  // What the result shows: the oats running in, how many are served, the gate lifting, and why.
  let run = 0
  let done = 0
  let why = 0
  let party = 0

  const p = () => {
    if (!round) throw new Error('no round')
    return plan(shop.at(), round)
  }
  const keyOn = stage.key(NAME.on, () => nudge(1))
  const keyBack = stage.key(NAME.back, () => nudge(-1))
  const keyOnPound = stage.key(NAME.onPound, () => nudge(round?.d ?? 1))
  const keyBackPound = stage.key(NAME.backPound, () => nudge(-(round?.d ?? 1)))

  /** BB-01: the order, with where the gate is in its blank. */
  function drawBoard(): void {
    const now = round
    if (!now) return
    const { board: b, tall } = p()
    const y = b.y + b.h / 2
    // Every piece with its width, so that the whole of it can be fitted to the board.
    type Piece = readonly [wide: number, draw: (x: number, size: number) => string]
    const text = (t: string, w: number, k = 1.25, ink = GIVEN): Piece => [
      w,
      (x, size) => sign(x, y, t, size * k, ink),
    ]
    const pieces: Piece[] = []
    now.kinds.forEach((kind, i) => {
      if (i) pieces.push(text('+', 0.95, 1.05))
      pieces.push(text(String(kind.count), 0.8, 1.35), text('×', 0.8, 1.1), [
        fracWide(kind.n, now.d, 1),
        (x, size) => frac(x, y, [kind.n, now.d], size),
      ])
    })
    pieces.push(text('=', 1, 1))
    const value = (v: number, ink: string): Piece => {
      const [whole, rest] = [Math.floor(v / now.d), v % now.d]
      const wide = whole && rest ? 2.3 : 1.5
      return [
        wide,
        (x, size) =>
          whole === 0 && rest === 0
            ? sign(x, y, '0', size * 1.35, ink)
            : mixed(x, y, v, now.d, size, ink),
      ]
    }
    if (why > 0 && end === 'right') {
      pieces.push([
        fracWide(total(now), now.d, 1),
        (x, size) => frac(x, y, [total(now), now.d], size, MADE),
      ])
      pieces.push(text('=', 1, 1), value(at, MADE))
    } else if (at > 0 && why === 0) pieces.push(value(at, MADE))
    else
      pieces.push([
        1.9,
        (x, size) =>
          box(x - size * 0.8, y - size * 0.85, size * 1.6, size * 1.7, 10, {
            ink: '#b98a4a',
            w: 3.5,
            more: 'stroke-dasharray="8 8"',
          }),
      ])
    const all = pieces.reduce((sum, [w]) => sum + w, 0)
    const size = Math.min(tall ? 42 : 34, (b.w - 40) / all, b.h * 0.4)
    let x = b.x + (b.w - all * size) / 2
    let html =
      path(
        `M${s1(b.x + 40)} ${s1(b.y - 30)}V${s1(b.y + 4)}M${s1(b.x + b.w - 40)} ${s1(b.y - 30)}V${s1(b.y + 4)}`,
        { ink: '#8a5426', w: 5 },
      ) + plaque(b.x, b.y, b.w, b.h)
    for (const [w, draw] of pieces) {
      html += draw(x + (w * size) / 2, size)
      x += w * size
    }
    boardG.innerHTML = html
  }

  function drawCrowd(): void {
    const now = round
    if (!now) return
    const { spot, k } = p()
    const want = helpings(now)
    const got = served(now, at)
    let i = -1
    crowdG.innerHTML = now.kinds
      .flatMap((kind, j) => Array.from({ length: kind.count }, () => who[j]))
      .map((animal) => {
        i++
        const n = want[i] ?? 1
        const q = spot(i)
        const t = Math.max(0, Math.min(1, done - i))
        const fill = ((got[i] ?? 0) / n) * t
        const mood = t < 1 ? 'calm' : (got[i] ?? 0) === n ? 'glad' : 'sad'
        const hop =
          mood === 'glad' && done < want.length
            ? Math.sin(Math.min(1, done - i - 1) * Math.PI) * 9
            : 0
        const size = Math.max(17, 13.2 * (shop.at().view.dp / k))
        return move(
          q.x,
          q.y - hop,
          (animal?.draw(mood) ?? '') +
            sack(fill, COLOURS[i % COLOURS.length] ?? '#e8628f') +
            // What each of them wants is written on the sack.
            (fill > 0.35 ? '' : frac(0, -21, [n, now.d], Math.min(size, 19), '#5a3a14')),
          ` scale(${k.toFixed(3)})`,
        )
      })
      .join('')
  }

  function oats(x: number, y: number, w: number, h: number): string {
    if (w < 1) return ''
    let top = `M${s1(x)} ${s1(y + h)}V${s1(y + 7)}`
    const n = Math.max(1, Math.round(w / 16))
    for (let i = 0; i < n; i++) top += `q${s1(w / n / 2)} ${i % 2 ? '-7' : '-9'} ${s1(w / n)} 0`
    let grains = ''
    for (let gx = 9, i = 0; gx < w - 6; gx += 13, i++)
      grains += `M${s1(x + gx)} ${s1(y + 15 + ((i * 17) % Math.max(8, h - 24)))}l4 3`
    return (
      path(`${top}V${s1(y + h)}Z`, { fill: '#edc77e', ink: '#a8782f', w: 3 }) +
      path(grains, { ink: '#c1914a', w: 4 })
    )
  }
  function drawTrough(): void {
    const now = round
    if (!now) return
    const { trough: r, marks, to, tall } = p()
    const foot = r.y + r.h
    // The hopper at the start of it, and the trough on its legs.
    const mouth = r.x - 2
    let html =
      path(`M${s1(r.x + 26)} ${s1(foot)}v52M${s1(r.x + r.w - 26)} ${s1(foot)}v52`, {
        ink: '#5a2f14',
        w: 13,
      }) +
      box(r.x - 9, r.y - 2, r.w + 18, r.h + 9, 9, { fill: '#9a5f33', ink: '#5a2f14' }) +
      box(r.x, r.y, r.w, r.h, 3, { fill: '#5f3a1f', w: 0 }) +
      box(r.x - 16, foot + 7, r.w + 32, 34, 8, { fill: '#fffaf0', ink: '#5a2f14', w: 4 })
    const list = helpings(now)
    const got = served(now, at)
    if (end) {
      let from = 0
      let taken = 0
      list.forEach((n, i) => {
        const t = Math.max(0, Math.min(1, done - i))
        const colour = COLOURS[i % COLOURS.length] ?? ''
        const g = got[i] ?? 0
        if (t > 0) {
          if (g > 0)
            html += box(to(from), r.y + 3, to(from + g) - to(from), r.h - 6, 5, {
              fill: colour,
              ink: '#4a2810',
              w: 3,
            })
          // What was missing is only an outline.
          if (g < n && why > 0)
            html += box(to(from + g) + 2, r.y + 5, to(from + n) - to(from + g) - 4, r.h - 10, 5, {
              ink: colour,
              w: 4,
              more: `stroke-dasharray="8 8" opacity="${why.toFixed(2)}"`,
            })
          taken = Math.max(taken, from + g * t)
        }
        from += n
      })
      const x0 = to(taken)
      const x1 = to(at * run)
      html += oats(x0, r.y + 6, x1 - x0, r.h - 6)
      if (run < 1) {
        // Falling from the chute.
        html += path(`M${s1(mouth + 16)} ${s1(r.y - 24)}V${s1(foot - 8)}`, {
          ink: '#edc77e',
          w: 15,
        })
      }
    }
    let small = ''
    let big = ''
    let names = ''
    for (let i = 0; i <= marks; i++) {
      const x = to(i)
      if (i % now.d === 0) {
        big += `M${s1(x)} ${s1(foot - 26)}V${s1(foot + 5)}`
        names += sign(x, foot + 24, String(i / now.d), tall ? 26 : 23)
      } else small += `M${s1(x)} ${s1(foot - 13)}V${s1(foot + 1)}`
    }
    html +=
      path(small, { ink: 'rgba(255,244,214,.85)', w: Math.min(3, (r.w / marks) * 0.3) }) +
      path(big, { ink: '#fff4d6', w: 4.5 }) +
      names
    if (why > 0) html += totals(now)
    // The chute, over the start.
    const c = r.y - 28
    html +=
      path(
        `M${s1(mouth - 26)} ${s1(c - 28)}H${s1(mouth + 46)}L${s1(mouth + 27)} ${s1(c)}V${s1(c + 11)}H${s1(mouth + 3)}V${s1(c)}Z`,
        { fill: '#a9b8c6', ink: '#40505f' },
      ) + path(`M${s1(mouth - 15)} ${s1(c - 19)}h48`, { ink: '#dfe7ee', w: 5 })
    troughG.innerHTML = html
    const half = r.w / 2
    keyBackPound.at(r.x, r.y, half, r.h)
    keyOnPound.at(r.x + half, r.y, half, r.h)
    const live = shop.live()
    keyBackPound.on(live && at > 0)
    keyOnPound.on(live && at < marks)
  }
  /** BB-10: the total so far over the end of each helping; the last isn't written after a miss. */
  function totals(now: Order): string {
    const { trough: r, to } = p()
    const { dp } = shop.at().view
    const size = Math.max(19, 13.2 * dp)
    const list = helpings(now)
    let sum = 0
    let html = ''
    let free = r.x + 58
    const ends = list.map((n) => (sum += n))
    const last = ends.length - 1
    // The last one always has its room, so an earlier one gives way to it.
    const room = fracWide(ends[last] ?? 0, now.d, size) * 0.72
    ends.forEach((v, i) => {
      const x = to(v)
      const w = fracWide(v, now.d, size) * 0.72
      const final = i === last
      if (final && end !== 'right') return
      if (!final && (x - w / 2 < free || x + w / 2 > to(ends[last] ?? 0) - room / 2)) return
      if (end !== 'right' && Math.abs(x - to(at)) < 56) return
      free = x + w / 2 + 3
      html += frac(x, r.y - 33, [v, now.d], size, final ? '#c23b14' : GIVEN)
      html += path(`M${s1(x)} ${s1(r.y - 4)}v-5`, { w: 3 })
    })
    return `<g opacity="${why.toFixed(2)}">${html}</g>`
  }
  function drawGate(): void {
    const now = round
    if (!now) return
    const { trough: r, to } = p()
    const x = to(at)
    // Open, it lifts; afterwards it stands where it was, if that wasn't right.
    const gone = end === 'right' && why > 0
    if (gone) {
      gateG.innerHTML = ''
      return
    }
    const left = shop.at().play.x + 6
    const right = shop.at().play.x + shop.at().play.w - 6
    const [fw, fh] = [84, 58]
    // Beside the gate where there are mice before it.
    const fx = Math.max(left, Math.min(right - fw, end === 'over' ? x - 8 : x - fw / 2))
    const fy = r.y - fh - 6
    gateG.innerHTML =
      box(x - 7, r.y - 12, 14, r.h + 16, 5, { fill: '#e0564a', ink: '#6e1a12', w: 4 }) +
      path(`M${s1(x)} ${s1(r.y - 10)}L${s1(x - 9)} ${s1(r.y - 20)}H${s1(x + 9)}Z`, {
        fill: '#6e1a12',
        ink: '#6e1a12',
        w: 3,
      }) +
      box(fx, fy, fw, fh, 12, { fill: held ? '#fff1c4' : '#fffaf0', ink: '#6e1a12', w: 4.5 }) +
      (at === 0
        ? sign(fx + fw / 2, fy + fh / 2, '0', 30, MADE)
        : mixed(fx + fw / 2, fy + fh / 2, at, now.d, 22, MADE)) +
      oval(x, r.y + r.h * 0.5, 12, 17, { fill: '#ff8a7e', ink: '#6e1a12', w: 4 }) +
      path(
        `M${s1(x - 3)} ${s1(r.y + r.h * 0.5 - 7)}v14M${s1(x + 3)} ${s1(r.y + r.h * 0.5 - 7)}v14`,
        {
          ink: '#6e1a12',
          w: 2.5,
        },
      )
  }
  function drawKeys(): void {
    const { back, on, marks } = p()
    const live = shop.live()
    const arrow = (r: Rect, way: number): string => {
      const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
      return path(`M${s1(x + way * 12)} ${s1(y)}L${s1(x - way * 9)} ${s1(y - 16)}V${s1(y + 16)}Z`, {
        fill: '#fff',
        ink: '#fff',
        w: 5,
      })
    }
    keysG.innerHTML = end
      ? ''
      : cap(back, '#e8862f', '#a3551a', arrow(back, -1), live && at > 0) +
        cap(on, '#e8862f', '#a3551a', arrow(on, 1), live && at < marks)
    keyBack.at(back.x, back.y, back.w, back.h)
    keyOn.at(on.x, on.y, on.w, on.h)
    keyBack.on(live && at > 0)
    keyOn.on(live && at < marks)
    for (const k of [keyBack, keyOn, keyBackPound, keyOnPound]) k.node.hidden = end !== null
  }
  function drawParty(): void {
    const now = round
    if (!now || party <= 0) {
      partyG.innerHTML = ''
      return
    }
    const { trough: r, to } = p()
    const [x0, x1] = [to(total(now)), to(at)]
    // They leave the flag beside the gate in view.
    const last = x1 - 34
    const mid = (Math.min(x0 + 20, last) + last) / 2
    const w = Math.max(x1 - x0, 90)
    const many = Math.max(1, Math.min(5, Math.round((x1 - x0) / 34)))
    const inside = (x: number): number => Math.max(r.x + 24, Math.min(r.x + r.w - 24, x))
    let html = ''
    for (let i = 0; i < many; i++) {
      const x = inside(
        mid + (i - (many - 1) / 2) * Math.min(44, (last - x0 - 20) / Math.max(1, many - 1)),
      )
      const rise = ease(Math.min(1, party * 4 - i * 0.3 < 0 ? 0 : party * 4 - i * 0.3))
      html += move(
        x,
        r.y + 12 + (1 - rise) * 40,
        mouse(shop.calm ? 0.2 : party * 2.4, i),
        ` scale(${(0.4 + rise * 0.75).toFixed(2)})`,
      )
    }
    html += move(inside(mid), r.y - 4, confetti(party, Math.max(140, w), 130))
    partyG.innerHTML = html
  }
  function draw(): void {
    drawBoard()
    drawCrowd()
    drawTrough()
    drawGate()
    drawKeys()
    drawParty()
    shop.people([])
  }

  /** The gate goes to a mark: whoever moves it hears it click. */
  function put(next: number, tell = true): boolean {
    if (!shop.live() || !round) return false
    const to = Math.max(0, Math.min(p().marks, Math.round(next)))
    if (to === at) return false
    at = to
    shop.play('tick')
    drawBoard()
    drawGate()
    drawKeys()
    drawTrough()
    shop.changed()
    if (tell) shop.say(NAME.gate(at, round.d))
    return true
  }
  const nudge = (by: number): boolean => put(at + by)
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  const markAt = (x: number): number => {
    const { trough: r, marks } = p()
    return ((x - r.x) / r.w) * marks
  }
  const finger: Finger = {
    down(q) {
      held = press = null
      if (!shop.live() || !round) return
      const { trough: r, back, on, to, strip } = p()
      if (within(back, q, 4)) press = { by: -1, wait: HOLD, ran: false }
      else if (within(on, q, 4)) press = { by: 1, wait: HOLD, ran: false }
      if (press) {
        stage.wake()
        return
      }
      // The gate and its flag are taken where they are; elsewhere on the trough it comes to the finger.
      const x = to(at)
      const flag = q.y > r.y - strip - 8 && q.y < r.y + r.h + 40 && Math.abs(q.x - x) < 50
      if (flag) held = { x: q.x, from: at, last: at }
      else if (within({ ...r, h: r.h + 40 }, q, 14)) {
        held = { x: q.x, from: markAt(q.x), last: at }
        put(markAt(q.x), false)
      } else return
      drawGate()
    },
    move(q) {
      if (!held || !round) return
      const { trough: r, marks } = p()
      put(held.from + ((q.x - held.x) / r.w) * marks, false)
    },
    up() {
      const was = held
      const key = press
      held = press = null
      if (key && !key.ran) nudge(key.by)
      if (was && round) {
        drawGate()
        if (at !== was.last) shop.say(NAME.gate(at, round.d))
      }
    },
    cancel() {
      held = press = null
      if (round) drawGate()
    },
  }

  return {
    begin(next, work) {
      round = next
      const was = (work as { at?: unknown } | null | undefined)?.at
      at =
        typeof was === 'number' && Number.isInteger(was) && was >= 0 && was <= next.pounds * next.d
          ? was
          : 0
      who = shuffled(ANIMALS, shop.looks()).slice(0, next.kinds.length)
      held = press = end = null
      run = done = why = party = 0
    },
    told: () =>
      round
        ? `${NAME.order(
            round,
            who.map((a) => a.name),
          )}${at > 0 ? ` ${NAME.gate(at, round.d)}` : ''}`
        : '',
    work: () => ({ at }),
    ready: () => at > 0,
    submit(): Judged {
      const now = round
      if (!now) throw new Error('no round')
      const verdict = judge(now, at)
      end = verdict
      held = press = null
      drawKeys()
      const list = helpings(now)
      const got = served(now, at)
      const steps: Step[] = [
        {
          at: 0.05,
          for: 1.1,
          sound: () => {
            shop.play('patter')
          },
          show: (t) => {
            run = ease(t)
            drawTrough()
          },
        },
      ]
      const each = Math.min(0.55, 4 / list.length)
      let t = 1.25
      list.forEach((n, i) => {
        steps.push({
          at: t,
          for: each,
          sound: () => {
            const g = got[i] ?? 0
            shop.play(g === n ? 'dig' : g > 0 ? 'wobble' : 'thump')
          },
          show: (k) => {
            done = Math.max(done, i + k)
            drawCrowd()
            drawTrough()
          },
        })
        t += each
      })
      if (verdict === 'over') {
        steps.push({
          at: t + 0.1,
          for: 2.4,
          sound: () => {
            shop.play('dance')
          },
          show: (k) => {
            party = Math.max(0.01, k)
            drawParty()
          },
        })
        t += 1.3
      }
      steps.push({
        at: t + 0.1,
        for: 0.7,
        sound: () => {
          shop.play(verdict === 'right' ? 'bell' : 'clack')
        },
        show: (k) => {
          why = Math.max(0.01, k)
          drawTrough()
          drawGate()
          drawBoard()
        },
      })
      const full = got.filter((g, i) => g === list[i]).length
      return {
        right: verdict === 'right',
        line: RESULT[verdict],
        steps,
        told: [
          NAME.full(full, list.length),
          ...(verdict === 'over' ? [NAME.left] : []),
          ...(verdict === 'right' ? [NAME.makes(at, now.d)] : []),
        ].join(' '),
      }
    },
    finger,
    layout: draw,
    frame(dt) {
      if (!press) return false
      press.wait -= dt
      while (press && press.wait <= 0) {
        press.wait += NEXT
        press.ran = true
        if (!nudge(press.by)) press = null
      }
      return press !== null
    },
    hint() {
      const now = round
      if (!now || at > 0 || held) return null
      const { trough: r, to } = p()
      const y = r.y + r.h * 0.5
      return [
        { x: to(0) + 6, y },
        { x: to(helpings(now)[0] ?? 1), y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const BINS: ShopKind<Order> = {
  name: 'Bulk Bins',
  keeper: ['bulk', 'David'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
