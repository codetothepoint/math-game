// The small calculator of Timber Lab and Rumor Mill (specs/stalls/w09-hollow-shops.md HS-20 to HS-22): a button, and a panel over
// the scene that can be dragged by its top edge. It never takes a number from the scene, and says nothing about an answer.
import { C } from '../../places/world-09/colors.js'
import type { Point } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { fitted, text, wide } from '../shop/pen.ts'
import {
  answerSaid,
  answerText,
  CLEAR,
  KEYS,
  pieces,
  press,
  refused,
  SPOKEN,
  spoken,
  WIDE,
  type Calc,
  type CalcKey,
} from './sums.ts'

const INK = C.ink
const n = (v: number): string => v.toFixed(1)
/** What is typed and what it comes to, in the panel's top edge between the grip and the cross; and the keys under it. */
const DISPLAY = 50
const TOP = DISPLAY + 11
const ROW = 52
const GAP = 4
const FOOT = 6
/** How many seconds the display says that a key can't go there. */
export const REFUSES = 1.4
/** The panel, in dp: room for six keys a finger wide. */
export const PANEL = { w: 320, h: TOP + ROW * KEYS.length + FOOT } as const
/** An exponent's letters, for those of what it is on. */
const UP = 0.74

/** Where the panel opens in a room: in its top corner at the right, or in the middle of the top where it takes up most of that. */
export function panelIn(room: Rect, dp: number): Rect {
  const [w, h] = [Math.min(room.w, PANEL.w * dp), Math.min(room.h, PANEL.h * dp)]
  const spare = room.w - w
  return { x: room.x + (spare < w * 0.3 ? spare / 2 : spare), y: room.y, w, h }
}

const REFUSED = 'can’t go there'

export interface Calculator {
  /** Where its button is, or an empty place for none, and the part of the window it opens in and stays in. */
  layout(button: Rect, room: Rect): void
  readonly isOpen: () => boolean
  /** What `turned` was given for tells of it. */
  close(): void
  /** Its button goes while something else has its place, and comes back. */
  away(yes: boolean): void
  /** Each answers true where the calculator takes the finger, and then the shop leaves it alone. */
  down(p: Point): boolean
  move(p: Point): boolean
  up(p: Point): boolean
  cancel(): void
  /** To be called in every frame of the shop's. Answers whether something is still to change by itself. */
  frame(dt: number): boolean
}

