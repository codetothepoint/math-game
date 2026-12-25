// The Bakery and Ada, drawn in code in the room's own units (specs/stalls/w04-bakery.md BK-03, BK-75). Every function
// here returns SVG text for one thing; view/bakery.js puts them on the screen and moves them.
// Light comes from the upper left. Every object: dark warm outline, flat base, one shade plane, one light edge.
import { fracSvg, PRINT } from './writing.js'

export const REF = 'translate(-206.55 -14.25) scale(.85)' // Ada is drawn in the reference picture's own grid
export const SK = { base: '#a35d3f', shade: '#7f432c', line: '#3b140b', blush: '#d45d50' },
  SLEEVE = { base: '#fbc31c', shade: '#d99a08', line: '#7d4a0c', light: '#ffdc5e' }
const HAIR = '#1d1413',
  HAIRHI = '#3d2c29'
export const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
export const f1 = (v) => v.toFixed(1)
// a run of bricks, each a little different, over a mortar ground
function bricks(x0, x1, y0, y1, w, h, seed) {
  const q = rnd(seed),
    tone = ['#cf6146', '#d96d4f', '#c4563d', '#d0654a', '#dd7a59']
  let o = `<rect x="${x0}" y="${f1(y0)}" width="${x1 - x0}" height="${f1(y1 - y0)}" fill="#a8432f"/>`,
    row = 0
  for (let y = y1 - h; y > y0 - h; y -= h, row++)
    for (let x = x0 - (row % 2 ? w / 2 : 0); x < x1; x += w)
      o +=
        `<rect x="${f1(x + 0.45)}" y="${f1(y + 0.45)}" width="${f1(w - 0.9)}" height="${f1(h - 0.9)}" rx="1" fill="${tone[(q() * 5) | 0]}"/>` +
        (q() < 0.45
          ? `<path d="M${f1(x + 1.6)} ${f1(y + 1.5)}h${f1(w * 0.45)}" stroke="#eb9474" stroke-width=".8" stroke-linecap="round"/>`
          : '')
  return o
}
// long, slightly wavering grain marks
function grain(x0, x1, y0, y1, n, seed, c, w = 0.8) {
  const q = rnd(seed)
  let o = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + q() * (x1 - x0),
      y = y0 + (y1 - y0) * q(),
      l = 8 + q() * 26
    o += `M${f1(x)} ${f1(y)}q${f1(l / 2)} ${f1((q() - 0.5) * 1.6)} ${f1(l)} 0`
  }
  return `<path d="${o}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
}
function scallop(cx, cy, rx, ry, n, rot = 0) {
  let d = ''
  for (let i = 0; i <= n; i++) {
    const a = rot + (i / n) * 6.28318,
      x = cx + Math.cos(a) * rx,
      y = cy + Math.sin(a) * ry
    d += i
      ? `A${f1((rx * 3.5) / n)} ${f1((ry * 3.5) / n)} 0 0 1 ${f1(x)} ${f1(y)}`
      : `M${f1(x)} ${f1(y)}`
  }
  return d + 'z'
}
export const shadow = (x, y, rx, ry, k = 0.3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#7a3f17" opacity="${k}"/>`

