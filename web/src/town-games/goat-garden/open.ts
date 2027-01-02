// The goat in the garden up close (specs/games/w04-fairgrounds.md FF-901 to FF-907): its lawn seen from above, the post that the player
// moves about it, and the leash that is made shorter and longer.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { INK, oval } from '../draw.ts'
import { card, legible, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { lerp, makeStage, near, type Point, type Step, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './garden.ts'
import { arrow, bed, behind, CLIP, CLIP_LOW, goat, heart, leash, mind, no, piece, post, type Pose, rose, smile, type Spot, weed, yes } from './pieces.ts' // prettier-ignore

/** How big the goat is drawn: so much of one of its own units to a unit of what grows. */
const BIG = 0.92
/** How far from the post an arrow is, and how near one a tap on it may be, in feet. */
const ARROW = { far: 0.9, near: 0.32 } as const
/** How near the post a finger may be to take hold of it, in dp. Anywhere else on the lawn the post comes to the finger. */
const GRAB = 44
/** How many squares the goat trots in a second, and how long a mouthful takes. */
const PACE = 5.2
const BITE = 0.42
const EDGE = 15
const WAYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
} as const
const feet = (many: number): string => `${String(many)} ${many === 1 ? 'foot' : 'feet'}`
/** About how long words are, in the height of their letters. */
const LONG = (text: string): number => text.length * 0.53
const WORDS = {
  rose: ['Not the roses.', 'Try another spot.'],
  left: ['Some weeds are', 'out of reach.'],
  all: ['Yum!', 'All the weeds,', 'and no roses.'],
} as const

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  /** The lawn's corner, and its squares in the drawing's units. */
  let at = { x: 0, y: 0, u: 60 }
  let size = { x: 0, y: 0, w: 1, h: 1 }
  /** Where the key to what grows is; what is said after a try, which may take its place; and the happy card for a goat that is fed. */
  let key = { x: 0, y: 0, w: 1, h: 1 }
  let note = { x: 0, y: 0, w: 1, h: 1 }
  let happy = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Goat in the garden',
    wide: [980, 474],
    tall: [640, 1300],
    letsGo: true,
    fit(w, h, safe) {
      const s = sheetFor(w, h, safe)
      sheet = s.sheet
      return s.fit
    },
    layout(v) {
      view = v
      lay()
    },
  })
  const back = stage.group()
  const ground = stage.group()
  const low = stage.group()
  const all = stage.group()
  const over = stage.group()
  const side = stage.group()
  const wangari = makeOnlooker(stage, host, CAST.wangari)
  const shorter = makeSign(stage, 'Shorter', 'Shorter leash', () => lengthen(-1))
  // a hair's breadth more, so that its letters are as big as those of the other
  const longer = makeSign(stage, 'Longer\u200a', 'Longer leash', () => lengthen(1))
  const go = makeSign(stage, 'Let it graze', 'Let it graze', () => graze(), { fill: '#7ccf6b' })
  const sign = makeSign(stage, 'Next lawn', 'Next lawn', onward, { fill: '#7ccf6b' })

  const dp = (): number => stage.view().dp
  const upright = (): boolean => sheet.shape === 'tall'
  /** From the lawn to the drawing: in a tall window it lies on its side. */
  const spot = ([x, y]: rules.P2): Spot =>
    upright()
      ? [at.x + (rules.SIZE.h - y) * at.u, at.y + x * at.u]
      : [at.x + x * at.u, at.y + y * at.u]
  const unspot = (p: Point): rules.P2 =>
    upright()
      ? [(p.y - at.y) / at.u, rules.SIZE.h - (p.x - at.x) / at.u]
      : [(p.x - at.x) / at.u, (p.y - at.y) / at.u]
  /** A way on the window, as one on the lawn. */
  const turned = ([x, y]: rules.P2): rules.P2 => (upright() ? [y, -x] : [x, y])

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const [across, down] = upright() ? [6, 10] : [10, 6]
    if (shape === 'wide') {
      const [left, right] = [100, 206]
      const u = Math.min((w - left - right - 2 * EDGE - 14) / 10, (h - 74 - 2 * EDGE) / 6)
      const spare = w - left - right - 2 * EDGE - 14 - 10 * u
      at = { x: left + EDGE + spare / 2, y: 62 + EDGE + (h - 74 - 2 * EDGE - 6 * u) / 2, u }
      const x = at.x + 10 * u + EDGE + 14
      const wide = w - x
      size = { x, y: 64, w: wide, h: 106 }
      shorter.at(x, 182, wide / 2 - 5, 66)
      longer.at(x + wide / 2 + 5, 182, wide / 2 - 5, 66)
      note = { x, y: 260, w: wide, h: 118 }
      happy = { x, y: 182, w: wide, h: 196 }
      for (const s of [go, sign]) s.at(x, h - 84, wide, 76)
      wangari.at(40 + spare / 4, h - 12, 1.5, 0.5)
      // over Wangari, and under the button in the corner
      const room = Math.min(150, left + spare / 2 + 38)
      const top = Math.max(64, view.top + (view.safe.top + 62) * view.dp)
      key = { x: left + spare / 2 - 8 - room, y: top, w: room, h: 256 - top }
    } else if (shape === 'roomy') {
      const u = Math.min((w - 2 * EDGE) / 10, (h - 256) / 6)
      at = { x: (w - 10 * u) / 2, y: 22 + EDGE, u }
      const y = at.y + 6 * u + EDGE + 24
      const [left, right] = [at.x - EDGE + 126, at.x + 10 * u + EDGE]
      const high = Math.min(84, (h - y - 20) / 2)
      const wide = right - left
      size = { x: left, y, w: wide * 0.52, h: high }
      shorter.at(left + wide * 0.54, y, wide * 0.22, high)
      longer.at(left + wide * 0.78, y, wide * 0.22, high)
      key = note = { x: left, y: y + high + 14, w: wide * 0.52, h: high }
      happy = { x: left, y, w: wide, h: high }
      for (const s of [go, sign]) s.at(left + wide * 0.54, y + high + 14, wide * 0.46, high)
      wangari.at(left - 68, h - 10, Math.min(1.9, (h - y) / 92), 0.5)
    } else {
      const u = Math.min((w - 2 * EDGE) / 6, (h - 424) / 10)
      at = { x: (w - 6 * u) / 2, y: 12 + EDGE, u }
      const y = at.y + 10 * u + EDGE + 20
      const high = Math.min(92, (h - y - 52) / 4)
      const wide = w - 176
      const row = (i: number): number => y + i * (high + 14)
      size = { x: 168, y, w: wide, h: high }
      shorter.at(168, row(1), wide / 2 - 7, high)
      longer.at(168 + wide / 2 + 7, row(1), wide / 2 - 7, high)
      for (const s of [go, sign]) s.at(168, row(2), wide, high)
      key = note = { x: 168, y: row(3), w: wide, h: high }
      happy = { x: 168, y, w: wide, h: 2 * high + 14 }
      wangari.at(84, h - 12, Math.min(2.1, (h - y) / 92), 0.5)
    }
    const { x, y, u } = at
    back.innerHTML =
      behind(view, shape === 'wide' ? 26 : null) +
      bed(x, y, across, down, u) +
      `<clipPath id="lawn"><rect x="${n(x)}" y="${n(y)}" width="${n(across * u)}" height="${n(down * u)}"/></clipPath>`
    label()
    beside()
    draw()
  }

  // ── the drawing ──
  /** What is eaten just now: weeds and then roses, by their places in the lawn's lists. */
  const ids = (): number => rules.lawnOf(now).weeds.length
  let eaten = new Set<number>(now.fed ? rules.lawnOf(now).weeds.keys() : [])
  let held = false
  /** Where the post and the end of its circle are seen: they catch up with where they are. */
  let seen = { x: now.post[0], y: now.post[1], leash: now.leash }
  let nudge = 0
  let said: rules.Meal | null = now.fed ? 'all' : null
  /** The goat: where it is, which way it looks, what it does, and how far through that. */
  let it: { x: number; y: number; way: 1 | -1; pose: Pose; beat: number } = {
    ...{ x: 0, y: 0, way: 1, beat: 0 },
    pose: now.fed ? 'lie' : 'stand',
  }
  /** What is left on the lawn, and where it is drawn (FF-904): each goes to its side of the line, and is there in a moment. */
  const grown = (): rules.P2[] => [...rules.lawnOf(now).weeds, ...rules.lawnOf(now).roses]
  const aims = (): rules.P2[] => grown().map((p) => rules.leaning(p, now.post, now.leash))
  let drawn = aims()
  /** Where it stands while it waits: clear of all that grows and of the post with its arrows, as far as its leash lets it. */
  let waits: { for: string; at: rules.P2 } | null = null
  function home(): rules.P2 {
    const what = `${rules.write(now)} ${sheet.shape}`
    if (waits?.for === what) return waits.at
    const g = BIG / 62
    const turn = ([x, y]: rules.P2): rules.P2 => (upright() ? [rules.SIZE.h - y, x] : [x, y])
    const [across, down] = upright() ? [rules.SIZE.h, rules.SIZE.w] : [rules.SIZE.w, rules.SIZE.h]
    const { roses } = rules.reachOf(now)
    const plants = aims().flatMap((p, i): rules.P2[] => {
      if (now.fed && i < ids()) return []
      const [x, y] = turn(p)
      // a rose in reach has its "!" over it
      return roses[i - ids()] ? [[x, y], [x, y - 0.55]] : [[x, y]] // prettier-ignore
    })
    const [px, py] = turn(now.post)
    const far = Math.min(now.leash, 3)
    let [best, least]: [rules.P2, number] = [now.post, Infinity]
    for (let i = -far; i <= far; i += 0.25)
      for (let j = -far; j <= far; j += 0.25) {
        const long = Math.hypot(i, j)
        if (long > far) continue
        const p: rules.P2 = [now.post[0] + i, now.post[1] + j]
        const [x, y] = turn(p)
        // as far as it reaches on the drawing: it looks toward the post
        const way = toward(p, now.post)
        const [l, r] = way > 0 ? [x - 38 * g, x + 60 * g] : [x - 60 * g, x + 38 * g]
        const [t, b] = [y - 82 * g, y + 9 * g]
        /** How much too near it is to something round. */
        const over = ([u, v]: rules.P2, room: number): number => {
          const [dx, dy] = [Math.max(l - u, u - r), Math.max(t - v, v - b)]
          return Math.max(0, room - (dx > 0 || dy > 0 ? Math.hypot(Math.max(0, dx), Math.max(0, dy)) : Math.max(dx, dy))) // prettier-ignore
        }
        const off = Math.max(0, -l, r - across) + Math.max(0, -t - 0.1, b - down)
        const score = plants.reduce((sum, q) => sum + 10 * over(q, 0.36), 0) + 3 * over([px, py - 0.1], 1.1) + 7 * off + 0.15 * Math.abs(long - 1.8) + 0.1 * Math.abs(y - py) // prettier-ignore
        if (score < least - 1e-6) [best, least] = [p, score]
      }
    waits = { for: what, at: best }
    return best
  }
  const settleGoat = (): void => {
    const [x, y] = home()
    it = { ...it, x, y, way: toward([x, y], now.post), pose: now.fed ? 'lie' : 'stand', beat: 0 }
  }
  /** The ways the post can go from where it is, on the lawn. */
  const ways = (): rules.P2[] => Object.values(WAYS).filter((w) => rules.push(now, w) !== now)
  const toward = (a: rules.P2, b: rules.P2): 1 | -1 => (spot(b)[0] >= spot(a)[0] - 1 ? 1 : -1)
  const put = redrawn()
  function draw(): void {
    if (!view) return
    const k = at.u / 62
    const foot: rules.P2 = [seen.x + nudge, seen.y]
    const [px, py] = spot(foot)
    const r = seen.leash * at.u
    const quiet = now.fed && !stage.reacting()
    put(
      ground,
      quiet
        ? ''
        : `<g clip-path="url(#lawn)">${oval(px, py, r, r, { fill: 'rgba(255,250,205,.62)', w: 0 })}${oval(px, py, r, r, { w: 4.5, ink: '#4f7a3a', more: 'stroke-dasharray="2 11"' })}</g>`, // prettier-ignore
    )
    const within = (p: rules.P2): boolean => Math.hypot(p[0] - foot[0], p[1] - foot[1]) <= seen.leash + 1e-6 // prettier-ignore
    const things: { y: number; art: string }[] = []
    const marks: string[] = []
    /** `y`: what is further down the drawing is in front. */
    const add = (p: Spot, art: string, scale: number, name: string, mirror = 1, y = p[1]): void => {
      things.push({
        y,
        art: `<g data-it="${name}" transform="translate(${n(p[0])} ${n(p[1])}) scale(${(scale * mirror).toFixed(3)} ${scale.toFixed(3)})">${art}</g>`,
      })
    }
    grown().forEach((p, i) => {
      if (eaten.has(i)) return
      const [on, to] = [within(p), spot(drawn[i] ?? p)]
      if (i < ids()) return add(to, weed(on), k * (on ? 0.76 : 0.64), on ? 'weed near' : 'weed', 1, to[1] + 15 * k) // prettier-ignore
      add(to, rose(), k * 0.78, on ? 'rose near' : 'rose', 1, to[1] + 15 * k)
      if (on && !stage.reacting()) marks.push(`<g data-it="mind" transform="translate(${n(to[0])} ${n(to[1] - 23 * k)}) scale(${Math.max(k, 0.9 * dp()).toFixed(3)})">${mind()}</g>`) // prettier-ignore
    })
    const beast = spot([it.x, it.y])
    const gk = k * BIG
    // while it waits all that grows is in front of it, so that it never hides any
    add([beast[0], beast[1] + 8 * k], oval(0, 1, 32, 7, { fill: 'rgba(50,80,35,.28)', w: 0 }) + goat(it.pose, it.beat), gk, `goat ${it.pose}`, it.way, stage.reacting() ? beast[1] + 8 * k : -Infinity) // prettier-ignore
    if (!stage.reacting() && !now.fed)
      for (const way of ways()) {
        const [x, y] = spot([foot[0] + way[0] * ARROW.far, foot[1] + way[1] * ARROW.far])
        marks.push(`<g data-it="arrow" transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(3)})">${arrow([x - px, y - py])}</g>`) // prettier-ignore
      }
    things.push({
      y: py,
      art: `<g data-it="post" transform="translate(${n(px)} ${n(py)}) scale(${k.toFixed(3)})">${post(held)}</g>`,
    })
    const clip = it.pose === 'lie' ? CLIP_LOW : CLIP
    const end: Spot = [beast[0] + clip[0] * gk * it.way, beast[1] + 8 * k + clip[1] * gk]
    const spare = r - Math.hypot(it.x - foot[0], it.y - foot[1]) * at.u
    put(low, leash([px, py - (held ? 30 : 18) * k], end, Math.max(0, spare)))
    put(all, things.sort((a, b) => a.y - b.y).map((t) => t.art).join('')) // prettier-ignore
    if (it.pose === 'lie') marks.push(`<g transform="translate(${n(end[0] + 34 * k * it.way)} ${n(end[1] - 50 * k)}) scale(${k.toFixed(3)})">${heart()}</g>`) // prettier-ignore
    put(over, marks.join(''))
  }
  /** What is said about a try, a line under another or all in one, beside its picture or under it. */
  function words(one: rules.Meal, { x, y, w, h }: typeof note): string {
    // the picture is beside the words where there is room for it, and over them where there isn't
    const aside = w > h * 2
    const pic = aside ? Math.min(h * 0.72, w * 0.24) : h * (one === 'all' ? 0.42 : 0.4)
    const [left, top] = aside ? [x + pic * 1.16 + 6, y + 6] : [x, y + pic + 6]
    const [wide, high] = [x + w - left - 10, y + h - top - 6]
    // in one line or in more, whichever has the bigger letters
    const fits = (lines: readonly string[]): number =>
      Math.min(high / (lines.length * 1.14), wide / Math.max(...lines.map(LONG)), 44)
    const all: readonly string[] = WORDS[one]
    const lines = fits(all) < fits([all.join(' ')]) ? [all.join(' ')] : all
    const s = fits(lines)
    const [cx, cy] = aside ? [x + 8 + pic / 2, y + h / 2] : [x + w / 2, y + 10 + pic / 2]
    const art =
      one === 'all' ? smile() : one === 'rose' ? rose() + `<g transform="translate(16 14)">${no()}</g>` : weed(true) // prettier-ignore
    return (
      card(x, y, w, h) +
      `<g data-it="says ${one}" transform="translate(${n(cx)} ${n(cy)}) scale(${(pic / 62).toFixed(3)})">${art}</g>` +
      lines.map((l, i) => text(left + wide / 2, top + high / 2 + (i - (lines.length - 1) / 2) * s * 1.1 + s * 0.34, s, l, one === 'all' ? '#2f6b2c' : INK)).join('') // prettier-ignore
    )
  }
  /** FF-902: which of the two that grow here the goat may have, and which it may not. */
  function toKnow({ x, y, w, h }: typeof key): string {
    const over = h > w
    const [cw, ch] = over ? [w, h / 2] : [w / 2, h]
    const pic = Math.min(ch * 0.78, cw * 0.38)
    const s = Math.min(30, ch * 0.42, (cw - pic - 30) / 2.8)
    return (
      card(x, y, w, h) +
      (['Weeds', 'Roses'] as const)
        .map((name, i) => {
          const [cx, cy] = [x + (over ? 0 : i * cw), y + (over ? i * ch : 0) + ch / 2 + (over ? 4 - i * 6 : 2)] // prettier-ignore
          const from = cx + (cw - pic - s * 2.75 - 8) / 2
          return `<g data-it="key ${name}" transform="translate(${n(from + pic / 2)} ${n(cy)}) scale(${(pic / 62).toFixed(3)})">${i ? rose() : weed(true)}<g transform="translate(17 15)">${i ? no() : yes()}</g></g>${text(from + pic + 8, cy + s * 0.36, s, name, INK, 'start')}` // prettier-ignore
        })
        .join('')
    )
  }
  /** The card with the length of the leash and a piece of the lawn, the key, and what came of the last try. */
  function beside(): void {
    const { x, y, w, h } = size
    const slim = w < 260
    const long = `Leash: ${feet(now.leash)}`
    const least = slim ? 23 : Math.min(30, Math.max(legible(dp()), w / 18))
    const a = slim ? 40 : Math.min(46, h * 0.56)
    const big = slim
      ? 29
      : Math.min(36, h * 0.44, (w - a - least * LONG('1 foot') - 72) / LONG(long))
    const foot = (px: number, cy: number, s: number): string =>
      piece(px, cy - a / 2, a) + text(px + a + 20, cy + s * 0.36, s, '1 foot', INK, 'start')
    // both of them together are in the middle
    const row = big * LONG(long)
    const from = x + (w - row - 20 - a - 20 - least * LONG('1 foot')) / 2
    const fed = said === 'all'
    const apart = note !== key
    put(
      side,
      (fed ? words('all', happy) : said ? words(said, note) : '') +
        (fed && !apart
          ? ''
          : card(x, y, w, h) +
            (slim
              ? text(x + w / 2, y + 41, big, long) + foot(x + w / 2 - 66, y + 76, least)
              : text(from, y + h / 2 + big * 0.36, big, long, INK, 'start') +
                foot(from + row + 20, y + h / 2, least))) + // prettier-ignore
        (said && !fed && !apart ? '' : toKnow(key)),
    )
    for (const s of [shorter, longer]) s.show(!fed)
    shorter.rest(now.fed || now.leash <= rules.LEASH.least)
    longer.rest(now.fed || now.leash >= rules.LEASH.most)
  }

  // ── names ──
  const many = (some: readonly boolean[]): string => `${String(some.filter(Boolean).length)} of ${String(some.length)}` // prettier-ignore
  /** FF-906: a place as it is drawn, from the left and from the top: in a tall window the lawn lies on its side. */
  const told = ([x, y]: rules.P2): [left: string, top: string] => {
    const say = (v: number): string => (v % 1 ? `${Math.floor(v) ? String(Math.floor(v)) : ''}½` : String(v)) // prettier-ignore
    return upright() ? [say(rules.SIZE.h - y), say(x)] : [say(x), say(y)]
  }
  const where = (): string => {
    const [left, top] = told(now.post)
    return `${left} from the left and ${top} from the top`
  }
  const tells = (): string => {
    const r = rules.reachOf(now)
    return `The post is ${where()}. Leash: ${feet(now.leash)}. Weeds in reach: ${many(r.weeds)}. Roses in reach: ${many(r.roses)}.` // prettier-ignore
  }
  const handle = stage.key('', () => stage.say(tells()))
  /** With a keyboard the arrows move the post, wherever in the game the focus is (FF-906). */
  box.shadowRoot?.addEventListener(
    'keydown',
    (e) => {
      const { key, ctrlKey, metaKey, altKey } = e as KeyboardEvent
      if (ctrlKey || metaKey || altKey || !(key in WAYS)) return
      e.preventDefault()
      e.stopPropagation()
      if (stage.taken() || now.fed) return
      const to = rules.push(now, turned(WAYS[key as keyof typeof WAYS]))
      if (to === now) return host.play('tick')
      now = to
      moved('peg')
    },
    { signal: stage.scope.signal },
  )
  function label(): void {
    const [x, y] = spot(now.post)
    handle.at(x - 30, y - 30, 60, 60)
    handle.on(!now.fed)
    handle.name(`The post, ${where()}. Arrow keys move it`)
    const busy = stage.reacting()
    for (const s of [shorter, longer]) s.key.on(!now.fed)
    // while it grazes the button stays, and waits
    go.show(!now.fed || busy)
    go.rest(busy)
    sign.show(now.fed && !busy)
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  /** The post was put down, or the leash is another length: what is so now counts. */
  function moved(sound: Parameters<GameHost['play']>[0]): void {
    played = true
    nudge = 0
    said = null
    wangari.mood('calm')
    host.begun()
    host.play(sound)
    keep()
    stage.say(tells())
    label()
    beside()
    if (host.calm) catchUp()
    stage.wake()
  }
  const catchUp = (): void => {
    seen = { x: now.post[0], y: now.post[1], leash: now.leash }
    drawn = aims()
    settleGoat()
    draw()
  }
  function lengthen(by: number): void {
    const to = rules.lengthen(now, by)
    if (to === now) return host.play('tick')
    now = to
    moved('creak')
  }
  function onward(): void {
    held = false
    now = rules.next(now)
    eaten = new Set()
    said = null
    it.pose = 'stand'
    keep()
    host.play('patter')
    wangari.mood('calm')
    label()
    beside()
    catchUp()
    stage.say(`Another lawn. ${grows()} ${tells()}`)
  }
  /** What grows where, for a screen reader. */
  const grows = (): string => {
    const { weeds, roses } = rules.lawnOf(now)
    const list = (some: readonly rules.P2[]): string => some.map((p) => told(p).join(' and ')).join('; ') // prettier-ignore
    return `From the left and from the top, the weeds are at ${list(weeds)}. The roses are at ${list(roses)}.`
  }

  /** FF-903: it trots to everything it can reach, and eats it. */
  function graze(): void {
    if (now.fed) return
    held = false
    played = true
    nudge = 0
    said = null
    host.begun()
    const r = rules.reachOf(now)
    const what = rules.meal(r)
    seen = { x: now.post[0], y: now.post[1], leash: now.leash }
    drawn = aims()
    settleGoat()
    now = rules.graze(now)
    keep()
    // what is nearest to where it is comes next
    const left = drawn.map((p, i) => ({ p, i })).filter(({ i }) => (i < ids() ? r.weeds[i] : r.roses[i - ids()])) // prettier-ignore
    const steps: Step[] = []
    let from: rules.P2 = [it.x, it.y]
    let t = 0.15
    /** It stops a little short of what it eats, which is before its mouth, and never goes further than its leash. */
    const trot = (to: rules.P2, then: Pose): void => {
      const a = from
      const long = Math.hypot(to[0] - a[0], to[1] - a[1]) / PACE
      const way = toward(a, to)
      steps.push({
        ...{ at: t, for: Math.max(0.05, long) },
        show(u) {
          it = { x: lerp(a[0], to[0], u), y: lerp(a[1], to[1], u), way, pose: u < 1 ? 'trot' : then, beat: u * long * 2.6 } // prettier-ignore
        },
        sound: () => host.play('patter'),
      })
      t += Math.max(0.05, long)
      from = to
    }
    while (left.length) {
      left.sort((a, b) => Math.hypot(a.p[0] - from[0], a.p[1] - from[1]) - Math.hypot(b.p[0] - from[0], b.p[1] - from[1])) // prettier-ignore
      const one = left.shift()
      if (!one) break
      trot(beforeIt(from, one.p), 'eat')
      const way = toward(from, one.p)
      steps.push({
        ...{ at: t, for: BITE },
        show(u) {
          it = { ...it, pose: 'eat', way, beat: u }
          if (u >= 0.55) eaten.add(one.i)
        },
        sound: () => host.play('munch'),
      })
      t += BITE
    }
    // and what comes of it
    steps.push({
      ...{ at: t, for: 0.01 },
      show() {
        said = what
        it = { ...it, pose: what === 'all' ? 'stand' : 'sorry', beat: 0 }
        wangari.mood(what === 'all' ? 'glad' : 'sigh', what === 'all')
        beside()
      },
      sound: () => host.play(what === 'all' ? 'star' : 'bleat'),
    })
    if (what === 'all') {
      const [x, y] = home()
      t += 0.35
      trot([x, y], 'lie')
      steps.push({ at: t + 0.1, for: 0.5, sound: () => host.play('bleat') })
    } else steps.push({ at: t + 1.5 })
    stage.say(
      what === 'all'
        ? 'The goat eats every weed and no rose, and lies down. Every rose is safe.'
        : what === 'rose'
          ? 'The goat eats a rose, and looks sorry. Not the roses. Try another spot.'
          : 'The goat eats what it can reach. Some weeds are out of reach.',
    )
    stage.react(steps, () => {
      if (what !== 'all') {
        // all is as it was, to try again
        eaten = new Set()
        host.play('pop')
      }
      settleGoat()
      label()
      beside()
      draw()
    })
    label()
  }
  /** Where it stands to eat something: to the side of it that it comes from, with its mouth over it. */
  function beforeIt(from: rules.P2, p: rules.P2): rules.P2 {
    const way = toward(from, p)
    const [x, y] = spot(p)
    return unspot({ x: x - way * at.u * 0.55, y: y + at.u * 0.2 })
  }

  // ── by hand ──
  let grip: {
    dx: number
    dy: number
    before: rules.Garden
    lawn: boolean
    way: rules.P2 | null
  } | null = null
  /** On the lawn, or so near that the post is meant. */
  const onLawn = (p: Point): boolean => {
    const [x, y] = unspot(p)
    const m = (24 * dp()) / at.u
    return x > -m && y > -m && x < rules.SIZE.w + m && y < rules.SIZE.h + m
  }
  function bring(p: Point): void {
    const g = grip
    if (!g) return
    const to = rules.put(now, rules.corner(unspot({ x: p.x - g.dx, y: p.y - g.dy }))) // prettier-ignore
    if (to === now) return
    now = to
    played = true
    said = null
    host.begun()
    host.play('tick')
    beside()
    stage.wake()
  }
  stage.finger({
    atOnce: true,
    down(p) {
      grip = null
      if ([shorter, longer, go, sign].some((s) => s.hit(p)) || now.fed) return
      const [x, y] = spot(now.post)
      const near = Math.hypot(p.x - x, p.y - y) < GRAB * dp()
      const [u, v] = unspot(p)
      const way = ways().find(([i, j]) => Math.hypot(now.post[0] + i * ARROW.far - u, now.post[1] + j * ARROW.far - v) < ARROW.near) ?? null // prettier-ignore
      if (!near && !onLawn(p)) return
      grip = { dx: near ? p.x - x : 0, dy: near ? p.y - y : 0, before: now, lawn: !near, way }
      held = near
      if (near) host.play('lift')
      draw()
    },
    move(p) {
      if (!grip) return
      held = true
      bring(p)
      draw()
    },
    up(p, far) {
      const g = grip
      if (!g) return
      // a tap on the post itself leaves it where it is, one on an arrow moves it that way, and one on the grass puts it there
      if (!far && g.way) now = rules.push(g.before, g.way)
      else if (far || g.lawn) bring(p)
      else now = g.before
      grip = null
      held = false
      if (rules.write(now) === rules.write(g.before)) {
        host.play('tick')
        return draw()
      }
      moved('peg')
    },
    cancel() {
      if (grip) now = grip.before
      grip = null
      held = false
      beside()
      if (host.calm) catchUp()
      else draw()
    },
  })

  if (now.fed) {
    host.begun()
    wangari.mood('glad')
  }
  label()
  stage.frame((dt, t) => {
    const shows = !played && !held && !host.calm
    const u = t % 3
    nudge = shows && u < 1.8 ? (1 - Math.cos((u / 1.8) * Math.PI * 2)) / 2 : 0
    if (stage.reacting()) {
      draw()
      return true
    }
    // the post, its circle and the goat catch up with where they are
    const go = (a: number, b: number, speed: number): number => (Math.abs(b - a) < 0.004 || host.calm ? b : near(a, b, dt, speed)) // prettier-ignore
    seen = { x: go(seen.x, now.post[0], 22), y: go(seen.y, now.post[1], 22), leash: go(seen.leash, now.leash, 12) } // prettier-ignore
    const aim = aims()
    drawn = aim.map((p, i): rules.P2 => [go(drawn[i]?.[0] ?? p[0], p[0], 16), go(drawn[i]?.[1] ?? p[1], p[1], 16)]) // prettier-ignore
    const to = home()
    const gap = Math.hypot(to[0] - it.x, to[1] - it.y)
    if (!now.fed) {
      const step = host.calm ? gap : Math.min(gap, dt * (3.5 + gap * 3))
      if (gap > 0.01)
        it = { x: it.x + ((to[0] - it.x) * step) / gap, y: it.y + ((to[1] - it.y) * step) / gap, way: toward([it.x, it.y], to), pose: 'trot', beat: it.beat + dt * 2.6 } // prettier-ignore
      else it = { x: to[0], y: to[1], way: toward(to, now.post), pose: 'stand', beat: 0, } // prettier-ignore
    }
    draw()
    const still = gap <= 0.01 && seen.x === now.post[0] && seen.y === now.post[1] && seen.leash === now.leash && aim.every((p, i) => p[0] === drawn[i]?.[0] && p[1] === drawn[i][1]) // prettier-ignore
    return !still || shows || held
  })
  settleGoat()
  draw()
  return stage.game({
    rest() {
      stage.hurry()
      label()
    },
  })
}
