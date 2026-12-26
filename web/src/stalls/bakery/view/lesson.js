// The two lessons' drawings (specs/stalls/w04-bakery.md BK-133 to BK-135): Learn how in sixths, Learn more in fifths,
// neither ever on a bench. `lessonPage` lays one page out for a window and says where its buttons are.
import { LABEL, LESSONS } from '../logic/index.ts'
import { button, fracSvg, INK, PRINT, richText, widthOf, wrap } from './writing.js'

export const LESSON_MS = 2600
const SIXTH = '#1fa08f',
  WORD = '#c23b14'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t
// a glass cup in equal parts: n of them full (n can be part-way while one lands)
function glass(cx, bottom, w, h, parts, n, colour, { label = true, line = 0 } = {}) {
  const x = cx - w / 2,
    ph = h / parts
  let o = `<rect x="${x}" y="${bottom - h}" width="${w}" height="${h}" fill="#eef7f8"/>`
  for (let i = 0; i < Math.ceil(n); i++) {
    const k = Math.min(1, n - i),
      y = bottom - ph * (i + 1) - (1 - k) * 26
    o += `<g opacity="${Math.min(1, k * 1.6)}"><rect x="${x + 2}" y="${y + 1}" width="${w - 4}" height="${ph - 2}" rx="3" fill="${colour}"/>${label && ph > 24 ? `<g transform="translate(${cx} ${y + ph / 2 - ph * 0.01})">${fracSvg(1, parts, { size: clamp(ph * 0.38, Math.min(13, ph * 0.44), 20), fill: '#fff', bar: 1.8 })}</g>` : ''}</g>`
  }
  for (let i = 1; i < parts; i++)
    o += `<path d="M${x} ${bottom - ph * i}h${w}" stroke="#7fa3ad" stroke-width="1.8" stroke-dasharray="5 5"/>`
  o += `<path d="M${x + w} ${bottom - h * 0.78}h${w * 0.16}q6 0 6 6v${h * 0.44}q0 6 -6 6h${-w * 0.16}" fill="none" stroke="#456175" stroke-width="6"/><path d="M${x} ${bottom - h - 7}V${bottom - 6}q0 6 6 6h${w - 12}q6 0 6 -6V${bottom - h - 7}" fill="none" stroke="#456175" stroke-width="4.5" stroke-linecap="round"/>`
  o += `<path d="M${x + w * 0.13} ${bottom - h * 0.94}V${bottom - h * 0.6}" stroke="#fff" stroke-opacity=".85" stroke-width="${Math.max(3, w * 0.045)}" stroke-linecap="round"/>`
  if (line)
    o += `<path d="M${x - 12} ${bottom - h * line}h${w + 24}" stroke="#e4572e" stroke-width="4" stroke-dasharray="9 5"/>`
  return o
}
function lessonArt(book, page, a, t, calm) {
  const step = (i, gap = 620, ms = 360) => {
      const k = calm ? 1 : clamp((t - 250 - i * gap) / ms, 0, 1)
      return 1 - (1 - k) * (1 - k)
    },
    cx = a.x + a.w / 2
  const txt = (x, y, s, fs = 17, anchor = 'start', fill = INK) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family='${PRINT}' font-weight="700" font-size="${fs}" fill="${fill}">${s}</text>`
  if (book) return moreArt(page, a, step, txt, cx)
  if (page === 0) {
    const h = Math.min(a.h - 20, a.w * 0.72),
      w = Math.min(a.w * 0.34, h * 0.72),
      fz = Math.min(a.h * 0.2, a.w * 0.14),
      fs = clamp(a.w / 31, 15, 24),
      all = w * 1.16 + a.w * 0.05 + fz * 1.4 + 10 + widthOf('6 fill the cup', fs) * 1.06,
      gx = a.x + Math.max(8, (a.w - all) / 2) + w / 2,
      fx = gx + w / 2 + w * 0.16 + a.w * 0.05 + fz * 0.6 + 10,
      fy = a.y + a.h / 2 - fz * 0.1,
      b = a.y + a.h / 2 + h / 2
    return (
      glass(gx, b, w, h - 10, 6, step(0), SIXTH) +
      `<g transform="translate(${fx} ${fy})">${fracSvg(1, 6, { size: fz, fill: SIXTH, bar: 5 })}</g>` +
      txt(fx + fz * 0.72, fy - fz * 0.32, '1 scoop', fs) +
      txt(fx + fz * 0.72, fy + fz * 0.72, '6 fill the cup', fs)
    )
  }
  if (page === 1) {
    const cw = a.w / 3,
      h = Math.min(a.h - 70, cw * 1.35),
      w = Math.min(cw * 0.56, h * 0.75),
      b = a.y + (a.h - h - 62) / 2 + h + 4
    return [
      [2, '#8d63c9'],
      [3, '#e8628f'],
      [6, SIXTH],
    ]
      .map(([p, c], i) => {
        const x = a.x + cw * (i + 0.5) - w * 0.06
        return (
          glass(x, b, w, h, p, step(i, 300), c, { label: false }) +
          `<g transform="translate(${x} ${b + 34})">${fracSvg(1, p, { size: 26, fill: c, bar: 3.2 })}</g>`
        )
      })
      .join('')
  }
  if (page === 2) {
    const h = Math.min(a.h - 76, a.w * 0.72),
      w = Math.min(a.w * 0.4, h * 0.8),
      b = a.y + (a.h - h - 70) / 2 + h + 6,
      n = [0, 1, 2].reduce((q, i) => q + (step(i) > 0 ? step(i) : 0), 0)
    let o =
      glass(cx - 10, b, w, h, 6, n, SIXTH, { line: 0.5 }) +
      `<g transform="translate(${cx - 10 - w / 2 - 32} ${b - h / 2})"><rect x="-15" y="-22" width="30" height="44" rx="8" fill="#e4572e"/>${fracSvg(1, 2, { size: 17, fill: '#fff', bar: 2 })}</g>`
    const u = Math.min(30, a.w / 13),
      ey = b + 38,
      x0 = cx - u * 4.4
    ;[0, 1, 2].forEach((i) => {
      const k = step(i)
      o += `<g opacity="${k}">${i ? txt(x0 + u * (2.2 * i), ey + 9, '+', 26, 'middle') : ''}<g transform="translate(${x0 + u * (2.2 * i + 1.1)} ${ey})">${fracSvg(1, 6, { size: 23, fill: SIXTH, bar: 3 })}</g></g>`
    })
    return (
      o +
      `<g opacity="${step(3)}">${txt(x0 + u * 6.7, ey + 9, '=', 26, 'middle')}<g transform="translate(${x0 + u * 7.9} ${ey})">${fracSvg(3, 6, { size: 23, fill: INK, bar: 3 })}</g></g>`
    )
  }
  const h = Math.min(a.h - 70, a.w * 0.62),
    w = Math.min(a.w * 0.27, h * 0.78),
    b = a.y + (a.h - h - 62) / 2 + h + 4,
    d = Math.max(w * 0.85, a.w * 0.23),
    y = b - h / 2
  return (
    glass(cx - d, b, w, h, 6, 3, SIXTH) +
    glass(cx + d - 8, b, w, h, 2, 1, '#8d63c9') +
    `<path d="M${cx - d - w / 2 - 14} ${y}H${cx + d + w / 2 + 4}" stroke="#e4572e" stroke-width="4" stroke-dasharray="9 5"/>` +
    `<g transform="translate(${cx - d} ${b + 34})">${fracSvg(3, 6, { size: 26, fill: SIXTH, bar: 3.2 })}</g>${txt(cx - 4, b + 43, '=', 30, 'middle')}<g transform="translate(${cx + d - 8} ${b + 34})">${fracSvg(1, 2, { size: 26, fill: '#8d63c9', bar: 3.2 })}</g>`
  )
}
function moreArt(page, a, step, txt, cx) {
  const F5 = (x, y, n, d, size, c = SIXTH) =>
    `<g transform="translate(${x} ${y})">${fracSvg(n, d, { size, fill: c, bar: size * 0.12 })}</g>`
  if (page === 0) {
    const h = Math.min(a.h - 20, a.w * 0.66),
      w = Math.min(a.w * 0.27, h * 0.72),
      fz = Math.min(a.h * 0.2, a.w * 0.13),
      fs = clamp(a.w / 24, 16, 27),
      f2 = Math.max(13, fs * 0.8),
      lw = widthOf('denominator', fs) * 1.07,
      all = w * 1.16 + a.w * 0.04 + fz * 1.3 + 16 + lw,
      dy = Math.max(fz * 1.04, fs * 1.05 + f2 * 1.35),
      gx = a.x + Math.max(6, (a.w - all) / 2) + w / 2,
      fx = gx + w * 0.66 + a.w * 0.04 + fz * 0.6 + 6,
      fy = a.y + a.h / 2 - fz * 0.1,
      b = a.y + a.h / 2 + h / 2,
      x = fx + fz * 0.68 + 9,
      y1 = fy + fz * 0.36 - dy * 0.5 - f2 * 0.5,
      n = [0, 1, 2].reduce((q, i) => q + step(i, 320), 0)
    return (
      glass(gx, b, w, h - 10, 5, n, SIXTH) +
      F5(fx, fy, 3, 5, fz) +
      txt(x, y1, 'numerator', fs, 'start', WORD) +
      txt(x, y1 + fs * 1.05, '3 parts full', f2) +
      txt(x, y1 + dy, 'denominator', fs, 'start', WORD) +
      txt(x, y1 + dy + fs * 1.05, '5 equal parts', f2)
    )
  }
  if (page === 1) {
    const u = Math.min(a.w / 6.2, a.h / 4.7, 120),
      lw = u * 3.6,
      lh = u * 0.95,
      top = a.y + (a.h - u * 4.5) / 2 + u * 0.1,
      k = step(1, 500, 700),
      y2 = top + u * 1.65,
      sl = u * 0.62
    const edge = '#6d340f',
      loaf = (x, y, w, h) =>
        `<path d="M${x} ${y + h}V${y + h * 0.45}Q${x} ${y} ${x + h * 0.5} ${y}H${x + w - h * 0.5}Q${x + w} ${y} ${x + w} ${y + h * 0.45}V${y + h}z" fill="#dc8f3d" stroke="${edge}" stroke-width="${u * 0.045}" stroke-linejoin="round"/><path d="M${x + w * 0.02} ${y + h * 0.97}H${x + w * 0.985}V${y + h * 0.5}Q${x + w * 0.97} ${y + h * 0.8} ${x + w * 0.85} ${y + h * 0.82}H${x + w * 0.08}z" fill="#b5661f" opacity=".7"/><path d="M${x + h * 0.28} ${y + h * 0.36}q${h * 0.1} ${-h * 0.2} ${h * 0.4} ${-h * 0.2}H${x + w - h * 0.7}" fill="none" stroke="#f7c277" stroke-width="${u * 0.07}" stroke-linecap="round"/>`
    let o = `<g opacity="${1 - 0.8 * k}">` + loaf(cx - lw / 2, top, lw, lh)
    for (let i = 1; i < 5; i++)
      o += `<path d="M${cx - lw / 2 + (lw * i) / 5} ${top + lh * 0.06}V${top + lh}" stroke="#fbe6bd" stroke-width="3" stroke-dasharray="6 5"/>`
    o += '</g>'
    for (let i = 0; i < 5; i++) {
      const px = cx + (i - 2) * u * 1.14,
        sx = lerp(cx - lw / 2 + (lw * (i + 0.5)) / 5, px, k),
        sy = lerp(top, y2, k)
      o +=
        `<ellipse cx="${px}" cy="${y2 + lh + 2}" rx="${u * 0.5}" ry="${u * 0.13}" fill="#fff" stroke="#9db9bf" stroke-width="2"/>` +
        (k > 0
          ? `<path d="M${sx - sl / 2} ${sy + lh}V${sy + lh * 0.4}q0 ${-lh * 0.38} ${sl / 2} ${-lh * 0.38}t${sl / 2} ${lh * 0.38}V${sy + lh}z" fill="#f8e2b3" stroke="#6d340f" stroke-width="${u * 0.115}" stroke-linejoin="round"/><path d="M${sx - sl / 2} ${sy + lh}V${sy + lh * 0.4}q0 ${-lh * 0.38} ${sl / 2} ${-lh * 0.38}t${sl / 2} ${lh * 0.38}V${sy + lh}z" fill="none" stroke="#d88a3a" stroke-width="${u * 0.06}" stroke-linejoin="round"/>${F5(sx, sy + lh * 0.58, 1, 5, Math.max(13, u * 0.24), INK)}`
          : '')
    }
    const ey = y2 + lh + u * 0.95,
      fz = u * 0.44,
      e = step(3)
    return (
      o +
      `<g opacity="${e}">${txt(cx - u * 0.55, ey + fz * 0.34, '1 ÷ 5 =', fz * 1.05, 'middle', INK)}${F5(cx + u * 0.72, ey, 1, 5, fz)}${txt(cx + u * 1.15, ey + fz * 0.3, 'quotient', clamp(u * 0.3, 14, 26), 'start', WORD)}</g>`
    )
  }
  if (page === 2) {
    const cw = a.w / 3,
      h = Math.min(a.h - 122, cw * 1.25),
      w = Math.min(cw * 0.5, h * 0.75),
      b = a.y + (a.h - h - 114) / 2 + h + 2,
      fs = clamp(a.w / 26, 14, 24),
      X = (i) => a.x + cw * (i + 0.5) - w * 0.06,
      fy = b + 36
    let o = ''
    ;[1, 2, 3].forEach((n, i) => {
      o += glass(
        X(i),
        b,
        w,
        h,
        5,
        Array.from({ length: n }, () => step(i === 2 ? 3 : i, 520)).reduce((p, q) => p + q, 0),
        SIXTH,
        { label: false },
      )
      o += `<g opacity="${i === 2 ? step(3, 520) : 1}">${F5(X(i), fy, n, 5, 27)}</g>`
    })
    o +=
      txt((X(0) + X(1)) / 2, fy + 9, '+', 28, 'middle') +
      txt((X(1) + X(2)) / 2, fy + 9, '=', 28, 'middle')
    const y = fy + 34,
      l = X(0) - 20,
      rr = X(1) + 20
    o +=
      `<path d="M${l} ${y}v7H${rr}v-7" fill="none" stroke="${WORD}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      txt(
        (l + rr) / 2,
        y + 13 + fs * 0.8,
        'common denominator',
        Math.min(fs, (rr - l + cw * 0.42) / widthOf('common denominator', 1) / 1.07),
        'middle',
        WORD,
      )
    return (
      o +
      `<g opacity="${step(3, 520)}">${txt(X(2), y + 13 + fs * 0.8, 'sum', fs, 'middle', WORD)}</g>`
    )
  }
  const h = Math.min(a.h - 30, a.w * 0.6),
    w = Math.min(a.w * 0.25, h * 0.7),
    gx = a.x + 12 + w / 2,
    b = a.y + a.h / 2 + h / 2,
    x0 = gx + w / 2 + w * 0.16 + a.w * 0.05,
    gap = 10,
    qw = (a.x + a.w - 10 - x0 - gap) / 2,
    qh = Math.min((h - gap * 2) / 3, 92),
    y0 = a.y + a.h / 2 - (qh * 3 + gap * 2) / 2,
    big = Math.min(qh * 0.42, 30),
    fw = Math.min(big * 0.86, Math.max(13, ((qw - 10) / widthOf('one quarter', 20, 700)) * 20))
  const chips = [
    (x, y) => F5(x, y, 1, 4, Math.min(qh * 0.36, 28), INK),
    (x, y) => txt(x, y + big * 0.36, '1/4', big, 'middle'),
    (x, y) => txt(x, y + big * 0.36, '1 ÷ 4', big, 'middle'),
    (x, y) => txt(x, y + big * 0.36, '0.25', big, 'middle'),
    (x, y) => txt(x, y + fw * 0.36, 'one fourth', fw, 'middle'),
    (x, y) => txt(x, y + fw * 0.36, 'one quarter', fw, 'middle'),
  ]
  return (
    glass(gx, b, w, h - 8, 4, step(0), '#2f8fd6', { label: false }) +
    chips
      .map((f, i) => {
        const x = x0 + (i % 2) * (qw + gap),
          y = y0 + (i >> 1) * (qh + gap)
        return `<g opacity="${step(i + 1, 280)}"><rect x="${x}" y="${y}" width="${qw}" height="${qh}" rx="14" fill="#fff" stroke="#9fd0c8" stroke-width="2.5"/>${f(x + qw / 2, y + qh / 2)}</g>`
      })
      .join('')
  )
}
/**
 * One page of a lesson, `t` ms after it opened, for a window `size`; its buttons by name, in the window's pixels. The panel is
 * every stall's: `lessons` and `art` are the Bakery's unless another stall gives its own.
 */
