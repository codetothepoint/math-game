// Pigeon pizza up close (specs/games/w04-hearthbake.md HG-701 to HG-707).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, type Mood, oval, path, pigeon } from '../draw.ts'
import { ease, lerp, makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  clock as clockOf,
  type Cut,
  markAt,
  MARKS,
  MOST_CUTS,
  PIGEONS,
  read,
  serve,
  type Slice,
  slices,
  straighten,
  swiped,
  through,
  write,
} from './pizza.ts'

const R = 230
/** The pizza, the bell and the four pigeons, in each of the two drawings. */
const WIDE = {
  size: [1040, 620],
  pizza: { x: 520, y: 318 },
  bell: { x: 790, y: 552 },
  birds: [
    { x: 150, y: 150, turn: 1 },
    { x: 890, y: 150, turn: -1 },
    { x: 130, y: 450, turn: 1 },
    { x: 915, y: 420, turn: -1 },
  ],
} as const
const TALL = {
  size: [600, 1010],
  pizza: { x: 300, y: 500 },
  bell: { x: 300, y: 900 },
  birds: [
    { x: 125, y: 130, turn: 1 },
    { x: 475, y: 130, turn: -1 },
    { x: 118, y: 850, turn: 1 },
    { x: 482, y: 850, turn: -1 },
  ],
} as const
/** Pepperoni and basil, thrown on by hand: x, y and size, in pizzas. */
const ON_TOP = [
  [-0.45, -0.5, 0.085],
  [0.1, -0.68, 0.08],
  [0.52, -0.38, 0.09],
  [-0.08, -0.25, 0.085],
  [-0.68, -0.05, 0.08],
  [0.28, 0.02, 0.085],
  [0.72, 0.12, 0.08],
  [-0.3, 0.28, 0.09],
  [0.42, 0.5, 0.085],
  [0.0, 0.66, 0.08],
  [-0.55, 0.5, 0.075],
] as const
const LEAVES = [
  [-0.2, -0.52, 20],
  [0.36, -0.62, 80],
  [-0.4, -0.12, 130],
  [0.6, 0.36, 40],
  [0.1, 0.32, 100],
  [-0.12, 0.45, 10],
  [0.28, -0.24, 60],
] as const
const WHOLE =
  oval(0, 0, R, R, { fill: '#e8a24a', w: 0 }) +
  oval(0, 0, R * 0.88, R * 0.88, { fill: '#d9542f', w: 0 }) +
  oval(0, 0, R * 0.85, R * 0.85, { fill: '#ffd35c', w: 0 }) +
  ON_TOP.map(
    ([x, y, r]) =>
      oval(x * R, y * R, r * R, r * R, { fill: '#dd4b3b', w: 4 }) +
      oval(x * R - 5, y * R - 5, 4, 4, { fill: '#f08d7d', w: 0 }),
  ).join('') +
  LEAVES.map(([x, y, a]) =>
    path('M-12 0Q0 -11 13 0Q0 11 -12 0Z', {
      fill: '#5fae5b',
      w: 3,
      more: `transform="translate(${String(x * R)} ${String(y * R)}) rotate(${String(a)})"`,
    }),
  ).join('')
const BELL =
  path('M-8 -50V-66Q0 -76 8 -66V-50', { fill: '#a9713a' }) +
  path('M-46 22Q-34 10 -32 -14Q-28 -52 0 -52Q28 -52 32 -14Q34 10 46 22Z', { fill: '#fbc84a' }) +
  path('M-20 -14Q-18 -36 -4 -40', { w: 6, ink: '#fff1b8' }) +
  oval(0, 32, 10, 10, { fill: '#a9713a' }) +
  path('M-52 22H52', { w: 9 })
const NTH = ['first', 'second', 'third', 'fourth'] as const

