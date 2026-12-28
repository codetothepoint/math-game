// Ring the bell up close (specs/games/w09-growth.md GG-201 to GG-207). Every height is from where the top of the ball is as it lies
// on the bench, so the ball touches the bell when it comes up just as high as the bell hangs.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { timberYard } from '../hollow.ts'
import { makeSign } from '../signs.ts'
import { makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  type Bench,
  height,
  hold,
  NEW,
  next as nextBell,
  read,
  rings,
  seen,
  STEP,
  write,
} from './bell.ts'

interface Layout {
  readonly size: readonly [number, number]
  /** The top of the bench, and units to a centimeter. */
  readonly floor: number
  readonly cm: number
  readonly ruler: number
  /** Where the ball is held, and where it comes down again after each bounce. */
  readonly held: number
  readonly down: readonly [number, number, number, number, number]
  readonly end: number
  readonly card: Point
  readonly rule: Point & { readonly w: number }
}
const WIDE: Layout = {
  size: [1120, 700],
  floor: 596,
  cm: 2.42,
  ruler: 24,
  held: 122,
  down: [196, 394, 564, 706, 812],
  end: 846,
  card: { x: 984, y: 92 },
  rule: { x: 540, y: 78, w: 346 },
}
const TALL: Layout = {
  size: [680, 1130],
  floor: 806,
  cm: 2.8,
  ruler: 14,
  held: 104,
  down: [164, 314, 446, 556, 636],
  end: 670,
  card: { x: 152, y: 82 },
  rule: { x: 484, y: 92, w: 344 },
}
const R = 15
const NTH = ['', '1st', '2nd', '3rd', '4th'] as const
/** For so many seconds a bell that rang can't be tapped away, so that quick tapping doesn't hide it (TG-26). */
const SEEN = 1.1
/** Seconds that a fall from this many centimeters takes. */
const falls = (cm: number): number => Math.max(0.1, 0.056 * Math.sqrt(cm))

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let b: Bench = was ?? NEW
  let played = was !== null
  /** How many bounces have left their mark. */
  let marked = 0
  let rung = false
  /** The ball is on its way: what comes of it isn't shown yet. */
  let flying = false
  const won = (): boolean => rung && !flying
  let l: Layout = WIDE

  const stage = makeStage(box, host, {
    name: 'Ring the bell',
    wide: WIDE.size,
    tall: TALL.size,
    over: 30,
    layout(v) {
      l = v.tall ? TALL : WIDE
      ground.innerHTML = timberYard(v, l.floor - 66)
      const { ruler: x, floor, cm, end } = l
      const zero = floor - 2 * R
      const top = zero - 200 * cm
      const lines = Array.from({ length: 21 }, (_, i) => i * 10)
      bench.innerHTML =
        // the bench, seen a little from above
        rect(x - 8, floor + 20, 34, 74, 4, { fill: '#8f6547' }) +
        rect(end - 26, floor + 20, 34, 74, 4, { fill: '#8f6547' }) +
        path(
          `M${String(x + 6)} ${String(floor - 18)}H${String(end - 8)}L${String(end + 12)} ${String(floor + 12)}H${String(x - 14)}Z`,
          { fill: '#e2bd93' },
        ) +
        rect(x - 14, floor + 12, end - x + 26, 26, 4, { fill: '#b98a62' }) +
        rect(x, top - 14, 54, zero - top + 2 * R + 4, 5, { fill: '#fffaf0' }) +
        path(
          lines
            .map(
              (n) => `M${String(x + 54)} ${(zero - n * cm).toFixed(1)}h${n % 50 ? '-13' : '-22'}`,
            )
            .join(''),
          { w: 3 },
        ) +
        [50, 100, 150, 200]
          .map((n) => word(x + 23, zero - n * cm + (n === 200 ? 24 : -4), 26, String(n)))
          .join('') +
        // what the ball does, with a picture of it doing it
        rect(l.rule.x - l.rule.w / 2, l.rule.y - 50, l.rule.w, 104, 14, { fill: '#fffaf0' }) +
        `<g transform="translate(${String(l.rule.x - l.rule.w / 2 + 16)} ${String(l.rule.y)})">` +
        path('M2 -34V34Q20 -32 38 34q11 -31 22 0', {
          ...{ ink: '#d9705a', w: 5, more: 'stroke-dasharray="7 8"' },
        }) +
        oval(62, 28, 10, 10, { fill: '#d9705a', w: 3 }) +
        '</g>' +
        word(l.rule.x + 40, l.rule.y - 7, 36, 'Bounces') +
        word(l.rule.x + 40, l.rule.y + 33, 36, 'half as high')
      if (v.tall) {
        up.at(20, 938, 148, 84)
        down.at(180, 938, 148, 84)
        go.at(344, 924, 316, 98)
        other.at(344, 1040, 316, 80)
      } else {
        up.at(872, 188, 228, 84)
        down.at(872, 294, 228, 84)
        go.at(872, 404, 228, 104)
        other.at(872, 540, 228, 84)
      }
      draw()
    },
  })
  const ground = stage.group()
  const bench = stage.group()
  const marks = stage.group()
  const frame = stage.group()
  const bell = stage.group(frame)
  const tag = stage.group()
  const card = stage.group()
  const hand = stage.group()
  const ball = stage.group(
    undefined,
    oval(0, 0, R, R, { fill: '#d9705a', w: 4 }) + oval(-5, -6, 4, 3, { fill: '#f6b9a6', w: 0 }),
  )
  const label = stage.group()

  const ballKey = stage.key('', release)
  const up = makeSign(stage, 'Higher', 'Hold the ball higher', () => {
    to(b.from + STEP)
  })
  const down = makeSign(stage, 'Lower', 'Hold the ball lower', () => {
    to(b.from - STEP)
  })
  const go = makeSign(stage, 'Let it go', 'Let the ball go', release, { fill: '#bfe3d6' })
  const other = makeSign(stage, 'New bell', 'Another bell', next)
  ballKey.node.addEventListener(
    'keydown',
    (e) => {
      const by = { ArrowUp: STEP, ArrowDown: -STEP, PageUp: 5 * STEP, PageDown: -5 * STEP }[e.key]
      if (!by) return
      e.preventDefault()
      if (!stage.taken()) to(b.from + by)
    },
    { signal: stage.scope.signal },
  )

  // ── drawing ──
  /** Where the middle of a ball is whose top is so many centimeters up. */
  const Y = (cm: number): number => l.floor - R - cm * l.cm
  const top = (n: number): number => ((l.down[n - 1] ?? 0) + (l.down[n] ?? 0)) / 2
  const drawn = (n: number): number => seen(b, n, 13 / l.cm)
  const say = (cm: number): string => String(Math.round(cm * 100) / 100)
  /** Where the ball is held: it eases to where the rules have it. */
  let at = b.from
  function put(x: number, y: number): void {
    ball.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
  }
  function draw(): void {
    const { bounce, bell: high } = b
    const [x, lip] = [top(bounce), Y(high) - R]
    const post = x + 46
    frame.innerHTML =
      path(
        `M${String(post)} ${String(l.floor - 6)}V${String(lip - 74)}H${String(x)}V${String(lip - 60)}`,
        { w: 15 },
      ) +
      path(
        `M${String(post)} ${String(l.floor - 6)}V${String(lip - 74)}H${String(x)}V${String(lip - 60)}`,
        { ink: '#8c97a8', w: 7 },
      )
    frame.append(bell)
    bell.innerHTML =
      oval(x, lip - 2, 7, 7, { fill: '#7a4a18', w: 3 }) +
      path(
        `M${String(x - 27)} ${String(lip - 6)}Q${String(x - 17)} ${String(lip - 16)} ${String(x - 17)} ${String(lip - 36)}Q${String(x - 15)} ${String(lip - 60)} ${String(x)} ${String(lip - 60)}T${String(x + 17)} ${String(lip - 36)}Q${String(x + 17)} ${String(lip - 16)} ${String(x + 27)} ${String(lip - 6)}Z`,
        { fill: '#f4c75e' },
      )
    swing(0)
    const wide = 176
    const v = stage.view()
    const mid = Math.max(v.left + wide / 2 + 6, Math.min(v.right - wide / 2 - 6, x))
    tag.innerHTML =
      rect(mid - wide / 2, lip - 142, wide, 50, 12, { fill: '#fff1c9' }) +
      word(mid, lip - 107, 32, `Bell: ${String(high)} cm`)
    card.innerHTML =
      rect(l.card.x - 122, l.card.y - 54, 244, 126, 12, { fill: won() ? '#c9ebbd' : '#fffaf0' }) +
      word(l.card.x, l.card.y - 14, 28, 'Ring it on the') +
      word(l.card.x, l.card.y + 42, 40, `${NTH[bounce] ?? ''} bounce`)
    drawMarks()
    show()
  }
  function drawMarks(): void {
    marks.innerHTML = Array.from({ length: marked }, (_, i) => {
      const n = i + 1
      const h = height(b.from, n)
      const [x, y] = [top(n), Y(drawn(n)) - R]
      const near2 = n === b.bounce && Math.abs(h - b.bell) * l.cm < 40
      return (
        path(`M${String(x - 34)} ${y.toFixed(1)}h68`, {
          ink: '#d9705a',
          w: 5,
          more: 'stroke-dasharray="10 8"',
        }) +
        // the heights stand in a row under the bench, where nothing hides them
        word(x, l.floor + 68, 34, say(h), near2 && rings(b) ? '#2f7a3a' : '#33294a') +
        word(x, l.floor + 94, 23, NTH[n] ?? '', '#5c4a5e')
      )
    }).join('')
  }
  /** The ball in its holder, with how high that is. */
  function show(): void {
    const y = Y(at)
    hand.innerHTML =
      rect(l.ruler + 50, y + R, l.held - l.ruler - 30, 12, 5, { fill: '#e9ae3c', w: 4 }) +
      path(`M${String(l.ruler - 6)} ${String(y - R)}h66`, { ink: '#d9705a', w: 5 })
    // after it has rung, it lies where that bounce came down
    if (won()) put(l.down[b.bounce] ?? l.held, Y(0))
    else if (!stage.reacting()) put(l.held, y)
    const text = `${String(b.from)} cm`
    label.innerHTML =
      rect(l.held + 26, y - 27, 128, 50, 12, { fill: '#fff1c9' }) +
      word(l.held + 90, y + 9, 32, text)
    ballKey.at(l.held - 34, y - 34, 68, 68)
    ballKey.name(
      `The ball, at ${String(b.from)} centimeters. It bounces half as high each time. The bell hangs at ${String(b.bell)} centimeters, over the ${NTH[b.bounce] ?? ''} bounce. ${won() ? 'It rang. Another bell' : 'Let the ball go'}`,
    )
  }
  function swing(t: number): void {
    const x = top(b.bounce)
    bell.setAttribute(
      'transform',
      `rotate(${t.toFixed(1)} ${x.toFixed(1)} ${(Y(b.bell) - R - 62).toFixed(1)})`,
    )
  }

  // ── moves ──
  function to(from: number): void {
    stage.hurry()
    const after = hold(b, from)
    host.begun()
    played = true
    if (after.from === b.from) return void host.play('tick')
    b = after
    rung = false
    marked = 0
    host.write(write(b))
    host.play('peg')
    if (host.calm) at = b.from
    draw()
    stage.say(`${String(b.from)} centimeters.`)
    stage.wake()
  }
  /** GG-204, GG-205: down it comes, and each bounce goes half as high as the one before. */
  function release(): void {
    if (rung) return next()
    host.begun()
    played = true
    host.write(write(b))
    at = b.from
    marked = 0
    drawMarks()
    show()
    const ok = rings(b)
    let heard = false
    flying = true
    const steps: Step[] = []
    let when = 0
    const fall = falls(b.from)
    steps.push({
      at: 0,
      for: fall,
      show: (t) => {
        put(l.held + ((l.down[0] ?? 0) - l.held) * t, Y(b.from * (1 - t * t)))
      },
    })
    when += fall
    const last = ok ? b.bounce : 4
    for (let n = 1; n <= last; n++) {
      const h = drawn(n)
      const long = 2 * falls(h)
      steps.push(
        {
          at: when,
          for: long,
          show: (t) => {
            const [a, z] = [l.down[n - 1] ?? 0, l.down[n] ?? 0]
            if (t > 0) put(a + (z - a) * t, Y(4 * h * t * (1 - t)))
          },
          sound: () => {
            host.play('bounce')
          },
        },
        {
          at: when + long / 2,
          show: () => {
            if (n > b.bounce || marked >= n) return
            marked = n
            drawMarks()
          },
          ...(ok &&
            n === b.bounce && {
              sound: () => {
                heard = true
                host.play('bell')
              },
            }),
        },
      )
      if (ok && n === b.bounce)
        steps.push({
          at: when + long / 2,
          for: 1.5,
          show: (t) => {
            swing(Math.sin(t * 22) * 24 * (1 - t))
          },
        })
      when += long
    }
    const said = Array.from(
      { length: b.bounce },
      (_, i) => `${NTH[i + 1] ?? ''} ${say(height(b.from, i + 1))}`,
    ).join(', ')
    if (ok) {
      rung = true
      steps.push({
        at: when,
        show: () => {
          flying = false
          draw()
        },
        sound: () => {
          host.play('star')
        },
      })
      stage.say(
        `The bounces go ${said} centimeters. The ${NTH[b.bounce] ?? ''} just taps the bell, and it rings.`,
      )
    } else {
      // off the end of the bench, and back in the holder
      const [a, z] = [l.down[4], l.end + 40]
      steps.push(
        {
          at: when,
          for: 0.3,
          show: (t) => {
            if (t > 0) put(a + (z - a) * t, Y(0) + t * t * 160)
            ball.setAttribute('opacity', String(1 - t))
          },
        },
        {
          at: when + 0.45,
          for: 0.25,
          show: (t) => {
            if (t > 0) put(l.held, Y(b.from))
            ball.setAttribute('opacity', String(t > 0 ? t : 0))
          },
          sound: () => {
            host.play('pop')
          },
        },
      )
      const h = height(b.from, b.bounce)
      stage.say(
        `The bounces go ${said} centimeters. The bell is at ${String(b.bell)}, so the ${NTH[b.bounce] ?? ''} goes ${h > b.bell ? 'over' : 'under'} it.`,
      )
    }
    stage.react(steps, () => {
      flying = false
      ball.setAttribute('opacity', '1')
      marked = b.bounce
      drawMarks()
      if (!ok) return put(l.held, Y(b.from))
      if (!heard) {
        // hurried past it: it rings all the same
        host.play('bell')
        host.play('star')
      }
      stage.react([{ at: SEEN }], undefined, SEEN)
    })
  }
  function next(): void {
    stage.hurry()
    b = nextBell(Math.random, b)
    rung = false
    marked = 0
    played = true
    host.write(write(b))
    host.play('mix')
    if (host.calm) at = b.from
    draw()
    stage.say(
      `Another bell, at ${String(b.bell)} centimeters. Ring it on the ${NTH[b.bounce] ?? ''} bounce.`,
    )
    stage.wake()
  }

  // ── by hand ──
  let holds = false
  let began: Point | null = null
  const cmAt = (y: number): number => (l.floor - R - y) / l.cm
  stage.finger({
    down(p) {
      began = p
      holds = p.x < l.held + 60 && p.y < l.floor + 20 && p.y > Y(200) - 60
    },
    move(p) {
      if (!holds) return
      const after = hold(b, cmAt(p.y))
      host.begun()
      if (after.from !== b.from) to(after.from)
      at = b.from
      show()
    },
    up(p, far) {
      const [mine, from] = [holds, began]
      holds = false
      began = null
      if (!from || far) return
      if ([up, down, go, other].some((s) => s.hit(p))) return
      if (rung) return next()
      if (Math.hypot(p.x - l.held, p.y - Y(at)) < 40) release()
      else if (mine) to(cmAt(p.y))
      else if (Math.abs(p.x - top(b.bounce)) < 60 && Math.abs(p.y - Y(b.bell) + 50) < 90) {
        host.play('tick')
        stage.say(
          `The bell hangs at ${String(b.bell)} centimeters, over the ${NTH[b.bounce] ?? ''} bounce.`,
        )
      } else host.play('tick')
    },
    cancel() {
      holds = false
      began = null
    },
  })

  draw()
  stage.frame((dt, t) => {
    if (stage.reacting()) return true
    if (rung) return false
    const was2 = at
    at = host.calm || holds ? b.from : near(at, b.from, dt, 16)
    if (Math.abs(at - b.from) < 0.05) at = b.from
    // until something is done, the ball looks up and down its ruler (TG-25)
    const call = !played && !host.calm
    if (was2 !== at) show()
    if (call) put(l.held, Y(at) - Math.max(0, Math.sin(t * 3)) * 12)
    return at !== b.from || call
  })

  return stage.game({
    rest() {
      holds = false
      began = null
      stage.hurry()
    },
  })
}