export function lessonPage(
  { book, page },
  t,
  { W, H, safe },
  calm,
  { lessons, art: draw } = { lessons: LESSONS, art: lessonArt },
) {
  const pages = lessons[book],
    q = pages[page],
    side = W > H * 1.25,
    last = page === pages.length - 1,
    offer = last && !book,
    bw = 112,
    bh = 52,
    left = safe.left,
    right = W - safe.right,
    nav = H - safe.bottom - 20 - bh
  const next = { x: right - 24 - bw, y: nav, w: bw, h: bh },
    back = { x: side ? right - 24 - bw * 2 - 12 : left + 24, y: nav, w: bw, h: bh },
    x = { x: right - 62, y: safe.top + 14, w: 48, h: 48 }
  const tx = side ? W * 0.56 + 16 : left + 28,
    tw = right - 28 - tx,
    mh = offer ? 60 : 0
  const more = {
    x: side ? tx : W / 2 - 90,
    y: nav - (side ? (H < 340 ? 52 : 88) : 62),
    w: side ? Math.min(tw, 240) : 180,
    h: 48,
  }
  const buttons = {
    close: x,
    turn: next,
    ...(page || book ? { back } : {}),
    ...(offer ? { more } : {}),
  }
  let fs = side ? (H < 420 ? 20 : 24) : W > 600 ? 25 : 21,
    hs = fs + 4,
    headW = side ? tw - 44 : tw - 52,
    hl,
    body
  for (; ; fs--, hs--) {
    hl = wrap(q.head, headW / 1.09, hs)
    body = richText(q.text, tx, 0, tw, fs)
    if (
      hl.length * hs * 1.2 + body.h <
        (side ? (offer ? more.y - 14 - 26 : nav - 44) - 14 : H * 0.38) ||
      fs < 14
    )
      break
  }
  const hy = safe.top + (side ? 26 : 24),
    art = side
      ? {
          x: left + 26,
          y: safe.top + 22,
          w: W * 0.56 - 44 - left,
          h: H - 44 - safe.top - safe.bottom,
        }
      : { x: left + 26, y: hy + hl.length * hs * 1.2 + 14, w: right - left - 52, h: 0 }
  const ty = side ? hy + hl.length * hs * 1.2 + 14 : nav - body.h - 22 - mh
  if (!side) art.h = ty - art.y - 10
  const dots =
    offer && side && H < 340
      ? ''
      : pages
          .map(
            (_, i) =>
              `<circle cx="${(side ? tx + 8 : W / 2 - 27) + i * 18}" cy="${side ? nav - 16 : nav + bh / 2}" r="${i === page ? 6 : 4.5}" fill="${i === page ? '#e4572e' : '#d8cdbb'}"/>`,
          )
          .join('')
  const svg =
    `<rect width="${W}" height="${H}" fill="#1c7a70"/><rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="22" fill="#fffaf0"/>` +
    (side
      ? `<rect x="16" y="16" width="${W * 0.56 - 24}" height="${H - 32}" rx="16" fill="#d9f0ec"/>`
      : `<rect x="16" y="${art.y - 4}" width="${W - 32}" height="${art.h + 8}" rx="16" fill="#d9f0ec"/>`) +
    draw(book, page, art, t, calm) +
    hl
      .map(
        (l, i) =>
          `<text x="${tx}" y="${hy + hs * (0.95 + i * 1.2)}" font-family='${PRINT}' font-weight="700" font-size="${hs}" fill="${INK}">${l}</text>`,
      )
      .join('') +
    richText(q.text, tx, ty, tw, fs).svg +
    dots +
    (page || book
      ? button(back, LABEL.back, { fill: '#efe3cb', edge: '#b9a37c', size: 19 }).replace(
          'fill="#fff"',
          `fill="${INK}"`,
        )
      : '') +
    button(next, last ? LABEL.play : LABEL.turn, { size: 19 }) +
    (offer ? button(more, LABEL.learnMore, { fill: '#e4572e', edge: '#a83a18', size: 19 }) : '') +
    `<circle cx="${x.x + 24}" cy="${x.y + 24}" r="21" fill="#efe3cb"/><path d="M${x.x + 17} ${x.y + 17}l14 14m0 -14l-14 14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  return { svg, buttons }
}
