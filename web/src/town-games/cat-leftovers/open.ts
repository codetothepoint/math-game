// Leftovers for the cat up close (specs/games/w04-port-ledger.md PG-201 to PG-206).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { cat, countingHouse, fish, flying, gull, stone, TUXEDO } from '../harbor.ts'
import { makeSign } from '../signs.ts'
import { ease, lerp, makeStage, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  come,
  each,
  fed,
  FISH,
  left,
  type Lunch,
  NEW,
  next,
  read,
  write,
} from './leftovers.ts'

interface Layout {
  readonly size: readonly [number, number]
  readonly rail: { readonly x: number; readonly w: number; readonly y: number }
  readonly gull: number
  readonly crate: Point
  readonly cat: Point
  readonly dish: Point
  readonly slate: Point
}
const WIDE: Layout = {
  size: [1120, 700],
  rail: { x: 40, w: 1040, y: 236 },
  gull: 1.12,
  crate: { x: 560, y: 540 },
  cat: { x: 196, y: 560 },
  dish: { x: 326, y: 560 },
  slate: { x: 920, y: 470 },
}
const TALL: Layout = {
  size: [680, 1080],
  rail: { x: 10, w: 660, y: 250 },
  gull: 0.94,
  crate: { x: 470, y: 590 },
  cat: { x: 120, y: 620 },
  dish: { x: 236, y: 636 },
  slate: { x: 340, y: 770 },
}
const [CRATE_W, CRATE_H] = [270, 170]
/** Seconds from one round of fish to the next, and for all of them at most. */
const [ROUND, ALL] = [0.24, 2.6]

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let lunch: Lunch = was ?? NEW
  /** What shows: while a fed cat eats, the lunch before the one that is kept. */
  let shown = lunch
  let played = was !== null
  /** The fish have been dealt out, and are still where they went. */
  let dealt = false
  let l: Layout = WIDE

  const stage = makeStage(box, host, {
    name: 'Leftovers for the cat',
    wide: WIDE.size,
    tall: TALL.size,
    over: 30,
    layout(v) {
      l = v.tall ? TALL : WIDE
      const floor = l.rail.y - 60
      ground.innerHTML = countingHouse(v, floor) + stone(v, floor, 300)
      const { x, w, y } = l.rail
      rail.innerHTML =
        [x + 60, x + w / 2, x + w - 60]
          .map((p) => rect(p - 14, y + 6, 28, 74, 6, { fill: '#b9854a', w: 5 }))
          .join('') + rect(x, y, w, 24, 9, { fill: '#d9a566', w: 5 })
      const bottom = v.tall ? 900 : 610
      if (v.tall) {
        fewer.at(20, bottom, 150, 78)
        more.at(186, bottom, 150, 78)
        share.at(370, bottom, 290, 78)
        other.at(370, bottom + 96, 290, 72)
      } else {
        fewer.at(40, bottom, 176, 80)
        more.at(234, bottom, 176, 80)
        share.at(446, bottom, 228, 80)
        other.at(800, bottom, 240, 80)
      }
      crateKey.at(l.crate.x - CRATE_W / 2, l.crate.y - CRATE_H, CRATE_W, CRATE_H)
      draw()
      // whatever was in the air is where it was going
      if (dealt) land()
    },
  })
  const ground = stage.group()
  const rail = stage.group()
  const flock = stage.group()
  const things = stage.group()
  const pile = stage.group()
  const front = stage.group()
  const slate = stage.group()
  const puss = stage.group()
  const wish = stage.group()
  const air = stage.group()
  const swimmers = Array.from({ length: FISH[1] }, (_, i) => {
    const g = stage.group(air, `<g>${fish(i % 3 ? '#8fc3d9' : '#a9d6e6')}</g>`)
    g.setAttribute('visibility', 'hidden')
    return g
  })

  const crateKey = stage.key('', deal)
  const fewer = makeSign(stage, '− gull', 'Send a gull away', () => {
    call(-1)
  })
  const more = makeSign(stage, '+ gull', 'Call another gull', () => {
    call(1)
  })
  const share = makeSign(stage, 'Share', 'Share the fish out', deal, { fill: '#bfe3d6' })
  const other = makeSign(stage, 'New crate', 'Another crate of fish', () => {
    lunch = shown = next(Math.random, lunch)
    host.write(write(lunch))
    host.play('thump')
    fresh()
    tell()
  })

  // ── drawing ──
  const seat = (i: number, of = shown.gulls): Point => {
    const apart = Math.min(150, (l.rail.w - 60) / Math.max(4, of))
    return { x: l.rail.x + l.rail.w / 2 + (i - (of - 1) / 2) * apart, y: l.rail.y + 2 }
  }
  /** Where a gull's nth fish lies, on the rail in front of it and down: in threes, or fewer where there are
   *  many gulls beside each other. */
  const heap = (i: number, n: number): Point => {
    const s = seat(i)
    const wide = shown.gulls < 4 ? 3 : shown.gulls < 7 ? 2 : 1
    return {
      x: s.x + ((n % wide) - (wide - 1) / 2) * 44,
      y: s.y + 20 + Math.floor(n / wide) * 13,
    }
  }
  const leftover = (n: number): Point => ({
    x: l.dish.x + (n % 2 ? 14 : -14),
    y: l.dish.y - 16 - Math.floor(n / 2) * 13,
  })
  const place = (g: Element, p: Point, more = ''): void => {
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${more}`)
  }
  let mood: Parameters<typeof cat>[1] = 'ok'
  function drawCat(how: typeof mood): void {
    mood = how
    puss.innerHTML = cat(TUXEDO, how)
    place(puss, l.cat, 'scale(1.12)')
  }
  /** The fish still in the crate, as a heap over its rim. */
  function drawPile(n: number): void {
    const { x, y } = l.crate
    const rows = Math.min(3, Math.ceil(n / 7))
    pile.innerHTML = Array.from({ length: Math.min(n, rows * 7) }, (_, i) => {
      const [col, row] = [i % 7, Math.floor(i / 7)]
      const at = {
        x: x + (col - 3) * 33 + (row % 2 ? 14 : 0),
        y: y - CRATE_H + 12 - row * 13 - (3 - Math.abs(col - 3)) * 4,
      }
      return `<g transform="translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${String(((i * 47) % 40) - 20)})">${fish(i % 3 ? '#8fc3d9' : '#a9d6e6')}</g>`
    }).join('')
  }
  function draw(): void {
    flock.innerHTML = Array.from({ length: shown.gulls }, (_, i) => {
      const s = seat(i)
      return `<g data-gull="${String(i)}" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${String(l.gull)})">${gull(dealt && fed(shown) ? 'glad' : 'ok')}</g>`
    }).join('')
    const { x, y } = l.crate
    things.innerHTML =
      rect(x - CRATE_W / 2 + 10, y - CRATE_H - 4, CRATE_W - 20, 40, 8, { fill: '#8a5a34', w: 5 }) +
      path(
        `M${String(l.dish.x - 52)} ${String(l.dish.y - 20)}Q${String(l.dish.x - 44)} ${String(l.dish.y + 8)} ${String(l.dish.x)} ${String(l.dish.y + 8)}T${String(l.dish.x + 52)} ${String(l.dish.y - 20)}Z`,
        { fill: '#d95b45' },
      ) +
      oval(l.dish.x, l.dish.y - 20, 52, 13, { fill: '#f08a72' })
    front.innerHTML =
      rect(x - CRATE_W / 2, y - CRATE_H + 22, CRATE_W, CRATE_H - 22, 10, { fill: '#efc286' }) +
      path(
        `M${String(x - CRATE_W / 2 + 5)} ${String(y - 98)}h${String(CRATE_W - 10)}M${String(x - CRATE_W / 2 + 5)} ${String(y - 50)}h${String(CRATE_W - 10)}`,
        { ink: '#c98d4c', w: 5 },
      ) +
      rect(x - CRATE_W / 2, y - CRATE_H + 22, 24, CRATE_H - 22, 7, { fill: '#dba868' }) +
      rect(x + CRATE_W / 2 - 24, y - CRATE_H + 22, 24, CRATE_H - 22, 7, { fill: '#dba868' }) +
      word(x - 34, y - 42, 84, String(shown.fish), '#4a2318') +
      `<g transform="translate(${String(x + 56)} ${String(y - 70)}) scale(1.5)">${fish()}</g>`
    const b = { x: l.cat.x + 96, y: l.cat.y - 196 }
    wish.innerHTML =
      path(
        `M${String(b.x - 40)} ${String(b.y + 30)}L${String(l.cat.x + 34)} ${String(l.cat.y - 128)}L${String(b.x)} ${String(b.y + 36)}Z`,
        { fill: '#ffffff' },
      ) +
      rect(b.x - 76, b.y - 46, 152, 88, 34, { fill: '#ffffff' }) +
      path(`M${String(b.x - 34)} ${String(b.y + 38)}L${String(b.x - 6)} ${String(b.y + 38)}`, {
        ink: '#ffffff',
        w: 8,
      }) +
      word(b.x - 30, b.y + 21, 62, String(shown.want), '#4a2318') +
      `<g transform="translate(${String(b.x + 32)} ${String(b.y)}) scale(1.35)">${fish()}</g>`
    drawPile(dealt ? 0 : shown.fish)
    drawCat(mood)
    drawSlate()
  }
  function drawSlate(): void {
    const { x, y } = l.slate
    slate.innerHTML =
      rect(x - 160, y - 46, 320, 104, 14, { fill: '#a5642f' }) +
      rect(x - 146, y - 33, 292, 78, 8, { fill: '#2b4f4b', w: 4 }) +
      (dealt
        ? word(x, y + 18, 36, `${String(each(shown))} each, ${String(left(shown))} left`, '#fffaf0')
        : word(x, y + 18, 36, `${String(shown.gulls)} gulls`, '#fffaf0'))
  }
  /** Every fish where it ends up. */
  function land(): void {
    const [n, k] = [each(shown), shown.gulls]
    swimmers.forEach((g, i) => {
      g.setAttribute('visibility', i < shown.fish ? 'visible' : 'hidden')
      if (i < n * k) place(g, heap(i % k, Math.floor(i / k)))
      else if (i < shown.fish) place(g, leftover(i - n * k))
    })
  }
  function label(): void {
    crateKey.name(
      `A crate of ${String(shown.fish)} fish and ${String(shown.gulls)} gulls. The cat wants ${String(shown.want)} left over. Share the fish out`,
    )
  }
  const tell = (): void => {
    stage.say(
      `${String(shown.fish)} fish. The cat wants ${String(shown.want)}. ${String(shown.gulls)} gulls.`,
    )
  }
  /** The fish are in the crate, waiting to be shared. */
  function fresh(): void {
    dealt = false
    mood = 'ok'
    for (const g of swimmers) g.setAttribute('visibility', 'hidden')
    draw()
    label()
  }

  // ── moves ──
  function call(by: 1 | -1): void {
    const after = come(lunch, by)
    if (after.gulls === lunch.gulls) {
      ruffle = 1
      host.play('flap')
      stage.wake()
      return void stage.say(
        by > 0 ? 'There is no room for another gull.' : 'Two gulls is as few as come.',
      )
    }
    lunch = shown = after
    played = true
    host.write(write(lunch))
    host.play(by > 0 ? 'gull' : 'flap')
    fresh()
    stage.say(`${String(lunch.gulls)} gulls.`)
  }
  /** PG-203: a round at a time, one to each gull, and what is too few for a round to the cat. */
  function deal(): void {
    host.begun()
    played = true
    fresh()
    dealt = true
    const [n, k, r] = [each(shown), shown.gulls, left(shown)]
    const gap = Math.min(ROUND, ALL / n)
    const from = { x: l.crate.x, y: l.crate.y - CRATE_H }
    const fly = (i: number, at: number, to: () => Point, high: number): Step => ({
      at,
      for: 0.34,
      show(t) {
        const g = swimmers[i]
        if (!g) return
        const [u, p] = [ease(t), to()]
        g.setAttribute('visibility', t > 0 ? 'visible' : 'hidden')
        place(
          g,
          { x: lerp(from.x, p.x, u), y: lerp(from.y, p.y, u) - Math.sin(u * Math.PI) * high },
          t < 1 ? `rotate(${(t * 300).toFixed(0)})` : '',
        )
      },
    })
    const steps: Step[] = []
    for (let i = 0; i < n * k; i++) {
      const [round, who] = [Math.floor(i / k), i % k]
      steps.push({
        ...fly(i, round * gap + who * Math.min(0.03, gap / k), () => heap(who, round), 40),
        ...(who === 0 && {
          sound: () => {
            host.play('fish')
          },
        }),
      })
      if (who === k - 1)
        steps.push({
          at: round * gap,
          show: () => {
            drawPile(shown.fish - i - 1)
          },
        })
    }
    let at = n * gap + 0.35
    for (let i = 0; i < r; i++) {
      steps.push({
        ...fly(n * k + i, at, () => leftover(i), 90),
        sound: () => {
          host.play('fish')
        },
      })
      at += 0.14
    }
    steps.push({
      at,
      show: () => {
        drawPile(0)
      },
    })
    at += 0.4
    const out = shown
    const ok = fed(out)
    slate.innerHTML = ''
    // what is kept from now on is the crate after this one
    if (ok) {
      lunch = next(Math.random, out)
      host.write(write(lunch))
    }
    const said = `${String(n)} each, ${String(r)} left`
    stage.say(
      ok
        ? `${said}. That is just what the cat wanted. It eats and purrs. Another crate comes: ${String(lunch.fish)} fish, and the cat wants ${String(lunch.want)}.`
        : `${said}. The cat wanted ${String(out.want)}, and looks away.`,
    )
    steps.push({
      at,
      show: () => {
        drawSlate()
        drawCat(ok ? 'glad' : 'away')
      },
      sound: () => {
        host.play(ok ? 'star' : 'meow')
      },
    })
    if (!ok) return void stage.react(steps)
    // it eats, and the gulls go off with theirs
    for (let i = 0; i < r; i++)
      steps.push({
        at: at + 0.5 + i * 0.22,
        show: () => {
          swimmers[n * k + i]?.setAttribute('visibility', 'hidden')
        },
        sound: () => {
          host.play('gulp')
        },
      })
    const eaten = at + 0.6 + r * 0.22
    steps.push(
      {
        at: eaten,
        for: 0.9,
        show: (t) => {
          const s = 1.12 + Math.sin(t * Math.PI * 4) * 0.03
          place(puss, l.cat, `scale(${s.toFixed(3)} ${(2.24 - s).toFixed(3)})`)
        },
        sound: () => {
          host.play('purr')
        },
      },
      {
        at: eaten + 0.5,
        for: 1.1,
        show: (t) => {
          flock.querySelectorAll('[data-gull]').forEach((g, i) => {
            const s = seat(i)
            if (t > 0 && g.getAttribute('data-off') === null) {
              g.setAttribute('data-off', '')
              g.innerHTML = flying(1)
            }
            const up = ease(t) * (l.rail.y + 320)
            g.setAttribute(
              'transform',
              `translate(${(s.x + (i - (k - 1) / 2) * 40 * t).toFixed(1)} ${(s.y - up).toFixed(1)}) scale(${String(l.gull)})`,
            )
          })
          for (let i = 0; i < n * k; i++) {
            const g = swimmers[i]
            const p = heap(i % k, Math.floor(i / k))
            if (g)
              place(g, {
                x: p.x + ((i % k) - (k - 1) / 2) * 40 * t,
                y: p.y - ease(t) * (l.rail.y + 320),
              })
          }
        },
        sound: () => {
          host.play('flap')
        },
      },
      { at: eaten + 2 },
    )
    stage.react(steps, () => {
      shown = lunch
      host.play('thump')
      fresh()
    })
  }

  // ── by hand ──
  let ruffle = 0
  let down: Point | null = null
  stage.finger({
    down(p) {
      down = p
    },
    up(p) {
      if (!down) return
      down = null
      const { x, y } = l.crate
      if ([fewer, more, share, other].some((s) => s.hit(p))) return
      if (Math.abs(p.x - x) < CRATE_W / 2 && p.y < y + 6 && p.y > y - CRATE_H - 40) deal()
      else if (Math.abs(p.x - l.cat.x) < 70 && p.y < l.cat.y + 10 && p.y > l.cat.y - 160) {
        host.play('meow')
        tell()
      } else if (p.y < l.rail.y + 40) {
        ruffle = 1
        host.play('gull')
        stage.wake()
      } else host.play('tick')
    },
    cancel() {
      down = null
    },
  })

  label()
  stage.frame((dt, t) => {
    ruffle = Math.max(0, ruffle - dt * 2)
    const call = !played && !host.calm
    if (stage.reacting()) return true
    flock.querySelectorAll('[data-gull]').forEach((g, i) => {
      const s = seat(i)
      const hop = host.calm ? 0 : Math.abs(Math.sin(ruffle * 9 + i)) * ruffle * 14
      g.setAttribute(
        'transform',
        `translate(${s.x.toFixed(1)} ${(s.y - hop).toFixed(1)}) scale(${String(l.gull)})`,
      )
    })
    // until something is done, the cat's wish bobs (TG-25)
    wish.setAttribute(
      'transform',
      `translate(0 ${(call ? -Math.max(0, Math.sin(t * 4)) * 9 : 0).toFixed(1)})`,
    )
    return ruffle > 0 || call
  })

  return stage.game({
    rest() {
      down = null
      stage.hurry()
    },
  })
}