/** `turned`: it has been opened or closed, by whatever means, and is drawn so when the shop has set it down anew. */
export function makeCalculator(shop: Shop, turned: () => void = () => undefined): Calculator {
  const { stage } = shop
  const buttonG = stage.group()
  const panelG = stage.group()
  let sum: Calc = CLEAR
  let opened = false
  let gone = false
  let button: Rect = { x: 0, y: 0, w: 0, h: 0 }
  let room: Rect = button
  /** What is left of the time that a refused key is shown for. */
  let refusing = 0
  /** Where the player has dragged the panel, or null for where the shop makes way for it. */
  let at: Point | null = null
  let held: { dx: number; dy: number } | { key: CalcKey | 'close' } | 'button' | null = null

  const opener = stage.key('Calculator', () => {
    toggle()
    // Where something else has the button's place while it is open, the keyboard goes on from its cross.
    if (opened && opener.node.hidden) closer.node.focus()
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

  const there = (): boolean => !gone && button.w > 0
  const panel = (): Rect => {
    const p = panelIn(room, stage.view().dp)
    if (!at) return p
    return {
      ...p,
      x: Math.max(room.x, Math.min(room.x + room.w - p.w, at.x)),
      y: Math.max(room.y, Math.min(room.y + room.h - p.h, at.y)),
    }
  }
  /** Every key's place on the panel. */
  function places(p: Rect): readonly { k: CalcKey; r: Rect }[] {
    const { dp } = stage.view()
    const top = p.y + TOP * dp
    const gap = GAP * dp
    const high = (p.y + p.h - FOOT * dp - top) / KEYS.length
    const one = (p.w - 12 * dp - gap * 5) / 6
    return KEYS.flatMap((row, j) => {
      let x = p.x + 6 * dp
      return row.map((k) => {
        const w = WIDE.includes(k) ? one * 2 + gap : one
        const r = { x, y: top + j * high, w, h: high - gap }
        x += w + gap
        return { k, r }
      })
    })
  }
  const closeAt = (p: Rect): Rect => {
    const { dp } = stage.view()
    return { x: p.x + p.w - 48 * dp, y: p.y, w: 48 * dp, h: (DISPLAY + 8) * dp }
  }

  function draw(): void {
    const { dp } = stage.view()
    // Its name is beside its picture where both fit.
    const named = 34 + wide('Calculator', 18)
    const most = Math.min(1.2 * dp, button.h / 40)
    const fits = (button.w - 24 * dp) / named
    const says = fits >= 0.8 * dp
    const k = says ? Math.min(most, fits) : most
    const [bx, by] = [button.x + button.w / 2, button.y + button.h / 2]
    const size0 = 18 * k
    const all = 26 * k + (says ? 8 * k + wide('Calculator', size0) : 0)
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
      (says
        ? `<text x="${n(l + 34 * k)}" y="${n(by + size0 * 0.35)}" font-size="${n(size0)}" fill="#fff">Calculator</text>`
        : '')
    opener.node.hidden = !there()
    if (!there()) buttonG.innerHTML = ''
    opener.at(button.x, button.y, button.w, button.h)
    opener.node.setAttribute('aria-expanded', String(opened))
    closer.node.hidden = !opened
    for (const { key } of keys) key.node.hidden = !opened
    if (!opened) {
      panelG.innerHTML = ''
      return
    }
    const p = panel()
    const x = closeAt(p)
    const [gx, gy, gw] = [p.x + 19 * dp, p.y + (DISPLAY / 2) * dp, 18 * dp]
    const cross = p.y + (DISPLAY / 2 - 1) * dp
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
    const [dx, dy, dw, dh] = [p.x + 36 * dp, p.y + 6 * dp, p.w - 84 * dp, DISPLAY * dp]
    s += `<rect x="${n(dx)}" y="${n(dy)}" width="${n(dw)}" height="${n(dh)}" rx="${n(8 * dp)}" fill="${refusing > 0 ? '#ffe3d6' : '#eaf4ef'}" stroke="${refusing > 0 ? '#b9472f' : INK}" stroke-width="${n((refusing > 0 ? 3.4 : 2) * dp)}"/>`
    s += typedSvg(dx + dw - 10 * dp, dy + 22.5 * dp, dw - 20 * dp, 18 * dp)
    if (refusing > 0)
      // HS-21: in words too, in the place of the answer.
      s += text(dx + dw - 10 * dp, dy + 37 * dp, 16 * dp, REFUSED, { at: 'end', fill: '#8a2f1d' })
    else if (sum.out !== null) {
      // HS-21: = where that is all of it, and ≈ in its place where it is rounded.
      const said = answerText(sum.out)
      const line = said.startsWith('≈') || typeof sum.out === 'string' ? said : `= ${said}`
      const z = fitted([line], 21 * dp, 12 * dp, dw - 20 * dp)
      s += text(dx + dw - 10 * dp, dy + 37 * dp, z, line, { at: 'end' })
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
    // An exponent stands close to its base, and a parenthesis to what is in it.
    const after = (i: number): number => {
      const [a, b] = [all[i], all[i + 1]]
      if (!a || !b) return 0
      return a.text === '(' || b.text === ')' || (b.up && !a.up) ? 0.05 : a.up ? 0.18 : 0.26
    }
    const long = (z: number): number =>
      all.reduce((w, p, i) => w + wide(p.text, p.up ? z * UP : z) + z * after(i), 0)
    const z = Math.min(most, (room / long(most)) * most)
    let x = right - long(z)
    return all
      .map(({ text: t, up }, i) => {
        const w = wide(t, up ? z * UP : z)
        const svg =
          t === '□'
            ? `<rect x="${n(x)}" y="${n(y - z * 1.02)}" width="${n(z * 0.42)}" height="${n(z * 0.46)}" rx="${n(z * 0.08)}" fill="none" stroke="${INK}" stroke-width="${n(z * 0.09)}" stroke-dasharray="${n(z * 0.12)} ${n(z * 0.1)}"/>`
            : `<text x="${n(x)}" y="${n(up ? y - z * 0.48 : y)}" font-size="${n(up ? z * UP : z)}" fill="${INK}">${t}</text>`
        x += w + z * after(i)
        return svg
      })
      .join('')
  }

  function type(k: CalcKey): void {
    if (!shop.live()) return
    const was = sum
    sum = press(sum, k)
    if (refused(was, sum, k)) {
      refusing = REFUSES
      shop.play('back')
      stage.say('That can’t go there.')
      draw()
      stage.wake()
      return
    }
    refusing = 0
    shop.play('press')
    const { typed, out } = sum
    stage.say(
      out === null
        ? spoken(typed) || '0'
        : `${spoken(typed)} ${typeof out === 'string' ? '' : 'equals '}${answerSaid(out)}`,
    )
    draw()
  }
  /** It opens where the shop makes way for it, wherever it was before, and with nothing refused. */
  function settle(): void {
    at = null
    refusing = 0
  }
  function toggle(): void {
    if (!shop.live()) return
    opened = !opened
    settle()
    shop.play(opened ? 'lift' : 'back')
    draw()
    turned()
  }
  function close(): void {
    if (!opened) return
    opened = false
    settle()
    shop.play('back')
    draw()
    turned()
  }
  const inside = (p: Point, r: Rect, by = 0): boolean =>
    p.x >= r.x - by && p.x <= r.x + r.w + by && p.y >= r.y - by && p.y <= r.y + r.h + by

  return {
    layout(b, r) {
      button = b
      // In another room it is where that has made way for it, and nobody drags it any more.
      if (r.x !== room.x || r.y !== room.y || r.w !== room.w || r.h !== room.h) at = held = null
      room = r
      draw()
    },
    isOpen: () => opened,
    close,
    away(yes) {
      gone = yes
      if (yes) close()
      settle()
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
      if (there() && inside(p, button)) {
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
    frame(dt) {
      if (refusing <= 0) return false
      refusing -= dt
      if (refusing <= 0) draw()
      return refusing > 0
    },
  }
}