export function backdrop(l, r, t) {
  let o = `<rect x="${l}" y="${t}" width="${r - l}" height="${160 - t}" fill="#a3d8d2"/>`
  for (let x = Math.floor(l / 20) * 20; x < r; x += 20)
    o += `<rect x="${x}" y="${t}" width="10" height="${100 - t}" fill="#b5e3dd"/><path d="M${x + 15} ${t}V98" stroke="#93cdc6" stroke-width=".7"/>`
  o += `<rect x="${l}" y="${t}" width="${r - l}" height="${100 - t}" fill="url(#daylight)"/>`
  // wainscot
  o += `<rect x="${l}" y="97" width="${r - l}" height="40" fill="#fbecc9"/>`
  for (let x = Math.floor(l / 13) * 13; x < r; x += 13)
    o += `<path d="M${x} 101V136" stroke="#dcc190" stroke-width="1.1"/><path d="M${x + 1.2} 101V136" stroke="#fffaec" stroke-width=".9"/>`
  o += `<rect x="${l}" y="100" width="${r - l}" height="4" fill="#c9a874" opacity=".45"/><rect x="${l}" y="94.5" width="${r - l}" height="6" fill="#d9a566" stroke="#8a5426" stroke-width=".9"/><path d="M${l} 96H${r}" stroke="#f3cf99" stroke-width="1.3"/>`
  if (l < -150) o += windowSvg(-168, 14)
  if (r > 132) o += shelfSvg(116)
  return o + ovenSvg(t) + wallSlate()
}
function windowSvg(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-30 2h72v70h-72z" fill="#5b9a95" opacity=".35"/><rect x="-35" y="-4" width="70" height="70" rx="3" fill="#c98546" stroke="#6e3c17" stroke-width="1.3"/><path d="M-33.5 -2.5h67" stroke="#efbf83" stroke-width="1.6"/><rect x="-29" y="2" width="58" height="58" fill="#c9edfb" stroke="#6e3c17" stroke-width="1"/>
  <circle cx="15" cy="15" r="6.5" fill="#ffdb57"/><circle cx="15" cy="15" r="10" fill="#ffe998" opacity=".45"/><path d="M-26 14q3 -5 8 -3q3 -4 7 0q5 0 4 4h-19z" fill="#fff" opacity=".9"/>
  <path d="M-29 40q12 -14 25 -5q9 -10 20 -6q8 0 13 6v25h-58z" fill="#9ccf86"/><path d="M-29 46q14 -10 28 -3q14 -8 30 -2v19h-58z" fill="#6db56a"/><path d="M-29 53q20 -7 34 0t24 -1v8h-58z" fill="#5fb0dd"/><path d="M-20 55h9M4 57h12" stroke="#c9ebf8" stroke-width="1" stroke-linecap="round"/>
  <path d="M8 40v-6l4 -3.5l4 3.5v6z" fill="#fbecc9" stroke="#8a5426" stroke-width=".7"/><path d="M6.5 34.5l5.5 -5l5.5 5" fill="none" stroke="#c4563d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-25 8l12 -4M-25 16l22 -9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
  <path d="M0 2v58M-29 30h58" stroke="#6e3c17" stroke-width="4.6"/><path d="M0 2v58M-29 30h58" stroke="#c98546" stroke-width="3"/>
  <rect x="-40" y="64" width="80" height="6" rx="1.5" fill="#d9a566" stroke="#6e3c17" stroke-width="1.2"/><path d="M-38 65.8h75" stroke="#f3cf99" stroke-width="1.2"/>
  <path d="M14 55l1.8 9h9.4l1.8 -9z" fill="#c4563d" stroke="#5d2114" stroke-width="1.1"/><path d="M12.8 53h15.4v3h-15.4z" fill="#d96d4f" stroke="#5d2114" stroke-width="1"/><path d="M20.5 53q-1 -7 -7 -9q0 7 7 9q-2 -9 1 -14q4 6 0 14q2 -8 8 -8q-1 7 -8 8z" fill="#4f9f57" stroke="#23582d" stroke-width=".9" stroke-linejoin="round"/></g>`
}
function shelfSvg(x) {
  return `<g transform="translate(${x} 84)"><path d="M2 5h66v3h-66z" fill="#5b9a95" opacity=".4"/><path d="M8 3v9l5 -9zM54 3v9l5 -9z" fill="#a5642f" stroke="#6e3c17" stroke-width=".9" stroke-linejoin="round"/><rect x="0" y="-1" width="66" height="4.6" rx="1" fill="#d39351" stroke="#6e3c17" stroke-width="1.1"/><path d="M1.5 .3h62" stroke="#f3cf99" stroke-width="1"/>
  <g stroke-linejoin="round"><path d="M5 -1v-13q0 -3 2.5 -3.5h9q2.5 .5 2.5 3.5v13z" fill="#eef7f6" stroke="#4f7383" stroke-width="1.1"/><path d="M6 -2v-9q6 -2 12 0v9z" fill="#f3dfb2"/><path d="M6.2 -21h11.6v3.8h-11.6z" fill="#c4563d" stroke="#5d2114" stroke-width="1"/><path d="M7.6 -13v8" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M22.5 -1q-2.5 -11 11 -11.5t12 11.5z" fill="#d88a3a" stroke="#7a3d12" stroke-width="1.1"/><path d="M36 -1q7 -2 6 -9q4.5 2.5 3.5 9z" fill="#b96a26" opacity=".6"/><path d="M27 -10l3 4M32 -11.5l3 4.5M37.5 -11l2.5 3.5" stroke="#fbe0a8" stroke-width="1.7" stroke-linecap="round"/></g></g>`
}
export const OV = 'M42 134V86a33 33 0 0 1 66 0V134z',
  MOUTH = 'M58.5 112V92a16.5 16.5 0 0 1 33 0V112z'
