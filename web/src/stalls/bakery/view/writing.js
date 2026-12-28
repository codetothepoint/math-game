// What the Bakery writes and prints: stacked fractions, the cards and the tools on them, the chalk on the board, buttons,
// and words set to fit (specs/stalls/w04-bakery.md BK-76, specs/equation-building.md EQ-23, EQ-27).
import { ROW, rowUnits } from './layout.js'
import { MEASURES } from '../logic/index.ts'

export const PRINT = 'Fredoka, "Trebuchet MS", sans-serif'
export const CHALK = 'Kalam, "Comic Sans MS", cursive'
export const INK = '#33211a'
const LOOK = {
  '1/2': { colour: '#8d63c9', size: 1 },
  '1/3': { colour: '#e8628f', size: 0.86 },
  '1/4': { colour: '#2f8fd6', size: 0.74 },
  '1/8': { colour: '#e0a020', size: 0.6, scoop: true },
}
export const colourOf = (k) => LOOK[k].colour
const sizes = (k) => [MEASURES[k].n, MEASURES[k].d]
const longest = (n, d) => Math.max(String(n).length, String(d).length)
export function fracSvg(
  n,
  d,
  { size = 22, fill = '#33211a', font = PRINT, weight = 700, bar = 2.6 } = {},
) {
  const t = (s, y) =>
    `<text x="0" y="${y}" text-anchor="middle" font-family='${font}' font-weight="${weight}" font-size="${size}" fill="${fill}">${s}</text>`
  if (d === 1) return t(n, size * 0.36)
  const w = size * (longest(n, d) * 0.28 + 0.3)
  return (
    t(n, -size * 0.2) +
    `<path d="M${-w} 0H${w}" stroke="${fill}" stroke-width="${bar}" stroke-linecap="round"/>` +
    t(d, size * 0.92)
  )
}
const TIN = '#3f5264',
  BRASS = '#7c4a08'
export function toolSvg(key, k = 1) {
  const m = LOOK[key]
  if (m.scoop)
    return `<g transform="scale(${k})" stroke-linejoin="round" stroke-linecap="round"><path d="M7 -2.5h13" stroke="${BRASS}" stroke-width="5.6"/><path d="M8 -2.8h11.5" stroke="#f3c04a" stroke-width="3"/><path d="M-10.5 -6h19v4.5a9.5 9.5 0 0 1 -19 0z" fill="#f2b932" stroke="${BRASS}" stroke-width="1.7"/><path d="M2 7.4a9.5 9.5 0 0 0 6 -9v-3.8h-4q1.5 8 -2 12.8z" fill="#c98a12"/><path d="M-7.5 -1.5q.5 4 3 5.5" fill="none" stroke="#ffe596" stroke-width="1.8"/></g>`
  const w = 20 * m.size + 2,
    h = 16 * m.size + 2,
    x = w / 2,
    y = h / 2
  return `<g transform="scale(${k})" stroke-linejoin="round" stroke-linecap="round"><path d="M${x} ${-h * 0.3}q8 0 8 ${h * 0.32}t-8 ${h * 0.3}" fill="none" stroke="${TIN}" stroke-width="4.8"/><path d="M${x} ${-h * 0.3}q8 0 8 ${h * 0.32}t-8 ${h * 0.3}" fill="none" stroke="#c9d6e0" stroke-width="2.2"/><path d="M${-x} ${-y}h${w}l-1.6 ${h}h${-w + 3.2}z" fill="#d5dfe7" stroke="${TIN}" stroke-width="1.7"/><path d="M${x * 0.35} ${y - 0.8}h${x * 0.65 - 2.3}l1.5 ${-h + 1.6}h${-x * 0.42}q1.5 ${h * 0.6} ${-x * 0.2} ${h - 1.6}z" fill="#9fb1bf"/><path d="M${-x + 0.9} ${-y + 0.9}h${w - 1.8}l-.5 4h${-w + 2.8}z" fill="${m.colour}"/><path d="M${-x * 0.62} ${-y + 6.5}l.5 ${h * 0.35}" stroke="#fff" stroke-width="1.8" fill="none"/></g>`
}
export const heap = (key) => {
  const m = LOOK[key],
    w = m.scoop ? 9 : 10 * m.size,
    y = m.scoop ? -6 : -8 * m.size - 1
  return `<path d="M${-w - (m.scoop ? 1 : 0)} ${y + 0.5}q${w * 0.5} -7.5 ${w} -7.5t${w} 7.5z" fill="#fffdf6" stroke="#c9a26b" stroke-width="1"/>`
}
export function cardSvg(key) {
  const plus = key === '+',
    c = plus ? '#1f8a7e' : LOOK[key].colour,
    face = plus ? '#e2f6f1' : '#fff8e8'
  return (
    `<rect x="-28" y="-24" width="56" height="56" rx="11" fill="#2a1208" opacity=".28"/><rect x="-28" y="-28" width="56" height="56" rx="11" fill="#4a2318"/><rect x="-26.6" y="-26.6" width="53.2" height="53.2" rx="9.7" fill="${c}"/><rect x="-23.2" y="-23.2" width="46.4" height="46.4" rx="7" fill="${face}"/><path d="M-20 22.6h38q4.5 -.5 4.6 -5v-28q-1 24 -5 27.5t-37.6 5.5z" fill="${plus ? '#c5e8e0' : '#f1e0bd'}"/>` +
    (plus
      ? `<path d="M-11 0h22M0 -11v22" stroke="#14564e" stroke-width="8.4" stroke-linecap="round"/><path d="M-11 0h22M0 -11v22" stroke="#2aa796" stroke-width="5" stroke-linecap="round"/>`
      : `<g transform="translate(-12 -12.5)">${toolSvg(key, 0.66)}</g><g transform="translate(8.5 1)">${fracSvg(...sizes(key), { size: 22 })}</g>`)
  )
}
export const chalkOf = (key, own) => {
  const fill = own ? '#ffe07a' : '#f7f4ea'
  return key === '+'
    ? `<text y="11" text-anchor="middle" font-family='${CHALK}' font-weight="700" font-size="36" fill="${fill}">+</text>`
    : fracSvg(...sizes(key), { size: 30, fill, font: CHALK, bar: 3 })
}

