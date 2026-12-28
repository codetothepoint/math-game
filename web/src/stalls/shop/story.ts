// "For real?" (specs/towns-and-stalls.md TS-57): one page on what a shop's job is in the real world, three small pictures with a
// few words each, and what the numbers have to do with it. It opens over everything, as a lesson does, and only when asked.
import type { Edges } from '../../town-games/stage.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Box } from '../bakery/view/layout.js'
import { CHIP, rowAt, evenRows, spoken, type Bit } from './board.ts'

export interface Panel {
  readonly head: string
  readonly text: string
  /** Its picture, 258 wide and 150 high. */
  readonly art: string
}
export interface Story {
  readonly title: string
  readonly panels: readonly Panel[]
  /** What it has to do with the numbers of the job, where the round doesn't say it better (`ShopGame.foot`). */
  readonly foot: readonly Bit[]
}
export interface StoryLook {
  readonly paper: string
  readonly ink: string
  /** The words under each heading. */
  readonly soft: string
  readonly close: readonly [fill: string, edge: string]
}
/** Tessera's, for a shop with no colors of its own for it. */
export const LOOK: StoryLook = {
  paper: '#fffdf4',
  ink: '#2b2230',
  soft: '#5b5164',
  close: ['#e4572e', '#a83a18'],
}
export const ART = [258, 150] as const
export const told = ({ title, panels, foot }: Story): string =>
  [title, ...panels.map((p) => `${p.head}. ${p.text}`), spoken(foot)].join(' ')

