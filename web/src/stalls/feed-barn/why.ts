// Feed Barn's reason (specs/stalls/w04-feed-barn.md FE-10): the smaller dinner laid on the bigger one copy by copy, with the player's
// own hay under it; and what flies through the barn before that (§3).
import { path } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import { GIVEN, TERM, words } from '../shop/look.ts'
import { bell, board, flower, hat } from './barn.ts'
import { n, put } from './face.ts'
import { COPIES, HAY, MORE, row } from './hay.ts'
import { wayTo } from './rounds.ts'
import type { Scene } from './scene.ts'
import { NAME } from './words.ts'

const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
const RIGHT = '#17703a'
const copy = (j: number) => COPIES[j % COPIES.length] ?? HAY

/** The math that says it, in two parts: the last is what it comes to. */
export function math(s: Scene): readonly [string, string] {
  const { sign, cut, from } = wayTo(s.d, s.hero)
  const base = String(s.d.eaters[from]?.n ?? 0)
  const by = String(sign.n)
  const is = String(s.d.eaters[s.hero]?.n ?? 0)
  if (cut) return [`${base} ${sign.by === 'times' ? '÷' : '−'} ${by} =`, is]
  return [sign.by === 'times' ? `${by} × ${base} =` : `${base} + ${by} =`, is]
}

export function drawWhy(s: Scene): string {
  const { d, q, show, hero } = s
  if (!s.ended || show.move <= 0) return ''
  const z = ease(show.move)
  const { sign, cut, from } = wayTo(d, hero)
  const [over, here] = [q.rows[from], q.rows[hero]]
  const [base, want] = [d.eaters[from]?.n ?? 0, d.eaters[hero]?.n ?? 0]
  if (!over || !here) return ''
  const { w, h } = q.bale
  const { x } = q
  const upper = here.y - q.extra * z
  let out = ''
  // The one it is measured against has its dinner back, if it had eaten it.
  const back = `<g opacity="${z.toFixed(2)}">`
  if (cut) {
    // The big one is marked in its copies, or in the small dinner and the few that are more.
    out += back
    if (sign.by === 'times')
      for (let j = 0; j < sign.n; j++) out += row(x + j * want * w, over.y, w, h, want, copy(j))
    else
      out +=
        row(x, over.y, w, h, want, copy(0)) + row(x + want * w, over.y, w, h, base - want, MORE)
    out += '</g>'
    out += marks(
      x,
      over.y,
      w,
      h,
      sign.by === 'times' ? want : base,
      sign.by === 'times' ? sign.n : 1,
    )
    const t = ease(clamp(show.copies))
    if (t > 0)
      out += row(x, lerp(over.y, upper, t) - Math.sin(t * Math.PI) * 6, w, h, want, copy(0))
  } else {
    if (!d.eaters[from]?.given) out += `${back}${row(x, over.y, w, h, base)}</g>`
    const parts = sign.by === 'times' ? sign.n : 2
    for (let j = 0; j < parts; j++) {
      const t = ease(clamp(show.copies - j))
      if (t <= 0) continue
      const few = sign.by === 'more' && j === 1
      const to = x + j * base * w
      out += few
        ? row(to, upper - (1 - t) * 40, w, h, sign.n, MORE)
        : row(lerp(x, to, t), lerp(over.y, upper, t), w, h, base, copy(j))
      if (t >= 1) out += edge(to, upper, w * (few ? sign.n : base), h)
    }
  }
  if (cut && show.copies >= 1) out += edge(x, upper, want * w, h)

  // FE-10: and what the player put there, ending where it ended.
  const k = s.all.indexOf(hero)
  const got = s.got[k] ?? 0
  if (show.under > 0 && got !== want) {
    const size = Math.max(13.2 * q.dp, Math.min(24, h * 0.8))
    const text = got < want ? NAME.short(want - got) : NAME.over(got - want)
    const wide = widthOf(text, size, 700) + size * 0.8
    const [less, more] = [Math.min(got, want), Math.max(got, want)]
    const gap = { x: x + less * w, w: (more - less) * w }
    out +=
      `<g opacity="${ease(show.under).toFixed(2)}">` +
      row(x, here.y, w, h, got) +
      // The place that stayed empty, or the bales that are over.
      path(`M${n(gap.x)} ${n(here.y - h)}h${n(gap.w)}v${n(h)}h${n(-gap.w)}Z`, {
        ink: got < want ? '#fff3d6' : TERM,
        w: got < want ? 3.4 : 5,
        more: got < want ? 'stroke-dasharray="7 7"' : '',
      })
    // It is said in the free part of whichever row is the shorter one, clear of the hay if there is room.
    const line = got < want ? here.y : upper
    const lx = Math.min(
      gap.w > wide + 12 ? gap.x + (gap.w - wide) / 2 : gap.x + gap.w + 7,
      x + q.long - wide - 2,
    )
    const high = Math.min(size * 1.3, h + 6)
    out +=
      `<rect x="${n(lx)}" y="${n(line - h / 2 - high / 2)}" width="${n(wide)}" height="${n(high)}" rx="${n(high / 2)}" fill="#fffaf0" stroke="${TERM}" stroke-width="3.6"/>` +
      words(lx + size * 0.4, line - h / 2 + size * 0.35, size, text, TERM) +
      '</g>'
  }

  if (show.math > 0) {
    const [sum, is] = math(s)
    const size = q.num
    const [a, b] = [widthOf(sum, size, 700), widthOf(is, size, 700)]
    const w0 = a + b + size * 1.2
    const { x: tx, y: ty } = here.tag
    out +=
      `<g opacity="${ease(show.math).toFixed(2)}">` +
      `<rect x="${n(tx)}" y="${n(ty + 1)}" width="${n(w0)}" height="${n(size * 1.34)}" rx="8" fill="#fffaf0" stroke="${RIGHT}" stroke-width="4.4"/>` +
      words(tx + size * 0.45, ty + 1 + size * 1.02, size, sum, GIVEN) +
      words(tx + size * 0.72 + a, ty + 1 + size * 1.02, size, is, RIGHT) +
      '</g>'
  }
  return out
}
/** A strong line round each copy. */
const edge = (x: number, y: number, w: number, h: number): string =>
  path(`M${n(x)} ${n(y - h)}h${n(w)}v${n(h)}h${n(-w)}Z`, { w: 4.6 })
