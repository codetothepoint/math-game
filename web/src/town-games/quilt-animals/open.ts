// The quilt up close (specs/games/w04-hearthbake.md HG-1301 to HG-1306).
import type { StallGame } from '../../stalls/types.ts'
import { grass } from '../scene.ts'
import { box as rect, line, oval, path } from '../draw.ts'
import { ease, lerp, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  buttonAt,
  CLOTH,
  type Dot,
  finished,
  gapTo,
  hasEyes,
  type Kind,
  type Lie,
  loops,
  NEW,
  onCloth,
  outline,
  PATTERNS,
  put,
  type Quilt,
  read,
  ride,
  scrapAt,
  SCRAPS,
  shapeOf,
  shapesOf,
  write,
} from './quilt.ts'

const U = 44 // to one length of the cloth
const ALL = CLOTH * U
const SIDE = 128
/** What each scrap is called, and its cloth: a colour, and a print in another. */
const LOOKS = [
  { name: 'big red triangle', c: '#e4574c', d: '#f3877d', print: 'dots' },
  { name: 'big blue triangle', c: '#4a9fdc', d: '#8cc8f0', print: 'stripes' },
  { name: 'middle yellow triangle', c: '#fbc84a', d: '#ffe39a', print: 'dots' },
  { name: 'small green triangle', c: '#79bb45', d: '#a9d981', print: 'stripes' },
  { name: 'small pink triangle', c: '#e87fb4', d: '#f7b6d6', print: 'dots' },
  { name: 'square', c: '#3fb59a', d: '#8ad9c7', print: 'checks' },
  { name: 'slanted piece', c: '#f0883a', d: '#f9b684', print: 'stripes' },
] as const
const PRINTS = {
  dots: (d: string) =>
    `<circle cx="9" cy="9" r="4" fill="${d}"/><circle cx="22" cy="22" r="4" fill="${d}"/>`,
  stripes: (d: string) => `<path d="M0 6H26M0 19H26" stroke="${d}" stroke-width="5"/>`,
  checks: (d: string) => `<path d="M0 0H13V13H0ZM13 13H26V26H13Z" fill="${d}"/>`,
} as const
const BUTTON = (c: string): string =>
  oval(0, 0, 17, 17, { fill: '#ffffff' }) +
  oval(0, 0, 11, 11, { fill: c, w: 3 }) +
  path('M-3.5 -3.5h.1M3.5 -3.5h.1M-3.5 3.5h.1M3.5 3.5h.1', { ink: '#ffffff', w: 4 })