const f = (v: number): string => String(Math.round(v * 10) / 10)
/** The page for a window, and where its cross is, in the window's pixels. */
export function storyPage(
  { title, panels, foot }: Story,
  { W, H, safe }: { readonly W: number; readonly H: number; readonly safe: Edges },
  look: StoryLook,
): { svg: string; close: Box; card: Box } {
  const words = (x: number, y: number, size: number, t: string, fill: string, at: string) =>
    `<text x="${f(x)}" y="${f(y + size * 0.355)}" font-size="${f(size)}" text-anchor="${at}" fill="${fill}">${t}</text>`
  const [w0, h0] = [W - safe.left - safe.right, H - safe.top - safe.bottom]
  const edge = Math.min(w0, h0) < 420 ? 8 : 24
  const [w, most] = [Math.min(w0 - 2 * edge, 1060), Math.min(h0 - 2 * edge, 640)]
  const x = safe.left + (w0 - w) / 2
  // All of it is from the top of the page, which is put in the middle of the window once it is known how high it is.
  const pad = w < 420 ? 12 : 20
  const inner = w - 2 * pad
  const [aw, ah] = ART
  // Side by side in a wide window, and else one under the other, each with its words beside its picture.
  const across = w > most * 1.1
  const n = panels.length
  const gap = across ? 14 : 10

  const headAt = 26
  const top = 52
  interface Set1 {
    readonly svg: string
    readonly high: number
    /** Whether the pictures are as wide as there is room for, with each heading in one row. */
    readonly full: boolean
  }
  /** `bare`: words alone, where the window is too low for pictures. */
  const lay = (k: number, bare = false): Set1 => {
    const [hs, ts] = [Math.max(16, 19 * k), Math.max(14, 16 * k)]
    let svg = ''
    const last = evenRows(foot, inner, ts + 1)
    const footH = last.length * (ts + 1) * 1.5
    const picture = (p: Panel, px: number, py: number, s: number, i: number): string =>
      bare
        ? ''
        : `<clipPath id="real${String(i)}"><rect width="${String(aw)}" height="${String(ah)}" rx="10"/></clipPath>` +
          `<g transform="translate(${f(px)} ${f(py)}) scale(${String(Math.round(s * 1000) / 1000)})"><g clip-path="url(#real${String(i)})">${p.art}</g>` +
          `<rect width="${String(aw)}" height="${String(ah)}" rx="10" fill="none" stroke="${look.ink}" stroke-width="2.4"/></g>`
    let bottom = top
    let full = true
    if (across) {
      const cw = (inner - gap * (n - 1)) / n
      const sets = panels.map((p) => ({ head: wrap(p.head, cw, hs), text: wrap(p.text, cw, ts) }))
      const text = Math.max(
        ...sets.map((s) => s.head.length * hs * 1.2 + s.text.length * ts * 1.28),
      )
      const s = bare ? 0 : Math.min(cw / aw, (most - top - text - footH - 34) / ah)
      full = s > (cw / aw) * 0.97 && sets.every((t) => t.head.length === 1)
      if (s < 0.3 && !bare) return { svg, high: Infinity, full }
      panels.forEach((p, i) => {
        const cx = x + pad + i * (cw + gap) + cw / 2
        svg += picture(p, cx - (aw * s) / 2, top, s, i)
        let at = top + ah * s + 8 + hs * 0.6
        for (const t of sets[i]?.head ?? []) {
          svg += words(cx, at, hs, t, look.ink, 'middle')
          at += hs * 1.2
        }
        at += ts * 0.1
        for (const t of sets[i]?.text ?? []) {
          svg += words(cx, at, ts, t, look.soft, 'middle')
          at += ts * 1.28
        }
      })
      bottom = top + ah * s + 8 + text + 8
    } else {
      const each = (most - top - footH - 18 - gap * (n - 1)) / n
      const s = bare ? 0 : Math.min((inner * 0.46) / aw, each / ah)
      const tx = x + pad + (bare ? 0 : aw * s + 12)
      const tw = x + w - pad - tx
      let over = false
      panels.forEach((p, i) => {
        const [head, text] = [wrap(p.head, tw, hs), wrap(p.text, tw, ts)]
        const high = head.length * hs * 1.2 + text.length * ts * 1.28
        if (high > each || [...head].some((t) => widthOf(t, hs, 700) > tw + 1)) over = true
        const py = top + i * (each + gap)
        svg += picture(p, x + pad, py + (each - ah * s) / 2, s, i)
        let at = py + (each - high) / 2 + hs * 0.6
        for (const t of head) {
          svg += words(tx, at, hs, t, look.ink, 'start')
          at += hs * 1.2
        }
        at += ts * 0.1
        for (const t of text) {
          svg += words(tx, at, ts, t, look.soft, 'start')
          at += ts * 1.28
        }
      })
      if (over && !bare) return { svg, high: Infinity, full }
      bottom = top + n * each + (n - 1) * gap + 8
    }
    last.forEach((row, i) => {
      const s = ts + 1
      svg += rowAt(row, x + w / 2 - row.w / 2, bottom + (i + 0.5) * s * 1.5, s, {
        ink: look.ink,
        edge: look.ink,
      })
    })
    return { svg, high: bottom + footH + ((ts + 1) * (1.5 - CHIP)) / 2, full }
  }
  // The words are as big as they can be with the pictures as big as they can.
  let k = 1.4
  let set = lay(k)
  while ((set.high > most - 6 && k > 0.8) || (!set.full && k > 1)) set = lay((k -= 0.05))
  if (set.high > most - 6) set = lay(0.8, true)
  let ts = Math.min(28, w / 20)
  while (widthOf(title, ts, 700) > w - 104 && ts > 15) ts -= 0.5
  const high = Math.min(most, set.high + 16)
  const down = safe.top + (h0 - high) / 2
  const close = { x: x + w - 50, y: down + 2, w: 48, h: 48 }
  const [fill, dark] = look.close
  const [cx, cy] = [close.x + 24, close.y + 24]
  return {
    close,
    card: { x, y: down, w, h: high },
    svg:
      `<rect width="${f(W)}" height="${f(H)}" fill="rgba(40,28,50,.58)"/>` +
      `<rect x="${f(x)}" y="${f(down + 6)}" width="${f(w)}" height="${f(high)}" rx="16" fill="rgba(20,12,30,.4)"/>` +
      `<rect x="${f(x)}" y="${f(down)}" width="${f(w)}" height="${f(high)}" rx="16" fill="${look.paper}" stroke="${look.ink}" stroke-width="3"/>` +
      `<g transform="translate(0 ${f(down)})">` +
      words(x + (w - 48) / 2 + (w > 700 ? 24 : 0), headAt, ts, title, look.ink, 'middle') +
      set.svg +
      '</g>' +
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="16" fill="${fill}" stroke="${dark}" stroke-width="2.4"/><path d="M${f(cx - 6)} ${f(cy - 6)}l12 12m0 -12l-12 12" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>`,
  }
}
