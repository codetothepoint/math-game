// The small calculator of Timber Lab and Rumor Mill (specs/stalls/w09-hollow-shops.md HS-20 to HS-22): a button, and a panel over
// the scene that can be dragged by its top edge. It never takes a number from the scene, and says nothing about an answer.
import { C } from '../../places/world-09/colors.js'
import type { Point } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { widthOf } from '../bakery/view/writing.js'
import {
  answerText,
  CLEAR,
  KEYS,
  pieces,
  press,
  SPOKEN,
  spoken,
  type Calc,
  type CalcKey,
} from './sums.ts'

const INK = C.ink
const n = (v: number): string => v.toFixed(1)
/** The panel, in dp: room for five keys a finger wide, and to spare. */
const SIZE = { w: 276, h: 300 }
const HEAD = 34
/** What is typed and what it comes to. With little height it is in the top edge itself, between the grip and the cross. */
const DISPLAY = 50
const LOW = 290
const ROW = 50
const GAP = 4
/** An exponent's letters, for those of what it is on. */
const UP = 0.74

export interface Calculator {
  /** Where its button is, and the part of the window it opens in and stays in. */
  layout(button: Rect, room: Rect): void
  readonly isOpen: () => boolean
  close(): void
  /** Its button goes while something else has its place, and comes back. */
  away(yes: boolean): void
  /** Each answers true where the calculator takes the finger, and then the shop leaves it alone. */
  down(p: Point): boolean
  move(p: Point): boolean
  up(p: Point): boolean
  cancel(): void
}

