// The festival opens (specs/stalls/w04-town-hall-errands.md §3): everybody in the story comes, what was ordered stands on the
// grass in the number the player gave, and whoever and whatever is left over does what comes naturally. Then the steps of the
// errand, as pictures (why.ts).
import { box, path } from '../../town-games/draw.ts'
import { ease, lerp, type Point, type Step } from '../../town-games/stage.ts'
import type { Layout, Shop } from '../shop/kind.ts'
import { sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { at, goat, goose, pig, turned, villager, type Mood, type Pose } from './folk.ts'
import { apple, bring, plate, pumpkin, table, trough, wanted } from './goods.ts'
import { horizon } from './hall.ts'
import { pack, type Put, type Room } from './pack.ts'
import { unitOf, type Errand, type Verdict } from './rounds.ts'
import { broken, dust, fallen } from './bits.ts'
import { joy } from './joy.ts'
import { still, timing } from './timing.ts'
import { sprites, type Sprites } from './sprites.ts'
import { festival, type Festival } from './scene.ts'
import { slip } from './tags.ts'
import { why } from './why.ts'

const s1 = (v: number): string => v.toFixed(1)
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** The part of a movement that is one of many's own: they begin one after another and all end together. */
const turn = (t: number, i: number, of: number, own = 0.4): number =>
  clamp((t - (of > 1 ? (i / (of - 1)) * (1 - own) : 0)) / own)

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
    most: 2.1,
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
  const [band, under, over, beasts, front] = [bandG, underG, overG, beastG, frontG].map((g) =>
    sprites(g, (to) => stage.group(to)),
  ) as [Sprites, Sprites, Sprites, Sprites, Sprites]
  const layers = [band, under, over, beasts, front]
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
  /** Something has moved: it is drawn once in the next frame, however much of it did. */
  let stale = false
  let playG: SVGGElement | null = null
  let folk: SVGGElement[] = []
  let places: { key: string; came: Put[]; ends: Put[]; why?: string } | null = null

  function clear(): void {
    e = fest = places = null
    show = still()
    folk = []
    looks.clear()
    for (const s of layers) s.clear()
    drawn.delete(whyG)
    folkG.innerHTML = whyG.innerHTML = ''
    root.style.display = 'none'
  }

  /** Every look of theirs that has been drawn. */
  const looks = new Map<string, string>()
  /** How somebody looks at this moment: only a few looks each, so that they are seldom drawn again. */
  function look(i: number, pose: Pose, mood: Mood): string {
    if (!e || !fest) return ''
    const unit = unitOf(e.kind)
    const second = e.come.way === 'two' && i >= e.come.a
    if (unit === 'pumpkins') return pumpkin(second)
    if (unit === 'apples') return apple(second)
    const kid = e.come.way === 'two' ? second : i % 4 === 2
    const key = `${String(i)} ${pose} ${mood} ${kid ? 'kid' : ''}`
    const svg = looks.get(key) ?? villager(i, { pose, mood, kid })
    looks.set(key, svg)
    return svg
  }

  function draw(): void {
    stale = false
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
    for (const s of layers) s.begin()
    // Boats come by water: an arm of the river, for as long as they are here.
    if (e.come.way === 'groups' && e.come.by === 'boat' && show.set < 1) {
      const wet = Math.min(clamp(show.come * 5), 1 - clamp((show.set - 0.55) / 0.45))
      for (const y of new Set(cs.slice(0, e.come.many).map((c) => c.y))) {
        const k = cs[0]?.k ?? 1
        const [x0, x1] = [view.left - 10, view.right + 10]
        let wave = `M${s1(x0)} ${s1(y - 13 * k)}`
        for (let x = x0; x < x1; x += 60) wave += 'q15 -7 30 0t30 0'
        under.put(
          `water${s1(y)}`,
          0,
          0,
          path(`${wave}V${s1(y + 15 * k)}H${s1(x0)}Z`, { fill: '#7cc9ee', ink: '#2f7ea6', w: 4 }),
          1,
          0,
          wet,
        )
      }
    }
    if (show.set < 1 && e.come.way === 'groups')
      arrive.forEach((b, i) => {
        const c = cs[i]
        if (b.what !== 'holder' || !c || e?.come.way !== 'groups') return
        const x = c.x + inX(i)
        const fade = crops ? 1 - clamp((show.set - 0.1) / 0.5) : 1
        if (fade <= 0 || x > view.right + 300 || x < view.left - 400) return
        const art = bring(e.come.by, e.come.each, roll(show.come * 3 + show.set * 3))
        under.put(`in${String(i)}`, x, c.y, art.under, c.k, 0, fade)
        over.put(`in${String(i)}`, x, c.y, art.over, c.k, 0, fade)
      })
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
        const name = `it${String(i)}`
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
          const jolt = breaks
            ? Math.sin(show.gag * 90) * 3 * clamp(1 - Math.abs(show.gag - 0.2) * 6)
            : 0
          under.put(name, x + jolt, c.y, art.under, c.k * pop)
          if (bits)
            over.put(name, x, c.y - 14 * burst * c.k, broken(art.w, art.h, burst), c.k, -7 * burst)
          else
            over.put(
              name,
              x + jolt,
              c.y,
              art.over + (breaks && burst > 0 ? fallen(art.w, burst) : ''),
              c.k * pop,
            )
          if (breaks && burst > 0 && burst < 1) front.put('dust', x, c.y - 10, dust(burst), c.k)
        }
        if (b.what === 'heap' && e) {
          const low = b.h / 96
          if (e.kind === 'plates')
            for (let j = 0; j < 9; j++)
              over.put(
                `heap${String(j)}`,
                x + ((j * 5) % 3) * 2,
                c.y - (24 + j * 6) * c.k * drop,
                plate(j === 8, 17),
                c.k,
              )
          else {
            const pile = wanted(e.kind, Math.min(e.size, 3))
            for (let j = 0; j < 3; j++)
              over.put(
                `heap${String(j)}`,
                x + (j % 2 ? 8 : -6) * c.k,
                c.y - (26 + j * 20) * c.k * drop,
                pile.under + pile.over,
                c.k * 0.6,
              )
          }
          over.put(
            'many',
            x,
            c.y,
            box(-66, -28, 132, 32, 9, { fill: '#fffaf0', w: 3.4 }) +
              sign(0, -12, `${comma(b.n)} more`, 24),
            c.k * pop * low,
          )
        }
        if (b.what === 'pig') {
          const tr = trough(b.trough)
          const [tx, px] = [-b.w / 2 + 104 + b.trough / 2, -b.w / 2 + 44]
          under.put(name, x + tx * c.k, c.y, tr.under, c.k * pop)
          over.put(name, x + tx * c.k, c.y, tr.over, c.k * pop)
          // It comes along when there is something for it, and grows with what it gets too much of.
          const come = ease(clamp(show.set * 1.4))
          const glad = show.gag > 0.25 && !(how === 'few' && e?.ask === 'left')
          const fat =
            how === 'many' && e?.ask === 'left' ? 1 + 0.42 * ease(clamp((show.gag - 0.3) / 0.5)) : 1
          const munch =
            show.gag > 0.25 && show.gag < 1 && glad ? Math.abs(Math.sin(show.gag * 30)) * 5 : 0
          beasts.put(
            'pig',
            lerp(view.left - 120, x + px * c.k, come),
            c.y + (come < 1 ? -Math.abs(Math.sin(come * 22)) * 7 : munch * 0.4),
            pig(
              Math.round(fat * 40) / 40,
              glad ? 'glad' : how === 'few' && show.gag > 0.3 ? 'sad' : 'calm',
            ),
            c.k * (fat > 1.2 ? 0.96 : 1.02),
            munch,
          )
        }
      })

    // ── everybody ──
    const stay = came - gone
    const last = fest.all - 1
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
      let spin = 0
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
          if (how === 'right' && show.cheer > 0)
            y -=
              Math.abs(Math.sin(show.cheer * Math.PI * 4 + i * 0.9)) *
              9 *
              k *
              (show.cheer < 1 ? 1 : 0)
        }
        // Out through the bottom of the crate.
        if (block === part && how === 'many' && crops && e?.kind === 'crates') {
          const f = clamp((show.gag - 0.36 - (i % 3) * 0.03) / 0.5)
          const side = i % 2 ? 1 : -1
          x += side * f * (46 + ((i * 17) % 40)) * k
          y = lerp(y, (p?.y ?? y) + (6 + ((i * 7) % 12)) * k, clamp(f * 2.2))
          if (f < 1) spin = side * f * 300
        }
        // One of what is left lying rolls off by itself.
        if (crops && b?.what !== 'holder' && how === 'few' && j === last) {
          const f = clamp((show.gag - 0.3) / 0.7)
          x += f * f * (view.right - x + 60)
          spin = f * f * 900
        }
      }
      g.style.display = seen <= 0 ? 'none' : ''
      g.style.opacity = seen < 1 ? seen.toFixed(2) : ''
      put(g, look(i, pose, mood))
      g.setAttribute(
        'transform',
        `translate(${s1(x)} ${s1(y)}) scale(${k.toFixed(3)})${spin ? ` rotate(${s1(spin)} 0 -10)` : ''}`,
      )
    })

    // ── who comes for what is left over ──
    if (how === 'many' && show.gag > 0 && e.ask !== 'left') {
      let g = 0
      let guests = 0
      blocks.forEach((b, i) => {
        const c = ends[i]
        if (b.what !== 'holder' || b.guests > 0 || !c || !e) return
        const t = clamp((show.gag - g * 0.05) / 0.45)
        const come = ease(t)
        const waddle = t < 1 ? Math.abs(Math.sin(t * 26)) * 6 : 0
        const lean = t < 1 ? Math.sin(t * 26) * 5 : 0
        const near = (x: number, y: number, k: number, svg: string, below = false): void => {
          const to = below ? under : beasts
          to.put(
            `guest${String(guests++)}`,
            lerp(view.right + 90 + g * 40, x, come),
            y - waddle,
            svg,
            k,
            lean,
          )
        }
        if (e.kind === 'tables') {
          for (const s of b.art.seats)
            near(
              c.x + s.x * c.k,
              c.y + (s.y + 4) * c.k,
              c.k * 0.74,
              goose(t > 0.8, t >= 1 ? 'glad' : 'calm'),
              t > 0.95,
            )
        } else if (e.kind === 'wagons') {
          const m = b.art.seats[Math.floor((b.art.seats.length - 1) / 2)]
          if (m)
            near(
              c.x + m.x * c.k + drive(i),
              c.y + (m.y + 4) * c.k,
              c.k * 0.92,
              goat('glad'),
              t > 0.95,
            )
        } else if (e.kind === 'plates')
          near(
            c.x - 6 * c.k,
            c.y,
            c.k * 0.8,
            goose(t > 0.8, t >= 1 ? 'glad' : 'calm', g % 3 === 1),
            t > 0.95,
          )
        else
          near(
            c.x,
            c.y - (e.kind === 'crates' ? 9 : 20) * c.k,
            c.k * 0.85,
            goose(false, 'glad', true),
            t > 0.95,
          )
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
        beasts.put('goat', x, c.y + 4 + chew, turned(goat('glad')), 1.25)
      }
    }
    // A pumpkin has other plans.
    if (how === 'few' && !crops && show.gag > 0.25) {
      const f = clamp((show.gag - 0.25) / 0.75)
      const y = play.y + play.h - 14
      beasts.put(
        'pumpkin',
        lerp(play.x - 60, view.right + 60, f),
        y - 16,
        at(0, 16, pumpkin(false, 19)),
        1,
        f * 1400,
      )
    }

    // ── the band, the plan in the air, and the order itself ──
    if (how === 'right' && show.cheer > 0) joy(l, show.cheer, band, front)
    front.put('slip', 0, 0, slip(e, n, how === 'right' && show.cheer > 0, l, show.clear))
    for (const s of layers) s.end()

    // ── and why ──
    if (show.why <= 0) put(whyG, '')
    else {
      put(whyG, (places.why ??= why(e, n, l)))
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
    frame() {
      if (stale) draw()
    },
    begin(errand: Errand, number: number, verdict: Verdict, stand: SVGGElement): Step[] {
      clear()
      ;[e, n, how, playG] = [errand, number, verdict, stand]
      fest = festival(errand, number)
      folk = fest.from.map((_, i) => {
        const g = stage.group(folkG)
        g.setAttribute('data-who', String(i))
        return g
      })
      return timing(errand, verdict, shop, (what, k) => {
        show[what] = k
        stale = true
      })
    },
  }
}
