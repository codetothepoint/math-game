import { People } from './people.js'
// The front rooms. The Bakery opens the real Bakery page; the others are a drawn room with their keeper, not a game yet.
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
  function pizza(c) {
    F(c, O(0, 0, 26, 8.6), '#d98b3a', '#6d340f', 1.6)
    F(c, O(0, -1, 22.4, 6.9), '#ffd15f', '#e08a2c', 1)
    L(c, 'M-22 -1H22M-16 -5.9L16 3.9M16 -5.9L-16 3.9M0 -7.8V5.8', '#c27730', 1)
    for (const [x, y] of [
      [-13, -2.8],
      [-6, 1.8],
      [9, 2.4],
      [14, -1.4],
      [5, -4.6],
      [-6, -5],
    ])
      F(c, O(x, y, 2.9, 1.3), '#d9483b', '#6b1a14', 0.9)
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
  const DRAW = {
    pizza(c, l, r, t, b, who) {
      wall(c, l, r, t, { a: '#ffdca6', b: '#ffe7bf', p: '#6fb878', pl: '#4a8f57' })
      // the oven
      const ox = 78
      F(c, `M${ox - 38} 142V74a38 38 0 0 1 76 0V142z`, '#d0644a', '#5d2114', 1.8)
      F(c, `M${ox + 12} 141V50q24 10 25 24V141z`, 'rgba(124,39,24,.3)')
      for (const [x, y] of [
        [-30, 84],
        [-20, 60],
        [-4, 44],
        [14, 50],
        [24, 72],
        [-31, 112],
        [26, 104],
        [-28, 128],
        [24, 130],
        [-14, 52],
      ])
        F(c, RR(ox + x - 5, y - 2.6, 10, 5.2, 1), x % 4 ? '#dd7a59' : '#c1543d')
      F(c, `M${ox - 24} 120V90a24 24 0 0 1 48 0V120z`, '#f3d1a8', '#7a4420', 1.4)
      F(c, `M${ox - 17} 120V92a17 17 0 0 1 34 0V120z`, '#3a130a', '#2a0d08', 1.4)
      F(
        c,
        `M${ox - 12} 119C${ox - 14} 108 ${ox - 8} 106 ${ox - 6} 98C${ox - 1} 104 ${ox} 106 ${ox + 1} 94C${ox + 7} 102 ${ox + 6} 106 ${ox + 8} 101C${ox + 13} 108 ${ox + 13} 114 ${ox + 11} 119z`,
        '#f4761c',
      )
      F(
        c,
        `M${ox - 6} 119C${ox - 7} 112 ${ox - 2} 111 ${ox} 104C${ox + 5} 110 ${ox + 7} 113 ${ox + 5} 119z`,
        '#ffd15a',
      )
      F(c, RR(ox - 29, 119, 58, 6, 1.5), '#e9dcc6', '#6b4a35', 1.3)
      shelf(c, -112, 62, 66, (c) => {
        for (const [x, k] of [
          [-101, '#e0564a'],
          [-86, '#fbc84a'],
        ]) {
          F(c, RR(x - 6, 44, 13, 18, 2), k, '#5d2114', 1.2)
          F(c, RR(x - 6, 49, 13, 7, 0), '#fff6dd', '#5d2114', 0.8)
        }
        at(c, -62, 62, 0.8, (c) => {
          pot(c, '#d0644a', '#a8432f', '#5d2114')
          leaves(c)
        })
      })
      who()
      counter(c, l, r, b, { front: '#5f9e68', line: '#3f7a4c', edge: '#dda566' })
      sh(c, -52, 136, 30)
      at(c, -52, 133, 1.05, pizza)
      sh(c, 44, 137, 20)
      F(c, 'M22 130l8 -2v5zM66 130l-8 -2v5z', '#c98546', '#5e3112', 1.2)
      F(c, RR(29, 125.5, 30, 9.5, 4.6), '#e2b070', '#5e3112', 1.4)
      L(c, 'M33 128.4h18', '#fbe0b5', 1.6)
    },
    fabric(c, l, r, t, b, who) {
      wall(c, l, r, t, {
        a: '#cdb6ee',
        b: '#dccaf6',
        p: '#fff1dc',
        pl: '#e0c79c',
        dim: 'rgba(60,30,110,.2)',
      })
      const cols = [
        '#f58fa5',
        '#fbd05a',
        '#7cc7e8',
        '#8fd08a',
        '#f2905a',
        '#fff1d2',
        '#b590e4',
        '#e0564a',
      ]
      for (const sx of [-128, 54]) {
        F(c, RR(sx + 3, 17, 78, 78, 3), 'rgba(70,40,110,.22)')
        F(c, RR(sx, 14, 78, 78, 3), '#b87238', '#5e3112', 1.8)
        for (let j = 0; j < 3; j++) {
          F(c, RR(sx + 4, 18 + j * 24.5, 70, 21.5, 1), '#8a4f28')
          for (let i = 0; i < 5; i++) {
            const k = cols[(i * 3 + j * 5 + (sx > 0 ? 2 : 0)) % 8],
              x = sx + 11 + i * 13.9,
              y = 29.5 + j * 24.5
            F(c, O(x, y, 6.3, 6.9), k, '#4a2318', 1.2)
            L(c, O(x, y, 3.6, 4), 'rgba(74,35,24,.45)', 0.9)
            F(c, O(x, y, 1.4), '#8a4f28')
          }
        }
      }
      who()
      counter(c, l, r, b, { front: '#8f6cc4', line: '#6d4da0' })
      sh(c, -52, 137, 32)
      F(c, 'M-82 134L-76 126H-30L-24 134z', '#7cc7e8', '#1f4a6b', 1.5)
      for (let i = 0; i < 5; i++) F(c, O(-69 + i * 9.5, 130.4, 1.7, 1.1), '#fff')
      F(c, 'M-82 134H-24V137H-82z', '#4f9ac0', '#1f4a6b', 1.3)
      at(c, -48, 131, 0.8, (c) => {
        L(c, 'M-12 3L8 -4M-12 -3L8 4', '#4f6073', 3)
        L(c, 'M-12 3L8 -4M-12 -3L8 4', '#dfe6ef', 1.6)
        L(c, O(-15, 4, 3.4, 2.6), '#e0564a', 2)
        L(c, O(-15, -4, 3.4, 2.6), '#e0564a', 2)
      })
      sh(c, 48, 137, 15)
      F(c, RR(37, 126, 22, 3.4, 1), '#f0c48b', '#5e3112', 1.2)
      F(c, RR(39, 111, 18, 15.4, 3), '#f2654f', '#6b1a14', 1.4)
      L(c, 'M40 115h16M40 119h16M40 123h16', '#c23f30', 1)
      F(c, RR(37, 108, 22, 3.6, 1), '#f0c48b', '#5e3112', 1.2)
      L(c, 'M78 134q-8 -6 -14 0t-14 1', '#7d4a0c', 4.6)
      L(c, 'M78 134q-8 -6 -14 0t-14 1', '#ffdc5e', 3)
    },
    juice(c, l, r, t, b, who) {
      outside(c, l, r, t)
      canopy(c, l, r, t, ['#ff9a3d', '#fff1d2'], '#7a360b')
      for (const x of [-104, 104]) {
        F(c, RR(x - 3.4, t, 6.8, 130 - t, 0), '#fffdf6', '#6e3c17', 1.4)
      }
      who()
      counter(c, l, r, b, { front: '#ff9a3d', line: '#d9701f' })
      const jug = (x, f, k, d) => {
        sh(c, x, 137, 13)
        const h = 34
        F(c, `M${x - 10} 135V${135 - h}H${x + 10}V135q-10 3 -20 0z`, '#e4f6fb', '#3b6f86', 1.6)
        F(c, `M${x - 9} ${135 - h * f}H${x + 9}V134.4q-9 2.4 -18 0z`, k)
        L(c, `M${x - 9} ${135 - h * f}H${x + 9}`, d, 1.4)
        for (let i = 1; i < 4; i++) L(c, `M${x - 9} ${135 - (h * i) / 4}h5`, '#3b6f86', 1.2)
        L(c, `M${x + 10} ${112}q9 -1 8 8t-8 7`, '#3b6f86', 4)
        L(c, `M${x + 10} ${112}q9 -1 8 8t-8 7`, '#e4f6fb', 1.8)
        L(c, `M${x - 6} ${107}v10`, '#fff', 2)
      }
      jug(-78, 0.75, '#ff9a3d', '#a5500c')
      jug(-46, 0.5, '#e0405a', '#7a1428')
      jug(52, 0.25, '#9b6ad0', '#4a2a78')
      sh(c, 86, 138, 18)
      for (const [x, y] of [
        [78, 131],
        [92, 131.5],
        [85, 121.5],
      ]) {
        F(c, O(x, y, 7.6), '#ffa53d', '#7a360b', 1.5)
        L(c, `M${x - 4} ${y - 3}q1.4 -2 3 -2.2`, '#ffd9a0', 1.6)
        F(c, O(x + 1, y - 6, 1), '#4f9f57')
      }
    },
    produce(c, l, r, t, b, who) {
      outside(c, l, r, t)
      canopy(c, l, r, t, ['#63b06c', '#fffdf6'], '#23582d')
      for (const x of [-112, 112]) F(c, RR(x - 3.4, t, 6.8, 130 - t, 0), '#fffdf6', '#6e3c17', 1.4)
      L(c, 'M74 12V46', '#4f6073', 2.4)
      F(c, O(74, 56, 13), '#5ea4d8', '#16335c', 1.7)
      F(c, O(74, 56, 9.4), '#fff')
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2
        L(
          c,
          `M${74 + Math.cos(a) * 8.4} ${56 + Math.sin(a) * 8.4}L${74 + Math.cos(a) * 6.6} ${56 + Math.sin(a) * 6.6}`,
          '#16335c',
          1,
        )
      }
      L(c, 'M74 56L79 51', '#e0403f', 1.8)
      L(c, 'M66 67L56 86M82 67L92 86', '#16335c', 1.2)
      F(c, 'M54 86H94Q90 97 74 97T54 86z', '#8fc1e4', '#16335c', 1.6)
      for (const [x, k, i] of [
        [67, '#ff9a3d', '#7a360b'],
        [80, '#e0453a', '#6b1a14'],
      ])
        F(c, O(x, 81.5, 6), k, i, 1.4)
      who()
      c.fillStyle = '#d39351'
      c.fillRect(l, 118, r - l, b - 118)
      const kinds = [
        ['#e0453a', '#6b1a14'],
        ['#ff9a3d', '#7a360b'],
        ['#8fd06a', '#2f6a1f'],
        ['#fbd05a', '#7d4a0c'],
        ['#b06bc0', '#4a2060'],
        ['#e0453a', '#6b1a14'],
      ]
      let n = 0
      for (let x = Math.floor(l / 52) * 52 - 26; x < r + 30; x += 52, n++) {
        const [k, i] = kinds[((n % 6) + 6) % 6]
        F(c, RR(x - 25, 119, 50, 32, 2), '#a5642f', '#5e3112', 1.6)
        for (let row = 0; row < 3; row++)
          for (let j = 0; j < 4; j++) {
            const X = x - 17.5 + j * 11.6 + (row % 2 ? 3 : 0),
              Y = 121 + row * 8.6
            if (X > x + 22) continue
            F(c, O(X, Y, 6.4), k, i, 1.3)
            L(c, `M${X - 3.4} ${Y - 2.6}q1.2 -1.8 2.8 -2`, 'rgba(255,255,255,.7)', 1.4)
          }
        F(c, RR(x - 25, 140, 50, 13, 1.5), '#e2ac6c', '#5e3112', 1.6)
        L(c, `M${x - 22} 143.4h44`, '#fbdcae', 1.4)
      }
      c.fillStyle = '#b87238'
      c.fillRect(l, 153, r - l, b - 153)
      L(c, `M${l} 153H${r}`, '#5e3112', 1.6)
    },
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
    draw(cv, id, spec, a) {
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
        cx = W / 2
      c.setTransform(d * s, 0, 0, d * s, cx * d, -t * s * d)
      const l = -cx / s - 2,
        r = cx / s + 2,
        b = t + H / s + 2
      c.clearRect(l, t, r - l, b - t)
      DRAW[id](c, l, r, t - 1, b, () => {
        c.save()
        c.translate(0, 146)
        c.scale(1.26, 1.26)
        People.draw(c, spec, { ...a, fine: 0.7 })
        c.restore()
      })
      return { s, x: cx, y: (146 - 108 * 1.26 - t) * s }
    },
  }
})()
