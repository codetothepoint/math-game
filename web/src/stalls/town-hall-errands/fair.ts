// The festival opens (specs/stalls/w04-town-hall-errands.md §3): everybody in the story comes, what was ordered stands on the
// grass in the number the player gave, and whoever and whatever is left over does what comes naturally. Then the steps of the
// errand, as pictures (why.ts).
import { box, path } from '../../town-games/draw.ts'
import { ease, lerp, type Point, type Step } from '../../town-games/stage.ts'
import type { Layout, Shop } from '../shop/kind.ts'
import { confetti, sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { at, goat, goose, pig, villager, type Mood, type Pose } from './folk.ts'
import { apple, bring, note, pumpkin, table, trough, wanted } from './goods.ts'
import { horizon } from './hall.ts'
import { pack, type Put, type Room } from './pack.ts'
import { restOf, unitOf, type Errand, type Verdict } from './rounds.ts'
import { festival, type Festival } from './scene.ts'
import { slip } from './tags.ts'
import { why } from './why.ts'

type Sound = Parameters<Shop['play']>[0]
const s1 = (v: number): string => v.toFixed(1)
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** The part of a movement that is one of many's own: they begin one after another and all end together. */
const turn = (t: number, i: number, of: number, own = 0.4): number =>
  clamp((t - (of > 1 ? (i / (of - 1)) * (1 - own) : 0)) / own)

/** What a result shows, each from 0 to 1. */
const still = () => ({
  clear: 0,
  come: 0,
  then: 0,
  set: 0,
  fill: 0,
  gag: 0,
  cheer: 0,
  why: 0,
})

/** The part of the lawn everybody has. The first row stands on the grass, however high it is. */
function lawn({ play, corner, shape }: Layout, l: Layout): Room {
  const low = play.y + play.h
  const top = horizon(l)
  const y = play.y + (shape === 'tall' ? 88 : 14)
  return {
    x: play.x + 6,
    y,
    w: play.w - 12,
    h: low - y - 6,
    ground: top + 14,
    most: 1.75,
    ...(shape === 'wide' ? { bite: { w: corner.w + 4, h: low - corner.y + 10 } } : {}),
  }
}

export function fair(shop: Shop, root: SVGGElement) {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group(root)
  const [bandG, underG, folkG, overG, beastG, frontG, whyG] = [
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
  ] as const
  const drawn = new WeakMap<Element, string>()
  const put = (g: Element, svg: string): void => {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let e: Errand | null = null
  let n = 0
  let how: Verdict = 'right'
  let fest: Festival | null = null
  let show = still()
  let playG: SVGGElement | null = null
  let folk: SVGGElement[] = []
  let places: { key: string; came: Put[]; ends: Put[] } | null = null

  function clear(): void {
    e = fest = places = null
    show = still()
    folk = []
    for (const g of [bandG, underG, folkG, overG, beastG, frontG, whyG]) {
      drawn.delete(g)
      g.innerHTML = ''
      g.style.opacity = ''
    }
    root.style.display = 'none'
  }

  /** How somebody looks at this moment: only a few looks each, so that they are seldom drawn again. */
  function look(i: number, pose: Pose, mood: Mood): string {
    if (!e || !fest) return ''
    const unit = unitOf(e.kind)
    const second = e.come.way === 'two' && i >= e.come.a
    if (unit === 'pumpkins') return pumpkin(second)
    if (unit === 'apples') return apple(second)
    const kid = e.come.way === 'two' ? second : i % 4 === 2
    return villager(i, { pose, mood, kid })
  }

  function draw(): void {
    if (!e || !fest) return
    const l = shop.at()
    const { view, play } = l
    const { came, gone, arrive, from, blocks, to } = fest
    const key = [view.left, view.top, view.right, view.bottom].join()
    if (places?.key !== key) {
      const room = lawn(l, l)
      places = { key, came: pack(arrive, room), ends: pack(blocks, room) }
    }
    const { came: cs, ends } = places
    const crops = unitOf(e.kind) !== 'people'
    const width = view.right - view.left
    root.style.display = ''
    if (playG) {
      playG.style.display = show.clear >= 1 ? 'none' : ''
      playG.style.opacity = (1 - show.clear).toFixed(2)
    }
    const scene = 1 - show.why
    for (const g of [bandG, underG, folkG, overG, beastG, frontG]) {
      g.style.opacity = scene.toFixed(2)
      g.style.display = scene <= 0 ? 'none' : ''
    }

    // ── what they come in, and what was ordered ──
    const roll = (t: number): number => Math.round((t % 1) * 8) / 8
    const inX = (i: number): number => {
      // What is on wheels or afloat comes from the left and goes on to the right.
      const moves = e?.come.way === 'groups' && !crops
      if (!moves) return 0
      const t = ease(turn(show.come, arrive.length - 1 - i, arrive.length, 0.62))
      return -(1 - t) * (width * 0.8 + 100) + ease(clamp((show.set - 0.12) / 0.75)) * (width + 200)
    }
    const away = how === 'right' || how === 'few' || how === 'many' ? show.gag : 0
    /** The wagons home drive off with everybody in them. */
    const drive = (b: number): number =>
      e?.kind === 'wagons' && blocks[b]?.what === 'holder'
        ? ease(clamp((away - 0.3 - b * 0.012) / 0.6)) ** 1.5 * (width + 260)
        : 0
    let [under, over] = ['', '']
    if (show.set < 1 && e.come.way === 'groups')
      arrive.forEach((b, i) => {
        const c = cs[i]
        if (b.what !== 'holder' || !c || e?.come.way !== 'groups') return
        const x = c.x + inX(i)
        const fade = crops ? 1 - clamp((show.set - 0.1) / 0.5) : 1
        if (fade <= 0 || x > view.right + 300 || x < view.left - 400) return
        const art = bring(e.come.by, e.come.each, roll(show.come * 3 + show.set * 3))
        const g = (svg: string): string => (fade < 1 ? `<g opacity="${fade.toFixed(2)}">${svg}</g>` : svg)
        under += g(at(x, c.y, art.under, c.k))
        over += g(at(x, c.y, art.over, c.k))
      })
    let beasts = ''
    let front = ''
    const part = blocks.findIndex((b) => b.what === 'holder' && !b.needed && b.guests > 0)
    if (show.set > 0)
      blocks.forEach((b, i) => {
        const c = ends[i]
        if (!c) return
        const t = turn(show.set, i, blocks.length, 0.45)
        if (t <= 0) return
        const drop = ease(t)
        const pop = drop < 1 ? drop * (1 + 0.16 * Math.sin(drop * Math.PI)) : 1
        const x = c.x + drive(i)
        if (b.what === 'holder' && e) {
          // A crate that isn't full loses its bottom, and a pie its crust.
          const breaks = i === part && how === 'many' && crops
          const done = b.guests === e.size && show.fill >= turnEnd(i)
          const art =
            e.kind === 'wagons'
              ? wanted('wagons', e.size, false, roll(drive(i) / 150))
              : e.kind === 'tables'
                ? table(e.size, true, show.gag > 0.1 ? b.guests : 0)
                : wanted(e.kind, e.size, done)
          const burst = breaks ? clamp((show.gag - 0.3) / 0.25) : 0
          const bits = breaks && burst > 0 && e.kind === 'crates'
          const jolt = breaks ? Math.sin(show.gag * 90) * 3 * clamp(1 - Math.abs(show.gag - 0.2) * 6) : 0
          under += at(x + jolt, c.y, art.under, c.k * pop)
          over += bits
            ? at(x, c.y, `<g transform="translate(0 ${s1(-14 * burst)}) rotate(${s1(-7 * burst)})">${art.under.slice(0, 0)}${broken(art.w, art.h, burst)}</g>`, c.k)
            : at(x + jolt, c.y, art.over + (breaks && burst > 0 ? fallen(art.w, burst) : ''), c.k * pop)
          if (breaks && burst > 0 && burst < 1) front += at(x, c.y - 10, dust(burst), c.k)
        }
        if (b.what === 'heap' && e) {
          const pile = wanted(e.kind, Math.min(e.size, 3))
          for (let j = 0; j < 3; j++) over += at(x + (j % 2 ? 8 : -6) * c.k, c.y - (26 + j * 20) * c.k * drop, pile.under + pile.over, c.k * 0.6)
          over += at(
            x,
            c.y,
            box(-66, -28, 132, 32, 9, { fill: '#fffaf0', w: 3.4 }) + sign(0, -12, `${comma(b.n)} more`, 24),
            c.k * pop,
          )
        }
        if (b.what === 'pig') {
          const tr = trough(b.trough)
          const [tx, px] = [-b.w / 2 + 104 + b.trough / 2, -b.w / 2 + 44]
          under += at(x + tx * c.k, c.y, tr.under, c.k * pop)
          over += at(x + tx * c.k, c.y, tr.over, c.k * pop)
          // It comes along when there is something for it, and grows with what it gets too much of.
          const come = ease(clamp(show.set * 1.4))
          const glad = show.gag > 0.25 && !(how === 'few' && e?.ask === 'left')
          const fat = how === 'many' && e?.ask === 'left' ? 1 + 0.42 * ease(clamp((show.gag - 0.3) / 0.5)) : 1
          const munch = show.gag > 0.25 && show.gag < 1 && glad ? Math.abs(Math.sin(show.gag * 30)) * 5 : 0
          beasts += at(lerp(view.left - 120, x + px * c.k, come), c.y + (come < 1 ? -Math.abs(Math.sin(come * 22)) * 7 : munch * 0.4), pig(fat, glad ? 'glad' : how === 'few' && show.gag > 0.3 ? 'sad' : 'calm'), c.k * (fat > 1.2 ? 0.96 : 1.02), munch)
        }
      })

    // ── everybody ──
    const stay = came - gone
    const seatOf = (p: Put | undefined, s: Point | undefined): readonly [number, number, number] =>
      p && s ? [p.x + s.x * p.k, p.y + s.y * p.k, p.k] : [0, 0, 1]
    const sits = e.kind === 'tables' || e.kind === 'wagons'
    folk.forEach((g, i) => {
      const walked = i >= came
      const a = from[i]
      const back = i >= stay && !walked
      const [ax, ay, ak] = seatOf(cs[a?.block ?? -1], a)
      const rides = !walked && e?.come.way === 'groups'
      let [x, y, k] = [ax, ay, ak]
      let pose: Pose = rides ? 'sit' : 'stand'
      let mood: Mood = 'calm'
      let seen = 1
      if (rides) {
        x += show.set <= 0.12 ? inX(a?.block ?? 0) : 0
        if (crops) seen = clamp(show.come * 3)
      } else {
        // On foot, from either side; more of them once the first have come.
        const t = walked ? show.then : turn(show.come, i % 12, 12, 0.6)
        const right = walked || (e?.come.way === 'two' && a?.block === 1)
        if (crops) {
          y -= (1 - ease(t)) * 60
          seen = clamp(t * 3)
        } else {
          x += (1 - ease(t)) * (right ? 1 : -1) * (width * 0.55)
          y -= Math.abs(Math.sin(t * 24 + i)) * 4 * (t < 1 ? 1 : 0)
          if (t < 1) pose = 'walk'
        }
      }
      if (back) {
        // Home early, or down the goat.
        const t = turn(show.then, i - stay, Math.max(1, gone), 0.7)
        if (crops) {
          y -= Math.sin(Math.min(1, t * 1.2) * Math.PI) * 26
          seen *= 1 - clamp((t - 0.55) / 0.3)
        } else {
          pose = t > 0 && t < 1 ? (t < 0.3 ? 'wave' : 'walk') : pose
          x += ease(t) ** 2 * width
          if (t >= 1) seen = 0
        }
        if (show.then >= 1) seen = 0
      } else if (show.set > 0) {
        const j = walked ? i - gone : i
        const s = to[j]
        const p = s ? ends[s.block] : undefined
        const [bx, by, bk] = seatOf(p, s)
        // One block after another, each as it was filled.
        const block = s?.block ?? 0
        const t = ease(turn(show.fill, block, blocks.length, 0.42))
        const hop = Math.sin(t * Math.PI)
        const b = blocks[block]
        const out = t >= 1 ? drive(block) : 0
        x = lerp(ax, bx, t) + out
        y = lerp(ay, by, t) - hop * 44
        k = lerp(ak, bk, t)
        const has = b?.what === 'holder'
        if (t < 1) pose = t > 0 ? 'cheer' : 'stand'
        else if (!has) pose = show.gag > 0.35 ? (e?.kind === 'wagons' ? 'wave' : 'fork') : 'stand'
        else pose = e?.kind === 'plates' ? 'hold' : sits ? 'sit' : 'stand'
        if (t >= 1 && !crops) {
          if (!has && show.gag > 0.2) mood = 'sad'
          else if (has && (show.gag > 0.35 || how === 'right')) mood = 'glad'
          if (how === 'right' && show.cheer > 0) y -= Math.abs(Math.sin(show.cheer * Math.PI * 4 + i * 0.9)) * 9 * k * (show.cheer < 1 ? 1 : 0)
        }
        // Out through the bottom of the crate.
        if (block === part && how === 'many' && crops && e?.kind === 'crates') {
          const f = clamp((show.gag - 0.36 - (i % 3) * 0.03) / 0.5)
          const side = i % 2 ? 1 : -1
          x += side * f * (46 + ((i * 17) % 40)) * k
          y = lerp(y, (p?.y ?? y) + (6 + ((i * 7) % 12)) * k, clamp(f * 2.2))
          if (f > 0 && f < 1) g.setAttribute('data-turn', s1(side * f * 300))
          else g.removeAttribute('data-turn')
        }
        // One of what is left lying rolls off by itself.
        if (crops && b?.what !== 'holder' && how === 'few' && j === fest!.all - 1) {
          const f = clamp((show.gag - 0.3) / 0.7)
          x += f * f * (view.right - x + 60)
          g.setAttribute('data-turn', s1(f * f * 900))
        }
      }
      g.style.display = seen <= 0 ? 'none' : ''
      g.style.opacity = seen < 1 ? seen.toFixed(2) : ''
      put(g, look(i, pose, mood))
      const roll = g.getAttribute('data-turn')
      g.setAttribute(
        'transform',
        `translate(${s1(x)} ${s1(y)}) scale(${k.toFixed(3)})${roll ? ` rotate(${roll} 0 -10)` : ''}`,
      )
    })

    // ── who comes for what is left over ──
    if (how === 'many' && show.gag > 0 && e.ask !== 'left') {
      let g = 0
      blocks.forEach((b, i) => {
        const c = ends[i]
        if (b.what !== 'holder' || b.guests > 0 || !c || !e) return
        const t = clamp((show.gag - g * 0.05) / 0.45)
        const come = ease(t)
        const waddle = t < 1 ? Math.abs(Math.sin(t * 26)) * 6 : 0
        const lean = t < 1 ? Math.sin(t * 26) * 5 : 0
        const near = (x: number, y: number, k: number, svg: string, below = false): void => {
          const s = at(lerp(view.right + 90 + g * 40, x, come), y - waddle, svg, k, lean)
          if (below) under += s
          else beasts += s
        }
        if (e.kind === 'tables') {
          for (const s of b.art.seats) near(c.x + s.x * c.k, c.y + (s.y + 4) * c.k, c.k * 0.74, goose(t > 0.8, t >= 1 ? 'glad' : 'calm'), t > 0.95)
        } else if (e.kind === 'wagons') {
          const m = b.art.seats[Math.floor((b.art.seats.length - 1) / 2)]
          if (m) near(c.x + m.x * c.k + drive(i), c.y + (m.y + 4) * c.k, c.k * 0.92, goat('glad'), t > 0.95)
        } else if (e.kind === 'plates')
          near(c.x - 6 * c.k, c.y, c.k * 0.8, goose(t > 0.8, t >= 1 ? 'glad' : 'calm', g % 3 === 1) , t > 0.95)
        else near(c.x, c.y - (e.kind === 'crates' ? 9 : 20) * c.k, c.k * 0.85, goose(false, 'glad', true), t > 0.95)
        g++
      })
    }
    // A goat eats the ones that are eaten.
    if (gone && crops && show.then > 0 && show.set < 1) {
      const c = cs[from[came - 1]?.block ?? 0]
      const s = from[came - 1]
      if (c && s) {
        const t = clamp(show.then * 2.4)
        const off = clamp(show.set * 2)
        const x = lerp(view.right + 90, c.x + (s.x + 46) * c.k, ease(t)) + ease(off) * width * 0.8
        const chew = show.then > 0.4 && show.then < 1 ? Math.sin(show.then * 60) * 3 : 0
        beasts += at(x, c.y + 4 + chew, `<g transform="scale(-1 1)">${goat('glad')}</g>`, 1.25)
      }
    }
    // A pumpkin has other plans.
    if (how === 'few' && !crops && show.gag > 0.25) {
      const f = clamp((show.gag - 0.25) / 0.75)
      const y = play.y + play.h - 14
      beasts += `<g transform="translate(${s1(lerp(play.x - 60, view.right + 60, f))} ${s1(y - 16)}) rotate(${s1(f * 1400)}) translate(0 16)">${pumpkin(false, 19)}</g>`
    }

    put(underG, under)
    put(overG, over)
    put(beastG, beasts)

    // ── the band, the plan in the air, and the order itself ──
    let band = ''
    if (how === 'right' && show.cheer > 0) {
      const up = ease(clamp(show.cheer * 5))
      const y0 = horizon(l)
      const k = Math.min(l.shape === 'tall' ? 0.9 : 1.1, (y0 - view.top - 6) / 300)
      const mid = play.x + play.w * (l.shape === 'tall' ? 0.5 : 0.36)
      const beat = (i: number): number => -Math.abs(Math.sin(show.cheer * 28 + i)) * 5
      band =
        `<g opacity="${up.toFixed(2)}">` +
        at(
          mid,
          y0 + 6 - 134 * k,
          at(-78, beat(0), goose(false, 'glad', true) + horn, 0.86) +
            at(82, beat(2.6), `<g transform="scale(-1 1)">${goose(true, 'glad', true) + horn}</g>`, 0.86) +
            at(-10, beat(1.4), goat('glad') + drum, 0.9) +
            box(-104, -8, 208, 14, 4, { fill: '#fffaf0', ink: '#7a6a5a', w: 4 }),
          k,
        ) +
        '</g>'
      for (let i = 0; i < 6; i++) {
        const t = (show.cheer * 1.4 + i / 6) % 1
        front += `<g opacity="${(1 - t).toFixed(2)}">${at(mid + (i - 2.5) * 44 + Math.sin(t * 9 + i) * 14, y0 - 150 * k - t * 90, note(0, 0, ['#e4573d', '#fbc231', '#4b8fdc'][i % 3] ?? '', i % 2 === 0), 1.3)}</g>`
      }
      if (show.cheer < 1) front += at(play.x + play.w / 2, play.y + play.h, confetti(show.cheer, play.w, play.h))
    }
    put(bandG, band)
    if (how === 'right' && show.cheer > 0 && show.cheer < 1) {
      // Maryam's plan, all of its sheets, from where she stands.
      const [mx, my] =
        l.shape === 'wide' ? [view.left + 190, view.bottom - 250] : [view.left + 150, view.bottom - 190]
      for (let i = 0; i < 5; i++) {
        const t = clamp(show.cheer * 1.15 - i * 0.03)
        const y = -430 * t * (1 - t) * 2.1 + 120 * t * t
        front += at(
          mx + (i - 1.2) * 74 * t,
          my + y,
          box(-26, -19, 52, 38, 3, { fill: '#fffdf4', w: 3 }) + path('M-16 -8h20M-16 1h30M-16 9h14', { ink: '#7fa9cf', w: 3.4 }),
          1.1,
          Math.sin(t * 9 + i) * 60,
        )
      }
    }
    front += slip(e, n, how === 'right' && show.cheer > 0, l, show.clear)
    put(frontG, front)

    // ── and why ──
    if (show.why <= 0) put(whyG, '')
    else {
      put(whyG, why(e, n, l))
      whyG.setAttribute('opacity', ease(show.why).toFixed(2))
    }
  }
  /** When a block has all it gets, as a part of `fill`. */
  const turnEnd = (i: number): number => {
    const of = fest?.blocks.length ?? 1
    return Math.min(1, (of > 1 ? (i / (of - 1)) * 0.58 : 0) + 0.42)
  }

  return {
    clear,
    draw,
    begin(errand: Errand, number: number, verdict: Verdict, stand: SVGGElement): Step[] {
      clear()
      ;[e, n, how, playG] = [errand, number, verdict, stand]
      fest = festival(errand, number)
      folk = fest.from.map(() => stage.group(folkG))
      const steps: Step[] = []
      const step = (at: number, lasts: number, what: keyof ReturnType<typeof still>, ...sounds: readonly Sound[]): void => {
        steps.push({
          at,
          for: lasts,
          show: (k) => {
            show[what] = k
            draw()
          },
          sound: () => {
            for (const name of sounds) shop.play(name)
          },
        })
      }
      const people = unitOf(errand.kind) === 'people'
      step(0.02, 0.3, 'clear', 'cloth')
      step(0.2, 1.2, 'come', people ? 'patter' : 'tumble')
      let t = 1.65
      if (errand.then) {
        step(t, 0.95, 'then', errand.then.op === '+' ? (people ? 'patter' : 'tumble') : people ? 'patter' : 'bleat')
        t += 1.1
      }
      step(t, 0.7, 'set', people ? 'blocks' : 'thump')
      t += 0.5
      step(t, 1.5, 'fill', 'hop')
      steps.push({ at: t + 0.6, sound: () => { shop.play('hop') } }, { at: t + 1.1, sound: () => { shop.play('hop') } })
      t += 1.65
      const part = restOf(errand) > 0
      if (verdict === 'right') {
        step(t, 2, 'cheer', 'bell', 'dance')
        step(t + 0.35, 1.7, 'gag', errand.kind === 'wagons' ? 'windup' : people ? 'gulp' : 'star')
        t += 2.2
      } else if (verdict === 'few') {
        step(t, 1.7, 'gag', errand.kind === 'wagons' ? 'windup' : 'wobble')
        steps.push({ at: t + 0.6, sound: () => { shop.play('tumble') } })
        t += 1.9
      } else {
        step(t, 1.9, 'gag', people ? (errand.kind === 'wagons' ? 'bleat' : 'quack') : part && errand.ask === 'full' ? 'creak' : 'gulp')
        steps.push({ at: t + 0.75, sound: () => { shop.play(people ? 'flap' : errand.ask === 'full' ? 'tumble' : 'hiccup') } })
        t += 2.1
      }
      step(t, 0.5, 'why', 'write')
      return steps
    },
  }
}

const horn =
  path('M36 -61L60 -66Q70 -76 78 -80V-48Q70 -54 60 -58L36 -59Z', { fill: '#ffd23f', w: 3 }) +
  path('M44 -62v5M50 -63v6', { w: 3 })
const drum =
  path('M20 -30H56V-6Q38 2 20 -6Z', { fill: '#e4573d', w: 3 }) +
  path('M20 -30Q38 -38 56 -30T20 -30Z', { fill: '#fff7e2', w: 3 }) +
  path('M24 -26L32 -5L40 -26L48 -5L54 -26', { ink: '#ffd23f', w: 3 })
/** A crate with its bottom gone: its sides, and its boards hanging. */
const broken = (w: number, h: number, t: number): string => {
  const x = -w / 2 + 3
  const wide = w - 6
  return (
    path(`M${s1(x)} ${s1(-h + 12)}H${s1(x + wide)}V-12L${s1(x + wide * 0.8)} -2L${s1(x + wide * 0.66)} -14L${s1(x + wide * 0.4)} -4L${s1(x + wide * 0.24)} -15L${s1(x)} -6Z`, { ink: '#5d3312', w: 3.4 }) +
    box(x - 3, -h + 8, 9, h - 8, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
    box(x + wide - 6, -h + 8, 9, h - 8, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
    `<g transform="translate(${s1(x + 4)} -4) rotate(${s1(62 * t)})">${box(0, -4, wide * 0.42, 9, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 })}</g>` +
    `<g transform="translate(${s1(x + wide - 4)} -4) rotate(${s1(-62 * t)})">${box(-wide * 0.42, -4, wide * 0.42, 9, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 })}</g>`
  )
}
/** A crust with too little under it. */
const fallen = (w: number, t: number): string => {
  const a = w / 2 - 12
  const top = lerp(-64, -34, t)
  return (
    path(`M${s1(-a)} -26Q${s1(-a * 0.7)} ${s1(top)} ${s1(-a * 0.3)} ${s1(top + 6)}Q0 ${s1(lerp(-66, -20, t))} ${s1(a * 0.3)} ${s1(top + 4)}Q${s1(a * 0.7)} ${s1(top - 2)} ${s1(a)} -26Z`, {
      fill: 'rgba(240,184,92,.82)',
      ink: '#6d340f',
      w: 3.4,
    }) + path(`M${s1(-a * 0.25)} -30l8 6l-6 5M${s1(a * 0.2)} -32l-7 7l8 4`, { ink: '#6d340f', w: 3 })
  )
}
const dust = (t: number): string =>
  [-1, -0.4, 0.4, 1]
    .map((s) => `<g opacity="${(1 - t).toFixed(2)}">${at(s * (30 + 50 * t), -6 - 20 * t, path('M-14 5Q-20 -5 -10 -9Q-6 -17 3 -13Q14 -15 14 -4Q18 5 8 7Z', { fill: '#f3e6cf', ink: '#b8a07c', w: 3 }), 0.8 + t)}</g>`)
    .join('')
