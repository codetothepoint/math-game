// Fold and snip up close (specs/games/w04-compass-point.md CO-301 to CO-306): Margherita's paper on her table, folded, snipped and opened.
import { CAST } from '../../places/compass-point/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, INK, path } from '../draw.ts'
import { card, n, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { makeOnlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './paper.ts'
import {
  creaseOf,
  creasesOn,
  DRAWN,
  flat,
  foldIcon,
  paper,
  scissors,
  shade,
  table,
} from './pieces.ts'

const NAMES: Readonly<Record<rules.Fold, string>> = {
  book: 'Like a book',
  down: 'Top down',
  corner: 'Corner',
  twice: 'Twice',
  thrice: 'Three times',
}
/** How far off the paper a finger may be, in dp. */
const NEARBY = 14
/** Seconds to undo one crease. */
const TURN = 0.62
const S = rules.N
interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
/** A bit of paper in the air. */
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  turn: number
  spin: number
  life: number
  readonly size: number
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = was !== null
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  /** The paper's corner and the size of its squares; the picture's; the folds to choose from; the card. */
  let at = { x: 0, y: 0, k: 50 }
  let want = { x: 0, y: 0, k: 26 }
  let chips: Room[] = []
  let count: Room = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Fold and snip',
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
  const side = stage.group()
  const sheetOf = stage.group()
  const margherita = makeOnlooker(stage, host, CAST.margherita)
  const unfolds = makeSign(stage, 'Open it', 'Open the paper', () => opens(), { fill: '#7ccf6b' })
  const refolds = makeSign(stage, 'Fold it back', 'Fold it back', () => folds(), { fill: '#bfe0f5' }) // prettier-ignore
  const onward = makeSign(
    stage,
    'Next picture',
    'Next picture',
    () => {
      now = rules.next(now)
      joy = 0
      turned = 0
      keep()
      host.play('card')
      margherita.mood('calm')
      lay()
      stage.say(`Another picture. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )
  const signs = [unfolds, refolds, onward]
  const air = stage.group()
  const dp = (): number => stage.view().dp
  const pic = () => rules.picture(now.picture)

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    const many = pic().folds.length > 1 ? pic().folds.length : 0
    let top: number
    if (shape === 'wide') {
      const k = (h - 66 - 12) / S
      at = { x: 186 + Math.max(0, (w - 983) * 0.2), y: 64, k }
      const right = at.x + S * k + 26
      const wide = Math.min(262, w - right - 112)
      want = { x: right + (wide - 8 * 25) / 2, y: 102, k: 25 }
      count = { x: right, y: 322, w: wide, h: 64 }
      for (const s of signs) s.at(right, h - 78, wide, 70)
      margherita.at(w - 54, h - 12, 1.6, -0.5)
      chips = Array.from({ length: many }, (_, i) => ({ x: (i % 2) * 86, y: 94 + Math.floor(i / 2) * 124, w: 80, h: 116 })) // prettier-ignore
      top = 44
    } else if (shape === 'roomy') {
      const k = Math.min((w - 300) / S, (h - 168) / S)
      const gap = Math.max(0, (h - 168 - S * k) / 2)
      const x = Math.max(16, (w - 286 - S * k) / 2)
      at = { x, y: 10 + gap, k }
      const right = Math.min(w - 262, x + S * k + 24)
      want = { x: right + (256 - 8 * 27) / 2, y: at.y + 42, k: 27 }
      count = { x: right, y: at.y + 286, w: 256, h: 76 }
      const y = at.y + S * k + 24
      chips = Array.from({ length: many }, (_, i) => ({ x: x + i * ((S * k + 8) / 5), y, w: (S * k + 8) / 5 - 8, h: 122 })) // prettier-ignore
      for (const s of signs) s.at(right, y + 16, 256, 88)
      margherita.at(right + 128, y - 6, Math.min(1.9, (y - at.y - 372) / 112), -0.3)
      top = view.top + 44
    } else {
      const k = Math.min(76, (h - 538) / S)
      // what is left over goes between its four rows
      const gap = Math.max(0, h - 538 - S * k) / 4
      want = { x: 30, y: 50 + gap * 0.4, k: 27 }
      count = { x: 292, y: 196 + gap * 0.4, w: w - 302, h: 82 }
      margherita.at(w - 130, 184 + gap * 0.4, 1.5, -0.3)
      at = { x: (w - S * k) / 2, y: 304 + gap * 1.2, k }
      const y = at.y + S * k + 22 + gap
      chips = Array.from({ length: many }, (_, i) => ({ x: 6 + i * 126, y, w: 120, h: 118 }))
      const low = many ? y + 132 + gap * 0.7 : y + 50
      for (const s of signs) s.at(w / 2 - 170, low, 340, Math.min(92, h - low - 8))
      top = Math.max(view.top + 40, -30)
    }
    back.innerHTML = table(view, top)
    label()
    draw()
  }

  // ── the drawing ──
  const put = redrawn()
  /** How far the paper is opened, in creases, and how far into its joy a right one is. */
  let turned = now.open ? rules.CREASES[now.fold ?? 'book'].length : 0
  let joy = rules.isDone(now) ? 1 : 0
  /** The square under the finger. */
  let press: string | null = null
  let snap = { at: '', t: 0 }
  let bits: Bit[] = []
  let clock = 0
  let ghost = 0
  const middle = (s: string): [number, number] => [at.x + (Number(s[0]) + 0.5) * at.k, at.y + (Number(s[1]) + 0.5) * at.k] // prettier-ignore

  function draw(): void {
    if (!view) return
    const { x, y, k } = at
    const { fold, cut } = now
    const colour = pic().paper
    const creases = fold ? rules.CREASES[fold] : []
    const all = creases.length
    let s = ''
    if (!fold) {
      // not folded yet: it lies there flat, and waits
      s = `<g transform="translate(${n(x)} ${n(y)})">${flat(new Set(), k, colour)}</g>`
    } else if (turned < all) {
      const open = S * k
      s =
        rect(x, y, open, open, 4, { fill: 'rgba(255,255,255,.16)', ink: '#a8703c', w: 3, more: 'stroke-dasharray="9 11"' }) + // prettier-ignore
        `<g transform="translate(${n(x)} ${n(y)})">${paper(fold, cut, turned, k, colour, true)}${
          turned === 0 ? path(creaseOf(creases, new Set(cut), k), { ink: '#2f6fb5', w: 7 }) : ''
        }</g>` +
        (turned === 0 ? tagged(fold) : '')
    } else {
      const wiggle =
        joy > 0 && joy < 1 && !host.calm ? Math.sin(joy * Math.PI * 5) * 4 * (1 - joy) : 0
      const grow = joy > 0 && joy < 1 && !host.calm ? 1 + Math.sin(joy * Math.PI) * 0.05 : 1
      const c = (S * k) / 2
      s =
        `<g transform="translate(${n(x + c)} ${n(y + c)}) rotate(${n(wiggle)}) scale(${grow.toFixed(3)}) translate(${n(-c)} ${n(-c)})">` +
        flat(
          rules.opened(fold, cut),
          k,
          colour,
          path(creasesOn(fold, rules.opened(fold, cut), k), { ink: shade(colour, 0.12), w: 2.5 }),
        ) + // prettier-ignore
        (joy > 0.2
          ? `<g data-drawn="" opacity="${n(Math.min(1, (joy - 0.2) * 3))}" transform="scale(${n((k / 10) * 100)}e-2)">${DRAWN[pic().name] ?? ''}</g>`
          : '') + // prettier-ignore
        '</g>'
      if (now.open && !rules.isDone(now))
        s += rules
          .wrong(now)
          .map((q) => {
            const [a, b] = middle(q)
            return rect(a - k / 2 + 4, b - k / 2 + 4, k - 8, k - 8, k * 0.14, { ink: '#ffffff', w: 9 }) + rect(a - k / 2 + 4, b - k / 2 + 4, k - 8, k - 8, k * 0.14, { ink: '#d8362a', w: 5 }) // prettier-ignore
          })
          .join('')
    }
    if (press) {
      // the square that the finger is on, lit, before it is let go (TG-24)
      const [a, b] = middle(press)
      const q = k * 1.16
      s += rect(a - q / 2, b - q / 2, q, q, k * 0.16, { fill: now.cut.includes(press) ? colour : 'rgba(255,255,255,.55)', ink: '#2f6fb5', w: 6 }) // prettier-ignore
    }
    put(sheetOf, s)
    beside()
    above()
  }
  /** The folded edge has its name on it, in the empty half beside it. */
  function tagged(f: rules.Fold): string {
    const { x, y, k } = at
    const [a, b] = { book: [5.1, 2], down: [4, 4.62], corner: [2.15, 4.5], twice: [5.1, 2], thrice: [5.1, 2] }[f] as [number, number] // prettier-ignore
    const [cx, cy] = [x + a * k, y + b * k]
    // what a finger does, until it has done it: in the empty part, clear of the paper
    const [tx, ty] = { book: [6, 4.2], down: [4, 6.1], corner: [2.1, 5.9], twice: [6, 4.2], thrice: [5.8, 5] }[f] as [number, number] // prettier-ignore
    const size = Math.max(20, k * 0.42)
    return (
      rect(cx - 32, cy - 17, 64, 33, 10, { fill: '#2f6fb5', w: 4 }) +
      text(cx, cy + 7, 20, 'fold', '#ffffff') +
      (now.cut.length
        ? ''
        : ['Tap a square', 'to snip it out'].map((t, i) => text(x + tx * k, y + ty * k + i * size * 1.2, size, t, '#6b3d1a')).join('')) // prettier-ignore
    )
  }
  function above(): void {
    const flying = bits
      .map(
        (b) =>
          `<g transform="translate(${n(b.x)} ${n(b.y)}) rotate(${n(b.turn)}) scale(1 ${Math.cos(b.turn / 23).toFixed(2)})" opacity="${n(Math.min(1, b.life * 2))}">${rect(-b.size / 2, -b.size / 2, b.size, b.size, 3, { fill: pic().paper, ink: '#7a3f5c', w: 3 })}</g>`,
      ) // prettier-ignore
      .join('')
    const k = sheet.shape === 'wide' ? 0.95 : 1.1
    let blades = ''
    if (press ?? snap.t > 0) {
      const [a, b] = middle(press ?? snap.at)
      blades = `<g transform="translate(${n(a)} ${n(b)}) scale(${String(k)})">${scissors(press ? 1 : Math.abs(Math.cos(snap.t * 7)))}</g>` // prettier-ignore
    } else if (ghost > 0 && now.fold) {
      const [a, b] = middle({ book: '23', down: '32', corner: '52', twice: '22', thrice: '31' }[now.fold]) // prettier-ignore
      const u = ease(Math.min(1, ghost * 2.2))
      const clip = ghost > 0.5 ? Math.abs(Math.cos((ghost - 0.5) * 18)) : 1
      blades = `<g opacity="${n(Math.min(1, ghost * 5, (1 - ghost) * 6))}" transform="translate(${n(a + 110 * (1 - u))} ${n(b + 90 * (1 - u))}) scale(${String(k)})">${scissors(clip)}</g>` // prettier-ignore
    }
    put(air, flying + blades)
  }
  function beside(): void {
    const { x, y, k } = want
    const p = pic()
    const pw = Math.max(S * k + 36, count.w * (sheet.shape === 'tall' ? 0 : 1))
    const px = x + (S * k) / 2 - pw / 2
    const waits = !now.fold
    // what it has become is said only once it lies open
    const flatNow = now.open && turned >= rules.CREASES[now.fold ?? 'book'].length
    const done = flatNow && rules.isDone(now)
    const bad = flatNow && !done
    const left = rules.left(now)
    const said = done ? [`${p.name}!`] : bad ? ['Not yet. Look at', 'the red squares'] : waits ? ['First choose', 'a fold'] : left || now.open ? [`Snips left: ${String(left)}`] : ['No snips left.', 'Open it!'] // prettier-ignore
    const size = said.length > 1 ? Math.min(25, count.w / 9.5) : Math.min(34, count.w / 7.6)
    const gap = size * 1.14
    const first = count.y + count.h / 2 + size * 0.36 - ((said.length - 1) * gap) / 2 + 2
    const beat = waits && !host.calm ? (Math.sin(clock * 4) + 1) / 2 : 0
    put(
      side,
      card(px, y - 40, pw, S * k + 58) +
        text(
          px + pw / 2,
          y - 11,
          24,
          `Make this: ${p.name.toLowerCase()}`.length * 12.4 < pw
            ? `Make this: ${p.name.toLowerCase()}`
            : p.name,
        ) + // prettier-ignore
        rect(px + 9, y - 2, pw - 18, S * k + 11, 8, { fill: '#e2b27a', w: 0 }) +
        `<g transform="translate(${n(x)} ${n(y + 3)})">${flat(rules.holes(p), k, p.paper)}</g>` +
        rect(count.x, count.y + 5, count.w, count.h, 14, { fill: '#c79a62', w: 4.5 }) +
        rect(count.x, count.y, count.w, count.h, 14, { fill: '#fffaf0', w: 4.5 }) +
        said
          .map((t, i) =>
            text(
              count.x + count.w / 2,
              first + i * gap,
              size,
              t,
              done ? '#2f7a43' : bad ? '#c0321f' : waits ? '#a8431f' : INK,
            ),
          ) // prettier-ignore
          .join('') +
        (chips.length && sheet.shape === 'wide' ? text(83, 84, 22, 'Fold it:', '#5a3214') : '') + // prettier-ignore
        chips
          .map((c, i) => {
            const f = p.folds[i] ?? 'book'
            const on = now.fold === f
            const words = c.w < 100 ? NAMES[f].split(/ (?=\w+$)/) : [NAMES[f]]
            const big = c.w < 100 ? 17 : Math.min(19, c.w / 6.1)
            const foot = c.y + c.h - 14 - (words.length - 1) * 17
            const iconAt = c.y + (words.length > 1 || c.w < 100 ? 40 : 46)
            return (
              rect(c.x, c.y + 6, c.w, c.h, 14, { fill: '#a87440', w: 4.5 }) +
              rect(c.x, c.y, c.w, c.h, 14, {
                fill: on ? '#fff0b0' : '#fffaf0',
                ink: on ? '#2f6fb5' : INK,
                w: on ? 7 : 4.5,
              }) + // prettier-ignore
              (waits
                ? rect(c.x - 4, c.y - 4, c.w + 8, c.h + 8, 17, {
                    ink: `rgba(47,111,181,${(0.25 + beat * 0.7).toFixed(2)})`,
                    w: 5,
                  })
                : '') + // prettier-ignore
              `<g transform="translate(${n(c.x + c.w / 2)} ${n(iconAt)}) scale(${c.w < 100 ? '1.0' : '1.14'})">${foldIcon(f, p.paper)}</g>` + // prettier-ignore
              words.map((t, j) => text(c.x + c.w / 2, foot + j * 17, big, t)).join('')
            )
          })
          .join(''),
    )
  }

  // ── names ──
  const rowsOf = (cut: ReadonlySet<string>): string => {
    const rows = Array.from({ length: S }, (_, y) => {
      const places = Array.from({ length: S }, (_, x) => x).filter((x) => cut.has(`${String(x)}${String(y)}`)) // prettier-ignore
      return places.length ? `row ${String(y + 1)}, places ${places.map((x) => String(x + 1)).join(' ')}` : '' // prettier-ignore
    }).filter(Boolean)
    return rows.join('; ')
  }
  const tells = (): string => {
    const p = pic()
    const fold = now.fold ? `The paper is folded: ${NAMES[now.fold].toLowerCase()}. Snips left: ${String(rules.left(now))}.` : 'First choose a fold.' // prettier-ignore
    return `Make this: ${p.name.toLowerCase()}. Cut out of it: ${rowsOf(rules.holes(p))}. ${fold}`
  }
  const foldKeys = rules.FOLDS.map((_, i) => stage.key('', () => { const f = pic().folds[i]; if (f) chosen(f) })) // prettier-ignore
  const squares = rules.ALL.map((p) => stage.key('', () => snipped(rules.key(p))))
  function label(): void {
    const done = rules.isDone(now)
    foldKeys.forEach((k, i) => {
      const [c, f] = [chips[i], pic().folds[i]]
      k.node.hidden = !c || !f
      k.on(!!c && !!f && !done)
      if (!c || !f) return
      k.at(c.x, c.y, c.w, c.h)
      k.name(`Fold it: ${NAMES[f].toLowerCase()}`)
      k.pressed(now.fold === f)
    })
    const on = new Set(now.fold && !now.open ? rules.folded(now.fold).map(rules.key) : [])
    squares.forEach((k, i) => {
      const s = rules.key(rules.ALL[i] ?? [0, 0])
      k.node.hidden = !on.has(s)
      k.on(on.has(s))
      if (!on.has(s)) return
      const [a, b] = middle(s)
      k.at(a - at.k / 2, b - at.k / 2, at.k, at.k)
      k.name(`Row ${String(Number(s[1]) + 1)}, place ${String(Number(s[0]) + 1)}${now.cut.includes(s) ? ', snipped out' : ''}`) // prettier-ignore
      k.pressed(now.cut.includes(s))
    })
    const busy = stage.reacting()
    unfolds.show(!now.open && !busy && !!now.fold)
    unfolds.rest(!now.cut.length)
    refolds.show(now.open && !done && !busy)
    onward.show(done && !busy)
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  const begun = (): void => {
    played = true
    ghost = 0
    host.begun()
  }
  /** Paper is folded, or folded back: every crease in turn. */
  function folding(from: number, end?: () => void): void {
    turned = host.calm ? 0 : from
    if (host.calm) return end?.()
    stage.react(
      [
        {
          at: 0,
          for: 0.24 * from,
          show: (t) => (turned = from * (1 - t)),
          sound: () => host.play('card'),
        },
      ],
      () => {
        turned = 0
        end?.()
        label()
        draw()
      },
    )
  }
  function chosen(f: rules.Fold): void {
    if (rules.isDone(now)) return
    const to = rules.choose(now, f)
    if (to === now) {
      host.play('tick')
      return
    }
    now = to
    begun()
    keep()
    margherita.mood('calm')
    stage.say(`${NAMES[f]}. ${tells()}`)
    folding(rules.CREASES[f].length)
    label()
    draw()
    stage.wake()
  }
  function snipped(s: string): void {
    const to = rules.snip(now, s)
    begun()
    if (to === now) {
      host.play('boing')
      stage.say(now.fold ? 'No snips left. Open it, or put one back.' : 'First choose a fold.')
      draw()
      return
    }
    const out = to.cut.length > now.cut.length
    now = to
    keep()
    host.play(out ? 'snap' : 'card')
    if (out && !host.calm) {
      snap = { at: s, t: 0.42 }
      const [a, b] = middle(s)
      fly(a, b, 1)
    }
    stage.say(`${out ? 'Snipped' : 'Put back'}. Snips left: ${String(rules.left(now))}.`)
    label()
    draw()
    stage.wake()
  }
  function fly(a: number, b: number, hard: number): void {
    const r = ((a * 7 + b * 13) % 100) / 100
    bits = [...bits.slice(-70), { x: a, y: b, vx: (r - 0.5) * 190 * hard, vy: -90 - r * 150 * hard, turn: r * 90, spin: (r - 0.5) * 700, life: 1.1 + r * 0.4, size: at.k * 0.72 }] // prettier-ignore
  }
  /** CO-303: the paper opens, a crease at a time; what was cut out of it flies. */
  function opens(): void {
    if (!now.cut.length || !now.fold) {
      host.play('tick')
      stage.say('Snip something out first.')
      return
    }
    const { fold, cut } = now
    now = rules.unfold(now)
    begun()
    keep()
    const all = rules.CREASES[fold].length
    const good = rules.isDone(now)
    margherita.mood('calm')
    stage.say('The paper opens.')
    stage.react(
      [
        ...Array.from({ length: all }, (_, i) => ({
          at: 0.06 + i * TURN,
          for: TURN * 0.94,
          show: (t: number) => (turned = i + ease(t)),
          sound: () => host.play('cloth'),
        })),
        {
          at: 0.06 + all * TURN,
          show: () => {
            turned = all
            if (!host.calm) for (const s of rules.opened(fold, cut)) fly(...middle(s), 1.7)
          },
        },
        ...(good
          ? [
              { at: 0.1 + all * TURN, for: 1.1, show: (t: number) => (joy = Math.max(0.001, t)), sound: () => host.play('shine') }, // prettier-ignore
              { at: 0.5 + all * TURN, show: () => margherita.mood('glad', true), sound: () => host.play('star') }, // prettier-ignore
            ]
          : [{ at: 0.35 + all * TURN, show: () => margherita.mood('sigh'), sound: () => host.play('boing') }]), // prettier-ignore
      ],
      () => {
        turned = all
        if (good) joy = 1
        const odd = new Set(rules.wrong(now))
        stage.say(good ? `It is the picture: ${pic().name.toLowerCase()}!` : `Not yet. These squares are different: ${rowsOf(odd)}.`) // prettier-ignore
        label()
        draw()
      },
    )
    label()
    draw()
    stage.wake()
  }
  /** The snips stay in it: one can be put back, or another made. */
  function folds(): void {
    if (!now.open || rules.isDone(now) || !now.fold) return
    const all = rules.CREASES[now.fold].length
    now = rules.refold(now)
    keep()
    margherita.mood('calm')
    stage.say(`Folded back. ${tells()}`)
    folding(all)
    label()
    draw()
    stage.wake()
  }

  // ── by hand ──
  const squareAt = (p: Point): string | null => {
    if (!now.fold || now.open) return null
    const m = NEARBY * dp()
    const clamp = (v: number): number => (v < 0 && v > -m ? 0 : v >= S * at.k && v < S * at.k + m ? S * at.k - 1 : v) // prettier-ignore
    const [x, y] = [Math.floor(clamp(p.x - at.x) / at.k), Math.floor(clamp(p.y - at.y) / at.k)]
    if (x < 0 || y < 0 || x >= S || y >= S) return null
    const on = new Set(rules.folded(now.fold).map(rules.key))
    if (on.has(`${String(x)}${String(y)}`)) return `${String(x)}${String(y)}`
    // a little over its edge, the nearest square of it
    let [best, least]: [string | null, number] = [null, at.k / 2 + m]
    for (const s of on) {
      const [a, b] = middle(s)
      const d = Math.max(Math.abs(a - p.x), Math.abs(b - p.y))
      if (d < least) [best, least] = [s, d]
    }
    return best
  }
  let down = false
  stage.finger({
    atOnce: true,
    down(p) {
      down = false
      if (signs.some((s) => s.hit(p))) return
      const c = chips.findIndex((q) => p.x > q.x - 4 && p.x < q.x + q.w + 4 && p.y > q.y - 4 && p.y < q.y + q.h + 8) // prettier-ignore
      const f = c < 0 ? undefined : pic().folds[c]
      if (f) return chosen(f)
      if (rules.isDone(now)) return
      if (now.open && p.x > at.x && p.x < at.x + S * at.k && p.y > at.y && p.y < at.y + S * at.k) return folds() // prettier-ignore
      down = true
      press = squareAt(p)
      if (press) host.play('tick')
      draw()
    },
    move(p) {
      if (!down) return
      const s = squareAt(p)
      if (s === press) return
      press = s
      draw()
    },
    up(p) {
      if (!down) return
      down = false
      const s = squareAt(p)
      press = null
      if (s) return snipped(s)
      if (!now.fold) stage.say('First choose a fold.')
      host.play('tick')
      draw()
    },
    cancel() {
      down = false
      press = null
      draw()
    },
  })

  if (rules.isDone(now)) {
    host.begun()
    margherita.mood('glad')
  } else if (now.open) margherita.mood('sigh')
  stage.frame((dt) => {
    clock += dt
    snap.t = Math.max(0, snap.t - dt)
    for (const b of bits) {
      b.vy += 620 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.turn += b.spin * dt
      b.life -= dt
    }
    bits = bits.filter((b) => b.life > 0)
    const shows = !played && !host.calm && !!now.fold && !press
    if (shows) ghost = clock % 3.4 < 2 ? (clock % 3.4) / 2 : 0
    draw()
    return bits.length > 0 || snap.t > 0 || shows || (!now.fold && !host.calm) || stage.reacting()
  })
  return stage.game({
    rest() {
      stage.hurry()
      bits = []
      draw()
    },
  })
}