export function makeCalculator(shop: Shop): Calculator {
  const { stage } = shop
  const buttonG = stage.group()
  const panelG = stage.group()
  let sum: Calc = CLEAR
  let opened = false
  let gone = false
  let button: Rect = { x: 0, y: 0, w: 0, h: 0 }
  let room: Rect = button
  /** Where the panel is, or null for where it first opens. */
  let at: Point | null = null
  let held: { dx: number; dy: number } | { key: CalcKey | 'close' } | 'button' | null = null

  const opener = stage.key('Calculator', () => {
    toggle()
  })
  const closer = stage.key('Close the calculator', () => {
    close()
    opener.node.focus()
  })
  const keys = KEYS.flat().map((k) => ({
    k,
    key: stage.key(SPOKEN[k] ?? k, () => {
      type(k)
    }),
  }))

  const size = () => {
    const { dp } = stage.view()
    const h = Math.min(room.h, SIZE.h * dp)
    return { w: Math.min(room.w, SIZE.w * dp), h, dp, low: h < LOW * dp }
  }
  const panel = (): Rect => {
    const { w, h } = size()
    const x = at?.x ?? room.x + room.w - w
    const y = at?.y ?? room.y
    return {
      x: Math.max(room.x, Math.min(room.x + room.w - w, x)),
      y: Math.max(room.y, Math.min(room.y + room.h - h, y)),
      w,
      h,
    }
  }
  /** Every key's place on the panel. The last row's = and + are wider, so that every row is as wide. */
  function places(p: Rect): readonly { k: CalcKey; r: Rect }[] {
    const { dp, low } = size()
    const top = p.y + (DISPLAY + 6 + (low ? 5 : HEAD)) * dp
    const gap = GAP * dp
    const inner = p.w - 12 * dp
    const high = Math.min(ROW * dp, (p.y + p.h - 6 * dp - top) / KEYS.length)
    const one = (inner - gap * 4) / 5
    return KEYS.flatMap((row, j) => {
      let x = p.x + 6 * dp
      return row.map((k) => {
        const w = j === 3 && k === '=' ? one * 2 + gap : one
        const r = { x, y: top + j * high, w, h: high - gap }
        x += w + gap
        return { k, r }
      })
    })
  }
  const closeAt = (p: Rect): Rect => {
    const { dp, low } = size()
    return { x: p.x + p.w - 44 * dp, y: p.y, w: 44 * dp, h: (low ? DISPLAY + 8 : HEAD + 4) * dp }
  }

  function draw(): void {
    const { dp } = stage.view()
    // Its name is beside its picture where both fit.
    const named = 34 + widthOf('Calculator', 18, 700)
    const most = Math.min(1.2 * dp, button.h / 40)
    const fits = (button.w - 14 * dp) / named
    const wide = fits >= 0.84 * dp
    const k = wide ? Math.min(most, fits) : most
    const [bx, by] = [button.x + button.w / 2, button.y + button.h / 2]
    const size0 = 18 * k
    const all = 26 * k + (wide ? 8 * k + widthOf('Calculator', size0, 700) : 0)
    const l = bx - all / 2
    buttonG.innerHTML =
      `<rect x="${n(button.x)}" y="${n(button.y + 4 * dp)}" width="${n(button.w)}" height="${n(button.h)}" rx="${n(11 * dp)}" fill="#2b4558"/>` +
      `<rect x="${n(button.x)}" y="${n(button.y)}" width="${n(button.w)}" height="${n(button.h)}" rx="${n(11 * dp)}" fill="${opened ? '#6d93a8' : '#4f7388'}" stroke="#223a4c" stroke-width="${n(2.4 * dp)}"/>` +
      `<g transform="translate(${n(l)} ${n(by - 15 * k)}) scale(${k.toFixed(3)})"><rect width="24" height="30" rx="4" fill="#fffaf0" stroke="#223a4c" stroke-width="2"/><rect x="4" y="4" width="16" height="7" rx="1.5" fill="#8fd0d8" stroke="#223a4c" stroke-width="1.4"/>` +
      [0, 1, 2]
        .flatMap((i) =>
          [0, 1].map(
            (j) =>
              `<circle cx="${String(6 + i * 6)}" cy="${String(17 + j * 7)}" r="2" fill="#223a4c"/>`,
          ),
        )
        .join('') +
      '</g>' +
      (wide
        ? `<text x="${n(l + 34 * k)}" y="${n(by + size0 * 0.35)}" font-size="${n(size0)}" fill="#fff">Calculator</text>`
        : '')
    opener.node.hidden = gone
    if (gone) buttonG.innerHTML = ''
    opener.at(button.x, button.y, button.w, button.h)
    opener.node.setAttribute('aria-expanded', String(opened))
    closer.node.hidden = !opened
    for (const { key } of keys) key.node.hidden = !opened
    if (!opened) {
      panelG.innerHTML = ''
      return
    }
    const p = panel()
    const { low } = size()
    const x = closeAt(p)
    const [gx, gy, gw] = low
      ? [p.x + 19 * dp, p.y + (DISPLAY / 2) * dp, 18 * dp]
      : [p.x + p.w / 2, p.y + 12 * dp, 44 * dp]
    const cross = p.y + (low ? DISPLAY / 2 - 1 : 11) * dp
    closer.at(x.x, x.y, x.w, x.h)
    let s =
      `<rect x="${n(p.x + 4 * dp)}" y="${n(p.y + 7 * dp)}" width="${n(p.w)}" height="${n(p.h)}" rx="${n(14 * dp)}" fill="rgba(40,25,50,.34)"/>` +
      `<rect x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}" rx="${n(14 * dp)}" fill="${C.slate}" stroke="${INK}" stroke-width="${n(2.6 * dp)}"/>` +
      // the top edge, to drag it by
      [0, 1, 2]
        .map(
          (i) =>
            `<path d="M${n(gx - gw / 2)} ${n(gy + i * 5 * dp)}h${n(gw)}" stroke="rgba(255,255,255,.55)" stroke-width="${n(2 * dp)}" stroke-linecap="round"/>`,
        )
        .join('') +
      `<path d="M${n(x.x + x.w / 2 - 6 * dp)} ${n(cross)}l${n(12 * dp)} ${n(12 * dp)}m0 ${n(-12 * dp)}l${n(-12 * dp)} ${n(12 * dp)}" stroke="#fff" stroke-width="${n(3.4 * dp)}" stroke-linecap="round" fill="none"/>`
    // the display: what is typed over what it comes to
    const [dx, dy, dw] = low
      ? [p.x + 36 * dp, p.y + 6 * dp, p.w - 78 * dp]
      : [p.x + 8 * dp, p.y + HEAD * dp, p.w - 16 * dp]
    const dh = DISPLAY * dp
    s += `<rect x="${n(dx)}" y="${n(dy)}" width="${n(dw)}" height="${n(dh)}" rx="${n(8 * dp)}" fill="#eaf4ef" stroke="${INK}" stroke-width="${n(2 * dp)}"/>`
    s += typedSvg(dx + dw - 10 * dp, dy + 21 * dp, dw - 20 * dp, 18 * dp)
    const answer = sum.out === null ? '' : answerText(sum.out)
    if (answer) {
      const z = Math.min(21 * dp, ((dw - 20 * dp) / widthOf(`= ${answer}`, 21 * dp, 700)) * 21 * dp)
      s += `<text x="${n(dx + dw - 10 * dp)}" y="${n(dy + 43 * dp)}" text-anchor="end" font-size="${n(z)}" fill="${INK}">= ${answer}</text>`
    }
    for (const { k: name, r } of places(p)) {
      const sign = !/[\d.]/.test(name)
      const [fill, ink, edge] =
        name === '='
          ? ['#3f8a72', '#fff', '#1f5a4c']
          : sign
            ? [C.gold2, INK, '#a8741a']
            : ['#fffaf0', INK, '#a99c88']
      const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
      s +=
        `<rect x="${n(r.x)}" y="${n(r.y + 3 * dp)}" width="${n(r.w)}" height="${n(r.h - 3 * dp)}" rx="${n(8 * dp)}" fill="${edge}"/>` +
        `<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.h - 3 * dp)}" rx="${n(8 * dp)}" fill="${fill}" stroke="${INK}" stroke-width="${n(1.6 * dp)}"/>` +
        keyFace(name, cx, cy - 1.5 * dp, 21 * dp, ink)
      keys.find((q) => q.k === name)?.key.at(r.x, r.y, r.w, r.h)
    }
    panelG.innerHTML = s
  }
  /** Signs are drawn, not written: the game's letters may have none for them. */
  function keyFace(name: CalcKey, x: number, y: number, z: number, ink: string): string {
    const [a, w] = [z * 0.34, z * 0.15]
    const line = (d: string): string =>
      `<path d="${d}" stroke="${ink}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    const dot = (dy: number): string =>
      `<circle cx="${n(x)}" cy="${n(y + dy)}" r="${n(w * 0.75)}" fill="${ink}"/>`
    if (name === '+')
      return line(`M${n(x - a)} ${n(y)}h${n(2 * a)}M${n(x)} ${n(y - a)}v${n(2 * a)}`)
    if (name === '−') return line(`M${n(x - a)} ${n(y)}h${n(2 * a)}`)
    if (name === '÷') return line(`M${n(x - a)} ${n(y)}h${n(2 * a)}`) + dot(-a) + dot(a)
    if (name === '×')
      return line(
        `M${n(x - a * 0.8)} ${n(y - a * 0.8)}l${n(a * 1.6)} ${n(a * 1.6)}m0 ${n(-a * 1.6)}l${n(-a * 1.6)} ${n(a * 1.6)}`,
      )
    if (name === '=')
      return line(
        `M${n(x - a)} ${n(y - a * 0.5)}h${n(2 * a)}M${n(x - a)} ${n(y + a * 0.5)}h${n(2 * a)}`,
      )
    if (name === '⌫')
      return line(
        `M${n(x + a)} ${n(y)}h${n(-2 * a)}m${n(a * 0.8)} ${n(-a * 0.8)}l${n(-a * 0.8)} ${n(a * 0.8)}l${n(a * 0.8)} ${n(a * 0.8)}`,
      )
    // a number with a raised empty place
    if (name === '^')
      return (
        `<text x="${n(x - z * 0.28)}" y="${n(y + z * 0.5)}" text-anchor="middle" font-size="${n(z * 0.95)}" fill="${ink}">x</text>` +
        `<rect x="${n(x + z * 0.06)}" y="${n(y - z * 0.6)}" width="${n(z * 0.42)}" height="${n(z * 0.42)}" rx="${n(z * 0.08)}" fill="none" stroke="${ink}" stroke-width="${n(w * 0.7)}"/>`
      )
    return `<text x="${n(x)}" y="${n(y + z * 0.36)}" text-anchor="middle" font-size="${n(z)}" fill="${ink}">${name}</text>`
  }
  /** What is typed, right to left from x, as small as it must be to fit. */
  function typedSvg(right: number, y: number, room: number, most: number): string {
    const all = pieces(sum.typed)
    if (all.length === 0)
      return sum.out === null
        ? `<text x="${n(right)}" y="${n(y)}" text-anchor="end" font-size="${n(most)}" fill="${INK}">0</text>`
        : ''
    // An exponent stands close to its base.
    const after = (i: number): number => (all[i + 1]?.up ? 0.05 : i === all.length - 1 ? 0 : 0.26)
    const wide = (z: number): number =>
      all.reduce((w, p, i) => w + widthOf(p.text, p.up ? z * UP : z, 700) + z * after(i), 0)
    const z = Math.min(most, (room / wide(most)) * most)
    let x = right - wide(z)
    return all
      .map(({ text, up }, i) => {
        const w = widthOf(text, up ? z * UP : z, 700)
        const svg =
          text === '□'
            ? `<rect x="${n(x)}" y="${n(y - z * 1.02)}" width="${n(z * 0.42)}" height="${n(z * 0.46)}" rx="${n(z * 0.08)}" fill="none" stroke="${INK}" stroke-width="${n(z * 0.09)}" stroke-dasharray="${n(z * 0.12)} ${n(z * 0.1)}"/>`
            : `<text x="${n(x)}" y="${n(up ? y - z * 0.48 : y)}" font-size="${n(up ? z * UP : z)}" fill="${INK}">${text}</text>`
        x += w + z * after(i)
        return svg
      })
      .join('')
  }

  function type(k: CalcKey): void {
    if (!shop.live()) return
    sum = press(sum, k)
    shop.play('press')
    stage.say(
      sum.out !== null
        ? `${spoken(sum.typed)} equals ${answerText(sum.out).replace('≈', 'about')}`
        : spoken(sum.typed) || '0',
    )
    draw()
  }
  function toggle(): void {
    if (!shop.live()) return
    opened = !opened
    shop.play(opened ? 'lift' : 'back')
    draw()
  }
  function close(): void {
    if (!opened) return
    opened = false
    shop.play('back')
    draw()
  }
  const inside = (p: Point, r: Rect, by = 0): boolean =>
    p.x >= r.x - by && p.x <= r.x + r.w + by && p.y >= r.y - by && p.y <= r.y + r.h + by

  return {
    layout(b, r) {
      button = b
      room = r
      draw()
    },
    isOpen: () => opened,
    close,
    away(yes) {
      gone = yes
      if (yes) close()
      draw()
    },
    down(p) {
      held = null
      if (opened) {
        const box = panel()
        if (inside(p, box)) {
          if (inside(p, closeAt(box))) held = { key: 'close' }
          else {
            const over = places(box).find(({ r }) => inside(p, r, GAP * stage.view().dp * 0.5))
            held = over ? { key: over.k } : { dx: p.x - box.x, dy: p.y - box.y }
          }
          return true
        }
      }
      if (!gone && inside(p, button)) {
        held = 'button'
        return true
      }
      return false
    },
    move(p) {
      if (!held) return false
      if (typeof held === 'object' && 'dx' in held) {
        at = { x: p.x - held.dx, y: p.y - held.dy }
        draw()
      }
      return true
    },
    up(p) {
      const was = held
      held = null
      if (!was) return false
      if (was === 'button') {
        if (inside(p, button, 12)) toggle()
      } else if ('key' in was) {
        const { key } = was
        if (key === 'close') close()
        else if (places(panel()).some(({ k, r }) => k === key && inside(p, r, 10))) type(key)
      } else if (at) at = { x: panel().x, y: panel().y }
      return true
    },
    cancel() {
      held = null
    },
  }
}