export function button(
  b,
  label,
  { on = true, fill = '#2f9e44', edge = '#1f7030', size = 21 } = {},
) {
  return `<g opacity="${on ? 1 : 0.95}"><rect x="${b.x}" y="${b.y + 4}" width="${b.w}" height="${b.h}" rx="16" fill="${on ? edge : '#7d7468'}"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="16" fill="${on ? fill : '#b3aa9c'}"/><path d="M${b.x + 13} ${b.y + 4.5}h${b.w - 26}" stroke="#fff" stroke-opacity="${on ? 0.38 : 0.25}" stroke-width="2.6" stroke-linecap="round"/><text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + size * 0.35}" text-anchor="middle" font-family='${PRINT}' font-weight="700" font-size="${size}" fill="${on ? '#fff' : '#5d554b'}">${label}</text></g>`
}
const mctx = document.createElement('canvas').getContext('2d')
export const widthOf = (t, fs, wt = 500, font = PRINT) => {
  if (mctx) {
    mctx.font = `${wt} ${fs}px ${font}`
    return mctx.measureText(t).width
  }
  return t.length * fs * 0.5
}
export function wrap(t, w, fs) {
  const out = []
  let l = ''
  for (const x of t.split(' ')) {
    const n = l ? l + ' ' + x : x
    if (l && widthOf(n, fs) > w) {
      out.push(l)
      l = x
    } else l = n
  }
  out.push(l)
  return out
}
/** An equality in chalk, `w` wide at most, its built side in `rows` rows. Its middle is at the origin. */
export function equalitySvg(l, w, max = 24, rows = 1) {
  const cols = Math.ceil(l.right.length / rows),
    one = l.left.d === 1 ? 0.3 : 0,
    sz = Math.min(max, w / (rowUnits(cols) - one)),
    st = sz * 1.03,
    x0 = -cols * st,
    top = (-(rows - 1) / 2) * sz * ROW
  let o = `<g transform="translate(${x0 + one * sz} ${top})">${fracSvg(l.left.n, l.left.d, { size: sz, fill: '#f7f4ea', font: CHALK, bar: sz * 0.09 })}</g>`
  l.right.forEach((r, i) => {
    const x = x0 + (2 * (i % cols) + 1) * st,
      y = top + Math.floor(i / cols) * sz * ROW
    o +=
      `<text x="${x}" y="${y + sz * 0.34}" text-anchor="middle" font-family='${CHALK}' font-weight="700" font-size="${sz}" fill="#f7f4ea">${i ? '+' : '='}</text>` +
      `<g transform="translate(${x + st} ${y})">${fracSvg(r.n, r.d, { size: sz, fill: '#ffe07a', font: CHALK, bar: sz * 0.09 })}</g>`
  })
  return o
}
// a word with a `^`: what it raises, to the end of its number or its parentheses, is smaller and clearly raised
const RAISED = /^([^^]*)\^(\([^)]*\)|[\w.]+)(.*)$/
function powerWord(t, x, y, fs) {
  const [, base, up, rest] = t.match(RAISED),
    small = fs * 0.68,
    [bw, uw] = [widthOf(base, fs), widthOf(up, small)]
  const put = (s, at, dy, size) =>
    s
      ? `<text x="${at}" y="${y - dy}" font-family='${PRINT}' font-weight="500" font-size="${size}" fill="${INK}">${s}</text>`
      : ''
  return {
    w: bw + uw + 1.5 + widthOf(rest, fs),
    svg:
      put(base, x, 0, fs) +
      put(up, x + bw + 1, fs * 0.42, small) +
      put(rest, x + bw + uw + 1.5, 0, fs),
  }
}
/** √2 in a line of words, with its foot at y, and what stands right after it. */
const rootSvg = (n, after, x, y, fs) =>
  `<path d="M${x + fs * 0.05} ${y - fs * 0.3}l${fs * 0.1} ${-fs * 0.06}L${x + fs * 0.27} ${y}L${x + fs * 0.44} ${y - fs * 0.84}H${x + fs * 0.52 + widthOf(n, fs)}" fill="none" stroke="${INK}" stroke-width="${fs * 0.08}" stroke-linejoin="round" stroke-linecap="round"/>` +
  `<text x="${x + fs * 0.49}" y="${y}" font-family='${PRINT}' font-weight="500" font-size="${fs}" fill="${INK}">${n}${after}</text>`