const marks = (x: number, y: number, w: number, h: number, each: number, count: number): string =>
  Array.from({ length: count }, (_, j) => edge(x + j * each * w, y, each * w, h)).join('')

/** Where George's hat is, on the keeper the frame draws (../shop/shop.ts), and how much bigger than `hat` he wears it. */
function wears(s: Scene): { x: number; y: number; k: number } {
  const { view, shape } = s.layout
  const l = view.left + view.safe.left * view.dp
  const [x, y, k] =
    shape === 'wide'
      ? [l + 122, view.bottom - view.safe.bottom * view.dp - 8, 3.05]
      : shape === 'tall'
        ? [l + 84, view.bottom + 38 * 2.55, 2.55]
        : [l + 112, view.bottom + 38 * 2.9, 2.9]
  return { x, y, k }
}
/** The bell, and what a hungry one pulls through the barn into its mouth: its sign, and then something of George's. */
export function drawTop(s: Scene): string {
  const { q, show, d } = s
  const { view, shape } = s.layout
  const ring = show.ring
  const turn = ring > 0 && ring < 1 ? Math.sin(ring * 22) * 26 * (1 - ring) : 0
  const top = view.top + (view.safe.top + 58) * view.dp
  // Under the loft, beside the big button.
  const bx =
    view.left +
    (view.right - view.left) * (shape === 'wide' ? 0.665 : shape === 'tall' ? 0.76 : 0.7)
  let out = put(bx, top - (shape === 'wide' ? 60 : 62), bell(turn), ' scale(.96)')
  if (!s.ended) return out
  s.how.forEach((h, k) => {
    if (h !== 'short') return
    const row = q.rows[s.all[k] ?? 0]
    if (!row) return
    const mouth = { x: row.head.x + 14 * row.head.k, y: row.head.y - 34 * row.head.k }
    const fly = (t: number, from: { x: number; y: number }, svg: string, size: number): string => {
      const go = clamp(t / 0.62)
      const e = go * go * (3 - 2 * go)
      const small = t < 0.62 ? lerp(1, 0.42, e) : 0.42 * (1 - (t - 0.62) / 0.38)
      const x = lerp(from.x, mouth.x, e)
      const y = lerp(from.y, mouth.y, e) - Math.sin(e * Math.PI) * 60
      return put(x, y, svg, ` rotate(${n(e * 200 * size)}) scale(${n(small * 100)}e-2)`)
    }
    const sign = show.sign[k] ?? 0
    if (sign > 0 && sign < 1) {
      const { sign: which } = wayTo(d, s.all[k] ?? 0)
      const at = d.signs.indexOf(which)
      for (const r of q.rows)
        for (const hung of r.signs)
          if (hung.sign === at) {
            const { x, y, w, h } = hung.at
            out += fly(
              sign,
              { x: x + w / 2, y: y + h / 2 },
              board(-w / 2, -h / 2, hung.says, q.how, 0),
              0.1,
            )
          }
    }
    const took = show.hat[k] ?? 0
    if (took > 0 && took < 1) {
      const { x, y, k: size } = wears(s)
      if (k === s.hat)
        out += fly(took, { x, y: y - 98 * size }, put(0, 0, hat, ` scale(${n(size * 0.9)})`), 0.6)
      else if (k === s.flower)
        out += fly(
          took,
          { x, y: y - 46 * size },
          put(0, 0, flower, ` scale(${n(size * 0.8)})`),
          0.8,
        )
    }
  })
  return out
}
