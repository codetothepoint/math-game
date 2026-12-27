import { People } from '../hearthbake/people.js'
// The front room of a stall that isn't a game yet: drawn, with its keeper behind the counter (GF-07). What stands in it is the
// town's own (paint); these are the pens it is drawn with.
export const Rooms = (() => {
  const TAU = Math.PI * 2,
    P = (d) => new Path2D(d),
    F = (c, d, f, s, w = 1.4) => {
      const p = typeof d === 'string' ? P(d) : d
      if (f) {
        c.fillStyle = f
        c.fill(p)
      }
      if (s) {
        c.strokeStyle = s
        c.lineWidth = w
        c.lineJoin = c.lineCap = 'round'
        c.stroke(p)
      }
    }
  const L = (c, d, s, w) => F(c, d, null, s, w),
    RR = (x, y, w, h, r) => {
      const p = new Path2D()
      p.roundRect(x, y, w, h, r)
      return p
    },
    O = (x, y, rx, ry = rx) => {
      const p = new Path2D()
      p.ellipse(x, y, rx, ry, 0, 0, TAU)
      return p
    }
  const at = (c, x, y, k, f, a = 0) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(k, k)
    f(c)
    c.restore()
  }
  // striped wall, light from the upper left, a rail and panelling below
  function wall(c, l, r, t, o) {
    c.fillStyle = o.a
    c.fillRect(l, t, r - l, 170 - t)
    c.fillStyle = o.b
    for (let x = Math.floor(l / 20) * 20; x < r; x += 20) c.fillRect(x, t, 10, 100 - t)
    const g = c.createRadialGradient(l + (r - l) * 0.2, t, 5, l + (r - l) * 0.2, t, (r - l) * 0.9)
    g.addColorStop(0, 'rgba(255,246,216,.6)')
    g.addColorStop(0.5, 'rgba(255,246,216,.1)')
    g.addColorStop(1, o.dim || 'rgba(90,50,60,.18)')
    c.fillStyle = g
    c.fillRect(l, t, r - l, 100 - t)
    c.fillStyle = o.p
    c.fillRect(l, 97, r - l, 45)
    for (let x = Math.floor(l / 13) * 13; x < r; x += 13) L(c, `M${x} 101V140`, o.pl, 1.1)
    c.fillStyle = 'rgba(120,80,40,.18)'
    c.fillRect(l, 100, r - l, 4)
    F(c, RR(l - 3, 94.5, r - l + 6, 6, 0), '#d9a566', '#8a5426', 1)
    L(c, `M${l} 96H${r}`, '#f3cf99', 1.3)
  }
  function counter(c, l, r, b, o = {}) {
    c.fillStyle = '#fbd9a4'
    c.fillRect(l, 122, r - l, 20)
    L(c, `M${l} 122H${r}`, '#a5642f', 1.3)
    L(c, `M${l} 124H${r}`, '#fff0d2', 1.7)
    L(c, `M${l} 130H${r}M${l} 137H${r}`, '#e2b277', 0.9)
    c.fillStyle = o.edge || '#dda566'
    c.fillRect(l, 142, r - l, 8)
    L(c, `M${l} 142H${r}`, '#a5642f', 1.2)
    c.fillStyle = o.front || '#b87238'
    c.fillRect(l, 150, r - l, b - 150)
    L(c, `M${l} 150H${r}`, '#6e3c17', 1.4)
    for (let x = Math.floor(l / 34) * 34; x < r; x += 34)
      L(c, `M${x} 151V${b}`, o.line || '#8a4f22', 1.2)
  }
  const sh = (c, x, y, rx, ry = 3) => {
    c.fillStyle = 'rgba(122,63,23,.28)'
    c.fill(O(x, y, rx, ry))
  }
  function shelf(c, x, y, w, f) {
    c.fillStyle = 'rgba(70,40,40,.2)'
    c.fillRect(x + 3, y + 4, w, 4)
    F(c, `M${x + 8} ${y + 3}v9l5 -9zM${x + w - 14} ${y + 3}v9l5 -9z`, '#a5642f', '#6e3c17', 1)
    F(c, RR(x, y, w, 4.6, 1), '#d39351', '#6e3c17', 1.2)
    L(c, `M${x + 2} ${y + 1.4}h${w - 4}`, '#f3cf99', 1)
    f(c)
  }
  function pot(c, col, d, i) {
    F(c, 'M-8 0L-10 -14H10L8 0z', col, i, 1.3)
    F(c, P('M3 0L5 -13H10L8 0z'), d)
    F(c, RR(-11, -17, 22, 4.4, 1), col, i, 1.2)
  }
  function leaves(c, n = 7) {
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.38
      at(
        c,
        0,
        -16,
        1,
        (c) => {
          F(c, 'M0 0Q5 -7 0 -15Q-5 -7 0 0z', '#6fbb63', '#23582d', 1.1)
        },
        a + Math.PI / 2,
      )
    }
  }
  function outside(c, l, r, t) {
    const g = c.createLinearGradient(0, t, 0, 90)
    g.addColorStop(0, '#bfe8f8')
    g.addColorStop(1, '#e9f7ee')
    c.fillStyle = g
    c.fillRect(l, t, r - l, 170 - t)
    F(c, O(-70, 46, 10), '#ffdb57')
    F(c, O(-70, 46, 16), 'rgba(255,233,152,.4)')
    for (const [x, y] of [
      [30, 52],
      [-20, 40],
      [120, 44],
      [-130, 58],
    ])
      F(c, `M${x - 16} ${y}q4 -9 12 -5q6 -8 13 -1q8 -2 9 6z`, '#fff')
    F(c, `M${l} 100Q${l * 0.6} 74 ${l * 0.25} 88T${r * 0.35} 82T${r} 90V170H${l}z`, '#a5d48c')
    F(c, `M${l} 110Q${l * 0.5} 92 0 104T${r} 100V170H${l}z`, '#8fc578')
    for (const x of [-88, -34, 40, 92]) {
      F(c, RR(x - 13, 80, 26, 24, 0), x % 4 ? '#fdf0d0' : '#ffd9a8', '#8a6a45', 1.2)
      F(c, `M${x - 17} 81L${x} 65L${x + 17} 81z`, x % 4 ? '#d0644a' : '#4fb0a6', '#5d2114', 1.3)
      F(c, RR(x - 3, 92, 7, 12, 2), '#a5642f', '#5e3112', 1)
      F(c, RR(x - 10, 86, 5, 5, 0.6), '#c9edfb', '#5e3112', 0.8)
    }
  }
  function canopy(c, l, r, t, k, i) {
    const y = t + 14
    let n = 0
    c.fillStyle = 'rgba(40,60,60,.14)'
    c.fillRect(l, y + 4, r - l, 10)
    for (let x = Math.floor(l / 18) * 18; x < r; x += 18, n++) {
      const p = P(`M${x} ${t - 4}V${y}a9 8 0 0 0 18 0V${t - 4}z`)
      F(c, p, k[(((x / 18) % 2) + 2) % 2], i, 1.4)
    }
  }
  return {
    ...{ P, F, L, RR, O, at, wall, counter, sh, shelf, pot, leaves, outside, canopy },
    /** a: the keeper's pose, and, where they aren't Tessera's, whose puppets draw them (people) and how big (size). */
    draw(cv, paint, spec, a) {
      const W = cv.clientWidth,
        H = cv.clientHeight,
        d = Math.min(3, devicePixelRatio || 1)
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
        cv.width = Math.round(W * d)
        cv.height = Math.round(H * d)
      }
      const c = cv.getContext('2d'),
        s = Math.min(W / (H > W * 1.15 ? 138 : 190), H / 168),
        t = 122 - (H * (H > W * 1.15 ? 0.62 : 0.745)) / s,
        cx = W / 2,
        size = a.size ?? 1.26
      c.setTransform(d * s, 0, 0, d * s, cx * d, -t * s * d)
      const l = -cx / s - 2,
        r = cx / s + 2,
        b = t + H / s + 2
      c.clearRect(l, t, r - l, b - t)
      paint(c, l, r, t - 1, b, () => {
        c.save()
        c.translate(0, 146)
        c.scale(size, size)
        ;(a.people ?? People).draw(c, spec, { ...a, fine: 0.7 })
        c.restore()
      })
      return { s, x: cx, y: (146 - 108 * size - t) * s }
    },
  }
})()