// words with stacked fractions set in the line
export function richText(t, x, y, w, fs) {
  const sp = fs * 0.27,
    lines = [[]]
  let cw = 0
  for (const k of t.split(' ')) {
    const m = k.match(/^\{(\d+)\/(\d+)\}(.*)$/),
      w1 = k.match(/^\*(.+)\*(.*)$/),
      // A root, which the game's letters have no sign for: the sign is drawn, with its bar over the number.
      rt = k.match(/^√(\d+)(\D*)$/),
      kw = m
        ? fs * (0.47 + 0.48 * longest(m[1], m[2])) + (m[3] ? widthOf(m[3], fs) : 0)
        : w1
          ? widthOf(w1[1] + w1[2], fs, 700)
          : RAISED.test(k)
            ? powerWord(k, 0, 0, fs).w
            : rt
              ? fs * 0.54 + widthOf(rt[1] + rt[2], fs)
              : widthOf(k, fs)
    if (cw && cw + kw > w) {
      lines.push([])
      cw = 0
    }
    lines[lines.length - 1].push({ k, m, w1, rt, x: cw, kw })
    cw += kw + sp
  }
  const lh = fs * 1.62
  return {
    h: lines.length * lh,
    svg: lines
      .map((l, i) =>
        l
          .map((q) => {
            const yy = y + lh * (i + 0.66),
              X = x + q.x
            if (!q.m && !q.w1 && RAISED.test(q.k)) return powerWord(q.k, X, yy, fs).svg
            if (q.rt) return rootSvg(q.rt[1], q.rt[2], X, yy, fs)
            return q.m
              ? `<g transform="translate(${X + (fs * (0.47 + 0.48 * longest(q.m[1], q.m[2]))) / 2} ${yy - fs * 0.33})">${fracSvg(q.m[1], q.m[2], { size: fs * 0.86, fill: INK, bar: 2 })}</g>${q.m[3] ? `<text x="${X + fs * (0.47 + 0.48 * longest(q.m[1], q.m[2]))}" y="${yy}" font-family='${PRINT}' font-weight="500" font-size="${fs}" fill="${INK}">${q.m[3]}</text>` : ''}`
              : `<text x="${X}" y="${yy}" font-family='${PRINT}' font-weight="${q.w1 ? 700 : 500}" font-size="${fs}" fill="${q.w1 ? '#c23b14' : INK}">${q.w1 ? `${q.w1[1]}<tspan font-weight="500" fill="${INK}">${q.w1[2]}</tspan>` : q.k.replace('<', '&lt;')}</text>`
          })
          .join(''),
      )
      .join(''),
  }
}