/** How each animal moves when it is finished, about its middle, from 0 to 1. */
const MOVES: Readonly<Record<string, (t: number, by: number) => string>> = {
  square: (t, by) => `rotate(${String(Math.sin(t * 12) * 5 * by)})`,
  cat: (t, by) =>
    `translate(0 ${String(-Math.abs(Math.sin(t * 9)) * 26 * by)}) skewX(${String(Math.sin(t * 9) * 5 * by)})`,
  duck: (t, by) =>
    `translate(${String(Math.sin(t * 6) * 26 * by)} 0) rotate(${String(Math.sin(t * 12) * 7 * by)})`,
  boat: (t, by) =>
    `translate(0 ${String(Math.sin(t * 7) * 12 * by)}) rotate(${String(Math.sin(t * 5) * 9 * by)})`,
  house: (t, by) =>
    `scale(${String(1 + Math.sin(t * 14) * 0.05 * by)} ${String(1 - Math.sin(t * 14) * 0.07 * by)})`,
  fish: (t, by) =>
    `translate(${String(-Math.sin(t * 5) * 40 * by)} ${String(Math.sin(t * 10) * 10 * by)}) skewY(${String(Math.sin(t * 15) * 4 * by)})`,
}
const CRIES: Readonly<Record<string, 'meow' | 'quack' | 'splash' | undefined>> = {
  cat: 'meow',
  duck: 'quack',
  boat: 'splash',
  fish: 'splash',
}
const LIVELY = 2.4
/** Seven scraps, then the two buttons. */
type Thing = number
const isButton = (i: Thing): boolean => i >= SCRAPS.length

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Quilt = was ?? NEW
  let played = was !== null
  /** Where each scrap was put before it moved to meet a corner: turning goes round this, so that it doesn't wander. */
  const free: Lie[] = [...now.lies]
  const order = SCRAPS.map((_, i) => i)
  let picked: Thing | null = null

  const stage = makeStage(box, host, {
    name: 'Quilt animals',
    wide: [ALL + 2 * SIDE, ALL + 8],
    tall: [ALL + 8, ALL + SIDE + 8],
    layout(v) {
      off = v.tall ? { x: 4, y: 4 } : { x: SIDE, y: 4 }
      // the cutting table, out on the grass by the Fabric Shop
      const [side, end] = v.tall ? [40, off.y + ALL + 150] : [150, off.y + ALL + 30]
      const [x0, x1] = v.tall
        ? [off.x - side, off.x + ALL + side]
        : [off.x - side, off.x + ALL + side]
      const y0 = off.y - (v.tall ? 60 : 30)
      table.innerHTML =
        grass(v, v.top - 10) +
        rect(x0, y0 + 14, x1 - x0, end - y0, 22, { fill: '#8fbf7c', w: 0 }) +
        rect(x0, y0, x1 - x0, end - y0, 22, { fill: '#d9a066' }) +
        Array.from({ length: Math.ceil((end - y0) / 92) - 1 }, (_, i) =>
          path(`M${String(x0 + 6)} ${String(y0 + 70 + i * 92)}H${String(x1 - 6)}`, {
            ink: '#c48a50',
            w: 5,
          }),
        ).join('')
      for (const g of [cloth, chalk, body])
        g.setAttribute('transform', `translate(${String(off.x)} ${String(off.y)})`)
      const [a, b] = v.tall
        ? [
            { x: off.x + ALL / 2 - 84, y: off.y + ALL + 68 },
            { x: off.x + ALL / 2 + 84, y: off.y + ALL + 68 },
          ]
        : [
            { x: off.x + ALL + 66, y: off.y + ALL / 2 - 84 },
            { x: off.x + ALL + 66, y: off.y + ALL / 2 + 84 },
          ]
      spots = { turn: a, flip: b }
      // beside the cloth, so that nothing is ever under it
      pin = v.tall ? { x: off.x + 60, y: off.y + ALL + 68 } : { x: off.x - 64, y: off.y + 62 }
      turnKey.at(a.x - 52, a.y - 52, 104, 104)
      flipKey.at(b.x - 52, b.y - 52, 104, 104)
      card.setAttribute('transform', `translate(${String(pin.x)} ${String(pin.y)}) rotate(-4)`)
      cardKey.at(pin.x - 50, pin.y - 50, 100, 100)
      ways.forEach((k, i) => {
        const high = Math.max(60, 48 * v.dp)
        k.at(off.x + ALL / 2 - 205 + i * 82, off.y + ALL - high, 80, high)
      })
      stage.wake()
    },
  })
  let pin: Point = { x: 0, y: 0 }
  let off: Point = { x: 0, y: 0 }
  let spots = { turn: off, flip: off }
  const table = stage.group()
  stage.group(
    undefined,
    `<defs>${LOOKS.map((l, i) => `<pattern id="cloth${String(i)}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="${l.c}"/>${PRINTS[l.print](l.d)}</pattern>`).join('')}</defs>`,
  )
  const cloth = stage.group(
    undefined,
    rect(0, 0, ALL, ALL, 18, { fill: '#5577a8' }) +
      rect(13, 13, ALL - 26, ALL - 26, 12, {
        ink: '#86a5cf',
        w: 4,
        more: 'stroke-dasharray="15 11"',
      }),
  )
  const chalk = stage.group()
  const body = stage.group()
  const scraps = SCRAPS.map((kind, i) => {
    const shape = shapeOf(kind, { x: 0, y: 0, turn: 0, flip: false })
    const at = (k: number): string => line(shape.map(([x, y]) => [x * U * k, y * U * k]))
    const node = stage.group(
      body,
      path(at(1), { fill: `url(#cloth${String(i)})`, w: 5 }) +
        path(at(0.8), { ink: '#ffffff', w: 2.5, more: 'stroke-dasharray="7 6" opacity=".85"' }),
    )
    const lie = now.lies[i] ?? { x: 0, y: 0, turn: 0, flip: false }
    return { node, x: lie.x, y: lie.y, turn: lie.turn, face: lie.flip ? -1 : 1, up: 0 }
  })
  const buttons = now.buttons.map(([x, y], i) => ({
    node: stage.group(body, BUTTON(i ? '#e4574c' : '#2f6f96')),
    x,
    y,
    up: 0,
  }))
  const stitches = stage.group(body)
  const card = stage.group()
  const tools = stage.group()

  function drawChalk(): void {
    const p = PATTERNS[now.pattern]
    chalk.innerHTML = p
      ? path(
          outline(p)
            .map(
              ([a, b]) =>
                `M${String(a[0] * U)} ${String(a[1] * U)}L${String(b[0] * U)} ${String(b[1] * U)}`,
            )
            .join(''),
          { ink: '#eef4ff', w: 7 },
        )
      : ''
    const k = 9.4
    card.innerHTML =
      rect(-48, -44, 96, 92, 7, { fill: '#fff6dd', w: 5 }) +
      (p
        ? shapesOf(p.lies)
            .map((s) =>
              path(line(s.map(([x, y]) => [(x - CLOTH / 2) * k, (y - 4.6) * k + 4])), {
                fill: '#5577a8',
                ink: '#5577a8',
                w: 1.5,
              }),
            )
            .join('')
        : path('M0 26C-34 2 -24 -18 -10 -18Q0 -18 0 -8Q0 -18 10 -18C24 -18 34 2 0 26Z', {
            ink: '#5577a8',
            w: 5,
          })) +
      oval(0, -40, 8, 8, { fill: '#e4574c', w: 4 })
  }

  // ── what has been made ──
  let lively = 99 // seconds since it came alive
  let done = finished(now)
  let sewn = done ? 1 : 0
  const alive = (): void => {
    lively = 0
  }
  /** Something has been put down: is it finished, has it got eyes? */
  function settle(before: Quilt, what: Thing, met = false): void {
    played = true
    const [had, was] = [hasEyes(before), done]
    done = finished(now)
    const p = PATTERNS[now.pattern]
    if (done && !was && p) {
      now = { ...now, buttons: p.eyes }
      picked = null
      sewn = 0
      host.write(write(now))
      stage.say(`Finished: ${p.name}, with two button eyes.`)
      stage.react([
        {
          at: 0.2,
          for: 0.9,
          show(t) {
            sewn = t
          },
          sound: () => {
            host.play('stitch')
          },
        },
        {
          at: 1.1,
          sound: () => {
            host.play('star')
          },
        },
        {
          at: 1.1,
          show() {
            alive()
          },
        },
        {
          at: 1.25,
          sound: () => {
            const cry = CRIES[p.id]
            if (cry) host.play(cry, cry === 'quack' ? 1 : undefined)
          },
        },
        { at: 1.1, for: LIVELY },
      ])
      label()
      return
    }
    if (!done) sewn = 0
    host.write(write(now))
    if (hasEyes(now) && (!had || isButton(what))) {
      alive()
      host.play('boing')
      stage.say('It has two eyes now, and looks at you.')
    } else stage.say(where(what, met))
    label()
  }
  /** Corners, each as so far across and so far down the cloth, to the nearest half: a scrap put down that near meets them. */
  const listed = (all: readonly Dot[]): string =>
    all.map((d) => d.map((v) => String(Math.round(v * 2) / 2)).join(' ')).join(', ')
  function where(i: Thing, met = false): string {
    const p = PATTERNS[now.pattern]
    if (isButton(i)) {
      const b = now.buttons[i - SCRAPS.length] as Dot
      const on = scrapAt(now, order, b)
      return on === null
        ? 'The button lies on the cloth.'
        : `The button is on the ${LOOKS[on]?.name ?? ''}.`
    }
    const mine = shapesOf(now.lies)[i] as readonly Dot[]
    const its = p ? shapesOf(p.lies) : []
    const fits = p && mine.every((c) => its.some((s) => gapTo(s, c) < 1e-3))
    return `The ${LOOKS[i]?.name ?? ''}: corners at ${listed(mine)}.${met ? ' Its corner meets another.' : ''}${fits ? ' It is inside the chalk.' : ''}`
  }

  // ── moves ──
  const nameOf = (i: Thing): string =>
    isButton(i) ? `button ${String(i - SCRAPS.length + 1)}` : (LOOKS[i]?.name ?? '')
  function pick(i: Thing | null, quiet = false): void {
    if (picked === i) return
    picked = i
    if (i !== null) {
      if (!isButton(i)) order.push(...order.splice(order.indexOf(i), 1))
      host.begun()
      if (!quiet) host.play('cloth')
    }
    raise()
    label()
    stage.wake()
  }
  /** Draws them in their order, the last one on top, and the buttons over them all. */
  function raise(): void {
    for (const i of order) {
      const node = scraps[i]?.node
      if (node) body.append(node)
    }
    body.append(stitches)
    for (const b of buttons) body.append(b.node)
  }
  function lay(i: Thing, x: number, y: number): void {
    const before = now
    if (isButton(i)) {
      const at = buttonAt([x, y])
      now = { ...now, buttons: i === SCRAPS.length ? [at, now.buttons[1]] : [now.buttons[0], at] }
      host.play('button')
      settle(before, i)
      return
    }
    const l = { ...(now.lies[i] as Lie), x, y }
    set(i, l)
  }
  function set(i: number, lie: Lie): void {
    const before = now
    now = carry(before, put(now, i, lie), i)
    const at = now.lies[i] as Lie
    free[i] = {
      ...lie,
      x: Math.max(0, Math.min(CLOTH, lie.x)),
      y: Math.max(0, Math.min(CLOTH, lie.y)),
    }
    const met = Math.hypot(at.x - lie.x, at.y - lie.y) > 1e-6
    host.play(met ? 'snap' : 'cloth')
    settle(before, i, met)
  }
  /** A button on a scrap goes where the scrap goes. */
  function carry(before: Quilt, after: Quilt, i: number): Quilt {
    const [a, b] = [before.lies[i] as Lie, after.lies[i] as Lie]
    const on = (d: Dot): Dot => (scrapAt(before, order, d) === i ? ride(d, a, b) : d)
    return { ...after, buttons: [on(after.buttons[0]), on(after.buttons[1])] }
  }
  function turn(): void {
    if (picked === null || isButton(picked)) return void host.play('tick')
    const l = free[picked] as Lie
    set(picked, { ...l, turn: (l.turn + 1) % 8 })
  }
  function flip(): void {
    if (picked === null || SCRAPS[picked] !== 'slanted') return void host.play('tick')
    const l = free[picked] as Lie
    set(picked, { ...l, flip: !l.flip, turn: (8 - l.turn) % 8 })
  }
  const chalked = (): string => {
    const p = PATTERNS[now.pattern]
    return p ? `In chalk: ${p.name}. Its corners: ${loops(p).map(listed).join('; ')}.` : ''
  }
  function next(): void {
    now = { ...now, pattern: (now.pattern + 1) % (PATTERNS.length + 1) }
    done = finished(now)
    sewn = done ? 1 : 0
    lively = 99
    played = true
    host.write(write(now))
    host.play('card')
    drawChalk()
    label()
    stage.say(
      now.pattern < PATTERNS.length
        ? `${chalked()} The numbers are across and down the cloth, which is ${String(CLOTH)} each way.`
        : 'An empty cloth: make up your own.',
    )
    stage.wake()
  }
  /** A step with the arrow keys, which meets nothing until it is put down. */
  function nudge(dx: number, dy: number): void {
    if (picked === null) return void host.play('tick')
    const i = picked
    if (isButton(i)) {
      const [x, y] = now.buttons[i - SCRAPS.length] as Dot
      const at = buttonAt([x + dx, y + dy])
      now = { ...now, buttons: i === SCRAPS.length ? [at, now.buttons[1]] : [now.buttons[0], at] }
    } else {
      const l = now.lies[i] as Lie
      const to = onCloth(SCRAPS[i] as Kind, { ...l, x: l.x + dx, y: l.y + dy })
      now = carry(now, { ...now, lies: now.lies.map((one, k) => (k === i ? to : one)) }, i)
      free[i] = to
      // it is finished only when it is put down
      done = done && finished(now)
      if (!done) sewn = 0
    }
    played = true
    host.write(write(now))
    host.play('tick')
    stage.say(where(i))
    stage.wake()
  }

  // ── keys ──
  const things = [...LOOKS.map((_, i) => i), SCRAPS.length, SCRAPS.length + 1].map((i) =>
    stage.key('', () => {
      if (picked !== i) {
        pick(i)
        stage.say(`Holding the ${nameOf(i)}. ${where(i)}`)
      } else if (!isButton(i)) turn()
      else down()
    }),
  )
  const turnKey = stage.key('Turn it', () => {
    turn()
  })
  const flipKey = stage.key('Flip it over', () => {
    flip()
  })
  const down = (): void => {
    if (picked === null) return void host.play('tick')
    const at = isButton(picked)
      ? (now.buttons[picked - SCRAPS.length] as Dot)
      : ([(now.lies[picked] as Lie).x, (now.lies[picked] as Lie).y] as const)
    lay(picked, at[0], at[1])
  }
  const STEP = 0.5
  const ways = [
    stage.key('Move it left', () => {
      nudge(-STEP, 0)
    }),
    stage.key('Move it right', () => {
      nudge(STEP, 0)
    }),
    stage.key('Move it up', () => {
      nudge(0, -STEP)
    }),
    stage.key('Move it down', () => {
      nudge(0, STEP)
    }),
    stage.key('Put it down', down),
  ]
  const cardKey = stage.key('', () => {
    next()
  })
  stage.scope.addEventListener('keydown', (e: KeyboardEvent) => {
    const by = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    }[e.key]
    if (!by || picked === null || stage.reacting()) return
    e.preventDefault()
    nudge(by[0] ?? 0, by[1] ?? 0)
  })
  function label(): void {
    things.forEach((k, i) => {
      k.name(`${nameOf(i).charAt(0).toUpperCase()}${nameOf(i).slice(1)}`)
      k.pressed(picked === i)
    })
    const free = picked === null
    turnKey.on(!free && !isButton(picked ?? 0))
    flipKey.on(!free && SCRAPS[picked ?? 0] === 'slanted')
    for (const k of ways) k.on(!free)
    const p = PATTERNS[now.pattern]
    cardKey.name(`The pattern: ${p ? p.name : 'none, make up your own'}. Next one`)
  }

  // ── by hand ──
  let hand: { i: Thing; dx: number; dy: number; at: Dot | null } | null = null
  const onIt = (p: Point): Dot => [(p.x - off.x) / U, (p.y - off.y) / U]
  const near2 = (p: Point, q: Point, r: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) < r
  const onCard = (p: Point): boolean => near2(p, pin, 60)
  const middleOf = (i: Thing): Dot => {
    if (isButton(i)) return now.buttons[i - SCRAPS.length] as Dot
    const l = now.lies[i] as Lie
    return [l.x, l.y]
  }
  /** What is under a finger: what it is straight on, or, while nothing is picked, what is within 24 dp of it (TG-24). */
  function thingAt(p: Point): Thing | null {
    const d = onIt(p)
    const reach = picked === null ? (24 * stage.view().dp) / U : 0
    const straight = scrapAt(now, order, d)
    const far = (q: Dot): number => Math.hypot(d[0] - q[0], d[1] - q[1])
    const button = now.buttons
      .map((b, k) => ({ k, far: far(b) }))
      // a scrap whose middle is nearer than the button on it is what was meant
      .filter(
        (b) =>
          b.far < 0.45 || (b.far < reach && (straight === null || b.far < far(middleOf(straight)))),
      )
      .sort((a, b) => a.far - b.far)[0]
    if (button) return SCRAPS.length + button.k
    return straight ?? scrapAt(now, order, d, reach)
  }
  stage.finger({
    down(p) {
      hand = null
      if (onCard(p) || tool(p)) return
      const i = thingAt(p)
      if (i === null) return
      const [x, y] = middleOf(i)
      const d = onIt(p)
      hand = { i, dx: x - d[0], dy: y - d[1], at: null }
    },
    move(p) {
      if (!hand) return
      if (!hand.at) pick(hand.i)
      const d = onIt(p)
      // it rides a little over the finger, to be seen
      hand.at = [d[0] + hand.dx, d[1] + hand.dy - (isButton(hand.i) ? 0.5 : 0.25)]
    },
    up(p, far) {
      const mine = hand
      hand = null
      if (mine?.at) return void lay(mine.i, mine.at[0], mine.at[1])
      if (far) return
      if (onCard(p)) return void next()
      const t = tool(p)
      if (t) return void (t === 'turn' ? turn() : flip())
      const [x, y] = onIt(p)
      const inside = x > 0 && y > 0 && x < CLOTH && y < CLOTH
      if (picked !== null && isButton(picked) && inside) {
        const i = picked
        lay(i, x, y)
        pick(null, true)
      } else if (mine && picked === mine.i) turn()
      else if (mine) {
        pick(mine.i)
        stage.say(`Holding the ${nameOf(mine.i)}.`)
      } else if (picked !== null && inside) lay(picked, x, y)
      else {
        if (picked !== null) pick(null)
        host.play('tick')
      }
    },
    cancel() {
      hand = null
    },
  })
  function tool(p: Point): 'turn' | 'flip' | null {
    if (picked === null || isButton(picked)) return null
    if (near2(p, spots.turn, 62)) return 'turn'
    return SCRAPS[picked] === 'slanted' && near2(p, spots.flip, 62) ? 'flip' : null
  }
  let shownTools = ''
  function drawTools(): void {
    const which =
      picked === null || isButton(picked) ? '' : SCRAPS[picked] === 'slanted' ? 'both' : 'turn'
    const id = `${which}${String(spots.turn.x)}`
    if (id === shownTools) return
    shownTools = id
    const one = (p: Point, icon: string): string =>
      `<g transform="translate(${String(p.x)} ${String(p.y)})">${oval(0, 5, 48, 48, { fill: '#c48a50', w: 0 })}${oval(0, 0, 48, 48, { fill: '#fff6dd' })}${icon}</g>`
    tools.innerHTML = which
      ? one(
          spots.turn,
          path('M-20 14A25 25 0 1 1 18 17', { ink: '#2f6f96', w: 9 }) +
            path('M4 20L30 24L26 -2Z', { fill: '#2f6f96', ink: '#2f6f96', w: 4 }),
        ) +
        (which === 'both'
          ? one(
              spots.flip,
              path('M0 -30V30', { ink: '#2f6f96', w: 5, more: 'stroke-dasharray="7 9"' }) +
                path('M-10 -18V18L-32 18ZM10 -18V18L32 18Z', {
                  fill: '#8cc8f0',
                  ink: '#2f6f96',
                  w: 5,
                }),
            )
          : '')
      : ''
  }

  if (done || !PATTERNS[now.pattern]) host.begun() // nothing left to fill, or no shape
  drawChalk()
  raise()
  label()
  stage.frame((dt, t) => {
    const calm = host.calm
    let busy = hand !== null
    const move = (from: number, to: number, speed: number): number => {
      if (calm) return to
      const at = near(from, to, dt, speed)
      if (Math.abs(at - to) < 2e-3) return to
      busy = true
      return at
    }
    const call =
      !played && !calm ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.4) > 0.55 ? 1 : 0) : 0
    scraps.forEach((s, i) => {
      const lie = now.lies[i] as Lie
      const held = hand?.i === i ? hand.at : null
      s.x = move(s.x, held?.[0] ?? lie.x, held ? 50 : 16)
      s.y = move(s.y, held?.[1] ?? lie.y, held ? 50 : 16)
      // round the short way
      let turnTo = lie.turn
      while (turnTo - s.turn > 4) turnTo -= 8
      while (turnTo - s.turn < -4) turnTo += 8
      s.turn = move(s.turn, turnTo, 16)
      s.face = move(s.face, lie.flip ? -1 : 1, 14)
      s.up = move(s.up, picked === i ? 1 : 0, 16)
      const lift = s.up * 7 + (i === 6 ? call * 10 : 0)
      s.node.setAttribute(
        'transform',
        `translate(${(s.x * U).toFixed(1)} ${(s.y * U - lift).toFixed(1)}) rotate(${(s.turn * 45).toFixed(1)}) scale(${(Math.abs(s.face) < 0.05 ? 0.05 : s.face).toFixed(3)} 1)`,
      )
      s.node.setAttribute(
        'filter',
        picked === i ? 'drop-shadow(0 8px 0 rgba(30,40,70,.45))' : 'none',
      )
      things[i]?.at(off.x + lie.x * U - 44, off.y + lie.y * U - 44, 88, 88)
    })
    const eyes = hasEyes(now)
    if (lively < LIVELY) {
      lively += dt
      busy = true
    }
    const by = calm ? 0 : Math.max(0, 1 - lively / LIVELY)
    buttons.forEach((b, k) => {
      const i = SCRAPS.length + k
      const [x, y] = now.buttons[k] as Dot
      const held = hand?.i === i ? hand.at : null
      b.x = move(b.x, held?.[0] ?? x, held ? 50 : 14)
      b.y = move(b.y, held?.[1] ?? y, held ? 50 : 14)
      b.up = move(b.up, picked === i ? 1 : 0, 16)
      const wobble = eyes ? Math.sin(lively * 16 + k) * 22 * by : 0
      b.node.setAttribute(
        'transform',
        `translate(${(b.x * U).toFixed(1)} ${(b.y * U - b.up * 8).toFixed(1)}) rotate(${wobble.toFixed(1)}) scale(${(1 + b.up * 0.2 + (eyes ? 0.18 * by : 0)).toFixed(3)})`,
      )
      const room = Math.max(48, 48 * stage.view().dp)
      things[i]?.at(off.x + x * U - room / 2, off.y + y * U - room / 2, room, room)
    })
    // what has been made moves as one
    const p = PATTERNS[now.pattern]
    const mid = p
      ? { x: (CLOTH / 2) * U, y: 4.6 * U }
      : { x: (b0(0) * U) as number, y: (b0(1) * U) as number }
    const dance =
      done && p
        ? (MOVES[p.id] ?? (() => ''))(lively, by)
        : eyes
          ? `rotate(${(Math.sin(lively * 7) * 4 * by).toFixed(2)})`
          : ''
    const loose = by > 0 && dance !== ''
    body.setAttribute(
      'transform',
      `translate(${String(off.x)} ${String(off.y)})${loose ? ` translate(${mid.x.toFixed(1)} ${mid.y.toFixed(1)}) ${dance} translate(${(-mid.x).toFixed(1)} ${(-mid.y).toFixed(1)})` : ''}`,
    )
    chalk.setAttribute('opacity', done ? '0' : '1')
    stitches.innerHTML = done && p && sewn > 0 ? sew(ease(sewn)) : ''
    drawTools()
    return busy || (!played && !calm)
  })
  const b0 = (k: 0 | 1): number => (now.buttons[0][k] + now.buttons[1][k]) / 2
  /** Stitches run round the edge, so much of the way. */
  function sew(part: number): string {
    const p = PATTERNS[now.pattern]
    if (!p) return ''
    const sides = outline(p)
    return path(
      sides
        .slice(0, Math.ceil(sides.length * part))
        .map(([a, b]) => {
          const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3))
          return Array.from({ length: n }, (_, i) => {
            const u = (i + 0.5) / n
            const [x, y] = [lerp(a[0], b[0], u) * U, lerp(a[1], b[1], u) * U]
            const long = Math.hypot(b[0] - a[0], b[1] - a[1])
            const [nx, ny] = [(-(b[1] - a[1]) / long) * 9, ((b[0] - a[0]) / long) * 9]
            return `M${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`
          }).join('')
        })
        .join(''),
      { ink: '#fff6dd', w: 5 },
    )
  }
  return stage.game({
    rest() {
      hand = null
      stage.hurry()
      lively = 99
      stage.wake()
    },
  })
}