function ovenSvg(t) {
  let o = `<path d="M47 134V88a33 33 0 0 1 66 0V134z" fill="#4c8f89" opacity=".38"/><path d="M89 ${t}V60h4V${t}z" fill="#4c8f89" opacity=".38"/><clipPath id="chim"><path d="M64 ${t}V57h23V${t}z"/></clipPath><clipPath id="body"><path d="${OV}"/></clipPath>`
  o += `<g clip-path="url(#chim)">${bricks(64, 87, t, 58, 11.5, 6, 77)}<path d="M80 ${t}h7V58h-7z" fill="#7c2718" opacity=".32"/></g><path d="M64 ${t}V57M87 ${t}V57" stroke="#5d2114" stroke-width="1.3"/>`
  o += `<g clip-path="url(#body)">${bricks(42, 108, 50, 134, 13.2, 6.6, 31)}<path d="M94 134V70q-6 -12 -19 -17h40v81z" fill="#7c2718" opacity=".3"/><path d="M44.5 134V86a30.5 30.5 0 0 1 20 -28.5" fill="none" stroke="#f3a686" stroke-width="2" opacity=".75"/></g><path d="${OV}" fill="none" stroke="#5d2114" stroke-width="1.5"/>`
  o += `<path d="M60.5 57.5q0 -4 4 -4h22q4 0 4 4z" fill="#d96d4f" stroke="#5d2114" stroke-width="1.2"/><path d="M64 55.2h12" stroke="#f3a686" stroke-width="1.1" stroke-linecap="round"/>`
  // arch stones
  const st = ['#efc79a', '#e5b684', '#f3d1a8', '#dfac79']
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 9) + 0.02,
      b = Math.PI * (1 + (i + 1) / 9) - 0.02,
      p = (r, q) => `${f1(75 + Math.cos(q) * r)} ${f1(92 + Math.sin(q) * r)}`
    o += `<path d="M${p(16.5, a)}L${p(23, a)}A23 23 0 0 1 ${p(23, b)}L${p(16.5, b)}z" fill="${st[(i * 3) % 4]}" stroke="#7a4420" stroke-width=".9" stroke-linejoin="round"/>`
  }
  for (const x of [52, 91.5])
    o += `<rect x="${x}" y="92.4" width="6.5" height="9.4" fill="${x < 60 ? '#f3d1a8' : '#dfac79'}" stroke="#7a4420" stroke-width=".9"/><rect x="${x}" y="101.8" width="6.5" height="10" fill="${x < 60 ? '#efc79a' : '#d9a470'}" stroke="#7a4420" stroke-width=".9"/>`
  o += `<path d="${MOUTH}" fill="url(#hearth)" stroke="#2a0d08" stroke-width="1.2"/><path d="M58.5 112V92a16.5 16.5 0 0 1 9 -14.7q-5 7 -5 17V112z" fill="#120503" opacity=".5"/><path d="M63 111.5q2 -3.5 6 -3h13q4 0 5 3z" fill="#5a2a14"/><path d="M65 109.8h18" stroke="#8a4a22" stroke-width="1.6" stroke-linecap="round"/>`
  return (
    o +
    `<rect x="46" y="111" width="58" height="7" rx="1.5" fill="#e9dcc6" stroke="#6b4a35" stroke-width="1.2"/><path d="M48 112.6h53" stroke="#fffaf0" stroke-width="1.4" stroke-linecap="round"/><path d="M47 116.3h56" stroke="#bfa686" stroke-width="1.8"/><path d="M50 118.8h50v3h-50z" fill="#5d2114" opacity=".3"/>`
  )
}
const wallSlate = () =>
  `<rect x="-102" y="23" width="50" height="51" rx="3" fill="#4c8f89" opacity=".38"/><path d="M-98 21l17 -11l17 11" fill="none" stroke="#6e3c17" stroke-width="1.5" stroke-linejoin="round"/><circle cx="-81" cy="10" r="1.7" fill="#6b4a35"/><rect x="-106" y="20" width="50" height="50" rx="3" fill="#b87238" stroke="#5e3112" stroke-width="1.3"/><path d="M-104 22h46" stroke="#e8b377" stroke-width="1.3" stroke-linecap="round"/><rect x="-101.5" y="24.5" width="41" height="41" rx="1" fill="#2f5650" stroke="#5e3112" stroke-width="1"/><path d="M-98 60q10 -9 24 -7M-94 31q12 5 26 0" stroke="#fff" stroke-opacity=".07" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-79 67.6h9" stroke="#fffaf0" stroke-width="2.2" stroke-linecap="round"/>`

