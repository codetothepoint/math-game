// The goat in the garden up close (specs/games/w04-fairgrounds.md FF-901 to FF-907): its lawn seen from above, the peg that the player
// moves about it, and the lead that is made shorter and longer.
import { CAST } from '../../places/fairgrounds/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { INK, oval } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { lerp, makeStage, near, type Point, type Step, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './garden.ts'
import { bed, behind, CLIP, CLIP_LOW, goat, heart, lead, mind, peg, type Pose, rose, type Spot, square, weed } from './pieces.ts' // prettier-ignore

/** How near the peg a finger may be to take hold of it, in dp. Anywhere else on the lawn the peg comes to the finger. */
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
const WORDS = {
  rose: ['Not the roses.', 'Try another spot.'],
  left: ['Some weeds are', 'out of reach.'],
  all: ['Yum! All the weeds,', 'and no roses.'],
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
  let note = { x: 0, y: 0, w: 1, h: 1 }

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
  const shorter = makeSign(stage, 'Shorter', 'Shorter lead', () => lengthen(-1))
  // a hair's breadth more, so that its letters are as big as those of the other
  const longer = makeSign(stage, 'Longer\u200a', 'Longer lead', () => lengthen(1))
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
      note = { x, y: 262, w: wide, h: 104 }
      for (const s of [go, sign]) s.at(x, h - 84, wide, 76)
      wangari.at(40 + spare / 4, h - 12, 1.5, 0.5)
    } else if (shape === 'roomy') {
      const u = Math.min((w - 2 * EDGE) / 10, (h - 256) / 6)
      at = { x: (w - 10 * u) / 2, y: 22 + EDGE, u }
      const y = at.y + 6 * u + EDGE + 24
      const [left, right] = [at.x - EDGE + 138, at.x + 10 * u + EDGE]
      const high = Math.min(84, (h - y - 20) / 2)
      const wide = right - left
      size = { x: left, y, w: wide * 0.44, h: high }
      shorter.at(left + wide * 0.46, y, wide * 0.26, high)
      longer.at(left + wide * 0.74, y, wide * 0.26, high)
      note = { x: left, y: y + high + 14, w: wide * 0.44, h: high }
      for (const s of [go, sign]) s.at(left + wide * 0.46, y + high + 14, wide * 0.54, high)
      wangari.at(left - 76, h - 10, Math.min(1.9, (h - y) / 92), 0.5)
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
      note = { x: 168, y: row(3), w: wide, h: high }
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
  /** Where the peg and the end of its circle are seen: they catch up with where they are. */
  let seen = { x: now.peg[0], y: now.peg[1], lead: now.lead }
  let nudge = 0
  let said: rules.Meal | null = now.fed ? 'all' : null
  /** The goat: where it is, which way it looks, what it does, and how far through that. */
  let it: { x: number; y: number; way: 1 | -1; pose: Pose; beat: number } = {
    ...{ x: 0, y: 0, way: 1, beat: 0 },
    pose: now.fed ? 'lie' : 'stand',
  }
  /** Where it stands while it waits: by the peg, clear of all that grows, and on the lawn. */
  function home(): rules.P2 {
    const { weeds, roses } = rules.lawnOf(now)
    const far = Math.min(1.7, now.lead)
    let [best, most]: [rules.P2, number] = [now.peg, -Infinity]
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const p: rules.P2 = [now.peg[0] + Math.cos(a) * far, now.peg[1] + Math.sin(a) * far]
      const room = Math.min(...[...weeds, ...roses].map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])), 1.9) // prettier-ignore
      // all of it is over the lawn, up to its horns
      const head = (spot(p)[1] - at.y) / at.u - 1.2
      const off = Math.min(0, head, p[0] - 0.7, p[1] - 0.7, rules.SIZE.w - 0.7 - p[0], rules.SIZE.h - 0.6 - p[1]) // prettier-ignore
      // rather beside the peg than over or under it, where it would be in front of it
      const [u, v] = [spot(p), spot(now.peg)]
      const score = room + off * 9 + (Math.abs(u[0] - v[0]) / at.u) * 0.35
      if (score > most + 1e-6) [best, most] = [p, score]
    }
    return best
  }
  const settleGoat = (): void => {
    const [x, y] = home()
    it = { ...it, x, y, way: toward([x, y], now.peg), pose: now.fed ? 'lie' : 'stand', beat: 0 }
  }
  const toward = (a: rules.P2, b: rules.P2): 1 | -1 => (spot(b)[0] >= spot(a)[0] - 1 ? 1 : -1)
  const put = redrawn()
  function draw(): void {
    if (!view) return
    const lawn = rules.lawnOf(now)
    const k = at.u / 62
    const foot: rules.P2 = [seen.x + nudge, seen.y]
    const [px, py] = spot(foot)
    const r = seen.lead * at.u
    const quiet = now.fed && !stage.reacting()
    put(
      ground,
      quiet
        ? ''
        : `<g clip-path="url(#lawn)">${oval(px, py, r, r, { fill: 'rgba(255,250,205,.62)', w: 0 })}${oval(px, py, r, r, { w: 4.5, ink: '#4f7a3a', more: 'stroke-dasharray="2 11"' })}</g>`, // prettier-ignore
    )
    const within = (p: rules.P2): boolean => Math.hypot(p[0] - foot[0], p[1] - foot[1]) <= seen.lead + 1e-6 // prettier-ignore
    const things: { y: number; art: string }[] = []
    const marks: string[] = []
    const add = (p: Spot, art: string, scale: number, name: string, mirror = 1): void => {
      things.push({
        y: p[1],
        art: `<g data-it="${name}" transform="translate(${n(p[0])} ${n(p[1])}) scale(${(scale * mirror).toFixed(3)} ${scale.toFixed(3)})">${art}</g>`,
      })
    }
    lawn.weeds.forEach((p, i) => {
      if (eaten.has(i)) return
      const on = within(p)
      add(spot(p), weed(on), k * (on ? 1.3 : 0.95), on ? 'weed near' : 'weed')
    })
    lawn.roses.forEach((p, i) => {
      if (eaten.has(ids() + i)) return
      const [x, y] = spot(p)
      add([x, y], rose(), k * 1.16, within(p) ? 'rose near' : 'rose')
      if (within(p) && !stage.reacting()) marks.push(`<g data-it="mind" transform="translate(${n(x)} ${n(y - 50 * k)}) scale(${Math.max(1.1 * k, 0.9 * dp()).toFixed(3)})">${mind()}</g>`) // prettier-ignore
    })
    const beast = spot([it.x, it.y])
    const gk = k * 1.08
    add([beast[0], beast[1] + 8 * k], oval(0, 1, 32, 7, { fill: 'rgba(50,80,35,.28)', w: 0 }) + goat(it.pose, it.beat), gk, `goat ${it.pose}`, it.way) // prettier-ignore
    const canGo = (way: rules.P2): boolean => rules.push(now, turned(way)) !== now
    const arrows = stage.reacting() || now.fed ? [] : Object.values(WAYS).filter((w) => canGo(w))
    things.push({
      y: py,
      art: `<g data-it="peg" transform="translate(${n(px)} ${n(py)}) scale(${k.toFixed(3)})">${peg(held, arrows)}</g>`,
    })
    const clip = it.pose === 'lie' ? CLIP_LOW : CLIP
    const end: Spot = [beast[0] + clip[0] * gk * it.way, beast[1] + 8 * k + clip[1] * gk]
    const spare = r - Math.hypot(it.x - foot[0], it.y - foot[1]) * at.u
    put(low, lead([px, py - (held ? 32 : 20) * k], end, Math.max(0, spare)))
    put(all, things.sort((a, b) => a.y - b.y).map((t) => t.art).join('')) // prettier-ignore
    if (it.pose === 'lie') marks.push(`<g transform="translate(${n(end[0] + 34 * k * it.way)} ${n(end[1] - 50 * k)}) scale(${k.toFixed(3)})">${heart()}</g>`) // prettier-ignore
    put(over, marks.join(''))
  }
  /** The card with the length of the lead, and what came of the last try. */
  function beside(): void {
    const { x, y, w, h } = size
    const slim = w < 260
    const long = `Lead: ${feet(now.lead)}`
    const big = slim ? 30 : Math.min(36, w / 9)
    // a low card has it in one line
    const words = said && (note.h < note.w / 3 ? [WORDS[said].join(' ')] : WORDS[said])
    const written = (words ?? []).map((one, i, every) => {
      const s = every.length > 1 ? Math.min(note.h * 0.3, note.w / 10) : Math.min(note.h * 0.4, note.w / 15.5) // prettier-ignore
      return text(note.x + note.w / 2, note.y + note.h / 2 + (i - (every.length - 1) / 2) * s * 1.2 + s * 0.36, s, one, said === 'all' ? '#2f6b2c' : INK) // prettier-ignore
    })
    put(
      side,
      card(x, y, w, h) +
        (slim
          ? text(x + w / 2, y + 46, big, long) +
            square(x + w / 2 - 52, y + 63, 26) +
            text(x + w / 2 - 16, y + 84, 23, '1 foot', INK, 'start')
          : text(x + w * 0.35, y + h / 2 + big * 0.36, big, long) +
            square(x + w * 0.7, y + h / 2 - 16, 32) +
            text(x + w * 0.7 + 42, y + h / 2 + 9, Math.min(26, w / 15), '1 foot', INK, 'start')) + // prettier-ignore
        (words ? card(note.x, note.y, note.w, note.h) + written.join('') : ''),
    )
    shorter.rest(now.fed || now.lead <= rules.LEADS.least)
    longer.rest(now.fed || now.lead >= rules.LEADS.most)
  }

  // ── names ──
  const many = (some: readonly boolean[]): string => `${String(some.filter(Boolean).length)} of ${String(some.length)}` // prettier-ignore
  const where = (): string => `${String(now.peg[0])} from the left and ${String(now.peg[1])} from the top` // prettier-ignore
  const tells = (): string => {
    const r = rules.reachOf(now)
    return `The peg is ${where()}. Lead: ${feet(now.lead)}. Weeds in reach: ${many(r.weeds)}. Roses in reach: ${many(r.roses)}.` // prettier-ignore
  }
  const handle = stage.key('', () => stage.say(tells()))
  /** With a keyboard the arrows move the peg, wherever in the game the focus is (FF-906). */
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
    const [x, y] = spot(now.peg)
    handle.at(x - 30, y - 30, 60, 60)
    handle.on(!now.fed)
    handle.name(`The peg, ${where()}. Arrow keys move it`)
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
  /** The peg was put down, or the lead is another length: what is so now counts. */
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
    seen = { x: now.peg[0], y: now.peg[1], lead: now.lead }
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
    const list = (some: readonly rules.P2[]): string => some.map(([x, y]) => `${String(x)} and ${String(y)}`).join('; ') // prettier-ignore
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
    const lawn = rules.lawnOf(now)
    const r = rules.reachOf(now)
    const what = rules.meal(r)
    seen = { x: now.peg[0], y: now.peg[1], lead: now.lead }
    settleGoat()
    now = rules.graze(now)
    keep()
    // what is nearest to where it is comes next
    const left = [...lawn.weeds, ...lawn.roses].map((p, i) => ({ p, i })).filter(({ i }) => (i < ids() ? r.weeds[i] : r.roses[i - ids()])) // prettier-ignore
    const steps: Step[] = []
    let from: rules.P2 = [it.x, it.y]
    let t = 0.15
    /** It stops a little short of what it eats, which is before its mouth, and never goes further than its lead. */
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
    return unspot({ x: x - way * at.u * 0.62, y: y + 1 })
  }

  // ── by hand ──
  let grip: { dx: number; dy: number; before: rules.Garden; lawn: boolean } | null = null
  /** On the lawn, or so near that the peg is meant. */
  const onLawn = (p: Point): boolean => {
    const [x, y] = unspot(p)
    const m = (24 * dp()) / at.u
    return x > -m && y > -m && x < rules.SIZE.w + m && y < rules.SIZE.h + m
  }
  function bring(p: Point): void {
    const g = grip
    if (!g) return
    const to = rules.put(now, rules.corner(rules.lawnOf(now), unspot({ x: p.x - g.dx, y: p.y - g.dy }))) // prettier-ignore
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
      const [x, y] = spot(now.peg)
      const near = Math.hypot(p.x - x, p.y - y) < GRAB * dp()
      if (!near && !onLawn(p)) return
      grip = { dx: near ? p.x - x : 0, dy: near ? p.y - y : 0, before: now, lawn: !near }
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
      // a tap on the peg itself leaves it where it is, and one on the grass puts it there
      if (far || g.lawn) bring(p)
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
    // the peg, its circle and the goat catch up with where they are
    const go = (a: number, b: number, speed: number): number => (Math.abs(b - a) < 0.004 || host.calm ? b : near(a, b, dt, speed)) // prettier-ignore
    seen = { x: go(seen.x, now.peg[0], 22), y: go(seen.y, now.peg[1], 22), lead: go(seen.lead, now.lead, 12) } // prettier-ignore
    const to = home()
    const gap = Math.hypot(to[0] - it.x, to[1] - it.y)
    if (!now.fed) {
      const step = host.calm ? gap : Math.min(gap, dt * (3.5 + gap * 3))
      if (gap > 0.01)
        it = { x: it.x + ((to[0] - it.x) * step) / gap, y: it.y + ((to[1] - it.y) * step) / gap, way: toward([it.x, it.y], to), pose: 'trot', beat: it.beat + dt * 2.6 } // prettier-ignore
      else it = { x: to[0], y: to[1], way: toward(to, now.peg), pose: 'stand', beat: 0, } // prettier-ignore
    }
    draw()
    const still = gap <= 0.01 && seen.x === now.peg[0] && seen.y === now.peg[1] && seen.lead === now.lead // prettier-ignore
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