function outline(slice: Slice, r = R): string {
  const at = (p: Point): string => `${(p.x * r).toFixed(1)} ${(p.y * r).toFixed(1)}`
  const [first] = slice.corners
  if (!first) return ''
  let d = `M${at(first)}`
  slice.corners.forEach((p, i) => {
    const q = slice.corners[(i + 1) % slice.corners.length] ?? first
    const wide =
      p.arc && (Math.atan2(q.y, q.x) - Math.atan2(p.y, p.x) + 2 * Math.PI) % (2 * Math.PI) > Math.PI
    d += p.arc ? `A${String(r)} ${String(r)} 0 ${wide ? '1' : '0'} 1 ${at(q)}` : `L${at(q)}`
  })
  return `${d}Z`
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let cuts: Cut[] = was ?? []
  let set: typeof WIDE | typeof TALL = WIDE
  let played = cuts.length > 0

  const stage = makeStage(box, host, {
    name: 'Pigeon pizza',
    wide: WIDE.size,
    tall: TALL.size,
    layout(v) {
      set = v.tall ? TALL : WIDE
      const { x, y } = set.pizza
      cloth.innerHTML =
        rect(v.left - 9, v.top - 9, v.right - v.left + 18, v.bottom - v.top + 18, 0, {
          fill: '#ffe6b0',
          w: 0,
        }) +
        oval(x, y + 12, R + 62, R + 62, { fill: '#e2bf86', w: 0 }) +
        oval(x, y, R + 62, R + 62, { fill: '#fff' }) +
        `<g clip-path="url(#round)" transform="translate(${String(x)} ${String(y)})">${checks}</g>` +
        oval(x, y, R + 62, R + 62)
      bell.setAttribute('transform', at(set.bell.x, set.bell.y))
      crust.at(x - R - 20, y - R - 20, 2 * R + 40, 2 * R + 40)
      on.at(x + R + 20, y - 40, 60, 80)
      ring.at(set.bell.x - 60, set.bell.y - 78, 120, 126)
      home()
    },
  })
  const at = (x: number, y: number): string => `translate(${x.toFixed(1)} ${y.toFixed(1)})`
  const checks = Array.from({ length: 8 * 16 }, (_, k) => {
    const [i, j] = [k % 16, Math.floor(k / 16) * 2]
    return rect((i - 8) * 38, (j + (i % 2) - 8) * 38, 38, 38, 2, { fill: '#f9b3a6', w: 0 })
  }).join('')
  stage.group(
    undefined,
    `<defs><clipPath id="round"><circle r="${String(R + 60)}"/></clipPath><g id="whole">${WHOLE}</g></defs>`,
  )
  const cloth = stage.group()
  const food = stage.group()
  const mark = stage.group()
  const flock = Array.from({ length: PIGEONS }, () => {
    const outer = stage.group()
    return {
      outer,
      look: '',
      x: 0,
      y: 0,
      turn: 1,
      fat: 1,
      mood: 'ok' as Mood,
      hop: 0,
      lean: 0,
      jump: 0,
    }
  })
  const crumb = stage.group(undefined, oval(0, 0, 9, 7, { fill: '#e8a24a', w: 4 }))
  crumb.setAttribute('visibility', 'hidden')
  const bell = stage.group(undefined, BELL)

  // ── the pizza ──
  let parts: { slice: Slice; node: SVGGElement; gone: boolean }[] = []
  let gap = 0
  let slide = 0
  function bake(): void {
    food.innerHTML = ''
    parts = slices(cuts).map((slice, i) => {
      const d = outline(slice)
      const id = `s${String(i)}`
      const node = stage.group(
        food,
        `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
          path(d, { fill: '#b8742f', more: 'transform="translate(0 11)"' }) +
          `<g clip-path="url(#${id})"><use href="#whole"/></g>` +
          path(d),
      )
      return { slice, node, gone: false }
    })
    lay()
  }
  function lay(): void {
    const { x, y } = set.pizza
    for (const { slice, node, gone } of parts) {
      node.setAttribute('visibility', gone ? 'hidden' : 'visible')
      node.setAttribute(
        'transform',
        at(x + slice.middle.x * gap * R, y + slice.middle.y * gap * R + slide),
      )
    }
  }

  // ── the pigeons ──
  function home(): void {
    flock.forEach((b, i) => {
      const { x, y, turn } = set.birds[i] ?? set.birds[0]
      Object.assign(b, { x, y, turn, hop: 0, lean: 0 })
    })
    lay()
    pose()
  }
  function pose(): void {
    for (const b of flock) {
      const look = `${b.mood}${b.fat.toFixed(2)}`
      if (look !== b.look) b.outer.innerHTML = pigeon(b.mood, b.fat)
      b.look = look
      b.outer.setAttribute(
        'transform',
        `${at(b.x, b.y - b.hop)} scale(${String(b.turn * 0.95)} .95) rotate(${b.lean.toFixed(1)})`,
      )
    }
  }

  // ── cutting ──
  let first: Point | null = null
  let from: Point | null = null
  let to: Point | null = null
  let ghost = 0
  const onPizza = (p: Point): Point => ({ x: (p.x - set.pizza.x) / R, y: (p.y - set.pizza.y) / R })
  const rim = (p: Point): Point => {
    const far = Math.hypot(p.x, p.y) || 1
    return { x: p.x / far, y: p.y / far }
  }
  function showCut(): void {
    const dot = (p: Point): string => oval(p.x * R, p.y * R, 11, 11, { fill: '#e0567a', w: 4 })
    const dash = (a: Point, b: Point, w: number): string =>
      path(
        `M${(a.x * R).toFixed(1)} ${(a.y * R).toFixed(1)}L${(b.x * R).toFixed(1)} ${(b.y * R).toFixed(1)}`,
        { ink: '#e0567a', w, more: 'stroke-dasharray="3 17"' },
      )
    let inner = ''
    const p = first ?? from
    if (p && to) inner = dash(p, to, 8)
    if (first) inner += dot(first)
    if (first && to) inner += dot(to)
    // The keyboard's mark, before it has set anything.
    if (p && !first && !to) inner = dot(p)
    // TG-25: how to begin, until something has been cut.
    if (!played && !p && !host.calm && ghost > 0.02 && ghost < 1) {
      const [a, b] = [
        { x: -1.1, y: 0.35 },
        { x: lerp(-1.1, 1.1, ease(ghost)), y: lerp(0.35, -0.35, ease(ghost)) },
      ]
      inner = `<g opacity=".8">${dash(a, b, 9)}${dot(b)}</g>`
    }
    mark.setAttribute('transform', at(set.pizza.x, set.pizza.y))
    mark.innerHTML = inner
  }
  function cut(raw: Cut | null): void {
    const made = raw && straighten(raw, cuts)
    if (!made) {
      host.play('hover')
      stage.say(
        cuts.length >= MOST_CUTS ? 'That is all the cuts. Ring the bell.' : 'The knife just taps.',
      )
      return
    }
    played = true
    cuts = [...cuts, made]
    host.play('slice')
    host.write(write(cuts))
    if (host.calm) gap = 0.09
    else gap = Math.min(gap, 0.04)
    bake()
    say()
  }
  const say = (): void => {
    stage.say(`${String(parts.length)} slices.`)
  }

  // ── dinner ──
  let ringing = 0
  function dinner(): void {
    const meal = serve(parts.map((p) => p.slice.share))
    const plate = parts
    played = true
    ringing = 1
    first = from = to = null
    // What is kept is a new pizza from now on (TG-26).
    cuts = []
    host.write(write(cuts))
    const bite = plate.length > 6 ? 0.3 : 0.42
    const eaten = flock.map(() => 0)
    const steps: Step[] = [
      {
        at: 0,
        sound: () => {
          host.play('bell')
        },
      },
    ]
    meal.bites.forEach(({ pigeon: who, slice }, turn) => {
      const part = plate[slice]
      const b = flock[who]
      if (!part || !b) return
      const start = 0.75 + turn * bite
      steps.push({
        at: start,
        for: 0.5,
        show(t) {
          const { x, y } = set.pizza
          const { middle, share } = part.slice
          const k = ease(t)
          const size = lerp(1, 0.12, k)
          const [mx, my] = [middle.x * R, middle.y * R]
          const [px, py] = [
            lerp(x + mx * (1 + gap), b.x + b.turn * 92, k),
            lerp(y + my * (1 + gap), b.y - 40, k) - 60 * Math.sin(Math.PI * k),
          ]
          part.node.setAttribute(
            'transform',
            `${at(px - mx * size, py - my * size)} scale(${size.toFixed(3)})`,
          )
          if (t < 1) return
          part.gone = true
          part.node.setAttribute('visibility', 'hidden')
          eaten[who] = (eaten[who] ?? 0) + share
          b.fat = 1 + 1.15 * Math.sqrt(eaten[who] ?? 0) * Math.min(1, (eaten[who] ?? 0) * 3)
          b.mood = 'ok'
        },
      })
      steps.push({
        at: start + 0.46,
        sound: () => {
          host.play('peck')
        },
      })
    })
    let now = 0.75 + meal.bites.length * bite + 0.55
    // HG-704: one that got nothing looks at the player, and is given a crumb.
    const none = meal.eaten.flatMap((e, i) => (e === 0 ? [i] : []))
    const giver = flock[meal.full[0] ?? 0]
    none.forEach((i, k) => {
      const b = flock[i]
      if (!b || !giver) return
      steps.push({
        at: now + k * 0.35,
        for: 0.6,
        show(t) {
          b.mood = t < 1 ? 'wow' : 'glad'
          crumb.setAttribute('visibility', t < 1 ? 'visible' : 'hidden')
          crumb.setAttribute(
            'transform',
            at(
              lerp(giver.x + giver.turn * 92, b.x + b.turn * 92, t),
              lerp(giver.y - 44, b.y - 44, t) - 130 * Math.sin(Math.PI * t),
            ),
          )
        },
      })
      steps.push({
        at: now + k * 0.35 + 0.6,
        sound: () => {
          host.play('peck')
        },
      })
    })
    if (none.length) now += none.length * 0.35 + 0.7
    if (meal.dance) {
      steps.push({
        at: now,
        for: 2.2,
        show(t) {
          for (const [i, b] of flock.entries()) {
            const beat = t * 2.2 * 4 * Math.PI
            b.mood = 'glad'
            b.hop = t < 1 ? 26 * Math.abs(Math.sin(beat / 2 + (i % 2) * 0.6)) : 0
            b.lean = t < 1 ? 13 * Math.sin(beat / 2) : 0
          }
        },
        sound: () => {
          host.play('dance')
        },
      })
      steps.push({
        at: now + 1.05,
        sound: () => {
          host.play('dance')
        },
      })
      now += 2.4
    } else {
      flock.forEach((b, i) => {
        const full = meal.full.includes(i)
        const out = (set.birds[i] ?? set.birds[0]).turn
        steps.push({
          at: now + (full ? 0.5 : i * 0.1),
          for: full ? 2 : 0.9,
          show(t) {
            const v = stage.view()
            const { x: x0, y: y0 } = set.birds[i] ?? set.birds[0] // where it stood, whichever way the phone is held now
            const edge = out > 0 ? v.left - 190 : v.right + 190
            b.turn = -out
            if (full) {
              // Too full to fly: off it waddles.
              b.mood = 'full'
              b.x = lerp(x0, edge, t)
              b.lean = 9 * Math.sin(t * 34)
              b.hop = 7 * Math.abs(Math.sin(t * 34))
            } else {
              b.mood = 'glad'
              b.x = lerp(x0, edge, t * t)
              b.y = lerp(y0, y0 - 330, t)
              b.lean = 6 * Math.sin(t * 60)
            }
          },
        })
        if (!full)
          steps.push({
            at: now + i * 0.1,
            sound: () => {
              host.play('flap')
            },
          })
        else
          steps.push({
            at: now + 0.5,
            sound: () => {
              host.play('coo')
            },
          })
      })
      now += 2.6
    }
    steps.push({
      at: now,
      for: 0.6,
      show(t) {
        if (parts === plate) {
          gap = 0
          bake()
          for (const b of flock) Object.assign(b, { fat: 1, mood: 'ok', look: '' })
          home()
        }
        slide = (1 - ease(t)) * (stage.view().top - set.pizza.y - R - 40)
        lay()
        if (!meal.dance) for (const b of flock) b.hop = (1 - ease(t)) * 420
      },
      sound: () => {
        host.play('cake')
      },
    })
    stage.react(steps, () => {
      slide = 0
      gap = 0
      if (parts === plate) bake()
      for (const b of flock) Object.assign(b, { fat: 1, mood: 'ok' })
      home()
    })
    const who = meal.full.map((i) => NTH[i] ?? '').join(' and ')
    stage.say(
      meal.dance
        ? 'All four pigeons had the same. They dance. A new pizza comes.'
        : `The ${who} pigeon${meal.full.length > 1 ? 's' : ''} had the most, and waddle${meal.full.length > 1 ? '' : 's'} off. A new pizza comes.`,
    )
  }

  // ── keys: a mark goes round the crust like a clock's hand (HG-702) ──
  let hand = (MARKS * 3) / 4 // twelve o'clock
  const crust = stage.key(
    'The pizza. Arrow keys move a mark round the crust, Enter sets each end of a cut',
    () => {
      const p = markAt(hand)
      if (!first) {
        first = p
        to = null
        host.begun()
        host.play('hover')
        stage.say(`A cut from ${clockOf(hand)}. Move the mark, then press again.`)
      } else {
        const raw = through(first, p)
        first = to = null
        cut(raw)
      }
    },
  )
  function step(way: number): void {
    hand = (hand + way + MARKS) % MARKS
    if (first) to = markAt(hand)
    else from = markAt(hand)
    stage.say(clockOf(hand))
    stage.wake()
  }
  crust.node.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!way || stage.reacting()) return
    e.preventDefault()
    e.stopPropagation()
    step(way)
  })
  // A phone's screen reader has no arrow keys.
  const on = stage.key('Move the mark on round the crust', () => {
    step(1)
  })
  for (const { node } of [crust, on])
    node.addEventListener('blur', () => {
      from = null
      stage.wake()
    })
  const ring = stage.key('Ring the dinner bell', dinner)

  let clock = 0
  stage.frame((dt, t) => {
    clock += dt
    if (!stage.reacting()) {
      gap = near(gap, cuts.length ? 0.09 : 0, dt, 9)
      lay()
      flock.forEach((b, i) => {
        // They shift about while they wait.
        b.jump = Math.max(0, b.jump - dt * 1.8)
        b.hop = host.calm
          ? 0
          : 5 * Math.max(0, Math.sin(t * 2.2 + i * 1.7)) ** 6 +
            46 * Math.abs(Math.sin(b.jump * Math.PI * 2)) * b.jump
      })
    }
    ringing = Math.max(0, ringing - dt * 1.1)
    ghost = (clock % 4) / 1.3
    bell.setAttribute(
      'transform',
      `${at(set.bell.x, set.bell.y)} rotate(${(host.calm ? 0 : Math.sin(ringing * 42) * 24 * ringing).toFixed(1)} 0 -60)`,
    )
    showCut()
    pose()
    return (
      !host.calm || ringing > 0 || flock.some((b) => b.jump > 0) || gap !== (cuts.length ? 0.09 : 0)
    )
  })

  const onBell = (p: Point): boolean => Math.hypot(p.x - set.bell.x, p.y - set.bell.y + 12) < 74
  /** TG-04: a touch that means nothing makes the nearest pigeon jump. */
  function coo(p: Point): void {
    const far = (b: Point): number => Math.hypot(b.x - p.x, b.y - p.y)
    const [nearest] = flock.toSorted((a, b) => far(a) - far(b))
    if (nearest) nearest.jump = 1
    host.play('coo')
  }
  let swipe: Point | null = null
  stage.finger({
    down(p) {
      swipe = onBell(p) ? null : onPizza(p)
    },
    move(p) {
      if (!swipe) return
      host.begun()
      first = null
      from = swipe
      to = onPizza(p)
    },
    up(p, far) {
      const start = swipe
      swipe = null
      from = to = null
      if (!start) {
        if (onBell(p)) dinner()
        return
      }
      const q = onPizza(p)
      if (far) {
        const raw = swiped(start, q)
        if (raw) cut(raw)
        else coo(p)
        return
      }
      // Two taps: one end of the cut, then the other.
      const r = Math.hypot(q.x, q.y)
      if (r < 0.45 || r > 1.35) {
        first = null
        coo(p)
        return
      }
      if (first) {
        const raw = through(first, rim(q))
        first = null
        cut(raw)
      } else {
        first = rim(q)
        host.begun()
        host.play('hover')
      }
    },
    cancel() {
      swipe = from = to = null
    },
  })
  if (cuts.length >= MOST_CUTS) host.begun() // only the bell is left
  bake()
  gap = cuts.length ? 0.09 : 0
  return stage.game({
    rest() {
      stage.hurry()
      first = null
    },
  })
}
