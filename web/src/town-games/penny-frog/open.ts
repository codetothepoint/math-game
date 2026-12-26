// Penny frog up close (specs/games/w04-hearthbake.md HG-901 to HG-905). Every penny counts the moment it is tossed (TG-26); what
// is drawn follows by itself, however many are in the air.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path } from '../draw.ts'
import { fill, paving, roofs, sky, trees } from '../scene.ts'
import { lerp, makeStage, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { type Coins, NEW, read, TEN, toss, write } from './frog.ts'

interface Spot {
  readonly size: readonly [number, number]
  readonly frog: Point
  readonly purse: Point
  readonly dish: Point
}
const WIDE: Spot = {
  size: [900, 560],
  frog: { x: 345, y: 270 },
  purse: { x: 95, y: 440 },
  dish: { x: 730, y: 385 },
}
const TALL: Spot = {
  size: [560, 880],
  frog: { x: 290, y: 320 },
  purse: { x: 105, y: 720 },
  dish: { x: 375, y: 715 },
}
const PENNY = 21
const DIME = 16.5
const COPPER = '#d98046'
const SILVER = '#dfe6ee'
const penny =
  oval(0, 0, PENNY, PENNY, { fill: COPPER, w: 4 }) +
  path('M0 11C-14 5 -11 -9 0 -13C11 -9 14 5 0 11ZM0 14V-5', { ink: '#a85524', w: 2.5 })
const dime =
  oval(0, 0, DIME, DIME, { fill: SILVER, w: 4 }) +
  path('M0 9V-9M-7 2Q0 8 7 2M-6 -4Q0 1 6 -4', { ink: '#8d9bad', w: 2.5 })
const star = Array.from({ length: 10 }, (_, i) => {
  const [a, r] = [(i * Math.PI) / 5, i % 2 ? 13 : 31]
  return `${i ? 'L' : 'M'}${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`
}).join('')
const dollar =
  oval(0, 0, 58, 58, { fill: SILVER }) +
  oval(0, 0, 47, 47, { ink: '#8d9bad', w: 3 }) +
  path(`${star}Z`, { fill: '#f4f8fc', ink: '#8d9bad', w: 3.5 })

const BELLY = 104
/** The places for ten coins, in two rows of five. */
const row = (i: number, wide: number, high: number): Point => ({
  x: ((i % 5) - 2) * wide,
  y: (Math.floor(i / 5) - 0.5) * high,
})
const slot = (i: number): Point => {
  const p = row(i, 44.5, 60)
  return { x: p.x, y: p.y + 66 }
}
const bed = (i: number): Point => {
  const p = row(i, 46, 42)
  return { x: p.x, y: p.y + 27 }
}
const DOLLAR: Point = { x: 0, y: -78 }
const MOUTH: Point = { x: 0, y: -92 }

const GREEN = '#7cc05a'
const DARK = '#5da244'
// the frog from behind forward: its key, its legs, itself, and a glass belly
const BACK =
  `<g id="wind" transform="translate(154 -20)">${path('M-40 0H8', { ink: '#a87a1c', w: 12 })}${path(
    'M8 -4C10 -44 52 -44 48 -12C46 0 20 0 10 0C20 0 46 0 48 12C52 44 10 44 8 4Z',
    { fill: '#fbc84a' },
  )}</g>` +
  [-1, 1]
    .map(
      (s) =>
        path(
          `M${String(s * 70)} 150Q${String(s * 190)} 176 ${String(s * 168)} 70Q${String(s * 156)} 20 ${String(s * 96)} 60Z`,
          {
            fill: DARK,
          },
        ) +
        path(
          `M${String(s * 60)} 172Q${String(s * 130)} 150 ${String(s * 172)} 172Q${String(s * 160)} 190 ${String(s * 60)} 190Z`,
          { fill: GREEN },
        ),
    )
    .join('')
const BODY =
  path('M-136 40C-148 -60 -112 -150 0 -150S148 -60 136 40C132 140 90 178 0 178S-132 140 -136 40Z', {
    fill: GREEN,
  }) +
  [-1, 1]
    .map(
      (s) =>
        oval(s * 58, -146, 40, 38, { fill: GREEN }) +
        oval(s * 58, -150, 25, 25, { fill: '#fff', w: 4 }),
    )
    .join('') +
  oval(-88, -66, 13, 8, { fill: '#f5a6a0', w: 0 }) +
  oval(88, -66, 13, 8, { fill: '#f5a6a0', w: 0 })
const GLASS =
  oval(0, 66, BELLY + 17, BELLY, { fill: '#eaf8fb' }) +
  Array.from({ length: TEN }, (_, i) => {
    const p = slot(i)
    return oval(p.x, p.y, PENNY - 3, PENNY - 3, {
      ink: '#bcdde4',
      w: 3,
      more: 'stroke-dasharray="7 7"',
    })
  }).join('')
const SHINE = path('M-78 20Q-62 -14 -30 -22', { ink: '#ffffff', w: 9 })
const PURSE =
  path('M-64 -30C-104 40 -84 86 0 86S104 40 64 -30Z', { fill: '#d6485c' }) +
  path('M-40 20Q-46 52 -20 66', { ink: '#ef8b98', w: 7 }) +
  path('M-66 -28Q0 -8 66 -28L58 -48Q0 -30 -58 -48Z', { fill: '#fbc84a' }) +
  oval(-11, -56, 10, 10, { fill: '#fbc84a' }) +
  oval(11, -60, 10, 10, { fill: '#fbc84a' })
const PEEK = `<g transform="translate(-26 -52) rotate(-14)">${penny}</g><g transform="translate(24 -56) rotate(12)">${penny}</g>`

/** Something on its way: t runs from 0 to 1 in `secs`, after `wait`. */
interface Fly {
  readonly node: SVGGElement
  readonly from: Point
  readonly to: Point
  readonly secs: number
  readonly high: number
  readonly spin: number
  /** It is there to be seen before it sets off. */
  readonly lies?: boolean
  t: number
  readonly end: () => void
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let coins: Coins = was ?? NEW
  /** What is drawn: what has landed so far. */
  let shown: Coins = coins
  let dimesUp = 0 // in the air, on their way to the dish
  let played = was !== null
  let set = WIDE

  const stage = makeStage(box, host, {
    name: 'Penny frog',
    wide: WIDE.size,
    tall: TALL.size,
    layout(v) {
      set = v.tall ? TALL : WIDE
      settle() // what was in the air arrives before everything moves
      const edge = set.frog.y + 178
      const far = edge - 170 // where the fountain's far rim is
      const w = v.right - v.left + 20
      room.innerHTML =
        // the square behind it, then the fountain's far rim and its water
        sky(v, far - 60) +
        roofs(v, far - 86) +
        trees(v, far - 56, 0.7) +
        paving(v, far - 60) +
        rect(v.left - 10, far - 8, w, 30, 0, { fill: '#fbf0d8', ink: '#dcc391', w: 5 }) +
        fill(v, '#9ed6ef', far + 22, edge) +
        Array.from({ length: 8 }, (_, i) => {
          const [x, y] = [
            v.left + ((i * 157 + 40) % (v.right - v.left)),
            far + 52 + ((i * 61) % (edge - far - 84)),
          ]
          return path(`M${String(x - 34)} ${String(y)}q17 -12 34 0t34 0`, { ink: '#c4e9f8', w: 7 })
        }).join('') +
        rect(v.left - 10, edge - 14, w, v.bottom - edge + 40, 0, { fill: '#f0dcb4' }) +
        rect(v.left - 10, edge - 12, w, 22, 0, { fill: '#fbf0d8', w: 0 }) +
        Array.from({ length: Math.ceil(w / 230) }, (_, i) =>
          path(`M${String(v.left + 90 + i * 230)} ${String(edge + 16)}V${String(v.bottom + 20)}`, {
            ink: '#dcc391',
            w: 5,
          }),
        ).join('')
      place(frog, set.frog)
      place(purse, set.purse)
      place(dish, set.dish)
      feed.at(set.purse.x - 85, set.purse.y - 95, 170, 185)
      croak.at(set.frog.x - 130, set.frog.y - 190, 260, 370)
      plate.at(set.dish.x - 130, set.dish.y - 140, 260, 250)
    },
  })
  const place = (g: Element, p: Point, more = ''): void => {
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${more}`)
  }
  const room = stage.group()
  const dish = stage.group(
    undefined,
    oval(0, 34, 150, 78, { fill: '#c9d7e6' }) +
      oval(0, 26, 150, 76, { fill: '#f7fbff' }) +
      oval(0, 24, 126, 58, { fill: '#e6eff8', w: 3 }) +
      oval(DOLLAR.x, DOLLAR.y, 52, 52, { ink: '#e8cf9d', w: 5, more: 'stroke-dasharray="12 12"' }),
  )
  const rattled = stage.group(
    dish,
    path('M-168 -20l-20 -14M-120 -56l-12 -22M120 -56l12 -22M168 -20l20 -14', { w: 7 }),
  )
  const big = stage.group(dish)
  const dimes = Array.from({ length: TEN }, (_, i) => {
    const g = stage.group(dish, dime)
    place(g, bed(i))
    return g
  })
  const frog = stage.group(undefined, BACK)
  const body = stage.group(frog, BODY)
  const pupils = stage.group(body)
  const mouth = stage.group(body)
  const belly = stage.group(frog, GLASS)
  const pennies = Array.from({ length: TEN }, (_, i) => {
    const g = stage.group(belly, penny)
    place(g, slot(i))
    return g
  })
  stage.group(frog, SHINE)
  const purse = stage.group(undefined, PEEK + PURSE)
  const air = stage.group()
  const inHand = stage.group(undefined, penny)
  inHand.setAttribute('visibility', 'hidden')
  const wind = frog.querySelector('#wind')

  function draw(): void {
    pennies.forEach((g, i) => {
      g.setAttribute('visibility', i < shown.pennies ? 'visible' : 'hidden')
    })
    dimes.forEach((g, i) => {
      g.setAttribute('visibility', i < shown.dimes ? 'visible' : 'hidden')
    })
    big.innerHTML = shown.dollar ? dollar : ''
    place(big, DOLLAR)
  }

  // ── what is on its way ──
  const flights: Fly[] = []
  function land(f: Fly): void {
    f.node.remove()
    f.end()
  }
  function settle(): void {
    for (const f of flights.splice(0)) f.node.remove()
    dimesUp = 0
    shown = coins
    draw()
  }
  function fly(inner: string, f: Omit<Fly, 'node' | 't'>, wait = 0): void {
    const node = stage.group(air, inner)
    if (!f.lies) node.setAttribute('visibility', 'hidden')
    place(node, f.from)
    flights.push({ ...f, node, t: -wait / f.secs })
    stage.wake()
  }
  const frogAt = (p: Point): Point => ({ x: set.frog.x + p.x, y: set.frog.y + p.y })
  const dishAt = (p: Point): Point => ({ x: set.dish.x + p.x, y: set.dish.y + p.y })

  let gulp = 0
  let hiccup = 0
  let bow = 0
  let hop = 0
  let shake = 0
  let jingle = 0
  let blink = 0
  let spin = 0
  /** A penny reaches the belly. The tenth makes the frog hiccup: the ten drop away inside, and a dime comes up. */
  function swallow(): void {
    gulp = 1
    host.play('gulp')
    if (shown.pennies + 1 < TEN) {
      shown = { ...shown, pennies: shown.pennies + 1 }
      draw()
      return
    }
    shown = { ...shown, pennies: 0 }
    draw()
    for (let i = 0; i < TEN; i++) {
      const p = frogAt(slot(i))
      fly(
        penny,
        {
          from: p,
          to: { x: lerp(p.x, set.frog.x, 0.4), y: set.frog.y + 166 },
          secs: 0.3,
          high: 26,
          spin: 0.4,
          lies: true,
          end: () => undefined,
        },
        0.12 + (i % 5) * 0.03,
      )
    }
    hiccup = 1
    host.play('hiccup')
    const spot = bed((shown.dimes + dimesUp) % TEN)
    dimesUp++
    fly(
      dime,
      { from: frogAt(MOUTH), to: dishAt(spot), secs: 0.55, high: 170, spin: 3, end: ring },
      0.45,
    )
  }
  /** A dime reaches the dish. With the tenth the frog bows, they slide away, and a dollar stands up. */
  function ring(): void {
    dimesUp--
    jingle = 1
    host.play('dime')
    if (shown.dimes + 1 < TEN) {
      shown = { ...shown, dimes: shown.dimes + 1 }
      draw()
      return
    }
    const last = shown.dollar
    shown = { ...shown, dimes: 0, dollar: false }
    draw()
    bow = 1
    for (let i = 0; i < TEN; i++)
      fly(
        dime,
        {
          from: dishAt(bed(i)),
          to: dishAt({ x: bed(i).x * 0.2, y: DOLLAR.y + 30 }),
          secs: 0.35,
          high: 20,
          spin: 0.5,
          lies: true,
          end: () => undefined,
        },
        0.05 + i * 0.03,
      )
    if (last)
      fly(dollar, {
        from: dishAt(DOLLAR),
        to: { x: set.dish.x + 420, y: set.dish.y - 40 },
        secs: 0.5,
        high: 60,
        spin: 1.5,
        end: () => undefined,
      })
    fly(
      dollar,
      {
        from: dishAt({ x: 0, y: 30 }),
        to: dishAt(DOLLAR),
        secs: 0.6,
        high: 90,
        spin: 1,
        end: () => {
          shown = { ...shown, dollar: true }
          draw()
          jingle = 1
          host.play('dollar')
        },
      },
      0.55,
    )
  }

  const count = (n: number, one: string, many: string): string =>
    `${String(n)} ${n === 1 ? one : many}`
  const inside = (): string => (coins.pennies ? count(coins.pennies, 'penny', 'pennies') : 'empty')
  const onDish = (): string =>
    [
      ...(coins.dimes ? [count(coins.dimes, 'dime', 'dimes')] : []),
      ...(coins.dollar ? ['a dollar'] : []),
    ].join(' and ') || 'empty'
  function name(): void {
    croak.name(`Frog, its belly: ${inside()}`)
    plate.name(`Dish: ${onDish()}`)
  }
  function throwOne(from: Point): void {
    played = true
    const { coins: next, up } = toss(coins)
    coins = next
    host.write(write(coins))
    host.play('coin')
    name()
    stage.say(
      up === 'dollar'
        ? 'The frog bows, and out comes a dollar.'
        : up === 'dime'
          ? `The frog hiccups, and out comes a dime. Dish: ${onDish()}.`
          : `In the frog: ${inside()}.`,
    )
    if (host.calm) swallow()
    else
      fly(penny, {
        from,
        to: frogAt(MOUTH),
        secs: 0.42,
        high: Math.max(40, from.y - set.frog.y + 170) * 0.55,
        spin: 2,
        end: swallow,
      })
  }

  // ── by hand ──
  let hand: { at: Point | null } | null = null
  const close = (p: Point): boolean =>
    Math.hypot(p.x - set.frog.x, p.y - (set.frog.y + MOUTH.y)) < 175
  const on = (p: Point, at: Point, w: number, up: number, down: number): boolean =>
    Math.abs(p.x - at.x) < w && p.y > at.y - up && p.y < at.y + down
  const mouthOfPurse = (): Point => ({ x: set.purse.x, y: set.purse.y - 60 })

  const feed = stage.key('Toss a penny to the frog', () => {
    throwOne(mouthOfPurse())
  })
  const croak = stage.key('', () => {
    poke()
  })
  const plate = stage.key('', () => {
    rattle()
  })
  function poke(): void {
    hop = 1
    host.play('ribbit')
    stage.say(`Ribbit. In the frog: ${inside()}.`)
  }
  function rattle(): void {
    jingle = 1
    host.play(shown.dimes || shown.dollar ? 'dime' : 'tick')
    stage.say(`Dish: ${onDish()}.`)
  }
  name()
  stage.finger({
    down(p) {
      if (on(p, set.purse, 95, 105, 100)) hand = { at: null }
    },
    move(p) {
      if (!hand) return
      host.begun()
      hand.at = p
    },
    up(p, far) {
      const mine = hand
      hand = null
      if (mine) {
        if (!far || on(p, set.purse, 95, 105, 100)) throwOne(mouthOfPurse())
        else if (close(p)) throwOne(p)
        else {
          // dropped somewhere else: it hops back into the purse
          shake = 1
          host.play('tick')
          fly(penny, {
            from: p,
            to: mouthOfPurse(),
            secs: 0.35,
            high: 50,
            spin: 2,
            end: () => undefined,
          })
        }
      } else if (far) return
      else if (on(p, set.frog, 170, 200, 190)) poke()
      else if (on(p, set.dish, 155, 145, 115)) rattle()
      else host.play('splash')
    },
    cancel() {
      hand = null
    },
    // two thumbs are quicker than one, and every penny counts (HG-903)
    also(p) {
      if (on(p, set.purse, 95, 105, 100)) throwOne(mouthOfPurse())
    },
  })
  stage.frame((dt, t) => {
    const calm = host.calm
    // In turn, and each as if it were alone. What ends may start more.
    for (const f of [...flights]) {
      if (!flights.includes(f)) continue
      f.t += dt / f.secs
      if (calm || f.t >= 1) {
        flights.splice(flights.indexOf(f), 1)
        land(f)
        continue
      }
      f.node.setAttribute('visibility', f.t < 0 && !f.lies ? 'hidden' : 'visible')
      const u = Math.max(0, f.t)
      place(
        f.node,
        {
          x: lerp(f.from.x, f.to.x, u),
          y: lerp(f.from.y, f.to.y, u) - 4 * f.high * u * (1 - u),
        },
        `scale(${Math.max(0.25, Math.abs(Math.cos(u * f.spin * Math.PI))).toFixed(2)} 1)`,
      )
    }
    const fade = (v: number, speed: number): number => Math.max(0, v - dt * speed)
    gulp = fade(gulp, 3.6)
    hiccup = fade(hiccup, 1.7)
    bow = fade(bow, 0.8)
    hop = fade(hop, 1.8)
    shake = fade(shake, 2)
    jingle = fade(jingle, 2.2)
    blink = fade(blink, 1)
    if (!calm) spin += dt * (1.2 + 14 * hiccup)
    const near =
      flights.some((f) => f.end === swallow && f.t > 0.35) || (hand?.at && close(hand.at))
    const wide = near || hiccup > 0.45 ? 1 : gulp > 0.5 || hop > 0.4 ? 0.25 : 0
    mouth.innerHTML = wide
      ? oval(0, MOUTH.y, 34 + 14 * wide, 8 + 24 * wide, { fill: '#7d2435' }) +
        path(`M-20 ${(MOUTH.y + 6 + 12 * wide).toFixed(1)}q20 -12 40 0`, { ink: '#f08d8d', w: 8 })
      : path(`M-64 ${String(MOUTH.y - 6)}Q0 ${String(MOUTH.y + 26)} 64 ${String(MOUTH.y - 6)}`, {
          w: 6,
        })
    // it looks at the coin in the air, or in the hand
    const at = hand?.at ?? null
    const [lx, ly] = at ? [at.x - set.frog.x, at.y - set.frog.y + 150] : [-60, 60]
    const far = Math.hypot(lx, ly) || 1
    const shut = calm ? false : blink > 0 || bow > 0.3
    pupils.innerHTML = [-1, 1]
      .map((s) =>
        shut
          ? path(`M${String(s * 58 - 22)} -150q22 14 44 0`, { fill: GREEN, w: 5 })
          : oval(s * 58 + (lx / far) * 10, -150 + (ly / far) * 10, 11, 12, {
              fill: '#2b2230',
              w: 0,
            }) +
            oval(s * 58 + (lx / far) * 10 - 4, -154 + (ly / far) * 10, 4, 4, {
              fill: '#fff',
              w: 0,
            }),
      )
      .join('')
    const jerk = calm ? 0 : Math.sin(hiccup * 22) * hiccup
    const squash = calm ? 0 : Math.sin(gulp * Math.PI) * 0.05 + jerk * 0.05
    const lift = calm ? 0 : Math.sin(Math.PI * Math.min(1, hop)) * 60
    const dip = calm ? 0 : Math.sin(Math.PI * Math.min(1, bow)) * 0.16
    place(
      frog,
      { x: set.frog.x, y: set.frog.y - lift - 26 * jerk },
      `translate(0 178) scale(${(1 + squash + dip * 0.4).toFixed(3)} ${(1 - squash - dip).toFixed(3)}) translate(0 -178)`,
    )
    wind?.setAttribute(
      'transform',
      `translate(154 -20) scale(1 ${(calm ? 1 : Math.cos(spin)).toFixed(2)})`,
    )
    // TG-25: until the first toss, the purse gives a little jump now and then.
    const call =
      !played && !calm ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.4) > 0.55 ? 1 : 0) : 0
    place(
      purse,
      { x: set.purse.x, y: set.purse.y - call * 12 },
      `rotate(${(calm ? 0 : Math.sin(shake * 26) * shake * 7).toFixed(2)})`,
    )
    place(
      dish,
      { x: set.dish.x, y: set.dish.y },
      `rotate(${(calm ? 0 : Math.sin(jingle * 34) * jingle * 2).toFixed(2)})`,
    )
    // with reduce motion on, a few lines round it say what the shaking would
    rattled.setAttribute('visibility', calm && jingle > 0 ? 'visible' : 'hidden')
    if (hand?.at) place(inHand, hand.at)
    inHand.setAttribute('visibility', hand?.at ? 'visible' : 'hidden')
    return (
      flights.length > 0 ||
      (!played && !calm) ||
      Math.max(gulp, hiccup, bow, hop, shake, jingle, blink) > 0
    )
  })

  // It blinks now and then; between, nothing has to be drawn.
  function nap(): void {
    stage.scope.setTimeout(() => {
      if (!host.calm) {
        blink = 0.12
        stage.wake()
      }
      nap()
    }, 4300)
  }
  nap()
  return stage.game({
    rest() {
      settle()
    },
  })
}