/* ───────── Ada, redrawn from the Retro Diffusion picture ───────── */
export const ink = (c, w = 1.5) =>
  `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
export function bodySvg() {
  const s = SK,
    y = SLEEVE
  return `<g transform="${REF}">
  <path d="M267.3 146H282.8L282.3 170H267z" fill="${s.base}" ${ink(s.line)}/><path d="M267.6 146h5.6v24h-6z" fill="${s.shade}"/>
  <path d="M234.5 95H251.5V107L240 119L234 108z" fill="${s.base}" ${ink(s.line)}/><path d="M235 96h16v6.5q-9 5.5 -16 2z" fill="${s.shade}"/>
  <path d="M231.5 102C222 105.5 215.5 110 212.5 118C209.5 128 209 142 211 172H274C276 150 275 120 270 107L254.5 101.5L240 119z" fill="${y.base}" ${ink(y.line)}/>
  <path d="M212 140q5 6 7 -4l1 34h-8z" fill="${y.shade}"/>
  <path d="M266 107C276.5 109.5 281 121 283 134L284 145.5C279 148.5 271.5 148.3 266.3 146C264.5 134 263 120 266 107z" fill="${y.base}" ${ink(y.line)}/><path d="M267 118C268 128 268.4 137 269.4 146.6L266.6 146C265 137 264 126 265 114z" fill="${y.shade}"/><path d="M272 136q5 1.5 8 .3" fill="none" ${ink(y.shade, 1.4)}/><path d="M266 143.4C271.5 145.6 279 145.6 284 142.8L285 148.6C279.5 151.8 271.5 151.6 266.6 149.2z" fill="${y.light}" ${ink(y.line)}/>
  <path d="M227.5 106.5L231.5 105.5L227.8 122.8L247 123.5L249 138C256.5 140 261.5 144.5 262.5 152L263.5 172H219.5C217 156 216.5 140 219 129.5C221.5 124.5 224.5 120 225.5 114z" fill="#fff" ${ink('#7a86a6')}/>
  <path d="M218 139C225 147.5 240 149 249 145.5C254 143.5 252.5 140 248.5 137.5L247.5 128L249 138C256.5 140 261.5 144.5 262.5 152L263.5 172H219.5C218 158 217.5 148 218 139z" fill="#c3cde4"/><path d="M229 124.7l17 .5" ${ink('#dfe5f2', 1.6)}/>
  <path d="M232.5 100.5L235.5 101C235 107 236.5 112.5 239.8 118.5L235 116.5L229.5 113z" fill="${y.light}" ${ink(y.line)}/><path d="M250.5 98.5L255 101.5L254 112.5L246.5 114.5L240 118.5C245 112 249.5 106 250.5 98.5z" fill="${y.base}" ${ink(y.line)}/><path d="M239.8 118.5V122.5" ${ink(y.line, 1.2)}/>
  <path d="M254.5 102.5C259 99.8 268.5 100.8 272.5 106C269 114 267.5 124 267.5 138H253.5L247.5 134.5C247 122 250 110.5 254.5 102.5z" fill="#e0403f" ${ink('#6b0f19')}/><path d="M270.5 104C266.5 113 264.5 124 264.3 137.3H267V124q1 -11 5 -18z" fill="#b02331"/>
  <path d="M260 101.7C255.5 111 253.7 121 253.7 137M267.5 102.8C263.3 112 261.8 122 261.6 137" fill="none" ${ink('#fdeecb', 1.5)}/><path d="M247.7 128.5H267M247.8 131.8H267" ${ink('#fdeecb', 1.2)}/></g>`
}
function dust(cx, cy, rx, ry, n, seed, k = 1, rot = 0) {
  const q = rnd(seed),
    p = ['', '', ''],
    c = Math.cos(rot),
    s = Math.sin(rot)
  for (let i = 0; i < n; i++) {
    const a = q() * 6.283,
      d = Math.pow(q(), 0.75),
      u = Math.cos(a) * rx * d,
      v = Math.sin(a) * ry * d,
      r = (0.35 + q() * 0.75) * k * (1.25 - d * 0.6)
    p[Math.min(2, (d * 3) | 0)] +=
      `M${(cx + u * c - v * s - r).toFixed(1)} ${(cy + u * s + v * c).toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0z`
  }
  return p.map((x, i) => x && `<path d="${x}" opacity="${[0.92, 0.76, 0.6][i]}"/>`).join('')
}
export function headSvg() {
  const s = SK,
    q = rnd(5)
  let curls = ''
  for (const [cx, cy] of [
    [211.5, 42],
    [276, 42],
  ])
    for (let i = 0; i < 15; i++) {
      const a = q() * 6.283,
        d = 4 + q() * 13,
        x = cx + Math.cos(a) * d,
        y = cy + Math.sin(a) * d,
        r = 1.7 + q() * 1.5
      curls += `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 0 1 ${f1(r * 2)} .4`
    }
  return `<path d="${scallop(211.5, 42, 20, 20.5, 13, 0.2)}" fill="${HAIR}"/><path d="${scallop(276.3, 42, 20, 20.5, 13, 0.05)}" fill="${HAIR}"/><path d="${curls}" fill="none" ${ink(HAIRHI, 1)}/>
  <path d="M195 33q4 -9 12 -11M259.5 32q4 -9 12 -11" fill="none" ${ink('#594340', 1.3)}/>
  <path d="M212.5 72C210 52 219 34.5 236 34H252C266 35.5 275 50 274 72L268 80H216z" fill="${HAIR}"/>
  <path d="M215.5 71C212 70 210.5 74 211 78.5C211.5 82.5 213.5 84.5 216.5 84z" fill="${s.shade}" ${ink(s.line)}/>
  <path d="M263.5 78C265.5 72.5 270 70.5 273 72.5C276.5 75 275.8 82 272.5 85C269.5 87.8 265 88 262 87z" fill="${s.base}" ${ink(s.line)}/><path d="M267 82.5q-.5 -5.5 4.5 -7.5q1 5 -1.5 8" fill="${s.shade}" ${ink(s.shade, 1)}/>
  <path d="M215 63C216 52.5 225 47 238 47C253 47 262 53.5 263 65V79C262 90 251.5 100.5 238.5 100.5C226 100.5 215.5 90.5 215 78z" fill="${s.base}" ${ink(s.line)}/>
  <path d="M262.3 64V79C261.3 89.5 251 99.7 238.5 99.8C247 97 256.5 89 257.5 77C258 70 258.5 62 256 55z" fill="${s.shade}" opacity=".5"/><path d="M216.5 62C219 54 227 50.5 238 50.5C250 50.5 258.5 55 261.5 63C259 55 250.5 52.6 238 52.8C227.5 53 219 56 216.5 62z" fill="${s.shade}" opacity=".38"/>
  <path d="M212.5 71C210.5 52 219 34.5 236 34H252C266 35.5 275 50 274 72.5C270 70 265.5 73 263.7 78L262.6 63C259.5 55 252 49.5 243 48.7C239.5 48.4 237.6 47.9 236.7 46.6C235.8 47.9 233.5 48.3 229.5 49C222 51 216.5 56.5 215.3 64L214.8 71z" fill="${HAIR}"/>
  <path d="M211.8 57C213 47 220 38 230.5 35.3M262.5 38.3C268 43 272 50 273 58.5" fill="none" ${ink('#6a3126', 1.3)}/><path d="M236.7 42.5V48" ${ink('#8a4b33', 1)}/><path d="M220 47q4 -6 10 -8M246 38.5q7 0 12 4" fill="none" ${ink(HAIRHI, 1.2)}/>
  <g fill="#fff">${dust(274, 33.5, 6.5, 4, 46, 3, 1.25)}${dust(276, 37, 12.5, 13, 85, 11, 0.95)}${dust(254.5, 46, 9.5, 2.6, 52, 7, 0.95, 0.7)}${dust(255.5, 46.5, 12.5, 5, 48, 23, 0.7, 0.7)}</g><g fill="#fdeecb">${dust(249.5, 52, 5, 2.2, 9, 8, 0.9)}</g>
  <g fill="none" ${ink('#5b2716', 1.4)}><path d="M234.3 78.3C232.2 80.5 232 83 234.8 83.2M237 82.7q1.3 -.5 2.2 -.3"/></g>
  <ellipse cx="221.7" cy="83" rx="4.7" ry="2.9" fill="${s.blush}" opacity=".85"/><ellipse cx="255.3" cy="83" rx="5" ry="3" fill="${s.blush}" opacity=".85"/>`
}
export function faceSvg(a) {
  const L = '#190c0a',
    lx = a.look * 1.5,
    ly = Math.abs(a.look) * 0.7 + (a.mood === 'work' ? 0.8 : 0)
  const eye = (cx, px, lid) =>
    `<ellipse cx="${cx}" cy="73.5" rx="6.5" ry="5.8" fill="#fff"/><circle cx="${f1(px + lx)}" cy="${f1(73.7 + ly)}" r="4.15" fill="${L}"/><circle cx="${f1(px + lx - 1.5)}" cy="${f1(72 + ly)}" r="1.35" fill="#fff"/><path d="${lid}" fill="none" ${ink(L, 1.85)}/>`
  const eyes = a.blink
    ? `<path d="M217.5 73.5q6.5 4.5 12.5 0M245.5 73.5q6.5 4.5 13 0M217.5 73.5l-1.5 -1M258.5 73.5l1.8 -1" fill="none" ${ink(L, 2.1)}/>`
    : eye(
        224,
        225.2 - Math.max(0, lx) * 0.45,
        'M215.7 70.2L217.6 71.5C218.8 68.3 221.2 66.9 224.3 66.9C227.2 66.9 229.3 68.3 230.2 70.8',
      ) +
      eye(
        251.9,
        251.2 - Math.min(0, lx) * 0.3,
        'M245.5 70.8C246.5 68.3 248.7 66.9 251.7 66.9C255 66.9 257.5 68.4 258.7 71.5L260.8 70',
      )
  const up = { glad: -1.3, hmm: 0, work: 0.5, calm: 0 }[a.mood],
    tilt = a.mood === 'hmm'
  const lb = tilt ? 1 : 0,
    rb = tilt ? -1.6 : 0,
    brows = `<g fill="#260d08" stroke="#260d08" stroke-width=".5" stroke-linejoin="round" transform="translate(0 ${up})"><path d="M217.7 65C219.2 62.2 221.4 60.4 224.2 60L229.6 ${59.7 + lb}Q230.8 ${60.8 + lb} 229.6 ${62 + lb}L224.4 62.1C221.6 62.4 219.6 63.4 217.7 65z"/><path d="M258.9 65C257.4 62.2 255.2 60.4 252.4 ${60 + rb * 0.6}L245 ${59.7 + rb}Q243.8 ${60.8 + rb} 245 ${62 + rb}L252.2 ${62.1 + rb * 0.6}C255 62.4 257 63.4 258.9 65z"/></g>`
  const m = '#4a1b10',
    mouth = {
      calm: `<path d="M230 87.6C231 89.6 232.4 90.4 234.4 90.5H241.6C244 90.4 245.8 89.4 246.8 87.2M229.2 87.2l1.1 .8M247.6 86.7l-1 .9" fill="none" ${ink(m, 1.2)}/>`,
      glad: `<path d="M229.3 86.3C233 88 243 88 247.7 85.8C247.5 91.5 243.5 94.8 238.6 94.8C233.5 94.8 229.7 91.8 229.3 86.3z" fill="#5a1a14" ${ink(m, 1.4)}/><path d="M231 87.4C235 88.6 242.5 88.5 246.3 87C246 88.7 245.3 89.7 244.8 90C241 90.8 235.5 90.8 232.3 90.2C231.6 89.5 231.2 88.5 231 87.4z" fill="#fff"/><path d="M234.5 93.5q4 -2.5 7.5 0q-3.5 1.7 -7.5 0z" fill="#d45d50"/>`,
      hmm: `<path d="M233 90.2C236 88.9 239.5 88.7 243.8 89.1" fill="none" ${ink(m, 1.5)}/>`,
      work: `<path d="M233 89.3q5 2.2 10 -.2" fill="none" ${ink(m, 1.6)}/>`,
    }[a.mood]
  return eyes + brows + mouth
}

export function tableSvg(l, r) {
  return `<rect x="${l}" y="125.5" width="${r - l}" height="22" fill="#fbd9a4"/><path d="M${l} 125.5H${r}" stroke="#a5642f" stroke-width="1.3"/><path d="M${l} 127.3H${r}" stroke="#fff0d2" stroke-width="1.7"/><path d="M${l} 133.5H${r}M${l} 140.5H${r}" stroke="#e2b277" stroke-width=".9"/>${grain(l, r, 129, 146, Math.round((r - l) / 9), 41, '#ecc083')}
  <rect x="${l}" y="146.5" width="${r - l}" height="9" fill="#dda566"/><path d="M${l} 146.5H${r}" stroke="#a5642f" stroke-width="1.2"/><path d="M${l} 148H${r}" stroke="#f0c48b" stroke-width="1.2"/>${grain(l, r, 149.5, 152, Math.round((r - l) / 26), 9, '#c08a4b')}`
}
export const sackSvg = () =>
  shadow(-80, 141.5, 27, 4.2) +
  `<g transform="translate(-243 -12.6) scale(.85)"><path d="M167 156C165 166 164.5 172 160.5 177C161 180.5 166 180 170 180.3C180 182.5 197 182.5 203 180C208 180.3 211.5 180 211.5 176.5C208.5 172 207.5 165 206.5 156z" fill="#cda587" ${ink('#4a2318')}/><path d="M168 158C166.5 167 165.5 172 161.5 177C162 179.8 166 179.3 170 179.5C180 181.7 197 181.7 203 179.2C207.5 179.5 210.5 179.3 210.7 176.7C207.5 172 206.7 165 205.8 158C205 170 203 176 194 177.5H178C170 176 168.5 168 168 158z" fill="#a27b63"/>
  <path d="M174 163l2 2M181 170l2 2M190 164l2 2M197 171l2 2M186 175l1.5 1.5M176 172l1.5 1.5M199 164l1.5 1.5" ${ink('#b98f72', 1)}/><text x="186.5" y="172.5" text-anchor="middle" font-family='${PRINT}' font-weight="700" font-size="11" fill="#74351f">Flour</text>
  <path d="M171 147C172 142.5 179 138 187 137.5C195 138 202 143 204 148C200 153 175 153.5 171 147z" fill="#fff" ${ink('#8a5a3c', 1.2)}/><path d="M172 147.5C178 149.5 186 147 190 138.5C196.5 140 202 144 203.3 148C199 152.5 176 152.5 172 147.5z" fill="#f6dfb6"/><path d="M173.5 147C176 142.5 181 139 187 138.6C195 141 193 148.5 184 150C179 150 175.5 149 173.5 147z" fill="#fff"/>
  <path d="M170.5 143.5C166 144 164.5 148 166 153C167.5 157.5 173 156.5 178.5 158.5C184 161.5 192 161 197 158.5C201 156.5 207 158 208 153C209 148 207.5 144.5 204 143.8C206.5 147.5 202 151.5 196 152.5C189 153.7 181 153.5 176 151.5C171 149.5 169 146.5 170.5 143.5z" fill="#d9b497" ${ink('#4a2318')}/><path d="M168 152q5 2 10.5 3.8t18 0" fill="none" ${ink('#efd3ba', 1.3)}/></g>`
// The amount, with BK-132's cup in parts beside it where the round calls for it.
function amountOnCard({ n, d }, parts) {
  const at = (x, size, bar) =>
    `<g transform="translate(${x} 117.5) rotate(1)">${fracSvg(n, d, { size, bar, fill: '#43241a' })}</g>`
  if (!parts || d === 1) return at(-48.3, 13.5, 1.7)
  const top = 107,
    h = 20,
    row = h / d
  let o = at(-54.2, 10.5, 1.4) + `<path d="M-48 ${top}h9v${h}h-9z" fill="#eef7f8"/>`
  o += `<path d="M-48 ${f1(top + h - row * n)}h9V${top + h}h-9z" fill="#e0a020"/>`
  for (let i = 1; i < d; i++)
    o += `<path d="M-48 ${f1(top + row * i)}h9" stroke="#456175" stroke-width=".7"/>`
  return (
    o +
    `<path d="M-48.2 ${top - 1.5}V${top + h}h9.4V${top - 1.5}" fill="none" ${ink('#456175', 1.3)}/><path d="M-38.8 ${top + 4}h2.6v10h-2.6" fill="none" ${ink('#456175', 1.3)}/>`
  )
}
export const recipeSvg = (amount, parts) =>
  shadow(-45, 140.8, 17, 3) +
  `<path d="M-37 101L-31.5 138.5L-36.5 140.5L-40 104z" fill="#7a4b33" ${ink('#4a2318', 1.2)}/><path d="M-59.5 100.5L-37 101.5L-35.5 140.5L-61.5 139z" fill="#fff6dd" ${ink('#7a4a2c', 1.3)}/><path d="M-61.2 136.5L-35.7 138L-35.5 140L-61.5 138.7z" fill="#e6d0a3"/><path d="M-55.5 103.5l13.5 .5" ${ink('#d9b98a', 1.2)}/>${amountOnCard(amount, parts)}<text x="-48.5" y="136" text-anchor="middle" font-family='${PRINT}' font-weight="700" font-size="5.4" fill="#8a4a2c">cup flour</text>`
const BOWL = 'M-22.3 117.5C-22 133 -10 140.3 -6 140.5H7C11 140.3 22.5 133 22.8 117.5z'
export const bowlFront = () =>
  `<path d="${BOWL}" fill="#5ea4d8" ${ink('#16335c', 1.3)}/><path d="M12 121C12 131 6 137 0 140H7C11 139.8 22 132.5 22.2 118C19 119.5 16 120.5 12 121z" fill="#3a78ad"/><path d="M-17.5 124q1.5 7 6 10.5" fill="none" ${ink('#a5dcf6', 2.4)}/><path d="M-8 136.5q2 1.3 4 1.5" fill="none" ${ink('#a5dcf6', 1.8)}/><path d="M-22.3 116.5C-20 121.5 20 121.5 22.8 116.5" fill="none" stroke="#16335c" stroke-width="4"/><path d="M-22 116.3C-20 120.8 20 120.8 22.5 116.3" fill="none" stroke="#8fd2f4" stroke-width="2.2"/>`
const LINE = '#6d340f'
export const LOAF = {
  proper: `<path d="M-20 0C-23 -13 -13 -22 0 -22S23 -13 20 0Q0 1.5 -20 0z" fill="#dc8f3d" ${ink(LINE)}/><path d="M4 0C13 -4 16 -12 12.5 -18.5C20 -15 22.5 -8 19.5 0Q12 .8 4 0z" fill="#b5661f" opacity=".75"/><path d="M-16.5 -6C-16.5 -13 -11 -17.5 -5 -18.7" fill="none" ${ink('#f7c277', 2.6)}/><g fill="none" stroke-linecap="round"><path d="M-8 -15.5q4 2.5 4.5 8M0 -17.5q4 2.5 4.5 8M8 -15.5q3 2.5 3.5 6.5" stroke="#b5661f" stroke-width="4.2"/><path d="M-8 -15.5q4 2.5 4.5 8M0 -17.5q4 2.5 4.5 8M8 -15.5q3 2.5 3.5 6.5" stroke="#fde6b4" stroke-width="2.5"/></g>`,
  flat: `<path d="M-24 0C-27 -9 -18 -12.5 -10 -11.5Q-2 -8.5 5 -11C14 -14 27 -9 24 0Q0 1.5 -24 0z" fill="#e9bd80" ${ink(LINE)}/><path d="M6 0C15 -2 19 -6 17 -11C25 -9 26 -4 23.5 0Q14 .8 6 0z" fill="#c98f4c" opacity=".7"/><path d="M-20 -5q2 -4 8 -4" fill="none" ${ink('#fbe5bd', 2.2)}/><path d="M-7 -7.5l4 4M4 -8l4 4.5" ${ink('#fff1d0', 2.2)}/><path d="M-15 -2.5h5M10 -2.5h5" ${ink('#c98f4c', 1.2)}/>`,
  pancake: `<path d="M-29 -1C-31 -5 -22 -6.5 -15 -5.5Q-6 -7.5 2 -5.8Q12 -7.5 20 -6C28 -6 31 -3 28 0Q0 1.5 -29 -1z" fill="#f2d9a6" ${ink(LINE, 1.4)}/><path d="M-22 -3.5q5 -1.5 9 -.5M-2 -4h10" ${ink('#fffaf0', 1.5)} fill="none"/><path d="M14 -.3q9 -1 11 -4q4 1.5 2.5 3.8q-6 .8 -13.5 .2z" fill="#d3ab6a" opacity=".8"/><circle cx="-9" cy="-2.3" r=".9" fill="#d3ab6a"/><circle cx="12" cy="-3.5" r="1" fill="#d3ab6a"/>`,
  tight: `<path d="M-15 0C-18 -11 -11 -18.5 0 -18.5S18 -11 15 0Q0 1.3 -15 0z" fill="#cc7a35" ${ink(LINE)}/><path d="M4 0C10 -4 12 -10 9 -15.8C16 -12 17 -6 14.5 0Q9 .7 4 0z" fill="#9c531c" opacity=".7"/><path d="M-11.5 -6q0 -5 4 -7.5" fill="none" ${ink('#f0b067', 2.2)}/><path d="M-8 -12.5l4.5 3.5l3 -4.5l4.5 4.5l4 -3.5" fill="none" ${ink('#5a2509', 3.2)}/><path d="M-8 -12.2l4.5 3.5l3 -4.5l4.5 4.5l4 -3.5" fill="none" ${ink('#f6cf96', 1.2)}/>`,
  brick: `<path d="M-15 -1V-11.5Q-15 -14 -12.5 -14H11.5Q15 -14 15 -11V-1Q0 1 -15 -1z" fill="#a35a30" ${ink('#3f1c0b')}/><path d="M7 -.3V-13.5H11.5Q14.5 -13.5 14.5 -11V-1q-4 .7 -7.5 .7z" fill="#74391a" opacity=".7"/><path d="M-12 -11.3h13" ${ink('#d99560', 1.8)}/><path d="M-14 -6.5h28M-5 -6.5v6M5 -13v6" ${ink('#5f2c12', 1.3)}/><path d="M-10 -3.5h2M9 -9.5h2" ${ink('#d99560', 1.4)}/>`,
}
